/* HAQ visualizer: a two-channel video mixer for sharing a demo. Loaded only when somebody opens it from a song's ⋯ menu.
   Modeled on the mixers used at DIY shows (Edirol V-4, Panasonic WJ-MX10): A and B buses with their own effect keys, a T-bar and wipes.
   Videos never leave the device. Settings and lyric timing save with the song (s.viz). */
(function(){
'use strict';
const FX=['still','strobe','neg','color','multi','mirror','mosaic','paint'],FXN={still:'Still',strobe:'Strobe',neg:'Negative',color:'Colorize',multi:'Multi',mirror:'Mirror',mosaic:'Mosaic',paint:'Paint'};
const TR=['Mix','Wipe across','Wipe down','Circle','Blinds','Squares','Luma key','Pic in pic'];
const FMT={story:{n:'Story',w:1080,h:1920,top:.13,bot:.18},reel:{n:'Reel',w:1080,h:1920,top:.13,bot:.33},square:{n:'Square',w:1080,h:1080,top:0,bot:0}};
const DEF={fmt:'reel',a:0,len:15,t:0,tr:0,auto:'off',liq:0,melt:0,fb:0,vhs:0,stat:0,ea:{},eb:{},ca:'#ff5a36',cb:'#3f7bff',sa:'',sb:'',tm:'start',tt:'',lt:1,lts:'date',ltt:'',ltx:'',ly:1,ls:'sub',lp:'low',lz:50,lc:'#ffffff'};
let V=null;
/* set by the standalone app (visualizer/index.html), which brings its own small player and saves in the browser */
const APP=window.VIZ_APP||null;
const q=x=>V.root.querySelector(x),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),sng=()=>ownS(V.id);
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);

/* ---------- shaders ---------- */
const VS_='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const NOISE='float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),f.x),f.y);}';
const FS1='precision highp float;varying vec2 v;uniform sampler2D A,B,F;uniform vec2 ca,cb;uniform vec3 ea1,ea2,eb1,eb2,ta,tb;uniform float t,mode,liq,fb,T,asp;'+NOISE+
'float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}'+
'vec3 ch(sampler2D s,vec2 u,vec2 c,vec3 e1,vec3 e2,vec3 tint){if(e1.z>.5)u=fract(u*3.);if(e2.x>.5)u.x=u.x>.5?1.-u.x:u.x;if(e2.y>.5){vec2 g=vec2(22.,floor(22.*asp));u=(floor(u*g)+.5)/g;}u=(u-.5)*c+.5;u=1.-abs(1.-mod(u,2.));vec3 o=texture2D(s,u).rgb;'+
'if(e2.z>.5)o=floor(clamp((o-.5)*1.25+.5,0.,.999)*4.)/3.;if(e1.x>.5)o=1.-o;if(e1.y>.5){float l=lum(o);o=mix(tint*l*1.5,vec3(1.),smoothstep(.65,1.,l)*.7);}return o;}'+
'void main(){vec2 u=v;if(liq>0.){vec2 k=vec2(2.2,2.2*asp),d=vec2(ns(v*k+T*.13),ns(v*k+vec2(5.2,1.3)-T*.11))-.5,e=vec2(ns(v*k*1.7+4.*d+T*.09),ns(v*k*1.7+4.*d+9.-T*.08))-.5;u+=liq*(d*.5+e*.42)*vec2(1.,1./asp);}'+
'vec2 bu=u;float inb=1.;if(mode>6.5){vec2 c=mix(vec2(.7,.28),vec2(.5),t);float s=max(t,.001);bu=(u-c)/s+.5;inb=step(0.,bu.x)*step(bu.x,1.)*step(0.,bu.y)*step(bu.y,1.);}'+
'vec3 a=ch(A,u,ca,ea1,ea2,ta),b=ch(B,bu,cb,eb1,eb2,tb);float x=t*1.02-.01,k=t;'+
'if(mode>6.5)k=inb*step(.002,t);else if(mode>5.5){float th=1.12-1.24*t;k=smoothstep(th-.1,th+.1,lum(b));}else if(mode>4.5)k=step(rnd(floor(v*vec2(9.,floor(9.*asp)))+3.),x);else if(mode>3.5)k=step(fract(v.x*8.),x);'+
'else if(mode>2.5)k=1.-smoothstep(x-.006,x+.006,length((v-.5)*vec2(1.,asp))/length(vec2(.5,.5*asp)));else if(mode>1.5)k=1.-smoothstep(x-.004,x+.004,1.-v.y);else if(mode>.5)k=1.-smoothstep(x-.004,x+.004,v.x);'+
'vec3 o=mix(a,b,k);if(fb>0.){vec2 f=v-.5;float r=.012*sin(T*.3);f=mat2(cos(r),-sin(r),sin(r),cos(r))*f*.982+.5;o=mix(o,texture2D(F,f).rgb,fb*.93);}gl_FragColor=vec4(o,1.);}';
const FS2='precision highp float;varying vec2 v;uniform sampler2D S,O;uniform float vhs,st,T,asp;'+NOISE+
'vec3 g(vec2 u){vec4 o=texture2D(O,u);return texture2D(S,u).rgb*(1.-o.a)+o.rgb;}'+
'vec3 yq(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));}'+
'vec3 rg(vec3 y){return vec3(y.x+.956*y.y+.621*y.z,y.x-.272*y.y-.647*y.z,y.x-1.106*y.y+1.703*y.z);}'+
'void main(){vec2 u=v;float V=vhs,ln=floor(v.y*240.),fr=floor(T*29.97),band=0.,hs=0.;'+
'if(V>0.){u.x+=V*(rnd(vec2(ln,fr))-.5)*.003;u.x+=V*.005*sin(v.y*7.+T*1.1)*(ns(vec2(T*.6,2.))-.3);'+
'hs=smoothstep(.055,0.,v.y);u.x+=V*hs*(.025+.06*rnd(vec2(ln,fr)));'+
'u.y+=V*.003*step(.985,rnd(vec2(fr,5.)));}'+
'vec3 c=g(u);'+
'if(V>0.){float px=1./420.;vec3 y0=yq(c);float Y=y0.x*.36+(yq(g(u+vec2(px,0.))).x+yq(g(u-vec2(px,0.))).x)*.22+(yq(g(u+vec2(2.*px,0.))).x+yq(g(u-vec2(2.*px,0.))).x)*.1;'+
'vec2 C=vec2(0.);for(int i=0;i<8;i++){C+=yq(g(u+vec2((float(i)-2.)*px*3.5+.006*V,0.))).yz;}C/=8.;'+
'Y+=(Y-yq(g(u-vec2(3.*px,0.))).x)*.3*V;'+
'vec3 t=rg(vec3(Y,C*.8));t=t*.88+.05;t*=vec3(1.03,1.,.94);'+
'float gn=rnd(vec2(floor(v.x*360.),ln)+fr*vec2(.37,.11))-.5;t+=gn*.08*V;t+=vec3(gn,-gn,gn*.5)*.03*V;'+
't+=step(.997,rnd(vec2(ln,fr)))*step(rnd(vec2(floor(v.x*30.),ln+fr)),.55)*.7;'+
't+=hs*step(.6,rnd(vec2(floor(v.x*160.),ln+fr)))*.35;'+
't*=1.-.1*(.5+.5*sin(v.y*240.*6.2832));vec2 q=v-.5;t*=1.-.55*dot(q,q);'+
'c=mix(c,t,clamp(V*1.5,0.,1.));}'+
'if(st>0.){vec2 r=floor(v*vec2(270.,270.*asp));float n=rnd(r+floor(T*24.)*vec2(17.,31.)),w=ns(vec2(v.y*5.,T*2.5));c=mix(c,vec3(n),clamp(st*(.28+.62*st+.3*(w-.5)),0.,.92)*(1.-.65*texture2D(O,u).a));}gl_FragColor=vec4(clamp(c,0.,1.),1.);}';

function glInit(cv){const gl=cv.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});if(!gl)return null;
  const mk=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const prog=f=>{const p=gl.createProgram();gl.attachShader(p,mk(gl.VERTEX_SHADER,VS_));gl.attachShader(p,mk(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name;u[k]=gl.getUniformLocation(p,k)}return {p,u}};
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([k,v])=>gl.texParameteri(gl.TEXTURE_2D,k,v));gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));return t};
  const G={gl,p1:prog(FS1),p2:prog(FS2),tA:tex(),tB:tex(),tO:tex(),f:[0,1].map(()=>({t:tex(),b:gl.createFramebuffer()})),i:0};
  G.size=(w,h)=>{if(cv.width===w&&cv.height===h&&G.sized)return;G.sized=1;cv.width=w;cv.height=h;G.f.forEach(f=>{gl.bindTexture(gl.TEXTURE_2D,f.t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f.b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,f.t,0);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)})};
  G.up=(t,el,pre)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,el);return true}catch(e){return false}};
  return G}

/* ---------- sources ---------- */
function bars(){const c=document.createElement('canvas');c.width=480;c.height=480;const g=c.getContext('2d'),C=['#c0c0c0','#c0c000','#00c0c0','#00c000','#c000c0','#c00000','#0000c0'],D=['#0000c0','#131313','#c000c0','#131313','#00c0c0','#131313','#c0c0c0'],w=c.width/7;C.forEach((x,i)=>{g.fillStyle=x;g.fillRect(i*w,0,w+1,330)});D.forEach((x,i)=>{g.fillStyle=x;g.fillRect(i*w,330,w+1,40)});['#00214c','#fff','#32006a','#131313','#090909','#1d1d1d','#131313'].forEach((x,i)=>{g.fillStyle=x;g.fillRect(i*w,370,w+1,110)});return c}
function dropSrc(c){const o=V.src[c];if(!o)return;if(o.kind==='video'){o.el.pause();o.el.removeAttribute('src');o.el.load();o.el.remove()}if(o.url)URL.revokeObjectURL(o.url);V.src[c]=null}
function setPat(c,k){dropSrc(c);if(k==='art'&&COVER){const im=new Image();im.onload=()=>{o.w=im.naturalWidth;o.h=im.naturalHeight;o.dirty=1};const o=V.src[c]={kind:'img',el:im,w:1,h:1,name:'Album art',pat:k};im.src=COVER}
  else if(k==='snow'){const e=document.createElement('canvas');e.width=120;e.height=214;V.src[c]={kind:'snow',el:e,w:120,h:214,name:'Static',pat:k}}
  else{V.src[c]={kind:'img',el:bars(),w:480,h:480,dirty:1,name:'Color bars',pat:'bars'}}
  V.s['s'+c]=k;srcUI(c)}
function setFile(c,f){if(!f)return;const im=/^image\//.test(f.type);if(!im&&!/^video\//.test(f.type)&&!/\.(mp4|mov|m4v|webm)$/i.test(f.name)){msg('That file isn’t a video or a photo.');return}
  const url=URL.createObjectURL(f),el=document.createElement(im?'img':'video'),bad=()=>{if(V&&V.src[c]===o){msg('This browser can’t play '+f.name+'. Try an MP4.');setPat(c,'bars')}};dropSrc(c);const o=V.src[c]={kind:im?'img':'video',el,w:1,h:1,url,name:f.name};
  if(im)el.onload=()=>{o.w=el.naturalWidth;o.h=el.naturalHeight;o.dirty=1};
  else{Object.assign(el,{muted:true,loop:true,playsInline:true,preload:'auto'});el.setAttribute('playsinline','');el.setAttribute('muted','');el.className='vzsrc';V.root.appendChild(el);el.onloadedmetadata=()=>{o.w=el.videoWidth||1;o.h=el.videoHeight||1;if(!el.videoWidth)bad()};el.oncanplay=()=>{if(el.paused)el.play().catch(()=>{})}}
  el.onerror=bad;el.src=url;if(!im)el.play().catch(()=>{});msg('');srcUI(c)}
function feed(c,tex,now){const o=V.src[c],e=V.s['e'+c];if(!o||!o.el)return;if(o.kind==='snow'){if(e.still)return;const g=o.el.getContext('2d'),d=g.createImageData(120,214);for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}g.putImageData(d,0,0);V.G.up(tex,o.el);return}
  if(o.kind==='img'){if(o.dirty&&V.G.up(tex,o.el))o.dirty=0;return}
  /* still holds a frame, strobe steps through a few frames a second, the way the old boxes did it */
  if(o.el.readyState<2||o.got&&(e.still||e.strobe&&now-o.last<220))return;if(V.G.up(tex,o.el)){o.got=1;o.last=now}}

/* ---------- lyrics and title, drawn on their own layer ---------- */
const lines=s=>wordsOf(s).split('\n').map(x=>x.trim()).filter(x=>x&&!/^\[.*\]$/.test(x));
function lyBuild(){const s=sng(),L=lines(s),old=(s.viz&&s.viz.ly)||[];if(L.join('\n')===old.filter(x=>x.x).map(x=>x.x).join('\n')){V.ly=old;return}let p=0;V.ly=L.map(x=>{const i=old.findIndex((o,k)=>k>=p&&o.x===x);if(i<0)return {x,t:null};p=i+1;return {x,t:old[i].t}})}
function lineAt(t){let c=null;for(const l of V.ly)if(l.t!=null&&l.t<=t&&(!c||l.t>=c.t))c=l;return c&&c.x&&t-c.t<8?c.x:''}
function wrap(g,txt,max){const W=txt.split(/\s+/),o=[];let l='';for(const w of W){const n=l?l+' '+w:w;if(l&&g.measureText(n).width>max){o.push(l);l=w}else l=n}if(l)o.push(l);return o}
function ovDraw(t){const cv=V.ov,F=FMT[V.s.fmt],W=V.cv.width,H=V.cv.height,s=V.s,ln=s.ly?lineAt(t):'',tt=t-V.a,on=s.tm==='all'||s.tm==='start'&&tt>=0&&tt<4,k=on||s.lt?Math.floor(t*12):0,key=[W,H,ln,on||s.lt?k:'',s.ls,s.lp,s.lz,s.lc,s.tt,s.fmt,s.lt,s.lts,s.ltt,s.ltx,V.fonts].join('|');
  if(key===V.ovk)return;V.ovk=key;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const g=cv.getContext('2d');g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  if(on){/* stutter: the front of the title catches and repeats, then slices slip sideways */
    const T=(s.tt||sng().title||'').trim(),ph=tt<.95?1:(t%2.4)<.5?1:0,r=rnd(k);let txt=T;if(ph&&r<.55){const w=T.split(/\s+/)[0],n=Math.min(w.length,2+Math.floor(rnd(k+7)*3));txt=Array(2+Math.floor(rnd(k+3)*2)).fill(w.slice(0,n)).join(' ')}
    let z=W*.12;const f=()=>g.font='800 '+z+'px Inter,system-ui,sans-serif';f();let L=wrap(g,txt.toUpperCase(),W*.84);while((L.length>4||L.some(x=>g.measureText(x).width>W*.88))&&z>W*.04){z*=.9;f();L=wrap(g,txt.toUpperCase(),W*.84)}
    const y0=Math.max(H*(F.top+.03)+z*.6,H*.27-(L.length-1)*z*.52),tc=V.tc;tc.width=W;tc.height=Math.ceil(L.length*z*1.04+z*.5);const c=tc.getContext('2d');c.font=g.font;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    const put=(col,dx)=>{c.fillStyle=col;L.forEach((x,i)=>c.fillText(x,W/2+dx,z*.75+i*z*1.04))};c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=W*.012;if(ph){put('rgba(255,60,50,.75)',-W*.012*rnd(k+1)-2);put('rgba(60,220,255,.75)',W*.012*rnd(k+2)+2)}put(s.lc,0);
    const n=ph?9:1,h=tc.height/n;for(let i=0;i<n;i++){const o=ph&&rnd(k*13+i)<.34?(rnd(k*7+i)-.5)*W*.16:0;g.drawImage(tc,0,i*h,W,h,o,y0-z*.75+i*h,W,h)}}
  if(s.lt)ltDraw(g,t,tt,W,H,F);
  if(ln){let z=W*(.035+.055*s.lz/100),up=s.ls!=='sub',tx=up?ln.toUpperCase():ln;const f=()=>g.font=s.ls==='osd'?'700 '+z*.92+'px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace':s.ls==='big'?'800 '+z*1.6+'px Inter,system-ui,sans-serif':'600 '+z+'px Inter,system-ui,sans-serif';f();let L=wrap(g,tx,W*.84);while((L.length>5||L.some(x=>g.measureText(x).width>W*.9))&&z>W*.02){z*=.92;f();L=wrap(g,tx,W*.84)}
    const lh=z*(s.ls==='big'?1.66:1.28),hh=(L.length-1)*lh,y=s.lp==='top'?H*(F.top+.06):s.lp==='mid'?H*.52-hh/2:H*(1-Math.max(F.bot,.06)-.05)-hh-(s.lt?W*.13:0);
    L.forEach((x,i)=>{const yy=y+i*lh;if(s.ls==='osd'){g.fillStyle='rgba(0,0,0,.62)';const w=g.measureText(x).width;g.fillRect(W/2-w/2-z*.35,yy-lh/2,w+z*.7,lh+1)}else{g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=z*.17;g.strokeText(x,W/2,yy)}g.fillStyle=s.lc;g.fillText(x,W/2,yy)})}
  V.ovdirty=1}

const MON=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
function ltStamp(tt){const s=V.s;if((s.ltx||'').trim())return s.ltx.trim().toUpperCase();if(s.lts==='off')return '';
  if(s.lts==='run'){const x=Math.max(0,Math.floor(tt)),p=n=>String(n).padStart(2,'0');return '▶ PLAY  '+p(Math.floor(x/3600))+':'+p(Math.floor(x/60)%60)+':'+p(x%60)}
  const d=new Date(),h=d.getHours();return MON[d.getMonth()]+'. '+d.getDate()+' '+d.getFullYear()+'   '+((h%12)||12)+':'+String(d.getMinutes()).padStart(2,'0')+(h<12?' AM':' PM')}
/* the title is set like his captions: no punctuation, two spaces between words, white with a white outline */
const ltTitle=()=>((V.s.ltt||sng().title||'').replace(/[^\p{L}\p{N}\s']+/gu,' ').trim().split(/\s+/).join('  ').toUpperCase());
function ltDraw(g,t,tt,W,H,F){const k=Math.floor(t*12),st=ltStamp(tt),ti=ltTitle();if(!st&&!ti)return;
  if(tt>=0&&tt<.6&&Math.floor(tt*16)%2)return;/* flickers on like a tape catching */
  const z1=W*.032,z2=W*.05,x0=W*.07,yb=H*(1-Math.max(F.bot,.05))-H*.02,c=V.lc=V.lc||document.createElement('canvas');c.width=W;c.height=Math.ceil(z1*1.6+z2*1.5);const x=c.getContext('2d');x.textBaseline='alphabetic';x.lineJoin='round';
  const fS=V.fonts&2?'"HAQ User"':'Caveat, "Segoe Print", cursive',fT='VT323, ui-monospace, Menlo, monospace';
  const put=(dx,col)=>{if(st){x.font=z1+'px '+fT;x.fillStyle=col;x.fillText(st,dx,z1*1.05)}if(ti){x.font='700 '+z2+'px '+fS;x.fillStyle=col;x.fillText(ti,dx,z1*1.4+z2*.95)}};
  x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=W*.006;put(-2,'rgba(255,60,60,.55)');put(2,'rgba(60,230,255,.55)');x.shadowBlur=0;
  if(ti){x.font='700 '+z2+'px '+fS;x.strokeStyle='#fff';x.lineWidth=W*.0035;x.strokeText(ti,0,z1*1.4+z2*.95)}put(0,'#fff');
  /* sliced and nudged a hair each frame, with the odd bigger slip */
  const n=5,h=c.height/n,dx=(rnd(k)-.5)*W*.004,y0=yb-c.height;for(let i=0;i<n;i++){const big=rnd(k*11+i)<.08?(rnd(k*5+i)-.5)*W*.03:0;g.drawImage(c,0,i*h,W,h,x0+dx+big,y0+i*h+(rnd(k+i*3)<.05?1:0),W,h)}}
function ltFonts(){if(!document.getElementById('vzFonts')){const l=document.createElement('link');l.id='vzFonts';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Caveat:wght@700&family=VT323&display=swap';document.head.appendChild(l)}
  let mine=null;try{mine=localStorage.getItem('haqLtFont')}catch(e){}
  const done=()=>{if(V){V.fonts=(V.fonts|1);V.ovk=''}};Promise.all([document.fonts.load('700 40px Caveat'),document.fonts.load('40px VT323')]).then(done,done);
  if(mine)try{const f=new FontFace('HAQ User','url('+mine+')');f.load().then(x=>{document.fonts.add(x);if(V){V.fonts=(V.fonts|2);V.ovk=''}}).catch(()=>{})}catch(e){}}
function ltFontPick(f){if(!f)return;const r=new FileReader();r.onload=()=>{const u=r.result;try{localStorage.setItem('haqLtFont',u)}catch(e){msg('That font is too big to keep. It’ll work until you close this.')}
    try{const ff=new FontFace('HAQ User','url('+u+')');ff.load().then(x=>{document.fonts.add(x);V.fonts=(V.fonts|2);V.ovk='';msg('Using '+f.name+' for the title.',1)}).catch(()=>msg('That file didn’t load as a font. Try a .ttf or .otf.'))}catch(e){msg('That file didn’t load as a font.')}};r.readAsDataURL(f)}

/* ---------- shuffle: roll a look from the mixer's own effects ---------- */
const pk=a=>a[Math.floor(Math.random()*a.length)],rr=(a,b)=>Math.round(a+Math.random()*(b-a));
const PAL=['#ff5a36','#3f7bff','#f2b84b','#2fbf71','#c84bf2','#ff3d8b','#38d4e0','#e8e1cf'];
function shuffle(){const s=V.s,fx=['strobe','neg','color','multi','mirror','mosaic','paint'],bus=()=>{const o={},n=pk([0,1,1,2]);for(let i=0;i<n;i++)o[pk(fx)]=true;return o};
  s.tr=pk([0,0,1,2,3,4,5,6]);s.auto=pk(['drift','beat','beat']);s.liq=pk([0,0,rr(10,35),rr(30,70)]);s.fb=pk([0,rr(15,45),rr(40,70)]);s.vhs=rr(40,90);s.stat=pk([0,0,rr(5,20),rr(15,35)]);s.melt=Math.random()<.4?1:0;
  s.ea=bus();s.eb=bus();s.ca=pk(PAL);s.cb=pk(PAL.filter(x=>x!==s.ca));s.tm=pk(['start','start','all']);s.lt=1;s.lts=pk(['date','date','run']);s.ls=pk(['sub','osd','big']);
  if(V.src.b&&V.src.b.pat==='snow'&&COVER&&Math.random()<.5)setPat('b','art');
  V.goal=s.t>.5?1:0;syncUI();V.ovk='';save();msg('Shuffled. Hit it again for another look.',1)}
function syncUI(){const R=V.root,s=V.s;R.querySelectorAll('[data-set]').forEach(b=>b.setAttribute('aria-checked',String(s[b.dataset.set])===b.dataset.v));
  R.querySelectorAll('[data-fx]').forEach(b=>b.setAttribute('aria-pressed',!!s['e'+b.dataset.fx][b.dataset.v]));
  R.querySelectorAll('[data-r]').forEach(i=>{i.value=s[i.dataset.r];const o=i.previousElementSibling&&i.previousElementSibling.querySelector('output');if(o)o.textContent=s[i.dataset.r]});
  R.querySelectorAll('[data-b]').forEach(i=>i.checked=!!s[i.dataset.b]);R.querySelectorAll('[data-c]').forEach(i=>i.value=s[i.dataset.c]);q('#vzT').value=Math.round(s.t*1000);if(typeof rfills==='function')rfills(R)}

/* ---------- the picture ---------- */
function frame(ts){if(!V)return;V.raf=requestAnimationFrame(frame);if(ts-V.last<30)return;const dt=Math.min(.1,(ts-V.last)/1000);V.last=ts;
  if(P.id!==V.id){if(!V.back){V.back=1;if(V.rec)recStop(true);load(V.id,false,V.a).then(()=>{if(V){V.back=0;clip()}})}}
  /* while recording, time comes off the audio clock, so a slow device can't run past the end of the clip */
  const el=V.rec&&V.rec.t0!=null?Math.max(0,P.ctx.currentTime-V.rec.t0):0,s=V.s,on=P.playing&&P.id===V.id,t=V.rec?Math.min(V.b,V.a+el*tRate()):P.id===V.id&&P.buf?pos():V.a;
  if(V.sy&&on){if(t<V.pt-1&&!V.sk)return syEnd();V.sk=0}V.pt=t;if(V.rec)V.rec.n++;
  let lv=0;if(on&&P.an){P.an.getFloatTimeDomainData(V.buf);let e=0;for(let i=0;i<V.buf.length;i++)e+=V.buf[i]*V.buf[i];lv=Math.sqrt(e/V.buf.length)}V.avg=V.avg*.94+lv*.06;
  if(s.auto==='drift')s.t=.5-.5*Math.cos(V.T*.35);else if(s.auto==='beat'){if(on&&lv>V.avg*1.22&&lv>.015&&ts-V.hit>420){V.hit=ts;V.goal=V.goal?0:1}s.t+=(V.goal-s.t)*Math.min(1,dt*16)}
  if(s.auto!=='off'&&!V.held){const b=q('#vzT');b.value=Math.round(s.t*1000)}
  V.T+=dt;const G=V.G,gl=G.gl,W=V.cv.width,H=V.cv.height,asp=H/W;feed('a',G.tA,ts);feed('b',G.tB,ts);ovDraw(t);if(V.ovdirty){G.up(G.tO,V.ov,true);V.ovdirty=0}
  const cov=o=>{const r=(o.w/o.h)/(W/H);return r>1?[1/r,1]:[1,r]},e1=e=>[+!!e.neg,+!!e.color,+!!e.multi],e2=e=>[+!!e.mirror,+!!e.mosaic,+!!e.paint],bind=(i,x)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,x)};
  const prev=G.f[G.i],cur=G.f[G.i=1-G.i],u=G.p1.u;gl.viewport(0,0,W,H);gl.useProgram(G.p1.p);gl.bindFramebuffer(gl.FRAMEBUFFER,cur.b);bind(0,G.tA);bind(1,G.tB);bind(2,prev.t);gl.uniform1i(u.A,0);gl.uniform1i(u.B,1);gl.uniform1i(u.F,2);
  gl.uniform2fv(u.ca,cov(V.src.a));gl.uniform2fv(u.cb,cov(V.src.b));gl.uniform3fv(u.ea1,e1(s.ea));gl.uniform3fv(u.ea2,e2(s.ea));gl.uniform3fv(u.eb1,e1(s.eb));gl.uniform3fv(u.eb2,e2(s.eb));gl.uniform3fv(u.ta,hex(s.ca));gl.uniform3fv(u.tb,hex(s.cb));
  const melt=s.melt?clamp((t-V.a)/Math.max(1,V.b-V.a),0,1):1;gl.uniform1f(u.t,s.t);gl.uniform1f(u.mode,s.tr);gl.uniform1f(u.liq,s.liq/100*melt);gl.uniform1f(u.fb,s.fb/100);gl.uniform1f(u.T,V.T);gl.uniform1f(u.asp,asp);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const w=G.p2.u;gl.useProgram(G.p2.p);gl.bindFramebuffer(gl.FRAMEBUFFER,null);bind(0,cur.t);bind(1,G.tO);gl.uniform1i(w.S,0);gl.uniform1i(w.O,1);gl.uniform1f(w.vhs,s.vhs/100);gl.uniform1f(w.st,s.stat/100);gl.uniform1f(w.T,V.T%600);gl.uniform1f(w.asp,asp);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.activeTexture(gl.TEXTURE0);
  const c=mmss(Math.max(0,t-(V.sy?0:V.a)))+' / '+mmss(V.sy?P.buf?P.buf.duration:0:V.b-V.a);if(c!==V.clk){V.clk=c;q('#vzClk').textContent=c}
  if(on!==V.on){V.on=on;const b=q('#vzPlay');b.innerHTML=on?IC.pause:IC.play;b.setAttribute('aria-label',on?'Pause':'Play')}
  if(V.rec){const f=clamp((t-V.a)/(V.b-V.a),0,1);q('#vzBar i').style.width=f*100+'%'}}

/* ---------- clip, format ---------- */
function clip(jump){const d=P.buf&&P.id===V.id?P.buf.duration:(curVer(sng())||{}).dur||60,s=V.s;s.a=clamp(s.a,0,Math.max(0,d-3));V.a=s.a;V.b=Math.min(d-.06,s.a+s.len);const r=q('#vzA');r.max=Math.max(0,Math.floor(d-3));r.value=s.a;q('#vzAt').textContent=mmss(V.a)+' to '+mmss(V.b);
  if(P.id===V.id&&P.buf&&!V.sy){P.loopA=V.a;P.loopB=V.b;const p=pos();if(jump||p<V.a||p>V.b){P.playing?startSrc(V.a):P.pos=V.a}else if(P.playing)startSrc(p)}}
function shape(full){const F=FMT[V.s.fmt],k=full?(V.small?2/3:1):.5;V.G.size(F.w*k,F.h*k);V.ovk='';const b=q('.vzscr');b.style.setProperty('--ar',F.w/F.h);b.dataset.f=V.s.fmt;const g=q('.vzsafe');g.hidden=!F.bot||!!V.rec;g.style.setProperty('--t',F.top*100+'%');g.style.setProperty('--b',F.bot*100+'%')}
let svT=0;const save=()=>{clearTimeout(svT);const v=V;svT=setTimeout(()=>saveNow(v),700)};
function saveNow(v){const s=ownS(v.id);if(!s)return;const o={...v.s};o.t=Math.round(o.t*100)/100;s.viz={set:o,ly:v.ly};saveSong(v.id,0)}
const msg=(t,ok)=>{const m=q('#vzMsg');m.textContent=t||'';m.className=ok?'ok':''};

/* ---------- record: plays the clip once and films the mixer while you work it ---------- */
const MIME=['video/mp4;codecs=avc1.640028,mp4a.40.2','video/mp4;codecs=avc1.4D0028,mp4a.40.2','video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];
function recStart(){if(V.rec||V.sy)return;if(!P.buf||P.id!==V.id){msg('The song is still loading. Give it a second.');return}
  if(!window.MediaRecorder||!V.cv.captureStream){msg('This browser can’t save video. Chrome or Safari can.');return}
  const type=MIME.find(m=>MediaRecorder.isTypeSupported(m));if(!type){msg('This browser can’t save video. Chrome or Safari can.');return}
  ensureCtx();if(P.ctx.state==='suspended')P.ctx.resume();result(null);if(P.playing)toggle();P.loopA=V.a;P.loopB=V.b;P.pos=V.a;
  const R=V.rec={type,ch:[],n:0,t0:null,g:P.ctx.createGain(),d:P.ctx.createMediaStreamDestination()};shape(true);V.G.f.forEach(f=>{const gl=V.G.gl;gl.bindFramebuffer(gl.FRAMEBUFFER,f.b);gl.clear(gl.COLOR_BUFFER_BIT)});
  P.ch.out.connect(R.g);R.g.connect(R.d);const st=V.cv.captureStream(30);R.st=new MediaStream([...st.getVideoTracks(),...R.d.stream.getAudioTracks()]);
  try{R.m=new MediaRecorder(R.st,{mimeType:type,videoBitsPerSecond:12e6,audioBitsPerSecond:256e3})}catch(e){recDone(R);msg('Couldn’t start the recording: '+e.message);return}
  R.m.ondataavailable=e=>{if(e.data&&e.data.size)R.ch.push(e.data)};R.m.onerror=()=>{R.bad=1;recStop(true)};
  R.m.onstop=()=>{const c=R.cancel,mt=R.m.mimeType||type,ig=/avc|h264/i.test(mt)||/mp4/.test(mt)&&!/vp0?[89]|av0?1|opus/i.test(mt)&&/^((?!chrome|android|crios).)*safari/i.test(navigator.userAgent),B=new Blob(R.ch,{type:type.split(';')[0]});recDone(R);if(!V)return;if(c){msg(R.why||'Recording stopped. Nothing was saved.');return}if(B.size<2000){msg('The recording came out empty. Try again, and keep this tab in front.');return}result(B,ig);if(R.fps<17){const w=V.small;V.small=1;msg('This device had trouble keeping up, so it may look choppy ('+Math.round(R.fps)+' frames a second).'+(w?' A computer will do better.':' The next one records at 720p to run smoother.'))}};
  V.goal=0;V.avg=0;for(const c of 'ab'){const o=V.src[c];if(o.kind==='video'&&!V.s['e'+c].still)try{o.el.currentTime=0;o.el.play().catch(()=>{})}catch(e){}}
  R.m.start(500);startSrc(V.a);R.t0=P.t0;const n=P.t0,len=(V.b-V.a)/tRate();R.g.gain.setValueAtTime(1,n+Math.max(.1,len-.35));R.g.gain.linearRampToValueAtTime(0,n+len);R.len=len;const end=()=>{if(!V||V.rec!==R||R.done)return;const left=len-(P.ctx.currentTime-R.t0);if(left>.01)R.tm=setTimeout(end,left*1000);else recStop()};end();
  V.root.classList.add('rec');const b=q('#vzRec');b.textContent='Stop and throw away';msg('Recording. Work the mixer, everything you do goes in the video.',1)}
function recStop(cancel){const R=V.rec;if(!R||R.done)return;R.done=1;clearTimeout(R.tm);R.fps=R.n/R.len;R.cancel=!!cancel;if(P.playing&&P.id===V.id)toggle();if(R.m&&R.m.state!=='inactive')setTimeout(()=>{try{R.m.stop()}catch(e){recDone(R)}},cancel?0:120);else recDone(R)}
function recDone(R){try{P.ch.out.disconnect(R.g)}catch(e){}if(R.st)R.st.getVideoTracks().forEach(t=>t.stop());if(!V||V.rec!==R)return;V.rec=null;V.root.classList.remove('rec');q('#vzRec').textContent='Record';shape();clip(true)}
function result(B,ig){const r=q('#vzOut');if(V.out)URL.revokeObjectURL(V.out.url);V.out=null;if(!B){r.hidden=true;r.innerHTML='';return}
  const mp4=/mp4/.test(B.type),name=(sng().title.replace(/[^\p{L}\p{N} _-]+/gu,'').trim()||'song')+' '+FMT[V.s.fmt].n.toLowerCase()+(mp4?'.mp4':'.webm'),file=new File([B],name,{type:B.type}),sh=navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia('(pointer:coarse)').matches;V.out={file,url:URL.createObjectURL(B)};msg('');
  r.innerHTML='<video controls playsinline src="'+V.out.url+'"></video><div><b>'+esc(name)+'</b><small>'+(B.size/1e6).toFixed(1)+' MB'+(ig?'':'. This browser can’t save the kind of video Instagram takes, so it may not upload. Try Chrome or Safari on a Mac, PC or phone.')+'</small><div class="vzrow">'+(sh?'<button type="button" class="vzb go" data-z="share">Save or share</button>':'')+'<a class="vzb'+(sh?'':' go')+'" href="'+V.out.url+'" download="'+esc(name)+'">Download</a><button type="button" class="vzb" data-z="again">Close</button></div></div>';r.hidden=false;r.scrollIntoView({block:'nearest'})}

/* ---------- tap in the lyrics ---------- */
function syOpen(){if(V.rec)return;lyBuild();if(!V.ly.length){q('#vzLyT').hidden=false;q('#vzLyT textarea').focus();return}if(!P.buf||P.id!==V.id){msg('The song is still loading. Give it a second.');return}V.sy={i:0,go:false};if(P.playing)toggle();P.loopA=0;P.loopB=P.buf.duration-.05;P.pos=0;V.pt=0;V.sk=1;V.root.classList.add('sync');syDraw();q('#syTap').focus()}
function syDraw(){const y=V.sy,L=V.ly;q('#vzSync').innerHTML='<div class="vzrow"><h3>Tap in the lyrics</h3><button type="button" class="vzb" data-z="syx">Done</button></div><p class="vzp">'+(y.go?'Tap the second each line starts.':'Hit start, then tap the second each line starts. Pick a line below to begin somewhere else.')+'</p>'+
   '<div class="synow"><small>'+(y.i<L.length?'Next line':'That’s all of them')+'</small><b>'+(L[y.i]?esc(L[y.i].x||'(nothing on screen)'):'Hit Done, or pick a line to fix it.')+'</b></div>'+
   '<button type="button" class="vztap" id="syTap" data-z="tap"'+(y.i<L.length?'':' disabled')+'>'+(y.go?'Tap':'Start')+'</button><div class="vzrow"><button type="button" class="vzb" data-z="syback"'+(y.i?'':' disabled')+'>Back a line</button><button type="button" class="vzb" data-z="syclr"'+(y.go?'':' disabled')+'>Clear the screen here</button></div>'+
   '<ol class="syl">'+L.map((l,i)=>'<li'+(i===y.i?' class="on"':'')+'><button type="button" data-z="syi" data-i="'+i+'">'+(l.x?esc(l.x):'<i>(nothing on screen)</i>')+'</button><span>'+(l.t==null?'--':'<button type="button" data-z="syn" data-i="'+i+'" data-d="-.1" aria-label="Earlier">−</button>'+mmss(l.t)+'.'+Math.floor(l.t*10%10)+'<button type="button" data-z="syn" data-i="'+i+'" data-d=".1" aria-label="Later">+</button>')+'</span></li>').join('')+'</ol>';const o=q('.syl .on');if(o)o.parentNode.scrollTop=Math.max(0,o.offsetTop-o.parentNode.offsetTop-60)}
/* a tap always lands a hair late, so it's pulled back by a tenth of a second */
function syTap(clr){const y=V.sy;if(!P.buf){return}if(!y.go){y.go=true;if(!P.playing){V.sk=1;startSrc(P.pos)}syDraw();q('#syTap').focus();return}const t=Math.max(0,Math.round((pos()-.1*tRate())*100)/100);if(clr)V.ly.splice(y.i,0,{x:'',t});else if(V.ly[y.i])V.ly[y.i].t=t;else return;y.i++;save();syDraw();const b=q('#syTap');if(!b.disabled)b.focus()}
function syEnd(){if(!V.sy)return;V.sy=null;V.root.classList.remove('sync');if(P.playing)toggle();clip(true);V.ovk='';/* keep the newest taps before the list is read back */clearTimeout(svT);saveNow(V);lyUI();q('[data-z=sync]').focus()}

/* ---------- controls ---------- */
const seg=(k,L,v,lab)=>'<div class="vzseg" role="radiogroup" aria-label="'+lab+'">'+L.map(([x,n])=>'<button type="button" role="radio" data-set="'+k+'" data-v="'+x+'" aria-checked="'+(String(v)===String(x))+'">'+n+'</button>').join('')+'</div>';
const sl=(k,n)=>'<label class="vzk"><span>'+n+'<output>'+V.s[k]+'</output></span><input type="range" min="0" max="100" value="'+V.s[k]+'" data-r="'+k+'"></label>';
const bus=c=>'<section class="vzbus" aria-label="Channel '+c.toUpperCase()+'"><header><b>'+c.toUpperCase()+'</b><span class="vzn" id="vzN'+c+'"></span></header><div class="vzrow"><label class="vzb go">Pick a video<input type="file" accept="video/*,image/*" data-f="'+c+'"></label><select data-p="'+c+'" aria-label="Built-in picture for '+c.toUpperCase()+'"><option value="">Built-in...</option>'+(COVER?'<option value="art">Album art</option>':'')+'<option value="bars">Color bars</option><option value="snow">Static</option></select></div><div class="vzfx">'+
  FX.map(f=>'<button type="button" data-fx="'+c+'" data-v="'+f+'" aria-pressed="'+!!V.s['e'+c][f]+'">'+FXN[f]+'</button>').join('')+'</div><label class="vztint"><input type="color" data-c="c'+c+'" value="'+V.s['c'+c]+'">Colorize color</label></section>';
function srcUI(c){const n=q('#vzN'+c),o=V.src[c];if(n)n.textContent=o?o.name:'';const p=q('[data-p='+c+']');if(p)p.value=o&&o.pat||''}
function lyUI(){lyBuild();const n=V.ly.filter(l=>l.x).length,d=V.ly.filter(l=>l.x&&l.t!=null).length;q('#vzLyS').textContent=!n?'No lyrics on this song yet.':d?d+' of '+n+' lines timed.':n+' lines, not timed yet.';q('[data-z=sync]').textContent=!n?'Paste lyrics':d?'Fix the timing':'Tap in the timing'}
function build(){const s=V.s;V.root.innerHTML='<header class="vzh"><h2>Visualizer</h2><span>'+esc(sng().title)+'</span><button type="button" class="vzb" data-z="x">'+(APP?'Change song':'Close')+'</button></header><div class="vzm"><div class="vzl"><div class="vzscr"><canvas id="vzCv" aria-label="Preview"></canvas><div class="vzsafe" aria-hidden="true"><i></i><i></i></div></div>'+
   '<div id="vzBar"><i></i></div><div class="vzrow vztr"><button type="button" class="vzb rnd" id="vzPlay" data-z="play" aria-label="Play">'+IC.play+'</button><span id="vzClk">0:00</span><button type="button" class="vzb red" id="vzRec" data-z="rec">Record</button></div><p id="vzMsg" role="status"></p></div>'+
   '<div class="vzp0"><div id="vzOut" hidden></div><div id="vzSync"></div><div class="vzc">'+
   '<section><div class="vzrow">'+seg('fmt',Object.entries(FMT).map(([k,f])=>[k,f.n]),s.fmt,'Shape')+seg('len',[[15,'15s'],[30,'30s'],[60,'60s'],[90,'90s']],s.len,'Length')+'</div><label class="vzk"><span>Clip starts at<output id="vzAt"></output></span><input type="range" id="vzA" min="0" step="1" value="'+s.a+'"></label></section>'+
   '<div class="vzdeck"><div class="vzbs">'+bus('a')+bus('b')+'</div><div class="vzwipe" role="radiogroup" aria-label="How A turns into B">'+TR.map((n,i)=>'<button type="button" role="radio" data-set="tr" data-v="'+i+'" aria-checked="'+(+s.tr===i)+'">'+n+'</button>').join('')+'</div>'+
   '<div class="vztb"><button type="button" data-z="cuta" aria-label="Cut to A">A</button><input type="range" id="vzT" min="0" max="1000" value="'+Math.round(s.t*1000)+'" aria-label="T-bar, A to B"><button type="button" data-z="cutb" aria-label="Cut to B">B</button></div><div class="vzrow"><span class="vzlab">T-bar moves</span>'+seg('auto',[['off','By hand'],['drift','Slow drift'],['beat','With the song']],s.auto,'T-bar moves')+'</div>'+
   '<div class="vzks">'+sl('liq','Liquify')+sl('fb','Trails')+sl('vhs','VHS')+sl('stat','Static')+'</div><label class="vzck"><input type="checkbox" data-b="melt"'+(s.melt?' checked':'')+'> Start clean and melt slowly over the clip</label></div>'+
   '<section class="vzti"><div class="vzrow" style="justify-content:space-between"><h3>Titles</h3><button type="button" class="vzb go" data-z="shuf"><span aria-hidden="true">⚄</span>&nbsp;Shuffle the look</button></div><p class="vzp" style="margin-top:-4px">Shuffle rolls the effects, the wipe and the titles for you. Keep hitting it till you like one.</p>'+
   '<h4>Stuttered title</h4><div class="vzrow">'+seg('tm',[['off','Off'],['start','First 4 seconds'],['all','Whole clip']],s.tm,'Title')+'</div><input type="text" class="vzin" data-t="tt" maxlength="60" placeholder="'+esc(sng().title)+'" value="'+esc(s.tt)+'" aria-label="Title text">'+
   '<h4>Lower third</h4><label class="vzck"><input type="checkbox" data-b="lt"'+(s.lt?' checked':'')+'> Show a date and the title in the corner</label><div class="vzrow">'+seg('lts',[['date','Date'],['run','Tape counter'],['off','No time']],s.lts,'Time stamp')+'</div>'+
   '<input type="text" class="vzin" data-t="ltt" maxlength="60" placeholder="Title: '+esc(sng().title)+'" value="'+esc(s.ltt)+'" aria-label="Lower third title"><input type="text" class="vzin" data-t="ltx" maxlength="40" placeholder="Or type your own stamp, like JUN. 3 1996" value="'+esc(s.ltx)+'" aria-label="Your own time stamp">'+
   '<label class="vzb" style="justify-self:start">Use my own font for the title<input type="file" accept=".ttf,.otf,.woff,.woff2,font/*" data-font="1"></label></section>'+
   '<section><h3>Lyrics</h3><div class="vzrow"><label class="vzck"><input type="checkbox" data-b="ly"'+(s.ly?' checked':'')+'> Show them</label><span class="vzlab" id="vzLyS"></span><button type="button" class="vzb" data-z="sync"></button></div><div id="vzLyT" hidden><textarea class="vzin" rows="6" placeholder="Paste the lyrics, one line at a time" aria-label="Lyrics"></textarea><button type="button" class="vzb go" data-z="lysave">Save lyrics</button></div>'+
   '<div class="vzrow">'+seg('ls',[['sub','Subtitle'],['osd','VCR'],['big','Big']],s.ls,'Lyric style')+seg('lp',[['top','Top'],['mid','Middle'],['low','Bottom']],s.lp,'Lyric position')+'</div><div class="vzrow"><label class="vzk" style="flex:1"><span>Size<output>'+s.lz+'</output></span><input type="range" min="0" max="100" value="'+s.lz+'" data-r="lz"></label><label class="vztint"><input type="color" data-c="lc" value="'+s.lc+'">Text color</label></div></section>'+
   '<p class="vzp">'+(APP?'Your song and videos stay on this device. Settings and lyric timing are kept in this browser, so you’ll pick the videos again next time.':'Your videos stay on this device. Only the settings and lyric timing are saved, so you’ll pick the videos again next time.')+'</p></div></div></div>'}
function on(){const R=V.root;
  R.addEventListener('keydown',e=>{if(e.key==='Escape'){if(V.rec)recStop(true);else if(V.sy)syEnd();else if(!APP)close()}
    else if(e.key==='Tab'){const F=[...R.querySelectorAll('button,input,select,textarea,a[href]')].filter(x=>!x.disabled&&x.offsetParent),a=document.activeElement;if(e.shiftKey&&a===F[0]){e.preventDefault();F[F.length-1].focus()}else if(!e.shiftKey&&a===F[F.length-1]){e.preventDefault();F[0].focus()}}
    else if(V.sy&&e.key===' '&&a_(e)){e.preventDefault();if(!e.repeat)syTap()}e.stopPropagation()});
  const a_=e=>!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&e.target.dataset.z!=='tap';
  R.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,s=V.s;
    if(d.set){s[d.set]=/^(tr|len)$/.test(d.set)?+d.v:d.v;b.parentNode.querySelectorAll('[role=radio]').forEach(x=>x.setAttribute('aria-checked',x===b));V.ovk='';if(d.set==='fmt')shape();if(d.set==='len')clip();if(d.set==='auto')V.goal=s.t>.5?1:0;save();return}
    if(d.fx){const E=s['e'+d.fx];E[d.v]=!E[d.v];if(!E[d.v])delete E[d.v];b.setAttribute('aria-pressed',!!E[d.v]);save();return}
    const cut=v=>{s.t=v;V.goal=v;if(s.auto!=='off'){const o=R.querySelector('[data-set=auto][data-v=off]');o.click()}q('#vzT').value=v*1000;save()};
    ({shuf:shuffle,x:close,play:()=>{if(V.sy)return;if(P.id!==V.id||!P.buf)return;if(!P.playing){P.loopA=V.a;P.loopB=V.b}toggle()},rec:()=>V.rec?recStop(true):recStart(),cuta:()=>cut(0),cutb:()=>cut(1),again:()=>result(null),share:()=>navigator.share({files:[V.out.file]}).catch(()=>{}),
      sync:syOpen,syx:syEnd,tap:()=>syTap(),syclr:()=>syTap(true),syback:()=>{const y=V.sy;y.i--;const l=V.ly[y.i];if(l){if(!l.x)V.ly.splice(y.i,1);else l.t=null}save();syDraw()},
      syi:()=>{const y=V.sy,i=+d.i;y.i=i;const l=V.ly[i],p=V.ly.slice(0,i).reverse().find(x=>x.t!=null),at=l.t!=null?Math.max(0,l.t-3):p?p.t:null;if(at!=null){V.sk=1;seekTo(at)}syDraw()},syn:()=>{const l=V.ly[+d.i];l.t=Math.max(0,Math.round((l.t+ +d.d)*100)/100);save();syDraw()},
      lysave:()=>{const x=q('#vzLyT textarea').value.trim();if(!x)return;const so=sng();so.notes=so.notes||{};const r=chordPaste(x);setWords(so,r.text);if(r.ch.length)so.chd=r.ch;saveSong(V.id,0);q('#vzLyT').hidden=true;lyUI();syOpen()}}[d.z]||(()=>{}))()});
  R.addEventListener('input',e=>{const t=e.target,d=t.dataset,s=V.s;if(t.id==='vzT'){s.t=t.value/1000;V.goal=s.t>.5?1:0;if(s.auto!=='off'){s.auto='off';R.querySelectorAll('[data-set=auto]').forEach(x=>x.setAttribute('aria-checked',x.dataset.v==='off'))}save()}
    else if(t.id==='vzA'){s.a=+t.value;clearTimeout(V.ct);q('#vzAt').textContent=mmss(s.a);V.ct=setTimeout(()=>{if(V)clip(true)},120);save()}
    else if(d.r){s[d.r]=+t.value;t.previousElementSibling.querySelector('output').textContent=t.value;save()}else if(d.c){s[d.c]=t.value;V.ovk='';save()}else if(d.t){s[d.t]=t.value;V.ovk='';save()}});
  R.addEventListener('change',e=>{const t=e.target,d=t.dataset;if(d.font){ltFontPick(t.files[0]);t.value='';return}if(d.f){setFile(d.f,t.files[0]);t.value=''}else if(d.p){if(t.value)setPat(d.p,t.value);save()}else if(d.b){V.s[d.b]=t.checked?1:0;V.ovk='';save()}});
  R.addEventListener('dragover',e=>{e.preventDefault();e.stopPropagation()});R.addEventListener('dragenter',e=>e.stopPropagation());
  R.addEventListener('drop',e=>{e.preventDefault();e.stopPropagation();const F=[...e.dataTransfer.files],b=e.target.closest('.vzbus');if(!F.length)return;if(b)setFile(b.getAttribute('aria-label').slice(-1).toLowerCase(),F[0]);else{setFile('a',F[0]);if(F[1])setFile('b',F[1])}})}
function hide(){if(V&&V.rec&&document.hidden){V.rec.why='Recording stopped because this tab went to the background. Keep it in front and try again.';recStop(true)}}
function close(){if(!V)return;if(V.rec)recStop(true);clearTimeout(svT);saveNow(V);const v=V;cancelAnimationFrame(v.raf);if(P.playing&&P.id===v.id)toggle();P.loopA=P.loopB=null;dropSrc('a');dropSrc('b');if(v.out)URL.revokeObjectURL(v.out.url);document.removeEventListener('visibilitychange',hide);const x=v.G.gl.getExtension('WEBGL_lose_context');V=null;v.root.remove();if(x)x.loseContext();document.body.classList.remove('vzon');drawPlayer();if(v.from&&v.from.isConnected)v.from.focus();if(APP)APP.closed()}
window.vizOpen=function(id,from){const s=ownS(id);if(V||!s||!curVer(s))return;const root=document.createElement('div');root.id='viz';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Visualizer');
  const o=(s.viz&&s.viz.set)||{};V={id,root,from,s:{...DEF,...o,ea:{...(o.ea||{})},eb:{...(o.eb||{})}},src:{a:null,b:null},ly:[],T:0,last:0,pt:0,sk:0,small:0,avg:0,hit:0,goal:0,buf:new Float32Array(1024),ov:document.createElement('canvas'),tc:document.createElement('canvas'),a:0,b:15,clk:'',on:null};
  if(!document.getElementById('vzCss')){const c=document.createElement('style');c.id='vzCss';c.textContent=CSS_;document.head.appendChild(c)}
  build();document.body.appendChild(root);V.cv=q('#vzCv');try{V.G=glInit(V.cv)}catch(e){V.G=null;console.error(e)}if(!V.G){root.remove();V=null;toast('This browser can’t run the visualizer');return}
  document.body.classList.add('vzon');on();ltFonts();setPat('a',V.s.sa||(COVER?'art':'bars'));setPat('b',V.s.sb||'snow');lyUI();shape();document.addEventListener('visibilitychange',hide);q('[data-z=x]').focus();V.raf=requestAnimationFrame(frame);
  const go=()=>{if(V&&V.id===id){if(P.id===id&&P.playing)toggle();clip(true)}};if(P.id===id&&P.buf)go();else{clip();load(id,false,V.s.a).then(go)}};
const CSS_='body.vzon{overflow:hidden}#viz input[type=range]:not(#vzT){--tx:#efe8d6;--line2:#57534b}#viz #vzT::-webkit-slider-runnable-track{height:44px;background:none}#viz #vzT::-webkit-slider-thumb{margin:0}#viz #vzT::-moz-range-track,#viz #vzT::-moz-range-progress{background:none}#viz{position:fixed;inset:0;z-index:300;background:#191817;color:#efe9dc;display:flex;flex-direction:column;font:14px/1.4 var(--ui)}#viz *{box-sizing:border-box}#viz [hidden]{display:none!important}#viz h2,#viz h3{margin:0;color:inherit;text-transform:none;letter-spacing:0}#viz h2{font-size:16px}#viz h3{font-size:14px;font-weight:600}'+
'.vzsrc{position:absolute;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none}.vzh{display:flex;align-items:center;gap:12px;padding:calc(10px + var(--sat,0px)) 16px 10px;border-bottom:1px solid #35322e}.vzh span{flex:1;min-width:0;color:#a9a294;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
'.vzm{flex:1;min-height:0;display:grid;grid-template-columns:minmax(260px,1fr) minmax(420px,560px)}.vzl{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px;min-height:0;min-width:0}.vzscr{position:relative;flex:1;min-height:0;width:100%;display:grid;place-items:center;container-type:size}.vzscr canvas{display:block;width:min(100cqw,calc(100cqh*var(--ar)));aspect-ratio:var(--ar);background:#000;border-radius:6px;grid-area:1/1}'+
'.vzsafe{grid-area:1/1;position:relative;width:min(100cqw,calc(100cqh*var(--ar)));aspect-ratio:var(--ar);pointer-events:none}.vzsafe i{position:absolute;left:0;right:0;border:0 dashed rgba(255,255,255,.4)}.vzsafe i:first-child{top:0;height:var(--t);border-bottom-width:1px}.vzsafe i:last-child{bottom:0;height:var(--b);border-top-width:1px}'+
'#vzBar{width:100%;max-width:420px;height:4px;border-radius:2px;background:#35322e;visibility:hidden}#vzBar i{display:block;height:100%;width:0;border-radius:2px;background:#e5392f}.rec #vzBar{visibility:visible}.vztr{justify-content:center}#vzClk{font-variant-numeric:tabular-nums;color:#c9c2b3;min-width:84px;text-align:center}#vzMsg{margin:0;min-height:20px;text-align:center;font-size:13px;color:#ff9d8f}#vzMsg.ok{color:#c9c2b3}'+
'.vzrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}#viz .vzb{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border-radius:8px;border:1px solid #4a4640;background:#2a2825;color:#efe9dc;font:600 13px var(--ui);cursor:pointer;text-decoration:none;position:relative;white-space:nowrap}#viz .vzb:hover{background:#37342f}#viz .vzb.go{background:#e7dfcc;color:#1c1a17;border-color:#e7dfcc}#viz .vzb.red{background:#d2342b;border-color:#d2342b;color:#fff;min-width:120px}#viz .vzb.rnd{width:40px;height:40px;padding:0;border-radius:50%}#viz .vzb svg{width:18px;height:18px}#viz .vzb input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;font-size:0;width:100%}#viz :focus-visible,#viz .vzb:focus-within{outline:2px solid #f2b84b;outline-offset:2px}#viz button:disabled{opacity:.4;cursor:default}'+
'.vzti h4{margin:6px 0 0;font-size:13px;font-weight:600;color:#c9c2b3}.vzti{display:grid;gap:10px}'+
'.vzp0{overflow-y:auto;padding:16px 16px 40px;border-left:1px solid #35322e;min-width:0}.vzc{display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}.vzc>section{display:grid;gap:10px}.vzp{margin:0;color:#a9a294;font-size:13px}.vzlab{color:#a9a294;font-size:13px}'+
'.vzseg{display:inline-flex;border:1px solid #4a4640;border-radius:8px;overflow:hidden}.vzseg button{height:34px;padding:0 12px;border:0;border-right:1px solid #4a4640;background:#2a2825;color:#c9c2b3;font:600 13px var(--ui);cursor:pointer}.vzseg button:last-child{border:0}.vzseg button[aria-checked=true]{background:#e7dfcc;color:#1c1a17}'+
/* the mixer itself: a cream-keyed box with red lamps */
'.vzdeck{background:#3a3733;border:1px solid #57524a;border-radius:10px;padding:14px;display:grid;gap:14px;box-shadow:inset 0 1px 0 #6a645a,0 10px 24px #0006}.vzbs{display:grid;grid-template-columns:1fr 1fr;gap:14px}.vzbus{display:grid;gap:8px;align-content:start;min-width:0}.vzbus header{display:flex;gap:8px;align-items:baseline}.vzbus header b{font-size:20px;line-height:1}.vzn{flex:1;min-width:0;font-size:12px;color:#c9c2b3;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#viz select{height:36px;flex:1;min-width:0;border-radius:8px;border:1px solid #4a4640;background:#2a2825;color:#efe9dc;font:13px var(--ui);padding:0 8px}'+
'.vzfx,.vzwipe{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.vzbus .vzfx{grid-template-columns:1fr 1fr}.vzfx button,.vzwipe button{position:relative;height:36px;padding:6px 4px 0;border:0;border-radius:4px;background:#d9d1be;color:#26231f;font:600 11px var(--ui);cursor:pointer;box-shadow:0 2px 0 #8f8774}.vzfx button:before,.vzwipe button:before{content:"";position:absolute;top:5px;left:50%;width:14px;height:3px;margin-left:-7px;border-radius:2px;background:#8c8472}.vzfx button:active,.vzwipe button:active,.vzfx button[aria-pressed=true],.vzwipe button[aria-checked=true]{transform:translateY(1px);box-shadow:0 1px 0 #8f8774}.vzfx button[aria-pressed=true]:before,.vzwipe button[aria-checked=true]:before{background:#f0291c;box-shadow:0 0 6px #ff4a3a}'+
'.vztint{display:inline-flex;gap:8px;align-items:center;font-size:12px;color:#c9c2b3;cursor:pointer}#viz input[type=color]{width:28px;height:28px;padding:0;border:1px solid #57524a;border-radius:6px;background:none;cursor:pointer}'+
'.vztb{display:grid;grid-template-columns:44px 1fr 44px;gap:12px;align-items:center;background:#22201d;border-radius:8px;padding:12px}.vztb button{height:44px;border:0;border-radius:4px;background:#d9d1be;color:#26231f;font:700 16px var(--ui);cursor:pointer;box-shadow:0 2px 0 #8f8774}#vzT{-webkit-appearance:none;appearance:none;width:100%;height:44px;background:linear-gradient(#000,#000) center/100% 6px no-repeat;margin:0;cursor:grab;touch-action:pan-y}#vzT::-webkit-slider-thumb{-webkit-appearance:none;width:34px;height:44px;border-radius:5px;border:0;background:linear-gradient(90deg,#8d8778,#efe8d6 30%,#efe8d6 70%,#8d8778);box-shadow:0 3px 8px #000a}#vzT::-moz-range-thumb{width:34px;height:44px;border-radius:5px;border:0;background:#e7dfcc}'+
'.vzks{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px}.vzk{display:grid;gap:4px;font-size:13px;min-width:0}.vzk span{display:flex;justify-content:space-between;gap:8px}.vzk output{color:#a9a294;font-variant-numeric:tabular-nums}.vzk input{width:100%;accent-color:#e7dfcc;height:24px;margin:0}.vzck{display:inline-flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}.vzck input{width:18px;height:18px;margin:0;accent-color:#e7dfcc}'+
'#viz .vzin{width:100%;border-radius:8px;border:1px solid #4a4640;background:#22201d;color:#efe9dc;font:14px/1.5 var(--ui);padding:8px 12px}#vzLyT{display:grid;gap:8px;justify-items:start}#vzOut{display:grid;grid-template-columns:120px 1fr;gap:14px;align-items:center;margin:0 0 20px;padding:12px;border:1px solid #57524a;border-radius:10px}#vzOut video{width:100%;max-height:220px;border-radius:6px;background:#000}#vzOut b,#vzOut small{display:block;overflow-wrap:anywhere}#vzOut small{color:#c9c2b3;margin:2px 0 10px}'+
'#vzSync{display:none}.sync #vzSync{display:grid;gap:12px}.sync .vzc,.sync #vzOut{display:none}#vzSync .vzrow:first-child{justify-content:space-between}.synow small{color:#a9a294}.synow b{display:block;font-size:22px;line-height:1.25;min-height:56px}.vztap{height:96px;border:0;border-radius:10px;background:#d2342b;color:#fff;font:700 22px var(--ui);cursor:pointer;touch-action:manipulation}.vztap:active{background:#a8241c}.syl{list-style:none;margin:0;padding:0;max-height:300px;overflow-y:auto;border-top:1px solid #35322e}.syl li{display:flex;gap:8px;align-items:center;border-bottom:1px solid #2b2926;font-size:13px}.syl li.on{background:#37342f}.syl button{background:none;border:0;color:inherit;font:inherit;cursor:pointer;padding:9px 8px;text-align:left}.syl li>button{flex:1;min-width:0}.syl span{white-space:nowrap;color:#c9c2b3;font-variant-numeric:tabular-nums}.syl i{color:#a9a294}.sync #vzRec,.sync #vzPlay{visibility:hidden}'+
'@media (max-width:820px){.vzm{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.vzl{padding:10px 12px 6px;gap:6px}.vzscr{flex:none;height:34vh}.vzp0{border-left:0;border-top:1px solid #35322e;padding:14px 12px calc(40px + var(--sab,0px))}.vzdeck{padding:12px 10px}.vzbs{gap:10px}.vzbus .vzrow{display:grid}.vzseg button{padding:0 10px}.sync .vzscr{height:18vh}#vzMsg:empty{display:none}}';
})();
