// Renderer, post-processing, input, camera and the shared rules (score, hearts, combo, phases).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { clock, motes, Rings } from './fx';
import { StoryAudio } from './audio';
import { Human } from './characters';
import { clamp, damp, disposeTree, Particles, V } from './kit';
import { CHAPTERS, OutfitSet, Phase } from './types';
import { makeLibrary } from './chapters/library';
import { makeEscape } from './chapters/escape';
import { makeKiss } from './chapters/kiss';
import { makeCatcher } from './chapters/catcher';

export interface Hud {
  score: number; hearts: number; progress: number; combo: number; time: number;
  status: string; statusTone: 'good' | 'warn' | 'bad';
  gauge: number | null; gaugeLabel: string; cooldowns: Record<string, number>;
}
export interface Callbacks {
  hud: (h: Hud) => void;
  phase: (p: Phase, chapter: number) => void;
  finished: (chapter: number, score: number, cleared: boolean) => void;
}
export interface Chapter {
  scene: THREE.Scene;
  camPos: THREE.Vector3; camLook: THREE.Vector3;
  update(dt: number): void;
  action?(name: 'primary' | 'secondary' | 'distract'): void;
  release?(): void;
  pointer?(type: 'down' | 'move' | 'up', ray: THREE.Raycaster, ndc: THREE.Vector2): void;
  hud(): Partial<Hud>;
}

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, hurt: { value: 0 }, love: { value: 0 }, blurAmt: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, hurt, love, blurAmt; varying vec2 vUv;
    void main(){
      vec2 d = vUv - 0.5; float r = dot(d,d);
      vec2 o = d * (0.0012 + hurt * 0.018) * r * 3.6;
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      if (blurAmt > 0.01) {
        float b = smoothstep(0.3, 0.5, abs(vUv.y - 0.48)) * 0.0022 * blurAmt;
        if (b > 0.0001) c = (c + texture2D(tDiffuse, vUv + vec2(b, b)).rgb + texture2D(tDiffuse, vUv - vec2(b, b)).rgb + texture2D(tDiffuse, vUv + vec2(-b, b)).rgb + texture2D(tDiffuse, vUv + vec2(b, -b)).rgb) * 0.2;
      }
      // Subtle filmic warmth & saturation lift
      float luma = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(vec3(luma), c, 1.15);
      c = c * (0.985 + 0.03 * smoothstep(0.15, 0.85, luma));
      c += vec3(0.015, 0.006, -0.008) * smoothstep(0.45, 0.95, luma);
      c *= 1.0 - smoothstep(0.18, 0.65, r) * 0.48;
      c += vec3(0.22, 0.0, 0.02) * hurt * smoothstep(0.05, 0.45, r);
      c += vec3(0.10, 0.025, 0.065) * love * smoothstep(0.08, 0.5, r);
      c += (fract(sin(dot(vUv * (time + 1.0), vec2(12.9898,78.233))) * 43758.5453) - 0.5) * 0.008;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class Game {
  audio = new StoryAudio();
  particles = new Particles();
  yajat = new Human('yajat');
  nush = new Human('nush');
  keys: Record<string, boolean> = {};
  stick = { x: 0, y: 0 };
  holding = false;
  time = 0;
  score = 0;
  hearts = 3;
  combo = 0;
  love = 0;
  phase: Phase = 'title';
  chapterIdx = 0;
  single = false;
  outfit: OutfitSet = 'auto';
  private invulnUntil = 0;
  private hurt = 0;
  private shake = 0;
  private slow = 0;
  private startScore = 0;
  private chapter!: Chapter;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private bloom: UnrealBloomPass;
  private grade: ShaderPass;
  private env: THREE.Texture;
  camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 200);
  private look = V();
  private mouse = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private labels: HTMLDivElement;
  private raf = 0;
  private prev = performance.now();
  private lastHud = 0;
  private frameAvg = 1 / 60;
  private tuneAt = 0;
  private scale = 1;
  private punch = 0;
  private baseFov = 40;
  private lastPunch = 0;
  private _want = V();
  private _lookTgt = V();
  private _mid = V();
  private _titleLook = V();
  rings = new Rings();
  private ro: ResizeObserver;
  private off: (() => void)[] = [];
  quality: 'high' | 'low' = 'high';
  private clearTimer = 0;

  constructor(private el: HTMLDivElement, private cb: Callbacks) {
    const r = (this.renderer = new THREE.WebGLRenderer({ powerPreference: 'high-performance' }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
    el.appendChild(r.domElement);
    this.labels = document.createElement('div');
    this.labels.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden';
    el.appendChild(this.labels);

    const pm = new THREE.PMREMGenerator(r);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();

    const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 2 });
    this.composer = new EffectComposer(r, rt);
    this.renderPass = new RenderPass(new THREE.Scene(), this.camera);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.48, 0.62, 0.88);
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.grade);

    this.bindInput();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(el);
    this.load(4);
    this.resize();
    this.raf = requestAnimationFrame(this.loop);
  }

  private resize() {
    const w = this.el.clientWidth || 800, h = this.el.clientHeight || 450;
    const pr = this.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 1.4) * this.scale : 1;
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(w, h);
    // Half-resolution bloom is ~75% cheaper and produces a softer, creamier glow
    this.bloom.setSize(Math.max(2, Math.floor(w * 0.5)), Math.max(2, Math.floor(h * 0.5)));
    this.camera.aspect = w / h;
    // keep the same horizontal framing on tall phone screens
    this.camera.fov = clamp((2 * Math.atan(Math.tan((40 * Math.PI) / 360) * Math.max(1, 1.6 / (w / h))) * 180) / Math.PI, 40, 74);
    this.baseFov = this.camera.fov;
    this.camera.updateProjectionMatrix();
  }

  setQuality(q: 'high' | 'low') {
    this.quality = q;
    this.bloom.enabled = q === 'high';
    this.grade.uniforms.blurAmt.value = q === 'high' ? 1 : 0;
    this.renderer.shadowMap.enabled = q === 'high';
    this.chapter.scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (m && !Array.isArray(m)) m.needsUpdate = true;
    });
    this.resize();
  }

  private load(idx: number) {
    if (this.chapter) {
      this.chapter.scene.remove(this.yajat.root, this.nush.root, this.particles.root);
      disposeTree(this.chapter.scene);
      this.chapter.scene.traverse((o) => (o as THREE.DirectionalLight).shadow?.map?.dispose());
    }
    this.labels.innerHTML = '';
    this.particles = new Particles();
    this.love = 0;
    for (const h of [this.yajat, this.nush]) {
      h.pose = 'idle'; h.lookAt = null; h.love = 0; h.speed = 1;
      h.root.position.set(0, 0, 0); h.root.rotation.set(0, 0, 0);
    }
    const make = [makeLibrary, makeEscape, makeKiss, (g: Game) => makeCatcher(g, false), (g: Game) => makeCatcher(g, true)][idx];
    this.chapter = make(this);
    this.chapter.scene.environment = this.env;
    this.chapter.scene.environmentIntensity = 0.3;
    this.chapter.scene.add(this.yajat.root, this.nush.root, this.particles.root);
    this.rings = new Rings();
    this.chapter.scene.add(this.rings.root, motes([0x9fb8ff, 0xffc98a, 0xffe09a, 0x6fe0c0, 0xff9ec0][idx]));
    this.renderPass.scene = this.chapter.scene;
    this.renderer.compile(this.chapter.scene, this.camera); // avoids a hitch on first sight
    this.camera.position.copy(this.chapter.camPos).add(V(0, 0.8, 2.2));
    this.look.copy(this.chapter.camLook);
    this.audio.mood = idx;
    this.dress();
  }

  private dress() {
    const meta = CHAPTERS[this.chapterIdx];
    const fit = this.outfit !== 'auto' ? this.outfit : this.phase === 'title' ? 'samvitya' : meta.fit;
    this.yajat.wear(fit); this.nush.wear(fit);
  }
  setOutfit(o: OutfitSet) { this.outfit = o; this.dress(); }

  private setPhase(p: Phase) { this.phase = p; this.cb.phase(p, this.chapterIdx); }

  start(idx: number, single: boolean, keepScore = false) {
    this.chapterIdx = idx;
    this.single = single;
    this.score = keepScore ? this.score : 0;
    this.startScore = this.score;
    this.hearts = 3;
    this.combo = 0;
    this.invulnUntil = 0;
    this.holding = false;
    this.clearTimer = 0;
    this.keys = {};
    this.stick = { x: 0, y: 0 };
    this.phase = 'playing';
    this.load(idx);
    this.setPhase('playing');
    this.audio.startMusic();
    this.audio.sparkle();
    this.pushHud(true);
  }
  retry() { this.score = this.startScore; this.start(this.chapterIdx, this.single, true); }
  next() {
    if (this.single || this.chapterIdx >= CHAPTERS.length - 1) this.setPhase('victory');
    else this.start(this.chapterIdx + 1, false, true);
  }
  menu() { this.phase = 'title'; this.chapterIdx = 4; this.load(4); this.setPhase('title'); }
  pause(on: boolean) {
    if (on && this.phase === 'playing') { this.releaseAll(); this.setPhase('paused'); }
    else if (!on && this.phase === 'paused') this.setPhase('playing');
  }

  action(name: 'primary' | 'secondary' | 'distract') {
    if (this.phase === 'playing' && !this.clearTimer) this.chapter.action?.(name);
  }
  releaseAll() {
    this.holding = false; this.keys = {}; this.stick = { x: 0, y: 0 };
    this.chapter.release?.();
  }
  release() { this.holding = false; this.chapter.release?.(); }

  private pad = { x: 0, y: 0, down: [] as boolean[] };
  private pollPad() {
    const p = navigator.getGamepads?.()[0];
    if (!p) { this.pad.x = this.pad.y = 0; return; }
    const dz = (v: number) => (Math.abs(v) > 0.18 ? v : 0);
    this.pad.x = dz(p.axes[0]); this.pad.y = dz(p.axes[1]);
    (['primary', 'distract', 'secondary'] as const).forEach((n, i) => {
      const d = !!p.buttons[i]?.pressed;
      if (d && !this.pad.down[i]) { if (!i) this.holding = true; this.action(n); }
      if (!d && this.pad.down[i] && !i) this.release();
      this.pad.down[i] = d;
    });
  }

  axis() {
    const k = this.keys;
    let x = this.stick.x + this.pad.x + (k.arrowright || k.d ? 1 : 0) - (k.arrowleft || k.a ? 1 : 0);
    let y = this.stick.y + this.pad.y + (k.arrowdown || k.s ? 1 : 0) - (k.arrowup || k.w ? 1 : 0);
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    return { x, y };
  }

  float(text: string, at: THREE.Vector3, color = '#ffe6a8', size = 16) {
    const p = at.clone().project(this.camera);
    if (p.z > 1) return;
    const d = document.createElement('div');
    d.textContent = text;
    d.style.cssText = `position:absolute;left:${clamp((p.x + 1) * 50, 12, 88)}%;top:${clamp((1 - p.y) * 50, 16, 80)}%;transform:translate(-50%,-50%);color:${color};font:800 ${size}px system-ui,sans-serif;white-space:nowrap;text-shadow:0 2px 10px rgba(0,0,0,.85)`;
    this.labels.appendChild(d);
    const a = d.animate([{ opacity: 0, translate: '0 8px', scale: '0.7' }, { opacity: 1, translate: '0 -8px', scale: '1.08', offset: 0.18 }, { opacity: 0, translate: '0 -52px', scale: '1' }], { duration: 1200, easing: 'ease-out' });
    a.onfinish = () => d.remove();
  }

  addScore(pts: number, at?: THREE.Vector3, label = '') {
    this.score += pts;
    if (at) this.float(`${label}${label ? ' ' : ''}+${Math.round(pts)}`, at);
  }
  addCombo() { this.combo++; return 1 + Math.min(2, Math.floor(this.combo / 4) * 0.5); }
  kick(v: number) { this.shake = Math.max(this.shake, v); }
  burst(at: THREE.Vector3, color: number, size = 1.4) { this.rings.emit(at, color, size); this.punch = Math.max(this.punch, size * 0.7); }
  buzz(ms: number) { try { navigator.vibrate?.(ms); } catch { /* unsupported */ } }

  damage(msg: string, at: THREE.Vector3) {
    if (this.time < this.invulnUntil || this.phase !== 'playing' || this.clearTimer) return false;
    this.hearts--;
    this.combo = 0;
    this.invulnUntil = this.time + 1.6;
    this.hurt = 1; this.kick(0.22); this.slow = 0.25;
    this.audio.hit(); this.buzz(120);
    this.float(msg, at, '#ff8a9a', 17);
    if (this.hearts <= 0) {
      this.releaseAll();
      this.cb.finished(this.chapterIdx, Math.round(this.score), false);
      this.setPhase('gameover');
    }
    this.pushHud(true);
    return true;
  }

  clear() {
    if (this.clearTimer || this.phase !== 'playing') return;
    this.releaseAll();
    this.score += 260 + this.hearts * 60;
    this.clearTimer = 2;
    this.audio.clear(); this.buzz(60);
    for (const h of [this.yajat, this.nush]) { h.pose = this.chapterIdx === 2 ? 'lean' : 'cheer'; h.love = 1; }
    const mid = this.yajat.root.position.clone().add(this.nush.root.position).multiplyScalar(0.5).add(V(0, 1.7, 0));
    this.particles.emit('heart', mid, 0xff6f9c, 26, 2);
    this.particles.emit('spark', mid, 0xffd98a, 60, 4);
    this.pushHud(true);
  }

  private pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHud < 80) return;
    this.lastHud = now;
    this.cb.hud({
      score: Math.round(this.score), hearts: this.hearts, combo: this.combo, progress: 0, time: 0,
      status: '', statusTone: 'good', gauge: null, gaugeLabel: '', cooldowns: {}, ...this.chapter.hud(),
    });
  }

  private bindInput() {
    const on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (e: WindowEventMap[K]) => void) => {
      t.addEventListener(k, f as EventListener);
      this.off.push(() => t.removeEventListener(k, f as EventListener));
    };
    on(window, 'keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'escape' || k === 'p') { this.pause(this.phase === 'playing'); return; }
      if (this.phase !== 'playing') return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      this.keys[k] = true;
      if (e.repeat) return;
      if (k === ' ' || k === 'enter' || k === 'shift') { e.preventDefault(); this.holding = true; this.action('primary'); }
      if (k === 'e' || k === 'f') this.action('secondary');
      if (k === 'q') this.action('distract');
    });
    on(window, 'keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys[k] = false;
      if (k === ' ' || k === 'enter' || k === 'shift') this.release();
    });
    on(window, 'blur', () => this.pause(true));
    const c = this.renderer.domElement;
    const point = (type: 'down' | 'move' | 'up', e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      this.ray.setFromCamera(this.mouse, this.camera);
      if (this.phase === 'title' && type === 'down') this.poke();
      if (this.phase === 'playing' && !this.clearTimer) this.chapter.pointer?.(type, this.ray, this.mouse);
    };
    on(c, 'pointerdown', (e) => { c.setPointerCapture(e.pointerId); point('down', e); });
    on(c, 'pointermove', (e) => point('move', e));
    on(c, 'pointerup', (e) => point('up', e));
    on(c, 'pointercancel', (e) => point('up', e));
  }

  private poke() {
    for (const h of [this.yajat, this.nush]) {
      if (!this.ray.intersectObject(h.root, true).length) continue;
      h.pose = 'wave'; h.love = 1;
      const at = h.root.position.clone().add(V(0, 2.1, 0));
      this.particles.emit('heart', at, 0xff6f9c, 10, 1.2);
      this.float(h.who === 'yajat' ? 'hi Nushi 👋' : 'hehe 💗', at, '#ffc2d4');
      this.audio.sparkle();
      setTimeout(() => { if (this.phase === 'title') { h.pose = 'idle'; h.love = 0; } }, 1800);
    }
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) { this.prev = now; return; }
    const raw = (now - this.prev) / 1000;
    this.prev = now;
    let dt = clamp(raw, 0.001, 0.05);
    if (this.quality === 'high' && raw < 0.25) {
      this.frameAvg += (raw - this.frameAvg) * 0.05;
      if (now > this.tuneAt) {
        this.tuneAt = now + 1500;
        const next = clamp(this.scale + (this.frameAvg > 1 / 48 ? -0.12 : this.frameAvg < 1 / 57 ? 0.06 : 0), 0.62, 1);
        if (next !== this.scale) { this.scale = next; this.resize(); }
        else if (this.scale <= 0.62 && this.frameAvg > 1 / 30) this.setQuality('low');
      }
    }
    if (this.phase === 'paused') { this.composer.render(); return; }
    if (this.slow > 0) { this.slow -= dt; dt *= 0.35; }
    this.time += dt;

    if (this.clearTimer) {
      this.clearTimer -= dt;
      if (this.clearTimer <= 0) {
        this.clearTimer = 0;
        this.cb.finished(this.chapterIdx, Math.round(this.score), true);
        this.setPhase('chapter_clear');
      }
    } else if (this.phase === 'playing' || this.phase === 'title') this.chapter.update(dt);

    this.yajat.update(dt, this.time);
    this.nush.update(dt, this.time);
    this.particles.update(dt);
    this.rings.update(dt, this.camera);
    clock.value = this.time;
    this.pollPad();
    this.punch = damp(this.punch, 0, 7, dt);
    if (Math.abs(this.punch - this.lastPunch) > 0.001) {
      this.lastPunch = this.punch;
      this.camera.fov = this.baseFov - this.punch;
      this.camera.updateProjectionMatrix();
    }
    if (this.phase === 'title') {
      this._titleLook.set(this.mouse.x * 2.5, 1.6 + this.mouse.y, 3);
      this.yajat.lookAt = this.nush.lookAt = this._titleLook;
    }

    const c = this.chapter;
    const want = this._want.copy(c.camPos), look = this._lookTgt.copy(c.camLook);
    if (this.clearTimer || this.phase === 'chapter_clear' || this.phase === 'victory') {
      const mid = this._mid.copy(this.yajat.root.position).add(this.nush.root.position).multiplyScalar(0.5);
      want.set(mid.x + Math.sin(this.time * 0.5) * 1.2, 2.1, mid.z + 4.4);
      look.set(mid.x, 1.25, mid.z);
    }
    want.x += this.mouse.x * 0.35; want.y += this.mouse.y * 0.18;
    this.camera.position.lerp(want, 1 - Math.exp(-3.5 * dt));
    this.look.lerp(look, 1 - Math.exp(-5 * dt));
    this.camera.lookAt(this.look);
    if (this.shake > 0.001) {
      this.camera.position.x += (Math.random() - 0.5) * this.shake;
      this.camera.position.y += (Math.random() - 0.5) * this.shake;
      this.shake = damp(this.shake, 0, 7, dt);
    }
    this.hurt = damp(this.hurt, 0, 3.5, dt);
    if (this.quality === 'high') {
      this.grade.uniforms.time.value = this.time % 10;
      this.grade.uniforms.hurt.value = this.hurt;
      this.grade.uniforms.love.value = this.love;
      this.composer.render();
    } else {
      this.renderer.render(this.chapter.scene, this.camera);
    }
    if (this.phase === 'playing') this.pushHud();
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.off.forEach((f) => f());
    this.ro.disconnect();
    disposeTree(this.chapter.scene);
    this.audio.dispose();
    this.env.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.el.innerHTML = '';
  }
}
