GAMES.village={start(){const all=HOUSES.every(h=>save.done[h.id]);festival.visible=all;
 ui(el('div','msg',all?'All four houses finished. The village lanterns are lit for you!':'Four little houses. Tap one, choose below, or press 1, 2, 3 or 4.'),row(...HOUSES.map(h=>btn((save.done[h.id]?'\u2713 ':'')+h.name,()=>enter(h.id),null,h.roof))))}};

/* ---------- input ---------- */
const tmp=V(0,0,0),ray=new T.Raycaster(),ptr=new T.Vector2(),look=V(0,2,6),plane=new T.Plane();let hoverHouse=null,down=null;
function point(e,click){const b=$('c').getBoundingClientRect();ptr.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1);ray.setFromCamera(ptr,camera);
 const d=camera.getWorldDirection(V(0,0,0));plane.setFromNormalAndCoplanarPoint(d,camera.position.clone().addScaledVector(d,camera.position.distanceTo(cam.t)*.6));ray.ray.intersectPlane(plane,look);
 if(busy)return;const set=view==='village'?village.children.filter(o=>o.userData.house):view==='pairs'?scene.children.filter(o=>o.position.x===60):view==='cottage'?ROOMS.cottage.children:[];
 const hit=set.length?ray.intersectObjects(set,true)[0]:null;let can=false;
 if(view==='village'){hoverHouse=hit&&hit.object.userData.house||null;can=!!hoverHouse;if(click&&hoverHouse)enter(hoverHouse.id)}else can=GAMES[view].point(hit&&hit.object,click);
 $('c').style.cursor=can?'pointer':'default'}
let pending=null;$('c').addEventListener('pointermove',e=>{pending=e});
$('c').addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
$('c').addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<14)point(e,true);down=null});

/* ---------- loop ---------- */
let changed=0,clock=0,last=performance.now(),frames=0,spent=0,odd=false;
/* trade resolution for frame rate on slower devices */
function adapt(raw){if(raw>.25)return;frames++;spent+=raw;if(spent<1.5)return;const ms=spent/frames*1000;frames=spent=0;
 const next=ms>24?Math.max(.55,quality-.15):ms<17.5?Math.min(1,quality+.05):quality;if(next!==quality&&performance.now()-changed>5000){changed=performance.now();quality=next;resize()}}
renderer.shadowMap.autoUpdate=false;
function frame(now){const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;adapt(raw);
 if(pending){point(pending,false);pending=null}clock+=dt;wind.value=calm?0:clock;atmosphere(dt,clock);if(festival.visible&&!calm)festival.children.forEach((l,i)=>l.position.y=l.userData.y+Math.sin(clock*1.3+i)*.12);
 /* damped spring arm */
 const k=4.6,ex=Math.exp(-k*dt),spring=(p,v,goal)=>{for(const a of['x','y','z']){const x=p[a]-goal[a],q=(v[a]+k*x)*dt;v[a]=(v[a]-k*q)*ex;p[a]=goal[a]+(x+q)*ex}};
 spring(cam.p,cam.vp,cam.gp);spring(cam.t,cam.vt,cam.gt);camera.position.copy(cam.p);camera.lookAt(cam.t);
 if(view==='village'){ripple.offset.set(clock*.012,clock*.019);flies.forEach(f=>{const u=f.userData,t=clock*.35+u.k;f.position.set(u.cx+Math.sin(t*1.3)*2.2,1+Math.sin(t*3.1)*.35,u.cz+Math.cos(t)*1.6);f.rotation.y=Math.atan2(Math.cos(t*1.3)*2.86,-Math.sin(t)*1.6);const w=Math.sin(clock*16+u.k)*1.05;u.a.rotation.z=w;u.b.rotation.z=-w});
  const pp=pollen.geometry.attributes.position;if(!calm){for(let i=0;i<pp.count;i++){pp.setX(i,((pp.getX(i)+12+dt*(.18+(i%5)*.04))%24)-12);pp.setY(i,pp.getY(i)+Math.sin(clock+i)*dt*.12)}pp.needsUpdate=true}
  smoke.forEach(s=>{const k=(s.userData.k+clock*.09)%1;s.position.set(.9+k*k*1.6+Math.sin(k*9)*.1,3.7+k*2.4,-5);s.scale.setScalar(.5+k*1.8);s.material.opacity=.45*(1-k)*Math.min(1,k*8)})}
 doors.forEach(d=>{const on=hoverHouse===d.h||d.open;d.g.scale.y+=((on&&view==='village'?1.035:1)-d.g.scale.y)*ease(.15,dt);d.door.rotation.y+=((on?-.7:0)-d.door.rotation.y)*ease(.12,dt);d.door.position.x=d.door.rotation.y*.4;const baseEm=d.h.id==='cottage'?.25+Math.min(1,(save.cottage?.stonesUnlocked?.length||0)/8)*1.8:1.3;windowsM[d.h.id].emissiveIntensity+=((on?Math.max(3.0,baseEm+.8):baseEm)-windowsM[d.h.id].emissiveIntensity)*ease(.1,dt)});
 creatures.forEach(c=>{if(!c.parent)return;const u=c.userData,b=Math.sin(clock*2.2+u.phase)*.02;u.body.scale.set(1-b*.6,1+b,1-b*.6);const blink=((clock+u.phase)%4.3)<.12?.12:1;
  u.eyes.forEach(e=>{const local=e.parent.worldToLocal(tmp.copy(look)).sub(e.position);e.rotation.y=T.MathUtils.clamp(Math.atan2(local.x,Math.abs(local.z)),-.45,.45);e.rotation.x=T.MathUtils.clamp(-Math.atan2(local.y,Math.abs(local.z)),-.35,.35);e.scale.y=blink})});
 later=later.filter(l=>{l.s-=dt;if(l.s<=0){l.f();return false}return true});
 GAMES[view].update&&GAMES[view].update(dt);
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l-=dt;p.v.y-=p.g*dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(Math.max(.001,p.s*Math.min(1,p.l/p.max*1.6)));if(p.l<=0){freeBit(p.m);parts.splice(i,1)}}
 sky.position.copy(camera.position);
 if(window.__mvFast){renderer.setRenderTarget(null);renderer.render(scene,camera);stats.calls=renderer.info.render.calls}
 else{odd=!odd;if(view==='cake'&&odd)renderer.shadowMap.needsUpdate=true;renderer.setRenderTarget(rt);renderer.render(scene,camera);stats.calls=renderer.info.render.calls;composite()}
 requestAnimationFrame(frame)}
sun.position.set(-14,7.5,8);resize();renderer.compile(scene,camera);show('village');renderer.shadowMap.needsUpdate=true;cam.p.copy(cam.gp);cam.t.copy(cam.gt);GAMES.village.start();
const stats={calls:0};
function syncRendererTone(){
  if(window.__mvFast){
    renderer.outputEncoding=T.sRGBEncoding;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=0.92;
  } else {
    renderer.outputEncoding=T.LinearEncoding;
    renderer.toneMapping=T.NoToneMapping;
    renderer.toneMappingExposure=1.0;
  }
}
window.__mvFast=true;
try{const savedFx=localStorage.getItem('vale-fast');if(savedFx==='0')window.__mvFast=false;else if(savedFx==='1')window.__mvFast=true}catch(e){}
syncRendererTone();
const gfxBtn=$('gfx');
if(gfxBtn){
  const syncGfx=()=>{gfxBtn.textContent=window.__mvFast?'FX: Fast':'FX: Rich';gfxBtn.setAttribute('aria-pressed',window.__mvFast);gfxBtn.classList.toggle('on',window.__mvFast)};
  syncGfx();
  gfxBtn.onclick=()=>{window.__mvFast=!window.__mvFast;try{localStorage.setItem('vale-fast',window.__mvFast?'1':'0')}catch(e){}syncRendererTone();resize();renderer.shadowMap.needsUpdate=true;syncGfx();gfxBtn.blur()};
}
window.__vale={stats,enter,GAMES,view:()=>view};

/* ---------- Phase 6: Trophies, Stats, Difficulty, Chatter & First-Time Tutorial ---------- */
const TROPHY_DEFS = [
  ['master_baker', '🧁 Master Baker', 'Serve 5 perfect cakes', () => [Math.min(5, save.stats.cakesServed || 0), 5]],
  ['memory_keeper', '🃏 Memory Keeper', 'Win 3 Keepsake Tiles boards', () => [Math.min(3, save.stats.pairsWon || 0), 3]],
  ['style_icon', '🎩 Style Icon', 'Solve 3 Hat Drawer outfits', () => [Math.min(3, save.stats.hatsSolved || 0), 3]],
  ['haareya_virtuoso', '🎹 Haareya Virtuoso', 'Play all 4 Haareya phrases', () => [Math.min(4, save.stats.songBestStreak || 0), 4]],
  ['all_lights_lit', '🏡 All Lights Lit', 'Unlock all 8 Our Path stones', () => [Math.min(8, save.cottage?.stonesUnlocked?.length || 0), 8]],
];
const CHATTER_LINES = [
  'The bakery smells so good today!',
  'Have you pulled your daily Memory Jar note yet?',
  'Try playing Haareya inside the Memory Cottage!',
  'I think the pond ripples sound peaceful.',
  'Shh… the Hat Drawer stylist gives great clues!',
  'Every stone on Our Path hides a real memory.',
];
let chatterToast = null;
function showChatter() {
  if (!chatterToast) { chatterToast = el('div', 'card'); chatterToast.style.cssText = 'position:absolute;top:68px;left:50%;transform:translateX(-50%);padding:6px 14px;font-size:13px;font-weight:700;z-index:25;pointer-events:none;transition:opacity .3s'; $('wrap').appendChild(chatterToast); }
  chatterToast.textContent = '🥚 ' + CHATTER_LINES[Math.floor(Math.random() * CHATTER_LINES.length)];
  chatterToast.style.opacity = '1';
  if (typeof sSqueak === 'function') sSqueak('happy');
  clearTimeout(showChatter._t);
  showChatter._t = setTimeout(() => { if (chatterToast) chatterToast.style.opacity = '0'; }, 2800);
}
function openMetaModal(mode = 'meta') {
  let m = $('metaModal');
  if (!m) { m = el('div', 'cottage-modal'); m.id = 'metaModal'; $('wrap').appendChild(m); }
  if (typeof setOverlayDuck === 'function') setOverlayDuck(true);
  m.textContent = '';
  const card = el('div', 'card cottage-card');
  const hdr = el('div', 'cottage-hdr');
  hdr.append(el('h2', null, mode === 'tutorial' ? 'Welcome to Marzipan Vale' : 'Village Guide & Trophies'));
  hdr.append(btn('Close', () => { m.hidden = true; if (typeof setOverlayDuck === 'function') setOverlayDuck(false); }, 'on'));
  card.append(hdr);
  if (mode === 'tutorial') {
    card.append(
      el('p', 'cottage-text', 'Four cozy houses live in this little valley. Tap any house (or press 1–4) to step inside!'),
      el('div', 'cottage-note-chip', '1. Keepsake Tiles — match wooden cards & use Peek.'),
      el('div', 'cottage-note-chip', '2. Crumb & Whisk — bake cakes before the courier rolls out.'),
      el('div', 'cottage-note-chip', '3. The Hat Drawer — guess outfits with your stylist helper.'),
      el('div', 'cottage-note-chip', '4. Memory Cottage — Our Path, Memory Jar, Jigsaw, Haareya, Quiz & Letters.'),
      row(btn('Let’s explore!', () => { save.settings.tutorialSeen = true; store(); m.hidden = true; if (typeof setOverlayDuck === 'function') setOverlayDuck(false); }, 'go'))
    );
  } else {
    const diffRow = row(
      el('span', 'lab', 'Difficulty'),
      ...['cozy', 'classic', 'rush'].map(d => btn(d[0].toUpperCase() + d.slice(1), () => { save.settings.difficulty = d; store(); openMetaModal('meta'); }, save.settings.difficulty === d ? 'on' : ''))
    );
    const st = save.stats || {};
    const statsGrid = el('div', 'cottage-grid');
    [
      `🧁 Cakes served: ${st.cakesServed || 0}`,
      `🃏 Pairs won: ${st.pairsWon || 0}`,
      `⏱ Best pairs: ${st.pairsBestTime ? st.pairsBestTime + 's' : '—'}`,
      `🎩 Outfits solved: ${st.hatsSolved || 0}`,
      `🏡 Memories lit: ${st.cottageMemories || 0}`,
      `🎹 Song streak: ${st.songBestStreak || 0}`,
    ].forEach(txt => statsGrid.append(el('div', 'cottage-note-chip', txt)));
    const tList = el('div', 'cottage-notes');
    TROPHY_DEFS.forEach(([id, title, desc, progFn]) => {
      const has = save.trophies.includes(id);
      const [curV, maxV] = progFn();
      const pct = Math.round((curV / Math.max(1, maxV)) * 100);
      const chip = el('div', 'cottage-note-chip');
      chip.append(el('div', null, `${has ? '🏆' : '🔒'} ${title} (${curV}/${maxV}) — ${desc}`));
      const bar = el('div', 'trophy-bar');
      const fill = document.createElement('i');
      fill.style.width = `${pct}%`;
      bar.append(fill);
      chip.append(bar);
      tList.append(chip);
    });
    const decoRow = el('div', 'cottage-note-chip', `✨ Village lanterns unlock automatically when all 4 houses are completed (${HOUSES.filter(h => save.done[h.id]).length}/4 done).`);
    card.append(diffRow, statsGrid, tList, decoRow, row(btn('💬 Villager Chatter', showChatter), btn('Replay Tutorial', () => openMetaModal('tutorial'))));
  }
  m.appendChild(card);
  m.hidden = false;
}
if ($('statsBtn')) $('statsBtn').onclick = () => { if (typeof sPop === 'function') sPop(); openMetaModal('meta'); };
if (!save.settings.tutorialSeen) {
  setTimeout(() => { if (view === 'village' && !save.settings.tutorialSeen) openMetaModal('tutorial'); }, 900);
}
requestAnimationFrame(frame);
addEventListener('pointerdown',()=>keys=false);
addEventListener('keydown',e=>{keys=true;if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(view==='village'&&HOUSES[e.key-1])enter(HOUSES[e.key-1].id);else if(e.key==='Escape')enter('village')});
