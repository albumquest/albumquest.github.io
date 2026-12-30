const PRM_DEF={hi:0,hif:10000,lof:100,midf:1000,mid:0,lo:0,pitch:0,lofi:0,vol:80,warble:0,hiss:0,limit:0,ceil:-1,lim:1,lrel:110,reverse:0,etime:118,erep:35,emix:0,rev:0,tape:'normal',tbyp:0,eqm:'knob',g0:0,g1:0,g2:0,g3:0,g4:0,g5:0,g6:0,g7:0,g8:0,g9:0};
const GEQ_F=[31,62,125,250,500,1000,2000,4000,8000,16000];
/* every song starts flat; ZERO THE CONSOLE puts it back to flat any time */
const STARTER={...PRM_DEF};
const TAPES={normal:{lab:'TYPE I',sub:'NORMAL',lp:1,hp:0,sat:1,satB:0,hiss:1,hissB:0,wob:0,tone:0},
  chrome:{lab:'TYPE II',sub:'CHROME',lp:1.3,hp:0,sat:.7,satB:0,hiss:.55,hissB:0,wob:0,tone:-1},
  metal:{lab:'TYPE IV',sub:'METAL',lp:1.5,hp:0,sat:.45,satB:0,hiss:.4,hissB:0,wob:0,tone:-.5},
  worn:{lab:'WORN',sub:'THRIFT STORE',lp:.55,hp:40,sat:1.4,satB:.25,hiss:1.6,hissB:.004,wob:.22,tone:2.5},
  micro:{lab:'MICRO',sub:'DICTAPHONE',lp:.3,hp:280,sat:1.7,satB:.45,hiss:2.2,hissB:.008,wob:.32,tone:5},
  reel:{lab:'REEL',sub:'TO REEL',lp:1.7,hp:0,sat:.85,satB:.06,hiss:.25,hissB:0,wob:.02,tone:-1.5,pay:1},
  vhs:{lab:'VHS',sub:'HOME MOVIE',lp:.42,hp:70,sat:1.25,satB:.18,hiss:1.4,hissB:.003,wob:.5,tone:3,pay:1}};
const TAPE_FLAT={lp:1,hp:0,sat:1,satB:0,hiss:0,hissB:0,wob:0,tone:0};
const PRM_SPEC={g0:{min:-18,max:18,step:.5,u:'dB',lab:'31'},g1:{min:-18,max:18,step:.5,u:'dB',lab:'62'},g2:{min:-18,max:18,step:.5,u:'dB',lab:'125'},g3:{min:-18,max:18,step:.5,u:'dB',lab:'250'},g4:{min:-18,max:18,step:.5,u:'dB',lab:'500'},g5:{min:-18,max:18,step:.5,u:'dB',lab:'1K'},g6:{min:-18,max:18,step:.5,u:'dB',lab:'2K'},g7:{min:-18,max:18,step:.5,u:'dB',lab:'4K'},g8:{min:-18,max:18,step:.5,u:'dB',lab:'8K'},g9:{min:-18,max:18,step:.5,u:'dB',lab:'16K'},hi:{min:-12,max:12,steps:[-12,-9,-6,-4,-2,0,2,4,6,9,12],u:'dB',lab:'HIGH',sub:'10k'},midf:{min:250,max:5000,log:1,u:'Hz',lab:'MID FREQ',sub:'250-5k'},mid:{min:-12,max:12,steps:[-12,-9,-6,-4,-2,0,2,4,6,9,12],u:'dB',lab:'MID',sub:''},lo:{min:-12,max:12,steps:[-12,-9,-6,-4,-2,0,2,4,6,9,12],u:'dB',lab:'LOW',sub:'100'},pitch:{min:-12,max:12,step:.5,u:'%',lab:'PITCH',sub:'\u00b112%'},warble:{min:0,max:100,step:1,u:'%',lab:'WARBLE'},hiss:{min:0,max:100,step:1,u:'%',lab:'HISS'},etime:{min:60,max:1000,log:1,u:'ms',lab:'TIME'},erep:{min:0,max:120,step:1,u:'%',lab:'REPEATS'},emix:{min:0,max:100,step:1,u:'%',lab:'ECHO'},rev:{min:0,max:100,step:1,u:'%',lab:'REVERB'},lofi:{min:0,max:100,step:1,u:'%',lab:'LO-FI'},limit:{min:0,max:12,step:.5,u:'dB',lab:'LIMIT'},ceil:{min:-6,max:0,step:.1,u:'dB',lab:'CEILING'},lrel:{min:30,max:400,step:5,u:'ms',lab:'RELEASE'},vol:{min:0,max:100,step:1,u:'',lab:'MASTER'}};
function makeIR(c,sec){const n=Math.round(c.sampleRate*sec),b=c.createBuffer(2,n,c.sampleRate);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);let lp=0;for(let i=0;i<n;i++){const t=i/n;lp=lp*.55+(Math.random()*2-1)*.45;d[i]=lp*Math.pow(1-t,2.6)*(i<c.sampleRate*.012?i/(c.sampleRate*.012):1)}}return b}
function satCurve(drive){const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*drive)/Math.tanh(drive)}return c}
function buildChain(c){
  const N={};const B=t=>{const f=c.createBiquadFilter();f.type=t;return f};
  N.hp=B('highpass');N.lp=B('lowpass');N.tone=B('peaking');N.tone.frequency.value=1400;N.tone.Q.value=.7;
  N.sat=c.createWaveShaper();N.sat.oversample='2x';N.dry=c.createGain();N.wet=c.createGain();N.sum=c.createGain();
  N.lo=B('lowshelf');N.lo.frequency.value=100;N.mid=B('peaking');N.mid.Q.value=.9;N.hi=B('highshelf');N.hi.frequency.value=10000;N.vol=c.createGain();
  N.hp.connect(N.lp);N.lp.connect(N.tone);N.crush=c.createWaveShaper();N.tone.connect(N.crush);N.crush.connect(N.dry);N.crush.connect(N.sat);N.sat.connect(N.wet);N.dry.connect(N.sum);N.wet.connect(N.sum);
  N.sum.connect(N.lo);N.lo.connect(N.mid);N.mid.connect(N.hi);
  N.geq=GEQ_F.map(f=>{const b=B('peaking');b.frequency.value=f;b.Q.value=1.4;b.gain.value=0;return b});N.hi.connect(N.geq[0]);N.geq.forEach((b,i)=>{if(i)N.geq[i-1].connect(b)});N.geq[9].connect(N.vol);
  /* echoplex-style tape echo: a wobbly delay with a dirty, darkening feedback loop */
  N.eSend=c.createGain();N.dl=c.createDelay(2);N.eHp=B('highpass');N.eHp.frequency.value=180;N.eLp=B('lowpass');N.eLp.frequency.value=3200;N.eSat=c.createWaveShaper();N.eSat.curve=satCurve(2.2);N.fb=c.createGain();N.eOut=c.createGain();
  N.hi.connect(N.eSend);N.eSend.connect(N.dl);N.dl.connect(N.eHp);N.eHp.connect(N.eLp);N.eLp.connect(N.eSat);N.eSat.connect(N.fb);N.fb.connect(N.dl);N.eSat.connect(N.eOut);N.eOut.connect(N.vol);
  N.dlw=c.createOscillator();N.dlw.frequency.value=.9;N.dlwG=c.createGain();N.dlw.connect(N.dlwG);N.dlwG.connect(N.dl.delayTime);N.dlw.start();
  N.drv=c.createGain();N.lim=c.createDynamicsCompressor();N.lim.threshold.value=-1.5;N.lim.knee.value=0;N.lim.ratio.value=20;N.lim.attack.value=.001;N.lim.release.value=.08;N.vol.connect(N.drv);N.drv.connect(N.lim);N.clip=c.createWaveShaper();N.out=c.createGain();N.clip.connect(N.out);N.clip.curve=(()=>{const n=2048,k=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1,a=Math.abs(x);/* a WaveShaper's curve always spans input -1..1 */k[i]=Math.sign(x)*(a<.96?a:.96+.035*Math.tanh((a-.96)/.035))}return k})();N.mk=c.createGain();N.lim.connect(N.mk);N.mk.connect(N.clip);
  /* reverb */
  N.rv=c.createConvolver();N.rv.buffer=makeIR(c,2.6);N.rvHp=B('highpass');N.rvHp.frequency.value=220;N.rOut=c.createGain();
  N.hi.connect(N.rvHp);N.eOut.connect(N.rvHp);N.rvHp.connect(N.rv);N.rv.connect(N.rOut);N.rOut.connect(N.vol);
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);let b=0;for(let i=0;i<d.length;i++){b=.97*b+.03*(Math.random()*2-1);d[i]=b*3+(Math.random()*2-1)*.25}
  N.hiss=c.createBufferSource();N.hiss.buffer=nb;N.hiss.loop=true;N.hissF=B('bandpass');N.hissF.frequency.value=6000;N.hissF.Q.value=.4;N.hissG=c.createGain();N.hissG.gain.value=0;
  N.hiss.connect(N.hissF);N.hissF.connect(N.hissG);N.hissG.connect(N.sum);N.hiss.start();
  N.wow=c.createOscillator();N.wow.frequency.value=.55;N.wowG=c.createGain();N.wow.connect(N.wowG);N.wow.start();
  N.flt=c.createOscillator();N.flt.frequency.value=6.5;N.fltG=c.createGain();N.flt.connect(N.fltG);N.flt.start();
  return N;
}
function applyPrm(N,c,on,instant,R){R=R||PRM;
  const a=R.lofi/100,t=c.currentTime,set=(p,v)=>instant?p.setValueAtTime(v,0):p.setTargetAtTime(v,t,.04),byp=!!R.tbyp;
  const T=byp?TAPE_FLAT:TAPES[R.tape]||TAPES.normal,w=Math.min(1.3,(byp?0:R.warble/100+T.wob)+a*.25),wet=Math.min(.95,a*.95*T.sat+T.satB);
  set(N.lp.frequency,Math.min(20000,20000*Math.pow(1300/20000,a)*T.lp));set(N.hp.frequency,20+a*300+T.hp);set(N.tone.gain,a*5+T.tone);
  N.sat.curve=satCurve(1+a*9*T.sat+T.satB*4);set(N.wet.gain,wet);set(N.dry.gain,1-wet*.7);
  const bits=a<.35?0:Math.round(16-(a-.35)/.65*11);if(N.crushBits!==bits){N.crushBits=bits;if(!bits)N.crush.curve=null;else{const L=Math.pow(2,bits-1),n=8192,cv=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;cv[i]=Math.round(x*L)/L}N.crush.curve=cv}}
  set(N.hissG.gain,on&&!byp?Math.pow(R.hiss/100,1.4)*.22*T.hiss+T.hissB*T.hiss:0);set(N.wowG.gain,a*.002+w*.007);set(N.fltG.gain,a*.001+w*.0028);
  if(instant)N.dl.delayTime.setValueAtTime(R.etime/1000,0);else N.dl.delayTime.setTargetAtTime(R.etime/1000,t,.25);
  set(N.dlwG.gain,.0006+w*.0025);set(N.fb.gain,(R.erep<=80?R.erep/100:.8+(R.erep-80)/100*1.8)*Math.tanh(2.2)/2.2);set(N.eSend.gain,R.emix>0?1:0);set(N.eOut.gain,R.emix/100*.9);set(N.rOut.gain,Math.pow(R.rev/100,1.5)*.7);
  const gq=R.eqm==='graphic';set(N.lo.gain,gq?0:R.lo);set(N.mid.gain,gq?0:R.mid);set(N.mid.frequency,R.midf);set(N.lo.frequency,+R.lof||100);set(N.hi.frequency,+R.hif||10000);set(N.hi.gain,gq?0:R.hi);if(N.geq)N.geq.forEach((b,i)=>set(b.gain,gq?(+R['g'+i]||0):0));
  set(N.vol.gain,Math.pow(R.vol/80,2)*(1-a*.15));set(N.drv.gain,Math.pow(10,(R.limit||0)/20));/* the browser's compressor adds makeup gain (about 0.57 dB per dB of threshold); N.mk takes it back out so peaks stay under the soft clipper */const lon=R.lim!==0||R.limit>0,thr=-1.5;N.lim.threshold.value=lon?thr:0;N.lim.ratio.value=lon?20:1;N.lim.knee.value=0;N.lim.attack.value=.001;N.mk.gain.value=lon?Math.pow(10,.57*thr/20):1;set(N.lim.release,.04+(R.lrel??110)/1000);set(N.out.gain,Math.pow(10,(R.ceil??-1)/20));
}function wav24(ab){
  const ch=ab.numberOfChannels,n=ab.length,sr=ab.sampleRate,bytes=n*ch*3,b=new ArrayBuffer(44+bytes),v=new DataView(b),W=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  W(0,'RIFF');v.setUint32(4,36+bytes,true);W(8,'WAVE');W(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,ch,true);v.setUint32(24,sr,true);v.setUint32(28,sr*ch*3,true);v.setUint16(32,ch*3,true);v.setUint16(34,24,true);W(36,'data');v.setUint32(40,bytes,true);
  const C=[...Array(ch)].map((_,c)=>ab.getChannelData(c));let o=44;
  for(let i=0;i<n;i++)for(let c=0;c<ch;c++){let x=Math.max(-1,Math.min(1,C[c][i]));let s=Math.round(x*8388607);v.setUint8(o,s&255);v.setUint8(o+1,(s>>8)&255);v.setUint8(o+2,(s>>16)&255);o+=3}
  return new Blob([b],{type:'audio/wav'});
}
const bounceName=s=>{const bits=[];if(PRM.lofi)bits.push('lofi '+PRM.lofi);if(PRM.pitch)bits.push('pitch '+(PRM.pitch>0?'+':'')+PRM.pitch);if(PRM.hi||PRM.mid||PRM.lo)bits.push('eq');if(PRM.tape!=='normal')bits.push(TAPES[PRM.tape].sub.toLowerCase());if(PRM.warble)bits.push('warble '+PRM.warble);if(PRM.hiss)bits.push('hiss '+PRM.hiss);if(PRM.limit)bits.push('limit +'+PRM.limit);if(PRM.reverse)bits.push('reversed');if(PRM.emix)bits.push('echo');if(PRM.rev)bits.push('verb');return (s.title.replace(/[^\w\s.-]/g,'')||'bounce')+(bits.length?' - '+bits.join(', '):' - porta')+'.wav'};
