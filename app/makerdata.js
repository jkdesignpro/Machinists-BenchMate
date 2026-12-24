// SPDX-License-Identifier: AGPL-3.0-or-later
// Maker data: cutting data and tools out of a tool maker's file (Fusion tool library, CSV or pasted table,
// PDF). Tables are found and read in the Rust core (core/src/tooldata.rs); PDF text comes from pdf.js,
// loaded only when a PDF is opened. What is saved stays on this device and keeps its source.
const MD_KEY = 'bm.makerdata';
const MD_MAX = 5000;
const mdAll = () => { try { const a = JSON.parse(lsGet(MD_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
function mdSave(a) { try { localStorage.setItem(MD_KEY, JSON.stringify(a)); return true; } catch (e) { toast('There is no room left to save this. Delete some maker data first.'); return false; } }
const MD_ROLES = [['skip', 'Not used'], ['material', 'Material'], ['iso', 'ISO group (P M K N S H)'], ['vc', 'Cutting speed'], ['fz', 'Feed per tooth'], ['fn', 'Feed per rev'], ['rpm', 'RPM'], ['vf', 'Feed per minute'], ['ap', 'Depth of cut'], ['ae', 'Width of cut'],
  ['dia', 'Tool diameter'], ['z', 'Flutes'], ['part', 'Order code'], ['shank', 'Shank diameter'], ['lcf', 'Flute length'], ['oal', 'Overall length'], ['cr', 'Corner radius'], ['quantity', 'Row labels (Vc, fz...)']];
const MD_OPS = ['Milling', 'Drilling', 'Turning', 'Reaming', 'Tapping', 'Other'];
const MD = { view: '', name: '', msg: '', err: '', grids: [], gi: 0, off: {}, meta: {}, tools: [], q: '', sq: '', paste: '' };

// ---------- Reading files ----------
// One stored or deflated file out of a zip (a Fusion .tools file holds tools.json).
async function mdUnzip(buf, want) {
  const d = new DataView(buf), u8 = new Uint8Array(buf);
  let e = buf.byteLength - 22;
  while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('this is not a zip file');
  let p = d.getUint32(e + 16, true); const n = d.getUint16(e + 10, true);
  for (let i = 0; i < n && p + 46 <= buf.byteLength; i++) {
    const method = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), full = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), xl = d.getUint16(p + 30, true), cl = d.getUint16(p + 32, true), at = d.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
    if (want.test(name)) {
      if (full > 2e8) throw new Error('the file inside is too large');
      const st = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = u8.subarray(st, st + size);
      if (method === 0) return new TextDecoder().decode(raw);
      if (method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('this browser cannot unpack it. Unzip it and open the .json inside');
      return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    p += 46 + nl + xl + cl;
  }
  throw new Error('no tool library was found inside');
}

let mdPdfLib = null;
async function mdPdfDoc(buf) {
  if (!mdPdfLib) { try { mdPdfLib = await import('./vendor/pdfjs/pdf.min.js'); } catch (e) { throw new Error('the PDF reader could not be loaded. It is fetched the first time a PDF is opened: connect to the internet and try again'); } mdPdfLib.GlobalWorkerOptions.workerSrc = new URL('vendor/pdfjs/pdf.worker.min.js', document.baseURI).href; }
  const task = mdPdfLib.getDocument({ data: new Uint8Array(buf.slice(0)), isEvalSupported: false, wasmUrl: new URL('vendor/pdfjs/', document.baseURI).href });
  try { await task.promise; } catch (e) { throw new Error(e.name === 'PasswordException' ? 'the PDF needs a password' : 'the PDF could not be read (' + e.message + ')'); }
  return task;
}
// The text of a PDF with its positions, and the pages that are pictures.
async function mdPdfText(buf, say) {
  const task = await mdPdfDoc(buf), doc = await task.promise;
  let out = ''; const pics = [];
  for (let i = 1; i <= doc.numPages; i++) {
    if (i % 10 === 0) say('Reading page ' + i + ' of ' + doc.numPages);
    const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 1 }), c = await pg.getTextContent(); let n = 0;
    for (const it of c.items) {
      if (!it.str || !it.str.trim()) continue;
      const t = mdPdfLib.Util.transform(vp.transform, it.transform), h = Math.hypot(t[2], t[3]);
      if (Math.abs(t[0]) < 0.05 * Math.abs(t[1])) { // on its side: a height below zero, see core/src/tooldata.rs
        const up = t[1] < 0; out += [i, (up ? t[4] - h : t[4]).toFixed(2), (up ? -t[5] : -t[5] - it.width).toFixed(2), h.toFixed(2), (-it.width).toFixed(2), it.str.replace(/[\t\r\n]/g, ' ')].join('\t') + '\n'; continue;
      }
      if (!(t[0] > 0) || Math.abs(t[1]) > 0.05 * t[0]) continue;
      out += [i, t[4].toFixed(2), (-t[5]).toFixed(2), it.width.toFixed(2), h.toFixed(2), it.str.replace(/[\t\r\n]/g, ' ')].join('\t') + '\n'; n++;
    }
    if (n < 10) pics.push(i);
    pg.cleanup();
  }
  const pages = doc.numPages; await task.destroy();
  return { text: out, pages, pics };
}

function mdTables(text, kind) {
  const gs = [];
  gsGet(state.W.td_find(gsPut(text), kind)).split('\n').forEach(l => {
    const f = l.split('\t'), g = gs[gs.length - 1];
    if (f[0] === 'G') gs.push({ at: gs.length, page: +f[1], inch: +f[2], cols: [], rows: [], xs: [], ys: [] });
    else if (f[0] === 'C') g.cols.push({ role: f[1], lo: +f[2], hi: +f[3], head: f.slice(4).join(' ') });
    else if (f[0] === 'X' || f[0] === 'Y') { const a = f[0] === 'X' ? g.xs : g.ys; for (let i = 1; i + 1 < f.length; i += 2) a.push([+f[i], +f[i + 1]]); }
    else if (f[0] === 'R') g.rows.push(f.slice(1));
  });
  return gs;
}

const mdNum = v => { const x = typeof v === 'number' ? v : parseFloat(v); return isFinite(x) ? x : NaN; };
const MD_FTYPE = { 'flat end mill': 'End mill', 'ball end mill': 'Ball end mill', 'bull nose end mill': 'Corner radius end mill', 'face mill': 'Face mill', 'chamfer mill': 'Chamfer mill', 'counter sink': 'Chamfer mill', 'thread mill': 'Thread mill', drill: 'Drill', 'spot drill': 'Spot / centre drill', 'center drill': 'Spot / centre drill', 'tap right hand': 'Tap (cutting)', 'tap left hand': 'Tap (cutting)', reamer: 'Reamer', 'boring bar': 'Boring bar' };
// A Fusion tool library as { tool, presets }. Its feeds are per minute and per tooth in the tool's own unit,
// its v_c in m/min for a metric and ft/min for an inch tool.
function mdFusion(txt) {
  const d = JSON.parse(txt), list = Array.isArray(d) ? d : d && d.data;
  if (!Array.isArray(list) || !list.some(t => t && t.geometry)) throw new Error('this is not a Fusion tool library');
  const pos = v => { const x = mdNum(v); return x > 0 ? x : ''; }, round = v => (v === '' ? '' : +(+v).toPrecision(8));
  const nos = new Set(list.map(t => t && t['post-process'] && t['post-process'].number));
  return list.filter(t => t && t.geometry && t.type !== 'holder').map(t => {
    const g = t.geometry, inch = /^in/i.test(t.unit || ''), type = MD_FTYPE[String(t.type).toLowerCase()] || 'Other', drill = type === 'Drill' || type.startsWith('Spot'), bmc = String(t.BMC || '').toLowerCase();
    const tool = { name: String(t.description || '').trim(), type, units: inch ? 'in' : 'mm', dia: round(pos(g.DC)), shank: round(pos(g.SFDM)), flutes: pos(g.NOF), flute_len: round(pos(g.LCF)), oal: round(pos(g.OAL)), stick: round(pos(g.LB)), cr: round(pos(g.RE)),
      point: drill ? pos(g.SIG) : '', pitch: type.startsWith('Tap') || type === 'Thread mill' ? (pos(g.TP) === '' ? '' : round(inch ? 1 / pos(g.TP) : pos(g.TP))) : '',
      material: bmc === 'carbide' ? 'Solid carbide' : bmc === 'hss' ? 'HSS' : '', maker: String(t.vendor || '').trim(), part: String(t['product-id'] || '').trim() };
    const no = t['post-process'] && t['post-process'].number; if (nos.size > 1 && no > 0) tool.tno = 'T' + no;
    const sv = t['start-values'] || {}, ps = Array.isArray(sv.presets) ? sv.presets : Object.entries(sv).filter(([, v]) => v && typeof v === 'object').map(([k, v]) => ({ name: k === '*' ? '' : k, ...v }));
    const op = drill ? 'Drilling' : type.startsWith('Tap') ? 'Tapping' : type === 'Reamer' ? 'Reaming' : 'Milling';
    const pre = ps.filter(p => p && typeof p === 'object').map(p => ({ op, mat: String(p.name || (p.material && p.material.query) || '').trim(), vc: pos(p.v_c), fz: op === 'Milling' ? pos(p.f_z) : '', fn: op === 'Milling' ? '' : pos(p.f_n), rpm: pos(p.n), ap: p['use-stepdown'] === false ? '' : pos(p.stepdown), ae: p['use-stepover'] === false ? '' : pos(p.stepover) })).filter(p => p.vc !== '' && (p.fz !== '' || p.fn !== ''));
    return { tool, presets: pre };
  });
}

const mdSay = m => { const e = document.getElementById('mdmsg'); if (e) e.textContent = m; };
// Read pictures of pages: `pages` is a list of [page number, function giving its canvas].
async function mdPictures(pages, turn, redraw) {
  Object.assign(MD, { err: '', msg: 'Reading the picture', busy: true, view: '' }); redraw();
  try {
    if (typeof scTables !== 'function') throw new Error('the page is still loading, try again in a moment');
    const r = await scTables(pages, turn, mdSay);
    mdShowTables(r.gs, 'no table of speeds, feeds or tools was found in the picture. The whole table with its headings has to be in it, straight and sharp');
    if (r.bad) MD.note = 'No text was found on page ' + r.bad + '.';
  } catch (e) { MD.view = MD.pdf ? 'pick' : ''; MD.err = e.message === 'stopped' ? '' : MD.name + ': ' + e.message + '.'; }
  MD.busy = false; MD.msg = ''; MD.redo = pages; MD.turn = turn || 0; redraw();
}
const mdPdfPages = ns => ns.map(n => [n, async () => { const t = await mdPdfDoc(MD.pdf.buf); try { return await scFromPdf(await t.promise, n); } finally { t.destroy(); } }]);
async function mdOpen(fs, redraw) {
  const f = fs[0];
  Object.assign(MD, { view: '', err: '', note: '', msg: 'Reading ' + f.name, name: f.name, grids: [], gi: 0, off: {}, tools: [], q: '', pdf: null, redo: null }); redraw();
  const say = mdSay, isPic = x => /^image\//.test(x.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif|avif)$/i.test(x.name);
  if (isPic(f)) { const p = [...fs].filter(isPic).slice(0, 20); return mdPictures(p.map((x, i) => [p.length > 1 ? i + 1 : 0, () => scFromImage(x)]), undefined, redraw); }
  try {
    const buf = await f.arrayBuffer(), h = new Uint8Array(buf.slice(0, 5)), sig = String.fromCharCode(...h);
    if (sig === '%PDF-') {
      const t = await mdPdfText(buf, say); MD.pdf = { buf, pages: t.pages, pics: t.pics, from: t.pics[0] || 1, to: t.pics[0] || 1 };
      if (t.pics.length === t.pages) { if (t.pages === 1) return mdPictures(mdPdfPages([1]), undefined, redraw); MD.view = 'pick'; }
      else { try { mdShowTables(mdTables(t.text, 1), 'no table of speeds, feeds or tools was found in its text'); } catch (e) { MD.view = 'pick'; MD.err = f.name + ': ' + e.message + '.'; } }
    }
    else if (sig.startsWith('PK')) { MD.tools = mdFusion(await mdUnzip(buf, /\.json$/i)); MD.view = 'fusion'; }
    else {
      const t = new TextDecoder().decode(buf);
      if (/^\s*[[{]/.test(t)) { MD.tools = mdFusion(t); MD.view = 'fusion'; }
      else mdShowTables(mdTables(t, 0), 'no table was found in it');
    }
    MD.msg = '';
  } catch (e) { MD.view = ''; MD.msg = ''; MD.err = f.name + ': ' + e.message + '.'; }
  redraw();
}
function mdShowTables(gs, none) {
  // A page of running text or a poor scan gives rows of loose numbers too: keep the tables with something known in them.
  const good = gs.filter(g => (g.rows.length > 1 || (g.page && g.cols.length > 2 && g.cols.every(c => c.role === 'vc'))) && g.cols.some(c => ['vc', 'fz', 'fn', 'rpm', 'vf', 'part', 'lcf', 'quantity'].includes(c.role)) && g.cols.filter(c => c.role !== 'skip').length > 1);
  if (good.length) gs.splice(0, gs.length, ...good); else { const some = gs.filter(g => !g.page && g.rows.length); gs.splice(0, gs.length, ...some); }
  if (!gs.length) throw new Error(none);
  MD.grids = gs; MD.gi = 0; MD.off = {}; MD.view = 'table';
  // Open on the first table with cutting data in it.
  const k = gs.findIndex(g => g.cols.some(c => ['vc', 'fz', 'fn'].includes(c.role))); if (k > 0) MD.gi = k;
  const g = gs[MD.gi];
  MD.meta = { maker: MD.meta.maker || '', series: '', op: g.cols.some(c => c.role === 'fn') || /drill/i.test(g.cols.map(c => c.head).join(' ')) ? 'Drilling' : 'Milling', mat: '', vc: '', z: '' };
  gs.forEach(x => { x.sys = x.inch === 1 ? 'inch' : x.inch === 0 ? 'mm' : state.sys; mdRecall(x); });
  if (g.layout) { MD.meta.maker = g.layout.maker || MD.meta.maker; if (MD_OPS.includes(g.layout.op)) MD.meta.op = g.layout.op; }
}

// ---------- Columns set before ----------
// The meaning given to the columns of a layout, kept when its records are saved and used when it is read again.
const MD_LAY = 'bm.makerlayouts';
const mdLays = () => { try { const a = JSON.parse(lsGet(MD_LAY) || '[]'); return Array.isArray(a) ? a.filter(x => x && typeof x.k === 'string' && Array.isArray(x.c)) : []; } catch (e) { return []; } };
// The words of the headings, without figures, marks or case: a catalogue's next page has other sizes under the same words.
const mdKey = g => g.cols.map(c => c.head.toLowerCase().replace(/[^\p{L}]+|ø/gu, ' ').replace(/ +/g, ' ').trim()).join('|');
const mdHeads = g => g.cols.map(c => c.head).join('|');
function mdLearn(g, m) {
  const k = mdKey(g); if (k.replace(/\|/g, '').length < 6) return;
  const a = mdLays().filter(x => x.k !== k); a.unshift({ k, h: mdHeads(g), sys: g.sys, maker: m.maker.trim(), op: m.op, c: g.cols.map(c => [c.role, isFinite(c.lo) ? c.lo : null, isFinite(c.hi) ? c.hi : null]) });
  try { localStorage.setItem(MD_LAY, JSON.stringify(a.slice(0, 200))); } catch (e) { /* no room: read as new next time */ }
}
function mdRecall(g) {
  const k = mdKey(g), x = mdLays().find(l => l.k === k && l.c.length === g.cols.length); if (!x) return;
  const was = JSON.stringify([g.sys, g.cols.map(c => [c.role, c.lo, c.hi])]); g.own = g.cols.map(c => ({ ...c })); g.ownSys = g.sys;
  // Diameters typed in go with the very same headings only.
  g.cols.forEach((c, i) => { const [r, lo, hi] = x.c[i]; if (MD_ROLES.some(y => y[0] === r)) c.role = r; if (x.h === mdHeads(g)) { c.lo = lo === null ? NaN : +lo; c.hi = hi === null ? NaN : +hi; } });
  if (x.sys === 'mm' || x.sys === 'inch') g.sys = x.sys;
  g.layout = x; if (JSON.stringify([g.sys, g.cols.map(c => [c.role, c.lo, c.hi])]) !== was) g.known = x;
}
function mdUnlearn(g) { const k = mdKey(g); lsSet(MD_LAY, JSON.stringify(mdLays().filter(x => x.k !== k))); g.cols = g.own; g.sys = g.ownSys; g.known = null; }

// ---------- Records ----------
const mdV = a => { const [n, l, h] = a.map(Number); return isFinite(n) || isFinite(l) || isFinite(h) ? [n, l, h].map(x => (isFinite(x) ? x : null)) : null; };
function mdRecords() {
  const g = MD.grids[MD.gi], m = MD.meta, off = MD.off[MD.gi] || new Set();
  // Rows left out keep their place, so a material carried down from them still holds.
  const spec = g.cols.map(c => c.role + '\t' + c.lo + '\t' + c.hi).join('\n');
  let text;
  if (!off.size) text = gsGet(state.W.td_records(g.at, gsPut(spec)));
  else { // read again with the rows wanted only, materials filled down first
    const mi = g.cols.map((c, i) => (['material', 'iso'].includes(c.role) ? i : -1)).filter(i => i >= 0), last = {};
    const rows = g.rows.map(r => { const x = r.slice(); mi.forEach(i => { if ((x[i] || '').trim()) last[i] = x[i]; else if (last[i]) x[i] = last[i]; }); return x; }).filter((r, i) => !off.has(i));
    text = mdWithRows(rows, spec);
  }
  const vd = snum(m.vc), z = snum(m.z), num = x => (isFinite(+x) ? +x : null);
  return text.split('\n').filter(Boolean).map(l => {
    const f = l.split('\t');
    const r = { mat: f[0] || m.mat, iso: f[1], part: f[2], dlo: num(f[3]), dhi: num(f[4]), z: num(f[5]) || (z > 0 ? z : null), vc: mdV(f.slice(6, 9)), fz: mdV(f.slice(9, 12)), fn: mdV(f.slice(12, 15)), rpm: mdV(f.slice(15, 18)), vf: mdV(f.slice(18, 21)), ap: f[21], ae: f[22], shank: num(f[23]), lcf: num(f[24]), oal: num(f[25]), cr: num(f[26]), sys: g.sys, op: m.op };
    if (!r.vc && vd > 0) r.vc = [vd, null, null];
    // A table of rpm: the speed follows from the diameter.
    if (!r.vc && r.rpm && r.rpm[0] > 0 && r.dhi > 0 && r.dlo === r.dhi) { r.vc = [+(g.sys === 'inch' ? state.W.sfm_from_rpm(r.rpm[0], r.dhi) : state.W.vc_from_rpm(r.rpm[0], r.dhi)).toPrecision(3), null, null]; r.vcn = 1; }
    if (!r.iso && r.mat) r.iso = mdIso(r.mat);
    return r;
  });
}
// Give the core the rows of a table, as they stand or only some of them.
function mdPush(g, rows) {
  const clean = s => String(s).replace(/[\t\n"]/g, m => (m === '"' ? '\u201d' : ' '));
  const line = r => Array.from({ length: g.cols.length }, (_, i) => clean(r[i] || '')).join('\t');
  state.W.td_rows(g.at, gsPut((rows || g.rows).map(line).join('\n')));
}
// The records of some of the rows: put them in the table, read it, and put all the rows back.
function mdWithRows(rows, spec) {
  const g = MD.grids[MD.gi];
  mdPush(g, rows); const t = gsGet(state.W.td_records(g.at, gsPut(spec))); mdPush(g);
  return t;
}
const mdIso = s => gsGet(state.W.td_iso(gsPut(s)));

const mdFmtV = (v, dp) => { if (!v) return ''; const f = x => String(+(+x).toFixed(dp)); const [n, l, h] = v; const r = l !== null && h !== null ? f(l) + ' to ' + f(h) : h !== null ? 'up to ' + f(h) : l !== null ? 'from ' + f(l) : ''; return n !== null ? f(n) + (r ? ' (' + r + ')' : '') : r; };
const mdDia = (r, u) => (r.dhi === null || r.dhi === undefined ? '' : (r.dlo === null || r.dlo === undefined ? 'up to ' + +r.dhi : r.dlo === r.dhi ? '' + +r.dhi : +r.dlo + ' to ' + +r.dhi) + ' ' + u);
function mdLine(r) {
  const inch = r.sys === 'inch', u = inch ? 'in' : 'mm', dp = inch ? 5 : 4;
  return [mdDia(r, u), r.vc ? mdFmtV(r.vc, 1) + (inch ? ' SFM' : ' m/min') + (r.vcn ? ' (from ' + r.rpm[0] + ' rpm)' : '') : '', r.fz ? mdFmtV(r.fz, dp) + ' ' + u + ' per tooth' : '', r.fn ? mdFmtV(r.fn, dp) + ' ' + u + ' per rev' : '', r.vf && !r.fz && !r.fn ? mdFmtV(r.vf, 2) + ' ' + u + '/min' : '', r.ap ? 'depth ' + r.ap : '', r.ae ? 'width ' + r.ae : ''].filter(Boolean).join(', ');
}

// Add records under one source; the same source and tool read again takes the place of the old ones.
function mdStore(recs, maker, series, doc, page) {
  const on = new Date().toISOString().slice(0, 10), src = (r) => [r.maker, r.series, r.doc, r.page].join('|'), k = [maker, series, doc, page].join('|');
  const old = mdAll(), keep = old.filter(r => src(r) !== k);
  if (keep.length + recs.length > MD_MAX) { toast('At most ' + MD_MAX + ' records fit. Save fewer, or delete some first.'); return false; }
  recs.forEach((r, i) => keep.push({ id: 'm' + Date.now().toString(36) + i.toString(36), maker, series, doc, page, on, ...r }));
  if (!mdSave(keep)) return false;
  toast(recs.length + ' record' + (recs.length === 1 ? '' : 's') + ' saved' + (keep.length - recs.length < old.length ? ' (replaced the ones read before)' : ''));
  return true;
}

// ---------- The page ----------
function renderMakerData(el) {
  const redraw = () => { if (!el.isConnected) return; const y = window.scrollY; draw(); window.scrollTo(0, y); };
  const draw = () => {
    el.innerHTML = '<p class="desc">Read a tool maker\'s speeds, feeds and tools into BenchMate: a PDF data sheet, a scan or a photo of a catalogue page or an insert box, a Fusion tool library (.tools or .json, which many makers offer), a CSV file or a table you paste. The milling, turning, drilling and reaming advisors then show the maker\'s numbers beside their own. ' +
      'Everything stays on this device. The maker\'s terms apply to the files you use.</p>' +
      '<div class="mfilter"><button type="button" class="btn" id="mdfile">Open a file</button><input type="file" id="mdf" multiple accept=".pdf,.tools,.json,.csv,.tsv,.txt,image/*,application/pdf,application/json,text/csv,text/plain" hidden><span class="ms" id="mdmsg" role="status">' + sesc(MD.msg) + '</span>' + (MD.busy ? '<button type="button" class="btn sm" id="mdstop">Stop</button>' : '') + '</div>' +
      (MD.err ? '<p class="warn">' + sesc(MD.err) + '</p>' + (MD.redo && MD.redo.length === 1 && MD.view !== 'table' ? '<p><button type="button" class="btn sm" id="mdturn">Turn and read again</button></p>' : '') : '') + (MD.note ? '<p class="ms">' + sesc(MD.note) + '</p>' : '') +
      '<details class="cysec" data-kept="1" id="mdpaste"' + (MD.paste && !MD.view ? ' open' : '') + '><summary><span class="cysh">Paste a table instead</span></summary><div class="cysb"><textarea id="mdtxt" rows="6" spellcheck="false" placeholder="Copy the cells from a web page or a spreadsheet and paste them here, headings included" style="width:100%;font-family:var(--mono)">' + sesc(MD.paste) + '</textarea><p><button type="button" class="btn" id="mdread">Read the table</button></p></div></details>' +
      (MD.view === 'pick' || (MD.view === 'table' && MD.pdf && !MD.grids[MD.gi].scan) ? pickHtml() : '') + (MD.view === 'table' ? tableHtml() : MD.view === 'fusion' ? fusionHtml() : '') + savedHtml();
    wire();
  };
  // Pages of a PDF to read as pictures.
  const pickHtml = () => {
    const p = MD.pdf, all = p.pics.length === p.pages, n = (id, v) => '<input type="number" id="' + id + '" min="1" max="' + p.pages + '" step="1" value="' + v + '" style="width:72px">';
    return '<div class="res mdbox"><div class="h">' + (all ? sesc(MD.name) + ' is a scan of ' + p.pages + ' pages' : 'Read a page as a picture') + '</div><p class="desc">' + (all ? 'Its pages are pictures, so BenchMate reads the text off them.' : (p.pics.length ? (p.pics.length === 1 ? 'Page ' : 'Pages ') + p.pics.slice(0, 12).join(', ') + (p.pics.length > 12 ? ' and more' : '') + (p.pics.length === 1 ? ' is a picture.' : ' are pictures.') + ' ' : '') + 'Use this too when a page has a table that was not found, or was found with wrong text.') + ' It takes a few seconds a page, on this device.</p>' +
      '<div class="mfilter"><label>Page ' + n('mdp1', p.from) + '</label> <label>to ' + n('mdp2', p.to) + '</label> <button type="button" class="btn" id="mdpgo">Read</button></div></div>';
  };
  const tableHtml = () => {
    const g = MD.grids[MD.gi], m = MD.meta, u = g.sys === 'inch' ? 'in' : 'mm', off = MD.off[MD.gi] || new Set();
    const has = r => g.cols.some(c => c.role === r), txt = (k, w, ph) => '<input type="text" data-m="' + k + '" value="' + sesc(m[k]) + '" placeholder="' + (ph || '') + '" style="width:' + w + 'px">';
    return '<div class="res mdbox"><div class="h">' + sesc(MD.name) + (g.page ? ', page ' + g.page : '') + '</div>' +
      (MD.grids.length > 1 ? '<div class="mfilter"><label>Table <select id="mdgi">' + MD.grids.map((x, i) => '<option value="' + i + '"' + (i === MD.gi ? ' selected' : '') + '>' + (i + 1) + ' of ' + MD.grids.length + (x.page ? ', page ' + x.page : '') + ', ' + x.rows.length + ' rows: ' + sesc((x.cols.map(c => c.head).find(Boolean) || '').slice(0, 40)) + '</option>').join('') + '</select></label></div>' : '') +
      '<div class="grid">' + sfield('Maker', txt('maker', 160), '') + sfield('Tool or series', txt('series', 180), '') + sfield('Operation', '<select data-m="op">' + MD_OPS.map(o => '<option' + (o === m.op ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>', '') +
      sfield('Units of the table', '<select id="mdsys"><option value="mm"' + (g.sys === 'mm' ? ' selected' : '') + '>Metric (mm, m/min)</option><option value="inch"' + (g.sys === 'inch' ? ' selected' : '') + '>Inch (in, SFM)</option></select>', g.inch < 0 ? '<span class="warn">not stated: check</span>' : '') +
      (has('material') ? '' : sfield('Material, for every row', txt('mat', 180, 'e.g. Aluminium 6061'), '')) + (has('vc') || has('quantity') ? '' : sfield('Cutting speed, for every row', txt('vc', 90, 'optional'), g.sys === 'inch' ? 'SFM' : 'm/min')) + (has('z') ? '' : sfield('Flutes, for every row', txt('z', 70, 'optional'), '')) + '</div>' +
      (g.known ? '<p class="desc">The columns are set the way you last saved this layout' + (g.known.maker ? ' (' + sesc(g.known.maker) + ')' : '') + '. <button type="button" class="btn sm" id="mdforget">Use BenchMate\'s own reading</button></p>' : '') + (g.scan ? scPanel(g) : '') +
      '<p class="desc"><b>Check the columns.</b> BenchMate worked them out from the headings; change any that are wrong. A speed or feed column that is for one diameter, or a range, shows it in the boxes. Untick rows you do not want.</p>' +
      '<div class="mtab"><table class="mdt"><tr><th></th>' + g.cols.map((c, i) => '<th><select data-c="' + i + '" aria-label="Meaning of column ' + (i + 1) + '">' + MD_ROLES.map(([v, t]) => '<option value="' + v + '"' + (v === c.role ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>' +
        (['vc', 'fz', 'fn', 'rpm', 'vf'].includes(c.role) || (has('quantity') && isFinite(c.hi)) ? '<div class="mdd"><input data-lo="' + i + '" value="' + (isFinite(c.lo) ? +c.lo : '') + '" aria-label="Diameter from"> to <input data-hi="' + i + '" value="' + (isFinite(c.hi) ? +c.hi : '') + '" aria-label="Diameter to"> ' + u + '</div>' : '') + '<div class="ms' + (g.headMark && g.headMark.has(i) ? ' warn' : '') + '">' + sesc(c.head) + '</div></th>').join('') + '</tr>' +
      g.rows.slice(0, 200).map((r, i) => '<tr' + (off.has(i) ? ' class="off"' : '') + '><td><input type="checkbox" data-r="' + i + '"' + (off.has(i) ? '' : ' checked') + ' aria-label="Use row ' + (i + 1) + '"></td>' + g.cols.map((c, k) => '<td' + (c.role === 'skip' ? ' class="ms"' : '') + '>' + (g.edit ? cellHtml(g, i, k) : sesc(r[k] || '')) + '</td>').join('') + '</tr>').join('') + '</table></div>' +
      (g.edit ? '' : '<p><button type="button" class="btn sm" id="mdedit">Change values in the table</button></p>') +
      '<div id="mdout">' + outHtml() + '</div></div>';
  };
  const cellHtml = (g, i, k) => { const d = g.mark && g.mark.get(i + ',' + k), v = g.rows[i][k] || ''; return '<input class="mdc' + (d ? ' doubt' : '') + '" data-cell="' + i + ',' + k + '" value="' + sesc(v) + '" size="' + Math.max(3, Math.min(40, v.length + 1)) + '" spellcheck="false"' + (d ? ' title="Check: ' + SC_WHY[d] + '"' : '') + ' aria-label="Row ' + (i + 1) + ', column ' + (k + 1) + (d ? ', check: ' + SC_WHY[d] : '') + '">'; };
  // What the table gives with the columns as set; written again after every change without touching the boxes above.
  const outHtml = () => {
    const recs = mdRecords(), cut = recs.filter(r => r.vc || r.fz || r.fn || r.vf), tools = toolRows(recs), noMat = cut.some(r => !r.mat), noVc = cut.some(r => !r.vc);
    return '<div class="h" style="margin-top:10px">What was read</div>' + (cut.length ? '<ul class="mdl">' + cut.slice(0, 8).map(r => '<li><b>' + sesc(r.mat || 'Material not given') + '</b>' + (r.iso ? ' <span class="ms">(' + r.iso + ')</span>' : '') + (r.part ? ' <span class="ms">' + sesc(r.part) + '</span>' : '') + ': ' + sesc(mdLine(r)) + '</li>').join('') + '</ul>' + (cut.length > 8 ? '<p class="ms">and ' + (cut.length - 8) + ' more</p>' : '') : '<p class="ms">No speeds or feeds with the columns set this way.</p>') +
      (noMat ? '<p class="warn">Give the material: without it the advisors cannot tell when these numbers apply.</p>' : '') + (noVc ? '<p class="ms">Some records have a feed but no cutting speed. They are saved as they are.</p>' : '') +
      '<p>' + (cut.length ? '<button type="button" class="btn" id="mdsavec">Save ' + cut.length + ' speed and feed record' + (cut.length === 1 ? '' : 's') + '</button> ' : '') + (tools.length ? '<button type="button" class="btn" id="mdsavet">Add ' + tools.length + ' tool' + (tools.length === 1 ? '' : 's') + ' to the tool library</button> ' : '') + '<button type="button" class="btn sm" id="mdclose">Close</button></p>';
  };
  // Rows that describe a tool: a single diameter and an order code or a length.
  const toolRows = recs => {
    const m = MD.meta, seen = new Set();
    return recs.filter(r => r.dhi && r.dlo === r.dhi && (r.part || r.oal || r.lcf)).map(r => ({ name: (m.series ? m.series + ' ' : '') + 'Ø' + +r.dhi + (r.sys === 'inch' ? ' in' : ' mm'), type: m.op === 'Drilling' ? 'Drill' : m.op === 'Reaming' ? 'Reamer' : m.op === 'Tapping' ? 'Tap (cutting)' : m.op === 'Milling' ? (r.cr ? 'Corner radius end mill' : 'End mill') : 'Other', units: r.sys === 'inch' ? 'in' : 'mm', dia: r.dhi, shank: r.shank || '', flutes: r.z || '', flute_len: r.lcf || '', oal: r.oal || '', cr: r.cr || '', maker: m.maker, part: r.part }))
      .filter(t => { const k = JSON.stringify(t); if (seen.has(k)) return false; seen.add(k); return true; });
  };
  const fpick = () => { const q = MD.q.toLowerCase().split(/\s+/).filter(Boolean); return MD.tools.filter(t => { const s = [t.tool.name, t.tool.type, t.tool.maker, t.tool.part, t.tool.dia, t.tool.material, ...t.presets.map(p => p.mat)].join(' ').toLowerCase(); return q.every(w => s.includes(w)); }); };
  const fusionHtml = () => '<div class="res mdbox"><div class="h">' + sesc(MD.name) + ': ' + MD.tools.length + ' tools</div><div class="mfilter"><input type="search" id="mdq" value="' + sesc(MD.q) + '" placeholder="Search: size, type, order code, material" style="width:280px"></div><div id="mdfl">' + fusionList() + '</div></div>';
  const fusionList = () => {
    const a = fpick(), n = a.reduce((s, t) => s + t.presets.length, 0);
    return '<div class="mtab"><table><tr><th>Tool</th><th>Type</th><th>Diameter</th><th>Flutes</th><th>Speeds and feeds</th></tr>' + a.slice(0, 100).map(({ tool: t, presets: p }) => '<tr><td><b>' + sesc(t.name || t.part || t.type) + '</b><div class="ms">' + sesc([t.maker, t.part].filter(Boolean).join(' ')) + '</div></td><td>' + sesc(t.type) + '</td><td class="mv">' + (t.dia === '' ? '' : t.dia + ' ' + t.units) + '</td><td class="mv">' + t.flutes + '</td><td>' +
      p.slice(0, 4).map(x => '<div>' + sesc(x.mat || 'No material named') + ': ' + sesc(mdLine(fromPreset(t, x))) + '</div>').join('') + (p.length > 4 ? '<div class="ms">and ' + (p.length - 4) + ' more</div>' : '') + '</td></tr>').join('') + '</table></div>' + (a.length > 100 ? '<p class="ms">The first 100 of ' + a.length + ' are shown. Search to narrow them down before you save.</p>' : '') +
      '<p>' + (a.length ? '<button type="button" class="btn" id="mdaddt"' + (a.length > 500 ? ' disabled' : '') + '>Add ' + (a.length === 1 ? 'this tool' : 'these ' + a.length + ' tools') + ' to the tool library</button> ' + (n ? '<button type="button" class="btn" id="mdaddc"' + (n > 2000 ? ' disabled' : '') + '>Save their ' + n + ' speeds and feeds</button> ' : '') : '<span class="ms">Nothing matches.</span> ') + '<button type="button" class="btn sm" id="mdclose">Close</button></p>' + (a.length > 500 || n > 2000 ? '<p class="ms">Up to 500 tools or 2000 records at a time.</p>' : '');
  };
  const fromPreset = (t, p) => { const v = x => (x === '' ? null : [+(+x).toPrecision(5), null, null]), u = t.units === 'in' ? ' in' : ' mm'; return { mat: p.mat, iso: p.mat ? mdIso(p.mat) : '', part: t.part, dlo: t.dia || null, dhi: t.dia || null, z: +t.flutes || null, vc: v(p.vc), fz: v(p.fz), fn: v(p.fn), rpm: v(p.rpm), vf: null, ap: p.ap === '' ? '' : +(+p.ap).toPrecision(4) + u, ae: p.ae === '' ? '' : +(+p.ae).toPrecision(4) + u, sys: t.units === 'in' ? 'inch' : 'mm', op: p.op }; };
  const savedHtml = () => {
    const a = mdAll(), by = new Map(); a.forEach(r => { const k = [r.maker, r.series, r.doc, r.page].join('|'); if (!by.has(k)) by.set(k, []); by.get(k).push(r); });
    return '<div class="res mdbox"><div class="h">Saved maker data (' + a.length + ' record' + (a.length === 1 ? '' : 's') + ')</div>' + (a.length ? [...by.entries()].map(([k, rs]) => '<details class="cysec" data-kept="1"><summary><span class="cysh">' + sesc([rs[0].maker, rs[0].series].filter(Boolean).join(' ') || 'Maker not given') + '</span><span class="cyst ms">' + rs.length + ' record' + (rs.length === 1 ? '' : 's') + ', ' + sesc(rs[0].doc) + (rs[0].page ? ' page ' + rs[0].page : '') + ', read ' + sesc(rs[0].on) + '</span></summary><div class="cysb"><ul class="mdl">' +
      rs.slice(0, 60).map(r => '<li>' + sesc(r.op) + ', <b>' + sesc(r.mat || 'material not given') + '</b>' + (r.iso ? ' <span class="ms">(' + r.iso + ')</span>' : '') + ': ' + sesc(mdLine(r)) + '</li>').join('') + '</ul>' + (rs.length > 60 ? '<p class="ms">and ' + (rs.length - 60) + ' more</p>' : '') + '<p><button type="button" class="btn sm" data-del="' + sesc(k) + '">Delete these</button></p></div></details>').join('') : '<p class="ms">Nothing saved yet.</p>') +
      '<p>' + (a.length ? '<button type="button" class="btn sm" id="mdexp">Save to a file</button> ' : '') + '<label class="btn sm" style="cursor:pointer">Load from a file<input type="file" id="mdimp" accept=".json,application/json" hidden></label></p></div>';
  };
  const wire = () => {
    const on = (id, f, ev) => { const e = el.querySelector('#' + id); if (e) e[ev || 'onclick'] = f; };
    on('mdfile', () => el.querySelector('#mdf').click());
    on('mdf', e => { const f = e.target.files[0]; if (f) mdOpen([...e.target.files], redraw); }, 'onchange');
    on('mdstop', () => { scStop(); });
    on('mdpgo', () => { const v = id => Math.round(snum(el.querySelector(id).value)), p = MD.pdf; let a = v('#mdp1'), b = v('#mdp2'); if (!(a >= 1 && a <= p.pages)) { toast('Pages 1 to ' + p.pages); return; } if (!(b >= a)) b = a; b = Math.min(b, p.pages, a + 19); p.from = a; p.to = b; mdPictures(mdPdfPages(Array.from({ length: b - a + 1 }, (_, i) => a + i)), undefined, redraw); });
    on('mdedit', () => { MD.grids[MD.gi].edit = true; redraw(); });
    on('mdturn', () => mdPictures(MD.redo, (MD.turn + 1) % 4, redraw));
    on('scturn', () => { const s = MD.grids[MD.gi].scan, n = MD.grids[MD.gi].page; mdPictures([[n, s.src]], (s.turn + 1) % 4, redraw); });
    on('mdforget', () => { const g = MD.grids[MD.gi]; mdUnlearn(g); redraw(); });
    on('mdtxt', e => { MD.paste = e.target.value; }, 'oninput');
    on('mdread', () => { MD.err = ''; MD.name = 'Pasted table'; try { mdShowTables(mdTables(MD.paste, 0), 'No table was found. Copy the cells with their headings, so that tabs, commas or semicolons keep the columns apart'); } catch (x) { MD.view = ''; MD.err = x.message + '.'; } redraw(); });
    on('mdclose', () => { MD.view = ''; redraw(); });
    on('mdgi', e => { MD.gi = +e.target.value; redraw(); }, 'onchange');
    on('mdsys', e => { MD.grids[MD.gi].sys = e.target.value; MD.grids[MD.gi].inch = e.target.value === 'inch' ? 1 : 0; redraw(); }, 'onchange');
    const g = MD.grids[MD.gi];
    const again = () => { el.querySelector('#mdout').innerHTML = outHtml(); wireO(); };
    el.querySelectorAll('[data-m]').forEach(i => i.oninput = i.onchange = () => { if (MD.meta[i.dataset.m] === i.value) return; MD.meta[i.dataset.m] = i.value; again(); });
    el.querySelectorAll('[data-c]').forEach(i => i.onchange = () => { g.cols[+i.dataset.c].role = i.value; redraw(); });
    el.querySelectorAll('[data-lo],[data-hi]').forEach(i => i.onchange = () => { const c = g.cols[+(i.dataset.lo ?? i.dataset.hi)], v = snum(i.value); if (i.dataset.lo !== undefined) c.lo = v; else c.hi = v; again(); });
    el.querySelectorAll('[data-r]').forEach(i => i.onchange = () => { const o = MD.off[MD.gi] || (MD.off[MD.gi] = new Set()); if (i.checked) o.delete(+i.dataset.r); else o.add(+i.dataset.r); i.closest('tr').classList.toggle('off', !i.checked); again(); });
    if (MD.view === 'table') {
      wireO();
      if (g.scan) scWire(el, g, again);
      else el.querySelectorAll('.mdc').forEach(i => i.onchange = () => { const [r, c] = i.dataset.cell.split(',').map(Number); g.rows[r][c] = i.value.trim(); mdPush(g); again(); });
    }
    on('mdq', e => { MD.q = e.target.value; el.querySelector('#mdfl').innerHTML = fusionList(); wireF(); }, 'oninput');
    wireF();
    el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!confirm('Delete these records?')) return; mdSave(mdAll().filter(r => [r.maker, r.series, r.doc, r.page].join('|') !== b.dataset.del)); redraw(); });
    on('mdexp', () => saveFile('benchmate-maker-data.json', JSON.stringify({ benchmate_maker_data: 1, records: mdAll() }, null, 1), 'application/json'));
    on('mdimp', e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { const d = JSON.parse(t); if (!d || !Array.isArray(d.records)) throw new Error('this is not a BenchMate maker data file'); const a = mdAll(), ids = new Set(a.map(r => r.id)); const add = d.records.filter(r => r && typeof r === 'object' && r.id && !ids.has(r.id)).map(mdTidy); if (a.length + add.length > MD_MAX) throw new Error('at most ' + MD_MAX + ' records fit'); if (mdSave(a.concat(add))) toast(add.length + ' records added'); redraw(); }).catch(x => { MD.err = f.name + ': ' + x.message + '.'; redraw(); }); }, 'onchange');
  };
  const wireO = () => {
    const on = (id, f) => { const e = el.querySelector('#' + id); if (e) e.onclick = f; }, g = MD.grids[MD.gi];
    on('mdclose', () => { MD.view = ''; redraw(); });
    on('mdsavec', () => { const m = MD.meta; if (!m.maker.trim()) { toast('Enter the maker first, so you can tell later whose numbers these are'); el.querySelector('[data-m="maker"]').focus(); return; } if (g.scan && scLeft(g) && !confirm(scLeft(g) + (scLeft(g) === 1 ? ' value is' : ' values are') + ' still marked and not checked against the picture. Save all the same?')) return; mdLearn(g, m); if (mdStore(mdRecords().filter(r => r.vc || r.fz || r.fn || r.vf), m.maker.trim(), m.series.trim(), MD.name, g.page || '')) redraw(); });
    on('mdsavet', () => addTools(toolRows(mdRecords())));
  };
  const wireF = () => {
    const at = el.querySelector('#mdaddt'), ac = el.querySelector('#mdaddc'), cl = el.querySelector('#mdclose');
    if (cl) cl.onclick = () => { MD.view = ''; redraw(); };
    if (at) at.onclick = () => addTools(fpick().map(t => t.tool));
    if (ac) ac.onclick = () => { const by = new Map(); fpick().forEach(t => { const k = t.tool.maker || MD.name; if (!by.has(k)) by.set(k, []); by.get(k).push(...t.presets.map(p => fromPreset(t.tool, p))); }); for (const [k, r] of by) if (!mdStore(r, k, MD.q ? 'search "' + MD.q + '"' : '', MD.name, '')) break; redraw(); };
  };
  const addTools = tools => { const r = ToolLib.importJson(JSON.stringify({ tools })); toast(r.added + ' tool' + (r.added === 1 ? '' : 's') + ' added' + (r.skipped ? ', ' + r.skipped + ' already there' : '')); };
  draw();
}
// A record from a file: only the fields BenchMate knows, of the kinds it expects.
function mdTidy(r) {
  const s = k => String(r[k] ?? '').slice(0, 200), n = k => (isFinite(r[k]) && r[k] !== null ? +r[k] : null), v = k => (Array.isArray(r[k]) && r[k].length === 3 ? mdV(r[k].map(x => (x === null ? NaN : x))) : null);
  return { id: s('id'), maker: s('maker'), series: s('series'), doc: s('doc'), page: s('page'), on: s('on'), op: MD_OPS.includes(r.op) ? r.op : 'Other', mat: s('mat'), iso: /^[PMKNSH]$/.test(r.iso) ? r.iso : '', part: s('part'), dlo: n('dlo'), dhi: n('dhi'), z: n('z'), vc: v('vc'), fz: v('fz'), fn: v('fn'), rpm: v('rpm'), vf: v('vf'), ap: s('ap'), ae: s('ae'), sys: r.sys === 'inch' ? 'inch' : 'mm', ...(r.vcn && Array.isArray(r.rpm) ? { vcn: 1 } : {}) };
}

TOOLS.push({
  id: 'makerdata', level: 'advanced', group: 'Shop helpers', title: 'Tool maker data',
  desc: 'Read a tool maker\'s PDF data sheet, a scan or photo of a catalogue page, a Fusion tool library, a CSV file or a pasted table: check the columns, then keep the speeds and feeds for the advisors and add the tools to your tool library.',
  render: el => renderMakerData(el),
  working: 'PDF text and its positions are read with pdf.js on this device. Lines with values in the same columns make a table; headings above it name the columns (English, German and common French, Italian and Spanish terms), and a diameter in a heading belongs to the speeds and feeds under it. "90 (40 - 140)" is read as 90 with the maker\'s range, "175 - 350" as a range, "0,07" as 0.07. Pages that are pictures: BenchMate sets the page straight, takes the ruled lines out and finds the pieces of text; Tesseract reads each piece at two sizes; a value is marked when the two readings differ, when a decimal point may be missing, when a figure lies outside its own range, or when rpm x diameter does not agree along a row. A wrong figure that still fits its neighbours cannot be found this way, so compare with the picture. The columns you set are kept on this device and used when the same headings come again. Nothing is saved until you press Save. Fusion libraries: v_c is m/min for metric and ft/min for inch tools, f_z and f_n are per tooth and per rev in the tool\'s unit. Workpiece groups P, M, K, N, S and H follow ISO 513, worked out from the material\'s name.',
  source: 'Autodesk Fusion help, Import and export tools and tool libraries (.tools is a zipped .json); field meanings checked by arithmetic on public libraries (v_c = pi D n). pdf.js by Mozilla and Tesseract by the Tesseract project (both Apache License 2.0). The numbers you read in are the maker\'s.',
});
