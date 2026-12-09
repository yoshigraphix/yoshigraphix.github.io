// Overnight 2026-12-09: call your horse out loud (opt-in 🎤 toggle in the world dock).
// A real whistle = a strong narrow peak between 1 and 4 kHz held ~0.3 s (AnalyserNode). Saying the horse's name = Web
// Speech API (continuous, interim results, case-insensitive). Everything stops when toggled off, the page hides or the
// world closes. Missing API / permission → one tell and the toggle switches itself off. No native dialogs.
// Pure part (tested): whistleFrame(state, bins, binHz, dt) → {state, fired}.
export const WHISTLE={lo:1000,hi:4000,hold:.3,gap:.12,ratio:6,minDb:-58,cool:2.5};
export function whistleFrame(st,db,binHz,dt){st=st||{held:0,miss:0,cool:0};let peak=-1e9,pi=-1,sum=0,n=0;
  const a=Math.max(1,Math.floor(WHISTLE.lo/binHz)),b=Math.min(db.length-1,Math.ceil(WHISTLE.hi/binHz));
  for(let i=a;i<=b;i++){const v=db[i];if(v>peak){peak=v;pi=i;}sum+=Math.pow(10,v/10);n++;}
  // Peak power vs the band's mean power: a whistle is one sharp line, speech/wind is spread out.
  const mean=sum/Math.max(1,n),sharp=Math.pow(10,peak/10)/Math.max(mean,1e-12);
  const on=peak>WHISTLE.minDb&&sharp>WHISTLE.ratio;let {held,miss,cool}=st;cool=Math.max(0,cool-dt);
  if(on){held+=dt;miss=0;}else{miss+=dt;if(miss>WHISTLE.gap)held=0;}
  let fired=false;if(held>=WHISTLE.hold&&cool<=0){fired=true;held=0;cool=WHISTLE.cool;}
  return {state:{held,miss,cool,hz:pi*binHz},fired};}
export const nameHeard=(text,name)=>{const n=String(name||'').trim().toLowerCase();if(!n)return false;
  const t=' '+String(text||'').toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu,' ')+' ';return t.includes(' '+n.replace(/[^\p{L}\p{N}' ]+/gu,' ').trim()+' ');};
export function createVoiceCall({onCall,tell,horseName}){let on=false,stream=null,ctx=null,an=null,raf=0,rec=null,st=null,last=0,told=false;
  const fail=msg=>{if(!told){told=true;tell(msg,5);}stop();onChange?.(false);};let onChange=null;
  function loop(t){raf=requestAnimationFrame(loop);if(!an)return;const dt=last?Math.min(.1,(t-last)/1000):0;last=t;const buf=new Float32Array(an.frequencyBinCount);an.getFloatFrequencyData(buf);
    const r=whistleFrame(st,buf,ctx.sampleRate/an.fftSize,dt);st=r.state;if(r.fired)onCall('whistle');}
  async function start(){told=false;const md=navigator.mediaDevices;if(!md?.getUserMedia){fail('Calling out loud needs a microphone this browser can share.');return false;}
    try{stream=await md.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});}catch{fail('No microphone access, so your horse can’t hear you. The 🎤 is off.');return false;}
    if(!on){stream.getTracks().forEach(t=>t.stop());stream=null;return false;}
    try{ctx=new (window.AudioContext||window.webkitAudioContext)();await ctx.resume?.();const src=ctx.createMediaStreamSource(stream);an=ctx.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.2;src.connect(an);last=0;st=null;raf=requestAnimationFrame(loop);}catch{fail('The microphone didn’t start. The 🎤 is off.');return false;}
    const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(SR){try{rec=new SR();rec.continuous=true;rec.interimResults=true;rec.lang=navigator.language||'en-US';
      let lastHit=0;rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++){const txt=e.results[i][0]?.transcript;if(nameHeard(txt,horseName())&&performance.now()-lastHit>2500){lastHit=performance.now();onCall('name');}}};
      rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){rec=null;}};
      rec.onend=()=>{if(on&&rec){try{rec.start();}catch{}}};rec.start();}catch{rec=null;}}
    tell(rec?'🎤 Listening: whistle or say your horse’s name.':'🎤 Listening for a whistle. (This browser can’t hear names.)',4);return true;}
  function stop(){on=false;cancelAnimationFrame(raf);raf=0;an=null;if(rec){const r=rec;rec=null;try{r.onend=null;r.stop();}catch{}}
    stream?.getTracks().forEach(t=>t.stop());stream=null;ctx?.close?.().catch(()=>{});ctx=null;}
  const vis=()=>{if(document.hidden&&on){stop();onChange?.(false);}};document.addEventListener('visibilitychange',vis);
  return {get on(){return on;},set onChange(f){onChange=f;},async toggle(){if(on){stop();onChange?.(false);tell('🎤 Off.',2);return false;}on=true;onChange?.(true);const ok=await start();if(!ok){on=false;onChange?.(false);}return ok;},
    stop(){if(on){stop();onChange?.(false);}},dispose(){stop();document.removeEventListener('visibilitychange',vis);}};}
