// ==== football: 7 against 7 in a stadium. Inlined inside race.js, so it draws with the same engine ====
(()=>{
const FX=45,FZ=29,GOAL=4,BAR=2.6,GRAV=9.8,ROLL=4.2;
const FORM=[[-.95,0],[-.56,-.45],[-.56,.45],[-.12,-.66],[-.2,0],[-.12,.66],[.28,0]]; // for the side that attacks towards +x
const LEVELS={easy:{name:'سهل',speed:.84,think:.55,save:.62,steal:.45},mid:{name:'متوسط',speed:.93,think:.32,save:.8,steal:.8},hard:{name:'صعب',speed:1,think:.16,save:.95,steal:1.15}};
const TEAMS=['الأحمر','الأزرق'];
let M=null,live=false,raf2=0,last2=0,field=null,hudc=null,cx2=null,crowd=null;
const set=Object.assign({level:'mid',half:150,night:false},(()=>{try{return JSON.parse(localStorage.getItem('ball'))||{}}catch(e){return{}}})());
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
  // stands full of people
  const shirts=['#d4142a','#d4142a','#1550d0','#1550d0','#f2f2f2','#ffd400','#22252c','#1f9e6a','#e0479e'],skin=['#c98e66','#8a5a3a','#e2b28c','#6a4028'];
  const seat=(x,y,z,nx,nz)=>{if(rand()<.12)return;box(x,y,z,.5,.62,.5,shirts[rand()*shirts.length|0]);box(x-nx*.02,y+.62,z-nz*.02,.3,.3,.3,skin[rand()*4|0])};
  for(let r=0;r<9;r++){const z=-FZ-6-r*1.5,y=1+r*.8;box(0,0,z,FX*2+14,y,1.5,r%2?'#8a8e98':'#767a86');for(let x=-FX-6;x<=FX+6;x+=.95)seat(x,y,z,0,-1)}
  box(0,0,-FZ-20,FX*2+16,13,1,'#3a3e4c');box(0,13,-FZ-15,FX*2+16,.5,12,'#c8ccd6');
  for(const s of [-1,1]){
    for(let r=0;r<7;r++){const x=s*(FX+8+r*1.5),y=1+r*.8;box(x,0,0,1.5,y,FZ*2+2,r%2?'#8a8e98':'#767a86');for(let z=-FZ;z<=FZ;z+=.95)seat(x,y,z,s,0)}
    box(s*(FX+19),0,0,1,10,FZ*2+4,'#3a3e4c');
    for(const z of [-FZ-14,FZ+6]){const x=s*(FX+12);box(x,0,z,.6,22,.6,'#9aa0aa');box(x,22,z,4,2,.5,'#fff6d0',1)}
  }
  box(0,0,FZ+3.4,FX*2+10,.55,.3,'#20242c'); // the near side stays low so it never hides the game
  return buffer(g.d);
}

// ---- a match ----
function newMatch(link){
  const men=[];
  for(let team=0;team<2;team++)FORM.forEach(([fx,fz],i)=>men.push({team,i,x:0,z:0,h:team?-1.5708:1.5708,v:0,walk:Math.random()*5,fx:team?-fx:fx,fz:team?-fz:fz,
    gk:i===0,stam:1,noTouch:0,kick:0,slide:0,down:0,dive:0,think:Math.random()}));
  M={men,ball:{x:0,y:.16,z:0,vx:0,vy:0,vz:0,owner:null,last:0,spin:0,hold:0},score:[0,0],time:0,half:1,len:set.half,dead:null,msg:'',msgT:0,
    ctl:[6,13],human:[true,!!link],link,cam:{x:0,z:0},state:'play',celebrate:0,pause:false,fx:[],sent:0,got:0,remote:{x:0,z:0,sprint:false},charge:null,goalShake:0};
  kickoff(0);
}
const say=(t,s=2)=>{M.msg=t;M.msgT=s};
const attack=team=>team?-1:1;
function kickoff(team){
  for(const p of M.men){const d=attack(p.team);let x=p.fx*FX*(p.gk?1:.9),z=p.fz*FZ;if(!p.gk&&x*d>-1)x=-d*(1.5+Math.abs(p.fz)*2);
    Object.assign(p,{x,z,h:d>0?1.5708:-1.5708,v:0,kick:0,slide:0,down:0,dive:0,pend:null})}
  const taker=M.men[team*7+6];taker.x=-attack(team)*.7;taker.z=0;
  const mate=M.men[team*7+4];mate.x=-attack(team)*3;mate.z=3;
  place('kickoff',team,0,0,taker);M.ctl[team]=taker.i+team*7;M.ctl[1-team]=(1-team)*7+4;
}
function place(type,team,x,z,taker){ // the ball stops and one man restarts play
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
  for(const q of M.men){if(q.team!==p.team||q===p)continue;const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1,cos=(dx*ax+dz*az)/(d*n);
    let open=20;for(const o of M.men)if(o.team!==p.team){const t=clamp(((o.x-p.x)*dx+(o.z-p.z)*dz)/(d*d),0,1);open=Math.min(open,Math.hypot(p.x+dx*t-o.x,p.z+dz*t-o.z))}
    const s=cos*3-Math.abs(d-(long?30:13))/(long?30:22)+(long?0:Math.min(open,3)/3)-(q.gk?1.2:0);if(s>score){score=s;best=q}}
  return best;
}
function pass(p,ax,az,high){
  const q=bestMate(p,ax,az,high);if(!q)return;const lead=high?1.1:.5,tx=clamp(q.x+Math.sin(q.h)*q.v*lead,-FX+1,FX-1),tz=clamp(q.z+Math.cos(q.h)*q.v*lead,-FZ+1,FZ-1);
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz)||1;
  if(high){const t=clamp(d/19,.85,2),v=d/t;release(p,dx/d*v,GRAV*t/2,dz/d*v)}
  else{const v=Math.min(24,Math.sqrt(36+2*ROLL*d));release(p,dx/d*v,0,dz/d*v,.06)}
  M.ctl[p.team]=M.men.indexOf(q);
}
function shoot(p,power,az){
  const d=attack(p.team),gx=d*FX,keeper=M.men[(1-p.team)*7];
  const aim=Math.abs(az)>.35?Math.sign(az)*(GOAL-.7):(keeper.z>0?-1:1)*(GOAL-1.2);
  const dx=gx-p.x,far=Math.hypot(dx,aim-p.z),err=(.02+far/900+(p.v>7?.03:0)+Math.max(0,power-.8)*.12)*(Math.random()-.5)*2;
  const a=Math.atan2(dx,aim-p.z)+err,v=17+15*power,t=far/v,height=.3+power*power*2.9;
  release(p,Math.sin(a)*v,clamp((height-.16)/t+GRAV*t/2,0,13),Math.cos(a)*v);
}
function act(team,name,power,ax,az){ // a button press from a human
  if(M.pause||M.state!=='play')return;
  const p=M.men[M.ctl[team]],b=M.ball,mine=b.owner===M.ctl[team]||(M.dead&&M.dead.taker===M.ctl[team]);
  if(Math.hypot(ax,az)<.2){ax=Math.sin(p.h);az=Math.cos(p.h)}
  if(p.down>0||p.slide>0)return;
  if(mine){
    if(p.pend)return;
    if(name==='shoot')shoot(p,power,az);else if(name==='pass')pass(p,ax,az,false);else if(name==='high')pass(p,ax,az,true);else return;
    if(M.dead){M.dead=null;b.owner=M.men.indexOf(p);if(name==='shoot'&&p.pend)b.y=.16}
    return}
  if(M.dead)return;
  if(name==='switch'){let best=1e9,j=M.ctl[team];M.men.forEach((q,i)=>{if(q.team===team&&!q.gk&&i!==M.ctl[team]){const d=dist(q,b);if(d<best){best=d;j=i}}});M.ctl[team]=j}
  else if(name==='slide'){p.slide=.75;p.h=Math.atan2(ax,az);p.hit=false}
  else if(name==='tackle')tackle(p,1);
  else if(name==='shoot'&&Math.hypot(b.x-p.x,b.z-p.z)<1.4&&b.owner===null&&b.y<2){shoot(p,power,az)} // first time shot
}
function tackle(p,skill){
  const b=M.ball;p.kick=.3;
  if(b.owner===null)return;const o=M.men[b.owner];if(o.team===p.team||o.gk)return;
  if(Math.hypot(b.x-p.x,b.z-p.z)<1.5){const front=Math.cos(Math.atan2(p.x-o.x,p.z-o.z)-o.h);
    if(Math.random()<(.45+front*.3)*skill){b.owner=null;b.vx=Math.sin(p.h)*5;b.vz=Math.cos(p.h)*5;b.last=p.team;o.noTouch=.6;sfx('kick')}else p.noTouch=.4}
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
  const b=M.ball,d=attack(p.team),gx=-d*FX,me=M.men.indexOf(p);
  if(b.owner===me){move(p,0,0,0,dt);p.h=d>0?1.5708:-1.5708;b.hold+=dt;if(b.hold>1.1&&!p.pend)pass(p,d,Math.random()-.5,b.hold>1.1&&Math.random()<.5);return}
  const coming=b.owner===null&&b.vx*-d>8&&Math.abs(b.x-gx)<32;
  if(coming&&!p.dive){const t=Math.max(0,(p.x-b.x)/b.vx),z=b.z+b.vz*t,y=b.y+b.vy*t-GRAV*t*t/2;
    if(t>0&&t<.75&&Math.abs(z)<GOAL+1){p.dive=.9;p.diveZ=clamp(z,-GOAL,GOAL);p.diveY=y;p.side=Math.sign(z-p.z)||1;p.sure=Math.random()<(human(p.team)?.85:lv.save)}}
  if(p.dive){p.dive=Math.max(0,p.dive-dt);if(p.dive>.2){const dz=p.diveZ-p.z;p.z+=clamp(dz,-1,1)*Math.min(Math.abs(dz),(p.sure?7.5:3.5)*dt)}p.v=0;return}
  if(!M.dead&&Math.abs(b.x-gx)<11&&Math.abs(b.z)<13&&b.owner===null&&Math.hypot(b.vx,b.vz)<9){toward(p,b.x,b.z,6.8,dt,.2);return}
  const out=clamp(Math.abs(b.x-gx)*.09,.8,3.6),dx=b.x-gx,l=Math.hypot(dx,b.z)||1;
  toward(p,gx+dx/l*out,clamp(b.z/l*out*1.6,-3,3),5.5,dt,.15);
}
const human=team=>M.human[team];
function brain(p,dt,lv,chaser){
  const b=M.ball,me=M.men.indexOf(p),d=attack(p.team),mine=b.owner!==null&&M.men[b.owner].team===p.team,skill=human(p.team)?.92:lv.speed,top=6.6*skill;
  p.think-=dt;
  if(b.owner===me){
    const gx=d*FX,far=Math.hypot(gx-p.x,p.z);let near=99,nz=0;for(const o of M.men)if(o.team!==p.team&&(o.x-p.x)*d>-1){const q=dist(o,p);if(q<near){near=q;nz=o.z}}
    if(p.think<0&&!p.pend){p.think=human(p.team)?.3:lv.think+Math.random()*.4;
      if(far<23&&Math.abs(p.z)<15&&(far<15||Math.random()<.4)){shoot(p,.45+Math.random()*.45,Math.random()-.5);return}
      if((near<3.2&&Math.random()<.7)||Math.random()<.14){pass(p,d,(Math.random()-.5)*1.4,far>45&&Math.random()<.2);return}}
    const dodge=near<4?(p.z>nz?1:-1)*.9:0;move(p,(gx-p.x),(-p.z*.5)+dodge*Math.abs(gx-p.x),top*.92,dt);return}
  if(chaser){const t=b.owner===null?clamp(dist(p,b)/12,0,1):.12,s=ahead(p,t);move(p,s.x-p.x,s.z-p.z,top,dt);
    if(b.owner!==null&&!mine&&p.think<0&&dist(p,b)<1.4){p.think=.7/lv.steal;tackle(p,human(p.team)?.7:lv.steal*.75)}return}
  // hold the shape, moving up and down with the ball
  const push=mine?14:b.owner===null?0:-7;
  let x=p.fx*FX*.62+b.x*.55+d*push,z=p.fz*FZ*(mine?.95:.7)+b.z*(mine?.2:.4);
  if(mine&&p.i===6)x=d*Math.max(x*d,16);
  toward(p,clamp(x,-FX+4,FX-4),clamp(z,-FZ+2,FZ-2),dist(p,{x,z})>10?top*.95:top*.6,dt,.6);
}
function inputOf(team){
  if(team===0){const s=stickDir();return{x:s.x,z:s.z,sprint:down('sprint')}}
  return M.remote;
}
function update(dt){
  const b=M.ball,lv=LEVELS[set.level];M.msgT-=dt;M.goalShake=Math.max(0,M.goalShake-dt);
  if(M.state==='goal'){M.celebrate-=dt;physics(dt);
    for(const p of M.men){if(p.team===M.scorer&&!p.gk){const s=M.men[M.hero];if(p===s)toward(p,attack(p.team)*(FX-8),FZ-5,6,dt,1);else toward(p,s.x,s.z,6,dt,1.6)}else move(p,0,0,0,dt)}
    if(M.celebrate<=0){M.state='play';kickoff(1-M.scorer);sfx('whistle')}return}
  if(M.state!=='play')return;
  if(!M.dead){M.time+=dt;
    if(M.time>=M.len){sfx('whistle');
      if(M.half===1){M.half=2;M.time=0;kickoff(1);say('نهاية الشوط الأول',3)}else{M.state='end';say('',0)}return}}
  else{M.dead.t+=dt;const d=M.dead,p=M.men[d.taker];
    if((!human(d.team)&&d.t>1.2)||d.t>7){p.think=0;if(d.type==='corner')pass(p,-Math.sign(p.x),-Math.sign(p.z),true);else pass(p,attack(d.team),Math.random()-.5,d.type==='goalkick');M.dead=null;b.owner=d.taker}}
  // if your man is left far from the play, you are given the nearest one
  for(let t=0;t<2;t++){if(!human(t)||M.dead||(b.owner!==null&&M.men[b.owner].team===t))continue;const inp=inputOf(t),c=M.men[M.ctl[t]];
    if(Math.hypot(inp.x,inp.z)<.2&&dist(c,b)>13){let best=dist(c,b)-5;M.men.forEach((q,i)=>{if(q.team===t&&!q.gk&&dist(q,b)<best){best=dist(q,b);M.ctl[t]=i}})}}
  // who runs at the ball
  const chase=[null,null];
  for(let t=0;t<2;t++){let best=1e9;M.men.forEach((p,i)=>{if(p.team!==t||p.gk||p.down>0||(human(t)&&i===M.ctl[t]))return;const d=dist(p,b);if(d<best){best=d;chase[t]=i}});
    if(human(t)&&chase[t]!==null&&(b.owner===null?dist(M.men[M.ctl[t]],b)<best:false))chase[t]=null}
  M.men.forEach((p,i)=>{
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
      const top=(sprint?8.3:6.5)*(b.owner===i?.91:1);
      if(m>.15)move(p,inp.x,inp.z,top*Math.min(1,m*1.2),dt);
      else if(b.owner===null&&dist(p,b)<7){const s=ahead(p,dist(p,b)/14);toward(p,s.x,s.z,6,dt,.3)}else move(p,0,0,0,dt);
      return}
    if(p.gk){keeper(p,dt,lv);return}
    brain(p,dt,lv,i===chase[p.team]);
  });
  // players do not walk through each other
  for(let i=0;i<M.men.length;i++)for(let j=i+1;j<M.men.length;j++){const a=M.men[i],c=M.men[j],dx=c.x-a.x,dz=c.z-a.z,d=Math.hypot(dx,dz);
    if(d<.7&&d>.001){const k=(.7-d)/d/2;a.x-=dx*k;a.z-=dz*k;c.x+=dx*k;c.z+=dz*k}}
  if(!M.dead)physics(dt);
}
function slideHit(p){
  const b=M.ball;
  if(!p.hit&&Math.hypot(b.x-p.x-Math.sin(p.h)*.6,b.z-p.z-Math.cos(p.h)*.6)<1&&b.y<1){
    if(b.owner===null||!M.men[b.owner].gk){const o=b.owner!==null?M.men[b.owner]:null;if(o&&o.team!==p.team){o.down=.8;o.noTouch=1}p.hit=true;b.owner=null;b.vx=Math.sin(p.h)*11;b.vz=Math.cos(p.h)*11;b.last=p.team;sfx('kick')}}
  if(!p.hit)for(const o of M.men)if(o.team!==p.team&&!o.gk&&o.down<=0&&dist(o,p)<.8){ // man before ball: a foul
    o.down=1.2;p.hit=true;p.slide=0;p.down=.8;sfx('whistle');const x=clamp(o.x,-FX+13.5,FX-13.5),z=clamp(o.z,-FZ+1,FZ-1);place('free',o.team,x,z);break}
}
function goal(team){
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
    for(let i=0;i<M.men.length;i++){const p=M.men[i];if(p.noTouch>0||p.down>0||p.slide>0||p.pend)continue;
      const dx=b.x-p.x,dz=b.z-p.z,d=Math.hypot(dx,dz),gkArea=p.gk&&Math.abs(p.x)>FX-14;
      const reach=gkArea?(p.dive>0&&p.sure?1.45:.9):.85,height=gkArea?(p.dive>0?BAR+.2:2.3):1.25;
      if(d>reach||b.y>height)continue;
      const fast=Math.hypot(b.vx,b.vz,b.vy);
      if(gkArea&&fast>23&&p.team!==b.last){b.vx*=-.3;b.vz=b.vz*.3+(Math.sign(dz)||1)*7;b.vy=3;b.last=p.team;p.noTouch=.5;sfx('kick');say('تصدي رهيب!',1.4);break}
      if(!gkArea&&fast>21&&p.team!==b.last){b.vx*=-.2;b.vz*=.4;b.vy=2;b.last=p.team;p.noTouch=.35;sfx('kick');break}
      if(gkArea&&fast>12&&p.team!==b.last)say('الحارس مسكها!',1.4);
      b.owner=i;b.hold=0;p.think=.25+Math.random()*.3;if(human(p.team)&&!p.gk)M.ctl[p.team]=i;return}
  }
}
function outEnd(){
  const b=M.ball,side=Math.sign(b.x),defends=side>0?1:0;
  if(b.last===defends)place('corner',1-defends,side*(FX-.3),(Math.sign(b.z)||1)*(FZ-.3));
  else place('goalkick',defends,side*(FX-5),(Math.sign(b.z)||1)*4);
}
// ---- what two phones tell each other ----
const tell=m=>{if(M.link)send({t:'f',...m})};
function snapshot(){
  const r=v=>Math.round(v*100)/100,b=M.ball;
  return{k:'st',p:M.men.flatMap(p=>[r(p.x),r(p.z),r(p.h),r(p.v),r(p.kick),r(p.slide),r(p.down),r(p.dive),p.side||1]),b:[r(b.x),r(b.y),r(b.z),b.owner,r(b.vx),r(b.vz)],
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
    M.men.forEach((p,i)=>{const [x,z,h,v,kick,slide,dn,dive,side]=m.p.slice(i*9,i*9+9);if(p.to===undefined||Math.hypot(x-p.x,z-p.z)>5){p.x=x;p.z=z;p.h=h}p.to={x,z,h};Object.assign(p,{v,kick,slide,down:dn,dive,side})});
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
  if(p.dive>0)return['cheer',0];
  if(p.kick>0)return['kick',clamp(Math.floor((.42-p.kick)/.42*6)+1,0,5)];
  if(p.v<.4)return['idle',0];
  const run=p.v>3.2,n=run?10:12;return[run?'run':'walk',Math.floor(p.walk/(run?2.7:1.55)*n)%n];
}
function render(){
  const b=M.ball,asp=W/H,night=set.night,sky=night?SKIES.night:SKIES.day,shake=M.goalShake*Math.sin(performance.now()/28)*.5;
  const eye=[M.cam.x+shake,13.2,M.cam.z+18.6],target=[M.cam.x,.4,M.cam.z-.6];
  vp=mul(perspective(asp>1.7?.62:.72,asp,1,600),lookAt(eye,target));
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...hex(sky.sky),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(prog);gl.uniformMatrix4fv(U.vp,false,vp);gl.uniform3fv(U.eye,eye);gl.uniform3fv(U.sky,hex(sky.sky));gl.uniform3fv(U.sun,night?[.95,.97,1.05]:sky.sun);gl.uniform1f(U.lit,night?.5:0);
  gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);gl.uniform1f(U.shine,0);gl.uniform1f(U.design,0);gl.uniform1f(U.fog,0);
  put(field,I);
  // shadows and the ring under your man
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);gl.depthMask(false);gl.uniform1f(U.flat_,1);
  const mine=M.link&&!M.link.host?1:0;
  M.men.forEach((p,i)=>{glowDisc(p.x,p.z,.05,.55,.42,0,[0,0,0],.5);
    for(let t=0;t<2;t++)if(M.human[t]&&M.ctl[t]===i){const col=t===mine?[1,.85,.1]:[.3,.9,1];
      for(let k=0;k<24;k++){const a=k/24*6.283,c=(k+1)/24*6.283,P=(q,r)=>[p.x+Math.cos(q)*r,.06,p.z+Math.sin(q)*r];Q([P(a,.62),P(c,.62),P(c,.85),P(a,.85)],col,.95)}
      if(t===mine){const y=2.35;V(p.x,y,p.z,col,1);V(p.x-.28,y+.4,p.z,col,1);V(p.x+.28,y+.4,p.z,col,1)}}});
  glowDisc(b.x,b.z,.07,.2+b.y*.06,.18+b.y*.06,0,[0,0,0],.55);
  flush();gl.disable(gl.BLEND);gl.depthMask(true);gl.uniform1f(U.flat_,0);
  for(const p of M.men){
    const [anim,frame]=poseOf(p),kit=(p.gk?'g':'k')+p.team;let model=chain(T(p.x,0,p.z),RY(p.h));
    if(anim==='slide')model=chain(model,T(0,-.1,0),RX(-.75));
    if(p.dive>0&&p.gk){const u=Math.min(1,(.9-p.dive)/.3),face=Math.sin(p.h)>0?1:-1;model=chain(T(p.x,u*clamp((p.diveY||1)-.9,0,.9),p.z),RY(p.h),T(0,.9,0),RZ((p.side||1)*face*1.35*u),T(0,-.9,0))}
    put(personMesh('man_lo',anim,frame,kit),model);
  }
  const roll=chain(T(b.x,b.y,b.z),RY(Math.atan2(b.vx,b.vz)),RX(b.spin));
  hbox(roll,.27,.27,.27,'#f8f8f8');hbox(chain(roll,RY(.785)),.27,.2,.27,'#f8f8f8');hbox(chain(roll,RX(.785)),.2,.27,.27,'#f8f8f8');
  for(const [x,y,z] of [[.14,0,0],[-.14,0,0],[0,.14,0],[0,-.14,0],[0,0,.14],[0,0,-.14]])hbox(chain(roll,T(x,y,z)),x?.02:.1,y?.02:.1,z?.02:.1,'#181818');
  flushBoxes();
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
function stickDir(){return stick.id===null?{x:0,z:0}:{x:stick.x,z:stick.y}}
function panelButtons(){
  const w=Math.min(250,W*.5),x=W/2-w/2;
  if(M.state==='end')return[{id:'again',label:'مباراة جديدة',x,y:H*.56,w,h:42},{id:'quit',label:'خروج',x,y:H*.56+50,w,h:42}];
  if(M.pause)return[{id:'resume',label:'كمّل اللعب',x,y:H*.4,w,h:42},{id:'time',label:set.night?'☀️ خليها نهار':'🌙 خليها ليل',x,y:H*.4+50,w,h:42},{id:'quit',label:'اطلع من المباراة',x,y:H*.4+100,w,h:42}];
  return[];
}
function hud2(){
  const c=cx2;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
  const txt=(t,x,y,s,col='#fff')=>{c.font='bold '+s+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=Math.max(2,s/7);c.strokeStyle='#000b';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.beginPath();c.roundRect?c.roundRect(x,y,w,h,10):c.rect(x,y,w,h);c.fill()};
  // score
  box(W/2-130,6,260,32,'#0b1020d0');box(W/2-130,6,8,32,'#d4142a');box(W/2+122,6,8,32,'#1550d0');
  txt('الأحمر',W/2-82,22,14);txt('الأزرق',W/2+82,22,14);txt(M.score[0]+' - '+M.score[1],W/2,22,20,'#ffd86a');
  const min=Math.floor((M.half-1)*45+M.time/M.len*45);box(W/2-28,40,56,18,'#000a');txt(min+"'",W/2,49,12);
  box(W-46,8,38,34,'#000a');txt('❚❚',W-27,25,14);
  if(M.link&&!M.link.seen)txt('مستني صاحبك...',W/2,H*.3,18,'#bfe9ff');
  if(M.msgT>0&&M.msg)txt(M.msg,W/2,H*.24,M.state==='goal'?34:18,'#ffd86a');
  const side=M.link&&!M.link.host?1:0;
  if(M.dead&&M.dead.team===side&&M.state==='play')txt('دوس تمرير أو تسديد',W/2,H*.32,14,'#bfffcf');
  // radar
  const rw=Math.min(120,W*.15),rh=rw*FZ/FX,rx=W/2-rw/2,ry=H-rh-8;box(rx-3,ry-3,rw+6,rh+6,'#0a3a18a0');
  c.strokeStyle='#ffffff80';c.lineWidth=1;c.strokeRect(rx,ry,rw,rh);c.beginPath();c.moveTo(W/2,ry);c.lineTo(W/2,ry+rh);c.stroke();
  const dot=(x,z,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(rx+(x/FX+1)*rw/2,ry+(z/FZ+1)*rh/2,r,0,7);c.fill()};
  M.men.forEach((p,i)=>dot(p.x,p.z,M.ctl[side]===i?3.6:2.4,M.ctl[side]===i?'#ffd400':p.team?'#3f7fff':'#ff3b4e'));dot(M.ball.x,M.ball.z,2.2,'#fff');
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
    if(M.state==='end'){const [a,b]=M.score,me=side?b:a,other=side?a:b;
      txt(me>other?'🏆 كسبت!':me<other?'خسرت المرة دي':'تعادل',W/2,H*.24,28,'#ffd86a');txt('الأحمر '+a+' - '+b+' الأزرق',W/2,H*.4,20)}
    else txt('المباراة واقفة',W/2,H*.24,22);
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
    else if(M.link&&!M.link.host)tell({k:'again'});else rematch();return}
  if(x>W-60&&y<52){M.pause=true;M.charge=null;held.clear();stick.id=null;return}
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
  const b=M.ball;M.cam.x+=(clamp(b.x,-34,34)-M.cam.x)*Math.min(1,dt*3.5);M.cam.z+=(clamp(b.z*.7,-18,20)-M.cam.z)*Math.min(1,dt*3);
}
function size(){resize();hudc.width=W*dpr;hudc.height=H*dpr;hudc.style.width=W+'px';hudc.style.height=H+'px'}
function start(link){
  if(!setup()){R('info').textContent='الموبايل ما بيدعم الرسوم 3D';return}
  if(!hudc){hudc=document.createElement('canvas');hudc.id='ballhud';hudc.style.cssText='position:absolute;top:0;left:0;display:block;z-index:2';R('race').appendChild(hudc);cx2=hudc.getContext('2d');
    hudc.addEventListener('pointerdown',onDown);hudc.addEventListener('pointermove',onMove);for(const n of ['pointerup','pointercancel','lostpointercapture'])hudc.addEventListener(n,onUp)}
  field||=stadium();
  live=true;R('menu').hidden=true;R('game').hidden=true;R('race').hidden=false;hud.hidden=true;hudc.hidden=false;R('raceend').hidden=true;R('racepanel').hidden=true;R('phone').hidden=true;R('racegarage').hidden=true;
  App.fullscreen?.(true);held.clear();stick.id=null;newMatch(link);size();
  crowd=snd('crowd',.22,true);sfx('whistle');say(!link?'إنت الأحمر — هاجم ناحية اليمين':link.host?'إنت الأحمر':'إنت الأزرق — هاجم ناحية الشمال',3);
  cancelAnimationFrame(raf2);last2=performance.now();raf2=requestAnimationFrame(loop);
}
function stop(){
  if(!live)return;live=false;cancelAnimationFrame(raf2);crowd?.stop();crowd=null;M=null;held.clear();
  R('race').hidden=true;hud.hidden=false;if(hudc)hudc.hidden=true;App.fullscreen?.(false);
}
function quit(){const linked_=M.link;stop();if(linked_)reset();R('menu').hidden=false}
const save2=()=>{try{localStorage.setItem('ball',JSON.stringify(set))}catch(e){}};
function menu(){
  const chips=(box,list,key)=>{const e=R(box);e.textContent='';for(const [v,label] of list){const b=document.createElement('button');b.className='chip'+(set[key]===v?' sel':'');b.textContent=label;b.onclick=()=>{set[key]=v;save2();menu()};e.appendChild(b)}};
  chips('balllevel',Object.entries(LEVELS).map(([k,v])=>[k,v.name]),'level');
  chips('ballhalf',[[90,'شوط دقيقة ونص'],[150,'دقيقتين ونص'],[300,'خمسة دقايق']],'half');
  chips('ballnight',[[false,'☀️ نهار'],[true,'🌙 ليل']],'night');
}
window.addEventListener('resize',()=>{if(live)size()});
window.ballMenu=menu;
window.ballStart=()=>start(null);
window.ballLink=host=>{
  if(live&&M.link)return;
  start({host,seen:false});
  if(!host){const l=M.link;const hello=()=>{if(M&&M.link===l&&!l.seen){tell({k:'in',x:0,z:0});setTimeout(hello,800)}};hello()}
};
window.ballMessage=onMessage;
window.ballEnd=()=>{if(live&&M.link){stop();R('menu').hidden=false}};
const back2=window.appBack;window.appBack=()=>{if(!live)return back2();if(M.pause||M.state==='end')quit();else M.pause=true};
const hidden2=window.appHidden;window.appHidden=()=>{if(live){crowd?.stop();crowd=null;if(!M.link)M.pause=true}hidden2?.()};
window.ballState=()=>M;window.ballStep=(dt,n=1)=>{for(let i=0;i<n&&M;i++)step(dt)};window.ballAct=act;
})();
