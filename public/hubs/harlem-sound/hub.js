{

const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;
const fmt=s=>{if(!isFinite(s))s=0;const m=Math.floor(s/60),x=Math.floor(s%60);return m+':'+(x<10?'0':'')+x};

/* ---------- audio core ---------- */
const A={ctx:null,master:null,an:null,fd:null,level:0,bass:0,bassAvg:0,onset:0,srcs:new WeakSet(),hookMode:null,fake:0};
function ensureAudio(){
 if(!A.ctx){try{const C=window.AudioContext||window.webkitAudioContext;A.ctx=new C();A.master=A.ctx.createGain();A.an=A.ctx.createAnalyser();A.an.fftSize=512;A.an.smoothingTimeConstant=.78;A.master.connect(A.an);A.an.connect(A.ctx.destination);A.fd=new Uint8Array(A.an.frequencyBinCount)}catch(e){A.ctx=null}}
 if(A.ctx&&A.ctx.state==='suspended')A.ctx.resume().catch(()=>{});
 return A.ctx;
}
function hook(el){
 if(!A.ctx||A.srcs.has(el)||!A.hookMode)return;
 try{const s=A.ctx.createMediaElementSource(el);s.connect(A.master);A.srcs.add(el)}catch(e){}
}
const probe=(async()=>{
 try{const r=await fetch('harlem-sound/family.webp',{cache:'no-store'});if(!r.ok){A.hookMode=null;return}
  const fin=new URL(r.url||'harlem-sound/family.webp',location.href);
  A.hookMode=fin.origin===location.origin?'same':(r.type==='cors'?'cors':null);
 }catch(e){A.hookMode=null}
})();
let anyPlaying=false;
function readLevel(){
 if(A.an&&A.ctx&&A.ctx.state==='running'){
  A.an.getByteFrequencyData(A.fd);let s=0,b=0;const n=A.fd.length;
  for(let i=1;i<n;i++){s+=A.fd[i];if(i<9)b+=A.fd[i]}
  const lv=clamp(s/(n-1)/255*3.2,0,1),bs=b/8/255;
  A.level=A.level*.7+lv*.3;A.onset=(bs-A.bassAvg>.1&&bs>.35)?1:0;A.bassAvg=A.bassAvg*.94+bs*.06;A.bass=bs;
 }else{A.level*=.94;A.onset=0}
 if(anyPlaying&&!A.hookMode){A.fake+=.07;A.level=Math.max(A.level,.35+.25*Math.max(0,Math.sin(A.fake*2.1)));A.onset=Math.sin(A.fake*2.1)>.97?1:0}
}

/* ---------- media players ---------- */
const media=[];let current=null;
function stopAllExcept(el){media.forEach(m=>{if(m.el!==el&&!m.el.paused)m.el.pause()});synth.stopAll()}
/* portraits go on air: whoever made the record that is playing glows with the sound */
const CREW={'Crazy Blues':['Perry Bradford'],'St. Louis Blues':['W. C. Handy','Louis Armstrong'],'St. Louis Blues, the 1929 film':['W. C. Handy'],'Dipper Mouth Blues':['King Oliver','Louis Armstrong','Lil Hardin'],'Sugar Foot Stomp':['Fletcher Henderson','Don Redman','Louis Armstrong'],'Black and Tan, the 1929 film':['Duke Ellington']};
function onAir(){const live=media.filter(m=>!m.el.paused);$$('.who').forEach(f=>{const n=f.dataset.name||'';const on=live.some(m=>(m.artist||'').includes(n)||(CREW[m.title]||[]).includes(n));f.classList.toggle('onair',on)})}
function refreshPlaying(){anyPlaying=media.some(m=>!m.el.paused)||synth.active();onAir();updateDock()}
function register(el,ui,title,artist){
 const m={el,ui,title,artist};media.push(m);
 el.addEventListener('play',()=>{ensureAudio();hook(el);stopAllExcept(el);current=m;ui&&ui.classList.add('on');setPbtn(ui,true);refreshPlaying()});
 el.addEventListener('pause',()=>{ui&&ui.classList.remove('on');setPbtn(ui,false);refreshPlaying()});
 el.addEventListener('ended',()=>{ui&&ui.classList.remove('on');setPbtn(ui,false);refreshPlaying()});
 return m;
}
function setPbtn(ui,on){if(!ui)return;const b=$('.pbtn',ui);if(b)b.textContent=on?'Pause':'Play'}
async function makeAudio(r){
 if(r._a)return r._a;await probe;
 const a=new Audio();a.preload='auto';if(A.hookMode==='cors')a.crossOrigin='anonymous';a.src=r.dataset.src;r._a=a;
 const m=register(a,r,r.dataset.title,r.dataset.artist);r._m=m;
 const bar=$('.bar',r),fill=$('.bar span',r),tm=$('.tm',r);
 a.addEventListener('timeupdate',()=>{const p=a.duration?a.currentTime/a.duration:0;r.style.setProperty('--p',p);fill.style.width=(p*100)+'%';bar.setAttribute('aria-valuenow',Math.round(p*100));tm.textContent=fmt(a.currentTime)+' / '+fmt(a.duration)});
 a.addEventListener('loadedmetadata',()=>{tm.textContent='0:00 / '+fmt(a.duration)});
 return a;
}
function toggleRec(r){
 ensureAudio();
 makeAudio(r).then(a=>{hook(a);if(a.paused){a.play().catch(()=>{})}else a.pause()});
}
$$('.rec').forEach(r=>{
 $$('.disc,.pbtn',r).forEach(b=>b.addEventListener('click',()=>toggleRec(r)));
 const bar=$('.bar',r);
 const seek=p=>{makeAudio(r).then(a=>{if(a.duration)a.currentTime=clamp(p,0,1)*a.duration})};
 bar.addEventListener('click',e=>{const rc=bar.getBoundingClientRect();seek((e.clientX-rc.left)/rc.width)});
 bar.addEventListener('keydown',e=>{const a=r._a;if(!a||!a.duration)return;if(e.key==='ArrowRight'){a.currentTime=Math.min(a.duration,a.currentTime+5);e.preventDefault()}if(e.key==='ArrowLeft'){a.currentTime=Math.max(0,a.currentTime-5);e.preventDefault()}});
});
probe.then(()=>{
 $$('video[data-src]').forEach(v=>{if(A.hookMode==='cors')v.crossOrigin='anonymous';v.src=v.dataset.src;register(v,null,v.dataset.title,v.dataset.artist);v.addEventListener('pointerdown',ensureAudio)});
});
{const sb=$('#startBtn');if(sb)sb.addEventListener('click',()=>{const r=$(`.rec[data-src="${sb.dataset.track}"]`);if(r)toggleRec(r)})}

/* ---------- synth ---------- */
const synth=(()=>{
 const runs=new Set();let noiseBuf=null;
 const mf=m=>440*Math.pow(2,(m-69)/12);
 function run(){ensureAudio();const g=A.ctx.createGain();g.gain.value=.9;g.connect(A.master);const r={g,timers:[],dead:false,stop(){if(this.dead)return;this.dead=true;try{g.gain.setTargetAtTime(0,A.ctx.currentTime,.03);setTimeout(()=>g.disconnect(),300)}catch(e){}this.timers.forEach(clearTimeout);clearInterval(this.iv);runs.delete(this);this.onstop&&this.onstop();refreshPlaying()}};runs.add(r);return r}
 function tone(r,t,m,d,vol,type){const c=A.ctx;const o=c.createOscillator(),o2=c.createOscillator(),g=c.createGain();o.type=type||'triangle';o2.type='sine';o.frequency.value=mf(m);o2.frequency.value=mf(m)*2;const g2=c.createGain();g2.gain.value=.25;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);
  o.connect(g);o2.connect(g2);g2.connect(g);g.connect(r.g);o.start(t);o2.start(t);o.stop(t+d+.05);o2.stop(t+d+.05)}
 function bass(r,t,m,d,vol){const c=A.ctx;const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=mf(m);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(r.g);o.start(t);o.stop(t+d+.05)}
 function hat(r,t,vol){const c=A.ctx;if(!noiseBuf){noiseBuf=c.createBuffer(1,c.sampleRate*.2,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=c.createBufferSource();s.buffer=noiseBuf;const f=c.createBiquadFilter();f.type='highpass';f.frequency.value=6500;const g=c.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+.09);s.connect(f);f.connect(g);g.connect(r.g);s.start(t);s.stop(t+.12)}
 return{run,tone,bass,hat,active:()=>runs.size>0,stopAll(){[...runs].forEach(r=>r.stop())}};
})();
function prepSynth(){ensureAudio();media.forEach(m=>{if(!m.el.paused)m.el.pause()});synth.stopAll()}

/* ---------- sky: the flock of notes ---------- */
function noteSprite(kind,color,S){
 const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.scale(S/48,S/48);g.fillStyle=color;g.strokeStyle=color;g.lineWidth=3.2;g.lineCap='round';
 const head=(x,y)=>{g.save();g.translate(x,y);g.rotate(-.42);g.beginPath();g.ellipse(0,0,8.6,6.1,0,0,TAU);g.fill();g.restore()};
 if(kind===0){head(18,36);g.beginPath();g.moveTo(25.6,34);g.lineTo(25.6,8);g.stroke();g.beginPath();g.moveTo(25.6,7);g.bezierCurveTo(31,14,41,17,36,31);g.bezierCurveTo(37,22,31,19,25.6,17);g.closePath();g.fill()}
 else if(kind===1){head(12,38);head(34,34);g.beginPath();g.moveTo(19.6,36);g.lineTo(19.6,11);g.moveTo(41.6,32);g.lineTo(41.6,7);g.stroke();g.beginPath();g.moveTo(18,9);g.lineTo(43.2,4);g.lineTo(43.2,10.5);g.lineTo(18,15.5);g.closePath();g.fill()}
 else{head(20,36);g.beginPath();g.moveTo(27.6,34);g.lineTo(27.6,9);g.stroke()}
 return c;
}
const COLORS=['#e9b44c','#eee5d4','#cf6448'];
const SPR=[];for(let k=0;k<3;k++)for(let c=0;c<3;c++)SPR.push(noteSprite(k,COLORS[c],64));
const sprite=(k,c)=>SPR[k*3+c];

const sky=(()=>{
 const cv=$('#sky'),ctx=cv.getContext('2d');
 let W=0,H=0,D=1,B=[],mode='murmur',form=null,formed=false,cycleT=0,last=performance.now(),slow=0,cap=300;
 const ptr={x:-1e4,y:-1e4},cache=new Map();
 function want(){let n=W<600?120:W<1100?210:300;if(RM)n=Math.round(n*.45);return Math.min(n,cap)}
 function mk(){const a=Math.random()*TAU,s=1+Math.random();return{x:Math.random()*W,y:Math.random()*H,vx:Math.cos(a)*s,vy:Math.sin(a)*s,k:(Math.random()*3)|0,c:Math.random()<.62?0:Math.random()<.6?1:2,ph:Math.random()*TAU,sz:.3+Math.random()*.22,t:-1,perch:0,ang:a}}
 function resize(){D=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);const n=want();while(B.length<n)B.push(mk());B.length=n;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#060508';ctx.fillRect(0,0,cv.width,cv.height);if(form)setForm(form.word,form.anchor,form.wide,form.cycle)}
 // offsets of a word's letters around its centre, sampled from text drawn off screen
 function offsets(word,maxw,maxh){
  const key=word+'|'+Math.round(maxw)+'|'+Math.round(maxh)+'|'+B.length;if(cache.has(key))return cache.get(key);
  const F=f=>`700 ${f}px "Libre Franklin", Arial, sans-serif`;const o=document.createElement('canvas');const g=o.getContext('2d');
  let fs=maxh;g.font=F(fs);const tw=g.measureText(word).width;if(tw>maxw){fs*=maxw/tw;g.font=F(fs)}
  const w=Math.ceil(Math.min(maxw,g.measureText(word).width)+8),h=Math.ceil(fs*1.25);o.width=w;o.height=h;g.font=F(fs);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText(word,w/2,h/2);
  const im=g.getImageData(0,0,w,h).data;let pts=[];
  for(let step=3;step<22;step++){pts=[];for(let y=0;y<h;y+=step)for(let x=((y/step)%2)*(step>>1);x<w;x+=step)if(im[(y*w+x)*4+3]>128)pts.push([x-w/2,y-h/2]);if(pts.length<=B.length*.92)break}
  for(let i=pts.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[pts[i],pts[j]]=[pts[j],pts[i]]}
  cache.set(key,pts);return pts;
 }
 function setForm(word,anchor,wide,cycle){
  const maxw=wide?W*.36:Math.min(W*.86,900),maxh=wide?Math.min(H*.3,W*.14):Math.min(H*.24,W*.2);
  form={word,anchor,wide,cycle,off:offsets(word,maxw,maxh)};assign(true);cycleT=0;
 }
 function clearForm(){form=null;assign(false)}
 function assign(on){formed=on&&!!form;B.forEach((b,i)=>{b.t=formed&&i<form.off.length?i:-1;if(!formed)b.perch=0})}
 function setMode(m){mode=m}
 function startle(){let cx=0,cy=0;B.forEach(b=>{cx+=b.x;cy+=b.y});cx/=B.length;cy/=B.length;B.forEach(b=>{if(Math.random()<.4){const dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy)||1;b.vx+=dx/d*2.4;b.vy+=dy/d*2.4}})}
 addEventListener('pointermove',e=>{ptr.x=e.clientX;ptr.y=e.clientY},{passive:true});
 addEventListener('pointerdown',e=>{ptr.x=e.clientX;ptr.y=e.clientY},{passive:true});
 document.addEventListener('pointerleave',()=>{ptr.x=ptr.y=-1e4});
 const grid=new Map(),CS=56;
 function frame(now){
  const el=Math.min(50,now-last);last=now;const k=el/16.67;
  if(document.hidden){requestAnimationFrame(frame);return}
  readLevel();dockLevel();
  if(el>26){slow+=el;if(slow>2500&&cap>70){cap=Math.round(B.length*.75);B.length=Math.min(B.length,cap);slow=0}}else slow=Math.max(0,slow-el*.5);
  if(form&&form.cycle){cycleT+=el;if(formed&&cycleT>8500){assign(false);cycleT=0}else if(!formed&&cycleT>5000){assign(true);cycleT=0}}
  const an=form&&formed?form.anchor():null;
  if(A.onset&&Math.random()<.5)startle();
  const lv=A.level,t=now/1000,calm=mode==='calm',stream=mode==='stream';
  const maxS=(calm?1.5:2.3)*(1+lv*1.5),maxF=.065*(1+lv);
  grid.clear();for(const b of B){const key=((b.x/CS)|0)+','+((b.y/CS)|0);let a=grid.get(key);if(!a)grid.set(key,a=[]);a.push(b)}
  for(const b of B){
   let ax=0,ay=0;const p=an&&b.t>=0?form.off[b.t]:null;
   if(p){const dx=p[0]+an[0]-b.x,dy=p[1]+an[1]-b.y,d=Math.hypot(dx,dy);const sp=d>90?maxS*2.2:maxS*2.2*d/90;let sx=dx/(d||1)*sp-b.vx,sy=dy/(d||1)*sp-b.vy;const f=Math.hypot(sx,sy),lim=maxF*3.4;if(f>lim){sx*=lim/f;sy*=lim/f}ax+=sx;ay+=sy;b.perch=d<5?Math.min(1,b.perch+.05*k):Math.max(0,b.perch-.1*k);
    if(b.perch>.5){b.vx*=.7;b.vy*=.7;if(A.onset)b.vy-=1.5*Math.random()}}
   else{
    let sx=0,sy=0,axs=0,ays=0,cx=0,cy=0,na=0,nc=0;const gx=(b.x/CS)|0,gy=(b.y/CS)|0;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=grid.get((gx+i)+','+(gy+j));if(!a)continue;for(const o of a){if(o===b||o.t>=0&&an)continue;const dx=o.x-b.x,dy=o.y-b.y,d2=dx*dx+dy*dy;if(d2>3100)continue;if(d2<400){const d=Math.sqrt(d2)||1;sx-=dx/d/d*20;sy-=dy/d/d*20}if(d2<2000){axs+=o.vx;ays+=o.vy;na++}cx+=o.x;cy+=o.y;nc++}}
    const steer=(x,y,w)=>{const m=Math.hypot(x,y);if(!m)return;let fx=x/m*maxS-b.vx,fy=y/m*maxS-b.vy;const f=Math.hypot(fx,fy);if(f>maxF){fx*=maxF/f;fy*=maxF/f}ax+=fx*w;ay+=fy*w};
    if(sx||sy)steer(sx,sy,1.7);if(na)steer(axs/na,ays/na,1);if(nc)steer(cx/nc-b.x,cy/nc-b.y,.75);
    const fa=Math.sin(b.x*.0032+t*.35)*1.4+Math.cos(b.y*.0041-t*.28)*1.4;ax+=Math.cos(fa)*maxF*.45;ay+=Math.sin(fa)*maxF*.45;
    if(stream){ax+=maxF*.55;ay-=maxF*.38}
    const m=70;if(b.x<m)ax+=maxF*1.3;if(b.x>W-m)ax-=maxF*1.3;if(b.y<m)ay+=maxF*1.3;if(b.y>H-m)ay-=maxF*1.3;
    b.perch=Math.max(0,b.perch-.1*k);
   }
   const pdx=b.x-ptr.x,pdy=b.y-ptr.y,pd=Math.hypot(pdx,pdy);if(pd<110){ax+=pdx/(pd||1)*maxF*4;ay+=pdy/(pd||1)*maxF*4}
   b.vx+=ax*k;b.vy+=ay*k;const sp=Math.hypot(b.vx,b.vy),lim=p?maxS*2.4:maxS;if(sp>lim){b.vx*=lim/sp;b.vy*=lim/sp}
   if(sp<.4&&!p){b.vx+=(Math.random()-.5)*.4;b.vy+=(Math.random()-.5)*.4}
   b.x+=b.vx*k;b.y+=b.vy*k;
   if(!p&&(b.x<-60||b.x>W+60||b.y<-60||b.y>H+60)){if(b.x>W+30)b.x=-30;else if(b.x<-30)b.x=W+30;if(b.y<-30)b.y=H+30;else if(b.y>H+30)b.y=-30}
   b.ph+=(.22+lv*.3+(b.perch>.5?0:.05))*k;
  }
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle=`rgba(6,5,8,${RM?1:.33})`;ctx.fillRect(0,0,cv.width,cv.height);
  const rcx=(W>860?W*.73:W*.5)*D,rcy=(W>860?H*.5:H*.7)*D,R=Math.max(W,H)*D*.75;
  ctx.lineWidth=(1+lv*2.5)*D;
  for(let i=0;i<9;i++){const r=((i*R/9)+(RM?0:t*26*D*(1+lv*2)))%R;const a=(1-r/R)*(.045+lv*.2)*.7;ctx.strokeStyle=`rgba(233,180,76,${a})`;ctx.beginPath();ctx.arc(rcx,rcy,r,0,TAU);ctx.stroke()}
  for(const b of B){
   const ang=Math.atan2(b.vy,b.vx);let da=ang-b.ang;while(da>Math.PI)da-=TAU;while(da<-Math.PI)da+=TAU;b.ang+=da*.2;
   const per=b.perch,rot=(b.ang+Math.PI/2)*(1-per);ctx.globalAlpha=calm&&per<.5?.5:.95;
   const flap=per>.5?1:.5+.5*Math.abs(Math.sin(b.ph));const sz=b.sz*(1+lv*.6)*(1-per*.42),c=Math.cos(rot),s=Math.sin(rot);
   ctx.setTransform(D*c*flap*sz,D*s*flap*sz,-D*s*sz,D*c*sz,D*b.x,D*b.y);ctx.drawImage(sprite(b.k,b.c),-32,-32);
  }
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  requestAnimationFrame(frame);
 }
 addEventListener('resize',resize);resize();requestAnimationFrame(frame);
 return{setMode,startle,setForm,clearForm,get W(){return W},get H(){return H}};
})();

/* ---------- dock ---------- */
const npT=$('#npT'),npB=$('#npB'),bars=$$('.lvl i');
function updateDock(){
 const m=current&&!current.el.paused?current:null;
 if(m){npT.innerHTML='';const b=document.createElement('b');b.textContent=m.title;npT.append(b,' · '+m.artist);npB.disabled=false;npB.textContent='❚❚';npB.setAttribute('aria-label','Pause '+m.title)}
 else if(synth.active()){npT.textContent='Playing the demo';npB.disabled=false;npB.textContent='■'}
 else if(current){npT.innerHTML='';const b=document.createElement('b');b.textContent=current.title;npT.append(b,' · paused');npB.disabled=false;npB.textContent='▶';npB.setAttribute('aria-label','Play '+current.title)}
 else{npT.textContent='Nothing playing';npB.disabled=true;npB.textContent='▶'}
}
npB.addEventListener('click',()=>{if(synth.active()){synth.stopAll();return}if(!current)return;ensureAudio();if(current.el.paused)current.el.play().catch(()=>{});else current.el.pause()});
let lvT=0;function dockLevel(){if(++lvT%3)return;const l=A.level;if(!RM)document.documentElement.style.setProperty('--lv',clamp(l,0,1).toFixed(2));bars.forEach((b,i)=>{b.style.height=(10+90*clamp(l*(0.6+((i*37)%5)/6)+(anyPlaying?Math.random()*.15:0),0,1))+'%'})}
let ctxSec=$('#top');const pop=$('#pop');let popK=null;
const heads={who:'Who',what:'What',when:'When',where:'Where'};
function showPop(k){popK=k;$$('#ctx button').forEach(b=>b.setAttribute('aria-expanded',String(b.dataset.k===k)));if(!k){pop.hidden=true;return}$('#popH').textContent=heads[k];$('#popP').textContent=ctxSec.dataset[k]||'';pop.hidden=false}
$$('#ctx button').forEach(b=>b.addEventListener('click',()=>showPop(popK===b.dataset.k?null:b.dataset.k)));
document.addEventListener('keydown',e=>{if(e.key==='Escape')showPop(null)});
const secs=$$('[data-flock]');
const so=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){ctxSec=e.target;sky.setMode(e.target.dataset.flock);if(popK)showPop(popK)}})},{rootMargin:'-45% 0px -50% 0px'});
// the flock spells a word over the hero and over each chapter title band
let formEl=null;
const fo=new IntersectionObserver(es=>{es.forEach(e=>{const el=e.target;
 if(e.isIntersecting){const hero=el.classList.contains('hero');const wide=innerWidth>860;if(hero&&!wide)return;formEl=el;
  if(hero)sky.setForm(el.dataset.form,()=>[sky.W*.765,sky.H*.5],true,true);
  else sky.setForm(el.dataset.form,()=>{const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height*.42]},false,false)}
 else if(formEl===el){formEl=null;sky.clearForm()}})},{rootMargin:'-30% 0px -30% 0px'});
$$('[data-form]').forEach(el=>fo.observe(el));
secs.forEach(s=>so.observe(s));

/* ---------- speech ---------- */
const TTS=('speechSynthesis' in window)?window.speechSynthesis:null;
let VOICE=null;
function pickVoice(){
 if(!TTS)return;const vs=TTS.getVoices().filter(v=>/^en([-_]|$)/i.test(v.lang));if(!vs.length)return;
 const score=v=>{const n=v.name;let s=0;
  if(/natural/i.test(n))s+=120;if(/google/i.test(n))s+=70;if(/online/i.test(n))s+=30;if(/neural|enhanced|premium|siri/i.test(n))s+=50;
  if(/aria|jenny|guy|ava|andrew|emma|brian|samantha|daniel|karen|moira/i.test(n))s+=15;if(/en[-_]US/i.test(v.lang))s+=10;if(!v.localService)s+=5;
  if(/espeak|compact|novelty|zarvox|whisper|bells|bad news|jester|trinoids|albert|bahh|boing|bubbles|cellos|deranged|hysterical|organ|superstar|wobble|fred|junior|ralph|grandma|grandpa|rocko|shelley|flo|eddy|reed|sandy/i.test(n))s-=200;
  return s};
 VOICE=vs.slice().sort((a,b)=>score(b)-score(a))[0];
}
if(TTS){pickVoice();try{TTS.addEventListener('voiceschanged',pickVoice)}catch(e){TTS.onvoiceschanged=pickVoice}}
// short sentences sound more natural and keep Chrome's online voices from cutting off mid paragraph
function sentences(t){
 const safe=t.replace(/\b(St|Mr|Mrs|Dr|Sr|Jr|No|[A-Z])\./g,'$1․');
 return (safe.match(/[^.!?]+[.!?]+["'”)]*\s*|[^.!?]+$/g)||[safe]).map(x=>x.replace(/․/g,'.').trim()).filter(Boolean);
}
function utter(text,rate){const u=new SpeechSynthesisUtterance(text);if(VOICE){u.voice=VOICE;u.lang=VOICE.lang}u.rate=rate||.94;u.pitch=1;return u}
let readingBtn=null;
function stopReading(){if(TTS)TTS.cancel();if(readingBtn){readingBtn.setAttribute('aria-pressed','false');readingBtn.textContent='Read this to me'}readingBtn=null}
$$('.read').forEach(b=>{
 if(!TTS){b.hidden=true;return}
 b.addEventListener('click',()=>{
  if(readingBtn===b){stopReading();return}stopReading();
  const panel=b.closest('.panel');const parts=[panel.querySelector('h2').textContent,...$$('.prose p',panel).map(p=>p.textContent)];
  readingBtn=b;b.setAttribute('aria-pressed','true');b.textContent='Stop reading';
  const all=parts.flatMap(sentences);all.forEach((txt,i)=>{const u=utter(txt,.94);if(i===all.length-1)u.onend=()=>{if(readingBtn===b)stopReading()};TTS.speak(u)});
 });
});

/* ---------- when a figure scrolls into view ---------- */
function whenSeen(el,fn){const io=new IntersectionObserver(es=>es.forEach(e=>fn(e.isIntersecting)),{rootMargin:'100px'});io.observe(el)}
function fitCanvas(cv,h){const d=Math.min(devicePixelRatio||1,2);const w=cv.clientWidth||cv.parentElement.clientWidth;cv.style.height=h+'px';cv.width=Math.round(w*d);cv.height=Math.round(h*d);return{w,h,d}}

/* ---------- migration map ---------- */
(()=>{
 if(!$('#migmap'))return;
 const cv=$('#migmap'),g=cv.getContext('2d');
 const CITY=[
  {n:'New York',p:[40.71,-74.0],v:[91709,152467,327706],dx:10,dy:-2,al:'left'},
  {n:'Chicago',p:[41.88,-87.63],v:[44103,109458,233903],dx:-10,dy:-12,al:'right'},
  {n:'Philadelphia',p:[39.95,-75.17],v:[84459,134229,219599],dx:10,dy:16,al:'left'},
  {n:'Detroit',p:[42.33,-83.05],v:[5741,40838,120066],dx:0,dy:-16,al:'center'},
  {n:'Cleveland',p:[41.5,-81.69],v:[8448,34451,71899],dx:6,dy:-12,al:'left'},
  {n:'Pittsburgh',p:[40.44,-80.0],v:[25623,37725,54983],dx:-2,dy:22,al:'right'}];
 const ORIG=[['New Orleans',29.95,-90.07],['Jackson',32.3,-90.18],['Memphis',35.15,-90.05],['Birmingham',33.52,-86.8],['Atlanta',33.75,-84.39],['Jacksonville',30.33,-81.66],['Savannah',32.08,-81.09]];
 const ROUTES=[
  {pts:[[29.95,-90.07],[32.3,-90.18],[35.15,-90.05],[37.0,-89.18],[40.1,-88.24],[41.88,-87.63]],dest:[1]},
  {pts:[[33.52,-86.8],[36.16,-86.78],[38.25,-85.76],[39.1,-84.51],[41.65,-83.54],[42.33,-83.05]],dest:[3]},
  {pts:[[30.33,-81.66],[32.08,-81.09],[34.2,-79.76],[37.54,-77.43],[38.9,-77.04],[39.29,-76.61],[39.95,-75.17],[40.71,-74.0]],dest:[2,0]},
  {pts:[[33.75,-84.39],[35.05,-85.31],[35.96,-83.92],[38.35,-81.63],[40.44,-80.0],[41.5,-81.69]],dest:[5,4]}];
 const COAST=[[44.8,-66.95],[43.9,-69.2],[43,-70.7],[42.2,-70.9],[41.7,-70],[41.5,-71],[41.3,-72.5],[41,-73.7],[40.6,-74],[39.9,-74.1],[39.4,-74.4],[38.95,-74.9],[38.4,-75.05],[37.9,-75.4],[37.2,-75.95],[36.5,-75.9],[35.9,-75.6],[35.25,-75.5],[34.7,-76.6],[34.2,-77.8],[33.85,-78.5],[33.3,-79.2],[32.75,-79.85],[32.1,-80.8],[31.4,-81.3],[30.3,-81.4],[29.2,-81],[28.4,-80.6],[27.2,-80.2],[26.4,-80.05],[25.8,-80.15],[25.15,-81],[25.9,-81.7],[26.6,-82.1],[27.5,-82.6],[28.2,-82.75],[29.1,-83],[29.7,-83.8],[30.05,-84.3],[29.9,-85],[30.2,-85.8],[30.4,-86.6],[30.35,-87.5],[30.25,-88.1],[30.4,-88.9],[30.25,-89.6],[29.95,-89.4],[29.4,-89.6],[29.05,-89.3],[29.2,-90.1],[29.55,-91],[29.6,-92.2],[29.75,-93.5],[29.55,-94.5],[29.3,-94.8],[28.7,-95.8],[28.1,-96.9],[27.6,-97.2],[26.9,-97.4]];
 const LAKES=[[[46,-85],[45.8,-86.6],[44.9,-87.4],[44.5,-87.6],[43,-87.9],[42,-87.65],[41.6,-87.4],[41.75,-86.7],[42.4,-86.3],[43.2,-86.3],[44,-86.5],[44.9,-85.6],[45.8,-84.9]],[[42.9,-78.9],[42.5,-79.3],[42.1,-80.1],[41.7,-81.3],[41.45,-82],[41.4,-82.7],[41.7,-83.45],[42,-83.1],[42.3,-82.3],[42.55,-81.3],[42.8,-80.1]],[[43,-82.4],[43.6,-82.5],[44,-83.3],[44.7,-83.3],[45.4,-83.8],[45.8,-84.7],[46.2,-83.9],[45.9,-82],[45.3,-81.3],[44.5,-81.5],[43.9,-81.7],[43.2,-81.9]],[[43.2,-79.8],[43.6,-79.4],[43.9,-78],[44.2,-76.4],[43.5,-76.2],[43.3,-77.5],[43.2,-79]]];
 const MISS=[[44.95,-93.1],[43.8,-91.25],[42.5,-90.65],[41.5,-90.55],[40.4,-91.4],[39,-90.6],[38.6,-90.2],[37.3,-89.5],[37,-89.18],[36,-89.6],[35.15,-90.05],[34,-91],[32.3,-90.9],[31,-91.6],[30.45,-91.2],[29.95,-90.07],[29.2,-89.35]];
 const OHIO=[[40.44,-80],[39.4,-81.45],[38.4,-82.6],[38.75,-83.7],[39.1,-84.51],[38.25,-85.76],[37.85,-87],[37,-88.2],[37,-89.18]];
 const K=Math.cos(37*Math.PI/180),LON0=-97.6,LON1=-66.5,LAT0=24.6,LAT1=47.4;
 let W=0,H=0,D=1,sc=1,ox=0,oy=0,yr=2,view='size',vis=false,trav=[],shown=CITY.map(c=>c.v[2]),lastT=0,raf=0,pulse=CITY.map(()=>0);
 ROUTES.forEach((r,i)=>r.wait=1+i*2.5);
 const P=(lat,lon)=>[ox+(lon-LON0)*K*sc,oy+(LAT1-lat)*sc];
 function size(){const w=cv.parentElement.clientWidth;const h=Math.min(620,Math.max(300,w*.86));({w:W,h:H,d:D}=fitCanvas(cv,h));const pad=14;sc=Math.min((W-2*pad)/((LON1-LON0)*K),(H-2*pad)/(LAT1-LAT0));ox=(W-(LON1-LON0)*K*sc)/2;oy=(H-(LAT1-LAT0)*sc)/2;ROUTES.forEach(r=>{r.xy=r.pts.map(p=>P(p[0],p[1]));r.cum=[0];for(let i=1;i<r.xy.length;i++)r.cum.push(r.cum[i-1]+Math.hypot(r.xy[i][0]-r.xy[i-1][0],r.xy[i][1]-r.xy[i-1][1]));r.endFor=r.dest.map(ci=>{const c=CITY[ci].p;let best=0,bd=1e9;r.pts.forEach((q,i)=>{const d=Math.abs(q[0]-c[0])+Math.abs(q[1]-c[1]);if(d<bd){bd=d;best=i}});return r.cum[best]});r.ties=[];const L=r.cum[r.cum.length-1];for(let d=5;d<L;d+=10)r.ties.push(at(r,d))});draw(0)}
 const val=(c,y)=>view==='size'?c.v[y]:(y===0?0:(c.v[y]-c.v[0])/c.v[0]*100);
 function line(pts,close){g.beginPath();pts.forEach((p,i)=>{const q=P(p[0],p[1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});if(close)g.closePath()}
 function at(r,d){let i=1;while(i<r.cum.length-1&&r.cum[i]<d)i++;const a=r.xy[i-1],b=r.xy[i],seg=r.cum[i]-r.cum[i-1]||1,f=clamp((d-r.cum[i-1])/seg,0,1);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,Math.atan2(b[1]-a[1],b[0]-a[0])]}
 function rr(x,y,w,h,r){g.beginPath();if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)}
 function car(x,y,a,loco,alpha,z){g.save();g.translate(x,y);g.rotate(a);g.scale(z,z);g.globalAlpha=alpha;
  if(loco){g.fillStyle='#e9b44c';rr(-8,-5,16,10,2.5);g.fill();g.fillStyle='#8a5a12';g.fillRect(-8,-5,5,10);g.fillStyle='#2a1d0a';g.beginPath();g.arc(4.5,0,2.3,0,TAU);g.fill()}
  else{g.fillStyle='#e9dfcd';rr(-7,-4.5,14,9,2);g.fill();g.fillStyle='#3a2d55';for(let i=-1;i<=1;i++)g.fillRect(i*4.2-1.3,-2.4,2.6,4.8)}
  g.restore()}
 function draw(dt){
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.globalAlpha=1;
  g.fillStyle='rgba(134,166,200,.09)';g.strokeStyle='rgba(134,166,200,.22)';g.lineWidth=1;LAKES.forEach(l=>{line(l,true);g.fill();g.stroke()});
  g.strokeStyle='rgba(244,236,221,.28)';g.lineWidth=1.2;line(COAST);g.stroke();
  g.strokeStyle='rgba(134,166,200,.38)';g.lineWidth=1.5;line(MISS);g.stroke();line(OHIO);g.stroke();
  ROUTES.forEach(r=>{g.strokeStyle='rgba(233,180,76,.3)';g.lineWidth=2;g.beginPath();r.xy.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
   g.strokeStyle='rgba(233,180,76,.2)';g.lineWidth=1;g.beginPath();r.ties.forEach(([x,y,a])=>{const nx=-Math.sin(a)*3.6,ny=Math.cos(a)*3.6;g.moveTo(x-nx,y-ny);g.lineTo(x+nx,y+ny)});g.stroke()});
  ORIG.forEach(o=>{const p=P(o[1],o[2]);g.fillStyle='rgba(244,236,221,.55)';g.beginPath();g.arc(p[0],p[1],2.6,0,TAU);g.fill()});
  // trains, one slow train at a time per line, more often when more people were moving
  const z=clamp(W/620,.85,1.25);
  if(dt){const gr=CITY.map(c=>yr===0?c.v[0]:c.v[yr]-c.v[yr-1]);const rg=ROUTES.map(r=>r.dest.reduce((t,ci)=>t+gr[ci],0)),mx=Math.max(...rg);
   ROUTES.forEach((r,ri)=>{r.wait-=dt;const mine=trav.filter(t=>t.r===r).length;if(r.wait<=0&&mine<2){const tot=rg[ri];let pick=Math.random()*tot,j=0;for(;j<r.dest.length-1;j++){pick-=gr[r.dest[j]];if(pick<=0)break}
    trav.push({r,end:r.endFor[j],ci:r.dest[j],d:0,puffs:[],pt:0,v:r.cum[r.cum.length-1]/32});r.wait=yr===0?26:26-15*(rg[ri]/mx)}})}
  for(const t of trav){if(dt){t.d+=t.v*dt;t.pt+=dt}
   const al=clamp(Math.min(t.d/24,(t.end-t.d)/18),0,1);
   if(dt&&t.pt>.5&&t.d<t.end-10){t.pt=0;const [x,y,a]=at(t.r,t.d);t.puffs.push({x:x+Math.cos(a)*5*z,y:y+Math.sin(a)*5*z,age:0})}
   t.puffs=t.puffs.filter(p=>(p.age+=dt)<2.4);
   t.puffs.forEach(p=>{g.globalAlpha=.3*(1-p.age/2.4)*al;g.fillStyle='#d8d0e6';g.beginPath();g.arc(p.x+p.age*2,p.y-p.age*7,(2+p.age*2.6)*z,0,TAU);g.fill()});
   [0,17,31,45].forEach((off,k)=>{const d=t.d-off*z;if(d<0)return;const [x,y,a]=at(t.r,d);car(x,y,a,k===0,al,z)})}
  g.globalAlpha=1;
  trav=trav.filter(t=>{if(t.d>=t.end){pulse[t.ci]=1;return false}return true});
  // cities
  const vals=CITY.map(c=>val(c,yr)),mx=view==='size'?327706:2000,Rm=Math.max(16,W*.075);
  CITY.forEach((c,i)=>{shown[i]+=(vals[i]-shown[i])*(dt?Math.min(1,dt*3):1);const p=P(c.p[0],c.p[1]);const r=Math.max(4,Math.sqrt(Math.max(0,shown[i])/mx)*Rm);
   g.fillStyle='rgba(233,180,76,.18)';g.strokeStyle='#e9b44c';g.lineWidth=1.6;g.beginPath();g.arc(p[0],p[1],r,0,TAU);g.fill();g.stroke();
   if(pulse[i]>0){g.strokeStyle=`rgba(233,180,76,${pulse[i]*.8})`;g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],r+(1-pulse[i])*18,0,TAU);g.stroke();pulse[i]=Math.max(0,pulse[i]-dt*.6)}
   g.fillStyle='#eee5d4';g.font='700 14px "Libre Franklin",sans-serif';g.textAlign=c.al;const lx=p[0]+(c.al==='left'?r+c.dx:c.al==='right'?-r+c.dx:0),ly=p[1]+(c.al==='center'?-r+c.dy:c.dy);
   g.lineWidth=4;g.strokeStyle='rgba(10,9,13,.9)';g.strokeText(c.n,lx,ly);g.fillText(c.n,lx,ly);
  });
 }
 function loop(now){const dt=Math.min(.1,(now-(lastT||now))/1000);lastT=now;draw(RM?0:dt);raf=vis?requestAnimationFrame(loop):0}
 whenSeen(cv,v=>{vis=v;if(v&&!raf){lastT=0;raf=requestAnimationFrame(loop)}});
 const rows=$('#migrows'),call=$('#migcall'),hr=$('#harlemrows');
 const nf=n=>Math.round(n).toLocaleString('en-US');
 function table(){
  const yrs=['1910','1920','1930'];const list=CITY.map(c=>({n:c.n,v:val(c,yr)})).sort((a,b)=>b.v-a.v);const mx=Math.max(1,...list.map(x=>x.v));
  rows.innerHTML=list.map(x=>`<div class="row"><span>${x.n}</span><div class="track"><span style="width:${(x.v/mx*100).toFixed(1)}%"></span></div><span class="v">${view==='size'?nf(x.v):(yr===0?'no change':'+'+nf(x.v)+'%')}</span></div>`).join('');
  if(view==='size')call.textContent=yr===0?'In 1910 New York and Philadelphia had the largest Black communities in the North. Detroit had fewer than 6,000 Black residents.':yr===1?'By 1920 Chicago had more than doubled. Wartime factory jobs pulled people north fast.':'By 1930 New York had 327,706 Black residents, more than any city in the country, and most lived in Harlem.';
  else call.textContent=yr===0?'Pick 1920 or 1930 to see how fast each city grew after 1910.':'Detroit grew faster than any other city on this map. Its Black population went from 5,741 in 1910 to 120,066 in 1930, about twenty times larger, as auto plants hired workers by the thousands.';
  const H=[19257,71674,187151];hr.innerHTML=H.map((v,i)=>`<div class="row" style="opacity:${i<=yr?1:.35}"><span>${yrs[i]}</span><div class="track"><span style="width:${(v/H[2]*100).toFixed(1)}%"></span></div><span class="v">${nf(v)}</span></div>`).join('');
 }
 $$('[data-yr]').forEach(b=>b.addEventListener('click',()=>{yr=+b.dataset.yr;$$('[data-yr]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));trav=[];ROUTES.forEach((r,i)=>r.wait=.5+i*1.5);table();if(RM)draw(0)}));
 $$('[data-view]').forEach(b=>b.addEventListener('click',()=>{view=b.dataset.view;$$('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));table();if(RM)draw(0)}));
 const ro=new ResizeObserver(()=>size());ro.observe(cv.parentElement);table();
})();

/* ---------- sorter ---------- */
(()=>{
 if(!$('#sortarea'))return;
 const ANS=[['Looking for better wages.','w'],['So I could support my family.','w'],['Tired of being a flunky.','s'],['I just happened to drift here.','x'],['Some of my people were here.','f'],['Persuaded by friends.','f'],["Wanted to make more money so I could go into business; couldn't do it in the South.",'w'],['To earn more money.','w'],['For better wages.','w'],['Wanted to change and come to the North.','s'],['Came to get more money for work.','w'],['To better my conditions.','c'],['Better conditions.','c'],['Better conditions.','c'],['Better living.','c'],['More work; came on visit and stayed.','w'],['Wife persuaded me.','f'],['To establish a church.','f'],['Tired of the South.','s'],['To get away from the South, and to earn more money.','s']];
 const G={w:'Money and work',c:'Better living conditions',s:'Getting away from the South',f:'Family, friends and church',x:'Just drifted here'};
 const area=$('#sortarea'),call=$('#sortcall'),sb=$('#sortBtn'),ub=$('#unsortBtn');let guess=null;
 const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const card=(a,i)=>`<span class="ans"><b>${i+1}</b>${esc(a[0])}</span>`;
 function pile(){area.innerHTML='<div class="pile">'+ANS.map(card).join('')+'</div>';call.hidden=true;sb.hidden=false;ub.hidden=true}
 function sorted(){const keys=['w','c','s','f','x'];area.innerHTML='<div class="cols">'+keys.map(k=>{const items=ANS.map((a,i)=>[a,i]).filter(x=>x[0][1]===k);return `<div class="col"><span class="cnt">${items.length}</span><h4>${G[k]}</h4><div class="track"><span style="width:${items.length/7*100}%"></span></div>${items.map(x=>card(x[0],x[1])).join('')}</div>`}).join('')+'</div>';
  const g=guess?(guess==='w'?'Your guess was right. ':'You guessed '+G[guess].toLowerCase()+'. '):'';
  call.textContent=g+'Money and work came up most, in 7 of the 20 answers. The other big reasons came up 4 times each. Answer 20 gives two reasons at once, getting away from the South and earning more money, and it is counted here under getting away.';call.hidden=false;sb.hidden=true;ub.hidden=false;
  if(!RM)$$('.col .ans',area).forEach((e,i)=>{e.style.opacity=0;e.style.transform='translateY(-14px)';setTimeout(()=>{e.style.opacity=1;e.style.transform='none'},40+i*45)});sky.startle()}
 $$('#guess .btn').forEach(b=>b.addEventListener('click',()=>{guess=b.dataset.g;$$('#guess .btn').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
 sb.addEventListener('click',sorted);ub.addEventListener('click',pile);pile();
 const FREE=[['Yes. Go anywhere you want to go; voting; don\'t have to look up to the white man, get off the street for him, and go to the buzzard roost at shows.','The buzzard roost was the top balcony where Black customers were forced to sit in Southern theaters.'],['Yes. Can go any place I like here. At home I was segregated and not treated like I had any rights.',''],['Yes. Can vote; no lynching; no fear of mobs; can express my opinion and defend myself.',''],['Yes. Feel free to do anything I please. Not dictated to by white people.',''],['Yes. Can vote; feel free; haven\'t any fear; make more money.',''],['Yes. Just seem to feel a general feeling of good-fellowship.','']];
 const fr=$('#free');fr.innerHTML=FREE.map(f=>`<div class="qcard">"${esc(f[0])}"${f[1]?`<small>${esc(f[1])}</small>`:''}<small>Migrant interviewed in Chicago, printed in The Negro in Chicago, 1922</small></div>`).join('');
 $$('#sorter [data-dir]').forEach(b=>b.addEventListener('click',()=>{const w=fr.firstElementChild.getBoundingClientRect().width+14;fr.scrollBy({left:w*(+b.dataset.dir),behavior:RM?'auto':'smooth'})}));
 fr.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();$(`#sorter [data-dir="${e.key==='ArrowRight'?1:-1}"]`).click()}});
})();

/* ---------- twelve bar blues ---------- */
(()=>{
 if(!$('#twelve'))return;
 const V={handy:['I hate to see the evening sun go down','Hate to see the evening sun go down',"'Cause my baby, he done left this town"],hughes:['I got the Weary Blues / And I can\'t be satisfied.','Got the Weary Blues / And can\'t be satisfied—',"I ain't happy no mo' / And I wish that I had died."]};
 const CH=['C7','C7','C7','C7','F7','F7','C7','C7','G7','F7','C7','G7'];
 const box=$('#twelve'),btn=$('#bluesPlay');let verse='handy',run=null;
 function render(){box.innerHTML=[0,1,2].map(r=>`<div class="trow ${r===2?'b':''}" data-r="${r}"><span class="tag">${r===2?'B':'A'}</span><div class="bars">${CH.slice(r*4,r*4+4).map(c=>`<i>${c}</i>`).join('')}</div><p class="lyr"></p></div>`).join('');$$('.lyr',box).forEach((p,i)=>p.textContent=V[verse][i])}
 render();
 $$('[data-verse]').forEach(b=>b.addEventListener('click',()=>{verse=b.dataset.verse;$$('[data-verse]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$$('.lyr',box).forEach((p,i)=>p.textContent=V[verse][i])}));
 const VO={C7:[58,64,67,70],F7:[57,63,65,69],G7:[59,62,65,67]},RT={C7:36,F7:41,G7:43};
 function clear(){$$('.bars i',box).forEach(i=>i.classList.remove('hit'));$$('.trow',box).forEach(r=>r.classList.remove('live'))}
 btn.addEventListener('click',()=>{
  if(run){run.stop();return}
  prepSynth();if(!A.ctx)return;run=synth.run();const r=run;btn.textContent='Stop';
  r.onstop=()=>{clear();btn.textContent='Play the twelve bars';if(run===r)run=null};
  const beat=60/96,sw=beat*.66,t0=A.ctx.currentTime+.12;
  CH.forEach((c,bi)=>{const bt=t0+bi*4*beat,root=RT[c],walk=[0,4,7,9];
   for(let k=0;k<4;k++){synth.bass(r,bt+k*beat,root+walk[k],beat*.9,.5);synth.hat(r,bt+k*beat+sw,.12);if(k%2)synth.hat(r,bt+k*beat,.2)}
   VO[c].forEach(m=>{synth.tone(r,bt,m,beat*1.6,.07);synth.tone(r,bt+beat*2+sw,m,beat*.8,.06)});
   if(bi%4>=2)[79,76,74].forEach((m,j)=>synth.tone(r,bt+j*beat*.66+beat*.5,m,beat*.6,.06,'sine'));
   r.timers.push(setTimeout(()=>{clear();const cells=$$('.bars i',box);cells[bi].classList.add('hit');box.children[(bi/4)|0].classList.add('live')},(bt-A.ctx.currentTime)*1000));
  });
  r.timers.push(setTimeout(()=>r.stop(),(t0+48*beat+.6-A.ctx.currentTime)*1000));
  refreshPlaying();
 });
})();

/* ---------- stride left hand ---------- */
(()=>{
 if(!$('#keys'))return;
 const keys=$('#keys'),LO=36,HI=72,white=[0,2,4,5,7,9,11];const wm=[];
 for(let m=LO;m<=HI;m++)if(white.includes(m%12))wm.push(m);
 keys.innerHTML=wm.map(m=>`<div class="w" data-m="${m}">${m%12===0?`<span class="klab">C${Math.floor(m/12)-1}</span>`:''}</div>`).join('');
 const wW=100/wm.length;for(let m=LO;m<=HI;m++)if(!white.includes(m%12)){const idx=wm.indexOf(m-1);const k=document.createElement('div');k.className='k';k.dataset.m=m;k.style.left=((idx+1)*wW)+'%';keys.appendChild(k)}
 const sl=$('#strideTempo'),out=$('#strideOut'),btn=$('#stridePlay');let run=null,bpm=+sl.value;
 sl.addEventListener('input',()=>{bpm=+sl.value;out.textContent=bpm+' beats a minute'});
 const PAT=[[[36,48],[52,55,60]],[[43,55],[52,55,60]],[[41,53],[57,60,65]],[[36,48],[57,60,65]],[[43,55],[53,59,62]],[[38,50],[53,59,62]],[[36,48],[52,55,60]],[[43,55],[52,55,58]]];
 function light(ms){$$('.hit',keys).forEach(e=>e.classList.remove('hit'));ms.forEach(m=>{const e=keys.querySelector(`[data-m="${m}"]`);if(e)e.classList.add('hit')})}
 btn.addEventListener('click',()=>{
  if(run){run.stop();return}
  prepSynth();if(!A.ctx)return;run=synth.run();const r=run;btn.textContent='Stop';r.onstop=()=>{light([]);btn.textContent='Play the left hand';if(run===r)run=null};
  let next=A.ctx.currentTime+.1,step=0;
  r.iv=setInterval(()=>{while(next<A.ctx.currentTime+.15){const beat=60/bpm,half=PAT[(step>>1)%PAT.length],ms=half[step&1];
    if(step&1)ms.forEach(m=>synth.tone(r,next,m,beat*.7,.08));else ms.forEach(m=>synth.tone(r,next,m,beat*.9,.13));
    const when=next,ms2=ms;r.timers.push(setTimeout(()=>light(ms2),(when-A.ctx.currentTime)*1000));next+=beat;step++}},30);
  refreshPlaying();
 });
})();

/* ---------- two bands ---------- */
(()=>{
 if(!$('#bandfly'))return;
 const R=[[['King Oliver','cornet, leader','brass'],['Louis Armstrong','second cornet','brass'],['Honoré Dutrey','trombone','brass'],['Johnny Dodds','clarinet','reeds'],['Lil Hardin','piano','rhythm'],['Bill Johnson','banjo','rhythm'],['Baby Dodds','drums','rhythm']],
  [['Elmer Chambers','trumpet','brass'],['Howard Scott','trumpet','brass'],['Louis Armstrong','cornet','brass'],['Charlie Green','trombone','brass'],['Buster Bailey','clarinet, alto sax','reeds'],['Don Redman','alto sax, arranger','reeds'],['Coleman Hawkins','tenor sax','reeds'],['Fletcher Henderson','piano, leader','rhythm'],['Charlie Dixon','banjo','rhythm'],['Ralph Escudero','tuba','rhythm'],['Kaiser Marshall','drums','rhythm']]];
 $$('[data-roster]').forEach(el=>{const r=R[+el.dataset.roster];el.innerHTML='';r.forEach(m=>{const c=document.createElement('span');c.className='chip '+m[2];const b=document.createElement('b');b.textContent=m[0];c.append(b,m[1]);el.append(c)})});
 const cv=$('#bandfly'),g=cv.getContext('2d');let W=0,H=0,D=1,band=0,birds=[],vis=false,raf=0,last=0;
 const col={brass:0,reeds:2,rhythm:1};const tint={brass:'#e9b44c',reeds:'#cf6448',rhythm:'#86a6c8'};
 const TS={};['brass','reeds','rhythm'].forEach(s=>{TS[s]=[0,1,2].map(k=>noteSprite(k,tint[s],64))});
 function setBand(b){band=b;$$('.band').forEach(x=>x.classList.toggle('sel',+x.dataset.band===b));const want=R[b];
  birds.forEach(x=>x.leave=true);want.forEach((m,i)=>{birds.push({x:Math.random()<.5?-20:W+20,y:Math.random()*H,vx:0,vy:0,s:m[2],k:i%3,ph:Math.random()*TAU,leave:false,slot:i,n:want.length})})}
 function size(){({w:W,h:H,d:D}=fitCanvas(cv,220))}
 function loop(now){const k=Math.min(3,(now-(last||now))/16.67);last=now;g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);const lv=A.level,t=now/1000;
  birds=birds.filter(b=>!(b.leave&&(b.x<-40||b.x>W+40)));
  for(const b of birds){let tx,ty;if(b.leave){tx=b.x<W/2?-80:W+80;ty=b.y}else{const sec=b.s==='brass'?0:b.s==='reeds'?1:2;const a=t*.6+b.slot/b.n*TAU;tx=W/2+Math.cos(a)*(W*.32+sec*-W*.07)*(1+lv*.2);ty=H/2+Math.sin(a*1.3)*H*.3+Math.sin(t*2+b.slot)*6*(1+lv*3)}
   const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;b.vx+=(dx/d*4-b.vx)*.06*k;b.vy+=(dy/d*4-b.vy)*.06*k;b.x+=b.vx*k;b.y+=b.vy*k;b.ph+=(.25+lv*.3)*k;
   const a=Math.atan2(b.vy,b.vx)+Math.PI/2,c=Math.cos(a),s=Math.sin(a),fl=.5+.5*Math.abs(Math.sin(b.ph)),z=.55*(1+lv*.4);
   g.setTransform(D*c*fl*z,D*s*fl*z,-D*s*z,D*c*z,D*b.x,D*b.y);g.drawImage(TS[b.s][b.k],-32,-32)}
  g.setTransform(D,0,0,D,0,0);g.font='italic 600 '+(W<520?18:24)+'px "Bodoni Moda",serif';g.fillStyle='rgba(244,236,221,.8)';g.textAlign='center';g.fillText(band?'Eleven players, 1925':'Seven players, 1923',W/2,H/2+8);
  raf=vis?requestAnimationFrame(loop):0}
 whenSeen(cv,v=>{vis=v;if(v&&!raf){last=0;raf=requestAnimationFrame(loop)}});
 new ResizeObserver(size).observe(cv.parentElement);size();setBand(0);
 $$('.band').forEach(el=>{el.addEventListener('click',e=>{if(e.target.closest('.disc,.pbtn'))setBand(+el.dataset.band)})});
})();

/* ---------- swing loop ---------- */
(()=>{
 if(!$('#swingrow'))return;
 const row=$('#swingrow'),sl=$('#swingAmt'),out=$('#swingOut'),btn=$('#swingPlay');let ratio=.5,run=null;
 row.innerHTML='';for(let i=0;i<4;i++){const b=document.createElement('b');b.style.left=(i*25+.5)+'%';row.appendChild(b)}
 const dots=[];for(let i=0;i<8;i++){const d=document.createElement('i');if(i%2)d.className='off';row.appendChild(d);dots.push(d)}
 function place(){dots.forEach((d,i)=>{const beat=i>>1,pos=beat+(i%2?ratio:0);d.style.left=(pos*25+3)+'%'});out.textContent=ratio<.53?'Straight':ratio<.62?'A little swing':ratio<.7?'Swing':'Heavy swing'}
 function set(v){ratio=v/100;sl.value=v;place()}
 sl.addEventListener('input',()=>set(+sl.value));$$('[data-sw]').forEach(b=>b.addEventListener('click',()=>set(+b.dataset.sw)));place();
 const BASS=[36,40,43,45,41,45,48,50],MEL=[72,74,75,76,79,76,74,72,70,72,74,75,74,72,70,67];
 btn.addEventListener('click',()=>{
  if(run){run.stop();return}
  prepSynth();if(!A.ctx)return;run=synth.run();const r=run;btn.textContent='Stop';r.onstop=()=>{dots.forEach(d=>d.classList.remove('on'));btn.textContent='Play the loop';if(run===r)run=null};
  const beat=60/132;let next=A.ctx.currentTime+.1,bi=0;
  r.iv=setInterval(()=>{while(next<A.ctx.currentTime+.18){const b=bi%8;
    synth.bass(r,next,BASS[b],beat*.9,.5);synth.hat(r,next,b%2?.22:.14);
    const off=next+beat*ratio;if(b%2)synth.hat(r,off,.12);
    synth.tone(r,next,MEL[(bi*2)%16],beat*ratio*.95,.08,'triangle');synth.tone(r,off,MEL[(bi*2+1)%16],beat*(1-ratio)*.95,.06,'triangle');
    const w1=next,w2=off,d1=(b%4)*2;r.timers.push(setTimeout(()=>{dots.forEach(d=>d.classList.remove('on'));dots[d1].classList.add('on')},(w1-A.ctx.currentTime)*1000));
    r.timers.push(setTimeout(()=>{dots.forEach(d=>d.classList.remove('on'));dots[d1+1].classList.add('on')},(w2-A.ctx.currentTime)*1000));
    next+=beat;bi++}},30);
  refreshPlaying();
 });
})();

/* ---------- Harlem map ---------- */
(()=>{
 if(!$('#harlem'))return;
 const PL=[
  {id:'lenox',n:'Lenox Avenue',y:'The main street',c:1,s:128,t:'Harlem\'s busiest street for music. It is the setting of Langston Hughes\'s 1925 poem The Weary Blues, about a piano player he heard here late one night under an old gas light.',h:'Pianos through open windows and street musicians playing for tips.'},
  {id:'lafayette',n:'Lafayette Theatre',y:'Opened 1912',c:2,s:131.6,t:'Seventh Avenue at 132nd Street. In 1913 it became one of the first big New York theaters to let Black audiences sit in the orchestra seats. A tree outside, called the Tree of Hope, was said to bring luck to performers who touched it.',h:'Big stage revues and dramas performed by its own acting company.'},
  {id:'library',n:'135th Street Library',y:'Schomburg collection, 1926',c:1.5,s:135.2,t:'A branch of the New York Public Library on West 135th Street. In 1926 it bought the collection of Arturo Schomburg, a Black Puerto Rican scholar who had gathered thousands of books, letters and artworks about Black history. Young writers met and read their work here. Today it is the Schomburg Center for Research in Black Culture.',h:'Poetry readings and long arguments about the future of Black art.'},
  {id:'smalls',n:'Smalls Paradise',y:'Opened 1925',c:2,s:134.7,t:'Seventh Avenue at 135th Street, opened by Ed Smalls. It was one of the few big Harlem clubs owned by a Black businessman, and it welcomed Black customers. Waiters danced the Charleston while carrying trays.',h:'Hot dance bands playing until dawn.'},
  {id:'abyssinian',n:'Abyssinian Baptist Church',y:'Moved uptown 1923',c:1.5,s:138,t:'West 138th Street. Under its pastor Adam Clayton Powell Sr. it grew into one of the largest Protestant congregations in the country. Many blues and jazz musicians first learned to sing and play in churches like this one.',h:'Spirituals and a full choir on Sunday morning.'},
  {id:'strivers',n:'Strivers\' Row',y:'Row houses from the 1890s',c:2.5,s:138.6,t:'Elegant brick row houses on West 138th and 139th Streets. By the 1920s successful Black doctors, lawyers, teachers and musicians lived here. The nickname poked fun at neighbors who seemed to be striving to get ahead.',h:'Parlor pianos and quiet dinner parties.'},
  {id:'savoy',n:'Savoy Ballroom',y:'Opened March 1926',c:1,s:140.5,t:'Lenox Avenue from 140th to 141st Street. A full block long with two bandstands, so one band could start the moment the other stopped. Black and white dancers shared the floor. Around 1928 its dancers named the Lindy Hop after Charles Lindbergh\'s flight across the Atlantic.',h:'Battles of the bands and hundreds of feet hitting the floor at once.'},
  {id:'cotton',n:'Cotton Club',y:'Opened 1923',c:1,s:142.3,t:'Lenox Avenue at 142nd Street, run by the gangster Owney Madden. Black performers filled the stage, but only white customers could buy a ticket. Duke Ellington\'s orchestra played here from 1927 to 1931 and reached the whole country through radio broadcasts.',h:'Ellington\'s growling horns and a floor show with dancers.'},
  {id:'rent',n:'A Saturday rent party',y:'Any block, any weekend',c:2.6,s:143.4,t:'Harlem tenants paid more than white New Yorkers paid for similar apartments, so families charged a small fee at the door and hired a stride pianist to keep guests dancing all night.',h:'Stride piano and the floor shaking under the dancers.'}];
 const AV=['Fifth Ave','Lenox Ave','Seventh Ave','Eighth Ave'],AVs=['5th','Lenox','7th','8th'];
 const cv=$('#harlem'),g=cv.getContext('2d'),vb=$('#venues'),card=$('#vcard');let W=0,H=0,D=1,sel=PL[6],vis=false,raf=0,last=0,fl=[];
 vb.innerHTML='';PL.forEach(p=>{const b=document.createElement('button');b.textContent=p.n;b.dataset.id=p.id;b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>pick(p));vb.appendChild(b)});
 const X=c=>66+(3.1-c)/3.25*(W-80),Y=s=>30+(145-s)/(145-124.5)*(H-50);
 function size(){const w=cv.parentElement.clientWidth;({w:W,h:H,d:D}=fitCanvas(cv,Math.min(600,Math.max(340,w*1.05))));if(!fl.length)for(let i=0;i<26;i++)fl.push({x:Math.random()*W,y:Math.random()*H,vx:0,vy:0,k:i%3,ph:Math.random()*TAU,o:Math.random()*TAU});draw(0)}
 function pick(p){sel=p;$$('#venues button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===p.id)));card.innerHTML='';const y=document.createElement('p');y.className='vy';y.textContent=p.y;const h=document.createElement('h4');h.textContent=p.n;const t=document.createElement('p');t.textContent=p.t;const hr=document.createElement('p');hr.className='hear';const b=document.createElement('b');b.textContent='What you would hear: ';hr.append(b,p.h);card.append(y,h,t,hr);if(RM)draw(0)}
 function draw(dt){
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);
  g.fillStyle='rgba(134,166,200,.07)';g.fillRect(X(-.15),Y(145),X(3.1)-X(-.15),Y(124.6)-Y(145));
  for(let s=125;s<=145;s++){const y=Y(s),maj=s%5===0;g.strokeStyle=maj?'rgba(244,236,221,.35)':'rgba(244,236,221,.12)';g.lineWidth=maj?1.6:1;g.beginPath();g.moveTo(X(-.15),y);g.lineTo(X(3.1),y);g.stroke();if(maj){g.fillStyle='rgba(244,236,221,.75)';g.font='13px "Libre Franklin",sans-serif';g.textAlign='right';g.fillText(s+'th',X(3.1)-6,y+4)}}
  for(let c=0;c<4;c++){const x=X(c);g.strokeStyle=c===1?'rgba(233,180,76,.55)':'rgba(244,236,221,.35)';g.lineWidth=c===1?3:2;g.beginPath();g.moveTo(x,Y(145));g.lineTo(x,Y(124.6));g.stroke();g.save();g.translate(x-6,Y(124.6)-8);g.rotate(-Math.PI/2);g.fillStyle='rgba(244,236,221,.7)';g.font='13px "Libre Franklin",sans-serif';g.textAlign='left';g.fillText(W<480?AVs[c]:AV[c],0,0);g.restore()}
  const lv=A.level,t=performance.now()/1000;
  if(sel){const px=X(sel.c),py=Y(sel.s);for(const b of fl){b.o+=.02*(dt||1)*(1+lv);const r=26+Math.sin(b.o*1.7+b.ph)*10+lv*14;const tx=px+Math.cos(b.o+b.ph)*r,ty=py+Math.sin(b.o*1.1+b.ph)*r*.8;b.vx+=((tx-b.x)*.05-b.vx)*.2*(dt||1);b.vy+=((ty-b.y)*.05-b.vy)*.2*(dt||1);b.x+=b.vx*(dt||1);b.y+=b.vy*(dt||1);b.ph+=.002;const a=Math.atan2(b.vy,b.vx)+Math.PI/2,c=Math.cos(a),s=Math.sin(a),f=.5+.5*Math.abs(Math.sin(t*9+b.ph*7)),z=.3;g.setTransform(D*c*f*z,D*s*f*z,-D*s*z,D*c*z,D*b.x,D*b.y);g.drawImage(sprite(b.k,0),-32,-32)}g.setTransform(D,0,0,D,0,0)}
  PL.forEach(p=>{const x=X(p.c),y=Y(p.s),on=p===sel;g.fillStyle=on?'#e9b44c':'rgba(207,100,72,.95)';g.strokeStyle='#060508';g.lineWidth=2;g.beginPath();g.arc(x,y,on?11:8,0,TAU);g.fill();g.stroke();
   if(on||W>620){g.font=(on?'700 ':'')+'14px "Libre Franklin",sans-serif';const tw=g.measureText(p.n).width;const right=x+14+tw<W-4;g.textAlign=right?'left':'right';g.fillStyle='rgba(6,5,8,.85)';const lx=right?x+13:x-13;g.fillRect(right?lx-3:lx-tw-3,y-11,tw+6,20);g.fillStyle=on?'#e9b44c':'#eee5d4';g.fillText(p.n,lx,y+4)}});
 }
 function loop(now){const dt=Math.min(3,(now-(last||now))/16.67);last=now;draw(RM?0:dt);raf=vis?requestAnimationFrame(loop):0}
 cv.addEventListener('click',e=>{const rc=cv.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;let best=null,bd=26;PL.forEach(p=>{const d=Math.hypot(X(p.c)-x,Y(p.s)-y);if(d<bd){bd=d;best=p}});if(best)pick(best)});
 whenSeen(cv,v=>{vis=v;if(v&&!raf){last=0;raf=requestAnimationFrame(loop)}});
 new ResizeObserver(size).observe(cv.parentElement);size();pick(sel);
})();

/* ---------- poems whose words fly ---------- */
function WordFlock(root,lines,rivers){
 const cv=$('canvas',root),g=cv.getContext('2d');let W=0,H=0,D=1,words=[],vis=false,raf=0,last=0,timers=[],landedAll=false,fs=20,lh=30;
 const isRiver=w=>rivers&&rivers[w.replace(/[^A-Za-z]/g,'')];
 function layout(){
  const w=cv.parentElement.clientWidth;fs=w<480?16:w<760?19:23;lh=fs*1.55;const pad=w<480?14:28;
  g.font=`italic 500 ${fs}px "Bodoni Moda",Georgia,serif`;const sp=g.measureText(' ').width;
  let y=pad+fs,idx=0;const slots=[];
  lines.forEach((ln,li)=>{if(ln===''){y+=lh*.55;return}let x=pad;const ind=ln.startsWith('  ');ln.trim().split(' ').forEach(tok=>{const tw=g.measureText(tok).width;if(x+tw>w-pad&&x>pad){x=pad+fs*1.2;y+=lh}slots.push({tok,x,y,li,tw});x+=tw+sp});y+=lh});
  const h=Math.max(260,y+pad-lh*.4);({w:W,h:H,d:D}=fitCanvas(cv,h));
  if(words.length!==slots.length){words=slots.map(s=>({t:s.tok,tx:s.x,ty:s.y,li:s.li,w:s.tw,x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*3,vy:(Math.random()-.5)*3,land:false,ph:Math.random()*TAU,ang:0}))}
  else slots.forEach((s,i)=>{const o=words[i];o.tx=s.x;o.ty=s.y;o.w=s.tw;if(o.land){o.x=s.x;o.y=s.y}});
  draw(0);
 }
 function draw(k){
  g.setTransform(D,0,0,D,0,0);g.clearRect(0,0,W,H);g.font=`italic 500 ${fs}px "Bodoni Moda",Georgia,serif`;g.textBaseline='alphabetic';
  const lv=A.level;let cx=0,cy=0,avx=0,avy=0;words.forEach(o=>{if(!o.land){cx+=o.x;cy+=o.y;avx+=o.vx;avy+=o.vy}});const nf=words.filter(o=>!o.land).length||1;cx/=nf;cy/=nf;avx/=nf;avy/=nf;
  const t=performance.now()/1000;
  for(const o of words){
   if(k){
    if(o.land){o.vx+=((o.tx-o.x)*.12-o.vx)*.35*k;o.vy+=((o.ty-o.y)*.12-o.vy)*.35*k}
    else{const mx=2.2*(1+lv);o.vx+=((cx-o.x)*.0006+(avx-o.vx)*.03+Math.cos(Math.sin(o.x*.01+t)*2+o.ph)*.06)*k;o.vy+=((cy-o.y)*.0006+(avy-o.vy)*.03+Math.sin(Math.cos(o.y*.012-t)*2+o.ph)*.06)*k;
     for(const p of words){if(p===o||p.land)continue;const dx=o.x-p.x,dy=o.y-p.y,d2=dx*dx+dy*dy;if(d2<1600&&d2>0){const d=Math.sqrt(d2);o.vx+=dx/d*.08*k;o.vy+=dy/d*.08*k}}
     if(o.x<20)o.vx+=.15*k;if(o.x>W-o.w-20)o.vx-=.15*k;if(o.y<fs+10)o.vy+=.15*k;if(o.y>H-14)o.vy-=.15*k;const s=Math.hypot(o.vx,o.vy);if(s>mx){o.vx*=mx/s;o.vy*=mx/s}}
    o.x+=o.vx*k;o.y+=o.vy*k;o.ph+=.2*k;
   }
   const settled=o.land&&Math.abs(o.x-o.tx)<1.5&&Math.abs(o.y-o.ty)<1.5;
   g.save();g.translate(o.x+o.w/2,o.y-fs*.3);
   if(!settled){const a=clamp(Math.atan2(o.vy,o.vx)*.25,-.5,.5);g.rotate(a);g.scale(1,.72+.28*Math.abs(Math.sin(o.ph)))}
   const riv=isRiver(o.t)&&landedAll;g.fillStyle=riv?'#e9b44c':settled?'#eee5d4':'rgba(244,236,221,.82)';
   if(riv){g.fillStyle='rgba(233,180,76,.16)';g.fillRect(-o.w/2-4,-fs*.75,o.w+8,fs*1.15);g.fillStyle='#e9b44c'}
   g.fillText(o.t,-o.w/2,fs*.3);g.restore();
  }
 }
 function loop(now){const k=Math.min(3,(now-(last||now))/16.67);last=now;draw(RM?0:k);if(RM)words.forEach(o=>{if(o.land){o.x=o.tx;o.y=o.ty}});raf=vis?requestAnimationFrame(loop):0}
 function clearT(){timers.forEach(clearTimeout);timers=[]}
 function landLine(li){words.forEach(o=>{if(o.li===li)o.land=true})}
 function finish(){landedAll=true;sky.startle()}
 const maxLi=Math.max(...lines.map((l,i)=>l===''?-1:i));
 function landAll(){clearT();if(TTS)TTS.cancel();landedAll=false;let n=0;lines.forEach((l,i)=>{if(l==='')return;timers.push(setTimeout(()=>{landLine(i);if(i===maxLi)timers.push(setTimeout(finish,900))},RM?0:n*650));n++})}
 function fly(){clearT();if(TTS)TTS.cancel();landedAll=false;words.forEach(o=>{o.land=false;o.vx=(Math.random()-.5)*6;o.vy=(Math.random()-.5)*6});}
 function read(){if(!TTS){landAll();return}clearT();TTS.cancel();stopReading();landedAll=false;words.forEach(o=>o.land=false);
  lines.forEach((l,i)=>{if(l==='')return;const u=utter(l.trim(),.86);u.onstart=()=>landLine(i);if(i===maxLi)u.onend=()=>{words.forEach(o=>o.land=true);finish()};TTS.speak(u)});}
 const panel=root.parentElement;
 $$('[data-act]',panel).forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.act;if(a==='land')landAll();else if(a==='fly')fly();else read()}));
 cv.addEventListener('click',e=>{if(!landedAll||!rivers)return;const rc=cv.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;const hit=words.find(o=>isRiver(o.t)&&x>o.x-6&&x<o.x+o.w+6&&y>o.y-fs&&y<o.y+8);if(hit&&rivers.onpick)rivers.onpick(hit.t.replace(/[^A-Za-z]/g,''))});
 cv.addEventListener('pointermove',e=>{if(!landedAll||!rivers){cv.style.cursor='';return}const rc=cv.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top;cv.style.cursor=words.some(o=>isRiver(o.t)&&x>o.x-6&&x<o.x+o.w+6&&y>o.y-fs&&y<o.y+8)?'pointer':''});
 whenSeen(cv,v=>{vis=v;if(v&&!raf){last=0;raf=requestAnimationFrame(loop)}});
 new ResizeObserver(layout).observe(cv.parentElement);
 (document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(layout);
 layout();
}
const RIVERS=["I've known rivers:","  I've known rivers ancient as the world and older than the flow of human blood in human veins.","","My soul has grown deep like the rivers.","","I bathed in the Euphrates when dawns were young.","I built my hut near the Congo and it lulled me to sleep.","I looked upon the Nile and raised the pyramids above it.","I heard the singing of the Mississippi when Abe Lincoln went down to New Orleans, and I've seen its muddy bosom turn all golden in the sunset.","","I've known rivers;","Ancient, dusky rivers.","","My soul has grown deep like the rivers."];
const GL={Euphrates:['The Euphrates','Flows through what is now Iraq. Some of the first cities in human history rose along its banks more than 5,000 years ago. Hughes begins with some of the oldest cities on earth.'],Congo:['The Congo','Runs through Central Africa. Many enslaved people brought to the Americas came from West and Central Africa. Here the speaker builds a home and rests.'],Nile:['The Nile','Flows north through Egypt. The pyramids at Giza rose beside it about 4,500 years ago. Hughes claims that ancient African achievement as part of his own story.'],Mississippi:['The Mississippi','As a young man Abraham Lincoln rode a flatboat down it to New Orleans, where enslaved people were bought and sold. The poem moves from the ancient world to American slavery, and ends with the river turning gold at sunset.']};
const gl=$('#riverGloss');
if($('#riversPoem'))WordFlock($('#riversPoem'),RIVERS,{Euphrates:1,Congo:1,Nile:1,Mississippi:1,onpick(n){const d=GL[n];if(!d)return;gl.innerHTML='';const h=document.createElement('h4');h.textContent=d[0];const p=document.createElement('p');p.style.margin='0';p.textContent=d[1];gl.append(h,p)}});
const ITOO=["I, too, sing America.","","I am the darker brother.","They send me to eat in the kitchen","When company comes,","But I laugh,","And eat well,","And grow strong.","","Tomorrow,","I'll be at the table","When company comes.","Nobody'll dare","Say to me,","\"Eat in the kitchen,\"","Then.","","Besides,","They'll see how beautiful I am","And be ashamed—","","I, too, am America."];
if($('#itooPoem'))WordFlock($('#itooPoem'),ITOO,null);
if($('#riversText'))$('#riversText').textContent=RIVERS.map(l=>l.trim()).join('\n');if($('#itooText'))$('#itooText').textContent=ITOO.join('\n');

/* ---------- portrait frames: initials until a photo file is set in data-photo ---------- */
$$('.who').forEach(f=>{const p=f.dataset.photo;if(!p)return;const im=new Image();im.alt=f.dataset.name||'';im.src=p;im.decoding='async';if(f.dataset.pos)im.style.objectPosition=f.dataset.pos;f.querySelector('.ph').prepend(im);f.classList.add('has')});

/* ---------- blues piano ---------- */
(()=>{
 const box=$('#pkeys');if(!box)return;
 const LO=60,HI=77,WHITE=[0,2,4,5,7,9,11],KB={60:'A',62:'S',64:'D',65:'F',67:'G',69:'H',71:'J',72:'K',74:'L',76:';',77:"'",61:'W',63:'E',66:'T',68:'Y',70:'U',73:'O',75:'P'};
 const NAMES=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
 const BLUE=[60,63,65,66,67,70,72,75,77];
 const PH=[{tag:'A',chord:[58,64,67,70],root:36,notes:[67,70,72,70,67,63,64,60]},{tag:'A',chord:[57,63,65,69],root:41,notes:[67,70,72,70,67,63,64,60]},{tag:'B',chord:[59,62,65,67],root:43,notes:[67,67,70,72,74,72,70,67,63,64,60]}];
 const whites=[];for(let m=LO;m<=HI;m++)if(WHITE.includes(m%12))whites.push(m);
 const ww=100/whites.length;const keyEl={};
 whites.forEach(m=>{const b=document.createElement('button');b.className='w';b.dataset.m=m;b.setAttribute('aria-label',NAMES[m%12]+' key');b.innerHTML=`<span>${NAMES[m%12]}</span><i>${KB[m]||''}</i>`;box.appendChild(b);keyEl[m]=b});
 for(let m=LO;m<=HI;m++)if(!WHITE.includes(m%12)){const i=whites.indexOf(m-1);const b=document.createElement('button');b.className='b';b.dataset.m=m;b.style.left=((i+1)*ww)+'%';b.setAttribute('aria-label',NAMES[m%12]+' key');b.innerHTML=`<span>${NAMES[m%12]}</span><i>${KB[m]||''}</i>`;box.appendChild(b);keyEl[m]=b}
 const st=$('#pstatus'),phr=$('#pphr');let mode='follow',pi=0,ni=0,jam=null,run=null;
 function voice(){if(!run||run.dead){prepSynth();if(!A.ctx)return null;run=synth.run()}return run}
 function strike(m){const r=voice();if(!r)return;synth.tone(r,A.ctx.currentTime+.005,m,1.1,.16);const k=keyEl[m];if(k){k.classList.add('down');setTimeout(()=>k.classList.remove('down'),160)}}
 function chord(p){const r=voice();if(!r)return;const t=A.ctx.currentTime+.01;p.chord.forEach(m=>synth.tone(r,t,m,2.2,.05));synth.bass(r,t,p.root,2,.35)}
 function paint(){Object.values(keyEl).forEach(k=>k.classList.remove('next','blue','dim'));
  if(mode==='follow'){const p=PH[pi];if(p){keyEl[p.notes[ni]].classList.add('next')}
   phr.innerHTML=PH.map((p,i)=>`<span class="${i<pi?'done':i===pi?'on':''}">${p.tag}</span>`).join('');
   st.textContent=pi>=PH.length?'You played a full twelve bar blues verse, line A, line A again, then the answer B. Press Start over to play it again.':`Line ${pi+1} of 3, the ${PH[pi].tag} line. Press the glowing key. Note ${ni+1} of ${PH[pi].notes.length}.`}
  else{Object.entries(keyEl).forEach(([m,k])=>{if(BLUE.includes(+m)){if([63,66,70,75].includes(+m))k.classList.add('blue')}else k.classList.add('dim')});phr.innerHTML='';st.textContent='Every bright key belongs to the C blues scale, so nothing you play here can sound wrong. The keys marked in red are the blue notes. Press them and listen to the mood change.'}}
 function press(m){
  if(mode==='follow'){const p=PH[pi];if(!p){strike(m);return}
   if(ni===0&&m===p.notes[0])chord(p);strike(m);
   if(m===p.notes[ni]){ni++;if(ni>=p.notes.length){pi++;ni=0;if(pi>=PH.length)sky.startle()}}paint()}
  else strike(m)}
 box.addEventListener('pointerdown',e=>{const b=e.target.closest('button');if(!b)return;e.preventDefault();ensureAudio();press(+b.dataset.m)});
 box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const b=e.target.closest('button');if(b){e.preventDefault();ensureAudio();press(+b.dataset.m)}}});
 const inv={};Object.entries(KB).forEach(([m,c])=>inv[c.toLowerCase()]=+m);
 document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t.closest&&t.closest('textarea,input,select,[contenteditable]'))return;const r=box.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const m=inv[e.key.toLowerCase()];if(m!==undefined){e.preventDefault();ensureAudio();press(m)}});
 function stopJam(){if(jam){jam.stop();jam=null}$('#pjam').textContent='Play a backing band'}
 $('#pjam').addEventListener('click',()=>{
  if(jam){stopJam();return}prepSynth();if(!A.ctx)return;jam=synth.run();run=jam;const r=jam;$('#pjam').textContent='Stop the band';r.onstop=()=>{if(jam===r){jam=null;$('#pjam').textContent='Play a backing band'}};
  const CH=[0,0,0,0,1,1,0,0,2,1,0,2],beat=60/92;let next=A.ctx.currentTime+.1,bi=0;
  r.iv=setInterval(()=>{while(next<A.ctx.currentTime+.2){const p=PH[CH[(bi>>2)%12]],b=bi%4,walk=[0,4,7,9];synth.bass(r,next,p.root+walk[b],beat*.9,.4);synth.hat(r,next+beat*.66,.1);if(b%2)synth.hat(r,next,.16);if(b===0)p.chord.forEach(m=>synth.tone(r,next,m,beat*1.6,.045));next+=beat;bi++}},30);refreshPlaying()});
 $$('[data-pmode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.pmode;$$('[data-pmode]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));pi=0;ni=0;paint()}));
 $('#prestart').addEventListener('click',()=>{pi=0;ni=0;paint()});
 $('#phear').addEventListener('click',()=>{prepSynth();if(!A.ctx)return;const r=synth.run();run=r;let t=A.ctx.currentTime+.1;const step=.32;
  PH.forEach(p=>{p.chord.forEach(m=>synth.tone(r,t,m,step*p.notes.length,.045));synth.bass(r,t,p.root,step*p.notes.length,.3);p.notes.forEach(m=>{synth.tone(r,t,m,.5,.15);const k=keyEl[m],w=t;r.timers.push(setTimeout(()=>{k.classList.add('down');setTimeout(()=>k.classList.remove('down'),200)},(w-A.ctx.currentTime)*1000));t+=step});t+=step*2});
  r.timers.push(setTimeout(()=>r.stop(),(t-A.ctx.currentTime)*1000));refreshPlaying()});
 paint();
})();

/* ---------- 1920s beat maker ---------- */
(()=>{
 const gridEl=$('#bmgrid');if(!gridEl)return;
 const ROWS=[['kick','Bass drum'],['snare','Snare brush'],['hat','Hi hat'],['block','Woodblock'],['tuba','Tuba'],['banjo','Banjo'],['piano','Piano'],['cornet','Cornet']];
 const N=16;const pat={};ROWS.forEach(r=>pat[r[0]]=new Array(N).fill(false));
 const PRE={
  charleston:{kick:[0,3,8,11],hat:[2,6,10,14],tuba:[0,8],banjo:[0,3,8,11],piano:[2,6,10,14],cornet:[3,11]},
  stride:{tuba:[0,4,8,12],piano:[2,6,10,14],snare:[2,6,10,14],hat:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]},
  swing:{kick:[0,2,4,6,8,10,12,14],hat:[2,5,6,10,13,14],banjo:[0,2,4,6,8,10,12,14],tuba:[0,4,8,12],cornet:[3,4,11,12],block:[7,15]},
  clear:{}};
 const cells={};
 gridEl.innerHTML='';ROWS.forEach(([id,name])=>{const l=document.createElement('span');l.className='lab2';l.textContent=name;gridEl.appendChild(l);cells[id]=[];for(let i=0;i<N;i++){const b=document.createElement('button');b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',`${name}, beat ${Math.floor(i/2)%4+1}${i%2?' and':''}, bar ${i<8?1:2}`);b.addEventListener('click',()=>{pat[id][i]=!pat[id][i];b.setAttribute('aria-pressed',String(pat[id][i]));if(pat[id][i]){prepare();hit(id,i,A.ctx?A.ctx.currentTime+.01:0)}});gridEl.appendChild(b);cells[id].push(b)}});
 function load(name){const p=PRE[name];ROWS.forEach(([id])=>{pat[id].fill(false);(p[id]||[]).forEach(i=>pat[id][i]=true);cells[id].forEach((b,i)=>b.setAttribute('aria-pressed',String(pat[id][i])))})}
 let run=null,tempo=150,swing=.66,noise=null;
 function prepare(){ensureAudio();if((!run||run.dead)&&A.ctx){run=synth.run()}}
 function nb(){if(!noise){const c=A.ctx;noise=c.createBuffer(1,c.sampleRate*.4,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return noise}
 const CH=[[60,64,67,69],[59,62,65,67]],ROOT=[[36,43],[43,38]],RIFF=[76,79,81,79,76,74,72,74,77,79,77,74,71,72,74,76];
 function hit(id,i,t){const c=A.ctx,r=run;if(!c||!r)return;const bar=i<8?0:1;
  if(id==='kick'){const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(48,t+.12);g.gain.setValueAtTime(.7,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(r.g);o.start(t);o.stop(t+.25)}
  else if(id==='snare'){const s=c.createBufferSource();s.buffer=nb();const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=2200;f.Q.value=.6;const g=c.createGain();g.gain.setValueAtTime(.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.24);s.connect(f);f.connect(g);g.connect(r.g);s.start(t);s.stop(t+.3)}
  else if(id==='hat')synth.hat(r,t,.16);
  else if(id==='block'){const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=1250;g.gain.setValueAtTime(.35,t);g.gain.exponentialRampToValueAtTime(.001,t+.06);o.connect(g);g.connect(r.g);o.start(t);o.stop(t+.08)}
  else if(id==='tuba'){const m=ROOT[bar][(i%8)<4?0:1];const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.value=440*Math.pow(2,(m-69)/12);f.type='lowpass';f.frequency.value=420;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.4,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.connect(f);f.connect(g);g.connect(r.g);o.start(t);o.stop(t+.35)}
  else if(id==='banjo')CH[bar].forEach((m,j)=>synth.tone(r,t+j*.008,m+12,.22,.05,'square'));
  else if(id==='piano')CH[bar].forEach(m=>synth.tone(r,t,m,.35,.07));
  else if(id==='cornet'){const m=RIFF[i];const o=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o.type='sawtooth';o.frequency.setValueAtTime(440*Math.pow(2,(m-70)/12),t);o.frequency.linearRampToValueAtTime(440*Math.pow(2,(m-69)/12),t+.05);f.type='lowpass';f.frequency.setValueAtTime(900,t);f.frequency.linearRampToValueAtTime(2600,t+.06);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(f);f.connect(g);g.connect(r.g);o.start(t);o.stop(t+.32)}}
 const pb=$('#bmplay');let loopOn=false;
 function now(i){Object.values(cells).forEach(c=>c.forEach((b,j)=>b.classList.toggle('now',j===i)))}
 pb.addEventListener('click',()=>{
  if(loopOn){run&&run.stop();return}
  prepSynth();if(!A.ctx)return;run=synth.run();const r=run;loopOn=true;pb.textContent='Stop';
  r.onstop=()=>{loopOn=false;now(-1);pb.textContent='Play the beat';if(run===r)run=null};
  let next=A.ctx.currentTime+.1,step=0;
  r.iv=setInterval(()=>{while(next<A.ctx.currentTime+.15){const beat=60/tempo,s=step%N,off=s%2?beat*swing:0,t=next-(s%2?0:0)+(s%2?off-beat/2:0);
    const tt=s%2?next-beat/2+beat*swing:next;ROWS.forEach(([id])=>{if(pat[id][s])hit(id,s,tt)});
    const w=tt,ss=s;r.timers.push(setTimeout(()=>now(ss),(w-A.ctx.currentTime)*1000));if(r.timers.length>200)r.timers.splice(0,100);next+=beat/2;step++}},25);
  refreshPlaying()});
 $$('[data-pre]').forEach(b=>b.addEventListener('click',()=>{load(b.dataset.pre);$$('[data-pre]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}));
 const ts=$('#bmtempo'),to=$('#bmtempoOut');ts.addEventListener('input',()=>{tempo=+ts.value;to.textContent=tempo+' beats a minute'});
 const sw=$('#bmswing');sw.addEventListener('click',()=>{swing=swing>.6?.5:.66;sw.setAttribute('aria-pressed',String(swing>.6));sw.textContent=swing>.6?'Swing is on':'Swing is off'});
 load('charleston');
})();
}
