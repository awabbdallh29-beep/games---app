// ==== football: 7 against 7 in a stadium. Inlined inside race.js, so it draws with the same engine ====
(()=>{
const FX=45,FZ=29,GOAL=4,BAR=2.6,GRAV=9.8,ROLL=4.2;
const FORM=[[-.95,0],[-.56,-.45],[-.56,.45],[-.12,-.66],[-.2,0],[-.12,.66],[.28,0]]; // for the side that attacks towards +x
const LEVELS={easy:{name:'سهل',speed:.84,think:.55,save:.62,steal:.45},mid:{name:'متوسط',speed:.93,think:.32,save:.8,steal:.8},hard:{name:'صعب',speed:1,think:.16,save:.95,steal:1.15}};
let TEAMS=['الأحمر','الأزرق'];
const TONE=[0,2,1,3,0,1,2,2,0,3,1,0,2,3]; // skin colours of the two sides
const plain=i=>({name:'',num:[1,4,5,8,6,11,9][i%7],tone:TONE[i],pace:70,shot:70,pass:70,def:70,keep:70});
let M=null,live=false,raf2=0,last2=0,field=null,hudc=null,cx2=null,crowd=null;
const set=Object.assign({level:'mid',half:150,night:false,cam:'third'},(()=>{try{return JSON.parse(localStorage.getItem('ball'))||{}}catch(e){return{}}})());
const stick={id:null,x:0,y:0,ox:0,oy:0},held=new Map();
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),ang=a=>Math.atan2(Math.sin(a),Math.cos(a));

// ---- sounds ----
const noise_=()=>Math.random()*2-1;
const gen=(len,fn)=>()=>{const d=new Float32Array(Math.floor(SFX.rate*len));let low=0;for(let i=0;i<d.length;i++){low+=(noise_()-low)*.12;d[i]=fn(i/SFX.rate,low)}return d};
const SND={kick:gen(.16,(t,n)=>(Math.sin(6.283*(150-t*500)*t)+n*.8)*Math.exp(-t*28)),
  whistle:gen(.55,t=>(Math.sin(6.283*2350*t)+Math.sin(6.283*2420*t))*.22*(.75+.25*Math.sin(6.283*38*t))*Math.min(1,t/.02,(.55-t)/.05)),
  crowd:gen(2.5,(t,n)=>n*(.55+.12*Math.sin(6.283*t*.8))),
  roar:gen(2.8,(t,n)=>(n*1.8+noise_()*.12)*Math.min(1,t/.2)*Math.max(0,1-t/2.8)),
  post:gen(.35,t=>Math.sin(6.283*620*t)*Math.exp(-t*12))};
const snd=(n,v=.6,loop=false)=>SFX.play('fb_'+n,SND[n],v,1,loop);
const sfx=n=>{snd(n,n==='roar'?.9:n==='whistle'?.5:.7);if(M&&M.link?.host)M.fx.push(n)};

// ---- the stadium, built once ----
function stadium(){
  const g=builder(),{box,flat,quad}=g;let seed=11;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  flat(-90,-75,90,60,-.12,'#26402c');
  for(let i=0;i<14;i++){const x=-FX+i*FX/7;flat(x,-FZ,x+FX/7,FZ,0,i%2?'#2f8a3a':'#38983f')}
  flat(-FX-5,-FZ-3,FX+5,-FZ,0,'#2b7a35');flat(-FX-5,FZ,FX+5,FZ+3,0,'#2b7a35');flat(-FX-5,-FZ,-FX,FZ,0,'#2b7a35');flat(FX,-FZ,FX+5,FZ,0,'#2b7a35');
  const W_='#eef5ee',ln=(x0,z0,x1,z1)=>flat(x0,z0,x1,z1,.03,W_,.3),t=.09;
  ln(-FX,-FZ,FX,-FZ+t*2);ln(-FX,FZ-t*2,FX,FZ);ln(-FX,-FZ,-FX+t*2,FZ);ln(FX-t*2,-FZ,FX,FZ);ln(-t,-FZ,t,FZ);
  const arc=(x,z,r,a0,a1)=>{for(let i=0;i<48;i++){const a=a0+(a1-a0)*i/48,b=a0+(a1-a0)*(i+1)/48,P=(q,d)=>[x+Math.cos(q)*d,.035,z+Math.sin(q)*d];quad(P(a,r-t),P(b,r-t),P(b,r+t),P(a,r+t),hex(W_),.3)}};
  arc(0,0,8,0,6.2832);flat(-.3,-.3,.3,.3,.04,W_,.3);
  for(const s of [-1,1]){
    for(const [d,w] of [[13,16],[4.5,8.5]]){const x=s*(FX-d);ln(x-t,-w,x+t,w);for(const z of [-w,w])ln(Math.min(x,s*FX),z-t,Math.max(x,s*FX),z+t)}
    flat(s*(FX-9)-.25,-.25,s*(FX-9)+.25,.25,.04,W_,.3);arc(s*(FX-9),0,7,s>0?3.1416-.96:-.96,s>0?3.1416+.96:.96);
    // goal and net
    for(const z of [-GOAL,GOAL]){box(s*FX,0,z,.16,BAR,.16,'#f8f8f8',.3);box(s*(FX+2.2),0,z,.07,1.9,.07,'#c8ccd0')}
    box(s*FX,BAR,0,.16,.16,GOAL*2+.16,'#f8f8f8',.3);
    for(let z=-GOAL;z<=GOAL+.01;z+=.5){box(s*(FX+2.2),0,z,.03,1.9,.03,'#dfe4e8');quad([s*FX,BAR,z-.015],[s*(FX+2.2),1.9,z-.015],[s*(FX+2.2),1.9,z+.015],[s*FX,BAR,z+.015],hex('#dfe4e8'))}
    for(let y=.4;y<1.9;y+=.4){box(s*(FX+2.2),y,0,.03,.03,GOAL*2,'#dfe4e8');for(const z of [-GOAL,GOAL])box(s*(FX+1.1),y,z,2.2,.03,.03,'#dfe4e8')}
    for(const z of [-FZ,FZ]){box(s*FX,0,z,.08,1.5,.08,'#eeeeee');box(s*(FX-.25),1.15,z,.5,.34,.05,'#ffd400')}
  }
  // advertising boards
  const ads=['#c01040','#1060c0','#f0a000','#108050','#6a2bc0'];
  for(let x=-FX-4,i=0;x<FX+4;x+=8,i++)box(x+4,0,-FZ-3.2,7.8,.9,.25,ads[i%5],.45);
  for(const s of [-1,1])for(let z=-FZ,i=2;z<FZ-1;z+=8,i++)if(Math.abs(z+4)>6)box(s*(FX+5.2),0,z+4,.25,.9,7.8,ads[i%5],.45);
  box(0,0,FZ+3.4,FX*2+10,.55,.3,'#20242c');
  return buffer(g.d);
}
const ints=b64=>new Int16Array(bytes_(b64));
function meshFrom(p,colorOf,scale){ // triangles from a packed model, lit face by face
  const n=p.length/9,d=new Float32Array(n*30);
  for(let t=0,o=0;t<n;t++){const a=t*9,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;
    for(let k=0;k<3;k++){const c=colorOf(t,k);d[o++]=p[a+k*3]/scale;d[o++]=p[a+k*3+1]/scale;d[o++]=p[a+k*3+2]/scale;d[o++]=nx/l;d[o++]=ny/l;d[o++]=nz/l;d[o++]=c[0];d[o++]=c[1];d[o++]=c[2];d[o++]=0}}
  return d;
}
let bowl=null,crowdMesh=null,fanMesh=[null,null];
function models(){
  if(bowl||!window.STADB)return;const S=window.STADB,p=ints(S.st.p),c=bytes_(S.st.c),C=new Uint8Array(c.buffer||c),pal=S.st.pal.map(v=>v.map(x=>x/255));
  bowl=buffer(meshFrom(p,t=>pal[C[t]],100));
  const fan=key=>{const F=S.fan[key],q=ints(F.p),k=bytes_(F.c),K_=new Uint8Array(k.buffer||k);
    return team=>meshFrom(q,(t,v)=>{const o=(t*3+v)*3;let r=K_[o]/255,g=K_[o+1]/255,b=K_[o+2]/255;if(team&&r>.45&&g<r*.6&&b<r*.6){const x=r;r=b*.5;b=x;g=g*1.4}return[r,g,b]},1000)};
  const near=fan('near'),far=fan('far');fanMesh=[buffer(near(0)),buffer(near(1))];
  // sit supporters on the seats of the lower stand
  const seats=S.st.pal.findIndex(v=>v[2]>v[0]+30),spots=[],used=new Set();let seed=5;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let t=0;t<C.length;t++){if(C[t]!==seats)continue;const a=t*9,P=k=>[p[a+k*3]/100,p[a+k*3+1]/100,p[a+k*3+2]/100],A_=P(0),B_=P(1),C_=P(2);
    for(let i=0;i<60;i++){let u=rand(),v=rand();if(u+v>1){u=1-u;v=1-v}const q=[0,1,2].map(k=>A_[k]+(B_[k]-A_[k])*u+(C_[k]-A_[k])*v);
      if(q[1]>11)continue;const key=Math.round(q[0]/2.1)+','+Math.round(q[2]/2.1);if(!used.has(key)){used.add(key);spots.push(q)}}}
  const sample=[far(0),far(1)],want=Math.min(300,spots.length),stride=spots.length/want,all=new Float32Array(sample[0].length*want);
  for(let i=0;i<want;i++){const q=spots[Math.floor(i*stride)],src=sample[q[0]>0?1:0],yaw=Math.atan2(-q[0]*.6,-q[2]),co=Math.cos(yaw),si=Math.sin(yaw),o=i*src.length;
    for(let k=0;k<src.length;k+=10){all[o+k]=q[0]+src[k]*co+src[k+2]*si;all[o+k+1]=q[1]-.25+src[k+1];all[o+k+2]=q[2]-src[k]*si+src[k+2]*co;
      all[o+k+3]=src[k+3]*co+src[k+5]*si;all[o+k+4]=src[k+4];all[o+k+5]=-src[k+3]*si+src[k+5]*co;for(let j=6;j<10;j++)all[o+k+j]=src[k+j]}}
  crowdMesh=buffer(all);
}
function drawGround(cheering){
  put(field,I);if(bowl){put(bowl,I);put(crowdMesh,I)}
  if(!fanMesh[0])return;const t=performance.now()/1000;
  for(let i=0;i<10;i++){const x=-36+i*8,jump=Math.abs(Math.sin(t*(cheering?9:2.2)+i*1.7))*(cheering?.55:.07);put(fanMesh[i<5?0:1],T(x,jump,-FZ-5.2))}
}

// ---- a match ----
function newMatch(link,opt=null){
  const men=[];
  for(let team=0;team<2;team++)FORM.forEach(([fx,fz],i)=>men.push({team,i,x:0,z:0,h:team?-1.5708:1.5708,v:0,walk:Math.random()*5,fx:team?-fx:fx,fz:team?-fz:fz,
    gk:i===0,card:opt?.cards?.[team]?.[i]||plain(team*7+i),energy:1,stam:1,noTouch:0,kick:0,slide:0,down:0,dive:0,think:Math.random()}));
  M={men,ball:{x:0,y:.16,z:0,vx:0,vy:0,vz:0,owner:null,last:0,spin:0,hold:0},score:[0,0],time:0,half:1,len:set.half,dead:null,msg:'',msgT:0,
    ctl:[6,13],human:[true,!!link],link,cam:{x:0,z:0,far:0},state:'play',celebrate:0,pause:false,fx:[],sent:0,got:0,remote:{x:0,z:0,sprint:false},charge:null,goalShake:0,opt,drill:opt?.drill||null,golden:false,made:0,tries:0,again:0,subs:3,cam2:null};
  TEAMS=opt?.names||['الأحمر','الأزرق'];if(opt?.len)M.len=opt.len;
  if(M.drill){M.human=[true,false];drillSetup()}else kickoff(0);
}
const say=(t,s=2)=>{M.msg=t;M.msgT=s};
const attack=team=>team?-1:1;
function kickoff(team){
  for(const p of M.men){const d=attack(p.team);let x=p.fx*FX*(p.gk?1:.9),z=p.fz*FZ;if(!p.gk&&x*d>-1)x=-d*(1.5+Math.abs(p.fz)*2);
    Object.assign(p,{x,z,h:d>0?1.5708:-1.5708,v:0,kick:0,slide:0,down:0,dive:0,jump:0,pend:null})}
  const taker=M.men[team*7+6];taker.x=-attack(team)*.7;taker.z=0;
  const mate=M.men[team*7+4];mate.x=-attack(team)*3;mate.z=3;
  place('kickoff',team,0,0,taker);M.ctl[team]=taker.i+team*7;M.ctl[1-team]=(1-team)*7+4;
}
function place(type,team,x,z,taker){ // the ball stops and one man restarts play
  if(M.drill){drillOver();return}
  const b=M.ball;Object.assign(b,{x,y:.16,z,vx:0,vy:0,vz:0,owner:null,last:team});
  if(!taker){let best=1e9;for(const p of M.men)if(p.team===team&&(type==='goalkick'?p.gk:!p.gk)){const d=Math.hypot(p.x-x,p.z-z);if(d<best){best=d;taker=p}}}
  const tx=type==='kickoff'?-attack(team):x>0&&type!=='goalkick'&&type!=='free'?1:type==='free'||type==='goalkick'?-attack(team):-1;
  const h=type==='kickin'?(z>0?3.1416:0):type==='corner'?Math.atan2(-x,-z*.9):attack(team)>0?1.5708:-1.5708;
  taker.h=h;taker.x=x-Math.sin(h)*.6;taker.z=z-Math.cos(h)*.6;taker.v=0;taker.slide=taker.down=0;
  M.dead={type,team,taker:M.men.indexOf(taker),t:0};M.ctl[team]=M.men.indexOf(taker);
  if(type!=='kickoff')say({kickin:'رمية تماس',corner:'ركلة ركنية',goalkick:'ضربة مرمى',free:'خطأ! ضربة حرة'}[type]+' لـ'+TEAMS[team],1.6);
}
// ---- kicking ----
function release(p,vx,vy,vz,delay=.1){
  p.kick=.42;p.pend={vx,vy,vz,t:delay};p.h=Math.atan2(vx,vz);
}
function launch(p){
  const b=M.ball,k=p.pend;p.pend=null;
  if(b.owner!==M.men.indexOf(p)&&Math.hypot(b.x-p.x,b.z-p.z)>1.5)return;
  b.owner=null;b.x=p.x+Math.sin(p.h)*.65;b.z=p.z+Math.cos(p.h)*.65;b.y=Math.max(b.y,.16);b.vx=k.vx;b.vy=k.vy;b.vz=k.vz;b.last=p.team;p.noTouch=.45;sfx('kick');
}
function bestMate(p,ax,az,long){ // the team mate you are pointing at
  const n=Math.hypot(ax,az)||1;let best=null,score=-1e9;
  for(const q of M.men){if(q.team!==p.team||q===p||q.off)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1,cos=(dx*ax+dz*az)/(d*n);
    let open=20;for(const o of M.men)if(o.team!==p.team){const t=clamp(((o.x-p.x)*dx+(o.z-p.z)*dz)/(d*d),0,1);open=Math.min(open,Math.hypot(p.x+dx*t-o.x,p.z+dz*t-o.z))}
    const s=cos*3-Math.abs(d-(long?30:13))/(long?30:22)+(long?0:Math.min(open,3)/3)-(q.gk?1.2:0);if(s>score){score=s;best=q}}
  return best;
}
function pass(p,ax,az,high){
  const q=bestMate(p,ax,az,high);if(!q)return;const lead=high?1.1:.5,tx=clamp(q.x+Math.sin(q.h)*q.v*lead,-FX+1,FX-1),tz=clamp(q.z+Math.cos(q.h)*q.v*lead,-FZ+1,FZ-1);
  const off=(Math.random()-.5)*Math.max(0,82-p.card.pass)*.006,rx=tx-p.x,rz=tz-p.z,dx=rx*Math.cos(off)+rz*Math.sin(off),dz=rz*Math.cos(off)-rx*Math.sin(off),d=Math.hypot(dx,dz)||1;
  if(high){const t=clamp(d/19,.85,2),v=d/t;release(p,dx/d*v,GRAV*t/2,dz/d*v)}
  else{const v=Math.min(24,Math.sqrt(36+2*ROLL*d));release(p,dx/d*v,0,dz/d*v,.06)}
  M.ctl[p.team]=M.men.indexOf(q);
}
function shoot(p,power,az){
  const d=attack(p.team),gx=d*FX,keeper=M.men[(1-p.team)*7];
  const aim=Math.abs(az)>.35?Math.sign(az)*(GOAL-.7):(keeper.z>0?-1:1)*(GOAL-1.2);
  const dx=gx-p.x,far=Math.hypot(dx,aim-p.z),err=(.02+far/900+(p.v>7?.03:0)+Math.max(0,power-.8)*.12)*(Math.random()-.5)*2*(1.75-p.card.shot/93);
  const a=Math.atan2(dx,aim-p.z)+err,v=(17+15*power)*(.9+p.card.shot/700),t=far/v,height=.3+power*power*2.9;
  release(p,Math.sin(a)*v,clamp((height-.16)/t+GRAV*t/2,0,13),Math.cos(a)*v);
}
function act(team,name,power,ax,az){ // a button press from a human
  if(M.pause||M.state!=='play')return;
  const p=M.men[M.ctl[team]],b=M.ball,mine=b.owner===M.ctl[team]||(M.dead&&M.dead.taker===M.ctl[team]);
  if(Math.hypot(ax,az)<.2){ax=Math.sin(p.h);az=Math.cos(p.h)}
  if(p.down>0||p.slide>0)return;
  if(mine){
    if(p.pend)return;
    if(name==='shoot'){shoot(p,power,az)}else if(name==='pass')pass(p,ax,az,false);else if(name==='high')pass(p,ax,az,true);else return;
    if(M.dead){M.dead=null;b.owner=M.men.indexOf(p);if(name==='shoot'&&p.pend)b.y=.16}
    return}
  if(M.dead)return;
  if(name==='switch'){let best=1e9,j=M.ctl[team];M.men.forEach((q,i)=>{if(q.team===team&&!q.gk&&!q.off&&i!==M.ctl[team]){const d=dist(q,b);if(d<best){best=d;j=i}}});M.ctl[team]=j}
  else if(name==='slide'){p.slide=.75;p.h=Math.atan2(ax,az);p.hit=false}
  else if(name==='tackle')tackle(p,1);
  else if(name==='shoot'&&Math.hypot(b.x-p.x,b.z-p.z)<1.4&&b.owner===null&&b.y<2){shoot(p,power,az)} // first time shot
}
function tackle(p,skill){
  const b=M.ball;p.kick=.3;
  if(b.owner===null)return;const o=M.men[b.owner];if(o.team===p.team||o.gk)return;
  if(Math.hypot(b.x-p.x,b.z-p.z)<1.5){const front=Math.cos(Math.atan2(p.x-o.x,p.z-o.z)-o.h);
    if(Math.random()<(.45+front*.3)*skill*(.65+p.card.def/200)){b.owner=null;b.vx=Math.sin(p.h)*5;b.vz=Math.cos(p.h)*5;b.last=p.team;o.noTouch=.6;sfx('kick')}else p.noTouch=.4}
}
// ---- the players ----
function move(p,dx,dz,speed,dt){
  const d=Math.hypot(dx,dz),want=d>.05?speed:0;
  p.v+=clamp(want-p.v,-22*dt,13*dt);
  if(d>.05)p.h+=clamp(ang(Math.atan2(dx,dz)-p.h),-11*dt,11*dt);
  p.x=clamp(p.x+Math.sin(p.h)*p.v*dt,-FX-3,FX+3);p.z=clamp(p.z+Math.cos(p.h)*p.v*dt,-FZ-2,FZ+2);p.walk+=p.v*dt;
}
const toward=(p,x,z,speed,dt,near=.35)=>{const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<near){move(p,0,0,0,dt);p.h+=clamp(ang(Math.atan2(M.ball.x-p.x,M.ball.z-p.z)-p.h),-5*dt,5*dt)}else move(p,dx,dz,Math.min(speed,d*2.2),dt)};
function ahead(p,t){const b=M.ball;return{x:b.x+b.vx*t,z:b.z+b.vz*t}}
function keeper(p,dt,lv){
  const b=M.ball,d=attack(p.team),gx=-d*FX,me=M.men.indexOf(p),skill=p.card.keep;
  p.jump=Math.max(0,(p.jump||0)-dt);
  if(b.owner===me){if(M.drill){drillOver();return}p.dive=0;move(p,0,0,0,dt);p.h=d>0?1.5708:-1.5708;b.hold+=dt;if(b.hold>1.1&&!p.pend)pass(p,d,Math.random()-.5,Math.random()<.02);return}
  if(p.dive>0){const t=DIVE-p.dive;p.dive=Math.max(0,p.dive-dt);p.v=0;
    if(t<.42){const dz=p.diveZ-p.z,fast=(p.sure?5.6+skill*.045:3.6)*(1-t*.9);p.z+=Math.sign(dz)*Math.min(Math.abs(dz),fast*dt)}return}
  const coming=b.owner===null&&b.vx*-d>8&&Math.abs(b.x-gx)<34;
  if(coming){const t=Math.max(0,(p.x-b.x)/b.vx),z=b.z+b.vz*t,y=b.y+b.vy*t-GRAV*t*t/2;
    p.seen=(p.seen||0)+dt;
    if(t>0&&t<.62&&Math.abs(z)<GOAL+1&&p.seen>.04+(100-skill)*.0022){const dz=z-p.z;
      if(Math.abs(dz)<.75){if(y>1.7&&!p.jump){p.jump=.55;p.sure=true}move(p,0,dz,3,dt);p.h=d>0?1.5708:-1.5708;return}
      p.dive=DIVE;p.diveZ=clamp(z-Math.sign(dz)*.55,-GOAL,GOAL);p.diveY=clamp(y,.2,2.3);p.side=Math.sign(dz)||1;p.h=d>0?1.5708:-1.5708;
      p.sure=Math.random()<(human(p.team)?.88:lv.save)*(.65+skill/200);return}
    toward(p,p.x,clamp(z,-GOAL+.5,GOAL-.5),3.2,dt,.1);p.h=d>0?1.5708:-1.5708;return}
  p.seen=0;
  if(!M.dead&&Math.abs(b.x-gx)<11&&Math.abs(b.z)<13&&b.owner===null&&Math.hypot(b.vx,b.vz)<9){toward(p,b.x,b.z,6.8*quick(p),dt,.2);return}
  const out=clamp(Math.abs(b.x-gx)*.09,.8,3.6),dx=b.x-gx,l=Math.hypot(dx,b.z)||1,tx=gx+dx/l*out,tz=clamp(b.z/l*out*1.6,-3,3);
  const ex=tx-p.x,ez=tz-p.z,e=Math.hypot(ex,ez);
  if(e>.2){const sp=Math.min(5.2,e*3)*dt/e;p.x+=ex*sp;p.z+=ez*sp;p.v=1.8;p.walk+=Math.min(e,5.2*dt)}else p.v=0; // side steps, always facing the ball
  p.h+=clamp(ang(Math.atan2(b.x-p.x,b.z-p.z)-p.h),-7*dt,7*dt);
}
const DIVE=1.15;
const human=team=>M.human[team];
const quick=p=>(.88+p.card.pace*.0017)*(.86+.14*p.energy);
const coach=team=>team===0&&M.opt?.coach||{push:0,press:false};
function drillSetup(){
  for(const p of M.men){const keep=p.team===1&&p.i===0,me=p.team===0&&p.i===6,def=M.drill==='dribble'&&p.team===1&&p.i>0&&p.i<4;p.off=!(keep||me||def);if(p.off){p.x=0;p.z=FZ+20}}
  drillBall();
}
function drillBall(){
  const me=M.men[6],gk=M.men[7],b=M.ball;M.again=0;
  const x=M.drill==='dribble'?-2:FX-12-Math.random()*9,z=(Math.random()-.5)*(M.drill==='dribble'?24:22);
  Object.assign(me,{x,z,h:1.5708,v:0,down:0,slide:0,kick:0,pend:null,energy:1,noTouch:0});Object.assign(gk,{x:FX-1.5,z:0,h:-1.5708,v:0,dive:0,jump:0,down:0,pend:null,noTouch:0});
  for(let i=1;i<4;i++){const q=M.men[7+i];if(!q.off)Object.assign(q,{x:6+i*9,z:(i-2)*9+(Math.random()-.5)*5,v:0,down:0,slide:0,h:-1.5708,pend:null})}
  Object.assign(b,{x:x+.6,y:.16,z,vx:0,vy:0,vz:0,owner:6,last:0,hold:0});M.ctl[0]=6;M.dead=null;M.state='play';M.tries++;
}
function drillOver(){if(!M.again)M.again=1.3}
function brain(p,dt,lv,chaser){
  const b=M.ball,me=M.men.indexOf(p),d=attack(p.team),mine=b.owner!==null&&M.men[b.owner].team===p.team,skill=human(p.team)?.92:lv.speed,top=6.6*skill*quick(p);
  p.think-=dt;
  if(b.owner===me){
    const gx=d*FX,far=Math.hypot(gx-p.x,p.z);let near=99,nz=0;for(const o of M.men)if(!o.off&&o.team!==p.team&&(o.x-p.x)*d>-1){const q=dist(o,p);if(q<near){near=q;nz=o.z}}
    if(p.think<0&&!p.pend){p.think=human(p.team)?.3:lv.think+Math.random()*.4;
      if(far<23&&Math.abs(p.z)<15&&(far<15||Math.random()<.4)){shoot(p,.45+Math.random()*.45,Math.random()-.5);return}
      if((near<3.2&&Math.random()<.7)||Math.random()<.14){pass(p,d,(Math.random()-.5)*1.4,far>45&&Math.random()<.2);return}}
    const dodge=near<4?(p.z>nz?1:-1)*.9:0;move(p,(gx-p.x),(-p.z*.5)+dodge*Math.abs(gx-p.x),top*.92,dt);return}
  if(chaser){const t=b.owner===null?clamp(dist(p,b)/12,0,1):.12,s=ahead(p,t);move(p,s.x-p.x,s.z-p.z,top,dt);
    if(b.owner!==null&&!mine&&p.think<0&&dist(p,b)<1.4){p.think=.7/lv.steal;tackle(p,human(p.team)?.7:lv.steal*.75)}return}
  // hold the shape, moving up and down with the ball
  const push=(mine?14:b.owner===null?0:-7)+coach(p.team).push;
  let x=p.fx*FX*.62+b.x*.55+d*push,z=p.fz*FZ*(mine?.95:.7)+b.z*(mine?.2:.4);
  if(mine&&p.i===6)x=d*Math.max(x*d,16);
  toward(p,clamp(x,-FX+4,FX-4),clamp(z,-FZ+2,FZ-2),dist(p,{x,z})>10?top*.95:top*.6,dt,.6);
}
function inputOf(team){
  if(team===0){const s=stickDir();return{x:s.x,z:s.z,sprint:down('sprint')}}
  return M.remote;
}
function update(dt){
  const b=M.ball,lv=LEVELS[M.opt?.level||set.level];M.msgT-=dt;M.goalShake=Math.max(0,M.goalShake-dt);
  if(M.drill&&M.state==='play'){M.time+=dt;if(M.time>=M.len){sfx('whistle');finish();return}
    M.idle=b.owner===null&&Math.hypot(b.vx,b.vz)<2?(M.idle||0)+dt:0;if(M.idle>1.3){M.idle=0;drillOver()}
    if(M.again){M.again-=dt;if(M.again<=0)drillBall()}}
  if(M.state==='goal'){M.celebrate-=dt;physics(dt);
    for(const p of M.men){if(p.team===M.scorer&&!p.gk){const s=M.men[M.hero];if(p===s)toward(p,attack(p.team)*(FX-8),FZ-5,6,dt,1);else toward(p,s.x,s.z,6,dt,1.6)}else move(p,0,0,0,dt)}
    if(M.celebrate<=0){M.state='play';if(M.golden){finish();return}if(M.drill)drillBall();else kickoff(1-M.scorer);sfx('whistle')}return}
  if(M.state!=='play')return;
  if(M.drill){}
  else if(!M.dead){M.time+=dt;
    if(M.time>=M.len&&!M.golden){sfx('whistle');
      if(M.half===1){M.half=2;M.time=0;kickoff(1);say('نهاية الشوط الأول',3)}
      else if(M.opt?.knockout&&M.score[0]===M.score[1]){M.golden=true;kickoff(Math.random()*2|0);say('تعادل! الهدف الذهبي',3)}else finish();return}}
  else{M.dead.t+=dt;const d=M.dead,p=M.men[d.taker];
    if((!human(d.team)&&d.t>1.2)||d.t>7){p.think=0;if(d.type==='corner')pass(p,-Math.sign(p.x),-Math.sign(p.z),true);else pass(p,attack(d.team),Math.random()-.5,d.type==='goalkick');M.dead=null;b.owner=d.taker}}
  // if your man is left far from the play, you are given the nearest one
  for(let t=0;t<2;t++){if(!human(t)||M.dead||(b.owner!==null&&M.men[b.owner].team===t))continue;const inp=inputOf(t),c=M.men[M.ctl[t]];
    if(Math.hypot(inp.x,inp.z)<.2&&dist(c,b)>13){let best=dist(c,b)-5;M.men.forEach((q,i)=>{if(q.team===t&&!q.gk&&dist(q,b)<best){best=dist(q,b);M.ctl[t]=i}})}}
  // who runs at the ball
  const chase=[null,null];
  for(let t=0;t<2;t++){let best=1e9;M.men.forEach((p,i)=>{if(p.off||p.team!==t||p.gk||p.down>0||(human(t)&&i===M.ctl[t]))return;const d=dist(p,b);if(d<best){best=d;chase[t]=i}});
    if(human(t)&&chase[t]!==null&&(b.owner===null?dist(M.men[M.ctl[t]],b)<best:false))chase[t]=null}
  // a pressing coach sends a second man
  let second=null;if(coach(0).press&&b.owner!==null&&M.men[b.owner].team===1){let best=1e9;M.men.forEach((p,i)=>{if(p.off||p.team||p.gk||i===chase[0]||i===M.ctl[0])return;const d=dist(p,b);if(d<best){best=d;second=i}})}
  M.men.forEach((p,i)=>{
    if(p.off)return;
    if(!M.drill)p.energy=Math.max(0,p.energy-dt*(p.v>7?.0042:p.v>2?.0017:.0004));
    p.noTouch=Math.max(0,p.noTouch-dt);if(p.kick>0)p.kick=Math.max(0,p.kick-dt);
    if(p.pend){p.pend.t-=dt;if(p.pend.t<=0)launch(p)}
    if(p.down>0){p.down-=dt;p.v=0;return}
    if(p.slide>0){p.slide-=dt;const s=p.slide>.25?10:3;p.x+=Math.sin(p.h)*s*dt;p.z+=Math.cos(p.h)*s*dt;p.v=0;slideHit(p);if(p.slide<=0)p.down=.35;return}
    if(M.dead){const d=M.dead;if(i===d.taker){p.v=0;return}
      if(p.gk){keeper(p,dt,lv);return}
      let x=p.fx*FX*.62+b.x*.5,z=p.fz*FZ*.8+b.z*.3;
      if(d.type==='corner'){const s=Math.sign(b.x);x=p.team===d.team?(p.i>2?s*(FX-6-p.i):s*(FX-30)):s*(FX-4-p.i*1.3);z=(p.i-3)*3}
      if(d.type==='goalkick')x=p.fx*FX*.75;
      if(d.type==='kickoff'){x=p.x;z=p.z}
      if(p.team!==d.team){const q=Math.hypot(x-b.x,z-b.z);if(q<8){const l=q||1;x=b.x+(x-b.x)/l*8;z=b.z+(z-b.z)/l*8}}
      toward(p,x,z,6,dt);return}
    if(human(p.team)&&i===M.ctl[p.team]){
      const inp=inputOf(p.team),m=Math.hypot(inp.x,inp.z),sprint=inp.sprint&&p.stam>.05&&m>.2;
      p.stam=clamp(p.stam+(sprint?-.13:.09)*dt,0,1);
      const top=(sprint?8.3:6.5)*(b.owner===i?.91:1)*quick(p);
      if(m>.15)move(p,inp.x,inp.z,top*Math.min(1,m*1.2),dt);
      else if(b.owner===null&&dist(p,b)<7){const s=ahead(p,dist(p,b)/14);toward(p,s.x,s.z,6,dt,.3)}else move(p,0,0,0,dt);
      return}
    if(p.gk){keeper(p,dt,lv);return}
    brain(p,dt,lv,i===chase[p.team]||i===second);
  });
  // players do not walk through each other
  for(let i=0;i<M.men.length;i++)for(let j=i+1;j<M.men.length;j++){const a=M.men[i],c=M.men[j];if(a.off||c.off)continue;const dx=c.x-a.x,dz=c.z-a.z,d=Math.hypot(dx,dz);
    if(d<.7&&d>.001){const k=(.7-d)/d/2;a.x-=dx*k;a.z-=dz*k;c.x+=dx*k;c.z+=dz*k}}
  if(!M.dead)physics(dt);
}
function slideHit(p){
  const b=M.ball;
  if(!p.hit&&Math.hypot(b.x-p.x-Math.sin(p.h)*.6,b.z-p.z-Math.cos(p.h)*.6)<1&&b.y<1){
    if(b.owner===null||!M.men[b.owner].gk){const o=b.owner!==null?M.men[b.owner]:null;if(o&&o.team!==p.team){o.down=.8;o.noTouch=1}p.hit=true;b.owner=null;b.vx=Math.sin(p.h)*11;b.vz=Math.cos(p.h)*11;b.last=p.team;sfx('kick')}}
  if(!p.hit)for(const o of M.men)if(!o.off&&o.team!==p.team&&!o.gk&&o.down<=0&&dist(o,p)<.8){ // man before ball: a foul
    o.down=1.2;p.hit=true;p.slide=0;p.down=.8;sfx('whistle');const x=clamp(o.x,-FX+13.5,FX-13.5),z=clamp(o.z,-FZ+1,FZ-1);place('free',o.team,x,z);break}
}
function finish(){M.state='end';say('',0);M.result={score:[...M.score],made:M.made,tries:M.tries,drill:M.drill}}
function goal(team){
  if(M.drill){M.made++;M.again=0}
  M.score[team]++;M.state='goal';M.celebrate=4.2;M.scorer=team;M.goalShake=.6;
  let h=M.ball.last===team?M.shooter:null;if(h===null||h===undefined||M.men[h].team!==team)h=team*7+6;M.hero=h;
  say('⚽ جووووون! '+TEAMS[team],4);sfx('roar');sfx('whistle');
}
function physics(dt){
  const b=M.ball;
  if(b.owner!==null){const p=M.men[b.owner];
    if(p.down>0){b.owner=null;return}
    const hands=p.gk&&Math.abs(b.x)>FX-13&&Math.abs(b.z)<16,reach=hands?.35:.55+(p.v>1?.22*Math.abs(Math.sin(p.walk*2.2)):0);
    const tx=p.x+Math.sin(p.h)*reach,tz=p.z+Math.cos(p.h)*reach,k=Math.min(1,dt*16);
    b.x+=(tx-b.x)*k;b.z+=(tz-b.z)*k;b.y+=((hands?1.05:.16)-b.y)*k;b.vx=Math.sin(p.h)*p.v;b.vz=Math.cos(p.h)*p.v;b.vy=0;b.spin+=p.v*dt/.16;b.last=p.team;M.shooter=b.owner;
    if(M.state==='play'&&!p.gk&&Math.abs(b.x)>FX&&Math.abs(b.z)<GOAL){goal(b.x>0?0:1);b.owner=null;return}
    if(M.state==='play'&&!p.pend){if(Math.abs(b.z)>FZ){place('kickin',1-p.team,b.x,Math.sign(b.z)*FZ)}else if(Math.abs(b.x)>FX&&Math.abs(b.z)>GOAL)outEnd()}
    return}
  const steps=Math.ceil(Math.hypot(b.vx,b.vz)*dt/.3)||1,h=dt/steps;
  for(let s=0;s<steps;s++){
    const px=b.x;b.x+=b.vx*h;b.z+=b.vz*h;b.y+=b.vy*h;b.vy-=GRAV*h;
    if(b.y<.16){b.y=.16;if(b.vy<-1.5){b.vy*=-.55;b.vx*=.86;b.vz*=.86}else b.vy=0}
    const v=Math.hypot(b.vx,b.vz);if(b.y<.2&&v>0){const n=Math.max(0,v-ROLL*h)/v;b.vx*=n;b.vz*=n}
    b.spin+=v*h/.16;
    if(M.state==='goal'){const s2=Math.sign(b.x);if(Math.abs(b.x)>FX+2){b.x=s2*(FX+2);b.vx*=-.15;b.vz*=.5}if(Math.abs(b.z)>GOAL-.15){b.z=Math.sign(b.z)*(GOAL-.15);b.vz*=-.2}continue}
    // posts and the bar
    if(Math.abs(px)<FX&&Math.abs(b.x)>=FX){
      const post=Math.abs(Math.abs(b.z)-GOAL)<.24&&b.y<BAR+.2,bar=Math.abs(b.y-BAR)<.22&&Math.abs(b.z)<GOAL;
      if(post||bar){b.vx*=-.55;b.x=Math.sign(b.x)*(FX-.05);if(bar)b.vy=b.y>BAR?3:-3;else b.vz+=Math.sign(Math.abs(b.z)-GOAL)*Math.sign(b.z)*3;sfx('post');continue}
      if(Math.abs(b.z)<GOAL&&b.y<BAR){goal(b.x>0?0:1);return}}
    if(Math.abs(b.z)>FZ+.2){place('kickin',1-b.last,b.x,Math.sign(b.z)*FZ);return}
    if(Math.abs(b.x)>FX+.2){outEnd();return}
    // anyone who can reach it
    for(let i=0;i<M.men.length;i++){const p=M.men[i];if(p.off||p.noTouch>0||p.down>0||p.slide>0||p.pend)continue;
      const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),gkArea=p.gk&&Math.abs(p.x)>FX-14;
      const flying=p.dive>DIVE-.6,reach=gkArea?(flying&&p.sure?1.6:p.dive>0?.6:.9):.85,height=gkArea?(flying||p.jump>0?BAR+.2:2.3):1.25;
      if(d>reach||b.y>height)continue;
      const fast=Math.hypot(b.vx,b.vz,b.vy);
      if(gkArea&&fast>23&&p.team!==b.last){b.vx*=-.3;b.vz=b.vz*.3+(Math.sign(dz)||1)*7;b.vy=3;b.last=p.team;p.noTouch=.5;sfx('kick');say('تصدي رهيب!',1.4);if(M.drill)drillOver();break}
      if(!gkArea&&fast>21&&p.team!==b.last){b.vx*=-.2;b.vz*=.4;b.vy=2;b.last=p.team;p.noTouch=.35;sfx('kick');break}
      if(gkArea&&fast>12&&p.team!==b.last)say('الحارس مسكها!',1.4);
      b.owner=i;b.hold=0;if(M.drill&&p.team===1&&!p.gk)drillOver();p.think=.25+Math.random()*.3;if(human(p.team)&&!p.gk)M.ctl[p.team]=i;return}
  }
}
function outEnd(){
  if(M.drill){drillOver();M.ball.vx=M.ball.vz=0;return}
  const b=M.ball,side=Math.sign(b.x),defends=side>0?1:0;
  if(b.last===defends)place('corner',1-defends,side*(FX-.3),(Math.sign(b.z)||1)*(FZ-.3));
  else place('goalkick',defends,side*(FX-5),(Math.sign(b.z)||1)*4);
}
// ---- what two phones tell each other ----
const tell=m=>{if(M.link)send({t:'f',...m})};
function snapshot(){
  const r=v=>Math.round(v*100)/100,b=M.ball;
  return{k:'st',p:M.men.flatMap(p=>[r(p.x),r(p.z),r(p.h),r(p.v),r(p.kick),r(p.slide),r(p.down),r(p.dive),p.side||1,r(p.jump||0)]),b:[r(b.x),r(b.y),r(b.z),b.owner,r(b.vx),r(b.vz)],
    s:M.score,tm:r(M.time),half:M.half,len:M.len,st:M.state,msg:M.msgT>0?M.msg:'',c:M.ctl,d:M.dead&&{team:M.dead.team,taker:M.dead.taker},sc:M.scorer,hr:M.hero,fx:M.fx.splice(0)};
}
function onMessage(m){
  if(!M||!M.link)return;
  if(M.link.host){
    M.link.seen=true;
    if(m.k==='in'){const n=v=>clamp(+v||0,-1,1);M.remote={x:n(m.x),z:n(m.z),sprint:!!m.sp}}
    else if(m.k==='act')act(1,String(m.a),clamp(+m.p||0,0,1),+m.x||0,+m.z||0);
    else if(m.k==='again'&&M.state==='end')rematch();
  }else if(m.k==='st'&&Array.isArray(m.p)){
    M.link.seen=true;
    M.men.forEach((p,i)=>{const [x,z,h,v,kick,slide,dn,dive,side,jump]=m.p.slice(i*10,i*10+10);if(p.to===undefined||Math.hypot(x-p.x,z-p.z)>5){p.x=x;p.z=z;p.h=h}p.to={x,z,h};Object.assign(p,{v,kick,slide,down:dn,dive,side,jump})});
    const b=M.ball;b.to={x:+m.b[0],y:+m.b[1],z:+m.b[2]};b.owner=m.b[3];b.vx=+m.b[4];b.vz=+m.b[5];
    Object.assign(M,{score:m.s,time:m.tm,half:m.half,len:m.len,state:m.st,ctl:m.c,dead:m.d,scorer:m.sc,hero:m.hr});M.msg=String(m.msg);M.msgT=m.msg?.5:0;
    for(const f of m.fx||[])if(SND[f])sfx(f);
  }
}
function follow(dt){ // the guest only shows what the host decides
  const k=Math.min(1,dt*14),b=M.ball;M.msgT-=dt;
  for(const p of M.men){if(!p.to)continue;p.x+=(p.to.x-p.x)*k;p.z+=(p.to.z-p.z)*k;p.h+=ang(p.to.h-p.h)*k;p.walk+=p.v*dt}
  if(b.to){b.x+=(b.to.x-b.x)*k;b.y+=(b.to.y-b.y)*k;b.z+=(b.to.z-b.z)*k;b.spin+=Math.hypot(b.vx,b.vz)*dt/.16}
}
function rematch(){const l=M.link;newMatch(l);sfx('whistle')}

// ---- drawing ----
function poseOf(p){
  if(p.slide>0||p.down>.3&&!p.gk)return['slide',0];
  if(M.state==='goal'&&p.team===M.scorer&&M.celebrate<2.6&&!p.gk)return['cheer',0];
  if(p.dive>0||p.jump>0)return['cheer',0];
  if(p.kick>0)return['kick',clamp(Math.floor((.42-p.kick)/.42*6)+1,0,5)];
  if(p.v<.4)return['idle',0];
  const run=p.v>3.2,n=run?10:12;return[run?'run':'walk',Math.floor(p.walk/(run?2.7:1.55)*n)%n];
}
function render(){
  const b=M.ball,night=set.night,sky=night?SKIES.night:SKIES.day;
  const [eye,target,fov]=camera();
  vp=mul(perspective(fov,W/H,.6,900),lookAt(eye,target));
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...hex(sky.sky),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.sky,hex(sky.sky));gl.uniform3fv(U.sun,night?[.95,.97,1.05]:sky.sun);gl.uniform1f(U.lit,night?.5:0);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,0);gl.uniform1f(U.design,0);gl.uniform1f(U.fog,0);
  drawGround(M.state==='goal');
  // shadows and the ring under your man
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  const mine=M.link&&!M.link.host?1:0;
  M.men.forEach((p,i)=>{if(p.off)return;glowDisc(p.x,p.z,.05,.55,.42,0,[0,0,0],.5);
    for(let t=0;t<2;t++)if(M.human[t]&&M.ctl[t]===i){const col=t===mine?[1,.85,.1]:[.3,.9,1];
      for(let k=0;k<24;k++){const a=k/24*6.283,c=(k+1)/24*6.283,P=(q,r)=>[p.x+Math.cos(q)*r,.06,p.z+Math.sin(q)*r];Q([P(a,.62),P(c,.62),P(c,.85),P(a,.85)],col,.95)}
      if(t===mine){const y=2.35;V(p.x,y,p.z,col,1);V(p.x-.28,y+.4,p.z,col,1);V(p.x+.28,y+.4,p.z,col,1)}}});
  aimLines(mine);
  glowDisc(b.x,b.z,.07,.2+b.y*.06,.18+b.y*.06,0,[0,0,0],.55);
  flush();gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);
  for(const p of M.men){
    if(p.off)continue;
    const [anim,frame]=poseOf(p),kit=(p.gk?'g':'k')+p.team+'s'+p.card.tone;let model=chain(T(p.x,0,p.z),RY(p.h));
    if(anim==='slide')model=chain(model,T(0,-.1,0),RX(-.75));
    if(p.dive>0&&p.gk){const t=DIVE-p.dive,u=p.dive<.3?p.dive/.3:Math.min(1,t/.2),face=Math.sin(p.h)>0?1:-1,
      up=t<.42?Math.sin(Math.PI*Math.min(1,t/.42)*.75)*Math.max(0,(p.diveY||1)-.7):Math.max(0,(p.diveY||1)-.7)*.7*Math.max(0,1-(t-.42)/.2),low=(p.diveY||1)<.8?.45:0;
      model=chain(T(p.x,up-low*u,p.z),RY(p.h),T(0,.9,0),RZ((p.side||1)*face*1.5*u),T(0,-.9,0))}
    else if(p.jump>0)model=chain(T(p.x,Math.sin((.55-p.jump)/.55*Math.PI)*.75,p.z),RY(p.h));
    put(personMesh('man_lo',anim,frame,kit),model);
  }
  const roll=chain(T(b.x,b.y,b.z),RY(Math.atan2(b.vx,b.vz)),RX(b.spin));
  hbox(roll,.27,.27,.27,'#f8f8f8');hbox(chain(roll,RY(.785)),.27,.2,.27,'#f8f8f8');hbox(chain(roll,RX(.785)),.2,.27,.27,'#f8f8f8');
  for(const [x,y,z] of [[.14,0,0],[-.14,0,0],[0,.14,0],[0,-.14,0],[0,0,.14],[0,0,-.14]])hbox(chain(roll,T(x,y,z)),x?.02:.1,y?.02:.1,z?.02:.1,'#181818');
  flushBoxes();
}
// ---- camera ----
const myside=()=>M&&M.link&&!M.link.host?1:0;
function camera(){
  const b=M.ball,shake=M.goalShake*Math.sin(performance.now()/28)*.5,c=M.cam;
  if(set.cam==='tv')return[[c.x+shake,13.2,c.z+18.6],[c.x,.4,c.z-.6],W/H>1.7?.62:.72];
  const d=attack(myside());
  return[[c.x-d*(10.5+c.far*.35),5.6+c.far*.22+shake,c.z],[c.x+d*7,.3,c.z],.86];
}
function follow3(dt){ // behind your man, pulled back far enough to keep the ball in front
  const b=M.ball,c=M.cam,d=attack(myside()),p=M.men[M.ctl[myside()]];
  if(set.cam==='tv'){c.x+=(clamp(b.x,-34,34)-c.x)*Math.min(1,dt*3.5);c.z+=(clamp(b.z*.7,-18,20)-c.z)*Math.min(1,dt*3);c.far=0;return}
  const back=d*Math.min(d*p.x,d*b.x),far=clamp(Math.abs(p.x-b.x)+Math.abs(p.z-b.z)*.5,0,24),z=p.z+clamp((b.z-p.z)*.5,-6,6);
  c.x+=(clamp(back,-FX+2,FX-6)-c.x)*Math.min(1,dt*4);c.z+=(z-c.z)*Math.min(1,dt*3.5);c.far+=(far-c.far)*Math.min(1,dt*2);
}
// the lines that show where the ball will go
function strip(x0,z0,x1,z1,col,al,w=.16,y=.09){const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz);if(l<.4)return;const ux=dx/l,uz=dz/l,nx=-uz*w,nz=ux*w;
  for(let s=(performance.now()/110)%1.4;s<l-.3;s+=1.4){const e=Math.min(s+.85,l);Q([[x0+ux*s+nx,y,z0+uz*s+nz],[x0+ux*e+nx,y,z0+uz*e+nz],[x0+ux*e-nx,y,z0+uz*e-nz],[x0+ux*s-nx,y,z0+uz*s-nz]],col,al)}}
function ring(x,z,r,col,al){for(let k=0;k<20;k++){const a=k/20*6.283,c=(k+1)/20*6.283,P=(q,s)=>[x+Math.cos(q)*s,.08,z+Math.sin(q)*s];Q([P(a,r),P(c,r),P(c,r+.18),P(a,r+.18)],col,al)}}
function aimLines(side){
  const b=M.ball;if(M.state!=='play')return;
  const i=M.ctl[side],p=M.men[i],mine=b.owner===i||(M.dead&&M.dead.taker===i);
  if(mine){const s=stickDir(),ax=Math.hypot(s.x,s.z)>.2?s.x:Math.sin(p.h),az=Math.hypot(s.x,s.z)>.2?s.z:Math.cos(p.h);
    if(M.charge){const d=attack(side),keeper=M.men[(1-side)*7],aim=Math.abs(s.z)>.35?Math.sign(s.z)*(GOAL-.7):(keeper.z>0?-1:1)*(GOAL-1.2);strip(b.x,b.z,d*FX,aim,[1,.35,.2],.95,.2);ring(d*FX,aim,.5,[1,.35,.2],.95)}
    else{const q=bestMate(p,ax,az,false);if(q){strip(b.x,b.z,q.x+Math.sin(q.h)*q.v*.5,q.z+Math.cos(q.h)*q.v*.5,[1,1,1],.8);ring(q.x,q.z,.7,[1,1,1],.85)}}}
  else if(b.owner===null){const v=Math.hypot(b.vx,b.vz);if(v<6)return;const t=b.y>.6||b.vy>1?(b.vy+Math.sqrt(b.vy*b.vy+2*GRAV*b.y))/GRAV:v/ROLL*.8;
    const x=clamp(b.x+b.vx*Math.min(t,1.6)*(b.y>.6?1:.75),-FX,FX),z=clamp(b.z+b.vz*Math.min(t,1.6)*(b.y>.6?1:.75),-FZ,FZ);strip(b.x,b.z,x,z,[1,.85,.2],.8,.12);ring(x,z,.45,[1,.85,.2],.8)}
}
// ---- buttons and the screen on top ----
function buttons(){
  const r=clamp(H*.105,30,52),side=M.link&&!M.link.host?1:0,b=M.ball;
  const has=b.owner===M.ctl[side]||(M.dead&&M.dead.taker===M.ctl[side])||(b.owner!==null&&M.men[b.owner].team===side);
  const X=W-r*1.45,Y=H-r*1.5;
  return[{id:has?'shoot':'slide',label:has?'تسديد':'تزحلق',x:X,y:Y,r:r*1.15,col:'#e0303c'},{id:has?'pass':'tackle',label:has?'تمرير':'قطع',x:X-r*2.35,y:Y+r*.35,r,col:'#1f9e55'},
    {id:has?'high':'switch',label:has?'عالية':'تبديل',x:X-r*1.75,y:Y-r*1.75,r:r*.9,col:'#1767b8'},{id:'sprint',label:'جري',x:X+r*.2,y:Y-r*2.35,r:r*.9,col:'#c87a10'}];
}
const down=id=>[...held.values()].some(h=>h.id===id);
function stickDir(){if(stick.id===null)return{x:0,z:0};if(set.cam==='tv'||!M)return{x:stick.x,z:stick.y};const d=attack(myside());return{x:-stick.y*d,z:stick.x*d}} // behind the player, up means forward
function panelButtons(){
  const w=Math.min(250,W*.5),x=W/2-w/2;
  const col=list=>list.map((b,i)=>({...b,x,y:H-(list.length-i)*46-10,w,h:40}));
  if(M.state==='end')return col(M.opt?.onEnd?[{id:'done',label:'المتابعة'}]:[{id:'again',label:'مباراة جديدة'},{id:'quit',label:'خروج'}]);
  if(M.pause&&M.picking)return col([...bench().map((c,i)=>({id:'sub',i,label:'دخّل '+c.name+' بدل '+M.men[outFor(c)].card.name})),{id:'back',label:'رجوع'}]);
  if(M.pause)return col([{id:'resume',label:'كمّل اللعب'},...(M.opt?.bench?.length&&M.subs?[{id:'subs',label:'🔁 التبديلات ('+M.subs+')'}]:[]),
    {id:'cam',label:set.cam==='tv'?'🎥 الكاميرا: من ورا اللاعب':'📺 الكاميرا: تلفزيون'},{id:'time',label:set.night?'☀️ خليها نهار':'🌙 خليها ليل'},{id:'quit',label:M.opt?.onEnd?'انسحب من المباراة':'اطلع من المباراة'}]);
  return[];
}
const bench=()=>(M.opt?.bench||[]).slice(0,3);
function outFor(c){let best=null,score=1e9;for(let i=0;i<7;i++){const p=M.men[i],s=p.energy+(p.card.pos===c.pos?0:p.gk||c.pos==='GK'?9:1);if(s<score){score=s;best=i}}return best}
function substitute(k){const c=bench()[k];if(!c||!M.subs)return;const i=outFor(c),p=M.men[i],old=p.card;if((c.pos==='GK')!==p.gk)return;M.opt.bench[M.opt.bench.indexOf(c)]=old;p.card=c;p.energy=1;M.subs--;say('تبديل: '+c.name+' دخل',2.5)}
function hud2(){
  const c=cx2;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  const txt=(t,x,y,s,col='#fff')=>{c.font='bold '+s+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=Math.max(2,s/7);c.strokeStyle='#000b';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,10):c.rect(x,y,w,h);c.fill()};
  // score
  box(W/2-130,6,260,32,'#0b1020d0');box(W/2-130,6,8,32,'#d4142a');box(W/2+122,6,8,32,'#1550d0');
  txt(TEAMS[0],W/2-76,22,12);txt(TEAMS[1],W/2+76,22,12);txt(M.score[0]+' - '+M.score[1],W/2,22,20,'#ffd86a');
  if(M.drill){box(W/2-90,40,180,20,'#000a');txt('⏱ '+Math.max(0,Math.ceil(M.len-M.time))+'  •  أهداف '+M.made+' من '+M.tries,W/2,50,12)}
  else{const min=M.golden?90:Math.floor((M.half-1)*45+M.time/M.len*45);box(W/2-28,40,56,18,'#000a');txt(M.golden?'ذهبي':min+"'",W/2,49,12)}
  // who you are playing with, and how tired he is
  {const me=M.men[M.ctl[myside()]];if(me.card.name){box(8,8,150,36,'#0b1020c0');txt(me.card.num+' · '+me.card.name,83,20,13);c.fillStyle='#333';c.fillRect(20,33,126,5);c.fillStyle=me.energy>.5?'#4cd964':me.energy>.25?'#ffd400':'#ff3b30';c.fillRect(20,33,126*me.energy,5)}}
  box(W-46,8,38,34,'#000a');txt('❚❚',W-27,25,14);
  if(M.link&&!M.link.seen)txt('مستني صاحبك...',W/2,H*.3,18,'#bfe9ff');
  if(M.msgT>0&&M.msg)txt(M.msg,W/2,H*.24,M.state==='goal'?34:18,'#ffd86a');
  const side=M.link&&!M.link.host?1:0;
  if(M.dead&&M.dead.team===side&&M.state==='play')txt('دوس تمرير أو تسديد',W/2,H*.32,14,'#bfffcf');
  // radar
  const rw=Math.min(120,W*.15),rh=rw*FZ/FX,rx=W/2-rw/2,ry=H-rh-8;box(rx-3,ry-3,rw+6,rh+6,'#0a3a18a0');
  c.strokeStyle='#ffffff80';c.lineWidth=1;c.strokeRect(rx,ry,rw,rh);c.beginPath();c.moveTo(W/2,ry);c.lineTo(W/2,ry+rh);c.stroke();
  const dot=(x,z,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(rx+(x/FX+1)*rw/2,ry+(z/FZ+1)*rh/2,r,0,7);c.fill()};
  M.men.forEach((p,i)=>p.off||dot(p.x,p.z,M.ctl[side]===i?3.6:2.4,M.ctl[side]===i?'#ffd400':p.team?'#3f7fff':'#ff3b4e'));dot(M.ball.x,M.ball.z,2.2,'#fff');
  if(M.state==='play'&&!M.pause){
    // stick
    const bx=stick.id===null?H*.24+10:stick.ox,by=stick.id===null?H*.72:stick.oy,R_=clamp(H*.15,40,70);
    c.strokeStyle='#ffffff90';c.lineWidth=2;c.fillStyle='#0004';c.beginPath();c.arc(bx,by,R_,0,7);c.fill();c.stroke();
    c.fillStyle='#ffffffb0';c.beginPath();c.arc(bx+(stick.id===null?0:stick.x*R_*.7),by+(stick.id===null?0:stick.y*R_*.7),R_*.42,0,7);c.fill();
    for(const b of buttons()){const on=down(b.id);c.fillStyle=b.col+(on?'ff':'b0');c.beginPath();c.arc(b.x,b.y,b.r*(on?.94:1),0,7);c.fill();c.strokeStyle='#ffffffc0';c.stroke();txt(b.label,b.x,b.y,b.r*.42)}
    // stamina and shot power
    const me=M.men[M.ctl[side]],s=project(me.x,2.9,me.z);
    if(s){if(M.charge){const u=power();box(s[0]-30,s[1]-20,60,9,'#000a');box(s[0]-29,s[1]-19,Math.max(4,58*u),7,u>.8?'#ff3b30':u>.45?'#ffd400':'#4cd964')}
      else if(me.stam<.98){box(s[0]-20,s[1]-12,40,5,'#000a');c.fillStyle='#4cd964';c.fillRect(s[0]-19,s[1]-11,38*(me.stam??1),3)}}
  }
  const list=panelButtons();
  if(list.length){c.fillStyle='#000a';c.fillRect(0,0,W,H);
    const top=list[0].y;
    if(M.state==='end'){const [a,b]=M.score,me=side?b:a,other=side?a:b;
      if(M.drill){txt('انتهى التدريب',W/2,top-90,24,'#ffd86a');txt('سجّلت '+M.made+' من '+M.tries,W/2,top-50,20)}
      else{txt(me>other?'🏆 كسبت!':me<other?'خسرت المرة دي':'تعادل',W/2,top-90,28,'#ffd86a');txt(TEAMS[0]+' '+a+' - '+b+' '+TEAMS[1],W/2,top-48,18)}}
    else txt(M.picking?'اختار البديل':'المباراة واقفة',W/2,top-24,20);
    for(const b of list){box(b.x,b.y,b.w,b.h,b.id==='quit'?'#c03040':'#4a37a8');txt(b.label,W/2,b.y+b.h/2,16)}}
}
const power=()=>clamp((performance.now()-M.charge.t)/850,0,1);
function press(id){
  if(id==='sprint')return;
  if(id==='shoot'){M.charge={t:performance.now()};return}
  send2(id,0);
}
function send2(name,pow){
  const s=stickDir();
  if(M.link&&!M.link.host)tell({k:'act',a:name,p:pow,x:s.x,z:s.z});else act(0,name,pow,s.x,s.z);
}
function touch(e){const r=hudc.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
function onDown(e){
  e.preventDefault();if(!M)return;const [x,y]=touch(e);try{hudc.setPointerCapture(e.pointerId)}catch(err){}
  const list=panelButtons();
  if(list.length){const b=list.find(b=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h);if(!b)return;
    if(b.id==='resume')M.pause=false;else if(b.id==='time'){set.night=!set.night;save2()}else if(b.id==='quit')quit();
    else if(b.id==='done')quit();else if(b.id==='cam'){set.cam=set.cam==='tv'?'third':'tv';save2()}
    else if(b.id==='subs')M.picking=true;else if(b.id==='back')M.picking=false;else if(b.id==='sub'){substitute(b.i);M.picking=false;M.pause=false}
    else if(M.link&&!M.link.host)tell({k:'again'});else rematch();return}
  if(x>W-60&&y<52){M.pause=true;M.picking=false;M.charge=null;held.clear();stick.id=null;return}
  const b=buttons().find(b=>Math.hypot(x-b.x,y-b.y)<b.r*1.15);
  if(b){held.set(e.pointerId,{id:b.id});press(b.id);return}
  if(x<W*.45&&stick.id===null){stick.id=e.pointerId;stick.ox=x;stick.oy=y;stick.x=stick.y=0}
}
function onMove(e){
  if(e.pointerId!==stick.id)return;const [x,y]=touch(e),R_=clamp(H*.15,40,70),dx=(x-stick.ox)/R_,dy=(y-stick.oy)/R_,l=Math.max(1,Math.hypot(dx,dy));stick.x=dx/l;stick.y=dy/l;
}
function onUp(e){
  if(e.pointerId===stick.id){stick.id=null;stick.x=stick.y=0}
  const h=held.get(e.pointerId);if(!h)return;held.delete(e.pointerId);
  if(M&&M.charge&&h.id==='shoot'){const u=power();M.charge=null;send2('shoot',u)}
}
// ---- running it ----
function loop(t){
  if(!live)return;raf2=requestAnimationFrame(loop);const dt=Math.min(.05,(t-last2)/1000||.016);last2=t;
  if(document.hidden)return;step(dt);render();hud2();
}
function step(dt){
  const guest=M.link&&!M.link.host;
  if(guest){follow(dt);M.sent-=dt;if(M.sent<=0){M.sent=.07;const s=stickDir();tell({k:'in',x:s.x,z:s.z,sp:down('sprint')})}}
  else{
    if(!M.pause&&(!M.link||M.link.seen))update(dt);
    if(M.link){M.sent-=dt;if(M.sent<=0){M.sent=.066;tell(snapshot())}}
  }
  follow3(dt);
}
function size(){resize();hudc.width=W*dpr;hudc.height=H*dpr;hudc.style.width=W+'px';hudc.style.height=H+'px'}
function start(link,opt){
  if(!setup()){R('info').textContent='الموبايل ما بيدعم الرسوم 3D';return}
  if(!hudc){hudc=document.createElement('canvas');hudc.id='ballhud';hudc.style.cssText='position:absolute;top:0;left:0;display:block;z-index:2';R('race').appendChild(hudc);cx2=hudc.getContext('2d');
    hudc.addEventListener('pointerdown',onDown);hudc.addEventListener('pointermove',onMove);for(const n of ['pointerup','pointercancel','lostpointercapture'])hudc.addEventListener(n,onUp)}
  field||=stadium();models();roomOff();
  live=true;R('menu').hidden=true;R('game').hidden=true;R('race').hidden=false;hud.hidden=true;hudc.hidden=false;R('raceend').hidden=true;R('racepanel').hidden=true;R('phone').hidden=true;R('racegarage').hidden=true;
  App.fullscreen?.(true);held.clear();stick.id=null;newMatch(link,opt);size();
  crowd=snd('crowd',.22,true);sfx('whistle');say(opt?.drill?(opt.drill==='shoot'?'سجّل أكبر عدد من الأهداف':'راوغ المدافعين وسجّل'):link?(link.host?'إنت الأحمر':'إنت الأزرق'):TEAMS[0]+' ضد '+TEAMS[1],3);
  cancelAnimationFrame(raf2);last2=performance.now();raf2=requestAnimationFrame(loop);
}
function stop(){
  if(!live)return;live=false;cancelAnimationFrame(raf2);crowd?.stop();crowd=null;M=null;held.clear();
  R('race').hidden=true;hud.hidden=false;if(hudc)hudc.hidden=true;App.fullscreen?.(false);
}
function quit(){const linked_=M.link,opt=M.opt,result=M.result||null;stop();if(linked_)reset();R('menu').hidden=false;opt?.onEnd?.(result)}
const save2=()=>{try{localStorage.setItem('ball',JSON.stringify(set))}catch(e){}};
// the club room: your own players standing in the stadium behind the menu
let roomCards=null,roomRaf=0;
function roomOff(){cancelAnimationFrame(roomRaf);roomCards=null}
function roomDraw(t){
  if(!roomCards)return;roomRaf=requestAnimationFrame(roomDraw);
  if(document.hidden)return;const night=true,sky=SKIES.night,a=Math.sin(t/5200)*.16;
  resize();vp=mul(perspective(.7,W/H,.3,900),lookAt([2.1+Math.sin(a)*7,1.75,Math.cos(a)*7],[2.1,.95,0]));
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...hex('#0c1430'),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,[0,1.9,8]);gl.uniform3fv(U.sky,hex('#0c1430'));gl.uniform3fv(U.sun,[1.02,1.02,1.08]);gl.uniform1f(U.lit,.45);
  gl.disable(gl.BLEND);gl.depthMask(true);for(const u of ['flat_','shine','design','fog'])gl.uniform1f(U[u],0);
  drawGround(false);
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  const spots=[[-2.9,.5,.25],[-1.6,-.6,.1],[-.5,.4,-.05]];spots.forEach(([x,z])=>glowDisc(x,z,.05,.6,.45,0,[0,0,0],.5));flush();gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);
  spots.forEach(([x,z,h],i)=>{const card=roomCards[i];if(card)put(personMesh('man','idle',0,(card.pos==='GK'?'g0':'k0')+'s'+card.tone),chain(T(x,0,z),RY(h)))});
}
function room(cards){
  if(!cards){roomOff();if(!live){R('race').hidden=true;hud.hidden=false;R('menu').hidden=false;App.fullscreen?.(false)}return}
  if(!setup())return;field||=stadium();models();
  R('menu').hidden=true;R('game').hidden=true;R('race').hidden=false;hud.hidden=true;if(hudc)hudc.hidden=true;for(const id of ['raceend','racepanel','phone','racegarage'])R(id).hidden=true;
  App.fullscreen?.(true);const running=roomCards;roomCards=cards;if(!running)roomRaf=requestAnimationFrame(roomDraw);
}
window.addEventListener('resize',()=>{if(live)size()});
window.ballRoom=room;window.ballMenu=()=>{};
window.ballStart=opt=>start(null,opt);
window.ballSet=(k,v)=>{if(k===undefined)return set;set[k]=v;save2()};
window.ballLink=host=>{
  if(live&&M.link)return;
  start({host,seen:false});
  if(!host){const l=M.link;const hello=()=>{if(M&&M.link===l&&!l.seen){tell({k:'in',x:0,z:0});setTimeout(hello,800)}};hello()}
};
window.ballMessage=onMessage;
window.ballEnd=()=>{if(live&&M.link){stop();R('menu').hidden=false}};
const back2=window.appBack;window.appBack=()=>{if(!live)return back2();if(M.pause||M.state==='end')quit();else M.pause=true};
const hidden2=window.appHidden;window.appHidden=()=>{if(live){crowd?.stop();crowd=null;if(!M.link)M.pause=true}hidden2?.()};
window.ballState=()=>M;window.ballDraw=()=>{render();hud2()};window.ballStep=(dt,n=1)=>{for(let i=0;i<n&&M;i++)step(dt)};window.ballAct=act;
})();
