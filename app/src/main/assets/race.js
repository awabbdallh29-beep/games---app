// تحدي الصحاب: سباق عربيات 3D
(()=>{
const R=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

// ---- the cars ----  colors: body, glass, carbon, neon, headlight, taillight, tyre, rim
const CARS={
  velocity:{name:'البرق الأزرق',price:0,speed:33,accel:17,turn:1,w:[-.56,.55,-.05,.162],
    pal:['#1173e6','#0c1830','#161a22','#35f4ff','#eaffff','#ff2a4a','#141418','#c9d2de'],alt:['#f2f4f8','#ff7a00']},
  apex:{name:'الفهد الأخضر',price:150,speed:34,accel:18,turn:1.05,w:[-.57,.546,-.11,.157],
    pal:['#74d81a','#101c18','#15181a','#e8ff2a','#fffbe0','#ff3030','#141416','#3a3f46'],alt:['#ffd400','#00c2b8']},
  crimson:{name:'الصقر الأحمر',price:300,speed:36,accel:19,turn:1.05,w:[-.486,.598,-.095,.153],
    pal:['#c80f1e','#180d12','#171518','#ffb21e','#fff3d0','#ff2222','#141416','#d9dde2'],alt:['#17181d','#e0479e']},
  midnight:{name:'شبح الليل F1',price:600,speed:39,accel:21,turn:1.12,w:[-.52,.70,-.087,.122],
    pal:['#3b1d8f','#0d0a1a','#15141c','#ff2fd0','#f4eaff','#ff2a6a','#121216','#e5b93c'],alt:['#0f6b52','#b3121f']}
};
const KEYS=Object.keys(CARS), GLOW=[0,0,0,.8,1,.9,0,0];
let prof=Object.assign({coins:0,car:'velocity',own:['velocity'],paint:{},paints:{},engine:0,nitro:0,wins:0},load('race',{}));
const keep=()=>save('race',prof);
const paintOf=k=>prof.paint[k]||CARS[k].pal[0];

// ---- track ----
const N=480, HALF=8.5, LAPS=3;
const CTRL=[[0,0],[0,90],[20,150],[80,170],[130,140],[120,80],[150,30],[215,10],[235,-60],[190,-115],[110,-100],[70,-150],[0,-165],[-55,-125],[-30,-70],[0,-45]];
const PATH=[];
{const n=CTRL.length;
  for(let i=0;i<N;i++){const u=i/N*n,k=Math.floor(u),t=u-k,p=j=>CTRL[(k+j+n)%n];
    const c=d=>.5*(2*p(0)[d]+(-p(-1)[d]+p(1)[d])*t+(2*p(-1)[d]-5*p(0)[d]+4*p(1)[d]-p(2)[d])*t*t+(-p(-1)[d]+3*p(0)[d]-3*p(1)[d]+p(2)[d])*t*t*t);
    PATH.push({x:c(0),z:c(1)})}
  for(let i=0;i<N;i++){const a=PATH[(i+N-1)%N],b=PATH[(i+1)%N],p=PATH[i];p.h=Math.atan2(b.x-a.x,b.z-a.z);p.rx=-Math.cos(p.h);p.rz=Math.sin(p.h)}
  for(let i=0;i<N;i++)PATH[i].bend=angle(PATH[(i+6)%N].h-PATH[(i+N-6)%N].h);
}
const at=(i,off=0)=>{const p=PATH[((Math.round(i)%N)+N)%N];return{x:p.x+p.rx*off,z:p.z+p.rz*off,h:p.h,bend:p.bend}};
function nearIndex(x,z,from){let best=from,d=1e9;for(let k=-14;k<=14;k++){const i=(from+k+N)%N,q=(PATH[i].x-x)**2+(PATH[i].z-z)**2;if(q<d){d=q;best=i}}return best}

// ---- sound ----
const RATE=22050;
const noise=()=>Math.random()*2-1, fade=(t,l,a=.005)=>Math.min(1,t/a)*Math.pow(Math.max(0,1-t/l),2);
const sine=f=>Math.sin(6.283*f), saw=f=>2*(f-Math.floor(f+.5));
function render(len,fn){const d=new Float32Array(Math.floor(len*RATE));let peak=.001,low=0;
  for(let i=0;i<d.length;i++){const t=i/RATE,r=noise();low+=(r-low)*.18;d[i]=fn(t,len,r,low);peak=Math.max(peak,Math.abs(d[i]))}
  for(let i=0;i<d.length;i++)d[i]*=.9/peak;return d}
const SOUNDS={
  engine:()=>render(1,(t,l,r,w)=>saw(t*110)*.6+saw(t*220+sine(t*55)*.1)*.45+saw(t*331)*.2+w*.4*(.6+.4*sine(t*55))),
  screech:()=>render(1,(t,l,r,w)=>(r-w)*.5+sine(t*1180+sine(t*13)*1.4)*.4+sine(t*1530+sine(t*9))*.22),
  nitro:()=>render(1.1,(t,l,r,w)=>(r*.6+w*2+saw(t*(200+500*t))*.3)*Math.min(1,t/.08)*(1-t/l)),
  crash:()=>render(.45,(t,l,r,w)=>(r*.6+w*2+sine(t*(190-150*t))+sine(t*870)*fade(t,.12))*fade(t,l,.001)),
  boom:()=>render(1,(t,l,r,w)=>(w*3+saw(t*(120-60*t))+r*fade(t,.25))*fade(t,l,.003)),
  fire:()=>render(.5,(t,l,r)=>(r*.5+saw(t*(900-900*t)))*fade(t,l)),
  pick:()=>render(.3,(t,l)=>(sine(t*880)+sine(t*1320)*(t>.1))*fade(t,l)),
  tick:()=>render(.2,(t,l)=>(sine(t*520)+sine(t*1040)*.4)*fade(t,l)),
  go:()=>render(.7,(t,l)=>(sine(t*1040)+sine(t*1560)*.5)*fade(t,l,.01)),
  music:()=>render(3.84,(t,l,r,w)=>{const beat=.48,step=beat/2,s=Math.floor(t/step),x=t-s*step,b=t%beat;
    const bass=[55,55,65.4,55,73.4,73.4,65.4,49][Math.floor(t/beat)%8];
    const lead=[440,523,659,523,440,392,440,659,587,523,440,523,392,440,330,392][s%16];
    return sine(b*(150-220*b))*fade(b,.25,.002)*1.2+saw(t*bass*2)*.35*fade(x,step*1.4)+sine(t*lead)*.22*fade(x,step)+(s%2?(r-w)*.25*fade(x,.07,.001):0)})
};
let out,buf={},loops={};
function ac(){try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume();
  if(!out){out=audio.createDynamicsCompressor();out.connect(audio.destination)}return audio}catch(e){return null}}
function play(name,vol=.6,rate=1,loop=false){const a=ac();if(!a)return null;try{
  if(!buf[name]){const d=SOUNDS[name](),b=a.createBuffer(1,d.length,RATE);b.getChannelData(0).set(d);buf[name]=b}
  const src=a.createBufferSource(),g=a.createGain();src.buffer=buf[name];src.playbackRate.value=rate;src.loop=loop;g.gain.value=vol;
  src.connect(g);g.connect(out);src.start();return{src,g}}catch(e){return null}}
function hum(name,vol,rate=1){ // a looping sound whose volume and pitch follow the car
  let l=loops[name];if(!l){if(vol<=0)return;l=loops[name]=play(name,vol,rate,true);if(!l)return}
  l.g.gain.value=vol;l.src.playbackRate.value=rate}
function quiet(){for(const k in loops){try{loops[k].src.stop()}catch(e){}}loops={}}

// ---- 3D ----
const VS=`attribute vec3 p,n,c;attribute float e;uniform mat4 vp,model;uniform vec3 eye;uniform float flat_,shine;
varying vec4 col;varying float fog;
void main(){vec4 w=model*vec4(p,1.);fog=clamp((length(eye-w.xyz)-60.)/150.,0.,1.);gl_Position=vp*w;
if(flat_>.5){col=vec4(c,e);return;}
vec3 nn=normalize(mat3(model)*n),v=normalize(eye-w.xyz);if(dot(nn,v)<0.)nn=-nn;vec3 L=normalize(vec3(-.45,.75,.35));
vec3 lit=c*(.42+.62*max(dot(nn,L),0.)+.14*max(nn.y,0.));
float spec=pow(max(dot(nn,normalize(L+v)),0.),28.)*shine, rim=pow(1.-max(dot(nn,v),0.),3.)*shine;
lit+=vec3(1.,.93,.85)*spec*.7+vec3(.9,.45,.6)*rim*.3;
col=vec4(mix(lit,c,e),1.);}`;
const FS=`precision mediump float;uniform vec3 sky;varying vec4 col;varying float fog;
void main(){gl_FragColor=vec4(mix(col.rgb,sky,fog),col.a);}`;
const cv=R('racecv'),hud=R('racehud'),ctx=hud.getContext('2d');
let gl,prog,U,A,world,shadow,models={},dyn;
const SKY=hex('#e8798c');
function setup(){
  if(gl)return true;
  gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true});if(!gl)return false;
  prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
  gl.linkProgram(prog);gl.useProgram(prog);
  U={};for(const n of ['vp','model','eye','sky','flat_','shine'])U[n]=gl.getUniformLocation(prog,n);
  A=['p','n','c','e'].map(n=>gl.getAttribLocation(prog,n));
  gl.enable(gl.DEPTH_TEST);dyn=gl.createBuffer();
  buildWorld();
  shadow=quadsMesh(d=>{for(let i=0;i<20;i++){const a=i/20*6.283,b=(i+1)/20*6.283;for(const p of [[0,0],[Math.cos(a)*1.25,Math.sin(a)*2.4],[Math.cos(b)*1.25,Math.sin(b)*2.4]])d.push(p[0],.06,p[1],0,1,0,0,0,0,p[0]||p[1]?.15:.6)}});
  return true;
}
function buffer(arr){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);return{b,n:arr.length/10}}
function quadsMesh(fill){const d=[];fill(d);return buffer(d)}
function bind(b){gl.bindBuffer(gl.ARRAY_BUFFER,b);[[0,3,0],[1,3,12],[2,3,24],[3,1,36]].forEach(([i,s,o])=>{gl.enableVertexAttribArray(A[i]);gl.vertexAttribPointer(A[i],s,gl.FLOAT,false,40,o)})}
function put(m,model){bind(m.b);gl.uniformMatrix4fv(U.model,false,model);gl.drawArrays(gl.TRIANGLES,0,m.n)}

const mul=(a,b)=>{const r=new Float32Array(16);for(let c=0;c<4;c++)for(let w=0;w<4;w++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+w]*b[c*4+k];r[c*4+w]=s}return r};
const chain=(...m)=>m.reduce(mul);
const I=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const T=(x,y,z)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]);
const RX=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])};
const RY=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
const RZ=a=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1])};

// the whole city is one mesh, built once
function buildWorld(){
  const d=[];
  const tri=(a,b,c,col,e=0)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    for(const p of [a,b,c])d.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,col[0],col[1],col[2],e)};
  const quad=(a,b,c,e2,col,e)=>{tri(a,b,c,col,e);tri(a,c,e2,col,e)};
  const box=(x,y,z,w,h,l,yaw,col,e=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(i,j,k)=>[x+c*i*w/2+s*k*l/2,y+j*h,z-s*i*w/2+c*k*l/2];
    quad(P(-1,1,-1),P(1,1,-1),P(1,1,1),P(-1,1,1),col,e);
    for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])quad(P(a[0],0,a[1]),P(b[0],0,b[1]),P(b[0],1,b[1]),P(a[0],1,a[1]),col,e)};
  const G=(x,z,y=0)=>[x,y,z];
  quad(G(-260,-360,-.05),G(420,-360,-.05),G(420,360,-.05),G(-260,360,-.05),hex('#3b3358'));
  const road=hex('#2b2b36'),road2=hex('#30303c'),white=hex('#f4f4f4'),red=hex('#e23b3b'),yellow=hex('#ffc94d'),wall=hex('#8d8aa8');
  for(let i=0;i<N;i++){
    const P=(j,off,y=0)=>{const p=at(j,off);return[p.x,y,p.z]};
    const strip=(o1,o2,y,col,e)=>quad(P(i,o1,y),P(i,o2,y),P(i+1,o2,y),P(i+1,o1,y),col,e);
    strip(-HALF,HALF,.01,i%8<4?road:road2);
    if(i%6<3)strip(-.15,.15,.03,white,.3);
    const curb=Math.abs(PATH[i].bend)>.16?(i%4<2?red:white):yellow;
    strip(-HALF,-HALF+.6,.04,curb,.2);strip(HALF-.6,HALF,.04,curb,.2);
    for(const s of [-1,1]){const o=s*(HALF+.5);
      quad(P(i,o,0),P(i+1,o,0),P(i+1,o,.8),P(i,o,.8),i%10<5?wall:hex('#a5a1c4'));
      quad(P(i,o,.8),P(i+1,o,.8),P(i+1,o,.95),P(i,o,.95),s<0?hex('#35f4ff'):hex('#ff2fd0'),.9);}
  }
  for(let i=0;i<8;i++)for(let j=0;j<2;j++){const p=at(j*1,-HALF+1.06+i*2.12+0);box(p.x,.02,p.z,2.12,.02,1.6,p.h,(i+j)%2?white:hex('#111111'),.4)}
  // start gate
  {const p=PATH[0];for(const s of [-1,1]){const q=at(0,s*(HALF+1));box(q.x,0,q.z,.8,7,.8,p.h,hex('#d9d6ee'))}
    box(p.x,6,p.z,(HALF+1)*2,1.4,.5,p.h,hex('#1c1740'));for(let i=0;i<9;i++){const q=at(0,-8+i*2);box(q.x,6.4,q.z,1,.6,.56,p.h,i%2?yellow:hex('#ff2fd0'),.9)}}
  // buildings, lamps and palms, never on the road
  let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const free=(x,z,r)=>PATH.every(p=>(p.x-x)**2+(p.z-z)**2>(HALF+r)**2),placed=[];
  const walls=['#4a3f78','#5b3a68','#2f4a78','#3a3a66','#6a4466'].map(hex),lights=['#ffd36b','#8fe8ff','#ff8fd8'].map(hex);
  for(let i=0;i<N;i+=7)for(const s of [-1,1]){
    const w=rand()*7+7,h=rand()*rand()*30+7,p=at(i,s*(HALF+8+rand()*12+w/2));
    if(!free(p.x,p.z,w*.75+2)||placed.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<(q.w+w)*.62))continue;
    placed.push({x:p.x,z:p.z,w});const yaw=p.h,col=walls[rand()*walls.length|0],lit=lights[rand()*3|0];
    box(p.x,0,p.z,w,h,w,yaw,col);box(p.x,h,p.z,w*.5,1.2,w*.5,yaw,col);
    for(let y=2.5;y<h-2;y+=3.6)if(rand()<.8)box(p.x,y,p.z,w+.1,.8,w*.7,yaw,lit,.75);
  }
  for(let i=4;i<N;i+=16){const s=(i/16|0)%2?1:-1,p=at(i,s*(HALF+2.2));
    if(!free(p.x,p.z,1.5))continue;
    box(p.x,0,p.z,.3,6,.3,p.h,hex('#222033'));box(p.x,6,p.z,1.6,.35,.6,p.h,yellow,1);
    const q=at(i+8,-s*(HALF+3));if(free(q.x,q.z,1.5)){box(q.x,0,q.z,.5,5,.5,0,hex('#6b4a3a'));
      for(let k=0;k<6;k++){const a=k*1.047;tri([q.x,5.6,q.z],[q.x+Math.sin(a-.3)*2,5,q.z+Math.cos(a-.3)*2],[q.x+Math.sin(a)*3.2,4,q.z+Math.cos(a)*3.2],hex('#1f9e6a'));
        tri([q.x,5.6,q.z],[q.x+Math.sin(a)*3.2,4,q.z+Math.cos(a)*3.2],[q.x+Math.sin(a+.3)*2,5,q.z+Math.cos(a+.3)*2],hex('#27b87a'))}}
  }
  world=buffer(d);
}

// car meshes: smooth normals, the four wheels separate so they can spin and steer
const SCALE=2.25;
function carModel(key,body){
  const id=key+body;if(models[id])return models[id];
  const car=CARS[key],bin=atob(window.CARBIN[key]),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
  const q=new Int16Array(u.buffer),count=q.length/4,[fx,rx,wy,wr]=car.w;
  const pal=car.pal.map((c,i)=>hex(i===0?body:c));
  const pos=i=>[q[i*4+2]/10000*SCALE,(q[i*4+1]/10000-(wy-wr))*SCALE,-q[i*4]/10000*SCALE];
  const faces=[],sum=new Map(),keyOf=i=>q[i*4]+','+q[i*4+1]+','+q[i*4+2];
  for(let t=0;t<count/3;t++){const a=pos(t*3),b=pos(t*3+1),c=pos(t*3+2),v=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>c[k]-a[k]);
    const n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];faces.push(n);
    for(let k=0;k<3;k++){const h=keyOf(t*3+k);let s=sum.get(h);if(!s)sum.set(h,s=[]);s.push(n)}}
  const parts=[[],[],[],[],[]];
  for(let t=0;t<count/3;t++){const f=faces[t],fl=Math.hypot(...f)||1;
    for(let k=0;k<3;k++){const i=t*3+k,code=q[i*4+3],col=code%16,g=code>>4;let x=0,y=0,z=0;
      for(const m of sum.get(keyOf(i))){const d=(m[0]*f[0]+m[1]*f[1]+m[2]*f[2])/(fl*(Math.hypot(...m)||1));if(d>.55){x+=m[0];y+=m[1];z+=m[2]}}
      const l=Math.hypot(x,y,z)||1,p=pos(i),c=pal[col];parts[g].push(p[0],p[1],p[2],x/l,y/l,z/l,c[0],c[1],c[2],GLOW[col])}}
  const track=[0,0,0,0,0];
  for(let g=1;g<5;g++){const d=parts[g];let lo=1e9,hi=-1e9;for(let i=0;i<d.length;i+=10){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i])}track[g]=(lo+hi)/2}
  return models[id]={meshes:parts.map(buffer),hubs:[null,...[1,2,3,4].map(g=>[track[g],wr*SCALE,-(g<3?fx:rx)*SCALE])]};
}

// ---- race ----
let G=null,on=false,last=0,raf=0,W=0,H=0,dpr=1,link=null; // link: {host} when racing a friend
const input={left:0,right:0,brake:0,nitro:0};
const net=m=>{if(link)send({t:'r',...m})};

function car(key,body,slot,human){
  const i=(N-6-Math.floor(slot/2)*5)%N,p=at(i,slot%2?3.5:-3.5);
  return{key,body,human,x:p.x,z:p.z,h:p.h,vx:0,vz:0,idx:i,total:i-N,drift:0,driftTime:0,slip:0,steer:0,brake:0,nitro:40,boost:0,spin:0,shield:0,item:null,wheel:0,roll:0,pitch:0,
    lane:rnd(-4,4),skill:rnd(.9,.99),done:0,brain:0,hitCool:0};
}
function stats(c){const s=CARS[c.key],mine=c===G.me;
  return{max:s.speed+(mine?prof.engine*1.2:0),accel:s.accel+(mine?prof.engine:0),turn:s.turn,tank:100,fill:1+(mine?prof.nitro*.2:0)}}
function start(guestCar){
  ac();quiet();
  G={time:0,count:3.6,over:false,cars:[],smoke:[],skids:[],shots:[],oil:[],boxes:[],msg:'',msgT:0,shake:0,cam:null,lap:1,netT:0,lastTick:4,score:0,stats:{drift:0}};
  if(link){
    const mine={k:prof.car,b:paintOf(prof.car)},other={...(guestCar||{k:'apex',b:CARS.apex.pal[0]})};
    if(other.k===mine.k&&other.b===mine.b)other.b=CARS[other.k].alt[0]; // so the two cars can be told apart
    G.me=car(mine.k,mine.b,link.host?0:1,true);G.other=car(other.k,other.b,link.host?1:0,false);G.other.remote=true;G.cars=[G.me,G.other];
  }else{
    G.me=car(prof.car,paintOf(prof.car),3,true);
    const rivals=KEYS.filter(k=>k!==prof.car);
    G.cars=[...rivals.map((k,i)=>car(k,CARS[k].pal[0],i,false)),G.me];
  }
  for(const f of [.12,.3,.47,.63,.82])for(const off of [-4,0,4]){const p=at(f*N,off);G.boxes.push({x:p.x,z:p.z,t:0})}
  R('raceend').hidden=true;R('racewait').hidden=true;
}
function say(t,d=1.4){G.msg=t;G.msgT=d}
function hit(c,why){
  if(c.shield>0){c.shield=0;return}
  if(c.spin>0)return;c.spin=1.1;c.vx*=.35;c.vz*=.35;
  if(c===G.me){G.shake=.7;say(why,1.5)}play(why==='زيت!'?'screech':'boom',c===G.me?.8:.35);
}
function useItem(c){
  const it=c.item;if(!it||G.count>0)return;c.item=null;
  if(it==='shield'){c.shield=6;if(c===G.me)play('pick',.6,.7)}
  else if(it==='oil'){const o={x:c.x-Math.sin(c.h)*4,z:c.z-Math.cos(c.h)*4,t:14};G.oil.push(o);if(c===G.me)net({k:'oil',x:o.x,z:o.z})}
  else{G.shots.push({i:c.idx+3,off:side(c),by:c,t:3});play('fire',c===G.me?.7:.3);if(c===G.me)net({k:'rocket',i:c.idx+3,off:side(c)})}
}
const side=c=>{const p=PATH[c.idx];return(c.x-p.x)*p.rx+(c.z-p.z)*p.rz};

// one car, one step
function drive(c,dt,steer,gas,brake,nitro){
  const s=stats(c),fx=Math.sin(c.h),fz=Math.cos(c.h),rx=-fz,rz=fx;
  let vf=c.vx*fx+c.vz*fz,vr=c.vx*rx+c.vz*rz;
  if(c.spin>0){c.spin-=dt;c.h+=dt*11;c.vx*=1-dt*1.2;c.vz*=1-dt*1.2;c.drift=0;steer=0}
  else{
    const want=brake&&steer&&vf>11;
    if(want&&!c.drift){c.drift=Math.sign(steer);c.driftTime=0}
    if(c.drift&&(vf<8||(!brake&&(!steer||Math.sign(steer)!==c.drift)))){
      if(c.driftTime>.8){c.boost=Math.min(1.1,c.driftTime*.6);if(c===G.me){play('nitro',.5,1.3);say('دريفت رهيب! +'+Math.round(c.driftTime*100),1.2);G.stats.drift+=Math.round(c.driftTime*100)}}
      c.drift=0}
    if(c.drift){c.driftTime+=dt;c.nitro=Math.min(100,c.nitro+24*s.fill*dt)}
    c.nitro=Math.min(100,c.nitro+2.5*s.fill*dt);
    const burn=nitro&&c.nitro>1;if(burn){c.nitro-=32*dt;if(!c.burning&&c===G.me)play('nitro',.7)}c.burning=burn;
    c.boost=Math.max(0,c.boost-dt);
    const top=s.max*(burn?1.38:c.boost>0?1.22:1);
    if(brake&&!c.drift)vf-=Math.sign(vf)*Math.min(Math.abs(vf),24*dt);
    else if(gas)vf+=(vf<top?s.accel*(burn?1.9:1)*(1.15-clamp(vf/top,0,1)*.75):-12)*dt;
    if(c.drift)vf-=brake?3.5*dt:0;
    const grab=clamp(Math.abs(vf)/10,0,1)*(1-.28*clamp(vf/s.max,0,1));
    const rate=c.drift?(1.25+.95*(steer===c.drift?1:steer?-.3:.35))*c.drift:steer*2.15*grab*s.turn;
    c.h-=rate*dt*(c.drift?s.turn:1);
    vr*=Math.exp(-(c.drift?1.9:9)*dt);
    c.vx=fx*vf+rx*vr;c.vz=fz*vf+rz*vr;
    if(c.drift){ // keep speed while sliding sideways
      const v=Math.hypot(c.vx,c.vz),t=Math.max(v,Math.min(top*.86,v+9*dt));if(v>1){c.vx*=t/v;c.vz*=t/v}}
  }
  c.x+=c.vx*dt;c.z+=c.vz*dt;
  // walls
  c.idx=nearIndex(c.x,c.z,c.idx);const p=PATH[c.idx];const off=side(c),lim=HALF-1.1;
  c.hitCool-=dt;
  if(Math.abs(off)>lim){const s2=Math.sign(off),out=(c.vx*p.rx+c.vz*p.rz)*s2;
    c.x-=p.rx*(off-s2*lim);c.z-=p.rz*(off-s2*lim);
    if(out>0){c.vx-=p.rx*s2*out*1.35;c.vz-=p.rz*s2*out*1.35;const k=1-Math.min(.35,out*.022);c.vx*=k;c.vz*=k;
      if(out>6&&c.hitCool<=0){c.hitCool=.5;if(c===G.me){play('crash',.8);G.shake=.35}for(let i=0;i<9;i++)G.smoke.push({x:c.x+p.rx*s2,y:.6,z:c.z+p.rz*s2,vx:rnd(-5,5),vy:rnd(1,6),vz:rnd(-5,5),t:.35,T:.35,s:.14,col:[1,.8,.3]})}}
    // glide along the wall instead of sticking to it
    const along=Math.abs(angle(c.h-p.h))<1.57?p.h:p.h+3.1416;if(!c.drift)c.h+=angle(along-c.h)*Math.min(1,dt*2.5)}
  c.steer=lerp(c.steer,steer,Math.min(1,dt*10));c.brake=brake?1:0;
}
function progress(c){
  let d=c.idx-((c.total%N)+N)%N;if(d>N/2)d-=N;if(d<-N/2)d+=N;c.total+=d;
  if(!c.done&&c.total>=LAPS*N){c.done=G.time;if(c===G.me){finish()}}
}
function ai(c,dt){
  const v=Math.hypot(c.vx,c.vz),look=at(c.idx+7+v*.32,c.lane),sharp=Math.abs(at(c.idx+9+v*.5).bend);
  const diff=angle(Math.atan2(look.x-c.x,look.z-c.z)-c.h),steer=clamp(-diff*2.6,-1,1);
  const gap=clamp((G.me.total-c.total)/N*1.6,-.13,.12);
  const limit=CARS[c.key].speed*(c.skill+gap)*(1-clamp(sharp-.3,0,.6)*.38);
  c.brain-=dt;if(c.brain<=0){c.brain=rnd(1.5,3.5);c.lane=rnd(-4.5,4.5);if(c.item&&Math.random()<.7)useItem(c)}
  const slide=(c.drift||Math.abs(diff)>.3)&&sharp>.5&&v>18&&Math.abs(steer)>.35;
  drive(c,dt,slide?Math.sign(steer):steer,v<limit,slide||v>limit+5,sharp<.15&&c.nitro>60&&gap>0);
}
function effects(c,dt){
  const v=Math.hypot(c.vx,c.vz),fx=Math.sin(c.h),fz=Math.cos(c.h);
  const lateral=Math.abs(c.vx*-fz+c.vz*fx),skid=(c.drift||lateral>5||(c.brake&&v>14)||c.spin>0)&&v>4;
  c.skid=skid;
  c.slip=lerp(c.slip,c.drift?-c.drift*.55:0,Math.min(1,dt*7));
  c.roll=lerp(c.roll,-(c.drift?c.drift*1.3:c.steer)*clamp(v/30,0,1)*.085,Math.min(1,dt*8));
  c.pitch=lerp(c.pitch,c.brake&&v>5?.06:c.burning?-.045:0,Math.min(1,dt*7));
  c.wheel+=v*dt*2.4;
  if(!skid)c.lastSkid=null;
  else{const h=c.h+c.slip,s=Math.sin(h),k=Math.cos(h),w=[-1,1].map(q=>({x:c.x-s*1.3+-k*q*.82,z:c.z-k*1.3+s*q*.82}));
    if(c.lastSkid&&Math.hypot(w[0].x-c.lastSkid[0].x,w[0].z-c.lastSkid[0].z)>.35){
      for(let i=0;i<2;i++)G.skids.push([c.lastSkid[i],w[i]]);c.lastSkid=w;if(G.skids.length>320)G.skids.splice(0,G.skids.length-320)}
    else if(!c.lastSkid)c.lastSkid=w;
    const spark=c.drift&&c.driftTime>.8;
    for(const p of w){if(Math.random()<dt*22)G.smoke.push({x:p.x+rnd(-.2,.2),y:.3,z:p.z+rnd(-.2,.2),vx:c.vx*.15+rnd(-1,1),vy:rnd(.6,2),vz:c.vz*.15+rnd(-1,1),t:.8,T:.8,s:.5,grow:2,col:[.93,.9,.95]});
      if(spark&&Math.random()<dt*30)G.smoke.push({x:p.x,y:.25,z:p.z,vx:c.vx*.6+rnd(-4,4),vy:rnd(1,4),vz:c.vz*.6+rnd(-4,4),t:.25,T:.25,s:.12,col:c.driftTime>1.6?[1,.3,.9]:[.3,.95,1]})}}
  if(c.burning||c.boost>0){const h=c.h+c.slip;for(const q of [-.4,.4])if(Math.random()<dt*40){const s=Math.sin(h),k=Math.cos(h);
    G.smoke.push({x:c.x-s*2.2-k*q,y:.6,z:c.z-k*2.2+s*q,vx:c.vx*.8,vy:rnd(-.3,.3),vz:c.vz*.8,t:.16,T:.16,s:.3,col:c.burning?[.3,.8,1]:[1,.6,.15]})}}
}
function update(dt){
  if(G.count>0){
    G.count-=dt;const n=Math.ceil(G.count-.6);if(n!==G.lastTick){G.lastTick=n;if(n>0&&n<=3)play('tick',.8);else if(n<=0){play('go',.8);say('انطلق!',1)}}
    if(G.count>.6){sounds();return}
    G.count=0;
  }else G.time+=dt;
  const me=G.me;
  for(const c of G.cars){
    if(c.remote){c.x+=c.vx*dt;c.z+=c.vz*dt;if(c.to){c.x=lerp(c.x,c.to.x+c.vx*(c.age+=dt),Math.min(1,dt*5));c.z=lerp(c.z,c.to.z+c.vz*c.age,Math.min(1,dt*5));c.h+=angle(c.to.h-c.h)*Math.min(1,dt*9)}c.idx=nearIndex(c.x,c.z,c.idx)}
    else if(c===me&&!me.done)drive(c,dt,(input.right?1:0)-(input.left?1:0),true,!!input.brake,!!input.nitro);
    else ai(c,dt);
    if(!c.remote)progress(c);
    c.shield-=dt;effects(c,dt);
  }
  for(let i=0;i<G.cars.length;i++)for(let j=i+1;j<G.cars.length;j++){const a=G.cars[i],b=G.cars[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<2.6&&d>.01){const nx=dx/d,nz=dz/d,push=(2.6-d)/2,rel=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;
      for(const [c,s] of [[a,-1],[b,1]])if(!c.remote){c.x+=nx*push*s;c.z+=nz*push*s;if(rel>0){c.vx+=nx*rel*.5*s;c.vz+=nz*rel*.5*s}}
      if(rel>7&&(a===me||b===me)&&me.hitCool<=0){me.hitCool=.5;play('crash',.6);G.shake=.25}}}
  for(const b of G.boxes){if(b.t>0){b.t-=dt;continue}
    for(const c of G.cars)if(Math.hypot(c.x-b.x,c.z-b.z)<2.2){b.t=4;if(!c.item&&!c.remote){const all=['rocket','shield','oil','rocket'];c.item=all[Math.random()*all.length|0];if(c===me)play('pick',.7)}break}}
  for(const o of G.oil){o.t-=dt;for(const c of G.cars)if(!c.remote&&o.t>0&&Math.hypot(c.x-o.x,c.z-o.z)<1.8){o.t=0;hit(c,'زيت!')}}
  G.oil=G.oil.filter(o=>o.t>0);
  for(const s of G.shots){s.t-=dt;s.i+=dt*30;
    const near=G.cars.filter(c=>c!==s.by).find(c=>{const d=((c.idx-s.i)%N+N)%N;return d<12});
    if(near)s.off=lerp(s.off,side(near),Math.min(1,dt*5));
    const k=Math.floor(s.i),f=s.i-k,a=at(k,s.off),b=at(k+1,s.off);s.x=lerp(a.x,b.x,f);s.z=lerp(a.z,b.z,f);s.h=a.h;
    G.smoke.push({x:s.x,y:.9,z:s.z,vx:0,vy:.5,vz:0,t:.3,T:.3,s:.3,col:[1,.6,.2]});
    for(const c of G.cars)if(c!==s.by&&s.t>0&&Math.hypot(c.x-s.x,c.z-s.z)<2.4){s.t=0;for(let i=0;i<20;i++)G.smoke.push({x:c.x,y:1,z:c.z,vx:rnd(-8,8),vy:rnd(0,8),vz:rnd(-8,8),t:.6,T:.6,s:.5,col:[1,rnd(.3,.8),.1]});if(!c.remote)hit(c,'صاروخ!')}}
  G.shots=G.shots.filter(s=>s.t>0);
  for(const p of G.smoke){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=1-dt*1.5;p.vz*=1-dt*1.5}
  G.smoke=G.smoke.filter(p=>p.t>0);if(G.smoke.length>260)G.smoke.splice(0,G.smoke.length-260);
  const lap=clamp(Math.floor(me.total/N)+1,1,LAPS);if(lap>G.lap){G.lap=lap;play('pick',.8,1.4);say(lap===LAPS?'آخر لفة!':'لفة '+lap,1.6)}
  G.msgT-=dt;G.shake=Math.max(0,G.shake-dt);
  if(link&&(G.netT-=dt)<=0){G.netT=.1;const r=v=>Math.round(v*100)/100;
    net({k:'p',x:r(me.x),z:r(me.z),h:r(me.h),vx:r(me.vx),vz:r(me.vz),n:Math.round(me.total),d:me.drift,s:r(me.steer),f:(me.brake?1:0)|(me.burning?2:0)|(me.shield>0?4:0)|(me.spin>0?8:0),done:r(me.done)})}
  sounds();
}
function sounds(){
  const me=G.me,v=Math.hypot(me.vx,me.vz);
  if(G.over){quiet();return}
  const gear=Math.min(4,Math.floor(v/9)),rev=G.count>.6?(input.nitro||input.brake?1.5:.7):.65+(v-gear*9)/22+gear*.17+(me.burning?.2:0);
  hum('engine',.32,clamp(rev,.6,2.2));hum('screech',me.skid?.28:0,me.drift?1:.85);hum('music',.3);
}
const rank=()=>1+G.cars.filter(c=>c!==G.me&&(c.done?!G.me.done||c.done<G.me.done:!G.me.done&&c.total>G.me.total)).length;
function finish(){
  const place=rank(),win=place===1,gain=[120,70,45,30][place-1]+Math.min(80,Math.round(G.stats.drift/20));
  G.over=true;prof.coins+=gain;if(win)prof.wins++;keep();quiet();beep(win?[523,659,784,1047]:[392,330,262]);
  input.left=input.right=input.brake=input.nitro=0;
  R('racetitle').textContent=win?'🏆 إنت الأول!':'المركز '+place;
  R('racetext').textContent='الزمن '+G.me.done.toFixed(1)+' ث • دريفت '+G.stats.drift+' • كسبت '+gain+' 🪙';
  R('raceagain').textContent='سباق تاني';R('raceagain').disabled=false;R('raceend').hidden=false;
}

// a friend's messages
function message(m){
  if(!link)return;
  if(m.k==='car'&&link.host){link.guest={k:CARS[m.c]?m.c:'velocity',b:/^#[0-9a-f]{6}$/i.test(m.b)?m.b:CARS.velocity.pal[0]};
    if(!G||m.again)go()}
  else if(m.k==='go'&&!link.host){link.ready=true;clearInterval(link.ping);start({k:CARS[m.c]?m.c:'velocity',b:/^#[0-9a-f]{6}$/i.test(m.b)?m.b:CARS.velocity.pal[0]})}
  else if(!G)return;
  else if(m.k==='p'&&[m.x,m.z,m.h,m.vx,m.vz,m.n].every(Number.isFinite)){const c=G.other;c.to={x:m.x,z:m.z,h:m.h};c.age=0;c.vx=m.vx;c.vz=m.vz;c.total=m.n;c.drift=m.d;c.steer=m.s||0;c.brake=m.f&1;c.burning=!!(m.f&2);c.shield=m.f&4?1:0;c.spin=m.f&8?.2:0;c.done=m.done||0}
  else if(m.k==='oil')G.oil.push({x:+m.x,z:+m.z,t:14});
  else if(m.k==='rocket'){G.shots.push({i:+m.i,off:+m.off,by:G.other,t:3});play('fire',.4)}
}
function go(){const g=link.guest;send({t:'r',k:'go',c:prof.car,b:paintOf(prof.car)});start(g)}

// ---- drawing ----
function perspective(fov,asp,n,f){const t=1/Math.tan(fov/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
function lookAt(e,t){let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);
  let x=[z[2],0,-z[0]];l=Math.hypot(...x)||1;x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])}
let vp;
function project(x,y,z){const m=vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<1)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)*W/2,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*H/2]}
function drawCar(c){
  const m=carModel(c.key,c.body),bounce=Math.sin(c.wheel*.7)*.015;
  const ground=chain(T(c.x,0,c.z),RY(c.h+c.slip));
  const base=chain(ground,T(0,bounce,0),RZ(c.roll),RX(c.pitch));
  put(m.meshes[0],base);
  for(let g=1;g<5;g++){const [x,y,z]=m.hubs[g];
    put(m.meshes[g],chain(ground,T(x,y,z),RY(g<3?-c.steer*(c.drift?-.55:.45):0),RX(c.wheel),T(-x,-y,-z)))}
}
function draw(dt){
  const me=G.me,v=Math.hypot(me.vx,me.vz);
  // the camera follows where the car is going, so a drift shows the car sideways
  const move=v>6?Math.atan2(me.vx,me.vz):me.h,want=me.spin>0||Math.cos(move-me.h)<0?move:move+angle(me.h-move)*.3;
  if(!G.cam)G.cam={a:me.h,d:9};
  G.cam.a+=angle(want-G.cam.a)*Math.min(1,dt*5);G.cam.d=lerp(G.cam.d,9+(me.burning?1.6:0)+(me.drift?.8:0),Math.min(1,dt*4));
  const intro=clamp((G.count-.6)/3,0,1),a=G.cam.a+intro*2.4,sh=G.shake*.5;
  const eye=[me.x-Math.sin(a)*G.cam.d+rnd(-sh,sh),3.7+intro*.5+rnd(-sh,sh),me.z-Math.cos(a)*G.cam.d+rnd(-sh,sh)];
  const fov=clamp(1.0+v/230+(me.burning?.12:0),1,1.35),asp=W/H;
  vp=mul(perspective(asp>1?fov*.82:fov*1.25,asp,.5,420),lookAt(eye,[me.x+Math.sin(a)*4*(1-intro),1.3,me.z+Math.cos(a)*4*(1-intro)]));
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.sky,SKY);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,0);put(world,I);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  // skid marks and shadows
  const d=[];
  const V=(x,y,z,col,al)=>d.push(x,y,z,0,1,0,col[0],col[1],col[2],al);
  const quad=(p,col,al)=>{for(const i of [0,1,2,0,2,3])V(p[i][0],p[i][1],p[i][2],col,al)};
  for(const [a1,b] of G.skids){const dx=b.x-a1.x,dz=b.z-a1.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*.18,nz=dx/l*.18;
    quad([[a1.x+nx,.07,a1.z+nz],[a1.x-nx,.07,a1.z-nz],[b.x-nx,.07,b.z-nz],[b.x+nx,.07,b.z+nz]],[.03,.02,.04],.72)}
  for(const o of G.oil)for(let i=0;i<12;i++){const a1=i/12*6.283,b=(i+1)/12*6.283;V(o.x,.08,o.z,[.02,.02,.02],.9);V(o.x+Math.cos(a1)*1.7,.08,o.z+Math.sin(a1)*1.7,[.1,.05,.15],.8);V(o.x+Math.cos(b)*1.7,.08,o.z+Math.sin(b)*1.7,[.1,.05,.15],.8)}
  const flush=()=>{if(!d.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);bind(dyn);gl.uniformMatrix4fv(U.model,false,I);gl.drawArrays(gl.TRIANGLES,0,d.length/10);d.length=0};
  flush();
  for(const c of G.cars)put(shadow,chain(T(c.x,0,c.z),RY(c.h+c.slip)));
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,1);
  for(const c of G.cars)drawCar(c);
  // boxes, rockets
  gl.uniform1f(U.flat_,1);
  const cube=(x,y,z,s,l,yaw,tilt,cols,al)=>{const m=chain(T(x,y,z),RY(yaw),RX(tilt)),P=(i,j,k)=>[m[0]*i*s+m[4]*j*s+m[8]*k*l+m[12],m[1]*i*s+m[5]*j*s+m[9]*k*l+m[13],m[2]*i*s+m[6]*j*s+m[10]*k*l+m[14]];
    [[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]
      .forEach((f,n)=>quad(f.map(q=>P(...q)),cols[n%cols.length],al))};
  const spin=performance.now()/600;
  for(const s of G.shots)if(s.x!==undefined)cube(s.x,.9,s.z,.22,.9,s.h,0,[[1,.25,.2],[1,.8,.2],[.9,.9,.9]],1);
  gl.enable(gl.BLEND);
  for(const b of G.boxes)if(b.t<=0)cube(b.x,1.2+Math.sin(spin*3+b.x)*.15,b.z,.6,.6,spin,.6,[[1,.82,.25],[1,.35,.85],[.25,.95,1]],.82);
  flush();
  gl.depthMask(false);
  const rx=-Math.cos(a),rz=Math.sin(a);
  for(const c of G.cars)if(c.shield>0)cube(c.x,1,c.z,1.7,2.7,c.h,0,[[.3,.9,1]],.18);
  for(const p of G.smoke){const k=p.t/p.T,s=p.s*(1+(p.grow||0)*(1-k));
    const al=p.grow?k*.5:k; // a soft round puff
    for(let i=0;i<8;i++){const a1=i*.7854,a2=a1+.7854;V(p.x,p.y,p.z,p.col,al);
      for(const q of [a1,a2])V(p.x+rx*s*Math.cos(q),p.y+s*Math.sin(q),p.z+rz*s*Math.cos(q),p.col,0)}}
  flush();
  drawHud(v);
}
// ---- screen buttons ----
function buttons(){
  const u=Math.min(W,H*1.9),r=clamp(u*.066,28,52);
  return{left:{x:r*1.35,y:H-r*1.5,r:r*1.15},right:{x:r*4,y:H-r*1.5,r:r*1.15},
    brake:{x:W-r*1.45,y:H-r*1.45,r:r*1.2},nitro:{x:W-r*4,y:H-r*1.2,r:r*.95},item:{x:W-r*1.5,y:H-r*4.1,r:r*.9}};
}
function circle(x,y,r,fill,stroke){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function text(t,x,y,size,col='#fff',align='center'){ctx.font='bold '+size+'px sans-serif';ctx.textAlign=align;ctx.lineWidth=Math.max(2,size/7);ctx.strokeStyle='#000b';ctx.strokeText(t,x,y);ctx.fillStyle=col;ctx.fillText(t,x,y)}
function drawHud(v){
  const me=G.me,b=buttons();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  if(v>30||me.burning){ctx.strokeStyle='#ffffff55';ctx.lineWidth=2;for(let i=0;i<14;i++){const a=rnd(0,6.283),r=rnd(.34,.5)*Math.hypot(W,H),x=W/2+Math.cos(a)*r,y=H/2+Math.sin(a)*r;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*45,y+Math.sin(a)*45);ctx.stroke()}}
  text(rank()+'/'+G.cars.length,W-16,40,34,'#ffc94d','right');text('لفة '+G.lap+'/'+LAPS,W-16,64,15,'#fff','right');text(G.time.toFixed(1),W-16,86,14,'#bfe9ff','right');
  // map
  const mx=14,my=58,ms=Math.min(.3,H/1300);
  ctx.strokeStyle='#000a';ctx.lineWidth=6;ctx.beginPath();PATH.forEach((p,i)=>{const x=mx+(250-p.x)*ms,y=my+(180-p.z)*ms;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.closePath();ctx.stroke();ctx.strokeStyle='#fff9';ctx.lineWidth=2;ctx.stroke();
  for(const c of G.cars)circle(mx+(250-c.x)*ms,my+(180-c.z)*ms,c===me?5:4,c.body,'#fff');
  // speed and nitro
  const cx=W/2;text(Math.round(v*6)+'',cx,H-20,24);text('كم/س',cx,H-7,10,'#bfe9ff');
  ctx.fillStyle='#0009';ctx.fillRect(cx-60,H-52,120,7);ctx.fillStyle=me.burning?'#fff':'#35c8ff';ctx.fillRect(cx-60,H-52,1.2*clamp(me.nitro,0,100),7);
  const btn=(o,icon,label,lit)=>{circle(o.x,o.y,o.r,lit?'#ffc94dcc':'#0007','#fff8');text(icon,o.x,o.y+o.r*.22,o.r*.7);if(label)text(label,o.x,o.y+o.r*.78,11)};
  btn(b.left,'◀','',input.left);btn(b.right,'▶','',input.right);
  btn(b.brake,'🛑','فرامل/دريفت',input.brake);btn(b.nitro,'🔥','نيترو',input.nitro);
  btn(b.item,{rocket:'🚀',shield:'🛡️',oil:'🛢️'}[me.item]||'❔','',!!me.item);
  if(link){const m=b.mic={x:W/2,y:28,r:20};circle(m.x,m.y,m.r,talking?'#d93a4a':'#0007','#fff8');text('🎤',m.x,m.y+6,17);
    const o=project(G.other.x,3,G.other.z);if(o)text(friend||'صاحبك',o[0],o[1],14,'#ffc94d')}
  if(G.count>.6&&G.count<3.6)text(Math.ceil(G.count-.6)+'',cx,H*.42,90,'#ffc94d');
  if(G.msgT>0)text(G.msg,cx,H*.3,26,'#ffc94d');
  if(G.time<7&&!G.over)text('فرامل + لفّة = دريفت',cx,H*.2,16);
  const best=link&&G.other.done&&!me.done;if(best)text('صاحبك وصل!',cx,H*.38,22,'#ff8fd8');
}
const touches=new Map();
function touched(){
  input.left=input.right=input.brake=input.nitro=0;
  for(const k of touches.values())input[k]=1;
}
function which(e){const r=hud.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,b=buttons();
  if(link&&Math.hypot(x-W/2,y-28)<26)return'mic';
  let best=null,d=1.35;for(const k in b){if(k==='mic')continue;const q=Math.hypot(x-b[k].x,y-b[k].y)/b[k].r;if(q<d){d=q;best=k}}return best}
hud.addEventListener('pointerdown',e=>{if(!G||G.over)return;ac();const k=which(e);
  if(k==='item')useItem(G.me);else if(k==='mic')talking?stopTalk():startTalk();else if(k)touches.set(e.pointerId,k);touched()});
hud.addEventListener('pointermove',e=>{if(!touches.has(e.pointerId))return;const k=which(e); // slide the thumb between left and right
  if((k==='left'||k==='right')&&(touches.get(e.pointerId)==='left'||touches.get(e.pointerId)==='right')){touches.set(e.pointerId,k);touched()}});
for(const n of ['pointerup','pointercancel','pointerleave'])hud.addEventListener(n,e=>{touches.delete(e.pointerId);touched()});

function resize(){
  W=R('race').clientWidth;H=R('race').clientHeight;dpr=Math.min(2,window.devicePixelRatio||1);
  for(const c of [cv,hud]){c.width=W*dpr;c.height=H*dpr;c.style.width=W+'px';c.style.height=H+'px'}
}
window.addEventListener('resize',()=>{if(on)resize()});
function step(dt){if(G){update(dt)}}
function frame(t){
  if(!on)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(t-last)/1000||.016);last=t;
  if(document.hidden){quiet();return}
  if(G){if(!G.over||link)update(dt);draw(dt)}
}
function open(){
  if(!setup()){R('info').textContent='الموبايل ما بيدعم الرسوم 3D';return false}
  on=true;R('menu').hidden=true;R('game').hidden=true;R('race').hidden=false;App.fullscreen?.(true);
  touches.clear();touched();resize();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame);return true;
}
function close(){
  on=false;cancelAnimationFrame(raf);quiet();G=null;if(link)clearInterval(link.ping);
  R('race').hidden=true;R('raceend').hidden=true;R('racewait').hidden=true;App.fullscreen?.(false);
}
function leave(){const was=link;close();link=null;if(was)reset();R('menu').hidden=false;garage()}
window.raceStart=()=>{link=null;if(open())start()};
// called by the connection code once two phones are linked
window.raceLink=host=>{
  if(on&&link)return;
  link={host};G=null;if(!open())return;
  ctx.clearRect(0,0,hud.width,hud.height);R('racewait').hidden=false;
  if(!host){const ask=()=>send({t:'r',k:'car',c:prof.car,b:paintOf(prof.car)});ask();link.ping=setInterval(()=>{if(link&&!link.ready)ask()},1500)}
};
window.raceMessage=message;
window.raceEnd=()=>{if(link){close();link=null;R('menu').hidden=false}};
R('raceagain').onclick=()=>{
  if(!link){start();return}
  R('raceagain').disabled=true;R('raceagain').textContent='مستني صاحبك...';
  if(link.host)go();else send({t:'r',k:'car',c:prof.car,b:paintOf(prof.car),again:true});
};
R('raceout').onclick=leave;R('raceexit').onclick=leave;
const back=window.appBack;window.appBack=()=>on?leave():back();

// ---- garage ----
function garage(){
  const box=R('cars');box.textContent='';
  for(const k of KEYS){const c=CARS[k],own=prof.own.includes(k),b=document.createElement('button');
    b.className=prof.car===k?'sel':'';b.innerHTML='<i style="background:'+paintOf(k)+'"></i><b>'+c.name+'</b><small>'+(own?'سرعة '+c.speed*6:'🔒 '+c.price+' 🪙')+'</small>';
    b.onclick=()=>{if(!own){if(prof.coins<c.price){R('carnote').textContent='محتاج '+c.price+' عملة. اكسب سباقات!';return}prof.coins-=c.price;prof.own.push(k)}prof.car=k;keep();garage()};
    box.appendChild(b)}
  R('raceinfo').textContent='🪙 '+prof.coins+' • انتصارات '+prof.wins;R('carnote').textContent='';
  const paints=R('paints');paints.textContent='';const k=prof.car;
  for(const col of [CARS[k].pal[0],...CARS[k].alt]){const id=k+col,free=col===CARS[k].pal[0]||prof.paints[id],b=document.createElement('button');
    b.style.background=col;b.className=paintOf(k)===col?'sel':'';b.textContent=free?'':'80';
    b.onclick=()=>{if(!free){if(prof.coins<80){R('carnote').textContent='اللون بـ 80 عملة';return}prof.coins-=80;prof.paints[id]=1}prof.paint[k]=col;keep();garage()};
    paints.appendChild(b)}
  for(const [id,key,label,max] of [['upengine','engine','🔧 الموتور',5],['upnitro','nitro','🔥 النيترو',5]]){
    const lv=prof[key],cost=100*(lv+1),b=R(id);b.textContent=label+' '+lv+'/'+max+(lv<max?' — '+cost+' 🪙':'');b.disabled=lv>=max||prof.coins<cost;
    b.onclick=()=>{prof.coins-=cost;prof[key]++;keep();garage()}}
}
window.raceMenu=garage;
window.raceState=()=>{if(G)G.path=at;return G};window.raceStep=step;window.raceDo={input,item:()=>useItem(G.me)};window.raceSounds=SOUNDS;
})();
