// ==== the football club: your name, squad, coach, market, cup and training ====
(()=>{
const byId=id=>document.getElementById(id);
const POS={GK:'حارس',DF:'دفاع',MF:'وسط',FW:'هجوم'},SLOTS=['GK','DF','DF','MF','MF','MF','FW'];
const STAT={pace:'السرعة',shot:'التسديد',pass:'التمرير',def:'الدفاع',keep:'الحراسة'};
// all the footballers are invented: name, position, pace, shot, pass, defence, keeping, skin, price
const PEOPLE_=[
 ['أيمن الجاك','GK',55,30,58,45,68,2],['مجدي بشير','DF',66,45,60,69,20,3],['وليد حمدان','DF',63,40,58,70,20,1],['سامر العوض','MF',70,62,70,55,20,2],['حسن الطيب','MF',68,60,72,58,20,0],['بكري نور','MF',72,61,66,52,20,3],['طارق مبارك','FW',74,70,60,30,20,2],
 ['منذر سالم','GK',50,25,50,40,62,0],['ياسين فضل','DF',60,38,55,64,20,2],['رامي الهادي','FW',70,64,55,28,20,1],
 ['نادر صديق','FW',86,78,66,32,20,3],['عادل كمال','FW',78,86,68,35,20,0],['فارس إدريس','FW',92,83,74,34,20,2],['زياد منصور','FW',80,92,76,40,20,1],
 ['قصي الأمين','MF',76,72,84,62,20,0],['مازن رشيد','MF',84,74,80,55,20,2],['أنس خليفة','MF',80,80,92,66,20,3],['شهاب الدين','MF',74,66,76,72,20,1],
 ['معتز جبريل','DF',78,48,70,84,20,3],['خالد صابر','DF',72,44,66,80,20,0],['إياد فيصل','DF',84,50,74,90,20,2],['براء عثمان','DF',70,40,62,76,20,1],
 ['ربيع الزين','GK',62,30,66,50,80,1],['صهيب نصر','GK',66,32,72,55,91,3],
];
const player=(p,i)=>{const [name,pos,pace,shot,pass,def,keep,tone,]=p;const c={id:i,name,pos,pace,shot,pass,def,keep,tone,num:[1,2,3,6,8,10,9,12,4,11,7,19,17,30,14,18,21,16,5,15,23,24,13,25][i]};return c};
const ALL=PEOPLE_.map(player);
const rating=c=>Math.round(c.pos==='GK'?c.keep*.8+c.pass*.2:c.pos==='DF'?c.def*.55+c.pace*.3+c.pass*.15:c.pos==='MF'?c.pass*.45+c.pace*.25+c.shot*.15+c.def*.15:c.shot*.5+c.pace*.35+c.pass*.15);
const price=c=>Math.round(Math.pow(Math.max(5,rating(c)-52),2)*3.4/50)*50+200;
const COACHES=[{name:'كابتن صالح',style:'متوازن',push:0,press:false,price:0},{name:'كابتن حامد',style:'هجومي: الفريق بيتقدم لقدام',push:8,press:false,price:1200},
  {name:'كابتن عمر',style:'دفاعي: الفريق بيرجع يقفل',push:-7,press:false,price:1000},{name:'كابتن ياسر',style:'ضغط: لاعبين بيهجمو على الكورة',push:3,press:true,price:2500}];
const CLUBS=[['نجوم النيل',60],['صقور مروي',64],['فرسان كسلا',68],['نمور كردفان',71],['أسود الجبل',74],['موج البحر الأحمر',78],['برق دبي',83]];
const ROUNDS=['ربع النهائي','نصف النهائي','النهائي'];

const fresh=()=>({name:'',team:'',coins:1500,own:[0,1,2,3,4,5,6,7,8,9],xi:[0,1,2,3,4,5,6],bonus:{},coaches:[0],coach:0,cup:null,cups:0,w:0,d:0,l:0});
let S=fresh(),view='home',pick=null,note='';
try{const o=JSON.parse(localStorage.getItem('club'));if(o&&Array.isArray(o.xi)&&o.xi.length===7)S=Object.assign(fresh(),o)}catch(e){}
const save=()=>{try{localStorage.setItem('club',JSON.stringify(S))}catch(e){}};
const card=id=>{const c={...ALL[id]},b=S.bonus[id]||{};for(const k in b)c[k]=Math.min(99,c[k]+b[k]);return c};
const bench=()=>S.own.filter(id=>!S.xi.includes(id));
const strength=()=>Math.round(S.xi.reduce((a,id)=>a+rating(card(id)),0)/7);
const others=base=>SLOTS.map((pos,i)=>{const r=()=>Math.round(base+(Math.random()-.5)*8);return{name:'',pos,num:[1,4,5,8,6,11,9][i],tone:Math.random()*4|0,pace:r(),shot:r(),pass:r(),def:r(),keep:r()}});

// ---- matches ----
function play(opp,strong,more,after){
  close_(false);
  window.ballStart({names:[S.team||'فريقي',opp],cards:[S.xi.map(card),others(strong)],bench:bench().map(card),coach:COACHES[S.coach],
    level:strong<66?'easy':strong<76?'mid':'hard',onEnd:r=>{after(r);save();open_()},...more});
}
function reward(r,win,draw,loss){
  if(!r){S.l++;note='انسحبت من المباراة';return false}
  const [a,b]=r.score,gain=a>b?win:a===b?draw:loss;S.coins+=gain;a>b?S.w++:a===b?S.d++:S.l++;note=(a>b?'فوز':a===b?'تعادل':'خسارة')+' '+a+' - '+b+'  •  +'+gain+' 🪙';return a>b;
}
function quick(){const [name,s]=CLUBS[Math.random()*CLUBS.length|0],base={easy:58,mid:70,hard:82}[window.ballSet().level];
  play(name,base,{level:window.ballSet().level},r=>{view='home';reward(r,300,120,60)})}
function cupNew(){const list=CLUBS.map((c,i)=>i).sort(()=>Math.random()-.5).slice(0,3).sort((a,b)=>CLUBS[a][1]-CLUBS[b][1]);S.cup={round:0,list,out:false};save();draw()}
function cupPlay(){
  const [name,s]=CLUBS[S.cup.list[S.cup.round]];
  play(name,s,{knockout:true},r=>{view='cup';
    if(reward(r,[500,800,2000][S.cup.round],0,80)){S.cup.round++;if(S.cup.round>2){S.cups++;S.cup=null;note='🏆 مبروك! إنت بطل دوري أبطال الصحاب  •  +2000 🪙'}}
    else S.cup.out=true});
}
function drill(kind){
  play('حارس التدريب',74,{drill:kind,len:kind==='shoot'?60:90,level:'mid',bench:[]},r=>{
    view='train';if(!r){note='وقفت التدريب';return}
    const who=S.xi[6],stat=kind==='shoot'?'shot':'pace',rate=r.tries?r.made/r.tries:0,gain=r.made*40;S.coins+=gain;
    let advice=rate>=.5?'ممتاز! إنت بتختار الزاوية صاح.':rate>=.25?'كويس. جرّب توجّه العصا للزاوية البعيدة من الحارس.':kind==='shoot'?'قرّب من المرمى، وما تطوّل ضغطة التسديد عشان الكورة ما تطير.':'ما تجري طوالي. غيّر الاتجاه لمن المدافع يقرّب منك.';
    if(r.made>=3){const b=S.bonus[who]||(S.bonus[who]={});if((b[stat]||0)<10){b[stat]=(b[stat]||0)+1;advice+=' '+ALL[who].name+' زادت عنده '+STAT[stat]+' +1.'}}
    note='سجّلت '+r.made+' من '+r.tries+'  •  +'+gain+' 🪙\nالمدرب: '+advice});
}

// ---- the screens ----
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const btn=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b};
const go=v=>{view=v;note='';pick=null;draw()};
function playerCard(c,extra,fn,sel){
  const b=btn('',fn,'pcard'+(sel?' sel':''));const top=el('div','ptop');top.append(el('b','',rating(c)),el('span','',POS[c.pos]));
  b.append(top,el('div','pname',c.name),el('div','pstats',c.pos==='GK'?'حراسة '+c.keep+' • تمرير '+c.pass:'سرعة '+c.pace+' • تسديد '+c.shot+' • '+(c.pos==='DF'?'دفاع '+c.def:'تمرير '+c.pass)));
  if(extra)b.append(el('div','pextra',extra));return b;
}
function body(){
  const box=el('div','cbody');
  if(view==='login'){
    box.classList.add('narrow');box.append(el('h2','','تسجيل الدخول'),el('p','','اسمك واسم ناديك بيتحفظو في تلفونك.'));
    const n=el('input');n.id='cname';n.placeholder='اسم اللاعب';n.maxLength=18;n.value=S.name||(typeof myName==='function'?myName():'')||'';
    const t=el('input');t.id='cteam';t.placeholder='اسم النادي';t.maxLength=16;t.value=S.team;
    box.append(n,t,btn('دخول',()=>{const name=n.value.trim();if(!name){n.focus();return}S.name=name;S.team=t.value.trim()||'نادي '+name;save();go('home')},'gold big'));
  }else if(view==='home'){
    box.classList.add('tiles');
    const tile=(icon,title,sub,fn,cls)=>{const b=btn('',fn,'tile '+(cls||''));b.append(el('i','',icon),el('b','',title),el('span','',sub));return b};
    box.append(tile('⚽','مباراة سريعة','ضد الكمبيوتر',()=>go('quick'),'wide green'),tile('🏆','دوري الأبطال',S.cups?'كاسات: '+S.cups:'٨ أندية',()=>go('cup'),'gold2'),
      tile('👕','فريقي والدكة','قوة '+strength(),()=>go('squad')),tile('🛒','سوق اللاعبين',S.coins+' 🪙',()=>go('market')),
      tile('🧠','المدرب',COACHES[S.coach].name,()=>go('coach')),tile('🎯','التدريب','تسديد ومراوغة',()=>go('train')),tile('🌍','مع صاحبك','إنترنت أو بلوتوث',()=>close_(true)));
  }else if(view==='quick'){
    box.classList.add('narrow');box.append(el('h2','','مباراة سريعة'));
    const chips=(key,list)=>{const row=el('div','chips');for(const [v,label] of list)row.append(btn(label,()=>{window.ballSet(key,v);draw()},'chip'+(window.ballSet()[key]===v?' sel':'')));return row};
    box.append(chips('level',[['easy','سهل'],['mid','متوسط'],['hard','صعب']]),chips('half',[[90,'شوط دقيقة ونص'],[150,'دقيقتين ونص'],[300,'خمسة دقايق']]),
      chips('night',[[false,'☀️ نهار'],[true,'🌙 ليل']]),chips('cam',[['third','🎥 من ورا اللاعب'],['tv','📺 تلفزيون']]),btn('▶ ابدأ',quick,'gold big'));
  }else if(view==='cup'){
    box.classList.add('narrow');box.append(el('h2','','🏆 دوري أبطال الصحاب'));
    if(!S.cup||S.cup.out){box.append(el('p','',S.cup?.out?'خرجت من البطولة. جرّب تاني.':'تلات مباريات: ربع النهائي، نصف النهائي، النهائي. لو اتعادلتو فيها هدف ذهبي.'),btn('بطولة جديدة',cupNew,'gold big'))}
    else{S.cup.list.forEach((id,i)=>{const row=el('div','crow'+(i===S.cup.round?' now':''));row.append(el('b','',ROUNDS[i]),el('span','',CLUBS[id][0]+' • قوة '+CLUBS[id][1]),el('span','',i<S.cup.round?'✅':i===S.cup.round?'⬅':'🔒'));box.append(row)});
      box.append(btn('▶ العب '+ROUNDS[S.cup.round],cupPlay,'gold big'))}
  }else if(view==='squad'){
    box.append(el('h2','','الأساسيين — قوة '+strength()),el('p','',pick===null?'المس لاعب من الدكة، وبعدها المس اللاعب الداير تبدله.':'هسي المس اللاعب الأساسي البيطلع.'));
    const grid=el('div','cgrid');S.xi.forEach((id,i)=>grid.append(playerCard(card(id),null,()=>{
      if(pick===null)return;if((card(pick).pos==='GK')!==(i===0)){note='الحارس بيتبدل بحارس بس';draw();return}S.xi[i]=pick;pick=null;note='';save();draw()})));
    box.append(grid,el('h2','','🪑 الدكة'));const b=el('div','cgrid');for(const id of bench())b.append(playerCard(card(id),null,()=>{pick=pick===id?null:id;note='';draw()},pick===id));box.append(b);
  }else if(view==='market'){
    box.append(el('h2','','🛒 سوق اللاعبين'),el('p','','رصيدك '+S.coins+' 🪙 — بتكسبه من المباريات والتدريب.'));
    const grid=el('div','cgrid');ALL.filter(c=>!S.own.includes(c.id)).sort((a,b)=>rating(a)-rating(b)).forEach(c=>grid.append(playerCard(c,'💰 '+price(c)+' 🪙',()=>{
      if(S.coins<price(c)){note='رصيدك ما بيكفي لـ'+c.name;draw();return}
      if(pick!==c.id){pick=c.id;note='المس تاني عشان تأكد شراء '+c.name;draw();return}
      S.coins-=price(c);S.own.push(c.id);pick=null;note='مبروك! '+c.name+' انضم ليك. تلقاه في الدكة.';save();draw()},pick===c.id)));box.append(grid);
  }else if(view==='coach'){
    box.classList.add('narrow');box.append(el('h2','','🧠 المدرب'));
    COACHES.forEach((c,i)=>{const row=el('div','crow'+(i===S.coach?' now':''));const info=el('div');info.append(el('b','',c.name),el('div','',c.style));
      const own=S.coaches.includes(i);row.append(info,btn(i===S.coach?'معاك ✅':own?'اختاره':'💰 '+c.price,()=>{
        if(!own){if(S.coins<c.price){note='رصيدك ما بيكفي';draw();return}S.coins-=c.price;S.coaches.push(i)}S.coach=i;note='';save();draw()},'gold'));box.append(row)});
  }else if(view==='train'){
    box.classList.add('narrow');box.append(el('h2','','🎯 التدريب'),el('p','','ضد لاعبين بيحركهم الكمبيوتر. سجّل ٣ أهداف أو أكتر عشان مهاجمك يتطور، والمدرب بيديك نصيحة.'),
      btn('تسديد على الحارس (دقيقة)',()=>drill('shoot'),'gold big'),btn('مراوغة المدافعين (دقيقة ونص)',()=>drill('dribble'),'gold big'));
  }
  return box;
}
function draw(){
  const root=byId('club');if(!root||root.hidden)return;
  const keep=root.querySelector('.cbody')?.dataset.view===view?root.querySelector('.cbody').scrollTop:0;
  root.textContent='';
  const bar=el('div','cbar');
  if(view==='login')bar.append(btn('✕ خروج',()=>close_(true),'cback'));
  else{bar.append(btn(view==='home'?'✕ خروج':'➜ رجوع',()=>view==='home'?close_(true):go('home'),'cback'));
    const who=btn('👤 '+S.name+' — '+S.team,()=>go('login'),'cwho');bar.append(who,el('span','ccoins',S.coins+' 🪙'))}
  root.append(bar);if(note)root.append(el('div','cnote',note));
  const b=body();b.dataset.view=view;root.append(b);b.scrollTop=keep;
  // the three best of your players stand in the room
  window.ballRoom(S.xi.map(card).sort((a,b)=>rating(b)-rating(a)).slice(0,3));
}
function open_(){
  byId('club').hidden=false;if(!S.name)view='login';draw();
}
function close_(leave){
  byId('club').hidden=true;if(leave){view='home';note='';window.ballRoom(null)}
}
window.ballClub=open_;
document.querySelector('[data-g=ball]').addEventListener('click',()=>{view='home';note='';open_()});
const back=window.appBack;window.appBack=()=>{if(byId('club').hidden)return back();if(view==='home'||view==='login')close_(true);else go('home')};
window.clubState=()=>S;
})();
