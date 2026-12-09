// The Next chip (v163, stage word v165): one blue chip under the location pill, tap = go there, 📅 = the Events board.
// Shared by the 3D world and, during the first-10-minutes tour (tour.mjs), the home stall, so both look the same.
// The tour adds: a glow on the thing to tap (glow), the chip a little wider, and "Skip the tour" under it.
export const CHIP_CSS=`.ev-chip{position:absolute;z-index:6;top:calc(max(12px,env(safe-area-inset-top)) + 56px);left:max(12px,env(safe-area-inset-left));max-width:min(430px,calc(100% - 132px));display:flex;gap:6px;pointer-events:auto}
.ev-chip[hidden]{display:none}.ev-chip button{font:inherit;border:0;cursor:pointer;min-height:44px;border-radius:14px;box-shadow:0 4px 14px #1d2e4a33}
.ev-chip-go{display:flex;align-items:center;gap:8px;text-align:left;background:#2f6fb5;color:#fff;padding:6px 12px 6px 8px;font-weight:700;font-size:14px;line-height:1.25}
.ev-chip-go:active,.ev-chip-all:active{background:#1f4f86;color:#fff}.ev-chip-k{flex:none;background:#ffd25e;color:#3a2a22;min-width:58px;text-align:center;border-radius:9px;padding:3px 6px;font:900 11px system-ui;letter-spacing:1px}
.ev-chip-all{flex:none;width:44px;background:#fffdf1;color:#2f6fb5;font-size:20px}.ev-chip.ev-new .ev-chip-go{animation:evPulse 1.2s ease-in-out 3}
.ev-chip-k[data-stage=care]{background:#ffb3c1}.ev-chip-k[data-stage=train]{background:#9fe0a8}.ev-chip-k[data-stage=earn]{background:#ffd25e}.ev-chip-k[data-stage=upgrade]{background:#d7c2ff}.ev-chip-k[data-stage=rest]{background:#fffdf1}
@keyframes evPulse{50%{box-shadow:0 0 0 6px #ffd25e99}}@media(max-width:700px){.ev-chip{top:calc(max(10px,env(safe-area-inset-top)) + 52px);left:10px}.ev-chip-go{font-size:13px}}
.ev-chip-t{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.ev-collecting .tc-has-pending::after{display:none}
.ev-chip.ev-tour{flex-wrap:wrap}
.ev-chip.ev-tour .ev-chip-go{flex:1 1 100%}.ev-chip.ev-tour .ev-chip-all{display:none}
.ev-chip .ev-chip-skip{flex:none;background:#fffdf1e6!important;color:#1f4f86!important;box-shadow:0 2px 8px #1d2e4a33!important;min-height:32px!important;padding:0 12px!important;border-radius:16px!important;font:700 12px system-ui!important;text-decoration:underline}
.ev-chip-skip[hidden]{display:none}
.tour-glow{animation:tourGlow 1.3s ease-in-out infinite!important;border-radius:18px;z-index:7}
@keyframes tourGlow{0%,100%{box-shadow:0 0 0 3px #ffd25e,0 0 0 0 #ffd25e00}50%{box-shadow:0 0 0 4px #ffd25e,0 0 22px 10px #ffd25ecc}}
@media(prefers-reduced-motion:reduce){.tour-glow{animation:none!important;box-shadow:0 0 0 4px #ffd25e!important}}`;
let styled=false;
export function makeChip(host){
  if(!styled){const st=document.createElement('style');st.textContent=CHIP_CSS;document.head.appendChild(st);styled=true;}
  const chip=document.createElement('div');chip.className='ev-chip';chip.hidden=true;
  chip.innerHTML='<button type="button" class="ev-chip-go"><span class="ev-chip-k">NEXT</span><span class="ev-chip-t"></span></button><button type="button" class="ev-chip-all" aria-label="Shows and events">📅</button><button type="button" class="ev-chip-skip" hidden>Skip the tour</button>';
  host.appendChild(chip);return chip;}
// Glow on one element at a time (null clears it).
let glowing=null;
export function glow(el){if(glowing===el)return;glowing?.classList.remove('tour-glow');glowing=el||null;glowing?.classList.add('tour-glow');}
