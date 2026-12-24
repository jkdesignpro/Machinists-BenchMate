// SPDX-License-Identifier: AGPL-3.0-or-later
// G71 profile from a drawing: the panel above the inputs of the G71 / G70 page. The DXF is read and the
// profile found in the Rust core (core/src/turnprofile.rs); this file only shows the choices and the report.
const TPU = { loaded: false, name: '', inch: false, unitsKnown: true, layers: [], rep: [], layer: -1, front: 0, centre: '', stop: '', bridge: 1, fit: '', err: '', notes: [], sys: '', bore: -1, max: NaN };

// Open a DXF text, or the sketcher's drawing when text is null.
function tpOpen(text, name) {
  const W = state.W;
  if (text === null) skEnsure();
  const lines = gsGet(W.tp_open(text === null ? 0 : gsPut(text), cyInch() ? 1 : 0)).split('\n').filter(Boolean).map(l => l.split('\t'));
  const e = lines.find(l => l[0] === 'E');
  TPU.name = name; TPU.err = ''; TPU.notes = [];
  if (e) { TPU.loaded = false; TPU.err = name + ': ' + e[1]; return false; }
  Object.assign(TPU, { loaded: true, layer: -1, front: 0, centre: '', stop: '', bridge: 1, fit: '' });
  TPU.rep = lines.filter(l => l[0] === 'R').map(l => l[1]);
  TPU.inch = lines.find(l => l[0] === 'U')[1] === 'inch';
  TPU.layers = lines.filter(l => l[0] === 'L').map(l => [+l[1], +l[2], l.slice(3).join(' ')]);
  return true;
}

// Work the profile out and put it in the page's profile box. A refused drawing leaves the box alone.
function tpApply(s) {
  if (!TPU.loaded) return;
  const n = v => (String(v).trim() === '' ? NaN : snum(v)), inch = cyInch();
  const lines = gsGet(state.W.tp_profile(TPU.layer, +s.internal, TPU.front, n(TPU.centre), n(TPU.stop), +TPU.bridge, inch ? 1 : 0, TPU.inch ? 1 : 0, +s.internal ? snum(s.stock) : NaN, n(TPU.fit) > 0 ? n(TPU.fit) : 0)).split('\n').filter(Boolean).map(l => l.split('\t'));
  TPU.sys = state.sys; TPU.bore = +s.internal; TPU.notes = []; TPU.max = NaN;
  const e = lines.find(l => l[0] === 'E');
  TPU.err = e ? e[1] : '';
  if (e) return;
  const f = v => fmt(+v, inch ? 4 : 3), u = inch ? ' in' : ' mm', c = lines.find(l => l[0] === 'C'), pts = lines.filter(l => l[0] === 'P').map(l => l[1]);
  TPU.notes.push('Centreline at Y ' + fmt(+c[1], 4) + ' in the drawing (' + c[2] + ').');
  lines.filter(l => l[0] === 'N').forEach(l => TPU.notes.push(l[1] + '.'));
  lines.filter(l => l[0] === 'B').forEach(l => TPU.notes.push('Recess from Z' + f(l[1]) + ' to Z' + f(l[2]) + ', diameter ' + f(l[3]) + u + ' at its deepest: passed over. Cut it with a grooving or profiling tool.'));
  if (pts.length > 200) TPU.err = 'The profile has ' + pts.length + ' points; a program here takes 200. If curves were drawn as short lines, give a tolerance for turning them into arcs.';
  TPU.max = Math.max(...pts.map(p => parseFloat(p)));
  s.prof = pts.join('\n');
}

function tpHtml(s) {
  const u = cyInch() ? 'in' : 'mm', du = TPU.inch ? 'in' : 'mm';
  const sel = (k, o) => '<select data-tp="' + k + '">' + o.map(([v, t]) => '<option value="' + v + '"' + (String(TPU[k]) === String(v) ? ' selected' : '') + '>' + sesc(t) + '</option>').join('') + '</select>';
  const inp = (k, ph) => '<input type="text" inputmode="decimal" data-tp="' + k + '" value="' + sesc(TPU[k]) + '" placeholder="' + ph + '" style="width:110px">';
  let h = '<details class="cysec" data-kept="1" id="tpbox"' + (TPU.loaded || TPU.err ? ' open' : '') + '><summary><span class="cysh">Profile from a drawing (DXF)</span><span class="cyst ms">' + (TPU.loaded ? sesc(TPU.name) : '') + '</span></summary><div class="cysb">' +
    '<p class="desc">Open the side view of the part, axis left to right: half or full view, section or outline. BenchMate follows the outside (or the bore, when the profile is set to Inside) and writes the points and arcs below.</p>' +
    '<div class="mfilter"><button type="button" class="btn" id="tpfile">Open DXF</button><input type="file" id="tpf" accept=".dxf,application/dxf,text/plain" hidden><button type="button" class="btn" id="tpsk" title="Uses what is drawn on the 2D sketcher page">Use the sketcher\'s drawing</button></div>';
  if (TPU.loaded) {
    h += '<div class="grid" style="margin-top:8px">' +
      sfield('Drawing is in', '<select data-tp="inch"><option value="0"' + (TPU.inch ? '' : ' selected') + '>Millimetres</option><option value="1"' + (TPU.inch ? ' selected' : '') + '>Inches</option></select>', '') +
      sfield('Layer', sel('layer', [[-1, 'All layers'], ...TPU.layers.map(l => [l[0], l[2] + ' (' + l[1] + ')'])]), '') +
      sfield('Front face (Z0)', sel('front', [[0, 'Right end of the drawing'], [1, 'Left end of the drawing'], [2, 'X0 of the drawing']]), '') +
      sfield('Centreline Y in the drawing', inp('centre', 'found'), du) +
      sfield('Stop at length from the front', inp('stop', 'whole part'), u) +
      sfield('Grooves and undercuts', sel('bridge', [[1, 'Pass over them'], [0, 'Keep them']]), '') +
      sfield('Short lines into arcs within', inp('fit', 'off'), u) + '</div>';
  }
  h += '<div id="tprep">' + tpReport(s) + '</div></div></details>';
  return h;
}

function tpReport(s) {
  if (TPU.err) return '<p class="warn">' + sesc(TPU.err.replace(/[.\s]+$/, '')) + '. The profile below was not changed.</p>';
  if (!TPU.loaded) return '';
  const st = snum(s.stock), u = cyInch() ? ' in' : ' mm', over = !+s.internal && TPU.max > st + 1e-6;
  return (over ? '<p class="warn">The part is ' + fmt(TPU.max, cyInch() ? 4 : 3) + u + ' at its largest: set the stock diameter to at least that.</p>' : '') +
    '<ul class="ms">' + [...TPU.rep, ...TPU.notes].map(n => '<li>' + sesc(n) + '</li>').join('') + '</ul><p class="ms">Compare the backplot with the drawing before you use the program. Changing a setting here writes the profile again.</p>';
}

function tpWire(el, s, redraw) {
  const go = () => { tpApply(s); redraw(); };
  // The other unit system or side was picked since the profile was written.
  if (TPU.loaded && !TPU.err && (TPU.sys !== state.sys || TPU.bore !== +s.internal)) { go(); return; }
  el.querySelector('#tpfile').onclick = () => el.querySelector('#tpf').click();
  el.querySelector('#tpf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { if (tpOpen(t, f.name)) tpApply(s); redraw(); }).catch(x => { TPU.err = f.name + ': ' + x.message; redraw(); });
  };
  el.querySelector('#tpsk').onclick = () => { if (tpOpen(null, 'Sketcher')) tpApply(s); redraw(); };
  el.querySelectorAll('[data-tp]').forEach(i => i.onchange = () => {
    const k = i.dataset.tp;
    TPU[k] = k === 'inch' ? i.value === '1' : (i.tagName === 'SELECT' ? +i.value : i.value);
    go();
  });
}
