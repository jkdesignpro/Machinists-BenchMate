// SPDX-License-Identifier: AGPL-3.0-or-later
// Scanned pages and photos for the Tool maker data page: gets the picture of a page, has it read by
// ocrworker.js, and shows the picture beside the table so that every value in doubt can be checked against it.
const SC_MAXPX = 16e6;
const SC_WHY = ['', 'the reading is not certain', 'a decimal point may be missing or wrong', 'the figures do not fit together', 'far from the values beside it', 'nothing was read here, so it counts as the same as the row above', 'rpm times diameter does not agree with the rest of its row', 'this should say what the row holds: rpm, feed, Vc'];
const SC = { w: null, job: 0, stop: null };

function scStop() { if (SC.w) SC.w.terminate(); SC.w = null; if (SC.stop) SC.stop(new Error('stopped')); SC.stop = null; }
// Read the page on a canvas. `turn`: quarter turns, or undefined to find out which way up it is.
function scRead(cv, turn, say) {
  const d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, cv.width, cv.height).data, grey = new Uint8Array(cv.width * cv.height);
  for (let i = 0, j = 0; i < grey.length; i++, j += 4) grey[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8;
  return new Promise((ok, bad) => {
    if (!SC.w) SC.w = new Worker('ocrworker.js');
    const job = ++SC.job; SC.stop = bad;
    SC.w.onerror = () => { SC.w = null; bad(new Error('the text reader could not be started')); };
    SC.w.onmessage = e => {
      const m = e.data;
      if (m.step === 'load') say('Loading the text reader (about 6 MB the first time)');
      else if (m.job !== job) return;
      else if (m.step === 'look') say('Setting the page straight');
      else if (m.step === 'read') say('Reading: ' + Math.round(100 * m.done / m.of) + ' %');
      else if (m.step === 'done') ok(m); else if (m.step === 'fail') bad(new Error(m.error));
    };
    SC.w.postMessage({ job, w: cv.width, h: cv.height, grey: grey.buffer, turn }, [grey.buffer]);
  });
}
const scCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); return c; };
async function scFromImage(file) {
  let im; try { im = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('the picture could not be opened. Save it as JPG or PNG and try again'); }
  const s = Math.min(1, Math.sqrt(SC_MAXPX / (im.width * im.height))), c = scCanvas(Math.max(1, Math.round(im.width * s)), Math.max(1, Math.round(im.height * s)));
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close(); return c;
}
// A PDF page as a picture, at the size of the scan inside it: enlarging a scan adds nothing.
async function scFromPdf(doc, n) {
  const pg = await doc.getPage(n), v1 = pg.getViewport({ scale: 1 }), ops = await pg.getOperatorList(), O = mdPdfLib.OPS;
  let big = 0; ops.fnArray.forEach((f, i) => { if (f === O.paintImageXObject || f === O.paintInlineImageXObject || f === O.paintImageMaskXObject) { const a = ops.argsArray[i], w = f === O.paintImageXObject ? a[1] : a[0] && a[0].width, h = f === O.paintImageXObject ? a[2] : a[0] && a[0].height; if (w > 0 && h > 0) big = Math.max(big, Math.max(w, h) / Math.max(v1.width, v1.height)); } });
  const s = Math.min(big > 1 ? Math.min(Math.max(big, 2), 4.2) : 3.2, Math.sqrt(SC_MAXPX / (v1.width * v1.height))), vp = pg.getViewport({ scale: s }), c = scCanvas(Math.floor(vp.width), Math.floor(vp.height));
  await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: vp }).promise; pg.cleanup(); return c;
}
// The picture as the core set it straight, so that positions fit.
function scStraight(r) {
  const c = scCanvas(r.w, r.h), x = c.getContext('2d'), im = x.createImageData(r.w, r.h), g = new Uint8Array(r.flat), d = im.data;
  for (let i = 0, j = 0; i < g.length; i++, j += 4) { d[j] = d[j + 1] = d[j + 2] = g[i]; d[j + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}

// Pictures in, tables out. `pages`: [page number, function giving its canvas].
async function scTables(pages, turn, say) {
  let text = ''; const scans = new Map(); let small = 0, bad = '';
  for (const [n, get] of pages) {
    const tell = m => say((pages.length > 1 ? 'Page ' + n + '. ' : '') + m); tell('Opening the picture');
    const cv = await get(); let r;
    try { r = await scRead(cv, turn, tell); } catch (e) { if (pages.length > 1 && /no text/.test(e.message)) { bad += (bad ? ', ' : '') + n; continue; } throw e; }
    if (r.small) small++;
    const u = 8 / r.ch;
    r.pieces.forEach(p => { if (p.side) { text += [n, (p.x * u).toFixed(2), (-(p.y + p.h) * u).toFixed(2), (p.w * u).toFixed(2), (-p.h * u).toFixed(2), p.text.replace(/[\t\r\n]/g, ' ')].join('\t') + '\n'; return; } const mid = p.y + p.h / 2; text += [n, (p.x * u).toFixed(2), (-(mid + r.ch / 2) * u).toFixed(2), (p.w * u).toFixed(2), 11, p.text.replace(/[\t\r\n]/g, ' ')].join('\t') + '\n'; });
    scans.set(n, { cv: scStraight(r), src: get, pieces: r.pieces, ch: r.ch, u, turn: r.turn, small: r.small });
  }
  const gs = mdTables(text, 2);
  gs.forEach(g => scMarks(g, scans.get(g.page)));
  return { gs, small, bad, scans };
}
// Which cells of the table are in doubt.
function scMarks(g, s) {
  g.scan = s; g.edit = true; g.mark = new Map(); g.headMark = new Set(); if (!s || !g.xs.length) return;
  const rowY = g.ys.map(y => -y[0] / s.u - s.ch / 2);
  for (const p of s.pieces) {
    if (!p.doubt || p.side || !/[\d?]/.test(p.text)) continue;
    const my = p.y + p.h / 2, x0 = p.x, x1 = p.x + p.w; let c = -1, best = 0;
    g.xs.forEach((x, k) => { const o = Math.min(x1, x[1] / s.u) - Math.max(x0, x[0] / s.u); if (o > best) { best = o; c = k; } });
    if (c < 0) continue;
    const r = rowY.reduce((b, y, i) => (Math.abs(y - my) < Math.abs(rowY[b] - my) ? i : b), 0);
    if (Math.abs(rowY[r] - my) < s.ch) g.mark.set(r + ',' + c, p.doubt);
    else if (my < rowY[0] && g.cols[c].head.includes(p.text)) g.headMark.add(c);
  }
  g.cols.forEach((c, k) => { if (c.role !== 'material') return; const no = g.rows.map((r, i) => ((r[k] || '').trim() ? -1 : i)).filter(i => i >= 0); if (no.length * 3 <= g.rows.length) no.forEach(i => g.mark.set(i + ',' + k, 5)); });
  if (!g.cols.some(c => c.role === 'quantity')) g.cols.forEach((c, k) => { if (!['vc', 'fz', 'fn', 'rpm', 'vf', 'dia'].includes(c.role)) return; const f = gsGet(state.W.sc_steps(gsPut(g.rows.map(r => (r[k] || '').replace(/\n/g, ' ')).join('\n')))); [...f].forEach((x, i) => { if (x === '1' && !g.mark.has(i + ',' + k)) g.mark.set(i + ',' + k, 4); }); });
  // A row of values whose label could not be made out is left out of the records.
  const q = g.cols.findIndex(c => c.role === 'quantity'); if (q >= 0) g.rows.forEach((r, i) => { if (!g.mark.has(i + ',' + q) && !gsGet(state.W.td_label(gsPut(r[q] || '')))) g.mark.set(i + ',' + q, 7); });
  scRpm(g);
}

// Rows of rpm over diameters: rpm times diameter is one speed. Shown for typed and PDF tables too, where it finds misprints.
function scRpm(g) {
  const q = g.cols.findIndex(c => c.role === 'quantity'), d = g.cols.map((c, i) => (isFinite(c.hi) && i !== q ? i : -1)).filter(i => i >= 0); if (q < 0 || d.length < 4) return;
  g.rows.forEach((r, i) => { if (gsGet(state.W.td_label(gsPut(r[q] || ''))) !== 'rpm') return; [...gsGet(state.W.sc_rpm(gsPut(d.map(k => g.cols[k].hi + '\t' + (r[k] || '')).join('\n'))))].forEach((x, n) => { const k = i + ',' + d[n]; if (x === '1' && !g.mark.has(k)) g.mark.set(k, 6); }); });
}

// ---------- The picture beside the table ----------
const scCounts = (g, k) => g.cols[k].role !== 'skip' || (isFinite(g.cols[k].hi) && g.cols.some(c => c.role === 'quantity'));
const scNext = (g, from) => { const n = g.cols.length, a = [...g.mark.keys()].map(k => k.split(',').map(Number)).filter(([, c]) => scCounts(g, c)).map(([r, c]) => [r * n + c, r, c]).sort((x, y) => x[0] - y[0]); const at = from ? from[0] * n + from[1] : -1; const f = a.find(x => x[0] > at) || a[0]; return f ? [f[1], f[2]] : null; };
const scLeft = g => [...g.mark.keys()].filter(k => scCounts(g, +k.split(',')[1])).length;
function scPanel(g) {
  return '<div class="scp"><div class="sch"><span id="scmsg"></span><span class="scb"><button type="button" class="btn sm" id="scok">This is right</button> <button type="button" class="btn sm" id="scnext">Next to check</button> <button type="button" class="btn sm" id="scall">Whole page</button> <button type="button" class="btn sm" id="scturn">Turn and read again</button></span></div><canvas id="sccv" role="img" aria-label="The picture of the page at the value being checked"></canvas></div>' +
    (g.scan.small ? '<p class="warn">The characters in this picture are very small, so every number is marked. A sharper picture, taken closer or scanned at 200 dpi or more, reads far better.</p>' : '') +
    (g.headMark.size ? '<p class="warn">Check the figures in the heading of ' + (g.headMark.size === 1 ? 'one column' : g.headMark.size + ' columns') + ' (marked below): they set the diameters.</p>' : '');
}
function scDraw(g, at, whole) {
  const cv = document.getElementById('sccv'); if (!cv || !g.scan) return;
  const s = g.scan, wide = Math.max(240, cv.parentElement.clientWidth - 2), dpr = Math.min(2, window.devicePixelRatio || 1);
  const row = at ? g.ys[at[0]] : g.ys[0], col = at ? g.xs[at[1]] : g.xs[0], cy = -row[0] / s.u - s.ch / 2;
  const box = [col[0] / s.u - 0.5 * s.ch, cy - 1.1 * s.ch, col[1] / s.u + 0.5 * s.ch, cy + 1.1 * s.ch];
  let k, x, y, h;
  if (whole) { k = Math.min(1.5, wide / s.cv.width); x = 0; y = 0; h = s.cv.height * k; }
  else { k = Math.min(4, Math.max(20 / s.ch, 0.25)); h = Math.min(190, 9 * s.ch * k); x = Math.max(0, Math.min((box[0] + box[2]) / 2 - wide / k / 2, s.cv.width - wide / k)); if (s.cv.width * k < wide) x = 0; y = cy - h / k / 2; }
  cv.width = Math.round(wide * dpr); cv.height = Math.round(h * dpr); cv.style.width = wide + 'px'; cv.style.height = h + 'px';
  const c = cv.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#fff'; c.fillRect(0, 0, wide, h); c.imageSmoothingQuality = 'high';
  c.drawImage(s.cv, x, y, wide / k, h / k, 0, 0, wide, h);
  if (at) { c.strokeStyle = '#d08000'; c.lineWidth = 2; c.strokeRect((box[0] - x) * k, (box[1] - y) * k, (box[2] - box[0]) * k, (box[3] - box[1]) * k); }
}
function scWire(el, g, changed) {
  let at = scNext(g), whole = false;
  const q = s => el.querySelector(s), cell = a => a && q('[data-cell="' + a[0] + ',' + a[1] + '"]');
  const msg = () => { const n = scLeft(g), d = at && g.mark.get(at.join(',')); q('#scmsg').innerHTML = (n ? '<b>' + n + (n === 1 ? ' value' : ' values') + ' to check</b> against the picture' : 'Nothing left to check. Compare a few values with the picture all the same') + (d ? '. This one: ' + SC_WHY[d] : '') + '.'; q('#scok').disabled = !d; q('#scnext').disabled = !n; };
  const show = (a, focus) => { at = a; el.querySelectorAll('.mdc.cur').forEach(x => x.classList.remove('cur')); const i = cell(a); if (i) { i.classList.add('cur'); if (focus) { i.focus({ preventScroll: true }); i.select(); const b = i.closest('.mtab'), r = i.getBoundingClientRect(), t = b.getBoundingClientRect(); b.scrollLeft += r.left - t.left - t.width / 2; if (r.top < 80 || r.bottom > innerHeight - 20) i.scrollIntoView({ block: 'center', inline: 'nearest' }); } } scDraw(g, a, whole); msg(); };
  const clear = a => { if (!a) return; g.mark.delete(a.join(',')); const i = cell(a); if (i) { i.classList.remove('doubt'); i.title = ''; } };
  const next = () => { const n = scNext(g, at); if (n) show(n, true); else { show(at, false); toast('All marked values are checked'); } };
  el.querySelectorAll('.mdc').forEach(i => {
    const a = i.dataset.cell.split(',').map(Number);
    i.onfocus = () => { if (!at || at[0] !== a[0] || at[1] !== a[1]) show(a, false); };
    i.onchange = () => { g.rows[a[0]][a[1]] = i.value.trim(); clear(a); mdPush(g); changed(); msg(); };
    i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (i.value.trim() !== g.rows[a[0]][a[1]]) i.onchange(); clear(a); changed(); next(); } };
  });
  q('#scok').onclick = () => { clear(at); changed(); next(); };
  q('#scnext').onclick = next;
  q('#scall').onclick = () => { whole = !whole; q('#scall').textContent = whole ? 'Close up' : 'Whole page'; scDraw(g, at, whole); };
  requestAnimationFrame(() => show(at, false));
}
