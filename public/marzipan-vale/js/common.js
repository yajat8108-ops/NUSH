/* ---------- saved progress (v2 schema with safe migration) ---------- */
const DEFAULT_SETTINGS={musicVol:0.7,sfxVol:0.85,difficulty:'cozy',timerOn:false,tutorialSeen:false};
const DEFAULT_STATS={cakesServed:0,cakesBurned:0,pairsWon:0,pairsBestTime:0,hatsSolved:0,hatsFewestGuesses:0,cottageMemories:0,songBestStreak:0};
const DEFAULT_COTTAGE={stonesUnlocked:[],jarHistory:[],jigsawsSolved:[],songDone:false,quizAnswers:{},lettersOpened:[]};
const save={best:{},done:{},settings:{...DEFAULT_SETTINGS},stats:{...DEFAULT_STATS},trophies:[],decor:[],cottage:{...DEFAULT_COTTAGE}};
try{
  const s=JSON.parse(localStorage.getItem('vale-save'));
  if(s){
    Object.assign(save.best,s.best);
    Object.assign(save.done,s.done);
    if(s.settings)Object.assign(save.settings,s.settings);
    if(s.stats)Object.assign(save.stats,s.stats);
    if(Array.isArray(s.trophies))save.trophies=s.trophies;
    if(Array.isArray(s.decor))save.decor=s.decor;
    if(s.cottage)Object.assign(save.cottage,s.cottage);
  }
}catch(e){}
const store=()=>{try{localStorage.setItem('vale-save',JSON.stringify(save))}catch(e){}};
function record(key,n,higher){const b=save.best[key];if(!b||(higher?n>b:n<b)){save.best[key]=n;store()}}
function finish(id){save.done[id]=true;store()}
function awardTrophy(id){if(!save.trophies.includes(id)){save.trophies.push(id);store();if(typeof sWin==='function')sWin();return true}return false}
function setOverlayDuck(on){if(typeof window.setMusicDuck==='function')window.setMusicDuck(!!on)}
const HELP={pairs:'Tap two tiles to turn them over. Matching pairs stay up. Find them all in as few turns as you can.',
 cake:'Follow the order card. Pick the pan, batter, frosting and topping in turn, then send the cake out.',
 shop:'Choose a hat, glasses and cape, then check the outfit. In puzzle mode it is secret, and you have 10 guesses.',
 cottage:'Explore Our Path, pull a daily Memory Jar note, solve jigsaw frames, play Haareya, take the couple quiz, and open letters!'};
let helpOpen=false,keys=false;
/* ---------- camera ---------- */
const camera=new T.PerspectiveCamera(36,1,.1,200);
const cam={p:V(0,11,21),t:V(0,1,-1.5),vp:V(0,0,0),vt:V(0,0,0),gp:V(0,10,18),gt:V(0,1,-1.5)};
let view='village',busy=false,wide=1;
const ROOM={pairs:{o:V(60,0,0),p:[0,9.2,6.4],t:[0,0,.9],w:7},cake:{o:V(90,0,0),p:[0,4.8,9.4],t:[0,1.15,0],w:8},shop:{o:V(120,0,0),p:[0,3.4,9],t:[0,.9,.4],w:5},cottage:{o:V(150,0,0),p:[0,4.6,10.2],t:[0,1.25,-0.3],w:8}};
function goals(){const a=innerWidth/Math.max(1,$('wrap').clientHeight);
 if(view==='village'){const k=Math.max(1,1.35/a);cam.gp.set(0,7.4*k,18*k);cam.gt.set(0,2.3,-2)}
 else{const r=ROOM[view],t=V(...r.t).add(r.o),k=Math.max(1,(r.w/7)*1.15/a);cam.gt.copy(t);cam.gp.set(...r.p).add(r.o).sub(t).multiplyScalar(k).add(t)}}
let quality=1;
function resize(){const w=$('wrap').clientWidth,h=$('wrap').clientHeight,d=Math.min(devicePixelRatio||1,phone?1.0:1.25)*quality;renderer.setPixelRatio(d);renderer.setSize(w,h,false);const W=Math.max(4,w*d|0),H=Math.max(4,h*d|0);if(!window.__mvFast){rt.setSize(W,H);[half,soft].forEach(t=>t.setSize(W>>1,H>>1));[q1,q2].forEach(t=>t.setSize(Math.max(2,W>>2),Math.max(2,H>>2)));[e1,e2].forEach(t=>t.setSize(Math.max(2,W>>3),Math.max(2,H>>3)));}wide=w/h;camera.aspect=wide;
 /* lift the scene above the control tray */
 camera.setViewOffset(w,h,0,view==='village'?h*.02:h*.11,w,h);camera.updateProjectionMatrix();goals()}
addEventListener('resize',resize);
let later=[];const wait=(s,f)=>later.push({s,f,v:view});
function enter(v){if(busy||v===view)return;busy=true;sPop();if(typeof sDoorCreak==='function'&&v!=='village')sDoorCreak();if(typeof window.setSoundScene==='function')window.setSoundScene(v);
 if(v!=='village'&&!calm){const h=HOUSES.find(h=>h.id===v);cam.gt.set(h.x,1,h.z);cam.gp.set(h.x+Math.sin(h.ry)*4,1.7,h.z+Math.cos(h.ry)*4);doors.find(d=>d.h===h).open=true}
 setTimeout(()=>{$('fade').style.opacity=1},calm?0:650);
 setTimeout(()=>{view=v;later=[];show(v);parts.forEach(p=>freeBit(p.m));parts.length=0;doors.forEach(d=>d.open=false);resize();cam.p.copy(cam.gp).add(V(0,.6,1.2));cam.t.copy(cam.gt);cam.vp.set(0,0,0);cam.vt.set(0,0,0);
  const o=v==='village'?V(0,0,0):ROOM[v].o;sun.position.set(o.x-(v==='village'?14:10),v==='village'?7.5:11,o.z+(v==='village'?8:5));sun.target.position.copy(o);
  const s=v==='village'?16:7;Object.assign(sun.shadow.camera,{left:-s,right:s,top:s,bottom:-s});sun.shadow.camera.updateProjectionMatrix();
  post.uniforms.tilt.value=v==='village'?1:.14;$('back').hidden=v==='village';
  $('h').textContent=v==='village'?'Marzipan Vale':HOUSES.find(h=>h.id===v).name;
  $('sub').textContent={village:'Tap a house to step inside',pairs:'Find every matching pair',cake:'Bake the cake on the order card',shop:'Dress up your friend',cottage:'Our cozy memory cottage'}[v];
  $('order').hidden=true;GAMES[v].start();renderer.shadowMap.needsUpdate=true;if(keys)tray.querySelector('button:not(:disabled)')?.focus();$('fade').style.opacity=0;busy=false},calm?380:1050)}
$('back').onclick=()=>enter('village');
function ui(...rows){const a=document.activeElement,was=tray.contains(a)?a.textContent:null;tray.textContent='';rows.forEach(r=>r&&tray.append(r));
 if(HELP[view]){const d=el('details','msg');d.open=helpOpen;d.append(el('summary',null,'How to play'),el('p',null,HELP[view]));d.ontoggle=()=>helpOpen=d.open;tray.append(d)}
 if(was!==null){const b=[...tray.querySelectorAll('button:not(:disabled)')];(b.find(x=>x.textContent===was)||b[0])?.focus()}}
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const row=(...k)=>{const r=el('div','row');r.append(...k);return r};
const btn=(label,fn,cls,swatch)=>{const b=el('button',cls,label);if(swatch){const s=el('span','sw');s.style.background=swatch;b.prepend(s)}b.onclick=fn;return b};

/* ---------- picture card: what to make ---------- */
function orderCard(kind,title,items,w,h,draw){const o=$('order'),c=o.querySelector('canvas'),k=2;o.hidden=false;o.className='card '+kind;c.width=w*k;c.height=h*k;
 const g=c.getContext('2d');g.scale(k,k);draw(g);c.setAttribute('role','img');c.setAttribute('aria-label',title+': '+items.map(i=>i[0]).join(', '));
 o.querySelector('b').textContent=title;const u=o.querySelector('ul');u.textContent='';items.forEach(([text,cls])=>u.append(el('li',cls,text)))}

/* ---------- shared particles ---------- */
const pool=[];
function getBit(m,parent,shade=false){const b=pool.pop()||new T.Mesh(bitG,m);b.material=m;b.scale.setScalar(1);b.castShadow=b.receiveShadow=shade;parent.add(b);return b}
function freeBit(b){if(b.parent){b.parent.remove(b);pool.push(b)}}
const parts=[],bitG=new T.SphereGeometry(1,7,5),bitM={};keep(bitG);
function burst(parent,pos,n,color,spd=1,size=.05,life=.8,grav=2){const mm=bitM[color]||(bitM[color]=mat(color,.6,{emissive:col(color),emissiveIntensity:color==='#ffd36b'?2.5:.1}));for(let i=0;i<n;i++){const m=getBit(mm,parent);m.position.copy(pos);parts.push({m,s:size*R(.6,1.4),v:V(R(-1,1),R(.2,1.2),R(-1,1)).multiplyScalar(spd),l:life,max:life,g:grav})}}
function room(o,top){const g=new T.Group();g.position.copy(o);scene.add(g);
 M(new T.PlaneGeometry(30,24).rotateX(-Math.PI/2),mat('#ffffff',.6,{map:top}),[0,-.02,0],g,false);g.visible=true;return g}

const GAMES={},ROOMS={};
function show(v){village.visible=v==='village';for(const k in ROOMS)ROOMS[k].visible=k===v}
/* ---------- room dressing ---------- */
const gold=mat('#e8b54a',.22,{metalness:1}),porcelain=phys('#e6ddd0',{roughness:.12,clearcoat:1});
function plant(g,x,z,k){const p=new T.Group();p.position.set(x,0,z);p.scale.setScalar(k);g.add(p);M(cyl(.42,.3,.62,24),mat('#c4714c',.7),[0,.31,0],p);M(cyl(.47,.47,.1,24),mat('#d08058',.6),[0,.62,0],p);
 for(let i=0;i<26;i++){const a=i*2.4,r=.1+(i%5)*.085,l=M(ball(.2,10),sss(pick(['#5f9e48','#7ab354','#4c8a46']),.55,.25),[Math.cos(a)*r,.78+(.45-r)*1.1+R(0,.12),Math.sin(a)*r],p);l.scale.set(1,.3,.55);l.rotation.set(R(-.5,.5),-a,R(-.3,.6))}blob(p,0,.02,0,1.5,1.5,.45)}
function candle(g,x,z){M(cyl(.3,.34,.07,24),gold,[x,.04,z],g);M(cyl(.13,.13,.6,18),sss('#fff0d6',.6,.6),[x,.37,z],g);
 M(ball(.055,12),mat('#ffd27a',.4,{emissive:col('#ff9a2a'),emissiveIntensity:7}),[x,.76,z],g,false).scale.y=1.9;const l=new T.PointLight(col('#ffaa55'),.7,5,2);l.position.set(x,1,z);g.add(l);blob(g,x,.02,z,1,1,.45)}
const nudge=v=>{if(!calm)cam.vp.y-=v};
const sparkM=keep(mat('#ffe9a0',.4,{emissive:col('#ffc83d'),emissiveIntensity:3}));
function sparkle(parent,pos){if(calm)return;for(let i=0;i<14;i++){const a=i/14*Math.PI*2,m=getBit(sparkM,parent);m.position.copy(pos);parts.push({m,s:.045,v:V(Math.cos(a)*1.7,0,Math.sin(a)*1.7),l:.55,max:.55,g:0})}}
