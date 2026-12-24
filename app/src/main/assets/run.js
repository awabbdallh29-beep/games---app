// Third-person shooter: two fixed heroes (red = you, blue = teammate) against running orcs
(()=>{
const box=$('run'),cv=$('runcv'),hud=$('runhud'),end=$('runend');
const gl=cv.getContext('webgl',{antialias:true}),c=hud.getContext('2d');
let G=null,M=null,raf=0,last=0,W=0,H=0;
let prof=load('run',{level:1,coins:0,army:0,power:0});
const maxHp=()=>120+prof.army*25, damage=()=>20*(1+prof.power*.2), price=k=>40+prof[k]*30;
const ARENA=18;
const ARMS={cleaver:{name:'ساطور',power:2.4,time:.6,reach:2.1,arc:.5},blade:{name:'سيف',power:1.4,time:.4,reach:2.5,arc:.3}}; // arc = min cosine
const CRATES=[[-6,-5,1.3],[6,-7,1.3],[-8,6,1.6],[7,5,1.2],[0,-11,1.5],[12,-1,1],[-12,-2,1]]; // x,z,half size
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

// ---- game rules ----
function collide(o,r){
  o.x=clamp(o.x,-ARENA,ARENA);o.z=clamp(o.z,-ARENA,ARENA);
  for(const [x,z,s] of CRATES){const dx=o.x-x,dz=o.z-z,px=s+r-Math.abs(dx),pz=s+r-Math.abs(dz);
    if(px>0&&pz>0){if(px<pz)o.x+=dx<0?-px:px;else o.z+=dz<0?-pz:pz}}
}
function spawnWave(){
  G.wave++;const L=prof.level,boss=G.wave===3,n=boss?2:2+G.wave+Math.min(Math.floor(L/2),4);
  for(let i=0;i<n+(boss?1:0);i++){
    const big=boss&&i===0,a=Math.random()*6.283,hp=big?300+L*50:40+L*5;
    G.orcs.push({x:Math.sin(a)*(ARENA-1),z:Math.cos(a)*(ARENA-1),hp,max:hp,big,face:0,run:Math.random()*6,speed:big?2.4:2.8+Math.min(L,8)*.12+Math.random()*.6,
      cool:.5,punch:0,hit:0,dead:0,wait:i*.9});
  }
  G.banner=2;const mate=G.mate;if(mate.hp<=0){mate.hp=mate.max;mate.x=G.me.x;mate.z=G.me.z+1.5}
}
function newGame(){
  const hero=(x,z)=>({x,z,hp:maxHp(),max:maxHp(),face:Math.PI,run:0,moving:0,swing:0,landed:true,arm:'cleaver',dash:0,dashCool:0});
  G={me:hero(0,6),mate:hero(-1.6,5),orcs:[],wave:0,kills:0,yaw:0,pitch:-.19,time:0,over:false,banner:0,flash:0,
    stick:null,look:null,firing:false,sparks:[]};
  G.mate.arm='blade';
  spawnWave();
}
function hurtOrc(o,d){
  if(o.dead)return;o.hp-=d;o.hit=.15;o.wait=0;
  if(o.hp<=0){o.dead=.001;G.kills++;beep([660,880])}
}
const forward=()=>({x:Math.sin(G.yaw),z:-Math.cos(G.yaw)});
function eyeAndDir(){
  const f=forward(),r={x:-f.z,z:f.x},m=G.me,cp=Math.cos(G.pitch);
  return{eye:[m.x-f.x*4.6+r.x*.7,3.3-Math.sin(G.pitch)*2,m.z-f.z*4.6+r.z*.7],dir:[f.x*cp,Math.sin(G.pitch),f.z*cp]};
}
// does a wall or crate stand between two points on the ground?
function blocked(a,b){
  for(const [x,z,s] of CRATES)for(let t=.05;t<1;t+=.04){
    if(Math.abs(a.x+(b.x-a.x)*t-x)<s&&Math.abs(a.z+(b.z-a.z)*t-z)<s)return true}
  return false;
}
const alive=o=>!o.dead&&!(o.wait>0);
const nearest=(from,max,list=G.orcs)=>list.filter(o=>alive(o)&&dist(o,from)<max&&!blocked(from,o)).sort((a,b)=>dist(a,from)-dist(b,from))[0];
function swing(h){
  if(h.swing>0)return;
  h.swing=1;h.landed=false;
  const t=nearest(h,ARMS[h.arm].reach+1.2);if(t)h.face=Math.atan2(t.x-h.x,t.z-h.z);
  beep([240]);
}
// the blade lands halfway through the swing and hits everything in front
function strike(h,scale){
  const w=ARMS[h.arm],fx=Math.sin(h.face),fz=Math.cos(h.face);
  for(const o of G.orcs){
    if(!alive(o))continue;
    const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz)||1;
    if(d>w.reach+(o.big?.9:0)||(dx*fx+dz*fz)/d<w.arc)continue;
    hurtOrc(o,damage()*w.power*scale);
    if(!o.big){o.punch=0;o.cool=.5;o.x+=dx/d*.55;o.z+=dz/d*.55;collide(o,.4)}
    for(let i=0;i<6;i++)G.sparks.push({x:o.x,y:o.big?2.2:1.2,z:o.z,vx:Math.random()*6-3,vy:Math.random()*4,vz:Math.random()*6-3,t:.3});
  }
}
function swap(){const m=G.me;if(m.swing>0)return;m.arm=m.arm==='cleaver'?'blade':'cleaver';G.mate.arm=m.arm==='cleaver'?'blade':'cleaver';beep([500,700])}
function dash(){const m=G.me;if(m.dashCool>0)return;m.dash=.22;m.dashCool=1.4;beep([350,450])}
function attackStep(h,dt,scale){
  if(h.swing<=0)return;
  h.swing-=dt/ARMS[h.arm].time;
  if(!h.landed&&h.swing<=.5){h.landed=true;strike(h,scale)}
}
function walk(o,dx,dz,speed,dt,r){
  const l=Math.hypot(dx,dz);if(l<.01){o.moving=0;return}
  o.x+=dx/l*speed*dt;o.z+=dz/l*speed*dt;o.moving=1;o.run+=dt*speed*2.2;collide(o,r);
}
function update(dt){
  const me=G.me,mate=G.mate;G.time+=dt;
  me.dash-=dt;me.dashCool-=dt;G.banner-=dt;G.flash-=dt;
  for(const p of G.sparks){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=12*dt}
  G.sparks=G.sparks.filter(p=>p.t>0);
  const f=forward(),s=G.stick;
  let mx=0,mz=0;
  if(s){const fw=-s.dy,sd=s.dx;mx=f.x*fw-f.z*sd;mz=f.z*fw+f.x*sd}
  me.moving=0;
  if(me.dash>0)walk(me,mx||Math.sin(me.face),mz||Math.cos(me.face),15,dt,.45);
  else if(s)walk(me,mx,mz,5.2*Math.min(1,Math.hypot(s.dx,s.dy))*(me.swing>0?.55:1),dt,.45);
  if(me.swing<=0)me.face=Math.atan2(f.x,f.z);
  if(G.firing!==false)swing(me);
  attackStep(me,dt,1);
  // blue teammate: fights orcs that come close to you, otherwise stays beside you
  if(mate.hp>0){
    mate.moving=0;
    const t=nearest(mate,9);
    if(t&&dist(t,me)<10){
      if(mate.swing<=0)mate.face=Math.atan2(t.x-mate.x,t.z-mate.z);
      if(dist(t,mate)>(t.big?2.4:1.5))walk(mate,t.x-mate.x,t.z-mate.z,4,dt,.45);
      else if(mate.swing<=0&&Math.random()<dt*2.5)swing(mate);
    }else{
      const spot={x:me.x+f.z*1.8+f.x*.8,z:me.z-f.x*1.8+f.z*.8}; // on your left, a step ahead
      if(dist(mate,spot)>.8)walk(mate,spot.x-mate.x,spot.z-mate.z,Math.min(5,dist(mate,spot)*3),dt,.45);
      if(mate.swing<=0)mate.face=me.face;
    }
    attackStep(mate,dt,.6);
  }
  for(const o of G.orcs){
    o.hit-=dt;
    if(o.dead){o.dead+=dt;continue}
    if(o.wait>0){o.wait-=dt;continue}
    const t=mate.hp>0&&dist(o,mate)<dist(o,me)?mate:me,d=dist(o,t),reach=o.big?2.1:1.15;
    o.face=Math.atan2(t.x-o.x,t.z-o.z);o.cool-=dt;o.moving=0;
    if(o.punch>0){o.punch-=dt*(o.big?1.3:1.8);
      if(o.punch<=.45&&!o.landed){o.landed=true;if(d<reach+.5&&!(t===me&&me.dash>0)){t.hp-=(o.big?16:5)+prof.level*.6;if(t===me){G.hurt=.3;beep([110])}}}}
    else if(d<reach&&o.cool<=0){o.punch=1;o.landed=false;o.cool=o.big?1.6:1.1}
    else if(d>=reach*.9){
      const dx=t.x-o.x,dz=t.z-o.z,r=o.big?.9:.4,bx=o.x,bz=o.z;
      if(o.detour>0){o.detour-=dt;walk(o,dx*.3-dz*o.side,dz*.3+dx*o.side,o.speed,dt,r)}
      else{walk(o,dx,dz,o.speed,dt,r);
        if(Math.hypot(o.x-bx,o.z-bz)<o.speed*dt*.6){o.detour=.5+Math.random();o.side=Math.random()<.5?-1:1}} // go around crates
    }
  }
  // keep orcs from standing inside each other
  for(let i=0;i<G.orcs.length;i++)for(let j=i+1;j<G.orcs.length;j++){const a=G.orcs[i],b=G.orcs[j];if(a.dead||b.dead)continue;
    const d=dist(a,b),min=a.big||b.big?1.6:.8;if(d>0&&d<min){const k=(min-d)/d/2,x=(a.x-b.x)*k,z=(a.z-b.z)*k;a.x+=x;a.z+=z;b.x-=x;b.z-=z}}
  G.hurt=(G.hurt||0)-dt;
  G.orcs=G.orcs.filter(o=>o.dead<1.2);
  if(me.hp<=0){me.hp=0;return finish(false)}
  if(!G.orcs.some(o=>!o.dead)){if(G.wave>=3)return finish(true);me.hp=Math.min(me.max,me.hp+50);spawnWave()}
}
function finish(win){
  G.over=true;G.stick=G.look=null;G.firing=false;
  const gain=G.kills*3+(win?30+prof.level*10:0);prof.coins+=gain;if(win)prof.level++;save('run',prof);
  beep(win?[523,659,784,1047]:[300,220,160]);
  $('runtitle').textContent=win?'🏆 كسبت!':'💥 خسرت';
  $('runtext').textContent='قتلت '+G.kills+' • أخدت '+gain+' عملة';
  $('rungo').textContent=win?'المرحلة '+prof.level+' ◀':'حاول تاني';
  shop();end.hidden=false;
}
function shop(){
  $('coins').textContent='🪙 '+prof.coins;
  $('buyarmy').textContent='❤️ صحة '+maxHp()+' — '+price('army')+' 🪙';
  $('buypower').textContent='⚡ قوة السلاح '+(prof.power+1)+' — '+price('power')+' 🪙';
  $('buyarmy').disabled=prof.coins<price('army');$('buypower').disabled=prof.coins<price('power');
}
function buy(k){if(prof.coins<price(k))return;prof.coins-=price(k);prof[k]++;save('run',prof);shop()}

// ---- 3D ----
const VS=`attribute vec3 p,n,col;attribute vec2 rig;uniform mat4 vp,model;uniform vec4 swing;uniform vec3 eye,tint;varying vec3 vc;varying float fog;
void main(){vec3 q=p,m=n;
if(rig.x>.5){float a=0.;vec3 o=vec3(0.);
 if(rig.x<1.5){a=swing.x;o=vec3(-.16,.9,0.);}else if(rig.x<2.5){a=swing.y;o=vec3(.16,.9,0.);}
 else if(rig.x<3.5){a=swing.z;o=vec3(-.34,1.36,0.);}else{a=swing.w;o=vec3(.34,1.36,0.);}
 a*=rig.y;float s=sin(a),k=cos(a);mat3 r=mat3(1.,0.,0.,0.,k,s,0.,-s,k);q=r*(p-o)+o;m=r*n;}
vec4 w=model*vec4(q,1.);vec3 nn=normalize(mat3(model)*m);if(dot(nn,eye-w.xyz)<0.)nn=-nn;
vc=col*tint*(.45+.7*max(dot(nn,normalize(vec3(-.35,.8,.45))),0.));fog=clamp((length(eye-w.xyz)-20.)/30.,0.,1.);gl_Position=vp*w;}`;
const FS=`precision mediump float;uniform float alpha;varying vec3 vc;varying float fog;
void main(){gl_FragColor=vec4(mix(vc,vec3(.62,.66,.74),fog),alpha);}`;
let U,A,vp;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function mesh(tris){ // [a,b,c,color,rig?]
  const d=new Float32Array(tris.length*33);let i=0;
  for(const [a,b,e,col,rig] of tris){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    [a,b,e].forEach((q,k)=>{d.set(q,i);d.set([n[0]/l,n[1]/l,n[2]/l],i+3);d.set(col,i+6);d.set(rig?rig[k]:[0,0],i+9);i+=11})}
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{buf,n:tris.length*3};
}
function cubeTris(color){const col=hex(color),p=i=>[(i&1?.5:-.5),(i&2?.5:-.5),(i&4?.5:-.5)];
  return[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].flatMap(([a,b,e,f])=>[[p(a),p(b),p(e),col],[p(a),p(e),p(f),col]])}
function ball(color,nu=10,nv=7){const col=hex(color),t=[],p=(i,j)=>{const u=i/nu*6.283,v=j/nv*3.1416;return[.5*Math.sin(v)*Math.cos(u),.5*Math.cos(v),.5*Math.sin(v)*Math.sin(u)]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)t.push([p(i,j),p(i+1,j),p(i+1,j+1),col],[p(i,j),p(i+1,j+1),p(i,j+1),col]);return mesh(t)}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// the model has no skeleton, so limbs are picked by where each point sits
function rigOf(x,y){
  const side=x<0?0:1,ax=Math.abs(x);
  if(y>.68&&y<1.62&&ax>.29)return[3+side,smooth(.29,.42,ax)];
  if(y<.95&&ax>.02)return[1+side,smooth(.95,.6,y)*smooth(.02,.12,ax)];
  return[0,0];
}
function orcMesh(b64){const raw=atob(b64),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);
  const s=new Int16Array(u.buffer),cols=[hex('#a08a76'),hex('#7fbf4a')],tris=[];
  for(let i=0;i<s.length;i+=12){const v=k=>[s[i+k*4]/10000,s[i+k*4+1]/10000+.95,s[i+k*4+2]/10000],t=[v(0),v(1),v(2)];
    const part=rigOf((t[0][0]+t[1][0]+t[2][0])/3,(t[0][1]+t[1][1]+t[2][1])/3)[0];
    tris.push([...t,cols[s[i+3]],t.map(q=>{const r=rigOf(q[0],q[1]);return[part,r[0]===part?r[1]:0]})])}
  return mesh(tris)}
function weaponMesh(b64){const raw=atob(b64),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);
  const s=new Int16Array(u.buffer),cols=['#d7dde6','#6b4423','#c2213a','#22232b','#8a6d2f'].map(hex),tris=[];
  for(let i=0;i<s.length;i+=12){const v=k=>[s[i+k*4]/10000,s[i+k*4+1]/10000,s[i+k*4+2]/10000];tris.push([v(0),v(1),v(2),cols[s[i+3]]])}
  return mesh(tris)}
function setup(){
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
  gl.linkProgram(pr);gl.useProgram(pr);
  U={};for(const n of ['vp','model','swing','eye','tint','alpha'])U[n]=gl.getUniformLocation(pr,n);
  A=[['p',3,0],['n',3,12],['col',3,24],['rig',2,36]].map(([n,size,off])=>{const a=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(a);return[a,size,off]});
  const hero=(main,joint)=>({main:ball(main),joint:ball(joint)});
  M={ground:mesh(cubeTris('#8d9096')),tile:mesh(cubeTris('#85888e')),wall:mesh(cubeTris('#565d70')),crate:mesh(cubeTris('#b5813f')),band:mesh(cubeTris('#7a5326')),
    shadow:mesh(cubeTris('#000000')),spark:mesh(cubeTris('#ffe66d')),cleaver:weaponMesh(window.ARMS.cleaver),blade:weaponMesh(window.ARMS.blade),red:hero('#d2605a','#5e2b2b'),blue:hero('#6b9db8','#333b44'),
    orcS:orcMesh(window.ORC.small),orcB:orcMesh(window.ORC.big)};
  gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
}
// column-major 4x4 matrices
function mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
const RX=a=>{const s=Math.sin(a),k=Math.cos(a);return[1,0,0,0,0,k,s,0,0,-s,k,0,0,0,0,1]},RY=a=>{const s=Math.sin(a),k=Math.cos(a);return[k,0,-s,0,0,1,0,0,s,0,k,0,0,0,0,1]};
const chain=(...m)=>m.reduce(mul);
const NOSWING=[0,0,0,0],WHITE=[1,1,1];
function put(m,model,swing=NOSWING,tint=WHITE,alpha=1){
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);for(const [a,size,off] of A)gl.vertexAttribPointer(a,size,gl.FLOAT,false,44,off);
  gl.uniformMatrix4fv(U.model,false,model);gl.uniform4fv(U.swing,swing);gl.uniform3fv(U.tint,tint);gl.uniform1f(U.alpha,alpha);
  gl.drawArrays(gl.TRIANGLES,0,m.n);
}
const block=(m,x,y,z,w,h,d)=>put(m,chain(T(x,y,z),S(w,h,d)));
// jointed hero: every limb hangs from its joint
function hero(h,col){
  const run=h.moving?Math.sin(h.run):0,bob=h.moving?Math.abs(Math.cos(h.run))*.07:Math.sin(G.time*3)*.012;
  const base=chain(T(h.x,bob,h.z),RY(h.face),h.hp>0?T(0,0,0):chain(T(0,.2,0),RX(-1.5)));
  const part=(m,parent,x,y,z,w,hh,d)=>put(m,chain(parent,T(x,y,z),S(w,hh,d)));
  const torso=chain(base,T(0,.95,0),RX(h.moving?.12:0));
  part(col.joint,torso,0,.02,0,.34,.24,.24);part(col.joint,torso,0,.18,0,.22,.28,.18);
  part(col.main,torso,0,.43,0,.5,.44,.3);part(col.joint,torso,0,.67,0,.14,.14,.14);part(col.main,torso,0,.83,0,.25,.32,.28);
  for(const s of [-1,1]){
    const leg=chain(base,T(s*.14,.93,0),RX(-run*s*.75));
    part(col.joint,leg,0,0,0,.17,.17,.17);part(col.main,leg,0,-.23,0,.19,.46,.2);
    const knee=chain(leg,T(0,-.45,0),RX(h.moving?Math.max(0,run*s)*1.3+.15:.04));
    part(col.joint,knee,0,0,0,.14,.14,.14);part(col.main,knee,0,-.22,0,.14,.42,.15);part(col.main,knee,0,-.43,.07,.14,.09,.28);
    if(s>0){ // free left arm swings while running
      const arm=chain(torso,T(.29,.55,0),RX(run*.7-.1));
      part(col.joint,arm,0,0,0,.18,.18,.18);part(col.main,arm,0,-.17,0,.13,.33,.13);
      const elbow=chain(arm,T(0,-.32,0),RX(-.7));
      part(col.joint,elbow,0,0,0,.1,.1,.1);part(col.main,elbow,0,-.15,0,.11,.3,.11);part(col.joint,elbow,0,-.31,0,.11,.11,.11);
    }
  }
  // right arm: raise, chop (cleaver) or sweep sideways (blade)
  const p=h.swing>0?1-h.swing:-1,lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1);
  let sh=-.3,el=-.9,side=-.75; // held out to the right so you can see it
  if(p>=0){
    if(h.arm==='cleaver'){sh=p<.3?lerp(-.3,-2.8,p/.3):p<.55?lerp(-2.8,-.6,(p-.3)/.25):lerp(-.6,-.3,(p-.55)/.45);el=p<.55?-.5:lerp(-.5,-.9,(p-.55)/.45);side=-.3}
    else{sh=-1.45;el=-.25;side=p<.3?lerp(-.75,-1.6,p/.3):p<.6?lerp(-1.6,1.1,(p-.3)/.3):lerp(1.1,-.75,(p-.6)/.4)}
  }
  const arm=chain(torso,T(-.29,.55,0),RY(side),RX(sh));
  part(col.joint,arm,0,0,0,.18,.18,.18);part(col.main,arm,0,-.17,0,.13,.33,.13);
  const elbow=chain(arm,T(0,-.32,0),RX(el));
  part(col.joint,elbow,0,0,0,.1,.1,.1);part(col.main,elbow,0,-.15,0,.11,.3,.11);part(col.joint,elbow,0,-.31,0,.11,.11,.11);
  if(h.hp>0)put(M[h.arm],chain(elbow,T(0,-.32,0),RX(1.75),RY(.75),S(1.45,1.45,1.45)));
}
function orc(o){
  if(o.wait>0)return;
  const big=o.big?2:1,run=o.moving?Math.sin(o.run*(o.big?.7:1)):0;
  let arms=[run*.8,-run*.8];
  if(o.punch>0){const p=1-o.punch; // wind up, then throw the right fist
    arms=[-.7,p<.4?p/.4*.9:p<.62?.9-(p-.4)/.22*2.9:-2+(p-.62)/.38*2]}
  const fall=o.dead?Math.min(1,o.dead*3):0,bob=o.moving?Math.abs(Math.cos(o.run))*.1:0,lean=o.punch>0?.18:o.moving?.2:0;
  put(o.big?M.orcB:M.orcS,chain(T(o.x,bob*big+fall*.25,o.z),RY(o.face),RX(lean-fall*(1.5+lean)),S(big,big,big)),
    [run*.85,-run*.85,arms[0],arms[1]],o.hit>0?[1.8,.7,.7]:WHITE);
}
function camera(eye,dir){
  const norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const f=norm(dir),r=norm(cross(f,[0,1,0])),u=cross(r,f),t=1/Math.tan((W>H?29:38)*Math.PI/180),a=t/(W/H),near=.3,far=80;
  const k=-(far+near)/(far-near),B=-2*far*near/(far-near),tx=-dotp(r,eye),ty=-dotp(u,eye),tz=dotp(f,eye);
  vp=new Float32Array([a*r[0],t*u[0],-k*f[0],f[0], a*r[1],t*u[1],-k*f[1],f[1], a*r[2],t*u[2],-k*f[2],f[2], a*tx,t*ty,k*tz+B,-tz]);
  gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);
}
function project(x,y,z){const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(w<=.3)return null;
  return[((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w+1)*W/2,(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w)*H/2]}
function draw(){
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.62,.66,.74,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const {eye,dir}=eyeAndDir();camera(eye,dir);
  block(M.ground,0,-.5,0,ARENA*2+2,1,ARENA*2+2);
  for(let x=-ARENA+3;x<ARENA;x+=6)for(let z=-ARENA+3;z<ARENA;z+=6)if((x+z)/6%2)block(M.tile,x,.005,z,6,.01,6);
  for(const s of [-1,1]){block(M.wall,s*(ARENA+1),1.2,0,1,2.4,ARENA*2+3);block(M.wall,0,1.2,s*(ARENA+1),ARENA*2+3,2.4,1)}
  for(const [x,z,s] of CRATES){block(M.crate,x,s,z,s*2,s*2,s*2);for(const y of [.12,s*2-.12])block(M.band,x,y,z,s*2+.06,.24,s*2+.06)}
  hero(G.me,M.red);hero(G.mate,M.blue);G.orcs.forEach(orc);
  for(const p of G.sparks)block(M.spark,p.x,p.y,p.z,.09,.09,.09);
  gl.enable(gl.BLEND);gl.depthMask(false);
  for(const o of [G.me,G.mate,...G.orcs])if(!(o.wait>0)){const s=o.big?1.7:.75;put(M.shadow,chain(T(o.x,.02,o.z),RY(.78),S(s,.01,s)),NOSWING,WHITE,.28)}
  gl.depthMask(true);gl.disable(gl.BLEND);
  drawHud();
}
// ---- screen controls ----
const unit=()=>Math.min(W,H);
const buttons=()=>{const u=unit();return{fire:{x:W-u*.22,y:H-u*.3,r:u*.12},swap:{x:W-u*.48,y:H-u*.14,r:u*.075},dash:{x:W-u*.14,y:H-u*.58,r:u*.075},stick:{x:u*.27,y:H-u*.27,r:u*.15}}};
function text(t,x,y,size,color='#fff',align='center'){c.font='bold '+size+'px sans-serif';c.direction=/[\u0600-\u06FF]/.test(t)?'rtl':'ltr';c.textAlign=align;c.lineWidth=3;c.strokeStyle='#000a';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
function circle(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,7);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function bar(x,y,w,h,v,color){c.fillStyle='#0008';c.fillRect(x-1,y-1,w+2,h+2);c.fillStyle=color;c.fillRect(x,y,w*clamp(v,0,1),h)}
function drawHud(){
  c.clearRect(0,0,W,H);const u=unit(),me=G.me,b=buttons();
  if(G.hurt>0){c.fillStyle='rgba(220,30,30,'+G.hurt+')';c.fillRect(0,0,W,H)}
  for(const o of G.orcs){if(o.dead||o.wait>0)continue;const p=project(o.x,o.big?4.2:2.15,o.z);if(p)bar(p[0]-22,p[1],44,4,o.hp/o.max,'#ff5a5a')}
  const mp=project(G.mate.x,2.15,G.mate.z);if(mp&&G.mate.hp>0){bar(mp[0]-22,mp[1],44,4,G.mate.hp/G.mate.max,'#4dd4ff');text('صاحبك',mp[0],mp[1]-6,12,'#bfe9ff')}
  const bw=Math.min(240,W*.34);bar(W/2-bw/2,H-26,bw,12,me.hp/me.max,me.hp/me.max>.35?'#5fe08a':'#ff5a5a');text(Math.ceil(me.hp)+' / '+me.max,W/2,H-31,13);
  text('المرحلة '+prof.level+'  •  موجة '+G.wave+'/3',W/2,24,16,'#ffc94d');
  text('💀 '+G.kills,W/2,46,15);
  // map
  const m=u*.24,mx=W-m-10,my=10,k=m/(ARENA*2);c.fillStyle='#0007';c.fillRect(mx,my,m,m);
  const dot=(o,col,r=3)=>circle(mx+(o.x+ARENA)*k,my+(o.z+ARENA)*k,r,col);
  for(const [x,z,s] of CRATES){c.fillStyle='#b5813f';c.fillRect(mx+(x-s+ARENA)*k,my+(z-s+ARENA)*k,s*2*k,s*2*k)}
  G.orcs.forEach(o=>{if(!o.dead&&!(o.wait>0))dot(o,'#ff5a5a',o.big?5:3)});dot(G.mate,'#4dd4ff');dot(me,'#fff',4);
  const f=forward();c.strokeStyle='#fff';c.beginPath();c.moveTo(mx+(me.x+ARENA)*k,my+(me.z+ARENA)*k);c.lineTo(mx+(me.x+f.x*4+ARENA)*k,my+(me.z+f.z*4+ARENA)*k);c.stroke();
  // joystick and buttons
  const s=G.stick,base=s?{x:s.ox,y:s.oy}:b.stick;
  circle(base.x,base.y,b.stick.r,'#0004','#fff8');circle(base.x+(s?s.dx*b.stick.r:0),base.y+(s?s.dy*b.stick.r:0),b.stick.r*.42,'#fffa');
  circle(b.fire.x,b.fire.y,b.fire.r,G.firing!==false?'#ff6b4acc':'#0006','#fff');text(me.arm==='cleaver'?'🔪':'🗡️',b.fire.x,b.fire.y+b.fire.r*.3,b.fire.r*.85);
  circle(b.swap.x,b.swap.y,b.swap.r,'#0006','#fff8');text('🔁',b.swap.x,b.swap.y+b.swap.r*.35,b.swap.r*.9);
  circle(b.dash.x,b.dash.y,b.dash.r,me.dashCool>0?'#0003':'#0006','#fff8');text('💨',b.dash.x,b.dash.y+b.dash.r*.35,b.dash.r*.9);
  text(ARMS[me.arm].name,b.fire.x,b.fire.y-b.fire.r-8,15);
  if(G.banner>0)text(G.wave===3?'أورك الحديد وصل!':'موجة '+G.wave,W/2,H*.27,Math.min(34,u*.08),'#ffc94d');
}
function down(e){
  if(!G||G.over)return;const x=e.clientX,y=e.clientY,b=buttons(),hit=o=>Math.hypot(x-o.x,y-o.y)<o.r*1.2;
  hud.setPointerCapture?.(e.pointerId);
  if(hit(b.swap)){swap();return}
  if(hit(b.dash)){dash();return}
  if(x<W*.42){G.stick={id:e.pointerId,ox:x,oy:y,dx:0,dy:0};return}
  if(hit(b.fire)){G.firing=e.pointerId;swing(G.me)}
  G.look={id:e.pointerId,x,y}; // dragging turns, also while attacking
}
function move(e){
  if(!G)return;const s=G.stick,l=G.look;
  if(s&&s.id===e.pointerId){const r=buttons().stick.r,dx=(e.clientX-s.ox)/r,dy=(e.clientY-s.oy)/r,n=Math.max(1,Math.hypot(dx,dy));s.dx=dx/n;s.dy=dy/n}
  if(l&&l.id===e.pointerId){G.yaw+=(e.clientX-l.x)*.006;G.pitch=clamp(G.pitch-(e.clientY-l.y)*.004,-.45,.3);l.x=e.clientX;l.y=e.clientY}
}
function up(e){
  if(!G)return;
  if(G.stick?.id===e.pointerId)G.stick=null;
  if(G.look?.id===e.pointerId)G.look=null;
  if(G.firing===e.pointerId)G.firing=false;
}
hud.onpointerdown=down;hud.onpointermove=move;hud.onpointerup=hud.onpointercancel=up;
function resize(){
  W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio||1,1.5);
  for(const e of [cv,hud]){e.width=W*d;e.height=H*d;e.style.width=W+'px';e.style.height=H+'px'}
  c.setTransform(d,0,0,d,0,0);
}
window.onresize=()=>{if(G){resize();draw()}};
function loop(t){
  if(!G)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;
  if(!G.over)update(dt);draw();
  if(!G.over)raf=requestAnimationFrame(loop);
}
function start(){newGame();end.hidden=true;cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(loop)}
function open(){
  if(!gl){$('runinfo').textContent='موبايلك مش بيدعم 3D';return}
  if(!M)setup();
  App.fullscreen?.(true);$('menu').hidden=true;box.hidden=false;resize();start();
}
function close(){cancelAnimationFrame(raf);G=null;box.hidden=true;$('menu').hidden=false;App.fullscreen?.(false);runInfo()}
$('runplay').onclick=open;$('runexit').onclick=close;$('runout').onclick=close;$('rungo').onclick=start;
$('buyarmy').onclick=()=>buy('army');$('buypower').onclick=()=>buy('power');
const back=appBack;appBack=()=>G?close():back();
window.runInfo=()=>{$('runinfo').textContent='المرحلة '+prof.level+'  •  🪙 '+prof.coins};
window.runState=()=>G;window.runStep=dt=>{if(!G.over)update(dt)};
})();
