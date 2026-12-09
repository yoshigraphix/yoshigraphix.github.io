// v163 (Yoshi 2026-11-20: "I don't know how to enter the shows at all. There should be like a poster posted on the wall…
// events you can tap on which allows you to travel to the places where you can practice or eventually enter or watch…
// There's no hints in your face"). Note #50, all four parts: the Events board, always-on map pins, the Next step chip,
// and starting outside the barn. This file is the pure part: what the next step is, and where "Take me there" goes.
//
// The path to the shows, one goal at a time:
//   look after your horse → try Jump Training → train Jumping to 35 → a clear round in the Clover Cup Qualifier →
//   the Show Jacket (Hazel) → an upgraded saddle (Otis) → enter the Clover Cup → the Grand Valley Championship.
// Jumping 35 is where a horse clears the Cup's high fences at a strong gallop (training.mjs).
export const READY_JUMPING=35;

// Polish sprint step 1 (2026-11-27): the daily loop. Every step has a stage:
//   care → train → show → earn → upgrade, then rest (done for today).
// s: {horse: name or '', care: message when the horse must be looked after first, careGo (otis, vet, stall, null),
//   trained: ever done a session, jumping, left: sessions left today, perDay: sessions a day, qualified,
//   needs: the Clover Cup's entry needs (ids: outfit, saddle, age), cupDone: placed in the Cup before,
//   grandNeeds (ids), grandDone, pending: Trotties waiting to be collected, coins, paid: {open,cup,grand} = that
//   class's prize already won today, fees: {cup,grand}, prices: {outfit,saddle}, upgrade: an optional
//   {text, price, go} = the cheapest useful upgrade (bridle, shoes…), tour: the first-day tour is on (one training run)}
// Returns {id, stage, text, short, go, done?}: short (≤ 40 chars) is the chip's line (2 lines on a 360 px phone);
// text is the full sentence for the Events board, results cards and tells. careShort is the chip line for care.
// — go is a destination for takeMeTo (DESTS), or null (= open the board).
export const LOOP=['care','train','show','earn','upgrade'];
export const STAGE_WORD={care:'Care',train:'Train',show:'Show',earn:'Earn',upgrade:'Upgrade',rest:'Rest'};
const fmt=n=>Math.round(n).toLocaleString('en-US');
export function nextStep(s){
  const at=(stage,o)=>({stage,...o});
  if(!s.horse)return at('care',{id:'horse',text:'Choose your first horse at Hoofhaven Horse Market',short:'Pick a horse at Hoofhaven',go:'market'});
  if(s.care)return at('care',{id:'care',text:s.care,short:s.careShort,go:s.careGo===undefined?'stall':s.careGo});
  if(s.pending>0)return at('earn',{id:'collect',text:`Collect your ${fmt(s.pending)} Trotties`,short:`Collect your ${fmt(s.pending)} Trotties`,go:'collect'});
  const paid=s.paid||{},coins=s.coins??Infinity,left=s.left??0,used=(s.perDay??3)-left,P={outfit:1500,saddle:800,...(s.prices||{})},F={cup:150,grand:1000,...(s.fees||{})};
  const open=paid.open?null:at('show',{id:'open',text:'Ride the Open Round at Clover Downs',short:'Ride the Open Round',go:'ring'});
  const short=(need,what)=>open?{...open,id:'earn',text:`Earn ${fmt(need)} more Trotties for ${what}: ride the Open Round`,short:`Earn ${fmt(need)} 🪙 more: ride the Open Round`}
    :at('rest',{id:'earn-later',text:`Earn ${fmt(need)} more Trotties for ${what}: play barn games or help with a quest`,short:`Earn ${fmt(need)} 🪙 more: games or quests`,go:null});
  // train
  if(!s.trained)return at('train',{id:'try',text:'Try Jump Training at Clover Downs',short:'Try Jump Training at Clover Downs',go:'lane'});
  const ready=s.jumping>=READY_JUMPING;
  // The first-10-minutes tour (tour.mjs) asks for one run, then moves on to the show.
  if(!ready&&left>0&&!(s.tour&&used>=1))return at('train',{id:'train',text:`Train ${s.horse}’s Jumping to ${READY_JUMPING} (now ${s.jumping})`,short:`Train Jumping to ${READY_JUMPING} (now ${s.jumping})`,go:'lane'});
  if(ready&&used<=0&&left>0&&s.jumping<100)return at('train',{id:'train',text:`Keep ${s.horse} sharp: one Jump Training session today (Jumping ${s.jumping})`,short:'One Jump Training run today',go:'lane'});
  // show
  const n=new Set(s.needs||[]);
  if(ready&&!s.qualified)return at('show',{id:'qual',text:'Ride a clear round in the Clover Cup Qualifier',short:'Clear round in the Cup Qualifier',go:'ring'});
  if(ready&&n.has('age'))return at('rest',{id:'age',text:'Shows need a horse under 15: pick a younger one',short:'Shows need a horse under 15',go:null});
  const must=!ready?null:n.has('outfit')?{id:'outfit',price:P.outfit,what:'a Show Jacket',text:`Buy a Show Jacket from Hazel in the barn (${fmt(P.outfit)} 🪙)`,short:`Show Jacket at Hazel’s (${fmt(P.outfit)} 🪙)`,go:'hazel'}
    :n.has('saddle')?{id:'saddle',price:P.saddle,what:`${s.horse}’s new saddle`,text:`Get ${s.horse} an upgraded saddle from Otis (${fmt(P.saddle)} 🪙)`,short:`Saddle upgrade at Otis’s (${fmt(P.saddle)} 🪙)`,go:'otis'}:null;
  if(must&&coins>=must.price)return at('upgrade',{id:must.id,text:must.text,short:must.short,go:must.go});
  if(ready&&!must){const g=new Set(s.grandNeeds||[]);
    if(!paid.cup)return coins>=F.cup?at('show',{id:'cup',text:s.cupDone?'Win today’s Clover Cup at Clover Downs':'Enter the Clover Cup at Clover Downs',short:s.cupDone?'Win today’s Clover Cup':'Enter the Clover Cup',go:'ring'}):short(F.cup-coins,'the Clover Cup entry');
    if(!g.size&&!paid.grand)return coins>=F.grand?at('show',{id:'grand',text:'Enter the Grand Valley Championship',short:'Enter the Grand Valley',go:'ring'}):short(F.grand-coins,'the Grand Valley entry');}
  if(must)return short(must.price-coins,must.what);
  if(open)return open;
  // upgrade
  if(s.upgrade&&coins>=s.upgrade.price)return at('upgrade',{id:'upgrade',text:s.upgrade.text,short:s.upgrade.short,go:s.upgrade.go||'otis'});
  // rest
  if(!ready)return at('rest',{id:'rest',text:`Jumping ${s.jumping} of ${READY_JUMPING}. ${s.horse} trains again tomorrow: explore the valley!`,short:`Done today! Training again tomorrow`,go:null,done:true});
  if(s.cupDone&&(s.grandNeeds||[]).includes('level'))return at('rest',{id:'grow',text:`Done for today! Ride and train ${s.horse} to level 10 for the Grand`,short:'Done today! Level 10 opens the Grand',go:null,done:true});
  if(s.grandDone)return at('rest',{id:'champ',text:'Champion! You’re done for today: explore the valley',short:'Champion! Done for today',go:null,done:true});
  return at('rest',{id:'rest',text:'All done for today! Explore the valley or play barn games',short:'All done today! Explore the valley',go:null,done:true});}

// Where "Take me there" puts you. Outdoor ones are a point and a facing (yaw: π looks along +z); indoor ones are people.
export const DESTS={
  lane:{name:'the Jump Training lane',out:true},
  ring:{name:'Clover Downs Show Ring',out:true},
  hazel:{name:'Hazel’s counter',out:false},
  otis:{name:'Otis in the tack room',out:false},
  market:{name:'Hoofhaven Horse Market',out:false},
  vet:{name:'the vet',out:false},
  stall:{name:'your horse’s stall',out:false},
  collect:{name:'your Trotties',out:false}};

// A returning player starts outside the barn on their horse; the stall is only for a first visit, or when the horse
// needs looking after (not fed today, unwell, or not ready to ride).
export const startOutside=({visited=0,hasHorse=false,needsCare=false})=>hasHorse&&visited>=2&&!needsCare;
