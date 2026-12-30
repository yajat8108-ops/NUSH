/* ---------- game 2: bakery ---------- */
{const g=ROOMS.cake=room(ROOM.cake.o,(()=>{const t=woodTex.clone();t.needsUpdate=true;t.repeat.set(5,4);return t})());
 const O={shape:['Pan',[['Round','#c9c9c9'],['Square','#9fb4c4'],['Heart','#e38a98']]],
  batter:['Batter',[['Vanilla','#f2d384'],['Cocoa','#7a4a2e'],['Berry','#e58a96']]],
  frost:['Frosting',[['Strawberry','#f27d9b'],['Ganache','#46281d'],['Mint','#98d9b4']]],
  top:['Topping',[['Cherries','#c0152f'],['Sprinkles','#4aa3e0'],['Choc chips','#5a3320']]]};
 const KEYS=Object.keys(O),STOP=[-4.2,-2.1,0,2.1,4.2];
 const steel=mat('#cfd3d6',.32,{metalness:.95,roughnessMap:(()=>{const t=canvasTex(256,256,c=>{c.fillStyle='#777';c.fillRect(0,0,256,256);for(let i=0;i<900;i++){c.fillStyle=pick(['#555','#999']);c.fillRect(R(-40,256),R(0,256),R(20,90),1)}for(let i=0;i<500;i++){c.fillStyle='#fff';c.fillRect(R(0,256),pick([R(0,26),R(230,256)]),2,2)}});return t})()});
 const beltT=canvasTex(512,128,c=>{c.fillStyle='#4a423f';c.fillRect(0,0,512,128);for(let x=0;x<512;x+=32){c.fillStyle='#362f2d';c.fillRect(x,0,6,128)}for(let i=0;i<260;i++){c.fillStyle='#ffffff'+pick(['18','28','40']);c.fillRect(R(0,512),R(0,128),R(2,26),R(1,3))}});
 beltT.wrapS=T.RepeatWrapping;beltT.repeat.set(2,1);
 M(box(11,.5,1.9,.1),steel,[0,.25,0],g);M(new T.PlaneGeometry(10.8,1.55).rotateX(-Math.PI/2),mat('#ffffff',.8,{map:beltT}),[0,.511,0],g,false);
 [-.9,.9].forEach(z=>M(cyl(.07,.07,11,16).rotateZ(Math.PI/2),steel,[0,.55,z],g));
 /* tiled back wall */
 const tiles=canvasTex(256,256,c=>{c.fillStyle='#d9c3ab';c.fillRect(0,0,256,256);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){c.fillStyle=pick(['#f2d5c8','#efcfc2','#f5dccf']);c.fillRect(x*85+(y%2)*42+3,y*64+3,79,58)}});tiles.wrapS=tiles.wrapT=T.RepeatWrapping;tiles.repeat.set(7,2.5);
 M(new T.PlaneGeometry(22,8),mat('#ffffff',.35,{map:tiles}),[0,4,-1.8],g,false);
 /* station gantries */
 const coil=mat('#ff6a2a',.4,{emissive:col('#ff5a12'),emissiveIntensity:1});
 STOP.slice(1).forEach((x,i)=>{const c=['#d9dde0','#f7c3b8','#c9e0c0','#f3d9a4'][i];[-.95,.95].forEach(d=>M(box(.13,2.6,.13,.03),steel,[x+d,1.3,-1.05],g));M(box(2,.25,.35,.07),mat(c,.5),[x,2.65,-1.05],g)});
 /* oven */
 M(box(1.7,1.7,.2,.1),mat('#b8485a',.35,{metalness:.3}),[STOP[1]+.0,1.35,-1.35],g);
 for(let i=0;i<4;i++)M(cyl(.035,.035,1.3,10).rotateZ(Math.PI/2),coil,[STOP[1],.9+i*.3,-1.2],g,false);
 const ovenL=new T.PointLight(col('#ff8a3a'),0,3.5);ovenL.position.set(STOP[1],1.6,-.3);g.add(ovenL);
 keep(steel);
 const nozzle=new T.Group();g.add(nozzle);M(cyl(.3,.07,.8,20),sss('#fff1e0',.8,.2),[0,.55,0],nozzle);M(cyl(.07,.04,.18,8),steel,[0,.08,0],nozzle);nozzle.visible=false;

 const outline=(shape,a)=>{const c=Math.cos(a),s=Math.sin(a);if(shape===1){const k=.56/Math.pow(Math.pow(Math.abs(c),6)+Math.pow(Math.abs(s),6),1/6);return[c*k,s*k]}
  if(shape===2){const x=Math.pow(Math.sin(a),3),z=-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/16;return[x*.68,z*.64-.05]}return[c*.62,s*.62]};
 function slab(shape,h,wall=false){const s=new T.Shape();for(let i=0;i<=64;i++){const[x,z]=outline(shape,i/64*Math.PI*2);i?s.lineTo(x,-z):s.moveTo(x,-z)}
  if(wall){const p=new T.Path();for(let i=0;i<=64;i++){const[x,z]=outline(shape,i/64*Math.PI*2);i?p.lineTo(x*.92,-z*.92):p.moveTo(x*.92,-z*.92)}s.holes.push(p)}
  const q=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:!wall,bevelSize:.04,bevelThickness:.05,bevelSegments:3,curveSegments:6});q.rotateX(-Math.PI/2);return q}
 const pores=canvasTex(256,256,c=>{c.fillStyle='#fff';c.fillRect(0,0,256,256);for(let i=0;i<900;i++){c.fillStyle=pick(['#e4d8c8','#d6c6b0','#fff8ec']);c.beginPath();c.arc(R(0,256),R(0,256),R(1,3),0,7);c.fill()}});pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.repeat.set(1.5,1.5);

 let order,made,step,cake,stage,anim=null,cx,vx,goalX,served=0,score=0,sq=0,sqv=0,liquid,topping=[],frostG,msg;
 function newCake(){if(anim&&anim.blobs)anim.blobs.forEach(b=>freeBit(b.m));if(cake){free(cake);g.remove(cake)}cake=new T.Group();g.add(cake);stage=new T.Group();cake.add(stage);cx=STOP[0]-1.6;vx=0;goalX=STOP[0];made={};step=0;anim=null;topping=[];liquid=null;nozzle.visible=false;
  order={};KEYS.forEach(k=>order[k]=Math.random()*3|0);render()}
 function drawCake(g){g.translate(11,-12);g.scale(.85,.85);const sh=order.shape,pts=k=>Array.from({length:64},(_,i)=>{const[x,z]=outline(sh,i/64*6.2832);return[75+x*92*k,z*48*k]});
  const face=(y,k,fill,line)=>{g.beginPath();pts(k).forEach(([x,z],i)=>i?g.lineTo(x,y+z):g.moveTo(x,y+z));g.closePath();g.fillStyle=fill;g.fill();if(line){g.strokeStyle=line;g.lineWidth=1.5;g.stroke()}};
  const layer=(from,to,c,k=1)=>{for(let y=from;y>=to;y--)face(y,k,y===to?c:shade(c,-.1))};
  const shade=(c,d)=>'#'+new T.Color(c).offsetHSL(0,0,d).getHexString();
  const bat=O.batter[1][order.batter][1],fr=O.frost[1][order.frost][1],t=order.top;
  face(108,1.12,'#d9dde0','#aab0b6');
  layer(103,84,bat);layer(83,78,'#d9324f',1.02);layer(77,60,bat);layer(59,53,fr,1.01);face(53,1.01,fr,shade(fr,-.18));
  g.strokeStyle=shade(fr,.14);g.lineWidth=5;g.lineCap='round';[.72,.44,.18].forEach((k,i)=>{face(50-i*3,k,shade(fr,i*.03),shade(fr,.16))});
  if(t===0){[[0,30],[-30,47],[30,47],[-18,62],[18,62],[0,38]].forEach(([x,y])=>{g.fillStyle='#c0152f';g.beginPath();g.arc(75+x,y,7,0,7);g.fill();g.fillStyle='#ffb3bd';g.beginPath();g.arc(73+x,y-2,2,0,7);g.fill()})}
  else{const colors=['#ff4f7b','#ffc400','#2ba8e8','#4cbf45','#ffffff'];for(let i=0;i<(t===1?60:24);i++){const a=i*2.4,q=Math.sqrt((i+.5)/(t===1?60:24))*.78,[x,z]=outline(sh,a),px=75+x*92*q,py=49+z*48*q-(1-q)*8;
    g.save();g.translate(px,py);g.rotate(i*1.7);if(t===1){g.fillStyle=colors[i%5];g.fillRect(-3.5,-1.2,7,2.4)}else{g.fillStyle='#4a2614';g.beginPath();g.moveTo(0,-5);g.lineTo(4.5,3.5);g.lineTo(-4.5,3.5);g.fill()}g.restore()}}}
 function showOrder(){orderCard('cake','Make this cake',KEYS.map((k,i)=>{const n=O[k][1][order[k]][0]+(i?'':' pan');
   return step>i&&!anim||step>i?[(made[k]===order[k]?'\u2713 ':'\u2717 ')+n,'']:[n,step===i?'now':'']}),150,130,drawCake)}
 function render(){
   showOrder();
   const diff=save.settings?.difficulty||'cozy';
   const lvl=Math.floor(score/2)+1;
   const hearts='❤'.repeat(Math.max(0,3-mistakes))+'♡'.repeat(Math.min(3,mistakes));
   const head=el('div','msg',`Lv.${lvl} · ${diff[0].toUpperCase()+diff.slice(1)} · ${hearts} · Score ${score}/${served}`+(save.best.cake?` · Best ${save.best.cake}`:''));
   if(mistakes>=3){
     ui(el('div','msg big',`Shift complete! Served ${score} perfect cake${score===1?'':'s'}.`),row(btn('Start New Shift',()=>{served=score=mistakes=0;msg='';newCake()},'go')),head);
     return;
   }
   if(step<4){const k=KEYS[step];ui(el('div','msg big',`Step ${step+1} of 4: pick the ${O[k][0].toLowerCase()}`),row(...O[k][1].map(([n,c],i)=>{const b=btn(n,()=>choose(i),null,c);b.disabled=!!anim;return b})),head)}
   else if(!msg){ui(el('div','msg big','Your cake is ready!'),row(btn('Send to Courier',serve,'go')),head)}
   else ui(el('div','msg big',msg),row(btn('Next Order',()=>{msg='';newCake()},'go')),head);
 }
 function choose(i){if(anim||step>3)return;const k=KEYS[step];made[k]=i;const c=O[k][1][i][1];sClack();anim={k,t:0,i,c};render()}
 function begin(a){const s=made.shape;
  if(a.k==='shape'){const pan=M(slab(s,.3,true),steel,[0,.52,0],stage);M(slab(s,.03),steel,[0,.52,0],stage);a.pan=pan}
  if(a.k==='batter'){liquid=M(slab(s,.04),sss(a.c,.18,.2,{clearcoat:.6}),[0,.56,0],stage);const p=liquid.geometry.attributes.position;liquid.userData.base=p.array.slice();nozzle.visible=true;nozzle.position.set(cx,2,0);a.blobs=[]}
  if(a.k==='frost'){nozzle.visible=true;const turns=4.2,pts=[];for(let i=0;i<=420;i++){const u=i/420,ang=u*turns*Math.PI*2,r=.9*(1-u*.93),[x,z]=outline(made.shape,ang);pts.push(V(x*r,1.19+u*u*.34,z*r))}
   const curve=new T.CatmullRomCurve3(pts),seg=520,rad=16,q=new T.TubeGeometry(curve,seg,.1,rad,false),p=q.attributes.position;
   for(let j=0;j<=seg;j++){const cp=curve.getPointAt(j/seg);for(let n=0;n<=rad;n++){const id=j*(rad+1)+n,ridge=1+.28*Math.cos(n/rad*Math.PI*2*7+j*.09);p.setXYZ(id,cp.x+(p.getX(id)-cp.x)*ridge,cp.y+(p.getY(id)-cp.y)*ridge,cp.z+(p.getZ(id)-cp.z)*ridge)}}
   q.computeVertexNormals();q.setDrawRange(0,0);const dark=made.frost===1;const m=sss(a.c,dark?.12:.48,dark?.1:.3,dark?{clearcoat:1,clearcoatRoughness:.06}:{});
   frostG=M(q,m,null,stage);a.curve=curve;a.n=seg*rad*6;a.base=M(slab(made.shape,.06),m,[0,1.12,0],stage)}
  if(a.k==='top'){const n=a.i===1?220:a.i===0?7:40;const colors=['#ff6b8a','#ffd84a','#5ec6f0','#8ee07a','#ffffff'];
   const geo=a.i===1?cyl(.012,.012,.07,6):a.i===0?ball(.1,18):new T.ConeGeometry(.05,.07,10);const cm=a.i===0?sss(a.c,.1,.4,{clearcoat:1}):null;
   for(let j=0;j<n;j++){const ang=R(0,6.28),[ex,ez]=outline(made.shape,ang);let r=a.i===0?(j?.62:0):Math.sqrt(Math.random())*.86;let[x,z]=[ex*r,ez*r];if(a.i===0&&j){const q=outline(made.shape,j/6*Math.PI*2);x=q[0]*.66;z=q[1]*.66}
    const m=M(geo,cm||mat(a.i===1?pick(colors):a.c,.3),[x,2.3+R(0,a.i===0?.5:1.2),z],stage);m.rotation.set(R(0,3),R(0,3),R(0,3));
    const rr=Math.hypot(x,z)/.6;topping.push({m,v:0,floor:1.29+Math.max(0,1-rr)*.22+(a.i===0?.1:0)+(j===0&&a.i===0?.08:0),b:0,done:false})}
   // Add celebration candles on Level 2+ cakes!
   if(score>=2){
     const cmCandle=mat('#fff5e6',.6),flM=mat('#ffd25a',.2,{emissive:col('#ff9a22'),emissiveIntensity:3});
     [[-.22,0],[0,-.2],[.22,0]].forEach(([cxp,czp])=>{
       M(cyl(.026,.028,.34,8),cmCandle,[cxp,1.62,czp],stage);
       M(ball(.045,8),flM,[cxp,1.84,czp],stage,false).scale.y=1.45;
     });
   }}}
 function run(a,dt){a.t+=dt;const t=a.t;
  if(a.k==='shape'){a.pan.position.y=.52+Math.max(0,1-t*2.6)*1.8;if(!a.hit&&t>.39){a.hit=true;sClack();sqv=-1.8;nudge(.6);burst(g,V(cx,.55,0),10,'#fff7ea',.8,.03,.5,.4)}return t>.8}
  if(a.k==='batter'){const fill=Math.min(1,t/1.8);if(t<1.8){a.acc=(a.acc||0)+dt*150;for(;a.acc>=1;a.acc--){const b=getBit(liquid.material,g,true);b.position.set(Math.sin(t*5)*.12+cx+R(-.015,.015),2.02-R(0,.2),R(-.015,.015));b.scale.setScalar(R(.06,.085));a.blobs.push({m:b,v:-1})}nozzle.position.x=cx+Math.sin(t*5)*.12}else nozzle.visible=false;
    a.blobs=a.blobs.filter(b=>{b.v-=7*dt;b.m.position.y+=b.v*dt;if(b.m.position.y<.6+fill*.2){freeBit(b.m);return false}return true});
    liquid.scale.set(.6+.3*Math.min(1,fill*1.6),1,.6+.3*Math.min(1,fill*1.6));const p=liquid.geometry.attributes.position,base=liquid.userData.base,amp=.045*(t<1.8?1:Math.exp(-(t-1.8)*3));
    for(let i=0;i<p.count;i++){const x=base[i*3],y=base[i*3+1],z=base[i*3+2],r=Math.hypot(x,z);p.setY(i,y>.02?y+fill*.2+Math.sin(r*22-t*11)*amp*(1-r*.6):y)}p.needsUpdate=true;liquid.geometry.computeVertexNormals();
    if(t<1.8&&Math.random()<dt*12)tone(R(110,160),.07,'sine',.05,1.4);return t>2.7}
  if(a.k==='frost'){ /* first the sponge bakes, then it is piped */
    return false}
  if(a.k==='top'){let all=true;topping.forEach(p=>{if(p.done)return;all=false;p.v-=8*dt;p.m.position.y+=p.v*dt;if(p.m.position.y<p.floor){p.m.position.y=p.floor;if(p.b<1&&p.v<-1){p.v*=-.25;p.b++;if(Math.random()<.15)sPop()}else p.done=true}});return all}}
 /* baking runs when the batter is finished */
 let bake=null;
 function startBake(){const s=made.shape,c=col(O.batter[1][made.batter][1]),golden=c.clone().lerp(c.clone().multiply(col('#e0a05a')),.35);
  const m=sss('#ffffff',.82,.3,{map:pores,bumpMap:grain,bumpScale:.03});m.color.copy(c);const low=M(slab(s,.24),m,[0,.6,0],stage),upper=M(slab(s,.24),m,[0,.89,0],stage);
  const jam=M(slab(s,.04),sss('#d9324f',.2,.3,{clearcoat:1}),[0,.855,0],stage);jam.scale.set(1.02,1,1.02);[low,upper,jam].forEach(o=>o.visible=false);bake={t:0,m,c,golden,low,upper,jam}}
 function runBake(dt){const b=bake;b.t+=dt;const t=b.t;const heat=Math.sin(Math.min(1,t/2)*Math.PI);coil.emissiveIntensity=1+heat*6;ovenL.intensity=heat*2;
  if(t>.15&&!b.low.visible){liquid.visible=false;b.low.visible=true}
  b.low.scale.y=.35+.65*Math.min(1,t/1.2);b.m.color.copy(b.c).lerp(b.golden,Math.min(1,t/1.5));
  if(t>1.5&&!b.upper.visible){b.upper.visible=b.jam.visible=true;stage.children.slice(0,2).forEach(o=>o.visible=false)}
  if(b.upper.visible){b.upper.position.y=.89+Math.max(0,1.95-t)*2.2;if(t>1.95&&!b.hit){b.hit=true;sqv=-2.6;nudge(1);sClack()}}
  if(t>2.6){coil.emissiveIntensity=1;ovenL.intensity=0;bake=null;return true}return false}
 function serve(){served++;const wrong=KEYS.filter(k=>made[k]!==order[k]);if(!wrong.length){score++;save.stats.cakesServed=(save.stats.cakesServed||0)+1;record('cake',score,true);finish('cake');if(score>=5)awardTrophy('master_baker');sWin();if(typeof sSqueak==='function')sSqueak('happy');if(typeof sWagonSqueak==='function')sWagonSqueak();bakeryReact=1;msg=`Just right! (${score} served · ${Math.max(0,3-mistakes)}❤ left)`;burst(g,V(cx,1.6,0),32,'#ffd36b',1.6,.045,1.2)}else{mistakes++;save.stats.cakesBurned=(save.stats.cakesBurned||0)+1;sNo();if(typeof sSqueak==='function')sSqueak('confused');bakeryReact=-1;msg=mistakes>=3?`Shift over! Served ${score} cakes. Tap New Shift to bake again.`:`Mistake (${mistakes}/3): wrong ${wrong.map(k=>O[k][0].toLowerCase()).join(' and ')}.`}courierGo=true;courierX=4.6;goalX=8;store();render()}
 let mistakes=0,bakeryReact=0,courierGo=false,courierX=7.6;
 GAMES.cake={start(){served=score=mistakes=0;msg='';bake=null;bakeryReact=0;courierGo=false;courierX=7.6;coil.emissiveIntensity=1;ovenL.intensity=0;g.children.filter(o=>o.userData.blob).forEach(o=>g.remove(o));newCake()},
  update(dt){if(!cake)return;
   // Baker & courier wagon animations
   if(typeof bakerEgg!=='undefined'){bakerEgg.position.y=bakeryReact>0?Math.abs(Math.sin(clock*12))*.22:0;bakerEgg.rotation.z=bakeryReact<0?Math.sin(clock*18)*.12:0;if(bakeryReact!==0&&Math.abs(goalX-cx)<.2)bakeryReact*=.96}
   if(typeof courierG!=='undefined'){if(courierGo){courierX+=dt*3.8;if(courierX>8.5){courierGo=false;courierX=7.6}}courierG.position.x=courierX;courierG.visible=courierGo||courierX<7.5}
   /* belt with inertia */const ax=(goalX-cx)*14-vx*6.5;vx+=ax*dt;cx+=vx*dt;cake.position.x=cx;if(wide<1.1){const r=ROOM.cake,x=r.o.x+T.MathUtils.clamp(cx,-4.2,4.6);cam.gt.set(x,r.t[1],r.t[2]);cam.gp.set(x,7.2,14)}beltT.offset.x-=vx*dt*.18;
   stage.rotation.z=T.MathUtils.clamp(ax*.0016,-.05,.05);
   sqv+=(-sq*210-sqv*9)*dt;sq+=sqv*dt;const s=T.MathUtils.clamp(sq,-.16,.14);stage.scale.set(1-s*.6,1+s,1-s*.6);stage.position.y=-.52*s;
   const moving=Math.abs(goalX-cx)>.08||Math.abs(vx)>.3;
   if(anim&&!moving){if(!anim.started){anim.started=true;begin(anim);if(anim.k==='batter'&&typeof sBatterPlop==='function')sBatterPlop();if(anim.k==='frost'&&typeof sFrostSquish==='function')sFrostSquish();if(anim.k==='top'&&typeof sSprinkle==='function')sSprinkle()}
     let done=false;
     if(anim.k==='batter'&&anim.baking)done=runBake(dt);
     else if(anim.k==='frost'){anim.t+=dt;const u=Math.min(1,anim.t/2.6);frostG.geometry.setDrawRange(0,(u*anim.n/6|0)*6);anim.base.scale.setScalar(Math.min(1,u*2.5)*.93+.001);
       const p=anim.curve.getPointAt(u);nozzle.position.set(cx+p.x,p.y+.03,p.z);done=u>=1;if(done)nozzle.visible=false}
     else done=run(anim,dt);
     if(done&&anim.k==='batter'&&!anim.baking){anim.baking=true;done=false;startBake();if(typeof sOvenDing==='function')sOvenDing()}
     if(done){anim=null;step++;goalX=step<4?STOP[step]:4.2;if(step===3)goalX=STOP[3];if(step===2)goalX=STOP[2];render()}}},
  point(){return false},debug:()=>({choose,serve,state:()=>({step,busy:!!anim,order,made,served,score,mistakes})})}}

{const g=ROOMS.cake,copper=mat('#d98a5c',.25,{metalness:1});
 // Baker egg character with pleated chef toque, neckerchief & apron beside the oven
 window.bakerEgg=creature('#ffe6cc');bakerEgg.position.set(-4.35,0,-.75);bakerEgg.scale.setScalar(.55);
 M(cyl(.36,.32,.26,14),mat('#ffffff',.8),[0,1.92,0],bakerEgg.userData.body,false);
 M(ball(.38,14),mat('#ffffff',.85),[0,2.14,0],bakerEgg.userData.body,false).scale.y=.72;
 M(new T.TorusGeometry(.55,.07,8,16),mat('#c4385a',.7),[0,.78,0],bakerEgg.userData.body,false).rotation.x=Math.PI/2;
 M(box(.75,.55,.12,.03),mat('#fffaf0',.85),[0,.42,.62],bakerEgg.userData.body,false);
 g.add(bakerEgg);
 // Courier egg character with peaked delivery cap & brass-rimmed wooden wagon
 window.courierG=new T.Group();courierG.position.set(7.6,0,1.1);g.add(courierG);
 const cEgg=creature('#a9d4f5');cEgg.scale.setScalar(.48);
 M(cyl(.4,.38,.16,12),mat('#2f5d8a',.6),[0,1.82,0],cEgg.userData.body,false);
 M(box(.48,.05,.32,.02),mat('#224568',.6),[0,1.76,.26],cEgg.userData.body,false);
 courierG.add(cEgg);
 M(box(.98,.38,.72,.04),mat('#a86f45',.7),[-.85,.32,0],courierG);
 M(box(.92,.06,.66,.02),mat('#7a4b2a',.8),[-.85,.52,0],courierG);
 [-.48,-1.22].forEach(wx=>[-.38,.38].forEach(wz=>{
   M(cyl(.15,.15,.08,12).rotateX(Math.PI/2),mat('#4a3225',.8),[wx,.15,wz],courierG);
   M(cyl(.05,.05,.1,8).rotateX(Math.PI/2),mat('#e8b54a',.25,{metalness:1}),[wx,.15,wz],courierG);
 }));
 [-3.1,-1,1,3.1].forEach(x=>{M(cyl(.008,.008,1.2,6),mat('#4c3a34'),[x,3.75,-.9],g,false);M(new T.ConeGeometry(.34,.3,28,1,true),mat('#d98a5c',.25,{metalness:1,side:T.DoubleSide}),[x,3.05,-.9],g);M(ball(.11,14),mat('#fff0c8',.3,{emissive:col('#ffc46a'),emissiveIntensity:4}),[x,2.95,-.9],g,false)});
 /* work counter in front of the belt */
 M(cyl(.62,.4,.45,32),porcelain,[-3.2,.23,2.3],g);M(ball(.5,24),sss('#f6dc9a',.3,.3),[-3.2,.38,2.3],g).scale.y=.25;const w=M(cyl(.035,.035,1.1,10),mat('#b98255',.5),[-2.75,.75,2.2],g);w.rotation.z=-.75;
 [[-2.1,2.55],[-1.82,2.3],[-1.7,2.68]].forEach(([x,z])=>{const e=M(ball(.15,18),phys('#f3d3b0',{roughness:.35}),[x,.16,z],g);e.scale.y=1.25;blob(g,x,.012,z,.55,.55,.4)});
 M(box(.95,1.05,.65,.22),mat('#e9dcc0',.95),[3.4,.52,2.2],g);M(box(.55,.3,.67,.03),mat('#c4385a',.8),[3.4,.55,2.2],g);
 M(cyl(.14,.14,1.5,20).rotateZ(Math.PI/2),mat('#d9a066',.45),[1.9,.14,2.65],g);[-1,1].forEach(k=>M(cyl(.05,.05,.3,10).rotateZ(Math.PI/2),mat('#a86f45',.5),[1.9+k*.9,.14,2.65],g));
 [[-3.2,2.3,1.8],[3.4,2.2,1.6],[1.9,2.65,2]].forEach(([x,z,k])=>blob(g,x,.012,z,k,k*.7,.45));blob(g,0,.015,0,12.5,3,.5)}
