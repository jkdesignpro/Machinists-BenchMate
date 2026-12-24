'use strict';
// Job time and quote (feature idea 16) and the cut log (ideas 6 and 17: "what worked").
// Times, rates, costs and notes are the user's own. The quote maths is in the Rust core
// (core/src/quote.rs); both pages keep their entries on this device (localStorage).

// ---------- Job time and quote ----------
const QUOTE_KEY = 'bm.quote';
const QUOTE_DEF = () => ({ qty: 100, scrap: 0, ops: [{ name: 'Op 10', setup: 60, cycle: 4.5, rate: 75 }], mat: '', tooling: '', outside: '', ship: '', kind: 0, pct: 25, cur: '', name: '' });
function quoteState() { try { const q = JSON.parse(lsGet(QUOTE_KEY) || 'null'); if (q && Array.isArray(q.ops) && q.ops.length) return q; } catch (e) {} return QUOTE_DEF(); }

function renderJobQuote(el) {
  const s = quoteState(), W = state.W;
  const ho = takeHandoff('jobquote');
  if (ho && ho.cycle > 0) { s.ops.push({ name: ho.name || 'From the simulator', setup: 0, cycle: +(+ho.cycle).toFixed(3), rate: s.ops.length ? s.ops[s.ops.length - 1].rate : 75 }); }
  const save = () => lsSet(QUOTE_KEY, JSON.stringify(s));
  const money = (x, d) => isFinite(x) ? (s.cur ? sesc(s.cur) + ' ' : '') + fmt(x, d === undefined ? 2 : d) : '-';
  const opRow = (o, i) => '<tr data-i="' + i + '"><td><input type="text" data-o="name" value="' + sesc(o.name) + '" style="width:130px"></td>' +
    ['setup', 'cycle', 'rate'].map(k => '<td>' + '<input type="number" step="any" inputmode="decimal" data-o="' + k + '" value="' + sesc(o[k]) + '" style="width:90px;font-family:var(--mono)">' + '</td>').join('') +
    '<td><button class="ib" data-del="' + i + '" title="Remove this operation" aria-label="Remove this operation"' + (s.ops.length < 2 ? ' disabled' : '') + '>' + icon('minus') + '</button></td></tr>';
  const draw = () => {
    el.innerHTML = '<div class="grid">' + sfield('Job or part name', '<input type="text" data-k="name" value="' + sesc(s.name) + '" style="width:220px">', '') +
      sfield('Good parts wanted', sinp('qty', s.qty, 100), 'pcs') + sfield('Scrap allowance', sinp('scrap', s.scrap, 80), '%') + sfield('Currency (optional, e.g. $, £, €)', '<input type="text" data-k="cur" value="' + sesc(s.cur) + '" style="width:60px">', '') + '</div>' +
      '<div class="res"><div class="h">Operations (one row per machine or setup)</div><div class="mtab"><table class="qops"><tr><td class="ms">Operation</td><td class="ms">Setup, min</td><td class="ms">Cycle per part, min</td><td class="ms">Rate per hour</td><td></td></tr>' +
      s.ops.map(opRow).join('') + '</table></div><p><button class="btn sm" id="qadd">Add an operation</button></p>' +
      '<p class="desc">Cycle time from the G-code simulator: open your program there and use "Cycle time to a quote". The rate is your shop rate for that machine with its operator; the Shop economics page works one out from the machine\'s cost.</p></div>' +
      '<div class="grid">' + sfield('Material per part', sinp('mat', s.mat, 100), '') + sfield('Outside work per part (plating, heat treatment)', sinp('outside', s.outside, 100), '') +
      sfield('Tooling and fixtures for the job', sinp('tooling', s.tooling, 100), '') + sfield('Packing and delivery for the job', sinp('ship', s.ship, 100), '') +
      sfield('Price from', gsel('kind', [[0, 'Markup on cost'], [1, 'Margin on price']], s.kind), '') + sfield(+s.kind === 1 ? 'Margin' : 'Markup', sinp('pct', s.pct, 80), '%') + '</div>' +
      '<div id="qres"></div>';
    gbind(el, s, () => { save(); calc(); });
    $$('.qops input', el).forEach(inp => inp.oninput = () => { const o = s.ops[+inp.closest('tr').dataset.i]; o[inp.dataset.o] = inp.dataset.o === 'name' ? inp.value : inp.value; save(); calc(); });
    $$('.qops [data-del]', el).forEach(b => b.onclick = () => { s.ops.splice(+b.dataset.del, 1); save(); draw(); });
    $('#qadd', el).onclick = () => { const l = s.ops[s.ops.length - 1] || {}; s.ops.push({ name: 'Op ' + (s.ops.length + 1) * 10, setup: 30, cycle: 1, rate: l.rate || 75 }); save(); draw(); };
    const kind = $('[data-k="kind"]', el); kind.onchange = () => { s.kind = +kind.value; save(); draw(); };
    calc();
  };
  // Cost of the whole job for `good` good parts.
  function job(good) {
    const made = W.parts_to_make(good, snum(s.scrap) >= 0 ? snum(s.scrap) : 0); if (!(made > 0)) return null;
    let mins = 0, setupMin = 0, mach = 0;
    for (const o of s.ops) {
      const su = snum(o.setup) || 0, cy = snum(o.cycle) || 0, rt = snum(o.rate) || 0;
      mins += W.batch_minutes(su, cy, made); setupMin += su; mach += W.batch_cost(su, cy, made, rt);
    }
    const perPart = (snum(s.mat) || 0) + (snum(s.outside) || 0), once = (snum(s.tooling) || 0) + (snum(s.ship) || 0);
    const cost = mach + perPart * made + once, price = W.price_from_cost(cost, snum(s.pct) || 0, +s.kind);
    return { made, mins, setupMin, mach, cost, price, cpp: cost / good, ppp: price / good };
  }
  function calc() {
    const out = $('#qres', el); if (!out) return;
    const q = snum(s.qty), j = q > 0 ? job(q) : null;
    if (!j || !isFinite(j.cost)) { out.innerHTML = '<div class="res">' + stable('Quote', [['Enter the quantity, and the times and rates of each operation', '', '']]) + '</div>'; return; }
    const rows = [['Parts to make (with scrap allowance)', fmt(j.made, 0), 'pcs'], ['Machine time: setup', fmt(j.setupMin / 60, 2), 'h'], ['Machine time: total', fmt(j.mins / 60, 2), 'h'],
      ['Machine cost', money(j.mach), ''], ['Total cost', money(j.cost), ''], ['Cost per good part', money(j.cpp, 3), ''],
      ['Price for the job', '<b>' + money(j.price) + '</b>', ''], ['Price per part', '<b>' + money(j.ppp, 3) + '</b>', ''], ['Profit', money(j.price - j.cost), '']];
    const breaks = [...new Set([1, 5, 10, 25, 50, 100, 250, 500, 1000, Math.round(q)])].filter(n => n > 0).sort((a, b) => a - b);
    out.innerHTML = '<div class="res">' + stable('Quote' + (s.name ? ': ' + sesc(s.name) : '') + ', ' + fmt(q, 0) + ' pcs', rows) +
      '<p><button class="btn sm" id="qcopy">Copy the quote as text</button></p></div>' +
      '<div class="res"><div class="h">Price per part by quantity (setup spread over the batch)</div><div class="mtab"><table><tr><td class="ms">Quantity</td><td class="ms">Hours</td><td class="ms">Cost per part</td><td class="ms">Price per part</td><td class="ms">Price for the job</td></tr>' +
      breaks.map(n => { const b = job(n); return b ? '<tr' + (n === Math.round(q) ? ' class="on"' : '') + '><td>' + fmt(n, 0) + '</td><td class="v">' + fmt(b.mins / 60, 2) + '</td><td class="v">' + money(b.cpp, 3) + '</td><td class="v">' + money(b.ppp, 3) + '</td><td class="v">' + money(b.price) + '</td></tr>' : ''; }).join('') +
      '</table></div><p class="desc">Working: parts to make = good parts / (1 - scrap %), rounded up; time per operation = setup + parts x cycle; machine cost = time x rate; cost = machine + (material + outside work) x parts made + tooling + packing; ' +
      (+s.kind === 1 ? 'price = cost / (1 - margin %).' : 'price = cost x (1 + markup %).') + ' A ' + fmt(snum(s.pct) || 0, 1) + ' % ' + (+s.kind === 1 ? 'margin is a ' + fmt(W.pct_from_price(100, W.price_from_cost(100, snum(s.pct) || 0, 1), 0), 1) + ' % markup.' : 'markup is a ' + fmt(W.pct_from_price(100, W.price_from_cost(100, snum(s.pct) || 0, 0), 1), 1) + ' % margin.') + '</p></div>';
    $('#qcopy', out).onclick = () => copyText([(s.name || 'Quote') + ', ' + q + ' pcs'].concat(s.ops.map(o => o.name + ': setup ' + o.setup + ' min, cycle ' + o.cycle + ' min, rate ' + o.rate + '/h'))
      .concat(rows.map(r => r[0] + ': ' + String(r[1]).replace(/<[^>]+>/g, '') + (r[2] ? ' ' + r[2] : ''))).join('\n'));
  }
  draw();
}

// ---------- Cut log: what worked ----------
const CUTLOG_KEY = 'bm.cutlog';
const CL_OPS = ['Milling', 'Turning', 'Drilling', 'Tapping', 'Reaming', 'Boring', 'Grooving and parting', 'Threading', 'Other'];
const CL_RES = [['good', 'Worked well'], ['ok', 'Usable'], ['poor', 'Did not work']];
const CL_FIELDS = [['date', 'Date', 'date'], ['machine', 'Machine', 'text'], ['material', 'Material', 'text'], ['op', 'Operation', 'op'], ['tool', 'Tool', 'text'], ['tm', 'Tool material', 'tm'], ['d', 'Tool diameter', 'len'], ['z', 'Teeth or flutes', 'num'],
  ['rpm', 'Spindle speed (RPM)', 'num'], ['speed', 'Surface speed', 'spd'], ['feed', 'Feed', 'num'], ['feedu', 'Feed is', 'feedu'], ['ap', 'Depth of cut', 'len'], ['ae', 'Width of cut', 'len'],
  ['coolant', 'Coolant', 'text'], ['life', 'Tool life (parts, holes or minutes per edge)', 'text'], ['result', 'Result', 'res'], ['notes', 'Notes: what worked, what did not', 'notes']];
const CL_FEEDU = s => s === 'inch' ? [['tooth', 'in per tooth'], ['rev', 'in per rev'], ['min', 'in/min']] : [['tooth', 'mm per tooth'], ['rev', 'mm per rev'], ['min', 'mm/min']];
const clList = () => { try { const a = JSON.parse(lsGet(CUTLOG_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const clSave = a => lsSet(CUTLOG_KEY, JSON.stringify(a));
const CLMEM = { q: '', res: '', form: null };
const clCsvCell = x => { const t = String(x ?? ''); return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
function clCsvParse(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}

function renderCutLog(el) {
  const sys = state.sys, ho = takeHandoff('cutlog');
  const blank = () => ({ date: new Date().toISOString().slice(0, 10), machine: (Profiles.active() || {}).name || '', op: 'Milling', feedu: 'tooth', result: 'good', sys });
  let f = CLMEM.form && CLMEM.form.sys === sys ? CLMEM.form : blank();
  if (ho) { f = Object.assign(blank(), ho, { sys }); CLMEM.form = f; }
  const unitOf = (k, s) => ({ len: lenU(s), spd: spdU(s) }[k] || '');
  const tools = ToolLib.all().map(t => t.name).filter(Boolean), mats = typeof ADV_MATS !== 'undefined' ? ADV_MATS.map(m => m.name) : [];
  const input = ([k, label, kind]) => {
    const v = f[k] ?? '';
    if (kind === 'op') return sfield(label, gsel('cl_' + k, CL_OPS.map(o => [o, o]), v), '');
    if (kind === 'feedu') return sfield(label, gsel('cl_' + k, CL_FEEDU(sys), v), '');
    if (kind === 'tm') return sfield(label, gsel('cl_' + k, [['', 'Not given'], ...TOOLMAT_OPTIONS], v), '');
    if (kind === 'res') return sfield(label, gsel('cl_' + k, CL_RES, v), '');
    if (kind === 'notes') return '<label class="f" style="grid-column:1/-1"><span>' + label + '</span><textarea data-k="cl_' + k + '" rows="3" style="width:100%;max-width:640px">' + sesc(v) + '</textarea></label>';
    if (kind === 'text' || kind === 'date') return sfield(label, '<input type="' + (kind === 'date' ? 'date' : 'text') + '" data-k="cl_' + k + '" value="' + sesc(v) + '" style="width:' + (kind === 'date' ? 150 : 200) + 'px"' + (k === 'tool' && tools.length ? ' list="cltools"' : k === 'material' ? ' list="clmats"' : '') + '>', '');
    return sfield(label, sinp('cl_' + k, v, 110), unitOf(kind, sys));
  };
  const draw = () => {
    const all = clList();
    el.innerHTML = '<p class="desc">Write down the cuts that worked (and the ones that did not), so the next job on the same material and machine starts from your own numbers: the milling, turning, drilling and reaming advisors show the cuts that fit, and what they make of the table. The log stays on this device; export it to keep a copy or share it.</p>' +
      '<datalist id="cltools">' + tools.map(t => '<option value="' + sesc(t) + '">').join('') + '</datalist><datalist id="clmats">' + mats.map(t => '<option value="' + sesc(t) + '">').join('') + '</datalist>' +
      '<div class="res"><div class="h">' + (f.id ? 'Edit entry' : 'New entry') + '</div><div class="grid">' + CL_FIELDS.map(input).join('') + '</div>' +
      '<p><button class="btn" id="cladd">' + (f.id ? 'Save changes' : 'Add to the log') + '</button> <button class="btn sm" id="clclear">' + (f.id ? 'Cancel' : 'Clear') + '</button></p></div>' +
      '<div class="res"><div class="h">The log (' + all.length + ' ' + (all.length === 1 ? 'entry' : 'entries') + ')</div>' +
      '<div class="mfilter"><input type="search" id="clq" placeholder="Search: material, tool, machine, notes..." value="' + sesc(CLMEM.q) + '" style="width:280px"> ' + gseg('clres', [['', 'All'], ...CL_RES.map(([k, n]) => [k, n])], CLMEM.res) + '</div><div id="cllist"></div>' +
      '<p><button class="btn sm" id="clexp">Export CSV</button> <label class="btn sm" style="cursor:pointer">Import CSV<input type="file" id="climp" accept=".csv,text/csv" hidden></label></p></div>';
    el.querySelectorAll('[data-k^="cl_"]').forEach(i => i.oninput = i.onchange = () => { f[i.dataset.k.slice(3)] = i.value; CLMEM.form = f; });
    $('#cladd', el).onclick = () => {
      const a = clList(), e = Object.assign({}, f);
      if (!e.material && !e.tool && !e.notes) { toast('Enter at least the material, the tool or a note'); return; }
      if (e.id) { const i = a.findIndex(x => x.id === e.id); if (i >= 0) a[i] = e; } else { e.id = 'c' + Date.now(); a.push(e); }
      clSave(a); CLMEM.form = null; f = blank(); toast('Saved in the cut log'); draw();
    };
    $('#clclear', el).onclick = () => { CLMEM.form = null; f = blank(); draw(); };
    $('#clq', el).oninput = e => { CLMEM.q = e.target.value; list(); };
    $$('#clres button', el).forEach(b => b.onclick = () => { CLMEM.res = b.dataset.v; $$('#clres button', el).forEach(x => x.classList.toggle('on', x === b)); list(); });
    $('#clexp', el).onclick = () => {
      const a = clList(); if (!a.length) { toast('The log is empty'); return; }
      const keys = ['sys'].concat(CL_FIELDS.map(x => x[0]));
      const csv = keys.join(',') + '\n' + a.map(e => keys.map(k => clCsvCell(e[k])).join(',')).join('\n') + '\n';
      saveFile('benchmate-cut-log.csv', csv, 'text/csv');
    };
    $('#climp', el).onchange = async e => {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const rows = clCsvParse(await file.text()); if (rows.length < 2) { toast('No entries found in the file'); return; }
      const keys = rows[0].map(x => x.trim()), known = new Set(['sys', 'id'].concat(CL_FIELDS.map(x => x[0])));
      const a = clList(), ids = new Set(a.map(x => x.id)); let n = 0;
      rows.slice(1).forEach((r, i) => { const o = {}; keys.forEach((k, j) => { if (known.has(k) && r[j] !== undefined && r[j] !== '') o[k] = r[j]; }); if (!o.sys) o.sys = sys; if (!o.id || ids.has(o.id)) o.id = 'c' + Date.now() + '_' + i; a.push(o); n++; });
      clSave(a); toast(n + ' entries added'); draw();
    };
    list();
  };
  function list() {
    const box = $('#cllist', el); if (!box) return;
    const words = CLMEM.q.toLowerCase().split(/\s+/).filter(Boolean);
    const a = clList().filter(e => (!CLMEM.res || e.result === CLMEM.res) && words.every(w => CL_FIELDS.some(([k]) => String(e[k] ?? '').toLowerCase().includes(w)))).sort((x, y) => String(y.date).localeCompare(String(x.date)));
    if (!a.length) { box.innerHTML = '<p class="ms">' + (clList().length ? 'No entry matches.' : 'Nothing logged yet.') + '</p>'; return; }
    const res = k => { const r = CL_RES.find(x => x[0] === k); return r ? '<span class="badge ' + (k === 'good' ? 'confirmed' : k === 'ok' ? 'review' : 'differs') + '">' + r[1] + '</span>' : ''; };
    const num = (e, k, u) => e[k] !== undefined && e[k] !== '' ? sesc(e[k]) + (u ? ' ' + u : '') : '';
    box.innerHTML = '<div class="mtab"><table class="cltab"><tr><td class="ms">Date</td><td class="ms">Material and operation</td><td class="ms">Tool</td><td class="ms">Cut</td><td class="ms">Result</td><td></td></tr>' + a.map(e => {
      const s = e.sys === 'mm' ? 'mm' : 'inch', fu = (CL_FEEDU(s).find(x => x[0] === e.feedu) || ['', ''])[1];
      const cut = [num(e, 'rpm', 'rpm'), num(e, 'speed', spdU(s)), e.feed ? sesc(e.feed) + ' ' + fu : '', e.ap ? 'ap ' + num(e, 'ap', lenU(s)) : '', e.ae ? 'ae ' + num(e, 'ae', lenU(s)) : ''].filter(Boolean).join(', ');
      return '<tr><td class="v">' + sesc(e.date) + '</td><td><b>' + sesc(e.material || '-') + '</b><br><span class="ms">' + sesc([e.op, e.machine].filter(Boolean).join(', ')) + '</span></td><td>' + sesc(e.tool || '') + (e.d ? '<br><span class="ms">' + num(e, 'd', lenU(s)) + (e.z ? ', ' + sesc(e.z) + ' teeth' : '') + '</span>' : '') + '</td>' +
        '<td>' + cut + (e.coolant ? '<br><span class="ms">' + sesc(e.coolant) + '</span>' : '') + (e.life ? '<br><span class="ms">Life: ' + sesc(e.life) + '</span>' : '') + (e.notes ? '<div class="ms" style="white-space:pre-wrap;max-width:360px">' + sesc(e.notes) + '</div>' : '') + '</td><td>' + res(e.result) + '</td>' +
        '<td style="white-space:nowrap"><button class="ib" data-ed="' + sesc(e.id) + '" title="Edit" aria-label="Edit this entry">' + icon('sliders') + '</button><button class="ib" data-rm="' + sesc(e.id) + '" title="Delete" aria-label="Delete this entry">' + icon('minus') + '</button></td></tr>';
    }).join('') + '</table></div>';
    $$('[data-ed]', box).forEach(b => b.onclick = () => { const e = clList().find(x => x.id === b.dataset.ed); if (!e) return; if ((e.sys || sys) !== sys) markUnits(e.sys); f = Object.assign({}, e, { sys: e.sys || sys }); CLMEM.form = f; renderMain(); });
    $$('[data-rm]', box).forEach(b => b.onclick = () => { if (b.dataset.armed) { clSave(clList().filter(x => x.id !== b.dataset.rm)); list(); } else { b.dataset.armed = '1'; b.title = 'Click again to delete'; b.classList.add('warnb'); toast('Click again to delete the entry'); } });
  }
  draw();
}

TOOLS.push({
  id: 'jobquote', level: 'advanced', group: 'Shop helpers', title: 'Job time and quote',
  desc: 'Machine time and cost for a batch from each operation\'s setup and cycle time and your shop rate, plus material, outside work and tooling; a price from a markup or a margin, and the price per part at other quantities.',
  render: el => renderJobQuote(el),
  working: 'Parts made = good / (1 - scrap %), rounded up. Time = setup + parts x cycle per operation. Cost = time x rate + (material + outside) x parts made + tooling + packing. Markup: price = cost (1 + m). Margin: price = cost / (1 - m).',
  source: 'Shop arithmetic; every rate, time and percentage is yours. Markup and margin as defined in core/src/quote.rs.',
});
TOOLS.push({
  id: 'cutlog', level: 'advanced', group: 'Shop helpers', title: 'Cut log: what worked',
  desc: 'Log the speeds, feeds and depths that worked (or did not) for a material, tool and machine, search them later, and export or import them as CSV. Kept on this device.',
  render: el => renderCutLog(el),
  working: 'Your own records; nothing is calculated.',
  source: 'Your shop.',
});
