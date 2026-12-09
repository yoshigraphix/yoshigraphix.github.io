// Polish sprint step 2 (2026-11-27): the first 10 minutes. A brand-new player walks the daily loop once:
//   feed → brush → Go out → tack from Otis → collect → ride → Jump Training (one run) → Open Round → collect →
//   Otis/Hazel pointer → done.
// The tour is not a second HUD: it borrows the Next chip (same blue chip, same stage word) and gives it a short line
// plus a glow on the thing to tap. "Skip the tour" ends it for good. Only a player who picks a starter horse after
// this shipped ever sees it (the starter page turns it on); everyone else has no key and no tour.
// Pure except the three storage helpers at the bottom.
export const TOUR_KEY='trottville-tour';

// f: {where: 'home'|'world', horse: name, fed, groomed (today, home only), tame: taming % (null once tamed), mounted,
//   next: nextStep({...,tour:true})}. The starter arrives 60% tamed: one good care session (pet, brush, feed) tames it.
// Returns {id, stage, text, target?, go?, end?}: target = CSS selectors to glow (the first one on screen wins;
// with none on screen and a go, the chip itself glows), go = a takeMeTo destination,
// end = tapping the chip finishes the tour. Lines stay short (≤ 2 lines in the chip on a 360 px phone).
export function tourStep(f){
  const H=f.horse||'your horse',n=f.next||{};
  if(f.where==='home'){
    if(!f.fed)return {id:'feed',stage:'care',text:`Feed ${H}: drag a carrot to their mouth`,target:['.hh-basket']};
    if(!f.groomed)return {id:'brush',stage:'care',text:`Now brush ${H}, from the neck to the tail`,target:['.hh-table']};
    if(f.tame!=null)return tameStep(H,f.tame);
    return {id:'goout',stage:'care',text:`Lovely! Tap Go out to head into Trottville`,target:['.h3-main']};}
  if(n.id==='horse')return {id:'horse',stage:'care',text:n.text,go:n.go};
  if(n.id==='care'){
    if(n.go==='otis')return {id:'tack',stage:'care',text:`Tap here: Otis has ${H}’s tack`,go:'otis',target:['[data-ranch="kitbuy"]','[data-otis]']};
    if(n.go==='vet')return {id:'vet',stage:'care',text:`${H} is unwell: tap for the vet`,go:'vet'};
    if(f.tame!=null)return {...tameStep(H,f.tame),go:'stall'};
    return {id:'stall',stage:'care',text:`Feed ${H} in the stall first`,go:n.go||'stall'};}
  if(n.id==='collect')return {id:'collect',stage:'earn',text:`Collect your Trotties`,go:'collect',target:['.tc-collect','#ar-collect']};
  if(n.stage==='train'||n.id==='open'){
    if(!f.mounted)return {id:'ride',stage:n.stage,text:`Tap Ride to saddle up ${H}`,target:['#world-mount']};
    return n.stage==='train'?{id:'lane',stage:'train',text:`Tap for the gold trail to Jump Training`,go:'lane'}
      :{id:'ring',stage:'show',text:`Tap for the gold trail to the Open Round`,go:'ring',target:['[data-cls="open"]']};}
  if(n.stage==='upgrade')return {id:'shop',stage:'upgrade',text:`Otis and Hazel sell gear for Trotties`,go:n.go||'otis',end:true};
  return {id:'end',stage:'rest',text:`That’s the loop! The chip shows what’s next`,end:true};}

const tameStep=(H,pct)=>({id:'tame',stage:'care',text:`Pet and brush ${H} to tame them: ${pct}%`,target:['.hh-table']});

// The tour wants one training run, not a full day of them: nextStep({tour:true}) moves on after one session.
export const TOUR_STEPS=['feed','brush','tame','goout','tack','collect','ride','lane','ring','shop','end'];

const ls=()=>{try{return globalThis.localStorage||null;}catch{return null;}};
// Overnight 2026-12-09 (play-test: a day-3 player got tour step 1 again): the tour belongs to the first day. It
// remembers the day it started; on a later day it ends itself quietly and leaves a "welcome back" flag
// (WELCOME_KEY) for the game to greet the player instead. Old saves without a day stamp get today's date first.
export const TOUR_DAY_KEY='trottville-tour-day',WELCOME_KEY='trottville-welcome-back';
const dayStr=(now=Date.now())=>new Date(now).toDateString();
export function tourOn(now=Date.now()){const st=ls();if(st?.getItem(TOUR_KEY)!=='on')return false;
  try{const d=st.getItem(TOUR_DAY_KEY);if(!d){st.setItem(TOUR_DAY_KEY,dayStr(now));return true;}
    if(d!==dayStr(now)){st.setItem(TOUR_KEY,'aged');st.setItem(WELCOME_KEY,'1');globalThis.dispatchEvent?.(new Event('tour:end'));return false;}}catch{}
  return true;}
export function tourStart(now=Date.now()){try{ls()?.setItem(TOUR_KEY,'on');ls()?.setItem(TOUR_DAY_KEY,dayStr(now));}catch{}}
// One-shot: true once after the tour aged out (or for any player coming back on a new day; see world.js).
export function takeWelcome(){try{const st=ls();if(st?.getItem(WELCOME_KEY)!=='1')return false;st.removeItem(WELCOME_KEY);return true;}catch{return false;}}
export function tourEnd(how='done'){try{ls()?.setItem(TOUR_KEY,how);}catch{}globalThis.dispatchEvent?.(new Event('tour:end'));}
