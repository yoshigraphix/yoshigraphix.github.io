/* SR2X world (Yoshi 2026-11-23): the polygon airport behind the SR2X courses' image areas, in place of the weather line art.
   Built from SR1X Knotsville (projects/sr1xcc-presentation/work/pass-1/assets/knotsville.js) and changed for SR2X:
   - the fleet is mostly SR22s in varied colours, with a few SR10s and SF50s;
   - setHour(h) moves the day from sunrise to night: sky, sun, fog, clouds, stars and lights;
   - a lens flare for one sunset screen;
   - more shots, chosen per screen from the text (world-plan.json in each course).
   This is a stand-in: the design team has an approved 3D file still to come, and it will replace this world.
   API: SR2X_WORLD.SHOTS, .label(id), .mount(panel,{shot,hour,flare,still}) -> {start,stop,destroy} or null without WebGL, .sample(). */
(function(){'use strict';
var T=window.THREE;
/* The palette is sampled from the Figma renders. */
var P={grass:'#86b85c',grass2:'#79ab54',grass3:'#93c066',field:'#a9c46c',road:'#44546a',apron:'#4b5b70',rwy:'#3a4657',curb:'#c9c8bb',yellow:'#d8aa2e',white:'#eef0ea',
  wall:'#d8d5c6',band:'#8d969c',roof:'#eae7d8',rib:'#f6f4ea',door:'#a9b6bf',seam:'#7f8d97',glass:'#3d8aa8',glassD:'#24384c',tan:'#bda27a',flat:'#c8c8bd',unit:'#a8bcc8',
  dark:'#26303a',trunk:'#7a5236',pine:'#2a8f78',pine2:'#3f9a4e',pine3:'#c99a2e',leaf:'#cc5a22',leaf2:'#b13120',leaf3:'#e3a81c',shrub:'#9c5a2a',
  plane:'#f2f3f0',sky:'#8fc4ea',haze:'#d5e7f0'};
var CARS=['#e23d2e','#f0b429','#21aebd','#d6379a','#2f6fd8','#f2f3f0'];
var cache={};function C(h){return cache[h]||(cache[h]=new T.Color(h));}
function seeded(a){return function(){a=(a+0x6D2B79F5)|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function smooth(v){v=clamp(v,0,1);return v*v*(3-2*v);}

/* ---- Batch: triangles collected into one flat-shaded mesh ---- */
function Batch(){this.p=[];this.c=[];}
Batch.prototype.tri=function(a,b,c,ref,col){var k=C(col);
  if(ref){var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    if(nx*((a[0]+b[0]+c[0])/3-ref[0])+ny*((a[1]+b[1]+c[1])/3-ref[1])+nz*((a[2]+b[2]+c[2])/3-ref[2])<0){var s=b;b=c;c=s;}}
  this.p.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);for(var i=0;i<3;i++)this.c.push(k.r,k.g,k.b);};
Batch.prototype.quad=function(a,b,c,d,ref,col){this.tri(a,b,c,ref,col);this.tri(a,c,d,ref,col);};
/* a closed six-sided solid from 8 corners: bottom a b c d, top e f g h, same order round */
Batch.prototype.hexa=function(v,col){var r=[0,0,0];v.forEach(function(p){r[0]+=p[0]/8;r[1]+=p[1]/8;r[2]+=p[2]/8;});
  var F=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],me=this;F.forEach(function(f){me.quad(v[f[0]],v[f[1]],v[f[2]],v[f[3]],r,col);});};
Batch.prototype.box=function(x,y,z,w,h,d,col){var a=x-w/2,b=x+w/2,e=z-d/2,f=z+d/2,t=y+h;
  this.hexa([[a,y,e],[b,y,e],[b,y,f],[a,y,f],[a,t,e],[b,t,e],[b,t,f],[a,t,f]],col);};
/* a tube along X through rings [x, centre y, half height, half width] */
Batch.prototype.loft=function(R,n,col){var me=this;function ring(s){var o=[];for(var k=0;k<n;k++){var a=(k+.5)/n*Math.PI*2;o.push([s[0],s[1]+s[2]*Math.cos(a),s[3]*Math.sin(a)]);}return o;}
  for(var i=0;i<R.length-1;i++){var A=ring(R[i]),B=ring(R[i+1]),ref=[(R[i][0]+R[i+1][0])/2,(R[i][1]+R[i+1][1])/2,0];
    for(var k=0;k<n;k++){var m=(k+1)%n;me.quad(A[k],A[m],B[m],B[k],ref,col);}}
  [0,R.length-1].forEach(function(e){var E=ring(R[e]),c=[R[e][0],R[e][1],0],ref=[R[e][0]+(e?-1:1),R[e][1],0];for(var k=0;k<n;k++)me.tri(c,E[k],E[(k+1)%n],ref,col);});};
/* add a three.js geometry (for cones, cylinders and icosahedrons) */
Batch.prototype.geo=function(g,m,col){var n=g.index?g.toNonIndexed():g,a=n.attributes.position,v=new T.Vector3(),k=C(col);
  for(var i=0;i<a.count;i++){v.fromBufferAttribute(a,i);if(m)v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);this.c.push(k.r,k.g,k.b);}};
/* stamp another batch through a matrix */
Batch.prototype.stamp=function(o,m){var v=new T.Vector3();for(var i=0;i<o.p.length;i+=3){v.set(o.p[i],o.p[i+1],o.p[i+2]).applyMatrix4(m);this.p.push(v.x,v.y,v.z);this.c.push(o.c[i],o.c[i+1],o.c[i+2]);}};
Batch.prototype.geometry=function(){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.computeVertexNormals();return g;};
function place(x,y,z,ry,s){var m=new T.Matrix4();m.compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry||0),new T.Vector3(s||1,s||1,s||1));return m;}

/* ---- Flats: everything painted on the ground, drawn first and in order, so nothing can flicker ---- */
function Flats(){this.b=new Batch();}
Flats.prototype.tri=function(a,b,c,col){var n=(b[1]-a[1])*(c[0]-a[0])-(b[0]-a[0])*(c[1]-a[1]);if(n<0){var s=b;b=c;c=s;}this.b.tri([a[0],0,a[1]],[b[0],0,b[1]],[c[0],0,c[1]],null,col);};
Flats.prototype.fan=function(pts,col){var x=0,z=0;pts.forEach(function(p){x+=p[0]/pts.length;z+=p[1]/pts.length;});for(var i=0;i<pts.length;i++)this.tri([x,z],pts[i],pts[(i+1)%pts.length],col);};
Flats.prototype.rect=function(x0,z0,x1,z1,col){this.fan([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],col);};
Flats.prototype.rrect=function(x0,z0,x1,z1,r,col){var o=[],C4=[[x1-r,z1-r,0],[x0+r,z1-r,1],[x0+r,z0+r,2],[x1-r,z0+r,3]];C4.forEach(function(c){for(var k=0;k<=6;k++){var a=(c[2]+k/6)*Math.PI/2;o.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]);}});this.fan(o,col);};
Flats.prototype.disc=function(x,z,r,col,n){var o=[];n=n||20;for(var k=0;k<n;k++){var a=k/n*Math.PI*2;o.push([x+r*Math.cos(a),z+r*Math.sin(a)]);}this.fan(o,col);};
Flats.prototype.strip=function(x0,z0,x1,z1,w,col){var dx=x1-x0,dz=z1-z0,L=Math.hypot(dx,dz)||1,nx=-dz/L*w/2,nz=dx/L*w/2;this.fan([[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],col);};
Flats.prototype.path=function(pts,w,col){for(var i=0;i<pts.length-1;i++){this.strip(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],w,col);this.disc(pts[i][0],pts[i][1],w/2,col,14);}var e=pts[pts.length-1];this.disc(e[0],e[1],w/2,col,14);};
Flats.prototype.dash=function(x0,z0,x1,z1,w,on,off,col){var L=Math.hypot(x1-x0,z1-z0),s=0;while(s<L){var e=Math.min(L,s+on);this.strip(x0+(x1-x0)*s/L,z0+(z1-z0)*s/L,x0+(x1-x0)*e/L,z0+(z1-z0)*e/L,w,col);s+=on+off;}};

/* ---- Models ---- */
/* ---- the Cirrus fleet: simple polygon aircraft. Metres, nose +X, wheels on Y=0, proportions measured from the course GLBs ---- */
var LIV={red:{c:'#c8322b',t:'#f4f5f2'},blue:{c:'#1f62b8',t:'#f4f5f2'},teal:{c:'#0f8a94',t:'#f4f5f2'},gold:{c:'#e3a21f',t:'#2b3440'},graphite:{c:'#2f3a47',t:'#e8a020'},green:{c:'#2f8f5b',t:'#f4f5f2'},orange:{c:'#e0652a',t:'#f4f5f2'}};
function upper(L,glassSeg){return function(i,k){if(i===glassSeg&&(k===0||k===6||k===7))return P.glassD;return k===2||k===3||k===4?P.plane:L.c;};}
function kit(b){var St='#9aa3aa',W=P.plane,K={};
  function ring(s){return [[s[0],s[4],s[6]],[s[0],s[3],s[5]],[s[0],s[2],s[5]],[s[0],s[1],s[5]*.58],[s[0],s[1],-s[5]*.58],[s[0],s[2],-s[5]],[s[0],s[3],-s[5]],[s[0],s[4],-s[6]]];}
  /* a body through stations: x, keel, belly, shoulder, roof, half width, half roof width */
  K.hull=function(F,paint,capFront,capBack){for(var i=0;i<F.length-1;i++){var A=ring(F[i]),B=ring(F[i+1]),rf=[(F[i][0]+F[i+1][0])/2,(F[i][1]+F[i][4])/2,0];for(var k=0;k<8;k++){var m=(k+1)%8;b.quad(A[k],A[m],B[m],B[k],rf,paint?paint(i,k):W);}}
    [0,F.length-1].forEach(function(e){var E=ring(F[e]),c=[F[e][0],(F[e][1]+F[e][4])/2,0],rf=[F[e][0]+(e?1:-1),c[1],0];for(var k=0;k<8;k++)b.tri(c,E[k],E[(k+1)%8],rf,(e?capBack:capFront)||W);});};
  /* a flat panel laid on the body wall: corners front-low, back-low, back-high, front-high as [x,y] */
  K.pane=function(F,c,side,col){function wall(x,y){for(var i=0;i<F.length-2&&x<F[i+1][0];i++);var q=F[i],r=F[i+1],u=clamp((q[0]-x)/(q[0]-r[0]),0,1),sh=q[3]+(r[3]-q[3])*u,top=q[4]+(r[4]-q[4])*u,hw=q[5]+(r[5]-q[5])*u,tw=q[6]+(r[6]-q[6])*u;return hw+(tw-hw)*clamp((y-sh)/(top-sh),0,1);}
    function at(u,v){var x0=c[0][0]+(c[1][0]-c[0][0])*u,y0=c[0][1]+(c[1][1]-c[0][1])*u,x1=c[3][0]+(c[2][0]-c[3][0])*u,y1=c[3][1]+(c[2][1]-c[3][1])*u,x=x0+(x1-x0)*v,y=y0+(y1-y0)*v;return [x,y,side*(wall(x,y)+.02)];}
    for(var n=0;n<6;n++)b.quad(at(n/6,0),at((n+1)/6,0),at((n+1)/6,1),at(n/6,1),[c[0][0],1.2,0],col||P.glassD);};
  /* a wing through stations: span, leading edge, trailing edge, low, high */
  K.wing=function(S,s,col){function sec(w){var x=w[1]-(w[1]-w[2])*.3,mid=(w[3]+w[4])/2;return [[w[1],mid,s*w[0]],[x,w[4],s*w[0]],[w[2],mid,s*w[0]],[x,w[3],s*w[0]]];}
    for(var j=0;j<S.length-1;j++){var A=sec(S[j]),B=sec(S[j+1]),rf=[(S[j][1]+S[j][2])/2,(S[j][3]+S[j+1][4])/2,s*(S[j][0]+S[j+1][0])/2];for(var e=0;e<4;e++){var g=(e+1)%4;b.quad(A[e],A[g],B[g],B[e],rf,col||W);}}
    var T0=sec(S[S.length-1]);b.quad(T0[0],T0[1],T0[2],T0[3],[S[0][1],1.2,0],col||W);};
  K.strut=function(ax,ay,az,bx,by,bz,t){b.hexa([[ax-t,ay,az-t],[ax+t,ay,az-t],[ax+t,ay,az+t],[ax-t,ay,az+t],[bx-t,by,bz-t],[bx+t,by,bz-t],[bx+t,by,bz+t],[bx-t,by,bz+t]],St);};
  K.wheel=function(x,z,r,w){b.geo(new T.CylinderGeometry(r,r,w,8).rotateX(Math.PI/2),place(x,r,z),P.dark);b.geo(new T.CylinderGeometry(r*.42,r*.42,w+.015,6).rotateX(Math.PI/2),place(x,r,z),St);};
  K.pant=function(x,z,l,col){b.hexa([[x+l,.2,z+.05],[x-l,.24,z+.04],[x-l,.24,z-.04],[x+l,.2,z-.05],[x+l*.8,.48,z+.1],[x-l*.7,.5,z+.06],[x-l*.7,.5,z-.06],[x+l*.8,.48,z-.1]],col||W);};
  K.spinner=function(x,y,h,r,col){b.geo(new T.ConeGeometry(r,h,8).rotateZ(-Math.PI/2),place(x,y,0),col||W);};
  return K;}
function propeller(hub,R){var b=new Batch();for(var i=0;i<3;i++){var a=i/3*Math.PI*2,c=Math.cos(a),s=Math.sin(a);function p(r,w,t){return [hub[0]+t,hub[1]+r*c-w*s,r*s+w*c];}
    function blade(r0,r1,w0,w1,col){b.hexa([p(r0,-w0,-.02),p(r0,w0,-.02),p(r1,w1,-.02),p(r1,-w1,-.02),p(r0,-w0,.02),p(r0,w0,.02),p(r1,w1,.02),p(r1,-w1,.02)],col);}
    blade(.14,R*.88,.09,.055,P.dark);blade(R*.88,R,.055,.04,'#eef0ee');}return b;}
/* SR10 (Trac10): 7.37 long, 10.43 span, 2.79 high. Exposed gear. Always mostly white, with subtle black accents and yellow tail chevrons */
function sr10Body(){var b=new Batch(),K=kit(b),W=P.plane,Y='#e8b21f',Ink=P.dark;
  var F=[[2.62,1.14,1.2,1.33,1.41,.2,.12],[2.25,.86,1,1.36,1.47,.44,.3],[1.4,.64,.85,1.42,1.56,.6,.42],[.62,.67,.85,1.42,2,.63,.42],[-.35,.68,.9,1.44,2.03,.59,.38],[-1.2,.74,.98,1.46,1.86,.4,.22],[-2.2,.96,1.1,1.5,1.7,.21,.1],[-3.3,1.12,1.2,1.5,1.58,.13,.06],[-4.2,1.36,1.4,1.5,1.52,.04,.02]];
  K.hull(F,function(i,k){return i===2&&(k===0||k===6||k===7)?P.glassD:W;});
  [1,-1].forEach(function(s){K.pane(F,[[2.1,1.2],[-3,1.42],[-3,1.45],[2.1,1.23]],s,Ink);K.pane(F,[[.72,1.47],[-.08,1.47],[-.08,1.88],[.46,1.9]],s);K.pane(F,[[-.16,1.48],[-.86,1.5],[-.6,1.82],[-.16,1.87]],s);
    K.wing([[.45,.63,-.63,.74,.93],[4.6,.53,-.41,1.09,1.23]],s);K.wing([[4.6,.53,-.41,1.09,1.23],[5.21,.18,-.39,1.24,1.3]],s,Ink);
    b.hexa([[-3.46,1.35,0],[-4.2,1.35,0],[-4.09,1.4,s*1.95],[-3.75,1.4,s*1.95],[-3.46,1.44,0],[-4.2,1.44,0],[-4.09,1.42,s*1.95],[-3.75,1.42,s*1.95]],W);
    K.strut(-.02,.2,s*1.36,-.02,.78,s*.55,.04);K.wheel(-.02,s*1.41,.18,.13);
    function fin(y){return .1+(.02-.1)*(y-1.5)/1.29+.012;}[2.02,2.34].forEach(function(cy){var cx=-3.56-(cy-2)*.56;[-.2,.2].forEach(function(o){b.quad([cx+o,cy,s*fin(cy)],[cx,cy+.17,s*fin(cy+.17)],[cx,cy+.28,s*fin(cy+.28)],[cx+o,cy+.11,s*fin(cy+.11)],[-3.7,2,0],Y);});});});
  b.hexa([[-2.7,1.5,.1],[-4,1.5,.1],[-4,1.5,-.1],[-2.7,1.5,-.1],[-3.95,2.79,.02],[-4.41,2.79,.02],[-4.41,2.79,-.02],[-3.95,2.79,-.02]],W);
  K.strut(2.11,.2,0,2,.95,0,.045);K.wheel(2.11,0,.18,.12);K.spinner(2.78,1.28,.36,.2,Ink);return b;}
/* SR22: 7.66 long, 11.58 span, 2.71 high. Blue over white, wheel pants */
function sr22Body(L){L=L||LIV.blue;var b=new Batch(),K=kit(b),W=P.plane,B=L.c;
  var F=[[2.78,1.08,1.14,1.34,1.44,.24,.14],[2.3,.78,.95,1.38,1.54,.5,.32],[1.6,.66,.85,1.42,1.62,.62,.42],[.8,.64,.85,1.44,2.03,.64,.43],[-.1,.62,.85,1.46,2.06,.63,.42],[-.9,.7,.95,1.48,1.88,.47,.27],[-1.9,.79,1.02,1.5,1.66,.28,.14],[-2.9,.95,1.1,1.5,1.58,.15,.08],[-4.45,1.28,1.32,1.46,1.5,.05,.03]];
  K.hull(F,upper(L,2),B,B);
  [1,-1].forEach(function(s){K.pane(F,[[.74,1.5],[-.04,1.5],[-.04,1.92],[.5,1.94]],s);K.pane(F,[[-.12,1.52],[-.86,1.54],[-.62,1.82],[-.12,1.93]],s);
    K.wing([[.5,1,-.4,.74,.95],[5.2,.8,0,1.2,1.31]],s);K.wing([[5.2,.8,0,1.2,1.31],[5.79,.6,.05,1.26,1.34]],s,B);
    b.hexa([[-3.1,1.28,0],[-4.4,1.28,0],[-4.35,1.32,s*1.94],[-3.7,1.32,s*1.94],[-3.1,1.38,0],[-4.4,1.38,0],[-4.35,1.36,s*1.94],[-3.7,1.36,s*1.94]],W);
    K.strut(.08,.4,s*1.42,.08,.86,s*.9,.05);K.wheel(.08,s*1.45,.2,.13);K.pant(.08,s*1.45,.5);});
  b.hexa([[-3,1.46,.12],[-4.42,1.46,.12],[-4.42,1.46,-.12],[-3,1.46,-.12],[-4.1,2.71,.03],[-4.7,2.71,.03],[-4.7,2.71,-.03],[-4.1,2.71,-.03]],B);
  K.strut(2.33,.4,0,2.25,.9,0,.05);K.wheel(2.33,0,.19,.12);K.pant(2.33,0,.36,B);K.spinner(2.94,1.28,.3,.21,B);return b;}
/* SF50 Vision Jet: 9.44 long, 11.79 span, 3.36 high. One engine on the back, V-tail, blue line along the side */
function sf50Body(L){L=L||LIV.red;var b=new Batch(),K=kit(b),W=P.plane,B=L.t;
  var F=[[4.35,1.05,1.08,1.2,1.26,.08,.05],[4,.72,.85,1.25,1.4,.33,.2],[3.15,.62,.8,1.4,1.66,.6,.36],[2.1,.65,.85,1.6,2.21,.79,.45],[1,.63,.85,1.65,2.42,.9,.5],[-.15,.54,.85,1.65,2.3,.94,.5],[-1.26,.8,1,1.65,2.2,.64,.35],[-2.4,1.05,1.2,1.65,2.05,.45,.22],[-3.5,1.25,1.35,1.6,1.9,.3,.15],[-4.75,1.35,1.4,1.5,1.55,.08,.05]];
  K.hull(F,upper(L,2),L.c,L.c);
  K.hull([[-.45,2.1,2.18,2.45,2.62,.36,.22],[-1.5,2.05,2.14,2.48,2.66,.45,.26],[-2.5,2.1,2.16,2.34,2.42,.24,.14]],null,P.dark,P.dark);
  [1,-1].forEach(function(s){[1.55,1,.45].forEach(function(x){K.pane(F,[[x+.2,1.74],[x-.2,1.74],[x-.2,2.08],[x+.2,2.08]],s);});
    K.pane(F,[[3,1.24],[-2.2,1.58],[-2.2,1.64],[3,1.3]],s,B);
    K.wing([[.6,1.1,-.85,.68,.92],[5.2,.6,-.68,1.09,1.27]],s);K.wing([[5.2,.6,-.68,1.09,1.27],[5.9,.48,-.8,1.18,1.35]],s,L.c);
    var r=[-3.3,-4.8,1.65,.25],t=[-4.2,-4.94,3.36,2.24];b.hexa([[r[0],r[2],s*(r[3]+.07)],[r[1],r[2],s*(r[3]+.07)],[r[1],r[2],s*(r[3]-.07)],[r[0],r[2],s*(r[3]-.07)],[t[0],t[2],s*(t[3]+.03)],[t[1],t[2],s*(t[3]+.03)],[t[1],t[2],s*(t[3]-.03)],[t[0],t[2],s*(t[3]-.03)]],L.c);
    K.strut(-.1,.25,s*1.75,-.1,.75,s*.9,.06);K.wheel(-.1,s*1.83,.25,.2);});
  K.strut(3.04,.22,0,3.04,.75,0,.05);K.wheel(3.04,0,.22,.13);return b;}
function planeShadow(){var b=new Batch();function q(x0,z0,x1,z1,x2,z2,x3,z3){b.tri([x0,0,z0],[x1,0,z1],[x2,0,z2],[0,1e3,0],'#000000');b.tri([x0,0,z0],[x2,0,z2],[x3,0,z3],[0,1e3,0],'#000000');}
  q(2.6,-.45,1,-.62,1,.62,2.6,.45);q(1,-5.2,-.25,-5.2,-.25,5.2,1,5.2);q(-.25,-.55,-4,-.12,-4,.12,-.25,.55);q(-3.9,-1.9,-4.7,-1.9,-4.7,1.9,-3.9,1.9);return b;}
function carBody(col){var b=new Batch();
  b.hexa([[2.6,.42,1.15],[-2.6,.42,1.15],[-2.6,.42,-1.15],[2.6,.42,-1.15],[2.45,1.08,1.1],[-2.5,1.3,1.1],[-2.5,1.3,-1.1],[2.45,1.08,-1.1]],col);
  b.hexa([[1.1,1.15,1.02],[-1.9,1.25,1.02],[-1.9,1.25,-1.02],[1.1,1.15,-1.02],[.32,1.98,.82],[-1.42,1.98,.82],[-1.42,1.98,-.82],[.32,1.98,-.82]],P.glassD);
  b.box(-.55,1.98,0,1.95,.13,1.72,col);
  var w=new T.CylinderGeometry(.46,.46,.34,8).rotateX(Math.PI/2);[[1.55,1.05],[1.55,-1.05],[-1.55,1.05],[-1.55,-1.05]].forEach(function(o){b.geo(w,place(o[0],.46,o[1]),P.dark);});return b;}
function hangar(b,x,z,w,d,h,opt){opt=opt||{};var rh=d*.09,o=.7;
  b.box(x,0,z,w,h*.35,d,P.band);b.box(x,h*.35,z,w,h*.65,d,P.wall);
  var L=x-w/2-o,R=x+w/2+o,N=z-d/2-o,S=z+d/2+o;
  b.hexa([[L,h,N],[R,h,N],[R,h,S],[L,h,S],[L,h+rh,z],[R,h+rh,z],[R,h+rh,z],[L,h+rh,z]],P.roof);
  for(var q=L+1.6;q<R-1;q+=4.6){[[N,1],[S,-1]].forEach(function(e){var a=e[0],t=.1;b.hexa([[q,h+.02,a],[q+1.1,h+.02,a],[q+1.1,h+rh+.02,z],[q,h+rh+.02,z],[q,h+t,a],[q+1.1,h+t,a],[q+1.1,h+rh+t,z],[q,h+rh+t,z]],P.rib);});}
  var dw=w*.74,dh=h*.84;b.box(x,0,z-d/2-.12,dw,dh,.3,P.door);b.box(x,dh,z-d/2-.2,dw+1,.5,.4,P.band);
  for(var k=1;k<6;k++)b.box(x-dw/2+dw*k/6,0,z-d/2-.3,.18,dh,.1,P.seam);
  for(var m=0;m<3;m++)b.box(x-dw/6+dw/6*m,h*.28,z-d/2-.3,dw/7,h*.13,.1,P.glass);
  for(var n=-4;n<=4;n++){b.box(x+n*w/9.5,h*.72,z+d/2+.05,2.4,.8,.2,P.unit);}
  if(opt.vents){[-.22,.14].forEach(function(f){b.box(x+w*f,h+rh*.55,z+d*.2,6,1.7,5,P.unit);b.box(x+w*f+1,h+rh*.55+1.7,z+d*.2,1.6,3.4,1.6,P.dark);});}}
function office(b,x,z,w,d,h){b.box(x,0,z,w,h,d,P.wall);b.box(x,h,z,w+.8,.5,d+.8,P.band);b.box(x,h+.5,z,w-.8,.04,d-.8,P.flat);
  [-1,1].forEach(function(s){var f=z+s*(d/2+.08);b.box(x,1.2,f,w*.86,h-2.8,.18,P.glass);for(var i=0;i<=Math.floor(w/5);i++)b.box(x-w*.43+i*(w*.86)/Math.floor(w/5),1.2,f+s*.1,.25,h-2.8,.08,P.white);b.box(x-w*.36,0,f+s*.06,w*.14,h,.3,P.tan);});
  [[-.25,-.2],[.05,.2],[.3,-.1]].forEach(function(u){b.box(x+w*u[0],h+.5,z+d*u[1],5,1.1,3.4,P.unit);});}
function canopy(b,x,z,w){var d=11;b.hexa([[x-w/2,5.2,z-d/2],[x+w/2,5.2,z-d/2],[x+w/2,5.5,z+d/2],[x-w/2,5.5,z+d/2],[x-w/2,5.5,z-d/2],[x+w/2,5.5,z-d/2],[x+w/2,5.8,z+d/2],[x-w/2,5.8,z+d/2]],'#e7dcc4');
  for(var i=-1;i<=1;i++)b.box(x+i*w*.36,0,z,.6,5.3,.6,P.dark);b.box(x,4.9,z,w*.9,.4,.5,P.dark);}
function house(b,x,z,w,d,ry,wall,roof){var m=place(x,0,z,ry),h=3.6,rh=2.2,o=new Batch();o.box(0,0,0,w,h,d,wall);
  o.hexa([[-w/2-.5,h,-d/2-.5],[w/2+.5,h,-d/2-.5],[w/2+.5,h,d/2+.5],[-w/2-.5,h,d/2+.5],[-w/2-.5,h+rh,0],[w/2+.5,h+rh,0],[w/2+.5,h+rh,0],[-w/2-.5,h+rh,0]],roof);b.stamp(o,m);}
function lumpy(geo,amt,r){var g=geo.index?geo.toNonIndexed():geo.clone(),a=g.attributes.position,map={};for(var i=0;i<a.count;i++){var k=[a.getX(i).toFixed(3),a.getY(i).toFixed(3),a.getZ(i).toFixed(3)].join();
    var o=map[k]||(map[k]=[(r()-.5)*amt,(r()-.5)*amt,(r()-.5)*amt]);a.setXYZ(i,a.getX(i)+o[0],a.getY(i)+o[1],a.getZ(i)+o[2]);}return g;}

function build(){
  var r=seeded(1916),scene=new T.Scene(),world={scene:scene,dyn:[]};
  scene.fog=new T.Fog(P.haze,850,3400);
  /* ---- sky ---- */
  var dome=new T.SphereGeometry(5200,32,16),cA=[],da=dome.attributes.position,zen=C('#5da7e0'),hor=C(P.haze),tc=new T.Color();
  for(var i=0;i<da.count;i++){tc.copy(hor).lerp(zen,smooth(da.getY(i)/2600));cA.push(tc.r,tc.g,tc.b);}dome.setAttribute('color',new T.Float32BufferAttribute(cA,3));
  var sky=new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));sky.renderOrder=-20;scene.add(sky);world.sky=sky;
  /* ---- light: the sun sits north-west, so the faces the cameras see are lit ---- */
  var hemi=new T.HemisphereLight('#f4f9ff','#9dbb78',1.75);scene.add(hemi);
  var sun=new T.DirectionalLight('#fff4e0',2.05);world.sunL=sun;world.hemi=hemi;world.dome=dome;sun.position.set(-330,460,-280).add(new T.Vector3(70,0,60));sun.target.position.set(70,0,60);scene.add(sun,sun.target);
  sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);var sc=sun.shadow.camera;sc.left=-760;sc.right=760;sc.top=620;sc.bottom=-620;sc.near=60;sc.far=1500;sun.shadow.bias=-.0006;sun.shadow.normalBias=.7;
  var SX=330/460,SZ=280/460;   /* ground offset of a shadow per metre of height */

  /* ---- ground plan ---- */
  var F=new Flats();
  F.disc(0,0,5200,P.grass,48);
  for(var a=0;a<46;a++){var fx=-1400+r()*2800,fz=300+r()*900;if(Math.abs(fx)<700&&fz<640)continue;var fw=70+r()*120,fd=50+r()*90;F.rect(fx,fz,fx+fw,fz+fd,[P.field,P.grass2,P.grass3][a%3]);}
  for(a=0;a<30;a++){var gx=-1300+r()*2600,gz=-1000+r()*760;F.rect(gx,gz,gx+90+r()*140,gz+60+r()*110,a%2?P.grass2:P.grass3);}
  /* runways: McGhee Tyson (KTYS) has two parallel NE-SW runways; kept axis-aligned here so the shots still frame.
     NW 05L/23R is the longer (~10,000 ft); SE 05R/23L (~9,000 ft) sits toward the Smokies, thresholds offset NE. */
  var RZ=-145, RZ2=-250;
  function runway(c,L,xoff){function X(v){return xoff+v;}
    F.rect(X(-L),c-22,X(L),c+22,P.rwy);
    F.strip(X(-(L-10)),c-20.5,X(L-10),c-20.5,.9,P.white);F.strip(X(-(L-10)),c+20.5,X(L-10),c+20.5,.9,P.white);
    F.dash(X(-(L-85)),c,X(L-85),c,.9,24,18,P.white);
    [-1,1].forEach(function(s){for(var k=-5;k<=5;k++){if(!k)continue;var kz=c+k*3.4;F.strip(X(s*(L-10)),kz,X(s*(L-43)),kz,1.7,P.white);}
      [[L-120,3],[L-190,2],[L-260,1]].forEach(function(t){for(var n=0;n<t[1];n++)[-1,1].forEach(function(q){var nz=c+q*(8+n*2.2);F.strip(X(s*t[0]),nz,X(s*(t[0]-22)),nz,1.4,P.white);});});});}
  runway(RZ,600,0);      // 05L/23R, NW, longer
  runway(RZ2,540,70);    // 05R/23L, SE, offset NE
  /* taxiway and connectors */
  var TZ=-82,taxi=[[-500,RZ],[-500,TZ],[500,TZ],[500,RZ]];F.path(taxi,15,P.road);F.path([[-190,RZ],[-190,TZ]],15,P.road);F.path([[190,RZ],[190,TZ]],15,P.road);F.path([[-215,TZ],[-215,-20]],15,P.road);F.path([[215,TZ],[215,-20]],15,P.road);F.path([[405,TZ],[405,-20]],15,P.road);
  F.strip(-500,TZ,500,TZ,.45,P.yellow);[[-500,RZ+22,-500,TZ],[500,RZ+22,500,TZ],[-190,RZ+22,-190,TZ],[190,RZ+22,190,TZ],[-215,TZ,-215,-16],[215,TZ,215,-16],[405,TZ,405,-16]].forEach(function(s){F.strip(s[0],s[1],s[2],s[3],.45,P.yellow);});
  /* taxiways linking the two parallel runways */
  [-400,-120,160,440].forEach(function(cx){F.path([[cx,RZ2+22],[cx,RZ-22]],15,P.road);F.strip(cx,RZ2+22,cx,RZ-22,.45,P.yellow);});
  /* ramps */
  F.rrect(-308,-28,308,64,8,P.curb);F.rrect(-306,-26,306,62,7,P.apron);F.rrect(345,-28,735,44,8,P.curb);F.rrect(347,-26,733,42,7,P.apron);
  F.strip(-290,18,290,18,.45,P.yellow);F.strip(365,12,715,12,.45,P.yellow);
  /* roads */
  var RDZ=262;F.rect(-5200,RDZ-11,5200,RDZ+11,P.curb);F.rect(-5200,RDZ-10,5200,RDZ+10,P.road);F.strip(-5200,RDZ-8.8,5200,RDZ-8.8,.3,P.white);F.strip(-5200,RDZ+8.8,5200,RDZ+8.8,.3,P.white);F.strip(-5200,RDZ-.25,5200,RDZ-.25,.22,P.yellow);F.strip(-5200,RDZ+.25,5200,RDZ+.25,.22,P.yellow);
  F.path([[-325,RDZ],[-325,150],[325,150],[325,RDZ]],11,P.road);F.path([[540,RDZ],[540,186]],13,P.road);F.path([[430,186],[650,186],[650,118],[430,118],[430,186]],11,P.road);
  /* lots */
  F.rrect(-292,172,-30,238,5,P.curb);F.rrect(-290,174,-32,236,4,P.road);F.path([[-160,150],[-160,174]],9,P.road);
  F.rrect(30,172,292,238,5,P.curb);F.rrect(32,174,290,236,4,P.road);F.path([[160,150],[160,174]],9,P.road);
  for(var lx=-282;lx<=-40;lx+=9){F.strip(lx,176,lx,190,.28,P.white);F.strip(lx,220,lx,234,.28,P.white);}for(lx=40;lx<=282;lx+=9){F.strip(lx,176,lx,190,.28,P.white);F.strip(lx,220,lx,234,.28,P.white);}
  F.rrect(-262,200,-60,210,5,P.curb);F.rrect(-261,201,-61,209,4,P.grass3);F.rrect(60,200,262,210,5,P.curb);F.rrect(61,201,261,209,4,P.grass3);
  /* walks along the back of the hangars */
  F.rect(-300,134,300,141,P.curb);
  /* town streets */
  for(var sx=-720;sx<=720;sx+=180)F.strip(sx,RDZ+10,sx,690,7,P.road);for(var sz=390;sz<=690;sz+=150)F.strip(-720,sz,720,sz,7,P.road);
  var fm=new T.MeshLambertMaterial({vertexColors:true,depthWrite:false,depthTest:false});var fl=new T.Mesh(F.b.geometry(),fm);fl.renderOrder=-10;fl.receiveShadow=true;fl.frustumCulled=false;scene.add(fl);

  var LT=[];
  /* ---- buildings and things that stand still ---- */
  var B=new Batch();
  hangar(B,-246,99,84,62,12,{vents:true});hangar(B,-146,99,84,62,12);hangar(B,-46,99,84,62,13.5,{vents:true});hangar(B,54,99,84,62,12);
  office(B,160,98,92,50,10);office(B,258,98,76,50,13);
  /* the terminal: a long glass hall under an arched roof */
  var TX=540,TW=196,TD=46,TH=9,TZ2=82;B.box(TX,0,TZ2,TW,TH,TD,P.glass);for(var mu=0;mu<=28;mu++){[-1,1].forEach(function(s){B.box(TX-TW/2+mu*TW/28,0,TZ2+s*(TD/2+.1),.4,TH,.2,P.white);});}
  var aN=12,rw=TD/2+3,rh=11;for(var ak=0;ak<aN;ak++){var a0=ak/aN*Math.PI,a1=(ak+1)/aN*Math.PI,z0=TZ2-rw*Math.cos(a0),y0=TH+rh*Math.sin(a0),z1=TZ2-rw*Math.cos(a1),y1=TH+rh*Math.sin(a1),xL=TX-TW/2-3,xR=TX+TW/2+3,ref=[TX,TH-4,TZ2];
    B.quad([xL,y0,z0],[xR,y0,z0],[xR,y1,z1],[xL,y1,z1],ref,ak%2?P.white:'#e3e6e0');[xL,xR].forEach(function(xe){B.tri([xe,TH,TZ2],[xe,y0,z0],[xe,y1,z1],[TX,TH,TZ2],P.glass);});}
  B.box(TX,0,TZ2-TD/2-7,TW*.7,.5,1,P.curb);
  /* control tower */
  var CTX=318,CTZ=-52,cyl=function(rt,rb,h,y,col,n){B.geo(new T.CylinderGeometry(rt,rb,h,n||8),place(CTX,y+h/2,CTZ),col);};
  cyl(4.4,6,40,0,P.wall);cyl(7,4.4,3,40,P.band);cyl(8.6,6.6,5,43,P.glassD);cyl(9.2,9.2,.8,48,P.white);cyl(4,8.8,1.8,48.8,P.band);B.box(CTX,50.6,CTZ,.4,5,.4,P.dark);B.box(CTX-14,0,CTZ+10,20,5,14,P.wall);B.box(CTX-14,5,CTZ+10,20.6,.5,14.6,P.band);
  /* fuel farm */
  [[-352,28],[-352,44],[-372,36]].forEach(function(o){B.geo(new T.CylinderGeometry(6.5,6.5,9,10),place(o[0],4.5,o[1]),P.white);B.geo(new T.CylinderGeometry(1,6.5,1.4,10),place(o[0],9.7,o[1]),P.unit);});
  canopy(B,-180,226,70);canopy(B,-100,226,70);canopy(B,170,226,120);
  /* a small mixed fleet, parked the way people really leave aeroplanes: uneven gaps, each at its own angle.
     2026-11-30: the taxi loop runs down the middle of the ramp (z 22) and every parked plane sits clear of it */
  var HUB={sr10:[2.66,1.28,0],sr22:[2.93,1.28,0]},FLEET={sr10:{make:sr10Body,p:propeller(HUB.sr10,.95),hub:HUB.sr10,r:.95},sr22:{make:sr22Body,p:propeller(HUB.sr22,1),hub:HUB.sr22,r:1},sf50:{make:sf50Body}},PAINTED={};
  function painted(k,l){var id=k+l;return PAINTED[id]||(PAINTED[id]=FLEET[k].make(LIV[l]));}
  var AC=new Batch(),PS=1.95;
  function parkPlane(k,l,x,z,ry,turn){var f=FLEET[k],m=place(x,0,z,ry,PS);AC.stamp(painted(k,l),m);if(f.p){var h=f.hub;AC.stamp(f.p,m.clone().multiply(new T.Matrix4().makeTranslation(h[0],h[1],h[2])).multiply(new T.Matrix4().makeRotationX(turn)).multiply(new T.Matrix4().makeTranslation(-h[0],-h[1],-h[2])));}}
  /* every SR10 wears the white Trac10 scheme; the SR22s and SF50s carry the colour */
  [['sr22','red',62,-6,1.81,.4],['sr22','graphite',118,50,1.15,1.7],['sf50','blue',-30,52,2.07,0],['sr22','teal',-98,-9,1.37,.9],['sr10','trac10',-172,47,1.69,2.2],['sr22','gold',178,-13,2.17,1.1],['sr22','green',500,-10,1.22,.3],['sr22','orange',598,14,1.97,.6],['sr22','blue',-252,-12,1.5,1.3],['sr22','graphite',-470,-112,2.36,.8]].forEach(function(o){parkPlane(o[0],o[1],o[2],o[3],o[4],o[5]);});
  /* parked cars */
  var carB=CARS.map(carBody);function parkRow(x0,x1,z,ry){for(var q=x0;q<=x1;q+=9){if(r()<.34)continue;B.stamp(carB[Math.floor(r()*carB.length)],place(q+4.5,0,z,ry,.82));}}
  parkRow(-282,-52,183,Math.PI/2);parkRow(-282,-52,227,-Math.PI/2);parkRow(40,272,183,Math.PI/2);parkRow(40,272,227,-Math.PI/2);
  /* town */
  var WC=['#e8dcc4','#cfdde6','#e8cfc8','#dfe3c8','#f0ece0'],RC=['#5a6b7a','#a45a44','#6a7f62','#4f5a68'];
  for(var hx=-700;hx<700;hx+=30){for(var hz=RDZ+36;hz<680;hz+=30){if(((hx+720)%180)<16||((hx+720)%180)>164)continue;if(r()<.32)continue;if(((hz-390)%150+150)%150<18)continue;LT.push([hx+4,3.2,hz+4]);house(B,hx+r()*8,hz+r()*8,8+r()*5,7+r()*3,Math.floor(r()*4)*Math.PI/2,WC[Math.floor(r()*5)],RC[Math.floor(r()*4)]);}}
  /* windsock pole */
  B.box(-40,0,-112,.28,8,.28,P.dark);
  /* mountains: the Smokies, a low-poly ring that rises to the north */
  var M=new Batch(),cx=0,cz=-180,NA=132,NR=15;function ridge(a,rad){var e=smooth((rad-1120)/1300),n=Math.abs(Math.sin(a*5+1.3+rad*.0012))*.5+Math.abs(Math.sin(a*11+.7-rad*.002))*.3+Math.abs(Math.sin(a*23+2.1+rad*.003))*.2,nb=.46+.54*Math.max(0,-Math.cos(a-Math.PI/2)*-1);return e*nb*(50+290*Math.pow(n,1.5));}
  function mp(i,j){var a=i/NA*Math.PI*2,rad=1120+j/NR*2400+(j?(Math.sin(i*2.7+j*1.9)*38):0);return [cx+rad*Math.cos(a),ridge(a,rad),cz+rad*Math.sin(a)];}
  for(var mi=0;mi<NA;mi++)for(var mj=0;mj<NR;mj++){var q0=mp(mi,mj),q1=mp(mi+1,mj),q2=mp(mi+1,mj+1),q3=mp(mi,mj+1),rf=[cx,-3000,cz];[[q0,q1,q2],[q0,q2,q3]].forEach(function(t,k){var h=(t[0][1]+t[1][1]+t[2][1])/3,col=h<70?(k?'#6da364':'#639a60'):h<130?(k?'#528a6e':'#4c8370'):h<215?(k?'#5a8488':'#527c84'):(k?'#7c96a6':'#748ea0');M.tri(t[0],t[1],t[2],rf,col);});}
  var mat=new T.MeshLambertMaterial({vertexColors:true});
  var sm=new T.Mesh(B.geometry(),mat);sm.castShadow=true;sm.receiveShadow=true;scene.add(sm);scene.add(new T.Mesh(M.geometry(),mat));
  var acMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),acM=new T.Mesh(AC.geometry(),acMat);acM.castShadow=true;acM.receiveShadow=true;scene.add(acM);

  /* ---- trees (their own mesh, so the wind can move them) ---- */
  var Tr=new Batch(),uT={value:0};
  var cones=[new T.ConeGeometry(1,1,7),new T.ConeGeometry(1,1,6)],ico=new T.IcosahedronGeometry(1,1),shr=new T.IcosahedronGeometry(1,0),tr=new T.CylinderGeometry(.5,.7,1,6);
  function pine(x,z,s,col){Tr.geo(tr,new T.Matrix4().compose(new T.Vector3(x,s*.2,z),new T.Quaternion(),new T.Vector3(s*.16,s*.42,s*.16)),P.trunk);[[.36,.72,.62],[.72,.56,.47],[1.04,.46,.32]].forEach(function(t,i){var h=t[1]*s,w=t[2]*s;Tr.geo(cones[i%2],new T.Matrix4().compose(new T.Vector3(x,t[0]*s+h/2-.12*s,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),x*.3+i),new T.Vector3(w,h,w)),col);});}
  function far(x,z,s,col){Tr.geo(cones[1],new T.Matrix4().compose(new T.Vector3(x,s*.75,z),new T.Quaternion(),new T.Vector3(s*.42,s*1.5,s*.42)),col);}
  function round(x,z,s,col){Tr.geo(tr,new T.Matrix4().compose(new T.Vector3(x,s*.45,z),new T.Quaternion(),new T.Vector3(s*.2,s*.9,s*.2)),P.trunk);[[0,1.25,0,.72],[.5,1.02,.22,.52],[-.42,1.05,-.2,.5],[.05,.98,-.5,.46],[-.1,1.7,.1,.44]].forEach(function(b,i){var g=lumpy(ico,.16,seeded(i*7+Math.round(x*3)+Math.round(z)));var q=i%2?col:new T.Color(col).multiplyScalar(.9).getStyle();Tr.geo(g,new T.Matrix4().compose(new T.Vector3(x+b[0]*s,b[1]*s,z+b[2]*s),new T.Quaternion(),new T.Vector3(b[3]*s,b[3]*s,b[3]*s)),q);});}
  function shrub(x,z,s){Tr.geo(shr,new T.Matrix4().compose(new T.Vector3(x,s*.55,z),new T.Quaternion(),new T.Vector3(s,s*.75,s)),P.shrub);}
  var PN=[P.pine,P.pine,P.pine2,P.pine3],LF=[P.leaf,P.leaf2,P.leaf,P.leaf3];
  for(var ti=-300;ti<=300;ti+=31){if(Math.abs(ti-160)<10||Math.abs(ti+160)<10)continue;pine(ti+r()*8,244+r()*5,9+r()*5,PN[Math.floor(r()*4)]);}
  for(ti=-296;ti<=296;ti+=7){if(Math.abs(ti-160)>8&&Math.abs(ti+160)>8)shrub(ti,144,1);}
  [[-340,160],[-352,214],[-338,240],[340,160],[352,214],[338,236],[-16,190],[12,214],[-5,238],[720,130],[745,200],[390,226],[476,226],[590,226],[690,228]].forEach(function(o,i){round(o[0],o[1],5+r()*3.2,LF[i%4]);});
  [[-405,70],[-420,120],[-402,170],[-440,30],[-470,90],[-495,160]].forEach(function(o,i){(i%2?pine:function(x,z,s,c){round(x,z,s*.55,LF[i%4]);})(o[0],o[1],12+r()*6,PN[i%4]);});
  var FC=[P.pine,'#b8692a','#cf9330','#d98a2a'];function stand(x,z,rad,n){for(var k=0;k<n;k++){var an=r()*Math.PI*2,d=rad*Math.sqrt(r()),ax=x+d*Math.cos(an),az=z+d*Math.sin(an)*.7;if(az>-300&&Math.abs(ax)<700)continue;if(az>-60&&az<300&&Math.abs(ax)<770)continue;far(ax,az,11+r()*12,FC[Math.floor(r()*4)]);}}
  for(var fo=0;fo<46;fo++)stand(-1500+r()*3000,-300-r()*720,70+r()*130,44+Math.floor(r()*50));
  for(fo=0;fo<16;fo++)stand((fo%2?-1:1)*(820+r()*620),-180+r()*560,60+r()*90,36+Math.floor(r()*34));
  for(fo=0;fo<210;fo++){var cxx=-700+r()*1400,czz=RDZ+26+r()*410;if(((cxx+720)%180)<9||((cxx+720)%180)>171)continue;(r()<.5?round:function(x,z,s,c){pine(x,z,s*1.5,PN[Math.floor(r()*4)]);})(cxx,czz,3.6+r()*2.4,LF[Math.floor(r()*4)]);}
  var tm=new T.MeshLambertMaterial({vertexColors:true});
  tm.onBeforeCompile=function(s){s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);float kvH=max(position.y-1.5,0.);float kvW=sin(uT*.8+position.x*.05+position.z*.07)+.5*sin(uT*1.9+position.x*.13);transformed.x+=kvW*.011*kvH;transformed.z+=kvW*.006*kvH;');};
  var trees=new T.Mesh(Tr.geometry(),tm);trees.castShadow=true;trees.receiveShadow=true;scene.add(trees);world.uT=uT;

  /* ---- things that move ---- */
  var lit=new T.MeshLambertMaterial({vertexColors:true}),blobTex=(function(){var c=document.createElement('canvas');c.width=c.height=128;var x=c.getContext('2d'),g=x.createRadialGradient(64,64,6,64,64,64);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.55,'rgba(0,0,0,.7)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c);})(),
    blobG=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  function blob(sx,sz,op){var m=new T.Mesh(blobG,new T.MeshBasicMaterial({map:blobTex,transparent:true,opacity:op,depthWrite:false,fog:false}));m.scale.set(sx,1,sz);m.position.y=.04;scene.add(m);return m;}
  /* cars on the road */
  var carG=CARS.map(function(c){return carBody(c).geometry();}),traffic=[];
  for(var cn=0;cn<18;cn++){var dir=cn%2?1:-1,m=new T.Mesh(carG[cn%carG.length],lit);m.scale.setScalar(.82);m.rotation.y=dir>0?0:Math.PI;scene.add(m);traffic.push({m:m,s:blob(6.6,3.4,.28),dir:dir,z:RDZ+(dir>0?4.6:-4.6),x0:r()*2400,v:7.5+r()*2.5});}
  /* people stay on the walkway beside the hangars, never on the ramp or taxiways */
  var bodyG=new T.BoxGeometry(.56,.82,.32).translate(0,1.24,0),headG=new T.IcosahedronGeometry(.23,0).translate(0,1.92,0),legG=new T.BoxGeometry(.2,.86,.24).translate(0,-.43,0),people=[];
  var SHIRT=['#2f6fd8','#e23d2e','#f2f3f0','#f0b429','#21aebd','#3a4657'];
  function person(path,speed,phase,shirt){var g=new T.Group(),bm=new T.MeshLambertMaterial({color:shirt,flatShading:true}),hm=new T.MeshLambertMaterial({color:'#e2b48c',flatShading:true}),lm=new T.MeshLambertMaterial({color:'#2d3a48',flatShading:true});
    g.add(new T.Mesh(bodyG,bm),new T.Mesh(headG,hm));var L=new T.Mesh(legG,lm),R=new T.Mesh(legG,lm);L.position.set(0,.86,.14);R.position.set(0,.86,-.14);g.add(L,R);g.scale.setScalar(1.4);scene.add(g);people.push({g:g,L:L,R:R,c:path,v:speed,ph:phase,s:blob(1.9,1.9,.28)});}
  function ring(x,z,a,b){var q=[];for(var k=0;k<14;k++){var an=k/14*Math.PI*2;q.push(new T.Vector3(x+a*Math.cos(an),0,z+b*Math.sin(an)));}var c=new T.CatmullRomCurve3(q,true,'catmullrom',.5);c.arcLengthDivisions=120;return c;}
  [[-200,137.5,70],[-40,137.5,90],[120,137.5,80]].forEach(function(o,i){person(ring(o[0],o[1],o[2],1.4),1.15,i*.31,SHIRT[(i+2)%SHIRT.length]);person(ring(o[0]+6,o[1],o[2],1.4),1.1,i*.31+.04,SHIRT[(i+4)%SHIRT.length]);});
  /* aircraft: one taxiing, two in the pattern. They bank through turns; the nose stays close to level. */
  function flyer(k,l,curve,speed,phase,sOp){var f=FLEET[k],g=new T.Group();g.rotation.order='YZX';g.add(new T.Mesh(painted(k,l).geometry(),acMat));if(f.hub){var disc=new T.Mesh(new T.CircleGeometry(f.r,20).rotateY(Math.PI/2),new T.MeshBasicMaterial({color:'#20262c',transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false}));disc.position.fromArray(f.hub);g.add(disc);}g.scale.setScalar(PS);scene.add(g);
    var sh=new T.Mesh(world.shG||(world.shG=planeShadow().geometry()),new T.MeshBasicMaterial({color:0,transparent:true,opacity:sOp,depthWrite:false,fog:false,side:T.DoubleSide}));sh.scale.set(PS,1,PS);sh.position.y=.05;scene.add(sh);return {g:g,sh:sh,c:curve,v:speed,ph:phase,op:sOp};}
  function V(q){return q.map(function(p){return new T.Vector3(p[0],p[1],p[2]);});}
  var taxiC=new T.CatmullRomCurve3(V([[-215,0,-10],[-215,0,-62],[-150,0,TZ],[0,0,TZ],[150,0,TZ],[215,0,-62],[215,0,-10],[207,0,14],[160,0,22],[0,0,22],[-160,0,22],[-207,0,14]]),true,'catmullrom',.5);taxiC.arcLengthDivisions=500;
  var pat=new T.CatmullRomCurve3(V([[-430,5,RZ],[-120,0,RZ],[220,0,RZ],[560,50,RZ],[900,150,RZ+40],[1120,235,120],[920,275,430],[300,290,560],[-400,290,560],[-980,270,430],[-1180,215,130],[-1000,120,RZ+30],[-720,44,RZ]]),true,'catmullrom',.5);pat.arcLengthDivisions=1400;
  var flyers=[flyer('sr22','gold',taxiC,4.2,.1,.22),flyer('sr22','teal',pat,34,.05,.2),flyer('sr22','red',pat,34,.55,.2)];
  flyers.forEach(function(f){f.pts=f.c.getSpacedPoints(600);});world.flyers=flyers;
  /* windsock */
  var sock=new T.Mesh(new T.ConeGeometry(.55,4.4,6).rotateZ(Math.PI/2).translate(2.2,0,0),new T.MeshLambertMaterial({color:'#f07a20',flatShading:true}));sock.position.set(-40,7.7,-112);scene.add(sock);
  /* clouds and their soft shadows */
  var clouds=[],cg=new T.IcosahedronGeometry(1,1),cm=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,emissive:'#8fa6b8',emissiveIntensity:.42,fog:false});
  for(var cl=0;cl<9;cl++){var Cg=new T.Group();for(var pu=0;pu<5;pu++){var s=44+r()*44,pm=new T.Mesh(lumpy(cg,.24,seeded(cl*5+pu)),cm);pm.position.set((pu-2)*48+r()*20,r()*18,r()*44-22);pm.scale.set(s*1.25,s*.62,s);Cg.add(pm);}Cg.position.set(-2000+r()*4000,420+r()*170,-900+r()*1500);scene.add(Cg);clouds.push({g:Cg,x:Cg.position.x,v:3.6+r()*2.2,s:blob(420,270,.11)});}
  var tangent=new T.Vector3(),tan2=new T.Vector3(),pos=new T.Vector3();
  world.update=function(t){uT.value=t;var WR=2600;
    traffic.forEach(function(c){var x=((c.x0+c.dir*c.v*t)%WR+WR)%WR-WR/2;c.m.position.set(x,0,c.z);c.s.position.set(x+1,.04,c.z+.9);});
    people.forEach(function(p){var L=p.c.getLength(),u=((t*p.v/L)+p.ph)%1;p.c.getPointAt(u,pos);p.c.getTangentAt(u,tangent);p.g.position.copy(pos);p.g.rotation.y=Math.atan2(-tangent.z,tangent.x);var sw=Math.sin(t*p.v*4.6+p.ph*40)*.5;p.L.rotation.z=sw;p.R.rotation.z=-sw;p.s.position.set(pos.x+.5,.04,pos.z+.4);});
    flyers.forEach(function(f){var L=f.c.getLength(),u=((t*f.v/L)+f.ph)%1,d=.004;f.c.getPointAt(u,pos);f.c.getTangentAt(u,tangent);f.c.getTangentAt((u+d)%1,tan2);
      var yaw=Math.atan2(-tangent.z,tangent.x),yaw2=Math.atan2(-tan2.z,tan2.x),dy=Math.atan2(Math.sin(yaw2-yaw),Math.cos(yaw2-yaw)),bank=pos.y>8?clamp(-dy*5.5,-.42,.42):0,pitch=clamp(Math.asin(clamp(tangent.y,-1,1)),-.07,.09);
      f.g.position.copy(pos);f.g.rotation.set(bank,yaw,pitch);f.sh.position.set(pos.x+pos.y*SX,.05,pos.z+pos.y*SZ);f.sh.rotation.y=yaw;f.sh.material.opacity=f.op*(1-smooth(pos.y/300)*.75);});
    var w=Math.sin(t*.35)*.22+Math.sin(t*.9)*.08;sock.rotation.y=-.5+w;sock.rotation.z=-.1+Math.sin(t*1.7)*.05;
    clouds.forEach(function(c){var x=((c.x+2200+c.v*t)%4400+4400)%4400-2200;c.g.position.x=x;c.s.position.set(x+c.g.position.y*SX,.03,c.g.position.z+c.g.position.y*SZ);});if(world.lightsAt)world.lightsAt(t);};
  world.cm=cm;
  /* ---- night: stars on the sky dome, and lights on the buildings, runway and streets ---- */
  var glow=(function(){var c=document.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.8)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
  function pts(list,col,size,att){var g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([].concat.apply([],list),3));
    var m=new T.PointsMaterial({color:col,size:size,sizeAttenuation:!!att,map:glow,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false});var p=new T.Points(g,m);p.frustumCulled=false;return p;}
  var star=[];for(var sn=0;sn<700;sn++){var sa=r()*Math.PI*2,se=.08+Math.pow(r(),.7)*1.45;star.push([4800*Math.cos(se)*Math.cos(sa),4800*Math.sin(se),4800*Math.cos(se)*Math.sin(sa)]);}
  var stars=pts(star,'#dfe8ff',2.2,false);stars.material.depthTest=false;stars.renderOrder=-19;sky.add(stars);
  for(var lx2=-288;lx2<=300;lx2+=12)LT.push([lx2,9,67.5]);
  for(lx2=450;lx2<=630;lx2+=8){LT.push([lx2,3,58.6]);LT.push([lx2,7,58.6]);}
  for(var ta=0;ta<10;ta++)LT.push([318+8.4*Math.cos(ta/10*Math.PI*2),45.5,-52+8.4*Math.sin(ta/10*Math.PI*2)]);
  for(lx2=-2000;lx2<=2000;lx2+=45){LT.push([lx2,7,RDZ-12]);}
  [[-180,226],[-100,226],[170,226]].forEach(function(o){for(var k=-3;k<=3;k++)LT.push([o[0]+k*9,4.6,o[1]]);});
  var rw=[],tw=[];for(var rx=-530;rx<=530;rx+=53){rw.push([rx,.6,RZ-23],[rx,.6,RZ+23]);}
  for(rx=-500;rx<=500;rx+=42){tw.push([rx,.5,TZ-8.5],[rx,.5,TZ+8.5]);}
  var nightL=[pts(LT,'#ffc77a',4.2,false),pts(rw,'#fff6dc',3.4,false),pts(tw,'#4f8dff',3,false)];nightL.forEach(function(p){scene.add(p);});
  /* the runway at night, after the approach photo: white centerline, green threshold, red far end, a lead-in light line from the west with a running flasher, red obstruction lights */
  var cl2=[],thr=[],rend=[],apl=[],obs=[];for(rx=-525;rx<=525;rx+=15)cl2.push([rx,.5,RZ]);
  for(var tz=-21;tz<=21;tz+=3.5){thr.push([-542,.6,RZ+tz]);rend.push([542,.6,RZ+tz]);}
  for(rx=-575;rx>=-875;rx-=20){apl.push([rx,1.2,RZ]);if(rx%100===-75)for(tz=-15;tz<=15;tz+=3.75)if(tz)apl.push([rx,1.2,RZ+tz]);}
  obs.push([CTX,53,CTZ],[-246,30,95],[258,30,95],[-470,18,-170],[600,18,-170]);
  nightL.push(pts(cl2,'#ffffff',2.4,false),pts(thr,'#4dff7a',3.6,false),pts(rend,'#ff3b30',3.6,false),pts(apl,'#fff2d0',3.2,false),pts(obs,'#ff2a20',4.4,false));
  /* a glow of towns along the horizon, outside the airfield */
  var town2=[];for(var tn=0;tn<1600;tn++){var ta2=r()*Math.PI*2,tr=900+Math.pow(r(),.6)*1500,cx=Math.cos(ta2),cz=Math.sin(ta2);if(Math.abs(Math.sin(ta2*3+1.3))<.35)continue;town2.push([tr*cx,1.5,tr*cz]);}
  nightL.push(pts(town2,'#ffb868',1.8,false));
  nightL.forEach(function(p){if(!p.parent)scene.add(p);});
  var rabbit=pts([[-875,1.4,RZ]],'#ffffff',9,false);scene.add(rabbit);
  /* lights on the aircraft that move: red port tip, green starboard tip, white strobes at both tips, a red beacon on top */
  /* the hero: one plane a shot can call up, starting the moment the screen opens (screen 56 on final, screen 60 taxiing) */
  var hero=flyer('sr22','blue',taxiC,0,0,.22);hero.g.visible=hero.sh.visible=false;hero.big=1;world.hero=hero;
  flyers.concat([hero]).forEach(function(f){var m=f.g.children[0];m.geometry.computeBoundingBox();var b=m.geometry.boundingBox,zt=Math.max(-b.min.z,b.max.z)*.97,xw=(b.min.x+b.max.x)/2,yw=b.min.y+(b.max.y-b.min.y)*.28;
    /* the real wingtips: average the vertices within a hair of each end of the span */
    var pa=m.geometry.attributes.position,tl=[0,0,0,0],tr=[0,0,0,0];for(var vi=0;vi<pa.count;vi++){var vz=pa.getZ(vi),T4=vz<b.min.z+.06?tl:vz>b.max.z-.06?tr:null;if(T4){T4[0]+=pa.getX(vi);T4[1]+=pa.getY(vi);T4[2]+=vz;T4[3]++;}}
    var LT2=[tl[0]/tl[3],tl[1]/tl[3],tl[2]/tl[3]],RT2=[tr[0]/tr[3],tr[1]/tr[3],tr[2]/tr[3]];
    f.nav=[pts([LT2],'#ff2a20',5,false),pts([RT2],'#2aff6a',5,false)];f.strobe=pts([[LT2[0]-.05,LT2[1],LT2[2]],[RT2[0]-.05,RT2[1],RT2[2]]],'#ffffff',11,false);f.beacon=pts([[b.min.x+(b.max.x-b.min.x)*.06,b.max.y*.99,0]],'#ff3020',6,false);   /* on top of the fin */
    if(f.big){f.nav.forEach(function(q){q.material.size=9;});f.strobe.material.size=20;f.beacon.material.size=10;f.land=pts([[b.max.x*.98,yw,0]],'#fffbe8',16,false);f.land.material.depthTest=false;f.g.add(f.land);}
    f.nav.concat([f.strobe,f.beacon]).forEach(function(q){q.material.depthTest=false;f.g.add(q);});});
  world.lightsAt=function(t){var n=smooth(((world.night||0)-.1)/.5);
    var c=(t*2.2)%1,ax=-875+c*300;rabbit.geometry.attributes.position.setX(0,ax);rabbit.geometry.attributes.position.needsUpdate=true;rabbit.material.opacity=n*(c<.97?1:0);
    flyers.concat([hero]).forEach(function(f,i){var ph=(t+i*.37)%1.2,st=(ph<.06||(ph>.16&&ph<.22))?1:0,bc=.5+.5*Math.cos((t+i*.21)*Math.PI*2);f.nav.forEach(function(q){q.material.opacity=n;});f.strobe.material.opacity=n*st;f.beacon.material.opacity=n*Math.pow(bc,6);if(f.land)f.land.material.opacity=Math.max(n,.35);});};
  /* apron flood pools: a soft warm ground glow in front of the hangars and terminal */
  var pool=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glow,color:'#ffcf8a',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  var pools=[];[[-246,40],[-146,40],[-46,40],[54,40],[160,40],[258,40],[480,20],[580,20]].forEach(function(o){var m=pool.clone();m.material=pool.material;m.position.set(o[0],.08,o[1]);m.scale.set(95,1,70);scene.add(m);pools.push(m);});
  /* ---- time of day: hour -> sky, sun, fog, clouds and lights. Rows: hour, zenith, horizon, sun colour, sun strength,
     hemisphere sky, hemisphere ground, hemisphere strength, fog, night (0 day .. 1 full night) ---- */
  var KEY=[[4,'#08122a','#1a2848','#8aa0d8',.35,'#40507a','#1a2230',.55,'#141e36',1],
    [6,'#4c7aa5','#9a8478','#ffd88f',1.55,'#c0c4d4','#5a6a30',1.15,'#a89a8e',.1],   /* Yoshi 2026-11-23 reference: deep blue top, mauve-grey horizon, gold glow at the sun, light haze */
    [8,'#5a9ad8','#e0e8ee','#fff0d8',1.8,'#eef4ff','#9dbb78',1.55,'#dce8ee',0],
    [13,'#5da7e0','#d5e7f0','#fff4e0',2.05,'#f4f9ff','#9dbb78',1.75,'#d5e7f0',0],
    [17.5,'#5a9ad8','#ece0c8','#ffe0b0',1.9,'#f4f0e8','#9dbb78',1.6,'#e6dcc8',0],
    [19.6,'#3a5a9a','#ff9a5a','#ff8a40',1.5,'#e0c0b0','#7a8a5a',1.2,'#e8a880',.08],
    [20.5,'#1c2c5a','#a85a5a','#c86a50',.6,'#7080a8','#3a4a40',.8,'#5a5070',.6],
    [21.5,'#08122a','#1a2848','#8aa0d8',.35,'#40507a','#1a2230',.55,'#141e36',1],[24,'#08122a','#1a2848','#8aa0d8',.35,'#40507a','#1a2230',.55,'#141e36',1]];
  var TWN=new T.Color('#b0704a'),cA2=new T.Color(),cB2=new T.Color(),SUN=new T.Vector3(),TG=new T.Vector3(70,0,60);
  function mix(a,b,t){return cA2.set(a).lerp(cB2.set(b),t).clone();}
  world.sunDir=SUN;
  world.setHour=function(h){h=clamp(h,4,24);var i=0;while(i<KEY.length-2&&KEY[i+1][0]<=h)i++;var A=KEY[i],Bk=KEY[i+1],t=clamp((h-A[0])/(Bk[0]-A[0]),0,1);
    var zen=mix(A[1],Bk[1],t),hor=mix(A[2],Bk[2],t),sc=mix(A[3],Bk[3],t),si=A[4]+(Bk[4]-A[4])*t,hs=mix(A[5],Bk[5],t),hg=mix(A[6],Bk[6],t),hi=A[7]+(Bk[7]-A[7])*t,fg=mix(A[8],Bk[8],t),nt=A[9]+(Bk[9]-A[9])*t;
    /* the sun rises in the east (+X), climbs to the north side the cameras were built for, and sets in the west; after dusk the moon lights from the north-west */
    var u=clamp((h-6)/14.6,0,1),day=h>=5.6&&h<=20.8;
    if(day)SUN.set(Math.cos(Math.PI*u),.11+.87*Math.sin(Math.PI*u),-.55*Math.sin(Math.PI*u)-.12-.5*Math.pow(1-u,3)).normalize();else SUN.set(-.45,.62,-.5).normalize();
    sun.color.copy(sc);sun.intensity=si;sun.position.copy(TG).addScaledVector(SUN,600);sun.target.position.copy(TG);sun.target.updateMatrixWorld();
    hemi.color.copy(hs);hemi.groundColor.copy(hg);hemi.intensity=hi;scene.fog.color.copy(fg);
    /* the dome: horizon to zenith, warmed toward a low sun */
    var low=day?1-smooth(SUN.y/.45):0,sx=SUN.x,sz=SUN.z,sl=Math.hypot(sx,sz)||1,col=[],v=new T.Color();
    for(var k=0;k<da.count;k++){var y=da.getY(k),x=da.getX(k),z=da.getZ(k),l=Math.hypot(x,z)||1;v.copy(hor).lerp(zen,smooth(y/2600));
      var d=Math.max(0,(x*sx+z*sz)/(l*sl)),g=Math.pow(d,2.5)*(1-smooth(y/2400))*low;v.lerp(sc,Math.min(1,g*.95));if(nt>0)v.lerp(TWN,nt*.38*(1-smooth(y/650)));col.push(v.r,v.g,v.b);}
    dome.attributes.color.array.set(col);dome.attributes.color.needsUpdate=true;
    cm.color.set('#ffffff').lerp(C('#4a5878'),nt);cm.emissive.copy(hor).lerp(C('#8fa6b8'),1-low).multiplyScalar(1-nt*.85);
    stars.material.opacity=smooth((nt-.3)/.7)*.95;nightL.forEach(function(p){p.material.opacity=smooth((nt-.05)/.6);});pools.forEach(function(p){p.material.opacity=smooth((nt-.2)/.8)*.32;});
    world.night=nt;world.sunColor=sc;world.low=low;world.isDay=day;};
  /* the name on the terminal, drawn once the course font is ready */
  var sc2=document.createElement('canvas');sc2.width=1024;sc2.height=128;var st=new T.CanvasTexture(sc2);st.colorSpace=T.SRGBColorSpace;st.anisotropy=4;
  var sign=new T.Mesh(new T.PlaneGeometry(46,5.75),new T.MeshBasicMaterial({map:st,transparent:true,fog:true}));sign.rotation.y=Math.PI;sign.position.set(TX,TH+13.6,TZ2-14.5);scene.add(sign);
  var post=new Batch();[-20,0,20].forEach(function(o){post.box(TX+o,TH+6,TZ2-14,.5,5,.5,P.dark);});scene.add(new T.Mesh(post.geometry(),mat));
  function drawSign(){var x=sc2.getContext('2d');x.clearRect(0,0,1024,128);x.fillStyle='#24384c';x.font='500 104px "Cirrus Condensed","Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CIRRUS FIELD',512,70);st.needsUpdate=true;}
  drawSign();if(document.fonts&&document.fonts.load)document.fonts.load('500 104px "Cirrus Condensed"').then(drawSign,function(){});
  return world;}

/* ---- the shots: slow cinematic moves. The camera slides along a long straight track while its aim follows at a fraction of the pace, so the view glides past the subject. k stretches the track, p eases in and out, r lifts with the push ---- */
var SHOTS=[
 {id:'ramp',label:'Aircraft parked on the ramp in front of the hangars',a:[50,3.6,-30],b:[74,3.8,-30],la:[58,3,-6],lb:[66,3,-6],fov:38,k:1,p:2.5,r:.5},
 {id:'campus',label:'Hangars and parking at the airport, seen from above',a:[-330,84,-46],b:[-262,88,-38],la:[-84,0,128],lb:[-22,0,132],fov:30,k:3,p:36,r:12,hero:[[[-190,0,22],[300,0,22]],6,90]},
 {id:'runway',label:'The runway running toward the mountains',a:[-430,13,-100],b:[-366,14,-98],la:[240,34,-226],lb:[300,34,-230],fov:36,k:2.5,p:30,r:3},
 {id:'road',label:'Cars on the road beside the airport',a:[-120,13,300],b:[-48,14,300],la:[-34,4,212],lb:[38,4,212],fov:36,k:.9,p:5,r:1.5},
 {id:'terminal',label:'The terminal and its ramp',a:[352,27,-74],b:[414,29,-70],la:[560,8,62],lb:[604,8,62],fov:36,k:2,p:18,r:6},
 {id:'ridge',label:'The whole airfield with the Smoky Mountains beyond',a:[-470,175,430],b:[-352,178,430],la:[70,48,-700],lb:[170,48,-700],fov:38,k:2.4,p:60,r:18},
 {id:'lot',label:'People and cars around the parking canopies',a:[-262,30,284],b:[-200,31,284],la:[-154,3,176],lb:[-92,3,176],fov:32,k:1.2,p:7,r:3},
 {id:'town',label:'The town with the airport behind it',a:[-120,92,690],b:[-30,95,690],la:[70,6,180],lb:[140,6,180],fov:36,k:2,p:40,r:14},
 {id:'wing',label:'Close on a parked SR22: the wing, the pitot and the cockpit',a:[44,2.2,-24],b:[49,2.4,-26],la:[60,2.4,-8],lb:[63,2.4,-9],fov:34,k:1,p:2,r:.3},
 {id:'hangar',label:'SR22s on the ramp in front of the hangar doors',a:[-150,7,-14],b:[-118,7.5,-12],la:[-140,7,90],lb:[-110,7,90],fov:40,k:1.2,p:8,r:1},
 {id:'tower',label:'The control tower above the ramp',a:[250,6,10],b:[276,6.5,14],la:[318,32,-52],lb:[322,32,-52],fov:38,k:1,p:6,r:1},
 {id:'final',label:'On final approach, the runway ahead',a:[-772,17,-149],b:[-764,16.5,-145],la:[-360,0,-145],lb:[-350,0,-145],fov:38,k:1,p:8,r:-1,chase:[-34,6.5,7,140],hero:[[[-900,19,-145],[-548,.6,-145],[-60,0,-145]],22,40]},
 {id:'mtn',label:'Mountains beyond the airfield, seen from the air',a:[200,160,120],b:[300,166,120],la:[-200,180,-1700],lb:[100,180,-1700],fov:40,k:1.6,p:40,r:10},
 {id:'rwylow',label:'Along the runway, low over the touchdown zone',a:[-560,5,-128],b:[-540,5.2,-127],la:[400,4,-152],lb:[420,4,-152],fov:30,k:1,p:30,r:.6},
 {id:'fuel',label:'The fuel farm beside the ramp',a:[-322,7,-6],b:[-312,7.6,-2],la:[-362,5,36],lb:[-356,5,38],fov:38,k:1,p:5,r:.8},
 {id:'dawn',label:'Sunrise over the mountains, the airfield below',a:[-700,110,380],b:[-640,112,370],la:[400,70,-700],lb:[460,70,-700],fov:40,k:1.2,p:30,r:6},
 {id:'runup',label:'An SR22 at the run-up pad, facing the sunset',a:[-446,3.6,-101],b:[-443,3.8,-99],la:[-1200,52,-150],lb:[-1200,52,-142],fov:40,k:1,p:2,r:.2}];
var byId={};SHOTS.forEach(function(s){byId[s.id]=s;});
var PERIOD=150;   /* seconds for one full glide out and back */

/* ---- one renderer for the whole course ---- */
var W=null,R=null,cam=null,active=null,raf=0,last=0,clock=75,pr=1,frameN=0,slow=0,ticks=0;
function ensure(){if(R)return true;
  try{R=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});}catch(e){R=null;return false;}
  R.outputColorSpace=T.SRGBColorSpace;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.shadowMap.autoUpdate=false;R.shadowMap.needsUpdate=true;
  R.domElement.setAttribute('aria-hidden','true');R.domElement.style.cssText='display:block;width:100%;height:100%';
  R.domElement.addEventListener('webglcontextlost',function(e){e.preventDefault();});R.domElement.addEventListener('webglcontextrestored',function(){R.shadowMap.needsUpdate=true;});
  pr=Math.min(window.devicePixelRatio||1,2);W=build();cam=new T.PerspectiveCamera(36,16/9,3,7000);return true;}
function sizeTo(el){var b=el.getBoundingClientRect(),w=Math.max(2,b.width),h=Math.max(2,b.height),k=Math.min(pr,1920/Math.max(w,h)),pw=Math.round(w*k),ph=Math.round(h*k),s=R.getSize(new T.Vector2());
  if(s.x!==pw||s.y!==ph)R.setSize(pw,ph,false);return w/h;}
/* where a shot's camera is and what it looks at, at time t. The track and the push run a quarter turn apart, so the camera never stops. */
function path(shot,t){var th=(t/PERIOD)*Math.PI*2,sw=Math.sin(th),co=Math.cos(th),o=[0,0,0],l=[0,0,0],fx=(shot.la[0]+shot.lb[0]-shot.a[0]-shot.b[0])/2,fz=(shot.la[2]+shot.lb[2]-shot.a[2]-shot.b[2])/2,fl=Math.hypot(fx,fz)||1;
  for(var i=0;i<3;i++){o[i]=(shot.a[i]+shot.b[i])/2+(shot.b[i]-shot.a[i])/2*shot.k*sw;l[i]=(shot.la[i]+shot.lb[i])/2+(shot.lb[i]-shot.la[i])/2*shot.k*.82*sw;}
  o[0]+=fx/fl*shot.p*co;o[2]+=fz/fl*shot.p*co;o[1]+=shot.r*co;return {p:o,l:l};}
function aim(shot,t,aspect){var q=path(shot,t);cam.position.fromArray(q.p);cam.lookAt(q.l[0],q.l[1],q.l[2]);
  /* chase: the camera rides just behind and above the hero plane, with a slow sway */
  if(shot.chase&&W.hero.g.visible){var c=shot.chase,hp=W.hero.g.position,sw=Math.sin(t*.4);cam.position.set(hp.x+c[0],hp.y+c[1]+sw*.6,hp.z+c[2]+sw*1.5);cam.lookAt(hp.x+c[3],Math.max(0,hp.y*.4),hp.z+1);}
  cam.fov=shot.fov*(aspect<1.3?1.34:aspect>2.6?.82:1);cam.aspect=aspect;cam.updateProjectionMatrix();W.sky.position.copy(cam.position);}
/* a shot's hero plane follows a straight-line route (points, speed m/s, loop seconds), timed from when the screen opened */
var HP=new T.Vector3(),HD=new T.Vector3();
/* 2026-11-30: no plane ever passes through another. A moving plane whose route comes within CLEAR metres of the hero's route
   (wingspan 22.6 m plus a margin) stays off that screen: the hero takes its place. Parked planes sit clear of every route (checked in test). */
var CLEAR=34;
function clearOf(f,R0){var m=1e9;f.pts.forEach(function(p){for(var i=0;i<R0.length-1;i++){var a=R0[i],b=R0[i+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L2=dx*dx+dy*dy+dz*dz||1,u=Math.max(0,Math.min(1,((p.x-a[0])*dx+(p.y-a[1])*dy+(p.z-a[2])*dz)/L2));
  m=Math.min(m,Math.hypot(p.x-a[0]-dx*u,p.y-a[1]-dy*u,p.z-a[2]-dz*u));}});return m>=CLEAR;}
function yieldTo(s){var k=s&&s.hero;W.flyers.forEach(function(f){var c=f.clr||(f.clr={}),ok=!k||(s.id in c?c[s.id]:(c[s.id]=clearOf(f,k[0])));f.g.visible=f.sh.visible=ok;});}
function heroAt(h,t){var H=W.hero,s=h.shot.hero;H.g.visible=H.sh.visible=!!s;yieldTo(h.shot);if(!s)return;var R0=s[0],e=((t-h.t0)%s[2]+s[2])%s[2],d=e*s[1],i=0,L;
  for(;i<R0.length-2;i++){L=Math.hypot(R0[i+1][0]-R0[i][0],R0[i+1][1]-R0[i][1],R0[i+1][2]-R0[i][2]);if(d<=L)break;d-=L;}
  L=Math.hypot(R0[i+1][0]-R0[i][0],R0[i+1][1]-R0[i][1],R0[i+1][2]-R0[i][2])||1;HP.fromArray(R0[i]).lerp(HD.fromArray(R0[i+1]),Math.min(1,d/L));HD.fromArray(R0[i+1]).sub(HD.clone().fromArray(R0[i])).normalize();
  H.g.position.copy(HP);H.g.rotation.set(0,Math.atan2(-HD.z,HD.x),HP.y>1.5?.05:0);H.sh.position.set(HP.x+HP.y*.3,.05,HP.z+HP.y*.3);H.sh.rotation.y=H.g.rotation.y;}
function draw(h,t){var as=sizeTo(h.el);W.update(t);heroAt(h,t);aim(h.shot,t,as);R.render(W.scene,cam);flare(h);frameN++;}
function loop(now){raf=0;if(!active||active.paused)return;raf=requestAnimationFrame(loop);var dt=Math.min(.1,(now-last)/1000||0);last=now;clock+=dt;
  /* quality follows the machine: a slow frame rate drops the resolution, never the motion */
  ticks++;if(dt>.036)slow++;if(ticks>=90){if(slow>45&&pr>.75)pr=Math.max(.75,pr>1?1:pr-.25);ticks=0;slow=0;}
  draw(active,clock);if(!active.shown&&!window.SR2X_LOADING){active.shown=true;wipe(R.domElement,active.fl);}}   /* held shut while the loader is up */
/* 2026-11-25, all SR2X courses (from SR1X knotsville.js): the world arrives with a 15-degree band wipe from the centre out, not a fade.
   Reduced motion shows it at once. */
var WIPE_MS=520,WIPE_R=20;
function bandPath(W,H,cx,a,r){var s15=Math.sin(15*Math.PI/180),c15=Math.cos(15*Math.PI/180),sl=H*Math.tan(15*Math.PI/180);
  r=Math.min(r,a*.5);var tA=r/Math.tan(52.5*Math.PI/180),tB=r/Math.tan(37.5*Math.PI/180);   /* 105-degree and 75-degree corners */
  var TL=[cx-a+sl/2,0],TR=[cx+a+sl/2,0],BR=[cx+a-sl/2,H],BL=[cx-a-sl/2,H],dx=-s15,dy=c15,f=function(v){return v.toFixed(1);};
  function P(q,k){return f(q[0]+dx*k)+' '+f(q[1]+dy*k);}
  return 'M'+f(TL[0]+tA)+' 0L'+f(TR[0]-tB)+' 0Q'+f(TR[0])+' 0 '+P(TR,tB)+'L'+P(BR,-tA)+'Q'+f(BR[0])+' '+H+' '+f(BR[0]-tA)+' '+H+
         'L'+f(BL[0]+tB)+' '+H+'Q'+f(BL[0])+' '+H+' '+P(BL,-tB)+'L'+P(TL,tA)+'Q'+f(TL[0])+' 0 '+f(TL[0]+tA)+' 0Z';}
function wipe(c,o){var W=c.clientWidth,H=c.clientHeight,st=c.style,os=o&&o.style;st.opacity='1';function set(k,v){st[k]=v;if(os)os[k]=v;}
  if(!W||!H||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){set('webkitMaskImage','none');set('maskImage','none');return;}
  var r=Math.min(WIPE_R,H/8),sl=H*Math.tan(15*Math.PI/180),end=W/2+sl+2*r+2,t0=performance.now();
  ['webkitMaskRepeat','maskRepeat'].forEach(function(k){set(k,'no-repeat');});['webkitMaskSize','maskSize'].forEach(function(k){set(k,W+'px '+H+'px');});['webkitMaskPosition','maskPosition'].forEach(function(k){set(k,'0 0');});
  (function step(now){var p=Math.min(1,(now-t0)/WIPE_MS),e=1-Math.pow(1-p,3),a=Math.max(.5,end*e);
    var m='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'"><path d="'+bandPath(W,H,W/2,a,r)+'"/></svg>')+'")';
    var v=p<1?m:'none';set('webkitMaskImage',v);set('maskImage',v);if(p<1)requestAnimationFrame(step);})(t0);}
function kick(){if(!raf&&active&&!active.paused){last=performance.now();raf=requestAnimationFrame(loop);}}
var hourNow=null;function hour(v){if(v==null||v===hourNow)return;hourNow=v;W.setHour(v);R.shadowMap.needsUpdate=true;}
/* lens flare: a canvas over the panel, drawn from where the sun lands on screen (sunset screen only) */
var SV=new T.Vector3();
function flare(h){var f=h.fl;if(!f)return;var b=h.el.getBoundingClientRect(),w=Math.round(b.width),ht=Math.round(b.height);if(f.width!==w||f.height!==ht){f.width=w;f.height=ht;}
  var x=f.getContext('2d');x.clearRect(0,0,w,ht);if(!W.isDay)return;SV.copy(cam.position).addScaledVector(W.sunDir,4000).project(cam);if(SV.z>1)return;
  var sx=(SV.x+1)/2*w,sy=(1-SV.y)/2*ht,cx=w/2,cy=ht/2,on=1-smooth((Math.max(Math.abs(SV.x),Math.abs(SV.y))-1)/.4),s=Math.min(w,ht),c=W.sunColor;if(on<=0)return;
  var rgb=function(a,k){return 'rgba('+Math.round(255*Math.min(1,c.r*k))+','+Math.round(255*Math.min(1,c.g*k))+','+Math.round(255*Math.min(1,c.b*k))+','+a*on+')';};
  x.globalCompositeOperation='lighter';var g=x.createRadialGradient(sx,sy,0,sx,sy,s*.55);g.addColorStop(0,rgb(.95,1.6));g.addColorStop(.06,rgb(.6,1.3));g.addColorStop(.3,rgb(.16,1));g.addColorStop(1,rgb(0,1));x.fillStyle=g;x.fillRect(0,0,w,ht);
  var R0=s*.034,dk=x.createRadialGradient(sx,sy,0,sx,sy,R0*1.3);dk.addColorStop(0,'rgba(255,255,250,'+on+')');dk.addColorStop(.6,'rgba(255,252,236,'+on+')');dk.addColorStop(.78,rgb(.9*on,1.7));dk.addColorStop(1,rgb(0,1.4));x.fillStyle=dk;x.beginPath();x.arc(sx,sy,R0*1.3,0,Math.PI*2);x.fill();   /* the sun itself: a hard bright disc */
  var st=x.createLinearGradient(sx-s*.9,0,sx+s*.9,0);st.addColorStop(0,rgb(0,1));st.addColorStop(.5,rgb(.7,1.6));st.addColorStop(1,rgb(0,1));x.fillStyle=st;x.fillRect(sx-s*.9,sy-s*.003,s*1.8,s*.006);
  [[.22,.02,.4,'#fff2c0'],[.35,.04,.3,'#ffd27a'],[.62,.075,.2,'#ff9a5a'],[.9,.022,.45,'#ffe6b0'],[1.05,.05,.22,'#b8ffcf'],[1.25,.12,.14,'#9fc7ff'],[1.55,.055,.26,'#ffb070'],[1.8,.03,.35,'#e0c8ff']].forEach(function(q){var gx=sx+(cx-sx)*q[0]*2,gy=sy+(cy-sy)*q[0]*2,r=s*q[1],gg=x.createRadialGradient(gx,gy,r*.2,gx,gy,r);var k=new T.Color(q[3]);
    gg.addColorStop(0,'rgba('+Math.round(k.r*255)+','+Math.round(k.g*255)+','+Math.round(k.b*255)+','+q[2]*on+')');gg.addColorStop(.8,'rgba('+Math.round(k.r*255)+','+Math.round(k.g*255)+','+Math.round(k.b*255)+','+q[2]*.6*on+')');gg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gg;x.beginPath();x.arc(gx,gy,r,0,Math.PI*2);x.fill();});
  x.globalCompositeOperation='source-over';}
function mount(el,opt){if(!ensure())return null;var shot=byId[opt&&opt.shot]||SHOTS[0],c=R.domElement,h={el:el,shot:shot,paused:false,shown:false,t0:clock};hour(opt&&opt.hour!=null?opt.hour:13);
  if(opt&&opt.flare){h.fl=document.createElement('canvas');h.fl.setAttribute('aria-hidden','true');h.fl.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';}
  if(active&&active!==h)active.paused=true;active=h;c.style.transition='none';c.style.opacity='0';c.style.webkitMaskImage=c.style.maskImage='none';el.append(c);if(h.fl){h.fl.style.webkitMaskImage=h.fl.style.maskImage='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg"/>')+'")';el.append(h.fl);}
  if(opt&&opt.still){if(h.fl)h.fl.style.webkitMaskImage=h.fl.style.maskImage='none';draw(h,clock);var im=new Image();im.alt='';im.className='kv-still';im.src=c.toDataURL('image/jpeg',.92);c.remove();el.insertBefore(im,h.fl||null);active=null;return {start:function(){},stop:function(){},destroy:function(){im.remove();if(h.fl)h.fl.remove();}};}
  kick();
  h.start=function(){if(active===h){h.paused=false;kick();}};h.stop=function(){h.paused=true;};
  h.destroy=function(){h.paused=true;if(active===h)active=null;if(c.parentNode===el)c.remove();if(h.fl)h.fl.remove();};return h;}
/* for the gate: a small grid of pixels from a real frame, and what the world is doing */
function sample(){if(!active)return null;draw(active,clock);var g=R.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,o=[],px=new Uint8Array(4);
  for(var y=0;y<18;y++)for(var x=0;x<32;x++){g.readPixels(Math.floor((x+.5)/32*w),Math.floor((y+.5)/18*h),1,1,g.RGBA,g.UNSIGNED_BYTE,px);o.push(px[0],px[1],px[2]);}
  return {w:w,h:h,clock:clock,frames:frameN,shot:active.shot.id,paused:active.paused,px:o,tris:R.info.render.triangles,calls:R.info.render.calls};}
/* for contact sheets: one frame of a named shot at a given size */
/* still(): one JPEG of a shot (slide-list thumbnails, Figma). t=12 sits well past the fade-in. The canvas, hour and live view go back as they were. */
var stills={};function still(id,w,h,t,hr){if(!ensure())return null;w=Math.round(w);h=Math.round(h);t=t==null?12:t;hr=hr==null?13:hr;var key=[id,w,h,t,hr].join('|');if(stills[key])return stills[key];
  var c=R.domElement,home=c.parentNode,next=c.nextSibling,op=c.style.opacity,tr=c.style.transition,was=hourNow,box=document.createElement('div');
  box.style.cssText='position:fixed;left:0;top:0;width:'+w+'px;height:'+h+'px;visibility:hidden;pointer-events:none';document.body.append(box);box.append(c);c.style.transition='none';c.style.opacity='1';
  hour(hr);draw({el:box,shot:byId[id]||SHOTS[0],t0:0},t);var u=c.toDataURL('image/jpeg',.88);
  if(home)home.insertBefore(c,next);else c.remove();box.remove();c.style.opacity=op;hour(was);if(active&&home)draw(active,clock);c.style.transition=tr;
  return stills[key]=u;}
/* ---- NATURE: the Knotsville world with NO buildings — just ground, the Smoky Mountains, forests and clouds.
   Built for the CAPS finale (2026-12-09): reuses this module's trees (round/pine/far), mountain ridge and SR22. ---- */
function natureScene(opt){opt=opt||{};
  var r=seeded(opt.seed||71),scene=new T.Scene(),world={scene:scene};
  var haze='#d7e3dd';
  scene.fog=new T.Fog(C(haze),900,5200);
  /* sunset sky dome — warm toward the sun (to the north, -z, low) */
  var SUNDIR=new T.Vector3(-0.16,0.14,-1).normalize();
  var dome=new T.SphereGeometry(5200,32,16),da=dome.attributes.position,col=[],v=new T.Color(),
      zen=C('#2d5f97'),hor=C(haze),warm=C('#ffd79a'),sl=Math.hypot(SUNDIR.x,SUNDIR.z)||1;
  for(var i=0;i<da.count;i++){var y=da.getY(i),x=da.getX(i),z=da.getZ(i),l=Math.hypot(x,z)||1;
    v.copy(hor).lerp(zen,smooth(y/2600));
    var d=Math.max(0,(x*SUNDIR.x+z*SUNDIR.z)/(l*sl)),g=Math.pow(d,2.3)*(1-smooth(y/2400));
    v.lerp(warm,Math.min(1,g*0.92));col.push(v.r,v.g,v.b);}
  dome.setAttribute('color',new T.Float32BufferAttribute(col,3));
  var sky=new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,depthTest:false,fog:false}));sky.renderOrder=-20;scene.add(sky);world.sky=sky;
  /* light */
  var hemi=new T.HemisphereLight('#ffe8cc','#5c7a44',1.55);scene.add(hemi);
  var sun=new T.DirectionalLight('#fff0d8',2.0);sun.position.copy(SUNDIR).multiplyScalar(1200);sun.target.position.set(0,0,-700);scene.add(sun,sun.target);
  world.sunDir=SUNDIR;world.sunL=sun;
  /* ground: green, with soft field patches (no runways, roads or town) */
  var Fl=new Flats();Fl.disc(0,-200,5200,P.grass,48);
  for(var a=0;a<64;a++){var fx=-1900+r()*3800,fz=-1700+r()*2700,fw=80+r()*170,fd=60+r()*130;Fl.rect(fx,fz,fx+fw,fz+fd,[P.field,P.grass2,P.grass3][a%3]);}
  var fl=new T.Mesh(Fl.b.geometry(),new T.MeshLambertMaterial({vertexColors:true}));fl.frustumCulled=false;scene.add(fl);
  /* mountains: the Smokies, a low-poly ring rising to the north (same as the airport world) */
  var M=new Batch(),cx=0,cz=-180,NA=132,NR=15;
  function ridge(a,rad){var e=smooth((rad-1120)/1300),n=Math.abs(Math.sin(a*5+1.3+rad*.0012))*.5+Math.abs(Math.sin(a*11+.7-rad*.002))*.3+Math.abs(Math.sin(a*23+2.1+rad*.003))*.2;return e*(50+290*Math.pow(n,1.5));}
  function mp(i,j){var a=i/NA*Math.PI*2,rad=1120+j/NR*2400+(j?(Math.sin(i*2.7+j*1.9)*38):0);return [cx+rad*Math.cos(a),ridge(a,rad),cz+rad*Math.sin(a)];}
  for(var mi=0;mi<NA;mi++)for(var mj=0;mj<NR;mj++){var q0=mp(mi,mj),q1=mp(mi+1,mj),q2=mp(mi+1,mj+1),q3=mp(mi,mj+1),rf=[cx,-3000,cz];[[q0,q1,q2],[q0,q2,q3]].forEach(function(t,k){var h=(t[0][1]+t[1][1]+t[2][1])/3,c=h<70?(k?'#6da364':'#639a60'):h<130?(k?'#528a6e':'#4c8370'):h<215?(k?'#5a8488':'#527c84'):(k?'#7c96a6':'#748ea0');M.tri(t[0],t[1],t[2],rf,c);});}
  scene.add(new T.Mesh(M.geometry(),new T.MeshLambertMaterial({vertexColors:true})));
  /* trees: round (leafy, autumn), pine, and distant stands — dense, scattered everywhere (no airport to dodge) */
  var Tr=new Batch(),uT={value:0};
  var cones=[new T.ConeGeometry(1,1,7),new T.ConeGeometry(1,1,6)],ico=new T.IcosahedronGeometry(1,1),tr=new T.CylinderGeometry(.5,.7,1,6);
  function pine(x,z,s,col){Tr.geo(tr,new T.Matrix4().compose(new T.Vector3(x,s*.2,z),new T.Quaternion(),new T.Vector3(s*.16,s*.42,s*.16)),P.trunk);[[.36,.72,.62],[.72,.56,.47],[1.04,.46,.32]].forEach(function(t,i){var h=t[1]*s,w=t[2]*s;Tr.geo(cones[i%2],new T.Matrix4().compose(new T.Vector3(x,t[0]*s+h/2-.12*s,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),x*.3+i),new T.Vector3(w,h,w)),col);});}
  function far(x,z,s,col){Tr.geo(cones[1],new T.Matrix4().compose(new T.Vector3(x,s*.75,z),new T.Quaternion(),new T.Vector3(s*.42,s*1.5,s*.42)),col);}
  function round(x,z,s,col){Tr.geo(tr,new T.Matrix4().compose(new T.Vector3(x,s*.45,z),new T.Quaternion(),new T.Vector3(s*.2,s*.9,s*.2)),P.trunk);[[0,1.25,0,.72],[.5,1.02,.22,.52],[-.42,1.05,-.2,.5],[.05,.98,-.5,.46],[-.1,1.7,.1,.44]].forEach(function(b,i){var g=lumpy(ico,.16,seeded(i*7+Math.round(x*3)+Math.round(z)));var q=i%2?col:new T.Color(col).multiplyScalar(.9).getStyle();Tr.geo(g,new T.Matrix4().compose(new T.Vector3(x+b[0]*s,b[1]*s,z+b[2]*s),new T.Quaternion(),new T.Vector3(b[3]*s,b[3]*s,b[3]*s)),q);});}
  var LF=[P.leaf,P.leaf2,P.leaf3,'#d98a2a','#c7a12a','#3f9a4e'],PN=[P.pine,P.pine2,'#3f7a46','#2f6b50'],FC=[P.pine,'#b8692a','#cf9330','#4c8370','#d98a2a'];
  /* dense clusters across the near + mid ground, thinning toward the mountains */
  for(var cC=0;cC<150;cC++){var ac=-1600+r()*3200,zc=-1050+r()*1500,lean=r(),per=12+((r()*26)|0);
    for(var tk=0;tk<per;tk++){var tx=ac+(r()-.5)*130,tz=zc+(r()-.5)*130,ts=4+r()*7;
      if(lean<0.55) round(tx,tz,ts,LF[(r()*LF.length)|0]); else pine(tx,tz,ts*1.4,PN[(r()*PN.length)|0]);}}
  /* distant forest banks hugging the mountain feet */
  for(var fo=0;fo<70;fo++){var sx=-2000+r()*4000,sz=-1150-r()*1000,rad=70+r()*150,nn=28+((r()*40)|0);
    for(var k2=0;k2<nn;k2++){var an=r()*6.283,dd=rad*Math.sqrt(r());far(sx+dd*Math.cos(an),sz+dd*Math.sin(an)*.7,10+r()*13,FC[(r()*FC.length)|0]);}}
  var tm=new T.MeshLambertMaterial({vertexColors:true});
  tm.onBeforeCompile=function(ss){ss.uniforms.uT=uT;ss.vertexShader='uniform float uT;\n'+ss.vertexShader.replace('#include <begin_vertex>','vec3 transformed=vec3(position);float kvH=max(position.y-1.5,0.);float kvW=sin(uT*.8+position.x*.05+position.z*.07)+.5*sin(uT*1.9+position.x*.13);transformed.x+=kvW*.011*kvH;transformed.z+=kvW*.006*kvH;');};
  scene.add(new T.Mesh(Tr.geometry(),tm));world.uT=uT;
  /* a few clouds drifting */
  var cg=new T.IcosahedronGeometry(1,1),cm=new T.MeshLambertMaterial({color:'#ffffff',flatShading:true,emissive:'#d8b48c',emissiveIntensity:.4,fog:false}),clouds=[];
  for(var cl=0;cl<8;cl++){var Cg=new T.Group();for(var pu=0;pu<5;pu++){var s2=46+r()*46,pm=new T.Mesh(lumpy(cg,.24,seeded(cl*5+pu)),cm);pm.position.set((pu-2)*50+r()*20,r()*18,r()*44-22);pm.scale.set(s2*1.25,s2*.62,s2);Cg.add(pm);}Cg.position.set(-2400+r()*4800,440+r()*170,-1500+r()*1300);scene.add(Cg);clouds.push({g:Cg,x:Cg.position.x,v:3+r()*2});}
  world.update=function(t){uT.value=t;clouds.forEach(function(c){var x=((c.x+2600+c.v*t)%5200+5200)%5200-2600;c.g.position.x=x;});};
  return world;}
/* a flyable low-poly SR22 (nose +X), body + a soft prop disc */
function makePlaneSR(liv){var b=sr22Body(LIV[liv||'blue']),g=new T.Group();
  g.add(new T.Mesh(b.geometry(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
  var disc=new T.Mesh(new T.CircleGeometry(1,20).rotateY(Math.PI/2),new T.MeshBasicMaterial({color:'#20262c',transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false}));disc.position.set(2.93,1.28,0);g.add(disc);
  return g;}

window.SR2X_WORLD={SHOTS:SHOTS,PERIOD:PERIOD,label:function(id){return (byId[id]||SHOTS[0]).label;},mount:mount,sample:sample,still:still,natureScene:natureScene,plane:makePlaneSR};
})();
