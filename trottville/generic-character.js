// The generic girl (2026-12-09): the player's own rider, on foot and in the saddle. Built from the owner's low-poly girl in
// "3D files/Outfit test" (try-on editor → generic-girl-built.blend → gamebake.py → assets/rider/girl-model.js). Villagers keep
// the VRoid figure (vroid-character.js); chibi-character.js hands only opt.showHair (the player's own rider) to this module.
// Same interface as the VRoid character: {root, hands, arms, legs, update(dt,{pose,fast,speed,air,talk,steer,act,wave}),
// seatOffset(), setLook(), setGear(), dispose(), ...}. Her own rig (3ds Max biped) and moves (Stand/Walk/Run/Jump clips)
// play on foot; riding and sitting are poses built on top of the rest pose here.
// Root origin is between the feet, facing +z. Soft shadows are baked into vertex colours (AO) and the face keeps a soft
// round light (no hard toon steps), as on the try-on page.
import {GLTFLoader} from './vendor/three-0.180.0/addons/loaders/GLTFLoader.js?v=181';
import {normalizeLook,outfitOf,drawnSkin,drawnHair,hairModelOf} from './character-looks.mjs?v=181';

const S=1.42;                 // game units per model metre: her 1.41 m figure stands ≈2.0 units, like the VRoid rider
const Z0=-.116;               // her model is built with the pelvis at z .116: move it over the root
const PELVIS_Y=.733;          // rest pelvis (hip joint) height, model metres
export const GIRL_RIDE={seat:.12,z:-.32};   // seat: hips above the saddle; z: back into the seat (root units)
const REF_SKIN='#ffd4b5',REF_HAIR='#6b4430';
const FACE=(x,y,z)=>y>1.1&&z>-.04&&Math.abs(x+.004)<.135;

let assets=null;
function load(T){
  if(!assets){
    assets=import('./assets/rider/girl-model.js?v=181').then(m=>{const b=atob(m.default),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
      return new Promise((res,rej)=>new GLTFLoader().parse(u.buffer,'',res,rej));}).then(g=>{
      // face: the body-shape key's normals would bring the faceted face shading back; keep the ball-like custom normals
      g.scene.traverse(o=>{if(!o.isMesh)return;const ge=o.geometry,mn=ge.morphAttributes?.normal;if(!mn||!/body/i.test(o.name))return;const P=ge.attributes.position;
        for(const a of mn)for(let i=0;i<P.count;i++)if(FACE(P.getX(i),P.getY(i),P.getZ(i)))a.setXYZ(i,0,0,0);});
      // keep her on the spot: drop the root bone's sideways/forward travel in every clip, keep the bounce
      let rootBone=null;g.scene.traverse(o=>{if(!rootBone&&o.isBone)rootBone=o.name;});
      for(const c of g.animations)for(const tr of c.tracks)if(tr.name===rootBone+'.position'){const v=tr.values,x0=v[0],z0=v[2];for(let i=0;i<v.length;i+=3){v[i]=x0;v[i+2]=z0;}}
      return g;});}
  return assets;}
export const preloadGirl=T=>load(T);

// Clone a skinned scene and rebind each skinned mesh to the cloned bones (Object3D.clone keeps the old skeleton).
function cloneSkinned(T,src){const c=src.clone(true),a=[],b=[];src.traverse(o=>a.push(o));c.traverse(o=>b.push(o));const map=new Map(a.map((o,i)=>[o,b[i]]));
  a.forEach((o,i)=>{if(o.isSkinnedMesh){const n=b[i];n.bind(new T.Skeleton(o.skeleton.bones.map(x=>map.get(x)),o.skeleton.boneInverses),o.bindMatrix);}});return c;}

const PARTS=/^(Body|eyeL|eyeR|whiteL|whiteR|Polo_.*|Jeans_.*|Breeches_.*|Jacket.*|Sneakers_.*|Boots_.*|Hair_.*)$/;
const partOf=o=>{for(let p=o;p;p=p.parent)if(PARTS.test(p.name))return p.name;return null;};
// game outfit → her pieces (top, pants, shoes); colours come from the outfit
const JACKET={jacket:'berry',silks:'berry',armor:'berry',robe:'navy',bomber:'sage',hoodie:'sage'};
const PANTS={jodhpurs:'Breeches_tan',breeches:'Breeches_tan',tights:'Breeches_white',pants:'Jeans_blue',joggers:'Jeans_blue',shorts:'Breeches_tan',skirt:'Breeches_tan'};
const HAIR={bob:'bob',long:'ponytail',bun:'bun'};

export function makeGenericCharacter(T,rawLook,opt={}){
  const look=normalizeLook(rawLook);let outfit=outfitOf(look);
  const root=new T.Group();root.name='rider';
  const hands=[new T.Object3D(),new T.Object3D()];hands[0].position.set(.45,1.1,0);hands[1].position.set(-.45,1.1,0);root.add(...hands);
  const arms=[new T.Object3D(),new T.Object3D()],legs=[new T.Object3D(),new T.Object3D()];
  const grad=new T.DataTexture(new Uint8Array([205,205,205,255,235,235,235,255,255,255,255,255]),3,1);grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;
  const HIDE_TORSO={value:0};
  const parts={},mats=[],geos=[];let fb=null,model=null,mixer=null,actions={},B={},rest=new Map(),disposed=false,helmet=null,helmetOn=false,pose='stand',cur=null,clock=0,rs=0,tk=0,wv=0;
  const tint={skin:new T.Color(),hair:new T.Color(drawnHair(look.skin,look.hairColor))};
  function skinTint(){const a=new T.Color(drawnSkin(look.skin)),r=new T.Color(REF_SKIN);tint.skin.setRGB(a.r/r.r,a.g/r.g,a.b/r.b);}
  skinTint();

  function toon(src,name){const m=new T.MeshToonMaterial({map:src.map||null,color:src.color,gradientMap:grad,transparent:src.transparent,alphaTest:src.alphaTest,side:src.side,vertexColors:true});
    m.name=src.name;mats.push(m);return m;}
  load(T).then(g=>{if(disposed)return;model=cloneSkinned(T,g.scene);
    const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});
    for(const o of meshes){const name=partOf(o);if(!name){o.visible=false;continue;}o.frustumCulled=false;o.castShadow=true;
      const srcName=o.material.name;o.material=toon(o.material);if(!o.geometry.attributes.color)o.material.vertexColors=false;
      o.material.userData.src=srcName;o.material.userData.base=o.material.color.clone();o.material.userData.map=o.material.map;
      const eye=/^(eye|white)/.test(name);
      if(name==='Body'||/^white/.test(name)){o.geometry=o.geometry.clone();geos.push(o.geometry);}   // changed per person below
      if(/^(Jeans|Breeches)_/.test(name)){o.geometry=o.geometry.clone();geos.push(o.geometry);const P=o.geometry.attributes.position,I=o.geometry.index.array.slice(),keep=[];
        // the waistband sits under the shirt (its hem is 7 cm lower): drop it, or it pokes out the back when she sits
        for(let t=0;t<I.length;t+=3){const y=(P.getY(I[t])+P.getY(I[t+1])+P.getY(I[t+2]))/3;if(y<.775)keep.push(I[t],I[t+1],I[t+2]);}o.geometry.setIndex(keep);}
      if(/^white/.test(name)){const P=o.geometry.attributes.position;o.geometry.computeBoundingBox();const c=o.geometry.boundingBox.getCenter(new T.Vector3());
        for(let i=0;i<P.count;i++){P.setX(i,c.x+(P.getX(i)-c.x)*1.1);P.setY(i,c.y+(P.getY(i)-c.y)*1.15);}P.needsUpdate=true;}
      if(eye){o.material.polygonOffset=true;o.material.polygonOffsetFactor=2;o.material.polygonOffsetUnits=6;o.castShadow=false;}
      else{const L=name==='Body'?3:/^(Jeans|Breeches)_/.test(name)?2:/^Polo_/.test(name)?1:0;if(L){o.material.polygonOffset=true;o.material.polygonOffsetFactor=L;o.material.polygonOffsetUnits=L*4;}}
      if(name==='Body'){// torso skin is not drawn under a shirt or the closed jacket, so no pose can make it poke through
        const P=o.geometry.attributes.position,Sk=o.geometry.attributes.skinIndex,Bn=o.skeleton.bones,t=new Float32Array(P.count);
        for(let i=0;i<P.count;i++){const y=P.getY(i),x=Math.abs(P.getX(i)+.004);t[i]=(y>.79&&y<1.06&&x<.13&&!/arm|hand|fore|shoulder|clav/i.test(Bn[Sk.getX(i)].name))?1:0;}
        o.geometry.setAttribute('aTorso',new T.BufferAttribute(t,1));
        o.material.onBeforeCompile=sh=>{sh.uniforms.uHideTorso=HIDE_TORSO;
          sh.vertexShader='attribute float aTorso;\nvarying float vTorso;\nvarying vec3 vRest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vTorso=aTorso; vRest=position;');
          sh.fragmentShader='uniform float uHideTorso;\nvarying float vTorso;\nvarying vec3 vRest;\n'+sh.fragmentShader
            .replace('#include <gradientmap_pars_fragment>',`uniform sampler2D gradientMap; float gFace;
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection){ float dotNL=dot(normal,lightDirection); float band=texture2D(gradientMap,vec2(dotNL*.5+.5,0.)).r;
  float soft=mix(.84,1.,smoothstep(-.3,.7,dotNL)); return vec3(mix(band,soft,gFace)); }`)
            .replace('void main() {','void main() {\n gFace=smoothstep(1.10,1.15,vRest.y)*(1.-smoothstep(.10,.135,abs(vRest.x+.004)))*smoothstep(-.03,.04,vRest.z);\n if(uHideTorso>.5 && vTorso>.999) discard;');};
        // skin under shoes / pants / short hair (ears) is cut from the index each time the outfit changes
        const I=o.geometry.index.array.slice(),n=I.length/3,cx=new Float32Array(n),cy=new Float32Array(n),cz=new Float32Array(n);
        for(let t2=0;t2<n;t2++){let x=0,y=0,z=0;for(let k=0;k<3;k++){x+=P.getX(I[t2*3+k]);y+=P.getY(I[t2*3+k]);z+=P.getZ(I[t2*3+k]);}cx[t2]=x/3;cy[t2]=y/3;cz[t2]=z/3;}
        Object.assign(o.userData,{full:I,cx,cy,cz});}
      (parts[name]||(parts[name]=[])).push(o);}
    model.traverse(o=>{const d=o.morphTargetDictionary;if(d&&d.Full!=null){o.morphTargetInfluences=o.morphTargetInfluences.slice();o.morphTargetInfluences[d.Full]=1;}});   // the owner's "Full" body
    model.traverse(o=>{if(o.isBone){const k=o.name.replace(/^.*bip[ _]/,'').replace(/[ _]/g,'');/* GLTFLoader turns spaces into _ */B[k]=o;rest.set(o,o.quaternion.clone());}});
    model.position.set(0,0,Z0*S);model.scale.setScalar(S);
    mixer=new T.AnimationMixer(model);for(const c of g.animations)actions[c.name]=mixer.clipAction(c);
    B.LHand?.add(hands[0]);B.RHand?.add(hands[1]);hands.forEach(x=>{x.position.set(0,0,0);});
    makeHelmet();dress();root.add(model);play('Stand',0);update(0);}).catch(e=>{console.warn('Generic girl failed to load; using the VRoid rider',e);if(disposed||!opt.fallback)return;fb=opt.fallback();root.add(fb.root);
      fb.hands.forEach((h,i)=>{hands[i].parent?.remove(hands[i]);hands[i]=h;});});

  // Riding helmet: a rounded shell over her hair with a short peak at the brow, on the head bone. Sized in model metres
  // round the hair (top 1.44, fringe out to z .27, sides ±.15).
  const HELMET={c:[-.004,1.295,.115],r:[.172,.168,.178],peak:1.318};
  function makeHelmet(){if(!B.Head)return;const g=new T.Group(),[cx,cy,cz]=HELMET.c,[rx,ry,rz]=HELMET.r;
    const shell=new T.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI*.54),peak=new T.CylinderGeometry(1,1,.012,24,1,false,-Math.PI*.3,Math.PI*.6);geos.push(shell,peak);
    const m=new T.MeshToonMaterial({color:'#2b2b2b',gradientMap:grad});mats.push(m);helmet={g,m};
    const a=new T.Mesh(shell,m);a.scale.set(rx,ry,rz);a.position.set(cx,cy,cz);a.castShadow=true;
    const p=new T.Mesh(peak,m);p.scale.set(rx*.82,1,rz*1.12);p.position.set(cx,HELMET.peak-cy+cy-.012,cz+.012);p.rotation.x=.2;
    g.add(a,p);
    // into head-bone space (rest pose)
    model.updateMatrixWorld(true);const inv=new T.Matrix4().copy(model.matrixWorld).invert().multiply(B.Head.matrixWorld).invert();
    g.applyMatrix4(inv);B.Head.add(g);g.visible=false;}

  function vis(name,on){for(const o of parts[name]||[])o.visible=on;}
  function recolor(name,re,col,shade){for(const o of parts[name]||[]){const m=o.material;if(!re.test(m.userData.src||''))continue;
    m.map=null;m.color.set(col);if(shade&&/shade/i.test(m.userData.src))m.color.multiplyScalar(.82);m.needsUpdate=true;}}
  function dress(){if(!model)return;const C=outfit.colors||{};
    for(const n in parts)if(n!=='Body'&&!/^(eye|white)/.test(n))vis(n,false);vis('Body',true);['eyeL','eyeR','whiteL','whiteR'].forEach(n=>vis(n,true));
    const hair=helmetOn?'ponytail':(HAIR[hairModelOf(look.hair)]||'ponytail');vis('Hair_'+hair,true);
    for(const k in parts)if(/^Hair_/.test(k))for(const o of parts[k]){o.material.map=null;o.material.color.copy(tint.hair);o.material.needsUpdate=true;}
    const jacket=JACKET[outfit.top]||null,pants=PANTS[outfit.bottom]||'Breeches_tan',shoes=/^(tall|boots)$/.test(outfit.boots||'')?'Boots_brown':'Sneakers_red',boots=shoes==='Boots_brown';
    if(jacket!=='berry'){const p=`Polo_white_${jacket?'under':'full'}`;vis(p,true);recolor(p,/Flat_/,jacket?(C.shirt||'#f4f1ea'):(C.top||'#6fae6a'),true);}
    if(jacket==='berry'){vis('Jacket_berry',true);recolor('Jacket_berry',/Flat_/,C.top||'#a83f6a',true);}else if(jacket){const j='Jacketopen_'+jacket;vis(j,true);recolor(j,/Flat_/,C.top||'#33466b',true);}
    HIDE_TORSO.value=1;
    const pn=`${pants}_${boots?'boot':'full'}`;vis(pn,true);if(C.bottom)recolor(pn,/Flat_/,C.bottom,false);
    vis(shoes,true);if(!boots&&C.boots)recolor(shoes,/^Sneaker_e0533d$/,C.boots,false);
    if(helmet){helmet.g.visible=helmetOn;helmet.m.color.set(C.hat||'#2b2b2b');}
    for(const o of parts.Body||[]){o.material.color.copy(o.material.userData.base).multiply(tint.skin);}
    const noEars=!helmetOn&&(hair==='shoulder'||hair==='bob');
    for(const m of parts.Body||[]){const {full,cx,cy,cz}=m.userData,keep=[];
      for(let t=0;t<cy.length;t++){const y=cy[t],x=Math.abs(cx[t]);
        if(boots&&y<.335)continue;if(!boots&&y<.056)continue;if(y>.125&&y<.785&&x<.2)continue;
        if(noEars&&Math.abs(cx[t]+.004)>.0985&&y>1.15&&y<1.295&&cz[t]<.125)continue;
        keep.push(full[t*3],full[t*3+1],full[t*3+2]);}
      m.geometry.setIndex(keep);}}

  function setLook(raw){if(fb){fb.setLook?.(raw);return;}const L=normalizeLook(raw);Object.assign(look,L);outfit=outfitOf(look);tint.hair.set(drawnHair(look.skin,look.hairColor));skinTint();dress();}

  function play(name,fade=.25){const a=actions[name];if(!a||cur===a)return;a.reset().play();if(cur&&fade)cur.crossFadeTo(a,fade,false);else if(cur)cur.stop();cur=a;}

  // ---- poses on top of the rest pose: aim bones at directions in her own model space (+y up, +z forward, +x = her left) ----
  const qa=new T.Quaternion(),qb=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),mq=new T.Quaternion();
  function child(b){return b.children.find(c=>c.isBone);}
  function aim(b,dir,k=1){if(!b||k<=0)return;const c=child(b);if(!c)return;model.updateMatrixWorld(true);
    b.getWorldPosition(va);c.getWorldPosition(vb);const now=vb.sub(va).normalize();model.getWorldQuaternion(mq);
    const want=vc.copy(dir).normalize().applyQuaternion(mq);qa.setFromUnitVectors(now,want);if(k<1)qa.slerp(qb.identity(),1-k);
    b.parent.getWorldQuaternion(qb);const pl=qb.clone().invert();b.quaternion.premultiply(pl.multiply(qa).multiply(qb));b.updateMatrixWorld(true);}
  function turn(b,axis,deg){if(!b||!deg)return;model.updateMatrixWorld(true);model.getWorldQuaternion(mq);const ax=vc.copy(axis).applyQuaternion(mq);
    qa.setFromAxisAngle(ax,deg*Math.PI/180);b.parent.getWorldQuaternion(qb);const pl=qb.clone().invert();b.quaternion.premultiply(pl.multiply(qa).multiply(qb));b.updateMatrixWorld(true);}
  const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),V=(x,y,z)=>new T.Vector3(x,y,z);
  function restAll(){for(const [b,q] of rest)b.quaternion.copy(q);}
  function ridePose(speed,air,steer){const fold=2+12*Math.min(1,speed)+18*air;
    turn(B.Spine,X,fold*.5);turn(B.Spine1,X,fold*.3);turn(B.Neck,X,-fold*.5);
    for(const [sd,s] of [['L',1],['R',-1]]){
      aim(B[sd+'Thigh'],V(.8*s,-.5,.36));aim(B[sd+'Calf'],V(.34*s,-.94,-.06));aim(B[sd+'Foot'],V(.15*s,-.3,1));
      const pull=Math.max(0,s*steer);   // turning: the inside hand draws back
      aim(B[sd+'UpperArm'],V(.16*s,-.86,.42-.25*pull));aim(B[sd+'Forearm'],V(-.18*s,-.18,1));}
    turn(B.Spine2,Y,7*steer);turn(B.Head,Y,10*steer);}
  function sitPose(){for(const [sd,s] of [['L',1],['R',-1]]){aim(B[sd+'Thigh'],V(.08*s,-.05,1));aim(B[sd+'Calf'],V(0,-1,.05));aim(B[sd+'Foot'],V(0,-.2,1));
    aim(B[sd+'UpperArm'],V(.12*s,-.8,.35));aim(B[sd+'Forearm'],V(-.1*s,-.3,1));}}

  function update(dt,o={}){if(fb){fb.update(dt,o);return;}const {pose:p=pose,fast=false,speed=0,air=0,talk=0,steer=0,act=null,wave=0}=o;pose=p;clock+=dt;if(!model)return;
    const wantHelmet=pose==='ride';if(wantHelmet!==helmetOn){helmetOn=wantHelmet;dress();}
    tk+=((talk>0?1:0)-tk)*Math.min(1,dt*6);wv+=(wave-wv)*Math.min(1,dt*6);
    const sitting=pose==='ride'||pose==='sit'||act==='grass';
    if(sitting){if(cur){cur.stop();cur=null;}restAll();model.position.y=0;model.position.z=Z0*S+(pose==='ride'?GIRL_RIDE.z:0);
      if(pose==='ride'){rs+=(steer-rs)*Math.min(1,dt*6);ridePose(speed,air,rs);}
      else{sitPose();model.position.y=act==='grass'?-(PELVIS_Y-.14)*S:0;}}
    else{model.position.y=0;model.position.z=Z0*S;
      if(pose==='walk'){const run=fast||speed>5;play(run?'Run':'Walk');cur.timeScale=Math.max(.6,Math.min(1.6,(speed||(run?7.2:3.25))/(run?7.2:3.25)));}
      else if(air>.05)play('Jump');else{play('Stand');cur.timeScale=1;}
      mixer.update(dt);
      if(tk>.01)turn(B.Head,X,(3*Math.sin(clock*3.1))*tk);
      if(wv>.01){const k=Math.sin(clock*10);aim(B.RUpperArm,V(-.5,.8,.25),wv);aim(B.RForearm,V(-.15+.25*k,1,.1),wv);}}
    // caller overrides (cave ropes): stand-in rotations in radians, added on top
    arms.forEach((a,i)=>{if(a.rotation.x||a.rotation.z)turn(B[(i?'R':'L')+'UpperArm'],X,-a.rotation.x*57.3);a.rotation.set(0,0,0);});
    legs.forEach((l,i)=>{if(l.rotation.x)turn(B[(i?'R':'L')+'Thigh'],X,-l.rotation.x*57.3);l.rotation.set(0,0,0);});}
  // In 'ride' the hips sit on the saddle: callers place root at seat + seatOffset() (valid before the model has loaded).
  const seatOffset=()=>-PELVIS_Y*S+GIRL_RIDE.seat;
  function setPose(p){pose=p;}
  function setGear(g){fb?.setGear?.(g);}   // rain umbrella/poncho: not on her yet
  function dispose(){disposed=true;fb?.dispose();mixer?.stopAllAction();root.parent?.remove(root);mats.forEach(m=>m.dispose());geos.forEach(g=>g.dispose());grad.dispose();}
  return {root,body:root,hips:root,torso:root,neck:root,head:root,legs,knees:[],feet:[],arms,elbows:[],hands,look,update,actState:()=>({name:null,w:0}),setPose,seatOffset,dispose,setGear,setLook,vroid:true,girl:true};
}
