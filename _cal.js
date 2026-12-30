/* ---------- CHECK-INS + THE CALENDAR: how the record's going, with a time on each one, next to deadlines and streaks.
   Check-ins stay with you unless you flip Share on that one; then it also goes to the feed other HAQ artists see ---------- */
const MOODS=[['😩','Rough'],['😕','Meh'],['🙂','Okay'],['😄','Good'],['🤩','Great']];
const logGet=k=>{const L=HM().log;return (L&&typeof L==='object'&&L[k])||{}};
/* a day is {e:[{id, at, m: mood 1 to 5, n: words, s: song title, p: shared status id}]}. Days from before check-ins had times are {m, n} and still show */
const logDay=k=>{const d=logGet(k),E=(Array.isArray(d.e)?d.e:[]).slice().sort((a,b)=>(a.at||0)-(b.at||0));return d.m||d.n?[{id:'old',m:d.m,n:d.n}].concat(E):E};
function logPut(k,d,more){const L={...(HM().log||{})};if(!d.m)delete d.m;if(!d.n)delete d.n;if(!(d.e||[]).length)delete d.e;if(Object.keys(d).length)L[k]=d;else delete L[k];album.hm={...(album.hm||{}),log:L,...(more||{})};saveAlbum()}
const dayMood=k=>{const E=logDay(k).filter(x=>x.m);return E.length?E[E.length-1].m:0};
const clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
/* one check-in, then a breather: an hour, or until you finish something, whichever comes first */
const CK_GAP=36e5;
function ckLock(){const l=+HM().last||0;if(!l||l>Date.now()+6e4)return 0;const till=l+CK_GAP;return Date.now()>=till||doneAll().some(t=>t>l)?0:till}
const CKD={m:0,n:'',s:null,busy:false};
const EGS=['Struggling on this verse','Finished BGVs today','Can’t find the right snare','Bridge finally works','Need fresh ears on this mix','Got the vocal in one take'];
const moodRow=(at,m,big)=>'<div class="mood'+(big?' big':'')+'" role="group" aria-label="How it’s going">'+MOODS.map(([e,n],i)=>'<button type="button" data-mood="'+at+'|'+(i+1)+'" aria-pressed="'+(m===i+1)+'" aria-label="'+n+'" title="'+n+'"><span aria-hidden="true">'+e+'</span><small>'+n+'</small></button>').join('')+'</div>';
function checkIn(big){const till=ckLock();
  if(till)return '<p class="cklk"><b>You’re checked in.</b> You can go again at '+clock(till)+', or as soon as you finish a task.</p>';
  if(CKD.s==null){const n=nowGet();CKD.s=n&&n.s?n.s.id:''}
  const T=tracks(),cur=CKD.s&&ownS(CKD.s),L=cur&&!T.includes(cur)?[cur].concat(T):T,sh=!!HM().share;
  return moodRow('now',CKD.m,big)+'<form id="ckF" class="ckf'+(CKD.m||CKD.n?' on':'')+'"><label class="sr" for="ckT">What’s on your mind?</label><input id="ckT" maxlength="280" autocomplete="off" placeholder="What’s on your mind?" value="'+esc(CKD.n)+'"><div class="ckr">'+
   (L.length?'<label class="sr" for="ckS">Song</label><select id="ckS"><option value="">Any song</option>'+L.map(s=>'<option value="'+esc(s.id)+'"'+(CKD.s===s.id?' selected':'')+'>'+esc(s.title)+'</option>').join('')+'</select>':'')+
   '<label class="sw"><input type="checkbox" id="ckP"'+(sh?' checked':'')+'> Share with the class</label><button type="submit" class="b sm pri" id="ckGo">'+(sh?'Share it':'Save it')+'</button></div></form>'}
const ckRow=(k,x,home)=>'<li><span class="ckt2">'+(x.at?clock(x.at):'')+'</span><div>'+(x.m?'<span class="cke" title="'+MOODS[x.m-1][1]+'">'+MOODS[x.m-1][0]+'</span> ':'')+(x.n?'<span class="ckn">'+esc(x.n)+'</span>':x.m?MOODS[x.m-1][1]:'')+(x.s||x.p?'<small>'+esc([x.s,x.p?'Shared':''].filter(Boolean).join(' · '))+'</small>':'')+'</div><button type="button" class="b ghost ib sm" '+(home?'data-ckh':'data-ckx')+'="'+esc(k+'|'+x.id)+'" aria-label="'+(home?'Hide this from Home. It stays on your calendar':'Delete this check-in')+'" title="'+(home?'Hide from Home (stays on your calendar)':'Delete')+'">'+IC.x+'</button></li>';
function moodHTML(){const k=ymd(today()),E=logDay(k).filter(x=>!x.hid).reverse();
  return '<section id="moodS"><div class="sect"><h2>How are we feeling today?</h2><button type="button" class="lnkb" data-goview="cal">Calendar</button></div>'+checkIn(true)+
   (E.length?'<ul class="cklst">'+E.slice(0,3).map(x=>ckRow(k,x,1)).join('')+'</ul>'+(E.length>3?'<button type="button" class="lnkb" data-goview="cal">'+(E.length-3)+' more today</button>':''):'')+'</section>'}
async function ckSend(){if(CKD.busy)return;const n=CKD.n.trim().slice(0,280),m=CKD.m;if(!n&&!m){toast('Pick a face or write something first');return}if(ckLock()){draw(true);return}
  const so=CKD.s&&ownS(CKD.s),at=Date.now(),k=ymd(new Date(at)),x={id:uid(),at,...(m?{m}:{}),...(n?{n}:{}),...(so?{s:so.title}:{})},share=!!HM().share;CKD.busy=true;
  const d={...logGet(k)};d.e=(d.e||[]).concat([x]);logPut(k,d,{last:at});Object.assign(CKD,{m:0,n:'',s:null});draw(true);
  if(share){try{const id=await rpc('aq_status_post',{p_token:token(),p_mood:m||null,p_body:n||null,p_song:so?so.title:null});const g={...logGet(k)};g.e=(g.e||[]).map(y=>y.id===x.id?{...y,p:+id}:y);logPut(k,g);toast('Shared');await statLoad(true)}catch(er){toast('Saved to your calendar, but it didn’t get shared. '+up(er))}}else toast('Saved to your calendar');
  CKD.busy=false;if(['today','cal'].includes(view)&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))draw(true)}
async function ckDel(ref){const [k,id]=ref.split('|'),d={...logGet(k)};let x=null;if(id==='old'){delete d.m;delete d.n}else{x=(d.e||[]).find(y=>y.id===id);d.e=(d.e||[]).filter(y=>y.id!==id)}
  if(x&&x.p){if(!confirm('Delete this? It comes off the shared feed too.'))return;try{await rpc('aq_status_delete',{p_token:token(),p_id:x.p})}catch(er){toast(up(er));return}statLoad(true)}
  logPut(k,d);draw(true)}

/* ---------- WHAT EVERYBODY'S UP TO: one card per artist, newest first ---------- */
const STAT={items:null,at:0,busy:false,open:{}};
async function statLoad(force){if(!token()||STAT.busy||(!force&&Date.now()-STAT.at<60000))return;STAT.busy=true;try{const r=await rpc('aq_activity',{p_token:token()});STAT.items=Array.isArray(r)?r:[]}catch(e){if(!STAT.items)STAT.items=null}STAT.at=Date.now();STAT.busy=false;statDraw();noteDraw();phLoad((STAT.items||[]).map(x=>x.name))}
/* comments left on your own share links sit in here too. Only you can see those */
function statAll(){const out=(STAT.items||[]).slice(),wk=Date.now()-6048e5;Object.entries(GC).forEach(([sid,L])=>{const s=ownS(sid);if(s)L.forEach(c=>{if(c.at&&new Date(c.at)>wk)out.push({kind:'link',id:c.id,name:c.name||'Someone',body:c.body,t:c.t,sid,song:s.title,created:c.at})})});return out.sort((a,b)=>new Date(b.created)-new Date(a.created))}
/* what happened, said plainly, before what they wrote */
function statWhat(x){if(x.kind==='link')return 'Commented on your song <button type="button" data-where="s|'+esc(x.sid)+'">'+esc(x.song)+'</button>'+(x.t!=null?' at '+mmss(x.t):'');
  if(x.kind==='comment')return 'Commented on '+(x.to_me?'your song ':x.artist===x.name?'their own song ':'')+'<button type="button" data-stpost="'+(+x.post)+'">'+esc(x.song)+'</button>'+(x.to_me||x.artist===x.name?'':' by '+esc(x.artist))+(x.t!=null?' at '+mmss(+x.t):'');
  return 'Checked in'+(x.song?' on '+esc(x.song):'')}
function statBody(){const by=[];statAll().forEach(x=>{let u=by.find(y=>y.name===x.name);if(!u)by.push(u={name:x.name,mine:x.mine,L:[]});u.L.push(x)});
  if(!by.length)return '<p class="mut" style="margin:4px 0 0">Nothing yet this week. Share a check-in or comment on somebody’s song and it’ll show up here.</p>';
  const one=(x,sub)=>{const st=!x.kind||x.kind==='status';return '<div class="stx'+(sub?' sub':'')+(st?'':' com')+(x.hidden?' hid':'')+'"><div><span class="stk1">'+statWhat(x)+'</span><span class="stq">'+(x.mood?'<span class="cke" title="'+MOODS[x.mood-1][1]+'">'+MOODS[x.mood-1][0]+'</span> ':'')+'<span class="ckn">'+esc(x.body||(x.mood?'Feeling '+MOODS[x.mood-1][1].toLowerCase():''))+'</span></span><small>'+esc([timeAgo(x.created),x.hidden?'hidden':'',x.reports?x.reports+' reported':''].filter(Boolean).join(' · '))+'</small></div>'+
     (x.kind==='link'?'':x.can_delete?'<button type="button" class="b ghost ib sm" data-stdel="'+(+x.id)+'"'+(st?'':' data-com="1"')+' aria-label="Delete this">'+IC.x+'</button>':'<button type="button" class="b ghost ib sm" data-strep="'+(+x.id)+'"'+(st?'':' data-com="1"')+' aria-label="Report this" title="Report">'+IC.flag+'</button>')+'</div>'};
  return '<ul class="stl">'+by.slice(0,12).map(u=>{const o=STAT.open[u.name];return '<li>'+(u.L[0].kind==='link'?'<span class="av" aria-hidden="true">'+esc(u.name.slice(0,1).toUpperCase())+'</span>':avHTML(u.name))+'<div class="stu"><b>'+esc(u.name)+(u.mine?' <span class="dim">you</span>':'')+'</b>'+one(u.L[0])+(o?u.L.slice(1).map(x=>one(x,1)).join(''):'')+(u.L.length>1?'<button type="button" class="lnkb" data-stopen="'+esc(u.name)+'" aria-expanded="'+!!o+'">'+(o?'Show less':(u.L.length-1)+' earlier')+'</button>':'')+'</div></li>'}).join('')+'</ul>'}
const statHTML=()=>'<section id="statS"'+(STAT.items?'':' hidden')+' aria-label="What everybody’s up to"><div id="statB">'+(STAT.items?statBody():'')+'</div></section>';
function statDraw(){const S=$('#statS');if(!S||!STAT.items)return;S.hidden=false;$('#statB').innerHTML=statBody()}
/* bring the form back when the breather is over, and keep the feed fresh, without touching anything you're typing in */
let ckWas=0;setInterval(()=>{if(SHV||document.hidden||!['today','cal'].includes(view)||!album)return;const l=ckLock();if(ckWas&&!l&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName))draw(true);ckWas=l;if(view==='today')statLoad()},15000);
/* everything with a date on it, on every album that isn't archived */
function calEvents(){const E={},add=(d,x)=>{const k=ymd(d);(E[k]=E[k]||[]).push(x)};if(CALM)return E;
  recList().filter(r=>r.cur||!r.a.archived).forEach(r=>{const rel=parse(r.a.release);if(!rel)return;const ok=withRec(r.id,()=>(Array.isArray(r.a.sched)?r.a.sched:[]).map(x=>[x,isDone(x)]))||[];
    ok.forEach(([x,done])=>{if(x.id!=='release')add(addDays(rel,-7*x.weeks),{t:x.name,sub:whereOf(r.id),where:'p|'+r.id,done})});add(rel,{t:'Release day',sub:whereOf(r.id),where:'p|'+r.id,rel:1})});
  everyTask().forEach(x=>{const d=parse(x.t.due);if(d)add(d,{t:x.t.text,sub:whereOf(x.aid,x.song),where:x.song?'s|'+x.song.id:'a|'+x.aid,done:x.done})});
  Object.values(E).forEach(L=>L.sort((a,b)=>!!b.rel-!!a.rel||!!a.done-!!b.done));return E}
const CAL={y:null,m:0,sel:null};
function vCal(V){const now=today(),tk=ymd(now);if(CAL.y==null){CAL.y=now.getFullYear();CAL.m=now.getMonth()}if(!CAL.sel)CAL.sel=tk;
  const first=new Date(CAL.y,CAL.m,1),n=new Date(CAL.y,CAL.m+1,0).getDate(),lead=first.getDay(),cells=Math.ceil((lead+n)/7)*7,E=calEvents(),ST=streakOf(),did=d=>CALM?0:ST.days[dayKey(d)]||0;
  let g='';for(let i=0;i<cells;i++){const d=addDays(first,i-lead),k=ymd(d),N=logDay(k),mo=dayMood(k),ev=E[k]||[],c=did(d),out=d.getMonth()!==CAL.m,late=x=>!x.done&&!x.rel&&d<now;
    const say=[d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}),mo?'feeling '+MOODS[mo-1][1].toLowerCase():'',c?c+' finished':'',ev.length?ev.map(x=>x.t).join(', '):'',N.length?N.length+' check-in'+(N.length===1?'':'s'):''].filter(Boolean).join('. ');
    g+='<button type="button" class="cday'+(out?' out':'')+(k===tk?' tod':'')+(k===CAL.sel?' sel':'')+(c?' did'+(did(addDays(d,-1))&&d.getDay()?'':' s0')+(did(addDays(d,1))&&d.getDay()<6?'':' s1'):'')+'" data-day="'+k+'" aria-pressed="'+(k===CAL.sel)+'" aria-label="'+esc(say)+'"><span class="ctop"><b>'+d.getDate()+'</b>'+(mo?'<span class="cem">'+MOODS[mo-1][0]+'</span>':'')+'</span>'+
     '<span class="cev">'+ev.slice(0,ev.length>2?1:2).map(x=>'<i class="'+(x.rel?'rel':x.done?'dn':late(x)?'late':'')+'">'+esc(x.t)+'</i>').join('')+(ev.length>2?'<i class="more">+'+(ev.length-1)+' more</i>':'')+N.filter(x=>x.n).slice(-(ev.length?1:2)).map(x=>'<em>'+(x.at?'<b>'+clock(x.at).replace(' ','').toLowerCase()+'</b> ':'')+esc(x.n)+'</em>').join('')+'</span></button>'}
  V.innerHTML='<div class="calh"><h1>'+first.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h1><button type="button" class="b sm" id="calT">Today</button><button type="button" class="b ib sm" id="calP" aria-label="Last month">'+IC.chev+'</button><button type="button" class="b ib sm calN" id="calN" aria-label="Next month">'+IC.chev+'</button></div>'+
   '<div class="calw"><div><div class="cwk" aria-hidden="true">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="cgrid">'+g+'</div>'+
    (CALM?'<p class="dim" style="font-size:13px;margin:10px 0 0">Calm mode is on, so streaks and deadlines are hidden.</p>':'<p class="ckey"><span><i class="k1"></i>You finished something</span>'+(ST.streak?'<span>'+streakMood(ST,new Date().getHours())[0]+' '+ST.streak+'-day streak</span>':'')+(ST.best>1?'<span>Best: '+ST.best+' days</span>':'')+'</p>')+'</div><aside class="cpan" id="calD" aria-live="polite"></aside></div>';
  calDay(E)}
function calDay(E){const k=CAL.sel,d=parse(k),box=$('#calD');if(!box)return;const ev=(E||calEvents())[k]||[],now=today(),isT=k===ymd(now);
  /* the day as it happened: check-ins and what you finished, in order */
  const T=logDay(k).map(x=>({at:x.at||0,h:ckRow(k,x)})).concat(CALM?[]:everyTask().filter(x=>x.done&&x.t.doneAt&&dayKey(x.t.doneAt)===dayKey(d)).map(x=>({at:+x.t.doneAt,h:'<li><span class="ckt2">'+clock(+x.t.doneAt)+'</span><div><span class="ckd" aria-hidden="true">✓</span> '+esc(x.t.text)+whereBtn(x.aid,x.song)+'</div></li>'}))).sort((a,b)=>a.at-b.at);
  box.innerHTML='<h2>'+d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})+'</h2>'+
   (isT?'<div class="ckwrap">'+checkIn(false)+'</div>':'<form id="dnF" class="ckf on" data-k="'+k+'"><label class="sr" for="dnT">Note</label><input id="dnT" maxlength="280" autocomplete="off" placeholder="'+(d>now?'Something to remember that day':'What was going on?')+'"><div class="ckr"><label class="sr" for="dnH">Time</label><input type="time" id="dnH" title="Time (optional)"><button type="submit" class="b sm">Add note</button></div></form>')+
   (ev.length?'<div><h3>Deadlines</h3><ul class="clist">'+ev.map(x=>'<li class="'+(x.done?'dn':!x.rel&&d<now?'late':'')+'"><span>'+esc(x.t)+(x.done?' <small>done</small>':!x.rel&&d<now?' <small>past due</small>':'')+'</span><button type="button" class="tsub" data-where="'+esc(x.where)+'">'+esc(x.sub)+'</button></li>').join('')+'</ul></div>':'')+
   (T.length?'<div><h3>'+(d>now?'Notes':'The day')+'</h3><ul class="cklst">'+T.map(x=>x.h).join('')+'</ul></div>':'')}
const calGo=(k,f)=>{CAL.sel=k;const d=parse(k);CAL.y=d.getFullYear();CAL.m=d.getMonth();draw(true);if(f){const b=$('[data-day="'+k+'"]');b&&b.focus({preventScroll:true})}};
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('[data-mood],[data-ckx],[data-ckh],[data-stopen],[data-stpost],[data-stdel],[data-strep],[data-day],#calT,#calP,#calN');if(!t)return;
  if(t.dataset.mood){const m=+t.dataset.mood.split('|')[1];CKD.m=CKD.m===m?0:m;const f=$('#ckF');if(f)f.classList.toggle('on',!!(CKD.m||CKD.n.trim()));$$('[data-mood]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mood.split('|')[1]===CKD.m))}
  else if(t.dataset.ckx)ckDel(t.dataset.ckx);
  else if(t.dataset.ckh){const [k,id]=t.dataset.ckh.split('|'),d={...logGet(k)};d.e=(d.e||[]).map(y=>y.id===id?{...y,hid:1}:y);logPut(k,d);draw(true);toast('Hidden from Home. It’s still on your calendar.')}
  else if(t.dataset.stopen){STAT.open[t.dataset.stopen]=!STAT.open[t.dataset.stopen];const n=t.dataset.stopen;statDraw();const b=$('[data-stopen="'+CSS.escape(n)+'"]');b&&b.focus()}
  else if(t.dataset.stpost)go('post',+t.dataset.stpost);
  else if(t.dataset.com&&t.dataset.strep)reportSheet('comment',+t.dataset.strep);
  else if(t.dataset.com){if(!confirm('Delete this comment?'))return;try{await rpc('aq_post_comment_delete',{p_token:token(),p_cid:+t.dataset.stdel});await statLoad(true)}catch(er){toast(up(er))}}
  else if(t.dataset.stdel){if(!confirm('Delete this from the shared feed?'))return;try{await rpc('aq_status_delete',{p_token:token(),p_id:+t.dataset.stdel});const id=+t.dataset.stdel;Object.keys(HM().log||{}).forEach(k=>{const d=logGet(k);if((d.e||[]).some(x=>x.p===id))logPut(k,{...d,e:d.e.map(x=>{if(x.p!==id)return x;const {p,...r}=x;return r})})});await statLoad(true);draw(true)}catch(er){toast(up(er))}}
  else if(t.dataset.strep)openSheet('Report','<form id="stRepF" data-id="'+(+t.dataset.strep)+'"><p style="margin:0 0 10px">Tell us what’s wrong. They won’t see who reported it.</p><label class="sr" for="stWhy">Reason</label><textarea id="stWhy" rows="3" maxlength="500"></textarea><p class="err" id="stMsg"></p><div class="row"><button class="b pri" type="submit">Send report</button></div></form>');
  else if(t.dataset.day){calGo(t.dataset.day,true);if(innerWidth<=1000)$('#calD').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
  else if(t.id==='calT')calGo(ymd(today()));
  else{const d=new Date(CAL.y,CAL.m+(t.id==='calN'?1:-1),1),id=t.id;CAL.y=d.getFullYear();CAL.m=d.getMonth();CAL.sel=d.getFullYear()===today().getFullYear()&&d.getMonth()===today().getMonth()?ymd(today()):ymd(d);draw(true);$('#'+id).focus()}});
document.addEventListener('submit',async e=>{const f=e.target;
  if(f.id==='ckF'){e.preventDefault();CKD.n=$('#ckT').value;ckSend()}
  else if(f.id==='dnF'){e.preventDefault();const n=$('#dnT').value.trim(),h=$('#dnH').value,k=f.dataset.k;if(!n){$('#dnT').focus();return}const d=parse(k),x={id:uid(),n};if(/^\d\d:\d\d/.test(h)){d.setHours(+h.slice(0,2),+h.slice(3,5));x.at=d.getTime()}const g={...logGet(k)};g.e=(g.e||[]).concat([x]);logPut(k,g);draw(true);$('#dnT').focus()}
  else if(f.id==='stRepF'){e.preventDefault();try{await rpc('aq_status_report',{p_token:token(),p_id:+f.dataset.id,p_reason:$('#stWhy').value});closeSheet();toast('Thanks. We’ll take a look.')}catch(er){$('#stMsg').textContent=up(er)}}});
document.addEventListener('input',e=>{if(e.target.id==='ckT'){CKD.n=e.target.value;const f=$('#ckF');if(f)f.classList.toggle('on',!!(CKD.m||CKD.n.trim()))}});
document.addEventListener('change',e=>{if(e.target.id==='ckS')CKD.s=e.target.value;else if(e.target.id==='ckP'){HMset('share',e.target.checked?1:0,true);$('#ckGo').textContent=e.target.checked?'Share it':'Save it'}});
document.addEventListener('keydown',e=>{const b=e.target.closest&&e.target.closest('[data-day]'),m={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];if(!b||!m)return;e.preventDefault();calGo(ymd(addDays(parse(b.dataset.day),m)),true)});
