/* ---------- scene, sky, light ---------- */
const scene=new T.Scene();
scene.fog=new T.Fog(col('#e7dfcf'),38,95);
const sky=new T.Mesh(ball(120,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uT:wind,uD:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:`varying vec3 p;uniform float uT,uD;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 q){float a=.5,s=0.;for(int k=0;k<5;k++){s+=a*n(q);q*=2.03;a*=.5;}return s;}
void main(){
  vec3 d=normalize(p);
  float elev=clamp(d.y,0.,1.);
  // Warm cream-peach horizon -> serene soft sky blue clearly visible above the hills
  vec3 horizon=vec3(.98,.90,.80);
  vec3 midBlue=vec3(.52,.76,.97);
  vec3 zenith=vec3(.28,.55,.88);
  vec3 c=mix(horizon,midBlue,smoothstep(.0,.075,elev));
  c=mix(c,zenith,smoothstep(.08,.36,elev));
  // Soft layered sunlit cumulus clouds positioned in the visible sky band
  vec2 q=d.xz/(max(d.y,0.)+.11)*.62+vec2(uT*.008,0.);
  float baseC=fbm(q);
  float detailC=fbm(q*2.1+vec2(.4,.2));
  float mask=smoothstep(.46,.74,baseC*.8+detailC*.25)*smoothstep(.005,.055,d.y);
  vec3 cloudShade=vec3(.82,.85,.94);
  vec3 cloudLit=vec3(1.,.98,.94);
  vec3 cloudCol=mix(cloudShade,cloudLit,smoothstep(.40,.80,fbm(q+vec2(.09,.06))));
  c=mix(c,cloudCol,mask*.92);
  // Subtle low warm sun glow on left-back horizon
  vec3 sunDir=normalize(vec3(-.72,.24,-.65));
  float sDot=max(dot(d,sunDir),0.);
  c+=vec3(1.,.86,.62)*pow(sDot,18.)*.28;
  c+=vec3(1.,.95,.84)*pow(sDot,160.)*.55;
  // Night/dusk tint for festival reward state
  c=mix(c,c*vec3(.34,.32,.60),uD);
  gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
}`}));
scene.add(sky);
const hemi=new T.HemisphereLight(col('#8fc2ff'),col('#564a42'),.46);scene.add(hemi);
const sun=new T.DirectionalLight(col('#ffc980'),1.78);sun.castShadow=true;
sun.shadow.mapSize.setScalar(phone?1024:2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.035;sun.shadow.radius=4;
Object.assign(sun.shadow.camera,{left:-18,right:18,top:18,bottom:-18,near:1,far:65});scene.add(sun,sun.target);
// Cool sky bounce into shadows for warm-key / cool-shadow diorama contrast
const fill=new T.DirectionalLight(col('#9ec6ff'),.22);fill.position.set(12,7,10);scene.add(fill);
/* small environment for reflections */
{const es=new T.Scene();es.add(new T.Mesh(ball(20),new T.MeshBasicMaterial({side:T.BackSide,color:col('#a8bfd6')})));
[[0,12,0,'#fff3df',7],[-12,3,-6,'#ffb870',5],[12,5,8,'#dceaff',5],[0,-12,0,'#6b4a33',9]].forEach(a=>M(ball(a[4]),new T.MeshBasicMaterial({color:col(a[3])}),[a[0],a[1],a[2]],es,false));
const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}

/* ---------- characters ---------- */
function creature(color){
 const g=new T.Group(),body=new T.Group();g.add(body);
 const fur=sss(color,.92,.55,{envMapIntensity:.25});
 const prof=[[0,0],[.55,.02],[.78,.3],[.76,.75],[.64,1.2],[.46,1.55],[.22,1.74],[0,1.8]].map(p=>new T.Vector2(p[0],p[1]));
 M(new T.LatheGeometry(prof,40),fur,null,body);
 const leaf=mat('#69a64c',.6);
 M(cyl(.025,.035,.3,8),leaf,[0,1.9,0],body);
 [-1,1].forEach(s=>{const l=M(ball(.14,16),leaf,[s*.13,2.05,0],body);l.scale.set(1,.32,.6);l.rotation.z=s*.5;
  M(ball(.16),fur,[s*.34,.08,.45],body).scale.set(1,.6,1.3);M(ball(.14),fur,[s*.74,.7,.1],body).scale.set(.7,1.4,.8);
  M(ball(.09,12),mat('#ff8f9e',.9),[s*.4,.98,.6],body,false).scale.set(1,.6,.35)});
 const eyes=[];[-1,1].forEach(s=>{const e=new T.Group();e.position.set(s*.24,1.17,.6);body.add(e);
  M(ball(.16),phys('#fffaf2',{roughness:.08,clearcoat:1}),null,e,false);
  M(ball(.095,16),phys('#2a1712',{roughness:.03,clearcoat:1}),[0,0,.1],e,false);
  M(ball(.026,8),new T.MeshBasicMaterial({color:0xffffff}),[.035,.04,.19],e,false);eyes.push(e)});
 const mouth=M(new T.TorusGeometry(.09,.018,8,20,Math.PI),mat('#7a2d33',.6),[0,.9,.74],body,false);mouth.rotation.z=Math.PI;
 g.userData={body,eyes,phase:R(0,6)};creatures.push(g);return g;
}
const creatures=[];

/* ---------- village ---------- */
const village=new T.Group();scene.add(village);
const ground=(x,z)=>{const d=Math.hypot(x,z);const k=Math.max(0,d-9);return k*k*.003*(1+.6*Math.sin(x*.4)*Math.cos(z*.33))*(z>6?0:1)};
{const g=new T.PlaneGeometry(80,80,90,90);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,ground(p.getX(i),p.getZ(i)));g.computeVertexNormals();
M(g,mat('#ffffff',.95,{map:noiseTex('#6f9b45',['#628c3c','#7fab4f','#8cae52','#5d8740'],900,6,10)}),null,village,false)}
const dummy=new T.Object3D();
function scatter(geo,m,n,place,cast=false,parent=village){const im=new T.InstancedMesh(geo,m,n);for(let i=0;i<n;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);const c=place(dummy,i);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);if(c)im.setColorAt(i,col(c))}im.castShadow=cast;im.receiveShadow=true;im.frustumCulled=false;parent.add(im);return im}
const HOUSES=[{id:'pairs',name:'Keepsake Tiles',x:-6.8,z:-2,ry:.48,wall:'#f3d9a4',roof:'#4f7fa8'},
 {id:'cake',name:'Crumb and Whisk',x:-2.3,z:-4.8,ry:.16,wall:'#f7c3b8',roof:'#b8485a'},
 {id:'shop',name:'The Hat Drawer',x:2.3,z:-4.8,ry:-.16,wall:'#c9e0c0',roof:'#7a5a9c'},
 {id:'cottage',name:'Memory Cottage',x:6.8,z:-2,ry:-.48,wall:'#f6e3dc',roof:'#c96f5b'}];
const onPath=(x,z)=>Math.abs(Math.hypot(x,z*1.15)-3.6)<.8||HOUSES.some(h=>{const t=Math.max(0,Math.min(1,(x*h.x+z*h.z)/(h.x*h.x+h.z*h.z)));return Math.hypot(x-h.x*t,z-h.z*t)<.7&&t>.3});
const POND={x:-6.3,z:3.9};
const clear=(x,z)=>Math.hypot(x-POND.x,(z-POND.z)*1.35)>2&&!onPath(x,z)&&!HOUSES.some(h=>Math.hypot(x-h.x,z-h.z)<2.2);
function spot(a,b){let x,z,i=0;do{const r=R(a,b),t=R(0,6.283);x=Math.cos(t)*r;z=Math.sin(t)*r}while(!clear(x,z)&&i++<30);return[x,z]}
const blade=new T.PlaneGeometry(.09,.45,1,3);blade.translate(0,.22,0);{const p=blade.attributes.position;for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-p.getY(i)*2))}
{const p=blade.attributes.position,c=[];for(let i=0;i<p.count;i++){const k=p.getY(i)/.45;c.push(.38+k*.95,.42+k*.9,.34+k*.6)}blade.setAttribute('color',new T.Float32BufferAttribute(c,3))}
scatter(blade,sway(mat('#ffffff',.78,{side:T.DoubleSide,vertexColors:true}),.55),innerWidth<700?1800:3600,d=>{const[x,z]=spot(0,22);if(Math.hypot(x,z)<3)d.scale.y=.5;d.position.set(x,ground(x,z),z);d.rotation.y=R(0,6);d.scale.multiplyScalar(R(.65,1.35));return pick(['#78a94a','#88b852','#69983f','#9ec05c'])});
const clumps=Array.from({length:28},()=>spot(4.6,13));
const stem=new T.ConeGeometry(.05,.55,5);stem.translate(0,.3,0);
scatter(stem,sway(mat('#ffffff',.8),.3),420,(d,i)=>{const c=clumps[i%28],x=c[0]+R(-.45,.45),z=c[1]+R(-.45,.45);d.position.set(x,ground(x,z),z);d.rotation.set(R(-.25,.25),0,R(-.25,.25));return pick(['#8e6fd0','#a98be0','#7458b8'])});
const stone=new T.IcosahedronGeometry(.19,1);stone.scale(1,.35,1);
{const pts=[];for(let x=-7;x<=7;x+=.34)for(let z=-5;z<=5;z+=.34){const a=x+R(-.07,.07),b=z+R(-.07,.07);if(onPath(a,b))pts.push([a,b])}
const wet=noiseTex('#999',['#333','#ddd'],120,22,1);
scatter(stone,mat('#ffffff',.85,{roughnessMap:wet,bumpMap:grain,bumpScale:.035}),pts.length,(d,i)=>{const[x,z]=pts[i];d.position.set(x,.03,z);d.rotation.y=R(0,6);d.scale.set(R(.8,1.15),R(.8,1.2),R(.8,1.15));return Math.random()<.16?'#7d9150':pick(['#b9a892','#a39382','#c9b9a0','#968779'])})}
function willow(x,z,s){const g=new T.Group();g.position.set(x,ground(x,z),z);g.scale.setScalar(s);village.add(g);
 M(cyl(.18,.38,2.4,10),mat('#7a5438',.9),[0,1.2,0],g);
 const lf=new T.CircleGeometry(.14,7);lf.scale(.75,1.9,1);lf.translate(0,-.25,0);
 scatter(lf,sway(mat('#ffffff',.8,{side:T.DoubleSide}),.35),420,d=>{const a=R(0,6.283),q=Math.random(),r=Math.sqrt(q)*1.8;d.position.set(Math.cos(a)*r,3.5-q*1.1-R(0,1.1)*(q>.5?1:.3),Math.sin(a)*r);d.rotation.set(R(-.3,.3),R(0,6),R(-.3,.3));d.scale.set(1.2,R(.8,1.8),1.2);return pick(['#86b153','#9cc15e','#6f9a46','#b3c968'])},false,g)}
[[-10,-5,1.25],[10.2,-4,1.1],[-3.4,-9,1.4],[4.2,-9.5,1.2],[-10,4,.9],[9.8,4.5,1]].forEach(a=>willow(...a));
const doors=[],windowsM={},smoke=[];
const timberTex=c=>canvasTex(256,256,g=>{g.fillStyle=c;g.fillRect(0,0,256,256);for(let i=0;i<1400;i++){g.fillStyle=pick(['#ffffff22','#00000010']);g.fillRect(R(0,256),R(0,256),R(2,8),2)}
 for(let i=0;i<150;i++){const e=pick([0,1,2,3]),x=e<2?R(0,256):e==2?R(0,12):R(244,256),y=e>1?R(0,256):e==0?R(0,10):R(236,256);g.fillStyle=pick(['#a97449','#8d5f3c']);g.beginPath();g.ellipse(x,y,R(1,7),R(1,3),R(0,3),0,7);g.fill()}});
HOUSES.forEach(h=>{const g=new T.Group();g.position.set(h.x,0,h.z);g.rotation.y=h.ry;village.add(g);g.userData.house=h;
 {const t=timberTex(h.wall);t.repeat.set(.4,.4);t.offset.set(.5,.5);M(box(3,2.1,2.4,.12),ao(mat('#ffffff',.72,{map:t,bumpMap:t,bumpScale:.025})),[0,1.05,0],g)}
 const beam=ao(mat('#8a5a3a',.8,{map:woodTex}));
 [-1.45,1.45].forEach(x=>M(box(.16,2.15,.16,.03),beam,[x,1.08,1.2],g));M(box(3.1,.16,.16,.03),beam,[0,2.08,1.22],g);
 const s=new T.Shape();s.moveTo(-1.85,0);s.lineTo(0,1.5);s.lineTo(1.85,0);s.lineTo(-1.85,0);
 const rg=new T.ExtrudeGeometry(s,{depth:2.5,bevelEnabled:true,bevelSize:.07,bevelThickness:.07});rg.translate(0,0,-1.25);M(rg,mat(h.roof,.65,{bumpMap:grain,bumpScale:.04}),[0,2.1,0],g);
 scatter(box(.42,.07,.25,.025),mat('#ffffff',.5,{bumpMap:grain,bumpScale:.03}),110,(o,n)=>{const r=n/22|0,k=n%22,i=k>>1,d=k&1?1:-1;o.position.set(d*(1.75-r*.36),2.24+r*.29,-1.25+i*.25+(r%2)*.08);o.rotation.z=-d*.68;return '#'+new T.Color(h.roof).offsetHSL(R(-.015,.015),0,R(-.07,.07)).getHexString()},false,g);
 M(box(.4,1,.4,.05),mat('#a96652',.9),[.9,3.1,-.4],g);
 const door=M(box(.75,1.25,.14,.05),mat('#ffffff',.6,{map:woodTex}),[0,.63,1.26],g);M(ball(.06,10),mat('#e8b54a',.25,{metalness:1}),[.22,.6,1.36],g);
 const wm=mat('#ffe2a0',.2,{emissive:col('#ffb648'),emissiveIntensity:h.id==='cottage'?.25:1.3});windowsM[h.id]=wm;
 [-.95,.95].forEach(x=>{M(box(.6,.6,.08,.04),beam,[x,1.2,1.23],g);M(box(.46,.46,.06,.03),wm,[x,1.2,1.27],g,false);M(box(.05,.46,.03,.01),beam,[x,1.2,1.31],g,false);M(box(.7,.16,.22,.04),beam,[x,.82,1.32],g);for(let i=0;i<6;i++)M(ball(.07,8),mat(pick(['#e8607a','#fff0b0','#c78be0']),.8),[x-.27+i*.108,.95,1.36],g,false)});
 const sign=M(box(1.9,.46,.1,.05),mat('#ffffff',.7),[0,1.88,1.36],g);
 M(new T.PlaneGeometry(1.82,.4),new T.MeshStandardMaterial({roughness:.7,map:canvasTex(512,112,(c,w,hh)=>{c.fillStyle='#fff3da';c.fillRect(0,0,w,hh);c.fillStyle='#4a2c22';c.textAlign='center';c.textBaseline='middle';c.font='800 58px "Baloo 2", Trebuchet MS';c.fillText(h.name,w/2,hh/2+4,w-30)})}),[0,1.88,1.42],g,false);
 g.traverse(o=>o.userData.house=h);doors.push({h,g,door})});
for(let i=0;i<14;i++){const s=M(ball(.16,10),new T.MeshStandardMaterial({color:col('#fff5ea'),transparent:true,opacity:.5,roughness:1,depthWrite:false}),null,village,false);s.userData={k:i/14};smoke.push(s)}
[['#ffb3a7',-2,1.2],['#a9d4f5',2.3,.6],['#ffe08a',.2,2]].forEach(a=>{const c=creature(a[0]);c.position.set(a[1],0,a[2]);c.scale.setScalar(.55);village.add(c)});
const pollen=(()=>{const n=350,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=R(-12,12);p[i*3+1]=R(.3,6);p[i*3+2]=R(-9,9)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
const o=new T.Points(g,new T.PointsMaterial({size:.075,map:canvasTex(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'#fff0');c.fillStyle=q;c.fillRect(0,0,32,32)}),color:col('#fff2bd'),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));village.add(o);return o})();

/* ---------- extra scenery ---------- */
const glowTex=canvasTex(64,64,c=>{const q=c.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'#fff');q.addColorStop(.45,'#fff8');q.addColorStop(1,'#fff0');c.fillStyle=q;c.fillRect(0,0,64,64)});
const shadeM={};
function blob(parent,x,y,z,w,d,op=.34){const m=shadeM[op]||(shadeM[op]=new T.MeshBasicMaterial({map:glowTex,color:0x1a0d08,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));const o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,y,z);parent.add(o);return o}
/* subtle contact shadow under each willow trunk */
[[-10,-5,1.25],[10.2,-4,1.1],[-3.4,-9,1.4],[4.2,-9.5,1.2],[-10,4,.9],[9.8,4.5,1]].forEach(([x,z,s])=>blob(village,x,ground(x,z)+.03,z,2.3*s,2.1*s,.38));
window.syncVillageCottageGlow=function(p){if(windowsM.cottage)windowsM.cottage.emissiveIntensity=.25+p*2.1};
doors.forEach(d=>blob(d.g,0,.025,0,5,4.2,.5));
village.children.filter(o=>o.userData.body).forEach(c=>blob(village,c.position.x,.04,c.position.z,1.3,1.3,.45));
/* far woodland: instanced storybook pine trees with trunks & tiered crowns (3 draw calls total!) */
{const tc=150,tp=[];
 for(let i=0;i<tc;i++){let x,z;do{x=R(-34,34);z=R(-34,3.5)}while(Math.hypot(x,z)<13.5);
  tp.push({x,z,y:ground(x,z),k:R(.65,1.45),ry:R(0,6.283),c:pick(['#467346','#518049','#5d8c4d','#3f6942','#6c9452'])})}
 const trunkG=cyl(.09,.15,1.0,6);trunkG.translate(0,.5,0);
 scatter(trunkG,mat('#704e36',.9),tc,(o,i)=>{const t=tp[i];o.position.set(t.x,t.y,t.z);o.scale.set(t.k,t.k,t.k);o.rotation.y=t.ry});
 const lowG=new T.ConeGeometry(.95,1.9,7);lowG.translate(0,1.55,0);
 scatter(lowG,mat('#ffffff',.9),tc,(o,i)=>{const t=tp[i];o.position.set(t.x,t.y,t.z);o.scale.set(t.k,t.k,t.k);o.rotation.y=t.ry;return t.c});
 const topG=new T.ConeGeometry(.68,1.55,7);topG.translate(0,2.5,0);
 scatter(topG,mat('#ffffff',.88),tc,(o,i)=>{const t=tp[i];o.position.set(t.x,t.y,t.z);o.scale.set(t.k,t.k,t.k);o.rotation.y=t.ry;return '#'+new T.Color(t.c).offsetHSL(0,0,.05).getHexString()})}
/* daisies */
{const n=420,at=Array.from({length:n},()=>spot(3,13));
 scatter(new T.SphereGeometry(.07,7,4),mat('#ffffff',.6),n,(o,i)=>{const[x,z]=at[i];o.position.set(x,ground(x,z)+.2,z);o.scale.y=.3;return pick(['#fff8ee','#fff8ee','#ffc2d4','#ffe27a'])});
 scatter(new T.SphereGeometry(.028,6,4),mat('#f4b426',.5),n,(o,i)=>{const[x,z]=at[i];o.position.set(x,ground(x,z)+.225,z)})}
/* mushrooms */
{const at=Array.from({length:28},()=>spot(4,12)),k=at.map(()=>R(.6,1.3));
 scatter(cyl(.04,.06,.2,8),mat('#f6ead6',.8),28,(o,i)=>{o.position.set(at[i][0],ground(...at[i])+.1*k[i],at[i][1]);o.scale.setScalar(k[i])},true);
 scatter(new T.SphereGeometry(.14,14,8,0,6.29,0,Math.PI/2),mat('#c83c3c',.35),28,(o,i)=>{o.position.set(at[i][0],ground(...at[i])+.17*k[i],at[i][1]);o.scale.setScalar(k[i])},true)}
/* lily pond */
const ripple=canvasTex(256,256,(c,w,h)=>{const d=c.createImageData(w,h),f=6.2832/256;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,dx=Math.cos(x*f*5+y*f*2)+.6*Math.cos(x*f*3-y*f*7),dy=Math.cos(y*f*6-x*f)+.6*Math.cos(x*f*8+y*f*4);d.data[i]=128+dx*34;d.data[i+1]=128+dy*34;d.data[i+2]=255;d.data[i+3]=255}c.putImageData(d,0,0)});
ripple.encoding=T.LinearEncoding;ripple.wrapS=ripple.wrapT=T.RepeatWrapping;ripple.repeat.set(2,2);
{const w=M(new T.CircleGeometry(1.7,48),mat('#2f7f86',.06,{metalness:.55,normalMap:ripple,envMapIntensity:1.6}),[POND.x,.05,POND.z],village,false);w.rotation.x=-Math.PI/2;w.scale.y=.74;
 scatter(new T.IcosahedronGeometry(.2,1),mat('#ffffff',.6),52,(o,i)=>{const a=i/52*6.283;o.position.set(POND.x+Math.cos(a)*1.73,.07,POND.z+Math.sin(a)*1.29);o.scale.set(R(.8,1.3),R(.5,.8),R(.8,1.2));o.rotation.y=R(0,6);return pick(['#b9ab9a','#9d9184','#cbbca6'])},true);
 [[-.6,.3,.28],[.5,-.35,.22],[.75,.4,.17],[-.2,-.5,.15]].forEach(([x,z,k],i)=>{M(new T.CylinderGeometry(k,k,.02,20,1,false,.5,5.6),mat('#4f9a4a',.45),[POND.x+x,.07,POND.z+z],village,false);if(i<2)M(ball(.09,10),sss('#ff9fc0',.5,.5),[POND.x+x,.13,POND.z+z],village,false).scale.y=.7})}
/* bunting and lanterns anchored neatly behind/between the 4 houses so signs stay clear */
[[-5.4,-2.6,-3.4,-5.0],[-0.8,-5.3,0.8,-5.3],[3.4,-5.0,5.4,-2.6]].forEach(([ax,az,bx,bz])=>{const at=k=>V(ax+(bx-ax)*k,2.55-Math.sin(k*Math.PI)*.42,az+(bz-az)*k);
 M(new T.TubeGeometry(new T.CatmullRomCurve3([0,.25,.5,.75,1].map(at)),20,.012,5),mat('#6d4a35'),null,village,false);
 for(let i=1;i<8;i++){const f=M(new T.ConeGeometry(.1,.24,3),sss(['#e8607a','#ffd45e','#6fb7d8','#8ecb6e'][i%4],.7,.3),null,village);f.position.copy(at(i/8)).y-=.14;f.rotation.x=Math.PI}});
const lampM=mat('#ffe7b0',.3,{emissive:col('#ffaa38'),emissiveIntensity:3.2});
[[-3.3,2.5],[3.3,2.5],[-2.5,-2.9],[2.5,-2.9]].forEach(([x,z])=>{M(cyl(.035,.06,1.1,8),mat('#4c3a34',.4,{metalness:.6}),[x,.55,z],village);M(ball(.13,14),lampM,[x,1.2,z],village,false);M(new T.ConeGeometry(.19,.14,12),mat('#4c3a34',.4,{metalness:.6}),[x,1.37,z],village);blob(village,x,.04,z,.8,.8,.4)});
/* fence */
for(let x=-12;x<=12;x+=.55){if(Math.abs(Math.abs(x)-3)<2)continue;const z=-7.2+Math.abs(x)*.08;M(box(.12,.7,.08,.03),mat('#efe0c6',.7),[x,ground(x,z)+.35,z],village);M(box(.56,.07,.04,.015),mat('#e2cfae',.7),[x,ground(x,z)+.48,z],village,false)}
/* butterflies */
const wing=new T.CircleGeometry(.11,10);wing.scale(1,.75,1);wing.translate(.11,0,0);wing.rotateX(-Math.PI/2);
const flies=['#ffb03a','#7ec8ff','#ff86b0','#ffe25c','#c89bff','#ffffff'].map((c,i)=>{const g=new T.Group(),m=new T.MeshStandardMaterial({color:col(c),side:T.DoubleSide,emissive:col(c),emissiveIntensity:.3});const a=new T.Mesh(wing,m),b=new T.Mesh(wing,m);b.scale.x=-1;g.add(a,b);g.userData={a,b,k:i*1.7,cx:R(-6,6),cz:R(-1,4)};village.add(g);return g});
/* diagonal light stripes removed for clean natural daylight */
const shaftM={opacity:0};

/* reward lanterns, shown once all three houses are finished */
const festival=new T.Group();festival.visible=false;village.add(festival);
['#ff8a5c','#ffd45e','#ff7aa0','#8ecbff'].forEach((c,j)=>{const m=mat(c,.5,{emissive:col(c),emissiveIntensity:2.6});
 for(let i=j;i<20;i+=4){const l=M(ball(.19,14),m,[-7.6+i*.8,3.9+(i%3)*.45,-2.5+(i%2)*1.6],festival,false);l.scale.y=1.25;l.userData.y=l.position.y}});

/* merge still meshes that look alike, within each house and across the village */
function mergeStill(parent){const sets=new Map(),moving=new Set(doors.map(d=>d.door));
 parent.children.forEach(o=>{const m=o.material;if(!o.isMesh||o.isInstancedMesh||o.children.length||moving.has(o)||m.transparent)return;
  const k=[m.type,m.color.getHex(),m.roughness,m.metalness,m.clearcoat,m.side,m.map&&m.map.uuid,m.bumpMap&&m.bumpMap.uuid,m.emissive&&m.emissive.getHex(),m.emissiveIntensity,m.customProgramCacheKey(),o.castShadow].join();
  sets.has(k)?sets.get(k).push(o):sets.set(k,[o])});
 sets.forEach(list=>{if(list.length<2)return;const data={position:[],normal:[],uv:[]};
  list.forEach(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);
   for(const n in data){const a=g.attributes[n].array;for(let i=0;i<a.length;i++)data[n].push(a[i])}g.dispose()});
  const g=new T.BufferGeometry();for(const n in data)g.setAttribute(n,new T.Float32BufferAttribute(data[n],n==='uv'?2:3));
  const first=list[0],mesh=M(g,first.material,null,parent,first.castShadow);Object.assign(mesh.userData,first.userData);list.forEach(o=>parent.remove(o))})}
mergeStill(village);doors.forEach(d=>mergeStill(d.g));
/* petals by day, fireflies at dusk: one draw call each */
function specks(n,color,size,lo,hi,glow){const p=new Float32Array(n*3);for(let i=0;i<n;i++)p.set([R(-11,11),R(lo,hi),R(-7,8)],i*3);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
 const o=new T.Points(g,new T.PointsMaterial({color:col(color),size,map:pollen.material.map,transparent:true,depthWrite:false,blending:glow?T.AdditiveBlending:T.NormalBlending}));o.frustumCulled=false;village.add(o);return o}
const petals=specks(90,'#ff9db8',.17,.2,5,false),fireflies=specks(120,'#f4ff8a',.2,.3,2.6,true);fireflies.visible=false;
let dusk=0;const tint=(c,a,b)=>c.copy(col(a)).lerp(col(b),dusk);
const DAY=['#ffc980','#8fc2ff','#e3e2d8'].map(col),NIGHT=['#7d8cff','#5560b0','#4a3a68'].map(col);
function atmosphere(dt,t){const here=village.visible;dusk=here&&festival.visible?dusk+(1-dusk)*ease(.012,dt):0;
 [sun.color,hemi.color,scene.fog.color].forEach((c,i)=>c.copy(DAY[i]).lerp(NIGHT[i],dusk));
 sun.intensity=1.78-1.2*dusk;hemi.intensity=.46-.18*dusk;sky.material.uniforms.uD.value=dusk;shaftM.opacity=0;
 if(!here)return;fireflies.visible=dusk>.02;fireflies.material.opacity=dusk;if(calm)return;
 const a=petals.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*(.25+(i%4)*.07);if(y<.05)y=5;a.setXYZ(i,((a.getX(i)+11+dt*.3)%22)-11,y,a.getZ(i)+Math.sin(t*2+i)*dt*.3)}a.needsUpdate=true;
 const f=fireflies.geometry.attributes.position;for(let i=0;i<f.count;i++)f.setXYZ(i,f.getX(i)+Math.sin(t*.8+i*7)*dt*.3,f.getY(i)+Math.cos(t*1.3+i*3)*dt*.2,f.getZ(i)+Math.cos(t*.7+i*5)*dt*.3);f.needsUpdate=true}
