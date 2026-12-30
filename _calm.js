/* ---------- CALM MODE: HAQ as a record player. Home, Tracks and Albums stay; tasks, stages, dates, streaks and editing step out of the room ---------- */
const CALM_OK=['today','tracks','home','track'];
/* Tracks shows its listening view in Calm mode, without changing what you picked for the rest of the time */
const liOn=()=>CALM||!!VS.listen;
const calmSongs=()=>recList().filter(r=>r.cur||!r.a.archived).flatMap(r=>recSongs(r.id).filter(s=>curVer(s)).map(s=>({s,r})));
const calmPlay=(s,big)=>'<button type="button" class="'+(big?'b pri circle cmplay':'pb')+'" data-playing="'+esc(s.id)+'" data-title="'+esc(s.title)+'" aria-label="Play '+esc(s.title)+'">'+(P.id===s.id&&P.playing?IC.pause:IC.play)+'</button>';
const calmArt=r=>{const a=artOf(r);return a?'<img src="'+a+'" alt="">':IC.disc};
let calmPick=null;
function vCalm(V){const S=calmSongs(),live=recList().filter(r=>r.cur||!r.a.archived).sort((a,b)=>albWhen(b)-albWhen(a));
  /* whatever's on, then what was on, then your newest song */
  const by=S.slice().sort((a,b)=>upAt(b.s)-upAt(a.s)),top=S.find(x=>x.s.id===P.id)||S.find(x=>x.s.id===calmPick)||by[0];if(top)calmPick=top.s.id;
  V.innerHTML='<div class="cmh"><h1 class="hmh">'+esc(studioLine(new Date()))+'</h1></div>'+
   (top?'<section class="cmtop" aria-label="'+(P.id===top.s.id?'Playing':'Ready to play')+'"><button type="button" class="cmart" data-where="s|'+esc(top.s.id)+'" aria-label="Open '+esc(top.s.title)+'">'+calmArt(top.r)+'</button><div class="cminfo"><h2>'+esc(top.s.title)+'</h2><p class="mut">'+esc(whereOf(top.r.id))+'</p><div class="row">'+calmPlay(top.s,true)+(S.length>1?'<button type="button" class="b" id="cmAny">Play me something</button>':'')+'</div></div></section>'
     :'<p class="mut">Nothing to play yet. Turn Calm mode off to add songs, then come back and listen.</p>')+
   (live.length>1&&S.length?'<section class="cmsec"><h2>Albums</h2><div class="agrid" role="list">'+live.map(albCard).join('')+'</div></section>':'')+
   (by.length>1?'<section class="cmsec"><h2>Songs</h2><ul class="cml">'+by.filter(x=>x!==top).slice(0,10).map(({s,r})=>'<li><span class="cmt">'+calmArt(r)+'</span><button type="button" class="cmn" data-where="s|'+esc(s.id)+'"><b>'+esc(s.title)+'</b><small>'+esc(whereOf(r.id))+'</small></button>'+calmPlay(s)+'</li>').join('')+'</ul></section>':'');
  artFetch()}
/* one song: the cover, a play button and the words */
function vCalmTrack(V){const s=songs[trackId];if(!s)return go('tracks');const cv=curVer(s),w=String((s.notes||{}).lyrics||'').trim(),r={id:album.id,cur:true,a:album};
  V.innerHTML='<button class="b ghost sm back" type="button" data-goview="tracks" data-ic="chev">'+esc(album.title||'Album')+'</button><section class="cmtop"><div class="cmart">'+calmArt(r)+'</div><div class="cminfo"><h1>'+esc(s.title)+'</h1><p class="mut">'+esc(whereOf(album.id))+(cv&&cv.dur?' · '+mmss(cv.dur):'')+'</p>'+(cv?'<div class="row">'+calmPlay(s,true)+'</div>':'<p class="mut">No recording of this one yet.</p>')+'</div></section>'+(w?'<div class="cmly">'+esc(w)+'</div>':'')}
document.addEventListener('click',e=>{if(!e.target.closest||!e.target.closest('#cmAny'))return;const S=calmSongs().filter(x=>x.s.id!==P.id);if(!S.length)return;const x=S[Math.floor(Math.random()*S.length)];calmPick=x.s.id;playSong(x.s.id);draw(true)});
/* the big cover follows whatever's playing */
function calmSync(){if(!CALM||SHV||view!=='today'||!P.id||P.id===calmPick||!calmSongs().some(x=>x.s.id===P.id))return;calmPick=P.id;setTimeout(()=>{if(CALM&&view==='today')draw(true)},0)}
