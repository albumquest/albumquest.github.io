/* ---------- SIDEBAR: you, search, notifications, and a button that shrinks it to icons ---------- */
const PH={};/* username -> photo */
const phOk=p=>typeof p==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)?p:'';
const avHTML=n=>'<span class="av" aria-hidden="true">'+(phOk(PH[n])?'<img src="'+PH[n]+'" alt="">':esc(String(n||'?').slice(0,1).toUpperCase()))+'</span>';
async function phLoad(names){if(!token())return;const want=[...new Set(names)].filter(n=>n&&!(n in PH)).slice(0,40);if(!want.length)return;want.forEach(n=>PH[n]='');
  try{const r=await rpc('aq_photos_get',{p_token:token(),p_names:want});if(r&&typeof r==='object'&&!Array.isArray(r))Object.assign(PH,r)}catch(e){want.forEach(n=>{delete PH[n]});return}statDraw();meDraw()}
const meName=()=>(acct&&(acct.name||acct.username))||'';
function meDraw(){const b=$('#meBtn');if(!b||!acct)return;b.innerHTML=(phOk(PH[acct.username])?'<span class="th"><img src="'+PH[acct.username]+'" alt=""></span>':'<span class="th meini" aria-hidden="true">'+esc(meName().slice(0,1).toUpperCase())+'</span>')+'<span class="lab">'+esc(meName())+'</span>'}
/* pick a photo, then drag it around and size it inside the circle. What gets saved is a small square, which also drops the location data phones tuck into photos */
function phImg(f){return new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);ok(im)};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('That file isn’t a picture I can open. Try a JPEG or PNG'))};im.src=u})}
let CROP=null;const CROPMAX=5;
function phCrop(im){const nm=$('#prfN')?$('#prfN').value:null;CROP={im,z:1,x:.5,y:.5,nm,pt:new Map()};/* x and y: the spot in the photo at the middle of the circle, 0 to 1 */
  openSheet('Move and resize','<div class="crop"><canvas id="crC" width="480" height="480" tabindex="0" role="img" aria-label="Your photo. Drag to move it. Arrow keys move it, plus and minus resize it"></canvas><label class="crz"><span aria-hidden="true">−</span><input type="range" id="crZ" min="0" max="100" step="1" value="0" aria-label="Size"><span aria-hidden="true">+</span></label><p class="dim">Drag the photo to move it. Slide, pinch or scroll to resize.</p><p class="err" id="crE"></p><div class="row"><button type="button" class="b pri" id="crOk">Save photo</button><button type="button" class="b ghost" id="crNo">Cancel</button></div></div>');cropDraw();setTimeout(()=>{const c=$('#crC');c&&c.focus({preventScroll:true})},10)}
/* the square of the photo that shows, kept inside its edges */
function cropBox(){const {im,z}=CROP,s=Math.min(im.width,im.height)/z,cl=(v,full)=>Math.max(s/2/full,Math.min(1-s/2/full,v));CROP.x=cl(CROP.x,im.width);CROP.y=cl(CROP.y,im.height);return [CROP.x*im.width-s/2,CROP.y*im.height-s/2,s]}
function cropPaint(c){const g=c.getContext('2d'),n=c.width,[x,y,s]=cropBox();g.fillStyle='#fff';g.fillRect(0,0,n,n);g.imageSmoothingQuality='high';g.drawImage(CROP.im,x,y,s,s,0,0,n,n)}
function cropDraw(){const c=$('#crC');if(!c||!CROP)return;cropPaint(c);const r=$('#crZ');r.value=Math.round(Math.log(CROP.z)/Math.log(CROPMAX)*100);rfill(r);r.setAttribute('aria-valuetext',Math.round(CROP.z*100)+'%')}
/* resize around a spot in the circle (0 to 1 each way), so what's under your fingers stays put */
function cropZoom(z,px,py){if(!CROP)return;px=px??.5;py=py??.5;z=Math.max(1,Math.min(CROPMAX,z));const [x,y,s]=cropBox(),im=CROP.im,n=Math.min(im.width,im.height)/z;CROP.z=z;CROP.x=(x+px*s-px*n+n/2)/im.width;CROP.y=(y+py*s-py*n+n/2)/im.height;cropDraw()}
function cropMove(dx,dy){const s=cropBox()[2];CROP.x-=dx*s/CROP.im.width;CROP.y-=dy*s/CROP.im.height;cropDraw()}
function cropOut(){const c=document.createElement('canvas');c.width=c.height=192;cropPaint(c);let q=.86,o=c.toDataURL('image/jpeg',q);while(o.length>56000&&q>.4){q-=.12;o=c.toDataURL('image/jpeg',q)}return o}
function cropBack(){const nm=CROP&&CROP.nm;CROP=null;profSheet();if(nm!=null)$('#prfN').value=nm}
{const at=e=>{const r=$('#crC').getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}},on=e=>CROP&&e.target.id==='crC';
 document.addEventListener('pointerdown',e=>{if(!on(e)||(e.button&&e.button!==0))return;e.preventDefault();e.target.focus({preventScroll:true});try{e.target.setPointerCapture(e.pointerId)}catch(er){}CROP.pt.set(e.pointerId,at(e))});
 document.addEventListener('pointermove',e=>{if(!CROP||!CROP.pt.has(e.pointerId)||!$('#crC'))return;const p=CROP.pt,a=[...p.values()],was=p.get(e.pointerId),now=at(e);p.set(e.pointerId,now);
   if(p.size===1)cropMove(now.x-was.x,now.y-was.y);else if(p.size===2){const b=[...p.values()],D=q=>Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y)||.001,M=q=>[(q[0].x+q[1].x)/2,(q[0].y+q[1].y)/2],m0=M(a),m1=M(b);cropMove(m1[0]-m0[0],m1[1]-m0[1]);cropZoom(CROP.z*D(b)/D(a),m1[0],m1[1])}});
 const off=e=>{if(CROP)CROP.pt.delete(e.pointerId)};document.addEventListener('pointerup',off);document.addEventListener('pointercancel',off);
 document.addEventListener('wheel',e=>{if(!on(e))return;e.preventDefault();const p=at(e);cropZoom(CROP.z*Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)),p.x,p.y)},{passive:false});
 document.addEventListener('input',e=>{if(CROP&&e.target.id==='crZ')cropZoom(Math.pow(CROPMAX,e.target.value/100))});
 document.addEventListener('keydown',e=>{if(!on(e))return;const m={ArrowLeft:[.03,0],ArrowRight:[-.03,0],ArrowUp:[0,.03],ArrowDown:[0,-.03]}[e.key];if(m){e.preventDefault();cropMove(...m)}else if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();cropZoom(CROP.z*(e.key==='-'?1/1.1:1.1))}});
 document.addEventListener('click',async e=>{const t=e.target.closest&&e.target.closest('#crOk,#crNo');if(!t||!CROP)return;if(t.id==='crNo'){cropBack();return}t.disabled=true;
   try{const d=cropOut();await rpc('aq_photo_set',{p_token:token(),p_data:d});PH[acct.username]=d;meDraw();statDraw();if($('#crC'))cropBack();toast('Photo saved')}catch(er){t.disabled=false;const m=$('#crE');m?m.textContent=up(er):toast(up(er))}})}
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
  if(w.length===1&&w[0].length>3&&'visualizer'.startsWith(w[0])&&vizSong()){const id=vizSong();add('You found it',[{i:'film',n:'Visualizer',d:'Make a video for '+ownS(id).title,f:()=>vizLoad(id)}],1)}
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
$('#phIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{phCrop(await phImg(f))}catch(er){const m=$('#prfE');m?m.textContent=up(er):toast(up(er))}});
