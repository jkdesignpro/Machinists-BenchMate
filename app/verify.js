'use strict';
// Verification: BenchMate's own calculations run on the inputs of published worked examples and
// tables, compared with the published answers, live in the browser.
//
//  - Worked examples (t.proof in the tool files) run through proofRun (app.js) on tools with inputs.
//  - Reference checks (REFCHECKS below) are for the tools that draw their own page. Each one calls
//    the same functions and data the page uses and compares with published values.
//
// A check row is [what, published value, BenchMate value, tolerance]. pubs is the number of
// independent publishers that print the value (1 = one publisher, to be verified by a second).
// known: a published value that a second standard prints differently; both are shown side by side.
// No formulas here: every BenchMate value comes from the core (state.W) or the page's own lookup.

const VQUIET = () => document.createElement('div'); // loadRef writes its error into an element
// The value the thread data page shows for a published limit: the published value where two
// publishers agree, otherwise the ISO 965-1 formula (the same rule as renderThreadData).
function vThreadShown(R, cls, key, i, formula) {
  const p = ((R.threads.limits[cls] || {})[key] || [])[i];
  return p && p.status === 'confirmed' ? p.value : formula;
}
function vFit(R, W, size, letter, grade, hole, which) {
  const c = iso286Class(R.iso286, W, size, letter, grade, hole);
  return c.err ? NaN : which ? c.lo : c.up;
}
function vHard(R, W, from, x, to) {
  const T = R.hardness, b = hardBracket(T, from, x);
  if (!b.lo || !b.lo.r[to] || !b.hi.r[to] || b.lo.r[to].status !== 'confirmed' || b.hi.r[to].status !== 'confirmed') return NaN;
  return W.lerp(x, b.lo.x, b.lo.r[to].value, b.hi.x, b.hi.r[to].value);
}
// Steel bar weight per foot (lb) at a density given in lb/ft3, through the weight page's functions.
const LBFT3 = 16.018463374, LB = 0.45359237;
const vBarLbFt = (W, shape, sizeIn, lbft3) => W.mass_metric_kg(W.stock_area(shape, sizeIn * 25.4, 0), 304.8, lbft3 * LBFT3) / LB;

const REFCHECKS = [
  { tool: 'threaddata', name: 'M10 x 1.5 external thread, class 6g', unit: 'mm', pubs: 3,
    source: 'AmesWeb, metric external thread dimensions chart (amesweb.info/Screws/metric-external-thread-dimensions-chart.aspx); Bossard, F-079 ISO metric thread tolerances (bossard.com); Wikipedia, ISO 965 (en.wikipedia.org/wiki/ISO_965).',
    run: (W, R) => ['Major diameter max', 'Major diameter min', 'Pitch diameter max', 'Pitch diameter min'].map((l, i) =>
      [l, [9.968, 9.732, 8.994, 8.862][i], vThreadShown(R, '6g', 'M10x1.5', i, W.iso965_limit(10, 1.5, 6, 3, i)), 0.0005]) },
  { tool: 'threaddata', name: 'M10 x 1.5 internal thread, class 6H', unit: 'mm', pubs: 1,
    source: 'Bossard, F-079 ISO metric thread tolerances (bossard.com).',
    note: 'The ISO 965-1 formula rounds the pitch diameter tolerance TD2 to 170 um here (pitch diameter max 9.196); the published tables print 180 um (9.206). The page shows the published value and says what the formula gives.',
    run: (W, R) => [['Pitch diameter min', 9.026, 0, 3], ['Pitch diameter max', 9.206, 1, 2], ['Minor diameter min', 8.376, 2, 5], ['Minor diameter max', 8.676, 3, 4]].map(([l, v, i, w]) =>
      [l, v, vThreadShown(R, '6H', 'M10x1.5', i, W.iso965_limit(10, 1.5, 6, 12, w)), 0.0005]) },
  { tool: 'threaddata', name: '1/4-20 UNC, class 2A', unit: 'in', pubs: 1,
    source: 'efunda, Unified screw threads (efunda.com/designstandards/screws/unified.cfm).',
    run: W => [['Major diameter max', 0.2489, 0], ['Major diameter min', 0.2408, 1], ['Pitch diameter max', 0.2164, 2], ['Pitch diameter min', 0.2127, 3]].map(([l, v, w]) => [l, v, W.un_limit(0.25, 0.05, 2, w), 0.00005]) },
  { tool: 'threaddata', name: '1/4-20 UNC, class 2B', unit: 'in', pubs: 4,
    source: 'efunda, Unified screw threads; the pitch diameter also in Vermont Gage, standard pitch diameter chart (catalogue p. 17), OSG (tap limits) and C&W Manufacturing (unified thread calculator).',
    note: 'Tolerances are kept to six decimals and only the limits are rounded to four (the rule C&W Manufacturing states). The maximum pitch diameter is then exactly 0.222350, printed as 0.2224: BenchMate rounds an exact half to the even digit, which is what the printed tables show. It gave 0.2223 before 0.9.0.',
    run: W => [['Major diameter min', 0.25, 1], ['Pitch diameter max', 0.2224, 2], ['Pitch diameter min', 0.2175, 3], ['Minor diameter max', 0.207, 7], ['Minor diameter min', 0.196, 6]].map(([l, v, w]) => [l, v, W.un_limit(0.25, 0.05, 12, w), 0.00005]) },
  { tool: 'threaddata', name: '2-4 1/2 UNC, class 2A', unit: 'in', pubs: 1,
    source: 'American Fastener, Cap screws (class 2A limits).',
    note: 'The tolerance, 0.0095, times 0.3 is an allowance of exactly 0.00285: the table prints 0.0029, BenchMate gives 0.0028, and the limits move with it by 0.0001 in. The same rule gives the printed 0.0016 for 5/8-11 (exactly 0.00165), so no single rounding rule fits both rows.',
    run: W => [['Major diameter max', 1.9971, 0], ['Major diameter min', 1.9751, 1], ['Pitch diameter max', 1.8528, 2], ['Pitch diameter min', 1.8433, 3]].map(([l, v, w]) => [l, v, W.un_limit(2, 1 / 4.5, 2, w), 0.00005, 'an exact half that no single rounding rule fits']) },
  { tool: 'bolttorque', name: 'SAE Grade 5 and 8 coarse bolts: clamp load and torque', unit: '', pubs: 1,
    source: 'Fastenal, "Torque-Tension Relationship, ASTM A307 Grade A, SAE J429 Grade 5 and 8 ... Coarse Thread", January 2016 (fastenal.com): clamp load 75 % of proof load, T = K D F with K 0.20 dry and 0.15 lubricated.',
    run: (W, R) => [['g5', 'Grade 5', 0.25, 20, '1/4-20', 2029, 8.5, 6.3], ['g5', 'Grade 5', 0.375, 16, '3/8-16', 4940, 30.9, 23.2], ['g5', 'Grade 5', 0.5, 13, '1/2-13', 9046, 75.4, 56.5], ['g5', 'Grade 5', 0.75, 10, '3/4-10', 21322, 267, 200],
      ['g8', 'Grade 8', 0.25, 20, '1/4-20', 2864, 11.9, 8.9], ['g8', 'Grade 8', 0.375, 16, '3/8-16', 6974, 43.6, 32.7], ['g8', 'Grade 8', 0.5, 13, '1/2-13', 12771, 106.4, 79.8], ['g8', 'Grade 8', 0.75, 10, '3/4-10', 30101, 376, 282]].flatMap(([g, gn, d, tpi, nm, clamp, dry, lub]) => {
      const F = W.preload_from_proof(W.stress_area(d * IN_MM, IN_MM / tpi, 1), saeRow(R.fasteners, g, d).sp.value * PSI_MPA, 75), T = k => W.torque_from_nut_factor(k, F, d * IN_MM) / 1000 / NM_LBFT;
      return [[nm + ' ' + gn + ', clamp load (lbf)', clamp, F / LBF_N, clamp * 0.001], [nm + ' ' + gn + ', torque dry (lbf ft)', dry, T(0.2), dry > 100 ? 0.6 : 0.08], [nm + ' ' + gn + ', torque lubricated (lbf ft)', lub, T(0.15), lub > 100 ? 0.6 : 0.08]]; }) },
  { tool: 'bolttorque', name: 'Metric classes 8.8, 10.9 and 12.9: clamp load, and torque for M10', unit: '', pubs: 1,
    source: 'Fastenal, "Torque-Tension Relationship for Metric Fasteners", January 2016 (fastenal.com): clamp load 75 % of proof load, T = K D F.',
    run: (W, R) => {
      const F = (cls, d, p) => W.preload_from_proof(W.stress_area(d, p, 0), isoClassRow(R.fasteners, cls, d).sp.value, 75), T = (k, f) => W.torque_from_nut_factor(k, f, 10) / 1000 / NM_LBFT;
      return [['8.8', 6, 1, 1968], ['10.9', 6, 1, 2816], ['12.9', 6, 1, 3291], ['8.8', 10, 1.5, 5671], ['10.9', 10, 1.5, 8115], ['12.9', 10, 1.5, 9484], ['8.8', 16, 2, 15320], ['10.9', 16, 2, 21924], ['12.9', 16, 2, 25622], ['8.8', 20, 2.5, 24763], ['10.9', 20, 2.5, 34256], ['12.9', 20, 2.5, 40034]]
        .map(([c, d, p, v]) => ['M' + d + ' ' + c + ', clamp load (lbf)', v, F(c, d, p) / LBF_N, v * 0.001])
        .concat([['8.8', 37.2, 27.9], ['10.9', 53.2, 39.9], ['12.9', 62.2, 46.7]].flatMap(([c, dry, lub]) => [['M10 ' + c + ', torque dry (lbf ft)', dry, T(0.2, F(c, 10, 1.5)), 0.08], ['M10 ' + c + ', torque lubricated (lbf ft)', lub, T(0.15, F(c, 10, 1.5)), 0.08]])); } },
  { tool: 'bolttorque', name: 'VDI 2230 torque table at friction 0.12', unit: 'N m', pubs: 1,
    source: 'Technical information "Screws and nuts", pp. 1287 to 1288 (marek.eu), VDI 2230 table for a friction of 0.12 in the thread and under the head.',
    note: 'The head size behind the table is not printed. BenchMate uses the ISO 272 width across flats and the ISO 273 medium hole, so the tolerance here is 2.5 %.',
    run: W => [['M8 8.8 at 17.2 kN', 23.1, 8, 1.25, 13, 9, 17.2], ['M10 8.8 at 27.3 kN', 46, 10, 1.5, 16, 11, 27.3], ['M12 8.8 at 39.9 kN', 80, 12, 1.75, 18, 13.5, 39.9], ['M16 8.8 at 75.3 kN', 194, 16, 2, 24, 17.5, 75.3], ['M10 10.9 at 40.2 kN', 68, 10, 1.5, 16, 11, 40.2]].map(([l, nm, d, p, s, dh, kn]) =>
      [l, nm, W.tightening_torque(kn * 1000, p, W.thread_basic_pitch_dia(d, p), 0.12, W.bearing_mean_dia(s, dh), 0.12) / 1000, nm * 0.025]) },
  { tool: 'fits', name: '40 mm H7/g6 (a clearance fit)', unit: 'um', pubs: 2,
    source: 'Roymech, how to use ISO tolerances (roymech.co.uk/Useful_Tables/ISO_Tolerances/how-to-use-iso-tolerances/); Wikipedia, Engineering fit (en.wikipedia.org/wiki/Slip_fit) prints H7 for 50 mm, the same size step (30 to 50 mm).',
    run: (W, R) => [['H7 hole upper deviation', 25, vFit(R, W, 40, 'H', 7, true, 0)], ['H7 hole lower deviation', 0, vFit(R, W, 40, 'H', 7, true, 1)],
      ['g6 shaft upper deviation', -9, vFit(R, W, 40, 'g', 6, false, 0)], ['g6 shaft lower deviation', -25, vFit(R, W, 40, 'g', 6, false, 1)]].map(r => r.concat(0.5)) },
  { tool: 'fits', name: '50 mm H8/f7, H7/k6 and H7/p6', unit: 'um', pubs: 1,
    source: 'Wikipedia, Engineering fit (en.wikipedia.org/wiki/Slip_fit), worked examples.',
    run: (W, R) => [['H8 upper', 39, vFit(R, W, 50, 'H', 8, true, 0)], ['f7 upper', -25, vFit(R, W, 50, 'f', 7, false, 0)], ['f7 lower', -50, vFit(R, W, 50, 'f', 7, false, 1)],
      ['k6 upper', 18, vFit(R, W, 50, 'k', 6, false, 0)], ['k6 lower', 2, vFit(R, W, 50, 'k', 6, false, 1)], ['p6 upper', 42, vFit(R, W, 50, 'p', 6, false, 0)], ['p6 lower', 26, vFit(R, W, 50, 'p', 6, false, 1)]].map(r => r.concat(0.5)) },
  { tool: 'fits', name: '110 mm H11 and e9, 300 mm K7, 1300 mm E7 and e7', unit: 'um', pubs: 1,
    source: 'Roymech, how to use ISO tolerances, worked examples.',
    run: (W, R) => [['110 H11 upper', 220, vFit(R, W, 110, 'H', 11, true, 0)], ['110 e9 upper', -72, vFit(R, W, 110, 'e', 9, false, 0)], ['110 e9 lower', -159, vFit(R, W, 110, 'e', 9, false, 1)],
      ['300 K7 upper', 16, vFit(R, W, 300, 'K', 7, true, 0)], ['300 K7 lower', -36, vFit(R, W, 300, 'K', 7, true, 1)],
      ['1300 E7 upper', 345, vFit(R, W, 1300, 'E', 7, true, 0)], ['1300 E7 lower', 220, vFit(R, W, 1300, 'E', 7, true, 1)], ['1300 e7 upper', -220, vFit(R, W, 1300, 'e', 7, false, 0)], ['1300 e7 lower', -345, vFit(R, W, 1300, 'e', 7, false, 1)]].map(r => r.concat(0.5)) },
  { tool: 'hardness', name: 'HRC 30, 40, 50 and 60 in Vickers and Rockwell A', unit: '', pubs: 1,
    source: 'Mitutoyo, hardness conversion chart, Bulletin 2059(2) (mitutoyo.com) and the same chart at web.mst.edu. Mitutoyo says its values are consistent with ASTM E140 and A370; BenchMate\'s table is ISO 18265 (Optimas and Bossard), a different standard, so small differences are expected.',
    run: (W, R) => [[30, 302, 65.3], [40, 392, 70.4], [50, 513, 75.9], [60, 697, 81.2]].flatMap(([c, hv, hra]) => [
      ['HRC ' + c + ' in HV', hv, vHard(R, W, 'hrc', c, 'hv'), 2], ['HRC ' + c + ' in HRA', hra, vHard(R, W, 'hrc', c, 'hra'), 0.3]]) },
  { tool: 'hardness', name: 'HRC 30, 40 and 50 in Brinell', unit: 'HB', pubs: 1,
    source: 'Mitutoyo, hardness conversion chart (ASTM E140 based); BenchMate: ISO 18265.',
    run: (W, R) => [['HRC 30 in HB', 286, vHard(R, W, 'hrc', 30, 'hb'), 2], ['HRC 40 in HB', 371, vHard(R, W, 'hrc', 40, 'hb'), 2],
      ['HRC 50 in HB', 481, vHard(R, W, 'hrc', 50, 'hb'), 2, 'ISO 18265 and ASTM E140 print different Brinell values here (about 1.4 % apart). Both are approximate conversions; use the standard your drawing names.']] },
  { tool: 'weight', name: 'Steel bar per foot at 489.6 lb/ft3', unit: 'lb/ft', pubs: 2,
    source: 'Carpenter Technology, weight of bar steel per lineal foot (carpentertechnology.com); PMPA, CC-106 weights of bars (pmpa.org): round D2 x 2.670, square 3.4, hexagon (across flats) 2.9445. Carpenter prints the hexagon as 2.945, the same value to four figures.',
    run: W => [['Round 1 in', 2.670, vBarLbFt(W, 1, 1, 489.6), 0.0005], ['Square 1 in', 3.400, vBarLbFt(W, 3, 1, 489.6), 0.0005], ['Hexagon 1 in across flats', 2.9445, vBarLbFt(W, 2, 1, 489.6), 0.00005],
      ['Round 1/2 in (Carpenter)', 0.6676, vBarLbFt(W, 1, 0.5, 489.6), 0.0001], ['Round 2 in (Carpenter)', 10.68, vBarLbFt(W, 1, 2, 489.6), 0.005]] },
  { tool: 'sinebar', name: 'Gauge block height on a 5 in sine bar', unit: 'in', pubs: 1,
    source: 'LibreTexts, Manufacturing Processes 4-5, Unit 3: Sine Bar, table 1 and examples (workforce.libretexts.org).',
    run: W => [[5, 0.4358], [10, 0.8682], [13, 1.124], [15, 1.2941], [20, 1.7101], [25, 2.1131], [30, 2.5], [35, 2.8679], [40, 3.2139], [45, 3.5355], [50, 3.8302], [55, 4.0958], [60, 4.3301]].map(([a, h]) =>
      [a + ' deg', h, W.sine_bar_height(5, a), a === 13 ? 0.001 : 0.00005]),
    note: 'The 13 degree example is printed to three places (1.124); the rest of the table to four.' },
  { tool: 'vibcheck', name: 'A sine at 159.2 Hz and at 61.4 Hz', unit: '', pubs: 2,
    source: 'The Modal Shop, why shake at 159.2 Hz (modalshop.com/rental/learn/vibration/why-shake-at-159-hz): 9.81 m/s2 is 9.81 mm/s and 9.81 um at 159.2 Hz; 1 g is 1 in/s at 61.4 Hz. Newport, vibration unit conversion (newport.com): V = 61.4 A / f (in/s, g, Hz).',
    run: W => [['9.81 m/s2 peak at 159.2 Hz, velocity peak (mm/s)', 9.81, W.sine_vib(9.81, 0, 159.2, 4), 0.01], ['9.81 m/s2 peak at 159.2 Hz, displacement peak (um)', 9.81, W.sine_vib(9.81, 0, 159.2, 8), 0.01],
      ['1 g peak at 61.4 Hz, velocity peak (in/s)', 1, W.sine_vib(1, 2, 61.4, 6), 0.001]] },
  { tool: 'vibcheck', name: 'Peak, RMS and peak to peak of a sine', unit: '', pubs: 2,
    source: 'Newport, vibration unit conversion: RMS = 0.707 x peak, peak to peak = 2 x peak. Heinzel, Ruediger and Schilling, Spectrum and spectral density estimation by the DFT (2002), eq. 14: 2 V rms = 2.828 V peak = 5.657 V peak to peak.',
    run: W => [['2 rms, as peak', 2.828, W.sine_vib(2, 1, 100, 0), 0.0005], ['1 peak, as RMS', 0.707, W.sine_vib(1, 0, 100, 1), 0.0005], ['2.828 um peak, as peak to peak', 5.657, W.sine_vib(W.sine_vib(2.8284, 8, 100, 0), 0, 100, 9), 0.0005]] },
];

// Run one reference check. Returns rows like proofRun's.
async function refRun(c) {
  const W = state.W, R = await loadRef(VQUIET());
  let rows = [];
  try { rows = c.run(W, R) || []; } catch (e) { rows = [['Check could not run: ' + e.message, NaN, NaN, 0]]; }
  return rows.map(([label, val, got, tol, known]) => {
    const ok = isFinite(got) && Math.abs(got - val) <= tol;
    return { label, unit: c.unit, val, got, tol, ok, known: !ok && known ? known : '' };
  });
}
const vBadge = r => r.ok ? '<span class="badge confirmed">Agrees</span>' : r.known ? '<span class="badge review" title="' + hesc(r.known) + '">Known difference</span>' : '<span class="badge differs">Differs</span>';
const vDp = v => { const s = String(v), i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };
const vPubs = c => c.pubs >= 2 ? '<span class="badge confirmed">' + c.pubs + ' publishers</span>' : '<span class="badge review">One publisher, to be verified</span>';
function vTable(rows) {
  return '<table class="ptab"><tr><th>Value</th><th>Published</th><th>BenchMate</th><th></th></tr>' + rows.map(r => '<tr><td>' + hesc(r.label) + '</td><td class="v">' + hesc(String(r.val)) + (r.unit ? ' ' + hesc(r.unit) : '') +
    '</td><td class="v">' + (isFinite(r.got) ? fmt(r.got, Math.min(6, Math.max(vDp(r.val) + 1, 1))) : '-') + '</td><td>' + vBadge(r) + (r.known ? ' <span class="ms">' + hesc(r.known) + '</span>' : '') + '</td></tr>').join('') + '</table>';
}
// The reference checks of one tool, folded under its page (like a worked example).
function refPanel(t) {
  const d = document.createElement('details'); d.className = 'why proof';
  d.innerHTML = '<summary>Checked against published values</summary><div class="whyb"></div>';
  const box = $('.whyb', d);
  REFCHECKS.filter(c => c.tool === t.id).forEach(async c => {
    const sec = document.createElement('div'); sec.className = 'pex'; box.appendChild(sec);
    const rows = await refRun(c);
    sec.innerHTML = '<p><b>' + hesc(c.name) + '</b> ' + vPubs(c) + '</p>' + vTable(rows) + '<p><b>Source:</b> ' + hesc(c.source) + '</p>' + (c.note ? '<p>' + hesc(c.note) + '</p>' : '');
  });
  const all = document.createElement('p'); all.className = 'ms noprint'; all.innerHTML = '<a href="#/t/verify">Every check in BenchMate</a>'; box.appendChild(all);
  return d;
}

// The Verification page: every worked example and every reference check, run now.
async function renderVerify(el) {
  el.innerHTML = '<p class="desc">Each line below runs BenchMate\'s own calculation, on this device, on the inputs of a worked example or table that a tool maker, standard or textbook has published, and compares the answer with the published one. ' +
    'The tolerance allows for the publisher\'s rounding (some work with pi = 3.14). A pass shows the maths agrees with that publisher; it does not check the numbers you type in. Values printed by only one publisher are marked so; a second publisher is still wanted for those.</p>' +
    '<p class="desc">Found a value that is wrong? Report it with the page and the source: <a href="https://github.com/jkdesignpro/Machinists-BenchMate/issues" target="_blank" rel="noopener">github.com/jkdesignpro/Machinists-BenchMate/issues</a>.</p>' +
    '<div class="res" id="vsum">Running the checks...</div><div id="vlist"></div>';
  const list = $('#vlist', el), groups = [];
  TOOLS.filter(t => t.proof && t.proof.length).forEach(t => t.proof.forEach(ex => groups.push({ t, title: ex.name, kind: 'Worked example', rows: proofRun(t, ex), source: ex.source, note: ex.note || '', pubs: '' })));
  for (const c of REFCHECKS) { const t = TOOLS.find(x => x.id === c.tool); if (t) groups.push({ t, title: c.name, kind: 'Table check', rows: await refRun(c), source: c.source, note: c.note || '', pubs: vPubs(c) }); }
  if (!el.isConnected) return;
  const n = groups.reduce((a, g) => a + g.rows.length, 0), ok = groups.reduce((a, g) => a + g.rows.filter(r => r.ok).length, 0), kn = groups.reduce((a, g) => a + g.rows.filter(r => r.known).length, 0);
  const tools = new Set(groups.map(g => g.t.id)).size;
  $('#vsum', el).innerHTML = '<div class="h">' + ok + ' of ' + n + ' values agree with the published value</div><p class="desc">' + groups.length + ' examples and tables on ' + tools + ' tools' +
    (kn ? '; ' + kn + ' known differences, explained on their line' : '') + (n - ok - kn ? '; <span class="warn">' + (n - ok - kn) + ' differ</span>' : '') + '.</p>';
  const byTool = new Map(); groups.forEach(g => { if (!byTool.has(g.t.id)) byTool.set(g.t.id, []); byTool.get(g.t.id).push(g); });
  list.innerHTML = [...byTool.values()].map(gs => {
    const t = gs[0].t, bad = gs.some(g => g.rows.some(r => !r.ok && !r.known)), kd = gs.reduce((a, g) => a + g.rows.filter(r => r.known).length, 0);
    return '<details class="why proof"' + (bad ? ' open' : '') + '><summary>' + hesc(t.title) + ' <span class="ms">(' + (nv => nv + (nv === 1 ? ' value' : ' values'))(gs.reduce((a, g) => a + g.rows.length, 0)) + ')</span> ' + (bad ? '<span class="badge differs">Differs</span>' : kd ? '<span class="badge review">' + kd + ' known difference' + (kd > 1 ? 's' : '') + '</span>' : '<span class="badge confirmed">Agrees</span>') + '</summary><div class="whyb">' +
      gs.map(g => '<div class="pex"><p><b>' + hesc(g.title) + '</b> <span class="ms">' + g.kind + '</span> ' + g.pubs + '</p>' + vTable(g.rows) + '<p><b>Source:</b> ' + hesc(g.source) + '</p>' + (g.note ? '<p>' + hesc(g.note) + '</p>' : '') + '</div>').join('') +
      '<p class="noprint"><button type="button" class="btn sm" data-open="' + hesc(t.id) + '">Open ' + hesc(t.title) + '</button></p></div></details>';
  }).join('');
  list.onclick = e => { const b = e.target.closest('button[data-open]'); if (b) openTool(b.dataset.open); };
}

TOOLS.push({
  id: 'verify', level: 'simple', group: 'Help', title: 'Verification: checked against published values',
  desc: 'Every worked example and published table BenchMate is checked against, run live on this device, with pass or fail and the source of each value.',
  render: el => renderVerify(el),
  working: 'BenchMate\'s own functions run on the published inputs; the answer is compared with the published answer within the publisher\'s rounding.',
  source: 'The publishers named on each line.',
});
