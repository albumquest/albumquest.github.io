/* ---------- the demo: the real app, running on a sample record ----------
   Loaded only when somebody opens the demo. It stands in for the server and for this browser's saved settings,
   so nothing done in here can reach an account, and closing it throws everything away. */
(()=>{
const DAY=864e5,now=Date.now(),F=(n,dur,kb)=>({path:'demo/'+n+'.mp3',name:n+'.mp3',dur,bytes:Math.round(dur*kb*125),sr:44100,bps:16,pk:PK[n]});
const real=(()=>{try{return localStorage.getItem('aqToken')}catch(e){return null}})(),inn=!!real;
const look=(()=>{try{return localStorage.getItem('aqLook')}catch(e){return null}})();
/* a throwaway localStorage, so the real login and settings are never read or changed from here on */
const M=new Map([['aqToken','demo'],['aqTour','1'],['aqNameAsk','1']]);if(look)M.set('aqLook',look);
const fake={getItem:k=>M.has(String(k))?M.get(String(k)):null,setItem:(k,v)=>{M.set(String(k),String(v))},removeItem:k=>{M.delete(String(k))},clear:()=>M.clear(),key:i=>[...M.keys()][i]??null,get length(){return M.size}};
Object.defineProperty(window,'localStorage',{value:fake,configurable:true});

/* the sample record. PK is each file's little waveform, worked out ahead of time */
const PK={"porch": "ABECEDDFBBDEDCDCADB@CCEIFKGKJGIMIGJFFLEHHHFOHKHFKHILEJLGFKJFLEFMKKKEMHGMIIKIHMIEKIDKGJIILIJNFKLIELIGOHGIGMJGKHFMFGE:8210", "porch-memo": "EIIJKIHLJFIJIHKKHJIGIIHLJKIIKIKLIKJKKJKJHLMLIKJKMLLJHIKJKLKKKJHJLLMJJJKJLLJLMLLJMNMLLJJLMLKKIMMKLKLJLKJLKKMJJJKKJKH@<666", "leak": "CBCBADAC@DBABDC@CD?DDCADBBCMKIFLHILJFGJGGNIGFLGHMGFHKFHLJHILHGOIHNLHINJGKKIGOJGLNHKOKIMKJINJLLKGJNIIMIHGOIJKIHI=63210000", "leak-v1": "JHKHHLFIEKHGHKHFJIEIKKGJHIJKIEKHHJJIGJFHHJHFKHIIJHEIHIIMHFJLKJMIGMJJGLIGLHJGLHIKIKGLFIMIMGOHIJIMGMIJKHLGLILIKJIA42210000", "kudzu": "GEIKKIIFFJFLHIIFJGKJKILIFIEJHJIHIDKHHFHFEEDIFIELKHLHIGIJEJEJFJHFNGHFKFKJFIIKGJGFJGLHIGIFFIEIFJGFJFJFJEEEHJEIEC?><6421000", "untitled": "BEBKFHLLHGKHFJGHGLHFHGHIIKHLJKMLJHJJFLGGCIGEJHFJHFEKFGKJEDIHFKHJKIHGKJHNKJHJGFLJGLKIHIHIKJIFMJJJHKFKIIHIIKKIEDA@>9877654"};
const LY='[Verse]\nPorch light humming on a summer moth\nKettle gone cold and the engine off\nI had a speech but it slipped my mind\nSomewhere back by the county line\n\n[Chorus]\nLeave it on, leave it on\nI’m a slow way home but I won’t be long\nLeave it on, leave it on\nEvery road I know bends back to the lawn';
const chd=[['Porch','G'],['summer','C'],['Kettle','Em'],['engine','D'],['I had','G'],['slipped','C'],['Somewhere','D'],['county','D7'],['Leave it on, leave it on\nI’m','C'],['slow','D'],['be long','Em'],['Leave it on, leave it on\nEvery','C'],['bends','D'],['the lawn','G']].map(([w,c])=>({i:LY.indexOf(w),c}));
const T=(id,text,d,x)=>({id,text,done:d!=null,at:now-9*DAY,...(d!=null?{doneAt:now-d*DAY}:{}),...(x||{})});
const stems={};['vocals','drums','bass','other'].forEach(k=>stems[k]={path:'demo/porch-'+k+'.mp3',bytes:546000});
const S=(id,title,order,lv,stoke,tags,inst,audio,tasks,x)=>({id,title,order,lv,lvv:2,stoke,tags,inst,audio,tasks,alb:'main',inAlbum:true,p:{},notes:{},created:now-40*DAY,...(x||{})});
const DB={album:{id:'main',title:'Sample Album',setupOff:true,release:'',created:now-40*DAY,shelf:{}},art:'data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><radialGradient id="g"><stop offset="0" stop-color="#ffd98a"/><stop offset=".25" stop-color="#f2b84b" stop-opacity=".75"/><stop offset="1" stop-color="#f2b84b" stop-opacity="0"/></radialGradient></defs><rect width="600" height="600" fill="#1d2b3a"/><circle cx="392" cy="236" r="250" fill="url(#g)"/><path d="M0 470L150 330 300 470V600H0z" fill="#0f1821"/><path d="M250 430H600V600H250z" fill="#0f1821"/><path d="M340 300H444V430H340z" fill="#0f1821"/><path d="M356 316H428V430H356z" fill="#c96f3b"/><circle cx="392" cy="236" r="15" fill="#fff4d6"/><path d="M392 180v42" stroke="#0f1821" stroke-width="6"/></svg>'),
 songs:[
  S('porch','Porch Light',0,3,9,['acoustic','slow'],['i0','i2','i4','i5','i11'],[
    {...F('porch-memo',54.7,56),name:'New Recording 47.m4a',v:1,at:now-30*DAY,ch:1},
    {...F('porch',54.7,112),name:'Porch Light demo.wav',v:2,at:now-6*DAY,ch:1,stems,dubs:[{id:'harm',name:'Harmony',path:'demo/porch-harmony.mp3',bytes:437000,dur:54.7,st:0,v:0,pan:.3,nudge:0,m:0,s:0,at:now-5*DAY}]}],
   [T('p1','Track pedal steel'),T('p2','Redo the lead vocal'),T('p3','Finish the second verse',1)],{parts:{"c0": "x", "c1": "x", "c4": "x", "c2": "na", "c3": "na", "c5": "na", "c6": "na", "c9": "na"},notes:{lyrics:LY,gen:'Keep it loose. No click.'},chd}),
  S('leak','Slow Leak',1,5,7,['fast','band'],['i0','i3','i4','i5'],[{...F('leak-v1',33,72),name:'slow leak rough.wav',v:1,at:now-22*DAY,ch:1},{...F('leak',33,112),name:'slow leak mix 1.wav',v:2,at:now-4*DAY,ch:1}],
   [T('l1','Turn the snare down'),T('l2','Edit the guitar solo'),T('l3','Print a first mix',2)],{parts:{"c0": "x", "c1": "x", "c2": "x", "c3": "x", "c7": "x", "c4": "na", "c5": "na", "c6": "na", "c8": "na", "c9": "na"}}),
  S('kudzu','Kudzu',2,2,5,['acoustic'],['i0','i2','i14'],[{...F('kudzu',29.2,72),name:'kudzu waltz.wav',v:1,at:now-15*DAY,ch:1}],[T('k1','Write a bridge'),T('k2','Find a fiddle player',3)],{parts:{"c4": "x", "c2": "na", "c3": "na", "c5": "na", "c6": "na", "c8": "na", "c9": "na", "c0": "na"}}),
  S('unt','Untitled 3',3,0,4,['slow'],[],[{...F('untitled',27.8,56),name:'New Recording 52.m4a',v:1,at:now-3*DAY,ch:1}],[T('u1','Give it a name')])]};
const CMT=[{id:901,song:'porch',t:31.3,name:'Marlee',body:'Love this. Can the bass come up in the chorus?',at:new Date(now-DAY).toISOString()}];
const need=m=>{throw new Error(m)},copy=x=>JSON.parse(JSON.stringify(x)),FILES={};let n=0;
const API={
 aq_load:()=>({account:{username:'demo'},album:DB.album,songs:DB.songs}),aq_name_get:()=>'Friend',aq_name_set:a=>a.p_name,
 aq_save_album:a=>{DB.album=copy(a.p_data)},aq_save_song:a=>{const i=DB.songs.findIndex(s=>s.id===a.p_id),d=copy(a.p_data);i<0?DB.songs.push(d):DB.songs[i]=d},
 aq_delete_song:a=>{DB.songs=DB.songs.filter(s=>s.id!==a.p_id)},
 aq_audio_begin:()=>'demo/take-'+(++n)+'.flac',aq_audio_finish:()=>({used:34e6}),aq_audio_used:()=>34e6,aq_audio_remove:a=>{const u=FILES[a.p_path];if(u){URL.revokeObjectURL(u);delete FILES[a.p_path]}},
 aq_comments_mine:()=>CMT,aq_activity:()=>[],aq_library_list:()=>[],aq_photos_get:()=>({}),aq_photo_set:()=>({}),aq_collab_list:()=>({members:[],of:[]}),aq_status_feed:()=>[],aq_share_status:()=>({slug:null}),
 aq_art_get:a=>a.p_album?null:DB.art,aq_art_set:a=>{if(!a.p_album)DB.art=a.p_data},
 aq_share_start:()=>need('This is where you’d get a link to send people. The demo can’t make a real one'),
 aq_status_post:()=>need('Sharing is off in the demo'),aq_admin_reports:()=>need('No'),
 aq_explore:()=>need('Explore is songs from real HAQ artists, so it opens up once you have an account')};
const fetch0=window.fetch.bind(window),J=(b,s)=>new Response(JSON.stringify(b??null),{status:s||200,headers:{'Content-Type':'application/json'}});
window.fetch=(u,o)=>{const s=String(u&&u.url||u);if(!s.startsWith(SB_URL))return fetch0(u,o);
  const f=/\/rpc\/([a-z_]+)/.exec(s);if(!f)return Promise.resolve(J({}));
  return Promise.resolve().then(()=>{const h=API[f[1]];if(!h)need('That part needs an account');return J(copy(h(JSON.parse(o&&o.body||'{}'))??null))}).catch(e=>J({message:e.message},400))};
window.AQ_DEMO={file:p=>FILES[p]||p,put:(p,b,on)=>{FILES[p]=URL.createObjectURL(b);on(1);return Promise.resolve()}};

/* ---------- the guide: one thing to try at a time, ticked off when you've really done it ---------- */
const song=()=>songs.porch,ver=()=>song()&&(song().audio||[]).find(v=>v.stems),mixed=()=>JSON.stringify((song()||{}).mix||{}),dubsN=()=>{const v=ver();return v&&v.dubs?v.dubs.length:0};
const deck=()=>{if(P.id!=='porch'&&song())load('porch',false)};
const STEPS=[
 {v:['tracks'],t:'Press play',p:'This is HAQ with a sample album in it: four songs, none of them finished. Play <b>Porch Light</b>.',on:'[data-playing="porch"]',ok:()=>isOn(),y:'There it is',d:'It keeps playing while you look around.'},
 {v:['deck'],pre:deck,t:'Take the drums out',p:'HAQ pulls a song apart into vocals, drums, bass and everything else. Hit <b>M</b> under Drums, or drag any fader.',on:'[data-stm="drums"]',base:mixed,ok:b=>ver()&&song().mix&&['vocals','drums','bass','other'].some(k=>{const m=song().mix[k];return m&&(m.m||m.s||m.v)})&&mixed()!==b,y:'Hear that?',d:'Take out whatever you want to play yourself, then record over it.'},
 {v:['deck'],pre:deck,t:'Record on top of it',p:'Put on headphones, hit the red dot, and sing, play or tap on the table. Hit it again to stop. No mic handy? Skip this one.',on:'#recGo,#recStop',base:dubsN,ok:b=>dubsN()>b,y:'Got it',d:'That’s your part, with its own fader and effects. The song underneath didn’t change.'},
 {v:['track','porch'],t:'Turn feedback into a task',p:'Marlee heard this from a share link and left a comment at 0:31. '+(innerWidth<761?'Tap the check box next to it.':'Hit <b>Make task</b>.'),on:'#feed [data-marktask]',base:()=>((song()||{}).tasks||[]).length,ok:()=>((song()||{}).tasks||[]).some(t=>String(t.mark)==='901'),y:'On the list',d:'It’s on your list now, up top, with the exact spot in the song.'},
 {v:['tracks'],pre:()=>{if(!VS.next||!VS.nopen){VS.next=VS.nopen=1;if(view==='tracks')draw(true)}},t:'Not sure what to do next?',p:'Hit <b>Roll</b>, then fling the dice. HAQ picks a task based on how stoked you are on each song.',on:'#nuRoll',ok:()=>{const o=document.getElementById('diceOv');return !!o&&!o.hidden},y:'That one’s yours',d:'Hit Start on one and it stays up top till it’s done.'},
 {v:['plan'],t:'Pick a release day',p:'Choose any date a few months out. HAQ works backwards from it to give you a deadline for writing, tracking, mixing and the rest.',on:'#pRel',base:()=>album.release||'',ok:b=>!!album.release&&album.release!==b,y:'You’ve got a plan',d:'There’s your schedule. Move the date and it all moves with it.'}];
let i=-1,done=false,base=null,min=false,key='';
const box=document.createElement('section');box.id='dmo';box.setAttribute('aria-label','Demo guide');document.body.appendChild(box);
document.body.classList.add('demo');
const here=s=>view===s.v[0]&&(!s.v[1]||trackId===s.v[1]);
const spot=s=>[...document.querySelectorAll(s.on)].filter(e=>e.offsetParent&&!e.closest('#player'));
function step(k){i=k;done=false;const s=STEPS[k];if(s){if(s.pre)s.pre();if(!here(s))go(...s.v);base=s.base?s.base():null}key='';paint();show()}
function show(){const s=STEPS[i];if(!s||done)return;if(!here(s))go(...s.v);const at=Date.now(),f=()=>{const e=spot(s)[0];if(!e){if(Date.now()-at<6000)setTimeout(f,250);return}
  const r=e.getBoundingClientRect(),c=box.getBoundingClientRect(),pl=document.getElementById('player').getBoundingClientRect(),low=Math.min(c.top,pl.height?pl.top:innerHeight),hid=r.top<70||(innerWidth<761?r.bottom>low-12:r.bottom>(pl.height?pl.top:innerHeight)-12||r.right>c.left&&r.bottom>c.top);
  if(hid)scrollBy({top:r.top-Math.max(90,Math.min(low*.4,300)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})};setTimeout(f,120)}
function paint(){const s=STEPS[i],end=i>=STEPS.length,off=s&&!done&&!here(s),k=[i,done,min,off].join();if(k===key)return;key=k;const had=box.contains(document.activeElement);
  box.className=(min?'min':'')+(done?' ok':'');
  if(min){box.innerHTML='<button type="button" class="b" data-dm="max">Demo'+(s?' · '+(i+1)+' of '+STEPS.length:'')+(done?' ✓':'')+'</button>';if(had)box.querySelector('button').focus();return}
  box.innerHTML='<div class="dmh"><span>Demo'+(s?' · '+(i+1)+' of '+STEPS.length:'')+'</span><button type="button" class="b ghost ib sm" data-dm="min" aria-label="Shrink the guide">'+IC.dn+'</button></div>'+
   (s?'<div class="dmp" aria-hidden="true">'+STEPS.map((x,j)=>'<i class="'+(j<i||j===i&&done?'on':'')+'"></i>').join('')+'</div>':'')+
   '<div aria-live="polite"><h2>'+(end?'That’s HAQ':done?s.y+' ✓':s.t)+'</h2><p>'+(end?'Poke around as long as you like. Everything here gets thrown away when you leave.'+(inn?'':' When you’re ready, start your own.'):done?s.d:s.p)+'</p></div>'+
   '<div class="row">'+(end?(inn?'<button type="button" class="b pri sm" data-dm="x">Back to my albums</button>':'<button type="button" class="b pri sm" data-dm="join">Create an account</button>')+'<button type="button" class="b ghost sm" data-dm="again">Start over</button>':
    done?'<button type="button" class="b pri sm" data-dm="n">'+(i===STEPS.length-1?'Finish':'Next')+'</button>':(off?'<button type="button" class="b pri sm" data-dm="go">Take me there</button>':'')+'<button type="button" class="b sm" data-dm="n">Skip</button>')+
    (end?'':'<button type="button" class="b ghost sm dmx" data-dm="x">Leave demo</button>')+'</div>';
  if(had){const b=box.querySelector('.pri')||box.querySelector('.row button');if(b)b.focus({preventScroll:true})}}
function leave(join){try{if(join)sessionStorage.setItem('aqSignup','1')}catch(e){}try{history.replaceState(null,'',location.pathname)}catch(e){}location.replace(location.pathname)}
box.addEventListener('click',e=>{const b=e.target.closest('[data-dm]');if(!b)return;e.stopPropagation();const k=b.dataset.dm;
  if(k==='n'){if(REC.on)recStop();if(i+1<STEPS.length)step(i+1);else{i=STEPS.length;done=false;paint()}}
  else if(k==='go')show();else if(k==='min'||k==='max'){min=k==='min';paint()}else if(k==='again')leave.again();else if(k==='x')leave();else if(k==='join')leave(true)});
leave.again=()=>{try{sessionStorage.setItem('aqDemo','1')}catch(e){}location.replace(location.pathname)};
/* in the demo, logging out just means leaving */
document.addEventListener('click',e=>{if(e.target.closest('#logout')){e.preventDefault();e.stopImmediatePropagation();leave()}},true);
setInterval(()=>{const s=STEPS[i];if(!s){return}if(!done&&s.ok(base)){done=true;min=false}
  paint();const L=done||!here(s)||REC.on?(REC.on&&!done&&i===2?spot(s):[]):spot(s);document.querySelectorAll('.dmspot').forEach(e=>{if(!L.includes(e))e.classList.remove('dmspot')});L.forEach(e=>e.classList.add('dmspot'))},250);
try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
if(CALM){CALM=false;calmApply()}
boot().then(()=>{document.getElementById('who').textContent='Leave the demo';step(0)});
})();
