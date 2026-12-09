// Polish sprint step 2: the tour's first three steps on the home stall (feed, brush, Go out). The same Next chip as
// the 3D world (next-chip.js), placed under the horse card. horselandia.js calls paintHomeTour after each care action.
import {makeChip,glow} from './next-chip.js?v=181';
import {tourStep,tourOn,tourEnd} from './tour.mjs?v=181';
import {STAGE_WORD} from './events-board.mjs?v=181';
import {isTamed,tamePct,tourTamePct} from './riding.mjs?v=181';

// The home page styles every button (cream, dark text): the chip keeps its own blue here.
const CSS='.ev-chip.ev-home{max-width:calc(100% - 20px);position:fixed;top:calc(max(12px,env(safe-area-inset-top)) + 160px);left:10px;z-index:30}.ev-chip.ev-home .ev-chip-go{background:#2f6fb5!important;color:#fff!important;border:0!important;padding:6px 12px 6px 8px!important;border-radius:14px!important;font-weight:700!important}';
let chip=null,factsNow=null;
// host: the home hero section; facts(): {horse, fed, groomed, live: the ranch horse} for today.
export function paintHomeTour(host,facts){
  factsNow=facts;
  if(!tourOn()||!host){chip?.remove();chip=null;glow(null);return;}
  if(!chip||!host.contains(chip)){chip?.remove();chip=makeChip(host);chip.classList.add('ev-home','ev-tour');
    if(!document.getElementById('ev-home-css')){const st=document.createElement('style');st.id='ev-home-css';st.textContent=CSS;document.head.append(st);}
    chip.querySelector('.ev-chip-skip').hidden=false;
    chip.querySelector('.ev-chip-go').onclick=()=>{const tv=step();if(tv?.target)document.querySelector(tv.target[0])?.click();};
    chip.querySelector('.ev-chip-skip').onclick=()=>{tourEnd('skipped');chip?.remove();chip=null;glow(null);};}
  const tv=step();chip.hidden=false;
  chip.querySelector('.ev-chip-t').textContent=tv.text;
  const k=chip.querySelector('.ev-chip-k');k.textContent=STAGE_WORD[tv.stage].toUpperCase();k.dataset.stage=tv.stage;
  chip.querySelector('.ev-chip-go').setAttribute('aria-label','Tour: '+tv.text);
  // The stall's props are drawn a moment after the page; try the glow again until the target exists.
  const tryGlow=(n=0)=>{const el=document.querySelector(tv.target[0]);if(el)glow(el);else if(n<20)setTimeout(()=>tryGlow(n+1),250);};tryGlow();}
function step(){const f=factsNow?.()||{},live=f.live;return tourStep({where:'home',...f,tame:live?tourTamePct(live):null});}
