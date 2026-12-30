const $=id=>document.getElementById(id), tray=$('tray');
if(!window.THREE){tray.textContent='The 3D library did not load. Check your connection and reload the page.';throw new Error('three.js missing')}
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), R=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone=matchMedia('(pointer: coarse)').matches&&Math.min(screen.width,screen.height)<600;
let renderer;
try{renderer=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance'})}
catch(e){tray.textContent='This browser could not start 3D graphics (WebGL). Try another browser or device.';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=phone?T.PCFShadowMap:T.PCFSoftShadowMap;
/* scene renders in linear HDR; tone mapping happens in the final composite */

const ease=(a,dt)=>1-Math.pow(1-a,dt*60);
/* ---------- materials ---------- */
const col=h=>new T.Color(h).convertSRGBToLinear();
const mat=(c,r=.75,o={})=>new T.MeshStandardMaterial(Object.assign({color:col(c),roughness:r},o));
const phys=(c,o={})=>{const {clearcoat,clearcoatRoughness,transmission,ior,thickness,reflectivity,...rest}=o;return new T.MeshStandardMaterial(Object.assign({color:col(c),roughness:rest.roughness??.45},rest))};
/* cheap subsurface look: warm wrap light and a glowing rim */
function sss(c,r=.6,glow=.35,o={}){const m=phys(c,Object.assign({roughness:r},o));m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <output_fragment>',`float rim=pow(1.0-saturate(dot(normal,normalize(vViewPosition))),2.2);
outgoingLight+=diffuseColor.rgb*vec3(1.0,.62,.45)*(rim*${glow.toFixed(2)}+${(glow*.18).toFixed(2)});
#include <output_fragment>`)};m.customProgramCacheKey=()=>'sss'+glow;return m}
const wind={value:0};
/* darken where walls meet the ground and tuck under the roof */
function ao(m){m.onBeforeCompile=s=>{s.vertexShader='varying float vY;\n'+s.vertexShader.replace('#include <project_vertex>','vY=(modelMatrix*vec4(transformed,1.0)).y;\n#include <project_vertex>');
 s.fragmentShader='varying float vY;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=mix(.55,1.0,smoothstep(0.0,.6,vY))*(1.0-.32*smoothstep(1.7,2.12,vY));')};m.customProgramCacheKey=()=>'ao';return m}
function sway(m,amp){m.onBeforeCompile=s=>{s.uniforms.uT=wind;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip=vec3(instanceMatrix[3]);
#else
vec3 ip=vec3(0.0);
#endif
float h=abs(position.y);
float w=sin(uT*1.7+ip.x*.6+ip.z*.4)+.5*sin(uT*3.1+ip.x*1.7);
transformed.x+=w*h*h*${amp.toFixed(3)};transformed.z+=w*h*h*${(amp*.5).toFixed(3)};`)};m.customProgramCacheKey=()=>'sway'+amp;return m}
const M=(g,m,p,parent,cast=true)=>{const o=new T.Mesh(g,m);if(p)o.position.set(p[0],p[1],p[2]);o.castShadow=cast;o.receiveShadow=true;parent&&parent.add(o);return o};
const box=(w,h,d,r=.08)=>{const b=r*.6;w-=2*b;h-=2*b;r=Math.min(r,w/2,h/2,d/2);const s=new T.Shape(),x=-w/2+r,y=-h/2+r,W=w-2*r,H=h-2*r;s.moveTo(x,y-r);s.lineTo(x+W,y-r);s.quadraticCurveTo(x+W+r,y-r,x+W+r,y);s.lineTo(x+W+r,y+H);s.quadraticCurveTo(x+W+r,y+H+r,x+W,y+H+r);s.lineTo(x,y+H+r);s.quadraticCurveTo(x-r,y+H+r,x-r,y+H);s.lineTo(x-r,y);s.quadraticCurveTo(x-r,y-r,x,y-r);const g=new T.ExtrudeGeometry(s,{depth:Math.max(.01,d-2*r),bevelEnabled:true,bevelSize:b,bevelThickness:r,bevelSegments:3,curveSegments:6});g.center();return g};
const ball=(r,d=24)=>new T.SphereGeometry(r,d,d*.7|0);
const cyl=(a,b,h,s=32)=>new T.CylinderGeometry(a,b,h,s);
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t}
const noiseTex=(base,dots,n,sz,rep)=>{const t=canvasTex(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){g.fillStyle=pick(dots);g.beginPath();g.arc(Math.random()*w,Math.random()*h,R(sz*.4,sz),0,7);g.fill()}});t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t};
const woodTex=canvasTex(512,512,c=>{for(let i=0;i<6;i++){const y=i*85.4;c.fillStyle=['#b57c4f','#a97046','#bd8658','#ae764a','#b98053','#a66d43'][i];c.fillRect(0,y,512,86);for(let k=0;k<26;k++){c.strokeStyle=pick(['#8a552f55','#d29c6c55']);c.lineWidth=R(1,3);const q=y+R(4,80);c.beginPath();c.moveTo(0,q);c.bezierCurveTo(170,q+R(-9,9),340,q+R(-9,9),512,q);c.stroke()}c.fillStyle='#6d4126';c.fillRect(0,y,512,3)}});
woodTex.wrapS=woodTex.wrapT=T.RepeatWrapping;

/* free what a removed object owned; anything passed to keep() stays */
const kept=new Set(),keep=x=>(kept.add(x),x),temp=t=>(t.isTemp=true,t);
function free(root){root.traverse(o=>{if(!o.isMesh)return;if(!kept.has(o.geometry))o.geometry.dispose();
 [].concat(o.material).forEach(m=>{if(kept.has(m))return;if(m.map&&m.map.isTemp)m.map.dispose();m.dispose()})})}
const grain=noiseTex('#808080',['#444','#bbb'],1400,4,3);
