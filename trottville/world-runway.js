// Overnight 2026-12-09 (held note 2026-11-30, owner: "id love to have a runway where you can test your horses full speed"):
// the Gallop Runway, a straight fenced strip along the east edge of Clover Downs, north → south (≈300 m).
// Ride in at the north end: timing gates at 0, 100 and 200 m. Shows top speed and the 0–100 m time for the horse you ride,
// and keeps each horse's best on this device. Basic horses are visibly slower: ride speed already carries the pace gene.
export const RUNWAY={x:297,z0:-95,z1:205,hw:3.2,gates:[0,100,200]};
const KEY='trottville-runway-v1';
export const onRunway=(x,z)=>Math.abs(x-RUNWAY.x)<RUNWAY.hw&&z>RUNWAY.z0-2&&z<RUNWAY.z1+2;
export function runwayObstacles(){const {x,z0,z1,hw}=RUNWAY,t=.15,h=1.1,mid=(z0+z1)/2,half=(z1-z0)/2;
  // Long rails both sides; the ends stay open (ride in from either end).
  return [{kind:'box',x:x-hw-.2,z:mid,hx:t,hz:half,height:h},{kind:'box',x:x+hw+.2,z:mid,hx:t,hz:half,height:h}];}
export function loadBests(){try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return {};}}
function saveBests(b){try{localStorage.setItem(KEY,JSON.stringify(b));}catch{}}
// Pure timing step (tested): feed it the rider's z, speed and time each frame.
export function runwayStep(st,{x,z,speed,t}){if(!onRunway(x,z)){return st&&st.phase!=='idle'?{phase:'idle',left:true,last:st}:st||{phase:'idle'};}
  st=st&&st.phase?st:{phase:'idle'};
  const d=z-RUNWAY.z0;   // metres from the north start gate
  if(st.phase==='idle'||st.phase==='done'){if(d<0.5||(st.phase==='done'&&d<2))return {phase:'ready'};return st;}
  if(st.phase==='ready'){if(d>=0)return {phase:'run',t0:t,top:speed,splits:[]};return st;}
  if(st.phase==='run'){const top=Math.max(st.top,speed),splits=[...st.splits];
    for(let i=splits.length+1;i<RUNWAY.gates.length;i++)if(d>=RUNWAY.gates[i])splits.push(+(t-st.t0).toFixed(2));
    if(splits.length>=RUNWAY.gates.length-1)return {phase:'done',top,splits,t100:splits[0],t200:splits[1]};
    if(d<-1)return {phase:'idle'};
    return {...st,top,splits};}
  return st;}
// 3D strip + gate arches + a board at the start. Built on the first frame (groundY must be ready).
export function buildRunway({T,parent,groundY}){const g=new T.Group();g.name='runway';parent.add(g);const {x,z0,z1,hw}=RUNWAY,len=z1-z0;
  // Dirt strip: a ribbon that follows the ground.
  const seg=60,geo=new T.PlaneGeometry(hw*2,len,1,seg);geo.rotateX(-Math.PI/2);const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const wx=x+p.getX(i),wz=(z0+z1)/2+p.getZ(i);p.setX(i,wx);p.setZ(i,wz);p.setY(i,groundY(wx,wz)+.05);}geo.computeVertexNormals();
  const strip=new T.Mesh(geo,new T.MeshLambertMaterial({color:0xc9a77a}));strip.receiveShadow=true;g.add(strip);
  // White rails + posts.
  const wood=new T.MeshLambertMaterial({color:0xf4f1e8});
  for(const sx of [-1,1]){const rx=x+sx*(hw+.2);for(let zz=z0;zz<=z1;zz+=6){const post=new T.Mesh(new T.BoxGeometry(.15,1.15,.15),wood);post.position.set(rx,groundY(rx,zz)+.55,zz);g.add(post);}
    for(let zz=z0;zz<z1;zz+=6){const a=groundY(rx,zz),b=groundY(rx,Math.min(z1,zz+6)),rail=new T.Mesh(new T.BoxGeometry(.08,.12,6.05),wood);rail.position.set(rx,(a+b)/2+1,zz+3);rail.rotation.x=-Math.atan2(b-a,6);g.add(rail);}}
  // Gate arches at 0/100/200 m (gold, red, chequered finish look). Round 2: raised ~0.9 m so a mounted rider's helmet clears the sign.
  const cols=[0x2f6fb5,0xd9a520,0xc0392b];
  RUNWAY.gates.forEach((m,i)=>{const zz=z0+m,y=groundY(x,zz),mat=new T.MeshLambertMaterial({color:cols[i]});
    for(const sx of [-1,1]){const pole=new T.Mesh(new T.BoxGeometry(.25,4.3,.25),mat);pole.position.set(x+sx*(hw+.6),y+2.15,zz);g.add(pole);}
    const bar=new T.Mesh(new T.BoxGeometry(hw*2+1.45,.45,.25),mat);bar.position.set(x,y+4.2,zz);g.add(bar);
    const cv=document.createElement('canvas');cv.width=256;cv.height=64;const c=cv.getContext('2d');c.fillStyle='#fffdf4';c.fillRect(0,0,256,64);c.fillStyle='#2f3b33';c.font='bold 38px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(i?m+' m':'START',128,34);
    const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const sm=new T.MeshBasicMaterial({map:tex});for(const ry of [Math.PI,0]){const sign=new T.Mesh(new T.PlaneGeometry(2.4,.6),sm);sign.rotation.y=ry;sign.position.set(x,y+3.65,zz+(ry?-.14:.14));g.add(sign);}});
  return {group:g,dispose(){g.removeFromParent();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose();}});}};}
// Glue: world.js calls step() each frame while outdoors; tell() shows the results.
// Round 3: a small live readout (time + speed) while a run is on; hidden otherwise.
function liveBox(host){if(!host)return null;let el=host.querySelector('.rw-live');if(!el){el=document.createElement('div');el.className='rw-live';el.hidden=true;
  el.style.cssText='position:absolute;z-index:7;top:calc(var(--st,12px) + 150px);left:50%;transform:translateX(-50%);padding:5px 12px;border-radius:999px;background:#2f3b33e6;color:#fffdf4;font:700 14px/1.2 system-ui,sans-serif;font-variant-numeric:tabular-nums;pointer-events:none;white-space:nowrap';host.appendChild(el);}return el;}
export function createRunwayTimer({tell,host}){let st={phase:'idle'},bests=loadBests(),live=null,lastTxt='';
  return {get state(){return st;},bests:()=>bests,
    step(x,z,speed,t,horse){const prev=st.phase;st=runwayStep(st,{x,z,speed,t});
      if(st.phase==='run'&&horse){live=live||liveBox(host);if(live){const txt=`⏱ ${(t-st.t0).toFixed(1)} s · ${Math.round(speed*3.6)} km/h`;if(txt!==lastTxt){live.textContent=txt;lastTxt=txt;}live.hidden=false;}}else if(live&&!live.hidden){live.hidden=true;lastTxt='';}
      if(st.left){st={phase:'idle'};return;}
      if(prev!=='ready'&&st.phase==='ready'&&horse)tell('🏁 Gallop Runway: ride south through the START gate as fast as you can!',4);
      if(prev==='run'&&st.phase==='done'&&horse){const id=horse.id,b=bests[id]||{},top=+(st.top*3.6).toFixed(1),t100=st.t100;
        const nb={top:Math.max(b.top||0,top),t100:b.t100?Math.min(b.t100,t100):t100,name:horse.name};const pb=nb.top>(b.top||0)||t100<(b.t100||1e9);bests={...bests,[id]:nb};saveBests(bests);
        tell(`🏁 ${horse.name}: top speed ${top} km/h · 0–100 m in ${t100.toFixed(2)} s${pb?' · new best!':` · best ${nb.top} km/h, ${nb.t100.toFixed(2)} s`}`,8);}},
  };}
