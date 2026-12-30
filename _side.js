/* ---------- SIDEBAR: you, search, notifications, and a button that shrinks it to icons ---------- */
const PH={};/* username -> photo */
const phOk=p=>typeof p==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)?p:'';
const avHTML=n=>'<span class="av" aria-hidden="true">'+(phOk(PH[n])?'<img src="'+PH[n]+'" alt="">':esc(String(n||'?').slice(0,1).toUpperCase()))+'</span>';
async function phLoad(names){if(!token())return;const want=[...new Set(names)].filter(n=>n&&!(n in PH)).slice(0,40);if(!want.length)return;want.forEach(n=>PH[n]='');
  try{const r=await rpc('aq_photos_get',{p_token:token(),p_names:want});if(r&&typeof r==='object'&&!Array.isArray(r))Object.assign(PH,r)}catch(e){want.forEach(n=>{delete PH[n]});return}statDraw();meDraw()}
const meName=()=>(acct&&(acct.name||acct.username))||'';
function meDraw(){const b=$('#meBtn');if(!b||!acct)return;b.innerHTML=(phOk(PH[acct.username])?'<span class="th"><img src="'+PH[acct.username]+'" alt=""></span>':'<span class="th meini" aria-hidden="true">'+esc(meName().slice(0,1).toUpperCase())+'</span>')+'<span class="lab">'+esc(meName())+'</span>'}
/* a square, small enough to load fast. Redrawing it also drops the location data phones tuck into photos */
function phSquare(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);const n=192,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),s=Math.min(im.width,im.height);g.fillStyle='#fff';g.fillRect(0,0,n,n);g.imageSmoothingQuality='high';g.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,n,n);let q=.86,o=c.toDataURL('image/jpeg',q);while(o.length>56000&&q>.4){q-=.12;o=c.toDataURL('image/jpeg',q)}ok(o)};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('That file isn’t a picture I can open. Try a JPEG or PNG'))};im.src=u})}
function profSheet(){const p=phOk(PH[acct.username]);openSheet('Your profile','<div class="prf"><button type="button" class="prfp" id="phPick" aria-label="'+(p?'Change your photo':'Add a photo')+'">'+(p?'<img src="'+p+'" alt="">':'<span>'+esc(meName().slice(0,1).toUpperCase())+'</span>')+'</button><div class="row"><button type="button" class="b sm" id="phPick2">'+(p?'Change photo':'Add a photo')+'</button>'+(p?'<button type="button" class="b ghost sm" id="phDel">Remove</button>':'')+'</div></div>'+
  '<form id="prfF" style="display:grid;gap:12px"><label class="fld"><span>First name</span><input id="prfN" maxlength="40" autocomplete="given-name" value="'+esc(acct.name||'')+'"></label><p class="dim" style="margin:0;font-size:13px">Your username is '+esc(acct.username)+'. Other HAQ artists see your username and photo next to things you share.</p><p class="err" id="prfE"></p><div class="row"><button class="b pri" type="submit">Save</button></div></form>')}
document.addEventListener('submit',async e=>{if(e.target.id!=='prfF')return;e.preventDefault();try{acct.name=await rpc('aq_name_set',{p_token:token(),p_name:$('#prfN').value})||'';closeSheet();meDraw();draw(true)}catch(er){$('#prfE').textContent=up(er)}});
async function phSave(d){await rpc('aq_photo_set',{p_token:token(),p_data:d});PH[acct.username]=d||'';meDraw();statDraw();if($('#prfF')&&!$('#sheet').hidden){const n=$('#prfN').value;profSheet();$('#prfN').value=n}}

/* ---------- NOTIFICATIONS: comments people leave on your songs, from share links and Explore ---------- */
function noteAll(){const out=[];Object.entries(GC).forEach(([sid,L])=>{const s=ownS(sid);if(s)L.forEach(c=>c.at&&out.push({at:+new Date(c.at),name:c.name||'Someone',body:c.body,t:c.t,song:s.title,go:'s|'+sid}))});
  (STAT.items||[]).forEach(x=>{if(x.kind==='comment'&&x.to_me&&!x.mine)out.push({at:+new Date(x.created),name:x.name,user:1,body:x.body,t:x.t==null?null:+x.t,song:x.song,go:'x|'+x.post})});return out.sort((a,b)=>b.at-a.at).slice(0,60)}
const noteSeen=()=>+HM().seen||Date.now()-6048e5;
function noteDraw(){const b=$('#ntN');if(!b)return;const s=noteSeen(),n=noteAll().filter(x=>x.at>s).length;b.hidden=!n;b.textContent=n>99?'99+':n;const m=$('#menuBtn');if(m)m.classList.toggle('dot',!!n)}
function noteSheet(){const L=noteAll(),s=noteSeen();openSheet('Notifications',L.length?'<ul class="ntl">'+L.map(x=>'<li><button type="button" class="'+(x.at>s?'new':'')+'" data-ntgo="'+esc(x.go)+'">'+(x.user?avHTML(x.name):'<span class="av" aria-hidden="true">'+esc(x.name.slice(0,1).toUpperCase())+'</span>')+'<span><b>'+esc(x.name)+'</b> commented on <b>'+esc(x.song)+'</b>'+(x.t!=null?' at '+mmss(x.t):'')+'<span class="ntb">'+esc(x.body)+'</span><small>'+esc(timeAgo(x.at))+(x.at>s?'<span class="sr">, new</span>':'')+'</small></span></button></li>').join('')+'</ul>':'<p class="mut" style="margin:0">Nothing yet. When somebody comments on one of your songs, from a share link or Explore, it’ll show up here.</p>');
  if(L.length&&L[0].at>s){HMset('seen',Math.max(Date.now(),L[0].at),true);noteDraw()}phLoad(L.filter(x=>x.user).map(x=>x.name))}
setInterval(()=>{if(!SHV&&!document.hidden&&token()&&Date.now()-STAT.at>120000)statLoad()},30000);

/* ---------- SEARCH: songs, lyrics, albums, tasks and pages, on every album ---------- */
const FD={q:'',L:[],i:0,back:null};
const FPAGES=[['today','Home','house'],['tracks','Tracks','list'],['todo','Tasks','check'],['prog','Progress','flame'],['cal','Calendar','cald'],['home','Albums','home'],['sheet','Tracker','grid'],['plan','Plan','cal'],['deck','Lab','flask'],['explore','Explore','compass'],['share','Share','share']];
function findOpen(){if($('#app').hidden||SHV)return;popClose();document.body.classList.remove('sideOpen');let o=$('#findOv');FD.back=document.activeElement;if(!o){o=document.createElement('div');o.id='findOv';o.innerHTML='<div class="fbox" role="dialog" aria-modal="true" aria-label="Search"><div class="fin">'+IC.find+'<input id="findQ" type="text" role="combobox" aria-expanded="true" aria-controls="findL" aria-label="Search songs, lyrics, albums and tasks" placeholder="Search" autocomplete="off" spellcheck="false" maxlength="80"><button type="button" class="b ghost ib sm" id="findX" aria-label="Close search">'+IC.x+'</button></div><div id="findL" role="listbox"></div></div>';document.body.appendChild(o)}
  o.hidden=false;const q=$('#findQ');q.value='';q.placeholder=CALM?'Search songs, lyrics and albums':'Search songs, lyrics, albums, tasks';findRun('');q.focus()}
function findClose(){const o=$('#findOv');if(!o||o.hidden)return;o.hidden=true;const b=FD.back;if(b&&b.isConnected&&b.offsetParent)b.focus()}
function findRun(q){FD.q=q;FD.i=0;const w=q.trim().toLowerCase().split(/\s+/).filter(Boolean),hit=t=>{t=String(t||'').toLowerCase();return w.every(x=>t.includes(x))},R=[];
  const live=recList().filter(r=>r.cur||!r.a.archived),S=live.flatMap(r=>recSongs(r.id).map(s=>({s,r}))),add=(g,L,n)=>{if(L.length)R.push([g,L.slice(0,n)])};
  if(!w.length)add('Recent songs',S.slice().sort((a,b)=>upAt(b.s)-upAt(a.s)).map(({s,r})=>({ic:artOf(r),n:s.title,d:whereOf(r.id),f:()=>goSong(s.id)})),6);
  else{const T=S.filter(({s})=>hit(s.title));add('Songs',T.map(({s,r})=>({ic:artOf(r),n:s.title,d:whereOf(r.id),f:()=>goSong(s.id)})),6);
    add('Albums',live.filter(r=>hit((r.a.title||'Untitled album')+' '+artistOf(r.a))).map(r=>({ic:artOf(r),n:r.a.title||'Untitled album',d:artistOf(r.a),f:()=>goAlb(r.id)})),5);
    if(!CALM)add('Tasks',everyTask().filter(x=>!x.done&&hit(x.t.text)).map(x=>({i:'check',n:x.t.text,d:whereOf(x.aid,x.song),f:()=>x.song?goSong(x.song.id):go('todo')})),6);
    add('Lyrics',S.map(({s,r})=>{const l=String((s.notes||{}).lyrics||'').split('\n').find(hit);return l&&{ic:artOf(r),n:l.trim(),d:s.title+' · '+(r.a.title||'Untitled album'),f:()=>goSong(s.id)}}).filter(Boolean),5)}
  add('Go to',FPAGES.filter(p=>!w.length||hit(p[1])).filter(p=>!CALM||CALM_OK.includes(p[0])).map(([v,n,i])=>({i,n,f:()=>go(v)})),w.length?6:5);
  FD.L=R.flatMap(x=>x[1]);let k=0;$('#findL').innerHTML=FD.L.length?R.map(([g,L])=>'<div class="fg">'+g+'</div>'+L.map(o=>{const i=k++;return '<button type="button" role="option" id="fo'+i+'" class="fo" data-fo="'+i+'" tabindex="-1"><span class="th">'+(o.ic?'<img src="'+o.ic+'" alt="">':IC[o.i||'disc'])+'</span><span><b>'+esc(o.n)+'</b>'+(o.d?'<small>'+esc(o.d)+'</small>':'')+'</span></button>'}).join('')).join(''):'<p class="mut" style="padding:18px 14px;margin:0">Nothing matches “'+esc(q.trim())+'”.</p>';findSel(0)}
function findSel(i){const n=FD.L.length;if(!n){$('#findQ').removeAttribute('aria-activedescendant');return}FD.i=(i+n)%n;$$('.fo').forEach((b,j)=>b.setAttribute('aria-selected',j===FD.i));const b=$('#fo'+FD.i);b.scrollIntoView({block:'nearest'});$('#findQ').setAttribute('aria-activedescendant','fo'+FD.i)}
function findGo(i){const o=FD.L[i];if(!o)return;$('#findOv').hidden=true;o.f()}
document.addEventListener('input',e=>{if(e.target.id==='findQ')findRun(e.target.value)});
document.addEventListener('keydown',e=>{const o=$('#findOv'),on=o&&!o.hidden;if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='k'){if($('#app').hidden||SHV||!$('#sheet').hidden)return;e.preventDefault();on?findClose():findOpen();return}
  if(!on)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();findClose()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();findSel(FD.i+(e.key==='ArrowDown'?1:-1))}else if(e.key==='Enter'&&!e.isComposing&&e.target.id==='findQ'){e.preventDefault();findGo(FD.i)}else if(e.key==='Tab'){e.preventDefault();($('#findQ')===document.activeElement?$('#findX'):$('#findQ')).focus()}},true);

const slimSet=on=>{document.body.classList.toggle('slim',on);const b=$('#slimB');if(b){b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Show the full sidebar':'Shrink the sidebar');b.title=on?'Show the full sidebar':'Shrink the sidebar'}$$('#side .sitem').forEach(x=>{const l=x.querySelector('.lab');if(l)on?x.title=l.textContent:x.removeAttribute('title')})};
const slimOn=()=>{try{return localStorage.getItem('aqSlim')==='1'}catch(e){return false}};
function sideExtras(){meDraw();noteDraw();slimSet(slimOn())}
document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('#slimB,#meBtn,#findB,#mobFind,#ntB,#findX,[data-fo],[data-ntgo],#phPick,#phPick2,#phDel');if(!t){if(e.target.id==='findOv')findClose();return}
  if(t.id==='slimB'){const on=!slimOn();try{localStorage.setItem('aqSlim',on?'1':'0')}catch(er){}slimSet(on);dispatchEvent(new Event('resize'))}
  else if(t.id==='meBtn'){document.body.classList.remove('sideOpen');profSheet()}else if(t.id==='findB'||t.id==='mobFind')findOpen();else if(t.id==='findX')findClose();
  else if(t.id==='ntB'){document.body.classList.remove('sideOpen');noteSheet()}
  else if(t.dataset.fo)findGo(+t.dataset.fo);
  else if(t.dataset.ntgo){const [k,id]=t.dataset.ntgo.split('|');closeSheet();k==='s'?goSong(id):go('post',+id)}
  else if(t.id==='phDel'){try{await phSave(null);toast('Photo removed')}catch(er){$('#prfE').textContent=up(er)}}
  else $('#phIn').click()});
$('#phIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await phSave(await phSquare(f));toast('Photo saved')}catch(er){const m=$('#prfE');m?m.textContent=up(er):toast(up(er))}});
