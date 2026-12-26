// SPDX-License-Identifier: AGPL-3.0-or-later
// Reads the text in a picture of a page, away from the page's own thread. The core (core/src/scan.rs) sets the
// page straight, takes the ruled lines out and finds the pieces of text; Tesseract reads each piece at two
// sizes; the core weighs the two readings and marks what is in doubt. Nothing leaves this device.
'use strict';
let W = null, T = null, api = null;
const dec = new TextDecoder(), enc = new TextEncoder();

async function get(url) { const r = await fetch(url); if (!r.ok) throw new Error('load'); return new Uint8Array(await r.arrayBuffer()); }
async function start() {
  if (api) return;
  postMessage({ step: 'load' });
  let data, core;
  try {
    [core, data] = await Promise.all([get('benchmate.wasm'), get('vendor/tesseract/eng.traineddata.gz'), get('vendor/tesseract/tesseract-core-simd-lstm.wasm')]);
    if (data[0] === 31 && data[1] === 139) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    importScripts('vendor/tesseract/tesseract-core-simd-lstm.js');
  } catch (e) { throw new Error('the text reader could not be loaded. It is fetched the first time a picture is read (about 6 MB): connect to the internet and try again'); }
  try {
    W = (await WebAssembly.instantiate(core, {})).instance.exports;
    T = await self.TesseractCore({ locateFile: f => 'vendor/tesseract/' + f, print: () => {}, printErr: () => {} });
  } catch (e) { throw new Error('the text reader does not run on this device or browser. A newer browser may help'); }
  T.FS.writeFile('eng.traineddata', data);
  const a = new T.TessBaseAPI();
  if (a.Init(null, 'eng', 1) === -1) throw new Error('the text reader did not start');
  for (const [k, v] of [['tessedit_pageseg_mode', '7'], ['user_defined_dpi', '300'], ['debug_file', '/dev/null']]) a.SetVariable(k, v);
  api = a;
}
const put = s => { const b = enc.encode(s), p = W.gsim_in(b.length); new Uint8Array(W.memory.buffer, p, b.length).set(b); return b.length; };
const out = n => new Uint8Array(W.memory.buffer, W.text_ptr(), n);

// One piece at one size: what was read and how sure the engine is.
// `raw` skips the engine's own search for the line, which now and then turns a good piece down.
function look(i, size, raw) {
  const n = W.sc_cut(i, size); if (!n) return ['', 0];
  T.FS.writeFile('/input', out(n).slice());
  if (api.SetImageFile(1, 0) === 1) return ['', 0];
  if (raw) api.SetVariable('tessedit_pageseg_mode', '13');
  api.Recognize(null); const r = [api.GetUTF8Text(), api.MeanTextConf()];
  if (raw) api.SetVariable('tessedit_pageseg_mode', '7');
  return r;
}
function turned(px, w, h, q) { // by q quarter turns, clockwise
  if (!q) return [px, w, h];
  const o = new Uint8Array(w * h), W2 = q % 2 ? h : w, H2 = q % 2 ? w : h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[q === 1 ? x * W2 + h - 1 - y : q === 2 ? (h - 1 - y) * W2 + w - 1 - x : (w - 1 - x) * W2 + y] = px[y * w + x];
  return [o, W2, H2];
}
function prepare(px, w, h) {
  const p = W.sc_alloc(w * h); if (!p) return -1;
  new Uint8Array(W.memory.buffer, p, w * h).set(px);
  return W.sc_run(w, h);
}
// How well a few pieces spread over the page read, to find which way up it is.
function sample(n) {
  const ids = []; for (let i = 0; i < n; i++) if (W.sc_get(i, 5) >= 3) ids.push(i);
  if (ids.length < 3) return 0;
  const pick = Array.from({ length: Math.min(12, ids.length) }, (_, k) => ids[Math.floor(k * ids.length / Math.min(12, ids.length))]);
  // Words and figures of three characters or more: on a page the wrong way up mostly o, x, 8 and the like are read.
  return pick.map(i => { const [t, c] = look(i, 36); return /[A-Za-z]{3}|\d.?\d{2}|\d{2}.?\d/.test(t) ? c : 0; }).reduce((a, b) => a + b, 0) / pick.length;
}

onmessage = async e => {
  const { job, w, h, grey, turn } = e.data;
  try {
    await start();
    postMessage({ job, step: 'look' });
    const src = new Uint8Array(grey);
    let q = turn || 0, n = prepare(...turned(src, w, h, q));
    if (turn === undefined) {
      let best = n > 0 ? sample(n) : 0;
      if (best < 50) {
        let at = 0;
        for (const k of [2, 1, 3]) { const m = prepare(...turned(src, w, h, k)), s = m > 0 ? sample(m) : 0; if (s > best + 5) { best = s; at = k; } }
        q = at; n = prepare(...turned(src, w, h, q));
      }
    }
    if (n <= 0) throw new Error('no text was found in the picture');
    const ch = W.sc_get(-1, 2), pieces = [];
    let last = 0;
    for (let i = 0; i < n; i++) {
      const [x0, y0, x1, y1] = [0, 1, 2, 3].map(k => W.sc_get(i, k));
      // Not text: far too tall, or a long bar with no character in it.
      const side = W.sc_get(i, 6) > 0;
      if ((y1 - y0 > 4 * ch && !side) || (!W.sc_get(i, 5) && x1 - x0 > 3 * ch)) continue;
      const both = raw => { const a = look(i, 36, raw); W.sc_check(i, put(a[0]), a[1], 0); const b = look(i, 27, raw); return dec.decode(out(W.sc_check(i, put(b[0]), b[1], 1))).trim(); };
      // Nothing, or a mere mark where the picture shows more than a dash: read again another way.
      const some = t => (/[\p{L}\p{N}]/u.test(t) || y1 - y0 < 0.5 * ch ? t : '');
      let text = some(both(false)) || some(both(true)), doubt = W.sc_doubt();
      // Something stands there that could not be read: say so rather than leave it out.
      const n1 = W.sc_get(i, 5); if (!text && (n1 >= 2 || (n1 === 1 && x1 - x0 > 0.4 * ch && y1 - y0 < 1.5 * ch))) { text = '?'; doubt = 1; }
      if (text && !/^[il|!{}[\]]$/.test(text)) {
        const cut = side ? [[x0, x1, text]] : dec.decode(out(W.sc_split(i, put(text)))).split('\n').filter(Boolean).map(l => l.split('\t'));
        for (const [a, z, t] of cut) pieces.push({ x: +a, y: y0, w: z - a, h: y1 - y0, text: t, doubt, side });
      }
      if (i - last >= 8) { last = i; postMessage({ job, step: 'read', done: i, of: n }); }
    }
    const wide = q % 2 ? h : w, high = q % 2 ? w : h, flat = new Uint8Array(W.memory.buffer, W.sc_get(-1, 3), w * h).slice(); W.sc_free();
    postMessage({ job, step: 'done', pieces, ch, turn: q, small: ch < W.sc_small(), w: wide, h: high, flat: flat.buffer }, [flat.buffer]);
  } catch (x) { postMessage({ job, step: 'fail', error: x.message || String(x) }); }
};
