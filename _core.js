/* ---------- record data  ---------- */
const LV=['IDEA','WRITTEN','DEMO','TRACKING','TRACKED','MIXING','MIXED','OUT FOR MASTERING','MASTERED'];
const LVS=['IDEA','WRITTEN','DEMO','TRACKING','TRACKED','MIXING','MIXED','OUT FOR MASTERING','MASTERED'];
const LVC=['#6a6860','#9a9789','#c9a46a','#e0a24b','#f2b84b','#b9c46a','#7cc4a4','#7aa7e0','#a58be0'];
const lvlOf=s=>{if(s.lv!=null){let l=Math.max(0,Math.min(8,+s.lv||0));if(!s.lvv&&(l===1||l===2))l=3-l;return l}return s.p&&s.p.x?8:s.p&&s.p.m?6:s.p&&s.p.t?4:s.p&&s.p.w?1:0};
function setLevel(s,l){s.lv=l;s.lvv=2;s.p={w:l>=1,t:l>=4,m:l>=6,x:l>=8}}
const DEF=[['pick','Tracklist picked',22],['write','Every song written',20],['demo','Every song demoed',17],['track','Tracking done',14],['mix','Mixes done',10],['master','Masters done',8],['art','Stepped away, artwork and files ready',6],['upload','Uploaded to distributor',5],['release','Release day',0]];
const WHY={pick:'Lock the tracklist about two weeks before your writing deadline so you know exactly which songs you are finishing.',
 write:'Every song finished before you demo anything. Starting to record before the songs are done is the most common way records stall.',
 demo:'About three weeks to get a rough demo of every song and list the parts each one needs, so tracking runs smoothly.',
 track:'Roughly a month of tracking before mixing starts. For most home records the keeper is in the first handful of takes.',
 mix:'Two weeks between mixes and masters leaves room for car tests, one round of notes and stepping away.',
 master:'Release guides suggest 8 to 12 weeks from finished masters to release day for an album: artwork, credits, distribution and telling people it is coming.',
 art:'Cover art (3000 x 3000), credits, lyrics and final WAVs ready about 6 weeks out so nothing holds up your distributor.',
 upload:'Distributors ask for 3 to 4 weeks to reach every store, and Spotify editorial pitches need the release in its system at least 7 days ahead. Five weeks leaves room to fix a mistake.',
 release:'The day you picked. Every other deadline counts back from here.'};
const MINW={upload:3,art:4,master:5};
const SECT=[['lyrics','LYRICS'],['chords','CHORDS'],['gen','NOTES']];
const newAlbum=()=>({title:'',release:'',size:10,matches:0,seen:-1,quests:0,bonus:0,streak:{last:'',n:0,best:0},sched:DEF.map(([id,name,weeks])=>({id,name,weeks,done:false}))});
const parse=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const today=()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),d.getDate())};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addDays=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const fmt=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const fmtY=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
const dayDiff=(a,b)=>Math.round((b-a)/864e5);
let acct=null,album=newAlbum(),songs={},SHELFS={},GC={},audioUsed=0;
const list=()=>Object.values(songs);
const tracks=()=>list().filter(s=>s.inAlbum).sort((a,b)=>(a.order??0)-(b.order??0));
function auto(id){const T=tracks(),n=T.length,all=l=>n>0&&T.every(s=>lvlOf(s)>=l);return{pick:n>0,write:all(1),demo:all(2),track:all(4),mix:all(6),master:all(8)}[id]||false}
const isDone=x=>x.done||auto(x.id);
function recWeeks(i){const rel=parse(album.release),base=DEF[i][2],top=DEF[0][2];if(!rel)return base;const span=dayDiff(today(),rel)/7-1;
  const lo=DEF.findIndex(d=>d[0]==='mix'),lw=DEF[lo][2],id=DEF[i][0];
  if(span>=top)return i>=lo?base:Math.round(lw+(base-lw)*(span-lw)/(top-lw));
  const sc=b=>Math.max(0,Math.round(b*Math.max(0,span)/top));
  if(span<8)return sc(base);
  const mw=Math.max(5,sc(DEF[lo+1][2]));
  if(i>lo)return Math.min(base,Math.max(MINW[id]||0,sc(base)));
  return Math.round(mw+2+(base-lw)*(span-(mw+2))/(top-lw))}
function squeeze(){if(!parse(album.release))return;album.sched.forEach((x,i)=>{if(!x.custom)x.weeks=recWeeks(i)});album.schedV=3}
function albumFix(){
  if(!album.id)album.id='main';if(!album.shelf||typeof album.shelf!=='object'||Array.isArray(album.shelf))album.shelf={};
  if(!Array.isArray(album.sched)||album.sched.length!==9||album.sched.map(x=>x.id).join()!==DEF.map(d=>d[0]).join()){const old={};(album.sched||[]).forEach(x=>old[x.id]=x);album.sched=DEF.map(([id,name,weeks])=>({id,name,weeks,done:!!(old[id]&&old[id].done)}));squeeze()}
  if(album.schedV!==3&&parse(album.release)){album.sched.forEach(x=>{x.custom=false});squeeze()}
}
/* saving: one request at a time per thing, latest wins */
const timers={},busy={},again={};
function queue(key,f,ms){clearTimeout(timers[key]);timers[key]=setTimeout(()=>{timers[key]=null;run(key,f)},ms??500)}
function run(key,f){if(busy[key]){again[key]=f;return}busy[key]=true;f().then(()=>setSaved(true)).catch(e=>{setSaved(false);toast('NOT SAVED: '+up(e).toUpperCase())}).finally(()=>{busy[key]=false;if(again[key]){const g=again[key];again[key]=null;run(key,g)}})}
let savedOk=true;function setSaved(ok){savedOk=ok}
const saveAlbum=()=>queue('album',()=>rpc('aq_save_album',{p_token:token(),p_data:album}));
const saveSong=(id,ms)=>queue('s'+id,()=>{const s=songs[id]||SHELFS[id];if(!s)return Promise.resolve();s.alb=s.alb||album.id||'main';return rpc('aq_save_song',{p_token:token(),p_id:id,p_data:s})},ms);
function flushSong(id){if(timers['s'+id]){clearTimeout(timers['s'+id]);timers['s'+id]=null;return rpc('aq_save_song',{p_token:token(),p_id:id,p_data:songs[id]||SHELFS[id]})}return Promise.resolve()}

/* ---------- audio files ---------- */
const AUDIO_MAX=52428800,AUDIO_TOTAL=943718400;
const audioURL=p=>DEMO&&DEMO_AUD[p]?DEMO_AUD[p]:SB_URL+'/storage/v1/object/public/aq-audio/'+p.split('/').map(encodeURIComponent).join('/');
const curVer=s=>{const a=s&&s.audio||[];if(!a.length)return null;return a.find(v=>v.path===s.play)||a[a.length-1]};
const mmss=t=>{t=Math.max(0,t||0);return Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')};
const mb=b=>(b/1048576).toFixed(1)+' MB';
/*@AUDIO@*/
let upBusy=false;
async function uploadAudio(id,file,say,opt){
  if(DEMO){say('This is an example album, so uploads are off. Sign up to add your own songs.','bad');return false}
  if(upBusy){say('One upload at a time.','bad');return false}
  const s=ownS(id);if(!s||!file)return false;upBusy=true;
  try{
    say('Reading '+file.name+'...');
    let p=opt&&opt.pcm||await anyToPcm(file);const dur=p.frames/p.sr,note=[];
    say('Making lossless FLAC... 0%');
    let blob=await encodeFlac(p,f=>say('Making lossless FLAC... '+Math.round(f*100)+'%'));
    if(blob.size>AUDIO_MAX&&p.bps>16){note.push('saved at 16-bit to fit the 50 MB limit');p=to16(p);blob=await encodeFlac(p,f=>say('Too big at 24-bit. Making 16-bit FLAC... '+Math.round(f*100)+'%'))}
    if(blob.size>AUDIO_MAX)throw new Error('Even as FLAC this is '+mb(blob.size)+'. Files are capped at 50 MB');
    await flushSong(id);if(!s.saved){await rpc('aq_save_song',{p_token:token(),p_id:id,p_data:s});s.saved=true}
    const path=await rpc('aq_audio_begin',{p_token:token(),p_song:id,p_bytes:blob.size});
    await putFile(path,blob,f=>say('Uploading... '+Math.round(f*100)+'%'));
    const r=await rpc('aq_audio_finish',{p_token:token(),p_path:path});audioUsed=+r.used||audioUsed;
    s.audio=s.audio||[];const meta={path,name:(opt&&opt.name||file.name).slice(0,120),bytes:blob.size,dur:Math.round(dur*10)/10,sr:p.sr,bps:p.bps,ch:p.ch,src:p.src,at:Date.now(),...(opt&&opt.fx?{fx:true}:{})};
    if(opt&&opt.replace){const v=s.audio.find(x=>x.path===opt.replace);if(!v)throw new Error('That version is gone');const old=v.path;['pk','stems','nostems','dubs','base','fx'].forEach(k=>delete v[k]);Object.assign(v,meta,{replaced:Date.now()});
      if(s.play===old)s.play=path;(s.marks||[]).forEach(m=>{if(m.ver===old)m.ver=path});saveSong(id,0);say('Replaced v'+(v.v||'')+' with '+file.name+'.','done');draw();if(typeof stemPump==='function')setTimeout(stemPump,800);return true}
    const vn=Math.max(0,...s.audio.map(x=>x.v||0))+1;s.audio.push({...meta,v:vn});
    s.play=path;saveSong(id,0);
    say('Saved v'+vn+' as '+p.bps+'-bit FLAC, '+mb(blob.size)+(note.length?' ('+note.join(', ')+')':'')+'.','done');
    draw();if(typeof stemPump==='function'&&!SQ.bad[path])setTimeout(stemPump,800);return true;
  }catch(e){say(up(e),'bad');return false}
  finally{upBusy=false}
}
async function removeVersion(id,path){
  const s=songs[id];if(!s)return;
  await rpc('aq_audio_remove',{p_token:token(),p_path:path});
  await fetch(SB_URL+'/storage/v1/object/aq-audio/'+path.split('/').map(encodeURIComponent).join('/'),{method:'DELETE',headers:{apikey:SB_KEY,Authorization:'Bearer '+SB_KEY}}).catch(()=>{});
  s.audio=(s.audio||[]).filter(v=>v.path!==path);if(s.play===path)s.play=null;saveSong(id,0);
  if(P.id===id&&P.path===path)stopAll();
  rpc('aq_audio_used',{p_token:token()}).then(n=>audioUsed=+n||0).catch(()=>{});
}
const cleanTitle=n=>String(n||'').replace(/\.[^.]+$/,'').replace(/^\s*\d{1,3}\s*[-_.)]\s*/,'').replace(/[_]+/g,' ').replace(/\s+/g,' ').trim().slice(0,80)||'Untitled';
/* two titles are the same song if they match apart from capitals, punctuation and a version number at the end (Song, song v2) */
const norm=t=>String(t||'').normalize('NFKC').toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/ (v|ver|version) ?\d+$/,'');
function newSong(title){const id=uid();songs[id]={id,title:String(title||'Untitled').slice(0,80),w:0,l:0,inAlbum:true,order:tracks().length,p:{},tasks:[],notes:{},created:Date.now(),alb:album.id};saveSong(id,0);return id}

/* ---------- the tape deck engine  ---------- */
/*@ENGINE@*/
let PRM={...PRM_DEF};
const P={ctx:null,ch:null,id:null,path:null,buf:null,src:null,playing:false,pos:0,t0:0,rate0:1,cache:new Map(),loading:null,queue:null,loopA:null,loopB:null,peaks:null,srcs:[],stem:{on:false,path:null,bufs:null,g:{}}};
const tRate=()=>1+PRM.pitch/100;
const applyLive=()=>{if(P.ctx)applyPrm(P.ch,P.ctx,P.playing)};
function ensureCtx(){
  if(P.ctx)return P.ctx;
  const c=P.ctx=new (window.AudioContext||window.webkitAudioContext)();P.ch=buildChain(c);P.out=c.createGain();P.out.gain.value=typeof volGain==='function'?volGain():1;P.ch.out.connect(P.out);P.out.connect(c.destination);P.baseG=c.createGain();P.baseG.connect(P.ch.hp);P.an=c.createAnalyser();P.an.fftSize=1024;P.ch.lim.connect(P.an);P.anSink=c.createGain();P.anSink.gain.value=0;P.an.connect(P.anSink);P.anSink.connect(c.destination);applyPrm(P.ch,c,false);if(typeof meterInit==='function')meterInit(c);
  c.addEventListener('statechange',()=>{if(document.hidden&&c.state!=='running')bgStart()});return c}
function pos(){if(!P.playing)return P.pos;let t=P.pos+Math.max(0,P.ctx.currentTime-P.t0)*P.rate0;if(P.loopA!=null&&P.loopB!=null&&t>P.loopB){const L=P.loopB-P.loopA;t=P.loopA+((t-P.loopA)%L)}return Math.min(t,P.buf?P.buf.duration:t)}
function stopSrc(){(P.srcs.length?P.srcs:P.src?[P.src]:[]).forEach(x=>{try{x.onended=null;x.stop()}catch(e){}try{P.ch.wowG.disconnect(x.playbackRate);P.ch.fltG.disconnect(x.playbackRate)}catch(e){}x.disconnect()});P.src=null;P.srcs=[]}
/* stems mode: the four stems play in sync, each through its own fader, into the same tape chain */
const stemsLive=()=>P.stem.on&&P.stem.bufs&&P.stem.path===P.path;
function startSrc(at){
  stopSrc();const c=P.ctx,lp=P.loopA!=null&&P.loopB!=null;if(lp&&(at<P.loopA||at>P.loopB))at=P.loopA;P.rate0=tRate();
  const mk=(buf,dest)=>{const x=c.createBufferSource();x.buffer=buf;x.playbackRate.value=tRate();P.ch.wowG.connect(x.playbackRate);P.ch.fltG.connect(x.playbackRate);if(lp){x.loop=true;x.loopStart=P.loopA;x.loopEnd=P.loopB}x.connect(dest);return x};
  const t0=c.currentTime+.03;let s;
  if(stemsLive()){P.srcs=Object.keys(P.stem.bufs).map(k=>{if(!P.stem.g[k]){P.stem.g[k]=c.createGain();P.stem.g[k].connect(P.baseG)}const x=mk(P.stem.bufs[k],P.stem.g[k]);x.start(t0,Math.max(0,Math.min(at,x.buffer.duration-.01)));return x});s=P.srcs[0];if(typeof stemGains==='function')stemGains()}
  else{s=mk(P.buf,P.baseG);s.start(t0,Math.max(0,Math.min(at,P.buf.duration-.01)));P.srcs=[s]}
  /* overdubs recorded in the Lab play on top, lined up to the song */
  if(typeof layerSrcs==='function')P.srcs.push(...layerSrcs(c,at,t0,lp,mk));if(typeof labGains==='function')labGains();
  P.src=s;P.pos=at;P.t0=t0;P.playing=true;
  s.onended=()=>{if(P.src!==s)return;P.playing=false;P.pos=0;applyLive();next(1,true);playSync()};applyLive();tick();playSync();msMeta(true)}
function songFx(s){const o={...PRM_DEF,...(s&&s.fx||{})};if(!TAPES[o.tape])o.tape='normal';if(!o.emix&&o.etime===330)o.etime=PRM_DEF.etime;/* 330 was the old default */o.reverse=0;return o}
async function load(id,autoplay,at,path){
  const s=ownS(id)||(SHV&&SHV.songs[id]),v=s&&(path&&(s.audio||[]).find(x=>x.path===path)||curVer(s));if(!v){toast('NO AUDIO ON THAT SONG YET');return}
  bgPrime();ensureCtx();if(P.ctx.state==='suspended')P.ctx.resume();
  stopSrc();P.playing=false;P.id=id;P.path=v.path;P.pos=0;P.buf=null;P.loading=id;P.loopA=P.loopB=null;P.peaks=null;if(P.stem.path!==v.path){P.stem.on=false;P.stem.bufs=null;P.stem.path=null}
  if(P.vpath!==v.path||P.vid!==id){Object.keys(PRM).forEach(k=>delete PRM[k]);Object.assign(PRM,SHV?{...PRM_DEF,...(s.fx||{})}:songFx(s));PRM.reverse=0;applyLive()}
  P.vid=id;P.vpath=v.path;drawPlayer();
  try{let b=P.cache.get(v.path);
    if(!b){const r=await fetch(audioURL(v.path));if(!r.ok)throw new Error('Could not load the audio ('+r.status+')');b=await P.ctx.decodeAudioData(await r.arrayBuffer());P.cache.set(v.path,b);if(P.cache.size>4)P.cache.delete(P.cache.keys().next().value)}
    if(P.id!==id)return;P.buf=b;P.loading=null;P.peaks=peaks(b);if(ownS(id)&&!v.pk){v.pk=packPeaks(P.peaks);saveSong(id,2000)}if(autoplay)startSrc(Math.min(at||0,b.duration-.05));else P.pos=Math.min(at||0,b.duration-.05);drawPlayer();onLoaded();if(typeof afterLoad==='function')afterLoad(id,v);
  }catch(e){P.loading=null;toast(up(e).toUpperCase());drawPlayer()}
}
function playSong(id,at){if(P.id===id&&P.buf&&P.path===(curVer(songs[id]||(SHV&&SHV.songs[id]))||{}).path){if(at!=null)seekTo(at);if(!P.playing)startSrc(at??P.pos);return}load(id,true,at)}
function toggle(){bgPrime();if(BG.on){BG.el.paused?BG.el.play():BG.el.pause();return}
  if(!P.id){const t=queueList().find(s=>curVer(s));if(t)load(t.id,true);else toast('UPLOAD A SONG FIRST');return}
  if(!P.buf)return;ensureCtx();if(P.ctx.state==='suspended')P.ctx.resume();
  if(P.playing){P.pos=pos();stopSrc();P.playing=false;applyLive();drawPlayer();msMeta()}else{startSrc(P.pos>=P.buf.duration-.05?0:P.pos);drawPlayer()}}
function stopAll(){stopSrc();P.playing=false;P.id=null;P.buf=null;P.path=null;drawPlayer();msMeta(true)}
function seekTo(t){if(!P.buf)return;t=Math.max(0,Math.min(P.buf.duration-.05,t));if(P.playing)startSrc(t);else P.pos=t;drawPlayer();onTick()}
const queueList=()=>{if(SHV)return SHV.order.map(id=>SHV.songs[id]);if(P.id&&SHELFS[P.id]){const A=Object.values(SHELFS).filter(s=>(s.alb||'main')===playAlb()&&curVer(s)),O=A.filter(s=>s.inAlbum).sort((a,b)=>(a.order??0)-(b.order??0));return O.some(s=>s.id===P.id)?sortRows(O):A.sort((a,b)=>String(a.title).localeCompare(b.title))}const T=(typeof sortRows==='function'?sortRows(tracks()):tracks()).filter(s=>curVer(s));return T.length&&(!P.id||T.some(s=>s.id===P.id))?T:list().filter(s=>curVer(s)).sort((a,b)=>String(a.title).localeCompare(b.title))};
function next(d,auto){const L=queueList(),i=L.findIndex(s=>s.id===P.id);
  if(!auto&&d<0&&P.buf&&pos()>3){seekTo(0);return}
  const n=L[i+d]||(!auto&&L.length>1?L[d>0?0:L.length-1]:null);if(n)load(n.id,true);else{P.pos=0;drawPlayer();msMeta()}}
function setRate(pct){if(typeof REC!=='undefined'&&REC.on){toast('Pitch is locked while you record, like tape');return}PRM.pitch=Math.max(-12,Math.min(12,Math.round(pct*2)/2));if(P.playing){const t=pos();startSrc(t)}drawPlayer()}
const packPeaks=pk=>{const n=120,o=[];for(let i=0;i<n;i++){let m=0;const a=Math.floor(i*pk.length/n),e=Math.floor((i+1)*pk.length/n);for(let j=a;j<e;j++)m=Math.max(m,pk[j]);o.push(Math.min(35,Math.round(Math.sqrt(m)*35)))}return o.map(v=>String.fromCharCode(48+v)).join('')};
const unpackPeaks=s=>[...String(s||'')].map(c=>Math.max(0,c.charCodeAt(0)-48)/35);
function peaks(b){const n=900,d0=b.getChannelData(0),d1=b.numberOfChannels>1?b.getChannelData(1):d0,step=Math.max(1,Math.floor(b.length/n)),o=new Float32Array(n);
  for(let i=0;i<n;i++){let m=0;const s0=i*step,e=Math.min(b.length,s0+step);for(let j=s0;j<e;j+=8){const v=Math.max(Math.abs(d0[j]),Math.abs(d1[j]));if(v>m)m=v}o[i]=m}return o}
let raf=0;function tick(){cancelAnimationFrame(raf);const f=()=>{if(!P.playing)return;drawPlayer(true);onTick();raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}

/* ---------- player bar ---------- */
function curSong(){return P.id&&(ownS(P.id)||(SHV&&SHV.songs[P.id]))}
function ownS(id){return songs[id]||SHELFS[id]}
/* the album the playing song belongs to, which may not be the one on screen */
const playAlb=()=>{const s=!SHV&&P.id&&SHELFS[P.id];return s?s.alb||'main':album.id};
/* every play button on screen gets its state from here, so none can be out of step with the sound */
const isOn=()=>!!(BG.on?!BG.el.paused:P.playing);
function playSync(){const on=isOn(),set=(b,me,name)=>{const k=me?1:0;if(b._pl!==k){b._pl=k;b.innerHTML=me?IC.pause:IC.play}b.setAttribute('aria-label',(me?'Pause ':'Play ')+(name||''))};
  document.body.classList.toggle('playing',on);const pp=$('#pPlay');if(pp){pp.innerHTML=on?IC.pause:IC.play;pp.setAttribute('aria-label',on?'Pause':'Play')}
  $$('[data-playing]').forEach(b=>{set(b,on&&b.dataset.playing===P.id,b.dataset.title);const r=b.closest('.trow');if(r)r.classList.toggle('now',b.dataset.playing===P.id)});
  $$('[data-aplay]').forEach(b=>{const me=on&&playAlb()===b.dataset.aplay;set(b,me,b.dataset.title);b.classList.toggle('on',me)});
  $$('[data-vplay]').forEach(b=>{const [id,p]=b.dataset.vplay.split('|');set(b,on&&P.id===id&&P.path===p,b.dataset.title)});
  $$('#playRec,#shPlay').forEach(b=>{const me=on&&(!!SHV||!!songs[P.id]),k=me?1:0;if(b._pl!==k){b._pl=k;b.innerHTML=(me?IC.pause:IC.play)+(me?'Pause':'Play')}});
  const tk=$('#tkPlay');if(tk){tk.textContent=on?'❚❚':'▶';tk.classList.toggle('down',on);tk.setAttribute('aria-label',on?'Pause':'Play')}if(typeof miniHead==='function')miniHead();if(typeof calmSync==='function')calmSync()}
let lastSec=-1;
function drawPlayer(fast){
  if(!fast)playSync();const bar=$('#player');const s=curSong();
  bar.hidden=!s&&!queueList().length;if(bar.hidden)return;
  const d=P.buf?P.buf.duration:(s&&curVer(s)?curVer(s).dur:0)||0,t=BG.on?BG.el.currentTime:(P.buf?pos():0),f=d?Math.min(1,t/d):0;
  $('#pFill').style.width=(f*100)+'%';$('#pHead').style.left=(f*100)+'%';
  const sec=Math.floor(t);if(fast&&sec===lastSec)return;lastSec=sec;
  $('#pTime').textContent=mmss(t)+' / '+mmss(d);$('#pCur').textContent=mmss(t);$('#pDur').textContent=mmss(d);
  const k=$('#pSeek');k.setAttribute('aria-valuemax',Math.round(d));k.setAttribute('aria-valuenow',Math.round(t));k.setAttribute('aria-valuetext',mmss(t)+' of '+mmss(d));
  if(fast)return;
  const pv=s&&((s.audio||[]).find(x=>x.path===P.path)||curVer(s));$('#pName').innerHTML=s?'<b>'+esc(s.title)+'</b><small>'+(P.loading?'Loading...':(pv?'v'+(pv.v||1)+' · '+esc((SHV?SHV.album.title:playAlbum().title)||''):''))+'</small>':'<b class="mut">Nothing playing</b><small>Press play to hear the record</small>';{const art=SHV?COVER:artOf(playRec2());$('#pArt').innerHTML=art?'<img src="'+art+'" alt="">':''}
  {const ch=$('#pChips'),hh=typeof chipsHTML==='function'?chipsHTML():'';if(ch.innerHTML!==hh)ch.innerHTML=hh}if(typeof drawSnd==='function'&&!$('#snd').hidden&&!$('#snd').contains(document.activeElement))drawSnd();
  if(typeof kitSync==='function')kitSync();
  const L=$('#pLoop');if(P.loopA!=null&&P.loopB!=null&&d){L.hidden=false;L.style.left=(P.loopA/d*100)+'%';L.style.width=((P.loopB-P.loopA)/d*100)+'%'}else L.hidden=true;
  

}
document.addEventListener('click',e=>{
  if(e.target.closest('#pPlay'))toggle();else if(e.target.closest('#pPrev'))next(-1);else if(e.target.closest('#pNext'))next(1);;
  const pb=e.target.closest('[data-playing]');if(pb){e.stopPropagation();const id=pb.dataset.playing;if(P.id===id&&(P.playing||(BG.on&&!BG.el.paused)))toggle();else playSong(id);return}
  const ts=e.target.closest('[data-ts]');if(ts){const [id,t]=ts.dataset.ts.split('@');playSong(id,+t)}
});
{let drag=false;const fr=e=>{const r=$('#pSeek').getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#pSeek')||!P.buf)return;drag=true;e.target.closest('#pSeek').setPointerCapture?.(e.pointerId);e.preventDefault()});
 document.addEventListener('pointerup',e=>{if(!drag)return;drag=false;seekTo(fr(e)*P.buf.duration)});
 document.addEventListener('keydown',e=>{if(e.target.id!=='pSeek'||!P.buf)return;const m={ArrowRight:5,ArrowUp:5,ArrowLeft:-5,ArrowDown:-5}[e.key];if(m){e.preventDefault();seekTo(pos()+m)}else if(e.key===' '){e.preventDefault();toggle()}})}
document.addEventListener('keydown',e=>{if(e.key===' '&&e.target===document.body){e.preventDefault();toggle()}});

/* ---------- keep playing when you leave the app (phones freeze Web Audio) ---------- */
const BG={el:null,on:null,primed:false,key:''};
function bgEl(){if(BG.el)return BG.el;const a=BG.el=document.createElement('audio');a.preload='auto';a.setAttribute('playsinline','');a.preservesPitch=false;a.mozPreservesPitch=false;a.webkitPreservesPitch=false;a.style.display='none';
  a.addEventListener('ended',()=>{const n=BG.on;if(!n)return;const L=queueList(),i=L.findIndex(s=>s.id===n.id),nx=L[i+1];
    if(nx&&curVer(nx)){const v=curVer(nx);BG.on={id:nx.id,path:v.path,rate:1+((nx.fx&&nx.fx.pitch)||0)/100};P.id=nx.id;P.path=v.path;P.buf=null;P.pos=0;a.src=audioURL(v.path);a.addEventListener('loadedmetadata',()=>{a.playbackRate=BG.on?BG.on.rate:1},{once:true});a.play().catch(()=>{});msMeta(true)}
    else{BG.on=null;P.pos=0;msMeta(true)}});
  ['play','pause'].forEach(k=>a.addEventListener(k,()=>{msState();playSync()}));a.addEventListener('timeupdate',()=>{if(BG.on)msPos()});document.body.appendChild(a);return a}
function bgPrime(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
  if(BG.primed||BG.on)return;BG.primed=true;const a=bgEl();a.muted=true;a.src='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';const p=a.play();
  if(p&&p.then)p.then(()=>{if(!BG.on){a.pause();a.muted=false}}).catch(()=>{a.muted=false;BG.primed=false});else a.muted=false}
function bgStart(){if(BG.on||!P.playing||!P.buf||!P.path)return;const a=bgEl(),t=pos(),rate=P.rate0||1;BG.on={id:P.id,path:P.path,rate};a.muted=false;
  P.pos=t;stopSrc();P.playing=false;a.src=audioURL(P.path);const g=()=>{try{a.currentTime=t}catch(e){}a.playbackRate=rate;a.play().catch(()=>{})};
  if(a.readyState>=1)g();else a.addEventListener('loadedmetadata',g,{once:true});msMeta(true)}
async function bgBack(){const n=BG.on;if(!n)return;const a=BG.el,t=a.currentTime||0,was=!a.paused&&!a.ended,c=ensureCtx();try{await c.resume()}catch(e){}
  if(c.state!=='running'){document.addEventListener('pointerdown',bgBack,{once:true,capture:true});return}
  if(BG.on!==n)return;a.pause();BG.on=null;if(!(P.id===n.id&&P.buf))await load(n.id,was,t);else if(was)startSrc(t);else P.pos=t;drawPlayer();msMeta(true)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!P.playing||!P.ctx)return;const c=P.ctx;if(c.state!=='running')return bgStart();const t1=c.currentTime;setTimeout(()=>{if(document.hidden&&P.playing&&(c.state!=='running'||c.currentTime-t1<.25))bgStart()},700)}else bgBack()});
function msState(){const ms=navigator.mediaSession;if(ms)try{ms.playbackState=P.id?((BG.on?!BG.el.paused:P.playing)?'playing':'paused'):'none'}catch(e){}}
function msPos(){const ms=navigator.mediaSession;if(!ms||!ms.setPositionState)return;try{if(BG.on){const a=BG.el;if(a.duration>0)ms.setPositionState({duration:a.duration,playbackRate:a.playbackRate||1,position:Math.min(a.currentTime,a.duration)})}else if(P.buf)ms.setPositionState({duration:P.buf.duration,playbackRate:P.rate0||1,position:Math.min(pos(),P.buf.duration)})}catch(e){}}
function msMeta(force){const ms=navigator.mediaSession;if(!ms||typeof MediaMetadata==='undefined')return;const s=curSong(),key=(P.id||'')+(s&&s.title);
  if(force||key!==BG.key){BG.key=key;try{ms.metadata=s?new MediaMetadata({title:s.title||'Untitled',artist:SHV?SHV.artist:(acct&&acct.username)||'',album:(SHV?SHV.album.title:album.title)||'',artwork:COVER?[{src:COVER,sizes:'600x600',type:'image/jpeg'}]:[{src:new URL('icon-512.png',location.href).href,sizes:'512x512',type:'image/png'}]}):null}catch(e){}}
  msState();msPos()}
{const ms=navigator.mediaSession;if(ms){const h=(k,f)=>{try{ms.setActionHandler(k,f)}catch(e){}};
  h('play',()=>{if(BG.on)BG.el.play();else if(!P.playing)toggle()});h('pause',()=>{if(BG.on)BG.el.pause();else if(P.playing)toggle()});
  h('nexttrack',()=>next(1));h('previoustrack',()=>next(-1));
  h('seekto',d=>{if(BG.on)BG.el.currentTime=d.seekTime;else seekTo(d.seekTime)});
  h('seekbackward',d=>{const k=(d&&d.seekOffset)||10;if(BG.on)BG.el.currentTime-=k;else seekTo(pos()-k)});
  h('seekforward',d=>{const k=(d&&d.seekOffset)||10;if(BG.on)BG.el.currentTime+=k;else seekTo(pos()+k)})}}
setInterval(()=>{if(P.playing||BG.on)msPos()},2000);

