// مدينة الصحاب: عالم مفتوح (جراج، تعديلات، دراج، سباقات، دريفت، مع صاحبك)
(()=>{
const R=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rnd=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const COLOR=/^#[0-9a-f]{6}$/i;

// ---- the cars ----  palette: body, glass, carbon, neon, headlight, taillight, tyre, rim
const CARS={
  velocity:{name:'البرق الأزرق',price:0,top:200,t100:5.6,turn:.93,w:[-.56,.55,-.05,.162],pal:['#1173e6','#0c1830','#161a22','#35f4ff','#eaffff','#ff2a4a','#141418','#c9d2de']},
  apex:{name:'الفهد الأخضر',price:800,top:250,t100:4.2,turn:1,w:[-.57,.546,-.11,.157],pal:['#74d81a','#101c18','#15181a','#e8ff2a','#fffbe0','#ff3030','#141416','#3a3f46']},
  crimson:{name:'الصقر الأحمر',price:2000,top:300,t100:3.2,turn:1.06,w:[-.486,.598,-.095,.153],pal:['#c80f1e','#180d12','#171518','#ffb21e','#fff3d0','#ff2222','#141416','#d9dde2']},
  midnight:{name:'شبح الليل F1',price:4500,top:350,t100:2.3,turn:1.16,w:[-.52,.70,-.087,.122],pal:['#3b1d8f','#0d0a1a','#15141c','#ff2fd0','#f4eaff','#ff2a6a','#121216','#e5b93c']}
};
const KEYS=Object.keys(CARS);
CARS.bike={name:'الموتر',price:0,top:130,t100:5,turn:1.3,w:[-.5,.5,0,.2],pal:['#c80f1e','#111','#222','#000','#fff','#f00','#111','#ccc']};
const GLOW=[0,0,0,.8,1,.9,0,0];
const PAINTS=['#1173e6','#74d81a','#c80f1e','#3b1d8f','#f2f4f8','#15161c','#ff7a00','#ffd400','#00c2b8','#e0479e','#7a7f8c','#8a5a22'];
const RIMS=['#c9d2de','#15161c','#e5b93c','#c80f1e','#35c8ff','#f2f4f8'];
const TINTS=[['#5a7890','شفاف'],['#27384a','خفيف'],['#0c1018','غامق'],['#1a2a6a','أزرق'],['#4a1030','أحمر']];
const NEONS=['','#35f4ff','#ff2fd0','#7dff3a','#ffb21e','#ff2a4a','#8a5cff','#ffffff'];
const PARTS={engine:['🔧 الموتور',250],turbo:['🌀 التيربو',300],tires:['🛞 الكفرات',200],brakes:['🛑 الفرامل',150],nitro:['🔥 النيترو',200],weight:['🪶 تخفيف الوزن',250]};

let prof=Object.assign({coins:0,car:'velocity',own:['velocity'],looks:{},parts:{},wins:0,gear:'auto',time:'sunset',blur:'on',cam:0,best:{},steer:'buttons',sens:1,outfit:0,guns:[1],ammo:{},jobs:0},load('race',{}));
if(!prof.v18){prof.v18=1;prof.steer='buttons'}
prof.gear='auto';
if(!prof.v19){prof.v19=1;prof.radio=false;prof.clock=150;prof.cam=0;prof.log=[]}
if(!prof.v17){prof.v17=1;prof.time='auto';prof.coins+=500}
if(!prof.v15){prof.v15=1;prof.coins+=1500}
if(!CARS[prof.car])prof.car='velocity';
const keep=()=>save('race',prof);
const look=k=>Object.assign({paint:CARS[k].pal[0],rim:CARS[k].pal[7],tint:CARS[k].pal[1],neon:k==='velocity'?'#35f4ff':'',spoiler:0,size:1,height:0,camber:0,
  stripe:0,stripeColor:'#f2f4f8',lights:CARS[k].pal[4],smoke:'#ece6f2',flame:'#4dccff',splitter:0,skirts:0,scoop:0,horn:0},prof.looks[k]);
const setLook=(k,o)=>{prof.looks[k]=Object.assign(look(k),o);keep()};
const parts=k=>Object.assign({engine:0,turbo:0,tires:0,brakes:0,nitro:0,weight:0},prof.parts[k]);
function cleanLook(o){ // what a friend sends
  const k=CARS[o?.car]?o.car:'velocity',d=look(k),c=(v,x)=>COLOR.test(v)?v:x,n=(v,a,b)=>clamp(+v||0,a,b);
  return{car:k,paint:c(o?.paint,CARS[k].pal[0]),rim:c(o?.rim,CARS[k].pal[7]),tint:c(o?.tint,d.tint),neon:COLOR.test(o?.neon)?o.neon:'',spoiler:o?.spoiler?1:0,stripe:n(o?.stripe,0,4)|0,stripeColor:c(o?.stripeColor,d.stripeColor),lights:c(o?.lights,d.lights),smoke:c(o?.smoke,d.smoke),flame:c(o?.flame,d.flame),
    splitter:o?.splitter?1:0,skirts:o?.skirts?1:0,scoop:o?.scoop?1:0,horn:n(o?.horn,0,2)|0,size:n(o?.size,.85,1.25)||1,height:n(o?.height,-.12,.25),camber:n(o?.camber,0,.22)}
}
const myLook=()=>({car:prof.car,...look(prof.car)});

// ---- the city ----
const N=12, ROADS=Array.from({length:N+1},(_,i)=>-480+i*80), RW=10, EDGE=480+RW;
const ARENA={x:1200,z:0,half:11};
const blockOf=v=>clamp(Math.floor((v+480)/80),0,N-1);
const onWalk=(x,z)=>{if(Math.abs(x)>480||Math.abs(z)>480)return false;const a=(x+480)%80,b=(z+480)%80;return a>RW&&a<80-RW&&b>RW&&b<80-RW};
const KIT=window.KIT;
// the places you can walk into: block, sign colour
const PLACES=[
  {id:'food',name:'مطعم الكسرة',icon:'🍔',b:[5,6],col:'#ffb21e'},
  {id:'guns',name:'محل السلاح',icon:'🔫',b:[6,5],col:'#c8501e'},
  {id:'clothes',name:'محل الهدوم',icon:'👕',b:[4,4],col:'#8a4ad0'},
  {id:'hospital',name:'المستشفى',icon:'➕',b:[4,7],col:'#e04050'},
  {id:'police',name:'قسم الشرطة',icon:'👮',b:[7,7],col:'#2a5ad0'},
  {id:'spray',name:'ورشة الرش',icon:'🎨',b:[7,5],col:'#009a92'},
  {id:'garage',name:'الجراج',icon:'🔧',b:[3,3],col:'#707a8a'},
  {id:'delivery',name:'مكتب التوصيل',icon:'📦',b:[5,4],col:'#9a6a2a'},
  {id:'taxi',name:'موقف التاكسي',icon:'🚕',b:[7,6],col:'#e0b400'},
  {id:'stadium',name:'حلبة السباق',icon:'🏁',b:[8,3],col:'#c01040'},
  {id:'phones',name:'محل التلفونات',icon:'📱',b:[6,6],col:'#1aa0c8'},
  {id:'gang',name:'وكر العصابة',icon:'💀',b:[2,8],col:'#a01870',open:true}];
for(const p of PLACES){p.cx=ROADS[p.b[0]]+40;p.z0=ROADS[p.b[1]]+RW+4;p.x=p.cx;p.z=p.open?ROADS[p.b[1]]+40:p.z0+6}
const city=[];const homes=[],works=[];
(function plan(){
  let seed=29;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,any=a=>a[rand()*a.length|0];
  for(let i=0;i<N;i++){city[i]=[];for(let j=0;j<N;j++){
    const x0=ROADS[i]+RW,z0=ROADS[j]+RW,x1=ROADS[i+1]-RW,z1=ROADS[j+1]-RW,cx=(x0+x1)/2,cz=(z0+z1)/2;
    const d=Math.max(Math.abs(i-5.5),Math.abs(j-5.5)),shop=PLACES.find(p=>p.b[0]===i&&p.b[1]===j);
    const kind=shop?.open||(!shop&&(i*7+j*5)%13===4)?'park':d<1?'tower':d<3?'shops':'homes';
    const B=city[i][j]={x:cx,z:cz,x0,z0,x1,z1,kind,list:[],boxes:[]};
    if(kind==='park')continue;
    // corners and the middle of each side; fronts look at their street
    const spots=[[0,0,3.1416],[1,0,3.1416],[0,1,0],[1,1,0],[.5,0,3.1416],[.5,1,0],[0,.5,-1.5708],[1,.5,1.5708]];
    spots.forEach(([u,v,yaw],k)=>{
      if(shop&&k===4)return;
      const name=kind==='tower'?any(['skyscraper-a','skyscraper-b','skyscraper-e','i']):kind==='shops'?any(['e','f','g','h','i','a','d','skyscraper-a']):any(['a','b','c','d','h']);
      const s=name==='e'?9:kind==='homes'?10.5:11.5,m=KIT.m[name];
      const hx=Math.max(-m.b[0],m.b[1])*s,hz=Math.max(-m.b[2],m.b[3])*s,turned=Math.abs(yaw)>1&&Math.abs(yaw)<2;
      const wx=turned?hz:hx,wz=turned?hx:hz,x=u===0?x0+4+wx:u===1?x1-4-wx:cx,z=v===0?z0+4+wz:v===1?z1-4-wz:cz;
      if(shop&&v===0&&Math.abs(x-cx)<wx+9.5)return;
      B.list.push({name,x,z,yaw,s,h:m.b[4]*s,wx,wz});B.boxes.push([x-wx,z-wz,x+wx,z+wz]);
      const door={x:x+Math.sin(yaw)*(wz+.3)*(turned?0:1)+(turned?Math.sin(yaw)*(wx+.3):0),z:z+(turned?0:Math.cos(yaw)*(wz+.3))};
      // the pavement right outside that door
      if(turned)door.wz=door.z,door.wx=yaw<0?x0+1.6:x1-1.6;else door.wx=door.x,door.wz=v===0?z0+1.6:z1-1.6;
      (kind==='homes'?homes:works).push(door)});
  }}
  for(const p of PLACES){if(p.open)continue;const B=city[p.b[0]][p.b[1]],c=p.cx,z=p.z0;
    const wall=(x0,z0,x1,z1)=>B.boxes.push([x0,z0,x1,z1]);
    wall(c-9,z+12.6,c+9,z+13);wall(c-9,z,c-8.6,z+13);wall(c+8.6,z,c+9,z+13);wall(c-9,z,c-4,z+.4);wall(c+4,z,c+9,z+.4);
    wall(c-3.5,z+9,c+3.5,z+10);
    if(p.id==='food')for(const s of [-1,1])for(const k of [3,7])wall(c+s*5.8-.8,z+k-.8,c+s*5.8+.8,z+k+.8);
  }
})();
function nearPath(x,z){const P=ROUTES.circuit.path;let best=0,d=1e9;for(let i=0;i<P.length;i++){const q=(P[i].x-x)**2+(P[i].z-z)**2;if(q<d){d=q;best=i}}return P[best]}
function collide(c,r){ // pushes things out of walls; returns how hard it hit
  let hard=0;
  const bounce=(nx,nz,pen)=>{c.x+=nx*pen;c.z+=nz*pen;const out=c.vx*nx+c.vz*nz;if(out<0){c.vx-=nx*out*1.3;c.vz-=nz*out*1.3;const k=1-Math.min(.35,-out*.018);c.vx*=k;c.vz*=k;hard=Math.max(hard,-out);
    if(!c.drift){const v=Math.hypot(c.vx,c.vz);if(v>2){const along=Math.atan2(c.vx,c.vz);if(Math.abs(angle(along-c.h))<1.4)c.h+=angle(along-c.h)*.25}}}};
  if(c.x>700){const p=nearPath(c.x,c.z),s=(c.x-p.x)*p.rx+(c.z-p.z)*p.rz,max=ARENA.half-r;if(Math.abs(s)>max)bounce(-p.rx*Math.sign(s),-p.rz*Math.sign(s),Math.abs(s)-max);return hard}
  const block=b=>{const qx=clamp(c.x,b[0],b[2]),qz=clamp(c.z,b[1],b[3]),dx=c.x-qx,dz=c.z-qz,d=Math.hypot(dx,dz);
    if(d>0){if(d<r)bounce(dx/d,dz/d,r-d)}
    else{const e=[[c.x-b[0],-1,0],[b[2]-c.x,1,0],[c.z-b[1],0,-1],[b[3]-c.z,0,1]].sort((p,q)=>p[0]-q[0])[0];bounce(e[1],e[2],e[0]+r)}};
  if(!inCity(c.x,c.z,r)){ // the open country: roads, villages, Dubai and the mosque
    let best=null,off=1e9;
    for(const q of AREAS){const x=clamp(c.x,q[0]+r,q[2]-r),z=clamp(c.z,q[1]+r,q[3]-r),d=Math.hypot(x-c.x,z-c.z);if(d<off){off=d;best=[x,z]}}
    if(off>0)for(const [ax,az,bx,bz] of SEGS){const dx=bx-ax,dz=bz-az,t=clamp(((c.x-ax)*dx+(c.z-az)*dz)/(dx*dx+dz*dz),0,1),px=ax+dx*t,pz=az+dz*t,q=Math.hypot(c.x-px,c.z-pz),max=9-r,d=Math.max(0,q-max);
      if(d<off){off=d;best=q>max?[px+(c.x-px)/q*max,pz+(c.z-pz)/q*max]:[c.x,c.z]}}
    if(off>.001)bounce((best[0]-c.x)/off,(best[1]-c.z)/off,off);
    for(const L of LANDS)if(Math.abs(c.x-L.x)<L.half+4&&Math.abs(c.z-L.z)<L.half+4)for(const b of L.walls)block(b);
    for(const b of SOLIDS)if(c.x>b[0]-5&&c.x<b[2]+5&&c.z>b[1]-5&&c.z<b[3]+5)block(b);
    if(!inCity(c.x,c.z))return hard}
  for(const b of city[blockOf(c.x)][blockOf(c.z)].boxes)block(b);
  return hard;
}
// is there a building between two points?
function sight(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/4);
  for(let i=1;i<n;i++){const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n);
    if(Math.abs(x)<EDGE&&Math.abs(z)<EDGE)for(const q of city[blockOf(x)][blockOf(z)].boxes)if(x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])return false}
  return true}
// ---- the race ground, well outside the city ----
const DRAG={x0:0,x1:1,z:0};
const ROUTES={circuit:{name:'سباق الحلبة',laps:3,pts:[[-150,-90],[140,-90],[190,-30],[90,10],[170,90],[-50,105],[-100,30],[-190,50]].map(([x,z])=>[x+ARENA.x,z+ARENA.z])}};
ROUTES.circuit.path=route(ROUTES.circuit.pts);
const MODES={circuit:ROUTES.circuit.name}, MARKS=[], SPEEDCAMS=[];
// ---- race routes through the streets ----
function route(points){ // rounds the corners and samples every ~2.3 units
  const n=points.length,dense=[];
  for(let i=0;i<n;i++){const p=points[(i+n-1)%n],c=points[i],q=points[(i+1)%n];
    const cut=(o,d)=>{const l=Math.hypot(o[0]-c[0],o[1]-c[1]),t=Math.min(d,l/2)/l;return[c[0]+(o[0]-c[0])*t,c[1]+(o[1]-c[1])*t]};
    const a=cut(p,20),b=cut(q,20);
    for(let k=0;k<=12;k++){const t=k/12,u=1-t;dense.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}}
  const out=[];let carry=0;
  for(let i=0;i<dense.length;i++){const a=dense[i],b=dense[(i+1)%dense.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    for(;carry<l;carry+=2.3){const t=carry/l;out.push({x:lerp(a[0],b[0],t),z:lerp(a[1],b[1],t)})}carry-=l}
  const N=out.length;
  for(let i=0;i<N;i++){const a=out[(i+N-1)%N],b=out[(i+1)%N],p=out[i];p.h=Math.atan2(b.x-a.x,b.z-a.z);p.rx=-Math.cos(p.h);p.rz=Math.sin(p.h)}
  for(let i=0;i<N;i++)out[i].bend=angle(out[(i+6)%N].h-out[(i+N-6)%N].h);
  return out;
}
// ---- sound ----
const noise=()=>Math.random()*2-1, fade=(t,l,a=.005)=>Math.min(1,t/a)*Math.pow(Math.max(0,1-t/l),2);
const sine=f=>Math.sin(6.283*f), saw=f=>2*(f-Math.floor(f+.5));
function render(len,fn){const d=new Float32Array(Math.floor(len*SFX.rate));let peak=.001,low=0;
  for(let i=0;i<d.length;i++){const t=i/SFX.rate,r=noise();low+=(r-low)*.18;d[i]=fn(t,len,r,low);peak=Math.max(peak,Math.abs(d[i]))}
  for(let i=0;i<d.length;i++)d[i]*=.95/peak;return d}
// an engine is a chain of exhaust bangs; each car has its own rhythm and ring
function motor(rate,pulses,ring,decay,rough,sub){return render(1,(t,l,r,w)=>{const x=t*rate,k=Math.floor(x),p=(x-k)/rate,a=pulses[k%pulses.length];
  return Math.tanh(1.5*a*(Math.sin(6.283*ring*p)+.5*Math.sin(6.283*ring*2.3*p))*Math.exp(-p*decay)+w*rough*a*Math.exp(-p*decay*.6)+Math.sin(6.283*rate/pulses.length*t)*sub+Math.sin(6.283*rate*t)*sub*.6)})}
const ENGINES={velocity:()=>motor(64,[1,.8,.92,.75],210,150,.5,.25),apex:()=>motor(40,[1,.45,.85,.9,.4,.8,.55,.95],118,90,.7,.55),
  crimson:()=>motor(80,[1,.85,.9,.8,.95],360,200,.35,.25),midnight:()=>motor(130,[1,.9,.95,.9,1,.92],880,330,.2,.1),bike:()=>motor(34,[1,.7],165,75,.8,.3)};
const SOUNDS={
  ...Object.fromEntries(Object.entries(ENGINES).map(([k,f])=>['engine_'+k,f])),
  screech:()=>render(1,(t,l,r,w)=>(r-w)*.55+sine(t*1180+sine(t*13)*1.4)*.45+sine(t*1530+sine(t*9))*.25),
  nitro:()=>render(1.1,(t,l,r,w)=>(r*.6+w*2+saw(t*(200+500*t))*.3)*Math.min(1,t/.08)*(1-t/l)),
  turbo:()=>render(.45,(t,l,r,w)=>((r-w)*.8+sine(t*(2600-2600*t))*.3)*fade(t,l,.01)),
  shift:()=>render(.14,(t,l,r,w)=>(w*2+sine(t*(240-500*t))+r*.3)*fade(t,l,.001)),
  siren:()=>render(1.6,(t,l)=>{const p=t/l,f=600+500*(p<.5?p*2:2-p*2);return sine((600*t+1000*(p<.5?t*t/l:2*t-t*t/l-l/2)))*.8+sine(t*f*2)*0}),
  horn:()=>render(.7,(t,l)=>(saw(t*415)+saw(t*523))*Math.min(1,t/.02)*Math.min(1,(l-t)/.08)),
  truck:()=>render(1,(t,l)=>(saw(t*147)+saw(t*185)+saw(t*220))*Math.min(1,t/.04)*Math.min(1,(l-t)/.1)),
  tune:()=>render(.9,(t,l)=>{const f=[659,523,659,523,784,784][Math.min(5,Math.floor(t/.15))];return(saw(t*f)*.6+sine(t*f*2)*.3)*Math.min(1,(t%.15)/.01)}),
  grind:()=>render(.35,(t,l,r,w)=>(saw(t*95)*(sine(t*47)>0)+(r-w)*.8)*fade(t,l,.01)),
  crash:()=>render(.45,(t,l,r,w)=>(r*.6+w*2+sine(t*(190-150*t))+sine(t*870)*fade(t,.12))*fade(t,l,.001)),
  boom:()=>render(1,(t,l,r,w)=>(w*3+saw(t*(120-60*t))+r*fade(t,.25))*fade(t,l,.003)),
  fire:()=>render(.5,(t,l,r)=>(r*.5+saw(t*(900-900*t)))*fade(t,l)),
  coin:()=>render(.35,(t,l)=>(sine(t*988)*(t<.08)+sine(t*1319)*(t>=.08))*fade(t,l)),
  flash:()=>render(.25,(t,l,r)=>(r*.5*(t<.03)+sine(t*2200))*fade(t,l,.001)),
  tick:()=>render(.2,(t,l)=>(sine(t*520)+sine(t*1040)*.4)*fade(t,l)),
  go:()=>render(.7,(t,l)=>(sine(t*1040)+sine(t*1560)*.5)*fade(t,l,.01)),
  music:()=>render(3.84,(t,l,r,w)=>{const beat=.48,step=beat/2,s=Math.floor(t/step),x=t-s*step,b=t%beat;
    const bass=[55,55,65.4,55,73.4,73.4,65.4,49][Math.floor(t/beat)%8];
    const lead=[440,523,659,523,440,392,440,659,587,523,440,523,392,440,330,392][s%16];
    return sine(b*(150-220*b))*fade(b,.25,.002)*1.2+saw(t*bass*2)*.35*fade(x,step*1.4)+sine(t*lead)*.22*fade(x,step)+(s%2?(r-w)*.25*fade(x,.07,.001):0)})
};
let loops={};
const ac=()=>{for(const n in SOUNDS)SFX.load('car_'+n,SOUNDS[n])};
const play=(name,vol=.6,rate=1,loop=false)=>SFX.play('car_'+name,SOUNDS[name],vol*.55*duck(),rate,loop);
function hum(name,vol,rate=1){let l=loops[name];if(!l){if(vol<=0)return;l=loops[name]=play(name,vol,rate,true);return}l.set(vol*.55*duck(),rate)}
function quiet(){for(const k in loops)loops[k]?.stop();loops={}}

// ---- 3D ----
const VS=`attribute vec3 p,n,c;attribute float e;uniform mat4 vp,model;uniform vec3 eye;uniform float flat_;uniform mediump float shine,lit,design;uniform mediump vec3 sky,ldir;uniform vec3 sun,paint;varying vec4 loc;
varying vec3 wpos,wn;varying float win;
varying vec4 col;varying vec3 away;
void main(){vec4 w=model*vec4(p,1.);away=w.xyz-eye;gl_Position=vp*w;
loc=vec4(p,0.);win=0.;wpos=w.xyz;wn=vec3(0.,1.,0.);if(flat_>.5){col=vec4(c,e);return;}
vec3 base=c;if(design>0.&&distance(c,paint)<.02)loc.w=1.;
vec3 nn=normalize(mat3(model)*n),v=normalize(eye-w.xyz);if(dot(nn,v)<0.)nn=-nn;wn=nn;float ee=e;if(e>.39&&e<.41)win=1.;if(e>.41&&e<.43)win=2.;if(e>.44&&e<.46){win=3.;ee=0.;}
// soft light from the whole sky above and the ground below, plus the sun or the moon
vec3 amb=mix(vec3(.44,.40,.37),vec3(.39)+sky*.23,nn.y*.5+.5);
vec3 col3=base*(amb+.64*max(dot(nn,ldir),0.)+.1*max(nn.y,0.))*sun;
col=vec4(mix(col3,c,ee*(.35+.65*lit)),1.);}`;
const FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform mediump vec3 sky,ldir;uniform vec3 stripe,zen;uniform mediump float design,lit,shine;uniform float fog;varying vec4 loc;varying vec4 col;varying vec3 away;varying vec3 wpos,wn;varying float win;
float rnd_(vec3 c){return fract(sin(dot(c,vec3(12.99,78.23,37.72)))*4375.85);}
// what you see through a window: a furnished room with its lamp on
vec3 room(){vec3 d=normalize(away);bool ax=abs(wn.x)>abs(wn.z);
float u=ax?wpos.z:wpos.x,du=ax?d.z:d.x,dn=max(abs(ax?d.x:d.z),.05),y=wpos.y,dy=d.y;
du+=du>=0.?.001:-.001;dy+=dy>=0.?.001:-.001;
float cu=floor(u/3.2),cy=floor(y/2.8),fu=u-cu*3.2,fy=y-cy*2.8;
float tu=(step(0.,du)*3.2-fu)/du,ty=(step(0.,dy)*2.8-fy)/dy,tn=2.6/dn,t=min(tn,min(tu,ty));
float hu=(fu+du*t)/3.2,hy=(fy+dy*t)/2.8,z=dn*t/2.6;
float h=rnd_(vec3(cu,cy,floor((ax?wpos.x:wpos.z)/6.)));
vec3 wall=h<.25?vec3(1.,.86,.62):h<.5?vec3(.72,.86,.98):h<.75?vec3(.96,.74,.7):vec3(.82,.93,.76);
vec3 c=wall;
if(t==tn){if(hy<.3&&hu>.14&&hu<.66)c=h<.5?vec3(.55,.2,.18):vec3(.18,.28,.52);
else if(hy>.48&&hy<.74&&hu>.28&&hu<.52)c=h<.5?vec3(.2,.55,.4):vec3(.9,.6,.2);
else if(hu>.76&&hu<.9&&hy<.62)c=vec3(.45,.3,.18);
if(length(vec2((hu-.83)*1.2,hy-.68))<.09)c=vec3(1.4,1.25,.8);}
else if(t==ty){if(dy<0.)c=vec3(.5,.33,.2)*(mod(floor(hu*8.)+floor(z*8.),2.)<1.?1.:.82);else c=length(vec2(hu-.5,z-.5))<.14?vec3(1.5,1.4,1.05):vec3(.95,.93,.88);}
else c=wall*(z>.4&&z<.72&&hy<.7?.5:.78);
return c*(1.-.22*z);}
void main(){vec3 rgb=col.rgb;
if(win>1.5&&abs(wn.y)<.5){float u=abs(wn.x)>abs(wn.z)?wpos.z:wpos.x,h=rnd_(vec3(floor(u/3.2),floor(wpos.y/3.),7.));
float edge=step(mod(wpos.y,3.),.22)+step(mod(u,3.2),.12);
rgb=mix(rgb,sky,(.16+.22*clamp(wpos.y/250.,0.,1.))*(1.-lit));
if(edge>.5)rgb*=.72;else if(h<.45)rgb=mix(rgb,h<.3?vec3(1.,.86,.55):vec3(.8,.9,1.),lit*.9);}
if(win>.5&&win<1.5&&abs(wn.y)<.5){vec3 r=room();rgb=mix(rgb,r,.42+.55*lit);
float u=abs(wn.x)>abs(wn.z)?wpos.z:wpos.x;if(mod(u,1.6)<.07)rgb*=.45;}
if(loc.w>.99){float x=abs(loc.x),y=loc.y;bool on_=false;
if(design<1.5)on_=x>.12&&x<.38;else if(design<2.5)on_=x<.34;else if(design<3.5)on_=y>.42&&y<.56&&x>.6;else on_=y>.86;
if(on_)rgb=stripe*(.25+dot(col.rgb,vec3(.5,.5,.5)));}
// car paint under a clear coat, and glass: they mirror the sky, and the street lamps at night
if(shine>0.){vec3 v=-normalize(away),q=normalize(wn);if(dot(q,v)<0.)q=-q;vec3 r=reflect(-v,q);
vec3 env=r.y>0.?mix(sky*1.12+.06,zen,sqrt(r.y)):mix(sky*.5,vec3(.1,.09,.09),min(1.,-r.y*3.));
env+=lit*vec3(1.,.78,.42)*.8*smoothstep(.9,1.,sin(r.x*9.+wpos.x*.35)*sin(r.z*9.+wpos.z*.35))*step(.02,r.y)*(1.-step(.45,r.y));
float f=pow(1.-max(dot(q,v),0.),4.),k=win>2.5?.34+.55*f:.07+.55*f,h=max(dot(r,ldir),0.);
rgb=mix(rgb,env,k*shine)+mix(vec3(1.,.93,.8),vec3(.7,.75,1.),lit)*(pow(h,90.)*(1.-.5*lit)+pow(h,14.)*.12)*shine;}
// tone mapping: soft highlights, night shadows that you can still read, a little more colour
rgb=min(rgb,vec3(.74))+(1.-exp(-max(rgb-.74,vec3(0.))*3.6))*.26;
rgb+=lit*.028*(1.-rgb);
rgb=mix(vec3(dot(rgb,vec3(.3,.59,.11))),rgb,1.1);
gl_FragColor=vec4(mix(rgb,sky,fog*clamp((length(away*.01)*100.-70.)/170.,0.,1.)),col.a);}`;
let glError='';
const cv=R('racecv'),hud=R('racehud'),ctx=hud.getContext('2d');
let gl,prog,U,A,world,shadow,models={},dyn;
const SKY=hex('#e8798c');
function setup(){
  if(gl)return true;
  gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true});if(!gl)return false;
  prog=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));gl.attachShader(prog,s)}
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){glError=gl.getProgramInfoLog(prog)||'link';console.error('link '+glError)}gl.useProgram(prog);
  U={};for(const n of ['vp','model','eye','sky','flat_','shine','lit','sun','design','paint','stripe','fog','zen','ldir'])U[n]=gl.getUniformLocation(prog,n);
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

// the sky changes slowly: dawn, day, golden afternoon, sunset, dusk, night
const SKY_KEYS=[[0,'#05030f','#1d1a44',[.62,.66,.92],1],[5,'#0b0a24','#2a2350',[.65,.67,.92],1],[6,'#3a3a7a','#e8907a',[.95,.85,.85],.55],[7,'#3f8fe0','#a9d8f5',[1.12,1.12,1.08],0],
  [17,'#3f8fe0','#a9d8f5',[1.12,1.12,1.08],0],[18,'#3a4a8a','#f08a5c',[1.1,.84,.72],.4],[19,'#05030f','#1d1a44',[.62,.66,.92],1],[24,'#05030f','#1d1a44',[.62,.66,.92],1]];
function skyState(){
  if(prof.time!=='auto')return SKIES[prof.time];const h=hourNow();let i=1;while(i<SKY_KEYS.length-1&&SKY_KEYS[i][0]<h)i++;
  const a=SKY_KEYS[i-1],b=SKY_KEYS[i],t=clamp((h-a[0])/(b[0]-a[0]),0,1),col=k=>'#'+hex(a[k]).map((v,j)=>Math.round(lerp(v,hex(b[k])[j],t)*255).toString(16).padStart(2,'0')).join('');
  const sky=col(2);const top=col(1);return{sky,top,css:'linear-gradient('+top+' 0,'+sky+' 46%)',sun:a[3].map((v,j)=>lerp(v,b[3][j],t)),lit:lerp(a[4],b[4],t)}}
// ---- world mesh ----
const SKIES={sunset:{top:'#3a4a8a',sky:'#e8a07c',css:'linear-gradient(#3a4a8a 0,#b06a8a 25%,#e8a07c 44%)',sun:[1,.95,.9],lit:.55},
  day:{top:'#3f8fe0',sky:'#a9d8f5',css:'linear-gradient(#3f8fe0 0,#a9d8f5 45%)',sun:[1.12,1.12,1.08],lit:0},
  night:{top:'#05030f',sky:'#161233',css:'linear-gradient(#05030f 0,#161233 45%)',sun:[.5,.54,.8],lit:1}};
// a box with its edges shaved off and the light rolling round them
function bevel(P,h,b){ // P(x,y,z,nx,ny,nz) adds one corner; h: half sizes
  const pt=(s,a)=>{const v=[0,1,2].map(i=>s[i]*(i===a?h[i]:h[i]-b)),n=[0,0,0];n[a]=s[a];return()=>P(...v,...n)};
  const tri=(a,c,d)=>{a();c();d()},quad=(a,c,d,e)=>{tri(a,c,d);tri(a,d,e)};
  for(let a=0;a<3;a++){const u=(a+1)%3,w=(a+2)%3,S=(x,y,z)=>{const s=[0,0,0];s[a]=x;s[u]=y;s[w]=z;return s};
    for(const k of [-1,1])quad(pt(S(k,-1,-1),a),pt(S(k,1,-1),a),pt(S(k,1,1),a),pt(S(k,-1,1),a)); // the face
    for(const i of [-1,1])for(const j of [-1,1]){const s0=S(-1,i,j),s1=S(1,i,j);quad(pt(s0,u),pt(s1,u),pt(s1,w),pt(s0,w))}} // an edge
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])tri(pt([x,y,z],0),pt([x,y,z],1),pt([x,y,z],2))}
const bevelled=(w,h,l)=>Math.min(w,h,l)>=.09&&Math.max(w,h,l)<=4;
function builder(){
  const d=[];
  const tri=(a,b,c,col,e=0)=>{const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    for(const p of [a,b,c])d.push(p[0],p[1],p[2],n[0]/l,n[1]/l,n[2]/l,col[0],col[1],col[2],e)};
  const quad=(a,b,c,e2,col,e)=>{tri(a,b,c,col,e);tri(a,c,e2,col,e)};
  const box=(x,y,z,w,h,l,col,e=0,yaw=0)=>{const c=Math.cos(yaw),s=Math.sin(yaw),P=(i,j,k)=>[x+c*i*w/2+s*k*l/2,y+j*h,z-s*i*w/2+c*k*l/2];
    if(typeof col==='string')col=hex(col);
    if(bevelled(w,h,l)){bevel((i,j,k,nx,ny,nz)=>d.push(x+c*i+s*k,y+h/2+j,z-s*i+c*k,c*nx+s*nz,ny,-s*nx+c*nz,col[0],col[1],col[2],e),[w/2,h/2,l/2],Math.min(w,h,l)*.2);return}
    quad(P(-1,1,-1),P(1,1,-1),P(1,1,1),P(-1,1,1),col,e);
    for(const [a,b] of [[[-1,-1],[1,-1]],[[1,-1],[1,1]],[[1,1],[-1,1]],[[-1,1],[-1,-1]]])quad(P(a[0],0,a[1]),P(b[0],0,b[1]),P(b[0],1,b[1]),P(a[0],1,a[1]),col,e)};
  const flat=(x0,z0,x1,z1,y,col,e)=>quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],typeof col==='string'?hex(col):col,e);
  return{d,quad,box,flat};
}
let arena,shopMesh=[],kitMesh={};
function buildKit(){
  const pal=KIT.pal.map(c=>c.map(v=>v/255));
  for(const n in KIT.m){const bin=atob(KIT.m[n].d),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);
    const q=new Int16Array(u.buffer),d=[];
    for(let t=0;t<q.length;t+=12){const p=[0,1,2].map(k=>[q[t+k*4]/5000,q[t+k*4+1]/5000,q[t+k*4+2]/5000]);
      const a=[0,1,2].map(i=>p[1][i]-p[0][i]),b=[0,1,2].map(i=>p[2][i]-p[0][i]),nn=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...nn)||1;
      const c=pal[q[t+3]],glass=c[2]>c[0]+.12&&c[2]>.55?.4:0; // .4 marks a window: the shader puts a room behind it
       // windows glow at night
      for(const v of p)d.push(v[0],v[1],v[2],nn[0]/l,nn[1]/l,nn[2]/l,c[0],c[1],c[2],glass)}
    kitMesh[n]=buffer(d)}
}
// ---- two villages west of the city, and real people ----
const WORLD=window.WORLD,WEST=-170,NORTH=-755; // WEST: the middle of the whole map, side to side
const bytes_=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer};
const LANDS=['town','lane'].map((id,i)=>{const v=WORLD[id];return{...v,id,name:i?'القرية':'البلدة',hm:new Int8Array(bytes_(v.h)),n:Math.round(v.half*2/v.step)+1,
  walls:v.box.map(b=>[b[0]+v.x,b[1]+v.z,b[2]+v.x,b[3]+v.z]),mesh:null}});
// ---- the whole country: winding roads, mountains, rivers, Dubai, the mosque ----
const WAYS={
  west:[[-EDGE,0],[-560,34],[-640,58],[-716,30],[-772,-12],[-815,-2],[-860,-4],[-900,-5],[-950,-9],[-985,-13]],
  north:[[0,EDGE],[48,545],[68,612],[22,664],[0,716],[0,760]],
  south:[[0,-EDGE],[0,-560],[70,-660],[90,-800],[-10,-920],[-95,-1050],[-60,-1190],[50,-1310],[60,-1450],[0,-1570],[0,-1700]],
  east:[[EDGE,0],[545,0]]};
const SEGS=Object.values(WAYS).flatMap(w=>w.slice(1).map((b,i)=>[w[i][0],w[i][1],b[0],b[1]]));
const MX=590; // the mosque, where the sun goes down
const AREAS=[[-EDGE,-EDGE,EDGE,EDGE],[-989,-94,-810,83],[-60,716,60,804],[522,-50,662,50],[-250,-2335,250,-1692]];
const RIVERS=[-800,-1450];
const roadX=(way,z)=>{for(let i=1;i<way.length;i++){const a=way[i-1],b=way[i];if((a[1]-z)*(b[1]-z)<=0&&a[1]!==b[1])return lerp(a[0],b[0],(z-a[1])/(b[1]-a[1]))}return 0};
const BRIDGE=[.45,.45,.61,.76,.89,1,1.09,1.16,1.2,1.23,1.25,1.23,1.2,1.16,1.09,1,.89,.76,.61,.45,.45]; // the stone bridge in the village
const inCity=(x,z,r=0)=>Math.abs(x)<=EDGE-r&&Math.abs(z)<=EDGE-r;
// thin things you can walk or drive into outside the city
const SOLIDS=[];
const solid=(x,z,w,l)=>SOLIDS.push([x-w/2,z-l/2,x+w/2,z+l/2]);
const LAMPS=[];
for(const L of LANDS)if(L.id==='lane')L.walls.push([-879,-8.6,-861,-8.1],[-879,-2.7,-861,-2.2]); // the bridge's side walls
const MOSQUE_WALLS=[[560,-30.4,620,-29.6],[560,-30,560.8,10],[619.2,-30,620,10],[560,9.6,580,10.4],[600,9.6,620,10.4],
  [554,12,558,16],[622,12,626,16],[532,36.3,552,37]];
SOLIDS.push(...MOSQUE_WALLS);
const DUBAI={towers:window.DUBAIB,palms:[]};
for(const t of DUBAI.towers)SOLIDS.push(t.box);
for(let z=-1710;z>=-2110;z-=28)for(const x of [-13,13]){DUBAI.palms.push([x,z]);solid(x,z,.7,.7)}
solid(-111,-2244,86,104); // the fountain lake
solid(0,-2140,15,15);
function towerMesh(t){ // unpack a building the first time it is needed
  const p=new Int16Array(bytes_(t.p)),i=new Uint16Array(bytes_(t.i)),c=new Uint8Array(bytes_(t.c)),d=new Float32Array(i.length*10);
  for(let k=0,o=0;k<i.length;k+=3){let q=t.pal[c[k/3]];q=q[3]?[Math.min(255,q[0]*.85+10),Math.min(255,q[1]*1.08+10),Math.min(255,q[2]*1.18+16),1]:[Math.min(255,q[0]*1.06+18),Math.min(255,q[1]*1.06+18),Math.min(255,q[2]*1.06+16),0];
    const A0=i[k]*3,B=i[k+1]*3,C=i[k+2]*3,ux=p[B]-p[A0],uy=p[B+1]-p[A0+1],uz=p[B+2]-p[A0+2],vx=p[C]-p[A0],vy=p[C+1]-p[A0+1],vz=p[C+2]-p[A0+2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l){nx/=l;ny/=l;nz/=l}else ny=1; // the face's own direction, for light and windows
    for(let j=0;j<3;j++){const v=i[k+j]*3;d[o++]=p[v]/20;d[o++]=p[v+1]/20;d[o++]=p[v+2]/20;d[o++]=nx;d[o++]=ny;d[o++]=nz;d[o++]=q[0]/255;d[o++]=q[1]/255;d[o++]=q[2]/255;d[o++]=q[3]?.42:0}}
  return buffer(d)}
function towersPass(){
  const half=Math.max(W/H,1)*.9;gl.uniform1f(U.fog,.3);
  for(const t of DUBAI.towers){const r=(t.box[2]-t.box[0]+t.box[3]-t.box[1])*.6,ahead=vp[3]*t.x+vp[7]*t.h/2+vp[11]*t.z+vp[15],side=vp[0]*t.x+vp[4]*t.h/2+vp[8]*t.z+vp[12];
    if(ahead<-r||Math.abs(side)>Math.max(ahead,0)+r*2+half*40)continue; // behind you or far off to the side
    put(t.mesh||=towerMesh(t),t.m||=T(t.x,0,t.z))}
  gl.uniform1f(U.fog,1)}
const roadStrip=(g,a,b,half,y,col,e)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*half,nz=dx/l*half;
  g.quad([a[0]+nx,y,a[1]+nz],[b[0]+nx,y,b[1]+nz],[b[0]-nx,y,b[1]-nz],[a[0]-nx,y,a[1]-nz],hex(col),e)};
function cone(g,x,y,z,r0,r1,h,col,sides=9,e=0){const c=typeof col==='string'?hex(col):col;for(let i=0;i<sides;i++){const a=i/sides*6.283,b=(i+1)/sides*6.283,P=(t,r,yy)=>[x+Math.cos(t)*r,yy,z+Math.sin(t)*r];g.quad(P(a,r0,y),P(b,r0,y),P(b,r1,y+h),P(a,r1,y+h),c,e)}}
function dome(g,x,y,z,r,col,h=r){for(let k=0;k<6;k++){const a=k/6*1.5708,b=(k+1)/6*1.5708;cone(g,x,y+Math.sin(a)*h,z,Math.cos(a)*r,Math.cos(b)*r,(Math.sin(b)-Math.sin(a))*h,col,18)}}
function crescent(g,x,y,z){g.box(x,y,z,.25,2,.25,'#e8b830',.6);for(let i=0;i<9;i++){const a=.9+i/8*4.5;g.box(x+Math.cos(a)*.9,y+2.6+Math.sin(a)*.9,z,.4,.4,.25,'#e8b830',.6)}}
let countryMesh,dubaiMesh,mosqueMesh,mosqueRoof;
function countryBuild(){
  let seed=5;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const g=builder(),{box,flat}=g;
  flat(-460,-1690,460,-EDGE-60,-.13,'#5a6a52');flat(EDGE+60,-200,700,200,-.13,'#5a6a52');
  for(const w of Object.values(WAYS))for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i];roadStrip(g,a,b,7,.03+i*.0007,'#3a3a40');
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);cone(g,b[0],.02,b[1],7,0,0,'#3a3a40',12);
    for(let s=4;s<l-4;s+=9){const P=t=>[lerp(a[0],b[0],t/l),lerp(a[1],b[1],t/l)];roadStrip(g,P(s),P(s+4),.18,.06,'#e8b830',.3)}
    for(let s=20;s<l;s+=46){const nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,x=lerp(a[0],b[0],s/l)+nx*10,z=lerp(a[1],b[1],s/l)+nz*10;if(inCity(x,z,-6))continue;
      box(x,0,z,.22,6,.22,'#2a2a32');box(x,6,z,.9,.3,.9,'#e8b830',1);LAMPS.push([x,z]);solid(x,z,.5,.5)}}
  for(const w of [WAYS.west,WAYS.north])for(let i=1;i<w.length;i++){const a=w[i-1],b=w[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;
    for(let s=8;s<l;s+=21)for(const side of [-15,15]){const x=lerp(a[0],b[0],s/l)+nx*side,z=lerp(a[1],b[1],s/l)+nz*side;if(inCity(x,z,-8)||x<-806||z>706)continue;
      box(x,0,z,.6,3,.6,'#6b4a3a');box(x,2.8,z,3,1.8,3,'#2f7a46');box(x,4.4,z,1.8,1.5,1.8,'#3a9456')}}
  // mountains on both sides of the long road south, and two rivers across it
  for(let z=-590;z>-1660;z-=38){const rx=roadX(WAYS.south,z);if(RIVERS.some(r=>Math.abs(z-r)<42))continue;
    for(const s of [-1,1])for(const [off,hh] of [[48,22],[105,52]]){const x=rx+s*(off+rand()*22),h=hh*(.7+rand()*.8),r=h*.85+10,zz=z+rand()*24-12;
      if(Math.abs(x-roadX(WAYS.south,zz))<r+9)continue;const c=rand()<.5?'#8a6a52':'#7a5e4a';cone(g,x,0,zz,r,r*.34,h*.66,c,8);
      cone(g,x,h*.66,zz,r*.34,0,h*.34,h>40?'#eef2f6':c,8)}}
  for(const r of RIVERS){const x=roadX(WAYS.south,r);flat(-460,r-17,460,r+17,-.04,'#2a86c8',.25);for(const s of [-18.5,18.5])flat(-460,r+s-1.6,460,r+s+1.6,-.02,'#d8c48a');
    for(let k=0;k<90;k++){const px=-450+rand()*900,pz=r-13+rand()*26;if(Math.abs(px-x)>16)flat(px,pz,px+5+rand()*7,pz+.35,-.02,'#8fd0f0',.6)}
    for(let z=r-19;z<=r+19;z+=2){const cx=roadX(WAYS.south,z);for(const s of [-9.4,9.4]){box(cx+s,0,z,.6,1.3,2.1,'#c8bca8');solid(cx+s,z,.6,2)}}}
  countryMesh=buffer(g.d);
  // Dubai
  const d=builder();
  d.flat(-460,-2340,460,-1690,-.2,'#b99a62');d.flat(-700,-2760,700,-2340,-.16,'#1a7fb4',.25);
  d.flat(-250,-2335,250,-1692,-.07,'#8f8a84');
  for(let x=-250;x<=250;x+=10)d.flat(x,-2335,x+.15,-1692,-.04,'#77726c');for(let z=-2330;z<-1692;z+=10)d.flat(-250,z,250,z+.15,-.04,'#77726c');
  // pavements, roads and lane lines
  for(const s of [-1,1])d.flat(s*9,-2160,s*17,-1695,-.01,'#b8a488');
  d.flat(-9,-2178,9,-1695,.05,'#33333a');d.flat(-150,-2180,172,-2164,.055,'#33333a');d.flat(-112,-1792,-9,-1780,.052,'#33333a');d.flat(9,-1794,105,-1782,.052,'#33333a');
  for(let z=-2158;z<-1700;z+=9)d.flat(-.18,z,.18,z+4,.08,'#f0f0f0',.3);for(let x=-146;x<168;x+=9)d.flat(x,-2172.2,x+4,-2171.8,.08,'#f0f0f0',.3);
  // gardens
  for(const s of [-1,1])for(let z=-1712;z>-2130;z-=70){d.flat(s*19,z-28,s*27,z,-.015,'#3f8f3f');for(let k=0;k<12;k++){const fx=s*(20+rand()*6),fz=z-26+rand()*24;d.box(fx,-.01,fz,.7,.3,.7,['#d0306a','#e8b830','#f4f0f0','#8a40c0'][k%4])}}
  // the dancing fountain lake beside Burj Khalifa
  d.flat(-156,-2300,-66,-2188,0,'#e8e0d0');d.flat(-152,-2296,-70,-2192,.02,'#1596c8',.3);
  for(let i=0;i<17;i++){const a=i/16*3.1416,x=-111-Math.cos(a)*30,z=-2244+Math.sin(a)*24,h=4+Math.sin(a)*9;cone(d,x,0,z,.55,.08,h,'#d8f4ff',6,.7)}
  for(const [x,z] of DUBAI.palms){cone(d,x,0,z,.35,.22,6,'#9a7448',7);for(let i=0;i<7;i++){const a=i*.9,ex=x+Math.cos(a)*2.8,ez=z+Math.sin(a)*2.8;d.quad([x,6,z],[x+Math.cos(a+.45),6.5,z+Math.sin(a+.45)],[ex,5.1,ez],[x+Math.cos(a-.45),6.5,z+Math.sin(a-.45)],hex('#2f8a40'))}}
  // the fountain
  cone(d,0,0,-2140,8,8,.9,'#e8e0d0',20);cone(d,0,.6,-2140,7.4,0,0,'#40b0e0',20,.5);cone(d,0,0,-2140,1,.5,3,'#e8e0d0',10);
  // the gate of the city
  for(const s of [-1,1])d.box(s*11,0,-1694,2.4,11,2.4,'#e8d8b0');d.box(0,11,-1694,26,2.6,1.6,'#c01040',.5);
  dubaiMesh=buffer(d.d);
  // the mosque: white marble
  const m=builder(),W1='#f4f3ee',W2='#e6e4dc',gold='#e8b830';let s2=9;const vein=()=>(s2=(s2*16807)%2147483647)/2147483647;
  m.flat(522,-50,662,50,.03,W2);for(let x=522;x<662;x+=5)m.flat(x,-50,x+.08,50,.045,'#c8c6c0');for(let z=-50;z<50;z+=5)m.flat(522,z,662,z+.08,.045,'#c8c6c0');
  m.flat(560.8,-29.6,619.2,9.6,.06,'#1f6a4a');for(let x=564;x<618;x+=4.4){m.flat(x,-28,x+.22,8,.07,'#e8d8a0');for(let z=-26;z<8;z+=2.4)m.flat(x+1.2,z,x+3.2,z+.14,.07,'#2f8a62')}
  for(const [x0,z0,x1,z1] of MOSQUE_WALLS.slice(0,5)){m.box((x0+x1)/2,0,(z0+z1)/2,x1-x0,9,z1-z0,W1,.28);m.box((x0+x1)/2,9,(z0+z1)/2,x1-x0+.5,.5,z1-z0+.5,gold,.36);
    for(let k=0;k<(x1-x0+z1-z0)/4;k++){const px=x0+vein()*(x1-x0),pz=z0+vein()*(z1-z0);m.box(px,1+vein()*6,pz,x1-x0>z1-z0?1.6:.86,.05,x1-x0>z1-z0?.86:1.6,'#cfccc4')}}
  for(const [x0,x1] of [[579.6,581],[599,600.4]])m.box((x0+x1)/2,0,10,x1-x0,7,1.2,gold,.3);m.box(590,6.6,10,21,2.4,1,W1);m.box(590,7,10.55,14,1.4,.1,'#1f6a4a',.5);
  // arches around the outside
  const arch=(x,z,ax)=>{const w=(a,y,h,dep,col,e)=>m.box(x+(ax?0:a),y,z+(ax?a:0),ax?dep:.22,h,ax?.22:dep,col,e);
    for(const a of [-1.5,1.5])w(a,0,5,.5,'#e8b830',.36);for(let i=0;i<=10;i++){const t=i/10*3.1416;w(-Math.cos(t)*1.5,5+Math.sin(t)*1.5,.35,.5,'#e8b830',.36)}
    for(let a=-1.2;a<=1.21;a+=.3)w(a,.4,4.6+Math.sqrt(Math.max(0,1.44-a*a)),.2,'#1f6a8a',.32)};
  for(const z of [-23,-16,-4,3])for(const x of [559.9,620.1])arch(x,z,true);
  for(let x=567;x<616;x+=9.5)arch(x,-30.5,false);arch(568,10.5,false);arch(612,10.5,false);
  m.box(561,0,-10,.5,6,6,'#1f6a4a',.3);m.box(561.3,0,-10,.3,5,4,gold,.36);m.box(563,0,-4,2.4,1.6,1.4,'#8a5a34'); // mihrab and minbar
  for(const [x,z] of [[556,14],[624,14]]){cone(m,x,0,z,2,1.6,22,W1,14);cone(m,x,22,z,2.8,2.8,.6,gold,14,.36);cone(m,x,22.6,z,1.3,1.3,6,W1,12);cone(m,x,28.6,z,1.9,1.9,.4,gold,12,.36);dome(m,x,29,z,1.5,W1,2.6);crescent(m,x,31.4,z)}
  // where you wash before prayer
  m.box(542,0,36.6,20,2,.7,W1);for(let x=534;x<=550;x+=4){m.box(x,1.1,36,.16,.16,.5,'#c0c8d0',.3);m.box(x,.04,35.4,1.6,.1,1.2,'#9ac8e0',.3);m.box(x,0,34.4,.55,.42,.55,W2)}
  for(const x of [531.5,552.5])for(const z of [30,37]){m.box(x,0,z,.4,4,.4,W1);}m.box(542,4,33.5,22,.4,8,'#1f6a4a');
  mosqueMesh=buffer(m.d);
  const roof=builder();roof.box(590,9.5,-10,60.8,.7,40.8,W1);dome(roof,590,10.2,-10,15,W1,13);for(const x of [568,612])for(const z of [-22,2])dome(roof,x,10.2,z,5,W1,4.4);crescent(roof,590,23,-10);
  mosqueRoof=buffer(roof.d);
}
function countryPass(f){
  if(!countryMesh)countryBuild();
  put(countryMesh,I);
  if(f.z<-1250){put(dubaiMesh,I);towersPass()}
  if(f.x>260){put(mosqueMesh,I);if(!(f.x>556&&f.x<624&&f.z>-32&&f.z<14))put(mosqueRoof,I)}
}
// ---- day and night, the sun, the moon, moving clouds, lights ----
const DAY=1200; // sunrise 2 minutes, day 8, sunset 2, night 8
function clockHour(t){t=((t%DAY)+DAY)%DAY;return t<120?5+t/60:t<600?7+(t-120)/48:t<720?17+(t-600)/60:(19+(t-720)/48)%24}
function soft(x,y,z,rx,ry,r,u,col,al){const p=(a,k)=>[x+rx*r*Math.cos(a)*k,y+ry*u*Math.sin(a)*k,z];
  for(let i=0;i<10;i++){const a=i*.6283,b=a+.6283,P=(t)=>[x+rx[0]*Math.cos(t)*r+ry[0]*Math.sin(t)*u,y+rx[1]*Math.cos(t)*r+ry[1]*Math.sin(t)*u,z+rx[2]*Math.cos(t)*r+ry[2]*Math.sin(t)*u];
    V(x,y,z,col,al);V(...P(a),col,0);V(...P(b),col,0)}}
const skyHour=()=>screen==='garage'?16:prof.time==='day'?12:prof.time==='night'?0:prof.time==='sunset'?17.8:hourNow();
function sunDir(){const h=skyHour(),night=h<5.6||h>18.9,a=(night?clamp(((h-19+24)%24)/10,.05,.95):clamp((h-5.4)/13.6,.06,.94))*3.1416,d=[-Math.cos(a)*.93,Math.sin(a)*.6+.28,.36],l=Math.hypot(...d);return d.map(v=>v/l)}
function skyPass(eye){
  const h=prof.time==='day'?12:prof.time==='night'?0:prof.time==='sunset'?18.3:hourNow(),night=h<5.6||h>18.9;
  const len=Math.hypot(vp[0],vp[4],vp[8])||1,ul=Math.hypot(vp[1],vp[5],vp[9])||1,right=[vp[0]/len,vp[4]/len,vp[8]/len],up=[vp[1]/ul,vp[5]/ul,vp[9]/ul];
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);gl.uniform1f(U.fog,0);
  const orb=(a,col,r)=>{const d=[-Math.cos(a)*.93,Math.sin(a)*.5+.04,.36],x=eye[0]+d[0]*420,y=d[1]*420,z=eye[2]+d[2]*420;
    soft(x,y,z,right,up,r*3,r*3,col,.45);for(let i=0;i<3;i++)soft(x,y,z,right,up,r*1.5,r*1.5,col,.95)};
  if(!night)orb(clamp((h-5.4)/13.6,0,1)*3.1416,h<7||h>17?[1,.55,.25]:[1,.95,.75],11);
  else{orb(clamp(((h-19+24)%24)/10,0.05,.95)*3.1416,[.88,.9,1],7);
    let s=3;const R2=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<90;i++){const a=R2()*6.283,e=.1+R2()*.9,x=eye[0]+Math.cos(a)*Math.cos(e)*430,y=Math.sin(e)*430,z=eye[2]+Math.sin(a)*Math.cos(e)*430;soft(x,y,z,right,up,1.3,1.3,[1,1,1],.9)}}
  const t=Date.now()/1000,tone=night?[.3,.32,.46]:h<7||h>17?[1,.72,.62]:[1,1,1];
  let s=17;const R1=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<26;i++){const wrap=v=>((v%900)+900)%900-450,x=eye[0]+wrap(R1()*900+t*3.5-eye[0]),z=eye[2]+wrap(R1()*900+t*1.1-eye[2]),y=75+R1()*55,far=Math.hypot(x-eye[0],z-eye[2]),al=clamp((440-far)/160,0,1)*.6;
    if(al<=0)continue;for(let k=0;k<5;k++)soft(x+(k-2)*11+R1()*6,y+(k%2)*4+R1()*3,z+R1()*10,right,up,15+R1()*9,8+R1()*4,tone,al)}
  flush();gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(U.flat_,0);gl.uniform1f(U.fog,1);
}
const darkness=()=>skyState().lit;
// the long reflection a lamp leaves on asphalt, stretched towards you
function sheen(x,z,f,y,col,k){const dx=f.x-x,dz=f.z-z,d=Math.hypot(dx,dz);if(d<5||d>55)return;glowDisc(x+dx/d*6,z+dz/d*6,y,.45,6.5,Math.atan2(dx,dz),col,.3*k)}
function lightsPass(f,list){
  const k=darkness();if(k<.3)return;
  const warm=[1,.8,.45];
  if(f.x>-EDGE-20&&inCity(f.x,f.z,-20))for(let i=Math.max(0,blockOf(f.x)-1);i<=Math.min(N-1,blockOf(f.x)+1);i++)for(let j=Math.max(0,blockOf(f.z)-1);j<=Math.min(N-1,blockOf(f.z)+1);j++){const B=city[i][j];
    for(const u of [.25,.75])for(const z of [B.z0-.6,B.z1+.6]){const x=lerp(B.x0,B.x1,u);if(Math.hypot(x-f.x,z-f.z)<75){glowDisc(x,z,.32,5,5,0,warm,.4*k);sheen(x,z,f,.33,warm,k)}}}
  for(const [x,z] of LAMPS)if(Math.hypot(x-f.x,z-f.z)<90){glowDisc(x,z,.12,6,6,0,warm,.4*k);sheen(x,z,f,.13,warm,k)}
  for(const c of list)if(Math.hypot(c.x-f.x,c.z-f.z)<70&&(c.road!==undefined||c===G.me&&!G.foot||c.remote)){const y=floorAt(c.x,c.z)+.14;
    glowDisc(c.x+Math.sin(c.h)*7,c.z+Math.cos(c.h)*7,y,2.6,5.5,c.h,[1,.96,.8],.32*k);
    for(const q of [-.55,.55])hbox(chain(T(c.x,floorAt(c.x,c.z)+.62,c.z),RY(c.h),T(q,0,c.look.car==='bike'?.9:2.15)),.22,.12,.1,'#fff4c8',1)}
}
// ---- traffic lights ----
function lightState(vertical){const t=(Date.now()/1000)%20,v=t<8?'go':t<10?'wait':'stop',h=t<10?'stop':t<18?'go':'wait';return vertical?v:h}
const CROSS=ROADS.slice(1,-1);
function redAhead(t){if(lightState(t.vertical)==='go'||!CROSS.includes(t.road))return false;
  for(const r of CROSS){const d=(r-t.at)*t.dir;if(d>RW+1.5&&d<RW+9)return true}return false}
function trafficLights(f){
  if(!inCity(f.x,f.z,-30))return;
  const col=s=>s==='go'?'#20e060':s==='wait'?'#ffc020':'#ff2030';
  for(const x of CROSS)if(Math.abs(x-f.x)<95)for(const z of CROSS)if(Math.abs(z-f.z)<95)for(const [sx,sz,vert] of [[1,-1,true],[-1,1,true],[1,1,false],[-1,-1,false]]){
    const px=x+sx*(RW+.6),pz=z+sz*(RW+.6),s=lightState(vert),m=chain(T(px,0,pz),RY(vert?0:1.5708));
    hbox(chain(m,T(0,2.3,0)),.16,4.6,.16,'#2a2a32');hbox(chain(m,T(0,4.9,0)),.45,1.3,.45,'#15161c');
    ['stop','wait','go'].forEach((q,i)=>hbox(chain(m,T(0,5.3-i*.4,0)),.5,.28,.5,s===q?col(q):'#33343c',s===q?1:0))}
}
function ranRed(){ // crossing on red is fined, if a patrol sees it
  const me=G.me;if(G.foot){G.inCross=null;return}
  const x=nearestRoad(me.x),z=nearestRoad(me.z),key=Math.abs(me.x-x)<RW&&Math.abs(me.z-z)<RW&&CROSS.includes(x)&&CROSS.includes(z)?x+','+z:null;
  if(key&&key!==G.inCross&&Math.hypot(me.vx,me.vz)>6&&lightState(Math.abs(me.vz)>Math.abs(me.vx))==='stop'&&witnessed()){const fee=Math.min(prof.coins,50);prof.coins-=fee;record(-fee,'مخالفة مرور');keep();say('🚦 قطعت الإشارة! غرامة $'+fee,2);play('flash',.6)}
  G.inCross=key}
// ---- jumping out of a moving car ----
function jumpOut(c,side){
  const m=G.man,v=Math.hypot(c.vx,c.vz),lx=Math.cos(c.h)*side,lz=-Math.sin(c.h)*side;
  m.x=c.x+lx*2.4;m.z=c.z+lz*2.4;m.h=c.h;m.y=.7;m.vy=2.6;collide(m,.45);G.foot=true;G.yaw=c.h;G.cam=null;release();quiet();
  if(v>4){G.roll={t:1.1,vx:c.vx*.7+lx*3,vz:c.vz*.7+lz*3,spin:0};m.roll=.01;G.coast=1.6;play('screech',.4);if(v>16)hurtPlayer(Math.min(25,(v-16)*1.2))}
  else play('shift',.8,.6)}
function rollStep(dt){
  const r=G.roll,m=G.man;if(!r)return;r.t-=dt;r.spin+=dt*11*Math.max(.25,r.t);m.roll=r.spin;m.x+=r.vx*dt;m.z+=r.vz*dt;r.vx*=1-dt*2.2;r.vz*=1-dt*2.2;collide(m,.45);
  if(r.t<=0){G.roll=null;m.roll=0}}
// ---- riding in your friend's car ----
const canRide=()=>G.other&&!G.other.away&&G.other.man===null&&G.other.look.car!=='bike'&&!G.ride&&Math.hypot(G.other.x-G.man.x,G.other.z-G.man.z)<5.5;
function rideStep(){
  const c=G.other,m=G.man;if(!c||c.away||c.man){const last=c||G.me;G.ride=false;m.x=last.x+Math.cos(last.h||0)*2.6;m.z=last.z-Math.sin(last.h||0)*2.6;collide(m,.45);say('نزلت من العربية',1.4);return}
  m.x=c.x;m.z=c.z;m.h=c.h;m.y=0}
function rideCamera(dt){
  const c=G.other;if(!G.cam)G.cam={a:c.h};G.cam.a+=angle(c.h-G.cam.a)*Math.min(1,dt*4);const s=Math.sin(G.cam.a),k=Math.cos(G.cam.a);let d=11;
  for(let i=0;i<6;i++){const p={x:c.x-s*d,z:c.z-k*d,vx:0,vz:0,h:0,drift:1},px=p.x,pz=p.z;collide(p,.3);if(Math.hypot(p.x-px,p.z-pz)<.05)break;d*=.82}
  view([c.x-s*d,floorAt(c.x,c.z)+4.6,c.z-k*d],[c.x+s*4,floorAt(c.x,c.z)+.8,c.z+k*4],1.05);scene(G.cam.a,false);motionBlur(Math.hypot(c.vx,c.vz));drawHud(Math.hypot(c.vx,c.vz))}
// ---- race invitations ----
function invite(mode){
  if(mode==='free'||!link||!G?.other){go(mode);return}
  net({k:'invite',mode});say('أرسلت دعوة لصاحبك… مستني يوافق',3)}
function invited(mode){
  play('coin',.9);
  sheet('🏁 '+(friend||'صاحبك')+' داعيك لسباق',[['✅ أنضم للسباق','gold',()=>{net({k:'accept',mode});begin(mode)}],['لا، ما هسي','',()=>net({k:'decline'})]])}
// ---- the mosque: adhan, iqama, washing and prayer ----
const SALAH=[['الفجر',5.0,2],['الظهر',12.0,4],['العصر',15.4,4],['المغرب',18.6,3],['العشاء',20.0,4]];
const clockText=h=>String(h|0).padStart(2,'0')+':'+String(Math.round((h%1)*60)%60).padStart(2,'0');
const currentSalah=()=>{const h=hourNow();if(h>=6.2&&h<SALAH[1][1])return['الضحى',6.2,2];let s=SALAH[4];for(const q of SALAH)if(h>=q[1])s=q;return s};
const nextSalah=()=>{const h=hourNow();return SALAH.find(q=>q[1]>h)||SALAH[0]};
const ADHAN_URLS=['https://github.com/AalianKhan/adhans/blob/master/adhan.mp3?raw=true','https://www.islamcan.com/audio/adhan/azan1.mp3'];
const FAJR_URLS=['https://github.com/AalianKhan/adhans/blob/master/adhan_fajr.mp3?raw=true'];
const adhan={el:new Audio(),list:[],resume:false};
adhan.el.onerror=()=>{const u=adhan.list.shift();if(u){adhan.el.src=u;adhan.el.play().catch(()=>{})}};
adhan.el.onended=()=>{if(adhan.resume){adhan.resume=false;media.el.play().catch(()=>{})}};
function playAdhan(fajr,vol){adhan.list=[...(fajr?FAJR_URLS:[]),...ADHAN_URLS];adhan.resume=!!media.kind&&!media.el.paused;media.el.pause();hum('music',0);
  adhan.el.src=adhan.list.shift();adhan.el.volume=vol;adhan.el.play().catch(()=>{})}
function stopAdhan(){adhan.list=[];adhan.el.pause();adhan.resume=false}
const nearMosque=r=>{const f=focus();return Math.hypot(f.x-590,f.z)<r};
function banner(title,lines,seconds){G.banner={title,lines,t:seconds}}
function adhanStep(dt){
  const h=hourNow(),last=G.lastHour??h;G.lastHour=h;
  for(const [name,at] of SALAH)if(last<at&&h>=at&&h-last<1){
    const fajr=name==='الفجر';if(!nearMosque(320))say('🕌 أذان '+name+' — '+clockText(at),3);G.iqama={name,t:75};
    if(nearMosque(320)){playAdhan(fajr,nearMosque(120)?1:.5);
      banner('🕌 أذان '+name,['الله أكبر الله أكبر، الله أكبر الله أكبر','أشهد أن لا إله إلا الله (مرتين)','أشهد أن محمداً رسول الله (مرتين)','حي على الصلاة (مرتين)','حي على الفلاح (مرتين)',...(fajr?['الصلاة خير من النوم (مرتين)']:[]),'الله أكبر الله أكبر، لا إله إلا الله'],40)}}
  if(G.iqama&&(G.iqama.t-=dt)<=0){const n=G.iqama.name;G.iqama=null;say('🕌 إقامة صلاة '+n,3);
    if(nearMosque(120)){stopAdhan();beep([392,523]);banner('🕌 إقامة صلاة '+n,['الله أكبر الله أكبر','أشهد أن لا إله إلا الله، أشهد أن محمداً رسول الله','حي على الصلاة، حي على الفلاح','قد قامت الصلاة، قد قامت الصلاة','الله أكبر الله أكبر، لا إله إلا الله'],14)}}
  if(G.banner&&((G.banner.t-=dt)<=0||!nearMosque(340)))G.banner=null}
const WUDU=[['w_hands','النية، وقول: بسم الله'],['w_hands','اغسل الكفين — ٣ مرات'],['w_mouth','المضمضة والاستنشاق — ٣ مرات'],['w_face','اغسل الوجه — ٣ مرات'],['w_armR','اليد اليمنى إلى المرفق — ٣ مرات'],['w_armL','اليد اليسرى إلى المرفق — ٣ مرات'],['w_head','امسح الرأس — مرة'],['w_ears','امسح الأذنين — مرة'],['w_footR','الرجل اليمنى إلى الكعبين — ٣ مرات'],['w_footL','الرجل اليسرى إلى الكعبين — ٣ مرات'],['sit','الدعاء: أشهد أن لا إله إلا الله وحده لا شريك له، وأشهد أن محمداً عبده ورسوله']];
function prayerSteps([name,,n]){
  const s=[['qiyam','استقبل القبلة وانوِ بقلبك صلاة '+name]];
  for(let r=1;r<=n;r++){const R_='الركعة '+['الأولى','الثانية','الثالثة','الرابعة'][r-1]+' — ';
    if(r===1)s.push(['takbir',R_+'تكبيرة الإحرام: الله أكبر'],['qiyam',R_+'القيام: اقرأ الفاتحة وسورة']);
    else s.push(['qiyam',R_+'الله أكبر، قم واقرأ الفاتحة'+(r===2?' وسورة':'')]);
    s.push(['ruku',R_+'الله أكبر — الركوع: سبحان ربي العظيم (٣)'],['idle',R_+'سمع الله لمن حمده، ربنا ولك الحمد'],
      ['sujud',R_+'الله أكبر — السجود: سبحان ربي الأعلى (٣)'],['julus',R_+'الله أكبر — الجلوس: رب اغفر لي'],['sujud',R_+'الله أكبر — السجدة الثانية: سبحان ربي الأعلى (٣)']);
    if(r===n)s.push(['julus','التشهد الأخير والصلاة الإبراهيمية']);else if(r===2)s.push(['julus','الله أكبر — التشهد الأوسط'])}
  s.push(['salamR','السلام عليكم ورحمة الله — يمين'],['salamL','السلام عليكم ورحمة الله — شمال']);return s}
const worshipSpot=()=>{if(!G.foot||G.ride)return null;const m=G.man;
  if(m.x>531&&m.x<553&&m.z>29&&m.z<36.4)return 'wudu';
  if(m.x>561&&m.x<619&&m.z>-29.4&&m.z<9.4)return 'pray';return null};
function worshipPress(){
  const w=G.worship,m=G.man;
  if(!w){const spot=worshipSpot();if(!spot)return false;
    if(spot==='wudu'){const x=534+clamp(Math.round((m.x-534)/4),0,4)*4;m.x=x;m.z=34.4;m.h=0;G.worship={kind:'wudu',i:0,steps:WUDU,title:'الوضوء'}}
    else{if(!G.wudu){say('توضأ أول — الوضوء في الحوش',2.2);return true}const s=currentSalah();m.h=-1.5708;m.x=clamp(m.x,564,616);G.worship={kind:'pray',i:0,steps:prayerSteps(s),title:'صلاة '+s[0]+' — '+s[2]+' ركعات'}}
    m.y=0;stopAdhan();G.banner=null;release();play('coin',.3,.7);return true}
  if(++w.i>=w.steps.length){G.worship=null;if(w.kind==='wudu'){G.wudu=true;say('توضأت ✨ ادخل الجامع للصلاة',2.5)}else say('تقبل الله 🤲',2.5)}
  return true}
function worshipCancel(){G.worship=null}
function worshipModel(){ // you, washing or praying
  const w=G.worship,m=G.man,pose=w.steps[w.i][0];
  if(w.kind==='wudu'){sitting('man',chain(T(m.x,0,m.z),RY(m.h)),pose,prof.outfit);
    const wet=Math.floor(Date.now()/90)%4;for(let i=0;i<5;i++)hbox(T(m.x,1.05-((i*.2+wet*.05)%1)*.9,35.7),.05,.11,.05,'#8fd8ff',.8)}
  else put(personMesh('man',pose,0,prof.outfit),chain(T(m.x,.07,m.z),RY(m.h)))}
function worshipCamera(){
  const m=G.man,pray=G.worship.kind==='pray';
  view(pray?[m.x+1.4,2.2,m.z+3.6]:[m.x-2.6,2.3,m.z-.6],pray?[m.x-.2,1.6,m.z]:[m.x+.2,1.5,m.z+.5],.95);scene(pray?3.6:.9,false);drawHud(0)}
function textWrap(line,x,y,max,size){const words=line.split(' ');let row='',n=0;ctx.font='bold '+size+'px sans-serif';
  for(const w of words){const t=row?row+' '+w:w;if(ctx.measureText(t).width>max&&row){text(row,x,y+n*(size+5),size);row=w;n++}else row=t}
  text(row,x,y+n*(size+5),size);return n+1}
function dubaiHud(){
  const f=focus();if(f.z>-1690)return;let best=null,d=90;
  for(const t of DUBAI.towers)if(t.name){const q=Math.hypot(t.x-f.x,t.z-f.z)-(t.box[2]-t.box[0])/2;if(q<d){d=q;best=t}}
  if(best)text('🏙 '+best.name,W/2,56,15,'#ffd86a')}
function mosqueHud(){
  const panel=(y,h)=>{ctx.fillStyle='#06140ee0';ctx.fillRect(W*.14,y,W*.72,h)};
  if(G.worship){const w=G.worship;panel(34,70);text(w.title+'  ('+(w.i+1)+'/'+w.steps.length+')',W/2,52,13,'#ffd86a');textWrap(w.steps[w.i][1],W/2,75,W*.68,14);text('دوس زر الضرب للخطوة الجاية',W/2,H-14,12,'#bfe9ff');return}
  if(G.banner){const b=G.banner,n=b.lines.length;panel(36,34+n*17);text(b.title,W/2,56,14,'#ffd86a');b.lines.forEach((l,i)=>text(l,W/2,76+i*17,12))}
  else if(nearMosque(110)){const c=currentSalah(),n=nextSalah();text('🕌 '+c[0]+' '+clockText(c[1])+' • القادم '+n[0]+' '+clockText(n[1]),W/2,56,13,'#ffd86a')}
  const spot=worshipSpot();if(spot)text(spot==='wudu'?'دوس زر الضرب عشان تتوضأ':G.wudu?'دوس زر الضرب عشان تصلي':'توضأ أول في الحوش',W/2,H*.62,15,'#bfffcf')}
function ground(x,z){ // height of the country under your feet
  if(x>-879&&x<-861&&z>-8.1&&z<-2.7){const u=clamp(x+879,0,19.99),i=u|0;return lerp(BRIDGE[i],BRIDGE[i+1],u-i)}
  if(x>-808&&z<700)return 0;
  for(const L of LANDS){const u=(x-L.x+L.half)/L.step,v=(z-L.z+L.half)/L.step;if(u<0||v<0||u>=L.n-1||v>=L.n-1)continue;
    const i=u|0,j=v|0,a=u-i,b=v-j,h=(p,q)=>L.hm[q*L.n+p]/20;
    return lerp(lerp(h(i,j),h(i+1,j),a),lerp(h(i,j+1),h(i+1,j+1),a),b)}
  return 0}
const floorAt=(x,z)=>onWalk(x,z)?.25:ground(x,z);
function landMesh(L){
  const p=new Int16Array(bytes_(L.p)),c=new Uint8Array(bytes_(L.c)),tris=p.length/9,d=new Float32Array(tris*30);
  for(let t=0,o=0;t<tris;t++){const k=t*9,x=i=>p[k+i*3]/100+L.x,y=i=>p[k+i*3+1]/100,z=i=>p[k+i*3+2]/100+L.z;
    const ax=x(1)-x(0),ay=y(1)-y(0),az=z(1)-z(0),bx=x(2)-x(0),by=y(2)-y(0),bz=z(2)-z(0);
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    for(let i=0;i<3;i++){d[o++]=x(i);d[o++]=y(i);d[o++]=z(i);d[o++]=nx;d[o++]=ny;d[o++]=nz;d[o++]=c[t*3]/255;d[o++]=c[t*3+1]/255;d[o++]=c[t*3+2]/255;d[o++]=L.id==='town'&&c[t*3+2]>c[t*3]+40&&c[t*3+2]>140&&y(i)>1?.4:0}}
  return buffer(d)}
let fieldMesh=null;
const FIELDS=[[-970,-930,47,70],[-975,-945,-78,-60]];
function fields(){const g=builder();for(const [x0,x1,z0,z1] of FIELDS)for(let z=z0;z<=z1;z+=2.6)for(let x=x0;x<x1;x+=2){const y=ground(x+1,z);g.box(x+1,y-.05,z,2.05,.16,1.3,'#6a4a2c');
    for(let k=0;k<3;k++){const px=x+.3+k*.65,tall=.3+((x*7+z*13+k*5)%5+5)%5*.07;g.box(px,y+.1,z,.14,tall,.14,'#4f9a3a');g.box(px,y+.1+tall*.6,z,.42,.08,.14,'#7ac04a')}}
  return buffer(g.d)}
function landsPass(f){for(const L of LANDS)if(Math.hypot(f.x-L.x,f.z-L.z)<460){L.mesh||=landMesh(L);put(L.mesh,I)}
  if(f.x<-700){fieldMesh||=fields();put(fieldMesh,I)}}
// people made from the models: each pose is built once, then reused
const PEOPLE={};for(const id of ['man','man_lo','elf','exp','exp_lo']){const m=WORLD[id];PEOPLE[id]={n:m.n,h:m.h,p:new Int16Array(bytes_(m.p)),c:new Uint8Array(bytes_(m.c)),t:new Uint16Array(bytes_(m.t)),j:new Uint8Array(bytes_(m.j)),w:new Uint8Array(bytes_(m.w))}}
const ANIMS={};for(const k in WORLD.anims)ANIMS[k]=new Float32Array(bytes_(WORLD.anims[k]));
const poses=new Map();
const SKIN=[[1.12,1.1,1.08],[.94,.86,.8],[.7,.58,.5],[.46,.36,.3]];
const KITS={k0:['#e0182e','#f4f4f4'],k1:['#1558e0','#10163a'],g0:['#ffd400','#141414'],g1:['#10c060','#141414']}; // football shirts and trousers
function personMesh(id,anim,frame,outfit){
  const key=id+anim+frame+'/'+outfit;let mesh=poses.get(key);if(mesh)return mesh;
  let skin=null;const tone=typeof outfit==='string'&&/^([kg][01])s(\d)$/.exec(outfit);if(tone){outfit=tone[1];skin=SKIN[tone[2]]}
  const m=PEOPLE[id],M=ANIMS[anim],base=frame*24*12,pos=new Float32Array(m.n*3),nor=new Float32Array(m.n*3),col=new Float32Array(m.n*3);
  const fit=KITS[outfit]||(outfit==='cop'?['#1c3f94','#141a30']:outfit==='gang'?['#6a1060','#14101a']:outfit&&OUTFITS[outfit]),shirt=fit&&hex(fit[0]),pants=fit&&hex(fit[1]);
  for(let v=0;v<m.n;v++){const x=m.p[v*3]/1000,y=m.p[v*3+1]/1000,z=m.p[v*3+2]/1000;let X=0,Y=0,Z=0;
    for(let k=0;k<4;k++){const w=m.w[v*4+k]/255;if(!w)continue;const o=base+m.j[v*4+k]*12;
      X+=w*(M[o]*x+M[o+1]*y+M[o+2]*z+M[o+3]);Y+=w*(M[o+4]*x+M[o+5]*y+M[o+6]*z+M[o+7]);Z+=w*(M[o+8]*x+M[o+9]*y+M[o+10]*z+M[o+11])}
    pos[v*3]=X;pos[v*3+1]=Y;pos[v*3+2]=Z;
    let r=m.c[v*3]/255,g=m.c[v*3+1]/255,b=m.c[v*3+2]/255;
    if(shirt){const lum=(r+g+b)/3,grey=Math.max(r,g,b)-Math.min(r,g,b)<.09;
      if(y>.95&&y<1.52&&grey&&lum<.55){const s=clamp(lum/.33,.35,1.35);r=shirt[0]*s;g=shirt[1]*s;b=shirt[2]*s}
      else if(y>.12&&y<.98&&b>=r&&lum<.4){const s=clamp(lum/.18,.45,1.5);r=pants[0]*s;g=pants[1]*s;b=pants[2]*s}}
    if(skin&&r>.3&&r>g*1.12&&g>=b*.98&&r-b>.1){r=Math.min(1,r*skin[0]);g=Math.min(1,g*skin[1]);b=Math.min(1,b*skin[2])}
    col[v*3]=r;col[v*3+1]=g;col[v*3+2]=b}
  const T_=m.t;
  for(let t=0;t<T_.length;t+=3){const a=T_[t]*3,b=T_[t+1]*3,c=T_[t+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const i of [a,b,c]){nor[i]+=nx;nor[i+1]+=ny;nor[i+2]+=nz}}
  const d=new Float32Array(T_.length*10);
  for(let k=0,o=0;k<T_.length;k++){const i=T_[k]*3,l=Math.hypot(nor[i],nor[i+1],nor[i+2])||1;
    d[o++]=pos[i];d[o++]=pos[i+1];d[o++]=pos[i+2];d[o++]=nor[i]/l;d[o++]=nor[i+1]/l;d[o++]=nor[i+2]/l;d[o++]=col[i];d[o++]=col[i+1];d[o++]=col[i+2];d[o++]=0}
  mesh=buffer(d);poses.set(key,mesh);
  if(poses.size>520){const old=poses.keys().next().value;gl.deleteBuffer(poses.get(old).b);poses.delete(old)}
  return mesh}
function cycle(p){ // which step of the walk or run they are at
  const v=p.flee>0?6:p.moving===undefined?p.speed||1.6:p.moving;if(!(v>0))return['idle',0];
  const run=v>3,n=run?10:12,far=p.walk/2.3;return[run?'run':'walk',Math.floor(far/(run?2.7:1.55)*n)%n]}
const outfitOf=shirt=>Math.max(0,OUTFITS.findIndex(o=>o[0]===shirt));
function hero(p,weapon,outfit,id='man',you){ // every person is drawn here, at the same size
  let [move,frame]=cycle(p);const arm=weapon&&weapon.ammo?'gun':p.swing>0?'swing':'';let anim=move+arm;
  const hold=you&&G.holding;if(hold&&move==='idle'){anim=hold.t<.32?'pocket':'phone';frame=0}
  if(p.roll){anim='julus';frame=0}
  const down=p.down>0,model=chain(T(p.x,floorAt(p.x,p.z)+(p.y||0),p.z),RY(p.h),down?chain(T(0,.25,0),RX(-1.5708)):p.roll?chain(T(0,.55,0),RX(p.roll),T(0,-.55,0)):I);
  put(personMesh(id,anim,frame,outfit),model);
  if(p.kind==='cop')hbox(chain(model,T(0,1.8,0)),.26,.08,.28,'#14265a');
  if(you&&prof.ears){const c=prof.ears==='bt'?'#f4f4f4':'#e8e8e8';for(const x of [-.085,.085]){hbox(chain(model,T(x,1.65,.01)),.035,.05,.04,c);
      if(prof.ears==='wired')hbox(chain(model,T(x*.75,1.37,.14),RX(-.12)),.012,.52,.012,c)}
    if(prof.ears==='wired')hbox(chain(model,T(0,1.1,.16)),.14,.012,.012,c)}
  const h=WORLD.hands[anim][frame];
  if(anim==='phone'){hbox(chain(model,T(h[0]+.02,h[1]+.07,h[2]+.03),RX(-.5)),.085,.17,.022,myPhone().body);hbox(chain(model,T(h[0]+.02,h[1]+.07,h[2]+.017),RX(-.5)),.07,.145,.004,'#9fe4ff',1);return}
  if(!weapon||weapon.id==='fist')return;
  const len=weapon.id==='bat'?.9:weapon.id==='rifle'?.95:weapon.id==='smg'?.5:.28;
  hbox(chain(model,T(h[0],h[1]-.02,h[2]+len*.4)),weapon.id==='bat'?.09:.07,weapon.id==='bat'?.09:.11,len,weapon.id==='bat'?'#b98a4a':'#17181d')}
function dress(p){if(!p.who){p.who=Math.random()<.25?'exp_lo':'man_lo';p.fit=p.kind==='cop'?'cop':p.kind==='gang'?'gang':Math.random()*5|0;if(p.kind)p.who='man_lo'}return p}
function npc(p,weapon){dress(p);hero(p,weapon,p.fit,p.who)}
function sitting(id,model,anim,outfit=0){put(personMesh(id,anim,0,outfit),chain(model,T(0,-.14,-.12)))}
// the farmers
const at_=(L,x,z)=>({x:LANDS[L].x+x,z:LANDS[L].z+z});
function villagers(){
  const walk=(who,L,...pts)=>{const way=pts.map(q=>at_(L,...q));return newMan(way[0].x,way[0].z,0,{who,way,i:1,dir:1,speed:rnd(1.1,1.5),moving:1,walk:rnd(0,9)})};
  const stand=(who,L,x,z,h)=>newMan(at_(L,x,z).x,at_(L,x,z).z,h,{who,moving:0});
  return[walk('elf',1,[-70,-6],[-40,-3.5],[-12,0],[12,1]),walk('exp',1,[72,4],[45,1],[10,-1],[-20,-3]),walk('exp',0,[-54,10],[-12,10]),walk('elf',0,[12,-10],[52,-10]),
    ...FIELDS.flatMap(([x0,x1,z0,z1],n)=>[0,1,2].map(i=>{const x=x0+5+i*11,z=z0+2.6*(1+i*2)+1.3;return newMan(x,z,i%2?-1.5708:1.5708,{who:['man_lo','exp_lo','elf'][(i+n)%3],fit:(i+n)%5,farm:[x0+2,x1-2],moving:0,walk:i*1.3+n})})),
    stand('elf',1,6,7,3.14),stand('exp',1,-19,6.5,3.14),stand('exp',1,-47,-7,.2),stand('elf',1,-8,-10,0),stand('exp',1,-55,27,2.4),stand('elf',1,-30,44,1.2),stand('exp',1,62,-6,-.3),stand('elf',0,-30,-26,.7),
    ...[0,1,2,3,4,5,6,7,8,9].map(i=>{const x=(i%2?1:-1)*(19+i%3*3),way=[{x,z:-1710-i*9},{x,z:-1930+i*7}];return newMan(x,way[0].z-i*12,0,{who:i%3?'man_lo':'exp_lo',fit:i%5,way,i:1,dir:1,speed:rnd(1.2,1.8),moving:1,walk:i})})]}
function villagersStep(dt){
  const f=focus();if(inCity(f.x,f.z,-20))return;
  for(const p of G.folk){
    if(Math.hypot(p.x-f.x,p.z-f.z)>110)continue;
    const c=G.me,d=Math.hypot(p.x-c.x,p.z-c.z);if(!G.foot&&d<2.4&&d>.01){p.x+=(p.x-c.x)/d*(2.4-d);p.z+=(p.z-c.z)/d*(2.4-d)}
    if(p.farm){p.walk+=dt*5;p.x+=Math.sin(p.h)*dt*.18;if(p.x<p.farm[0])p.h=1.5708;if(p.x>p.farm[1])p.h=-1.5708}
    else if(p.way){const t=p.way[p.i],near=G.foot&&Math.hypot(p.x-f.x,p.z-f.z)<1.3;p.moving=near?0:p.speed;
      if(!near)step(p,t.x,t.z,p.speed,dt);
      p.wait=(p.wait||0)+dt;if(Math.hypot(t.x-p.x,t.z-p.z)<1.2||p.wait>60){p.wait=0;if(p.i+p.dir<0||p.i+p.dir>=p.way.length)p.dir*=-1;p.i+=p.dir}}
    else if(G.foot&&Math.hypot(p.x-f.x,p.z-f.z)<4)p.h+=angle(Math.atan2(f.x-p.x,f.z-p.z)-p.h)*Math.min(1,dt*4)}}
function villagersPass(f){
  if(inCity(f.x,f.z,0))return;
  for(const p of G.folk)if(Math.hypot(p.x-f.x,p.z-f.z)<90){const [anim,frame]=p.farm?['farm',Math.floor(p.walk)%8]:cycle(p),s=PEOPLE[p.who].h,model=chain(T(p.x,ground(p.x,p.z)+(p.farm?.1:0),p.z),RY(p.h),S(s,s,s));
    put(personMesh(p.who,anim,frame,p.fit||0),model);
    if(p.farm){const h=WORLD.hands.farm[frame],dy=.08-h[1],dz=.42,l=Math.hypot(dy,dz),tilt=Math.atan2(-dz,-dy);
      hbox(chain(model,T(h[0]+.1,h[1]+dy/2,h[2]+dz/2),RX(tilt)),.05,l,.05,'#8a6a3a');hbox(chain(model,T(h[0]+.1,.08,h[2]+dz)),.26,.06,.1,'#4a4e58')}}}
function buildWorld(){
  buildKit();
  const g=builder(),{box,flat}=g;
  const white=hex('#e8e8ee'),yellow=hex('#e8b830'),walk=hex('#a8a49c'),grass=hex('#3f8a4a'),dark=hex('#2a2a32');
  flat(-EDGE-60,-EDGE-60,EDGE+60,EDGE+60,-.08,'#5a6a52');
  flat(-EDGE,-EDGE,EDGE,EDGE,0,'#3a3a40');
  const tree_=[];
  for(const r of ROADS)for(let i=0;i<N;i++){const a=ROADS[i]+RW,b=ROADS[i+1]-RW;
    for(let p=a+5;p<b-4;p+=10){flat(r-.18,p,r+.18,p+4,.02,yellow,.2);flat(p,r-.18,p+4,r+.18,.02,yellow,.2)}
    for(let k=-RW+2;k<RW-1;k+=3.2){flat(r+k,a+.3,r+k+1.5,a+3,.025,white,.15);flat(a+.3,r+k,a+3,r+k+1.5,.025,white,.15)}}
  for(const s of [-1,1])box(s*(EDGE+8.5)/2,0,-EDGE-.5,EDGE-6.5,2.2,1,walk); // the south gate
  for(const s of [-1,1])box(s*(EDGE+8.5)/2,0,EDGE+.5,EDGE-6.5,2.2,1,walk); // the north gate
  for(const s of [-1,1])box(EDGE+.5,0,s*(EDGE+8.5)/2,1,2.2,EDGE-6.5,walk); // the east gate
  for(const s of [-1,1])box(-EDGE-.5,0,s*(EDGE+8.5)/2,1,2.2,EDGE-6.5,walk); // the west gate
  flat(-812,-70,-EDGE-60,90,-.12,'#5a6a52');flat(-90,EDGE+60,110,718,-.12,'#5a6a52');
  let seed=11;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const tree=(x,z)=>{box(x,0,z,.6,3,.6,'#6b4a3a');box(x,2.8,z,3,1.8,3,'#2f7a46');box(x,4.4,z,1.8,1.5,1.8,'#3a9456')};
    for(const col of city)for(const B of col){
    box(B.x,0,B.z,B.x1-B.x0,.25,B.z1-B.z0,walk);
    for(const u of [.25,.75]){const x=lerp(B.x0,B.x1,u);for(const [z,dz] of [[B.z0+.7,0],[B.z1-.7,0]]){box(x,0,z,.22,6.5,.22,dark);B.boxes.push([x-.2,z-.2,x+.2,z+.2]);box(x,6.5,z,.9,.3,.9,yellow,1)}}
    if(B.kind==='park'){flat(B.x0+4,B.z0+4,B.x1-4,B.z1-4,.27,grass);
      for(let k=0;k<10;k++){const a=rand()*6.28,r=14+rand()*10;tree(B.x+Math.cos(a)*r,B.z+Math.sin(a)*r);B.boxes.push([B.x+Math.cos(a)*r-.4,B.z+Math.sin(a)*r-.4,B.x+Math.cos(a)*r+.4,B.z+Math.sin(a)*r+.4])}}
    else if(B.kind==='homes'){tree(B.x0+22,B.z0+1.8);tree(B.x1-22,B.z1-1.8)}
  }
  world=buffer(g.d);
  // the walk-in places
  shopMesh=PLACES.map(p=>{if(p.open)return null;const b=builder(),r=builder(),c=p.cx,z=p.z0,col=hex(p.col),wall='#d9cfc0',wood='#8a5a34';
    b.flat(c-9,z,c+9,z+13,.29,p.id==='hospital'?'#dfe8ea':'#9a7a5a');
    b.box(c,.25,z+12.8,18,5,.4,wall);for(const s of [-1,1]){b.box(c+s*8.8,.25,z+6.5,.4,5,13,wall);b.box(c+s*6.5,.25,z+.2,5,1.1,.4,wall);
      b.box(c+s*6.5,4.2,z+.2,5,1.1,.4,wall);for(const k of [4.1,8.9])b.box(c+s*k,1.35,z+.2,.3,2.9,.4,dark)}
    b.box(c,5.2,z-.1,18.4,1.3,.7,col,.8);for(const y of [5.12,6.5])b.box(c,y,z-.5,18.6,.09,.12,'#fff2b0',1);
    for(let k=0,x=c-4.2;k<9;k++){const ww=.45+((k*7)%3)*.18;b.box(x+ww/2,5.6,z-.5,ww,.5+((k*5)%2)*.22,.1,'#ffffff',1);x+=ww+.3}b.box(c,4.6,z-1.1,9,.25,2.4,col);
    b.box(c,.25,z+9.5,7,1.15,1,wood);b.box(c,1.4,z+9.5,7.3,.12,1.2,'#e8e0d0');
    if(p.id==='food'){for(const s of [-1,1])for(const k of [3,7]){b.box(c+s*5.8,.25,z+k,.2,.8,.2,dark);b.box(c+s*5.8,1.05,z+k,1.6,.12,1.6,wood);
        for(const q of [-1.25,1.25]){b.box(c+s*5.8+q,.25,z+k,.6,.55,.6,col);b.box(c+s*5.8+q*1.2,.8,z+k,.14,.75,.6,col)}
        b.box(c+s*5.8-.3,1.17,z+k,.5,.08,.5,white);b.box(c+s*5.8+.35,1.17,z+k+.2,.2,.3,.2,'#c02020')}
      for(let k=-3;k<=3;k+=1.5){b.box(c+k,1.52,z+9.5,.7,.16,.7,white);b.box(c+k,1.68,z+9.5,.45,.22,.45,'#c87a2a')}
      for(let k=-6;k<=6;k+=4)b.box(c+k,2.6,z+12.5,3,1.6,.1,'#242a34',.3)}
    else if(p.id==='guns'){for(let k=-6;k<=6;k+=3)for(const y of [1.8,2.8,3.8]){b.box(c+k,y,z+12.5,2.2,.18,.18,dark);b.box(c+k-.7,y-.35,z+12.5,.25,.5,.15,wood)}}
    else if(p.id==='clothes'){for(const s of [-1,1])for(let k=2;k<9;k+=1.1){b.box(c+s*7.4,1.2,z+k,1,1.5,.5,PAINTS[(k*3|0)%PAINTS.length]);b.box(c+s*7.4,2.75,z+k,.1,.1,1.2,dark)}}
    else if(p.id==='hospital'){for(const s of [-1,1])for(const k of [3,7]){b.box(c+s*6.5,.3,z+k,2,.7,3,white);b.box(c+s*6.5,1,z+k-1,1.6,.25,.7,'#9ac8e0')}b.box(c,2.6,z+12.5,.8,2.4,.1,'#e02030',.5);b.box(c,3.4,z+12.5,2.4,.8,.1,'#e02030',.5)}
    else if(p.id==='police'){for(let k=3;k<8.5;k+=.6)b.box(c+6,.25,z+5+k*.8,.12,3.6,.12,'#9aa0ac')}
    else{for(const s of [-1,1]){for(let k=0;k<3;k++)b.box(c+s*7,.3+k*.55,z+10.5,1.6,.5,1.6,k%2?dark:col);b.box(c+s*7,.3,z+3,1.8,1.3,.9,'#b02a2a')}}
    r.box(c,5.25,z+6.5,18,.35,13,'#5a5a66');r.box(c-4,5.6,z+7,3,.8,3,'#8a8a96');
    return{body:buffer(b.d),roof:buffer(r.d)}});
  // the arena
  const a=builder(),P=ROUTES.circuit.path,n=P.length,at_=(i,o,y)=>{const p=P[((i%n)+n)%n];return[p.x+p.rx*o,y,p.z+p.rz*o]};
  a.flat(ARENA.x-300,-220,ARENA.x+300,230,-.05,'#3f8a4a');
  for(let i=0;i<n;i++){const w=ARENA.half;a.quad(at_(i,-w,0),at_(i+1,-w,0),at_(i+1,w,0),at_(i,w,0),hex('#3a3a40'));
    for(const s of [-1,1]){a.quad(at_(i,s*w,.03),at_(i+1,s*w,.03),at_(i+1,s*(w-1.3),.03),at_(i,s*(w-1.3),.03),hex(i%4<2?'#d02030':'#f0f0f0'),.2);
      a.quad(at_(i,s*(w+.4),0),at_(i+1,s*(w+.4),0),at_(i+1,s*(w+.4),1.3),at_(i,s*(w+.4),1.3),hex(i%8<4?'#e8e8ee':'#2a5ad0'))}}
  for(let i=0;i<n;i+=9){const p=P[i];for(const s of [-1,1]){const o=s*(ARENA.half+9),x=p.x+p.rx*o,z=p.z+p.rz*o;
    if(nearPath(x,z)&&Math.hypot(nearPath(x,z).x-x,nearPath(x,z).z-z)<ARENA.half+7)continue;
    for(let t=0;t<3;t++){a.box(x+p.rx*s*t*2.4,0,z+p.rz*s*t*2.4,2.4,1.4+t*1.3,17,'#8a8a96',0,p.h);
      for(let k=-7;k<8;k+=2.4)a.box(x+p.rx*s*t*2.4+Math.sin(p.h)*k,1.4+t*1.3,z+p.rz*s*t*2.4+Math.cos(p.h)*k,.8,1,.8,PAINTS[(i+k*3+t+40|0)%PAINTS.length])}}}
  const s0=P[0];for(const s of [-1,1])a.box(s0.x+s0.rx*s*12,0,s0.z+s0.rz*s*12,1,9,1,'#e8e8ee',0,s0.h);a.box(s0.x,8,s0.z,24,1.6,.8,'#c01040',.5,s0.h);
  for(let k=-11;k<11;k++)for(let m=0;m<2;m++)a.quad(at_(m,k,.05),at_(m+1,k,.05),at_(m+1,k+1,.05),at_(m,k+1,.05),hex((k+m)&1?'#f0f0f0':'#15161c'),.2);
  arena=buffer(a.d);
}
// buildings around you: detailed up close, simple far away
const LOWS=['low-a','low-b','low-c','low-d','low-e','low-g'];
function buildingsPass(f,a){
  const fx=Math.sin(a),fz=Math.cos(a);
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){const B=city[i][j],dx=B.x-f.x,dz=B.z-f.z,d=Math.hypot(dx,dz);
    if(d>300||(d>70&&dx*fx+dz*fz<-45))continue;
    B.list.forEach((b,k)=>{
      if(!b.near){b.near=chain(T(b.x,.25,b.z),RY(b.yaw),S(b.s,b.s,b.s));b.low=LOWS[(k+i*3+j)%LOWS.length];
        const m=KIT.m[b.low],w=KIT.m[b.name].b;b.far=chain(T(b.x,.25,b.z),RY(b.yaw),S((w[1]-w[0])*b.s/(m.b[1]-m.b[0]),b.h/m.b[4],(w[3]-w[2])*b.s/(m.b[3]-m.b[2])))}
      const close=Math.hypot(b.x-f.x,b.z-f.z)<(b.name.startsWith('sky')?170:100);put(kitMesh[close?b.name:b.low],close?b.near:b.far)})}
  PLACES.forEach((p,i)=>{if(!shopMesh[i]||Math.hypot(p.x-f.x,p.z-f.z)>220)return;put(shopMesh[i].body,I);
    const inside=Math.abs(f.x-p.cx)<10&&f.z>p.z0-5&&f.z<p.z0+14;if(!inside)put(shopMesh[i].roof,I)});
}
// ---- people, bikes and the inside of the car: many small boxes drawn in one go ----
let HB=new Float32Array(1<<16),hn=0;
const colors={},rgb=c=>colors[c]||(colors[c]=hex(c));
const FACES=[[[0,1,0],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],[[0,-1,0],[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]],[[0,0,1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[0,0,-1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]],[[1,0,0],[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]],[[-1,0,0],[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]];
function hbox(m,sx,sy,sz,col,e=0){
  if(hn+360>HB.length){const bigger=new Float32Array(HB.length*2);bigger.set(HB);HB=bigger}
  const c=rgb(col),hx=sx/2,hy=sy/2,hz=sz/2;
  for(const f of FACES){const n=f[0],nx=m[0]*n[0]+m[4]*n[1]+m[8]*n[2],ny=m[1]*n[0]+m[5]*n[1]+m[9]*n[2],nz=m[2]*n[0]+m[6]*n[1]+m[10]*n[2];
    for(const k of [1,2,3,1,3,4]){const v=f[k],x=v[0]*hx,y=v[1]*hy,z=v[2]*hz;
      HB[hn++]=m[0]*x+m[4]*y+m[8]*z+m[12];HB[hn++]=m[1]*x+m[5]*y+m[9]*z+m[13];HB[hn++]=m[2]*x+m[6]*y+m[10]*z+m[14];
      HB[hn++]=nx;HB[hn++]=ny;HB[hn++]=nz;HB[hn++]=c[0];HB[hn++]=c[1];HB[hn++]=c[2];HB[hn++]=e}}
}
function flushBoxes(){if(!hn)return;gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,HB.subarray(0,hn),gl.DYNAMIC_DRAW);bind(dyn);gl.uniformMatrix4fv(U.model,false,I);gl.drawArrays(gl.TRIANGLES,0,hn/10);hn=0}
const TALL=.86; // a grown person next to a low sports car
const RIDER={shirt:'#c84a1e',pants:'#22263a',skin:'#7a4a30',hair:'#15161c'};
function drawBike(c,rider){
  const base=chain(T(c.x,c.y||0,c.z),RY(c.h),RZ(-(c.steer||0)*clamp(Math.hypot(c.vx||0,c.vz||0)/14,0,1)*.35));
  const at=(x,y,z,a=0)=>chain(base,T(x,y,z),RX(a));
  for(const z of [-.85,.9]){for(let k=0;k<3;k++)hbox(at(0,.45,z,k*.524+(c.wheel||0)),.2,.82,.34,'#121216');hbox(at(0,.45,z),.23,.3,.3,'#c9d2de')}
  const paint=c.look.paint;
  hbox(at(0,.75,0),.34,.34,1.3,paint);hbox(at(0,.98,.35),.4,.3,.6,paint);hbox(at(0,.99,-.4),.32,.14,.8,'#15161c');
  hbox(at(0,.5,0),.4,.36,.55,'#6a6e78');hbox(at(.24,.45,-.55),.14,.14,1,'#aab0bc');
  hbox(at(0,.85,.82,-.38),.14,.95,.14,'#aab0bc');hbox(at(0,1.34,.66),.85,.07,.07,'#15161c');hbox(at(0,1.15,.82),.3,.24,.14,'#fff6d0',1);
  if(c.box){hbox(at(0,1.35,-.95),.75,.6,.62,'#e0a020');hbox(at(0,1.66,-.95),.77,.06,.64,'#15161c')}
  if(rider){if(rider.you)sitting('man',chain(base,T(0,.2,-.25)),'sit',prof.outfit);else sitting('man_lo',chain(base,T(0,.2,-.25)),'sit',1)}
}
// the view from the driving seat: rounded trim, a real wheel and dials, and the bonnet of your own car
const cabins={},hoods={};
function smooth(){
  const d=[];
  const vert=(p,n,c,e)=>d.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],e);
  const unitv=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const quad=(p,n,c,e)=>{for(const k of [0,1,2,0,2,3])vert(p[k],n[k],c,e)};
  // a round bar following a path
  const tube=(path,r,col,e=0,sides=10)=>{const c=hex(col),rings=path.map((p,i)=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],t=unitv([b[0]-a[0],b[1]-a[1],b[2]-a[2]]);
      const u=unitv(cross(t,Math.abs(t[2])>.9?[0,1,0]:[0,0,1])),v=cross(t,u);
      return Array.from({length:sides+1},(_,k)=>{const q=k/sides*6.283,n=[0,1,2].map(j=>u[j]*Math.cos(q)+v[j]*Math.sin(q));return{p:n.map((x,j)=>p[j]+x*r),n}})});
    for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){const A=rings[i-1],B=rings[i];quad([A[k].p,B[k].p,B[k+1].p,A[k+1].p],[A[k].n,B[k].n,B[k+1].n,A[k+1].n],c,e)}};
  const ball=(m,rx,ry,rz,col,e=0)=>{const c=hex(col),P=(i,j)=>{const a=i/8*3.1416-1.5708,b=j/14*6.283,n=[Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b)];
      return{p:[m[0]+n[0]*rx,m[1]+n[1]*ry,m[2]+n[2]*rz],n:unitv([n[0]/rx,n[1]/ry,n[2]/rz])}};
    for(let i=0;i<8;i++)for(let j=0;j<14;j++){const q=[P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)];quad(q.map(v=>v.p),q.map(v=>v.n),c,e)}};
  // a side profile [z,y] swept across the car, curving towards you at the ends
  const sweep=(prof_,x0,x1,col,e=0,bend=.09)=>{const c=hex(col),P=(i,k)=>{const x=lerp(x0,x1,k/16),[z,y]=prof_[i];return[x,y,z-bend*(x*x)/1.4]};
    for(let i=1;i<prof_.length;i++){const dz=prof_[i][0]-prof_[i-1][0],dy=prof_[i][1]-prof_[i-1][1],n=unitv([0,dz,-dy]);
      for(let k=0;k<16;k++)quad([P(i-1,k),P(i,k),P(i,k+1),P(i-1,k+1)],[n,n,n,n],c,e)}};
  return{d,tube,ball,sweep};
}
const arc=(cx,cy,z,r,a0,a1,n=40)=>Array.from({length:n+1},(_,i)=>{const a=lerp(a0,a1,i/n);return[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z]});
function cabinParts(paint,suit,f1){
  const key=paint+suit+f1;if(cabins[key])return cabins[key];
  const c=smooth(),{tube,ball,sweep}=c,leather='#201e26',soft='#2c2a34',metal='#b8bec8',skin='#8a5638';
  // dashboard: padded top, stitched edge, brushed strip, lower panel
  sweep([[1.34,1.27],[1.2,1.35],[1.0,1.33],[.92,1.29],[.9,1.25]],-1.3,1.3,leather);
  sweep([[.9,1.25],[.93,1.16],[.95,1.12]],-1.3,1.3,soft);
  sweep([[.95,1.12],[.93,1.09],[.95,1.07]],-1.3,1.3,metal,.15);
  sweep([[.95,1.07],[.9,.9],[.75,.7],[.7,.4]],-1.3,1.3,leather);
  tube(Array.from({length:21},(_,i)=>{const x=-1.28+i*.128;return[x,1.253,.895-.09*x*x/1.4]}),.006,paint,.3);
  // the dial hood and two round dials
  sweep([[1.1,1.3],[.94,1.39],[.86,1.375],[.85,1.35]],.1,.62,leather);
  for(const x of [.24,.48]){ball([x,1.265,.9],.095,.095,.02,'#07080c');tube(arc(x,1.265,.875,.093,0,6.29),.008,metal);
    for(let k=0;k<=8;k++){const a=3.93-k*.59;tube([[x+Math.cos(a)*.062,1.265+Math.sin(a)*.062,.872],[x+Math.cos(a)*.08,1.265+Math.sin(a)*.08,.872]],.004,k>6?'#ff4040':'#e8eef4',.9,4)}}
  // centre screen, air vents, buttons
  tube([[-.52,1.335,.86],[-.1,1.335,.86],[-.1,1.1,.82],[-.52,1.1,.82],[-.52,1.335,.86]],.012,metal);
  sweep([[.85,1.325],[.815,1.11]],-.51,-.11,'#10405c',.8,.09);
  for(let k=0;k<3;k++)tube([[-.46,1.28-k*.055,.82],[-.16-k*.06,1.28-k*.055,.82]],.007,k?'#8fe8ff':'#8fffb0',1,5);
  for(const x of [-1.02,.86,-.72]){ball([x,1.18,.87],.085,.055,.02,'#08090c');tube(arc(x,1.18,.855,.075,0,6.29,20),.009,metal);tube([[x-.065,1.18,.84],[x+.065,1.18,.84]],.006,metal)}
  for(let k=0;k<4;k++)ball([-.45+k*.1,1.0,.84],.022,.022,.018,k===1?'#d03040':metal);
  // gear lever and centre tunnel
  tube([[-.05,.5,.55],[-.05,.95,.62]],.028,metal);ball([-.05,.99,.63],.06,.07,.06,leather);tube([[-.14,.55,.9],[-.14,.62,0]],.09,soft);tube([[.04,.55,.9],[.04,.62,0]],.09,soft);
  if(f1){tube(Array.from({length:17},(_,i)=>{const a=i/16*3.1416;return[Math.cos(a)*.78,1.42+Math.sin(a)*.62,.75-Math.sin(a)*.05]}),.045,'#15161c');tube([[0,1.3,1.5],[0,2.04,.7]],.04,'#15161c');
    for(const s of [-1,1])tube([[s*.78,1.42,.75],[s*.85,1.25,-.3]],.06,paint)}
  else{for(const s of [-1,1]){tube([[s*1.3,1.3,1.28],[s*1.2,1.66,.92],[s*1.04,1.98,.55],[s*.9,2.1,.25]],.052,'#17171d');
      tube([[s*1.32,1.27,1.2],[s*1.33,1.28,.3],[s*1.3,1.25,-.6]],.075,leather);tube([[s*1.25,1.22,1],[s*1.25,1.22,-.5]],.012,paint,.3);
      tube([[s*1.3,1.36,1.02],[s*1.4,1.38,1.0]],.02,'#17171d');ball([s*1.52,1.4,.98],.15,.085,.07,paint);ball([s*1.52,1.4,.91],.12,.065,.015,'#9ab8d0',.25)}
    tube([[-.9,2.1,.25],[-.45,2.14,.3],[0,2.15,.31],[.45,2.14,.3],[.9,2.1,.25]],.065,'#17171d');
    tube([[0,2.12,.42],[0,2.05,.48]],.012,'#17171d');ball([0,2.01,.49],.19,.06,.03,'#101014');ball([0,2.01,.462],.17,.046,.006,'#8fb0cc',.3)}
  // the wheel is its own piece so that it can turn (drawn around its own centre)
  const w=smooth();
  w.tube(arc(0,0,0,.215,0,6.2832,48),.026,leather,0,12);
  w.tube(arc(0,0,-.004,.215,1.45,1.69,8),.029,paint,.25);
  for(const a of [0,3.1416,4.712])w.tube([[0,0,0],[Math.cos(a)*.2,Math.sin(a)*.2,0]],.022,metal);
  w.ball([0,0,-.015],.075,.06,.03,soft);w.ball([0,0,-.047],.022,.022,.006,paint,.3);
  // hands at ten and two, with arms reaching from your seat
  for(const a of [.42,2.72]){const x=Math.cos(a)*.215,y=Math.sin(a)*.215,s=Math.sign(x);
    w.ball([x,y,-.01],.04,.05,.042,skin);for(let k=0;k<4;k++)w.tube([[x-s*.028,y-.034+k*.022,-.028],[x+s*.02,y-.03+k*.022,.03]],.011,skin,0,6);
    w.tube([[x-s*.01,y+.04,-.02],[x-s*.05,y+.03,-.012]],.013,skin,0,6);
    w.tube([[x,y-.02,-.03],[x+s*.05,y-.12,-.13]],.034,skin);w.tube([[x+s*.05,y-.12,-.13],[x+s*.13,y-.3,-.3],[x+s*.2,y-.5,-.42]],.05,suit)}
  return cabins[key]={body:buffer(c.d),wheel:buffer(w.d)};
}
// the front of your own car model, seen over the dashboard
function hoodMesh(l){
  const m=carModel(l),id=[l.car,l.paint,l.rim,l.tint,l.lights].join();if(hoods[id])return hoods[id];
  const d=m.body,out=[],k=SCALE/2.25;
  for(let t=0;t<d.length;t+=30){const zs=[d[t+2],d[t+12],d[t+22]],ys=[d[t+1],d[t+11],d[t+21]];
    if(Math.min(...zs)>1.05*k&&Math.max(...ys)<m.hood+.22)for(let i=0;i<30;i++)out.push(d[t+i])}
  return hoods[id]={mesh:buffer(out),hood:m.hood};
}
function cabin(me){
  const lift=(me.look.height||0)+.14,base=chain(T(me.x,(me.y||0)+lift,me.z),RY(me.h+me.slip*.4)),f1=me.look.car==='midnight';
  const parts=cabinParts(me.look.paint,OUTFITS[prof.outfit][0],f1),h=hoodMesh(me.look);
  gl.uniform1f(U.shine,.6);put(h.mesh,chain(base,T(0,1.2-h.hood,0)));gl.uniform1f(U.shine,0);
  put(parts.body,base);
  const wheel=chain(base,T(.36,1.18,.62),RX(.28),RZ(me.steer*1.7));put(parts.wheel,wheel);
  for(const [x,v] of [[.48,clamp(Math.hypot(me.vx,me.vz)*3.6/360,0,1)],[.24,clamp(me.rpm,0,1)]]){const a=3.93-v*4.72;
    hbox(chain(base,T(x,1.265,.868),RZ(a),T(.034,0,0)),.074,.008,.004,'#ff5030',1)}
}
// ---- car meshes: smooth normals, four separate wheels ----
const SCALE=2.62;
const decode=name=>{const bin=atob(window.CARBIN[name]),u=new Uint8Array(bin.length);for(let i=0;i<u.length;i++)u[i]=bin.charCodeAt(i);return new Int16Array(u.buffer)};
function carModel(l,shape){
  const key=l.car,src=shape||key,lamp=l.lights||CARS[key].pal[4],id=[src,l.paint,l.rim,l.tint,lamp].join();if(models[id])return models[id];
  const car=CARS[key],q=decode(src),count=q.length/4,[fx,rx,wy,wr]=CARS[shape==='traffic'?'apex':key].w;
  const pal=car.pal.map((c,i)=>hex(i===0?l.paint:i===7?l.rim:i===1?l.tint:i===4?lamp:c));
  const pos=i=>[q[i*4+2]/10000*SCALE,(q[i*4+1]/10000-(wy-wr))*SCALE,-q[i*4]/10000*SCALE];
  const faces=[],sum=new Map(),keyOf=i=>q[i*4]+','+q[i*4+1]+','+q[i*4+2];
  for(let t=0;t<count/3;t++){const a=pos(t*3),b=pos(t*3+1),c=pos(t*3+2),v=[0,1,2].map(k=>b[k]-a[k]),w=[0,1,2].map(k=>c[k]-a[k]);
    const n=[v[1]*w[2]-v[2]*w[1],v[2]*w[0]-v[0]*w[2],v[0]*w[1]-v[1]*w[0]];faces.push(n);
    for(let k=0;k<3;k++){const h=keyOf(t*3+k);let s=sum.get(h);if(!s)sum.set(h,s=[]);s.push(n)}}
  const out=[[],[],[],[],[]];
  for(let t=0;t<count/3;t++){const f=faces[t],fl=Math.hypot(...f)||1;
    for(let k=0;k<3;k++){const i=t*3+k,code=q[i*4+3],col=code%16,g=code>>4;let x=0,y=0,z=0;
      for(const m of sum.get(keyOf(i))){const d=(m[0]*f[0]+m[1]*f[1]+m[2]*f[2])/(fl*(Math.hypot(...m)||1));if(d>.55){x+=m[0];y+=m[1];z+=m[2]}}
      const n=Math.hypot(x,y,z)||1,p=pos(i),c=pal[col];out[g].push(p[0],p[1],p[2],x/n,y/n,z/n,c[0],c[1],c[2],col===1?.45:GLOW[col])}}
  const track=[0,0,0,0,0];
  for(let g=1;g<5;g++){const d=out[g];let lo=1e9,hi=-1e9;for(let i=0;i<d.length;i+=10){lo=Math.min(lo,d[i]);hi=Math.max(hi,d[i])}track[g]=(lo+hi)/2||0}
  let top=0,tail=0,nose=0,hood=0;for(let i=0;i<out[0].length;i+=10){const x=out[0][i],y=out[0][i+1],z=out[0][i+2];if(z<tail)tail=z;if(z>nose)nose=z;if(z<-1.4)top=Math.max(top,y);if(Math.abs(x)<.3&&Math.abs(z-1.15)<.2)hood=Math.max(hood,y)}
  return models[id]={body:out[0],meshes:out.map(buffer),hubs:[null,...[1,2,3,4].map(g=>[track[g],wr*SCALE,-(g<3?fx:rx)*SCALE])],top,tail,nose,hood};
}
let cubes={};
function unit(col,e=0){const id=col+e;if(cubes[id])return cubes[id];const c=hex(col),d=[];
  for(const [n,f] of [[[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],[[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]]],[[1,0,0],[[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]]])
    for(const i of [0,1,2,0,2,3])d.push(f[i][0]/2,f[i][1]/2,f[i][2]/2,n[0],n[1],n[2],c[0],c[1],c[2],e);
  return cubes[id]=buffer(d)}
const S=(x,y,z)=>new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]);
const rounds={};
function round(w,h,l,col,e=0){const id=[w,h,l,col,e].join();if(rounds[id])return rounds[id];const c=hex(col),d=[];
  bevel((...v)=>d.push(v[0],v[1],v[2],v[3],v[4],v[5],c[0],c[1],c[2],e),[w/2,h/2,l/2],Math.min(w,h,l)*.35);return rounds[id]=buffer(d)}
// springs: the body leans in bends, dips under braking, and jolts over kerbs
function suspend(c,floor){
  const now=performance.now()/1000,q=c.sus;
  if(!q||now-q.t>.3||Math.hypot(c.x-q.x,c.z-q.z)>6){c.sus={t:now,x:c.x,z:c.z,h:c.h,v:0,a:0,w:0,floor,p:0,dp:0,r:0,dr:0,y:0,dy:0,slow:0};return c.sus}
  const dt=now-q.t;if(dt<.004)return q;
  const v=((c.x-q.x)*Math.sin(c.h)+(c.z-q.z)*Math.cos(c.h))/dt,k=Math.min(1,dt*9);
  q.a=lerp(q.a,clamp((v-q.v)/dt,-30,30),k);q.w=lerp(q.w,clamp(angle(c.h-q.h)/dt,-3,3),k);
  if(Math.abs(floor-q.floor)>.07)q.dy+=clamp((floor-q.floor)*5,-1.2,1.2),q.dp+=clamp((q.floor-floor)*1.6,-.5,.5);
  if(Math.abs(v)>6&&Math.random()<dt*7)q.dy+=rnd(-.16,.16)*Math.min(1,Math.abs(v)/30);
  q.slow=q.a<-3&&v>1?.25:q.slow-dt;
  const tp=clamp(-q.a*.0042*Math.sign(v||1),-.05,.075),tr=clamp(q.w*v*.0042,-.085,.085);
  for(let left=Math.min(dt,.1);left>0;left-=.016){const s=Math.min(left,.016);
    q.dp+=((tp-q.p)*95-q.dp*9)*s;q.p+=q.dp*s;q.dr+=((tr-q.r)*80-q.dr*8)*s;q.r+=q.dr*s;q.dy+=(-q.y*140-q.dy*9)*s;q.y+=q.dy*s}
  Object.assign(q,{t:now,x:c.x,z:c.z,h:c.h,v,floor});return q}
function carLamps(c,m,base,q){
  const f1=c.look.car==='midnight',x=f1?.42:.68,y=f1?.5:.72,back=m.tail-.02,front=m.nose-.05,lit=darkness()>.3,braking=c.brake||q.slow>0;
  for(const s of [-1,1]){if(braking)hbox(chain(base,T(s*x,y,back)),.36,.13,.07,'#ff2222',1);else if(lit)hbox(chain(base,T(s*x,y,back)),.3,.07,.05,'#a81018',.9)}
  if(braking)hbox(chain(base,T(0,f1?.75:y+.12,back)),.3,.05,.05,'#ff3030',1);
  const turn=Math.abs(c.steer||0)>.35?Math.sign(c.steer):Math.abs(q.w)>.35?-Math.sign(q.w):0;
  if(turn&&Math.abs(q.v)>1&&performance.now()%700<380)for(const z of [back,front])hbox(chain(base,T(-turn*(x+.22),y,z)),.16,.11,.09,'#ffae10',1)}
function drawCar(c,shape){
  const l=c.look,m=carModel(l,shape),bounce=Math.sin(c.wheel*.7)*.012,size=l.size||1,lift=(l.height||0)+(size-1)*.34;
  c.y=lerp(c.y||0,floorAt(c.x,c.z),.35);
  const ground=chain(T(c.x,c.y,c.z),RY(c.h+c.slip)),q=suspend(c,floorAt(c.x,c.z));
  const base=chain(ground,T(0,bounce+lift+q.y,0),RZ(q.r+(c.drift?-c.drift*.04:0)),RX(q.p+(c.burning?-.03:c.shift>0?.018:0)));
  if(l.stripe){gl.uniform1f(U.design,l.stripe);gl.uniform3fv(U.paint,hex(l.paint));gl.uniform3fv(U.stripe,hex(l.stripeColor))}
  put(m.meshes[0],base);gl.uniform1f(U.design,0);
  const k_=SCALE/2.25,trim=chain(base,S(k_,k_,k_)),at_={nose:m.nose/k_,tail:m.tail/k_,top:m.top/k_,hood:m.hood/k_};
  const carbon=unit('#17181d'),wide=l.car==='midnight'?.9:1.9;
  if(l.splitter){const z=at_.nose-.12;put(carbon,chain(trim,T(0,.2,z),S(wide,.07,.55)));for(const s2 of [-1,1])put(unit(l.paint),chain(trim,T(s2*wide/2,.3,z+.05),S(.06,.24,.4)))}
  if(l.skirts)for(const s2 of [-1,1]){const x=s2*(l.car==='midnight'?.55:.99);put(carbon,chain(trim,T(x,.24,0),S(.14,.13,2.1)));put(unit(l.stripeColor),chain(trim,T(x*1.07,.25,0),S(.03,.04,2.1)))}
  if(l.scoop){const y=at_.hood+.05;put(round(.62,.16,.7,l.paint),chain(trim,T(0,y,1.15),RX(.08)));put(carbon,chain(trim,T(0,y+.01,1.51),S(.5,.11,.05)))}
  if(l.spoiler){const y=at_.top+.42,z=at_.tail+.28,paint=unit(l.paint),black=unit('#17181d');
    put(round(2.05,.09,.55,l.paint),chain(trim,T(0,y,z),RX(-.12)));for(const s of [-1,1]){put(black,chain(trim,T(s*.55,y-.24,z),S(.09,.46,.2)));put(black,chain(trim,T(s*1.03,y,z),S(.07,.28,.62)))}}
  if(screen!=='garage')carLamps(c,m,base,q);
  for(let g=1;g<5;g++){const [x,y,z]=m.hubs[g];
    put(m.meshes[g],chain(ground,T(x,y*size,z),RY(g<3?-c.steer*(c.drift?-.55:.42):0),RZ((x>0?1:-1)*(l.camber||0)),RX(c.wheel/size),S(1,size,size),T(-x,-y,-z)))}
}
// ---- driving ----
let G=null,on=false,screen='garage',last=0,raf=0,W=0,H=0,dpr=1,link=null,home={x:-35,z:5,h:1.5708};
const input={left:0,right:0,gas:0,brake:0,hand:0,nitro:0,clutch:0,fire:0,run:0,jump:0};
const stickJ={x:0,y:0,id:null},lookT={id:null,x:0,y:0};
let wheelTurn=0,wheelTouch=null,tilt=0,tiltOn=false;
window.onTilt=deg=>{tilt=+deg||0};
const useTilt=v=>{if(v!==tiltOn){tiltOn=v;tilt=0;App.tilt?.(v)}};
// -1 (left) .. 1 (right), from whichever control the player chose
function steering(){
  if(input.left||input.right)return(input.right?1:0)-(input.left?1:0);
  if(prof.steer==='wheel')return G?.me.look.car==='bike'?0:wheelTurn;
  if(prof.steer==='tilt'){const d=Math.abs(tilt)<2?0:tilt-Math.sign(tilt)*2;return clamp(d/28*prof.sens,-1,1)}
  return 0}
const manual=()=>prof.gear!=='auto';
const net=m=>{if(link)send({t:'r',...m})};
const release=()=>{for(const k in input)input[k]=0;touches.clear();stickJ.x=stickJ.y=0;stickJ.id=lookT.id=null;wheelTouch=null;wheelTurn=0};
function car(l,x,z,h){
  return{look:l,x,z,h,vx:0,vz:0,idx:0,total:0,throttle:0,drift:0,driftTime:0,slip:0,steer:0,brake:0,nitro:60,boost:0,spin:0,shield:0,item:null,wheel:0,roll:0,pitch:0,gear:1,rpm:.2,shift:0,
    lane:rnd(-4,4),skill:rnd(.93,1),done:0,brain:0,hitCool:0,flat:0};
}
function stats(c){const s=CARS[c.cls||c.look.car],p=c===G.me?parts(c.look.car):{engine:0,turbo:0,tires:0,brakes:0,nitro:0,weight:0};
  return{max:s.top/3.6*(1+p.engine*.02+p.turbo*.012),accel:27.8/s.t100*1.12*(1+p.engine*.04+p.turbo*.05+p.weight*.04),turn:s.turn*(1+p.weight*.02),
    alat:17*s.turn*(1+p.tires*.05+p.weight*.02),grip:9+p.tires*1.2,brake:15+p.brakes*2,fill:1+p.nitro*.2,turbo:p.turbo}}
const GEARS=[0,.23,.37,.51,.66,.82,1.02], PULL=[0,1,.93,.8,.64,.5,.4];
const lookPlain=(o)=>({car:'apex',paint:pick(PAINTS),rim:'#c9d2de',tint:'#0c1018',neon:'',size:1,height:0,camber:0,...o});
const POLICE_LOOK=()=>({...lookPlain({car:'crimson',paint:'#f2f4f8',rim:'#15161c'}),stripe:2,stripeColor:'#1a3a8a'});
function roadSpawn(t,near,min){
  for(let i=0;i<12;i++){t.vertical=Math.random()<.5;t.road=pick(ROADS.filter(r=>Math.abs(r-(t.vertical?near.x:near.z))<170));t.road??=0;t.dir=Math.random()<.5?1:-1;
    t.at=clamp((t.vertical?near.z:near.x)+rnd(-170,170),-470,470);const x=t.vertical?t.road:t.at,z=t.vertical?t.at:t.road;if(Math.hypot(x-near.x,z-near.z)>min)break}
  trafficStep(t,.001,true);return t}
function traffic(near){const list=[];
  for(let k=0;k<20;k++){const patrol=k<3,bike=k>16;const t=car(patrol?POLICE_LOOK():lookPlain(bike?{car:'bike'}:{}),0,0,0);t.patrol=patrol;t.ridden=bike;
    Object.assign(t,{speed:rnd(9,15),wait:0,shirt:pick(PAINTS)});list.push(roadSpawn(t,near,25))}
  return list}
function trafficStep(t,dt,placing){
  const lane=t.road+(t.vertical?-t.dir:t.dir)*5; // keeps to the right
  const h=t.vertical?(t.dir>0?0:3.1416):(t.dir>0?1.5708:-1.5708);
  const ahead=!placing&&(redAhead(t)||[...G.cars,...(G.man&&G.foot?[G.man]:[])].some(c=>{const dx=c.x-t.x,dz=c.z-t.z,f=dx*Math.sin(h)+dz*Math.cos(h),s=Math.abs(dx*Math.cos(h)-dz*Math.sin(h));return f>0&&f<11&&s<3}));
  t.v=lerp(t.v||0,ahead||t.wait>0?0:t.speed,Math.min(1,dt*(ahead?5:1.5)));t.wait-=dt;
  t.at+=t.dir*t.v*dt;if(Math.abs(t.at)>470){t.dir*=-1;t.at=clamp(t.at,-470,470)}
  const soft_=Math.max(0,1-dt*1.4);t.kx=(t.kx||0)*soft_;t.kz=(t.kz||0)*soft_;
  t.x=(t.vertical?lane:t.at)+t.kx;t.z=(t.vertical?t.at:lane)+t.kz;t.h=placing?h:t.h+angle(h-t.h)*Math.min(1,dt*8);t.wheel+=t.v*dt*2.4;
}
function begin(mode,opts={}){
  ac();quiet();release();
  const race=!!ROUTES[mode]||mode==='drag',keepPos=G&&G.mode==='free'&&G.me.look.car!=='bike';
  if(keepPos)home={x:G.me.x,z:G.me.z,h:G.me.h};
  G={mode,time:0,count:race||mode==='drift'?3.6:0,over:false,cars:[],traffic:[],smoke:[],skids:[],shots:[],oil:[],boxes:[],coins:[],msg:'',msgT:0,shake:0,cam:null,lap:1,netT:0,lastTick:4,score:0,combo:1,comboT:0,drifted:0,near:null,camCool:0};
  const slot=link?(link.host?0:1):0,l=myLook();
  let me;
  if(ROUTES[mode]){const P=G.path=ROUTES[mode].path,N=P.length,start=(k)=>{const i=(N-5-Math.floor(k/2)*4)%N,q=at(i,k%2?4:-4);const c=car(l,q.x,q.z,q.h);c.idx=i;c.total=i-N;return c};
    if(link){me=start(slot);if(G.other=remote(start(1-slot)))G.cars.push(G.other)}
    else{me=start(3);KEYS.filter(k=>k!==l.car&&k!=='bike').forEach((k,i)=>{const c=start(i);c.look={car:k,...look(k),paint:CARS[k].pal[0],rim:CARS[k].pal[7],neon:'',spoiler:0,stripe:0,splitter:0,skirts:0,scoop:0,size:1,height:0,camber:0};c.ai=true;c.cls=CARS[l.car]?l.car:'velocity';G.cars.push(c)})}
    for(const f of [])for(const off of [-4,0,4]){const p=at(f*N,off);G.boxes.push({x:p.x,z:p.z,t:0})}}
  else if(mode==='drag'){const lane=k=>car(l,DRAG.x0,DRAG.z+(k?-4.5:4.5),1.5708);
    me=lane(slot);
    if(link){if(G.other=remote(lane(1-slot)))G.cars.push(G.other)}
    else{const c=lane(1),k=pick(KEYS.slice(0,KEYS.indexOf(l.car)+2));c.look={...cleanLook({car:k}),neon:''};c.ai=true;c.skill=rnd(.97,1.06);G.cars.push(c)}}
  else if(mode==='drift'){me=car(l,PLAZA_C.x+(slot?5:-5),PLAZA_C.z-24,0);if(link&&(G.other=remote(car(l,PLAZA_C.x+(slot?-5:5),PLAZA_C.z-24,0))))G.cars.push(G.other)}
  else{me=car(l,home.x+(link&&slot?-6:0),home.z,home.h);if(link&&(G.other=remote(car(l,home.x,home.z,home.h))))G.cars.push(G.other);
    G.me=me;openInit();G.traffic=traffic(G.man);
    for(let k=0;k<0;k++){const r=pick(ROADS),a=rnd(-225,225),o=rnd(-6,6);G.coins.push(k%2?{x:r+o,z:a,t:0}:{x:a,z:r+o,t:0})}}
  G.me=me;G.cars.push(me);
  screen='drive';R('racegarage').hidden=true;R('raceend').hidden=true;R('racepanel').hidden=true;
}
// a friend in the same car and colour gets another colour here, to tell them apart
const distinct=l=>l.car===prof.car&&l.paint===look(prof.car).paint?{...l,paint:l.paint==='#ff7a00'?'#f2f4f8':'#ff7a00'}:l;
function remote(c){if(!link.look)return null;c.look=distinct(link.look);c.remote=true;return c}
function at(i,off=0){const P=G.path,N=P.length,p=P[((Math.round(i)%N)+N)%N];return{x:p.x+p.rx*off,z:p.z+p.rz*off,h:p.h,bend:p.bend}}
function nearIndex(c){const P=G.path,N=P.length;let best=c.idx,d=1e9;for(let k=-14;k<=14;k++){const i=(c.idx+k+N)%N,q=(P[i].x-c.x)**2+(P[i].z-c.z)**2;if(q<d){d=q;best=i}}return best}
const side=c=>{const p=G.path[c.idx];return(c.x-p.x)*p.rx+(c.z-p.z)*p.rz};
function say(t,d=1.4){if(!G)return;G.msg=t;G.msgT=d}
function hit(c,why){
  if(c.shield>0){c.shield=0;return}
  if(c.spin>0)return;c.spin=1.1;c.vx*=.35;c.vz*=.35;
  if(c===G.me){G.shake=.7;say(why,1.5)}play(why==='زيت!'?'screech':'boom',c===G.me?.8:.35);
}
function useItem(c){
  const it=c.item;if(!it||G.count>0)return;c.item=null;
  if(it==='shield'){c.shield=6;if(c===G.me)play('coin',.6,.7)}
  else if(it==='oil'){const o={x:c.x-Math.sin(c.h)*4,z:c.z-Math.cos(c.h)*4,t:14};G.oil.push(o);if(c===G.me)net({k:'oil',x:o.x,z:o.z})}
  else{G.shots.push({i:c.idx+3,off:side(c),by:c,t:3});play('fire',c===G.me?.7:.3);if(c===G.me)net({k:'rocket',i:c.idx+3,off:side(c)})}
}
function setGear(c,g){
  if(g===c.gear)return;
  if(c===G.me&&prof.gear==='clutch'&&!input.clutch){play('grind',.8);say('دوس الكلتش الأول!',1);return}
  const v=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);
  if(c===G.me&&((g<0&&v>3)||(g>0&&v<-3))){play('grind',.8);say('وقّف العربية الأول',1);return}
  const up=g>c.gear&&c.gear>0,perfect=up&&c.rpm>.82&&c.rpm<1;c.gear=g;c.shift=prof.gear==='clutch'&&c===G.me?.05:.16;
  if(c===G.me){play('shift',.8);if(up)play('turbo',.25+stats(c).turbo*.08,1.1);if(perfect&&manual()){c.boost=Math.max(c.boost,.5);say('غيار مظبوط! ⚡',.8);play('coin',.4,1.4)}}
}
const shift=(c,dir)=>setGear(c,clamp(c.gear+dir,c===G.me&&manual()?-1:1,6));
// one car, one step
function drive(c,dt,steer,gas,brake,hand,nitro){
  const size_=c.look.car==='bike'?.8:1.7;
  const s=stats(c),fx=Math.sin(c.h),fz=Math.cos(c.h),rx=-fz,rz=fx;
  let vf=c.vx*fx+c.vz*fz,vr=c.vx*rx+c.vz*rz;
  const auto=c!==G.me||!manual(),clutched=c===G.me&&prof.gear==='clutch'&&input.clutch;
  c.throttle=lerp(c.throttle,gas?1:0,Math.min(1,dt*7));
  if(c.spin>0){c.spin-=dt;c.h+=dt*11;c.vx*=1-dt*1.2;c.vz*=1-dt*1.2;c.drift=0}
  else{
    const hard=Math.abs(steer)>.3,want=(hand||(brake&&vf>22))&&hard&&vf>9;
    if(want&&!c.drift){c.drift=Math.sign(steer);c.driftTime=0}
    if(c.drift&&(vf<7||(!hand&&!brake&&(!hard||Math.sign(steer)!==c.drift||!gas)))){
      if(c.driftTime>.8){c.boost=Math.max(c.boost,Math.min(1.1,c.driftTime*.55));if(c===G.me){play('turbo',.6);say('دريفت رهيب!',1)}}
      c.drift=0}
    if(c.drift){c.driftTime+=dt;c.nitro=Math.min(100,c.nitro+18*s.fill*dt)}
    c.nitro=Math.min(100,c.nitro+2*s.fill*dt);
    const burn=nitro&&c.nitro>1&&vf>2;if(burn){c.nitro-=28*dt;if(!c.burning&&c===G.me)play('nitro',.8)}c.burning=burn;
    c.boost=Math.max(0,c.boost-dt);c.shift-=dt;
    const top=s.max*(burn?1.06:c.boost>0?1.03:1),gearTop=c.gear>0?top*GEARS[c.gear]:c.gear<0?11:0;
    const turning=gearTop?Math.abs(vf)/gearTop:0;
    c.rpm=lerp(c.rpm,clamp(clutched||!c.gear?.15+c.throttle*.85:Math.max(turning,.15+c.throttle*(c.gear===1?.45:.08)),.14,1.05),Math.min(1,dt*14));
    if(auto&&c.shift<=0){if(c.gear<1)setGear(c,1);else if(turning>.95&&c.gear<6&&gas)setGear(c,c.gear+1);else if(c.gear>1&&vf<s.max*GEARS[c.gear-1]*.7)setGear(c,c.gear-1)}
    const reversing=auto&&vf<.5&&brake&&!gas;
    if(reversing)vf=Math.max(-11,vf-6*dt);
    else if(brake){if(c.drift)vf-=4*dt;else vf-=Math.sign(vf)*Math.min(Math.abs(vf),s.brake*dt)}
    else if(gas&&!hand&&!clutched&&c.gear&&c.shift<=0){
      if(c.gear<0){if(vf>-11)vf-=5*dt}
      else{ // engine pull: weak when the gear is too high, cut at the rev limiter
        const r=turning,curve=r>=1.02?0:r<.25?.55+r*1.6*(c.gear===1?1.6:1):r<.8?.95+(r-.25)*.3:1.11-(r-.8)*.9;
        const lug=c.gear>1&&r<.3?clamp(r/.3,.18,1):1,drag=1-.72*Math.pow(clamp(vf/top,0,1),2);
        if(vf<0)vf+=12*dt;else vf+=s.accel*PULL[c.gear]*Math.min(1.15,curve)*lug*drag*(burn?1.6:c.boost>0?1.3:1)*dt;
        if(r>1.04)vf-=6*dt}}
    else vf-=Math.sign(vf)*Math.min(Math.abs(vf),(hand?11:c.gear&&!clutched?2.6:1)*dt);
    // turning is limited by tyre grip, so fast corners need braking first
    const yaw=steer*Math.min(2.3*clamp(Math.abs(vf)/8,0,1),s.alat/Math.max(8,Math.abs(vf)))*(vf<0?-1:1);
    const rate=c.drift?(1.15+.85*(Math.sign(steer)===c.drift?Math.abs(steer):hard?-.3:.35))*c.drift*s.turn:yaw;
    c.h-=rate*dt;
    vr*=Math.exp(-(c.drift?1.9:hand?3:s.grip)*dt);
    c.vx=fx*vf+rx*vr;c.vz=fz*vf+rz*vr;
    if(c.drift&&gas){const v=Math.hypot(c.vx,c.vz),t=Math.max(v,Math.min(30,v+7*dt));if(v>1){c.vx*=t/v;c.vz*=t/v}}
  }
  const steps=Math.max(1,Math.ceil(Math.hypot(c.vx,c.vz)*dt/1.2));let impact=0;
  for(let i=0;i<steps;i++){c.x+=c.vx*dt/steps;c.z+=c.vz*dt/steps;impact=Math.max(impact,collide(c,size_))}
  c.hitCool-=dt;
  if(impact>6&&c.hitCool<=0){c.hitCool=.5;if(c===G.me){play('crash',clamp(impact/25,.3,1));G.shake=.35;G.combo=1;G.comboT=0;G.drifted=0}
    for(let i=0;i<9;i++)G.smoke.push({x:c.x+Math.sin(c.h),y:.7,z:c.z+Math.cos(c.h),vx:rnd(-6,6),vy:rnd(1,7),vz:rnd(-6,6),t:.35,T:.35,s:.14,col:[1,.8,.3]})}
  c.steer=lerp(c.steer,steer,Math.min(1,dt*10));c.brake=brake&&vf>0?1:0;
}
function ai(c,dt){
  const v=Math.hypot(c.vx,c.vz);
  if(G.mode==='drag'){const d=angle(1.5708-c.h);c.skill=c.skill||1;drive(c,dt,clamp(-d*3,-1,1),c.x<DRAG.x1+15,c.x>DRAG.x1+15,false,c.x>-60&&c.nitro>20);return}
  const look_=at(c.idx+4+v*.22,c.lane*.6),diff=angle(Math.atan2(look_.x-c.x,look_.z-c.z)-c.h),steer=clamp(-diff*3.5,-1,1);
  const gap=clamp((G.me.total-c.total)/G.path.length*1.5,-.1,.1),s=stats(c);
  // brake early enough for every corner within stopping distance
  let limit=s.max*(.86+gap);const reach=v*v/24+30;
  for(let d=0;d<reach;d+=7){const bend=Math.abs(at(c.idx+d/2.3).bend);if(bend<.08)continue;const corner=s.alat*(.68+gap)*c.skill*27.6/bend;limit=Math.min(limit,Math.sqrt(corner+2*11*Math.max(0,d-8)))}
  c.brain-=dt;if(c.brain<=0){c.brain=rnd(1.5,3.5);c.lane=rnd(-4.5,4.5);if(c.item&&Math.random()<.7)useItem(c)}
  drive(c,dt,steer,v<limit,v>limit+2,false,limit>s.max*.9&&c.nitro>60&&gap>0);
}
function effects(c,dt){
  const v=Math.hypot(c.vx,c.vz),fx=Math.sin(c.h),fz=Math.cos(c.h);
  const lateral=Math.abs(c.vx*-fz+c.vz*fx),skid=(c.drift||lateral>5||(c.brake&&v>22)||c.spin>0)&&v>4;
  c.skid=skid;
  c.slip=lerp(c.slip,c.drift?-c.drift*.55:0,Math.min(1,dt*7));
  c.roll=lerp(c.roll,-(c.drift?c.drift*1.3:c.steer)*clamp(v/30,0,1)*.085,Math.min(1,dt*8));
  c.pitch=lerp(c.pitch,c.brake&&v>5?.06:c.burning?-.045:c.shift>0?.025:0,Math.min(1,dt*7));
  c.wheel+=v*dt*2.4;
  if(!skid)c.lastSkid=null;
  else{const h=c.h+c.slip,s=Math.sin(h),k=Math.cos(h),w=[-1,1].map(q=>({x:c.x-s*1.3+-k*q*.82,z:c.z-k*1.3+s*q*.82}));
    if(c.lastSkid&&Math.hypot(w[0].x-c.lastSkid[0].x,w[0].z-c.lastSkid[0].z)>.35){
      for(let i=0;i<2;i++)G.skids.push([c.lastSkid[i],w[i]]);c.lastSkid=w;if(G.skids.length>320)G.skids.splice(0,G.skids.length-320)}
    else if(!c.lastSkid)c.lastSkid=w;
    const spark=c.drift&&c.driftTime>.8;
    for(const p of w){if(Math.random()<dt*22)G.smoke.push({x:p.x+rnd(-.2,.2),y:.3,z:p.z+rnd(-.2,.2),vx:c.vx*.15+rnd(-1,1),vy:rnd(.6,2),vz:c.vz*.15+rnd(-1,1),t:.8,T:.8,s:.5,grow:2,col:hex(c.look.smoke||'#ece6f2')});
      if(spark&&Math.random()<dt*30)G.smoke.push({x:p.x,y:.25,z:p.z,vx:c.vx*.6+rnd(-4,4),vy:rnd(1,4),vz:c.vz*.6+rnd(-4,4),t:.25,T:.25,s:.12,col:c.driftTime>1.6?[1,.3,.9]:[.3,.95,1]})}}
  if(c.burning||c.boost>0){const h=c.h+c.slip;for(const q of [-.4,.4])if(Math.random()<dt*40){const s=Math.sin(h),k=Math.cos(h);
    G.smoke.push({x:c.x-s*2.2-k*q,y:.6,z:c.z-k*2.2+s*q,vx:c.vx*.8,vy:rnd(-.3,.3),vz:c.vz*.8,t:.16,T:.16,s:.3,col:c.burning?hex(c.look.flame||'#4dccff'):[1,.6,.15]})}}
}
const rank=()=>1+G.cars.filter(c=>c!==G.me&&(c.done?!G.me.done||c.done<G.me.done:!G.me.done&&ahead(c)>ahead(G.me))).length;
const ahead=c=>G.mode==='drag'?c.x:c.total;
function update(dt){
  if(G.count>0){
    G.count-=dt;const n=Math.ceil(G.count-.6);if(n!==G.lastTick){G.lastTick=n;if(n>0&&n<=3)play('tick',.9);else if(n<=0){play('go',.9);say('انطلق!',1)}}
    if(G.count>.6){G.me.rpm=lerp(G.me.rpm,input.gas?.92:.15,Math.min(1,dt*5));for(const t of G.traffic)trafficStep(t,dt);sounds();return}
    G.count=0;
  }else G.time+=dt;
  const me=G.me,race=!!ROUTES[G.mode];
  for(const c of G.cars){
    if(c.remote){c.x+=c.vx*dt;c.z+=c.vz*dt;if(c.to){c.age+=dt;c.x=lerp(c.x,c.to.x+c.vx*c.age,Math.min(1,dt*5));c.z=lerp(c.z,c.to.z+c.vz*c.age,Math.min(1,dt*5));c.h+=angle(c.to.h-c.h)*Math.min(1,dt*9)}}
    else if(c===me&&G.foot){const vf=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);drive(c,dt,0,false,vf>1&&!(G.coast>0),false,false)}
    else if(c===me){const steer=steering();
      if(!wheelTouch&&wheelTurn)wheelTurn=Math.abs(wheelTurn)<.05?0:wheelTurn*(1-Math.min(1,dt*9));
      if(G.over)drive(c,dt,0,false,Math.hypot(c.vx,c.vz)>1&&c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h)>0,false,false);
      else drive(c,dt,steer,!!input.gas,!!input.brake,!!input.hand,!!input.nitro)}
    else ai(c,dt);
    if(race&&!c.remote){c.idx=nearIndex(c);const N=G.path.length;let d=c.idx-((c.total%N)+N)%N;if(d>N/2)d-=N;if(d<-N/2)d+=N;c.total+=d;
      if(!c.done&&c.total>=ROUTES[G.mode].laps*N){c.done=G.time;if(c===me)finish()}}
    if(G.mode==='drag'&&!c.remote&&!c.done&&c.x>=DRAG.x1){c.done=G.time;if(c===me)finish()}
    c.shield-=dt;effects(c,dt);
  }
  for(const t of G.traffic){trafficStep(t,dt);if(G.man&&Math.hypot(t.x-focus().x,t.z-focus().z)>230)roadSpawn(t,focus(),90)}
  const all=[...G.cars,...G.traffic,...(G.parked||[]),...(G.police||[])];
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    if(d<2.8&&d>.01){const nx=dx/d,nz=dz/d,push=(2.8-d)/2,rel=((a.vx||0)-(b.vx||0))*nx+((a.vz||0)-(b.vz||0))*nz;
      for(const [c,s] of [[a,-1],[b,1]])if(!c.remote&&!('road' in c)){c.x+=nx*push*s*2;c.z+=nz*push*s*2;if(rel>0){c.vx+=nx*rel*.6*s;c.vz+=nz*rel*.6*s}}
      for(const c of [a,b])if('road' in c&&(a===me||b===me)){c.wait=2;if(rel>3){const k=c===a?-1:1;c.kx=clamp((c.kx||0)+nx*k*rel*.09,-3.5,3.5);c.kz=clamp((c.kz||0)+nz*k*rel*.09,-3.5,3.5)}}
      if(rel>7&&(a===me||b===me)&&me.hitCool<=0){me.hitCool=.5;play('crash',.7);G.shake=.25;G.combo=1;G.drifted=0}}}
  for(const b of G.boxes){if(b.t>0){b.t-=dt;continue}
    for(const c of G.cars)if(Math.hypot(c.x-b.x,c.z-b.z)<2.4){b.t=4;if(!c.item&&!c.remote){c.item=pick(['rocket','shield','oil','rocket']);if(c===me)play('coin',.7,.8)}break}}
  for(const o of G.oil){o.t-=dt;for(const c of G.cars)if(!c.remote&&o.t>0&&Math.hypot(c.x-o.x,c.z-o.z)<1.8){o.t=0;hit(c,'زيت!')}}
  G.oil=G.oil.filter(o=>o.t>0);
  for(const s of G.shots){s.t-=dt;s.i+=dt*32;
    const near=G.cars.find(c=>c!==s.by&&(((c.idx-s.i)%G.path.length)+G.path.length)%G.path.length<12);
    if(near)s.off=lerp(s.off,side(near),Math.min(1,dt*5));
    const k=Math.floor(s.i),f=s.i-k,a=at(k,s.off),b=at(k+1,s.off);s.x=lerp(a.x,b.x,f);s.z=lerp(a.z,b.z,f);s.h=a.h;
    G.smoke.push({x:s.x,y:.9,z:s.z,vx:0,vy:.5,vz:0,t:.3,T:.3,s:.3,col:[1,.6,.2]});
    for(const c of G.cars)if(c!==s.by&&s.t>0&&Math.hypot(c.x-s.x,c.z-s.z)<2.4){s.t=0;for(let i=0;i<20;i++)G.smoke.push({x:c.x,y:1,z:c.z,vx:rnd(-8,8),vy:rnd(0,8),vz:rnd(-8,8),t:.6,T:.6,s:.5,col:[1,rnd(.3,.8),.1]});if(!c.remote)hit(c,'صاروخ!')}}
  G.shots=G.shots.filter(s=>s.t>0);
  for(const p of G.smoke){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vx*=1-dt*1.5;p.vz*=1-dt*1.5}
  G.smoke=G.smoke.filter(p=>p.t>0);if(G.smoke.length>240)G.smoke.splice(0,G.smoke.length-240);
  // drifting scores points
  const v=Math.hypot(me.vx,me.vz);
  if(me.drift&&v>10&&!G.over){G.drifted+=v*dt*4*G.combo;G.comboT+=dt;G.combo=1+Math.min(4,Math.floor(G.comboT/1.5))}
  else if(G.drifted>0){const got=Math.round(G.drifted);G.drifted=0;G.comboT=0;G.combo=1;
    if(got>30){G.score+=got;say('+'+got+' دريفت',1);if(G.mode==='free'){const c=Math.floor(got/25);if(c){prof.coins+=c;keep()}}}}
  if(G.mode==='drift'&&G.time>=60&&!G.over){G.score+=Math.round(G.drifted);G.drifted=0;finish()}
  if(G.mode==='free'){
    const f=focus(),sp=G.foot?0:Math.hypot(G.me.vx,G.me.vz);
    for(const k of G.coins){if(k.t>0){k.t-=dt;continue}if(Math.hypot(f.x-k.x,f.z-k.z)<2.4){k.t=60;prof.coins+=5;keep();play('coin',.7)}}
    G.camCool-=dt;
    for(const s of [])if(G.camCool<=0&&Math.hypot(f.x-s.x,f.z-s.z)<11&&sp*3.6>110){G.camCool=4;const got=Math.round(sp*3.6/4);prof.coins+=got;keep();play('flash',.8);say('📸 '+Math.round(sp*3.6)+' كم/س  +'+got+' 🪙',2)}
    openUpdate(dt);if(!G||G.mode!=='free')return;
    G.near=spotHere();
  }
  if(race){const lap=clamp(Math.floor(me.total/G.path.length)+1,1,ROUTES[G.mode].laps);if(lap>G.lap){G.lap=lap;play('coin',.8,1.4);say(lap===ROUTES[G.mode].laps?'آخر لفة!':'لفة '+lap,1.6)}}
  G.msgT-=dt;G.shake=Math.max(0,G.shake-dt);
  if(link&&(G.netT-=dt)<=0){G.netT=.1;const r=v=>Math.round(v*100)/100;
    net({k:'p',ck:me.look.car,cp:me.look.paint,rd:G.ride?1:0,w:G.foot&&!G.ride?[r(G.man.x),r(G.man.z),r(G.man.h),r(G.man.y)]:0,o:prof.outfit,g:G.weapon||0,m:G.mode,x:r(me.x),z:r(me.z),h:r(me.h),vx:r(me.vx),vz:r(me.vz),n:Math.round(me.total),d:me.drift,s:r(me.steer),f:(me.brake?1:0)|(me.burning?2:0)|(me.shield>0?4:0)|(me.spin>0?8:0),done:r(me.done),sc:G.score})}
  sounds();
}
function sounds(){
  const me=G.me;
  const inCar=!G.foot,kind=me.look.car;
  for(const k in ENGINES)if(k!==kind||!inCar)hum('engine_'+k,0);
  if(inCar)hum('engine_'+kind,input.gas?.42:.2,.55+me.rpm*1.05);
  hum('screech',inCar&&me.skid?.3:0,me.drift?1:.82);hum('music',prof.radio?.14:0);
  hum('siren',G.police?.length?.22:0,1);
}
function finish(){
  G.over=true;release();
  const me=G.me;let title,text_,gain;
  if(G.mode==='drift'){const s=G.score,theirs=G.other?.score||0;gain=Math.round(s/15);
    const best=s>(prof.best.drift||0);if(best)prof.best.drift=s;
    title=link?(s>=theirs?'🏆 كسبت التحدي!':'صاحبك سبقك'):best?'🏆 رقم قياسي!':'انتهى الوقت';text_='نقاطك '+s+(link?' • صاحبك '+theirs:' • أحسن '+prof.best.drift)}
  else{const place=rank(),win=place===1;gain=Math.round(([300,160,100,60][place-1]||60)*(G.mode==='highway'?1.4:G.mode==='drag'?.8:1));if(win)prof.wins++;
    title=win?'🏆 إنت الأول!':'المركز '+place;text_='الزمن '+me.done.toFixed(2)+' ث';
    if(!prof.best[G.mode]||me.done<prof.best[G.mode]){prof.best[G.mode]=+me.done.toFixed(2);text_+=' • أحسن زمن ليك!'}}
  prof.coins+=gain;keep();beep([523,659,784,1047]);
  R('racetitle').textContent=title;R('racetext').textContent=text_+' • كسبت '+gain+' 🪙';R('raceend').hidden=false;
}
// ---- the open city: on foot, people, police, shops, jobs ----
const WEAPONS=[
  {id:'fist',name:'بونية',icon:'👊',dmg:14,range:2.2,wait:.42,price:0},
  {id:'bat',name:'عصاية',icon:'🏏',dmg:30,range:2.8,wait:.55,price:120},
  {id:'pistol',name:'مسدس',icon:'🔫',dmg:26,range:34,wait:.38,price:400,ammo:30,pack:60},
  {id:'smg',name:'رشاش صغير',icon:'⚡',dmg:15,range:30,wait:.11,price:900,ammo:90,pack:120},
  {id:'rifle',name:'بندقية',icon:'🎯',dmg:42,range:55,wait:.24,price:2000,ammo:60,pack:200}];
const OUTFITS=[['#5a5d64','#22263a','رمادي وكحلي'],['#c80f1e','#17171d','أحمر وأسود'],['#1f9e6a','#8a7a5a','أخضر وبيج'],['#15161c','#15161c','أسود كامل'],['#ffd400','#3a5a9a','أصفر وجينز'],['#7a3b8f','#e8e8ee','بنفسجي']];
const newMan=(x,z,h,o={})=>({x,z,h,vx:0,vz:0,drift:1,y:0,vy:0,walk:0,hp:100,down:0,hit:0,swing:0,cool:0,shirt:pick(PAINTS),pants:pick(['#22263a','#3a2a22','#2a3a2a','#55586a']),skin:pick(['#8a5a3a','#a8744e','#6b4228','#c99a72']),hair:pick(['#14100c','#14100c','#3a2414','#d8d8d8']),...o});
const focus=()=>G.foot?G.man:G.me;
const hourNow=()=>clockHour(G?.clock??prof.clock??150);
function townsfolk(near,first){ // leaves a door, walks the pavement, goes in somewhere else
  const hr=hourNow(),morning=hr>=6&&hr<10,evening=hr>=16&&hr<20,pool=morning?homes:evening?works:Math.random()<.5?homes:works,goal=morning?works:evening?homes:Math.random()<.5?homes:works;
  const close=pool.filter(d=>{const q=Math.hypot(d.wx-near.x,d.wz-near.z);return q<95&&(first||q>40)});
  const a=close.length?pick(close):pick(pool),far=goal.filter(d=>{const q=Math.hypot(d.wx-a.wx,d.wz-a.wz);return q>40&&q<200}),b=far.length?pick(far):pick(goal);
  const line=v=>{const r=ROADS.reduce((m,n)=>Math.abs(n-v)<Math.abs(m-v)?n:m);return r+(v<r?-11.5:11.5)};
  const onH=Math.abs(line(a.wz)-a.wz)<1,bh=Math.abs(line(b.wz)-b.wz)<1,way=[{x:a.wx,z:a.wz}];
  if(onH){const vx=line(b.wx);way.push({x:vx,z:a.wz});if(bh)way.push({x:vx,z:b.wz});else way.push({x:vx,z:b.wz})}
  else{const hz=line(b.wz);way.push({x:a.wx,z:hz});way.push({x:b.wx,z:hz})}
  way.push({x:b.wx,z:b.wz},{x:b.x,z:b.z});
  const p=newMan(a.x,a.z,0,{speed:rnd(1.5,2.6),flee:0,hp:30,way,i:0});
  // already on the way, somewhere you can meet them
  const spots=[];for(let k=1;k<way.length-1;k++){const u=way[k-1],v=way[k],n=Math.ceil(Math.hypot(v.x-u.x,v.z-u.z)/8);for(let q=0;q<n;q++){const x=lerp(u.x,v.x,q/n),z=lerp(u.z,v.z,q/n),d=Math.hypot(x-near.x,z-near.z);if(d<90&&d>(first?6:45))spots.push({x,z,i:k})}}
  if(spots.length&&(first||Math.random()<.75))Object.assign(p,pick(spots));
  return p}
// streets by the shops are busy, downtown is steady, many side streets are nearly empty
const busyness=(i,j)=>PLACES.some(p=>!p.open&&p.b[0]===i&&Math.abs(p.b[1]-j)<1)?40:(i*5+j*3)%7===0?18:city[i][j].kind==='tower'?12:(i+j*2)%3===0?6:1;
const crowd=()=>{const h=hourNow(),f=G.foot===undefined?G.me:focus(),n=busyness(blockOf(f.x),blockOf(f.z));return !inCity(f.x,f.z,-20)?0:Math.round(n*(h>=6&&h<20?1:h>=20&&h<23?.5:.2))};
function openInit(){
  const m=G.me;G.foot=true;G.man=newMan(m.x-Math.cos(m.h)*2.6,m.z+Math.sin(m.h)*2.6,m.h,{shirt:OUTFITS[prof.outfit][0],pants:OUTFITS[prof.outfit][1],skin:'#7a4a30',hair:'#14100c'});
  G.yaw=m.h;G.pitch=0;G.clock=prof.clock??150;G.peds=[];for(let i=0;i<crowd();i++)G.peds.push(townsfolk(G.man,true));
  G.parked=[];const spots=[[-30,-8,1.5708],[30,8,-1.5708],[-8,45,0],[88,-35,0],[-72,110,3.1416],[120,72,1.5708],[-130,-72,-1.5708],[8,-140,3.1416]];
  spots.forEach(([x,z,h],i)=>{const k=KEYS[i%4],c=car({car:k,...look(k),paint:CARS[k].pal[0],rim:CARS[k].pal[7],neon:'',spoiler:0,stripe:0,splitter:0,skirts:0,scoop:0,size:1,height:0,camber:0},x,z,h);G.parked.push(c)});
  G.folk=villagers();
  G.police=[];G.cops=[];G.gang=[];G.tracers=[];G.job=null;G.way=null;G.stars=0;G.calm=0;G.sent=0;G.armor=0;G.weapon=prof.guns[G.weaponWant]?G.weaponWant:0;
  // the people who work behind the counters
  G.staff=PLACES.filter(p=>!p.open).map(p=>newMan(p.cx,p.z0+10.6,3.1416,{moving:0,shirt:p.col,pants:'#22263a',kind:p.id==='police'?'cop':undefined}));
}
// only what the police can see counts
function witnessed(){const f=focus();
  return[...G.police,...G.traffic.filter(t=>t.patrol),...G.cops.filter(p=>p.down<=0)].some(c=>{const dx=f.x-c.x,dz=f.z-c.z,d=Math.hypot(dx,dz);
    return d<14||(d<55&&(dx*Math.sin(c.h)+dz*Math.cos(c.h))/d>.25&&sight(c,f))})}
function wanted(n,sure){
  if(!G||G.mode!=='free'||!(sure||witnessed()))return;const was=G.stars;G.stars=clamp(Math.max(G.stars,0)+n,0,5);G.calm=0;
  if(G.stars>was){say('🚨 الشرطة بتفتش عليك — إنذار '+G.stars,2);play('flash',.6,.6)}
}
function enterExit(){
  if(G.ride){G.ride=false;jumpOut(G.other,-1);return}
  if(canRide()&&Math.hypot(G.other.x-G.man.x,G.other.z-G.man.z)<=Math.hypot(G.me.x-G.man.x,G.me.z-G.man.z)){G.ride=true;G.worship=null;G.cam=null;release();play('shift',.8,.7);say('ركبت مع '+(friend||'صاحبك'),1.6);return}
  if(G.foot){const all=[G.me,...G.parked,...G.traffic,...G.police];let best=null,d=5.2;
    for(const c of all){const q=Math.hypot(c.x-G.man.x,c.z-G.man.z);if(q<d){d=q;best=c}}
    if(!best){ // whistle for your own car
      say('مافي عربية قريبة — من 📱 ممكن تجيب عربيتك',1.8);return}
    if(best!==G.me){const old=G.me;
      if(best.road!==undefined){G.traffic.splice(G.traffic.indexOf(best),1);delete best.road;best.look={...best.look};
        const driver=townsfolk(best,true);Object.assign(driver,{x:best.x+Math.cos(best.h)*2.4,z:best.z-Math.sin(best.h)*2.4,flee:8});G.peds.push(driver);if(!best.patrol){if(best.look.car!=='bike')best.look.car='apex';else best.look.car='bike'}best.ridden=false;wanted(best.patrol?2:1)}
      else if(G.police.includes(best)){G.police.splice(G.police.indexOf(best),1);wanted(2)}
      else if(G.parked.includes(best))G.parked.splice(G.parked.indexOf(best),1);
      G.parked.push(old);G.cars[G.cars.indexOf(old)]=best;G.me=best;best.nitro=Math.max(best.nitro,60);best.gear=1}
    G.foot=false;G.cam=null;release();play('shift',.8,.7)}
  else jumpOut(G.me,1)
}
function bring(){ // your car is delivered beside you
  const f=focus();if(!G.foot){say('إنت راكب عربية',1);return}
  const r=ROADS.reduce((a,b)=>Math.abs(b-f.x)<Math.abs(a-f.x)?b:a);const c=G.me;c.x=Math.abs(r-f.x)<20?r+(f.x<r?-6:6):f.x+4;c.z=f.z;c.h=0;c.vx=c.vz=0;collide(c,1.6);say('عربيتك وصلت 🚗',1.4)}
function hurtPlayer(d){
  if(G.dead>0)return;const soak=Math.min(G.armor,d*.7);G.armor-=soak;d-=soak;G.man.hp-=d;G.shake=Math.max(G.shake,.2);
  if(G.man.hp<=0)respawn('hospital','وقعت! المستشفى أخدت منك')}
function respawn(where,msg){
  const p=PLACES.find(p=>p.id===where),fee=Math.min(prof.coins,100+G.stars*50);prof.coins-=fee;keep();
  const m=G.man;m.x=p.x;m.z=p.z0-3;m.hp=100;m.y=0;G.foot=true;G.stars=0;G.sent=0;G.police=[];G.cops=[];G.job=null;G.gang=[];G.me.vx=G.me.vz=0;G.cam=null;release();quiet();say(msg+' '+fee+' 🪙',2.5)}
function knock(p,d,fromCar){
  if(p.down>0)return;p.hp-=d;p.hit=.2;p.flee=8;
  if(p.hp<=0){p.down=9;
    if(p.kind==='cop')wanted(2,true);
    else if(p.kind!=='gang'){wanted(1);const c=10+Math.random()*30|0;prof.coins+=c;keep()}}
  else if(p.kind!=='gang'&&p.kind!=='cop'&&!fromCar&&G.stars<1&&Math.random()<.4)wanted(1)}
function panic(x,z){if([...G.traffic.filter(t=>t.patrol),...G.cops].some(c=>Math.hypot(c.x-x,c.z-z)<35))wanted(G.stars?0:1,true);for(const p of G.peds)if(Math.hypot(p.x-x,p.z-z)<28)p.flee=Math.max(p.flee,5)}
function attack(){
  const m=G.man,w=WEAPONS[G.weapon];if(m.cool>0||G.dead>0)return;
  if(w.ammo&&!(prof.ammo[w.id]>0)){say('الذخيرة خلصت — امشي محل السلاح',1.4);m.cool=.5;return}
  m.cool=w.wait;m.swing=.25;
  const look_=w.ammo?G.yaw:m.h,targets=[...G.peds,...G.cops,...G.gang].filter(p=>p.down<=0);
  if(G.other&&!G.other.away&&G.other.man)targets.push(G.other.man);
  let best=null,score=1e9;
  for(const p of targets){const dx=p.x-m.x,dz=p.z-m.z,d=Math.hypot(dx,dz),off=Math.abs(angle(Math.atan2(dx,dz)-look_));
    if(d>w.range||off>(w.ammo?.42:1.5))continue;const q=d*(1+off*3)*(p.kind?.6:1);if(q<score){score=q;best=p}}
  if(best)m.h=Math.atan2(best.x-m.x,best.z-m.z);else if(w.ammo)m.h=G.yaw;
  if(w.ammo){prof.ammo[w.id]--;keep();play('boom',.3,w.id==='rifle'?1.5:w.id==='smg'?2.4:2);panic(m.x,m.z);
    let end=best?{x:best.x,z:best.z}:{x:m.x+Math.sin(m.h)*w.range,z:m.z+Math.cos(m.h)*w.range};
    if(!best){const cars=[...G.police,...G.traffic,...G.parked];for(const c of cars){const dx=c.x-m.x,dz=c.z-m.z,d=Math.hypot(dx,dz);
      if(d<w.range&&Math.abs(angle(Math.atan2(dx,dz)-m.h))<.2){end={x:c.x,z:c.z};c.hp=(c.hp??160)-w.dmg;if(c.hp<=0)boom(c);else wanted(G.stars?0:1);break}}}
    G.tracers.push({a:[m.x+Math.sin(m.h),1.35+m.y,m.z+Math.cos(m.h)],b:[end.x,1.2,end.z],t:.07})}
  else{play('shift',.5,.5);if(best)play('crash',.35,1.8)}
  if(best){if(G.other&&best===G.other.man)net({k:'hurt',d:w.dmg});else knock(best,w.dmg)}
}
function boom(c){
  play('boom',.9);G.shake=.4;for(let i=0;i<40;i++)G.smoke.push({x:c.x,y:1,z:c.z,vx:rnd(-12,12),vy:rnd(0,12),vz:rnd(-12,12),t:rnd(.4,1.2),T:1.2,s:rnd(.4,1),col:[1,rnd(.2,.8),.05]});
  for(const list of [G.police,G.traffic,G.parked]){const i=list.indexOf(c);if(i>=0)list.splice(i,1)}
  for(const p of [...G.peds,...G.cops,...G.gang])if(Math.hypot(p.x-c.x,p.z-c.z)<7)knock(p,80,true);
  if(Math.hypot(focus().x-c.x,focus().z-c.z)<7)hurtPlayer(35);wanted(2)}
function step(p,tx,tz,speed,dt){const d=Math.atan2(tx-p.x,tz-p.z);p.h+=angle(d-p.h)*Math.min(1,dt*8);p.x+=Math.sin(p.h)*speed*dt;p.z+=Math.cos(p.h)*speed*dt;p.walk+=speed*dt*2.3;collide(p,.45)}
const nearestRoad=v=>ROADS.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
function chase(c,dt){ // police cars follow the streets to you
  const f=focus(),dx=f.x-c.x,dz=f.z-c.z,d=Math.hypot(dx,dz);let tx=f.x,tz=f.z;
  const rx=nearestRoad(c.x),rz=nearestRoad(c.z),sameV=Math.abs(c.x-rx)<RW&&Math.abs(f.x-c.x)<9,sameH=Math.abs(c.z-rz)<RW&&Math.abs(f.z-c.z)<9;
  if(!sameV&&!sameH&&d>14){const onV=Math.abs(c.x-rx)<RW,onH=Math.abs(c.z-rz)<RW;
    if(onV&&onH){if(Math.abs(dx)>Math.abs(dz)){tx=rx+Math.sign(dx)*30;tz=rz}else{tx=rx;tz=rz+Math.sign(dz)*30}}
    else if(onV){tx=rx;tz=c.z+Math.sign(nearestRoad(f.z)-c.z||dz)*16}else{tz=rz;tx=c.x+Math.sign(nearestRoad(f.x)-c.x||dx)*16}}
  const diff=angle(Math.atan2(tx-c.x,tz-c.z)-c.h),v=Math.hypot(c.vx,c.vz);
  const top=d<9&&G.foot?0:Math.abs(diff)>.5?10:22+G.stars*4;
  c.stuck=v<2&&top>0?(c.stuck||0)+dt:0;
  if(c.stuck>1.2){c.back=1;c.stuck=0}
  if((c.back-=dt)>0)drive(c,dt,diff>0?1:-1,false,true,false,false);
  else drive(c,dt,clamp(-diff*3,-1,1),v<top,v>top+3,false,false);
  if(G.foot&&d<14&&v<4&&!c.out){c.out=true;G.cops.push(newMan(c.x+Math.cos(c.h)*2,c.z-Math.sin(c.h)*2,0,{kind:'cop',shirt:'#1a3a8a',pants:'#101830',hair:'#0c1430',hp:60}))}
}
function job(id){
  const spot=()=>{const f=focus();for(let i=0;i<60;i++){const x=pick(ROADS.slice(1,-1))+pick([-7,7]),z=rnd(-440,440),d=Math.hypot(x-f.x,z-f.z);if(d>140&&d<380)return{x,z}}return{x:7,z:120}};
  if(G.job){say('خلّص المهمة الحالية الأول',1.4);return}
  if(id==='delivery'){const p=spot(),d=Math.hypot(p.x-focus().x,p.z-focus().z),o=PLACES.find(q=>q.id==='delivery');
    const bike=car({...lookPlain({car:'bike',paint:'#c80f1e'}),...{}},o.cx+3,o.z0-4,1.5708);bike.box=true;
    G.parked.push(G.me);G.cars[G.cars.indexOf(G.me)]=bike;G.me=bike;G.foot=false;G.cam=null;release();
    G.job={id,...p,time:d/8+30,pay:Math.round(d*.9)};say('وصّل الطلب بالموتر قبل ما الوقت يخلص',2.5)}
  else if(id==='taxi'){if(G.foot||G.me.look.car==='bike'){say('لازم تكون راكب عربية',1.4);return}const p=spot();G.job={id,...p,stage:0,time:90,pay:0};say('امشي شيل الزبون',2.5)}
  else{const o=PLACES.find(q=>q.id==='gang');G.gang=[];for(let i=0;i<5;i++)G.gang.push(newMan(o.x+rnd(-15,15),o.z+rnd(-15,15),rnd(0,6),{kind:'gang',shirt:'#6a1060',pants:'#14101a',hp:60}));G.job={id:'gang',x:o.x,z:o.z,time:180,pay:600};say('اقضي على العصابة (جيب سلاحك)',2.5)}
}
function jobStep(dt){
  const j=G.job;if(!j)return;const f=focus();j.time-=dt;
  if(j.time<=0){G.job=null;G.gang=[];say('الوقت خلص، المهمة فشلت',2);return}
  const near=Math.hypot(f.x-j.x,f.z-j.z)<8;
  const win=pay=>{earn(pay,'شغل');prof.jobs++;keep();beep([523,659,784,1047]);say('تمت المهمة! +$'+pay,2.5);G.job=null;G.gang=[]};
  if(j.id==='delivery'&&near&&!G.foot&&G.me.look.car==='bike'&&Math.hypot(G.me.vx,G.me.vz)<5)win(j.pay);
  else if(j.id==='taxi'&&near&&!G.foot&&Math.hypot(G.me.vx,G.me.vz)<5){
    if(!j.stage){const p={x:pick(ROADS.slice(1,-1))+pick([-7,7]),z:rnd(-440,440)};const d=Math.hypot(p.x-f.x,p.z-f.z);Object.assign(j,p,{stage:1,time:d/9+20,pay:Math.round(d+60)});play('coin',.7);say('الزبون ركب، وديه',2)}
    else win(j.pay)}
  else if(j.id==='gang'&&G.gang.every(p=>p.down>0))win(j.pay)
}
function openUpdate(dt){
  const m=G.man,me=G.me;G.clock=(G.clock+dt)%DAY;prof.clock=G.clock;
  m.cool-=dt;m.swing-=dt;m.hit-=dt;
  G.coast=(G.coast||0)-dt;adhanStep(dt);
  if(G.eating)eatStep(dt);
  else if(G.ride)rideStep();
  else if(G.roll){rollStep(dt);m.vy-=15*dt;m.y=Math.max(0,m.y+m.vy*dt)}
  else if(G.worship){m.moving=0;if(!G.foot)G.worship=null}
  else if(G.foot){
    let jx=stickJ.x,jy=stickJ.y;const l=Math.min(1,Math.hypot(jx,jy));
    if(l>.12){const dir=G.yaw+Math.atan2(-jx,-jy),sp=(input.run?8.2:4.4)*l;m.h+=angle(dir-m.h)*Math.min(1,dt*12);m.x+=Math.sin(dir)*sp*dt;m.z+=Math.cos(dir)*sp*dt;m.walk+=sp*dt*2.3;m.moving=sp}else m.moving=0;
    if(input.jump&&m.y<=0)m.vy=5.6;
    m.vy-=15*dt;m.y=Math.max(0,m.y+m.vy*dt);if(!m.y&&m.vy<0)m.vy=0;
    collide(m,.45);
    for(const c of [me,...G.parked,...G.traffic,...G.police,...(G.other&&!G.other.away?[G.other]:[])]){if(c.x>700)continue;const dx=m.x-c.x,dz=m.z-c.z,d=Math.hypot(dx,dz),sp=c.road!==undefined?c.v||0:Math.hypot(c.vx,c.vz);
      if(d<2&&d>.01&&m.y<1){m.x+=dx/d*(2-d);m.z+=dz/d*(2-d);if(sp>7&&!(c.bumped>G.clock)){c.bumped=G.clock+1;hurtPlayer(sp*2);play('crash',.6)}}}
    // people are solid too
    for(const p of [...G.peds,...G.cops,...G.staff,...G.folk])if(!(p.down>0)){const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz);if(d<.7&&d>.01){m.x+=dx/d*(.7-d);m.z+=dz/d*(.7-d)}}
    ranRed();
    if(input.fire&&!worshipSpot()&&!(m.x>520))attack();
  }
  if(!G.foot)ranRed();
  villagersStep(dt);phoneStep(dt);gpsStep(dt);
  // people
  const f=focus(),speed=G.foot?0:Math.hypot(me.vx,me.vz);
  const want=crowd();if(G.peds.length<want)G.peds.push(townsfolk(f));
  else if(G.peds.length>want){const k=G.peds.findIndex(p=>Math.hypot(p.x-f.x,p.z-f.z)>50);if(k>=0)G.peds.splice(k,1)}
  for(let i=G.peds.length-1;i>=0;i--){const p=G.peds[i];p.hit-=dt;
    if(Math.hypot(p.x-f.x,p.z-f.z)>140||(p.down>0&&(p.down-=dt)<=0)||p.i>=p.way.length){if(G.peds.length>crowd())G.peds.splice(i,1);else G.peds[i]=townsfolk(f);continue}
    if(p.down>0)continue;
    if(!G.foot&&speed>4){const d=Math.hypot(p.x-me.x,p.z-me.z);if(d<1.9){knock(p,speed*4,true);play('crash',.5,1.3);continue}if(d<9&&speed>12)p.flee=2}
    if(p.flee>0){p.flee-=dt;step(p,p.x*2-f.x,p.z*2-f.z,6,dt)}
    else{const t=p.way[p.i];step(p,t.x,t.z,p.speed,dt);const d=Math.hypot(t.x-p.x,t.z-p.z);p.wait=(p.wait||0)+dt;if(d<1.2||p.wait>90){p.i++;p.wait=0}}}
  // police
  if(G.stars){
    // patrols that are close join in; one car is sent for each level
    for(let i=G.traffic.length-1;i>=0;i--){const t=G.traffic[i];if(t.patrol&&Math.hypot(t.x-f.x,t.z-f.z)<60&&G.police.length<3){G.traffic.splice(i,1);delete t.road;G.police.push(t)}}
    if(G.sent<Math.min(3,G.stars)&&G.police.length<3){G.sent++;const r=nearestRoad(f.x),z=clamp(f.z+pick([-90,90]),-470,470);
      G.police.push(car(POLICE_LOOK(),r,z,f.z>z?0:3.1416))}
    const seen=[...G.police,...G.cops.filter(p=>p.down<=0)].some(c=>{const d=Math.hypot(c.x-f.x,c.z-f.z);return d<12||(d<65&&sight(c,f))});
    G.calm=seen?0:G.calm+dt;if(G.calm>8){G.stars=0;G.sent=0;G.police=[];G.cops=[];say('الشرطة فقدت أثرك',2);play('coin',.7)}
  }else{G.police=[];G.sent=0;G.cops=G.cops.filter(p=>p.down>0)}
  for(const c of G.police){chase(c,dt);effects(c,dt)}
  G.police=G.police.filter(c=>Math.hypot(c.x-f.x,c.z-f.z)<130);
  while(G.traffic.filter(t=>t.patrol).length<2&&!G.stars){const t=car(POLICE_LOOK(),0,0,0);Object.assign(t,{patrol:true,speed:11,wait:0});G.traffic.push(roadSpawn(t,f,100))}
  if(G.stars&&!G.foot&&Math.hypot(me.vx,me.vz)<2&&G.police.some(c=>Math.hypot(c.x-me.x,c.z-me.z)<5)){G.held=(G.held||0)+dt;if(G.held>2.5){G.held=0;respawn('police','اتقبضت! الغرامة')}}else G.held=0;
  for(const p of [...G.cops,...G.gang]){p.hit-=dt;p.cool-=dt;p.swing-=dt;if(p.down>0){p.down-=dt;continue}
    const d=Math.hypot(f.x-p.x,f.z-p.z),cop=p.kind==='cop';
    if(d>60&&!cop)continue;
    const reach=cop&&G.stars<2?1.6:14;
    if(d>reach)step(p,f.x,f.z,cop?5:3.6,dt);
    else{p.h=Math.atan2(f.x-p.x,f.z-p.z);
      if(cop&&G.stars<2&&G.foot){respawn('police','اتقبضت! الغرامة');return}
      if(p.cool<=0){p.cool=rnd(.9,1.8);p.swing=.25;G.tracers.push({a:[p.x+Math.sin(p.h),1.35,p.z+Math.cos(p.h)],b:[f.x+rnd(-.5,.5),1.2,f.z+rnd(-.5,.5)],t:.07});play('boom',.18,2.2);
        if(Math.random()<.55)G.foot?hurtPlayer(cop?7:6):(G.me.hp=(G.me.hp??220)-8,G.me.hp<=0&&(G.me.hp=60,hurtPlayer(30),say('عربيتك اتخرمت!',1.5)))}}}
  G.cops=G.cops.filter(p=>Math.hypot(p.x-f.x,p.z-f.z)<150&&(p.down>0||G.stars));
  for(const t of G.tracers)t.t-=dt;G.tracers=G.tracers.filter(t=>t.t>0);
  if(G.way&&Math.hypot(f.x-G.way.x,f.z-G.way.z)<10){G.way=null;say('وصلت 📍',1.2)}
  jobStep(dt);
  if(prof.time==='auto'){const sk=G.clock/4|0;if(sk!==G.skyShown){G.skyShown=sk;setSky()}}
}
const skyNow=()=>{if(prof.time!=='auto')return prof.time;const h=hourNow();return h>=7&&h<16.8?'day':(h>=5.5&&h<7)||(h>=16.8&&h<18.3)?'sunset':'night'};
// which counter are you standing at
// sit down at a table and eat what you paid for
const SEATS=[[-1,3,-1],[1,3,1],[-1,7,1],[1,7,-1]].map(([s,k,side])=>({dx:s*5.8+side*1.25,dz:k,h:side<0?1.5708:-1.5708}));
function eat(heal){
  const p=PLACES[0];G.eating={t:7,heal,seat:SEATS[0]};const m=G.man;m.x=p.cx+SEATS[0].dx;m.z=p.z0+SEATS[0].dz;m.h=SEATS[0].h;m.y=0;release();say('بالهنا والشفا',2)}
function eatStep(dt){const e=G.eating;e.t-=dt;G.man.hp=Math.min(100,G.man.hp+e.heal*dt/7);if(e.t<=0){G.eating=null;G.man.x-=Math.sin(e.seat.h)*.1;G.man.z-=2;say('شبعت 👌',1.4)}}
function diner(p,seat,time){ // someone sitting at a table with a plate in front
  const bite=Math.max(0,Math.sin(time*3.2));
  const me_=p===G.man;sitting(me_?'man':'man_lo',chain(T(p.x,0,p.z),RY(seat.h)),bite>.5?'eat1':'sit',me_?prof.outfit:p.fit);
  const tx=p.x+Math.sin(seat.h)*.85,tz=p.z+Math.cos(seat.h)*.85;
  hbox(T(tx,1.2,tz),.5,.04,.5,'#f4f4f4');hbox(T(tx,1.26,tz),.28,.1,.28,'#c8862a');hbox(T(tx,1.3,tz+.02),.2,.06,.2,'#7a3a1a');hbox(T(tx+.34,1.33,tz),.12,.26,.12,'#c02020')}
function spotHere(){const f=focus();const p=PLACES.find(p=>Math.hypot(f.x-p.x,f.z-p.z)<(p.open?10:p.id==='stadium'?7:4.5));return p?{p:p.id,name:p.name,icon:p.icon}:null}
// ---- a friend's messages ----
function message(m){
  if(!link)return;
  if(m.k==='look'){const first=!link.look;link.look=cleanLook(m.look);clearInterval(link.ping);
    if(!m.ack)net({k:'look',look:myLook(),ack:1});
    if(first&&G&&!G.other){const c=car(distinct(link.look),G.me.x+6,G.me.z,G.me.h);c.remote=true;G.other=c;G.cars.unshift(c);say('صاحبك دخل المدينة',2)}
    else if(G?.other)G.other.look=distinct(link.look);return}
  if(m.k==='go'&&(MODES[m.mode]||m.mode==='free')){if(m.mode!=='free')begin(m.mode);else begin('free');return}
  if(!G)return;const c=G.other;
  if(m.k==='invite'&&MODES[m.mode]){invited(m.mode);return}
  if(m.k==='accept'&&MODES[m.mode]){say('وافق! يلا',1.5);begin(m.mode);return}
  if(m.k==='decline'){say('صاحبك ما داير هسي',2);return}
  if(m.k==='p'&&c&&[m.x,m.z,m.h,m.vx,m.vz,m.n].every(Number.isFinite)){
    c.away=m.m!==G.mode;c.to={x:m.x,z:m.z,h:m.h};c.age=0;c.vx=m.vx;c.vz=m.vz;c.total=m.n;c.drift=m.d;c.steer=m.s||0;c.brake=m.f&1;c.burning=!!(m.f&2);c.shield=m.f&4?1:0;c.spin=m.f&8?.2:0;c.done=+m.done||0;c.score=+m.sc||0;
    if(CARS[m.ck]&&(c.look.car!==m.ck||c.look.paint!==m.cp))c.look=cleanLook({...c.look,car:m.ck,paint:m.cp});
    if(m.rd&&!c.had){say((friend||'صاحبك')+' ركب معاك',2);play('shift',.7)}c.had=!!m.rd;
    if(Array.isArray(m.w)&&m.w.every(Number.isFinite)&&!m.rd){const o=OUTFITS[m.o]||OUTFITS[1],p=c.man||(c.man=newMan(m.w[0],m.w[1],0,{skin:'#7a4a30',hair:'#14100c',hp:1e9}));
      p.moving=Math.hypot(m.w[0]-p.x,m.w[1]-p.z)*6;p.walk+=p.moving*.23;p.x=m.w[0];p.z=m.w[1];p.h=m.w[2];p.y=m.w[3];p.shirt=o[0];p.pants=o[1];p.weapon=+m.g|0}else c.man=null}
  else if(m.k==='hurt'&&G.mode==='free'){const d=clamp(+m.d||0,0,50);if(G.foot)hurtPlayer(d)}
  else if(m.k==='horn')play(['horn','truck','tune'][c?.look.horn||0],.7,.9);
  else if(m.k==='oil')G.oil.push({x:+m.x,z:+m.z,t:14});
  else if(m.k==='rocket'&&G.path&&c){G.shots.push({i:+m.i,off:+m.off,by:c,t:3});play('fire',.4)}
}
// starts a mode here and, when linked, on the friend's phone too
function go(mode){begin(mode);net({k:'go',mode})}

// ---- drawing ----
function perspective(fov,asp,n,f){const t=1/Math.tan(fov/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])}
function lookAt(e,t){let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);
  let x=[z[2],0,-z[0]];l=Math.hypot(...x)||1;x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  const d=v=>-(v[0]*e[0]+v[1]*e[1]+v[2]*e[2]);
  return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1])}
let vp;
function project(x,y,z){const m=vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<1)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)*W/2,(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*H/2]}
const DYN=[];
const V=(x,y,z,col,al)=>DYN.push(x,y,z,0,1,0,col[0],col[1],col[2],al);
const Q=(p,col,al)=>{for(const i of [0,1,2,0,2,3])V(p[i][0],p[i][1],p[i][2],col,al)};
function flush(){if(!DYN.length)return;gl.bindBuffer(gl.ARRAY_BUFFER,dyn);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(DYN),gl.DYNAMIC_DRAW);bind(dyn);gl.uniformMatrix4fv(U.model,false,I);gl.drawArrays(gl.TRIANGLES,0,DYN.length/10);DYN.length=0}
function glowDisc(x,z,y,rx,rz,yaw,col,al){const c=Math.cos(yaw),s=Math.sin(yaw),P=a=>[x+c*Math.cos(a)*rx+s*Math.sin(a)*rz,y,z-s*Math.cos(a)*rx+c*Math.sin(a)*rz];
  for(let i=0;i<16;i++){V(x,y,z,col,al);for(const a of [i/16*6.283,(i+1)/16*6.283]){const p=P(a);V(p[0],p[1],p[2],col,0)}}}
function view(eye,target,fov,shiftX=0){
  const asp=W/H,p=perspective(asp>1?fov*.82:fov*1.25,asp,screen!=='garage'&&prof.cam%3===2&&G&&!G.foot?.12:.5,screen!=='garage'&&G&&G.mode==='free'&&focus().z<-1250?1600:720);p[8]=shiftX;
  vp=mul(p,lookAt(eye,target));
  const sky=screen==='garage'?SKIES.sunset:skyState();
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.sky,hex(sky.sky));gl.uniform3fv(U.sun,sky.sun);gl.uniform1f(U.lit,sky.lit);gl.uniform3fv(U.zen,hex(sky.top));gl.uniform3fv(U.ldir,sunDir());
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,0);gl.uniform1f(U.fog,1);
  if(screen!=='garage')skyPass(eye);
}
// at speed the edges of the picture smear outwards; the middle stays sharp
let blur=null;
function motionBlur(v){
  const amt=prof.blur==='off'?0:clamp((v-19)/45,0,1)*.085;if(amt<.004)return;
  if(!blur){const pr=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,'attribute vec2 p;varying mediump vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'],
      [gl.FRAGMENT_SHADER,`precision mediump float;uniform sampler2D t;uniform float amt;varying vec2 u;
void main(){vec2 d=u-vec2(.5,.52);vec2 s=d*amt*smoothstep(.12,.6,length(d))/6.;vec3 c=vec3(0.);float a=0.;
for(int i=0;i<7;i++){vec4 q=texture2D(t,u-s*float(i));c+=q.rgb*q.a;a+=q.a;}gl_FragColor=vec4(c/max(a,.001),a/7.);}`]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(pr,s)}
    gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error('blur '+gl.getProgramInfoLog(pr));return}
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [k,x] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,x);
    const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    blur={pr,tex,quad,amt:gl.getUniformLocation(pr,'amt')}}
  gl.useProgram(blur.pr);gl.bindTexture(gl.TEXTURE_2D,blur.tex);gl.copyTexImage2D(gl.TEXTURE_2D,0,gl.RGBA,0,0,cv.width,cv.height,0);
  gl.uniform1f(blur.amt,amt);gl.bindBuffer(gl.ARRAY_BUFFER,blur.quad);for(let i=1;i<4;i++)gl.disableVertexAttribArray(i);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.useProgram(prog)}
function carsPass(list){
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  const L=sunDir(),dx=-L[0]/Math.max(.45,L[1]),dz=-L[2]/Math.max(.45,L[1]),dim=1-.55*darkness();
  for(const c of list){if(c.look.car==='bike')continue;const y=floorAt(c.x,c.z);put(shadow,chain(T(c.x,y,c.z),RY(c.h+c.slip)));
    if(dim>.5)glowDisc(c.x+dx*.9,c.z+dz*.9,y+.08,1.7,2.9,c.h+c.slip,[.02,.02,.06],.55*dim);
    if(c.look.neon){const col=hex(c.look.neon);glowDisc(c.x,c.z,.1,2.5,3.7,c.h+c.slip,col,.75+Math.sin(performance.now()/300)*.1)}}
  flush();
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,1);
  for(const c of list)if(c.look.car!=='bike')drawCar(c,c.road!==undefined?'traffic':undefined);
}
// the garage: the car turns slowly on a lit stage
let turn=.6,spinning=true,preview={x:0,z:0,h:0,vx:0,vz:0,slip:0,roll:0,pitch:0,steer:0,drift:0,wheel:0,look:null};
function drawGarage(dt){
  if(spinning)turn+=dt*.35;preview.look={car:shown,...look(shown)};preview.h=0;
  const a=turn,wide=W>H;
  view([Math.sin(a)*9,3.2,Math.cos(a)*9],[0,wide?.7:-.9,0],.78,wide?.45:0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(U.flat_,1);
  for(let i=0;i<40;i++){const p=i/40*6.283,q=(i+1)/40*6.283,P=(t,r)=>[Math.cos(t)*r,0,Math.sin(t)*r];
    V(0,0,0,[.2,.17,.34],1);V(...P(p,4.2),[.12,.1,.22],1);V(...P(q,4.2),[.12,.1,.22],1);
    Q([P(p,4.2),P(q,4.2),P(q,4.45),P(p,4.45)],[1,.79,.3],1)}
  flush();
  carsPass([preview]);
}
function draw(dt){
  const me=G.me,v=Math.hypot(me.vx,me.vz);
  if(G.mode==='free'&&G.ride){rideCamera(dt);return}
  if(G.mode==='free'&&G.foot&&G.worship){worshipCamera();return}
  if(G.mode==='free'&&G.foot){drawFoot(dt);return}
  if(G.camera){cameraView();return}
  const move=v>6?Math.atan2(me.vx,me.vz):me.h,back=me.vx*Math.sin(me.h)+me.vz*Math.cos(me.h)<-1,want=me.spin>0||back||Math.cos(move-me.h)<0?me.h:move+angle(me.h-move)*.3;
  if(!G.cam)G.cam={a:me.h,d:9};
  const mode=prof.cam%3;
  G.cam.a+=angle(want-G.cam.a)*Math.min(1,dt*(mode===2?12:5));G.cam.d=lerp(G.cam.d,[12.5,18,0][mode]+(me.burning?1.4:0)+(me.drift?.8:0),Math.min(1,dt*4));
  const intro=clamp((G.count-.6)/3,0,1),a=G.cam.a+intro*2.4,sh=G.shake*.5,s=Math.sin(a),k=Math.cos(a);
  let eye,target;
  if(mode===2&&!intro&&me.look.car!=='bike'){const h=me.h+me.slip*.4,fs=Math.sin(h),fk=Math.cos(h),y=1.78+(me.y||0)+(me.look.height||0)+rnd(-1,1)*Math.min(.012,v/6000);
    eye=[me.x-fs*.3+fk*.36,y+.04,me.z-fk*.3-fs*.36];target=[eye[0]+fs*12,y-1.7,eye[2]+fk*12]}
  else{let d=Math.max(G.cam.d,8);
    // pull the camera in front of buildings
    for(let i=0;i<6;i++){const probe={x:me.x-s*d,z:me.z-k*d,vx:0,vz:0,h:0,drift:1},px=probe.x,pz=probe.z;collide(probe,.3);if(Math.hypot(probe.x-px,probe.z-pz)<.05)break;d*=.82}
    eye=[me.x-s*d+rnd(-sh,sh),(me.y||0)+(mode===1?8:4.8)+intro*.5+rnd(-sh,sh)+(G.cam.d-d)*.35,me.z-k*d+rnd(-sh,sh)];target=[me.x+s*4*(1-intro),.6+(me.y||0),me.z+k*4*(1-intro)]}
  view(eye,target,mode===2&&!intro&&me.look.car!=='bike'?1.28:clamp(1+v/300+(me.burning?.12:0),1,1.35));
  const seat=mode===2&&!intro&&me.look.car!=='bike';
  scene(a,seat);
  motionBlur(v);
  if(seat){gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,0);cabin(me);flushBoxes()}
  drawHud(v);
}
function drawFoot(dt){
  if(G.camera){cameraView();return}
  if(G.eating){const p=PLACES[0],m=G.man;view([p.cx-2.6,2.9,p.z0+1],[m.x+.5,1.25,m.z],1);scene(0,false);drawHud(0);return}
  const m=G.man,s=Math.sin(G.yaw),k=Math.cos(G.yaw),gun=WEAPONS[G.weapon].ammo;let d=G.holding?3.2:gun?4:5;
  for(let i=0;i<7;i++){const probe={x:m.x-s*d,z:m.z-k*d,vx:0,vz:0,h:0,drift:1},px=probe.x,pz=probe.z;collide(probe,.3);if(Math.hypot(probe.x-px,probe.z-pz)<.05)break;d*=.82}
  const sh=G.shake*.3,side_=gun?.75:0,eye=[m.x-s*d-k*side_+rnd(-sh,sh),2.5+ground(m.x,m.z)+G.pitch*3+m.y*.5,m.z-k*d+s*side_+rnd(-sh,sh)];
  view(eye,[m.x+s*3-k*side_,1.45+ground(m.x,m.z)-G.pitch*1.6+m.y*.5,m.z+k*3+s*side_],1.05);
  scene(G.yaw,false);drawHud(0);
}
function scene(a,inside){
  const me=G.me,free=G.mode==='free',f=free?focus():me;
  if(f.x>700)put(arena,I);else{put(world,I);buildingsPass(f,a);landsPass(f);countryPass(f)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  for(const [a1,b] of G.skids){const dx=b.x-a1.x,dz=b.z-a1.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*.18,nz=dx/l*.18;
    Q([[a1.x+nx,.07,a1.z+nz],[a1.x-nx,.07,a1.z-nz],[b.x-nx,.07,b.z-nz],[b.x+nx,.07,b.z+nz]],[.03,.02,.04],.72)}
  for(const o of G.oil)glowDisc(o.x,o.z,.08,2,2,0,[.02,0,.05],1);
  if(G.path){const col=[1,.82,.3];for(let i=0;i<G.path.length;i+=1){const p=G.path[i];if(Math.abs(p.bend)<.12||i%4)continue;const s2=p.bend>0?-1:1,x=p.x+p.rx*s2*8.6,z=p.z+p.rz*s2*8.6;
      const fx=Math.sin(p.h)*.9,fz=Math.cos(p.h)*.9;Q([[x-fx,.3,z-fz],[x+fx,1.3,z+fz],[x-fx,2.3,z-fz],[x,1.3,z]],[1,.2,.25],.95)}
    const P=G.path[0];for(let k2=-9;k2<9;k2++){const x=P.x+P.rx*k2,z=P.z+P.rz*k2,fx=Math.sin(P.h),fz=Math.cos(P.h);Q([[x,.06,z],[x+P.rx,.06,z+P.rz],[x+P.rx+fx,.06,z+P.rz+fz],[x+fx,.06,z+fz]],k2&1?col:[1,1,1],.9)}}
  const now=performance.now()/600;
  if(free){
    routeOnGround();if(G.job)beam(G.job.x,G.job.z,[1,.9,.2],4,22,now);if(G.way)beam(G.way.x,G.way.z,[1,1,1],2,30,now)}
  if(false)for(const m of MARKS){const col=hex(m.col);glowDisc(m.x,m.z,.12,6,6,0,col,.7);
    for(let i=0;i<12;i++){const p=i/12*6.283+now,q=(i+1)/12*6.283+now,P=(t,y)=>[m.x+Math.cos(t)*3.4,y,m.z+Math.sin(t)*3.4];V(...P(p,0),col,.6);V(...P(q,0),col,.6);V(...P(q,9),col,0);V(...P(p,0),col,.6);V(...P(q,9),col,0);V(...P(p,9),col,0)}}
  flush();
  const list=[...G.cars.filter(c=>!c.away&&!(inside&&c===me)),...[...G.traffic,...(G.parked||[]),...(G.police||[])].filter(t=>Math.hypot(t.x-f.x,t.z-f.z)<150)];
  carsPass(list);
  gl.uniform1f(U.shine,0);
  if(free&&f.x<700){const L=sunDir(),dim=1-.6*darkness(),len=Math.min(1.6,Math.hypot(L[0],L[2])/Math.max(.4,L[1])),yaw=Math.atan2(-L[0],-L[2]);
    gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);
    const cast=p=>{if(Math.hypot(p.x-f.x,p.z-f.z)<45)glowDisc(p.x+Math.sin(yaw)*len*.55,p.z+Math.cos(yaw)*len*.55,floorAt(p.x,p.z)+.07,.42,.4+len*.7,yaw,[.02,.02,.06],.5*dim)};
    for(const p of [...G.peds,...G.cops,...G.gang])cast(p);if(G.foot&&!G.ride)cast(G.man);flush();gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0)}
  if(f.x<700){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(U.flat_,1);lightsPass(f,list);flush();gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);if(free)trafficLights(f)}
  for(const c of list)if(c.look.car==='bike'){const mine=c===me&&!G.foot;drawBike(c,mine?{...RIDER,you:1}:c.ridden||c.remote?{...RIDER,shirt:c.shirt||'#2a5ad0'}:null)}
  if(free){
    const red=Math.floor(now*5)&1;for(const c of [...G.police,...G.traffic.filter(t=>t.patrol&&Math.hypot(t.x-f.x,t.z-f.z)<150)])for(const q of [-.3,.3])hbox(chain(T(c.x,(c.y||0)+1.95,c.z),RY(c.h),T(q,0,0)),.55,.16,.3,(q<0)^(red&&G.police.includes(c))?'#ff2030':'#2060ff',1);
    const near=p=>{const dx=p.x-f.x,dz=p.z-f.z,d=Math.hypot(dx,dz);return d<12||(d<85&&dx*Math.sin(a)+dz*Math.cos(a)>-8)};
    for(const p of G.peds)if(near(p))npc(p);for(const p of G.cops)if(near(p))npc(p,WEAPONS[2]);for(const p of G.gang)if(near(p))npc(p,WEAPONS[2]);
    for(const p of G.staff)if(Math.hypot(p.x-f.x,p.z-f.z)<60)npc(p);
    const rest=PLACES[0];
    if(Math.hypot(rest.cx-f.x,rest.z0-f.z)<60){const hr=hourNow();if(hr>=7&&hr<23)for(const k of [1,2])diner({x:rest.cx+SEATS[k].dx,z:rest.z0+SEATS[k].dz,fit:k*2},SEATS[k],now*.6+k*2)}
    if(G.eating)diner(G.man,G.eating.seat,now*.6);
    else if(G.worship)worshipModel();
    else if(G.foot&&!G.ride&&!(G.camera&&!G.camera.selfie))hero(G.man,WEAPONS[G.weapon],prof.outfit,'man',true);
    villagersPass(f);
    if(G.other?.man&&!G.other.away&&!G.other.man.rd)hero(G.other.man,WEAPONS[G.other.man.weapon],outfitOf(G.other.man.shirt));
    if(G.job?.id==='taxi'&&!G.job.stage)npc({x:G.job.x,z:G.job.z,h:now,moving:0,who:'man_lo',fit:4})}
  flushBoxes();
  gl.uniform1f(U.flat_,1);
  const cube=(x,y,z,s2,l,yaw,tilt,cols,al)=>{const m=chain(T(x,y,z),RY(yaw),RX(tilt)),P=(i,j,k)=>[m[0]*i*s2+m[4]*j*s2+m[8]*k*l+m[12],m[1]*i*s2+m[5]*j*s2+m[9]*k*l+m[13],m[2]*i*s2+m[6]*j*s2+m[10]*k*l+m[14]];
    [[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]
      .forEach((f,n)=>Q(f.map(q=>P(...q)),cols[n%cols.length],al))};
  for(const s2 of G.shots)if(s2.x!==undefined)cube(s2.x,.9,s2.z,.22,.9,s2.h,0,[[1,.25,.2],[1,.8,.2],[.9,.9,.9]],1);
  for(const c of G.coins)if(c.t<=0&&Math.hypot(c.x-f.x,c.z-f.z)<120)cube(c.x,1.1,c.z,.55,.09,now*3+c.x,0,[[1,.85,.2],[.95,.7,.1]],1);
  gl.enable(gl.BLEND);
  for(const b of G.boxes)if(b.t<=0)cube(b.x,1.2+Math.sin(now*3+b.x)*.15,b.z,.6,.6,now,.6,[[1,.82,.25],[1,.35,.85],[.25,.95,1]],.82);
  for(const t of G.tracers||[]){const [p,q]=[t.a,t.b];Q([[p[0],p[1]-.04,p[2]],[p[0],p[1]+.04,p[2]],[q[0],q[1]+.04,q[2]],[q[0],q[1]-.04,q[2]]],[1,.9,.4],.95)}
  flush();
  gl.depthMask(false);
  const rx=-Math.cos(a),rz=Math.sin(a);
  for(const c of G.cars)if(c.shield>0)cube(c.x,1,c.z,1.7,2.7,c.h,0,[[.3,.9,1]],.18);
  for(const p of G.smoke){const k2=p.t/p.T,s2=p.s*(1+(p.grow||0)*(1-k2)),al=p.grow?k2*.5:k2;
    for(let i=0;i<8;i++){const a1=i*.7854,a2=a1+.7854;V(p.x,p.y,p.z,p.col,al);
      for(const q of [a1,a2])V(p.x+rx*s2*Math.cos(q),p.y+s2*Math.sin(q),p.z+rz*s2*Math.cos(q),p.col,0)}}
  flush();
}
function beam(x,z,col,r,h,now){glowDisc(x,z,.3,r*1.6,r*1.6,0,col,.6);
  for(let i=0;i<10;i++){const p=i/10*6.283+now,q=(i+1)/10*6.283+now,P=(t,y)=>[x+Math.cos(t)*r,y,z+Math.sin(t)*r];V(...P(p,0),col,.55);V(...P(q,0),col,.55);V(...P(q,h),col,0);V(...P(p,0),col,.55);V(...P(q,h),col,0);V(...P(p,h),col,0)}}
// ---- the screen: buttons and gauges ----
const CAMNAMES=['كاميرا قريبة','كاميرا بعيدة','من جوة العربية'];
const unitSize=()=>clamp(Math.min(W,H*1.9)*.062,26,50);
function buttons(){
  if(G&&G.eating)return{};
  const r=clamp(Math.min(W,H*1.9)*.047,20,38),b={phone:{x:W-28,y:26,r:18}};
  if(link)b.mic={x:W-74,y:26,r:17};
  if(G&&G.near)b.start={x:W/2,y:H*.78,r:r};
  if(G&&G.mode==='free'&&G.foot){
    Object.assign(b,{fire:{x:W-r*3.6,y:H-r*1.5,r:r},run:{x:W-r*1.4,y:H-r*2.9,r:r},jump:{x:W-r*1.4,y:H-r*.95,r:r*.8},weapon:{x:W-r*1.4,y:H-r*5.2,r:r*.8}});
    const f=G.man;if(G.ride||canRide()||[G.me,...G.parked,...G.traffic,...G.police].some(c=>Math.hypot(c.x-f.x,c.z-f.z)<5.2))b.car={x:W-r*3.9,y:H-r*4,r:r*.85};
    if(G.worship)return{phone:b.phone,fire:b.fire,...(link?{mic:b.mic}:{}),cancel:{x:r*1.6,y:H-r*1.6,r:r}};
    if(G.ride)return{phone:b.phone,car:b.car,...(link?{mic:b.mic}:{})};
    return b}
  Object.assign(b,{gas:{x:W-r*1.5,y:H-r*1.9,r:r*1.15},brake:{x:W-r*4.1,y:H-r*1.3,r:r},car:{x:W-r*1.4,y:H-r*4.4,r:r*.75},
    cam:{x:W-r*1.4,y:H*.3,r:r*.6},horn:{x:r*1.4,y:H-r*4,r:r*.65}});
  const moto=G?.me.look.car==='bike';if(G?.mode==='free')b.screen={x:W-r*1.4,y:H*.47,r:r*.6};
  if(prof.steer==='wheel'&&!moto)b.wheel={x:r*2.4,y:H-r*2.2,r:r*1.8};
  else if(prof.steer==='buttons'||moto&&prof.steer!=='tilt'){b.left={x:r*1.4,y:H-r*1.5,r:r*1.1};b.right={x:r*4,y:H-r*1.5,r:r*1.1}}
  return b;
}
// plain white line icons
function icon(name,x,y,r){
  ctx.save();ctx.translate(x,y);ctx.scale(r/20,r/20);ctx.strokeStyle=ctx.fillStyle='#fff';ctx.lineWidth=2.2;ctx.lineCap=ctx.lineJoin='round';
  const L=(...p)=>{ctx.beginPath();ctx.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()},O=(a,b,c,fill)=>{ctx.beginPath();ctx.arc(a,b,c,0,7);fill?ctx.fill():ctx.stroke()};
  if(name==='menu'){L(-9,-7,9,-7);L(-9,0,9,0);L(-9,7,9,7)}
  else if(name==='phone'){ctx.strokeRect(-6,-10,12,20);L(-2,7,2,7)}
  else if(name==='screen'){ctx.strokeRect(-11,-8,22,14);L(-5,10,5,10);L(-6,2,-2,-2,2,1,6,-3)}
  else if(name==='mic'){ctx.strokeRect(-3.5,-10,7,12);L(-8,-1,-6,5,0,7,6,5,8,-1);L(0,7,0,11)}
  else if(name==='car'){L(-12,4,-12,-1,-7,-2,-4,-7,5,-7,9,-2,12,-1,12,4,-12,4);O(-6,5,3,true);O(6,5,3,true)}
  else if(name==='exit'){L(-2,-10,-10,-10,-10,10,-2,10);L(-3,0,10,0);L(5,-5,10,0,5,5)}
  else if(name==='run'){O(3,-9,3,true);L(1,-5,-2,2,3,5,1,11);L(-2,2,-8,9);L(-8,-1,-3,-4,1,-4,5,0,10,0)}
  else if(name==='jump'){L(-8,0,0,-9,8,0);L(-8,8,0,-1,8,8)}
  else if(name==='fist'){ctx.strokeRect(-8,-6,16,11);L(-4,-6,-4,0);L(0,-6,0,0);L(4,-6,4,0);L(-6,5,-6,10,5,10,5,5)}
  else if(name==='bat'){ctx.lineWidth=6;L(-3,3,8,-9);ctx.lineWidth=2.5;L(-9,9,-3,3)}
  else if(name==='pistol'){ctx.beginPath();[[-11,-6],[11,-6],[11,0],[0,0],[-2,9],[-9,9],[-7,0],[-11,0]].forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.fill()}
  else if(name==='smg'){ctx.fillRect(-11,-6,22,6);ctx.fillRect(-9,0,5,8);ctx.fillRect(1,0,4,11)}
  else if(name==='rifle'){ctx.fillRect(-13,-3,27,4);ctx.fillRect(-13,-3,6,9);ctx.fillRect(1,1,4,8);ctx.fillRect(-2,-7,9,3)}
  else if(name==='swap'){L(-9,-4,8,-4);L(3,-9,8,-4,3,1);L(9,5,-8,5);L(-3,0,-8,5,-3,10)}
  else if(name==='gas'){ctx.strokeRect(-5,-10,10,20);L(-2,-5,2,-5);L(-2,0,2,0);L(-2,5,2,5)}
  else if(name==='brake'){ctx.strokeRect(-10,-6,20,12);L(-5,-3,-5,3);L(0,-3,0,3);L(5,-3,5,3)}
  else if(name==='hand'){O(0,0,7);L(-10,-7,-12,0,-10,7);L(10,-7,12,0,10,7);L(0,-3,0,1);O(0,4,.6,true)}
  else if(name==='left')L(5,-9,-5,0,5,9);
  else if(name==='right')L(-5,-9,5,0,-5,9);
  else if(name==='horn'){L(-10,-3,-4,-3,6,-9,6,9,-4,3,-10,3,-10,-3);L(10,-3,11,0,10,3)}
  else if(name==='cam'){ctx.strokeRect(-11,-6,22,14);O(0,1,4);L(-5,-6,-3,-9,3,-9,5,-6)}
  else if(name==='go'){L(-7,1,-2,7,8,-6)}
  ctx.restore();
}
// the gear stick: three gates, R and neutral
function stickBox(){const r=unitSize(),w=r*3.2,h=r*2.5;return{x:(prof.steer==='tilt'?r*.4:r*5.2),y:H-h-8,w,h}}
const SLOTS=[[-1,0,1],[1,1,0],[2,1,1],[3,2,0],[4,2,1],[5,3,0],[6,3,1]];
const slotAt=(b,col,row)=>({x:b.x+b.w*(.14+col*.24),y:b.y+b.h*(row?.8:.2)});
function drawStick(){
  const b=stickBox(),me=G.me;ctx.fillStyle='#000a';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.strokeStyle='#fff6';ctx.lineWidth=2;ctx.strokeRect(b.x,b.y,b.w,b.h);
  ctx.strokeStyle='#ccd';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(slotAt(b,0,1).x,b.y+b.h/2);ctx.lineTo(slotAt(b,3,1).x,b.y+b.h/2);
  for(let c=0;c<4;c++){ctx.moveTo(slotAt(b,c,0).x,c?slotAt(b,c,0).y:b.y+b.h/2);ctx.lineTo(slotAt(b,c,1).x,slotAt(b,c,1).y)}ctx.stroke();
  for(const [g,c,row] of SLOTS){const p=slotAt(b,c,row);circle(p.x,p.y,b.h*.15,me.gear===g?'#ffc94d':'#2a2550','#fff8');text(g<0?'R':g+'',p.x,p.y+5,14,me.gear===g?'#3a2200':'#fff')}
  if(me.gear===0)circle(b.x+b.w*.5,b.y+b.h/2,9,'#ffc94d','#fff');
}
function stickTouch(x,y){
  if(!manual()||prof.gear==='manual')return false;const b=stickBox();if(x<b.x||x>b.x+b.w||y<b.y-6||y>b.y+b.h)return false;
  if(Math.abs(y-(b.y+b.h/2))<b.h*.14){setGear(G.me,0);return true}
  let best=null,d=1e9;for(const [g,c,row] of SLOTS){const p=slotAt(b,c,row),q=Math.hypot(x-p.x,y-p.y);if(q<d){d=q;best=g}}
  setGear(G.me,best);return true;
}
function drawWheel(x,y,r,turnBy,accent){
  ctx.save();ctx.translate(x,y);ctx.rotate(turnBy*1.9);
  ctx.lineCap='round';ctx.strokeStyle='#0b0b10';ctx.lineWidth=r*.24;ctx.beginPath();ctx.arc(0,0,r*.86,0,7);ctx.stroke();
  ctx.strokeStyle='#3a3a46';ctx.lineWidth=r*.07;ctx.beginPath();ctx.arc(0,0,r*.9,0,7);ctx.stroke();
  ctx.strokeStyle='#22222c';ctx.lineWidth=r*.17;ctx.beginPath();ctx.moveTo(-r*.8,r*.06);ctx.lineTo(r*.8,r*.06);ctx.moveTo(0,0);ctx.lineTo(0,r*.8);ctx.stroke();
  ctx.strokeStyle=accent;ctx.lineWidth=r*.12;ctx.beginPath();ctx.arc(0,0,r*.86,-1.72,-1.42);ctx.stroke();
  circle(0,r*.05,r*.27,'#1a1a22',accent);ctx.restore();
}
function dial(x,y,r,value,max,marks,unit,big){
  circle(x,y,r,'#07070cee','#555');
  for(let i=0;i<=marks;i++){const a=2.36+i/marks*4.71;ctx.strokeStyle=i>=marks-1&&unit!=='كم/س'?'#ff4a5a':'#dde';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78);ctx.lineTo(x+Math.cos(a)*r*.92,y+Math.sin(a)*r*.92);ctx.stroke();
    text(Math.round(i*max/marks)+'',x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6+3,Math.max(7,r*.13),'#bbc')}
  const a=2.36+clamp(value/max,0,1)*4.71;ctx.strokeStyle='#ff7a1a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*r*.82,y+Math.sin(a)*r*.82);ctx.stroke();circle(x,y,r*.09,'#ff7a1a');
  text(big,x,y+r*.55,r*.27);text(unit,x,y+r*.76,Math.max(7,r*.13),'#9ab');
}
function drawCockpit(v){
  const me=G.me,f1=me.look.car==='midnight',paint=me.look.paint,r=unitSize();
  const poly=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fill()};
  const g=ctx.createLinearGradient(0,H*.55,0,H);g.addColorStop(0,'#26242f');g.addColorStop(1,'#0b0a10');
  if(f1){ // open wheel: front tyres, nose and halo
    for(const s2 of [-1,1]){const x=W/2+s2*W*.36;poly([[x-W*.06,H*.8],[x-W*.045,H*.52],[x+W*.045,H*.52],[x+W*.06,H*.8]],'#111116');ctx.fillStyle='#e5b93c';ctx.fillRect(x-W*.008,H*.55,W*.016,H*.2)}
    poly([[W*.42,H*.8],[W*.485,H*.5],[W*.515,H*.5],[W*.58,H*.8]],paint);poly([[0,H],[W*.12,H*.78],[W*.88,H*.78],[W,H]],g);
    poly([[W*.488,H*.78],[W*.494,H*.16],[W*.506,H*.16],[W*.512,H*.78]],'#14141a');ctx.strokeStyle='#14141a';ctx.lineWidth=H*.055;ctx.beginPath();ctx.moveTo(-20,H*.36);ctx.quadraticCurveTo(W/2,H*.02,W+20,H*.36);ctx.stroke()}
  else{
    poly([[W*.12,H*.72],[W*.27,H*.6],[W*.73,H*.6],[W*.88,H*.72]],paint); // bonnet
    ctx.strokeStyle='#ffffff55';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W*.42,H*.61);ctx.lineTo(W*.36,H*.71);ctx.moveTo(W*.58,H*.61);ctx.lineTo(W*.64,H*.71);ctx.stroke();
    poly([[0,0],[W*.13,0],[W*.035,H*.7],[0,H*.78]],'#121118');poly([[W,0],[W*.87,0],[W*.965,H*.7],[W,H*.78]],'#121118');poly([[0,0],[W,0],[W,H*.035],[W*.5,H*.065],[0,H*.035]],'#121118');
    poly([[0,H*.73],[W*.2,H*.69],[W*.5,H*.72],[W*.8,H*.69],[W,H*.73],[W,H],[0,H]],g);
    ctx.strokeStyle=paint;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,H*.74);ctx.lineTo(W*.2,H*.7);ctx.lineTo(W*.5,H*.73);ctx.lineTo(W*.8,H*.7);ctx.lineTo(W,H*.74);ctx.stroke();
    // centre screen
    ctx.fillStyle='#05121c';ctx.fillRect(W*.6,H*.76,W*.1,H*.13);ctx.strokeStyle='#35f4ff';ctx.lineWidth=1;ctx.strokeRect(W*.6,H*.76,W*.1,H*.13);text('♫ '+(G.mode==='free'?'المدينة':'سباق'),W*.65,H*.84,10,'#35f4ff')}
  const dr=Math.min(H*.14,r*1.35),cx=W*.43,cy=H*.84;
  dial(cx-dr*1.08,cy,dr,v*3.6,400,8,'كم/س',Math.round(v*3.6)+'');
  dial(cx+dr*1.08,cy,dr,me.rpm*8,8,8,'RPM ×1000',me.gear<0?'R':me.gear||'N');
  ctx.fillStyle='#0009';ctx.fillRect(cx-45,H-8,90,6);ctx.fillStyle=me.burning?'#fff':'#35c8ff';ctx.fillRect(cx-45,H-8,.9*clamp(me.nitro,0,100),6);
  if(prof.steer!=='wheel')drawWheel(W*.2,H*1.02,H*.3,me.steer,paint);
}
function circle(x,y,r,fill,stroke){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}}
function text(t,x,y,size,col='#fff',align='center'){ctx.font='bold '+size+'px sans-serif';ctx.textAlign=align;ctx.lineWidth=Math.max(2,size/7);ctx.strokeStyle='#000b';ctx.strokeText(t,x,y);ctx.fillStyle=col;ctx.fillText(t,x,y)}
const miniSize=()=>clamp(H*.27,70,120);
const onMini=(x,y)=>x<miniSize()+16&&y<miniSize()+16;
function drawMap(car_){
  const me=G.mode==='free'&&G.foot?G.man:car_,head=me===car_?me.h:G.yaw;
  const s=miniSize(),cx=12+s/2,cy=12+s/2,k=s/190; // shows the area around the car
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,s/2,0,7);ctx.fillStyle='#000a';ctx.fill();ctx.clip();
  ctx.translate(cx,cy);ctx.rotate(head);
  const P=(x,z)=>[-(x-me.x)*k,-(z-me.z)*k];
  ctx.strokeStyle='#ffffff55';ctx.lineWidth=RW*2*k*.8;ctx.beginPath();
  if(!G.path){for(const [i,j] of GRAPH.edges.slice(-10)){ctx.moveTo(...P(...GRAPH.nodes[i]));ctx.lineTo(...P(...GRAPH.nodes[j]))}for(const L of LANDS){for(const q of L.walls){const a=P(q[0],q[1]),b=P(q[2],q[3]);ctx.fillStyle='#ffffff44';ctx.fillRect(b[0],b[1],a[0]-b[0],a[1]-b[1])}}}
  for(const r of G.path?[]:ROADS){let a=P(r,-EDGE),b=P(r,EDGE);ctx.moveTo(...a);ctx.lineTo(...b);a=P(-EDGE,r);b=P(EDGE,r);ctx.moveTo(...a);ctx.lineTo(...b)}ctx.stroke();
  if(G.route&&!G.path){ctx.strokeStyle='#27d8ff';ctx.lineWidth=3;ctx.beginPath();G.route.forEach((p,i)=>{const q=P(...p);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.stroke()}
  if(G.path){ctx.strokeStyle='#ffc94d';ctx.lineWidth=3;ctx.beginPath();G.path.forEach((p,i)=>{const q=P(p.x,p.z);i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath();ctx.stroke()}
  const dot=(x,z,col,r)=>{let [a,b]=P(x,z);const d=Math.hypot(a,b),m=s/2-5;if(d>m){a*=m/d;b*=m/d}circle(a,b,r,col,'#fff')};
  if(G.mode==='free'){for(const p of PLACES)dot(p.x,p.z,p.col,3);
    for(const c of G.police)dot(c.x,c.z,Date.now()%400<200?'#f22':'#26f',4);for(const p of G.gang)if(p.down<=0)dot(p.x,p.z,'#f0a',3);
    if(me!==car_)dot(car_.x,car_.z,'#fff',4);if(G.way)dot(G.way.x,G.way.z,'#fff',5);if(G.job)dot(G.job.x,G.job.z,'#ff2',6)}
  for(const c of G.cars)if(c!==car_&&!c.away)dot((c.man||c).x,(c.man||c).z,c.look.paint,4);
  ctx.restore();
  ctx.fillStyle=car_.look.paint;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx,cy-7);ctx.lineTo(cx+5,cy+6);ctx.lineTo(cx-5,cy+6);ctx.closePath();ctx.fill();ctx.stroke();
}
function freeHud(R_){
  const m=G.man,w=miniSize(),bar=(y,v,col)=>{ctx.fillStyle='#000a';ctx.fillRect(12,y,w,8);ctx.fillStyle=col;ctx.fillRect(14,y+2,(w-4)*clamp(v,0,100)/100,4)};
  bar(w+18,m.hp,'#4ade80');if(G.armor>0)bar(w+29,G.armor,'#60a5fa');
  if(G.stars)text('🚓'.repeat(G.stars)+' إنذار',R_,78,14,G.calm>0&&Date.now()%600<300?'#fff':'#ffc94d','right');
  if(G.job)text((G.job.id==='delivery'?'📦':G.job.id==='taxi'?'🚕':'💀 '+G.gang.filter(p=>p.down<=0).length)+' '+Math.ceil(G.job.time)+' ث',R_,98,15,'#ffe14a','right');
  if(G.other&&!G.other.away){const o=G.other.man||G.other;text((friend||'صاحبك')+' '+Math.round(Math.hypot(o.x-focus().x,o.z-focus().z))+'م',R_,116,13,'#bfe9ff','right')}
}
const mapBox=()=>{const s=Math.min(W,H)-20;return{x:(W-s)/2,y:(H-s)/2,s,k:s/3250}};
function bigMap(v){G.map=v;release()}
function drawBigMap(){
  const b=mapBox(),P=(x,z)=>[b.x+b.s/2-(x-WEST)*b.k,b.y+b.s/2-(z-NORTH)*b.k];ctx.fillStyle='#0d0b1cf2';ctx.fillRect(0,0,W,H);
  paintMap(ctx,b.x,b.y,b.s,b.s,WEST,NORTH,b.k);
  for(const p of EXTRA){const q=P(p.x,p.z);text(p.icon+' '+p.name,q[0],q[1]+4,11)}
  for(const p of PLACES){const q=P(p.x,p.z);circle(q[0],q[1],8,p.col,'#fff');text(p.icon,q[0],q[1]+4,9)}
  if(G.way){const q=P(G.way.x,G.way.z);text('📍',q[0],q[1],20)}
  const f=focus(),q=P(f.x,f.z);circle(q[0],q[1],7,'#fff','#f22');text('إنت',q[0],q[1]-10,12);
  const side_=b.x>90;text('المس أي مكان يظهر ليك المسار',side_?b.x/2:W/2,side_?H/2:16,side_?11:13);text('✕ اقفل',W-42,26,16,'#ffc94d');
}
function mapTap(x,y){const b=mapBox();if(x>W-90&&y<50){bigMap(false);return}
  const sx=p=>b.x+b.s/2-(p.x-WEST)*b.k,sy=p=>b.y+b.s/2-(p.z-NORTH)*b.k,p=PLACES.find(p=>Math.hypot(x-sx(p),y-sy(p))<11);
  if(x>=b.x&&x<=b.x+b.s&&y>=b.y&&y<=b.y+b.s){G.way=p?{x:p.x,z:p.open?p.z:p.z0-4}:{x:(b.x+b.s/2-x)/b.k+WEST,z:(b.y+b.s/2-y)/b.k+NORTH};G.gpsT=0;say(p?'المسار لـ '+p.name:'المسار جاهز',1.4)}
  bigMap(false)}
function drawHud(v){
  const me=G.me,b=buttons(),cx=W/2;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  if(v*3.6>130||me.burning){ctx.strokeStyle='#ffffff55';ctx.lineWidth=2;for(let i=0;i<14;i++){const a=rnd(0,6.283),r=rnd(.34,.5)*Math.hypot(W,H),x=W/2+Math.cos(a)*r,y=H/2+Math.sin(a)*r;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*45,y+Math.sin(a)*45);ctx.stroke()}}
  if(G.map){drawBigMap();return}
  const foot=G.mode==='free'&&G.foot,inside=!foot&&prof.cam%3===2&&!(G.count>.6);
  drawMap(me);
  const R_=W-14;
  if(ROUTES[G.mode]){text(rank()+'/'+G.cars.length,R_,78,28,'#ffc94d','right');text('لفة '+G.lap+'/'+ROUTES[G.mode].laps,R_,98,14,'#fff','right');text(G.time.toFixed(1),R_,116,14,'#bfe9ff','right')}
  else if(G.mode==='drag'){text(rank()+'/'+G.cars.length,R_,38,32,'#ffc94d','right');text(G.time.toFixed(2),R_,62,16,'#bfe9ff','right');text(Math.max(0,Math.round(DRAG.x1-me.x))+' متر',R_,82,13,'#fff','right')}
  else if(G.mode==='drift'){text(Math.round(G.score+G.drifted)+'',R_,38,32,'#ff8fd8','right');text(Math.max(0,60-G.time).toFixed(1)+' ث',R_,62,16,'#fff','right');if(G.other)text('صاحبك '+(G.other.score||0),R_,82,13,'#bfe9ff','right')}
  else{text('$'+prof.coins,R_,62,18,'#8fe38f','right');freeHud(R_);if(G.other&&!G.other.away){text((friend||'صاحبك')+' '+Math.round(Math.hypot(G.other.x-me.x,G.other.z-me.z))+'م',R_,82,13,'#bfe9ff','right')}}
  if(inside){const lift=(me.look.height||0)+.14+(me.y||0),h=me.h+me.slip*.4,at=(lx,ly)=>project(me.x+Math.sin(h)*.83+Math.cos(h)*lx,ly+lift,me.z+Math.cos(h)*.83-Math.sin(h)*lx);
    const c=[at(-.11,1.325),at(-.51,1.325),at(-.11,1.11),at(-.51,1.11)];
    if(c.every(Boolean)){const x=Math.min(...c.map(p=>p[0])),y=Math.min(...c.map(p=>p[1])),w=Math.max(...c.map(p=>p[0]))-x,hh=Math.max(...c.map(p=>p[1]))-y;
      paintMap(ctx,x,y,w,hh,me.x,me.z,w/230);G.dashBox=[x,y,w,hh]}}else G.dashBox=null;
  if(G.route&&!G.map)text('📍 '+Math.round(routeLength(G.route))+' م',W/2,40,13,'#7fe8ff');
  if(G.drifted>20)text(Math.round(G.drifted)+(G.combo>1?'  x'+G.combo:''),W/2,H*.2,26,'#ff8fd8');
  if(!foot){const q=inside&&project(me.x+Math.sin(me.h)*.66-Math.cos(me.h)*-.36,1.27+(me.y||0),me.z+Math.cos(me.h)*.66-Math.sin(me.h)*.36),x=q?q[0]:W/2,y=q?q[1]+4:H-18;
    text(Math.round(v*3.6)+'',x,y,inside?16:22);text('كم/س',x,y+13,9,'#ddd')}
  if(foot||G.mode==='free'){const h=hourNow();text(String(h|0).padStart(2,'0')+':'+String((h%1*60)|0).padStart(2,'0'),W/2,22,14)}
  const btn=(o,name,lit)=>{if(!o)return;circle(o.x,o.y,o.r,lit?'#ffffff66':'#00000055','#ffffff77');icon(name,o.x,o.y,o.r*.95)};
  btn(b.phone,'phone');btn(b.screen,'screen');btn(b.mic,'mic',talking);btn(b.cam,'cam');btn(b.horn,'horn');
  if(b.wheel)drawWheel(b.wheel.x,b.wheel.y,b.wheel.r,wheelTurn,'#ccc');
  btn(b.left,'left',input.left);btn(b.right,'right',input.right);
  btn(b.gas,'gas',input.gas);btn(b.brake,'brake',input.brake);
  if(b.start){btn(b.start,'go');text(G.near.name,W/2,b.start.y-b.start.r-8,15,'#fff')}
  btn(b.car,foot&&!G.ride?'car':'exit');
  if(G.worship){btn(b.fire,'fist',input.fire);if(b.cancel){circle(b.cancel.x,b.cancel.y,b.cancel.r,'#00000077','#fff');text('✖',b.cancel.x,b.cancel.y+6,18)}mosqueHud();return}
  if(G.ride){text('راكب مع '+(friend||'صاحبك'),W/2,H-18,14,'#ffc94d')}
  if(foot&&b.fire&&!G.ride){const w=WEAPONS[G.weapon];btn(b.fire,w.id,input.fire);btn(b.run,'run',input.run);btn(b.jump,'jump',input.jump);btn(b.weapon,'swap');
    if(w.ammo)text((prof.ammo[w.id]||0)+'',b.fire.x,b.fire.y+b.fire.r+11,12);
    const rr=unitSize()*1.25,cx0=stickJ.id===null?rr*1.9:stickJ.cx,cy0=stickJ.id===null?H-rr*1.6:stickJ.cy;circle(cx0,cy0,rr,'#0003','#fff6');circle(cx0+stickJ.x*rr,cy0+stickJ.y*rr,rr*.4,'#fff7');
    if(w.ammo){ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();for(const [a,c] of [[-1,0],[1,0],[0,-1],[0,1]]){ctx.moveTo(W/2+a*4,H*.47+c*4);ctx.lineTo(W/2+a*11,H*.47+c*11)}ctx.stroke()}}
  if(glError)text('مشكلة في الرسم: '+glError.slice(0,60),W/2,H*.5,12,'#ff8080');
  if(G.other&&!G.other.away){const p=project(G.other.x,3,G.other.z);if(p)text(friend||'صاحبك',p[0],p[1],14,'#ffc94d')}
  if(G.count>.6&&G.count<3.6)text(Math.ceil(G.count-.6)+'',cx,H*.42,90,'#ffc94d');
  if(G.mode==='free'){mosqueHud();dubaiHud()}
  if(G.msgT>0)text(G.msg,cx,H*.3,G.msg.length>30?17:24,'#ffc94d');
}
const touches=new Map();
function touched(){for(const k in input)input[k]=0;for(const k of touches.values())input[k]=1}
function which(e){const r=hud.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,b=buttons();
  let best=null,d=1.3;for(const k in b){const q=Math.hypot(x-b[k].x,y-b[k].y)/b[k].r;if(q<d){d=q;best=k}}return best}
function act(k){
  if(k==='fire'&&G.mode==='free'&&(G.worship||worshipSpot())){worshipPress();return}
  if(k==='cancel'){worshipCancel();return}
  if(k==='menu')panel(true);
  else if(k==='cam'){prof.cam=(prof.cam+1)%3;keep();say(CAMNAMES[prof.cam],.9)}
  else if(k==='horn'){play(['horn','truck','tune'][G.me.look.horn||0],.9);net({k:'horn'})}
  else if(k==='mic')talking?stopTalk():startTalk();
  else if(k==='item')useItem(G.me);
  else if(k==='up')shift(G.me,1);else if(k==='down')shift(G.me,-1);
  else if(k==='start'&&G.near){if(G.near.m)invite(G.near.m);else visit(G.near.p)}
  else if(k==='car')enterExit();
  else if(k==='weapon'){do G.weapon=(G.weapon+1)%WEAPONS.length;while(!prof.guns[G.weapon]);say(WEAPONS[G.weapon].icon+' '+WEAPONS[G.weapon].name,1)}
  else if(k==='phone')phone();else if(k==='screen')carScreen();else if(k==='map')bigMap(true);
}
const turnGarage={x:0};
function wheelAngle(e){const r=hud.getBoundingClientRect(),w=buttons().wheel;return{a:Math.atan2(e.clientY-r.top-w.y,e.clientX-r.left-w.x),d:Math.hypot(e.clientY-r.top-w.y,e.clientX-r.left-w.x),x:e.clientX}}
hud.addEventListener('pointerdown',e=>{e.preventDefault();try{hud.setPointerCapture(e.pointerId)}catch(err){}
  if(screen==='garage'){turnGarage.x=e.clientX;spinning=false;return}
  if(!G)return;const r0=hud.getBoundingClientRect();
  if(G.map){mapTap(e.clientX-r0.left,e.clientY-r0.top);return}
  if(G.mode==='free'&&onMini(e.clientX-r0.left,e.clientY-r0.top)){bigMap(true);return}
  if(G.mode==='free'&&G.foot){const x=e.clientX-r0.left,y=e.clientY-r0.top,k=which(e);
    if(!k){if(x<W*.42&&y>H*.3&&stickJ.id===null){Object.assign(stickJ,{id:e.pointerId,cx:x,cy:y,x:0,y:0})}else if(lookT.id===null)Object.assign(lookT,{id:e.pointerId,x:e.clientX,y:e.clientY});return}
    if(k in input){touches.set(e.pointerId,k);touched();if(k==='fire'&&lookT.id===null)Object.assign(lookT,{id:e.pointerId,x:e.clientX,y:e.clientY})}else act(k);return}
  if(!G.over&&stickTouch(e.clientX-r0.left,e.clientY-r0.top)){touches.set(e.pointerId,'stick');return}
  const d_=G.dashBox;if(d_&&e.clientX-r0.left>d_[0]&&e.clientX-r0.left<d_[0]+d_[2]&&e.clientY-r0.top>d_[1]&&e.clientY-r0.top<d_[1]+d_[3]){carScreen();return}
  const k=which(e);if(!k&&G.mode==='free'&&onMini(e.clientX-r0.left,e.clientY-r0.top)){bigMap(true);return}if(!k)return;
  if(k==='wheel'){wheelTouch={id:e.pointerId,last:wheelAngle(e)};return}
  if(k in input&&!G.over){touches.set(e.pointerId,k);touched()}else if(!(k in input))act(k)});
hud.addEventListener('pointermove',e=>{
  if(screen==='garage'){if(e.buttons){turn-=(e.clientX-turnGarage.x)*.012;turnGarage.x=e.clientX}return}
  if(stickJ.id===e.pointerId){const r0=hud.getBoundingClientRect(),R0=unitSize()*1.5;let x=(e.clientX-r0.left-stickJ.cx)/R0,y=(e.clientY-r0.top-stickJ.cy)/R0;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stickJ.x=x;stickJ.y=y;return}
  if(lookT.id===e.pointerId){G.yaw-=(e.clientX-lookT.x)*.0075*prof.sens;G.pitch=clamp((G.pitch||0)+(e.clientY-lookT.y)*.003,-.35,.8);lookT.x=e.clientX;lookT.y=e.clientY;return}
  if(wheelTouch&&wheelTouch.id===e.pointerId){const n=wheelAngle(e),o=wheelTouch.last;wheelTouch.last=n;
    // turn it around its centre like a real wheel, or just slide sideways near the middle
    const by=n.d>buttons().wheel.r*.45?angle(n.a-o.a)/1.9:(n.x-o.x)/(unitSize()*2);wheelTurn=clamp(wheelTurn+by*prof.sens,-1,1);return}
  const now=touches.get(e.pointerId);if(!now)return;
  if(now==='stick'){const r0=hud.getBoundingClientRect();stickTouch(e.clientX-r0.left,e.clientY-r0.top);return}
  const k=which(e); // slide the thumb between neighbours
  const pairs=[['left','right'],['gas','brake','nitro','hand']];
  if(k&&k!==now&&pairs.some(p=>p.includes(k)&&p.includes(now))){touches.set(e.pointerId,k);touched()}});
for(const n of ['pointerup','pointercancel','lostpointercapture'])hud.addEventListener(n,e=>{if(wheelTouch?.id===e.pointerId)wheelTouch=null;if(stickJ.id===e.pointerId){stickJ.id=null;stickJ.x=stickJ.y=0}if(lookT.id===e.pointerId)lookT.id=null;touches.delete(e.pointerId);touched()});

// ---- settings ----
const SETTINGS=()=>[
  ['🎮 التوجيه',{buttons:'أزرار ◀ ▶',wheel:'دركسيون على الشاشة',tilt:'إمالة الموبايل'},'steer'],
  ['📷 الكاميرا',{0:CAMNAMES[0],1:CAMNAMES[1],2:CAMNAMES[2]},'cam'],
  ['🎚️ حساسية التوجيه',{0.7:'هادية',1:'عادية',1.4:'سريعة'},'sens'],
  ['🌇 الوقت',{auto:'بيتغير براهو',day:'نهار',sunset:'غروب',night:'ليل'},'time'],
  ['💨 تمويه السرعة',{on:'شغال',off:'مطفي'},'blur']];
function choose(key,val){prof[key]=key==='cam'||key==='sens'?+val:val;keep();release();useTilt(on&&prof.steer==='tilt');setSky();
  if(G&&!manual()&&G.me.gear<1)G.me.gear=1}
// ---- shops and the phone ----
function sheet(title,rows){
  R('racepanel').hidden=false;R('phone').hidden=true;release();const box=R('racemodes');box.textContent='';
  const h=document.createElement('h3');h.textContent=title+'  •  $'+prof.coins;box.appendChild(h);
  for(const [label,cls,fn,off] of [...rows,['✖ اقفل','red',()=>{}]]){const b=document.createElement('button');b.textContent=label;if(cls)b.className=cls;b.disabled=!!off;
    b.onclick=()=>{R('racepanel').hidden=true;fn()};box.appendChild(b)}
}
const record=(amount,label)=>{prof.log=[[amount,label],...(prof.log||[])].slice(0,8)};
const earn=(amount,label)=>{prof.coins+=amount;record(amount,label);keep()};
const buy=(price,fn,label='مشتريات')=>{if(prof.coins<price){say('قروشك ما كفاية — اشتغل مهمة',1.6);return false}prof.coins-=price;record(-price,label);fn();keep();play('coin',.8);return true};
function visit(id){
  const p=PLACES.find(p=>p.id===id),m=G.man;
  if(id==='stadium'){sheet(p.name,[['🏁 ابدأ السباق (٣ لفات)','gold',()=>invite('circuit')]]);return}
  if(!G.foot&&['food','guns','clothes','hospital','phones'].includes(id))return;
  if(id==='phones'){shopPhones();return}
  if(id==='garage'){garage();return}
  if(id==='delivery'||id==='taxi'||id==='gang'){job(id);return}
  if(id==='police'){say(G.stars?'إنت مطلوب! اهرب':'ما عندك حاجة هنا',1.4);return}
  if(id==='spray'){if(G.foot){say('تعال بالعربية',1.2);return}buy(200,()=>{G.stars=0;G.police=[];G.cops=[];G.me.hp=220;G.me.look={...G.me.look,paint:pick(PAINTS.filter(c=>c!==G.me.look.paint))};say('لون جديد، والشرطة نستك',2)},'ورشة الرش');return}
  const again=fn=>()=>{fn();visit(id)};
  if(id==='guns')sheet(p.name,[...WEAPONS.slice(1).map(w=>{const i=WEAPONS.indexOf(w),has=prof.guns[i];
      return[w.icon+' '+w.name+(has?w.ammo?' — ذخيرة '+w.ammo+' بـ $'+w.pack:' ✓ عندك':' — $'+w.price),has?'':'gold',again(()=>buy(has?w.pack:w.price,()=>{prof.guns[i]=1;G.weapon=i;if(w.ammo)prof.ammo[w.id]=(prof.ammo[w.id]||0)+w.ammo},'محل السلاح')),has&&!w.ammo]}),
    ['🛡️ درع — $250','green',again(()=>buy(250,()=>G.armor=100,'درع'))]]);
  else if(id==='hospital')sheet(p.name,[['❤ علاج كامل — $80','green',()=>buy(80,()=>{m.hp=100;say('بقيت تمام',1.2)},'المستشفى')]]);
  else if(id==='food')sheet(p.name,[['🍔 سندوتش — $20','',()=>buy(20,()=>eat(25),'المطعم')],['🍲 وجبة كاملة — $45','',()=>buy(45,()=>eat(60),'المطعم')]]);
  else sheet(p.name,OUTFITS.map((o,i)=>['👕 '+o[2]+(prof.outfit===i?' ✓':' — $100'),'',()=>buy(100,()=>{prof.outfit=i;m.shirt=o[0];m.pants=o[1];net({k:'look',look:myLook(),ack:1})},'هدوم'),prof.outfit===i]));
}
function mark(id){const p=PLACES.find(p=>p.id===id);G.way={x:p.x,z:p.open?p.z:p.z0-4};say('حطيت ليك علامة على '+p.name,1.8)}
// ---- sound from the phone and the car: Quran (streamed from mp3quran.net), your own files, the radio ----
const RECITERS=[['الزين محمد أحمد','https://server9.mp3quran.net/alzain/'],['نورين محمد صديق (الدوري)','https://server16.mp3quran.net/nourin_siddig/Rewayat-Aldori-A-n-Abi-Amr/'],
  ['مشاري العفاسي','https://server8.mp3quran.net/afs/'],['عبد الرحمن السديس','https://server11.mp3quran.net/sds/'],['محمد صديق المنشاوي','https://server10.mp3quran.net/minsh/'],['سعد الغامدي','https://server7.mp3quran.net/s_gmd/']];
const SURAHS='الفاتحة،البقرة،آل عمران،النساء،المائدة،الأنعام،الأعراف،الأنفال،التوبة،يونس،هود،يوسف،الرعد،إبراهيم،الحجر،النحل،الإسراء،الكهف،مريم،طه،الأنبياء،الحج،المؤمنون،النور،الفرقان،الشعراء،النمل،القصص،العنكبوت،الروم،لقمان،السجدة،الأحزاب،سبأ،فاطر،يس،الصافات،ص،الزمر،غافر،فصلت،الشورى،الزخرف،الدخان،الجاثية،الأحقاف،محمد،الفتح،الحجرات،ق،الذاريات،الطور،النجم،القمر،الرحمن،الواقعة،الحديد،المجادلة،الحشر،الممتحنة،الصف،الجمعة،المنافقون،التغابن،الطلاق،التحريم،الملك،القلم،الحاقة،المعارج،نوح،الجن،المزمل،المدثر،القيامة،الإنسان،المرسلات،النبأ،النازعات،عبس،التكوير،الانفطار،المطففين،الانشقاق،البروج،الطارق،الأعلى،الغاشية،الفجر،البلد،الشمس،الليل،الضحى،الشرح،التين،العلق،القدر،البينة،الزلزلة،العاديات،القارعة،التكاثر،العصر،الهمزة،الفيل،قريش،الماعون،الكوثر،الكافرون،النصر،المسد،الإخلاص،الفلق،الناس'.split('،');
const media={el:new Audio(),kind:null,title:'',surah:1,note:'',file:''};
const duck=()=>media.kind&&!media.el.paused?(media.kind==='quran'?0:.45):1; // the game gets quieter
function startMedia(kind,src,title){
  media.kind=kind;media.title=title;media.note='جاري التشغيل...';prof.radio=false;keep();hum('music',0);
  const a=media.el;a.src=src;a.volume=1;a.play().then(()=>media.note='').catch(()=>media.note='ما اشتغل — اتأكد من النت');refreshPlayer()}
function playSurah(n){media.surah=(n+113)%114+1;prof.surah=media.surah;keep();const r=RECITERS[prof.reciter||0];
  startMedia('quran',r[1]+String(media.surah).padStart(3,'0')+'.mp3','سورة '+SURAHS[media.surah-1]+' — '+r[0])}
function stopMedia(){media.el.pause();media.kind=null;media.title='';media.note='';refreshPlayer()}
media.el.onended=()=>{if(media.kind==='quran')playSurah(media.surah+1);else refreshPlayer()};
media.el.onerror=()=>{if(media.kind){media.note='ما قدرت أشغلها — محتاجة نت';refreshPlayer()}};
media.el.onplaying=()=>{media.note='';refreshPlayer()};
function refreshPlayer(){for(const n of document.querySelectorAll('.now'))n.textContent=media.kind?(media.el.paused?'⏸ ':'▶ ')+media.title+(media.note?' — '+media.note:''):'مافي حاجة شغالة'}
const hidden_=window.appHidden;window.appHidden=()=>{media.el.pause();hidden_?.()};
const tag=(into,name,cls,text_,fn)=>{const e=document.createElement(name);if(cls)e.className=cls;if(text_!=null)e.textContent=text_;if(fn)e.onclick=fn;into.appendChild(e);return e};
const rowIn=(into,icon,title,sub,fn)=>{const b=tag(into,'button','row_',null,fn);tag(b,'b','',icon);const d=tag(b,'div');tag(d,'span','',title);tag(d,'small','',sub);return b};
function pickFile(accept,fn){const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>i.files[0]&&fn(i.files[0]);i.click()}
function controls(box,prev,next){const c=tag(box,'div','ctrl');
  if(prev)tag(c,'button','','⏮',prev);tag(c,'button','','⏯',()=>{if(!media.kind)return;media.el.paused?media.el.play():media.el.pause();setTimeout(refreshPlayer,100)});
  if(next)tag(c,'button','','⏭',next);tag(c,'button','','⏹',stopMedia)}
function quranApp(box){
  tag(box,'h4','','القرآن الكريم');tag(box,'p','now','');controls(box,()=>playSurah(media.surah-1),()=>playSurah(media.surah+1));
  const who=tag(box,'button','pick','🎙 '+RECITERS[prof.reciter||0][0]+' (غيّر القارئ)',()=>{prof.reciter=((prof.reciter||0)+1)%RECITERS.length;keep();who.textContent='🎙 '+RECITERS[prof.reciter][0]+' (غيّر القارئ)';if(media.kind==='quran')playSurah(media.surah)});
  tag(box,'button','pick go_','▶ شغّل المصحف متواصل — من سورة '+SURAHS[(prof.surah||1)-1],()=>playSurah(prof.surah||1));
  const more=tag(box,'button','pick','📜 اختار سورة',()=>{list.hidden=!list.hidden});
  const list=tag(box,'div','surahs');list.hidden=true;SURAHS.forEach((s,i)=>tag(list,'button','',(i+1)+'. '+s,()=>playSurah(i+1)));refreshPlayer()}
function musicApp(box){
  tag(box,'h4','','الموسيقى');tag(box,'p','now','');controls(box);
  rowIn(box,'📻','راديو المدينة',prof.radio?'شغال — المس تطفيه':'المس تشغله',function(){stopMedia();prof.radio=!prof.radio;keep();this.querySelector('small').textContent=prof.radio?'شغال — المس تطفيه':'المس تشغله'});
  rowIn(box,'📁','من ملفات تلفوني','اختار أغنية أو صوت',()=>pickFile('audio/*',f=>{if(media.file)URL.revokeObjectURL(media.file);media.file=URL.createObjectURL(f);startMedia('file',media.file,f.name)}));refreshPlayer()}
// ---- phones, earphones and wallpapers ----
const BRANDS={nile:{name:'نيل',price:0,body:'#1a2c48',shot:360,sky:['#0b3b66','#4dd4ff'],hill:['#1f7a5a','#0f4a40']},
  saqr:{name:'صقر برو',price:350,body:'#8a6a2a',shot:520,sky:['#5a1a3a','#ffb24d'],hill:['#c9892e','#7a4a1a']},
  barq:{name:'برق ماكس',price:800,body:'#2a1250',shot:720,sky:['#05030f','#7a3bd0'],hill:['#2a1a5a','#0b0820']}};
const EARS={wired:{name:'سماعة سلك',price:60},bt:{name:'سماعة بلوتوث',price:150}};
const myPhone=()=>BRANDS[prof.phone]||BRANDS.nile;
const walls={};
function wallpaper(id){
  if(id?.startsWith('data:'))return id;if(walls[id])return walls[id];
  const b=BRANDS[id.slice(0,-1)]||BRANDS.nile,two=id.endsWith('2'),c=document.createElement('canvas');c.width=240;c.height=420;const g=c.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,420);sky.addColorStop(0,b.sky[0]);sky.addColorStop(1,b.sky[1]);g.fillStyle=sky;g.fillRect(0,0,240,420);
  if(two){for(let i=0;i<14;i++){g.strokeStyle=b.sky[1];g.globalAlpha=.12+i*.02;g.lineWidth=10;g.beginPath();g.arc(240,420,30+i*30,0,7);g.stroke()}g.globalAlpha=1}
  else{g.fillStyle='#fff6d0';g.beginPath();g.arc(170,110,32,0,7);g.fill();
    for(const [k,y] of [[0,290],[1,340]]){g.fillStyle=b.hill[k];g.beginPath();g.moveTo(0,420);for(let x=0;x<=240;x+=12)g.lineTo(x,y+Math.sin(x/34+k*3)*26);g.lineTo(240,420);g.fill()}}
  g.fillStyle='#ffffffcc';g.font='bold 22px sans-serif';g.textAlign='center';g.fillText(b.name,120,400);
  return walls[id]=c.toDataURL('image/jpeg',.85)}
const currentWall=()=>wallpaper(prof.wall||(prof.phone||'nile')+'1');
function shopPhones(){
  const own=prof.phones||(prof.phones=['nile']),ears=prof.earsOwn||(prof.earsOwn=[]);
  sheet('محل التلفونات',[...Object.entries(BRANDS).map(([id,b])=>['📱 '+b.name+(own.includes(id)?(prof.phone||'nile')===id?' ✓ معاك':' — استعمله':' — $'+b.price),own.includes(id)?'':'gold',()=>{
      if(own.includes(id)){prof.phone=id;prof.wall='';keep();say('بقيت تستعمل '+b.name,1.4)}else buy(b.price,()=>{own.push(id);prof.phone=id;prof.wall='';say('مبروك التلفون الجديد',1.6)},'تلفون')}]),
    ...Object.entries(EARS).map(([id,e])=>['🎧 '+e.name+(ears.includes(id)?prof.ears===id?' ✓ لابسها':' — البسها':' — $'+e.price),ears.includes(id)?'green':'gold',()=>{
      if(ears.includes(id)){prof.ears=prof.ears===id?'':id;keep()}else buy(e.price,()=>{ears.push(id);prof.ears=id;say('لبست '+e.name,1.4)},'سماعة')}])])}
// ---- maps drawn on any screen, and the route to where you want to go ----
const EXTRA=[{name:'البلدة',x:0,z:760,icon:'🏘'},{name:'القرية',x:-900,z:-5,icon:'🌾'},{name:'الجامع',x:590,z:18,icon:'🕌'},{name:'دبي',x:0,z:-1760,icon:'🌆'}];
const GRAPH=(()=>{const nodes=[],edges=[];const node=(x,z)=>{let i=nodes.findIndex(n=>Math.hypot(n[0]-x,n[1]-z)<1);if(i<0){i=nodes.length;nodes.push([x,z])}return i};
  const link_=(a,b)=>{const i=node(...a),j=node(...b);edges.push([i,j])};
  for(const r of ROADS)for(let k=0;k<N;k++){link_([r,ROADS[k]],[r,ROADS[k+1]]);link_([ROADS[k],r],[ROADS[k+1],r])}
  for(const w of [...Object.values(WAYS),[[-55,760],[0,760],[55,760]],[[545,0],[545,18],[590,18]]])for(let i=1;i<w.length;i++)link_(w[i-1],w[i]);
  return{nodes,edges}})();
function onRoad(x,z){let best=null,d=1e9;for(const [i,j] of GRAPH.edges){const a=GRAPH.nodes[i],b=GRAPH.nodes[j],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),px=a[0]+dx*t,pz=a[1]+dz*t,q=Math.hypot(x-px,z-pz);if(q<d){d=q;best={x:px,z:pz,i,j}}}return best}
function routeTo(from,to){
  const s=onRoad(from.x,from.z),t=onRoad(to.x,to.z),P=GRAPH.nodes;
  if((s.i===t.i&&s.j===t.j)||(s.i===t.j&&s.j===t.i))return[[from.x,from.z],[s.x,s.z],[t.x,t.z],[to.x,to.z]];
  const adj=GRAPH.adj||=P.map((_,n)=>GRAPH.edges.flatMap(([i,j])=>i===n?[j]:j===n?[i]:[]));
  const len=(n,x,z)=>Math.hypot(P[n][0]-x,P[n][1]-z),dist=P.map(()=>1e9),prev=P.map(()=>-1),open=new Set();
  for(const n of [s.i,s.j]){dist[n]=len(n,s.x,s.z);open.add(n)}
  while(open.size){let n=-1;for(const m of open)if(n<0||dist[m]<dist[n])n=m;open.delete(n);
    for(const m of adj[n]){const d=dist[n]+len(m,...P[n]);if(d<dist[m]){dist[m]=d;prev[m]=n;open.add(m)}}}
  let n=dist[t.i]+len(t.i,t.x,t.z)<dist[t.j]+len(t.j,t.x,t.z)?t.i:t.j;const path=[];while(n>=0){path.unshift(P[n]);n=prev[n]}
  return[[from.x,from.z],[s.x,s.z],...path,[t.x,t.z],[to.x,to.z]]}
const goal=()=>G.way||(G.job&&G.job.id!=='gang'?G.job:G.job?G.job:null);
function gpsStep(dt){
  G.gpsT=(G.gpsT||0)-dt;const to=goal();if(!to){G.route=null;return}
  if(G.gpsT<=0||G.gpsTo!==to.x+','+to.z){G.gpsT=.5;G.gpsTo=to.x+','+to.z;G.route=routeTo(focus(),to)}}
const routeLength=r=>r.reduce((d,p,i)=>i?d+Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1]):0,0);
function routeOnGround(){ // arrows painted on the road ahead of you
  if(!G.route)return;let gone=0,next=5;
  for(let i=1;i<G.route.length&&next<100;i++){const a=G.route[i-1],b=G.route[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(!l)continue;const fx=dx/l,fz=dz/l;
    while(next<=gone+l&&next<100){const x=a[0]+fx*(next-gone),z=a[1]+fz*(next-gone),y=ground(x,z)+.22,P=(s,f)=>[x+fz*s+fx*f,y,z-fx*s+fz*f];
      Q([P(-1.1,-.6),P(0,.7),P(0,0),P(-1.1,-1.3)],[.15,.85,1],.85);Q([P(1.1,-.6),P(0,.7),P(0,0),P(1.1,-1.3)],[.15,.85,1],.85);next+=7}
    gone+=l}}
function paintMap(g,x,y,w,h,cx,cz,k){ // north is up
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#1c2338';g.fillRect(x,y,w,h);
  const P=(a,b)=>[x+w/2-(a-cx)*k,y+h/2-(b-cz)*k],line=(a,b)=>{g.moveTo(...P(...a));g.lineTo(...P(...b))};
  for(const L of LANDS){const p=P(L.x+L.half,L.z+L.half);g.fillStyle='#2f6a44';g.fillRect(p[0],p[1],L.half*2*k,L.half*2*k);g.fillStyle='#ffffff55';
    for(const q of L.walls){const a=P(q[2],q[3]);g.fillRect(a[0],a[1],(q[2]-q[0])*k,(q[3]-q[1])*k)}}
  g.strokeStyle='#8a90b0';g.lineWidth=Math.max(1,RW*1.6*k);g.beginPath();for(const [i,j] of GRAPH.edges)line(GRAPH.nodes[i],GRAPH.nodes[j]);g.stroke();
  if(G.route){g.strokeStyle='#27d8ff';g.lineWidth=Math.max(2,6*k);g.lineJoin='round';g.beginPath();G.route.forEach((p,i)=>{const q=P(...p);i?g.lineTo(...q):g.moveTo(...q)});g.stroke()}
  const dot=(p,col,r)=>{g.fillStyle=col;g.beginPath();g.arc(...P(p.x,p.z),r,0,7);g.fill()};
  for(const p of PLACES)dot(p,p.col,Math.max(2,5*k));const to=goal();if(to)dot(to,'#fff',4);dot(focus(),'#ff3040',4);g.restore()}
function placeName(f){
  const p=PLACES.find(p=>Math.hypot(p.x-f.x,p.z-f.z)<45);if(p)return 'جنب '+p.name;
  if(f.z<-1680)return 'دبي';if(f.z<-EDGE)return 'طريق دبي';if(f.x>520)return 'الجامع';if(f.x>EDGE)return 'طريق الجامع';if(f.z>700)return 'البلدة';if(f.x<-810)return 'القرية';if(f.x<-EDGE)return 'طريق القرية';if(f.z>EDGE)return 'طريق البلدة';return 'المدينة'}
function mapApp(box,big){
  tag(box,'h4','','📍 '+placeName(focus())+(G.route?' — باقي '+Math.round(routeLength(G.route))+' م':''));
  const c=tag(box,'canvas','map');c.width=480;c.height=big?330:420;const f=focus(),k=c.width/520;let cx=f.x,cz=f.z,whole=false,z=k;
  const draw=()=>paintMap(c.getContext('2d'),0,0,c.width,c.height,cx,cz,z);draw();
  c.onclick=e=>{const r=c.getBoundingClientRect(),a=(e.clientX-r.left)*c.width/r.width,b=(e.clientY-r.top)*c.height/r.height;
    G.way={x:cx-(a-c.width/2)/z,z:cz-(b-c.height/2)/z};G.gpsT=0;gpsStep(0);say('المسار جاهز — اتبع السهم الأزرق',1.6);draw()};
  tag(box,'button','pick','🗺 كل الخريطة / قريب',()=>{whole=!whole;z=whole?c.height/3250:k;cx=whole?WEST:f.x;cz=whole?NORTH:f.z;draw()});
  const to=tag(box,'div','places');for(const p of [...EXTRA,...PLACES])
    tag(to,'button','',p.icon+' '+p.name,()=>{G.way={x:p.x,z:p.open||!p.id?p.z:p.z0-4};G.gpsT=0;gpsStep(0);say('المسار لـ '+p.name+' جاهز',1.6);draw()})}
// ---- the screen in the car ----
function carScreen(app='map'){
  release();const box=R('phone');box.hidden=false;R('racepanel').hidden=true;box.textContent='';box.className='';
  const d=tag(box,'div','dash'),nav=tag(d,'div','tabs'),scr=tag(d,'div','scr');
  for(const [id,name] of [['map','🗺 الخريطة'],['music','🎵 الموسيقى'],['quran','📖 القرآن']])tag(nav,'button',id===app?'sel':'',name,()=>carScreen(id));
  tag(nav,'button','','✖ اقفل',()=>box.hidden=true);
  if(app==='map')mapApp(scr,true);else if(app==='music')musicApp(scr);else quranApp(scr)}
// ---- the phone's camera ----
function cameraApp(){
  release();const box=R('phone');box.hidden=false;box.textContent='';box.className='cam';G.camera={selfie:false};
  let last_=null;box.onpointerdown=e=>last_=e.clientX;box.onpointermove=e=>{if(last_===null||!e.buttons)return;G.yaw-=(e.clientX-last_)*.008;last_=e.clientX};
  const bar=tag(box,'div','shutter');tag(bar,'button','','🔄',()=>{G.camera.selfie=!G.camera.selfie});tag(bar,'button','go','⬤',()=>{G.camera.snap=true});tag(bar,'button','','✖',()=>phone())}
function cameraView(){
  const c=G.camera,f=G.foot?G.man:G.me,y=floorAt(f.x,f.z)+(G.foot?0:.2),h=c.selfie?(G.foot?G.man.h:G.me.h):G.yaw,s=Math.sin(h),k=Math.cos(h);
  if(c.selfie)view([f.x+s*(G.foot?1.5:5),y+1.75,f.z+k*(G.foot?1.5:5)],[f.x,y+1.45,f.z],1);
  else view([f.x+s*(G.foot?.35:2.6),y+1.65,f.z+k*(G.foot?.35:2.6)],[f.x+s*10,y+1.5,f.z+k*10],1);
  scene(h,false);ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  if(c.snap){c.snap=false;const p=document.createElement('canvas'),w=myPhone().shot;p.width=w;p.height=Math.round(w*cv.height/cv.width);const g=p.getContext('2d');
    g.fillStyle=skyState().sky;g.fillRect(0,0,p.width,p.height);g.drawImage(cv,0,0,p.width,p.height);
    prof.photos=[p.toDataURL('image/jpeg',.8),...(prof.photos||[])].slice(0,6);keep();play('tick',.9,1.6);say('اتحفظت في الصور 📸',1.2)}}
// ---- the phone itself ----
function phone(app='home'){
  if(!G)return;G.camera=null;
  if(G.foot&&!G.holding){release();G.holding={t:0,app};return} // first it comes out of your pocket
  showPhone(app)}
function showPhone(app){
  if(app==='camera'){cameraApp();return}
  release();const box=R('phone');box.hidden=false;R('racepanel').hidden=true;box.textContent='';box.className='';box.onpointerdown=box.onpointermove=null;
  const h=hourNow(),time=String(h|0).padStart(2,'0')+':'+String((h%1*60)|0).padStart(2,'0'),brand=myPhone();
  const ph=tag(box,'div','ph');ph.style.background=brand.body;const bar=tag(ph,'div','bar');tag(bar,'span','',time);tag(bar,'i');tag(bar,'span','',(prof.ears?'🎧 ':'')+brand.name+' 🔋');
  const scr=tag(ph,'div','scr'),nav=tag(ph,'div','nav'),shut=()=>box.hidden=true;
  tag(nav,'button','','‹',()=>app==='home'?shut():showPhone('home'));tag(nav,'button','','●',shut);
  scr.style.backgroundImage=app==='home'?'url('+currentWall()+')':'';
  const call=(who,reply,fn)=>{scr.textContent='';tag(scr,'div','face','📞');tag(scr,'h4','',who);const st=tag(scr,'p','','جاري الاتصال...');play('tick',.6);
    setTimeout(()=>{if(box.hidden||!G||!st.isConnected)return;st.textContent=reply;play('coin',.4,.7);setTimeout(()=>{if(box.hidden||!G||!st.isConnected)return;shut();fn&&fn()},1500)},1300)};
  if(app==='home'){const g=tag(scr,'div','apps');
    for(const [id,icon,name,col] of [['calls','📞','الاتصال','#2fbf5f'],['msgs','💬','الرسائل','#2a9df4'],['camera','📷','الكاميرا','#444a58'],['photos','🖼️','الصور','#d0508a'],['quran','📖','القرآن','#14804a'],['music','🎵','الموسيقى','#e06a20'],
      ['map','🗺️','الخريطة','#f2a020'],['walls','🎨','الخلفيات','#7a4ad0'],['bank','🏦','البنك','#1a7a6a'],['jobs','💼','الشغل','#8a5ad0'],['race','🏁','الحلبة','#d03050'],['set','⚙️','الإعدادات','#6a7080']]){
      const b=tag(g,'button','app',null,()=>{if(id==='camera')cameraApp();else if(id==='set'){shut();panel(true)}else showPhone(id)});tag(b,'b','',icon).style.background=col;tag(b,'span','',name)}}
  else if(app==='calls'){tag(scr,'h4','','جهات الاتصال');
    if(link)rowIn(scr,'🧑',friend||'صاحبك','كلّمه بالمايك',()=>{shut();startTalk()});
    rowIn(scr,'🔧','الميكانيكي','يجيب ليك عربيتك — مجاناً',()=>call('الميكانيكي','حاضر، جايبها ليك',bring));
    rowIn(scr,'🚕','تاكسي','يوديك للعلامة في الخريطة — $40',()=>call('تاكسي',!G.way?'حدد المكان في الخريطة أول':!G.foot?'إنت راكب!':G.stars?'ما بشيل مطلوبين':'ماشين',()=>{if(G.way&&G.foot&&!G.stars)buy(40,()=>{G.man.x=G.way.x;G.man.z=G.way.z;collide(G.man,.45);G.way=null},'تاكسي')}));
    rowIn(scr,'🚑','الإسعاف','علاج في مكانك — $150',()=>call('الإسعاف','في الطريق',()=>buy(150,()=>G.man.hp=100,'إسعاف')));
    rowIn(scr,'🍔','مطعم الكسرة','توصيل وجبة — $60',()=>call('مطعم الكسرة','طلبك جاي',()=>buy(60,()=>G.man.hp=Math.min(100,G.man.hp+60),'طلب أكل')))}
  else if(app==='msgs'){tag(scr,'h4','','الرسائل');
    rowIn(scr,'📦','مكتب التوصيل','عندنا طلب، تعال خده بالموتر',()=>{shut();mark('delivery')});
    rowIn(scr,'🚕','موقف التاكسي','في زباين منتظرين، جيب عربيتك',()=>{shut();mark('taxi')});
    rowIn(scr,'💀','رقم مجهول','العصابة قاعدة في الحديقة... لو قدرها',()=>{shut();mark('gang')});
    rowIn(scr,'🏁','منظم السباقات','الحلبة فاتحة، تعال ورينا',()=>{shut();mark('stadium')})}
  else if(app==='photos'){tag(scr,'h4','','الصور');if(!prof.photos?.length)tag(scr,'p','','مافي صور — صوّر بالكاميرا');
    (prof.photos||[]).forEach((src,i)=>{const im=tag(scr,'img','photo');im.src=src;const c=tag(scr,'div','ctrl');
      tag(c,'button','','خلفية',()=>{prof.wall=src;keep();showPhone('home')});tag(c,'button','','امسح',()=>{prof.photos.splice(i,1);keep();showPhone('photos')})})}
  else if(app==='walls'){tag(scr,'h4','','الخلفيات');const g=tag(scr,'div','walls');
    for(const id of prof.phones||['nile'])for(const n of [1,2]){const im=tag(g,'img','');im.src=wallpaper(id+n);im.onclick=()=>{prof.wall=id+n;keep();showPhone('home')}}
    tag(scr,'button','pick','📁 خلفية من صوري',()=>pickFile('image/*',f=>{const im=new Image(),url=URL.createObjectURL(f);
      im.onload=()=>{const c=document.createElement('canvas'),k=Math.min(1,520/Math.max(im.width,im.height));c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
        prof.wall=c.toDataURL('image/jpeg',.8);keep();URL.revokeObjectURL(url);if(G)showPhone('home')};im.src=url}))}
  else if(app==='quran')quranApp(scr);
  else if(app==='music')musicApp(scr);
  else if(app==='map')mapApp(scr);
  else if(app==='bank'){tag(scr,'h4','','الرصيد');tag(scr,'div','money','$'+prof.coins);for(const [a,label] of prof.log||[])rowIn(scr,a>0?'⬆️':'⬇️',label,(a>0?'+':'')+a)}
  else if(app==='jobs'){tag(scr,'h4','','الشغل');
    rowIn(scr,'💼',G.job?'في مهمة شغالة':'مافي مهمة هسي',G.job?'المس عشان تلغيها':'شوف الرسائل',()=>{if(G.job){G.job=null;G.gang=[];say('لغيت المهمة',1.2)}showPhone('jobs')});
    rowIn(scr,'📊','المهمات المنجزة',String(prof.jobs));rowIn(scr,'🏆','سباقات كسبتها',String(prof.wins))}
  else if(app==='race'){tag(scr,'h4','','حلبة السباق');rowIn(scr,'🏁','امشي هناك','المسار حيظهر ليك',()=>{shut();mark('stadium')});rowIn(scr,'🎟️','ابدأ سباق هسي','٣ لفات — 🚗 بعربيتك',()=>{shut();invite('circuit')})}
}
function phoneStep(dt){
  const h=G.holding;if(!h)return;h.t+=dt;
  if(!h.open&&h.t>.75){h.open=true;showPhone(h.app)}
  else if(h.open&&R('phone').hidden){G.holding=null;G.camera=null}}
// ---- the in-game menu ----
function panel(show){
  R('phone').hidden=true;R('racepanel').hidden=!show;release();if(G)G.camera=null;if(!show)return;
  const box=R('racemodes');box.textContent='';
  const add=(label,cls,fn)=>{const b=document.createElement('button');b.textContent=label;if(cls)b.className=cls;b.onclick=fn;box.appendChild(b)};
  add('▶ متابعة','green',()=>panel(false));
  if(G.mode!=='free')add('🏙️ ارجع المدينة','gold',()=>go('free'));
  else add('📱 الموبايل','gold',()=>{panel(false);phone()});
  
  add('🔧 الجراج','gold',garage);
  for(const [title,list,key] of SETTINGS()){const vals=Object.keys(list);
    add(title+': '+list[prof[key]],'',()=>{choose(key,vals[(vals.indexOf(String(prof[key]))+1)%vals.length]);panel(true)})}
  add('🚪 خروج من اللعبة','red',leave);
}
function setSky(){R('race').style.background=(screen==='garage'?SKIES.sunset:skyState()).css}
// ---- the garage ----
let shown='velocity',tab='cars';
const TABS={cars:'🚗 العربيات',paint:'🎨 الطلاء',style:'✨ الشكل',perf:'🔧 الأداء',set:'⚙️ الإعدادات'};
function garage(){
  if(G&&G.mode==='free')home={x:G.me.x,z:G.me.z,h:G.me.h};
  screen='garage';G=null;quiet();release();spinning=true;shown=prof.car;setSky();
  ctx.clearRect(0,0,hud.width,hud.height);
  R('racegarage').hidden=false;R('raceend').hidden=true;R('racepanel').hidden=true;R('phone').hidden=true;items();
}
function items(){
  const k=shown,own=prof.own.includes(k),l=look(k);
  R('gcoins').textContent='🪙 '+prof.coins;R('gname').textContent=CARS[k].name;
  const tabs=R('gtabs');tabs.textContent='';
  for(const t in TABS){const b=document.createElement('button');b.textContent=TABS[t];b.className=t===tab?'sel':'';b.onclick=()=>{tab=t;items()};tabs.appendChild(b)}
  const box=R('gitems');box.textContent='';
  const el=(tag,props,into=box)=>{const e=Object.assign(document.createElement(tag),props);into.appendChild(e);return e};
  const row=title=>{el('h3',{textContent:title});return el('div',{className:'chips'})};
  const change=o=>{setLook(k,o);play('shift',.5,1.3);items()};
  const swatches=(title,list,key)=>{const r=row(title);
    for(const c of list){const b=el('button',{className:'sw'+(l[key]===c?' sel':''),textContent:c?'':'✕'},r);b.style.background=c||'#444';b.onclick=()=>change({[key]:c})}
    const any=el('input',{type:'color',value:l[key]||'#ffffff',className:'any'},r);any.onchange=()=>change({[key]:any.value})};
  const slider=(title,key,min,max,step)=>{el('h3',{textContent:title});const s=el('input',{type:'range',min,max,step,value:l[key]});s.oninput=()=>setLook(k,{[key]:+s.value})};
  const go_=R('gdrive');
  go_.textContent=own?(link?'🏙️ ادخلوا المدينة':'🏙️ اطلع المدينة'):'🔓 اشتري بـ '+CARS[k].price+' 🪙';go_.disabled=!own&&prof.coins<CARS[k].price;
  go_.onclick=()=>{if(!own){prof.coins-=CARS[k].price;prof.own.push(k);prof.car=k;keep();beep([523,784,1047]);net({k:'look',look:myLook(),ack:1});items();return}prof.car=k;keep();net({k:'look',look:myLook(),ack:1});begin('free');setSky()};
  if(tab==='cars')for(const id of KEYS){const c=CARS[id],has=prof.own.includes(id),b=el('button',{className:'carbtn'+(id===k?' sel':'')});
    el('b',{textContent:c.name},b);el('small',{textContent:(has?'':'🔒 '+c.price+' 🪙 • ')+'أقصى '+c.top+' كم/س • 0-100 في '+c.t100+' ث'},b);
    b.onclick=()=>{shown=id;if(prof.own.includes(id)){prof.car=id;keep();net({k:'look',look:myLook(),ack:1})}items()}}
  else if(tab==='set'){for(const [title,list,key] of SETTINGS()){const r=row(title);
      for(const v2 in list){const b=el('button',{textContent:list[v2],className:'chip'+(String(prof[key])===v2?' sel':'')},r);b.onclick=()=>{choose(key,v2);items()}}}}
  else if(!own)el('p',{textContent:'اشتري العربية الأول عشان تعدلها'});
  else if(tab==='paint'){swatches('لون العربية',PAINTS,'paint');swatches('لون الجنط',RIMS,'rim');
    const r=row('تظليل القزاز');for(const [c,n] of TINTS){const b=el('button',{textContent:n,className:'chip'+(l.tint===c?' sel':'')},r);b.onclick=()=>change({tint:c})}
    swatches('نيون تحت العربية',NEONS,'neon')}
  else if(tab==='style'){
    const r=row('الجناح الخلفي');for(const [val,n] of [[0,'الأصلي'],[1,'جناح كبير']]){const b=el('button',{textContent:n,className:'chip'+(l.spoiler===val?' sel':'')},r);b.onclick=()=>change({spoiler:val})}
    const pickOne=(title,key,names)=>{const r2=row(title);names.forEach((n,val)=>{const b=el('button',{textContent:n,className:'chip'+(l[key]===val?' sel':'')},r2);b.onclick=()=>{change({[key]:val});if(key==='horn')play(['horn','truck','tune'][val],.9)}})};
    pickOne('الاستيكر','stripe',['بدون','خطين','خط عريض','خط جانبي','سقف بلونين']);
    swatches('لون الاستيكر',['#f2f4f8','#15161c','#c80f1e','#ffd400','#35f4ff','#ff2fd0'],'stripeColor');
    pickOne('الصدام الأمامي','splitter',['الأصلي','سبليتر رياضي']);pickOne('الجوانب','skirts',['الأصلية','رفارف رياضية']);pickOne('غطا الموتور','scoop',['الأصلي','فتحة هوا']);
    swatches('لون الأنوار',['#eaffff','#fff3d0','#35f4ff','#7dff3a','#ff2fd0','#ffd400'],'lights');
    swatches('لون دخان الكفرات',['#ece6f2','#ff5a5a','#35c8ff','#7dff3a','#ff2fd0','#3a3a44'],'smoke');
    swatches('لون نار النيترو',['#4dccff','#ff2fd0','#7dff3a','#ffb21e','#ff3a2a','#b08cff'],'flame');
    pickOne('البوري','horn',['عادي','قندران','نغمة']);
    slider('مقاس الجنوط','size',.85,1.25,.05);slider('ارتفاع العربية (نزّلها أو ارفعها)','height',-.12,.25,.01);slider('ميلان الكفرات (كامبر)','camber',0,.22,.02)}
  else{const p=parts(k);for(const id in PARTS){const [name,base]=PARTS[id],lv=p[id],cost=base*(lv+1);
      const b=el('button',{className:'carbtn',disabled:lv>=5||prof.coins<cost});el('b',{textContent:name+' '+'●'.repeat(lv)+'○'.repeat(5-lv)},b);el('small',{textContent:lv>=5?'أقصى حد':cost+' 🪙'},b);
      b.onclick=()=>{prof.coins-=cost;prof.parts[k]={...p,[id]:lv+1};keep();play('coin',.7);items()}}}
}

function resize(){
  W=R('race').clientWidth;H=R('race').clientHeight;dpr=Math.min(1.6,window.devicePixelRatio||1);
  for(const c of [cv,hud]){c.width=W*dpr;c.height=H*dpr;c.style.width=W+'px';c.style.height=H+'px'}
}
window.addEventListener('resize',()=>{if(on)resize()});
function frame(t){
  if(!on)return;raf=requestAnimationFrame(frame);
  const dt=Math.min(.05,(t-last)/1000||.016);last=t;
  if(document.hidden){quiet();return}
  if(screen==='garage')drawGarage(dt);
  else if(G){if(R('racepanel').hidden||link)update(dt);else quiet();draw(dt)}
}
function open(){
  if(!setup()){R('info').textContent='الموبايل ما بيدعم الرسوم 3D';return false}
  on=true;R('menu').hidden=true;R('game').hidden=true;R('race').hidden=false;App.fullscreen?.(true);ac();
  release();useTilt(prof.steer==='tilt');resize();cancelAnimationFrame(raf);last=performance.now();raf=requestAnimationFrame(frame);return true;
}
function close(){
  stopMedia();on=false;useTilt(false);cancelAnimationFrame(raf);quiet();G=null;if(link)clearInterval(link.ping);
  R('race').hidden=true;R('raceend').hidden=true;R('racepanel').hidden=true;R('phone').hidden=true;App.fullscreen?.(false);
}
function leave(){const was=link;close();link=null;if(was)reset();R('menu').hidden=false}
window.raceStart=()=>{link=null;if(open())garage()};
// called by the connection code once two phones are linked: both drop into the city
window.raceLink=host=>{
  if(on&&link)return;
  link={host};G=null;if(!open())return;
  home={x:-35,z:5,h:1.5708};begin('free');setSky();say('مستني صاحبك...',3);
  const hello=()=>net({k:'look',look:myLook()});hello();link.ping=setInterval(()=>{if(link&&!link.look)hello()},1500);
};
window.raceMessage=message;
window.raceEnd=()=>{if(link){close();link=null;R('menu').hidden=false}};
R('raceagain').onclick=()=>{const m=G.mode;R('raceend').hidden=true;invite(m)};
R('raceout').onclick=()=>go('free');
R('gexit').onclick=leave;
const back=window.appBack;window.appBack=()=>{
  if(!on)return back();
  if(screen==='garage')leave();else if(!R('phone').hidden)R('phone').hidden=true;else panel(R('racepanel').hidden);
};
window.raceMenu=()=>{R('raceinfo').textContent='🪙 '+prof.coins+' • انتصارات '+prof.wins};
window.raceState=()=>G;window.raceStep=dt=>{if(G)update(dt)};window.raceDo={act,invite,input,job,visit:visit,city,PLACES,homes,go,garage,panel,at,prof,choose,setGear,steering,enter:enterExit,wanted,visit,phone,map:bigMap};window.raceSounds=SOUNDS;
/*SOCCER*/
})();
