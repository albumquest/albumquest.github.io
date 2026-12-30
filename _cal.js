/* ---------- HOW YOU'RE FEELING + THE CALENDAR: a mood and a note for each day, next to deadlines and streaks. Private: none of it goes out on share links ---------- */
const MOODS=[['😩','Rough'],['😕','Meh'],['🙂','Okay'],['😄','Good'],['🤩','Great']];
const logGet=k=>{const L=HM().log;return (L&&typeof L==='object'&&L[k])||{}};
/* a day is {m: mood 1 to 5, n: note}; an empty day isn't kept */
function logSet(k,ch){const L={...(HM().log||{})},d={...(L[k]||{}),...ch};if(!d.m)delete d.m;if(!String(d.n||'').trim())delete d.n;if(d.m||d.n)L[k]=d;else delete L[k];HMset('log',L,true)}
const moodRow=(k,big)=>{const m=logGet(k).m;return '<div class="mood'+(big?' big':'')+'" role="group" aria-label="How you’re feeling">'+MOODS.map(([e,n],i)=>'<button type="button" data-mood="'+k+'|'+(i+1)+'" aria-pressed="'+(m===i+1)+'" aria-label="'+n+'" title="'+n+'"><span aria-hidden="true">'+e+'</span><small>'+n+'</small></button>').join('')+'</div>'};
let noteOpen=false;
function moodHTML(){const k=ymd(today()),n=logGet(k).n;
  return '<section id="moodS"><div class="sect"><h2>How are we feeling today?</h2><button type="button" class="lnkb" data-goview="cal">Calendar</button></div>'+moodRow(k,true)+
   (noteOpen?'<form id="noteF" data-k="'+k+'"><label class="sr" for="noteT">Note for today</label><textarea id="noteT" maxlength="600" rows="3" placeholder="What’s going on today?">'+esc(n||'')+'</textarea><div class="row"><button type="submit" class="b sm pri">Save</button><button type="button" class="b sm ghost" id="noteX">Cancel</button></div></form>'
    :n?'<button type="button" class="mnote" id="noteB" title="Edit the note"><span>'+esc(n)+'</span></button>':'<button type="button" class="b sm" id="noteB" data-ic="plus">Add a note</button>')+'</section>'}
/* everything with a date on it, on every album that isn't archived */
function calEvents(){const E={},add=(d,x)=>{const k=ymd(d);(E[k]=E[k]||[]).push(x)};if(CALM)return E;
  recList().filter(r=>r.cur||!r.a.archived).forEach(r=>{const rel=parse(r.a.release);if(!rel)return;const ok=withRec(r.id,()=>(Array.isArray(r.a.sched)?r.a.sched:[]).map(x=>[x,isDone(x)]))||[];
    ok.forEach(([x,done])=>{if(x.id!=='release')add(addDays(rel,-7*x.weeks),{t:x.name,sub:whereOf(r.id),where:'p|'+r.id,done})});add(rel,{t:'Release day',sub:whereOf(r.id),where:'p|'+r.id,rel:1})});
  everyTask().forEach(x=>{const d=parse(x.t.due);if(d)add(d,{t:x.t.text,sub:whereOf(x.aid,x.song),where:x.song?'s|'+x.song.id:'a|'+x.aid,done:x.done})});
  Object.values(E).forEach(L=>L.sort((a,b)=>!!b.rel-!!a.rel||!!a.done-!!b.done));return E}
const CAL={y:null,m:0,sel:null};
function vCal(V){const now=today(),tk=ymd(now);if(CAL.y==null){CAL.y=now.getFullYear();CAL.m=now.getMonth()}if(!CAL.sel)CAL.sel=tk;
  const first=new Date(CAL.y,CAL.m,1),n=new Date(CAL.y,CAL.m+1,0).getDate(),lead=first.getDay(),cells=Math.ceil((lead+n)/7)*7,E=calEvents(),ST=streakOf(),did=d=>CALM?0:ST.days[dayKey(d)]||0;
  let g='';for(let i=0;i<cells;i++){const d=addDays(first,i-lead),k=ymd(d),L=logGet(k),ev=E[k]||[],c=did(d),out=d.getMonth()!==CAL.m,late=x=>!x.done&&!x.rel&&d<now;
    const say=[d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}),L.m?'feeling '+MOODS[L.m-1][1].toLowerCase():'',c?c+' finished':'',ev.length?ev.map(x=>x.t).join(', '):'',L.n?'has a note':''].filter(Boolean).join('. ');
    g+='<button type="button" class="cday'+(out?' out':'')+(k===tk?' tod':'')+(k===CAL.sel?' sel':'')+(c?' did'+(did(addDays(d,-1))&&d.getDay()?'':' s0')+(did(addDays(d,1))&&d.getDay()<6?'':' s1'):'')+'" data-day="'+k+'" aria-pressed="'+(k===CAL.sel)+'" aria-label="'+esc(say)+'"><span class="ctop"><b>'+d.getDate()+'</b>'+(L.m?'<span class="cem">'+MOODS[L.m-1][0]+'</span>':'')+'</span>'+
     '<span class="cev">'+ev.slice(0,ev.length>2?1:2).map(x=>'<i class="'+(x.rel?'rel':x.done?'dn':late(x)?'late':'')+'">'+esc(x.t)+'</i>').join('')+(ev.length>2?'<i class="more">+'+(ev.length-1)+' more</i>':'')+(L.n?'<em>'+esc(L.n)+'</em>':'')+'</span></button>'}
  V.innerHTML='<div class="calh"><h1>'+first.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h1><button type="button" class="b sm" id="calT">Today</button><button type="button" class="b ib sm" id="calP" aria-label="Last month">'+IC.chev+'</button><button type="button" class="b ib sm calN" id="calN" aria-label="Next month">'+IC.chev+'</button></div>'+
   '<div class="calw"><div><div class="cwk" aria-hidden="true">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="cgrid">'+g+'</div>'+
    (CALM?'<p class="dim" style="font-size:13px;margin:10px 0 0">Calm mode is on, so streaks and deadlines are hidden.</p>':'<p class="ckey"><span><i class="k1"></i>You finished something</span>'+(ST.streak?'<span>'+streakMood(ST,new Date().getHours())[0]+' '+ST.streak+'-day streak</span>':'')+(ST.best>1?'<span>Best: '+ST.best+' days</span>':'')+'</p>')+'</div><aside class="cpan" id="calD" aria-live="polite"></aside></div>';
  calDay(E)}
function calDay(E){const k=CAL.sel,d=parse(k),box=$('#calD');if(!box)return;const ev=(E||calEvents())[k]||[],now=today(),L=logGet(k),fin=CALM?[]:everyTask().filter(x=>x.done&&x.t.doneAt&&dayKey(x.t.doneAt)===dayKey(d));
  box.innerHTML='<h2>'+d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+'</h2>'+(d<=now?moodRow(k):'')+
   '<label class="fld"><span>Note</span><textarea id="calNote" data-k="'+k+'" maxlength="600" rows="4" placeholder="'+(d>now?'Something to remember for this day':'What was going on?')+'">'+esc(L.n||'')+'</textarea></label>'+
   (ev.length?'<div><h3>Deadlines</h3><ul class="clist">'+ev.map(x=>'<li class="'+(x.done?'dn':!x.rel&&d<now?'late':'')+'"><span>'+esc(x.t)+(x.done?' <small>done</small>':!x.rel&&d<now?' <small>past due</small>':'')+'</span><button type="button" class="tsub" data-where="'+esc(x.where)+'">'+esc(x.sub)+'</button></li>').join('')+'</ul></div>':'')+
   (fin.length?'<div><h3>Finished</h3><ul class="clist">'+fin.map(x=>'<li><span>'+esc(x.t.text)+'</span>'+whereBtn(x.aid,x.song)+'</li>').join('')+'</ul></div>':'')}
const calGo=(k,f)=>{CAL.sel=k;const d=parse(k);CAL.y=d.getFullYear();CAL.m=d.getMonth();draw(true);if(f){const b=$('[data-day="'+k+'"]');b&&b.focus({preventScroll:true})}};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-mood],#noteB,#noteX,[data-day],#calT,#calP,#calN');if(!t)return;
  if(t.dataset.mood){const [k,m]=t.dataset.mood.split('|'),same=logGet(k).m===+m,at=t.dataset.mood;const nt=$('#noteT'),keep=nt&&nt.value;logSet(k,{m:same?0:+m});draw(true);const nn=$('#noteT');if(nn&&keep!=null)nn.value=keep;const b=$('[data-mood="'+at+'"]');b&&b.focus({preventScroll:true})}
  else if(t.id==='noteB'){noteOpen=true;draw(true);const n=$('#noteT');if(n){n.focus();n.setSelectionRange(n.value.length,n.value.length)}}
  else if(t.id==='noteX'){noteOpen=false;draw(true);$('#noteB').focus()}
  else if(t.dataset.day){calGo(t.dataset.day,true);if(innerWidth<=1000)$('#calD').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(t.id==='calT')calGo(ymd(today()));
  else{const d=new Date(CAL.y,CAL.m+(t.id==='calN'?1:-1),1),id=t.id;CAL.y=d.getFullYear();CAL.m=d.getMonth();CAL.sel=d.getFullYear()===today().getFullYear()&&d.getMonth()===today().getMonth()?ymd(today()):ymd(d);draw(true);$('#'+id).focus()}});
document.addEventListener('submit',e=>{if(e.target.id!=='noteF')return;e.preventDefault();logSet(e.target.dataset.k,{n:$('#noteT').value.trim().slice(0,600)});noteOpen=false;draw(true);$('#noteB').focus()});
document.addEventListener('input',e=>{if(e.target.id==='calNote')logSet(e.target.dataset.k,{n:e.target.value.slice(0,600)})});
document.addEventListener('change',e=>{if(e.target.id!=='calNote')return;const c=$('[data-day="'+e.target.dataset.k+'"] .cev');if(!c)return;const o=c.querySelector('em'),v=e.target.value.trim();if(o)o.remove();if(v)c.insertAdjacentHTML('beforeend','<em>'+esc(v)+'</em>')});
document.addEventListener('keydown',e=>{if(e.target.id==='noteT'&&e.key==='Escape'){e.preventDefault();$('#noteX').click();return}const b=e.target.closest&&e.target.closest('[data-day]'),m={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!b||!m)return;e.preventDefault();calGo(ymd(addDays(parse(b.dataset.day),m)),true)});
