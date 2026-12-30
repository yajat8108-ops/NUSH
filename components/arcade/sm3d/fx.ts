// Visual polish: rim light, wind, contact shadows, drifting motes, shockwave rings.
import * as THREE from 'three';
import { glowTex } from './textures';

export const clock = { value: 0 };

export function rimLight(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (!m?.isMeshStandardMaterial) return;
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
        'float fres = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.8);\noutgoingLight += mix(vec3(0.45,0.48,0.98), vec3(1.0,0.72,0.82), 0.35) * fres * 0.38;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'rim';
  });
}

export function sway(m: THREE.Material) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed.x += sin(uTime*1.7 + instanceMatrix[3].x*3.0 + instanceMatrix[3].z*2.0) * 0.04;\ntransformed.y += cos(uTime*2.3 + instanceMatrix[3].z*4.0) * 0.018;');
  };
  m.customProgramCacheKey = () => 'sway';
}

export function blob() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: glowTex(), color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

// Animated on the GPU, so 220 motes cost one draw call.
export function motes(color: number) {
  const n = 220, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 30, Math.random() * 5, (Math.random() - 0.6) * 10], i * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: clock, uColor: { value: new THREE.Color(color) } },
    vertexShader: 'uniform float uTime; varying float a; void main(){ vec3 q = position; float s = position.x*7.0 + position.z*3.0; q.x += sin(uTime*0.35+s)*0.5; q.y = mod(q.y + uTime*0.12, 5.0); q.z += cos(uTime*0.27+s)*0.4; a = (0.35+0.65*abs(sin(uTime*1.3+s))) * smoothstep(0.0,0.6,q.y) * (1.0-smoothstep(4.0,5.0,q.y)); vec4 mv = modelViewMatrix*vec4(q,1.0); gl_PointSize = 34.0/-mv.z; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uColor; varying float a; void main(){ float d = 1.0 - smoothstep(0.0, 0.5, length(gl_PointCoord-0.5)); gl_FragColor = vec4(uColor, d*a*0.7); }',
  }));
  pts.frustumCulled = false;
  return pts;
}

export class Rings {
  root = new THREE.Group();
  private geo = new THREE.RingGeometry(0.86, 1, 48);
  emit(at: THREE.Vector3, color: number, size = 1.4) {
    const m = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.position.copy(at);
    m.userData = { t: 0, size };
    this.root.add(m);
  }
  update(dt: number, cam: THREE.Camera) {
    for (const m of [...this.root.children] as THREE.Mesh[]) {
      const k = (m.userData.t += dt * 2.4);
      const mat = m.material as THREE.MeshBasicMaterial;
      if (k >= 1) { this.root.remove(m); mat.dispose(); continue; }
      m.scale.setScalar(0.15 + (1 - (1 - k) ** 3) * m.userData.size);
      mat.opacity = (1 - k) * 0.85;
      m.quaternion.copy(cam.quaternion);
    }
  }
}
