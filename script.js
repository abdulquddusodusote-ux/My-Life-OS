const KEY='meniscus_v3',$=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const day=s=>new Date(s+'T12:00'),shift=(s,n)=>{const d=day(s);d.setDate(d.getDate()+n);return iso(d)};
const mins=t=>t?+t.slice(0,2)*60+ +t.slice(3,5):null,hm=m=>Math.floor(m/60)+'h '+m%60+'m';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let today=iso(new Date()),view='today',sel=today,list='';
// key:label:type:options
const SCHEMA={
tasks:['Tasks','title:Task','date:Date:date','time:Time:time','mins:Minutes:number','habit:Counts for habit:ref:habits','goal:Goal:ref:goals','area:Life area:ref:areas'],
goals:['Goals','title:Goal','level:Level:select:Life,Year,Month,Week','parent:Part of:ref:goals','area:Life area:ref:areas','date:Deadline:date','notes:Why it matters:long'],
habits:['Habits','title:Habit','target:Days per week:number','area:Life area:ref:areas'],
blocks:['Fixed times','title:Name','start:Starts:time','end:Ends:time','days:Days:days','kind:Type:select:Prayer,Academic,Sleep,Other'],
events:['Events','title:Event','date:Date:date','start:Starts:time','end:Ends:time','repeat:Repeats:select:Once,Weekly,Monthly'],
areas:['Life areas','title:Name','color:Colour:color'],
exams:['Exams','title:Exam','date:Date:date','notes:Notes:long'],
topics:['Revision','title:Topic','date:Next revision:date','step:Times revised:number'],
notes:['Notes','title:Note','notes:Details:long'],
journal:['Journal','title:Title','date:Date:date','notes:Entry:long'],
reviews:['Reviews','title:Week or month','date:Date:date','wins:What went well:long','slip:What slipped:long','next:Next focus:long'],
money:['Savings','title:Saving for','target:Target:number','saved:Saved so far:number'],
trips:['Trips','title:Place','date:Date:date','notes:Plan and packing:long'],
vision:['Vision board','title:Caption','img:Picture:file'],
wish:['Wishlist','title:Item','notes:Notes:long'],
lists:['My own lists','title:List name']};
const A=(title,color)=>({id:title,title,color});
let S;
function fresh(){const s={words:{},log:{},pri:{},breaks:{},items:{},color:'#2f5fa7',theme:'light',remind:['07:00','21:00'],name:''};
for(const k in SCHEMA)s[k]=[];
s.areas=[A('Studies','#2f5fa7'),A('Deen','#8c6d23'),A('Health','#2d8a5f'),A('Money','#7a4fa3'),A('Skills','#c0603f'),A('Relationships','#b8476e')];return s}
function migrate(){const s=fresh(),g=(k,d)=>{try{return JSON.parse(localStorage.getItem('meniscus_v2_'+k))??d}catch{return d}};
const seen={};for(const[d,l]of Object.entries(g('anchors',{})))for(const a of l){const k=a.title+a.startTime+a.endTime;(seen[k]??=(s.blocks.push({id:uid(),title:a.title,start:a.startTime,end:a.endTime,kind:a.category,days:[]}),s.blocks.at(-1))).days.push(+d)}
const old=g('rhythm',null);
(old||[{id:'r1',title:'Study block'},{id:'r5',title:'Anki review'}]).forEach(r=>s.habits.push({id:r.id,title:r.title,target:7,area:'Studies'}));
g('pool',[]).forEach(p=>s.habits.push({id:p.id,title:p.title,target:p.targetSessions}));
for(const[d,l]of Object.entries(g('rhythm_logs',{})))s.log[d]=Object.fromEntries(Object.entries(l).filter(x=>x[1]));
for(const[d,l]of Object.entries(g('slotted_tasks',{})))l.forEach(t=>{const m=+String(t.gapId).split('-')[4]||0;s.tasks.push({id:t.id,title:t.title,date:d,time:String(m/60|0).padStart(2,0)+':'+String(m%60).padStart(2,0),mins:t.durationMinutes,done:t.done})});
g('scratchpad',[]).forEach(t=>s.tasks.push({id:t.id,title:t.text,date:today,done:t.done}));
g('inbox',[]).forEach(t=>s.notes.push({id:t.id,title:t.text}));
g('calendar_events',[]).forEach(e=>{let date=e.date;if(e.isRecurring){date=today;for(let i=0;i<62;i++){const d=shift(today,i);if(e.recurrenceRule=='weekly'?day(d).getDay()==e.weekday:day(d).getDate()==e.dayOfMonth){date=d;break}}}
s.events.push({id:e.id,title:e.title,date,start:e.startTime,end:e.endTime,repeat:e.isRecurring?(e.recurrenceRule=='weekly'?'Weekly':'Monthly'):'Once'})});
g('goals',[]).forEach(x=>s.goals.push({id:x.id,title:x.title,level:{short:'Month',mid:'Year',long:'Life'}[x.horizon],notes:[x.targetDate,x.notes].filter(Boolean).join(' · ')}));
g('wishlist',[]).forEach(x=>s.wish.push({id:x.id,title:x.title,notes:x.notes}));
g('break_days',[]).forEach(d=>s.breaks[d]=1);
if(!s.blocks.some(b=>b.kind=='Sleep'))s.blocks.push({id:uid(),title:'Sleep',start:'23:00',end:'05:00',kind:'Sleep',days:[0,1,2,3,4,5,6]});return s}
function load(){const r=localStorage.getItem(KEY);S=r?JSON.parse(r):migrate()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{alert('Storage is full. Export a backup and remove some pictures.')}}
const W=s=>esc(S.words[s]||s),find=(k,id)=>S[k].find(x=>x.id===id);
const btn=(label,a,d='',c='')=>`<button class="${c}" data-a="${a}" data-d="${esc(d)}">${W(label)}</button>`;
const head=(t,k)=>`<div class="row"><h2 class="grow">${W(t)}</h2>${k?btn('Add','new',k):''}</div>`;
function card(k,x,extra='',tick){const a=x.area&&find('areas',x.area);
return`<div class="card row ${x.done?'done':''}" ${a||x.color?`style="border-left:5px solid ${esc((a||x).color)}"`:''}>${tick?`<button class="tick" data-a="tick" data-d="${k}|${x.id}" aria-label="Done">✓</button>`:''}<div class="grow"><div class="t">${esc(x.title)}</div><small>${extra}</small>${x.img?`<img src="${esc(x.img)}" alt="">`:''}</div>${btn('Edit','edit',k+'|'+x.id)}</div>`}
const many=(k,f,tick)=>S[k].map(x=>card(k,x,f?f(x):esc([x.date,x.notes].filter(Boolean).join(' · ')),tick)).join('')||`<p class="soft">${W('Nothing here yet. Tap Add.')}</p>`;
const on=(e,d)=>e.repeat=='Weekly'?d>=e.date&&day(d).getDay()==day(e.date).getDay():e.repeat=='Monthly'?d>=e.date&&day(d).getDate()==Math.min(day(e.date).getDate(),new Date(+d.slice(0,4),+d.slice(5,7),0).getDate()):d==e.date;
function plan(d){const w=day(d).getDay(),out=[];
S.blocks.filter(b=>b.days?.includes(w)&&!(S.breaks[d]&&b.kind=='Academic')).forEach(b=>{const s=mins(b.start),e=mins(b.end);if(e>s)out.push([s,e,'blocks',b]);else out.push([0,e,'blocks',b],[s,1440,'blocks',b])});
S.events.filter(e=>on(e,d)).forEach(e=>out.push([mins(e.start)??0,mins(e.end)??mins(e.start)??0,'events',e]));
S.tasks.filter(t=>t.date==d&&t.time).forEach(t=>out.push([mins(t.time),Math.min(1440,mins(t.time)+(+t.mins||30)),'tasks',t]));
return out.sort((a,b)=>a[0]-b[0])}
function timeline(d){const now=new Date(),from=d==today?now.getHours()*60+now.getMinutes():d<today?1440:0;let at=0,free=0,h='';
const clock=m=>String(m/60|0).padStart(2,0)+':'+String(m%60).padStart(2,0);
const gap=(a,b)=>{if(b-a<10)return;free+=Math.max(0,b-Math.max(a,from));if(b>from)h+=`<p><button data-a="slot" data-d="${d}|${clock(a)}">＋ ${hm(b-a)} free · ${clock(a)}–${clock(b)}</button></p>`};
plan(d).forEach(([s,e,k,x])=>{gap(at,s);h+=card(k,x,clock(s)+'–'+clock(e),k=='tasks');at=Math.max(at,e)});gap(at,1440);return[h,free]}
function sky(free){const n=new Date(),m=n.getHours()*60+n.getMinutes(),h=n.getHours();
const c=h<5||h>=20?['#0c1330','#2b3a6b']:h<9?['#7a4f8f','#e08a5c']:h<17?['#1f5f9e','#58a6c9']:['#4b2d6f','#c8515a'];
const pt=t=>[15+t/1440*290,90-Math.sin(t/1440*Math.PI)*70];
const dots=S.blocks.filter(b=>b.kind=='Prayer'&&b.days?.includes(n.getDay())).map(b=>`<circle cx="${pt(mins(b.start))[0]}" cy="${pt(mins(b.start))[1]}" r="4" fill="#ffd166"><title>${esc(b.title)}</title></circle>`).join('');
return`<header class="sky" style="background:linear-gradient(${c})"><h1>${W(h<12?'Good morning':h<17?'Good afternoon':'Good evening')}${S.name?', '+esc(S.name):''}</h1><div>${n.toDateString()}</div><svg viewBox="0 0 320 100"><path d="M15 90Q160 -50 305 90" fill="none" stroke="#fff8" stroke-dasharray="3 5"/>${dots}<circle cx="${pt(m)[0]}" cy="${pt(m)[1]}" r="10" fill="${h<6||h>=19?'#eef':'#ffe29a'}"/></svg><b>${hm(free)} ${W('free ahead today')}</b></header>`}
const weekDone=id=>{let n=0;for(let i=0;i<7;i++)if(S.log[shift(today,-i)]?.[id])n++;return n};
function streak(id){let n=0,miss=0;for(let i=0;i<3650&&miss<2;i++){if(S.log[shift(today,-i)]?.[id]){n++;miss=0}else if(i)miss++}return n}
const habits=()=>S.habits.map(x=>`<div class="${S.log[today]?.[x.id]?'done':''}">${card('habits',{...x,done:!!S.log[today]?.[x.id]},`${weekDone(x.id)}/${+x.target||7} in 7 days · ${streak(x.id)} day streak<div class="bar"><i style="width:${Math.min(100,weekDone(x.id)/(+x.target||7)*100)}%"></i></div>`,true)}</div>`).join('');
function goalTree(parent,depth=0){return S.goals.filter(g=>parent?g.parent===parent:!find('goals',g.parent)).map(g=>{const kids=[...S.goals.filter(c=>c.parent===g.id),...S.tasks.filter(t=>t.goal===g.id)],n=kids.filter(k=>k.done).length;
return`<div style="margin-left:${Math.min(depth,3)*14}px">${card('goals',g,`${W(g.level||'Goal')} ${g.date?'· '+g.date:''} ${kids.length?`· ${n}/${kids.length}<div class="bar"><i style="width:${n/kids.length*100}%"></i></div>`:''}`,true)}</div>`+(depth<6?goalTree(g.id,depth+1):'')}).join('')}
function year(){const y=+sel.slice(0,4);let h='<i style="visibility:hidden"></i>'.repeat(new Date(y,0,1).getDay());
for(let d=y+'-01-01';d.startsWith(y);d=shift(d,1)){const r=Object.values(S.log[d]||{}).filter(Boolean).length/(S.habits.length||1);h+=`<i title="${d}"><b style="opacity:${Math.min(1,r)}"></b></i>`}return`<div class="card year">${h}</div>`}
const PAGES={today(){const[t,free]=timeline(today),p=S.pri[today]||{},due=S.topics.filter(x=>x.date&&x.date<=today);
return sky(free)+head('Top priority')+`<div class="card row ${p.done?'done':''}">${btn('✓','pdone','','tick')}<div class="grow t">${esc(p.text||'')}</div>${btn('Set','pri')}</div>`+
S.exams.filter(e=>e.date>=today).sort((a,b)=>a.date<b.date?-1:1).slice(0,3).map(e=>card('exams',e,Math.round((day(e.date)-day(today))/864e5)+' days left')).join('')+
(due.length?head('Revise today')+due.map(x=>card('topics',x,'Tap ✓ when revised',true)).join(''):'')+
head('To do','tasks')+S.tasks.filter(x=>!x.time&&(x.date==today||(!x.done&&(!x.date||x.date<today)))).map(x=>card('tasks',x,x.date<today?'Carried over':'',true)).join('')+
head('Habits','habits')+habits()+head('Your day')+btn(S.breaks[today]?'Break day is on':'Make today a break day','break')+t},
plan(){return head('Plan a day')+`<input type="date" id="pick" value="${sel}">`+`<div class="chips">${btn('Add task','slot',sel+'|')}${btn('Add event','new','events')}${btn('Fixed times','open','blocks')}</div>`+timeline(sel)[0]},
goals(){return head('Goals','goals')+(goalTree()||`<p class="soft">${W('Start with one life goal, then add smaller goals under it.')}</p>`)},
progress(){const late=S.tasks.filter(t=>!t.done&&t.date&&t.date<today).length,low=S.habits.filter(h=>weekDone(h.id)<(+h.target||7));
return head('Your year')+year()+head('Habits')+habits()+head('What slipped')+`<div class="card">${late} overdue tasks<br>${low.map(h=>esc(h.title)).join(', ')||'Every habit is on target'}</div>`+head('Weekly and monthly reviews','reviews')+many('reviews',x=>esc([x.date,x.next].filter(Boolean).join(' · ')))},
more(){if(list){const k=list;if(S.lists.some(l=>l.id===k))return btn('Back','open','')+head(find('lists',k).title,k)+((S.items[k]||[]).map(x=>card(k,x,esc(x.notes),true)).join(''));
return btn('Back','open','')+head(SCHEMA[k][0],k)+many(k,k=='money'?x=>`${+x.saved||0} of ${+x.target||0}<div class="bar"><i style="width:${Math.min(100,x.saved/x.target*100||0)}%"></i></div>`:0)}
return head('Everything')+`<div class="chips">${Object.keys(SCHEMA).filter(k=>!['tasks','goals','reviews','lists'].includes(k)).map(k=>btn(SCHEMA[k][0],'open',k)).join('')}${S.lists.map(l=>btn(l.title,'open',l.id)).join('')}</div>`+
head('My own lists','lists')+many('lists')+head('Make it yours')+`<div class="chips">${btn('Name, colour and reminder times','settings')}${btn('Rename any word','rename')}${btn('Light or dark','theme')}${btn('Export backup','export')}${btn('Import backup','import')}</div><input type="file" id="imp" accept=".json" hidden>`+
head('Daily reminders')+`<p class="soft">${W('Tap each one and save it in Google Calendar.')}</p>`+S.remind.map((t,i)=>{const d=today.replace(/-/g,''),a=t.replace(':','');return`<p><a class="btn" target="_blank" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(i?'Review your day':'Plan your day')}&dates=${d}T${a}00/${d}T${a}00&recur=RRULE:FREQ%3DDAILY&details=${encodeURIComponent(location.href)}">${t}</a></p>`}).join('')}};
function render(){today=iso(new Date());document.documentElement.dataset.theme=S.theme;document.documentElement.style.setProperty('--ac',S.color);
$('#app').innerHTML=PAGES[view]();$('#nav').innerHTML=['today','plan','goals','progress','more'].map(v=>btn(v[0].toUpperCase()+v.slice(1),'go',v,v==view?'on':'')).join('')}
function form(title,fields,val,done,del){const d=$('#dlg');
d.innerHTML=`<form><h2>${W(title)}</h2>${fields.map(f=>{const[k,l,t='text',o]=f.split(':'),v=val[k]??'';let i;
if(t=='select'||t=='ref'){const opts=t=='ref'?[['','None'],...S[o].filter(x=>x.id!==val.id).map(x=>[x.id,x.title])]:o.split(',').map(x=>[x,x]);i=`<select name="${k}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`).join('')}</select>`}
else if(t=='days')i='<div class="chips">'+'Sun Mon Tue Wed Thu Fri Sat'.split(' ').map((n,j)=>`<span><input type="checkbox" style="width:auto" name="days" value="${j}" ${!val.days||val.days.includes(j)?'checked':''}> ${n}</span>`).join('')+'</div>';
else if(t=='long')i=`<textarea name="${k}" rows="3">${esc(v)}</textarea>`;
else i=`<input name="${k}" type="${t}" ${t=='file'?'accept="image/*"':`value="${esc(v)}"`} ${k=='title'?'required':''}>`;
return`<label>${W(l)}${i}</label>`}).join('')}<div class="row"><button class="pri">${W('Save')}</button><button type="button" data-a="close">${W('Cancel')}</button>${del?`<button type="button" id="del">${W('Delete')}</button>`:''}</div></form>`;
d.querySelector('form').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),o=Object.fromEntries(fd);
if(fields.some(f=>f.includes(':days')))o.days=fd.getAll('days').map(Number);
if(o.img instanceof File){if(o.img.size){const b=await createImageBitmap(o.img),c=document.createElement('canvas'),r=Math.min(1,600/b.width);c.width=b.width*r;c.height=b.height*r;c.getContext('2d').drawImage(b,0,0,c.width,c.height);o.img=c.toDataURL('image/jpeg',.7)}else delete o.img}
done(o);d.close();save();render()};
if(del)d.querySelector('#del').onclick=()=>{if(confirm('Delete this?')){del();d.close();save();render()}};d.showModal()}
const custom=k=>S.lists.some(l=>l.id===k),rows=k=>custom(k)?(S.items[k]??=[]):S[k];
function edit(k,id,preset={}){const a=rows(k),x=a.find(i=>i.id===id);
form(custom(k)?find('lists',k).title:SCHEMA[k][0],custom(k)?['title:Title','date:Date:date','notes:Notes:long']:SCHEMA[k].slice(1),x||preset,o=>x?Object.assign(x,o):a.push({id:uid(),...preset,...o}),x&&(()=>a.splice(a.indexOf(x),1)))}
const ACT={go(v){view=v;list='';scrollTo(0,0)},open(k){view='more';list=k},new:k=>edit(k),edit(d){edit(...d.split('|'))},close(){$('#dlg').close()},
quick(){edit('tasks',null,{date:view=='plan'?sel:today})},slot(d){const[date,time]=d.split('|');edit('tasks',null,{date,time,mins:30})},
tick(d){const[k,id]=d.split('|');if(k=='habits'){const l=S.log[today]??={};l[id]=!l[id];return}const x=rows(k).find(i=>i.id===id);
if(k=='topics'){x.step=(+x.step||0)+1;x.date=shift(today,[1,3,7,14,30][Math.min(x.step,4)]);return}
x.done=!x.done;if(x.habit)(S.log[x.date||today]??={})[x.habit]=x.done},
pri(){form('Top priority',['text:The one thing that matters today'],S.pri[today]||{},o=>S.pri[today]=o)},pdone(){const p=S.pri[today];if(p)p.done=!p.done},
break(){S.breaks[today]=!S.breaks[today]},theme(){S.theme=S.theme=='dark'?'light':'dark'},
settings(){form('Make it yours',['name:Your name','color:Main colour:color','am:Morning reminder:time','pm:Evening reminder:time'],{name:S.name,color:S.color,am:S.remind[0],pm:S.remind[1]},o=>{S.name=o.name;S.color=o.color;S.remind=[o.am||'07:00',o.pm||'21:00']})},
rename(){form('Rename any word',['old:Word or title exactly as shown','neu:New name (leave empty to reset)'],{},o=>{const k=Object.keys(S.words).find(k=>S.words[k]===o.old)||o.old;o.neu?S.words[k]=o.neu:delete S.words[k]})},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`meniscus-${today}.json`;a.click()},
import(){$('#imp').click()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;ACT[b.dataset.a](b.dataset.d);if(!['close','import','export','new','edit','quick','slot','pri','settings','rename'].includes(b.dataset.a)){save();render()}});
document.addEventListener('change',async e=>{if(e.target.id=='pick'&&e.target.value){sel=e.target.value;render()}
if(e.target.id=='imp'){try{const o=JSON.parse(await e.target.files[0].text());if(!o.tasks||!o.areas)throw 0;S=o;save();render()}catch{alert('That file is not a backup from this version.')}}});
load();save();render();navigator.storage?.persist?.();
setInterval(()=>{if(!$('#dlg').open&&view=='today')render()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!$('#dlg').open)render()});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
