// v163 (note #50): the Shows & Events poster. One canvas texture, used twice: pinned on your stall wall (tap it in the
// stall) and on a notice board outside the big barn doors. Tapping either opens the Events board (world.js openEvents).
export function posterTexture(T){
  const c=document.createElement('canvas');c.width=384;c.height=512;const x=c.getContext('2d');
  x.fillStyle='#fbf3dc';x.fillRect(0,0,384,512);x.strokeStyle='#c9a24a';x.lineWidth=14;x.strokeRect(7,7,370,498);
  x.fillStyle='#2f6fb5';x.fillRect(14,14,356,104);
  x.fillStyle='#fff';x.textAlign='center';x.font='900 52px system-ui,sans-serif';x.fillText('SHOWS &',192,64);x.font='900 44px system-ui,sans-serif';x.fillText('EVENTS',192,108);
  // a rosette
  const ro=(cx,cy,r,a,b)=>{for(let i=0;i<16;i++){x.fillStyle=i%2?a:b;x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,r,i*Math.PI/8,(i+1)*Math.PI/8);x.fill();}
    x.fillStyle=a;x.beginPath();x.moveTo(cx-r*.45,cy+r*.6);x.lineTo(cx-r*.75,cy+r*1.7);x.lineTo(cx-r*.2,cy+r*1.45);x.fill();x.beginPath();x.moveTo(cx+r*.45,cy+r*.6);x.lineTo(cx+r*.75,cy+r*1.7);x.lineTo(cx+r*.2,cy+r*1.45);x.fill();
    x.fillStyle='#fff';x.beginPath();x.arc(cx,cy,r*.45,0,7);x.fill();};
  ro(96,196,48,'#2f6fb5','#7fb0e8');ro(288,196,48,'#d8a523','#f3d36b');
  x.fillStyle='#3a2a22';x.font='800 30px system-ui,sans-serif';x.fillText('Clover Downs',192,340);x.font='700 26px system-ui,sans-serif';x.fillText('Jump Training',192,380);x.fillText('Clover Cup',192,416);
  x.fillStyle='#2f6b3a';x.font='900 30px system-ui,sans-serif';x.fillText('TAP TO SEE',192,476);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;}

// The paper on its own (w × h metres, facing +z), with four pins. Returns a Group; its userData.events marks it tappable.
export function posterMesh(T,tex,{w=.9,h=1.2}={}){
  const g=new T.Group();g.userData.events=true;
  const paper=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));paper.position.z=.012;g.add(paper);
  const pin=new T.MeshBasicMaterial({color:'#d8402f'}),pg=new T.SphereGeometry(.035,8,6);
  for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]){const p=new T.Mesh(pg,pin);p.position.set(a*(w/2-.07),b*(h/2-.07),.03);g.add(p);}
  return g;}
