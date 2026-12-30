/* ---------- EDIT SEVERAL: pick songs or tasks, change them all at once, undo if it wasn't what you meant ---------- */
const BT={on:null,ids:new Set(),undo:null,msg:''};
const btKeys=()=>BT.on==='songs'?$$('#view .trow[data-song]').filter(r=>!r.hidden).map(r=>r.dataset.song):$$('#view .tdl li').map(btKey).filter(Boolean);
const btKey=li=>{const i=li.querySelector('[data-td],[data-ck]');return i?(i.dataset.ck?'c|'+i.dataset.ck:i.dataset.td):''};
/* what a change can touch, kept so Undo can put it back exactly */
const BT_F=['lv','lvv','p','stoke','tasks','check','ckv','parts'];
const btCopy=o=>{const c={};BT_F.forEach(k=>{if(o[k]!==undefined)c[k]=JSON.parse(JSON.stringify(o[k]))});return c};
const btBack=(o,c)=>BT_F.forEach(k=>{if(c[k]===undefined)delete o[k];else o[k]=c[k]});
const btSnap=(songIds,recIds)=>({s:songIds.map(id=>[id,ownS(id)]).filter(x=>x[1]).map(([id,s])=>[id,btCopy(s)]),r:recIds.map(id=>[id,recOf(id)]).filter(x=>x[1]).map(([id,r])=>[id,btCopy(r.a)])});
function btRestore(u){u.s.forEach(([id,c])=>{const s=ownS(id);if(s){btBack(s,c);shelfSave(s)}});if(u.r.length){u.r.forEach(([id,c])=>{const r=recOf(id);if(r)btBack(r.a,c)});saveAlbum()}}
function btSet(on){BT.on=on;BT.ids.clear();BT.undo=null;BT.msg='';popClose();draw(true);if(on){const b=$('#btAll');b&&b.focus()}}
function btPaint(){const b=$('#btBar'),sync=view==='tracks'?'songs':view==='todo'?'tasks':null;if(BT.on&&BT.on!==sync){BT.on=null;BT.ids.clear();BT.undo=null}
  document.body.classList.toggle('batch',!!BT.on);if(!BT.on){if(b)b.remove();return}
  const rows=BT.on==='songs'?$$('#view .trow[data-song]'):$$('#view .tdl li'),all=btKeys();[...BT.ids].forEach(k=>{if(!all.includes(k))BT.ids.delete(k)});
  rows.forEach(r=>{const k=BT.on==='songs'?r.dataset.song:btKey(r),on=BT.ids.has(k);if(!k)return;r.classList.toggle('picked',on);r.setAttribute('aria-selected',on);r.draggable=false;let c=r.querySelector('.bpk');
    if(!c){c=document.createElement('button');c.type='button';c.className='bpk';c.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.500 8.500l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';(BT.on==='songs'?r.querySelector('.n')||r:r).prepend(c)}
    const nm=BT.on==='songs'?(songs[k]||{}).title:(r.querySelector('.tl')||{}).textContent;c.setAttribute('aria-pressed',on);c.setAttribute('aria-label','Select '+nm);c.dataset.bk=k});
  let bar=b;if(!bar){bar=document.createElement('div');bar.id='btBar';bar.setAttribute('role','region');bar.setAttribute('aria-label','Edit several');document.body.appendChild(bar)}
  const n=BT.ids.size,dis=n?'':' disabled',sel=(id,lab,o)=>'<label class="sr" for="'+id+'">'+lab+'</label><select id="'+id+'"'+dis+'><option value="">'+lab+'</option>'+o.map(([v,t])=>'<option value="'+v+'">'+t+'</option>').join('')+'</select>',PR=[[3,'High'],[2,'Medium'],[1,'Low'],[0,'None']];
  const pl=$('#player');bar.style.bottom=(pl.hidden?0:pl.offsetHeight)+12+'px';
  bar.innerHTML='<b aria-live="polite">'+(BT.msg||(n?n+' selected':BT.on==='songs'?'Pick some songs':'Pick some tasks'))+'</b>'+(BT.undo?'<button type="button" class="b sm" id="btUndo">Undo</button>':'')+'<button type="button" class="b sm" id="btAll">'+(n&&n===all.length?'Clear':'Select all')+'</button>'+
   (BT.on==='songs'?sel('btStage','Progress',LVS.map((x,i)=>[i,x.charAt(0)+x.slice(1).toLowerCase()]))+sel('btStoke','Stoke',[10,9,8,7,6,5,4,3,2,1].map(v=>[v,v+' · '+stkMood(v)])):'')+sel('btPrio','Priority',PR)+(BT.on==='tasks'?'<button type="button" class="b sm" id="btDone"'+dis+'>Mark done</button>':'')+'<button type="button" class="b sm pri" id="btX">Finish</button>'}
function btApply(what,v){const ids=[...BT.ids];if(!ids.length)return;let n=0,ss=[],rr=[];
  if(BT.on==='songs'){ss=ids;const u=btSnap(ss,[]);ids.forEach(id=>{const s=songs[id];if(!s)return;
      if(what==='stage')setLevel(s,v);else if(what==='stoke')s.stoke=v;
      else{(s.tasks||[]).forEach(t=>{if(!t.done){v?t.pr=v:delete t.pr;n++}});const L=ckOf(s,'s'),st=stepOf(s,L);if(st){st.items.forEach(i=>{if(!i.d){v?i.pr=v:delete i.pr;n++}});if(!Array.isArray(s.check))s.check=L}}
      saveSong(id,0)});BT.undo=u;
    BT.msg=what==='stage'?ids.length+' set to '+LVS[v].toLowerCase():what==='stoke'?ids.length+' set to '+v+' stoked':n?n+' task'+(n===1?'':'s')+' set to '+PRN[v].toLowerCase()+' priority':'Those songs have no open tasks'}
  else{const own=k=>k.slice(0,2)==='c|'?k.split('|')[1]:k.split('|')[0],rid=o=>o==='rec'?album.id:/^rec@/.test(o)&&!ownS(o)?o.slice(4):null;ids.forEach(k=>{const o=own(k),r=rid(o);if(r){if(!rr.includes(r))rr.push(r)}else if(!ss.includes(o))ss.push(o)});
    const u=btSnap(ss,rr),now=Date.now();ids.forEach(k=>{const x=prioFind(k);if(!x||!x.t)return;n++;if(what==='done'){if(k.slice(0,2)==='c|'){x.t.d=true;x.t.dAt=now}else{x.t.done=true;x.t.doneAt=now}}else v?x.t.pr=v:delete x.t.pr;x.save()});BT.undo=u;
    BT.msg=n+(what==='done'?' marked done':' set to '+PRN[v].toLowerCase()+' priority')}
  try{localStorage.removeItem(NXK())}catch(e){}draw(true)}
document.addEventListener('click',e=>{const q=s=>e.target.closest&&e.target.closest(s);
  if(q('#btGo')){e.stopImmediatePropagation();btSet(BT.on?null:view==='todo'?'tasks':'songs');return}
  if(!BT.on)return;
  if(q('#btX')){e.stopImmediatePropagation();btSet(null);const g=$('#btGo');g&&g.focus();return}
  if(q('#btAll')){const A=btKeys(),full=A.length&&A.every(k=>BT.ids.has(k));BT.ids=new Set(full?[]:A);BT.msg='';btPaint();$('#btAll').focus();return}
  if(q('#btUndo')){btRestore(BT.undo);BT.undo=null;BT.msg='Put back';draw(true);$('#btAll').focus();return}
  if(q('#btDone')){btApply('done');return}
  const r=q(BT.on==='songs'?'#view .trow[data-song]':'#view .tdl li');if(!r)return;e.preventDefault();e.stopImmediatePropagation();const k=BT.on==='songs'?r.dataset.song:btKey(r);if(!k)return;BT.ids.has(k)?BT.ids.delete(k):BT.ids.add(k);BT.msg='';btPaint();const b=r.querySelector('.bpk');b&&b.focus({preventScroll:true})},true);
document.addEventListener('change',e=>{const m={btStage:'stage',btStoke:'stoke',btPrio:'prio'}[e.target.id];if(m&&e.target.value!=='')btApply(m,+e.target.value)});
document.addEventListener('keydown',e=>{if(!BT.on)return;if(e.key==='Escape'&&!POP&&$('#sheet').hidden){e.preventDefault();btSet(null);return}if((e.key==='Enter'||e.key===' ')&&e.target.matches&&e.target.matches('.trow[data-song]')){e.preventDefault();e.stopImmediatePropagation();e.target.click()}},true);

/* ---------- START OVER: put progress back to zero. Songs, recordings, lyrics and notes are never touched, and the last reset can be undone on this device ---------- */
const RS_K='aqReset',RS={scope:'this',on:{stage:1,boxes:1,parts:1,plan:1,stoke:0,prio:0}};
const RS_N={stage:['Song stages','Every song goes back to Idea'],boxes:['Tasks and checklists','Everything gets unticked'],parts:['Recorded parts','The Tracker clears'],plan:['Plan milestones','Unticked'],stoke:['Stoke','Back to 5'],prio:['Priorities','All cleared']};
const rsLast=()=>{try{const u=JSON.parse(localStorage.getItem(RS_K)||'null');return u&&acct&&u.who===acct.username?u:null}catch(e){return null}};
function rsSheet(){const u=rsLast(),many=recList().length>1;
  openSheet('Reset progress','<p style="margin:0 0 12px">Your songs, recordings, lyrics and notes all stay. This only clears how far along things are.</p>'+
   (many?'<div class="row" role="group" aria-label="Which albums" style="margin:0 0 12px">'+[['this',album.title||'This album'],['all','Every album']].map(([k,n])=>'<button type="button" class="pill" data-rsc="'+k+'" aria-pressed="'+(RS.scope===k)+'">'+esc(n)+'</button>').join('')+'</div>':'')+
   '<div class="rsl">'+Object.entries(RS_N).map(([k,[n,d]])=>'<label><input type="checkbox" data-rs="'+k+'"'+(RS.on[k]?' checked':'')+'><span><b>'+n+'</b><small>'+d+'</small></span></label>').join('')+'</div>'+
   '<p class="dim" style="font-size:13px;margin:12px 0">Your streak and calendar keep the days you already put in.</p><div class="row"><button type="button" class="b bail" id="rsGo">Reset</button><button type="button" class="b ghost" id="sheetX2">Cancel</button></div>'+
   (u?'<p style="margin:16px 0 0;padding-top:14px;border-top:1px solid var(--line);font-size:13px">Last reset: '+esc(fmt(new Date(u.at)))+' at '+clock(u.at)+'. <button type="button" class="lnkb" id="rsUndo">Undo it</button></p>':''))}
function rsRun(){const R=recList().filter(r=>RS.scope==='all'||r.cur),O=RS.on,ids=R.flatMap(r=>recSongs(r.id).map(s=>s.id)),kept=Array.isArray(HM().hist)?HM().hist:[],
    u={who:acct.username,at:Date.now(),snap:btSnap(ids,R.map(r=>r.id)),sched:R.map(r=>[r.id,(r.a.sched||[]).map(x=>!!x.done)]),hist:kept,now:album.now||null};
  try{localStorage.setItem(RS_K,JSON.stringify(u))}catch(e){if(!confirm('There isn’t room on this device to keep an undo. Reset anyway?'))return}
  const past=[],clr=o=>{(o.tasks||[]).forEach(t=>{if(O.boxes&&t.done){if(t.doneAt)past.push(+t.doneAt);t.done=false;delete t.doneAt}if(O.prio)delete t.pr});(Array.isArray(o.check)?o.check:[]).forEach(c=>(c.items||[]).forEach(i=>{if(O.boxes&&i.d){if(i.dAt)past.push(+i.dAt);i.d=false;delete i.dAt}if(O.prio)delete i.pr}))};
  ids.forEach(id=>{const s=ownS(id);clr(s);if(O.stage)setLevel(s,0);if(O.stoke)s.stoke=5;if(O.parts&&s.parts)Object.keys(s.parts).forEach(k=>{if(s.parts[k]==='x')s.parts[k]=''});shelfSave(s)});
  R.forEach(r=>{clr(r.a);if(O.plan)(r.a.sched||[]).forEach(x=>{x.done=false})});if(past.length)album.hm={...(album.hm||{}),hist:kept.concat(past).slice(-4000)};
  if(O.boxes)delete album.now;saveAlbum();try{localStorage.removeItem(NXK())}catch(e){}closeSheet();draw(true);toast('Progress reset. You can undo it from Reset progress')}
function rsUndo(){const u=rsLast();if(!u)return;btRestore(u.snap);u.sched.forEach(([id,L])=>{const r=recOf(id);if(r)(r.a.sched||[]).forEach((x,i)=>{x.done=!!L[i]})});album.hm={...(album.hm||{}),hist:u.hist};if(!u.hist.length)delete album.hm.hist;if(u.now)album.now=u.now;saveAlbum();try{localStorage.removeItem(RS_K)}catch(e){}closeSheet();draw(true);toast('Everything’s back how it was')}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('#rsOpen,#rsGo,#rsUndo,[data-rsc]');if(!t)return;
  if(t.id==='rsOpen')rsSheet();else if(t.dataset.rsc){RS.scope=t.dataset.rsc;$$('[data-rsc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.rsc===RS.scope))}
  else if(t.id==='rsUndo')rsUndo();else{if(!Object.values(RS.on).some(Boolean))return toast('Pick something to reset');if(t.dataset.sure!=='1'){t.dataset.sure='1';t.textContent=RS.scope==='all'?'Yes, reset every album':'Yes, reset it';return}rsRun()}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.rs;if(!k)return;RS.on[k]=e.target.checked?1:0;const b=$('#rsGo');if(b){b.dataset.sure='';b.textContent='Reset'}});
