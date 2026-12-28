/* Splits a song into drums, bass, other and vocals with Demucs (HTDemucs), right in the browser.
   The model (~172 MB) downloads once from Hugging Face and is kept in the browser's cache. */
import * as ort from './vendor/ort/ort.webgpu.min.mjs';
import { DemucsProcessor } from './vendor/demucs/processor.js';

const MODEL = 'https://huggingface.co/timcsy/demucs-web-onnx/resolve/main/htdemucs_embedded.onnx';
const CACHE = 'aq-demucs-1';
ort.env.wasm.wasmPaths = new URL('./vendor/ort/', import.meta.url).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;

const post = (m, t) => self.postMessage(m, t || []);
let proc = null, engine = '';

async function getModel(url) {
  let cache = null;
  try { cache = await caches.open(CACHE); } catch (e) {}
  if (cache) {
    const hit = await cache.match(url);
    if (hit) { post({ t: 'dl', f: 1, cached: true }); return await hit.arrayBuffer(); }
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('Could not download the splitter (' + r.status + ')');
  const total = +r.headers.get('Content-Length') || 0;
  let buf;
  if (r.body && total) {
    const rd = r.body.getReader(), out = new Uint8Array(total);
    let got = 0, last = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      if (got + value.length > out.length) throw new Error('The download came back the wrong size');
      out.set(value, got); got += value.length;
      if (got - last > 1e6) { last = got; post({ t: 'dl', f: got / total, mb: got / 1048576, of: total / 1048576 }); }
    }
    buf = out.buffer.slice(0, got);
  } else buf = await r.arrayBuffer();
  if (cache) { try { await cache.put(url, new Response(new Blob([buf]))); } catch (e) {} }
  post({ t: 'dl', f: 1 });
  return buf;
}

async function gpuOk() {
  try { return !!(navigator.gpu && await navigator.gpu.requestAdapter()); } catch (e) { return false; }
}

self.onmessage = async (e) => {
  const d = e.data;
  if (d.t === 'check') {
    let cached = false;
    try { const c = await caches.open(CACHE); cached = !!(await c.match(d.model || MODEL)); } catch (er) {}
    post({ t: 'check', cached, gpu: await gpuOk() });
    return;
  }
  if (d.t !== 'split') return;
  try {
    if (!proc) {
      const buf = await getModel(d.model || MODEL);
      post({ t: 'phase', m: 'Starting the splitter...' });
      const gpu = await gpuOk();
      const mk = (eps) => new DemucsProcessor({ ort, onProgress: (p) => post({ t: 'prog', f: p.progress }), sessionOptions: { executionProviders: eps } });
      try { proc = mk(gpu ? ['webgpu', 'wasm'] : ['wasm']); await proc.loadModel(buf); engine = gpu ? 'gpu' : 'cpu'; }
      catch (er) { if (!gpu) throw er; proc = mk(['wasm']); await proc.loadModel(buf); engine = 'cpu'; }
      post({ t: 'engine', engine });
    }
    post({ t: 'phase', m: 'Splitting...' });
    const res = await proc.separate(d.l, d.r);
    const stems = {}, tr = [];
    for (const k of ['drums', 'bass', 'other', 'vocals']) { stems[k] = res[k]; tr.push(res[k].left.buffer, res[k].right.buffer); }
    post({ t: 'done', stems }, tr);
  } catch (er) {
    proc = null;
    post({ t: 'err', m: String((er && er.message) || er) });
  }
};
