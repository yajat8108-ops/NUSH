/* ---------- game 3: the hat drawer ---------- */
{const g=ROOMS.shop=room(ROOM.shop.o,noiseTex('#c99a7a',['#bd8c6d','#d6ab8c'],500,6,6));
 const HATS=[['Top hat','#3b3550'],['Party cone','#f2b34c'],['Beret','#c4385a'],['Straw hat','#dcb765']];
 const GLASS=[['Round','#3b2a22'],['Square','#1f7a8c'],['Star','#d6458a'],['Monocle','#c79a2e']];
 const CAPE=[['Red','#d23a4e'],['Blue','#3479c9'],['Green','#4f9a54'],['Gold','#e3a82b']];
 const SLOTS=[['Hat',HATS],['Glasses',GLASS],['Cape',CAPE]];
 M(cyl(1.5,1.65,.35,48),mat('#ffffff',.5,{map:woodTex}),[0,.17,0],g);
 M(box(7,4,.3,.1),mat('#c9e0c0',.8),[0,2,-2.4],g);
 [-2.7,2.7].forEach((x,i)=>{M(box(1.4,1.1,.8,.07),mat('#ffffff',.6,{map:woodTex}),[x,.55,-1.2],g);for(let j=0;j<2;j++){M(box(1.2,.4,.05,.03),mat('#b47c50',.6),[x,.3+j*.5,-.77],g);M(ball(.06,8),mat('#e8b54a',.2,{metalness:1}),[x,.3+j*.5,-.7],g)}M(ball(.35),mat(i?'#f7c3b8':'#a9d4f5',.6),[x,1.45,-1.2],g)});
 const friend=creature('#ffd0b0');friend.position.set(0,.34,0);g.add(friend);const body=friend.userData.body;
 const hatG=new T.Group(),glassG=new T.Group();body.add(hatG,glassG);
 function hat(i){free(hatG);hatG.clear();if(i<0)return;const c=HATS[i][1],m=sss(c,.85,.25);const h=new T.Group();hatG.add(h);
  if(i===0){M(cyl(.55,.55,.06),m,null,h);M(cyl(.33,.36,.6),m,[0,.32,0],h);M(cyl(.37,.37,.12),mat('#c4385a',.5),[0,.12,0],h)}
  if(i===1){M(new T.ConeGeometry(.36,.85,32),m,[0,.4,0],h);M(ball(.11),sss('#ff7aa0',.9,.4),[0,.86,0],h)}
  if(i===2){const b=M(ball(.55),m,[.06,.08,0],h);b.scale.set(1,.34,1);b.rotation.z=-.16;M(cyl(.03,.03,.14,8),m,[.1,.3,0],h)}
  if(i===3){const tm=mat(c,.8,{map:temp(noiseTex('#f0d48c',['#d9b35e','#ffe7a8'],900,3,2))});M(cyl(.78,.8,.05),tm,null,h);M(ball(.4),tm,[0,.04,0],h).scale.set(1,.8,1);M(cyl(.4,.41,.1),mat('#4f9a54',.6),[0,.08,0],h)}
  h.position.set(0,1.66,.02);hatG.userData={y:1.4,v:0}}
 function glasses(i){free(glassG);glassG.clear();if(i<0)return;const fm=mat(GLASS[i][1],.3,{metalness:.5});
  const lens=new T.MeshStandardMaterial({color:0xffffff,roughness:.08,metalness:.1,transparent:true,opacity:.28,depthWrite:false});
  const sides=i===3?[1]:[-1,1];sides.forEach(s=>{const e=new T.Group();e.position.set(s*.25,1.17,.82);e.rotation.y=s*.16;glassG.add(e);
   let pts=[];const n=i===1?4:i===2?10:32;for(let k=0;k<n;k++){const a=k/n*Math.PI*2+(i===1?Math.PI/4:Math.PI/2),r=i===2?(k%2?.14:.27):i===1?.26:.2;pts.push(V(Math.cos(a)*r,Math.sin(a)*r,0))}
   const curve=new T.CatmullRomCurve3(pts,true,i===0||i===3?'centripetal':'catmullrom',.02);M(new T.TubeGeometry(curve,96,.022,8,true),fm,null,e);
   const l=M(new T.CircleGeometry(i===2?.17:.18,32),lens,null,e,false);l.scale.z=1});
  if(i<3)M(box(.13,.03,.03,.01),fm,[0,1.2,.87],glassG);else{const c=M(cyl(.008,.008,.75,6),fm,[.52,.83,.72],glassG);c.rotation.z=.25}
  glassG.position.y=.3;glassG.userData={v:0}}
 /* verlet cape */
 const NX=13,NY=15,pts=[],links=[];const capeGeo=new T.PlaneGeometry(1,1,NX-1,NY-1);const capeM=sss('#d23a4e',.75,.35,{side:T.DoubleSide});const cape=M(capeGeo,capeM,null,g);cape.frustumCulled=false;cape.visible=false;
 for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const u=x/(NX-1)-.5,a=-Math.PI/2+u*3.6;const p=V(Math.cos(a)*(.68+y*.028),1.42-y*.085,Math.sin(a)*(.68+y*.028));pts.push({p,q:p.clone(),pin:y===0,home:p.clone()});}
 const link=(a,b)=>links.push([a,b,pts[a].p.distanceTo(pts[b].p)]);
 for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){const i=y*NX+x;if(x<NX-1)link(i,i+1);if(y<NY-1)link(i,i+NX);if(x<NX-1&&y<NY-1){link(i,i+NX+1);link(i+1,i+NX)}if(x<NX-2)link(i,i+2)}
 const clasp=M(new T.TorusGeometry(.56,.035,8,48),mat('#e8b54a',.25,{metalness:1}),[0,1.42,0],body);clasp.rotation.x=Math.PI/2;clasp.visible=false;
 const UP=V(0,1,0),d=V(0,0,0);let acc=0,tick=0;
 function sim(dt,sw){acc=Math.min(acc+dt,.05);const h=1/90;if(acc<h)return;while(acc>=h){acc-=h;tick+=h;
  for(const n of pts){if(n.pin){n.p.copy(n.home).applyAxisAngle(UP,sw);continue}d.copy(n.p).sub(n.q).multiplyScalar(.98);n.q.copy(n.p);n.p.add(d);n.p.y-=4.5*h*h;n.p.z-=(Math.sin(tick*2+n.p.x*3)+1)*.35*h*h}
  for(let k=0;k<5;k++){for(const[a,b,l]of links){const A=pts[a],B=pts[b];d.copy(B.p).sub(A.p);const len=d.length()||1;d.multiplyScalar((len-l)/len*.5);if(!A.pin)A.p.add(d);if(!B.pin)B.p.sub(d)}
   for(const n of pts){if(n.pin)continue;const y=n.p.y,r=y>1.1?.8-(y-1.1)*.4:.86,q=Math.hypot(n.p.x,n.p.z);if(q<r){n.p.x*=r/(q||1);n.p.z*=r/(q||1)}if(y<.04)n.p.y=.04}}}
  const a=capeGeo.attributes.position;for(let i=0;i<pts.length;i++){const n=pts[i].p;a.setXYZ(i,n.x,n.y+.34,n.z)}a.needsUpdate=true;capeGeo.computeVertexNormals()}
 let secret,cur,history,over,spin=0,spinV=0,peek=true;
 const MAX=10;
 function wear(slot,i){cur[slot]=i;sPop();if(slot===0)hat(i);if(slot===1)glasses(i);if(slot===2){cape.visible=clasp.visible=true;capeM.color.copy(col(CAPE[i][1]));spinV+=2.2}render()}
 function guess(){if(over||cur.includes(-1))return;const n=cur.filter((v,i)=>v===secret[i]).length;history.push({c:cur.slice(),n});
  if(n===3){over='win';if(!peek)record('outfit',history.length);finish('shop');sWin();burst(g,V(0,2.4,.6),50,'#ffd36b',1.8,.05,1.5);friend.userData.jump=4}else{n?sPop():sNo();friend.userData.shake=1;if(history.length>=MAX)over='lose'}render()}
 function fresh(){secret=[0,1,2].map(()=>Math.random()*4|0);cur=[-1,-1,-1];history=[];over=null;hat(-1);glasses(-1);cape.visible=clasp.visible=false;spin=spinV=0;render()}
 
 function drawOutfit(g){const P=(pts,f)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=f;g.fill()},
   E=(x,y,a,b,f,rot=0)=>{g.beginPath();g.ellipse(x,y,a,b,rot,0,7);g.fillStyle=f;g.fill()},B=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};
  const[h,gl,cp]=peek||over?secret:[-1,-1,-1];
  if(cp>=0)P([[48,86],[92,86],[126,148],[70,138],[14,148]],CAPE[cp][1]);
  g.beginPath();g.moveTo(70,52);g.bezierCurveTo(112,52,120,142,70,142);g.bezierCurveTo(20,142,28,52,70,52);g.fillStyle='#ffd9bd';g.fill();g.strokeStyle='#c9956f';g.lineWidth=2;g.stroke();
  [56,84].forEach(x=>{E(x,88,6,7,'#fff');E(x,89,3.5,4.5,'#2a1712')});g.strokeStyle='#7a2d33';g.lineWidth=2.5;g.beginPath();g.arc(70,102,7,.2,2.94);g.stroke();
  if(cp>=0){g.strokeStyle='#e8b54a';g.lineWidth=5;g.beginPath();g.moveTo(43,112);g.quadraticCurveTo(70,126,97,112);g.stroke()}
  if(gl>=0){g.strokeStyle=GLASS[gl][1];g.lineWidth=3.5;(gl===3?[84]:[56,84]).forEach(x=>{g.beginPath();if(gl===1)g.rect(x-11,77,22,22);else if(gl===2){for(let k=0;k<10;k++){const a=k*.6283-1.5708,q=k%2?8:17;g.lineTo(x+Math.cos(a)*q,88+Math.sin(a)*q)}g.closePath()}else g.arc(x,88,12,0,7);g.stroke()});
    g.beginPath();if(gl===3){g.moveTo(96,90);g.quadraticCurveTo(110,108,96,126)}else{g.moveTo(66,86);g.lineTo(74,86)}g.stroke()}
  if(h===0){E(70,56,34,7,HATS[0][1]);B(52,18,36,38,HATS[0][1]);B(52,42,36,8,'#c4385a')}
  if(h===1){P([[48,60],[70,6],[92,60]],HATS[1][1]);E(70,8,7,7,'#ff7aa0')}
  if(h===2){E(72,54,36,15,HATS[2][1],-.16);E(76,38,4,6,HATS[2][1])}
  if(h===3){E(70,58,46,11,HATS[3][1]);E(70,48,23,18,HATS[3][1]);B(48,50,44,7,'#4f9a54')}
  if(h<0){g.fillStyle='#c4385a';g.font='800 34px sans-serif';g.textAlign='center';g.fillText('?',70,40);g.fillText('?',22,130);g.fillText('?',118,92)}}
 function showWish(){const open=peek||over;orderCard('shop',open?'Wear this':'Secret outfit',SLOTS.map(([name,list],i)=>open?[(over!=='lose'&&cur[i]===secret[i]&&open?'\u2713 ':'')+list[secret[i]][0]+(i===2?' cape':i===1?' glasses':''),'']:[name+': ?','']),140,160,drawOutfit)}
  let hintText='',hintsLeft=3;
  function giveHint(){
    if(over||hintsLeft<=0)return;
    const wrongSlots=[0,1,2].filter(i=>cur[i]!==secret[i]);
    if(!wrongSlots.length){hintText='Perfect! Check the outfit now!';render();return}
    hintsLeft--;
    const idx=wrongSlots[0];
    const[slotName,list]=SLOTS[idx];
    const targetName=list[secret[idx]][0];
    hintText=hintsLeft===2?`Stylist clue: look closer at ${slotName.toLowerCase()}!`:`Stylist clue: try “${targetName}” for ${slotName.toLowerCase()}!`;
    if(typeof sSqueak==='function')sSqueak('happy');
    render();
  }
  function render(){showWish();const rows=SLOTS.map(([name,list],s)=>row(el('span','lab',name),...list.map(([n,c],i)=>{const b=btn(n,()=>{wear(s,i);if(s===2&&typeof sSwish==='function')sSwish()},cur[s]===i?'on':'',c);b.disabled=!!over;b.setAttribute('aria-pressed',cur[s]===i);return b})));
  const last=history[history.length-1];
  const pips='●'.repeat(history.length)+'○'.repeat(Math.max(0,MAX-history.length));
  const text=over==='win'?`Solved in ${history.length} ${history.length===1?'try':'tries'}!`:over==='lose'?`Out of guesses. It was ${secret.map((v,i)=>SLOTS[i][1][v][0]).join(', ')}.`:last?`${last.n} of 3 right · ${pips}`:peek?'Dress your friend like the picture, then check':`Guess the secret outfit · ${pips}`;
  if(over==='win'){save.stats.hatsSolved=(save.stats.hatsSolved||0)+1;if(!save.stats.hatsFewestGuesses||history.length<save.stats.hatsFewestGuesses)save.stats.hatsFewestGuesses=history.length;awardTrophy('style_icon');store()}
  const b=over?btn('New friend',()=>{hintText='';hintsLeft=3;fresh()},'go'):btn('Check outfit',guess,'go');if(!over)b.disabled=cur.includes(-1);
  const log=el('div','msg',history.map((h,i)=>`${i+1}. ${h.c.map((v,s)=>SLOTS[s][1][v][0]).join(' + ')} → ${'✓'.repeat(h.n)}${'·'.repeat(3-h.n)}`).reverse().slice(0,4).join('  |  '));
  const mode=btn(peek?'Play as a guessing puzzle':'Show me the picture',()=>{peek=!peek;hintText='';hintsLeft=3;fresh()});
  const hintBtn=btn(`💡 Hint (${hintsLeft})`,giveHint);hintBtn.disabled=!!over||hintsLeft<=0;
  ui(el('div','msg big',text),hintText?el('div','msg',hintText):null,...rows,row(b,hintBtn,mode),history.length?log:null,save.best.outfit?el('div','msg',`Best puzzle: ${save.best.outfit} guesses`):null)}
 GAMES.shop={start(){fresh()},
  update(dt){spin+=spinV*dt;spinV+=(-spin*9-spinV*2.2)*dt;const f=friend.userData;f.shake=(f.shake||0)*Math.exp(-3*dt);f.jump=f.jump||0;f.jv=f.jv||0;if(f.jump){f.jv=f.jump;f.jump=0}f.y=f.y||0;if(f.y>0||f.jv>0){f.jv-=11*dt;f.y=Math.max(0,f.y+f.jv*dt);if(!f.y)f.jv=0}
   const yaw=spin+Math.sin(clock*20)*f.shake*.18;friend.rotation.y=yaw;friend.position.y=.34+f.y;
   const h=hatG.userData;if(hatG.children.length){h.v+=((0-h.y)*160-h.v*9)*dt;h.y+=h.v*dt;hatG.position.y=Math.max(-.08,h.y)}
   glassG.position.y*=Math.exp(-10*dt);if(cape.visible){cape.position.y=f.y;sim(dt,yaw)}},
  point(){return false},debug:()=>({wear,guess,state:()=>({secret,cur,history,over})})}}
{const g=ROOMS.shop;
 const stylist=creature('#d4b4f5');stylist.position.set(-3.4,0,.25);stylist.scale.setScalar(.54);stylist.rotation.y=.55;
 // Tiny rose beret & gold scarf for the stylist helper
 const sb=M(ball(.46,12),mat('#c4385a',.75),[.06,1.76,0],stylist.userData.body,false);sb.scale.set(1,.36,1);sb.rotation.z=-.18;
 M(new T.TorusGeometry(.55,.07,8,16),mat('#e8b54a',.6),[0,.72,0],stylist.userData.body,false).rotation.x=Math.PI/2;
 g.add(stylist);
 M(new T.TorusGeometry(1.25,.09,14,64),gold,[0,1.75,-2.15],g);M(new T.CircleGeometry(1.22,48),mat('#dfeaf2',.04,{metalness:1,envMapIntensity:1.2}),[0,1.75,-2.2],g,false);
 for(let i=0;i<15;i++){const x=-3.3+i*.47,f=M(new T.ConeGeometry(.17,.36,3),sss(['#e8607a','#ffd45e','#6fb7d8','#8ecb6e'][i%4],.7,.3),[x,3.45-Math.sin(i/14*Math.PI)*.3,-2.15],g);f.rotation.x=Math.PI}
 M(new T.CircleGeometry(2.5,64).rotateX(-Math.PI/2),mat('#c4586c',.95,{map:noiseTex('#ffffff',['#e8d0d4','#fff0f0'],900,3,3)}),[0,.002,.2],g,false);
 plant(g,-4,.2,1.05);plant(g,4,.2,.9);blob(g,0,.012,0,4.6,4.2,.55);blob(g,0,.352,0,1.8,1.8,.4);[-2.7,2.7].forEach(x=>blob(g,x,.014,-1.1,2.4,1.7,.5))}


