'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const N=window.Native||{load:()=>localStorage.getItem('d')||'',save:j=>localStorage.setItem('d',j),canNotify:()=>false,systemDark:()=>true,requestPermission(){},openNotificationSettings(){},testNotification(){},bars(){},haptic(){},share(){},saveFile(){},openFile(){},chooseAutoBackup(){},stopAutoBackup(){},autoBackup:()=>'',takeImport:()=>'',canPinWidget:()=>false,pinWidget(){},shareImage(){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ACCENTS=['#7c5cff','#2f80ff','#00b894','#ff6b35','#e8438b','#d63a4a'];
const COLORS=['#7c5cff','#2f80ff','#00b894','#ffb020','#ff6b35','#e8438b','#d63a4a','#8b8fa6'];
const CATS=['Подписки','Связь','Интернет','Жильё','Транспорт','Здоровье','Другое'];
const ICONS=['💳','🎬','🎵','📱','🌐','🏠','💡','💧','🔥','🚗','🏋️','☁️','🎮','📚','💊','🐾','🏦','🛡️'];
const PRESETS=[['Кино и сериалы','🎬','#ffb020','Подписки'],['Домашний интернет','🌐','#2f80ff','Интернет'],['Мобильная связь','📱','#00b894','Связь'],['ЖКУ','🏠','#ff6b35','Жильё'],['Электричество','💡','#ffb020','Жильё'],['Музыка','🎵','#2f80ff','Подписки'],['Облако','☁️','#7c5cff','Подписки'],['Спортзал','🏋️','#e8438b','Здоровье']];
const UNITS={day:['день','дня','дней'],week:['неделя','недели','недель'],month:['месяц','месяца','месяцев'],year:['год','года','лет']};
const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const THEMES={
 midnight:{n:'Полночь',bg:'#0d0e14',card:'#171923',card2:'#212433',text:'#f2f3f8',mute:'#8b8fa6',accent:'#7c5cff'},
 amoled:{n:'AMOLED',bg:'#000000',card:'#0e0e11',card2:'#1b1b20',text:'#ffffff',mute:'#8a8a94',accent:'#2f80ff'},
 ocean:{n:'Океан',bg:'#06141f',card:'#0d2233',card2:'#163247',text:'#e8f6ff',mute:'#7fa3ba',accent:'#14b8d4'},
 forest:{n:'Лес',bg:'#0b1410',card:'#13221b',card2:'#1e3228',text:'#eef7f0',mute:'#85a392',accent:'#2fbf71'},
 sunset:{n:'Закат',bg:'#190e16',card:'#291824',card2:'#3a2433',text:'#fff1f3',mute:'#b8929f',accent:'#ff6b57'},
 mocha:{n:'Мокко',bg:'#17120f',card:'#241c17',card2:'#342a22',text:'#f8efe6',mute:'#a89686',accent:'#d99a5b'},
 light:{n:'Светлая',light:1,bg:'#f3f4f9',card:'#ffffff',card2:'#e9ebf3',text:'#171926',mute:'#6d718a',accent:'#7c5cff'},
 sakura:{n:'Сакура',light:1,bg:'#fdf1f5',card:'#ffffff',card2:'#f8e1e9',text:'#2b1822',mute:'#93707f',accent:'#e8438b'},
 lavender:{n:'Лаванда',light:1,bg:'#f2effd',card:'#ffffff',card2:'#e6e0fa',text:'#1f1933',mute:'#756d95',accent:'#8257e5'}};
const HERO={style:'gradient',c1:'',c2:'',metric:'left',deco:'rings',size:'normal',chips:true};
const DEF={onboarded:false,budget:0,glass:false,askedName:false,theme:'system',accent:ACCENTS[0],anim:true,haptic:true,currency:'₽',name:'',time:'10:00',days:[3,1,0],overdue:true,notify:true};

/* ---------- даты: целое число дней от 1970-01-01 ---------- */
const toDay=iso=>{const[y,m,d]=iso.split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
const toIso=n=>new Date(n*864e5).toISOString().slice(0,10);
const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5};
function add(anchor,unit,every,k){
  const n=Math.max(1,every)*k;
  if(unit==='day')return anchor+n;
  if(unit==='week')return anchor+7*n;
  const d=new Date(anchor*864e5), m=d.getUTCMonth()+(unit==='year'?12*n:n), y=d.getUTCFullYear();
  const last=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  return Date.UTC(y,m,Math.min(d.getUTCDate(),last))/864e5;
}
function advance(anchor,unit,every,cur){
  // стартуем сразу рядом с нужным циклом, а не перебираем все с начала
  const len={day:1,week:7,month:31,year:366}[unit]||31;
  let k=Math.max(1,Math.floor((cur-anchor)/(len*Math.max(1,every)))),d=add(anchor,unit,every,k);
  while(d<=cur&&k<20000)d=add(anchor,unit,every,++k);
  return d;
}
const plural=(n,f)=>f[n%10===1&&n%100!==11?0:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?1:2];
const dateFmt=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',timeZone:'UTC'}), numFmt=new Intl.NumberFormat('ru-RU');
const fmtDate=n=>dateFmt.format(n*864e5);
const money=v=>numFmt.format(Math.round(v*100)/100)+' '+esc(S.settings.currency);
const monthly=s=>s.unit==='once'?0:s.price/Math.max(1,s.every)*({day:365/12,week:52/12,month:1,year:1/12}[s.unit]);
const period=s=>s.unit==='once'?'разово':s.every===1?({day:'каждый день',week:'каждую неделю',month:'каждый месяц',year:'каждый год'})[s.unit]:`раз в ${s.every} ${plural(s.every,UNITS[s.unit])}`;

/* ---------- данные ---------- */
let S;
function clean(raw){
  const iso=v=>typeof v==='string'&&/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
  const color=(v,d)=>/^#[0-9a-f]{6}$/i.test(v)?v:d;
  const s={...DEF,...(raw.settings||{})};
  if(s.theme==='dark')s.theme='midnight';
  if(s.theme!=='system'&&!THEMES[s.theme])s.theme='system';
  s.hero={...HERO,...(s.hero||{})};
  for(const k of ['c1','c2'])s.hero[k]=color(s.hero[k],'');
  s.accent=color(s.accent,DEF.accent);
  s.budget=Math.min(1e9,Math.max(0,+s.budget||0));
  s.currency=String(s.currency).slice(0,3);s.name=String(s.name||'').slice(0,30);
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))s.time=DEF.time;
  s.days=Array.isArray(s.days)?s.days.map(Number).filter(v=>v>=0&&v<=60):DEF.days;
  const subs=(raw.subs||[]).filter(x=>x&&x.name&&iso(x.next)).map(x=>({
    id:String(x.id||Math.random().toString(36).slice(2)),name:String(x.name),icon:String(x.icon||'💳'),color:color(x.color,COLORS[0]),
    price:Math.min(1e9,Math.max(0,+x.price||0)),cat:CATS.includes(x.cat)?x.cat:'Другое',start:iso(x.start)?x.start:x.next,next:x.next,
    unit:UNITS[x.unit]||x.unit==='once'?x.unit:'month',every:Math.min(365,Math.max(1,Math.floor(+x.every||1))),
    auto:!!x.auto,trial:!!x.trial,days:Array.isArray(x.days)?x.days.map(Number).filter(v=>v>=0&&v<=60):null,active:x.active!==false,note:String(x.note||'')}));
  const history=(raw.history||[]).filter(h=>h&&iso(h.date)).map(h=>({sid:String(h.sid),name:String(h.name),price:+h.price||0,date:h.date,due:iso(h.due)?h.due:h.date,cat:CATS.includes(h.cat)?h.cat:''}));
  return{settings:s,subs,history};
}
function load(){const raw=N.load();try{S=clean(JSON.parse(raw||'{}'))}catch(e){try{localStorage.setItem('broken',raw)}catch(_){}S=clean({})}}
let saveT=null;
const save=()=>{clearTimeout(saveT);saveT=null;N.save(JSON.stringify(S))};
function pay(s,date){
  S.history.push({sid:s.id,name:s.name,price:s.price,date:toIso(date),due:s.next,cat:s.cat});
  if(S.history.length>5000)S.history.shift();
  s.trial=false;
  if(s.unit==='once')s.active=false; else s.next=toIso(advance(toDay(s.start),s.unit,s.every,toDay(s.next)));
}
function rollAuto(){
  let changed=false;
  for(const s of S.subs){let g=0;while(s.active&&s.auto&&toDay(s.next)<today()&&g++<500){pay(s,toDay(s.next));changed=true}}
  if(changed)save();
}

/* ---------- эффекты ---------- */
const anim=()=>S.settings.anim;
const tap=()=>{if(S.settings.haptic)N.haptic()};
const lum=h=>{const n=parseInt(h.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
const mix=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*k+parseInt(b.substr(i,2),16)*(1-k)).toString(16).padStart(2,'0')).join('');
const onColor=h=>lum(h)>.66?'#171926':'#ffffff';
function applyTheme(){
  const t=THEMES[S.settings.theme]||THEMES[N.systemDark()?'midnight':'light'], r=document.documentElement;
  r.classList.toggle('light',!!t.light);
  r.classList.toggle('noanim',!anim());
  r.classList.toggle('glass',S.settings.glass);
  for(const k of ['bg','card','card2','text','mute'])r.style.setProperty('--'+k,t[k]);
  r.style.setProperty('--accent',S.settings.accent);
  r.style.setProperty('--on-accent',onColor(S.settings.accent));
  N.bars(t.bg,!!t.light);
}
function countUp(el){
  const to=+el.dataset.count;
  if(!anim()||!to){el.innerHTML=money(to);return}
  const t0=performance.now();
  (function f(t){const k=Math.min(1,Math.max(0,(t-t0)/900));el.innerHTML=money(k<1?Math.round(to*(1-(1-k)**3)):to);if(k<1)requestAnimationFrame(f)})(t0);
}
function confetti(){
  if(!anim())return;
  const c=$('#fx'),x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
  const p=Array.from({length:90},()=>({x:innerWidth/2,y:innerHeight*.55,vx:(Math.random()-.5)*13,vy:-Math.random()*15-3,r:Math.random()*6,c:COLORS[Math.random()*7|0],s:4+Math.random()*6}));
  let n=0;(function f(){x.clearRect(0,0,c.width,c.height);
    for(const q of p){q.vy+=.45;q.x+=q.vx;q.y+=q.vy;q.r+=.2;x.save();x.translate(q.x,q.y);x.rotate(q.r);x.globalAlpha=Math.max(0,1-n/85);x.fillStyle=q.c;x.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);x.restore()}
    if(++n<85)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)})();
}
let toastT;
function toast(msg,undo){
  const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${undo?'<button>Отменить</button>':''}`;t.classList.add('on');
  if(undo)$('button',t).onclick=()=>{undo();t.classList.remove('on')};
  clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),4000);
}
/* ---------- экраны ---------- */
const TABS=['home','cal','stats','set'];
let query='',tab='home',filter='Все',calM=null,selDay=null;
function card(s,i,due=toDay(s.next),swipe=true){
  const left=due-today(), cls=!s.active?'off':left<0?'late':left===0?'soon now':left<=3?'soon':'';
  const when=!s.active?(s.unit==='once'?'оплачено':'пауза'):left<0?`просрочено ${-left} дн.`:left===0?'сегодня':left===1?'завтра':`через ${left} дн.`;
  const trial=s.trial&&s.active&&due===toDay(s.next);
  return `<div class="swipe in" style="--i:${Math.min(i,10)};--c:${s.color}" data-id="${esc(s.id)}" data-swipe="${swipe&&s.active&&!s.trial?1:''}"><div class="under">✓ Оплачено</div>
  <div class="sub"><div class="ico" style="--c:${s.color}">${esc(s.icon)}</div><div class="grow"><div class="name">${esc(s.name)}</div><div class="mute">${trial?'<span class="trial">пробный</span> ':''}${fmtDate(due)}${s.auto&&!trial?' · авто':''}</div></div>
  <div class="right"><b>${money(s.price)}</b><span class="badge ${cls}">${when}</span></div></div></div>`;
}
const activeSubs=()=>S.subs.filter(s=>s.active).sort((a,b)=>toDay(a.next)-toDay(b.next));
const METRICS={left:'Осталось оплатить до конца месяца',month:'Расходы в месяц',year:'Расходы в год',next:'Ближайший платёж'};
function leftThisMonth(act){
  const d=new Date(), end=Date.UTC(d.getFullYear(),d.getMonth()+1,0)/864e5;
  let left=0;for(const s of act){let x=toDay(s.next),g=0;while(x<=end&&g++<62){left+=s.price;if(s.unit==='once')break;x=advance(toDay(s.start),s.unit,s.every,x)}}
  return left;
}
function budgetBar(per){
  const b=S.settings.budget;if(!b)return'';
  const over=per-b;
  return `<div class="budget"><div><i style="width:${Math.min(100,per/b*100)}%"></i></div><span>${over>0?'Выше бюджета на '+money(Math.round(over)):'Свободно '+money(Math.round(-over))+' из '+money(b)} в месяц</span></div>`;
}
function hero(act,left){
  const h=S.settings.hero, c1=h.c1||S.settings.accent, c2=h.c2||mix(c1,'#ff5fa2',.45);
  const per=act.reduce((a,x)=>a+monthly(x),0), nx=act[0];
  const val=h.metric==='next'?(nx?nx.price:0):Math.round({left,month:per,year:per*12}[h.metric]??left);
  const label=h.metric==='next'&&nx?`${esc(nx.icon)} ${esc(nx.name)} · ${fmtDate(toDay(nx.next))}`:METRICS[h.metric]||METRICS.left;
  const chips=h.chips?`<div class="chips"><span>${h.metric==='month'?'В год ≈ '+money(Math.round(per*12)):'≈ '+money(Math.round(per))+' в месяц'}</span><span>Активных: ${act.length}</span></div>`:'';
  return `<div class="hero s-${esc(h.style)} d-${esc(h.deco)} ${h.size==='compact'?'compact':''}" style="--h1:${c1};--h2:${c2};--ht:${h.style==='outline'?'var(--text)':onColor(c1)}">
  <button class="edit" data-act="hero" aria-label="Настроить карточку">✎</button><small>${label}</small><b data-count="${val}" class="${String(val).length>6?'long':''}"></b>${chips}${budgetBar(per)}</div>`;
}
function home(){
  const act=activeSubs(), t=today(), d=new Date();
  const left=leftThisMonth(act);
  const h=d.getHours(), hi=h<5?'Доброй ночи':h<12?'Доброе утро':h<18?'Добрый день':'Добрый вечер';
  let html=`<h1>${hi}${S.settings.name?', '+esc(S.settings.name):''}</h1>
  ${hero(act,left)}`;
  if(S.settings.notify&&!N.canNotify())html+=`<div class="card banner in"><div class="grow">🔔 Разрешите уведомления, чтобы не пропустить оплату</div><button class="pill" data-act="perm">Включить</button></div>`;
  if(!S.subs.length)return html+`<div class="empty"><div class="big">🧾</div><h2>Пока пусто</h2><p class="mute">Нажмите «+» и добавьте первый платёж</p></div>`;
  const cats=['Все',...new Set(S.subs.map(s=>s.cat))];
  if(!cats.includes(filter))filter='Все';
  if(cats.length>2)html+=`<div class="scroll" style="margin-top:14px">${cats.map(c=>`<button class="chip ${c===filter?'on':''}" data-act="filter" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  if(S.subs.length>5)html+=`<input id="search" type="search" placeholder="🔍 Поиск по названию" value="${esc(query)}">`;
  else query='';
  const f=s=>filter==='Все'||s.cat===filter, list=act.filter(f);
  let i=0;
  for(const[title,test]of[['Просрочено',x=>x<0],['Ближайшие 7 дней',x=>x>=0&&x<=7],['Позже',x=>x>7]]){
    const g=list.filter(s=>test(toDay(s.next)-t));
    if(g.length)html+=`<h2>${title}</h2>`+g.map(s=>card(s,i++)).join('');
  }
  const off=S.subs.filter(s=>!s.active&&f(s));
  if(off.length)html+=`<h2>Неактивные</h2>`+off.map(s=>card(s,i++)).join('');
  html+=`<p id="nothing" class="mute" style="text-align:center;margin-top:20px" hidden>Ничего не найдено</p>`;
  if(list.length)html+=`<p class="mute" style="text-align:center;margin-top:14px">Смахните карточку вправо, чтобы отметить оплату</p>`;
  return html;
}
function applySearch(){
  const p=panel('home'), q=query.trim().toLowerCase();let found=0;
  $$('.swipe',p).forEach(el=>{const ok=$('.name',el).textContent.toLowerCase().includes(q);el.style.display=ok?'':'none';if(ok)found++});
  $$('h2',p).forEach(h=>{let n=h.nextElementSibling,any=false;while(n&&n.classList.contains('swipe')){if(n.style.display!=='none')any=true;n=n.nextElementSibling}h.style.display=any?'':'none'});
  const none=$('#nothing',p);if(none)none.hidden=!q||found>0;
}
function occurrences(from,to){
  const out={};
  for(const s of activeSubs()){let x=toDay(s.next),g=0;while(x<=to&&g++<3000){if(x>=from)(out[x]=out[x]||[]).push(s);if(s.unit==='once')break;x=advance(toDay(s.start),s.unit,s.every,x)}}
  return out;
}
function cal(){
  const[y,m]=calM, first=Date.UTC(y,m,1)/864e5, last=Date.UTC(y,m+1,0)/864e5, ev=occurrences(first,last);
  const pad=(new Date(first*864e5).getUTCDay()+6)%7;
  let cells=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<span class="mute">${d}</span>`).join('')+'<span></span>'.repeat(pad), sum=0;
  for(let d=first;d<=last;d++){
    const l=ev[d]||[];for(const s of l)sum+=s.price;
    cells+=`<button class="${d===today()?'today':''} ${d===selDay?'sel':''}" data-act="day" data-v="${d}">${d-first+1}<em>${l.slice(0,3).map(s=>`<i style="background:${s.color}"></i>`).join('')}</em></button>`;
  }
  const days=selDay!==null?[selDay]:Object.keys(ev).map(Number).sort((a,b)=>a-b);
  let i=0,list=days.map(d=>(ev[d]||[]).map(s=>card(s,i++,d,false)).join('')).join('');
  return `<h1>Календарь</h1><div class="card"><div class="line"><button class="chip" data-act="month" data-v="-1">‹</button><div class="grow" style="text-align:center"><b>${MONTHS[m]} ${y}</b><div class="mute">${money(sum)}</div></div><button class="chip" data-act="month" data-v="1">›</button></div><div class="cal">${cells}</div></div>
  <h2>${selDay!==null?fmtDate(selDay):'Платежи месяца'}</h2>${list||'<p class="mute">Платежей нет 🎉</p>'}`;
}
function stats(){
  const act=activeSubs(), by={};
  for(const s of act)by[s.cat]=(by[s.cat]||0)+monthly(s);
  const rows=Object.entries(by).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]), total=rows.reduce((a,r)=>a+r[1],0);
  let off=0;const C=2*Math.PI*80;
  const arcs=rows.map((r,i)=>{const len=r[1]/total*C,a=`<circle cx="110" cy="110" r="80" stroke="${COLORS[i%8]}" stroke-width="26" stroke-dasharray="0 ${C}" data-arc="${Math.max(0,len-(rows.length>1?4:0))} ${C}" stroke-dashoffset="${-off}"/>`;off+=len;return a}).join('');
  const top=act.filter(s=>monthly(s)>0).sort((a,b)=>monthly(b)-monthly(a)).slice(0,5);
  const hist=[...S.history].reverse().slice(0,15), ym=toIso(today()).slice(0,7);
  const paid=S.history.filter(h=>h.date.startsWith(ym)).reduce((a,h)=>a+h.price,0);
  return `<h1>Расходы</h1>${total?`<div class="card in"><svg class="donut" viewBox="0 0 220 220">${arcs}</svg><div class="center"><b data-count="${Math.round(total)}"></b><span class="mute">в месяц</span></div>
  ${rows.map((r,i)=>`<div style="margin-top:12px"><div class="row"><span>${esc(r[0])}</span><span class="right">${money(Math.round(r[1]))}</span></div><div class="bar"><i style="background:${COLORS[i%8]}" data-w="${r[1]/total*100}"></i></div></div>`).join('')}</div>
  <div class="row" style="margin-top:12px"><div class="card in" style="--i:2"><div class="mute">В год</div><b data-count="${Math.round(total*12)}"></b></div><div class="card in" style="--i:3"><div class="mute">Оплачено в этом месяце</div><b data-count="${paid}"></b></div></div>
  <h2>Самые дорогие</h2><div class="card in" style="--i:4">${top.map(s=>`<div class="line"><span>${esc(s.icon)}</span><span class="grow name">${esc(s.name)}</span><span>${money(Math.round(monthly(s)))}/мес</span></div>`).join('')}</div>`
  :'<div class="empty"><div class="big">📊</div><p class="mute">Добавьте платежи с суммами, и здесь появится аналитика</p></div>'}
  <button class="btn report" data-act="report">📅 Отчёт за год</button>
  ${hist.length?`<h2>История оплат</h2><div class="card">${hist.map(h=>`<div class="line"><div class="grow"><div class="name">${esc(h.name)}</div><div class="mute">${fmtDate(toDay(h.date))}</div></div><b>${money(h.price)}</b></div>`).join('')}</div>`:''}`;
}
const sw=(k,title,sub='')=>`<div class="line"><div class="grow">${title}${sub?`<div class="mute">${sub}</div>`:''}</div><button class="sw ${S.settings[k]?'on':''}" data-act="toggle" data-v="${k}" aria-label="${title}"></button></div>`;
const themeTiles=()=>[['system',{n:'Системная',bg:'linear-gradient(135deg,#0d0e14 50%,#f3f4f9 50%)',accent:'#7c5cff'}],...Object.entries(THEMES)]
  .map(([k,t])=>`<button class="theme ${S.settings.theme===k?'on':''}" data-act="theme" data-v="${k}"><span style="background:${t.bg}"><i style="background:${t.accent}"></i></span>${t.n}</button>`).join('');
const customDot=(cur,list,act)=>`<button class="dot custom ${list.includes(cur)?'':'on'}" ${list.includes(cur)?'':`style="background:${cur}"`} data-act="${act}" aria-label="Свой цвет">${list.includes(cur)?'':'✓'}</button>`;
const DAYOPTS=[[14,'за 2 недели'],[7,'за неделю'],[3,'за 3 дня'],[1,'за день'],[0,'в день оплаты']];
const DAYSHORT={14:'2 нед',7:'7 дн',3:'3 дня',1:'1 день',0:'в день'};
const dayChips=(sel,act,short)=>`<div class="chips">${DAYOPTS.map(([v,t])=>`<button type="button" class="chip ${sel.includes(v)?'on':''}" data-act="${act}" data-v="${v}">${short?DAYSHORT[v]:t}</button>`).join('')}</div>`;
function set(){
  const s=S.settings, ok=N.canNotify();
  return `<h1>Настройки</h1>
  <h2>Оформление</h2><div class="card">
   <div class="scroll themes">${themeTiles()}</div>
   <div class="scroll accents">${ACCENTS.map(c=>`<button class="dot ${s.accent===c?'on':''}" style="background:${c}" data-act="accent" data-v="${c}" aria-label="${c}"></button>`).join('')}${customDot(s.accent,ACCENTS,'pickAccent')}</div>
   <button class="line link" data-act="hero"><span class="grow">Главная карточка</span><span class="mute">›</span></button>
   ${sw('glass','Жидкое стекло')}${sw('anim','Анимации')}${sw('haptic','Виброотклик')}
  </div>
  <h2>Личное</h2><div class="card">
   <div class="line"><span class="grow">Имя</span><input class="mini" data-set="name" maxlength="30" value="${esc(s.name)}" placeholder="Как вас зовут"></div>
   <div class="line"><span class="grow">Бюджет в месяц</span><input class="mini" data-set="budget" type="text" inputmode="decimal" maxlength="10" value="${s.budget||''}" placeholder="не задан"></div>
   <div class="line"><span class="grow">Валюта</span><div class="chips">${['₽','₸','Br','$','€'].map(v=>`<button class="chip ${s.currency===v?'on':''}" data-act="currency" data-v="${v}">${v}</button>`).join('')}</div></div>
  </div>
  <h2>Уведомления</h2><div class="card">
   ${sw('notify','Напоминать об оплате')}
   <div class="line"><span class="grow">Время</span><input class="mini" type="time" data-set="time" value="${s.time}"></div>
   <div class="line col">${dayChips(s.days,'sday',true)}</div>
   ${sw('overdue','О просрочке','Каждый день, до 30 дней')}
   <div class="row"><button class="btn" data-act="${ok?'test':'perm'}">${ok?'Проверить':'Разрешить'}</button><button class="btn" data-act="nsettings">Настройки Android</button></div>
   <details><summary class="mute">Уведомления не приходят?</summary><p class="mute">Разрешите приложению автозапуск и работу без ограничений батареи (особенно на Xiaomi, Huawei, Honor). Время может сдвигаться на несколько минут.</p></details>
  </div>
  <h2>Виджет</h2><div class="card">
   ${N.canPinWidget()?'<button class="btn" data-act="widget">Добавить виджет на рабочий стол</button>':'<p class="mute" style="padding:8px 0">Удерживайте пустое место на рабочем столе, выберите «Виджеты» и найдите «Платёжку».</p>'}
  </div>
  <h2>Данные</h2><div class="card">
   <div class="row"><button class="btn" data-act="export">Сохранить в файл</button><button class="btn" data-act="import">Из файла</button></div>
   <div class="line"><div class="grow">Автокопия раз в неделю<div class="mute">${autoText()}</div></div><button class="sw ${N.autoBackup()?'on':''}" data-act="autocopy" aria-label="Автокопия"></button></div>
   <button class="btn" data-act="importText">Восстановить из текста</button>
   <button class="btn" data-act="guide">Показать обучение</button>
   <p class="mute" style="margin-top:8px;text-align:center">Платёжка 5.0 · данные только на телефоне</p>
  </div>`;
}

/* ---------- разделы: все четыре лежат рядом и листаются без перерисовки ---------- */
const PAGES={home,cal,stats,set};
const panel=t=>$('#p-'+t);
let dirty=new Set(), idleT=0;
function fill(t,countIt){
  const p=panel(t), y=p.scrollTop;
  p.innerHTML=PAGES[t]();
  $$('[data-count]',p).forEach(countIt?countUp:e=>e.innerHTML=money(+e.dataset.count));
  $$('[data-arc]',p).forEach(e=>e.setAttribute('stroke-dasharray',e.dataset.arc));
  $$('[data-w]',p).forEach(e=>e.style.width=e.dataset.w+'%');
  if(t==='home'&&query)applySearch();
  p.scrollTop=y; dirty.delete(t);
}
function flush(){clearTimeout(idleT);dirty.forEach(t=>fill(t))}
// текущий раздел обновляем сразу, остальные — когда закончится анимация
function render(boot){
  fill(tab,boot);
  dirty=new Set(TABS.filter(t=>t!==tab));
  clearTimeout(idleT);idleT=setTimeout(flush,420);
  chrome();
}
function place(dx=0,smooth=true){
  const i=TABS.indexOf(tab), w=innerWidth, tr=$('#track'), ind=$('#ind');
  tr.style.transition=ind.style.transition=smooth&&anim()?'transform .32s cubic-bezier(.22,.8,.24,1)':'none';
  tr.style.transform=`translate3d(${-i*w+dx}px,0,0)`;
  ind.style.transform=`translate3d(${(i-dx/w)*100}%,0,0)`;
}
function chrome(){
  $$('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  $('#fab').classList.toggle('hide',tab==='set');
}
function goTab(t){
  if(dirty.has(t))fill(t);
  if(t!==tab){tab=t;tap()}
  chrome();place();
}

/* ---------- шторка ---------- */
let F=null;
const openSheet=html=>{const s=$('#sheet');s.innerHTML='<div class="grip"></div>'+html;s.scrollTop=0;s.style.transform='';s.style.transition='';
  $('#shade').classList.add('on');if(!s.classList.contains('on')){s.getBoundingClientRect();s.classList.add('on')}};
const closeSheet=()=>{const s=$('#sheet');s.style.transform='';s.style.transition='';s.classList.remove('on');$('#shade').classList.remove('on');document.activeElement.blur();F=null};
function form(sub){
  F=sub?{...sub,days:sub.days&&[...sub.days]}:{id:'',name:'',icon:'💳',color:COLORS[0],price:'',cat:'Подписки',next:toIso(today()),unit:'month',every:1,auto:false,trial:false,days:null,active:true,note:''};
  drawForm();
}
function drawForm(){
  const edit=!!F.id;
  openSheet(`<h1>${edit?'Изменить':'Новый платёж'}</h1>
  ${edit?(F.active&&!F.trial?'<button class="btn ok" data-act="paid">✓ Отметить оплаченным</button>':''):`<div class="scroll">${PRESETS.map((p,i)=>`<button class="chip" data-act="preset" data-v="${i}">${p[1]} ${p[0]}</button>`).join('')}</div>`}
  <label>Название</label><input data-f="name" maxlength="50" value="${esc(F.name)}" placeholder="Например, Яндекс Плюс">
  <div class="row"><div><label>Сумма</label><input data-f="price" type="text" inputmode="decimal" maxlength="12" value="${F.price}" placeholder="0"></div><div><label>Дата платежа</label><input data-f="next" type="date" value="${F.next}"></div></div>
  <div class="row"><div><label>Повторять раз в</label><input data-f="every" type="number" inputmode="numeric" min="1" value="${F.every}"></div><div><label>Период</label><select data-f="unit">${[['day','дни'],['week','недели'],['month','месяцы'],['year','годы'],['once','разовый платёж']].map(([v,t])=>`<option value="${v}" ${F.unit===v?'selected':''}>${t}</option>`).join('')}</select></div></div>
  <label>Категория</label><div class="scroll">${CATS.map(c=>`<button class="chip ${F.cat===c?'on':''}" data-act="fcat" data-v="${c}">${c}</button>`).join('')}</div>
  <label>Значок</label><div class="scroll">${ICONS.map(c=>`<button class="chip ${F.icon===c?'on':''}" data-act="ficon" data-v="${c}">${c}</button>`).join('')}</div>
  <label>Цвет</label><div class="scroll pad">${COLORS.map(c=>`<button class="dot ${F.color===c?'on':''}" style="background:${c}" data-act="fcolor" data-v="${c}" aria-label="${c}"></button>`).join('')}${customDot(F.color,COLORS,'pickColor')}</div>
  <div class="line"><div class="grow">Пробный период<div class="mute">Дата платежа — когда он закончится, сумма — сколько спишут потом</div></div><button class="sw ${F.trial?'on':''}" data-act="ftrial" aria-label="Пробный период"></button></div>
  <div class="line"><div class="grow">Списывается автоматически<div class="mute">Дата перенесётся сама</div></div><button class="sw ${F.auto?'on':''}" data-act="fauto" aria-label="Автосписание"></button></div>
  <div class="line"><div class="grow">Свои напоминания<div class="mute">Иначе как в настройках</div></div><button class="sw ${F.days?'on':''}" data-act="fown" aria-label="Свои напоминания"></button></div>
  <div id="own">${F.days?dayChips(F.days,'fday'):''}</div>
  ${edit?`<div class="line"><div class="grow">Активен</div><button class="sw ${F.active?'on':''}" data-act="factive" aria-label="Активен"></button></div>`:''}
  <label>Заметка</label><input data-f="note" maxlength="200" value="${esc(F.note)}" placeholder="Лицевой счёт, тариф…">
  <button class="btn main" data-act="fsave">Сохранить</button>${edit?'<button class="btn red" data-act="fdel">Удалить</button>':''}`);
}
function saveForm(){
  F.name=F.name.trim();
  if(!F.name)return toast('Введите название');
  if(!/^20\d\d-/.test(F.next))return toast('Укажите дату от 2000 до 2099 года');
  const price=Number(String(F.price).replace(/\s/g,'').replace(',','.')||0);
  if(!(price>=0))return toast('Сумма должна быть числом');
  if(F.trial&&F.next<toIso(today()))return toast('Конец пробного периода не может быть в прошлом');
  F.price=price;
  const old=S.subs.find(s=>s.id===F.id);
  const same=old&&old.next===F.next&&old.unit===F.unit&&old.every===Math.floor(+F.every||1);
  const item=clean({subs:[{...F,id:F.id||Date.now().toString(36),start:same?old.start:F.next}]}).subs[0];
  if(old)S.subs[S.subs.indexOf(old)]=item;else S.subs.push(item);
  // дата в прошлом у автосписания: переносим вперёд, не выдумывая оплат
  if(item.auto&&item.unit!=='once'&&toDay(item.next)<today())item.next=toIso(advance(toDay(item.start),item.unit,item.every,today()-1));
  const first=!old&&S.subs.length===1;
  save();closeSheet();render();tap();toast(old?'Сохранено':'Добавлено');
  if(first&&S.settings.notify&&!N.canNotify())N.requestPermission();
}
function markPaid(id){
  const s=S.subs.find(x=>x.id===id);if(!s||!s.active)return;
  const before={next:s.next,active:s.active,trial:s.trial};
  pay(s,today());const entry=S.history[S.history.length-1];save();render();tap();confetti();
  toast(`${s.name}: оплачено`,()=>{const x=S.subs.find(y=>y.id===id);if(x)Object.assign(x,before);
    const i=S.history.findIndex(h=>h.sid===id&&h.due===entry.due&&h.date===entry.date);if(i>=0)S.history.splice(i,1);save();render()});
}

/* ---------- действия ---------- */
const toggleIn=(a,v)=>a.includes(v)?a.filter(x=>x!==v):[...a,v];
const pick=(el,act)=>$$(`[data-act="${act}"]`,el.parentNode).forEach(b=>b.classList.toggle('on',b===el));
const ACT={
  perm:()=>N.requestPermission(), test:()=>N.testNotification(), nsettings:()=>N.openNotificationSettings(),
  filter:v=>{filter=v;fill('home')},
  day:v=>{selDay=selDay===+v?null:+v;fill('cal')},
  month:v=>{const d=new Date(Date.UTC(calM[0],calM[1]+ +v,1));calM=[d.getUTCFullYear(),d.getUTCMonth()];selDay=null;fill('cal')},
  toggle:(v,el)=>{S.settings[v]=!S.settings[v];el.classList.toggle('on');applyTheme();save()},
  hero:()=>heroSheet(),
  theme:v=>{S.settings.theme=v;S.settings.accent=(THEMES[v]||THEMES.midnight).accent;applyTheme();save();render()},
  accent:v=>{S.settings.accent=v;applyTheme();save();render()},
  pickAccent:()=>openPicker(S.settings.accent,c=>{S.settings.accent=c;applyTheme()},()=>{save();render()}),
  pickColor:()=>{const f=F;openPicker(f.color,c=>f.color=c,()=>redraw())},
  hstyle:(v,el)=>setHero('style',v), hmetric:v=>setHero('metric',v), hdeco:v=>setHero('deco',v), hsize:v=>setHero('size',v),
  hchips:()=>setHero('chips',!S.settings.hero.chips),
  hc:v=>openPicker(S.settings.hero[v]||(v==='c1'?S.settings.accent:'#ff5fa2'),c=>setHero(v,c,true),()=>setHero(v,S.settings.hero[v])),
  hreset:()=>{S.settings.hero={...HERO};save();render();heroSheet(true)},
  close:()=>closeSheet(),
  dpaid:v=>{const d=$('#detail');if(!d.classList.contains('on')||d.classList.contains('out'))return;closeDetail();markPaid(v)}, dedit:v=>{const x=S.subs.find(y=>y.id===v);closeDetail(true);if(x)form(x)}, dclose:()=>closeDetail(),
  currency:(v,el)=>{S.settings.currency=v;pick(el,'currency');save()},
  sday:(v,el)=>{S.settings.days=toggleIn(S.settings.days,+v);el.classList.toggle('on');save()},
  export:()=>{save();N.saveFile()},
  import:()=>N.openFile(),
  importText:()=>openSheet('<h1>Восстановление</h1><p class="mute">Вставьте текст старой копии.</p><textarea id="imp" rows="7"></textarea><button class="btn main" data-act="doimport">Восстановить</button>'),
  doimport:()=>restore($('#imp').value),
  confirmImport:()=>{if(!incoming)return;S=incoming;incoming=null;save();applyTheme();closeSheet();rollAuto();render();toast('Данные восстановлены')},
  autocopy:()=>{if(N.autoBackup()){N.stopAutoBackup();fill('set')}else{save();N.chooseAutoBackup()}},
  widget:()=>N.pinWidget(),
  dcancel:v=>{const x=S.subs.find(y=>y.id===v);if(!x||!x.active)return;const before={active:x.active,trial:x.trial};x.active=false;x.trial=false;save();closeDetail();render();toast(`${x.name}: отменено`,()=>{Object.assign(x,before);save();render()})},
  report:()=>reportSheet(new Date().getFullYear()),
  ryear:v=>reportSheet(+v), rshare:v=>shareReport(+v),
  preset:v=>{const p=PRESETS[v];Object.assign(F,{name:p[0],icon:p[1],color:p[2],cat:p[3]});redraw()},
  fcat:(v,el)=>{F.cat=v;pick(el,'fcat')}, ficon:(v,el)=>{F.icon=v;pick(el,'ficon')}, fcolor:v=>{F.color=v;redraw()},
  fauto:(v,el)=>{F.auto=!F.auto;el.classList.toggle('on')},
  ftrial:(v,el)=>{F.trial=!F.trial;el.classList.toggle('on');if(F.trial&&!F.auto){F.auto=true;$('[data-act=fauto]').classList.add('on')}}, factive:(v,el)=>{F.active=!F.active;el.classList.toggle('on')},
  fown:(v,el)=>{F.days=F.days?null:[...S.settings.days];el.classList.toggle('on');$('#own').innerHTML=F.days?dayChips(F.days,'fday'):''},
  fday:(v,el)=>{F.days=toggleIn(F.days,+v);el.classList.toggle('on')},
  fsave:saveForm,
  paid:()=>{const id=F.id;closeSheet();markPaid(id)},
  fdel:()=>{const id=F.id,i=S.subs.findIndex(s=>s.id===id);if(i<0)return closeSheet();const[gone]=S.subs.splice(i,1);save();closeSheet();render();toast('Удалено',()=>{S.subs.splice(i,0,gone);save();render()})},
  guide:()=>startGuide()
};
document.addEventListener('click',e=>{
  const n=e.target.closest('#nav button');
  if(n){goTab(n.dataset.tab);return}
  // карточку открываем по click, чтобы это же касание не нажало что-то внутри неё
  const w=e.target.closest('#view .swipe');
  if(w){const x=S.subs.find(y=>y.id===w.dataset.id);if(x){tap();openDetail(x,w)}return}
  const a=e.target.closest('[data-act]');
  if(a){const k=a.dataset.act;if(/^(f|preset$|paid$|pickColor$)/.test(k)&&k!=='filter'&&!F)return;tap();ACT[k](a.dataset.v,a)}
});
document.addEventListener('input',e=>{
  const f=e.target.dataset.f, s=e.target.dataset.set;
  if(f&&F)F[f]=e.target.value;
  if(e.target.id==='search'){query=e.target.value;applySearch()}
  if(s==='budget'){S.settings.budget=Math.min(1e9,Math.max(0,+e.target.value.replace(',','.')||0));clearTimeout(saveT);saveT=setTimeout(save,400);return}
  if(s&&e.target.value!==undefined){S.settings[s]=s==='time'?(e.target.value||DEF.time):e.target.value;clearTimeout(saveT);saveT=setTimeout(save,400)}
});
$('#fab').onclick=()=>{tap();form()};
$('#shade').onclick=()=>closeSheet();

/* ---------- жесты: оплата и листание разделов ---------- */
let G=null,eatClick=0;
const overlayOpen=()=>['#sheet','#detail','#picker','#guide'].some(q=>$(q).classList.contains('on'));
document.addEventListener('pointerdown',e=>{
  eatClick=0;
  if(!e.isPrimary||overlayOpen()||!e.target.closest('#view')||e.target.closest('input,select,textarea,.scroll'))return;
  G={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,v:0,lx:e.clientX,lt:e.timeStamp,w:e.target.closest('.swipe'),mode:null};
});
document.addEventListener('pointermove',e=>{
  if(!G||e.pointerId!==G.id)return;
  const dx=e.clientX-G.x,dy=e.clientY-G.y;
  if(!G.mode){
    if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
    if(Math.abs(dy)>=Math.abs(dx))G.mode='scroll';
    else if(G.w&&G.w.dataset.swipe&&dx>0)G.mode='pay';
    else{G.mode='tab';flush()}
  }
  const dt=e.timeStamp-G.lt;if(dt>0){G.v=(e.clientX-G.lx)/dt;G.lx=e.clientX;G.lt=e.timeStamp}
  G.dx=dx;
  if(G.mode==='pay'){
    const el=$('.sub',G.w);el.classList.add('drag');el.style.transform=`translate3d(${Math.max(0,Math.min(dx,220))}px,0,0)`;$('.under',G.w).style.opacity=Math.min(1,Math.max(0,dx/90));
  }else if(G.mode==='tab'){
    const has=TABS[TABS.indexOf(tab)+(dx<0?1:-1)];
    place(has?dx:dx*.2,false);
  }
});
function endGesture(e,cancel){
  if(!G||e.pointerId!==G.id)return;const{w,dx,mode,v,lt}=G;G=null;
  if(w){const el=$('.sub',w);el.classList.remove('drag');el.style.transform='';$('.under',w).style.opacity=0}
  if(mode&&mode!=='scroll')eatClick=1;
  if(mode==='tab'){
    const next=TABS[TABS.indexOf(tab)+(dx<0?1:-1)];
    const flick=e.timeStamp-lt<80&&Math.abs(v)>.35&&Math.sign(v)===Math.sign(dx);
    goTab(!cancel&&next&&(Math.abs(dx)>innerWidth*.3||flick)?next:tab);
  }
  if(!cancel&&mode==='pay'&&dx>110)markPaid(w.dataset.id);
}
document.addEventListener('pointerup',e=>endGesture(e,false));
document.addEventListener('pointercancel',e=>endGesture(e,true));
// после свайпа click не нужен; флаг сбрасывается следующим касанием
document.addEventListener('click',e=>{if(eatClick){eatClick=0;e.stopPropagation();e.preventDefault()}},true);

/* ---------- смахивание вниз закрывает шторку и карточку ---------- */
function swipeDown(host,getBox,close){
  let g=null;
  host.addEventListener('touchstart',e=>{
    const box=getBox();g=null;
    if(!box||e.touches.length>1||!box.contains(e.target)||e.target.closest('input[type=range],.sv'))return;
    const t=e.touches[0],grip=!!e.target.closest('.grip,.dhead');
    if(box.scrollTop>0&&!grip)return;
    g={box,x:t.clientX,y:t.clientY,dy:0,v:0,ly:t.clientY,lt:e.timeStamp,mode:null};
  },{passive:true});
  host.addEventListener('touchmove',e=>{
    if(!g)return;
    const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.mode){
      if(Math.abs(dx)<6&&Math.abs(dy)<6){if(dy>0&&e.cancelable)e.preventDefault();return}
      g.mode=dy>0&&dy>Math.abs(dx)?'drag':'no';
    }
    if(g.mode!=='drag')return;
    if(e.cancelable)e.preventDefault();
    const dt=e.timeStamp-g.lt;if(dt>0){g.v=(t.clientY-g.ly)/dt;g.ly=t.clientY;g.lt=e.timeStamp}
    g.dy=Math.max(0,dy);g.box.style.transition='none';g.box.style.transform=`translate3d(0,${g.dy}px,0)`;
  },{passive:false});
  const end=e=>{
    if(!g)return;const{box,dy,v,mode,lt}=g;g=null;if(mode!=='drag')return;
    eatClick=1;
    if(e.type!=='touchcancel'&&(dy>110||dy>30&&v>.5&&e.timeStamp-lt<80))close(dy);
    else{box.style.transition='transform .25s ease-out';box.style.transform=''}
  };
  host.addEventListener('touchend',end);host.addEventListener('touchcancel',end);
}
swipeDown($('#sheet'),()=>$('#sheet.on'),()=>closeSheet());
swipeDown($('#detail'),()=>$('#detail.on:not(.out) .dcard'),dy=>closeDetail(false,dy));

/* кнопка «+» прячется при прокрутке вниз; панели не висят над клавиатурой */
let lastY=0;
$$('.panel').forEach(p=>p.addEventListener('scroll',()=>{const y=p.scrollTop;if(Math.abs(y-lastY)>8){$('#fab').classList.toggle('hide',tab==='set'||y>lastY&&y>60);lastY=y}},{passive:true}));
$('#view').addEventListener('scroll',()=>$('#view').scrollLeft=0);
addEventListener('resize',()=>place(0,false));
const fullH={};
addEventListener('resize',()=>{const k=innerWidth;fullH[k]=Math.max(fullH[k]||0,innerHeight);document.body.classList.toggle('kb',innerHeight<fullH[k]*.75)});
fullH[innerWidth]=innerHeight;

/* ---------- карточка подписки ---------- */
let origin=null;
function openDetail(s,from){
  const d=$('#detail'), next=toDay(s.next), left=next-today(), paid=S.history.filter(h=>h.sid===s.id);
  const total=paid.reduce((a,h)=>a+h.price,0), dates=[];
  if(s.active){let x=next;for(let i=0;i<4;i++){dates.push(x);if(s.unit==='once')break;x=advance(toDay(s.start),s.unit,s.every,x)}}
  const prev=paid.length?toDay(paid[paid.length-1].date):null;
  const span=s.unit==='once'?30:Math.max(1,add(next,s.unit,s.every,1)-next);
  const frac=Math.max(0,Math.min(1,1-left/span)), C=2*Math.PI*52;
  const days=(s.days||S.settings.days).slice().sort((a,b)=>b-a).map(v=>(DAYOPTS.find(o=>o[0]===v)||[v,`за ${v} дн.`])[1]).join(', ');
  const row=(k,v)=>`<div class="line"><span class="grow mute">${k}</span><span class="right">${v}</span></div>`;
  d.innerHTML=`<div class="dcard" style="--c:${s.color};--ct:${onColor(s.color)}">
  <div class="dhead"><i class="grip"></i><button class="x" data-act="dclose" aria-label="Закрыть">✕</button><div class="dico">${esc(s.icon)}</div><h1>${esc(s.name)}</h1><div>${esc(s.cat)} · ${period(s)}</div><b class="dprice">${money(s.price)}</b></div>
  <div class="dbody">
   <div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="track"/><circle cx="60" cy="60" r="52" class="val" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-to="${C*(1-(s.active?frac:1))}"/></svg>
   <div><b>${!s.active?'✓':Math.abs(left)}</b><span class="mute">${!s.active?(s.unit==='once'?'оплачено':'пауза'):left<0?'дн. просрочки':left===0?'сегодня':plural(left,UNITS.day)+' осталось'}</span></div></div>
   ${s.active?row('Дата платежа',fmtDate(next)):''}${row('Оплата',s.auto?'автоматически':'вручную')}${s.unit!=='once'?row('В месяц / в год',money(Math.round(monthly(s)))+' / '+money(Math.round(monthly(s)*12))):''}
   ${row('Напоминания',!S.settings.notify?'выключены':days||'не заданы')}${row('Оплачено всего',money(total)+(paid.length?` · ${paid.length} шт.`:''))}${prev!==null?row('Последняя оплата',fmtDate(prev)):''}
   ${dates.length>1?`<h2>Следующие даты</h2><div class="chips">${dates.map(x=>`<span class="chip">${fmtDate(x)}</span>`).join('')}</div>`:''}
   ${s.note?`<h2>Заметка</h2><p class="note">${esc(s.note)}</p>`:''}
   ${s.trial&&s.active?`<p class="warn">Пробный период до ${fmtDate(next)}. Если подписка не нужна, отмените её в самом сервисе до этой даты.</p><button class="btn ok" data-act="dcancel" data-v="${esc(s.id)}">Я отменил подписку</button>`:''}
   ${s.active&&!s.trial?`<button class="btn ok" data-act="dpaid" data-v="${esc(s.id)}">✓ Отметить оплаченным</button>`:''}
   <button class="btn" data-act="dedit" data-v="${esc(s.id)}">Изменить</button>
  </div></div>`;
  d.classList.add('on');
  const card=$('.dcard',d), r=from.getBoundingClientRect(), t=card.getBoundingClientRect();
  origin=`translate3d(0,${(r.top+r.height/2-t.top-t.height/2)*.45}px,0) scale(.86)`;
  if(anim())card.animate([{transform:origin,opacity:0},{transform:'none',opacity:1}],{duration:280,easing:'cubic-bezier(.2,.9,.25,1)'});
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const v=$('.val',d);if(v)v.style.strokeDashoffset=v.dataset.to}));
}
function closeDetail(now,dy){
  const d=$('#detail');if(!d.classList.contains('on')||d.classList.contains('out')&&!now)return;
  const done=()=>{d.classList.remove('on','out');d.innerHTML=''};
  if(now||!anim())return done();
  d.classList.add('out');
  const box=$('.dcard',d), from=dy?`translate3d(0,${dy}px,0)`:'none';
  box.style.transform='';
  box.animate([{transform:from,opacity:1},{transform:dy?`translate3d(0,${innerHeight}px,0)`:origin,opacity:0}],{duration:220,easing:'ease-in',fill:'forwards'}).onfinish=done;
  setTimeout(()=>{if(d.classList.contains('out'))done()},400);
}
$('#detail').addEventListener('click',e=>{if(e.target.id==='detail')closeDetail()});

/* ---------- настройка главной карточки ---------- */
function heroSheet(keep){
  const h=S.settings.hero, y=$('#sheet').scrollTop;
  const group=(t,act,cur,opts)=>`<label>${t}</label><div class="chips">${opts.map(([v,n])=>`<button class="chip ${cur===v?'on':''}" data-act="${act}" data-v="${v}">${n}</button>`).join('')}</div>`;
  const act=activeSubs();
  openSheet(`<h1>Главная карточка</h1><div id="prev">${hero(act,leftThisMonth(act))}</div>
  ${group('Стиль','hstyle',h.style,[['gradient','Градиент'],['solid','Однотонная'],['aurora','Сияние'],['outline','Контур']])}
  ${group('Узор','hdeco',h.deco,[['rings','Кольца'],['bubbles','Пузыри'],['waves','Волны'],['none','Без узора']])}
  ${group('Что показывать','hmetric',h.metric,[['left','Остаток месяца'],['month','В месяц'],['year','В год'],['next','Ближайший']])}
  ${group('Размер','hsize',h.size,[['normal','Обычный'],['compact','Компактный']])}
  <label>Цвета</label><div class="row"><button class="btn swatch" data-act="hc" data-v="c1"><i style="background:${h.c1||'var(--accent)'}"></i>Основной</button><button class="btn swatch" data-act="hc" data-v="c2"><i style="background:${h.c2||'#ff5fa2'}"></i>Второй</button></div>
  <div class="line"><div class="grow">Плашки с итогами</div><button class="sw ${h.chips?'on':''}" data-act="hchips" aria-label="Плашки"></button></div>
  <button class="btn" data-act="hreset">Сбросить</button><button class="btn main" data-act="close">Готово</button>`);
  $$('#prev [data-count]').forEach(e=>e.innerHTML=money(+e.dataset.count));
  $('#prev .edit').remove();
  if(keep)$('#sheet').scrollTop=y;
}
function setHero(k,v,live){S.settings.hero[k]=v;if(!live){save();render();heroSheet(true)}}
function redraw(){const y=$('#sheet').scrollTop;drawForm();$('#sheet').scrollTop=y}

/* ---------- палитра: насыщенность/яркость + тон + HEX ---------- */
let P=null;
function hsv2hex(h,s,v){const f=n=>{const k=(n+h/60)%6;return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0')};return'#'+f(5)+f(3)+f(1)}
function hex2hsv(x){const n=parseInt(x.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,v=Math.max(r,g,b),d=v-Math.min(r,g,b);
  let h=!d?0:v===r?((g-b)/d)%6:v===g?(b-r)/d+2:(r-g)/d+4;return[(h*60+360)%360,v?d/v:0,v]}
function openPicker(cur,onLive,onDone){
  const el=$('#picker');P={start:cur,hex:cur,hsv:hex2hsv(cur),onLive,onDone};
  el.innerHTML=`<div class="pcard"><div class="sv"><i></i></div><input type="range" class="hue" min="0" max="359" aria-label="Тон">
  <div class="row" style="align-items:center"><span class="swbig"></span><input class="hex" maxlength="7" spellcheck="false" aria-label="HEX"></div>
  <div class="row"><button class="btn" data-p="0">Отмена</button><button class="btn main" data-p="1">Готово</button></div></div>`;
  el.classList.add('on');
  const sv=$('.sv',el), move=e=>{const r=sv.getBoundingClientRect();P.hsv[1]=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));P.hsv[2]=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));update()};
  sv.onpointerdown=e=>{sv.setPointerCapture(e.pointerId);move(e)};
  sv.onpointermove=e=>{if(sv.hasPointerCapture(e.pointerId))move(e)};
  $('.hue',el).oninput=e=>{P.hsv[0]=+e.target.value;update()};
  $('.hex',el).oninput=e=>{let v=e.target.value.trim();if(v[0]!=='#')v='#'+v;if(/^#[0-9a-f]{6}$/i.test(v)){P.hsv=hex2hsv(v);update(v.toLowerCase())}};
  el.onclick=e=>{const b=e.target.closest('[data-p]');if(b)closePicker(b.dataset.p==='1');else if(e.target===el)closePicker(false)};
  paint(true);
}
function paint(setHex){
  const el=$('#picker'),[h,s,v]=P.hsv;
  $('.sv',el).style.setProperty('--hue',hsv2hex(h,1,1));
  const d=$('.sv i',el);d.style.left=s*100+'%';d.style.top=(1-v)*100+'%';d.style.background=P.hex;
  $('.hue',el).value=Math.round(h);$('.swbig',el).style.background=P.hex;
  if(setHex)$('.hex',el).value=P.hex;
}
function update(typed){P.hex=typed||hsv2hex(...P.hsv);paint(!typed);P.onLive(P.hex)}
function closePicker(ok){
  if(!P)return;const p=P;P=null;$('#picker').classList.remove('on');document.activeElement.blur();
  if(!ok)p.onLive(p.start);
  p.onDone();
}

/* ---------- обучение при первом входе ---------- */
/* ---------- копия в файл ---------- */
let incoming=null;
function autoText(){
  const v=N.autoBackup();
  if(!v)return 'Выберите файл, он будет обновляться сам';
  if(v==='-1')return 'Не удалось записать: выключите и выберите файл заново';
  return +v?'Последняя копия: '+new Date(+v).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'Появится после первого платежа';
}
// ничего не меняем, пока пользователь не подтвердил замену
function restore(text){
  let data;
  try{const r=JSON.parse(text);if(!Array.isArray(r.subs))throw 0;data=clean(r)}catch(e){return toast('Это не копия Платёжки')}
  incoming=data;
  openSheet(`<h1>Восстановить?</h1><p>В копии платежей: <b>${data.subs.length}</b>, отметок об оплате: <b>${data.history.length}</b>.</p><p class="mute">Сейчас в приложении: ${S.subs.length} и ${S.history.length}. Они будут заменены.</p>
  <button class="btn main" data-act="confirmImport">Заменить</button><button class="btn" data-act="close">Отмена</button>`);
}
window.onFile=()=>{const text=N.takeImport();if(text)restore(text);else fill('set')};

/* ---------- отчёт за год ---------- */
function yearData(y){
  const list=S.history.filter(h=>h.date.startsWith(y+'-')), months=Array(12).fill(0), cats={}, names={};
  for(const h of list){
    months[+h.date.slice(5,7)-1]+=h.price;
    const c=h.cat||(S.subs.find(s=>s.id===h.sid)||{}).cat||'Другое';
    cats[c]=(cats[c]||0)+h.price;
    const n=names[h.sid]||(names[h.sid]={name:h.name,sum:0,count:0});n.sum+=h.price;n.count++;
  }
  const sort=a=>a.sort((a,b)=>b[1]-a[1]);
  return{count:list.length,total:list.reduce((a,h)=>a+h.price,0),months,
    cats:sort(Object.entries(cats)).filter(c=>c[1]>0),top:Object.values(names).sort((a,b)=>b.sum-a.sum).slice(0,5)};
}
function reportSheet(y){
  const d=yearData(y), now=new Date().getFullYear(), max=Math.max(1,...d.months);
  const years=[...new Set([now,...S.history.map(h=>+h.date.slice(0,4))])].sort();
  const forecast=activeSubs().reduce((a,s)=>a+monthly(s),0)*12;
  const line=(a,b)=>`<div class="line"><span class="grow name">${a}</span><span>${b}</span></div>`;
  openSheet(`<h1>Отчёт за год</h1><div class="chips">${years.map(v=>`<button class="chip ${v===y?'on':''}" data-act="ryear" data-v="${v}">${v}</button>`).join('')}</div>
  ${d.count?`<b class="total" style="margin-top:14px">${money(d.total)}</b><p class="mute" style="text-align:center">оплачено, отметок: ${d.count}</p>
  <div class="months">${d.months.map((v,i)=>`<div><i style="height:${v/max*85}%"></i>${'ЯФМАМИИАСОНД'[i]}</div>`).join('')}</div>
  <h2>На что ушло</h2>${d.cats.map(c=>line(esc(c[0]),money(c[1]))).join('')}
  <h2>Самые затратные</h2>${d.top.map(t=>line(esc(t.name),money(t.sum))).join('')}
  <button class="btn main" data-act="rshare" data-v="${y}">Поделиться картинкой</button>`
  :`<p class="mute" style="padding:24px 0;text-align:center">За ${y} год оплат пока нет. Отмечайте платежи, и отчёт соберётся сам.</p>`}
  ${forecast?`<p class="mute" style="margin-top:12px;text-align:center">При нынешних подписках за год выйдет около ${money(Math.round(forecast))}</p>`:''}
  <button class="btn" data-act="close">Закрыть</button>`);
}
// на картинке только суммы и категории: названия платежей могут быть личными
function drawReport(y){
  const d=yearData(y), c=document.createElement('canvas'), x=c.getContext('2d');c.width=1080;c.height=1350;
  const g=x.createLinearGradient(0,0,1080,1350);g.addColorStop(0,'#1b1440');g.addColorStop(1,'#0d0e14');x.fillStyle=g;x.fillRect(0,0,1080,1350);
  const text=(t,px,py,size,color,align='left',bold=400)=>{x.font=`${bold} ${size}px Roboto,sans-serif`;x.fillStyle=color;x.textAlign=align;x.fillText(t,px,py)};
  const sum=v=>numFmt.format(Math.round(v))+' '+S.settings.currency;
  text(`Мои платежи за ${y}`,80,130,54,'#fff','left',700);
  text(sum(d.total),80,290,d.total>=1e7?90:128,'#fff','left',800);
  text('оплачено за год',80,350,34,'#9a9eb5');
  const max=Math.max(1,...d.months);
  d.months.forEach((v,i)=>{const h=Math.max(8,v/max*300),px=80+i*78;x.fillStyle=S.settings.accent;x.fillRect(px,720-h,52,h);text('ЯФМАМИИАСОНД'[i],px+26,765,28,'#9a9eb5','center')});
  d.cats.slice(0,6).forEach((v,i)=>{const py=870+i*68;x.fillStyle=COLORS[i%8];x.fillRect(80,py-28,30,30);text(v[0],130,py,38,'#fff');text(sum(v[1]),1000,py,38,'#fff','right',700)});
  text('Платёжка',540,1300,30,'#6d718a','center');
  return c.toDataURL('image/png');
}
function shareReport(y){N.shareImage(drawReport(y).split(',')[1])}

const GUIDE=[
 ['👋','Добро пожаловать в Платёжку','Все подписки и регулярные платежи в одном месте: что, когда и сколько платить.'],
 ['😊','Как к вам обращаться?','Будем здороваться по имени. Можно пропустить и указать позже в настройках.','name'],
 ['➕','Добавьте платёж','Нажмите «+», выберите шаблон или впишите своё. Укажите сумму, дату и как часто платить.'],
 ['👉','Жесты','Свайп по платежу вправо отмечает оплату, нажатие открывает подробности. Окна закрываются свайпом вниз, разделы листаются в стороны.'],
 ['🎨','Сделайте под себя','Темы, цвета, жидкое стекло и бюджет — в настройках. Верхняя карточка меняется кнопкой ✎.'],
 ['🔔','Не пропускайте оплату','Разрешите уведомления, и мы напомним заранее. Время и дни можно изменить в настройках.']];
let guideStep=0,gx=null,nameOnly=false;
function startGuide(only){nameOnly=!!only;$('#guide').classList.add('on');showStep(only?1:0)}
function showStep(i){
  guideStep=i;const[ic,t,d,kind]=GUIDE[i],last=i===GUIDE.length-1;
  $('#guide').innerHTML=`${nameOnly?'':'<button class="skip" data-g="end">Пропустить</button>'}<div class="gbody"><div class="gico">${ic}</div><h1>${t}</h1><p>${d}</p>
  ${kind==='name'?`<input id="gname" maxlength="30" autocomplete="off" enterkeyhint="done" placeholder="Ваше имя" value="${esc(S.settings.name)}">`:''}</div>
  ${nameOnly?'<button class="btn main" data-g="end">Готово</button>':`<div class="dots">${GUIDE.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
  ${last?'<button class="btn main" data-g="perm">Разрешить уведомления</button><button class="btn" data-g="end">Начать без них</button>':'<button class="btn main" data-g="next">Дальше</button>'}`}`;
}
$('#guide').addEventListener('input',e=>{if(e.target.id==='gname'){S.settings.name=e.target.value.trim().slice(0,30);S.settings.askedName=true;save()}});
$('#guide').addEventListener('keydown',e=>{if(e.target.id==='gname'&&e.key==='Enter'){e.target.blur();nameOnly?endGuide():showStep(guideStep+1)}});
function endGuide(){if(document.activeElement)document.activeElement.blur();$('#guide').classList.remove('on');S.settings.onboarded=true;S.settings.askedName=true;save();render()}
$('#guide').addEventListener('click',e=>{
  const a=e.target.closest('[data-g]');if(!a)return;tap();
  if(a.dataset.g==='next'){if(document.activeElement)document.activeElement.blur();showStep(guideStep+1)}else{endGuide();if(a.dataset.g==='perm')N.requestPermission()}
});
$('#guide').addEventListener('pointerdown',e=>gx=e.target.closest('input,button')?null:e.clientX);
$('#guide').addEventListener('pointerup',e=>{if(gx===null||nameOnly)return;const d=e.clientX-gx;if(d<-60&&guideStep<GUIDE.length-1)showStep(guideStep+1);else if(d>60&&guideStep>0)showStep(guideStep-1)});

/* ---------- запуск ---------- */
window.onBack=()=>{
  if($('#guide').classList.contains('on')){!nameOnly&&guideStep>0?showStep(guideStep-1):endGuide();return true}
  if($('#picker').classList.contains('on')){closePicker(false);return true}
  if($('#detail').classList.contains('on')){closeDetail();return true}
  if($('#sheet').classList.contains('on')){closeSheet();return true}
  if(tab!=='home'){goTab('home');return true}
  return false;
};
// перерисовываем, только если что-то действительно изменилось: фокус окна меняется часто
let seen='';
const stamp=()=>[N.load(),today(),N.canNotify(),N.systemDark(),new Date().getHours()].join('|');
window.onAppResume=()=>{
  if(saveT)save();
  if(stamp()===seen)return;
  load();rollAuto();applyTheme();seen=stamp();
  if(!$('#detail').classList.contains('on')&&!F&&!(document.activeElement&&document.activeElement.matches('input')))render();
};
load();rollAuto();applyTheme();
setInterval(()=>onAppResume(),60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveT)save()});
const d0=new Date();calM=[d0.getFullYear(),d0.getMonth()];
document.body.classList.add('boot');setTimeout(()=>document.body.classList.remove('boot'),900);
render(true);place(0,false);seen=stamp();
if(!S.settings.onboarded){if(S.subs.length){S.settings.onboarded=true;save()}else startGuide()}
if(S.settings.onboarded&&!S.settings.askedName&&!S.settings.name&&!$('#guide').classList.contains('on'))startGuide(true);
