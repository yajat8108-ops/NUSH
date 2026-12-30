/* ---------- post: tilt-shift, bloom, fringe, warm grade ---------- */
const gl2=renderer.capabilities.isWebGL2, hdr=gl2&&!!renderer.extensions.get('EXT_color_buffer_float');
const opts={type:hdr?T.HalfFloatType:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
const rt=new (gl2&&!phone?T.WebGLMultisampleRenderTarget:T.WebGLRenderTarget)(4,4,opts);
if(gl2&&!phone)rt.samples=2;
const flat=()=>new T.WebGLRenderTarget(4,4,Object.assign({depthBuffer:false},opts));
const half=flat(),soft=flat(),q1=flat(),q2=flat(),e1=flat(),e2=flat();
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(fs,u)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;uniform sampler2D t;uniform vec2 px;'+fs,depthTest:false,depthWrite:false});
const U=()=>({t:{value:null},px:{value:new T.Vector2()}});
const mDown=pass('void main(){gl_FragColor=.25*(texture2D(t,v+px*vec2(-1,-1))+texture2D(t,v+px*vec2(1,-1))+texture2D(t,v+px*vec2(-1,1))+texture2D(t,v+px));}',U());
const mDisc=pass('void main(){vec3 c=vec3(0.);for(int i=0;i<16;i++){float f=float(i),a=f*2.39996,r=sqrt((f+.5)/16.);c+=texture2D(t,v+vec2(cos(a),sin(a))*r*px*4.5).rgb;}gl_FragColor=vec4(c/16.,1.);}',U());
const mBright=pass('void main(){vec3 c=texture2D(t,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.7,3.4,l),1.);}',U());
const mBlur=pass('void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.07;gl_FragColor=vec4(c,1.);}',U());
const post=pass(`uniform sampler2D tSoft,tB1,tB2;uniform float tilt,time,glow;
vec3 aces(vec3 c){const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
c=A*(c*1.3);c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(B*c,0.,1.);}
void main(){vec2 d=v-.5;float e=dot(d,d);float b=smoothstep(.16,.5,abs(v.y-.47))*tilt;
vec3 c=texture2D(t,v).rgb;vec2 o=d*e*.01*tilt;c.r=texture2D(t,v+o).r;c.b=texture2D(t,v-o).b;
c=mix(c,texture2D(tSoft,v).rgb,clamp(b*1.25,0.,1.));
c+=(texture2D(tB1,v).rgb*.55+texture2D(tB2,v).rgb*.75)*glow;
c=aces(c);
float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.14);c*=mix(vec3(.96,.98,1.05),vec3(1.04,1.01,.95),smoothstep(0.,.6,l));
c*=1.-e*.36;c=pow(max(c,0.),vec3(1./2.2));
c+=(fract(sin(dot(v*vec2(913.,731.)+time,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
gl_FragColor=vec4(c,1.);}`,Object.assign(U(),{tSoft:{value:soft.texture},tB1:{value:q1.texture},tB2:{value:e1.texture},tilt:{value:1},time:{value:0},glow:{value:hdr?.75:0}}));
const pScene=new T.Scene(),pCam=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),post);quad.frustumCulled=false;pScene.add(quad);
function draw(m,src,dst,x=1,y=1){quad.material=m;m.uniforms.t.value=src.texture;m.uniforms.px.value.set(x/src.width,y/src.height);renderer.setRenderTarget(dst);renderer.render(pScene,pCam)}
function composite(){if(window.__mvFast){renderer.setRenderTarget(null);renderer.render(scene,camera);return}draw(mDown,rt,half);draw(mDisc,half,soft);draw(mBright,soft,q1);draw(mBlur,q1,q2,1.4,0);draw(mBlur,q2,q1,0,1.4);draw(mDown,q1,e1);draw(mBlur,e1,e2,1.6,0);draw(mBlur,e2,e1,0,1.6);
 post.uniforms.time.value=clock%10;draw(post,rt,null)}

