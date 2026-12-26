'use strict';
// Vibration check (parity row U27): a typed reading, a CSV from any accelerometer or data
// logger, or this device's own motion sensor. The spectrum, band levels and peaks come from
// the Rust core (vib_* exports); this page reads the samples and draws. Baselines are kept
// on this device only (localStorage 'bm.vib.base'); nothing is sent anywhere.

const VIB = { mode: 'typed', f: 50, val: 2.8, q: 5, rpm: '', z: '', fmin: 2, fmax: '', tol: 1, unit: 0, timecol: 'auto', fs: '', dur: 10, axis: 0, base: '', name: '' };
let vibData = null;   // { source, fs, axes: [{ name, x: Float64Array }] }
let vibRec = null;    // recording state for the motion sensor
const VIB_Q = [[0, 'Acceleration, peak (m/s²)'], [1, 'Acceleration, RMS (m/s²)'], [2, 'Acceleration, peak (g)'], [3, 'Acceleration, RMS (g)'], [4, 'Velocity, peak (mm/s)'], [5, 'Velocity, RMS (mm/s)'],
  [6, 'Velocity, peak (in/s)'], [7, 'Velocity, RMS (in/s)'], [8, 'Displacement, peak (µm)'], [9, 'Displacement, peak to peak (µm)'], [10, 'Displacement, peak to peak (mil = 0.001 in)']];
const vibBases = () => { try { const a = JSON.parse(lsGet('bm.vib.base') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const vibSaveBases = a => lsSet('bm.vib.base', JSON.stringify(a.slice(-40)));

function vibStop() {
  if (!vibRec) return;
  window.removeEventListener('devicemotion', vibRec.on); clearTimeout(vibRec.timer); vibRec = null;
}

// Numbers from a CSV or text file: rows of numbers split on commas, semicolons, tabs or spaces;
// lines that are not all numbers (headers, notes) are skipped. The first header line names the columns.
function vibParse(text) {
  const rows = [], lines = text.split(/\r?\n/); let head = null;
  for (const ln of lines) {
    const t = ln.trim(); if (!t) continue;
    const parts = t.split(/[,;\t ]+/);
    const nums = parts.map(Number);
    if (nums.every(isFinite)) { if (!rows.length || nums.length === rows[0].length) rows.push(nums); }
    else if (!rows.length && !head) head = parts;
    if (rows.length >= (1 << 21)) break;
  }
  return { head, rows };
}

function renderVibCheck(el) {
  vibStop();
  const s = VIB, W = state.W;
  const draw = () => {
    const bases = vibBases();
    el.innerHTML = '<div class="mfilter"><span>Reading from:</span>' + gseg('vbmode', [['typed', 'Type it'], ['file', 'CSV file'], ['sensor', 'This device\'s sensor']], s.mode) + '</div>' +
      (s.mode === 'typed' ? '<div class="grid">' + sfield('Frequency', sinp('f', s.f, 110), 'Hz') + sfield('Reading', sinp('val', s.val, 110), '') + sfield('The reading is', gsel('q', VIB_Q, s.q), '') + '</div>' :
      '<div class="grid">' +
      (s.mode === 'file' ? sfield('File (CSV or text: time, then one to three axes)', '<input type="file" id="vbfile" accept=".csv,.txt,.tsv,text/plain,text/csv">', '') +
        sfield('First column', gsel('timecol', [['auto', 'Time in seconds if it rises steadily'], ['time', 'Time in seconds'], ['data', 'An axis (enter the sample rate)']], s.timecol), '') +
        sfield('Sample rate (if no time column)', sinp('fs', s.fs, 110), 'Hz') + sfield('Acceleration unit in the file', gsel('unit', [[0, 'm/s²'], [1, 'g']], s.unit), '') :
        sfield('Record for', gsel('dur', [[5, '5 s'], [10, '10 s'], [30, '30 s'], [60, '60 s']], s.dur), '')) +
      sfield('Spindle speed (optional, marks its harmonics)', sinp('rpm', s.rpm, 110), 'RPM') + sfield('Teeth on the cutter (optional)', sinp('z', s.z, 80), '') +
      sfield('Band from', sinp('fmin', s.fmin, 90), 'Hz') + sfield('Band to (blank = half the sample rate)', sinp('fmax', s.fmax, 90), 'Hz') + sfield('Harmonic tolerance', sinp('tol', s.tol, 80), 'Hz') + '</div>' +
      (s.mode === 'sensor' ? '<div class="chbtns"><button class="btn" id="vbgo">' + (vibRec ? 'Stop' : 'Record') + '</button><span class="chstat" id="vbstat">Lay the device flat on the machine (spindle housing, head or carriage), the same place each time, and keep your hands off it.</span></div>' : '')) +
      '<div id="vbres"></div><div id="vbspec"></div><div id="vbbase"></div>' +
      '<div class="note"><b>Compare like with like.</b> A level means little on its own: take a baseline when the machine is known to be good, then check again at the same place, the same speed and the same mounting of the sensor, and compare. ' +
      'BenchMate shows the change; it does not judge a machine against a severity chart (ISO 20816 gives zone limits for machine classes; it is not a public document, so its numbers are not here).<br>' +
      '<b>A phone\'s sensor</b> samples at about 50 to 100 times a second, so it only sees up to half that (25 to 50 Hz): enough for imbalance at low spindle speeds and for before-and-after checks, not for bearings or tooth passing. Use an accelerometer or data logger and its CSV for those. ' +
      'Everything stays on this device.</div>';
    el.querySelectorAll('#vbmode button').forEach(b => b.onclick = () => { if (b.dataset.v !== s.mode) { vibStop(); s.mode = b.dataset.v; draw(); } });
    gbind(el, s, () => calc());
    const f = $('#vbfile', el);
    if (f) f.onchange = async () => {
      const file = f.files && f.files[0]; if (!file) return;
      const p = vibParse(await file.text());
      vibLoad(p, file.name); calc();
    };
    const go = $('#vbgo', el); if (go) go.onclick = () => { if (vibRec) { vibFinish(); } else record(); };
    calc();
  };
  // The parsed file into axes: the first column is time when it rises steadily (or when told so).
  function vibLoad(p, name) {
    const rows = p.rows; if (rows.length < 16) { vibData = { err: 'Too few rows of numbers in ' + name + ' (' + rows.length + '). At least 16 are needed; a few thousand is better.' }; return; }
    const cols = rows[0].length; let tcol = false;
    if (s.timecol === 'time') tcol = cols > 1;
    else if (s.timecol === 'auto' && cols > 1) { tcol = true; for (let i = 1; i < rows.length; i++) if (!(rows[i][0] > rows[i - 1][0])) { tcol = false; break; } }
    const fs = tcol ? (rows.length - 1) / (rows[rows.length - 1][0] - rows[0][0]) : snum(s.fs);
    const axes = [];
    for (let c = tcol ? 1 : 0; c < Math.min(cols, tcol ? 4 : 3); c++) axes.push({ name: (p.head && p.head[c]) || ['X', 'Y', 'Z'][axes.length], x: Float64Array.from(rows, r => r[c]) });
    vibData = { source: 'file', file: name, fs, axes, rows: rows.length, tcol, err: tcol || fs > 0 ? '' : 'No time column was found: enter the sample rate.' };
  }
  async function record() {
    const stat = $('#vbstat', el), say = (t, err) => { if (stat) { stat.textContent = t; stat.classList.toggle('err', !!err); } };
    if (typeof DeviceMotionEvent === 'undefined') { say('This device or browser has no motion sensor for web pages. Use a CSV from an accelerometer, or type a reading.', true); return; }
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      try { if (await DeviceMotionEvent.requestPermission() !== 'granted') { say('Motion sensor permission was refused. Allow it in the browser settings and try again.', true); return; } }
      catch (e) { say('The browser would not ask for motion sensor permission' + (e && e.message ? ': ' + e.message : '') + '.', true); return; }
    }
    const R = { t: [], x: [], y: [], z: [], grav: false };
    R.on = e => {
      const a = e.acceleration && e.acceleration.x !== null ? e.acceleration : e.accelerationIncludingGravity;
      if (!a || a.x === null) return;
      if (a !== e.acceleration) R.grav = true;
      R.t.push(performance.now() / 1000); R.x.push(a.x); R.y.push(a.y); R.z.push(a.z);
    };
    vibRec = R; window.addEventListener('devicemotion', R.on);
    say('Recording for ' + s.dur + ' s...'); const go = $('#vbgo', el); if (go) go.textContent = 'Stop';
    R.timer = setTimeout(vibFinish, s.dur * 1000);
    setTimeout(() => { if (vibRec === R && R.t.length < 2) { vibStop(); say('No readings came from the motion sensor. Desktop computers usually have none; on a phone, the page needs https.', true); const g = $('#vbgo', el); if (g) g.textContent = 'Record'; } }, 1500);
  }
  function vibFinish() {
    const R = vibRec; vibStop(); if (!R || !el.isConnected) return;
    const n = R.t.length, fs = n > 1 ? (n - 1) / (R.t[n - 1] - R.t[0]) : NaN;
    vibData = n >= 16 ? { source: 'sensor', fs, rows: n, grav: R.grav, axes: [['X', R.x], ['Y', R.y], ['Z', R.z]].map(([name, a]) => ({ name, x: Float64Array.from(a) })) } : { err: 'Only ' + n + ' readings came in. Record for longer.' };
    s.unit = 0; draw();
  }
  // One axis through the core: band levels, the spectrum and its peaks.
  function analyse(ax, fs) {
    const n = ax.x.length, ptr = W.vib_alloc(n);
    new Float64Array(W.memory.buffer, ptr, n).set(ax.x);
    const fmin = snum(s.fmin) > 0 ? snum(s.fmin) : 0, fmax = snum(s.fmax) > fmin ? Math.min(snum(s.fmax), fs / 2) : fs / 2;
    const bins = W.vib_analyse(n, fs, vibData.source === 'file' ? +s.unit : 0, Math.min(8192, Math.max(64, Math.floor(n / 4))), fmin, fmax);
    const r = { bins, a: W.vib_result(0), v: W.vib_result(1), all: W.vib_result(2), df: W.vib_result(3), segs: W.vib_result(4), fmin, fmax };
    const rpm = snum(s.rpm) > 0 ? snum(s.rpm) : 0, k = bins ? W.vib_peaks(Math.max(fmin, r.df), fmax, rpm, snum(s.tol) >= 0 ? snum(s.tol) : 1, 5) : 0;
    r.peaks = []; for (let i = 0; i < k; i++) r.peaks.push({ f: W.list_out(4 * i), a: W.list_out(4 * i + 1), v: W.list_out(4 * i + 2), h: W.list_out(4 * i + 3) });
    r.mag = []; for (let i = 0; i < bins; i++) r.mag.push(W.vib_bin(i));
    return r;
  }
  function spectrumSvg(r, fs, name) {
    const Wd = 760, Hd = 200, L = 40, Rr = 10, T = 22, B = 26, fmin = r.fmin, fmax = r.fmax;
    const i0 = Math.max(1, Math.floor(fmin / r.df)), i1 = Math.min(r.bins - 1, Math.ceil(fmax / r.df)); if (i1 <= i0) return '';
    let mx = 1e-15; for (let i = i0; i <= i1; i++) mx = Math.max(mx, r.mag[i]);
    const X = f => L + (f - fmin) / (fmax - fmin) * (Wd - L - Rr), Y = db => T + (-db) / 60 * (Hd - T - B);
    const step = Math.max(1, Math.floor((i1 - i0) / 700)); let path = '';
    for (let i = i0; i <= i1; i += step) { let m = 0; for (let j = i; j < Math.min(i + step, i1 + 1); j++) m = Math.max(m, r.mag[j]); path += (path ? 'L' : 'M') + X(i * r.df).toFixed(1) + ' ' + Y(Math.max(-60, 20 * Math.log10(m / mx))).toFixed(1); }
    let g = '<path class="ax" d="M' + L + ' ' + (Hd - B) + 'H' + (Wd - Rr) + 'M' + L + ' ' + T + 'V' + (Hd - B) + '"/>';
    const span = fmax - fmin, tick = Math.pow(10, Math.floor(Math.log10(span / 5))), tk = span / tick > 10 ? tick * 2 : tick;
    for (let f = Math.ceil(fmin / tk) * tk; f <= fmax; f += tk) g += '<text x="' + X(f).toFixed(1) + '" y="' + (Hd - 8) + '" text-anchor="middle">' + +f.toPrecision(4) + '</text>';
    [0, -20, -40, -60].forEach(db => { g += '<text x="' + (L - 4) + '" y="' + (Y(db) + 3).toFixed(1) + '" text-anchor="end">' + db + '</text>'; });
    const rpm = snum(s.rpm); if (rpm > 0) for (let f = rpm / 60; f <= fmax; f += rpm / 60) if (f >= fmin) g += '<path class="hm" d="M' + X(f).toFixed(1) + ' ' + T + 'V' + (Hd - B) + '"/>';
    g += '<path class="ln" d="' + path + '"/>';
    r.peaks.forEach(p => { g += '<circle class="pk" cx="' + X(p.f).toFixed(1) + '" cy="' + Y(Math.max(-60, 20 * Math.log10(p.a / mx))).toFixed(1) + '" r="3.5"/>'; });
    return '<svg class="spec" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Vibration spectrum, axis ' + sesc(name) + '"><text x="' + L + '" y="13">Axis ' + sesc(name) + ': dB (top = 0), Hz across; dashed: spindle harmonics; dots: largest peaks</text>' + g + '</svg>';
  }
  function calc() {
    const out = $('#vbres', el), sp = $('#vbspec', el), bx = $('#vbbase', el); if (!out) return;
    sp.innerHTML = ''; bx.innerHTML = '';
    if (s.mode === 'typed') {
      const f = snum(s.f), v = snum(s.val);
      if (!(f > 0 && isFinite(v))) { out.innerHTML = '<div class="res">' + stable('Sine vibration', [['Enter the frequency and the reading', '', '']]) + '</div>'; return; }
      const rows = VIB_Q.map(([q, n]) => [n.replace(/ \(.*\)$/, ''), fmt(W.sine_vib(v, +s.q, f, q), 4), (n.match(/\(([^)]+)\)$/) || ['', ''])[1]]);
      out.innerHTML = '<div class="res">' + stable('A sine vibration at ' + fmt(f, 2) + ' Hz', rows) + '<p class="desc">Working: velocity = acceleration / (2 pi f), displacement = velocity / (2 pi f); RMS = peak / sqrt 2; peak to peak = 2 x peak; 1 g = 9.80665 m/s². These hold for one frequency (a pure sine); a mixed signal needs the spectrum.</p></div>';
      baseUi({ source: 'typed', fs: 0, rpm: snum(s.rpm), fmin: f, fmax: f, axes: [{ name: 'Reading', a: W.sine_vib(v, +s.q, f, 1), v: W.sine_vib(v, +s.q, f, 5) }] });
      return;
    }
    if (s.mode === 'file' && vibData && vibData.source === 'file' && !vibData.tcol && !(vibData.fs > 0) && snum(s.fs) > 0) { vibData.fs = snum(s.fs); vibData.err = ''; }
    if (!vibData || (vibData.source && vibData.source !== s.mode)) { out.innerHTML = '<div class="res"><div class="h">' + (s.mode === 'file' ? 'Open a CSV file' : 'Record a reading') + '</div></div>'; return; }
    if (vibData.err) { out.innerHTML = '<div class="res"><span class="warn">' + sesc(vibData.err) + '</span></div>'; return; }
    const fs = vibData.fs, res = vibData.axes.map(ax => ({ name: ax.name, r: analyse(ax, fs) }));
    if (!res.length || !res[0].r.bins) { out.innerHTML = '<div class="res"><span class="warn">Too few samples for a spectrum.</span></div>'; return; }
    const r0 = res[0].r, z = Math.round(snum(s.z)), rpm = snum(s.rpm);
    const info = fmt(vibData.rows, 0) + ' samples at ' + fmt(fs, fs < 200 ? 1 : 0) + ' Hz (' + fmt(vibData.rows / fs, 1) + ' s); spectrum ' + fmt(r0.df, 3) + ' Hz per line, ' + fmt(r0.segs, 0) + ' segments averaged; band ' + fmt(r0.fmin, 1) + ' to ' + fmt(r0.fmax, 1) + ' Hz.' + (vibData.grav ? ' This device only gives acceleration with gravity: the steady part is removed, but tilting the device during the recording adds to the level.' : '');
    out.innerHTML = '<div class="res"><div class="h">Levels in the band, each axis</div><table><tr><td class="ms">Axis</td><td class="ms">Velocity RMS</td><td class="ms">Acceleration RMS</td><td class="ms">Acceleration RMS, all frequencies</td></tr>' +
      res.map(x => '<tr><td><b>' + sesc(x.name) + '</b></td><td class="v">' + fmt(x.r.v, 3) + ' mm/s <span class="ms">' + fmt(W.sine_vib(x.r.v, 5, 100, 7), 4) + ' in/s</span></td><td class="v">' + fmt(x.r.a, 4) + ' m/s² <span class="ms">' + fmt(W.sine_vib(x.r.a, 1, 100, 3), 4) + ' g</span></td><td class="v">' + fmt(x.r.all, 4) + ' m/s²</td></tr>').join('') + '</table>' +
      '<p class="desc">' + sesc(info) + '</p>' +
      (rpm > 0 ? '<p class="desc">Spindle ' + fmt(rpm / 60, 2) + ' Hz' + (z >= 1 ? ', tooth passing ' + fmt(W.tooth_pass_hz(rpm, z), 2) + ' Hz' : '') + '.</p>' : '') + '</div>';
    const ai = Math.min(res.length - 1, Math.max(0, +s.axis || 0)), cur = res[ai];
    sp.innerHTML = (res.length > 1 ? '<div class="mfilter"><span>Spectrum of axis:</span>' + gseg('vbaxis', res.map((x, i) => [i, sesc(x.name)]), ai) + '</div>' : '') + spectrumSvg(cur.r, fs, cur.name) +
      '<div class="res"><div class="h">Largest peaks, axis ' + sesc(cur.name) + '</div><table><tr><td class="ms">Frequency</td><td class="ms">Velocity, peak</td><td class="ms">Acceleration, peak</td><td class="ms">What it may be</td></tr>' +
      (cur.r.peaks.length ? cur.r.peaks.map(p => '<tr><td class="v">' + fmt(p.f, 2) + ' Hz <span class="ms">' + fmt(p.f * 60, 0) + ' per min</span></td><td class="v">' + fmt(p.v, 3) + ' mm/s</td><td class="v">' + fmt(p.a, 4) + ' m/s²</td><td>' +
        (p.h ? (p.h === 1 ? '1 x spindle: imbalance or a bent part' : p.h === 2 ? '2 x spindle: misalignment or looseness' : p.h + ' x spindle') + (z >= 1 && p.h % z === 0 ? ' (tooth passing' + (p.h / z > 1 ? ' x ' + p.h / z : '') + ')' : '') : '<span class="ms">not a spindle harmonic</span>') + '</td></tr>').join('') : '<tr><td colspan="4">No clear peak in the band.</td></tr>') +
      '</table><p class="desc">"What it may be" is the usual first suspect for a peak at that multiple of the spindle speed, not a diagnosis. Peaks within the harmonic tolerance of a multiple of the spindle frequency are matched.</p></div>';
    $$('#vbaxis button', sp).forEach(b => b.onclick = () => { s.axis = +b.dataset.v; calc(); });
    baseUi({ source: vibData.source, fs, rpm, fmin: r0.fmin, fmax: r0.fmax, axes: res.map(x => ({ name: x.name, a: x.r.a, v: x.r.v })) });
  }
  // Save this reading as a baseline, or compare it with one saved before.
  function baseUi(now) {
    const bx = $('#vbbase', el), bases = vibBases(); if (!bx) return;
    const sel = bases.find(b => b.id === s.base);
    let h = '<div class="res"><div class="h">Baseline</div><div class="grid">' + sfield('Name for this reading', '<input type="text" id="vbname" value="' + sesc(s.name) + '" placeholder="e.g. Mill 1, head, 3000 rpm" style="width:240px">', '') +
      '<div class="f"><span>&nbsp;</span><div class="row"><button class="btn sm" id="vbsave">Save as a baseline</button></div></div>' +
      (bases.length ? sfield('Compare with', '<select id="vbpick"><option value="">Pick a baseline...</option>' + bases.slice().reverse().map(b => '<option value="' + sesc(b.id) + '"' + (b.id === s.base ? ' selected' : '') + '>' + sesc(b.name + ' (' + b.date + ')') + '</option>').join('') + '</select>', '') : '') + '</div>';
    if (sel) {
      const warn = [];
      if (sel.source !== now.source) warn.push('the baseline came from ' + sel.source + ', this reading from ' + now.source);
      if ((sel.rpm > 0 || now.rpm > 0) && !(Math.abs((sel.rpm || 0) - (now.rpm || 0)) <= 0.02 * Math.max(sel.rpm || 0, now.rpm || 0))) warn.push('the spindle speed differs (' + (sel.rpm || 'none') + ' and ' + (now.rpm || 'none') + ' rpm)');
      if (Math.abs(sel.fmin - now.fmin) > 0.01 || Math.abs(sel.fmax - now.fmax) > 0.01) warn.push('the band differs (' + fmt(sel.fmin, 1) + ' to ' + fmt(sel.fmax, 1) + ' Hz and ' + fmt(now.fmin, 1) + ' to ' + fmt(now.fmax, 1) + ' Hz)');
      h += '<table><tr><td class="ms">Axis</td><td class="ms">Baseline velocity RMS</td><td class="ms">Now</td><td class="ms">Change</td></tr>' + now.axes.map(a => {
        const b = sel.axes.find(x => x.name === a.name); if (!b) return '<tr><td>' + sesc(a.name) + '</td><td colspan="3" class="ms">not in the baseline</td></tr>';
        const db = W.level_change_db(a.v, b.v);
        return '<tr><td><b>' + sesc(a.name) + '</b></td><td class="v">' + fmt(b.v, 3) + ' mm/s</td><td class="v">' + fmt(a.v, 3) + ' mm/s</td><td class="v">' + (isFinite(db) ? (db >= 0 ? '+' : '') + fmt(db, 1) + ' dB <span class="ms">(x ' + fmt(a.v / b.v, 2) + ')</span>' : '-') + '</td></tr>';
      }).join('') + '</table>' + (warn.length ? '<p class="warn">Not like with like: ' + sesc(warn.join('; ')) + '.</p>' : '<p class="desc">+6 dB is twice the level, +20 dB ten times. A change is a reason to look, not a verdict.</p>') +
        '<p><button class="btn sm" id="vbdel">Delete this baseline</button></p>';
    }
    bx.innerHTML = h + '</div>';
    $('#vbname', bx).oninput = e => { s.name = e.target.value; };
    $('#vbsave', bx).onclick = () => {
      if (!now.axes.every(a => isFinite(a.v))) { toast('Nothing to save yet'); return; }
      const d = new Date(), b = { id: 'b' + d.getTime(), name: s.name || 'Reading', date: d.toISOString().slice(0, 10), source: now.source, fs: now.fs, rpm: now.rpm || 0, fmin: now.fmin, fmax: now.fmax, axes: now.axes };
      vibSaveBases(bases.concat(b)); s.base = b.id; toast('Baseline saved on this device'); baseUi(now);
    };
    const pk = $('#vbpick', bx); if (pk) pk.onchange = () => { s.base = pk.value; baseUi(now); };
    const del = $('#vbdel', bx); if (del) del.onclick = () => { vibSaveBases(bases.filter(b => b.id !== s.base)); s.base = ''; baseUi(now); };
  }
  draw();
}

TOOLS.push({
  id: 'vibcheck', level: 'advanced', group: 'Machine checks', title: 'Vibration check',
  desc: 'Vibration level and peaks from this device\'s motion sensor, a CSV from any accelerometer or data logger, or a typed reading; compared with a baseline you took the same way. Everything stays on this device.',
  render: el => renderVibCheck(el),
  working: 'Sine: v = a / (2 pi f), d = v / (2 pi f), RMS = peak / sqrt 2. Spectrum: Hann window, segments averaged (Welch); band RMS = sqrt(sum of A² / 2 / 1.5) over the lines in the band, velocity from each line\'s acceleration / (2 pi f). Change = 20 log10(now / baseline) dB.',
  source: 'Sine relations: Newport (vibration unit conversion) and Arup (Strutt vibration converter); worked values: The Modal Shop (159.2 Hz and 61.4 Hz). Hann window noise bandwidth 1.5 lines: Heinzel, Ruediger and Schilling (2002) and Harris (1978). See docs/sources.md.',
});
