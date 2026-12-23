// Single-player runner: gather robots, pick gates, beat the orc warlord
(()=>{
const box=$('run'),cv=$('runcv'),c=cv.getContext('2d'),end=$('runend');
const bossImg=new Image();bossImg.src=window.BOSS;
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
const view=z=>{const k=1/(1+Math.max(z,-3)*.09);return{k,y:H*.14+(H*.66)*k}};
const sx=(x,k)=>W/2+x*W*.47*k;
function quad(x1,x2,z1,z2,color){const a=view(z1),b=view(z2);c.fillStyle=color;c.beginPath();
  c.moveTo(sx(x1,a.k),a.y);c.lineTo(sx(x2,a.k),a.y);c.lineTo(sx(x2,b.k),b.y);c.lineTo(sx(x1,b.k),b.y);c.fill()}
function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function text(t,x,y,size,color='#fff'){c.font='bold '+size+'px sans-serif';c.direction=/[\u0600-\u06FF]/.test(t)?'rtl':'ltr';c.textAlign='center';c.lineWidth=4;c.strokeStyle='#0009';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y)}
function robot(x,y,r){c.fillStyle='#2aa8ff';c.fillRect(x-r,y-r,r*2,r*1.8);dot(x,y-r*1.6,r*.8,'#bfe9ff');dot(x,y-r*1.6,r*.3,'#0b3b66')}
function orc(x,y,h){const w=h*(bossImg.width/bossImg.height||.64);c.drawImage(bossImg,x-w/2,y-h,w,h)}
const spot=i=>{const d=Math.sqrt(i),a=i*2.4;return[Math.cos(a)*d,Math.sin(a)*d]};

function draw(){
  const sky=c.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#0b0826');sky.addColorStop(.25,'#4a2f86');sky.addColorStop(1,'#10304d');
  c.fillStyle=sky;c.fillRect(0,0,W,H);
  for(let i=0;i<40;i++)dot((i*97)%W,(i*53)%(H*.3),1.2,'#fff8');
  quad(-1.08,1.08,-3,60,'#ffc94d');quad(-1,1,-3,60,'#3a3560');
  const shift=(G.time*7)%4;
  for(let z=-shift;z<50;z+=4)quad(-1,1,z,z+2,'#443e70');
  for(const it of [...G.items].reverse()){
    if(it.done||it.z>40)continue;
    const p=view(it.z),k=p.k;
    if(it.t==='gate')it.gates.forEach((g,i)=>{const x=i?.5:-.5,w=W*.44*k,h=H*.11*k;c.fillStyle=g.op==='-'?'#e8455fcc':'#2f9bffcc';c.fillRect(sx(x,k)-w/2,p.y-h,w,h);
      text((g.op==='x'?'×':g.op)+g.v,sx(x,k),p.y-h*.3,Math.max(10,38*k))});
    else if(it.t==='spike')for(let i=0;i<5;i++){const x=sx(it.side*(.12+i*.19),k),r=W*.04*k;c.fillStyle='#e6e8f2';c.beginPath();c.moveTo(x-r,p.y);c.lineTo(x,p.y-r*2.2);c.lineTo(x+r,p.y);c.fill()}
    else if(it.t==='shield')text('🛡️',sx(it.side*.5,k),p.y,44*k);
    else if(it.t==='foe'){[...Array(Math.min(30,Math.ceil(it.hp))).keys()].map(spot).sort((a,b)=>a[1]-b[1]).forEach(([a,b])=>orc(sx(a*.11,k),p.y+b*11*k,52*k));
      text(Math.ceil(it.hp),sx(0,k),p.y-88*k,Math.max(12,30*k),'#ff8a8a')}
    else{const h=H*.42*k,w=h*(bossImg.width/bossImg.height||.64),y=p.y-h+Math.sin(G.time*6)*4*k;c.drawImage(bossImg,sx(0,k)-w/2,y,w,h);
      text('أورك الحديد',sx(0,k),y-30*k-8,Math.max(12,24*k),'#ffc94d');text(Math.ceil(it.hp),sx(0,k),y-2,Math.max(14,30*k),'#ff8a8a')}
  }
  const p=view(0),px=sx(G.x,1);
  if(G.shot){const q=view(G.shot.z);c.strokeStyle='#ffe66d';c.lineWidth=2;
    for(let i=0;i<6;i++){const t=(G.time*2.5+i/6)%1,x=px+(i-2.5)*9,tx=sx(0,q.k),y=p.y-30;c.beginPath();c.moveTo(x+(tx-x)*t,y+(q.y-y)*t);c.lineTo(x+(tx-x)*(t+.06),y+(q.y-y)*(t+.06));c.stroke()}}
  const army=[...Array(Math.min(60,G.n)).keys()].map(spot).sort((a,b)=>a[1]-b[1]);
  army.forEach(([a,b])=>robot(px+a*11,p.y+b*9,6));
  if(G.shield){c.strokeStyle='#7ff';c.lineWidth=3;c.beginPath();c.arc(px,p.y-8,100,0,7);c.stroke()}
  text(G.n,px,p.y-95,28,'#8fd8ff');
  text('المرحلة '+prof.level,W/2,34,20,'#ffc94d');
}
function loop(t){
  if(!G)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;
  if(!G.over)update(dt);draw();
  if(!G.over)raf=requestAnimationFrame(loop);
}
function steer(e){if(G)G.tx=Math.max(-.75,Math.min(.75,(e.clientX/W-.5)*2.3))}
cv.onpointerdown=cv.onpointermove=steer;
function open(){
  $('menu').hidden=true;box.hidden=false;W=cv.width=innerWidth;H=cv.height=innerHeight;start();
}
function close(){cancelAnimationFrame(raf);G=null;box.hidden=true;$('menu').hidden=false;runInfo()}
$('runplay').onclick=open;$('runexit').onclick=close;$('runout').onclick=close;$('rungo').onclick=start;
$('buyarmy').onclick=()=>buy('army');$('buypower').onclick=()=>buy('power');
const back=appBack;appBack=()=>G?close():back();
window.runInfo=()=>{$('runinfo').textContent='المرحلة '+prof.level+'  •  🪙 '+prof.coins};
window.runState=()=>G;window.runStep=dt=>{if(!G.over)update(dt)};
})();
