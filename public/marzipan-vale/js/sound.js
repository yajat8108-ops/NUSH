/* ---------- sound ---------- */
let ac=null,muted=false;try{muted=localStorage.getItem('vale-muted')==='1'}catch(e){}
function tone(f,d=.12,type='sine',v=.12,slide=1){if(muted)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*slide,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
const sClack=()=>tone(R(180,230),.09,'triangle',.18,.6), sPop=()=>tone(R(500,620),.08,'sine',.09,1.6), sWin=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.25,'sine',.1),i*110)), sNo=()=>tone(200,.22,'sawtooth',.05,.7);
$('mute').onclick=e=>{muted=!muted;e.target.textContent=muted?'Sound off':'Sound on';e.target.setAttribute('aria-pressed',muted);try{localStorage.setItem('vale-muted',muted?'1':'0')}catch(x){}};
$('mute').textContent=muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',muted);

/* soft background music: a slow pentatonic wander, started by the first tap or key */
const SCALE=[262,294,330,392,440,523,587];let note=2,beat=0;
function wake(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume()}catch(e){}}
addEventListener('pointerdown',wake);addEventListener('keydown',wake);
setInterval(()=>{if(muted||!ac||ac.state!=='running'||document.hidden)return;note=Math.max(0,Math.min(6,note+pick([-2,-1,1,2])));
 if(beat%8===0)tone(pick([131,175,196]),2.6,'sine',.03);if(beat++%2===0||Math.random()<.3)tone(SCALE[note],1.3,'sine',.018)},480);
