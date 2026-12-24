const SIZE={xo:[3,3,3],c4:[7,6,4],race:[1,1,1]}; // columns, rows, in a row
function makeLines([w,h,n]){const out=[];for(let r=0;r<h;r++)for(let c=0;c<w;c++)for(const [dc,dr] of [[1,0],[0,1],[1,1],[-1,1]]){
  const x=c+dc*(n-1),y=r+dr*(n-1);if(x>=0&&x<w&&y<h)out.push([...Array(n).keys()].map(k=>(r+dr*k)*w+c+dc*k))}return out}
const LINES={xo:makeLines(SIZE.xo),c4:makeLines(SIZE.c4)};
const $=id=>document.getElementById(id);
const fresh=(g='xo')=>({g,b:Array(SIZE[g][0]*SIZE[g][1]).fill(''),turn:'X',start:'X',X:0,O:0});
// mode: local | bt | net ; me: X (host) or O (guest)
let s=fresh(),mode=null,me=null,linked=false,client=null,topic='',myId=Math.random().toString(36).slice(2),peer=null,friend='',cells=[];
const winner=()=>LINES[s.g].find(l=>s.b[l[0]]&&l.every(i=>s.b[i]===s.b[l[0]]));
const mark=v=>s.g==='c4'&&v?'●':v;

function move(i,who){
  if(!Number.isInteger(i)||i<0||i>=s.b.length||winner()||who!==s.turn)return false;
  if(s.g==='c4'){const [w,h]=SIZE.c4,c=i%w;let r=h-1;while(r>=0&&s.b[r*w+c])r--;if(r<0)return false;i=r*w+c}
  if(s.b[i])return false;
  s.b[i]=who;if(winner()){s[who]++;beep([523,659,784])}else{s.turn=who==='X'?'O':'X';beep([330])}draw();return true;
}
function newRound(){s.start=s.start==='X'?'O':'X';s.turn=s.start;s.b=s.b.map(()=>'');draw()}

function build(){
  $('board').textContent='';$('board').className=s.g;
  cells=s.b.map((_,i)=>{const e=document.createElement('button');
    e.onclick=()=>{if(mode!=='local'&&!linked)return;if(move(i,mode==='local'?s.turn:me))send({t:'move',i})};
    $('board').appendChild(e);return e});
}
function draw(){
  if(s.g==='race')return;
  if(cells.length!==s.b.length)build();
  const w=winner(),other=friend||'صاحبك';
  cells.forEach((e,i)=>{e.textContent=mark(s.b[i]);e.className='c '+s.b[i]+(w&&w.includes(i)?' win':'')});
  $('status').textContent=w?(mode==='local'?'اللاعب '+s.turn+' كسب!':s.turn===me?'إنت كسبت!':other+' كسب!'):s.b.every(Boolean)?'تعادل':mode==='local'?'دور اللاعب '+s.turn:s.turn===me?'دورك':'دور '+other;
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
  else if(m.t==='chat')say(friend||'صاحبك',String(m.text).slice(0,300));
  else if(m.t==='voice')App.play(m.data);
  else if(m.t==='state'&&me==='O'&&SIZE[m.s?.g]){s=m.s;if(s.g==='race'){$('game').hidden=true;window.raceLink(false)}else{window.raceEnd();show(true);draw()}}
  else if(m.t==='r')window.raceMessage(m);
  else if(m.t==='name'){friend=String(m.name).slice(0,20);draw()}
  else if(m.t==='bye')lost();
}
function connected(){linked=true;send({t:'name',name:myName()});$('info').textContent='متصلين ✅';if(s.g==='race'){$('cancel').hidden=true;window.raceLink(me==='X')}else{show(true);draw()}}
function lost(){linked=false;peer=null;stopTalk();if(s.g==='race'){window.raceEnd();reset()}$('info').textContent='الاتصال اتقطع. اضغط خروج وجرّب تاني'}
function show(playing){
  $('game').hidden=!playing;$('cancel').hidden=true;$('menu').hidden=playing;$('chat').hidden=mode==='local';
}
function reset(){
  stopTalk();
  if(mode==='net'&&client){if(linked)send({t:'bye'});client.end();client=null}
  if(mode==='bt')App.btClose();
  window.raceEnd?.();mode=me=peer=null;linked=false;friend='';s=fresh($('pick').value||'xo');cells=[];
  $('log').textContent='';$('devices').textContent='';$('info').textContent='';show(false);
}
function begin(m,who){reset();mode=m;me=who;$('cancel').hidden=m==='local'}

// Bluetooth
function onBt(event,data){
  if(mode!=='bt')return;
  if(event==='open'){if(me==='X')send({t:'state',s});connected()}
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

// Voice: tap to open, tap to close
let talking=false;
function onAudio(data){if(linked&&talking)send({t:'voice',data})}
function startTalk(){if(linked&&App.recStart()){talking=true;$('mic').className='on';$('mic').textContent='🎤 مفتوح'}}
function stopTalk(){if(talking){App.recStop();talking=false}$('mic').className='';$('mic').textContent='🎤 مقفول'}
$('mic').onclick=()=>talking?stopTalk():startTalk();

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

// Friends and online status
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ID=/^[a-z2-9]{10}$/;
let uid=load('uid',null);
if(!uid){const abc='abcdefghjkmnpqrstuvwxyz23456789';uid=[...crypto.getRandomValues(new Uint8Array(10))].map(n=>abc[n%abc.length]).join('');save('uid',uid)}
let friends=load('friends',[]),online={},invite=null,hidden=false;
const myName=()=>$('name').value.trim().slice(0,20)||'صاحبك';
const P='awab-xo-games/p/',I='awab-xo-games/i/';
const hub=mqtt.connect('wss://broker.emqx.io:8084/mqtt',{will:{topic:P+uid,payload:'0',qos:1,retain:true}});
const presence=v=>hub.publish(P+uid,v,{qos:1,retain:true});
function appHidden(){hidden=true;stopTalk();presence('0')}
function appShown(){hidden=false;presence('1')}
hub.on('connect',()=>{presence(hidden?'0':'1');hub.subscribe(I+uid);friends.forEach(f=>hub.subscribe(P+f.id))});
hub.on('message',(t,raw)=>{
  if(t.startsWith(P)){online[t.slice(P.length)]=String(raw)==='1';listFriends();return}
  let m;try{m=JSON.parse(raw)}catch(e){return}
  const f=friends.find(f=>f.id===m.from);
  if(!f||!/^\d{6}$/.test(m.code)||!SIZE[m.g])return;
  invite=m;$('invite').hidden=false;$('invitetext').textContent=f.name+' بيدعوك تلعب '+(m.g==='c4'?'أربعة في صف':m.g==='race'?'تحدي الصحاب (سباق)':'XO');
});
function listFriends(){
  $('friends').textContent='';
  friends.forEach(f=>{
    const row=document.createElement('p'),label=document.createElement('span'),play=document.createElement('button'),del=document.createElement('button');
    label.textContent=(online[f.id]?'🟢 ':'⚪ ')+f.name+(online[f.id]?' — متصل ':' — غير متصل ');
    play.textContent='العب';play.disabled=!online[f.id];
    play.onclick=()=>{const code=String(100000+Math.floor(Math.random()*900000));net(code,'X');
      hub.publish(I+f.id,JSON.stringify({from:uid,code,g:s.g}),{qos:1});
      $('info').textContent='بعت دعوة لـ '+f.name+'، مستنيه يقبل...'};
    del.textContent='✕';del.onclick=()=>{friends=friends.filter(x=>x!==f);save('friends',friends);hub.unsubscribe(P+f.id);listFriends()};
    row.appendChild(label);row.appendChild(play);row.appendChild(del);$('friends').appendChild(row);
  });
}
$('add').onclick=()=>{
  const id=$('fid').value.trim().toLowerCase(),name=$('fname').value.trim()||'صاحبي';
  if(!ID.test(id)||id===uid){$('info').textContent='الكود مش صح';return}
  if(!friends.some(f=>f.id===id)){friends.push({id,name});save('friends',friends);hub.subscribe(P+id)}
  $('fid').value=$('fname').value='';$('info').textContent='اتضاف. خليه يضيف كودك هو كمان';listFriends();
};
$('accept').onclick=()=>{if(invite){$('invite').hidden=true;openTab('play');openGame(invite.g);net(invite.code,'O');invite=null}};
$('refuse').onclick=()=>{invite=null;$('invite').hidden=true};
$('share').onclick=()=>App.share(uid);
$('myid').textContent=uid;$('name').value=load('name','');$('name').oninput=()=>save('name',$('name').value);
listFriends();

// Look and sound
let audio;
function beep(notes){try{audio=audio||new AudioContext();notes.forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.12;
  o.frequency.value=f;g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.11);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.12)})}catch(e){}}
function profile(){const n=$('name').value.trim();$('hello').textContent=n?'أهلاً '+n:'أهلاً بيك';$('avatar').textContent=n?[...n][0]:'؟'}
$('name').oninput=()=>{save('name',$('name').value);profile()};profile();
const tabs=[...document.querySelectorAll('nav button')],games=[...document.querySelectorAll('.games button[data-g]')];
const NAMES={run:'صيد الأورك',race:'تحدي الصحاب',xo:'XO',c4:'أربعة في صف'};
function showHub(yes){$('hub').hidden=!yes;$('modes').hidden=yes;if(yes)document.body.className=''}
function openGame(g){
  document.body.className='in g-'+g;$('gametitle').textContent=NAMES[g];
  for(const k in NAMES)$('logo-'+k).hidden=k!==g;
  $('runmenu').hidden=g!=='run';$('duo').hidden=g==='run';$('racemenu').hidden=g!=='race';$('localpanel').hidden=g==='race';
  if(g==='run')runInfo();else $('pick').value=g;
  if(g==='race')window.raceMenu();
  showHub(false);
}
$('toHub').onclick=()=>showHub(true);
function openTab(name){tabs.forEach(b=>{b.className=b.dataset.tab===name?'sel':'';$('tab-'+b.dataset.tab).hidden=b.dataset.tab!==name})}
tabs.forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
games.forEach(b=>b.onclick=()=>openGame(b.dataset.g));
$('cancel').onclick=reset;
function appBack(){if(mode)reset();else if($('tab-play').hidden)openTab('play');else if(!$('modes').hidden)showHub(true);else App.exit()}
$('raceplay').onclick=()=>window.raceStart();
