const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const $=id=>document.getElementById(id);
const fresh=()=>({b:Array(9).fill(''),turn:'X',start:'X',X:0,O:0});
// mode: local | bt | net ; me: X (host) or O (guest)
let s=fresh(),mode=null,me=null,linked=false,client=null,topic='',myId=Math.random().toString(36).slice(2),peer=null;
const winner=()=>lines.find(([a,b,c])=>s.b[a]&&s.b[a]===s.b[b]&&s.b[a]===s.b[c]);

function move(i,who){
  if(!Number.isInteger(i)||i<0||i>8||s.b[i]||winner()||who!==s.turn)return false;
  s.b[i]=who;if(winner())s[who]++;else s.turn=who==='X'?'O':'X';draw();return true;
}
function newRound(){s.start=s.start==='X'?'O':'X';s.turn=s.start;s.b=Array(9).fill('');draw()}

const cells=s.b.map((_,i)=>{const e=document.createElement('button');
  e.onclick=()=>{if(mode!=='local'&&!linked)return;if(move(i,mode==='local'?s.turn:me))send({t:'move',i})};
  $('board').appendChild(e);return e});
function draw(){
  const w=winner();
  cells.forEach((e,i)=>{e.textContent=s.b[i];e.className='c '+s.b[i]+(w&&w.includes(i)?' win':'')});
  $('status').textContent=w?'اللاعب '+s.turn+' كسب!':s.b.every(Boolean)?'تعادل':mode==='local'?'دور اللاعب '+s.turn:s.turn===me?'دورك ('+me+')':'دور صاحبك';
  $('score').textContent='X: '+s.X+'  |  O: '+s.O;
}

function send(m){
  if(mode==='bt')App.btSend(JSON.stringify(m));
  else if(mode==='net'&&client)client.publish(topic,JSON.stringify({...m,from:myId,to:peer}));
}
function say(who,text){
  const p=document.createElement('div');p.textContent=who+': '+text;$('log').appendChild(p);$('log').scrollTop=1e9;
}
function receive(m){
  if(m.t==='move')move(m.i,me==='X'?'O':'X');
  else if(m.t==='new')newRound();
  else if(m.t==='chat')say('صاحبك',String(m.text).slice(0,300));
  else if(m.t==='voice')App.play(m.data);
  else if(m.t==='state'&&me==='O'){s=m.s;draw()}
  else if(m.t==='bye')lost();
}
function connected(){linked=true;$('info').textContent='متصلين ✅';show(true);draw()}
function lost(){linked=false;peer=null;stopTalk();$('info').textContent='الاتصال اتقطع. اضغط خروج وجرّب تاني'}
function show(playing){
  $('game').hidden=!playing;$('menu').hidden=playing;$('chat').hidden=mode==='local';
}
function reset(){
  stopTalk();
  if(mode==='net'&&client){if(linked)send({t:'bye'});client.end();client=null}
  if(mode==='bt')App.btClose();
  mode=me=peer=null;linked=false;s=fresh();
  $('log').textContent='';$('devices').textContent='';$('info').textContent='';show(false);
}
function begin(m,who){reset();mode=m;me=who}

// Bluetooth
function onBt(event,data){
  if(mode!=='bt')return;
  if(event==='open'){connected();if(me==='X')send({t:'state',s})}
  else if(event==='msg'){try{receive(JSON.parse(data))}catch(e){}}
  else if(event==='closed'){if(linked)lost();else $('info').textContent='معرفتش أوصل. اتأكد إن صاحبك ضغط استضيف'}
  else $('info').textContent=data;
}

// Internet
function net(code,who){
  begin('net',who);topic='awab-xo-games/'+code;
  $('info').textContent='بوصل بالإنترنت...';
  const c=client=mqtt.connect('wss://broker.emqx.io:8084/mqtt',
    {will:{topic,payload:JSON.stringify({t:'bye',from:myId}),qos:0,retain:false}});
  c.on('connect',()=>{if(c!==client)return;c.subscribe(topic,()=>{
    if(me==='O'){send({t:'hello'});$('info').textContent='مستني صاحب الأوضة...'}
    else $('info').textContent='كود الأوضة: '+code+' — ابعته لصاحبك';
  })});
  c.on('message',(_,raw)=>{
    if(c!==client)return;
    let m;try{m=JSON.parse(raw)}catch(e){return}
    if(m.from===myId)return;
    if(m.t==='hello'){
      if(me==='X'&&(!peer||peer===m.from)){peer=m.from;send({t:'state',s});connected()}
      return;
    }
    if(me==='O'&&!peer&&m.t==='state'&&m.to===myId){peer=m.from;connected()}
    if(peer&&m.from===peer)receive(m);
  });
}

// Voice: hold to talk
let talking=false;
function onAudio(data){if(linked)send({t:'voice',data})}
function startTalk(){if(linked&&App.recStart()){talking=true;$('mic').className='on'}}
function stopTalk(){if(talking){App.recStop();talking=false}$('mic').className=''}
$('mic').onpointerdown=e=>{e.preventDefault();$('mic').setPointerCapture?.(e.pointerId);startTalk()};
$('mic').onpointerup=$('mic').onpointercancel=stopTalk;
$('mic').oncontextmenu=e=>e.preventDefault();

function chat(){const t=$('text').value.trim();if(!t||!linked)return;send({t:'chat',text:t});say('أنا',t);$('text').value=''}
$('send').onclick=chat;
$('text').onkeydown=e=>{if(e.key==='Enter')chat()};
$('local').onclick=()=>{begin('local',null);show(true);draw()};
$('again').onclick=()=>{if(mode==='local'||linked){newRound();send({t:'new'})}};
$('leave').onclick=reset;
$('bthost').onclick=()=>{begin('bt','X');$('info').textContent='مستني صاحبك... (خليه يضغط انضم)';App.btHost()};
$('btjoin').onclick=()=>{
  begin('bt','O');
  const list=JSON.parse(App.btList());
  if(list.length)$('info').textContent='اختار موبايل صاحبك';
  else if(!$('info').textContent)$('info').textContent='اقرن الموبايلين الأول من إعدادات البلوتوث';
  list.forEach(d=>{const b=document.createElement('button');b.textContent=d.name;
    b.onclick=()=>{$('info').textContent='بوصل...';App.btJoin(d.address)};$('devices').appendChild(b)});
};
$('nethost').onclick=()=>net(String(100000+Math.floor(Math.random()*900000)),'X');
$('netjoin').onclick=()=>{const c=$('code').value.trim();if(/^\d{6}$/.test(c))net(c,'O');else $('info').textContent='الكود 6 أرقام'};
