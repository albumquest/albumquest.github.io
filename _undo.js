/* ---------- UNDO: Cmd/Ctrl+Z takes back your last change, Shift puts it back ----------
   Every change goes through saveAlbum, saveSong or lsSet, so those say when something may have changed. We keep a copy of how
   things last looked, and everything one click or keypress changed is one step. Audio files are never touched by an undo. */
const UN={base:null,back:[],fwd:[],g:0,n:null,dirty:new Map(),t:0,mute:false,drawing:0};
const unKey=()=>{try{return localStorage.getItem(NXK())}catch(e){return null}};
const unGet=k=>k==='album'?album:k==='view'?VS:ownS(k.slice(2)),unStr=o=>o==null?null:JSON.stringify(o);
/* what changed by itself doesn't count: finished stems, little waveforms, when you last looked */
const unSig=s=>s==null?null:JSON.stringify(JSON.parse(s),(k,v)=>['pk','stems','nostems','saved','seen','opened'].includes(k)?undefined:v);
/* things that live on the server as well: audio files, posts and shared check-ins */
const unFiles=s=>{if(s==null)return '';const o=JSON.parse(s),L=[];(Array.isArray(o.audio)?o.audio:[]).forEach(v=>{L.push(v.path);(v.dubs||[]).forEach(d=>L.push(d.path))});(o.posts||[]).forEach(p=>L.push('p'+p.id));Object.values(o.hm&&o.hm.log||{}).forEach(d=>(d.e||[]).forEach(x=>x.p&&L.push('c'+x.p)));Object.keys(o.shelf||{}).forEach(k=>L.push('a'+k));return [...new Set(L)].sort().join()};
function undoBase(){UN.base={album:unStr(album),view:unStr(VS)};[songs,SHELFS].forEach(o=>Object.keys(o).forEach(id=>UN.base['s:'+id]=unStr(o[id])));UN.back=[];UN.fwd=[];UN.dirty.clear();UN.aid=album.id}
function undoNote(k){if(!UN.base||UN.mute||SHV)return;const q=UN.drawing>0;if(!UN.dirty.has(k)||!q)UN.dirty.set(k,q);if(!UN.t)UN.t=setTimeout(unFlush,0)}
function unFlush(){clearTimeout(UN.t);UN.t=0;if(!UN.dirty.size)return;const D=[...UN.dirty];UN.dirty.clear();if(album.id!==UN.aid){undoBase();return}
  D.forEach(([k,quiet])=>{const a=UN.base[k]??null,b=unStr(unGet(k));if(a===b)return;UN.base[k]=b;if(quiet||unSig(a)===unSig(b))return;
    let e=UN.back[UN.back.length-1];if(!e||e.g!==UN.g){e={g:UN.g,n:UN.n,ch:{}};UN.back.push(e);UN.fwd=[];if(UN.back.length>50)UN.back.shift();const t=$('#toast');if(t.dataset.g&&+t.dataset.g!==UN.g)t.hidden=true}
    if(unFiles(a)!==unFiles(b))e.file=true;if(e.ch[k])e.ch[k][1]=b;else e.ch[k]=[a,b]})}
/* put one thing back the way it was, holding on to whatever audio it has now */
function unPut(k,str){const cur=unGet(k);if(k==='view'){Object.keys(VS).forEach(x=>delete VS[x]);Object.assign(VS,JSON.parse(str));lsSet('aqView',VS);return}
  if(k==='album'){const o=JSON.parse(str),seen=(album.hm||{}).seen;Object.keys(album).forEach(x=>delete album[x]);Object.assign(album,o);if(seen!=null)(album.hm=album.hm||{}).seen=seen;saveAlbum();return}
  const id=k.slice(2);if(str==null){if(!cur||(cur.audio||[]).length)return;delete songs[id];delete SHELFS[id];clearTimeout(timers['s'+id]);timers['s'+id]=null;rpc('aq_delete_song',{p_token:token(),p_id:id}).catch(er=>toast(up(er)));if(trackId===id)go('tracks');return}
  const o=JSON.parse(str),A=cur&&cur.audio||[];if(A.length||(o.audio||[]).length){o.audio=A.map(v=>{const w=(o.audio||[]).find(x=>x.path===v.path);if(!w)return v;const r={...w};['pk','stems','nostems'].forEach(x=>{if(v[x]!=null)r[x]=v[x];else delete r[x]});if(v.dubs)r.dubs=v.dubs.map(d=>(w.dubs||[]).find(x=>x.path===d.path)||d);else delete r.dubs;return r});if(o.play&&!o.audio.some(v=>v.path===o.play)){if(cur&&cur.play)o.play=cur.play;else delete o.play}}
  if(cur){Object.keys(cur).forEach(x=>delete cur[x]);Object.assign(cur,o)}else((o.alb||'main')===album.id?songs:SHELFS)[id]=o;saveSong(id,0)}
function undoGo(redo){if(!UN.base||SHV||$('#app').hidden)return;if(REC.on||REC.busy){toast('Stop recording first');return}unFlush();
  const from=redo?UN.fwd:UN.back,e=from.pop();if(!e){toast(redo?'Nothing to redo':'Nothing to undo');return}
  if(e.file){toast('Adding, deleting or sharing can’t be undone from here'+(from.length?'. Press again for the change before it':''),{ms:4200});return}
  const n=unKey(),K=Object.keys(e.ch),mx=P.id&&unStr(curSong());UN.mute=true;
  try{K.forEach(k=>unPut(k,e.ch[k][redo?1:0]));try{e.n==null?localStorage.removeItem(NXK()):localStorage.setItem(NXK(),e.n)}catch(er){}
    if(P.ctx&&P.id&&mx!==unStr(curSong())){stemGains();labGains();if(P.playing)startSrc(pos())}if($('#toast').dataset.g)$('#toast').hidden=true;draw(true)}finally{UN.mute=false}
  K.forEach(k=>UN.base[k]=unStr(unGet(k)));(redo?UN.back:UN.fwd).push({...e,n});UN.g++;toast(redo?'Redone':'Undone')}
{const txt=t=>t&&(t.isContentEditable||t.tagName==='TEXTAREA'||t.tagName==='INPUT'&&!/^(range|checkbox|radio|color|button|file)$/.test(t.type)),nu=()=>{unFlush();UN.g++;UN.n=unKey()};
 /* one click, one key, or one stretch of typing in a box is one step */
 addEventListener('pointerdown',nu,true);addEventListener('drop',nu,true);addEventListener('focusin',e=>{if(txt(e.target))nu()},true);addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.repeat&&(!txt(e.target)||e.key==='Enter'))nu()},true);
 addEventListener('keydown',e=>{if(!(e.metaKey||e.ctrlKey)||e.altKey||!/^[zy]$/i.test(e.key)||(e.key.toLowerCase()==='y'&&e.metaKey))return;
   /* while you're typing, it's the box's own undo */if(txt(e.target)&&(e.target.value??e.target.textContent)!=='')return;if(!$('#sheet').hidden||$('#app').hidden||SHV)return;e.preventDefault();undoGo(e.shiftKey||e.key.toLowerCase()==='y')})}
document.addEventListener('click',e=>{if(e.target.closest('#toastU'))undoGo()});
{const d0=draw;draw=function(f){UN.drawing++;try{d0(f)}finally{UN.drawing--}}}
