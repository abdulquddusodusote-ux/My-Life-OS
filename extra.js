(()=>{
const q=s=>document.querySelector(s),ls=localStorage,API='https://api.github.com';
const enc=new TextEncoder,b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function key(pw,salt){const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function lock(o,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),d=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pw,salt),enc.encode(JSON.stringify(o)));return JSON.stringify({stamp:o.stamp,salt:b64(salt),iv:b64(iv),d:b64(new Uint8Array(d))})}
async function unlock(t,pw){const x=JSON.parse(t);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(x.iv)},await key(pw,un(x.salt)),un(x.d))))}
let S=null;try{S=JSON.parse(ls.mn_sync)}catch{}
let busy=false,stop=false,state=S?'Connected':'Not connected';
const snap=()=>JSON.stringify({...M,stamp:0}),hash=s=>{let h=0;for(let i=0;i<s.length;i++)h=h*31+s.charCodeAt(i)|0;return h};
const gh=async(path,opt={},token=S.token)=>{const r=await fetch(API+path,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}});if(!r.ok)throw new Error(r.status==401?'GitHub rejected the token.':'GitHub error '+r.status);return r.json()};
const read=async(id,token)=>{const f=(await gh('/gists/'+id,{},token)).files['meniscus.json'];return f.truncated?(await fetch(f.raw_url)).text():f.content};
const remember=()=>ls.mn_sync=JSON.stringify(S);
function use(o){stop=true;ls.meniscus_preview=JSON.stringify(o);S.base=o.stamp;S.hash=hash(JSON.stringify({...o,stamp:0}));remember();location.reload()}
async function push(){M.stamp=Date.now();keep();const h=hash(snap());await gh('/gists/'+S.id,{method:'PATCH',body:JSON.stringify({files:{'meniscus.json':{content:await lock(M,S.pw)}}})});S.base=M.stamp;S.hash=h;remember()}
async function sync(){if(!S||busy||stop||q('#sheet').classList.contains('open'))return;busy=true;
try{const text=await read(S.id),stamp=JSON.parse(text).stamp,mine=hash(snap())!=S.hash;
if(stamp>S.base){if(mine&&confirm('Both devices changed. OK keeps THIS device’s version. Cancel takes the other one.'))await push();else use(await unlock(text,S.pw))}else if(mine)await push();state='Synced '+new Date().toLocaleTimeString()}
catch(e){state='Not synced: '+e.message}busy=false}
async function connect(token,pw){const found=(await gh('/gists?per_page=100',{},token)).find(g=>g.files['meniscus.json']);
if(found){let o;const t=await read(found.id,token);try{o=await unlock(t,pw)}catch{throw new Error('Wrong sync password.')}
if(!confirm('Found your saved planner. Replace what is on this device with it?'))return;S={token,pw,id:found.id};use(o)}
else{M.stamp=Date.now();const g=await gh('/gists',{method:'POST',body:JSON.stringify({description:'Meniscus (encrypted)',public:false,files:{'meniscus.json':{content:await lock(M,pw)}}})},token);S={token,pw,id:g.id,base:M.stamp,hash:hash(snap())};remember();state='Synced'}}
const stars=()=>M.habits.reduce((a,h)=>a+(h.stop?0:total(h)*5),0)+M.tasks.reduce((a,x)=>a+Object.values(x.done||{}).filter(Boolean).length*2,0)+M.goals.reduce((a,g)=>a+(g.steps||[]).filter(s=>s.ok).length*10,0);
const badges=n=>[[10,'First sprout'],[100,'Trail walker'],[300,'Garden keeper'],[700,'High climber'],[1500,'Summit seeker']].filter(b=>n>=b[0]).map(b=>b[1]);
const QUOTES=['Small steps still climb mountains.','Water what you want to grow.','Begin, even if the beginning is rough.','One honest hour beats a perfect plan.','Come back. The garden waited for you.'];
const cal_=(title,date,time,rule='')=>{const d=date.replace(/-/g,''),t=(time||'08:00').replace(':','')+'00';return`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${d}T${t}/${d}T${t}&ctz=Africa/Lagos&details=${encodeURIComponent(location.href.split('#')[0])}${rule?'&recur='+encodeURIComponent('RRULE:'+rule):''}`};
const link=(u,l)=>`<p style="margin:10px 0"><a class="mini" style="color:var(--ink);text-decoration:none;display:inline-block" target="_blank" href="${u}">${esc(l)}</a></p>`;
function reminders(){const t=T(),[a,b]=M.remind||['07:00','21:00'];
q('#sheet').innerHTML=`<h2>Reminders</h2><small>Tap each one and save it in Google Calendar, with notifications on. Re-add a class if you change it.</small>${link(cal_('Meniscus: plan your day',t,a,'FREQ=DAILY'),'Every morning at '+a)}${link(cal_('Meniscus: habits and Anki',t,b,'FREQ=DAILY'),'Every evening at '+b)}<button class="mini" data-x="times">Change these times</button>${M.sets[M.set].map(k=>{let d=t;while(!k.days.includes(wd(d)))d=add(d,1);return k.days.length?link(cal_(k.n,d,k.s,'FREQ=WEEKLY;BYDAY='+k.days.map(i=>['MO','TU','WE','TH','FR','SA','SU'][i])),'Class: '+k.n+' '+k.s):''}).join('')}${M.tasks.filter(x=>x.kind&&!x.drop&&x.d>=t).map(x=>link(cal_(x.kind+': '+x.n,x.d,x.t),x.kind+': '+x.n+' · '+x.d)).join('')}`;q('#sheet').classList.add('open')}
function shareCard(){const c=document.createElement('canvas');c.width=c.height=1080;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1080);g.addColorStop(0,'#2b2154');g.addColorStop(1,'#f7b27a');x.fillStyle=g;x.fillRect(0,0,1080,1080);x.fillStyle='#17132b';x.beginPath();x.moveTo(90,1080);x.lineTo(560,470);x.lineTo(1000,1080);x.fill();x.fillStyle='#fbf6ef';x.textAlign='center';
const wk=[0,1,2,3,4,5,6].map(i=>add(T(),-i)),water=M.habits.filter(h=>!h.stop&&!h.hide).reduce((n,h)=>n+wk.filter(d=>ok(h,d)).length,0),done=M.tasks.filter(t=>wk.some(d=>t.done?.[d])).length;
[['My week on Meniscus',70,130],[water+' habit waterings',54,240],[done+' tasks done',54,320],[stars()+' stars',54,400]].forEach(([t,s,y])=>{x.font=`600 ${s}px Georgia`;x.fillText(t,540,y)});
c.toBlob(async b=>{const f=new File([b],'my-week.png',{type:'image/png'});if(navigator.canShare?.({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else save(b,f.name)})}
const save=(blob,name)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()};
function importOld(){let o;try{o=JSON.parse(ls.meniscus_v3)}catch{}if(!o)return alert('No old Meniscus data found in this browser.');if(M.imported&&!confirm('Already imported once. Import again?'))return;
const today=T(),mon=d=>(d+6)%7;
(o.tasks||[]).forEach(t=>M.tasks.push({id:uid(),n:t.title,d:t.date||today,t:t.time||'',r:'',done:t.done?{[t.date||today]:true}:{}}));
(o.events||[]).forEach(t=>M.tasks.push({id:uid(),n:t.title,d:t.date,t:t.start||'',r:t.repeat=='Weekly'?'weekly':''}));
(o.blocks||[]).filter(b=>b.kind!='Prayer').forEach(b=>M.sets[M.set].push({id:uid(),n:b.title,s:b.start,e:b.end,days:(b.days||[]).map(mon)}));
(o.habits||[]).forEach(h=>{let x=M.habits.find(a=>a.n.toLowerCase()==h.title.toLowerCase());if(!x)M.habits.push(x=hb(h.title,'#f2c778'));for(const[d,l]of Object.entries(o.log||{}))if(l[h.id]){x.log[d]=+x.goal||1;if(d<x.start)x.start=d}});
(o.goals||[]).forEach(g=>M.goals.push({id:uid(),n:g.title,why:g.notes||'',start:today,steps:[]}));
(o.wish||[]).forEach(w=>M.wish.push({id:uid(),n:w.title,text:w.notes||''}));
(o.notes||[]).forEach(n=>M.journal.push({id:uid(),n:n.title,d:today,text:n.notes||''}));
M.imported=1;keep();day();cal();alert('Imported. Your old data is still there too.')}
q('#pri').insertAdjacentHTML('beforebegin','<div id="cheer"></div>');
function extras(){M.words??={};const n=stars(),d=T(),why=M.goals.find(g=>g.why&&prog(g)<100)?.why;
q('#cheer').innerHTML=`<div class="card" style="margin-bottom:10px"><div class="row"><span class="grow">${esc(why&&new Date().getDate()%2?'Your why: '+why:QUOTES[new Date().getDate()%5])}</span><b class="serif" style="color:var(--gold)">★ ${n}</b></div><small>${badges(n).join(' · ')||'Your first badge arrives at 10 stars'}</small></div>`;
q('#tk').textContent=M.priDone==d?'✓':'';if(!M.pri)q('#pt').textContent='Set your priority';
const m=q('#more section');if(!sec)m.insertAdjacentHTML('beforeend',`<h2>Tools</h2><button class="mini on" data-x="sync">Sync devices</button><button class="mini" data-x="remind">Reminders</button><button class="mini" data-x="share">Share my week</button><button class="mini" data-x="export">Save backup</button><button class="mini" data-x="restore">Restore backup</button><button class="mini" data-x="old">Import old data</button><button class="mini" data-x="words">Rename a label</button><input type="file" id="file" accept=".json" hidden><p><small>Sync: ${esc(state)}</small></p>`);words()}
function words(){const w=Object.entries(M.words||{});if(!w.length)return;const it=document.createTreeWalker(document.body,4);let n;while(n=it.nextNode()){const hit=w.find(([a])=>n.nodeValue.trim()==a);if(hit&&!n.parentElement.closest('script,style,textarea'))n.nodeValue=n.nodeValue.replace(hit[0],hit[1])}}
const X={share:shareCard,remind:reminders,old:importOld,export(){save(new Blob([JSON.stringify(M)],{type:'application/json'}),`meniscus-${T()}.json`)},restore(){q('#file').click()},
times(){const[a,b]=M.remind||['07:00','21:00'];ask(`<h2>Reminder times</h2>${inp('Morning','a',a,'time','required')}${inp('Evening','b',b,'time','required')}`,o=>M.remind=[o.a,o.b])},
words(){ask(`<h2>Rename a label</h2>${inp('Current wording, exactly as shown','a','','text','required')}${inp('New wording','b','','text','required')}`,o=>{const old=Object.keys(M.words).find(k=>M.words[k]==o.a)||o.a;M.words[old]=o.b})},
sync(){q('#sheet').innerHTML=S?`<h2>Sync is on</h2><p><small>${esc(state)}</small></p><button class="go" data-x="now">Sync now</button> <button class="mini" data-x="off">Turn off on this device</button>`:`<h2>Sync devices</h2><small>Paste a GitHub token that has only the “gist” permission, and choose a sync password. Use the same two on every device.</small><form id="con"><input name="token" placeholder="GitHub token" required autocomplete="off"><input name="pw" type="password" placeholder="Sync password (8 or more)" minlength="8" required><button class="go">Connect</button></form><p id="err" class="warn"></p>`;q('#sheet').classList.add('open');
const f=q('#con');if(f)f.onsubmit=async e=>{e.preventDefault();q('#err').textContent='Connecting…';try{await connect(f.token.value.trim(),f.pw.value);q('#sheet').classList.remove('open');day()}catch(x){q('#err').textContent=x.message}}},
async now(){q('#sheet').classList.remove('open');await sync();day()},off(){ls.removeItem('mn_sync');S=null;state='Not connected';q('#sheet').classList.remove('open');day()}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id=='pri'){M.priDone=M.priDone==T()?'':T();keep();day()}if(b.dataset.x){e.stopPropagation();X[b.dataset.x]()}else words()});
document.addEventListener('change',async e=>{if(e.target.id!='file')return;try{const o=JSON.parse(await e.target.files[0].text());if(!o.tasks||!o.sets)throw 0;if(!confirm('Replace everything here with this backup?'))return;ls.meniscus_preview=JSON.stringify({...o,stamp:Date.now()});location.reload()}catch{alert('That is not a Meniscus backup.')}});
const d6=day;day=function(){d6();extras()};day();
sync();setInterval(sync,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
})();
