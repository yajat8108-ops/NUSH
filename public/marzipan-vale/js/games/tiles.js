{const g=ROOMS.pairs=room(ROOM.pairs.o,(()=>{const t=woodTex.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,4);return t})());
 const icon=(c,k)=>{c.fillStyle='#fff3da';c.fillRect(0,0,256,256);c.lineWidth=12;c.strokeStyle='#e2b978';c.strokeRect(14,14,228,228);c.translate(128,128);
  const dot=(x,y,r,f)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,7);c.fill()},poly=(pts,f)=>{c.fillStyle=f;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill()},star=(n,a,b,f)=>poly(Array.from({length:n*2},(_,i)=>{const r=i%2?b:a,t=i*Math.PI/n-1.5708;return[Math.cos(t)*r,Math.sin(t)*r]}),f);
  [()=>{dot(0,18,54,'#b9773f');poly([[-64,-6],[0,-56],[64,-6]],'#6d4526');c.fillRect(-6,-74,12,24)},
  ()=>{c.fillStyle='#fbe6c8';c.fillRect(-24,-4,48,70);c.fillStyle='#c4385a';c.beginPath();c.arc(0,4,72,Math.PI,0);c.fill();dot(-30,-28,13,'#fff');dot(22,-44,11,'#fff');dot(40,-14,9,'#fff')},
  ()=>{star(5,78,36,'#f2a92c')},
  ()=>{dot(0,0,66,'#6b63b5');dot(30,-18,56,'#fff3da')},
  ()=>{poly([[0,76],[-62,0],[-54,-40],[-24,-50],[0,-30],[24,-50],[54,-40],[62,0]],'#e0455c');for(let i=0;i<9;i++)dot((i%3-1)*28,(i/3|0)*24-18,5,'#ffe08a')},
  ()=>{c.rotate(.6);c.fillStyle='#57913f';c.beginPath();c.moveTo(0,-82);c.quadraticCurveTo(80,0,0,82);c.quadraticCurveTo(-80,0,0,-82);c.fill();c.fillStyle='#d9efc0';c.fillRect(-3,-60,6,130)},
  ()=>{for(let i=0;i<6;i++)dot(Math.cos(i*1.047)*46,Math.sin(i*1.047)*46,30,'#ee8fb8');dot(0,0,28,'#f7c64a')},
  ()=>{poly([[-62,40],[-44,20],[-40,-30],[-20,-56],[20,-56],[40,-30],[44,20],[62,40]],'#3f86a8');dot(0,54,17,'#e9a93c');dot(0,-60,12,'#3f86a8')},
  ()=>{poly([[-20,-10],[0,-78],[20,-10]],'#e8734a');c.fillStyle='#e8734a';c.fillRect(-52,-14,104,80);c.fillStyle='#fff3da';c.fillRect(-12,22,24,44);c.fillRect(-42,2,24,22);c.fillRect(18,2,24,22)},
  ()=>{dot(0,10,58,'#7fc4c9');poly([[40,10],[82,-26],[82,46]],'#7fc4c9');dot(-26,-4,9,'#2a1712')},
  ()=>{dot(-28,-20,36,'#e05a4f');dot(28,-20,36,'#e05a4f');poly([[-62,-4],[0,70],[62,-4],[0,-20]],'#e05a4f')},
  ()=>{dot(0,24,46,'#8c5fb0');dot(-24,-22,30,'#a478c6');dot(24,-22,30,'#a478c6');c.fillStyle='#57913f';c.fillRect(-4,-76,8,36)}][k]()};
 const faces=Array.from({length:12},(_,k)=>new T.MeshStandardMaterial({color:col('#e4e0da'),map:canvasTex(256,256,c=>icon(c,k)),roughness:.75,envMapIntensity:.4}));
 const backM=new T.MeshStandardMaterial({roughness:.5,map:canvasTex(256,256,c=>{c.fillStyle='#b8485a';c.fillRect(0,0,256,256);c.strokeStyle='#f7d9a0';c.lineWidth=9;c.strokeRect(22,22,212,212);for(let x=55;x<230;x+=49)for(let y=55;y<230;y+=49){c.fillStyle='#f7d9a055';c.beginPath();c.arc(x,y,11,0,7);c.fill()}})});
 const wood=mat('#ffffff',.55,{map:woodTex}),tileG=box(1,.2,1,.07),faceG=new T.PlaneGeometry(.9,.9);
 let tiles=[],open=[],moves=0,found=0,pairs=8,lock=false,hover=null,status,peekUsed=false,timerStart=0,hostReact=0,streak=0,lastTick=0;
 const hud=()=>{const elap=timerStart?Math.floor((performance.now()-timerStart)/1000):0;status.textContent=found===pairs?`All ${pairs} pairs found in ${moves} turns (${elap}s)`:`Pairs ${found}/${pairs} · Turns ${moves}${streak>=2?' · 🔥×'+streak:''}${save.settings?.timerOn?' · '+elap+'s':''}`;const b=save.best['tiles'+pairs];if(b)status.textContent+=` · Best ${b}`};
 function peekAll(){if(peekUsed||lock||found===pairs)return;peekUsed=true;lock=true;if(typeof sCardFlip==='function')sCardFlip();tiles.forEach(t=>{if(!t.done)t.goal=Math.PI});wait(1.7,()=>{tiles.forEach(t=>{if(!t.done&&!open.includes(t))t.goal=0});lock=false})}
 function shuffleRemaining(){if(lock||found===pairs)return;const rem=tiles.filter(t=>!t.done&&!open.includes(t));if(rem.length<2)return;const pos=rem.map(t=>t.o.position.clone()).sort(()=>Math.random()-.5);rem.forEach((t,i)=>{t.o.position.copy(pos[i]);t.vy=2.5;t.air=true});if(typeof sCardFlip==='function')sCardFlip();sClack()}
 function deal(n){pairs=n;tiles.forEach(t=>g.remove(t.o));tiles=[];open=[];moves=found=streak=0;lock=false;peekUsed=false;timerStart=performance.now();lastTick=0;hostReact=0;later=[];
  const ids=[...Array(12).keys()].sort(()=>Math.random()-.5).slice(0,n),deck=ids.concat(ids).sort(()=>Math.random()-.5),cols=n>8?6:4,rows=deck.length/cols,s=n>8?.98:1.14;
  deck.forEach((k,i)=>{const o=new T.Group(),f=new T.Group();o.add(f);M(tileG,wood,null,f);const a=M(faceG,faces[k],[0,-.118,0],f,false);a.rotation.x=Math.PI/2;a.rotation.z=Math.PI;const b=M(faceG,backM,[0,.118,0],f,false);b.rotation.x=-Math.PI/2;
   o.position.set((i%cols-(cols-1)/2)*s,.14,((i/cols|0)-(rows-1)/2)*s+.3);o.scale.setScalar(s/1.14);g.add(o);const t={o,f,k,a:0,va:0,goal:0,y:0,vy:0,wob:0,done:false,air:false};o.userData.tile=t;f.traverse(m=>m.userData.tile=t);tiles.push(t)});hud()}
 function flip(t,up){t.goal=up?Math.PI:0;t.vy=3.1;t.air=true;if(typeof sCardFlip==='function')sCardFlip();else tone(up?330:270,.12,'sine',.07,1.5)}
 function tap(t){if(lock||t.done||open.includes(t))return;flip(t,true);open.push(t);if(open.length<2)return;moves++;const[a,b]=open;
  if(a.k===b.k){found++;streak++;hostReact=1;if(typeof sMatch==='function')sMatch();if(found===pairs){const sec=Math.floor((performance.now()-timerStart)/1000);save.stats.pairsWon=(save.stats.pairsWon||0)+1;if(!save.stats.pairsBestTime||sec<save.stats.pairsBestTime)save.stats.pairsBestTime=sec;record('tiles'+pairs,moves);finish('pairs');awardTrophy('memory_keeper');if(typeof sSqueak==='function')sSqueak('happy');store()}a.done=b.done=true;open=[];wait(.5,()=>{[a,b].forEach(x=>{x.vy=2.4;x.air=true;sparkle(g,V(x.o.position.x,.32,x.o.position.z));burst(g,x.o.position,12,'#ffd36b',1,.04,.9)});found===pairs?sWin():sPop()})}
  else{streak=0;lock=true;hostReact=-1;if(typeof sMiss==='function')sMiss();wait(1,()=>{flip(a,false);flip(b,false);open=[];lock=false})}hud()}
 GAMES.pairs={start(){status=el('div','msg big');ui(status,row(btn('New, 8 pairs',()=>deal(8)),btn('Hard, 12 pairs',()=>deal(12)),btn('👀 Peek',peekAll),btn('🔀 Shuffle',shuffleRemaining),btn('⏱ Timer',()=>{save.settings.timerOn=!save.settings.timerOn;store();hud()})));deal(8)},
  update(dt){if(save.settings?.timerOn&&found<pairs){const sec=Math.floor((performance.now()-timerStart)/1000);if(sec!==lastTick){lastTick=sec;hud()}}
   if(typeof tilesHost!=='undefined'){tilesHost.position.y=hostReact>0?Math.abs(Math.sin(clock*12))*.2:0;tilesHost.rotation.z=hostReact<0?Math.sin(clock*16)*.1:0;if(hostReact!==0)hostReact*=.96}
   tiles.forEach(t=>{t.va+=((t.goal-t.a)*130-t.va*15)*dt;t.a+=t.va*dt;t.f.rotation.z=t.a;
    if(t.air){t.vy-=13*dt;t.y+=t.vy*dt;if(t.y<=0){t.y=0;t.air=false;t.wob=.16;sClack();burst(g,V(t.o.position.x,.06,t.o.position.z),7,'#e9d7bb',.7,.03,.5,.5)}}
    const lift=!t.air&&t===hover&&!t.done?.11:0;t.hy=t.hy||0;t.hv=t.hv||0;t.hv+=((lift-t.hy)*220-t.hv*12)*dt;t.hy+=t.hv*dt;
    t.wob*=Math.exp(-6*dt);t.o.position.y=.14+t.y+Math.max(0,t.hy)+(t.done?-.04:0);t.f.rotation.x=Math.sin(clock*28)*t.wob})},
  point(hit,click){hover=hit&&hit.userData.tile||null;if(click&&hover)tap(hover);return !!hover},
  debug:()=>({tiles,tap,state:()=>({found,pairs,moves,lock})})}}

 {const g=ROOMS.pairs,felt=noiseTex('#3f7a63',['#366b56','#4a8a70'],2200,2,3);
 window.tilesHost=creature('#ffe08a');tilesHost.position.set(4.5,0,-.4);tilesHost.scale.setScalar(.58);tilesHost.rotation.y=-.5;
 // Bow tie & waistcoat accent for the Memory Host
 [-.1,.1].forEach(bx=>M(ball(.09,8),mat('#b8485a',.6),[bx,.74,.68],tilesHost.userData.body,false).scale.set(1.2,.7,.4));
 M(ball(.05,8),mat('#ffd97d',.4),[0,.74,.71],tilesHost.userData.body,false);
 g.add(tilesHost);
 M(box(6.6,.06,5,.02),mat('#ffffff',.95,{map:felt,bumpMap:felt,bumpScale:.02}),[0,0,.3],g,false);
 [-3.33,3.33].forEach(x=>M(box(.12,.09,5.1,.03),gold,[x,.03,.3],g));[-2.23,2.83].forEach(z=>M(box(6.76,.09,.12,.03),gold,[0,.03,z],g));
 candle(g,-4.3,-1.2);candle(g,4.35,2);plant(g,4.6,-1.6,1.1);
 M(cyl(.55,.5,.06,32),porcelain,[-4.4,.04,1.8],g);M(cyl(.34,.24,.4,32),porcelain,[-4.4,.27,1.8],g);M(cyl(.3,.3,.02,32),mat('#8a4a28',.1),[-4.4,.46,1.8],g,false);const h=M(new T.TorusGeometry(.13,.035,10,20),porcelain,[-4.03,.29,1.8],g);blob(g,-4.4,.015,1.8,1.6,1.6,.45)}
