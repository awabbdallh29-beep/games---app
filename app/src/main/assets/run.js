// Single-player runner: gather robots, pick gates, beat the orc warlord
(()=>{
const box=$('run'),cv=$('runcv'),end=$('runend');
let G=null,raf=0,last=0,W=0,H=0;
let prof=load('run',{level:1,coins:0,army:0,power:0});
const startArmy=()=>10+prof.army*3, power=()=>1+prof.power*.15, price=k=>40+prof[k]*30;
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));

function makeLevel(level){
  const items=[];let z=16,est=10;
  const waves=3+Math.min(level,5);
  for(let i=0;i<waves;i++){
    const add=rnd(8,15),good=i>1&&Math.random()<.35?{op:'x',v:2}:{op:'+',v:add};
    const bad=Math.random()<.5?{op:'-',v:rnd(5,9)}:{op:'+',v:rnd(2,6)};
    const gates=Math.random()<.5?[good,bad]:[bad,good];
    items.push({t:'gate',z,gates});est=good.op==='x'?est*2:est+good.v;z+=14;
    const foes=Math.max(4,Math.round(est*(.4+Math.min(level,10)*.012)));
    items.push({t:'foe',z,hp:foes});est=Math.max(8,est-foes*.3);z+=14;
    if(i%2)items.push({t:'spike',z:z-7,side:Math.random()<.5?-1:1});
    if(i===2)items.push({t:'shield',z:z-4,side:Math.random()<.5?-1:1});
  }
  items.push({t:'boss',z:z+10,hp:Math.round(est*(1.25+Math.min(level,10)*.03))});
  return items;
}
function start(){
  G={items:makeLevel(prof.level),n:startArmy(),x:0,tx:0,shield:false,time:0,over:false};
  end.hidden=true;cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(loop);
}
function finish(win){
  G.over=true;const gain=win?30+prof.level*10+Math.min(G.n,300):0;
  if(win){prof.coins+=gain;prof.level++}save('run',prof);
  beep(win?[523,659,784,1047]:[300,220,160]);
  $('runtitle').textContent=win?'🏆 كسبت!':'💥 خسرت';
  $('runtext').textContent=win?'أخدت '+gain+' عملة':'اختار البوابة الزرقا الأكبر وابعد عن الشوك';
  $('rungo').textContent=win?'المرحلة '+prof.level+' ◀':'حاول تاني';
  shop();end.hidden=false;
}
function shop(){
  $('coins').textContent='🪙 '+prof.coins;
  $('buyarmy').textContent='👥 جيش البداية '+startArmy()+' — '+price('army')+' 🪙';
  $('buypower').textContent='⚡ قوة الضرب '+(prof.power+1)+' — '+price('power')+' 🪙';
  $('buyarmy').disabled=prof.coins<price('army');$('buypower').disabled=prof.coins<price('power');
}
function buy(k){if(prof.coins<price(k))return;prof.coins-=price(k);prof[k]++;save('run',prof);shop()}

function update(dt){
  G.time+=dt;G.x+=(G.tx-G.x)*Math.min(1,dt*12);
  let shooting=null;
  for(const it of G.items){
    if(it.done)continue;
    const boss=it.t==='boss';
    it.z-=(boss&&it.z<30?2:7)*dt;
    if(!shooting&&(it.t==='foe'||boss)&&it.z<28){shooting=it;it.hp-=G.n*.12*power()*dt;if(it.hp<=0){it.done=true;beep([660]);if(boss)return finish(true)}}
    if(it.done||it.z>(boss||it.t==='foe'?1.5:0))continue;
    it.done=true;
    if(it.t==='gate'){const g=it.gates[G.x<0?0:1];G.n=g.op==='x'?G.n*g.v:g.op==='+'?G.n+g.v:G.n-g.v;beep(g.op==='-'?[200]:[600,800])}
    else if(it.t==='spike'){if(G.x*it.side>-.1){if(G.shield)G.shield=false;else G.n=Math.floor(G.n*.7);beep([180])}}
    else if(it.t==='shield'){if(G.x*it.side>0){G.shield=true;beep([900,1200])}}
    else{G.n=Math.max(0,G.n-Math.ceil(it.hp));beep([200]);if(boss)return finish(G.n>0)}
    G.n=Math.min(999,G.n);
    if(G.n<=0){G.n=0;return finish(false)}
  }
  G.shot=shooting;
}
// ---- 3D (plain WebGL), third-person camera behind the army ----
const gl=cv.getContext('webgl',{antialias:true}),hud=$('runhud'),c=hud.getContext('2d');
const VS=`attribute vec3 p,n,col;uniform mat4 vp;uniform vec3 at,size,eye;uniform float turn;varying vec3 vc;varying float fog;
void main(){float s=sin(turn),k=cos(turn);mat3 r=mat3(k,0.,-s,0.,1.,0.,s,0.,k);vec3 w=r*(p*size)+at;vec3 m=normalize(r*(n/size));
if(dot(m,eye-w)<0.)m=-m;float d=max(dot(m,normalize(vec3(-.35,.8,.55))),0.);vc=col*(.45+.7*d);fog=clamp((length(eye-w)-18.)/32.,0.,1.);gl_Position=vp*vec4(w,1.);}`;
const FS=`precision mediump float;uniform float alpha;uniform vec3 tint;varying vec3 vc;varying float fog;
void main(){gl_FragColor=vec4(mix(vc*tint,vec3(.24,.16,.45),fog),alpha);}`;
let U,A,M;
function mesh(tris){ // tris: [[a,b,c,color]]
  const d=new Float32Array(tris.length*27);let i=0;
  for(const [a,b,e,col] of tris){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    for(const q of [a,b,e]){d.set(q,i);d.set([n[0]/l,n[1]/l,n[2]/l],i+3);d.set(col,i+6);i+=9}}
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{buf,n:tris.length*3};
}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function cuboid(x,y,z,w,h,d,color){const col=hex(color),p=i=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2];
  return[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].flatMap(([a,b,e,f])=>[[p(a),p(b),p(e),col],[p(a),p(e),p(f),col]])}
function pyramid(r,h,color){const col=hex(color),q=[[-r,0,-r],[r,0,-r],[r,0,r],[-r,0,r]];return q.map((a,i)=>[a,q[(i+1)%4],[0,h,0],col])}
function orcMesh(b64){const raw=atob(b64),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);
  const s=new Int16Array(u.buffer),cols=[hex('#a08a76'),hex('#7fbf4a')],tris=[];
  for(let i=0;i<s.length;i+=12){const v=k=>[s[i+k*4]/10000,s[i+k*4+1]/10000+.95,s[i+k*4+2]/10000];tris.push([v(0),v(1),v(2),cols[s[i+3]]])}
  return mesh(tris)}
function setup(){
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
  gl.linkProgram(pr);gl.useProgram(pr);
  U={};for(const n of ['vp','at','size','eye','turn','alpha','tint'])U[n]=gl.getUniformLocation(pr,n);
  A=['p','n','col'].map(n=>{const a=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(a);return a});
  const dark='#1b2f55';
  M={
    cube:mesh(cuboid(0,0,0,1,1,1,'#ffffff')),
    spike:mesh(pyramid(.22,.9,'#e6e8f2')),
    gem:mesh([...pyramid(.45,.6,'#7ff6ff'),...pyramid(.45,-.6,'#3fc8ff')]),
    body:mesh([...cuboid(0,.62,0,.5,.5,.34,'#2aa8ff'),...cuboid(0,1.12,0,.42,.36,.36,'#bfe9ff'),...cuboid(0,1.14,-.19,.3,.1,.02,'#0b3b66'),
      ...cuboid(0,.66,.23,.32,.32,.14,'#ffc94d'),...cuboid(0,1.4,0,.05,.2,.05,dark),...cuboid(0,1.52,0,.11,.11,.11,'#ffc94d'),
      ...cuboid(-.33,.6,0,.12,.46,.14,dark),...cuboid(.33,.6,0,.12,.46,.14,dark)]),
    leg:mesh(cuboid(0,-.18,0,.15,.38,.18,dark)),
    orcS:orcMesh(window.ORC.small),orcB:orcMesh(window.ORC.big)
  };
  gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
}
function put(m,x,y,z,sx=1,sy=sx,sz=sx,turn=0,alpha=1,tint=[1,1,1]){
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);A.forEach((a,i)=>gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12));
  gl.uniform3f(U.at,x,y,z);gl.uniform3f(U.size,sx,sy,sz);gl.uniform1f(U.turn,turn);gl.uniform1f(U.alpha,alpha);gl.uniform3fv(U.tint,tint);
  gl.drawArrays(gl.TRIANGLES,0,m.n);
}
const block=(x,y,z,w,h,d,color,alpha)=>put(M.cube,x,y,z,w,h,d,0,alpha,hex(color));
function robot(x,z,s,phase){
  const step=Math.sin(G.time*11+phase),y=.38*s+Math.abs(step)*.07*s;
  put(M.body,x,y-.02*s,z,s);
  put(M.leg,x-.13*s,y+.36*s,z+step*.14*s,s);put(M.leg,x+.13*s,y+.36*s,z-step*.14*s,s);
}
let vp;
function camera(eye,target){
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const f=norm(sub(target,eye)),r=norm(cross(f,[0,1,0])),u=cross(r,f),t=1/Math.tan(33*Math.PI/180),a=t/(W/H),near=.5,far=90;
  const A1=-(far+near)/(far-near),B=-2*far*near/(far-near),tx=-dotp(r,eye),ty=-dotp(u,eye),tz=dotp(f,eye);
  vp=new Float32Array([a*r[0],t*u[0],-A1*f[0],f[0], a*r[1],t*u[1],-A1*f[1],f[1], a*r[2],t*u[2],-A1*f[2],f[2], a*tx,t*ty,A1*tz+B,-tz]);
  gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);
}
function label(t,x,y,z,size,color='#fff'){
  const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(w<=0)return;
  const px=((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w+1)*W/2,py=(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w)*H/2;
  text(t,px,py,size,color);
}
function text(t,x,y,size,color='#fff'){c.font='bold '+size+'px sans-serif';c.direction=/[\u0600-\u06FF]/.test(t)?'rtl':'ltr';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#000b';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
const spot=i=>{const d=Math.sqrt(i),a=i*2.4;return[Math.cos(a)*d,Math.sin(a)*d]};
const ROAD=3;

function draw(){
  c.clearRect(0,0,W,H);
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(.24,.16,.45,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const px=G.x*ROAD,near=z=>Math.max(9,z);
  camera([px*.6,5.4,8.2],[px*.45,0,-6]);
  block(0,-.3,-30,ROAD*2,.6,84,'#6c63ad');
  const shift=(G.time*7)%6;
  for(let i=0;i<13;i++){const z=8-i*6+shift;
    block(0,.01,z,ROAD*2,.02,2.6,'#5a519a');
    for(const s of [-1,1]){block(s*(ROAD+.15),.25,z,.3,.5,6,i%2?'#ffc94d':'#f5a21d');block(s*(ROAD+1.6),-1,z-3,.7,4.2,.7,'#4a3d8f');block(s*(ROAD+1.6),1.3,z-3,.45,.45,.45,'#4dd4ff')}}
  const glass=[];
  for(const it of G.items){
    if(it.done||it.z>48)continue;
    const z=-it.z;
    if(it.t==='gate')it.gates.forEach((g,i)=>{const x=(i?1:-1)*ROAD/2;
      for(const s of [-1,1])block(x+s*(ROAD/2-.08),1.2,z,.14,2.4,.14,'#ffffff');
      glass.push([x,z,g])});
    else if(it.t==='spike')for(let i=0;i<5;i++)put(M.spike,it.side*(.35+i*.55),0,z);
    else if(it.t==='shield')put(M.gem,it.side*ROAD/2,1,z,1,1,1,G.time*3);
    else if(it.t==='foe'){const count=Math.min(30,Math.ceil(it.hp));
      for(let i=0;i<count;i++){const [a,b]=spot(i);put(M.orcS,a*.48,Math.abs(Math.sin(G.time*8+i))*.08,z+b*.48,.66)}}
    else put(M.orcB,0,Math.abs(Math.sin(G.time*5))*.18,z,2.3,2.3,2.3,Math.sin(G.time*2)*.12);
  }
  // the hero leads, the army follows him
  robot(px,-.4,1.35,0);
  const army=Math.min(60,G.n-1);
  for(let i=1;i<=army;i++){const [a,b]=spot(i);robot(px+a*.27,.55+b*.2+Math.sqrt(army)*.16,.55,i)}
  if(G.shot){const far=-G.shot.z;
    for(let i=0;i<10;i++){const t=(G.time*2.2+i/10)%1;block(px*(1-t)+((i%5)-2)*.2,.9+t*.3,-1+(far+1)*t,.09,.09,.5,'#ffe66d')}}
  gl.enable(gl.BLEND);gl.depthMask(false);
  for(const [x,z,g] of glass.sort((a,b)=>a[1]-b[1]))block(x,1.2,z,ROAD-.2,2.3,.06,g.op==='-'?'#ff5570':'#38b6ff',.55);
  if(G.shield)put(M.gem,px,1,-.2,3.2,2.4,3.2,G.time,.25);
  gl.depthMask(true);gl.disable(gl.BLEND);
  for(const it of [...G.items].reverse()){
    if(it.done||it.z>40)continue;
    const z=-it.z,size=Math.max(14,Math.min(34,330/(it.z+9)));
    if(it.t==='gate')it.gates.forEach((g,i)=>label((g.op==='x'?'×':g.op)+g.v,(i?1:-1)*ROAD/2,1.2,z,size*1.2));
    else if(it.t==='foe')label(Math.ceil(it.hp),0,2,z,size,'#ff9a9a');
    else if(it.t==='boss'){label('أورك الحديد',0,5.3,z,size*.8,'#ffc94d');label(Math.ceil(it.hp),0,4.6,z,size,'#ff9a9a')}
  }
  label(G.n,px+.85,1.3,-.4,26,'#8fd8ff');
  text('المرحلة '+prof.level,W/2,34,20,'#ffc94d');
}
function loop(t){
  if(!G)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;
  if(!G.over)update(dt);draw();
  if(!G.over)raf=requestAnimationFrame(loop);
}
function steer(e){if(G)G.tx=Math.max(-.75,Math.min(.75,(e.clientX/W-.5)*2.3))}
hud.onpointerdown=hud.onpointermove=steer;
function open(){
  if(!gl){$('runinfo').textContent='موبايلك مش بيدعم 3D';return}
  if(!M)setup();
  $('menu').hidden=true;box.hidden=false;W=innerWidth;H=innerHeight;
  const d=Math.min(devicePixelRatio||1,1.6);
  for(const e of [cv,hud]){e.width=W*d;e.height=H*d;e.style.width=W+'px';e.style.height=H+'px'}
  c.setTransform(d,0,0,d,0,0);start();
}
function close(){cancelAnimationFrame(raf);G=null;box.hidden=true;$('menu').hidden=false;runInfo()}
$('runplay').onclick=open;$('runexit').onclick=close;$('runout').onclick=close;$('rungo').onclick=start;
$('buyarmy').onclick=()=>buy('army');$('buypower').onclick=()=>buy('power');
const back=appBack;appBack=()=>G?close():back();
window.runInfo=()=>{$('runinfo').textContent='المرحلة '+prof.level+'  •  🪙 '+prof.coins};
window.runState=()=>G;window.runStep=dt=>{if(!G.over)update(dt)};
})();
