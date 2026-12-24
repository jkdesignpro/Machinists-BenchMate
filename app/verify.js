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

// Vermont Gage chart, pitch diameters (in): basic = GO plug, NOT GO 2B, NOT GO 3B, ring 2A GO and NOT GO, ring 3A GO and NOT GO.
const V_PDCHART = [
  ['4-40', 0.112, 40, [0.0958, 0.0991, 0.0982, 0.0950, 0.0925, 0.0958, 0.0939]], ['6-32', 0.138, 32, [0.1177, 0.1214, 0.1204, 0.1169, 0.1141, 0.1177, 0.1156]],
  ['10-24', 0.190, 24, [0.1629, 0.1672, 0.1661, 0.1619, 0.1586, 0.1629, 0.1604]], ['10-32', 0.190, 32, [0.1697, 0.1736, 0.1726, 0.1688, 0.1658, 0.1697, 0.1674]],
  ['1/4-20', 0.25, 20, [0.2175, 0.2224, 0.2211, 0.2164, 0.2127, 0.2175, 0.2147]], ['1/4-28', 0.25, 28, [0.2268, 0.2311, 0.2300, 0.2258, 0.2225, 0.2268, 0.2243]],
  ['5/16-18', 0.3125, 18, [0.2764, 0.2817, 0.2803, 0.2752, 0.2712, 0.2764, 0.2734]], ['3/8-16', 0.375, 16, [0.3344, 0.3401, 0.3387, 0.3331, 0.3287, 0.3344, 0.3311]],
  ['3/8-24', 0.375, 24, [0.3479, 0.3528, 0.3516, 0.3468, 0.3430, 0.3479, 0.3450]], ['1/2-13', 0.5, 13, [0.4500, 0.4565, 0.4548, 0.4485, 0.4435, 0.4500, 0.4463]],
  ['1/2-20', 0.5, 20, [0.4675, 0.4731, 0.4717, 0.4662, 0.4619, 0.4675, 0.4643]], ['5/8-11', 0.625, 11, [0.5660, 0.5732, 0.5714, 0.5644, 0.5589, 0.5660, 0.5619]],
  ['3/4-10', 0.75, 10, [0.6850, 0.6927, 0.6907, 0.6832, 0.6773, 0.6850, 0.6806]], ['1-8', 1, 8, [0.9188, 0.9276, 0.9254, 0.9168, 0.9100, 0.9188, 0.9137]],
  ['1-12', 1, 12, [0.9459, 0.9535, 0.9516, 0.9441, 0.9382, 0.9459, 0.9415]]];
// 2-4 ACME (Machining Doctor): class number of the core, name, screw limits, nut limits.
const V_ACME24 = [
  [2, '2G', [2.0, 1.9875, 1.8637, 1.8402, 1.73, 1.6948], [2.02, 2.04, 1.875, 1.8985, 1.75, 1.7625]], [3, '3G', [2.0, 1.9875, 1.8665, 1.8555, 1.73, 1.7136], [2.02, 2.04, 1.875, 1.886, 1.75, 1.7625]],
  [4, '4G', [2.0, 1.9875, 1.8693, 1.8615, 1.73, 1.7183], [2.02, 2.04, 1.875, 1.8828, 1.75, 1.7625]], [12, '2C', [2.0, 1.9951, 1.8637, 1.8402, 1.73, 1.6948], [2.0014, 2.0063, 1.875, 1.8985, 1.775, 1.7875]],
  [13, '3C', [2.0, 1.9979, 1.8665, 1.8555, 1.73, 1.7136], [2.0014, 2.0063, 1.875, 1.886, 1.775, 1.7875]], [14, '4C', [2.0, 1.9986, 1.8693, 1.8615, 1.73, 1.7183], [2.0014, 2.0042, 1.875, 1.8828, 1.775, 1.7875]]];
const V_80F = 26.6666667; // 80 F in C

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
  // ---- 0.11.0 ----
  { tool: 'threaddata', name: 'Unified pitch diameter limits, 15 sizes in 2A, 2B, 3A and 3B', unit: 'in', pubs: 2,
    source: 'Vermont Gage, standard pitch diameter chart (catalogue p. 17, copy at willrich.com); the plug columns also at Westport.',
    run: W => V_PDCHART.flatMap(([nm, d, tpi, v]) => [['basic', 12, 3], ['2B max', 12, 2], ['3B max', 13, 2], ['2A max', 2, 2], ['2A min', 2, 3], ['3A max', 3, 2], ['3A min', 3, 3]].map(([l, cl, w], i) => [nm + ' ' + l, v[i], W.un_limit(d, 1 / tpi, cl, w), 0.00005])) },
  { tool: 'threadgauge', name: 'Sizes a GO and a NOT GO gauge are made to', unit: 'in', pubs: 2,
    source: 'Vermont Gage, standard pitch diameter chart (catalogue p. 17, copy at willrich.com); the plug columns also at Westport.',
    run: W => [['1/4-20', 0.25, 20, [0.2175, 0.2224, 0.2164, 0.2127]], ['3/8-16', 0.375, 16, [0.3344, 0.3401, 0.3331, 0.3287]], ['1-8', 1, 8, [0.9188, 0.9276, 0.9168, 0.9100]]].flatMap(([nm, d, tpi, v]) =>
      [['GO plug, 2B', 12, 3, 1, 0], ['NOT GO plug, 2B', 12, 2, 0, 1], ['GO ring, 2A', 2, 2, 0, 1], ['NOT GO ring, 2A', 2, 3, 1, 0]].map(([l, cl, w, plus, side], i) => [nm + ' ' + l, v[i], W.gauge_member_limit(W.un_limit(d, 1 / tpi, cl, w), 0.0003, plus, side), 0.00005])) },
  { tool: 'acme', name: 'General purpose ACME, basic sizes', unit: 'in', pubs: 2,
    source: 'Torqbolt, Unified ACME threads (torqbolt.com, ASME B1.5 basic dimensions); Machining Doctor, ACME threads chart (machiningdoctor.com/charts/acme).',
    run: W => [[0.25, 16, 0.2188, 0.1875], [0.5, 10, 0.45, 0.4], [1, 5, 0.9, 0.8], [2, 4, 1.875, 1.75]].flatMap(([d, tpi, e, k]) => { const n = d + '-' + tpi + ' ACME'; return [[n + ', pitch diameter', e, W.acme_limit(d, 1 / tpi, 2, 1, 3), 0.00006], [n + ', minor diameter', k, W.acme_limit(d, 1 / tpi, 2, 1, 5), 0.00006]]; }) },
  { tool: 'acme', name: '2-4 ACME, classes 2G, 3G, 4G and 2C, 3C, 4C', unit: 'in', pubs: 1,
    source: 'Machining Doctor, 2-4 ACME thread data (machiningdoctor.com/threadinfo-acme?tid=5014).',
    run: W => V_ACME24.flatMap(([cl, nm, ext, int]) => ['major max', 'major min', 'pitch max', 'pitch min', 'minor max', 'minor min'].map((l, i) => [nm + ' screw, ' + l, ext[i], W.acme_limit(2, 0.25, cl, 0, i), 0.00005])
      .concat(['major min', 'major max', 'pitch min', 'pitch max', 'minor min', 'minor max'].map((l, i) => [nm + ' nut, ' + l, int[i], W.acme_limit(2, 0.25, cl, 1, [1, 0, 3, 2, 5, 4][i]), 0.00005]))) },
  { tool: 'trapezoidal', name: 'Tr 10 x 2, 20 x 4, 40 x 7: basic diameters', unit: 'mm', pubs: 2,
    source: 'RoyMech, Trapezoidal threads (roymech.org), ISO 2904; AmesWeb, Trapezoidal thread chart (amesweb.info), DIN 103.',
    run: W => [[10, 2, 9, 7.5, 8, 10.5], [20, 4, 18, 15.5, 16, 20.5], [40, 7, 36.5, 32, 33, 41]].flatMap(([d, p, d2, d3, d1, d4]) => [['pitch diameter', d2, 0], ['screw minor', d3, 1], ['nut minor', d1, 2], ['nut major', d4, 3]].map(([l, v, w]) => ['Tr ' + d + ' x ' + p + ', ' + l, v, W.trap_value(d, p, w), 0.0005])) },
  { tool: 'trapezoidal', name: 'Tr 30 x 6 and 16 x 4', unit: 'mm', pubs: 1,
    source: 'AmesWeb, Trapezoidal thread chart (amesweb.info), DIN 103.', note: 'RoyMech prints 30.5 for the nut major diameter of Tr 30 x 6; AmesWeb prints 31.0, which is what the profile gives (a clearance of 0.5 mm for a 6 mm pitch).',
    run: W => [[30, 6, 23, 24, 31], [16, 4, 11.5, 12, 16.5]].flatMap(([d, p, d3, d1, d4]) => [['screw minor', d3, 1], ['nut minor', d1, 2], ['nut major', d4, 3]].map(([l, v, w]) => ['Tr ' + d + ' x ' + p + ', ' + l, v, W.trap_value(d, p, w), 0.0005])) },
  { tool: 'sti', name: 'Tapped holes for helical inserts, UNC', unit: 'in', pubs: 2,
    source: 'Recoil catalogue p. 25 (newmantools.com); AmesWeb, Helicoil tap sizes, ASME B18.29.1 (amesweb.info); Kato Fastening Systems catalogue pp. 10 and 12 (smallest minor diameters).',
    note: '1/2-13 is printed 0.5499; the exact value is 0.54996.',
    run: W => [['1/4-20', 0.25, 20, 0.3150, 0.2825, 0.2608], ['3/8-16', 0.375, 16, 0.4562, 0.4156, 0.3885], ['1/2-13', 0.5, 13, 0.5999, 0.5499, 0.5166]].flatMap(([n, d, tpi, a, b, c]) => [['major min', a, 0], ['pitch min', b, 1], ['minor min', c, 2]].map(([l, v, w]) => [n + ', ' + l, v, W.sti_value(d, 1 / tpi, w), 0.00007])) },
  { tool: 'sti', name: 'Tapped holes for helical inserts, metric', unit: 'mm', pubs: 1, source: 'Kato Fastening Systems catalogue pp. 10 and 12 (hardwarespecialty.com).',
    run: W => [['M3 x 0.5', 3, 0.5, 3.108], ['M6 x 1', 6, 1, 6.217], ['M10 x 1.5', 10, 1.5, 10.324], ['M12 x 1.75', 12, 1.75, 12.379]].map(([n, d, p, v]) => [n + ', minor min', v, W.sti_value(d, p, 2), 0.0009]) },
  { tool: 'unjunr', name: 'UNJC class 3A and 3B', unit: 'mm', pubs: 1, source: 'Torqbolt, UNJC threads (torqbolt.com), printed in mm to two places.',
    run: W => [['10-24', 0.19, 24, [3.60, 3.47, 0.16, 0.19, 3.79]], ['1/4-20', 0.25, 20, [4.88, 4.73, 0.19, 0.23, 5.11]], ['3/8-16', 0.375, 16, [7.69, 7.51, 0.24, 0.29, 7.98]], ['1/2-13', 0.5, 13, [10.44, 10.23, 0.29, 0.35, 10.80]]].flatMap(([n, d, tpi, v]) =>
      [['screw minor max', 2], ['screw minor min', 3], ['root radius min', 0], ['root radius max', 1], ['nut minor min', 4]].map(([l, w], i) => [n + ', ' + l, v[i], W.unj_value(d, 1 / tpi, 3, w) * IN_MM, 0.0062])) },
  { tool: 'unm', name: 'Unified miniature threads', unit: 'mm', pubs: 2, source: 'Thread Check Inc., UNM per ASME B1.10M-2004 (threadcheck.com); AmesWeb, Unified miniature threads (amesweb.info).',
    run: W => [[0.3, 0.08, 0.248, 0.208, 0.223], [0.5, 0.125, 0.419, 0.357, 0.380], [0.8, 0.2, 0.670, 0.571, 0.608], [1, 0.25, 0.838, 0.714, 0.760], [1.4, 0.3, 1.205, 1.056, 1.112]].flatMap(([d, p, a, b, c]) => [['pitch diameter', a, 0], ['screw minor', b, 1], ['nut minor', c, 2]].map(([l, v, w]) => [d.toFixed(2) + ' UNM, ' + l, v, W.unm_value(d, p, w), 0.00051])) },
  { tool: 'buttress', name: 'Buttress 7/45: proportions for a pitch of 1', unit: '', pubs: 1, source: 'AmesWeb, Buttress thread chart (amesweb.info), ANSI B1.9-1973 form.',
    run: W => [['sharp V height H', 0.89064, 0], ['engagement h', 0.6, 1], ['root radius', 0.07141, 2], ['root truncation', 0.0826, 3], ['crest truncation', 0.14532, 4], ['crest flat', 0.16316, 5], ['thread height', 0.66271, 6]].map(([l, v, w]) => [l, v, W.buttress_value(0, 1, w), 0.00006]) },
  { tool: 'whitworth', name: 'BSW minor diameters', unit: 'in', pubs: 1, source: 'Wikipedia, British Standard Whitworth (en.wikipedia.org/wiki/British_Standard_Whitworth).',
    note: 'Engineers Edge and British Fasteners print one unit less or more in the last place for some sizes (1 in: 0.8400), because they round the thread depth first.',
    run: W => [['1/8', 0.125, 40, 0.0930], ['1/4', 0.25, 20, 0.1860], ['5/16', 0.3125, 18, 0.2414], ['3/8', 0.375, 16, 0.2950], ['1/2', 0.5, 12, 0.3933], ['3/4', 0.75, 10, 0.6219], ['1', 1, 8, 0.8399], ['2', 2, 4.5, 1.7154], ['6', 6, 2.5, 5.4877]].map(([n, d, tpi, v]) => [n + ' in BSW', v, W.whitworth_value(d, 1 / tpi, 1), 0.000051]) },
  { tool: 'whitworth', name: 'BSF core diameters', unit: 'in', pubs: 1, source: 'British Fasteners, BSF thread data.',
    run: W => [['3/16', 0.1875, 32, 0.1475], ['1/4', 0.25, 26, 0.2008], ['5/16', 0.3125, 22, 0.2543], ['3/8', 0.375, 20, 0.311], ['1/2', 0.5, 16, 0.42], ['5/8', 0.625, 14, 0.5336], ['3/4', 0.75, 12, 0.6432], ['1', 1, 10, 0.872]].map(([n, d, tpi, v]) => [n + ' in BSF', v, W.whitworth_value(d, 1 / tpi, 1), 0.0001]) },
  { tool: 'pipethreads', name: 'NPT: hand-tight pitch diameter E1 and thread length L2', unit: 'in', pubs: 1, source: 'Wikipedia, National pipe thread (en.wikipedia.org/wiki/National_pipe_thread).',
    run: W => [['1/8', 27, 0.405, 0.1615, 0.37360, 0.2639], ['1/4', 18, 0.540, 0.2278, 0.49163, 0.4018], ['3/8', 18, 0.675, 0.2400, 0.62701, 0.4078], ['1/2', 14, 0.840, 0.3200, 0.77843, 0.5337], ['3/4', 14, 1.050, 0.3390, 0.98887, 0.5457], ['1', 11.5, 1.315, 0.4000, 1.23863, 0.6828], ['2', 11.5, 2.375, 0.4360, 2.29627, 0.7565], ['6', 8, 6.625, 0.9580, 6.50597, 1.5125]]
      .flatMap(([n, tpi, d, l1, e1, l2]) => [[n + ' NPT, E1', e1, W.npt_value(d, 1 / tpi, l1, 3), 0.000006], [n + ' NPT, L2', l2, W.npt_value(d, 1 / tpi, 0, 1), 0.000051]]) },
  { tool: 'pipethreads', name: 'BSP minor diameters', unit: 'mm', pubs: 1, source: 'Wikipedia, British Standard Pipe (en.wikipedia.org/wiki/British_Standard_Pipe).',
    run: W => [['G 1/2', 20.955, 14, 18.631], ['G 1', 33.249, 11, 30.291], ['G 2', 59.614, 11, 56.656]].map(([n, d, tpi, v]) => [n, v, W.whitworth_value(d, IN_MM / tpi, 1), 0.001]) },
  { tool: 'coating', name: '1/2-20 UNF 2A before plating 0.0002 to 0.0003 in thick', unit: 'in', pubs: 1, source: 'Thread Check Inc., pre-plate gauges, worked example (threadcheck.com).',
    run: W => [['Pitch diameter max before plating', 0.4650, W.un_limit(0.5, 0.05, 2, 2) - W.thread_misc(0.0003, 60, 0), 0.00005], ['Pitch diameter min before plating', 0.4611, W.un_limit(0.5, 0.05, 2, 3) - W.thread_misc(0.0002, 60, 0), 0.00005]] },
  { tool: 'tapdrill', name: 'Drill for a share of full thread, inch taps', unit: 'in', pubs: 1, source: 'OSG USA, tap drill size and pitch diameter limit chart, vol. 3, 2024 (cutting taps, 80 to 60 %) and its worked example for 2-12 at 70 %.',
    run: W => [['1/4-20', 0.25, 20, [0.1980, 0.2013, 0.2045, 0.2078, 0.2110]], ['3/8-16', 0.375, 16, [0.3101, 0.3141, 0.3182, 0.3222, 0.3263]], ['1/2-13', 0.5, 13, [0.4201, 0.4251, 0.4301, 0.4351, 0.4400]]].flatMap(([n, d, tpi, v]) => [80, 75, 70, 65, 60].map((pc, i) => [n + ' at ' + pc + ' %', v[i], W.tap_drill_cut(d, 1 / tpi, pc), 0.00006]))
      .concat([['2-12 at 70 %', 1.9242, W.tap_drill_cut(2, 1 / 12, 70), 0.00006]]) },
  { tool: 'taplimits', name: 'Tap pitch diameter limits: H and L numbers', unit: 'in', pubs: 1, source: 'US Cutting Tool Institute (GWS Tool Group), Tapping tip: finding the perfect tap (uscti.com): 1/4-20 GH5 and GL3.',
    run: W => [['1/4-20 GH5, maximum', 0.2200, W.tap_h_limit(0.2175, 5, 0.25, 1), 0.00001], ['1/4-20 GL3, minimum', 0.2160, W.tap_l_limit_min(0.2175, 3), 0.00001]] },
  { tool: 'insertcode', name: 'Cutting edge length code from the inscribed circle', unit: '', pubs: 1, source: 'Mitsubishi Materials, toolholder identification system (mitsubishicarbide.net); Korloy and Walter print the same codes for the sizes they list.',
    run: W => [['T', [[6.35, 11], [9.525, 16], [12.7, 22], [15.875, 27], [19.05, 33]]], ['S', [[9.525, 9], [12.7, 12], [15.875, 15], [19.05, 19], [25.4, 25]]], ['W', [[6.35, 4], [9.525, 6], [12.7, 8]]], ['C', [[9.525, 9], [12.7, 12], [15.875, 16], [19.05, 19], [25.4, 25]]], ['D', [[9.525, 11], [12.7, 15], [15.875, 19]]]].flatMap(([l, r]) =>
      r.map(([d, c]) => ['Shape ' + l + ', circle ' + d + ' mm', c, W.insert_size_code(W.insert_edge_length_shape(d, l.charCodeAt(0))), 0])) },
  { tool: 'knurl', name: 'Knurling pitches and teeth', unit: '', pubs: 1, source: 'Dorian Tool, knurling catalogue (productivity.com).',
    run: W => [['20 TPI diagonal at 30 deg, TPI round the work', 17.32, 1 / W.knurl_pitch_around(1 / 20, 30), 0.005], ['96 DP at 30 deg on 1 in, teeth', 83.14, W.knurl_teeth_exact(1, W.knurl_dp_to_cp(96), 30), 0.005], ['Blank for 83 teeth (in)', 0.998, W.knurl_blank_dia(W.knurl_dp_to_cp(96), 83, 30), 0.0005]] },
  { tool: 'knurl', name: 'Measuring a knurl from its print', unit: 'in', pubs: 1, source: 'C. Hoffman, knurling notes (conradhoffman.com/knurling.htm): 75 lines in 3.535 in, 5/8 in stock.',
    run: W => { const p = W.knurl_pitch_from_print(3.535, 75); return [['Spacing', 0.0471, p, 0.00005], ['Diameter for one tooth', 0.015, W.knurl_blank_dia_cp(p, 1), 0.00005], ['Blank for 41 teeth', 0.615, W.knurl_blank_dia(p, 41, 0), 0.0005]]; } },
  { tool: 'shrinkfit', name: '2 in aluminium shaft in a 3 in steel hub, 0.006 in interference', unit: '', pubs: 1, source: 'MEMS1029 course materials, homework 2 solution, autumn 2021 (jinliuchao.github.io).',
    run: W => { const p = W.press_fit_pressure(2, 0.006, 3, 0, 27600, 0.305, 10400, 0.333); return [['Contact pressure (ksi)', 17.711, p, 0.001], ['Hoop stress in the hub (ksi)', 46.048, W.press_fit_hub_stress(p, 2, 3), 0.002], ['Force to slip, 1.25 in long, friction 0.2 (lbf)', 27820, W.press_fit_axial_force(p * 1000, 2, 1.25, 0.2), 5], ['Torque to slip (lbf ft)', 2318.3, W.press_fit_torque(p * 1000, 2, 1.25, 0.2) / 12, 0.2]]; } },
  { tool: 'shrinkfit', name: '150 mm H7/u6 in a 300 mm steel hub', unit: '', pubs: 1, source: 'MEMS1029 course materials, homework 2 solution, autumn 2021 (jinliuchao.github.io).',
    run: W => { const P = d => W.press_fit_pressure(150, d, 300, 0, 207000, 0.3, 207000, 0.3); return [['Pressure at 0.215 mm (MPa)', 111.262, P(0.215), 0.001], ['Hoop stress in the hub (MPa)', 185.437, W.press_fit_hub_stress(P(0.215), 150, 300), 0.001], ['Pressure at 0.15 mm (MPa)', 77.625, P(0.15), 0.001],
      ['Force to slip, 25 mm long, friction 0.2 (N)', 182899.6, W.press_fit_axial_force(P(0.15), 150, 25, 0.2), 1], ['Torque to slip (N m)', 13717.5, W.press_fit_torque(P(0.15), 150, 25, 0.2) / 1000, 0.1]]; } },
  { tool: 'shrinkfit', name: 'Hoop stress in a hub', unit: 'psi', pubs: 1, source: 'Engineers Edge, Interference press fit cylinder design calculator: contact pressure 3 psi, hub 2.0 in, contact diameter 1.505 in.', run: W => [['Hoop stress at the bore', 10.83305, W.press_fit_hub_stress(3, 1.505, 2), 0.00001]] },
  { tool: 'ansifits', name: 'RC5 for 2 in: smallest and largest clearance', unit: 'thou', pubs: 1, source: 'Engineers Edge, ANSI B4.1 running and sliding fits, worked example.',
    run: (W, R) => { const f = w => W.ansi_fit(0, 1.8, 0, -2.5, -3.7, w); return [['Smallest clearance', 2.5, f(0), 0.0001], ['Largest clearance', 5.5, f(1), 0.0001]]; } },
  { tool: 'dovetail', name: '60 degree dovetail over pins', unit: '', pubs: 1, source: 'Firgelli Automations (R. Dickson), "Dovetail measurement over pins", December 2026 (firgelliauto.com).',
    run: W => [['Male, 2.000 in root, 0.250 in pins (in)', 2.6830127, W.dovetail_male_over_pins(2, 60, 0.25), 0.000001], ['Male, 20 mm root, 5 mm pins (mm)', 33.660, W.dovetail_male_over_pins(20, 60, 5), 0.0005], ['Female, 40 mm base, 6 mm pins (mm)', 23.608, W.dovetail_female_between_pins(40, 60, 6), 0.0005]] },
  { tool: 'taperrolls', name: 'Taper from two readings over rollers', unit: 'deg', pubs: 1, source: 'NIMI, Fitter Trade Theory (CITS), p. 113: 61.5 mm at the small end, 69.3 mm on 70 mm slip gauges, tan a = 7.8 / 140.', run: W => [['Included angle', 6.37779, W.taper_from_rolls(10, 61.5, 0, 69.3, 70, 0), 0.00001]] },
  { tool: 'indexing', name: 'Dividing head, 40 to 1: turns and holes', unit: 'holes', pubs: 1, source: 'CME29-14 "Indexing", mechanical core skills (tte-lisa.ac.uk): 6 divisions are 6 turns and 12 holes on 18, 52 divisions 30 holes on 39, one degree 2 holes on 18, 3 on 27 or 4 on 36.',
    run: W => [['6 divisions, circle 18', 6, 12, 18, 0], ['52 divisions, circle 39', 0, 30, 39, 0, 52], ['1 degree, circle 18', 0, 2, 18, 1, 1], ['1 degree, circle 27', 0, 3, 27, 1, 1], ['1 degree, circle 36', 0, 4, 36, 1, 1]].flatMap(([l, t, h, c, mode, n]) => { const k = W.index_plates(toBuf(W, [c]), 40, mode, n || 6, 0, 0); return [[l + ', whole turns', t, k ? W.list_out(0) : NaN, 0], [l + ', holes', h, k ? W.list_out(1) : NaN, 0]]; }) },
  { tool: 'indexing', name: '22.5 degrees on the 16 hole circle', unit: '', pubs: 1, source: 'Wikipedia, Indexing head (en.wikipedia.org/wiki/Indexing_head).', run: W => { W.index_plates(toBuf(W, [16]), 40, 1, 22, 30, 0); return [['Whole turns', 2, W.list_out(0), 0], ['Holes', 8, W.list_out(1), 0]]; } },
  { tool: 'gdtstack', name: 'Housing, two bearings, spacer and ring', unit: 'mm', pubs: 1, source: 'Wevolver (B. O\'Neill), "Tolerance stack up analysis: worst case vs RSS methods", August 2026 (wevolver.com).',
    run: W => { const v = [[52.4, 0.2, 1], [15, 0.05, -1], [20, 0.1, -1], [15, 0.05, -1], [2, 0.05, -1]].flatMap(([n, t, d]) => [n, t, t, d]).concat(Array(20).fill(0)), s = o => W.gdt_stack(...v, o);
      return [['Nominal gap', 0.40, 0], ['Worst case, plus and minus', 0.45, 2], ['Statistical (RSS), plus and minus', 0.240, 3], ['Worst case, smallest gap', -0.05, 4], ['Worst case, largest gap', 0.85, 5], ['RSS, smallest gap', 0.16, 6], ['RSS, largest gap', 0.64, 7]].map(([l, x, o]) => [l, x, s(o), 0.0006]); } },
  { tool: 'capability', name: 'Limits 8 and 20, mean 16, sigma 2', unit: '', pubs: 1, source: 'NIST/SEMATECH e-Handbook of Statistical Methods, 6.1.6 (itl.nist.gov).',
    run: W => [['Cp', 1, 0], ['Cpk', 0.6667, 1], ['Cpl', 1.3333, 2], ['Cpu', 0.6667, 3]].map(([l, v, k]) => [l, v, W.cap_from_stats(16, 2, 8, 20, k), 0.00005]) },
  { tool: 'ctrlchart', name: 'Individuals chart, flow rate of 10 batches', unit: '', pubs: 1, source: 'NIST/SEMATECH e-Handbook, 6.3.2.2 (itl.nist.gov).',
    run: W => { const n = toBuf(W, [49.6, 47.6, 49.9, 51.3, 47.8, 51.2, 52.6, 52.4, 53.6, 52.1]); return [['Mean', 50.81, 1, 0.005], ['Average moving range', 1.8778, 2, 0.0001], ['Upper limit', 55.8041, 3, 0.0005], ['Lower limit', 45.8159, 4, 0.0005]].map(([l, v, k, t]) => [l, v, W.spc_imr_buf(n, k), t]); } },
  { tool: 'ctrlchart', name: 'Factors A2, D3 and D4', unit: '', pubs: 2, source: 'NIST/SEMATECH e-Handbook, 6.3.2.1 (itl.nist.gov); the same factors in the York University table to a unit in the last place.',
    run: W => [[1.880, 0, 3.267], [1.023, 0, 2.575], [0.729, 0, 2.282], [0.577, 0, 2.115], [0.483, 0, 2.004], [0.419, 0.076, 1.924], [0.373, 0.136, 1.864], [0.337, 0.184, 1.816], [0.308, 0.223, 1.777]].flatMap((r, i) => r.map((v, j) => ['n = ' + (i + 2) + ', ' + ['A2', 'D3', 'D4'][j], v, W.spc_constant_computed(i + 2, j + 2), 0.0011])) },
  { tool: 'grr', name: '10 parts, 3 operators, 3 trials', unit: '', pubs: 1, source: 'SPC for Excel, "Three methods to analyze gage R&R studies", February 2015 (spcforexcel.com).',
    run: W => [['Equipment variation', 0.202, 0, 0.0006], ['Appraiser variation', 0.230, 1, 0.0006], ['Gauge R&R', 0.306, 2, 0.0006], ['Part variation', 1.104, 3, 0.0011], ['Total variation', 1.146, 4, 0.0011], ['% EV', 17.61, 5, 0.05], ['% AV', 20.04, 6, 0.05], ['% R&R', 26.68, 7, 0.05], ['% PV', 96.37, 8, 0.05]].map(([l, v, k, t]) => [l, v, W.grr_from_summary(0.342, 0.445, 3.511, 10, 3, 3, 0, k), t]) },
  { tool: 'sampling', name: 'Sample of 52, accept on 3', unit: '', pubs: 1, source: 'NIST/SEMATECH e-Handbook, 6.2.3.2 (itl.nist.gov): chance of accepting a lot, and the average outgoing quality of a lot of 10 000.',
    run: W => [0.998, 0.980, 0.930, 0.845, 0.739, 0.620, 0.502, 0.394, 0.300, 0.223, 0.162, 0.115].map((v, i) => [(i + 1) + ' % defective', v, W.sampling(52, 3, (i + 1) / 100, 10000, 0), 0.00055, i === 3 || i === 4 ? 'the printed table is one unit off in the last place; the exact binomial value is ' + (i === 3 ? '0.8460' : '0.7383') : '']).concat([['Outgoing quality at 3 %', 0.02775, W.sampling(52, 3, 0.03, 10000, 2), 0.00001]]) },
  { tool: 'tempcomp', name: '4 in part of aluminium and a steel master at 80 F', unit: 'in', pubs: 1, source: 'Modern Machine Shop, "Temperature compensation" (mmsonline.com): 6 and 13 millionths per inch and degree F, 12 F above 68 F.',
    run: W => [['Growth of the steel master', 0.000288, W.thermal_growth(4, 6e-6, 12), 5e-7], ['Growth of the aluminium part', 0.000624, W.thermal_growth(4, 13e-6, 12), 5e-7], ['Reading of a part that is to size', 4.000336, W.temp_reading_for_length(4, V_80F, V_80F, 13e-6 * 1.8, 6e-6 * 1.8), 5e-7]] },
  { tool: 'tempcomp', name: '20 in gauge block at 21 C', unit: 'in', pubs: 1, source: 'Mitutoyo America (J. Salsbury), "Temperature and dimensional measurements", 2018 (mitutoyo.com): 10.8 millionths per degree C.', run: W => [['Growth', 0.0002, W.thermal_growth(20, 10.8e-6, 1), 0.00005]] },
  { tool: 'bearinglife', name: 'Ball bearing 6308 at 800 rpm: 3500 N radial, 1000 N axial', unit: '', pubs: 1, source: 'JTEKT (Koyo), Basic bearing knowledge, applied calculation examples 2 and 3 (jtekt.co.jp): Cr 50.9 kN, X 0.56, Y 1.82.',
    run: W => { const P = W.bearing_equiv_load(0.56, 3500, 1.82, 1000); return [['Equivalent load (N)', 3780, P, 0.5], ['Basic rating life (h)', 50900, W.bearing_l10h(50900, P, 0, 800), 50]]; } },
  { tool: 'bearinglife', name: 'Load ratio C/P for a life at 1000 rpm', unit: 'h', pubs: 1, source: 'ZKL, "Determining the bearing size", section 5: C/P is printed to three figures, so the hours agree to 1.5 %.',
    run: W => [['Ball, C/P 1.82', 100, 1.82, 0], ['Ball, C/P 3.91', 1000, 3.91, 0], ['Ball, C/P 8.43', 10000, 8.43, 0], ['Roller, C/P 1.71', 100, 1.71, 1], ['Roller, C/P 3.42', 1000, 3.42, 1], ['Roller, C/P 6.81', 10000, 6.81, 1]].map(([l, h, cp, r]) => [l, h, W.bearing_l10h(cp, 1, r, 1000), h * 0.015]) },
  { tool: 'oring', name: 'Squeeze in a static radial gland', unit: '%', pubs: 1, source: 'Global O-Ring and Seal, static radial gland table (globaloring.com): whole per cent.',
    run: W => [['0.139 in section, 0.022 in squeeze', 16, W.oring_squeeze_pct(0.139, 0.117), 0.5], ['0.139 in section, 0.032 in squeeze', 23, W.oring_squeeze_pct(0.139, 0.107), 0.5], ['0.210 in section, 0.032 in squeeze', 15, W.oring_squeeze_pct(0.210, 0.178), 0.5], ['0.210 in section, 0.045 in squeeze', 21, W.oring_squeeze_pct(0.210, 0.165), 0.5]] },
  { tool: 'gauges', name: 'American wire gauge', unit: 'in', pubs: 1, source: 'RapidTables, Wire gauge chart (rapidtables.com); 12 AWG also Omni Calculator, 0.0808081.',
    run: W => [['4/0', -3, 0.4600], ['1/0', 0, 0.3249], ['4', 4, 0.2043], ['8', 8, 0.1285], ['12', 12, 0.0808], ['16', 16, 0.0508], ['20', 20, 0.0320], ['24', 24, 0.0201], ['30', 30, 0.0100], ['40', 40, 0.0031]].map(([n, k, v]) => [n + ' AWG', v, W.awg_dia_in(k), 0.000051]) },
  { tool: 'irregular', name: 'Area from ordinates', unit: 'm2', pubs: 1, source: 'Simpson\'s rule: Geosurab surveying notes (3.6, 5.0, 6.5, 5.5, 7.3, 6.0, 4.0 m at 25 m), Maths at Home (0, 30, 40, 50, 60, 22, 0 m at 20 m). Trapezoidal rule: Class Mathematics (12, 24, 16 m at 20 m).',
    run: W => [['Simpson, seven offsets at 25 m', 843.33, W.area_from_buf(toBuf(W, [3.6, 5, 6.5, 5.5, 7.3, 6, 4]), 25, 1), 0.005], ['Simpson, seven heights at 20 m', 4053, W.area_from_buf(toBuf(W, [0, 30, 40, 50, 60, 22, 0]), 20, 1), 0.5], ['Trapezoidal, three offsets at 20 m', 760, W.area_from_buf(toBuf(W, [12, 24, 16]), 20, 0), 0.0001]] },
  { tool: 'units', name: 'Conversion factors', unit: '', pubs: 1, source: 'NIST Special Publication 811 (2008), appendix B.8.',
    run: W => [['lbf in N', 4.448222, 4, 2, 0, 1], ['psi in kPa', 6.894757, 6, 6, 1, 1], ['ksi in MPa', 6.894757, 6, 7, 2, 1], ['lbf ft in N m', 1.355818, 5, 3, 0, 1], ['lbf in in N m', 0.1129848, 5, 4, 0, 1], ['hp in W', 745.6999, 7, 2, 0, 1], ['US gallon in L', 3.785412, 2, 6, 1, 1], ['Cubic inch in mL', 16.387064, 2, 4, 2, 1], ['Btu in J', 1055.056, 8, 7, 0, 1], ['rpm in rad/s', 0.1047198, 18, 1, 0, 1]].map(([l, v, q, a, b, x]) => [l, v, W.unit_convert(q, a, b, x), v * 5e-7]) },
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
