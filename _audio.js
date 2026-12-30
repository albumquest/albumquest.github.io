/* --- WAV to PCM --- */
function parseWav(buf){
  const v=new DataView(buf),tag=(o)=>String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));
  if(buf.byteLength<44||!/RIFF|RF64/.test(tag(0))||tag(8)!=='WAVE')return null;
  let o=12,fmt=null,data=null;
  while(o+8<=buf.byteLength){const id=tag(o);let sz=v.getUint32(o+4,true);
    if(id==='fmt '){let f=v.getUint16(o+8,true);const ch=v.getUint16(o+10,true),sr=v.getUint32(o+12,true),bits=v.getUint16(o+22,true);if(f===0xFFFE&&sz>=26)f=v.getUint16(o+32,true);fmt={f,ch,sr,bits}}
    else if(id==='data'){if(sz===0xFFFFFFFF||o+8+sz>buf.byteLength)sz=buf.byteLength-o-8;data={o:o+8,sz}}
    o+=8+sz+(sz&1);if(fmt&&data)break}
  if(!fmt||!data)throw new Error('That WAV file looks broken');
  const{f,ch,sr,bits}=fmt,bps=bits>16?24:bits,B=bits/8,frames=Math.floor(data.sz/(B*ch)),pcm=new Int32Array(frames*ch);
  if(f===3&&bits===32){for(let i=0;i<frames*ch;i++){const x=Math.max(-1,Math.min(1,v.getFloat32(data.o+i*4,true)));pcm[i]=Math.round(x*8388607)}return{sr,ch,bps:24,pcm,frames,src:'32-bit float WAV'}}
  if(f===3&&bits===64){for(let i=0;i<frames*ch;i++){const x=Math.max(-1,Math.min(1,v.getFloat64(data.o+i*8,true)));pcm[i]=Math.round(x*8388607)}return{sr,ch,bps:24,pcm,frames,src:'64-bit float WAV'}}
  if(f!==1)throw new Error('That WAV uses a format this can’t read. Export it as 16 or 24-bit PCM');
  for(let i=0,p=data.o;i<frames*ch;i++,p+=B){
    if(bits===16)pcm[i]=v.getInt16(p,true);
    else if(bits===24){const x=v.getUint8(p)|(v.getUint8(p+1)<<8)|(v.getInt8(p+2)<<16);pcm[i]=x}
    else if(bits===32)pcm[i]=v.getInt32(p,true)>>8;
    else if(bits===8)pcm[i]=v.getUint8(p)-128;
    else throw new Error(bits+'-bit WAVs aren’t supported');
  }
  return{sr,ch,bps,pcm,frames,src:bits+'-bit WAV'};
}
async function anyToPcm(file){
  const buf=await file.arrayBuffer();
  const w=parseWav(buf);if(w)return w;
  const ctx=new (window.AudioContext||window.webkitAudioContext)();
  try{const ab=await ctx.decodeAudioData(buf.slice(0));const ch=Math.min(2,ab.numberOfChannels),n=ab.length,pcm=new Int32Array(n*ch);
    for(let c=0;c<ch;c++){const d=ab.getChannelData(c);for(let i=0;i<n;i++)pcm[i*ch+c]=Math.round(Math.max(-1,Math.min(1,d[i]))*32767)}
    return{sr:ab.sampleRate,ch,bps:16,pcm,frames:n,src:'converted from '+(file.name.split('.').pop()||'audio').toUpperCase()}}
  catch(e){throw new Error('Could not read that file. Use a WAV')}finally{ctx.close&&ctx.close()}
}
function to16(p){const o=new Int32Array(p.pcm.length);for(let i=0;i<o.length;i++)o[i]=Math.max(-32768,Math.min(32767,Math.round(p.pcm[i]/256)));return{...p,pcm:o,bps:16}}
function encodeFlac(p,onProg){
  return new Promise((res,rej)=>{const w=new Worker('flac-worker.js');
    w.onmessage=e=>{const d=e.data;if(d.progress!=null)onProg(d.progress);else{w.terminate();d.error?rej(new Error(d.error)):res(d.blob)}};
    w.onerror=e=>{w.terminate();rej(new Error('The FLAC encoder could not load'))};
    const copy=p.pcm.slice();w.postMessage({sr:p.sr,ch:p.ch,bps:p.bps,pcm:copy,frames:p.frames},[copy.buffer])});
}
function putFile(path,blob,onProg){
  if(window.AQ_DEMO)return AQ_DEMO.put(path,blob,onProg);
  return new Promise((res,rej)=>{const x=new XMLHttpRequest();x.open('POST',SB_URL+'/storage/v1/object/aq-audio/'+path.split('/').map(encodeURIComponent).join('/'));
    x.setRequestHeader('apikey',SB_KEY);x.setRequestHeader('Authorization','Bearer '+SB_KEY);x.setRequestHeader('Content-Type','audio/flac');x.setRequestHeader('x-upsert','false');
    x.upload.onprogress=e=>{if(e.lengthComputable)onProg(e.loaded/e.total)};
    x.onload=()=>x.status<300?res():rej(new Error('Upload refused ('+x.status+'): '+String(x.responseText).slice(0,80)));
    x.onerror=()=>rej(new Error('Upload failed. Check your connection'));x.send(blob)});
}