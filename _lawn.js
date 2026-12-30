/* ---------- GRASS: one flat green strip along the bottom of Home. It always stays green; each season adds one small thing ---------- */
/* a = back row, b = front row, h = how tall it grows. Anything saved in hm.lawn (the old decorations) is left alone */
const LSEA={
 spring:{n:'Spring',a:'#a5d98a',b:'#6abf5b',da:'#2f6a3d',db:'#43924f',h:.85},
 summer:{n:'Summer',a:'#7cc46f',b:'#3f9e4d',da:'#24583a',db:'#33804a',h:1.15},
 fall:{n:'Fall',a:'#a9c274',b:'#719c4b',da:'#435a30',db:'#5c7f40',h:1},
 winter:{n:'Winter',a:'#9fcc93',b:'#5aa35c',da:'#2c593c',db:'#417a4c',h:.75}};
/* seasons go by the date, flipped south of the equator */
function seasonNow(){if(LSEA[HM().season])return HM().season;const m=new Date().getMonth();let i=m===11||m<2?3:m<5?0:m<8?1:2,z='';try{z=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  if(/^(Australia|Antarctica)\/|Auckland|Sao_Paulo|Buenos_Aires|Santiago|Montevideo|Johannesburg|Harare|Maputo/.test(z))i=(i+2)%4;return ['spring','summer','fall','winter'][i]}
const LW={W:0,raf:0,last:0,rows:null,bits:[],air:[]},LH=96;
function lawnSync(){const L=$('#lawn');if(!L)return;const on=view==='today'&&!!HM().grass&&!SHV;document.body.classList.toggle('hasLawn',on);L.hidden=!on;if(!on)return;
  const pl=$('#player'),pad=pl.hidden?0:pl.offsetHeight,se=seasonNow(),W=L.clientWidth,dk=document.documentElement.dataset.theme==='dark',key=[W,pad,se,dk].join();
  if(LW.key!==key){LW.key=key;Object.assign(LW,{W,pad,se,dk});lawnBuild()}if(!LW.raf)LW.raf=requestAnimationFrame(lawnFrame)}
function lawnBuild(){const {W,pad,se}=LW,S=LSEA[se],c=$('#lawnC'),dpr=Math.min(2,devicePixelRatio||1);c.width=W*dpr;c.height=(LH+pad)*dpr;c.style.height=LH+pad+'px';c.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  /* the same lawn every time, so it doesn't reshuffle when you come back to Home */
  let sd=11;const R=()=>(sd=(sd*16807)%2147483647)/2147483647,row=(gap,lo,hi)=>{const o=[];for(let x=-8;x<W+8;x+=gap*(.7+R()*.6))o.push({x,h:(lo+R()*(hi-lo))*S.h,w:3.2+R()*2,l:(R()-.5)*9,k:R()});return o};
  LW.rows=[row(10,26,50),row(9,16,34)];
  const spots=(gap,f)=>{const o=[];for(let x=gap*(.3+R()*.5);x<W-10;x+=gap*(.6+R()*.8))o.push({x,...f()});return o};
  LW.bits=se==='spring'?spots(96,()=>({h:34+R()*16,c:Math.floor(R()*3)})):se==='summer'?spots(150,()=>({h:44+R()*18,c:0})):se==='fall'?spots(74,()=>({y:R()*8,r:R()*6,c:Math.floor(R()*3)})):[];
  LW.air=Array.from({length:se==='winter'?Math.round(W/46):se==='fall'?Math.max(2,Math.round(W/320)):0},()=>({x:R()*W,y:R()*LH,v:.6+R()*.7,r:R()*6,s:R(),c:Math.floor(R()*3)}))}
const FALLC=['#e08a35','#cf5b3a','#e5b53f'];
const fade=p=>Math.max(0,Math.min(1,(p.y-6)/18));
function leaf(g,x,y,r,z,c){g.save();g.translate(x,y);g.rotate(r);g.fillStyle=c;g.beginPath();g.moveTo(-z,0);g.quadraticCurveTo(0,-z*.9,z,0);g.quadraticCurveTo(0,z*.9,-z,0);g.fill();g.restore()}
function lawnDraw(t){const {W,pad,se,dk}=LW,S=LSEA[se],g=$('#lawnC').getContext('2d');g.clearRect(0,0,W,LH+pad);
  const wind=x=>Math.sin(t*.9-x/190)*.6+Math.sin(t*1.7-x/70)*.25,A=LW.air;
  const row=(B,base,c)=>{g.fillStyle=c;g.fillRect(0,base,W,LH+pad-base);g.beginPath();for(const q of B){const o=q.l+wind(q.x)*q.h*(.1+q.k*.08);g.moveTo(q.x-q.w,base+1);g.quadraticCurveTo(q.x-q.w*.5,base-q.h*.55,q.x+o,base-q.h);g.quadraticCurveTo(q.x+q.w*.9,base-q.h*.5,q.x+q.w,base+1)}g.fill()};
  const flower=q=>{const x=q.x+wind(q.x)*q.h*.12,y=LH-10-q.h;g.strokeStyle=dk?S.db:S.b;g.lineWidth=2;g.beginPath();g.moveTo(q.x,LH-8);g.quadraticCurveTo(q.x,y+q.h*.5,x,y);g.stroke();
    if(se==='spring'){g.fillStyle=['#f39ab8','#f7cf57','#b9a0ec'][q.c];g.beginPath();g.moveTo(x-5,y-7);g.lineTo(x-2.2,y-3.5);g.lineTo(x,y-8);g.lineTo(x+2.2,y-3.5);g.lineTo(x+5,y-7);g.quadraticCurveTo(x+6,y+3,x,y+3);g.quadraticCurveTo(x-6,y+3,x-5,y-7);g.fill()}
    else{g.fillStyle=dk?'#f4f1e6':'#fff';g.strokeStyle=dk?'#0000':'#d9dfd2';g.lineWidth=1;for(let i=0;i<6;i++){const a=i*Math.PI/3;g.beginPath();g.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,2.8,0,7);g.stroke();g.fill()}g.fillStyle='#f3bf3d';g.beginPath();g.arc(x,y,2.8,0,7);g.fill()}};
  row(LW.rows[0],LH-14,dk?S.da:S.a);if(se==='spring'||se==='summer')LW.bits.forEach(flower);row(LW.rows[1],LH-8,dk?S.db:S.b);
  if(se==='fall'){LW.bits.forEach(q=>leaf(g,q.x,LH-7-q.y,q.r,6,FALLC[q.c]));A.forEach(p=>{g.globalAlpha=fade(p);leaf(g,p.x+Math.sin(p.r+t)*10,p.y,p.r+t*p.v,6,FALLC[p.c])});g.globalAlpha=1}
  if(se==='winter'){/* a low drift the grass pokes through */g.fillStyle=dk?'#c9d6e4':'#e3ecf5';g.beginPath();g.moveTo(0,LH+pad);for(let x=0;x<=W+10;x+=10)g.lineTo(x,LH-11+Math.sin(x/83)*4+Math.sin(x/37+1)*1.6);g.lineTo(W+10,LH+pad);g.fill();
    g.fillStyle=dk?'#dfe8f2':'#bdd0e3';A.forEach(p=>{g.globalAlpha=fade(p);g.beginPath();g.arc(p.x+Math.sin(p.r+t*p.v)*5,p.y,1.5+p.s*1.3,0,7);g.fill()});g.globalAlpha=1}}
function lawnFrame(ms){LW.raf=0;const L=$('#lawn');if(!L||L.hidden||!LW.rows)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){lawnDraw(1);return}
  if(ms-LW.last>32){const r=L.getBoundingClientRect(),dt=Math.min(.1,(ms-LW.last)/1000);if(r.top<innerHeight&&r.bottom>0){for(const p of LW.air){p.y+=13*p.v*dt;p.x+=(LW.se==='fall'?12:4)*p.v*dt;if(p.y>LH-10){p.y=-6;p.x=Math.random()*LW.W}if(p.x>LW.W+8)p.x=-8}lawnDraw(ms/1000)}LW.last=ms}
  LW.raf=requestAnimationFrame(lawnFrame)}
{let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(view==='today'&&!SHV)lawnSync()},120)})}
