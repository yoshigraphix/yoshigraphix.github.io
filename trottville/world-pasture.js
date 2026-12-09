// Overnight 2026-12-09 (owner: "when you visit the pasture there's like hundreds of horses, but if you whistle it
// recognizes your whistle and comes to you out of the mass of horses, as many as the engine allows"): the Pasture,
// a big fenced field in the north-east corner of Clover Downs. Hundreds of cheap low-poly horses drawn as ONE
// InstancedMesh body + ONE InstancedMesh head/neck (the neck pivots down to graze). The crowd is simulated on the CPU
// (a few multiplies per horse), hidden and frozen when you are far away, and thinned out if the frame rate drops.
// Your own horses are the real sculpted models walking among them (world.js places retired horses here).
export const PASTURE={x0:262,x1:292,z0:-98,z1:-26,gate:{x:262,z:-40,w:7}};
PASTURE.cx=(PASTURE.x0+PASTURE.x1)/2;PASTURE.cz=(PASTURE.z0+PASTURE.z1)/2;
export const inPasture=(x,z,m=0)=>x>PASTURE.x0-m&&x<PASTURE.x1+m&&z>PASTURE.z0-m&&z<PASTURE.z1+m;
// The map pin and the spot just inside the gate.
export const PASTURE_ENTRY={x:PASTURE.gate.x+4,z:PASTURE.gate.z};

const COATS=[0x3a2414,0x5b3a22,0x7a4a26,0x9c5a2c,0xb27a3c,0xc9a46a,0xe2d2b0,0x1d1a18,0x8d8d88,0xd8d4cc,0x6b4a3a,0xa0602a];

// Fence rails + posts: obstacles for world.js (same {kind:'box'} shape as the arena) and one merged mesh.
export function fenceBoxes(){const {x0,x1,z0,z1,gate}=PASTURE,t=.2,h=1.4,out=[];
  out.push({kind:'box',x:(x0+x1)/2,z:z0,hx:(x1-x0)/2,hz:t,height:h},{kind:'box',x:(x0+x1)/2,z:z1,hx:(x1-x0)/2,hz:t,height:h},{kind:'box',x:x1,z:(z0+z1)/2,hx:t,hz:(z1-z0)/2,height:h});
  // West side with the gate gap.
  const g0=gate.z-gate.w/2,g1=gate.z+gate.w/2;out.push({kind:'box',x:x0,z:(z0+g0)/2,hx:t,hz:(g0-z0)/2,height:h},{kind:'box',x:x0,z:(g1+z1)/2,hx:t,hz:(z1-g1)/2,height:h});
  return out;}

// A chunky little horse in two pieces, ~120 triangles in all, built from boxes (non-indexed, with a colour shade per part).
function boxPart(T,w,h,d,x,y,z,shade=1,rx=0){const g=new T.BoxGeometry(w,h,d).toNonIndexed();if(rx)g.rotateX(rx);g.translate(x,y,z);
  const n=g.attributes.position.count,c=new Float32Array(n*3).fill(shade);g.setAttribute('color',new T.BufferAttribute(c,3));return g;}
function merge(T,parts){let n=0;for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3);let o=0;
  for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);col.set(p.attributes.color.array,o*3);o+=p.attributes.position.count;p.dispose();}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(nor,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeBoundingSphere();return g;}
function bodyGeo(T){return merge(T,[boxPart(T,.62,.62,1.5,0,1.15,0),boxPart(T,.5,.5,.5,0,1.2,-.72,.9),
  ...[[.2,.55],[-.2,.55],[.2,-.55],[-.2,-.55]].map(([x,z])=>boxPart(T,.16,.95,.16,x,.48,z,.82)),
  ...[[.2,.55],[-.2,.55],[.2,-.55],[-.2,-.55]].map(([x,z])=>boxPart(T,.19,.12,.2,x,.05,z,.35)),
  boxPart(T,.14,.75,.14,0,.95,-.88,.45,.35)]);}
// Head + neck, pivot at the shoulder (origin), pointing forward/up; rotate X to graze.
function headGeo(T){return merge(T,[boxPart(T,.3,.75,.34,0,.3,.12,1,-.5),boxPart(T,.28,.3,.62,0,.66,.42,1),boxPart(T,.08,.6,.12,0,.42,-.02,.4,-.5),
  boxPart(T,.07,.16,.07,.09,.86,.2,.9),boxPart(T,.07,.16,.07,-.09,.86,.2,.9),boxPart(T,.22,.2,.12,0,.6,.75,.55)]);}

export function createPasture({T,parent,groundY,coarse=false}){
  const group=new T.Group();group.name='pasture';parent.add(group);
  const obstacles=fenceBoxes();
  // Fence: posts every 3 m and two rails, merged.
  {const parts=[];const wood=.62;for(const o of obstacles){const long=o.hx>o.hz,len=2*(long?o.hx:o.hz);
      parts.push(boxPart(T,long?len:.1,.12,long?.1:len,o.x,1.15,o.z,wood),boxPart(T,long?len:.1,.12,long?.1:len,o.x,.6,o.z,wood));
      const n=Math.max(1,Math.round(len/3));for(let i=0;i<=n;i++){const k=-len/2+len*i/n;parts.push(boxPart(T,.2,1.5,.2,o.x+(long?k:0),.7,o.z+(long?0:k),.5));}}
    const g=merge(T,parts);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+groundY(p.getX(i),p.getZ(i)));
    const fence=new T.Mesh(g,new T.MeshLambertMaterial({color:0x9a7448,vertexColors:true}));fence.castShadow=true;fence.receiveShadow=true;group.add(fence);
    // A sign by the gate.
    const sign=new T.Mesh(new T.BoxGeometry(1.8,.8,.1),new T.MeshLambertMaterial({color:0xe9dcb8}));sign.position.set(PASTURE.gate.x-.6,groundY(PASTURE.gate.x,PASTURE.gate.z+4.5)+1.9,PASTURE.gate.z+4.5);sign.rotation.y=Math.PI/2;group.add(sign);}
  const MAX=coarse?220:300;let count=MAX;
  const bodyMat=new T.MeshLambertMaterial({vertexColors:true}),headMat=bodyMat;
  const body=new T.InstancedMesh(bodyGeo(T),bodyMat,MAX),head=new T.InstancedMesh(headGeo(T),headMat,MAX);
  for(const m of [body,head]){m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);}
  // Herd state: position, heading, speed, graze phase, target.
  const H=[];const rnd=(a,b)=>a+Math.random()*(b-a);const {x0,x1,z0,z1}=PASTURE;
  const col=new T.Color();
  for(let i=0;i<MAX;i++){const s=rnd(.82,1.12);H.push({x:rnd(x0+1.5,x1-1.5),z:rnd(z0+1.5,z1-1.5),yaw:rnd(0,Math.PI*2),v:0,graze:rnd(0,1),wait:rnd(0,8),tx:0,tz:0,moving:false,s,bob:rnd(0,6.3),nod:rnd(0,6.3)});
    col.setHex(COATS[(Math.random()*COATS.length)|0]).offsetHSL(0,rnd(-.04,.04),rnd(-.05,.05));body.setColorAt(i,col);head.setColorAt(i,col);}
  body.instanceColor.needsUpdate=true;head.instanceColor.needsUpdate=true;
  const _m=new T.Matrix4(),_q=new T.Quaternion(),_e=new T.Euler(0,0,0,'YXZ'),_p=new T.Vector3(),_s=new T.Vector3(),_o=new T.Vector3();
  let active=false,frameAvg=16,thinT=0,clock=0;
  // Things the herd steps away from: you, and your horse walking out of the crowd.
  function update(dt,{px,pz,movers=[]}){const d=Math.hypot(px-PASTURE.cx,pz-PASTURE.cz);const near=d<160;group.visible=near;if(!near){active=false;return;}
    active=true;clock+=dt;
    // Thin the crowd if frames are slow while you are here (never below 60), one step every 2 s.
    frameAvg+=(dt*1000-frameAvg)*.05;thinT+=dt;if(thinT>2){thinT=0;if(frameAvg>30&&count>60){count=Math.max(60,Math.round(count*.8));}}
    body.count=head.count=count;
    for(let i=0;i<count;i++){const h=H[i];
      if(h.moving){const dx=h.tx-h.x,dz=h.tz-h.z,dd=Math.hypot(dx,dz);if(dd<.3){h.moving=false;h.wait=rnd(3,12);}else{const want=Math.atan2(dx,dz),t=Math.atan2(Math.sin(want-h.yaw),Math.cos(want-h.yaw));h.yaw+=t*Math.min(1,dt*2);h.v+=(1.1-h.v)*Math.min(1,dt*2);}}
      else{h.v*=Math.max(0,1-dt*3);if((h.wait-=dt)<=0){h.tx=Math.min(x1-1.2,Math.max(x0+1.2,h.x+rnd(-7,7)));h.tz=Math.min(z1-1.2,Math.max(z0+1.2,h.z+rnd(-7,7)));h.moving=true;}}
      // Part around movers (you and your horse), stronger the closer they are.
      for(const m of movers){const ax=h.x-m.x,az=h.z-m.z,ad=Math.hypot(ax,az),need=m.r||2.6;if(ad<need&&ad>.01){const k=(need-ad)/need;h.x+=ax/ad*k*dt*5;h.z+=az/ad*k*dt*5;h.yaw+=Math.atan2(Math.sin(Math.atan2(ax,az)-h.yaw),Math.cos(Math.atan2(ax,az)-h.yaw))*Math.min(1,dt*3)*k;}}
      h.x+=Math.sin(h.yaw)*h.v*dt;h.z+=Math.cos(h.yaw)*h.v*dt;h.x=Math.min(x1-.9,Math.max(x0+.9,h.x));h.z=Math.min(z1-.9,Math.max(z0+.9,h.z));
      // Grazing: head down while standing, up while walking; a little nod.
      const g=h.moving||h.v>.3?0:1;h.graze+=(g-h.graze)*Math.min(1,dt*1.5);
      const y=groundY(h.x,h.z),walkBob=h.v>.2?Math.abs(Math.sin(clock*7+h.bob))*.05:0;
      _e.set(0,h.yaw,0);_q.setFromEuler(_e);_s.set(h.s,h.s,h.s);_p.set(h.x,y+walkBob,h.z);_m.compose(_p,_q,_s);body.setMatrixAt(i,_m);
      // Head: shoulder pivot at (0,1.35,.62) in the body's frame.
      _o.set(0,1.35*h.s,.62*h.s).applyQuaternion(_q);_p.set(h.x+_o.x,y+walkBob+_o.y,h.z+_o.z);
      _e.set(.15+h.graze*1.25+Math.sin(clock*1.3+h.nod)*.06,h.yaw,0);_q.setFromEuler(_e);_m.compose(_p,_q,_s);head.setMatrixAt(i,_m);}
    body.instanceMatrix.needsUpdate=true;head.instanceMatrix.needsUpdate=true;}
  // A spot deep in the herd, far from (px,pz): where your horse starts when you whistle here.
  function deepSpot(px,pz){let best=null,bd=-1;for(let k=0;k<12;k++){const x=rnd(x0+3,x1-3),z=rnd(z0+3,z1-3),d=Math.hypot(x-px,z-pz);if(d>bd){bd=d;best={x,z};}}return best;}
  function dispose(){group.removeFromParent();body.geometry.dispose();head.geometry.dispose();bodyMat.dispose();group.traverse(o=>{if(o.isMesh&&o!==body&&o!==head){o.geometry.dispose();o.material.dispose?.();}});}
  return {group,obstacles,update,deepSpot,dispose,get count(){return count;},get active(){return active;},setCount(n){count=Math.max(0,Math.min(MAX,n|0));},max:MAX};
}
