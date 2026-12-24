// Third-person action: run a long street, then face the orc lord who hatches in his hall
(()=>{
const box=$('run'),cv=$('runcv'),hud=$('runhud'),end=$('runend');
const gl=cv.getContext('webgl',{antialias:true}),c=hud.getContext('2d');
let G=null,M=null,raf=0,last=0,W=0,H=0;
let prof=load('run',{level:1,coins:0,army:0,power:0});
const maxHp=()=>150+prof.army*30, damage=()=>20*(1+prof.power*.2), price=k=>40+prof[k]*30;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const rnd=(a,b)=>a+Math.random()*(b-a);
const ARMS={cleaver:{name:'ساطور',power:2.4,time:.6,reach:2.2,arc:.45},blade:{name:'سيف',power:1.4,time:.4,reach:2.6,arc:.25}}; // arc = min cosine
const SKILLS=[{icon:'🌪️',name:'إعصار',cd:8},{icon:'💥',name:'زلزال',cd:12},{icon:'❤️',name:'شفاء',cd:18}];

// ---- the map: a street going toward -z, then a wide hall ----
const STREET=6, GATE=-170, HALL=15, HALL_END=-204, EGG={x:0,z:-192};
// low barriers are jumped, high bars are slid under, crates are walked around
const OBSTACLES=[{t:'low',z:-22},{t:'crate',x:-3.5,z:-36},{t:'high',z:-50},{t:'crate',x:3.8,z:-64},{t:'low',z:-78},{t:'crate',x:0,z:-92},
  {t:'high',z:-106},{t:'low',z:-122},{t:'crate',x:-3,z:-136},{t:'crate',x:3,z:-146},{t:'high',z:-158}];
const PILLARS=[[-10,-180],[10,-180],[-10,-196],[10,-196]];

function collide(o,r,prevZ){
  const inHall=o.z<GATE;
  o.x=clamp(o.x,-(inHall?HALL:STREET)+r,(inHall?HALL:STREET)-r);
  o.z=clamp(o.z,HALL_END+r,4);
  // the gate wall
  if(Math.abs(o.x)>3.2&&Math.abs(o.z-GATE)<r+.5)o.z=(prevZ??o.z)>GATE?GATE+r+.5:GATE-r-.5;
  if(G.bossStage&&o.z>GATE-1.4&&prevZ<=GATE-1.4)o.z=GATE-1.4; // the gate shuts behind you
  for(const b of OBSTACLES){
    if(b.t==='crate'){const s=1.1,dx=o.x-b.x,dz=o.z-b.z,px=s+r-Math.abs(dx),pz=s+r-Math.abs(dz);
      if(px>0&&pz>0&&!(o.y>1.9)){if(px<pz)o.x+=dx<0?-px:px;else o.z+=dz<0?-pz:pz}}
    else if(o.hero&&Math.abs(o.z-b.z)<r+.15){ // barriers only stop heroes; orcs smash through
      const passes=b.t==='low'?o.y>.7:o.slide>0;
      if(!passes&&o.blockable)o.z=(prevZ??o.z)>b.z?b.z+r+.15:b.z-r-.15;
    }
  }
  for(const [x,z] of PILLARS){const d=Math.hypot(o.x-x,o.z-z),min=1+r;if(d<min&&d>0){o.x=x+(o.x-x)/d*min;o.z=z+(o.z-z)/d*min}}
}
function walk(o,dx,dz,speed,dt,r){
  const l=Math.hypot(dx,dz);if(l<.01){o.moving=0;return}
  const prev=o.z;o.x+=dx/l*speed*dt;o.z+=dz/l*speed*dt;o.moving=1;o.run+=dt*speed*1.8;collide(o,r,prev);
}
const newOrc=(x,z,kind)=>{const L=prof.level,boss=kind==='boss',hp=boss?900+L*150:42+L*5;
  return{x,z,y:0,hp,max:hp,boss,face:0,run:rnd(0,6),speed:boss?3:3.4+Math.min(L,8)*.12+rnd(0,.8),cool:boss?2:.6,punch:0,hit:0,dead:0,slam:0,slamIn:5}};
function newGame(fromHall){
  const hero=(x,z)=>({x,z,y:0,vy:0,hero:true,blockable:true,hp:maxHp(),max:maxHp(),face:Math.PI,run:0,moving:0,swing:0,spin:0,slam:0,landed:true,arm:'cleaver',slide:0,slideCool:0});
  const z=fromHall?GATE+5:0;
  G={me:hero(0,z),mate:hero(-2,z+1),orcs:[],kills:0,yaw:0,pitch:-.2,time:0,over:false,banner:0,bannerText:'',hurt:0,shake:0,
    stick:null,look:null,firing:false,fx:[],pools:[],shells:[],cool:[0,0,0],bossStage:'',bossTime:0,boss:null,checkpoint:!!fromHall,
    waves:fromHall?[]:[-10,-34,-58,-82,-108,-130,-150],effort:0,bpm:65,beat:0,breath:0,breathIn:true};
  G.mate.arm='blade';
  say(fromHall?'ارجع للقاعة':'اجري لآخر الشارع',2.5);
}
function say(t,s){G.bannerText=t;G.banner=s}
// orcs charge from further down the street when you reach a trigger point
function spawnGroup(at){
  const n=3+Math.min(Math.floor(prof.level/2),3);
  for(let i=0;i<n;i++)G.orcs.push(newOrc(rnd(-STREET+1,STREET-1),Math.max(GATE+2,at-24-i*2.2)));
}
function blood(x,y,z,n){
  for(let i=0;i<n;i++)G.fx.push({x,y,z,vx:rnd(-3,3),vy:rnd(0,4.5),vz:rnd(-3,3),t:rnd(.3,.6),blood:true});
}
function pool(x,z,s){G.pools.push({x,z,s,a:rnd(0,3)});if(G.pools.length>60)G.pools.shift()}
function hurtOrc(o,d,push,dx,dz){
  if(o.dead)return;o.hp-=d;o.hit=.12;
  const big=o.boss;blood(o.x,big?3:1.2,o.z,big?14:9);pool(o.x+rnd(-.5,.5),o.z+rnd(-.5,.5),big?1:.45);
  if(!big&&push){o.punch=0;o.cool=.5;const prev=o.z;o.x+=dx*push;o.z+=dz*push;collide(o,.4,prev)}
  if(o.hp<=0){o.hp=0;o.dead=.001;G.kills++;pool(o.x,o.z,big?3.5:1.2);thump(90,.25,.2)}
}
function hurtHero(h,d){
  if(h.hp<=0||h.slide>0||h.spin>0)return;
  h.hp=Math.max(0,h.hp-d);blood(h.x,1.2+h.y,h.z,8);pool(h.x,h.z,.4);
  if(h===G.me){G.hurt=.45;G.shake=.25;thump(130,.2,.15)}
}
const forward=()=>({x:Math.sin(G.yaw),z:-Math.cos(G.yaw)});
const alive=o=>!o.dead;
const nearest=(from,max)=>G.orcs.filter(o=>alive(o)&&dist(o,from)<max).sort((a,b)=>dist(a,from)-dist(b,from))[0];
function swing(h){
  if(h.swing>0||h.spin>0||h.slam>0)return;
  h.swing=1;h.landed=false;
  const t=nearest(h,ARMS[h.arm].reach+1.5);if(t)h.face=Math.atan2(t.x-h.x,t.z-h.z);
  whoosh(.14,900);
}
// hit every orc in front of (or around) a hero
function strike(h,dmg,reach,arc,push){
  const fx=Math.sin(h.face),fz=Math.cos(h.face);let n=0;
  for(const o of G.orcs){
    if(!alive(o))continue;
    const dx=o.x-h.x,dz=o.z-h.z,d=Math.hypot(dx,dz)||1;
    if(d>reach+(o.boss?1.3:0)||(dx*fx+dz*fz)/d<arc)continue;
    hurtOrc(o,dmg,push,dx/d,dz/d);n++;
  }
  if(n&&h===G.me)G.shake=Math.max(G.shake,.08);
}
function skill(i){
  const me=G.me;if(G.cool[i]>0||me.hp<=0||me.spin>0||me.slam>0)return;
  if(i===0){me.spin=1;me.spinHits=0;me.swing=0;whoosh(.7,600)}
  else if(i===1){me.slam=1;me.landed=false;me.swing=0;me.vy=7;whoosh(.3,300)}
  else{me.hp=Math.min(me.max,me.hp+me.max*.4);if(G.mate.hp>0)G.mate.hp=Math.min(G.mate.max,G.mate.hp+G.mate.max*.4);
    for(let k=0;k<24;k++)G.fx.push({x:me.x+rnd(-.6,.6),y:rnd(0,1),z:me.z+rnd(-.6,.6),vx:0,vy:rnd(1,3),vz:0,t:.8,heal:true});thump(440,.3,.12)}
  G.cool[i]=SKILLS[i].cd;
}
function jump(){const m=G.me;if(m.y>0||m.slide>0||m.slam>0)return;m.vy=8.2;m.y=.01;whoosh(.15,500)}
function slide(){const m=G.me;if(m.y>0||m.slideCool>0)return;m.slide=.65;m.slideCool=1.1;m.swing=0;whoosh(.4,350)}
function swap(){const m=G.me;if(m.swing>0)return;m.arm=m.arm==='cleaver'?'blade':'cleaver';G.mate.arm=m.arm==='cleaver'?'blade':'cleaver';thump(600,.1,.08)}

function heroStep(h,dt){
  if(h.vy||h.y>0){h.y+=h.vy*dt;h.vy-=22*dt;if(h.y<=0){h.y=0;h.vy=0;thump(70,.12,.12)
      if(h.slam>0&&!h.landed){h.landed=true;G.shake=.5;thump(45,.5,.5);
        strike(h,damage()*3.5,6,-1,2.2);G.fx.push({ring:true,x:h.x,z:h.z,t:.45,max:6})}}}
  if(h.slam>0){h.slam-=dt*1.1}
  if(h.spin>0){h.spin-=dt/1.1;h.spinHits-=dt;h.face+=dt*17;if(h.spinHits<=0){h.spinHits=.22;strike(h,damage()*1.1,3.2,-1,.35)}}
  if(h.slide>0){h.slide-=dt;for(const o of G.orcs)if(alive(o)&&!o.boss&&!o.slid&&dist(o,h)<1.2){o.slid=1;hurtOrc(o,damage(),1.2,(o.x-h.x)||.5,0)}
    if(h.slide<=0)for(const o of G.orcs)o.slid=0}
  h.slideCool-=dt;
  if(h.swing>0){h.swing-=dt/ARMS[h.arm].time;
    if(!h.landed&&h.swing<=.5){h.landed=true;const w=ARMS[h.arm];strike(h,damage()*w.power*(h===G.me?1:.6),w.reach,w.arc,.5)}}
}
function update(dt){
  const me=G.me,mate=G.mate;G.time+=dt;
  G.banner-=dt;G.hurt-=dt;G.shake-=dt;G.cool=G.cool.map(v=>Math.max(0,v-dt));
  for(const p of G.fx){p.t-=dt;if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(!p.heal){p.vy-=13*dt;if(p.y<0){p.y=0;p.vx=p.vz=p.vy=0}}}}
  G.fx=G.fx.filter(p=>p.t>0);
  for(const s of G.shells){s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.r+=dt*s.spin;s.vy-=14*dt;if(s.y<.1){s.y=.1;s.vx=s.vz=s.vy=s.spin=0}}
  const cinematic=G.bossStage==='egg'||G.bossStage==='hatch';
  if(G.waves.length&&me.z<G.waves[0])spawnGroup(G.waves.shift());
  // player
  const f=forward(),s=G.stick;me.moving=0;
  let mx=0,mz=0;if(s){const fw=-s.dy,sd=s.dx;mx=f.x*fw-f.z*sd;mz=f.z*fw+f.x*sd}
  if(!cinematic){
    if(me.slide>0)walk(me,Math.sin(me.face),Math.cos(me.face),10.5,dt,.45);
    else if(s)walk(me,mx,mz,6.2*Math.min(1,Math.hypot(s.dx,s.dy))*(me.swing>0?.6:1),dt,.45);
    else if(me.y>0){const prev=me.z;collide(me,.45,prev)}
    if(me.swing<=0&&me.spin<=0&&me.slide<=0)me.face=s?Math.atan2(mx,mz):Math.atan2(f.x,f.z);
    if(G.firing!==false)swing(me);
    heroStep(me,dt);
  }
  // teammate: fights what comes close, otherwise runs beside you
  if(mate.hp>0&&!cinematic){
    mate.moving=0;const prevZ=mate.z;mate.blockable=false; // he hops over barriers on his own
    const t=nearest(mate,10);
    if(t&&dist(t,me)<11){
      if(mate.swing<=0)mate.face=Math.atan2(t.x-mate.x,t.z-mate.z);
      if(dist(t,mate)>(t.boss?3:1.7))walk(mate,t.x-mate.x,t.z-mate.z,4.6,dt,.45);
      else if(mate.swing<=0&&Math.random()<dt*2.5)swing(mate);
    }else{
      const spot={x:me.x+f.z*1.8+f.x*.6,z:me.z-f.x*1.8+f.z*.6};
      if(dist(mate,spot)>.8){walk(mate,spot.x-mate.x,spot.z-mate.z,Math.min(7,dist(mate,spot)*3),dt,.45);mate.face=Math.atan2(spot.x-mate.x,spot.z-mate.z)}
      else mate.face=me.face;
    }
    if(dist(mate,me)>16){mate.x=me.x-1.5;mate.z=me.z+1.5}
    heroStep(mate,dt);
  }
  for(const o of G.orcs){
    o.hit-=dt;
    if(o.dead){o.dead+=dt;continue}
    if(cinematic)continue;
    const t=mate.hp>0&&dist(o,mate)<dist(o,me)?mate:me,d=dist(o,t),reach=o.boss?3:1.25;
    if(!o.boss&&d>45)continue;
    o.cool-=dt;o.moving=0;
    if(o.slam>0){ // the lord raises both arms, then the ground erupts: jump or get out
      o.slam-=dt;if(o.slam<=0){o.slam=0;o.slamIn=rnd(5,8);G.shake=.6;thump(40,.7,.6);G.fx.push({ring:true,x:o.x,z:o.z,t:.45,max:6.5});
        for(const h of [me,mate])if(dist(h,o)<6.5&&h.y<.6)hurtHero(h,30+prof.level*2)}
      continue;
    }
    if(o.boss){o.slamIn-=dt;if(o.slamIn<=0&&o.punch<=0&&d<9){o.slam=1.4;roar();continue}
      if(!o.called&&o.hp<o.max/2){o.called=true;roar();say('اللورد بينادي جنوده!',2);for(const x of [-9,0,9])G.orcs.push(newOrc(x,HALL_END+2));break}}
    o.face=Math.atan2(t.x-o.x,t.z-o.z);
    if(o.punch>0){o.punch-=dt*(o.boss?1.25:1.8);
      if(o.punch<=.45&&!o.landed){o.landed=true;if(d<reach+.6&&t.y<(o.boss?1.6:.9))hurtHero(t,(o.boss?20:6)+prof.level*.6)}}
    else if(d<reach&&o.cool<=0){o.punch=1;o.landed=false;o.cool=o.boss?1.5:1.1}
    else if(d>=reach*.9){
      const dx=t.x-o.x,dz=t.z-o.z,r=o.boss?1.3:.4,bx=o.x,bz=o.z;
      if(o.detour>0){o.detour-=dt;walk(o,dx*.3-dz*o.side,dz*.3+dx*o.side,o.speed,dt,r)}
      else{walk(o,dx,dz,o.speed,dt,r);
        if(Math.hypot(o.x-bx,o.z-bz)<o.speed*dt*.6){o.detour=.4+Math.random()*.6;o.side=Math.random()<.5?-1:1}}
    }
  }
  for(let i=0;i<G.orcs.length;i++)for(let j=i+1;j<G.orcs.length;j++){const a=G.orcs[i],b=G.orcs[j];if(a.dead||b.dead)continue;
    const d=dist(a,b),min=a.boss||b.boss?2:.85;if(d>0&&d<min){const k=(min-d)/d/2,x=(a.x-b.x)*k,z=(a.z-b.z)*k;if(!a.boss){a.x+=x;a.z+=z}if(!b.boss){b.x-=x;b.z-=z}}}
  G.orcs=G.orcs.filter(o=>o.dead<(o.boss?3:2.2));
  bossStory(dt);
  body(dt);
  if(me.hp<=0)return finish(false);
}
function bossStory(dt){
  const me=G.me;
  if(!G.bossStage){
    if(me.z<GATE-4){G.bossStage='egg';G.bossTime=0;G.waves=[];G.orcs=[];me.hp=Math.min(me.max,me.hp+me.max*.5);
      G.mate.x=me.x-2;G.mate.z=me.z;if(G.mate.hp<=0)G.mate.hp=G.mate.max;G.mate.swing=0;me.swing=me.spin=me.slam=me.slide=0;me.y=me.vy=0;G.stick=null;G.firing=false;
      me.face=G.mate.face=Math.PI;G.yaw=Math.atan2(EGG.x-me.x,-(EGG.z-me.z));say('البيضة بتتحرك...',3)}
    return;
  }
  G.bossTime+=dt;
  if(G.bossStage==='egg'){
    if(Math.floor(G.bossTime*2)!==Math.floor((G.bossTime-dt)*2))thump(60,.3,.1+G.bossTime*.12);
    if(G.bossTime>3){G.bossStage='hatch';G.bossTime=0;G.shake=.8;roar();say('أورك الحديد خرج!',3);
      for(let i=0;i<28;i++){const a=rnd(0,6.28),h=rnd(.3,3.6);G.shells.push({x:EGG.x+Math.sin(a)*1.3,y:h,z:EGG.z+Math.cos(a)*1.3,vx:Math.sin(a)*rnd(3,8),vy:rnd(1,8),vz:Math.cos(a)*rnd(3,8),r:a,spin:rnd(-9,9),s:rnd(.3,.8)})}
      G.boss=newOrc(EGG.x,EGG.z,'boss');G.orcs.push(G.boss)}
  }else if(G.bossStage==='hatch'){
    if(G.bossTime>2.2){G.bossStage='fight';say('اقفز لما يرفع إيديه!',3)}
  }else if(G.boss&&G.boss.dead>2.4)finish(true);
}
// heart and breathing follow effort, danger and the boss
function body(dt){
  const me=G.me,boss=G.bossStage&&G.boss&&!G.boss.dead;
  const work=(me.moving?.35:0)+(me.swing>0||me.spin>0||me.slide>0||me.y>0?.45:0)+(nearest(me,4)?.2:0)+(boss?.45:G.bossStage==='egg'?.5:0)+(1-me.hp/me.max)*.5;
  G.effort+=(clamp(work,0,1.4)-G.effort)*Math.min(1,dt*.6);
  G.bpm=65+G.effort*85+(boss?15:0);
  G.beat-=dt;if(G.beat<=0){G.beat=60/G.bpm;const v=.06+G.effort*.2+(boss?.12:0);thump(55,.11,v);thump(48,.1,v*.7,.16)}
  G.breath-=dt;if(G.breath<=0){const len=clamp(1.7-G.effort*.95,.45,1.7);G.breath=len;G.breathIn=!G.breathIn;
    noise(len*.75,G.breathIn?1100:650,.015+G.effort*.07+(boss?.07:0))}
}
function finish(win){
  G.over=true;G.stick=G.look=null;G.firing=false;
  const gain=G.kills*3+(win?50+prof.level*15:0),hall=!win&&!!G.bossStage;prof.coins+=gain;if(win)prof.level++;save('run',prof);
  beep(win?[523,659,784,1047]:[300,220,160]);
  $('runtitle').textContent=win?'🏆 هزمت اللورد!':'💥 وقعت';
  $('runtext').textContent='قتلت '+G.kills+' • أخدت '+gain+' عملة';
  $('rungo').textContent=win?'المرحلة '+prof.level+' ◀':hall?'ارجع للزعيم':'حاول تاني';
  G.retryHall=hall;shop();end.hidden=false;
}
function shop(){
  $('coins').textContent='🪙 '+prof.coins;
  $('buyarmy').textContent='❤️ صحة '+maxHp()+' — '+price('army')+' 🪙';
  $('buypower').textContent='⚡ قوة السلاح '+(prof.power+1)+' — '+price('power')+' 🪙';
  $('buyarmy').disabled=prof.coins<price('army');$('buypower').disabled=prof.coins<price('power');
}
function buy(k){if(prof.coins<price(k))return;prof.coins-=price(k);prof[k]++;save('run',prof);shop()}

// ---- sound (made in code) ----
function ac(){try{audio=audio||new AudioContext();if(audio.state==='suspended')audio.resume();return audio}catch(e){return null}}
function tone(type,from,to,len,vol,delay=0){const a=ac();if(!a)return;try{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
  o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len)}catch(e){}}
function thump(f,len,vol,delay){tone('sine',f*1.6,f*.6,len,vol,delay)}
let hiss;
function noise(len,freq,vol){const a=ac();if(!a)return;try{
  if(!hiss){hiss=a.createBuffer(1,a.sampleRate*2,a.sampleRate);const d=hiss.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),t=a.currentTime;s.buffer=hiss;f.type='bandpass';f.frequency.value=freq;f.Q.value=1.2;
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+len*.4);g.gain.linearRampToValueAtTime(.001,t+len);
  s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);s.stop(t+len)}catch(e){}}
const whoosh=(len,freq)=>noise(len,freq,.12);
function roar(){tone('sawtooth',150,45,1.1,.22);noise(1,240,.3)}

// ---- 3D ----
const VS=`attribute vec3 p,n,col,rig;uniform mat4 vp,model,bones[9];uniform vec3 eye,tint;uniform float wound;varying vec3 vc;varying float fog;
void main(){mat4 k=bones[int(rig.x+.5)]*(1.-rig.z)+bones[int(rig.y+.5)]*rig.z;
vec4 w=model*(k*vec4(p,1.));vec3 nn=normalize(mat3(model)*(mat3(k)*n));if(dot(nn,eye-w.xyz)<0.)nn=-nn;
vec3 base=col*tint;
if(wound>0.){float h=fract(sin(dot(floor(p*9.),vec3(12.9898,78.233,37.719)))*43758.5453);if(h<wound*.32)base=mix(base,vec3(.5,.02,.03),.85);}
vc=base*(.45+.7*max(dot(nn,normalize(vec3(-.35,.8,.45))),0.));fog=clamp((length(eye-w.xyz)-24.)/34.,0.,1.);gl_Position=vp*w;}`;
const FS=`precision mediump float;uniform float alpha;uniform vec3 sky;varying vec3 vc;varying float fog;
void main(){gl_FragColor=vec4(mix(vc,sky,fog),alpha);}`;
let U,A,vp;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function mesh(tris){ // [a,b,c,color,rig?] with rig = [boneA,boneB,weightB] for each corner
  const d=new Float32Array(tris.length*36);let i=0;
  for(const [a,b,e,col,rig] of tris){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[e[0]-a[0],e[1]-a[1],e[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
    [a,b,e].forEach((q,k)=>{d.set(q,i);d.set([n[0]/l,n[1]/l,n[2]/l],i+3);d.set(col,i+6);d.set(rig?rig[k]:[0,0,0],i+9);i+=12})}
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STATIC_DRAW);return{buf,n:tris.length*3};
}
function cubeTris(color){const col=hex(color),p=i=>[(i&1?.5:-.5),(i&2?.5:-.5),(i&4?.5:-.5)];
  return[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]].flatMap(([a,b,e,f])=>[[p(a),p(b),p(e),col],[p(a),p(e),p(f),col]])}
const cube=color=>mesh(cubeTris(color));
function ball(color,nu=14,nv=10){const col=hex(color),t=[],p=(i,j)=>{const u=i/nu*6.283,v=j/nv*3.1416;return[.5*Math.sin(v)*Math.cos(u),.5*Math.cos(v),.5*Math.sin(v)*Math.sin(u)]};
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)t.push([p(i,j),p(i+1,j),p(i+1,j+1),col],[p(i,j),p(i+1,j+1),p(i,j+1),col]);return mesh(t)}
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
// The models have no skeleton: each point is tied to a bone by where it sits.
// bones: 0 body, 1-2 left thigh/shin, 3-4 right thigh/shin, 5-6 left arm/forearm, 7-8 right arm/forearm
function rigOf(x,y,z,orc){
  const left=x>0,ax=Math.abs(x),sx=orc?.33:.25,ex=orc?.6:.52;
  const dx=ex-sx,dy=-.64,t=clamp(((ax-sx)*dx+(y-1.42)*dy)/(dx*dx+dy*dy),0,1.15),off=Math.hypot(ax-sx-dx*t,y-1.42-dy*t);
  if(ax>(orc?.29:.21)&&off<(orc?.27:.15)&&(orc||z>-.14)&&y<1.52){
    const up=left?5:7;return t<.45?[0,up,smooth(0,.2,t)]:[up,up+1,smooth(.4,.56,t)]}
  if(y<.98&&ax<(orc?.5:.34)&&(orc||z>-.15)){
    const th=left?1:3;return y>.78?[0,th,smooth(.98,.76,y)*smooth(0,.08,ax)]:[th,th+1,smooth(.56,.4,y)]}
  return[0,0,0];
}
const bytes=b64=>{const raw=atob(b64),u=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u[i]=raw.charCodeAt(i);return new Int16Array(u.buffer)};
function model(b64,palette,lift,skin){
  const s=bytes(b64),cols=palette.map(hex),tris=[];
  for(let i=0;i<s.length;i+=12){const v=k=>[s[i+k*4]/10000,s[i+k*4+1]/10000+lift,s[i+k*4+2]/10000],t=[v(0),v(1),v(2)];
    tris.push([...t,cols[s[i+3]],skin?t.map(q=>rigOf(q[0],q[1],q[2],skin==='orc')):null])}
  return mesh(tris);
}
function setup(){
  const pr=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(pr,s)}
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
  U={};for(const n of ['vp','model','bones[0]','eye','tint','alpha','wound','sky'])U[n]=gl.getUniformLocation(pr,n);
  A=[['p',0],['n',12],['col',24],['rig',36]].map(([n,off])=>{const a=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(a);return[a,off]});
  const W_=window.WEAPONS||window.ARMS;
  M={road:cube('#4b4f58'),walk:cube('#8b8680'),line:cube('#e8d27a'),house:[cube('#9a5a4a'),cube('#5d6f8f'),cube('#8b7a55'),cube('#6a5a7e'),cube('#4f7a6c')],
    roof:cube('#2d2a33'),win:cube('#ffd98a'),dark:cube('#232630'),pole:cube('#31343c'),lamp:cube('#fff2b0'),crate:cube('#b5813f'),band:cube('#7a5326'),
    bar:cube('#d8413a'),white:cube('#eeeeee'),hall:cube('#4a3f55'),stone:cube('#635870'),floor:cube('#3b3342'),torch:cube('#ff8a2a'),
    shadow:cube('#000000'),blood:cube('#8f0d12'),heal:cube('#6dff9a'),ring:cube('#ffb03a'),warn:cube('#ff2a2a'),crack:cube('#241a12'),
    egg:ball('#d9cfae'),shell:ball('#c9bd98',6,4),spot:ball('#7b8a4a',8,6),
    cleaver:model(W_.cleaver,['#d7dde6','#6b4423','#c2213a','#22232b','#8a6d2f'],0),blade:model(W_.blade,['#d7dde6','#6b4423','#c2213a','#22232b','#8a6d2f'],0),
    paladin:model(window.HEROES.paladin,['#e2ac3c','#7a2f2a','#e8b48c','#6b4020','#f4e3b0','#8a2b2b'],.95,'hero'),
    frost:model(window.HEROES.frost,['#8fc4de','#2c3f66','#e3b596','#dfe9f5','#7ef0ff','#1f4f8a'],.95,'hero'),
    orcS:model(window.ORC.small,['#8f7a68','#74ad42'],.95,'orc'),orcB:model(window.ORC.big,['#6f6470','#86b53c'],.95,'orc')};
  gl.enable(gl.DEPTH_TEST);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
}
// column-major 4x4 matrices
function mul(a,b){const o=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o}
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const T=(x,y,z)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1],S=(x,y,z)=>[x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1];
const RX=a=>{const s=Math.sin(a),k=Math.cos(a);return[1,0,0,0,0,k,s,0,0,-s,k,0,0,0,0,1]},RY=a=>{const s=Math.sin(a),k=Math.cos(a);return[k,0,-s,0,0,1,0,0,s,0,k,0,0,0,0,1]};
const RZ=a=>{const s=Math.sin(a),k=Math.cos(a);return[k,s,0,0,-s,k,0,0,0,0,1,0,0,0,0,1]};
const chain=(...m)=>m.reduce(mul);
const WHITE=[1,1,1],STILL=new Float32Array([].concat(...Array(9).fill(I)));
function put(m,mat,o={}){
  gl.bindBuffer(gl.ARRAY_BUFFER,m.buf);for(const [a,off] of A)gl.vertexAttribPointer(a,3,gl.FLOAT,false,48,off);
  gl.uniformMatrix4fv(U.model,false,mat);gl.uniformMatrix4fv(U['bones[0]'],false,o.bones||STILL);
  gl.uniform3fv(U.tint,o.tint||WHITE);gl.uniform1f(U.alpha,o.alpha??1);gl.uniform1f(U.wound,o.wound||0);
  gl.drawArrays(gl.TRIANGLES,0,m.n);
}
const block=(m,x,y,z,w,h,d,o)=>put(m,chain(T(x,y,z),S(w,h,d)),o);
// turn joint angles into bone matrices
function skeleton(a,orc){
  const about=(x,y,r)=>chain(T(x,y,0),r,T(-x,-y,0)),sx=orc?.36:.26,ex=orc?.47:.39,ey=1.12;
  const thighL=about(.13,.92,RX(a.lt)),thighR=about(-.13,.92,RX(a.rt));
  const armL=about(sx,1.4,chain(RY(a.ly||0),RX(a.lu),RZ(-a.in))),armR=about(-sx,1.4,chain(RY(a.ry||0),RX(a.ru),RZ(a.in)));
  const list=[I,thighL,mul(thighL,about(.15,.48,RX(a.ls))),thighR,mul(thighR,about(-.15,.48,RX(a.rs))),
    armL,mul(armL,about(ex,ey,RX(a.lf))),armR,mul(armR,about(-ex,ey,RX(a.rf)))];
  return{flat:new Float32Array([].concat(...list)),hand:list[8]};
}
const lerp=(a,b,t)=>a+(b-a)*clamp(t,0,1);
function hero(h,mesh_,effort){
  const run=h.moving&&h.y<=0?Math.sin(h.run):0,breathe=Math.sin(G.time*(2.2+effort*6))*(.012+effort*.022);
  const a={lt:-run*.8,rt:run*.8,ls:h.moving?Math.max(0,run)*1.3+.1:.05,rs:h.moving?Math.max(0,-run)*1.3+.1:.05,
    lu:run*.7,lf:-.5,ru:-.35,rf:-.8,ry:-.5,in:.16-breathe};
  const p=h.swing>0?1-h.swing:-1;
  if(p>=0){
    if(h.arm==='cleaver'){a.ru=p<.3?lerp(-.35,-2.9,p/.3):p<.55?lerp(-2.9,-.5,(p-.3)/.25):lerp(-.5,-.35,(p-.55)/.45);a.rf=p<.55?-.45:-.8;a.ry=-.15}
    else{a.ru=-1.45;a.rf=-.2;a.ry=p<.3?lerp(-.5,-1.6,p/.3):p<.6?lerp(-1.6,1.1,(p-.3)/.3):lerp(1.1,-.5,(p-.6)/.4)}
  }
  if(h.spin>0)Object.assign(a,{ru:-1.5,rf:-.1,ry:-1.3,lu:-1.4,lf:-.2,ly:1.3});
  if(h.y>0)Object.assign(a,{lt:-1,ls:1.6,rt:-.2,rs:.9,lu:-.6});
  if(h.slam>0&&h.y>0)Object.assign(a,{ru:-2.9,rf:-.4,lu:-2.6,lf:-.4});
  if(h.slide>0)Object.assign(a,{lt:-1.5,ls:.15,rt:-.9,rs:1.7,lu:.8,ru:.3,rf:-.5});
  let base=chain(T(h.x,h.y+(h.moving&&h.y<=0?Math.abs(Math.cos(h.run))*.07:0),h.z),RY(h.face));
  if(h.hp<=0)base=chain(base,T(0,.2,0),RX(-1.5));
  else if(h.slide>0)base=chain(base,T(0,-.45,.2),T(0,.55,0),RX(-1.05),T(0,-.55,0));
  else if(h.moving)base=chain(base,RX(.16));
  const sk=skeleton(a);
  put(mesh_,base,{bones:sk.flat,wound:1-h.hp/h.max});
  if(h.hp>0)put(M[h.arm],chain(base,sk.hand,T(-.5,.86,.03),RX(1.75),RY(.75),S(1.4,1.4,1.4)));
}
function orc(o){
  const big=o.boss?2.9:1,run=o.moving?Math.sin(o.run*(o.boss?.55:1)):0;
  const a={lt:-run*.8,rt:run*.8,ls:o.moving?Math.max(0,run)*1.2+.1:.05,rs:o.moving?Math.max(0,-run)*1.2+.1:.05,lu:run*.8,ru:-run*.8,lf:-.4,rf:-.4,in:.05};
  if(o.punch>0){const p=1-o.punch;a.ru=p<.4?lerp(-.3,.9,p/.4):p<.62?lerp(.9,-2,(p-.4)/.22):lerp(-2,-.3,(p-.62)/.38);a.rf=p<.4?-1.6:-.2;a.lu=-.6}
  if(o.slam>0){const p=1-o.slam/1.4;a.lu=a.ru=p<.85?lerp(0,-3,p/.6):lerp(-3,-.6,(p-.85)/.15);a.lf=a.rf=-.3}
  const hatch=o.boss&&G.bossStage==='hatch'?clamp(G.bossTime/1.8,0,1):1;
  if(hatch<1){a.lu=a.ru=lerp(1,-2.7,hatch);a.lt=a.rt=-1.1*(1-hatch);a.ls=a.rs=2*(1-hatch)}
  const fall=o.dead?Math.min(1,o.dead*(o.boss?1:2.5)):0,sink=o.dead>1.4?(o.dead-1.4)*.35*big:0;
  const s=big*(.35+.65*hatch);
  put(o.boss?M.orcB:M.orcS,chain(T(o.x,fall*.22*big-sink+(o.moving?Math.abs(Math.cos(o.run))*.08*big:0),o.z),RY(o.face),
    RX((o.punch>0?.18:o.moving?.2:0)-fall*1.55),S(s,s,s)),{bones:skeleton(a,true).flat,wound:1-o.hp/o.max,tint:o.hit>0?[1.7,.6,.6]:WHITE});
}
function eyeAndDir(){
  const f=forward(),r={x:-f.z,z:f.x},m=G.me,cp=Math.cos(G.pitch);
  const hall=m.z<GATE,lim=(hall?HALL:STREET+1)-.4;
  const eye=[clamp(m.x-f.x*4.8+r.x*.7,-lim,lim),3.4-Math.sin(G.pitch)*2.2+m.y*.5,m.z-f.z*4.8+r.z*.7];
  let dir=[f.x*cp,Math.sin(G.pitch),f.z*cp];
  if(G.bossStage==='egg'||G.bossStage==='hatch'){ // watch the egg
    eye[0]=EGG.x+4;eye[1]=3.5;eye[2]=EGG.z+12-Math.min(3,G.bossTime);dir=[EGG.x-eye[0],-1,EGG.z-eye[2]];
  }
  if(G.shake>0){eye[0]+=rnd(-1,1)*G.shake*.25;eye[1]+=rnd(-1,1)*G.shake*.25}
  return{eye,dir};
}
function camera(eye,dir){
  const norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},dotp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const f=norm(dir),r=norm(cross(f,[0,1,0])),u=cross(r,f),t=1/Math.tan((W>H?31:38)*Math.PI/180),a=t/(W/H),near=.3,far=90;
  const k=-(far+near)/(far-near),B=-2*far*near/(far-near),tx=-dotp(r,eye),ty=-dotp(u,eye),tz=dotp(f,eye);
  vp=new Float32Array([a*r[0],t*u[0],-k*f[0],f[0], a*r[1],t*u[1],-k*f[1],f[1], a*r[2],t*u[2],-k*f[2],f[2], a*tx,t*ty,k*tz+B,-tz]);
  gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);
}
function project(x,y,z){const w=vp[3]*x+vp[7]*y+vp[11]*z+vp[15];if(w<=.3)return null;
  return[((vp[0]*x+vp[4]*y+vp[8]*z+vp[12])/w+1)*W/2,(1-(vp[1]*x+vp[5]*y+vp[9]*z+vp[13])/w)*H/2]}
function scenery(pz){
  const near=z=>z<pz+22&&z>pz-60;
  // street
  for(let z=4;z>GATE;z-=8){if(!near(z-4))continue;const i=Math.round(-z/8);
    block(M.road,0,-.5,z-4,STREET*2,1,8);block(M.line,0,.01,z-4,.18,.02,3.4);
    for(const s of [-1,1]){
      block(M.walk,s*(STREET+.9),-.42,z-4,1.8,1,8);
      const h=4.5+((i*7+(s>0?3:0))%5),x=s*(STREET+4.3);
      block(M.house[(i*3+(s>0?1:0))%5],x,h/2,z-4,5,h,7.8);block(M.roof,x,h+.15,z-4,5.3,.3,8);
      for(let y=1.9;y<h-.6;y+=1.7)for(const dz of [-2.2,0,2.2])block((i+dz+y*3|0)%3?M.win:M.dark,s*(STREET+1.78),y,z-4+dz,.06,.9,1);
      block(M.dark,s*(STREET+1.78),.75,z-4+((i%3)-1)*2,.08,1.5,1.1);
      if(i%2===0){block(M.pole,s*(STREET+.3),1.6,z-1,.14,3.2,.14);block(M.lamp,s*(STREET+.1),3.25,z-1,.6,.22,.3)}
    }
  }
  block(M.road,0,-.5,8,STREET*2+14,1,8);block(M.house[1],0,3,12.5,STREET*2+14,6,1);
  for(const b of OBSTACLES){if(!near(b.z))continue;
    if(b.t==='crate'){block(M.crate,b.x,1.1,b.z,2.2,2.2,2.2);for(const y of [.15,2.05])block(M.band,b.x,y,b.z,2.26,.25,2.26)}
    else if(b.t==='low'){for(const x of [-5,-2.5,0,2.5,5])block(M.pole,x,.3,b.z,.2,.6,.2);
      for(let i=0;i<12;i++)block(i%2?M.white:M.bar,-STREET+.5+i,.65,b.z,1,.28,.18)}
    else{for(const s of [-1,1])block(M.pole,s*(STREET-.2),1.5,b.z,.3,3,.3);for(let i=0;i<12;i++)block(i%2?M.line:M.dark,-STREET+.5+i,2.05,b.z,1,.75,.3)}
  }
  // the gate and the hall
  if(pz<GATE+60){
    for(const s of [-1,1]){block(M.stone,s*(HALL+3.2)/2,4,GATE,HALL-3.2,8,1);block(M.stone,s*3.7,4.5,GATE,1.2,9,1.6);block(M.torch,s*3.7,4,GATE+.9,.35,.6,.2)}
    block(M.stone,0,7.5,GATE,7,2,1);
    if(G.bossStage)for(let x=-3;x<=3;x+=.75)block(M.pole,x,3,GATE,.18,6.2,.18);
    const mid=(GATE+HALL_END)/2,len=GATE-HALL_END;
    block(M.floor,0,-.5,mid,HALL*2,1,len);
    for(let x=-12;x<=12;x+=6)for(let z=GATE-5;z>HALL_END;z-=6)block(M.hall,x,.006,z,2.6,.012,2.6);
    for(const s of [-1,1]){block(M.hall,s*(HALL+.5),4,mid,1,8,len);for(let z=GATE-6;z>HALL_END;z-=8){block(M.pole,s*(HALL-.1),2.5,z,.2,.8,.2);block(M.torch,s*(HALL-.2),3.1,z,.3,.45+Math.sin(G.time*11+z)*.08,.3)}}
    block(M.hall,0,4,HALL_END-.5,HALL*2+2,8,1);
    for(const [x,z] of PILLARS){block(M.stone,x,3,z,1.6,6,1.6);block(M.roof,x,6.1,z,2,.3,2);block(M.roof,x,.15,z,2,.3,2)}
  }
}
function drawEgg(){
  if(G.boss||G.me.z>GATE+40)return;
  const t=G.bossStage==='egg'?G.bossTime:0,wob=Math.sin(G.time*(8+t*8))*.03*t,breathe=1+Math.sin(G.time*3)*.015;
  const base=chain(T(EGG.x,0,EGG.z),RZ(wob),T(0,2,0));
  put(M.egg,chain(base,S(3*breathe,4*breathe,3*breathe)));
  for(const [a,y,s] of [[.4,.7,.7],[1.8,-.4,.9],[3.5,.2,.6],[5,.9,.5],[5.7,-.8,.8]])
    put(M.spot,chain(base,RY(a),T(0,y,1.5*Math.sqrt(1-(y/2)**2)-.05),S(s,s,.16)));
  // cracks spread while it shakes
  const n=Math.floor(t*9);
  for(let i=0;i<n;i++){const col=i%3,row=Math.floor(i/3),a=col*2.1-.4,y=1-row*.28;
    put(M.crack,chain(base,RY(a+(row%2)*.13),T(0,y,1.5*Math.sqrt(Math.max(0,1-(y/2)**2))+.03),RZ((i%2?1:-1)*.7),S(.08,.42,.05)))}
  put(M.stone,chain(T(EGG.x,.12,EGG.z),S(3.4,.24,3.4)));
}
function draw(){
  const hallMood=G.me.z<GATE+6,sky=hallMood?[.13,.08,.15]:[.93,.62,.45];
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(U.sky,sky);
  const {eye,dir}=eyeAndDir();camera(eye,dir);
  scenery(G.me.z);drawEgg();
  hero(G.me,M.paladin,G.effort);hero(G.mate,M.frost,G.effort*.6);
  for(const o of G.orcs)if(dist(o,G.me)<55)orc(o);
  for(const s of G.shells)put(M.shell,chain(T(s.x,s.y,s.z),RY(s.r),RX(s.r*1.7),S(s.s,s.s*.8,s.s*.15)));
  for(const p of G.fx)if(!p.ring)block(p.heal?M.heal:M.blood,p.x,p.y,p.z,.09,p.y<=0?.02:.09,.09);
  gl.enable(gl.BLEND);gl.depthMask(false);
  G.pools.forEach((p,i)=>put(M.blood,chain(T(p.x,.015+i*.0001,p.z),RY(p.a),S(p.s,.01,p.s*.7)),{alpha:.75}));
  for(const o of [G.me,G.mate,...G.orcs])if(!o.dead){const s=o.boss?2.2:.75;block(M.shadow,o.x,.025,o.z,s,.01,s,{alpha:.3})}
  for(const p of G.fx)if(p.ring){const r=p.max*(1-p.t/.45);for(let i=0;i<28;i++){const a=i/28*6.283;block(M.ring,p.x+Math.sin(a)*r,.25,p.z+Math.cos(a)*r,.45,.5,.45,{alpha:p.t*2})}}
  const b=G.boss;
  if(b&&b.slam>0){for(let i=0;i<36;i++){const a=i/36*6.283;block(M.warn,b.x+Math.sin(a)*6.5,.05,b.z+Math.cos(a)*6.5,.7,.06,.7,{alpha:.8})}
    block(M.warn,b.x,.03,b.z,9,.02,9,{alpha:.25})}
  gl.depthMask(true);gl.disable(gl.BLEND);
  drawHud();
}
// ---- screen controls ----
const unit=()=>Math.min(W,H);
function buttons(){const u=unit(),b=(x,y,r)=>({x:W-u*x,y:H-u*y,r:u*r});
  return{fire:b(.2,.22,.12),jump:b(.13,.48,.08),slide:b(.45,.12,.08),skill0:b(.45,.34,.078),skill1:b(.35,.55,.078),skill2:b(.67,.12,.078),swap:b(.12,.68,.055),stick:{x:u*.27,y:H-u*.27,r:u*.15}}}
function text(t,x,y,size,color='#fff',align='center'){c.font='bold '+size+'px sans-serif';c.direction=/[\u0600-\u06FF]/.test(t)?'rtl':'ltr';c.textAlign=align;c.lineWidth=3;c.strokeStyle='#000a';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
function circle(x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,7);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
function bar(x,y,w,h,v,color){c.fillStyle='#0008';c.fillRect(x-1,y-1,w+2,h+2);c.fillStyle=color;c.fillRect(x,y,w*clamp(v,0,1),h)}
function drawHud(){
  c.clearRect(0,0,W,H);const u=unit(),me=G.me,b=buttons();
  const pulse=clamp(1-(60/G.bpm-G.beat)*6,0,1),low=1-me.hp/me.max;
  // red edges: getting hit, and the heartbeat when things get tense
  const edge=Math.max(G.hurt>0?G.hurt*1.4:0,pulse*Math.max(0,G.effort-.55)*.7,low>.6?.25+pulse*.3:0);
  if(edge>0){const g=c.createRadialGradient(W/2,H/2,u*.3,W/2,H/2,Math.max(W,H)*.65);g.addColorStop(0,'rgba(150,0,0,0)');g.addColorStop(1,'rgba(150,0,0,'+Math.min(.8,edge)+')');c.fillStyle=g;c.fillRect(0,0,W,H)}
  if(G.banner>0)text(G.bannerText,W/2,H*.24,Math.min(30,u*.075),'#ffc94d');
  if(G.bossStage==='egg'||G.bossStage==='hatch'){c.fillStyle='#000';c.fillRect(0,0,W,u*.1);c.fillRect(0,H-u*.1,W,u*.1);return}
  for(const o of G.orcs){if(o.dead||o.boss||dist(o,me)>25)continue;const p=project(o.x,2.15,o.z);if(p)bar(p[0]-20,p[1],40,4,o.hp/o.max,'#ff5a5a')}
  const mp=project(G.mate.x,2.2,G.mate.z);if(mp&&G.mate.hp>0){bar(mp[0]-20,mp[1],40,4,G.mate.hp/G.mate.max,'#4dd4ff');text('صاحبك',mp[0],mp[1]-6,11,'#bfe9ff')}
  // health and heart, top left
  const x=62,bw=Math.min(220,W*.27);bar(x,14,bw,12,me.hp/me.max,low<.65?'#5fe08a':'#ff5a5a');text(Math.ceil(me.hp)+'',x+bw/2,25,12);
  text('❤️',x+10,48,15+pulse*7);text(Math.round(G.bpm)+'',x+34,49,13,'#ffb3b3');text('💀 '+G.kills,x+84,49,14);
  if(G.boss&&!G.boss.dead){const w=Math.min(300,W*.4);bar(W/2-w/2,30,w,12,G.boss.hp/G.boss.max,'#c51f2a');text('أورك الحديد',W/2,24,14,'#ffc94d')}
  else if(!G.bossStage){const w=Math.min(240,W*.3),v=clamp(me.z/GATE,0,1);bar(W/2-w/2,20,w,6,v,'#ffc94d');text('🏃',W/2-w/2+w*v,18,14);text('🥚',W/2+w/2+12,28,14)}
  text('المرحلة '+prof.level,W-12,22,14,'#ffc94d','right');
  // controls
  const s=G.stick,base=s?{x:s.ox,y:s.oy}:b.stick;
  circle(base.x,base.y,b.stick.r,'#0003','#fff8');circle(base.x+(s?s.dx*b.stick.r:0),base.y+(s?s.dy*b.stick.r:0),b.stick.r*.42,'#fffa');
  const btn=(o,icon,label,on,cool=0,max=1)=>{circle(o.x,o.y,o.r,on?'#ff6b4acc':'#0007','#fff9');text(icon,o.x,o.y+o.r*.3,o.r*.85);
    if(cool>0){c.beginPath();c.moveTo(o.x,o.y);c.arc(o.x,o.y,o.r,-1.57,-1.57+6.283*cool/max);c.fillStyle='#000b';c.fill();text(Math.ceil(cool)+'',o.x,o.y+o.r*.3,o.r*.8)}
    if(label)text(label,o.x,o.y+o.r+10,10)};
  btn(b.fire,me.arm==='cleaver'?'🔪':'🗡️','',G.firing!==false);
  btn(b.jump,'⤴️','قفز',me.y>0);btn(b.slide,'💨','تزحلق',me.slide>0);btn(b.swap,'🔁','',false);
  SKILLS.forEach((k,i)=>btn(b['skill'+i],k.icon,k.name,false,G.cool[i],k.cd));
}
function down(e){
  if(!G||G.over)return;const x=e.clientX,y=e.clientY,b=buttons(),hit=o=>Math.hypot(x-o.x,y-o.y)<o.r*1.15;
  hud.setPointerCapture?.(e.pointerId);ac();
  if(G.bossStage==='egg'||G.bossStage==='hatch')return;
  if(hit(b.jump)){jump();return}
  if(hit(b.slide)){slide();return}
  if(hit(b.swap)){swap();return}
  for(let i=0;i<3;i++)if(hit(b['skill'+i])){skill(i);return}
  if(x<W*.4){G.stick={id:e.pointerId,ox:x,oy:y,dx:0,dy:0};return}
  if(hit(b.fire)){G.firing=e.pointerId;swing(G.me)}
  G.look={id:e.pointerId,x,y}; // dragging turns, also while attacking
}
function move(e){
  if(!G)return;const s=G.stick,l=G.look;
  if(s&&s.id===e.pointerId){const r=buttons().stick.r,dx=(e.clientX-s.ox)/r,dy=(e.clientY-s.oy)/r,n=Math.max(1,Math.hypot(dx,dy));s.dx=dx/n;s.dy=dy/n}
  if(l&&l.id===e.pointerId){G.yaw+=(e.clientX-l.x)*.006;G.pitch=clamp(G.pitch-(e.clientY-l.y)*.004,-.5,.25);l.x=e.clientX;l.y=e.clientY}
}
function up(e){
  if(!G)return;
  if(G.stick?.id===e.pointerId)G.stick=null;
  if(G.look?.id===e.pointerId)G.look=null;
  if(G.firing===e.pointerId)G.firing=false;
}
hud.onpointerdown=down;hud.onpointermove=move;hud.onpointerup=hud.onpointercancel=up;
function resize(){
  W=innerWidth;H=innerHeight;const d=Math.min(devicePixelRatio||1,1.4);
  for(const e of [cv,hud]){e.width=W*d;e.height=H*d;e.style.width=W+'px';e.style.height=H+'px'}
  c.setTransform(d,0,0,d,0,0);
}
window.onresize=()=>{if(G){resize();draw()}};
function loop(t){
  if(!G)return;const dt=clamp((t-(last||t))/1000,0,.05);last=t;
  if(!G.over)update(dt);draw();
  if(!G.over)raf=requestAnimationFrame(loop);
}
function start(){newGame(G?.retryHall);end.hidden=true;cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(loop)}
function open(){
  if(!gl){$('runinfo').textContent='موبايلك مش بيدعم 3D';return}
  if(!M)setup();
  ac();App.fullscreen?.(true);$('menu').hidden=true;box.hidden=false;resize();G=null;start();
}
function close(){cancelAnimationFrame(raf);G=null;box.hidden=true;$('menu').hidden=false;App.fullscreen?.(false);runInfo()}
$('runplay').onclick=open;$('runexit').onclick=close;$('runout').onclick=close;$('rungo').onclick=start;
$('buyarmy').onclick=()=>buy('army');$('buypower').onclick=()=>buy('power');
const back=appBack;appBack=()=>G?close():back();
window.runInfo=()=>{$('runinfo').textContent='المرحلة '+prof.level+'  •  🪙 '+prof.coins};
window.runState=()=>G;window.runStep=dt=>{if(!G.over)update(dt)};
window.runDo={swing:()=>swing(G.me),skill,jump,slide};
})();
