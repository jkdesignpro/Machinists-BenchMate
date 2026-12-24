'use strict';
// Speeds and feeds advisor (0.3.0). Starting speeds and chip loads as printed by each publisher
// (docs/sources.md, "Advisor"), kept apart and shown side by side; the choice of which to start
// from is the user's. Every calculation is in the Rust core (core/src/advisor.rs); this file
// looks values up, converts units and words the result.

// LittleMachineShop, "Cutting Speeds" (ft/min): [grades, turning HSS, turning carbide, milling, drilling, reaming].
// Turning figures are for 0.004 in/rev, 0.040 in depth of cut and 180 min tool life. The milling table does not name the tool material.
const ADV_LMS = {
  1: ['1212, 1213, 1215', [270, 290], [820, 1045], [130, 140], [120, 125], [80, 80]],
  2: ['1108 to 1126, 1211 (1117, 1118)', [215, 235], [950, 950], [115, 130], [100, 120], [75, 80]],
  3: ['1132 to 1151 (1137, 1144)', [70, 215], [670, 800], [35, 70], [35, 70], [20, 45]],
  4: ['11L17, 11L18, 12L13, 12L14', [200, 260], [800, 820], [110, 140], [90, 130], [60, 85]],
  5: ['1006 to 1026 (1018, 1020)', [125, 215], [800, 885], [65, 110], [60, 100], [40, 65]],
  6: ['1027 to 1052 (1045)', [55, 180], [670, 970], [25, 100], [25, 90], [15, 60]],
  7: ['4140, 4150', [70, 200], [430, 685], [35, 100], [30, 90], [15, 60]],
  8: ['W1, W2, W5', [180, 180], [590, 590], [85, 85], [85, 85], [55, 55]],
  9: ['O1, O2, O6, O7', [125, 125], [590, 590], [50, 50], [45, 45], [30, 30]],
  10: ['A2 to A10', [80, 125], [355, 365], [40, 50], [30, 50], [20, 35]],
  11: ['201 to 348 (304, 321)', [115, 135], [570, 570], [70, 75], [50, 55], [30, 35]],
  12: ['ASTM class 20 to 40', [145, 215], [410, 410], [70, 100], [80, 100], [50, 65]],
  13: ['C36000 and other leaded brasses', [300, 350], [1170, 1170], [100, 200], [160, 175], [160, 175]],
  14: ['C65500, C22600, C65100, C67500', [200, 250], [715, 715], [30, 80], [120, 140], [110, 120]],
  15: ['6061-T6, 5000, 6000 and 7000 series', [500, 600], [2820, 2820], [165, 165], [350, 400], [350, 400]],
  16: ['sand and permanent mould casting alloys', [600, 750], [2820, 2820], [165, 165], [350, 400], [350, 400]],
};
// University of Florida, MAE design lab, "Speeds and Feeds" (web page): [row as printed, HSS ft/min, end mill in/tooth low, high].
// The feed per tooth is for cutters from 1/2 in to 1-1/2 in. Carbide: 2.5 times the HSS speed.
const ADV_UF = {
  acetal: ['Acetal (Delrin)', 250, 0.008, 0.030], al: ['Aluminum and its alloys', 250, 0.004, 0.012], brass: ['Brass (360 high machining)', 250, 0.004, 0.012],
  bronze: ['Bronze (high tensile)', 100, 0.002, 0.006], cisoft: ['Cast iron (soft)', 100, 0.002, 0.006], cimed: ['Cast iron (medium hard)', 80, 0.002, 0.006],
  inconel: ['Inconel', 25, 0.0015, 0.003], mild: ['Mild steel (.2-.3 C)', 100, 0.002, 0.008], med: ['Steel (.4-.5 C)', 60, 0.002, 0.006],
  tool: ['Tool steel', 40, 0.0015, 0.004], alloy300: ['Steel alloys (300-400 Brinell)', 30, 0.0015, 0.004],
  ssfree: ['Stainless steel (free machining)', 40, 0.002, 0.006], sswh: ['Stainless steel (work hardening)', 20, 0.0015, 0.004], ti: ['Titanium alloys', 20, 0.0015, 0.004],
};
// Harvey Tool, "General Machining Guidelines", carbide end mills: [row as printed, ft/min low, high, in/tooth at each diameter].
const ADV_HAR_D = [0.125, 0.1875, 0.25, 0.375, 0.5, 0.625, 0.75, 1];
const ADV_HAR = {
  alwr: ['Aluminum 2024-T4/T6, 2014, 6061-T6/T651, 7075-T6', 800, 1500, [0.001, 0.002, 0.002, 0.003, 0.004, 0.005, 0.006, 0.007]],
  alcast: ['Aluminum 440, 356, 380, C61300', 500, 1000, [0.001, 0.002, 0.002, 0.003, 0.004, 0.005, 0.006, 0.007]],
  brass: ['Yellow brass, high lead brass, red brass', 800, 1500, [0.001, 0.001, 0.002, 0.0025, 0.003, 0.004, 0.004, 0.005]],
  bronze: ['Alum/bronze, low silicon bronze', 800, 1000, [0.001, 0.001, 0.002, 0.0025, 0.003, 0.004, 0.004, 0.005]],
  grey: ['Gray cast iron', 100, 400, [0.0005, 0.001, 0.002, 0.003, 0.004, 0.005, 0.006, 0.008]],
  lowalloy: ['Low alloy 10XX, 11XX, 13XX', 100, 300, [0.0005, 0.001, 0.0015, 0.002, 0.003, 0.004, 0.005, 0.006]],
  tool: ['High alloy A-2/6/10, P-3/10, O1, O2, O6', 100, 250, [0.0005, 0.0005, 0.001, 0.001, 0.001, 0.0015, 0.002, 0.004]],
  aust: ['Austenitic 304, 310, 314, 316, 321, 330, 347, 348', 100, 250, [0.0001, 0.0002, 0.0005, 0.001, 0.0015, 0.002, 0.003, 0.004]],
  austfree: ['Austenitic 200 series, 302, 303, 304L, 316L', 100, 350, [0.0001, 0.0002, 0.0005, 0.001, 0.0015, 0.002, 0.003, 0.004]],
  mart: ['Martensitic 403, 410, 416', 100, 250, [0.0001, 0.0002, 0.0005, 0.0005, 0.001, 0.001, 0.003, 0.004]],
  ni: ['Nickel base: Hastelloy, Inconel 718, Waspaloy, Rene', 40, 60, [0.0005, 0.0005, 0.001, 0.001, 0.002, 0.0025, 0.003, 0.004]],
  ti: ['Titanium: commercially pure, 6Al-4V', 50, 250, [0.0005, 0.0005, 0.0005, 0.001, 0.001, 0.0015, 0.002, 0.004]],
  plastic: ['Plastics: acrylics, phenolics, polysulfone', 200, 600, [0.001, 0.002, 0.003, 0.004, 0.006, 0.008, 0.010, 0.015]],
};
// RedLine Tools catalogue p. 216, general purpose carbide end mills:
// [row as printed, ft/min uncoated [low, high], AlTiN, TiCN, in/tooth [low, high] at each diameter]. Aluminium is printed as "over 500".
const ADV_RED_D = [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 1];
const ADV_RED_A = [[0.0007, 0.0015], [0.0010, 0.0015], [0.0015, 0.0020], [0.0020, 0.0025], [0.0025, 0.0030], [0.0030, 0.0035], [0.0040, 0.0050]];
const ADV_RED_B = [[0.0005, 0.0010], [0.0008, 0.0010], [0.0010, 0.0015], [0.0015, 0.0020], [0.0020, 0.0030], [0.0030, 0.0040], [0.0035, 0.0045]];
const ADV_RED_C = [[0.0010, 0.0015], [0.0015, 0.0020], [0.0020, 0.0030], [0.0030, 0.0040], [0.0040, 0.0060], [0.0060, 0.0080], [0.0080, 0.0100]];
const ADV_RED = {
  low: ['Low carbon: A36, 12L14, 1018, 1020, 1215, 9310', [200, 250], [280, 350], [250, 310], ADV_RED_A],
  med: ['Medium carbon: 1040-1095, 4140 series, 8620-8660, 52100', [200, 250], [280, 350], [250, 310], ADV_RED_A],
  tool: ['High strength tool steel: A2, D2, P20, H11, H13, S2, O1', [150, 225], [210, 315], [185, 310], ADV_RED_B],
  aust: ['Austenitic: 301-304L, 310, 316L, 321, 347', [200, 250], [280, 350], [250, 310], ADV_RED_B],
  mart: ['Martensitic: 403, 410, 416, 420, 430, 431, 440', [150, 250], [210, 350], [185, 310], ADV_RED_B],
  grey: ['Gray cast iron: A48, A436, A319, Class 20, G4000', [250, 350], [350, 490], [310, 435], ADV_RED_C],
  al: ['Aluminum alloys', [500, null], [500, null], [500, null], ADV_RED_C],
  brass: ['Brass / bronze (aluminum bronze, low silicon bronze)', [250, 350], [350, 490], [310, 435],
    [[0.0007, 0.0015], [0.0010, 0.0015], [0.0015, 0.0020], [0.0020, 0.0025], [0.0025, 0.0050], [0.0050, 0.0080], [0.0080, 0.0100]]],
  ni: ['Nickel base: Inconel 625/718, Inco 700, 713C', [125, 175], [175, 245], [155, 215], ADV_RED_B],
  ti: ['Titanium: commercially pure, 6Al-4V', [200, 300], [280, 420], [250, 375], ADV_RED_A],
};
// University of Pennsylvania, MEAM design guides, "Feeds and Speeds": [row, carbide ft/min, carbide in/tooth at 1/8, 1/4, 1/2, HSS ft/min, HSS in/tooth].
// Aluminium and plastics carbide speeds are printed as "600+".
const ADV_UPN_D = [0.125, 0.25, 0.5];
const ADV_UPN = {
  al: ['Aluminum', [600, null], [0.001, 0.002, 0.004], 300, [0.001, 0.0015, 0.002]],
  brass: ['Brass', [300, 300], [0.001, 0.002, 0.003], 150, [0.001, 0.002, 0.003]],
  mild: ['Mild steel', [250, 250], [0.001, 0.002, 0.003], 100, [0.0005, 0.001, 0.002]],
  plastic: ['Plastics', [600, null], [0.001, 0.003, 0.006], 400, [0.001, 0.0015, 0.002]],
  ss: ['Stainless steel', [200, 200], [0.0005, 0.001, 0.002], 80, [0.0005, 0.001, 0.002]],
  ti: ['Titanium', [150, 150], [0.0005, 0.001, 0.0015], 40, [0.0005, 0.001, 0.0015]],
};
// BenchMate's material classes. Each points at the row of each publisher that names that material; a publisher with no
// such row is left out. kc is the Iscar group used for forces (app/cutforce.js); the matching is BenchMate's own.
const ADV_MATS = [
  { id: 3, name: 'Low carbon steel (1018, 1020, A36)', kc: 1, lms: 5, uf: 'mild', har: 'lowalloy', red: 'low', upn: 'mild' },
  { id: 2, name: 'Free-machining steel, leaded (12L14)', kc: 1, lms: 4, red: 'low', upn: 'mild' },
  { id: 1, name: 'Free-machining steel (1215)', kc: 1, lms: 1, red: 'low', upn: 'mild' },
  { id: 20, name: 'Free-machining steel (1117, 1118)', kc: 1, lms: 2, har: 'lowalloy', upn: 'mild' },
  { id: 21, name: 'Free-machining medium carbon steel (1137, 1144)', kc: 2, lms: 3, har: 'lowalloy' },
  { id: 4, name: 'Medium carbon steel (1045)', kc: 2, lms: 6, uf: 'med', har: 'lowalloy', red: 'med' },
  { id: 5, name: 'Alloy steel (4140, 4150), annealed', kc: 6, lms: 7, red: 'med' },
  { id: 6, name: 'Alloy steel, heat treated (300 to 400 HB)', kc: 9, uf: 'alloy300' },
  { id: 7, name: 'Tool steel O1, annealed', kc: 10, lms: 9, uf: 'tool', har: 'tool', red: 'tool' },
  { id: 8, name: 'Tool steel A2, annealed', kc: 10, lms: 10, uf: 'tool', har: 'tool', red: 'tool' },
  { id: 22, name: 'Tool steel W1, annealed', kc: 10, lms: 8, uf: 'tool' },
  { id: 9, name: 'Stainless steel, austenitic (304, 316)', kc: 14, lms: 11, uf: 'sswh', har: 'aust', red: 'aust', upn: 'ss' },
  { id: 10, name: 'Stainless steel, free-machining (303)', kc: 14, uf: 'ssfree', har: 'austfree', upn: 'ss' },
  { id: 11, name: 'Stainless steel, martensitic (410, 416)', kc: 12, har: 'mart', red: 'mart', upn: 'ss' },
  { id: 12, name: 'Grey cast iron', kc: 15, lms: 12, uf: 'cimed', har: 'grey', red: 'grey' },
  { id: 13, name: 'Brass, free-cutting (C360)', kc: 27, lms: 13, uf: 'brass', har: 'brass', red: 'brass', upn: 'brass' },
  { id: 14, name: 'Bronze', kc: 27, lms: 14, uf: 'bronze', har: 'bronze', red: 'brass' },
  { id: 15, name: 'Aluminium, wrought (6061, 7075)', kc: 22, lms: 15, uf: 'al', har: 'alwr', red: 'al', upn: 'al' },
  { id: 16, name: 'Aluminium, cast', kc: 23, lms: 16, uf: 'al', har: 'alcast', red: 'al', upn: 'al' },
  { id: 17, name: 'Titanium alloy (Ti-6Al-4V)', kc: 37, uf: 'ti', har: 'ti', red: 'ti', upn: 'ti' },
  { id: 18, name: 'Nickel alloy (Inconel 718)', kc: 33, uf: 'inconel', har: 'ni', red: 'ni' },
  { id: 19, name: 'Plastics (acetal, acrylic)', kc: 0, uf: 'acetal', har: 'plastic', upn: 'plastic' },
];
const advMat = id => ADV_MATS.find(m => m.id === id);
// Gaylee Corporation, "Cutting speed recommendations: circular saws" (solid carbide, carbide-tipped and HSS saws), ft/min:
// [row as printed, hardness range as printed, carbide low, high, HSS low, high]. Kyocera's "Slitting saw parameters" reprints the carbide column.
// Each range covers the whole hardness range of the group, so the soft end of a group takes the high end of the speed.
const ADV_SAW = {
  fmcs: ['Free machining carbon steels, wrought', '100 to 425 HB', 130, 555, 30, 130], cs: ['Carbon steels, wrought', '85 to 425 HB', 105, 530, 25, 125],
  as: ['Alloy steels, wrought', '125 to 425 HB', 35, 425, 8, 100], ts: ['Tool steels, wrought', '100 to 375 HB', 35, 470, 8, 110],
  fmss: ['Free machining stainless steels, wrought', '135 to 425 HB', 150, 470, 35, 110], ss: ['Stainless steels, wrought', '135 to 425 HB', 35, 425, 8, 100],
  gci: ['Gray cast irons', '120 to 320 HB', 105, 470, 25, 110], alw: ['Aluminum alloys, wrought', '30 to 150 HB', 3400, 4250, 800, 1000],
  alc: ['Aluminum alloys, cast', '40 to 125 HB', 2125, 5315, 500, 1250], ti: ['Titanium alloys, wrought', '110 to 440 HB', 65, 530, 15, 125],
  cu: ['Copper alloys, wrought', '10 to 100 HRB', 340, 2125, 80, 500], ht: ['High temperature alloys, wrought and cast', '140 to 475 HB', 35, 255, 8, 60],
  tp: ['Plastics, thermoplastics', '', 1065, 1490, 250, 350],
};
// Which Gaylee row each BenchMate material class reads (BenchMate's own matching).
const ADV_SAW_OF = { 3: 'cs', 2: 'fmcs', 1: 'fmcs', 20: 'fmcs', 21: 'fmcs', 4: 'cs', 5: 'as', 6: 'as', 7: 'ts', 8: 'ts', 22: 'ts', 9: 'ss', 10: 'fmss', 11: 'ss', 12: 'gci',
  13: 'cu', 14: 'cu', 15: 'alw', 16: 'alc', 17: 'ti', 18: 'ht', 19: 'tp' };
// Feed per tooth the same sheet prints for all materials (in): carbide saws 0.0002 to 0.0015, HSS saws 0.002 to 0.006.
const ADV_SAW_FZ = { 1: [0.0002, 0.0015], 2: [0.002, 0.006] };
// Starting speed (m/min) and feed per tooth (mm) for a saw: tm 1 carbide, 2 HSS; sp and ag are the slider places 0 to 100.
function advSaw(W, matId, tm, sp, ag) {
  const row = ADV_SAW[ADV_SAW_OF[matId]], t = tm === 1 ? 1 : 2;
  if (!row) return null;
  const v = t === 1 ? [row[2], row[3]] : [row[4], row[5]], fz = ADV_SAW_FZ[t];
  return { row, v, fz, vc: W.range_pick(v[0], v[1], (isFinite(sp) ? sp : 50) / 100) * FT_M, chip: W.range_pick(fz[0], fz[1], (isFinite(ag) ? ag : 50) / 100) * IN_MM };
}
const ADV_MAT_OPTIONS = ADV_MATS.map(m => [m.id, m.name]);
const ADV_COOL = [[1, 'Flood or through-tool coolant (table figures)'], [2, 'Oil put on by hand: 60 % of speed and feed'], [3, 'Dry or mist: no published factor, table figures']];
// The coolant as the cut log keeps it.
const advCoolLog = v => ({ 2: 'Oil by hand', 3: 'Dry or mist' }[v.cool] || 'Flood');
const ADV_PUB = { har: 'Harvey Tool', red0: 'RedLine Tools, uncoated', red1: 'RedLine Tools, AlTiN coated', red2: 'RedLine Tools, TiCN coated', upn: 'University of Pennsylvania guide',
  uf: 'University of Florida design lab', lms: 'LittleMachineShop' };
// Publishers in the order the advisor tries them when the choice is left on "first that lists this material".
const ADV_MILL_SRC = [[0, 'The first publisher that lists this material'], [1, 'Harvey Tool (carbide)'], [2, 'RedLine Tools, uncoated (carbide)'], [3, 'RedLine Tools, AlTiN coated (carbide)'],
  [4, 'RedLine Tools, TiCN coated (carbide)'], [5, 'University of Pennsylvania guide'], [6, 'University of Florida design lab'], [9, 'My own speed and chip load']];
const ADV_MILL_KEYS = { 1: 'har', 2: 'red0', 3: 'red1', 4: 'red2', 5: 'upn', 6: 'uf' };

// Chip load at a diameter (inches) from a publisher's row of printed sizes. Between two printed sizes: the straight line
// (core lerp_at). Below the smallest: the straight line to zero. Above the largest: the largest figure. Returns [value, how].
function advAtSize(W, D, Y, d) {
  const n = D.length, eps = 1e-9;
  if (d < D[0] - eps) return [W.lerp_at(0, 0, D[0], Y[0], d), 'below'];
  if (d > D[n - 1] + eps) return [Y[n - 1], 'above'];
  for (let i = 0; i < n; i++) if (Math.abs(d - D[i]) <= eps) return [Y[i], 'printed'];
  let i = 0; while (i < n - 2 && d > D[i + 1]) i++;
  return [W.lerp_at(D[i], Y[i], D[i + 1], Y[i + 1], d), 'between'];
}
const ADV_HOW = { printed: 'a printed size', between: 'between two printed sizes, read along the straight line', below: 'below the smallest printed size, scaled down with the diameter', above: 'above the largest printed size, largest figure used', range: 'printed for 1/2 to 1-1/2 in cutters' };
// What each publisher prints for end milling this material with this tool material (1 carbide, 2 HSS) at diameter d (inches).
// Each entry: { key, pub, row, v: [low, high] ft/min, open (printed as "more than"), fz: [low, high] in/tooth, how, note }.
function advMillEntries(W, m, tm, d) {
  const out = [];
  const add = (key, row, v, open, fz, how, note) => out.push({ key, pub: ADV_PUB[key], row, v, open, fz, how, note: note || '' });
  if (tm === 1) {
    const h = ADV_HAR[m.har];
    if (h) { const c = advAtSize(W, ADV_HAR_D, h[3], d); add('har', h[0], [h[1], h[2]], false, [c[0], c[0]], c[1]); }
    const r = ADV_RED[m.red];
    if (r) [0, 1, 2].forEach(i => { const lo = advAtSize(W, ADV_RED_D, r[4].map(x => x[0]), d), hi = advAtSize(W, ADV_RED_D, r[4].map(x => x[1]), d);
      add('red' + i, r[0], [r[1 + i][0], r[1 + i][1] == null ? r[1 + i][0] : r[1 + i][1]], r[1 + i][1] == null, [lo[0], hi[0]], lo[1]); });
    const p = ADV_UPN[m.upn];
    if (p) { const c = advAtSize(W, ADV_UPN_D, p[2], d); add('upn', p[0], [p[1][0], p[1][1] == null ? p[1][0] : p[1][1]], p[1][1] == null, [c[0], c[0]], c[1]); }
    const u = ADV_UF[m.uf];
    if (u) { const v = W.apply_factor(u[1], 2.5), s = advUfChip(W, u, d); add('uf', u[0], [v, v], false, s.fz, s.how, '2.5 x the HSS speed of ' + u[1] + ' ft/min; chip load from the HSS table'); }
  } else {
    const u = ADV_UF[m.uf];
    if (u) { const s = advUfChip(W, u, d); add('uf', u[0], [u[1], u[1]], false, s.fz, s.how); }
    const p = ADV_UPN[m.upn];
    if (p) { const c = advAtSize(W, ADV_UPN_D, p[4], d); add('upn', p[0], [p[3], p[3]], false, [c[0], c[0]], c[1]); }
  }
  return out;
}
// University of Florida chip load: printed for 1/2 to 1-1/2 in cutters; smaller cutters are scaled down with the diameter.
function advUfChip(W, u, d) {
  if (d >= 0.5 - 1e-9) return { fz: [u[2], u[3]], how: d > 1.5 + 1e-9 ? 'above' : 'range' };
  return { fz: [W.lerp_at(0, 0, 0.5, u[2], d), W.lerp_at(0, 0, 0.5, u[3], d)], how: 'below' };
}
const advNum = x => (x === '' || x == null) ? 0 : (Number(x) > 0 ? Number(x) : 0);
// Machine limits: a typed box wins, then the active machine profile. live: use the driven-tool top speed.
function advMachine(v, live) {
  const m = typeof Profiles !== 'undefined' ? Profiles.active() : null;
  const pick = (typed, prof) => typed > 0 ? [typed, 'entered'] : (m && advNum(prof) > 0 ? [advNum(prof), m.name] : [0, '']);
  // 0.8.0: in inch mode the boxes are in in/min, hp and lbf·ft; the profile and the core work in mm/min, kW and N·m.
  const inch = typeof state !== 'undefined' && state.sys === 'inch', vfT = advNum(v.vfmax) * (inch ? IN_MM : 1), pT = advNum(v.pmax) / (inch ? KW_HP : 1), tT = advNum(v.tmax) * (inch ? LBF_N * FT_M : 1);
  const n = pick(v.nmax, m ? (live ? m.live_rpm_max : m.rpm_max) : 0), f = pick(vfT, m ? m.feed_max : 0);
  const p = live && !(pT > 0) ? [0, ''] : pick(pT, m ? m.power_kw : 0), t = live && !(tT > 0) ? [0, ''] : pick(tT, m ? m.torque_nm : 0);
  return { name: m ? m.name : '', n: n[0], nSrc: n[1], vf: f[0], vfSrc: f[1], p: p[0], pSrc: p[1], t: t[0], live: !!live };
}
// A top feed for a sentence, in the page's units.
const advVfTxt = vf => typeof state !== 'undefined' && state.sys === 'inch' ? fmt(vf / IN_MM, 1) + ' in/min' : fmt(vf, 0) + ' mm/min';
const advPwTxt = kw => typeof state !== 'undefined' && state.sys === 'inch' ? fmt(kw * KW_HP, 2) + ' hp' : fmt(kw, 2) + ' kW';
// Holder and spindle stiffness (N/um): typed, else the active machine's push test figure, else 0 (rigid). Returns [k, where from].
function advHolderK(v) {
  const m = typeof Profiles !== 'undefined' ? Profiles.active() : null;
  return v.kh > 0 ? [v.kh, 'entered'] : m && advNum(m.holder_k) > 0 ? [advNum(m.holder_k), m.name] : [0, ''];
}
// Where the "How hard is this cut" slider starts, from the rigidity class of the active machine (BenchMate's own choice).
function advHardDefault() {
  const m = typeof Profiles !== 'undefined' ? Profiles.active() : null, c = m ? String(m.rigidity || '') : '';
  return c.indexOf('Light') === 0 ? 25 : c === 'Heavy' ? 75 : 50;
}
// 0.8.0: inputs grouped under headings (the job, the tool, the cut; the rest folded away).
const advSec = (f, title, fold) => Object.assign({}, f, { sec: [title, !!fold] });
const ADV_COAT_FIELD = { id: 'coat', label: 'Coating', unit: '', def: 0, options: COAT_OPTIONS, common: COAT_COMMON, search: true, wide: true };
const advMachineSec = () => [advSec(ADV_MACHINE_FIELDS[0], 'Machine limits (blank = the active machine)', true)].concat(ADV_MACHINE_FIELDS.slice(1));
const ADV_MACHINE_FIELDS = [
  { level: 'advanced', id: 'nmax', label: 'Top spindle speed (blank = active machine)', unit: 'RPM', def: '' },
  { level: 'advanced', id: 'vfmax', label: 'Top feed rate (blank = active machine)', unit: 'mm/min', def: '' },
  { level: 'advanced', id: 'pmax', label: 'Spindle power (blank = active machine)', unit: 'kW', def: '' },
  { level: 'advanced', id: 'tmax', label: 'Spindle torque (blank = active machine)', unit: 'N·m', def: '' },
  { level: 'advanced', id: 'eta', label: 'Machine efficiency', unit: '0-1', def: 0.8 },
];
// The stability model of the milling advisor's cut (see lobechart.js), or null when it cannot be built.
function advMillLobe(v, W, r) {
  if (!isFinite(r.kc) || !(v.L > 0) || typeof lobeModel !== 'function') return null;
  const m = lobeModel(W, { d: v.dsh > 0 ? v.dsh * r.k : r.dmm, L: v.L * r.k, e: r.eGpa, tm: r.tm, z: v.z, ae: r.ae, D: r.dmm, kc: r.kc, fnat: v.fnat, ktip: v.ktip, zeta: v.zeta, beta: v.beta });
  return m && m.crit > 0 ? m : null;
}
// Where the advisor's cut sits against the stability line at its own speed.
// state: 0 below the line, 1 above it, 2 above it at a low speed where the model cannot say (best speeds too close together, process damping left out).
function advMillChatter(v, W, r) {
  const m = advMillLobe(v, W, r);
  if (!m) return null;
  const b = m.lim(r.rpm), pk = m.pockets(r.rpm), gap = pk[1] - pk[0];
  if (!isFinite(b)) return null;
  const ok = r.ap <= b * (1 + 1e-9), slow = isFinite(gap) && gap < 0.05 * r.rpm;
  // the next best speed the machine can reach: the higher one first
  const up = [pk[1], pk[0]].find(x => isFinite(x) && x > 0 && !(r.mach.n > 0 && x > r.mach.n));
  return { state: ok ? 0 : slow ? 2 : 1, b, up, crit: m.crit };
}
const ADV_LIMITS = { 1: 'Tool deflection', 2: 'Spindle power', 3: 'Spindle torque', 7: 'Top spindle speed', 8: 'Top feed rate' };
// 'of Haas VF-2' or 'you entered', after 'the top speed' and the like.
const advOf = src => (src === 'entered' ? 'you entered' : src ? 'of ' + src : 'of the machine');
const advTile = (name, value, note, state) => '<div class="tile ' + state + '"><b>' + name + '</b><span>' + value + '</span><i>' + note + '</i></div>';
// Display bands for a share of a limit: up to 80 % good, to 100 % caution, above that over. These bands only colour the tile.
const advBand = u => (u > 1.0005 ? 'over' : u > 0.8 ? 'caution' : 'good');
const advPct = u => Math.round(u * 100) + ' %';
const advCard = (name, why, fix, over) => '<div class="limcard' + (over ? ' over' : '') + '"><h3>What is limiting this cut</h3><div class="lname">' + name + '</div><p>' + why + '</p>' + (fix ? '<p class="fix"><b>One fix:</b> ' + fix + '</p>' : '') + '</div>';
const ADV_START_NOTE = 'A starting point from published tables, not a promise. Publishers differ, tools and setups differ: start here, listen to the cut and adjust.';
// Deflection limits used when the box is blank: BenchMate\'s own starting figures (0.05 mm roughing, 0.01 mm finishing).
const advDeflDefault = op => (op === 3 ? 0.01 : 0.05);

// One evaluation of the milling advisor, shared by the result rows, the suggestions, the panel, the table and the drawing.
function advMillRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat);
  if (!m || !(v.d > 0 && v.z > 0)) return null;
  const tm = v.tm === 2 ? 2 : 1, dmm = v.d * k, din = dmm / IN_MM, other = !toolMatTabled(v.tm || 1);
  const entries = other ? [] : advMillEntries(W, m, tm, din);
  let e = null, fell = '';
  if (v.src !== 9) {
    e = entries.find(x => x.key === ADV_MILL_KEYS[v.src]) || null;
    if (!e && entries.length) { e = entries[0]; if (v.src > 0) fell = (ADV_MILL_SRC.find(o => o[0] === v.src) || ['', ''])[1] + ' prints nothing for this material and tool material.'; }
  }
  const tS = (isFinite(v.sp) ? v.sp : 50) / 100, tA = (isFinite(v.ag) ? v.ag : 50) / 100, tH = (isFinite(v.hard) ? v.hard : 50) / 100;
  const cool = v.cool === 2 ? 0.6 : 1;
  let vTab = NaN, chipTab = NaN;
  if (e) { vTab = W.range_pick(e.v[0], e.v[1], tS) * FT_M; chipTab = W.range_pick(e.fz[0], e.fz[1], tA) * IN_MM; }
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  if (v.fzown > 0) chipTab = v.fzown * k;
  if (!(vTab > 0 && chipTab > 0)) return { m, tm, entries, e, none: true, fell, other };
  const vc = W.apply_factor(vTab, cool), chip = W.apply_factor(chipTab, cool);
  const op = [0, 1, 2, 3].includes(v.op) ? v.op : 1, lf = v.lf > 0 ? v.lf * k : 0;
  const sAe = W.mill_engagement(op, dmm, lf, tH, 0), sAp = W.mill_engagement(op, dmm, lf, tH, 1);
  const aeL = v.ae > 0, apL = v.ap > 0, ae = aeL ? Math.min(v.ae * k, dmm) : sAe, ap = apL ? v.ap * k : sAp;
  const g = kcGroup(m.kc), mach = advMachine(v, v.spn === 1), pE = E_PRESETS[tm], eGpa = v.E > 0 ? v.E * eField(s).k : pE.gpa;
  const lim = v.lim > 0 ? v.lim * k : advDeflDefault(op), ratio = v.ratio > 0 ? v.ratio : 1, kh = advHolderK(v);
  // Ball nose: the speed is set at the largest diameter in the cut at the starting depth, 2 sqrt(ap (D - ap)), so the spindle turns
  // faster than for a square end. If the depth is reduced later the diameter in the cut only gets smaller: the speed is then a little under the table's.
  const ball = v.shape === 1, de0 = ball ? W.ball_eff_dia(dmm, ap, 0) : dmm, vcEng = ball ? W.speed_at_nominal_dia(vc, dmm, de0) : vc;
  const args = [dmm, v.z, v.dsh > 0 ? v.dsh * k : 0, v.L > 0 ? v.L * k : 0, lf, v.kf > 0 ? v.kf : 0, eGpa, vcEng, chip, g ? g[5] : 0, g && g[6] != null ? g[6] : 0, ae, ap,
    (apL ? 1 : 0) + (aeL ? 2 : 0), mach.n, mach.vf, mach.p, mach.t, v.eta > 0 ? v.eta : 0, ratio, v.L > 0 ? lim : 0, kh[0]];
  const A = i => W.advise_mill(...args, i), de = ball ? W.ball_eff_dia(dmm, A(5), 0) : NaN;
  return { ball, de, de0, vcDe: ball ? W.vc_from_rpm(A(0), de) : NaN, kh: kh[0], khSrc: kh[1], m, tm, entries, e, fell, g, mach, op, k, inch, vTab, chipTab, cool, vc, chip, sAe, sAp, aeL, apL, ae0: ae, ap0: ap, lim, limOwn: v.lim > 0, ratio, eGpa, eSrc: v.E > 0 ? 'as entered' : pE.name + ' preset', A,
    srcAe: W.mill_engagement(op, dmm, lf, tH, 2), srcAp: W.mill_engagement(op, dmm, lf, tH, 3), dmm,
    rpm: A(0), vcA: A(1), fz: A(2), vf: A(3), ae: A(4), ap: A(5), hm: A(6), hex: A(7), kc: A(8), q: A(9), pNet: A(10), pSp: A(11), tq: A(12), defl: A(13),
    limit: A(14), reduced: A(15), rpmCap: A(16) > 0, feedCap: A(17) > 0, useD: A(18), useP: A(19), pAv: A(20), solid: A(21) > 0, rpmTab: A(22) };
}
const ADV_ENG_SRC = { 1: 'Mitsubishi Materials', 2: 'Helical Solutions', 3: "BenchMate's own starting figure", 4: 'full width: a slot' };
const ADV_OPS = [[1, 'Roughing on the side (shoulder)'], [0, 'Slotting (full width)'], [2, 'High-speed or adaptive path (light width, full depth)'], [3, 'Finishing a wall']];

TOOLS.push(
{
  id: 'advmill', level: 'advanced', group: 'Speeds and feeds', title: 'Milling advisor',
  pick: { map: { d: 'dia', dsh: 'shank', L: 'stick', lf: 'flute_len', tm: 'material', z: 'flutes' }, clear: ['dsh', 'lf'] },
  desc: 'Pick the material and the end mill: the advisor starts from a published speed and chip load, suggests a width and depth of cut, then checks them against your machine and the stiffness of the tool and says in plain words what limits the cut. Type your own width or depth and it is locked: the advice works around it.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true, sec: ['The job'] },
    { id: 'op', label: 'Kind of cut', unit: '', def: 1, options: ADV_OPS, wide: true },
    { id: 'cool', label: 'Coolant', unit: '', def: 1, options: ADV_COOL, wide: true },
    { id: 'tm', label: 'Tool material', unit: '', def: 1, options: TOOLMAT_OPTIONS, sec: ['The tool'] },
    ADV_COAT_FIELD,
    { id: 'd', label: 'End mill diameter D', unit: lenU(s), def: s === 'inch' ? 0.5 : 12 },
    { id: 'z', label: 'Number of flutes', unit: '', def: 4 },
    { id: 'L', label: 'Stick-out (holder face to tip)', unit: lenU(s), def: s === 'inch' ? 1.5 : 40 },
    { id: 'ld', label: 'Stick-out (in tool diameters: drag, or type the length)', unit: '', def: '', slider: { min: 1.5, max: 6.5, step: 0.25, labels: ['Short', 'Normal', 'Long'] } },
    { id: 'lf', label: 'Flute length', unit: lenU(s), def: s === 'inch' ? 1 : 26 },
    { id: 'shape', label: 'End of the tool', unit: '', def: 0, options: [[0, 'Square or corner radius'], [1, 'Ball nose']] },
    { id: 'ae', label: 'Width of cut ae (blank = suggested)', unit: lenU(s), def: '', lock: true, sec: ['The cut'] },
    { id: 'ap', label: 'Depth of cut ap (blank = suggested)', unit: lenU(s), def: '', lock: true },
    { id: 'hard', label: 'How hard is this cut', unit: '', def: advHardDefault(), slider: { min: 0, max: 100, step: 5, labels: ['Light', 'Balanced', 'Heavy'] } },
    { id: 'ag', label: 'Aggressiveness (chip load in the printed range)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Gentle', 'Middle', 'Aggressive'] } },
    { id: 'sp', label: 'Speed in the printed range (hard stock: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { level: 'advanced', id: 'src', label: 'Starting figures from', unit: '', def: 0, options: ADV_MILL_SRC, wide: true, sec: ['Your own figures and the tool in detail', true] },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'fzown', label: 'Your own chip load (wins over the table)', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'spn', label: 'Spindle', unit: '', def: 0, options: [[0, 'Main spindle'], [1, 'Driven (live) tool']] },
    { level: 'advanced', id: 'lim', label: 'Deflection allowed at the tip (blank = 0.05 mm rough, 0.01 mm finish)', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'kh', label: 'Holder and spindle stiffness at the holder face (blank = active machine, else rigid)', unit: 'N/µm', def: '' },
    { level: 'advanced', id: 'dsh', label: 'Shank diameter (blank = D)', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'kf', label: 'Effective flute diameter / D (blank = solid rod)', unit: 'x D', def: '' },
    { level: 'advanced', id: 'E', label: "Young's modulus E (blank = preset)", unit: eField(s).u, def: '' },
    { level: 'advanced', id: 'ratio', label: 'Bending force / tangential force (blank = 1)', unit: '', def: '' },
  ].concat(advMachineSec(), [
    { level: 'expert', id: 'fnat', label: 'Tap test: natural frequency at the tool tip (blank = tool as a bar)', unit: 'Hz', def: '', sec: ['Expert: tap test and tool life', true] },
    { level: 'expert', id: 'ktip', label: 'Tap test: stiffness at the tool tip (blank = tool as a bar)', unit: 'N/mm', def: '' },
    { level: 'expert', id: 'zeta', label: 'Damping ratio (blank = 0.03, assumed)', unit: '', def: '' },
    { level: 'expert', id: 'beta', label: 'Force angle beta (blank = 62, assumed)', unit: 'deg', def: '' },
    { level: 'expert', id: 'tn', label: 'Tool life: your Taylor exponent n', unit: '', def: '' },
    { level: 'expert', id: 'tcn', label: 'Tool life: your Taylor constant C (speed for 1 min life)', unit: spdU(s), def: '' },
  ]),
  pairs: [['L', 'ld', v => v.L / v.d, (v, W) => W.apply_factor(v.ld, v.d), 'both']],
  suggest: (v, W, s) => { const r = advMillRun(v, W, s); return r && !r.none ? { ae: r.sAe / r.k, ap: r.sAp / r.k } : {}; },
  calc: (v, W, s) => {
    const r = advMillRun(v, W, s);
    if (!r) return [];
    if (r.none && r.other) return [R('Starting figures', 'No speed table for cermet, ceramic, CBN or PCD tools is built in: type the maker\'s cutting speed and chip load for the grade (Advanced, Your own figures)', '', 0)];
    if (r.none) return [R('Starting figures', r.entries.length ? 'Pick a publisher, or type your own speed and chip load' : 'No publisher in the table lists this material for this tool material: type your own speed and chip load (Advanced)', '', 0)];
    const inch = r.inch, k = r.k, lu = lenU(s), dpL = inch ? 4 : 3, dpF = inch ? 5 : 4;
    const how = (locked, v0, vNow, what, src) => (locked ? 'yours, locked' : Math.abs(vNow - v0) > 1e-9 * v0 ? 'reduced from ' + fmt(v0 / k, dpL) + ' ' + lu + ' to fit ' + what : 'suggested: ' + src);
    const limName = (ADV_LIMITS[r.limit] || '').toLowerCase();
    const rows = [
      R('Spindle speed', r.rpm, 'RPM', 0),
      R('Table feed', r.vf / k, feedMinU(s), inch ? 2 : 0, undefined, { big: true, hl: 'Table feed' }),
      R('Feed per tooth', r.fz / k, lu, dpF, undefined, { big: true, hl: 'Feed per tooth' }),
      r.ball ? R('Cutting speed at the largest diameter in the cut', inch ? r.vcDe / FT_M : r.vcDe, spdU(s), 0) : R('Cutting speed at the tool', inch ? r.vcA / FT_M : r.vcA, spdU(s), 0),
      R('Width of cut ae (' + how(r.aeL, r.ae0, r.ae, limName, ADV_ENG_SRC[r.srcAe]) + ')', r.ae / k, lu, dpL),
      R('Depth of cut ap (' + how(r.apL, r.ap0, r.ap, limName, ADV_ENG_SRC[r.srcAp]) + ')', r.ap / k, lu, dpL),
      R('Removal rate', inch ? r.q / IN3_CM3 : r.q, inch ? 'in3/min' : 'cm3/min', 2),
    ];
    if (isFinite(r.pSp)) {
      rows.push(R('Spindle power needed', r.pSp, 'kW', 2));
      if (inch) rows.push(R('Spindle power needed', r.pSp * KW_HP, 'hp', 2));
      rows.push(R('Spindle torque needed', inch ? r.tq * NM_LBFIN : r.tq, inch ? 'lbf in' : 'N m', inch ? 1 : 2));
    } else rows.push(R('Power and torque', 'No specific cutting force is published for this material group, so power, torque and deflection are not worked out', '', 0));
    if (r.ball) rows.push(R('Ball nose: largest diameter in the cut at this depth', r.de / k, lu, dpL));
    if (isFinite(r.defl)) rows.push(R(r.kh > 0 ? 'Tool tip deflection (tool bending and a holder of ' + fmt(r.kh, 1) + ' N/µm giving way, ' + (r.khSrc === 'entered' ? 'entered' : 'from ' + r.khSrc) + ')' : 'Tool tip deflection (holder and spindle taken as rigid)', r.defl / k, lu, inch ? 5 : 4));
    if (v.tn > 0 && v.tcn > 0) rows.push(R('Tool life at this speed (Taylor, your n and C)', W.taylor_life(inch ? (r.ball ? r.vcDe : r.vcA) / FT_M : (r.ball ? r.vcDe : r.vcA), v.tn, v.tcn), 'min', 0));
    if (!r.ball) { const ra = W.mill_finish(r.fz, v.z, r.dmm / 2, 1), ra1 = W.mill_finish(r.fz, v.z, r.dmm / 2, 3), fu = x => (inch ? x / IN_MM * 1e6 : x * 1000);
      if (isFinite(ra)) rows.push(R('Finish on the wall, theoretical Ra' + (isFinite(ra1) ? ' (' + fmt(fu(ra1), inch ? 1 : 2) + ' if runout leaves one tooth marking)' : ''), fu(ra), inch ? 'uin' : 'um', inch ? 1 : 3)); }
    rows.push(R('Chip thickness: mean hm', r.hm / k, lu, dpF), R('Chip thickness: largest hex', r.hex / k, lu, dpF));
    if (isFinite(r.kc)) rows.push(R('Specific cutting force kc at hm (Iscar group ' + r.g[0] + ')', r.kc, 'N/mm2', 0));
    // The table value beside the corrected one.
    const e = r.e, src = v.vown > 0 ? 'your own figure' : e.pub + (r.cool < 1 ? ', before the coolant factor' : '');
    rows.push(R('From the table: cutting speed (' + src + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 0));
    rows.push(R('From the table: chip load (' + (v.fzown > 0 ? 'your own figure' : e.pub + ', ' + ADV_HOW[e.how]) + ')', r.chipTab / k, lu, dpF));
    rows.push(R('From the table: spindle speed', r.rpmTab, 'RPM', 0));
    if (r.cool < 1) rows.push(R('Coolant factor on speed and feed (University of Florida, oil by hand)', r.cool, 'x', 2));
    if (Math.abs(r.fz - r.chip) > 1e-9 * r.chip && !r.feedCap && r.reduced !== 3) rows.push(R('Chip thinning: feed per tooth raised to keep the chip thickness', W.rctf(r.ae, r.dmm), 'x', 3));
    if (r.fell) rows.push(R('Publisher', r.fell + ' Using ' + e.pub + '.', '', 0));
    if (v.cool === 3) rows.push(cfNote('Dry or mist: no publisher in the table prints a factor for it, so the table figures are used unchanged. Watch the heat and the chips.'));
    if (e && e.open && !(v.vown > 0)) rows.push(cfNote(e.pub + ' prints this speed as "more than ' + e.v[0] + ' ft/min": the low figure is used.'));
    if (r.ball) rows.push(cfNote('Ball nose: the spindle speed is set so the table speed is reached at the largest diameter in the cut, 2 x sqrt(ap x (D - ap)), not at the full diameter. Width, depth and feed are worked as for a square end: the feed is not raised for the thinner chip of a shallow ball cut, and the stepover for a finish is on the Ball-nose cutters page.'));
    if (r.solid && v.lf > 0) rows.push(cfNote('Deflection treats the tool as a solid rod of the shank diameter: the fluted part is weaker, so the real figure is higher. Enter the effective flute diameter (Advanced) if you have it.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => {
    const r = advMillRun(v, W, s);
    if (!r) return '';
    const tmc = toolMatCard(v.tm || 1, v.coat || 0, v.mat);
    if (r.none) return tmc;
    const inch = r.inch, k = r.k, lu = lenU(s), f = (x, dp) => fmt(x, dp);
    let tiles = advTile('Top speed', r.rpmCap ? 'Held to it' : r.mach.n > 0 ? 'Inside' : 'Not checked', r.rpmCap ? 'held to the top speed ' + advOf(r.mach.nSrc) : r.mach.n > 0 ? 'inside the top speed ' + advOf(r.mach.nSrc) : 'no machine picked', r.rpmCap ? 'caution' : 'good');
    if (isFinite(r.useP)) tiles += advTile(r.limit === 3 ? 'Torque' : 'Power', advPct(r.useP), 'of ' + advPwTxt(r.pAv) + ' at this speed', advBand(r.useP));
    else tiles += advTile('Power', isFinite(r.pSp) ? advPwTxt(r.pSp) + '' : 'not worked out', r.mach.live ? 'driven tool: type its power to check it' : 'pick a machine to check it', '');
    if (isFinite(r.useD)) tiles += advTile('Deflection', f(r.defl / k, inch ? 5 : 3) + ' ' + lu, advPct(r.useD) + ' of ' + f(r.lim / k, inch ? 4 : 2) + ' ' + lu + (r.limOwn ? '' : ' (starting figure)'), advBand(r.useD));
    else tiles += advTile('Deflection', 'not worked out', 'enter the stick-out', '');
    const ch = advMillChatter(v, W, r), dpc = inch ? 4 : 3;
    if (ch) tiles += advTile('Chatter (simple model)', ch.state === 0 ? 'Below the line' : ch.state === 1 ? 'Above the line' : 'Cannot say',
      ch.state === 2 ? 'low speed: the model leaves out process damping' : 'steady up to ' + f(ch.b / k, dpc) + ' ' + lu + ' deep at this speed', ch.state === 0 ? 'good' : ch.state === 1 ? 'caution' : '');
    const red = r.reduced === 1 ? 'The depth of cut was reduced from ' + f(r.ap0 / k, 3) + ' to ' + f(r.ap / k, 3) + ' ' + lu + '.' : r.reduced === 2 ? 'Your depth is locked, so the width of cut was reduced from ' + f(r.ae0 / k, 3) + ' to ' + f(r.ae / k, 3) + ' ' + lu + '.'
      : r.reduced === 3 && !r.feedCap ? 'Your width and depth are locked, so the feed per tooth was reduced to ' + f(r.fz / k, inch ? 5 : 4) + ' ' + lu + '.' : '';
    let card;
    if (r.limit === 1) card = advCard('Tool deflection', 'At the table feed the tool tip would bend more than ' + f(r.lim / k, inch ? 4 : 2) + ' ' + lu + '. ' + red, 'Shorten the stick-out. Deflection goes with its cube, so a quarter less stick-out more than halves it.');
    else if (r.limit === 2) card = advCard('Spindle power', 'The cut would need more than the ' + advPwTxt(r.pAv) + ' the spindle has at this speed. ' + red, r.reduced === 1 ? 'Nothing more to do: the reduced depth of cut fits. For more removal, a narrower and deeper cut uses the same power with less deflection.' : 'Unlock the depth of cut and let it come down instead.');
    else if (r.limit === 3) card = advCard('Spindle torque', 'This speed is below the base speed of the spindle, where it gives torque, not full power: ' + advPwTxt(r.pAv) + ' here. ' + red, 'Use a smaller cutter: torque is cutting force times the cutter radius, and the smaller cutter also runs faster.');
    else if (r.limit === 8) card = advCard('Top feed rate', 'The table feed would be more than ' + advVfTxt(r.mach.vf) + ', the top feed ' + advOf(r.mach.vfSrc) + ', so the feed per tooth was reduced to ' + f(r.fz / k, inch ? 5 : 4) + ' ' + lu + '.', 'Take a wider or deeper cut at this feed: the chip is thinner than the table asks for, so there is room.');
    else if (r.limit === 7) card = advCard('Top spindle speed', 'The table speed needs ' + f(r.rpmTab, 0) + ' RPM. The top speed is ' + f(r.mach.n, 0) + ' RPM, so the tool cuts at ' + f(inch ? r.vcA / FT_M : r.vcA, 0) + ' ' + spdU(s) + ' and the feed follows the speed.', 'Use a larger cutter if the job allows: it reaches the table speed at fewer RPM.');
    else if (ch && ch.state === 1) card = advCard('Chatter (simple tool model)', 'Power, torque and deflection fit, but at ' + f(r.rpm, 0) + ' RPM the stability chart keeps the cut steady only up to ' + f(ch.b / k, dpc) + ' ' + lu + ' deep, and this cut is ' + f(r.ap / k, dpc) + ' ' + lu + ' deep. The model is the tool alone, so take it as a warning, not a verdict.',
      (ch.up ? 'Raise the speed to the next best speed, just above ' + f(ch.up, 0) + ' RPM (drag the marker on the stability chart to see the limit there), or take' : 'Take') + ' the depth down to ' + f(ch.b / k, dpc) + ' ' + lu + '.');
    else card = advCard('Nothing', 'The table speed and chip load fit' + (r.mach.name ? ' ' + r.mach.name : '') + (isFinite(r.useD) ? (r.mach.name ? ' and' : '') + ' the stiffness of the tool.' : '.') + (r.mach.name ? '' : ' No machine is picked, so power, torque and top speed are not checked: pick one in the title bar.'), '');
    return '<div class="tiles">' + tiles + '</div>' + card + tmc;
  },
  table: (v, W, s) => {
    const r = advMillRun(v, W, s);
    if (!r || !r.entries.length) return null;
    const inch = r.inch, sp = x => fmt(inch ? x : x * FT_M, 0), cl = x => fmt(inch ? x : x * IN_MM, inch ? 4 : 3);
    const used = r.e, lo = used ? used.v[0] : 0, hi = used ? used.v[1] : 0;
    const rows = r.entries.map(e => [e.pub, e.row + (e.note ? ' (' + e.note + ')' : ''), (e.open ? 'over ' + sp(e.v[0]) : e.v[0] === e.v[1] ? sp(e.v[0]) : sp(e.v[0]) + ' to ' + sp(e.v[1])) + ' ' + spdU(s),
      (e.fz[0] === e.fz[1] ? cl(e.fz[0]) : cl(e.fz[0]) + ' to ' + cl(e.fz[1])) + ' ' + lenU(s), e === used && !(v.vown > 0) ? 'used' : !used ? '' : (e.open || used.open || (e.v[0] <= hi && e.v[1] >= lo)) ? 'speeds overlap' : e.v[0] > hi ? 'prints a higher speed' : 'prints a lower speed']);
    const lm = ADV_LMS[r.m.lms];
    if (lm && r.tm === 2) rows.push([ADV_PUB.lms, lm[0] + ' (milling table; tool material not stated)', (lm[3][0] === lm[3][1] ? sp(lm[3][0]) : sp(lm[3][0]) + ' to ' + sp(lm[3][1])) + ' ' + spdU(s), 'not printed', 'speed only']);
    return { fold: true, title: 'Sources: what each publisher prints for this material, ' + (r.tm === 1 ? 'carbide' : 'HSS') + ' end mill of this size', head: ['Publisher', 'Row as printed', 'Speed', 'Chip load per tooth', ''], rows, text: true };
  },
  // Stability chart: the tool as a round bar of the shank diameter (or a tap test), the cutting force from kc at the mean chip thickness.
  widget: (v, W, s) => {
    const r = advMillRun(v, W, s);
    if (!r || r.none) return null;
    const m = advMillLobe(v, W, r);
    if (!m) return null;
    const vcOf = n => W.vc_from_rpm(n, r.de0);
    return el => lobeChartMount(el, m, { key: 'advmill:' + s, rpm: r.rpm, ap: r.ap, nmax: r.mach.n, inch: r.inch,
      use: n => sendTo('advmill', { vown: r.inch ? vcOf(n) / FT_M : vcOf(n) }) });
  },
  sends: (v, W, s) => {
    const r = advMillRun(v, W, s);
    if (!r || r.none) return [];
    const k = r.k;
    return [['Check this cut in detail', 'cutopt', { d: v.d, dsh: v.dsh > 0 ? v.dsh : '', L: v.L, lf: v.lf > 0 ? v.lf : '', kf: v.kf > 0 ? v.kf : '', mat: r.tm, z: v.z, ae: r.ae / k, ap: r.ap / k, fz: r.fz / k,
      speed: r.inch ? r.vcA / FT_M : r.vcA, rpm: '', kc: isFinite(r.kc) ? Math.round(r.kc) : '', ratio: r.ratio, lim: r.lim / k }],
      ['Feed rate calculator', 'feed', { rpm: Math.round(r.rpm), z: v.z, fz: r.fz / k }],
      ...(r.ball ? [] : [['Milling surface finish', 'millfinish', { surf: 2, fz: r.fz / k, z: v.z, d: v.d }]]),
      ['Plunge roughing with this tool', 'advplunge', { mat: v.mat, tm: r.tm, d: v.d, z: v.z }],
      ...(r.ball ? [['Ball-nose effective diameter, speed and feed', 'balleff', { d: v.d, ap: r.ap / k }]] : []),
      ['Tool life and cost per part', 'toollife', { v: Math.round(r.inch ? r.vcA / FT_M : r.vcA) }],
      ['Log this cut', 'cutlog', { op: 'Milling', material: r.m.name, tm: r.tm, coolant: advCoolLog(v), d: v.d, z: v.z, rpm: Math.round(r.rpm), speed: Math.round(r.inch ? r.vcA / FT_M : r.vcA), feed: +(r.fz / k).toPrecision(4), feedu: 'tooth', ap: +(r.ap / k).toPrecision(4), ae: +(r.ae / k).toPrecision(4) }]];
  },
  working: 'Order of work. 1: starting cutting speed and chip load from the chosen publisher\'s table for the material, tool material and cutter diameter; the sliders pick a place inside the printed range. Between two printed diameters the chip load is read along the straight line; below the smallest it is scaled down with the diameter. 2: coolant factor. 3: spindle speed n = 1000 Vc / (pi D), held to the machine\'s top speed. 4: width ae and depth ap suggested for the kind of cut (slot: full width, depth 0.2 D to 1 D; shoulder roughing: half the diameter wide, one diameter deep; high-speed path: 7 to 30 % of D wide, up to 2 D deep; finishing: 2 to 5 % of D wide, 1.5 D deep), depth held to the flute length. 5: feed per tooth fz = chip load x chip thinning factor for the width (1 at half the diameter or more), so the chip keeps its thickness in a light cut. 6: table feed Vf = n x z x fz, held to the machine\'s top feed. 7: specific cutting force kc = kc1.1 x hm^(-mc) at the mean chip thickness. 8: power Pc = ae x ap x Vf x kc / 60 000 000 kW, spindle power = Pc / efficiency, torque = P x 60 000 / (2 pi n), checked against P(n) = min(P_max, T_max x 2 pi n / 60 000). 9: tool tip deflection as a cantilever under the tangential force (x the bending ratio). If a limit is passed the depth is reduced; if you locked the depth, the width; if you locked both, the feed. A locked value is never changed. The chip loads are used as the chip thickness for a cut half the diameter wide or wider. BenchMate\'s own starting figures, which no publisher prints: 1 D depth for shoulder roughing, 1.5 D for finishing, bending force equal to the tangential force, 0.05 mm (rough) and 0.01 mm (finish) allowed deflection, and tile colours at 80 % and 100 % of a limit.',
  source: 'Speeds and chip loads: Harvey Tool, "General Machining Guidelines"; RedLine Tools catalogue p. 216 (general purpose carbide end mills); University of Pennsylvania MEAM, "Feeds and Speeds" guide; University of Florida MAE design lab, "Speeds and Feeds" (HSS speeds, chip loads, carbide factor 2.5, 60 % for oil by hand); LittleMachineShop, "Cutting Speeds". Width and depth: Mitsubishi Materials course "Depth of cut"; Helical Solutions, Machining Guidebook (2016) pp. 11, 31-32. kc: Iscar material groups. Formulas: Sandvik Coromant milling formulas; beam deflection: Gere and Goodno. See docs/sources.md, "Advisor".',
},
);

// ---------------- Drilling, reaming and turning ----------------
// Open Oregon Educational Resources, "Manufacturing Processes 4-5", unit 2, Table 1 "Cutting speeds for material types" (ft/min).
// The table names neither the tool material nor the operation, so it is shown for comparison only and never used as the start.
const ADV_OO = { low: ['Low carbon steel', 40, 140], med: ['Medium carbon steel', 70, 120], free: ['Free-machining steel', 100, 150], ss304: ['Stainless steel 302, 304', 60, 60],
  alloy: ['Alloy steel SAE 4130, 4140', 70, 70], tool: ['Tool steel', 40, 70], grey: ['Gray cast iron', 50, 80], al: ['Aluminum alloys', 300, 400], ti: ['Titanium alloy', 20, 60],
  inconel: ['Nickel alloy, Inconel', 5, 10], bronze: ['Bronze, regular', 90, 150], brass: ['Brass and aluminum', 200, 350] };
const ADV_OO_OF = { 3: 'low', 2: 'free', 1: 'free', 20: 'free', 21: 'free', 4: 'med', 5: 'alloy', 7: 'tool', 8: 'tool', 22: 'tool', 9: 'ss304', 12: 'grey', 13: 'brass', 14: 'bronze', 15: 'al', 16: 'al', 17: 'ti', 18: 'inconel' };
ADV_PUB.oo = 'Open Oregon, Manufacturing Processes 4-5'; ADV_PUB.ics = 'ICS Cutting Tools'; ADV_PUB.gam = 'Gammons Hoaglund'; ADV_PUB.mit = 'Mitsubishi Materials';
// ICS Cutting Tools, "Reaming recommendations": speed (ft/min) and feed (in/rev) by material class, stock to leave by reamer diameter (inches, on the diameter).
// No feed is printed for steel under Rockwell C30.
const ADV_ICS = { steel30: ['Steel, under Rockwell C30', 60, 90, null, null], steel3040: ['Steel, Rockwell C30 to 40', 35, 65, 0.004, 0.008], ci: ['Cast iron and malleable iron', 50, 85, 0.005, 0.012], nf: ['Non-ferrous materials', 90, 175, 0.005, 0.012] };
const ADV_ICS_OF = { 1: 'steel30', 2: 'steel30', 3: 'steel30', 4: 'steel30', 5: 'steel30', 20: 'steel30', 21: 'steel30', 7: 'steel30', 8: 'steel30', 22: 'steel30', 6: 'steel3040', 12: 'ci', 13: 'nf', 14: 'nf', 15: 'nf', 16: 'nf', 19: 'nf' };
const ADV_ICS_STOCK = [[0.0625, 0.003, 0.005], [0.125, 0.004, 0.008], [0.25, 0.006, 0.012], [0.375, 0.008, 0.014], [0.5, 0.010, 0.015], [0.75, 0.012, 0.018]];
const advIcsStock = din => ADV_ICS_STOCK.find(r => din <= r[0] + 1e-9) || null;
const advRange = (a, b, f) => (a === b ? f(a) : f(a) + ' to ' + f(b));
const advPickEntry = (entries, key) => entries.find(x => x.key === key) || null;
// Shared limit card for the hole and turning advisors.
function advHoleCard(r, s, what) {
  const f = (x, dp) => fmt(x, dp), inch = s === 'inch';
  if (r.limit === 2 || r.limit === 3) return advCard(r.limit === 3 ? 'Spindle torque' : 'Spindle power', 'The cut would need more than the ' + advPwTxt(r.pAv) + ' the spindle has at this speed. ' + (r.over ? 'Your values are locked, so nothing was changed: the cut is over the limit.' : r.redText), r.over ? 'Unlock the ' + what + ' and let it come down.' : r.fixText, r.over);
  if (r.limit === 8) return advCard('Top feed rate', 'The feed would be more than ' + advVfTxt(r.mach.vf) + ', the top feed ' + advOf(r.mach.vfSrc) + ', so the feed per revolution was reduced.', 'Nothing more to do: a lower feed per revolution is safe for the tool.');
  if (r.limit === 7) return advCard('Top spindle speed', 'The table speed needs ' + f(r.rpmTab, 0) + ' RPM. The top speed is ' + f(r.mach.n, 0) + ' RPM, so the cut runs at ' + f(inch ? r.vcA / FT_M : r.vcA, 0) + ' ' + spdU(s) + '.', r.fixRpm);
  return advCard('Nothing', 'The table speed and feed fit' + (r.mach.name ? ' ' + r.mach.name + '.' : '. No machine is picked, so power, torque and top speed are not checked: pick one in the title bar.'), '');
}
function advHoleTiles(r, s) {
  const f = (x, dp) => fmt(x, dp);
  let t = advTile('Top speed', r.limit === 7 || r.rpmCap ? 'Held to it' : r.mach.n > 0 ? 'Inside' : 'Not checked', r.limit === 7 || r.rpmCap ? 'held to the top speed ' + advOf(r.mach.nSrc) : r.mach.n > 0 ? 'inside the top speed ' + advOf(r.mach.nSrc) : 'no machine picked', r.limit === 7 || r.rpmCap ? 'caution' : 'good');
  if (isFinite(r.useP)) t += advTile(r.limit === 3 ? 'Torque' : 'Power', advPct(r.useP), 'of ' + advPwTxt(r.pAv) + ' at this speed', advBand(r.useP));
  else if (r.hasForce) t += advTile('Power', isFinite(r.pSp) ? advPwTxt(r.pSp) + '' : 'not worked out', r.mach.live ? 'driven tool: type its power to check it' : 'pick a machine to check it', '');
  return t;
}
const ADV_SRC_SIMPLE = pubs => [[0, 'The first publisher that lists this material']].concat(pubs, [[9, 'My own speed']]);

function advDrillRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat);
  if (!m || !(v.d > 0)) return null;
  const tm = v.tm === 1 ? 1 : 2, dmm = v.d * k, din = dmm / IN_MM, entries = [], lm = ADV_LMS[m.lms], u = ADV_UF[m.uf], oo = ADV_OO[ADV_OO_OF[m.id]];
  if (tm === 2 && lm) entries.push({ key: 'lms', pub: ADV_PUB.lms, row: lm[0], v: lm[4] });
  if (u) { const x = tm === 1 ? W.apply_factor(u[1], 2.5) : u[1]; entries.push({ key: 'uf', pub: ADV_PUB.uf, row: u[0] + (tm === 1 ? ' (2.5 x the HSS speed of ' + u[1] + ' ft/min)' : ''), v: [x, x] }); }
  const want = { 1: 'lms', 2: 'uf' }[v.src];
  let e = v.src === 9 ? null : (advPickEntry(entries, want) || entries[0] || null);
  const fell = e && want && e.key !== want ? ADV_PUB[want] + ' prints nothing for this material and tool material.' : '';
  const tS = (isFinite(v.sp) ? v.sp : 50) / 100, tA = (isFinite(v.ag) ? v.ag : 50) / 100, cool = v.cool === 2 ? 0.6 : 1;
  let vTab = e ? W.range_pick(e.v[0], e.v[1], tS) * FT_M : NaN;
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  const fLo = W.drill_feed_range_in(din, 0), fHi = W.drill_feed_range_in(din, 1);
  if (!(vTab > 0)) return { m, tm, entries, none: true, oo };
  const vc = W.apply_factor(vTab, cool), fSug = W.apply_factor(W.range_pick(fLo, fHi, tA) * IN_MM, cool);
  const fL = v.f > 0, f0 = fL ? v.f * k : fSug, pt = v.pt > 0 ? v.pt : 118, g = kcGroup(m.kc), mach = advMachine(v, v.spn === 1);
  const args = [vc, dmm, f0, pt, g ? g[5] : 0, g && g[6] != null ? g[6] : 0, fL ? 1 : 0, mach.n, mach.vf, mach.p, mach.t, v.eta > 0 ? v.eta : 0];
  const D = i => W.advise_drill(...args, i);
  const r = { m, tm, entries, e, fell, oo, k, inch, g, mach, vTab, cool, vc, fSug, fL, f0, pt, dmm, din, fLo, fHi, hasForce: !!g,
    rpm: D(0), vcA: D(1), f: D(2), vf: D(3), rpmTab: D(4), limit: D(5), kc: D(6), tq: D(7), thrust: D(8), pSp: D(9), pAv: D(10), useP: D(11) };
  r.over = r.useP > 1.0005;
  r.redText = 'The feed per revolution was reduced from ' + fmt(r.f0 / k, inch ? 4 : 3) + ' to ' + fmt(r.f / k, inch ? 4 : 3) + ' ' + feedRevU(s) + '.';
  r.fixText = 'Nothing more to do: the reduced feed fits. A pilot hole also lowers the torque and thrust of a large drill.';
  r.fixRpm = 'Nothing more to do: a small drill at the top speed of the machine simply cuts below the table speed. The feed per revolution is unchanged.';
  return r;
}

function advReamRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat);
  if (!m || !(v.d > 0)) return null;
  const dmm = v.d * k, din = dmm / IN_MM, lm = ADV_LMS[m.lms], u = ADV_UF[m.uf], ic = ADV_ICS[ADV_ICS_OF[m.id]];
  const dLo = W.drill_feed_range_in(din, 0), dHi = W.drill_feed_range_in(din, 1), entries = [];
  const twice = [W.apply_factor(dLo, 2), W.apply_factor(dHi, 2)];
  if (lm) entries.push({ key: 'lms', pub: ADV_PUB.lms, row: lm[0] + ' (reaming column)', v: lm[5], fz: twice, fnote: 'feed: twice the drill feed (University of Florida)' });
  if (ic) entries.push({ key: 'ics', pub: ADV_PUB.ics, row: ic[0], v: [ic[1], ic[2]], fz: ic[3] == null ? twice : [ic[3], ic[4]], fnote: ic[3] == null ? 'no feed printed for this class; twice the drill feed (University of Florida)' : '' });
  if (u) entries.push({ key: 'uf', pub: ADV_PUB.uf, row: u[0] + ': half the drill speed of ' + u[1] + ' ft/min, twice the drill feed', v: [W.apply_factor(u[1], 0.5), W.apply_factor(u[1], 0.5)], fz: twice, fnote: '' });
  const dr = lm ? lm[4] : u ? [u[1], u[1]] : null;
  if (dr) entries.push({ key: 'gam', pub: ADV_PUB.gam, row: 'Two thirds of the drilling speed (' + (lm ? ADV_PUB.lms : ADV_PUB.uf) + ': ' + advRange(dr[0], dr[1], x => x) + ' ft/min), 2 to 3 times the drill feed',
    v: [W.apply_factor(dr[0], 2 / 3), W.apply_factor(dr[1], 2 / 3)], fz: [W.apply_factor(dLo, 2), W.apply_factor(dHi, 3)], fnote: '' });
  const want = { 1: 'lms', 2: 'ics', 3: 'uf', 4: 'gam' }[v.src];
  const e = v.src === 9 ? null : (advPickEntry(entries, want) || entries[0] || null);
  const fell = e && want && e.key !== want ? ADV_PUB[want] + ' prints nothing for this material.' : '';
  const tS = (isFinite(v.sp) ? v.sp : 50) / 100, tA = (isFinite(v.ag) ? v.ag : 50) / 100, cool = v.cool === 2 ? 0.6 : 1;
  let vTab = e ? W.range_pick(e.v[0], e.v[1], tS) * FT_M : NaN, fTab = e ? W.range_pick(e.fz[0], e.fz[1], tA) * IN_MM : NaN;
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  const st = advIcsStock(din), stock3 = W.apply_factor(dmm, 0.03);
  if (!(vTab > 0) || !(v.f > 0 || fTab > 0)) return { m, entries, none: true, st, stock3, k, inch, dmm };
  const vc = W.apply_factor(vTab, cool), fSug = W.apply_factor(fTab, cool), fL = v.f > 0, f0 = fL ? v.f * k : fSug, mach = advMachine(v, v.spn === 1);
  const H = i => W.advise_hole(vc, dmm, f0, mach.n, mach.vf, i);
  const r = { m, entries, e, fell, k, inch, mach, vTab, fTab, cool, vc, fSug, fL, f0, dmm, din, st, stock3, hasForce: false,
    rpm: H(0), vcA: H(1), f: H(2), vf: H(3), rpmTab: H(4), limit: H(5), useP: NaN, pAv: NaN };
  r.fixRpm = 'Nothing more to do: reamers run slowly, and a lower speed only helps the finish.';
  return r;
}

// Words for the chip breaker check (core chip_window flags: 1 feed below, 2 feed above, 4 depth below, 8 depth above).
function advCbWords(fl) {
  const out = [];
  if (fl & 1) out.push('feed below the range'); if (fl & 2) out.push('feed above the range');
  if (fl & 4) out.push('depth below the range'); if (fl & 8) out.push('depth above the range');
  return out.length ? out.join(', ') : 'this cut is inside it';
}
// Chart of the chip breaker's working range (feed across, depth up) with this cut marked. Layout only: every number is an input or a core result.
function advCbChart(el, r, s) {
  const Wd = 520, H = 220, x0 = 62, x1 = 500, y0 = 176, y1 = 22, k = r.k, inch = r.inch, dp = inch ? 4 : 3, cb = r.cb;
  const xmax = Math.max(cb[1] || 0, cb[0] || 0, r.f) * 1.35, ymax = Math.max(cb[3] || 0, cb[2] || 0, r.ap) * 1.35;
  const X = f => x0 + (x1 - x0) * Math.min(f, xmax) / xmax, Y = a => y0 - (y0 - y1) * Math.min(a, ymax) / ymax;
  const bx0 = X(cb[0] || 0), bx1 = cb[1] > 0 ? X(cb[1]) : x1, by0 = Y(cb[2] || 0), by1 = cb[3] > 0 ? Y(cb[3]) : y1, inside = !r.cbFlag;
  let g = DK.line(x0, y0, x1, y0, 'thin') + DK.line(x0, y0, x0, y1 - 6, 'thin');
  g += '<rect class="cbwin" x="' + bx0.toFixed(1) + '" y="' + by1.toFixed(1) + '" width="' + (bx1 - bx0).toFixed(1) + '" height="' + (by0 - by1).toFixed(1) + '"/>';
  g += DK.text((bx0 + bx1) / 2, by1 + 15, 'chips break here', { cls: 'mut', anchor: 'middle' });
  [[cb[0], 0], [cb[1], 0]].forEach(p => { if (p[0] > 0) g += DK.text(X(p[0]), y0 + 15, fmt(p[0] / k, dp), { cls: 'mut', anchor: 'middle' }); });
  [cb[2], cb[3]].forEach(a => { if (a > 0) g += DK.text(x0 - 6, Y(a) + 4, fmt(a / k, dp), { cls: 'mut', anchor: 'end' }); });
  g += DK.text(x1, y0 + 30, 'feed, ' + feedRevU(s), { cls: 'mut', anchor: 'end' }) + DK.text(14, (y0 + y1) / 2, 'depth of cut, ' + lenU(s), { cls: 'mut', rot: -90 });
  g += DK.circle(X(r.f), Y(r.ap), 5, inside ? 'dimf' : 'hotf') + DK.text(X(r.f) + 9, Y(r.ap) - 7, 'this cut', { cls: inside ? 'dimt' : 'hott', anchor: 'start' });
  el.innerHTML = '<div class="rtabh"><span>Chip breaker range of the insert</span></div>' + DK.svg(Wd, H, g, 'Chip breaker range: feed against depth of cut, with this cut marked') +
    '<p class="lobenote">The range is the one the insert maker prints for the chip breaker (on the box or in the catalogue), for the material group it was tested in. ' + (inside ? 'This cut is inside it.' : 'This cut is outside it: ' + advCbWords(r.cbFlag) + '.') + ' Suggested feed and depth are held inside the range; a value you lock or a cut reduced for the machine can fall outside.</p>';
}

function advTurnRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat);
  if (!m || !(v.d > 0)) return null;
  const tm = v.tm === 2 ? 2 : 1, dmm = v.d * k, lm = ADV_LMS[m.lms], oo = ADV_OO[ADV_OO_OF[m.id]], entries = [], other = !toolMatTabled(v.tm || 1);
  if (lm && !other) entries.push({ key: 'lms', pub: ADV_PUB.lms, row: lm[0] + (tm === 1 ? ' (carbide column)' : ' (HSS column)'), v: tm === 1 ? lm[2] : lm[1] });
  const e = v.src === 9 ? null : entries[0] || null;
  const tS = (isFinite(v.sp) ? v.sp : 50) / 100, tA = (isFinite(v.ag) ? v.ag : 50) / 100, cool = v.cool === 2 ? 0.6 : 1;
  let vTab = e ? W.range_pick(e.v[0], e.v[1], tS) * FT_M : NaN;
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  const re = v.re > 0 ? v.re * k : NaN;
  // Mitsubishi Materials: a corner radius of 2 to 3 times the feed, so the feed is a third to a half of the radius.
  const fLo = W.apply_factor(re, 1 / 3), fHi = W.apply_factor(re, 1 / 2);
  if (!(vTab > 0)) return { m, tm, entries, none: true, oo, other };
  // Working range of the insert's chip breaker, from the insert box or the catalogue: [feed from, feed to, depth from, depth to]. Suggestions are held inside it.
  const cb = [v.cbf0, v.cbf1, v.cba0, v.cba1].map(x => (x > 0 ? x * k : 0)), hasCb = cb.some(x => x > 0);
  const vc = W.apply_factor(vTab, cool), fNose = W.apply_factor(W.range_pick(fLo, fHi, tA), cool), apTab = 0.040 * IN_MM;
  const fSug = fNose > 0 ? W.hold_in_range(fNose, cb[0], cb[1]) : (cb[0] > 0 && cb[1] > 0 ? W.range_pick(cb[0], cb[1], tA) : NaN), apSug = W.hold_in_range(apTab, cb[2], cb[3]);
  const fL = v.f > 0, apL = v.ap > 0, f0 = fL ? v.f * k : fSug, ap0 = apL ? v.ap * k : apSug;
  if (!(f0 > 0)) return { m, tm, entries, none: true, oo, needRe: true };
  if (v.kap > 0 && !(v.kap < 180)) return { m, tm, entries, none: true, oo, badKap: true };
  const g = kcGroup(m.kc), mach = advMachine(v, false), kap = v.kap > 0 ? v.kap : 95;
  const args = [dmm, vc, f0, ap0, kap, g ? g[5] : 0, g && g[6] != null ? g[6] : 0, (apL ? 1 : 0) + (fL ? 2 : 0), mach.n, mach.p, mach.t, v.eta > 0 ? v.eta : 0];
  const T = i => W.advise_turn(...args, i);
  const r = { m, tm, entries, e, oo, k, inch, g, mach, vTab, cool, vc, fSug, apSug, fL, apL, f0, ap0, re, kap, dmm, fLo, fHi, hasForce: !!g,
    rpm: T(0), vcA: T(1), f: T(2), ap: T(3), h: T(4), kc: T(5), q: T(6), fc: T(7), pNet: T(8), pSp: T(9), pAv: T(10), tq: T(11), useP: T(12), limit: T(13), reduced: T(14), rpmCap: T(15) > 0, rpmTab: T(16) };
  r.over = r.reduced === 4;
  r.cb = cb; r.hasCb = hasCb; r.cbFlag = hasCb ? W.chip_window(r.f, r.ap, cb[0], cb[1], cb[2], cb[3]) : NaN;
  r.fHow = !(fNose > 0) ? 'suggested: inside the chip breaker range' : fSug !== fNose ? 'suggested: nose radius rule, held inside the chip breaker range' : 'suggested: nose radius rule, Mitsubishi Materials';
  r.fNose = fNose; r.fMoved = fNose > 0 && fSug !== fNose && !fL;
  r.apHow = apSug !== apTab ? 'suggested: held inside the chip breaker range' : 'suggested: the depth the speed table is based on';
  r.redText = r.reduced === 1 ? 'The depth of cut was reduced from ' + fmt(ap0 / k, inch ? 4 : 3) + ' to ' + fmt(r.ap / k, inch ? 4 : 3) + ' ' + lenU(s) + '.' : r.reduced === 3 ? 'Your depth is locked, so the feed was reduced from ' + fmt(f0 / k, inch ? 4 : 3) + ' to ' + fmt(r.f / k, inch ? 4 : 3) + ' ' + feedRevU(s) + '.' : '';
  r.fixText = r.limit === 3 ? 'Take the depth in more passes. Below its base speed the spindle gives torque, not full power; on a geared head a lower gear gives more torque at this speed.' : 'Nothing more to do: the reduced cut fits. More passes at this depth remove the same metal.';
  r.fixRpm = 'Nothing more to do: a small diameter at the top speed of the lathe simply cuts below the table speed.';
  return r;
}

// What three publishers print about plunging an end mill straight down. They do not agree: each is shown and the most cautious is the default.
// sp: factor on the peripheral speed; fd: factor on the peripheral feed per tooth.
const ADV_PLUNGE = [
  { id: 1, pub: 'University of Florida design lab', row: 'Plunging (end mills and annular cutters): 75 % of the peripheral speed and 25 % of the peripheral feed', sp: 0.75, fd: 0.25, how: '75 % of the speed, 25 % of the feed per tooth' },
  { id: 2, pub: 'CGS Tool', row: 'Plunge operations: reduce feed per tooth 50 to 65 %', sp: 1, fd: 0.35, how: 'table speed, 35 % of the feed per tooth (the cautious end of 35 to 50 %)' },
  { id: 3, pub: 'MIT Center for Bits and Atoms', row: 'A plunge rate should be less than 50 % of the feed rate', sp: 1, fd: 0.5, how: 'table speed, 50 % of the feed per tooth (the most the page allows)' },
];

function advPlungeRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat);
  if (!m || !(v.d > 0 && v.z > 0)) return null;
  const tm = v.tm === 2 ? 2 : 1, dmm = v.d * k, entries = advMillEntries(W, m, tm, dmm / IN_MM), rule = ADV_PLUNGE.find(x => x.id === v.rule) || ADV_PLUNGE[0];
  let e = null, fell = '';
  if (v.src !== 9) {
    e = entries.find(x => x.key === ADV_MILL_KEYS[v.src]) || null;
    if (!e && entries.length) { e = entries[0]; if (v.src > 0) fell = (ADV_MILL_SRC.find(o => o[0] === v.src) || ['', ''])[1] + ' prints nothing for this material and tool material.'; }
  }
  const tS = (isFinite(v.sp) ? v.sp : 50) / 100, tA = (isFinite(v.ag) ? v.ag : 50) / 100, cool = v.cool === 2 ? 0.6 : 1;
  let vTab = NaN, chipTab = NaN;
  if (e) { vTab = W.range_pick(e.v[0], e.v[1], tS) * FT_M; chipTab = W.range_pick(e.fz[0], e.fz[1], tA) * IN_MM; }
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  if (v.fzown > 0) chipTab = v.fzown * k;
  if (!(vTab > 0 && chipTab > 0)) return { m, tm, entries, e, none: true, fell, rule };
  const vc = W.apply_factor(W.apply_factor(vTab, rule.sp), cool), fSug = W.apply_factor(W.apply_factor(chipTab, rule.fd), cool);
  const fL = v.fz > 0, f0 = fL ? v.fz * k : fSug, ae = v.ae > 0 ? Math.min(v.ae * k, dmm) : 0, step = v.step > 0 ? v.step * k : 0;
  const g = kcGroup(m.kc), mach = advMachine(v, v.spn === 1);
  const args = [vc, dmm, v.z, f0, ae, step, g ? g[5] : 0, g && g[6] != null ? g[6] : 0, fL ? 1 : 0, mach.n, mach.vf, mach.p, mach.t, v.eta > 0 ? v.eta : 0];
  const P = i => W.advise_plunge(...args, i), dpF = inch ? 5 : 4;
  const r = { m, tm, entries, e, fell, rule, g, mach, k, inch, vTab, chipTab, cool, vc, fSug, fL, f0, ae, step, dmm, hasForce: !!g && ae > 0 && step > 0,
    rpm: P(0), vcA: P(1), fz: P(2), vf: P(3), rpmTab: P(4), limit: P(5), kc: P(6), q: P(7), pSp: P(8), pAv: P(9), useP: P(10), reduced: P(11) > 0 };
  r.over = (r.limit === 2 || r.limit === 3) && fL;
  r.redText = 'The feed per tooth was reduced from ' + fmt(f0 / k, dpF) + ' to ' + fmt(r.fz / k, dpF) + ' ' + lenU(s) + '.';
  r.fixText = 'Nothing more to do: the reduced feed fits. A smaller stepover or spacing lets the feed go back up.';
  r.fixRpm = 'Nothing more to do: the cutter simply runs below its table speed.';
  return r;
}

// RedLine Tools, "Taps tech", general purpose taps: surface speed in ft/min by material, as printed. One publisher: no second open table was found.
const ADV_TAP = { low: ['Low carbon steel', 20, 40], med: ['Medium carbon steel', 20, 30], tool: ['High strength tool steel (A2, D2, O1, H13 and others)', 15, 25], aust: ['Stainless steel, austenitic', 10, 20],
  mart: ['Stainless steel, martensitic', 10, 20], grey: ['Gray cast iron', 15, 30], brass: ['Brass and bronze', 60, 100], al: ['Aluminium alloys', 70, 90], alsi: ['Aluminium, high silicon (A380, A390)', 60, 80],
  ti: ['Titanium', 5, 15], ni: ['Nickel base alloys', 10, 25], plastic: ['Composites and plastics', 50, 70] };
// Which printed row each BenchMate material reads. Heat treated alloy steel and W1 are not in the table. Cast aluminium reads the lower, high silicon row (own choice).
const ADV_TAP_OF = { 3: 'low', 2: 'low', 1: 'low', 20: 'low', 21: 'med', 4: 'med', 5: 'med', 7: 'tool', 8: 'tool', 9: 'aust', 10: 'aust', 11: 'mart', 12: 'grey', 13: 'brass', 14: 'brass', 15: 'al', 16: 'alsi', 17: 'ti', 18: 'ni', 19: 'plastic' };
// Material to pre-select in the tap torque tool (Guhring groups by tensile strength); 0 = the user picks.
const ADV_TAP_KC = { 3: 1, 2: 2, 1: 2, 20: 2, 21: 3, 4: 3, 5: 4, 9: 7, 10: 7, 15: 8, 16: 9, 13: 11, 14: 10, 12: 12 };

function advTapRun(v, W, s) {
  const inch = s === 'inch', k = inch ? IN_MM : 1, m = advMat(v.mat), p = inch ? W.pitch_tpi(v.tpi) : v.p;
  if (!m || !(v.d > 0) || !(p > 0)) return null;
  const dmm = v.d * k, e = ADV_TAP[ADV_TAP_OF[m.id]] || null, tS = (isFinite(v.sp) ? v.sp : 50) / 100;
  let vTab = e ? W.range_pick(e[1], e[2], tS) * FT_M : NaN;
  if (v.vown > 0) vTab = inch ? v.vown * FT_M : v.vown;
  if (!(vTab > 0)) return { m, e, none: true, k, inch, dmm, p };
  const mach = advMachine(v, v.spn === 1), T = i => W.advise_tap(vTab, dmm, p, mach.n, mach.vf, i);
  return { m, e, k, inch, mach, vTab, dmm, p, rpm: T(0), vcA: T(1), vf: T(2), rpmTab: T(3), limit: T(4), useP: NaN, pAv: NaN, hasForce: false };
}
function advTapCard(r, s) {
  const inch = s === 'inch';
  if (r.limit === 8) return advCard('Top feed rate', 'At the table speed the feed (pitch x speed) would be more than ' + advVfTxt(r.mach.vf) + ', the top feed ' + advOf(r.mach.vfSrc) + ', so the spindle was slowed from ' + fmt(r.rpmTab, 0) + ' to ' + fmt(r.rpm, 0) + ' RPM.',
    'Nothing more to do: a tap must feed one pitch per revolution, so only the speed can give way, and a tap cuts well below its table speed.');
  if (r.limit === 7) return advCard('Top spindle speed', 'The table speed needs ' + fmt(r.rpmTab, 0) + ' RPM. The top speed is ' + fmt(r.mach.n, 0) + ' RPM, so the tap runs at ' + fmt(inch ? r.vcA / FT_M : r.vcA, 0) + ' ' + spdU(s) + '.', 'Nothing more to do: a tap cuts well below its table speed.');
  return advCard('Nothing', r.mach.name ? 'The table speed and its feed fit ' + r.mach.name + '. Torque is not checked here: use the tap torque tool.' : 'No machine is picked, so top speed and top feed are not checked: pick one in the title bar.', '');
}

TOOLS.push(
{
  id: 'advdrill', level: 'advanced', group: 'Drilling and tapping', title: 'Drilling advisor',
  pick: { map: { d: 'dia' }, types: ['Drill'] },
  desc: 'Speed and feed for a twist drill from published tables for the material and the drill diameter, checked against your machine for top speed, top feed, power and torque, with the point length, removal rate, time to depth and a drilling cycle.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true, sec: ['The job'] },
    { id: 'depth', label: 'Hole depth at full diameter (optional)', unit: lenU(s), def: s === 'inch' ? 0.75 : 20 },
    { id: 'cool', label: 'Coolant', unit: '', def: 1, options: ADV_COOL, wide: true },
    { id: 'tm', label: 'Drill material', unit: '', def: 2, options: [[2, 'High speed steel (HSS)'], [1, 'Solid carbide']], sec: ['The drill'] },
    ADV_COAT_FIELD,
    { id: 'd', label: 'Drill diameter', unit: lenU(s), def: s === 'inch' ? 0.375 : 10 },
    { id: 'pt', label: 'Point angle', unit: 'deg', def: 118 },
    { id: 'f', label: 'Feed per revolution (blank = suggested)', unit: feedRevU(s), def: '', lock: true, sec: ['The cut'] },
    { id: 'ag', label: 'Feed in the printed range (hard or strong stock: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Gentle', 'Middle', 'Aggressive'] } },
    { id: 'sp', label: 'Speed in the printed range (hard stock: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { level: 'advanced', id: 'src', label: 'Starting speed from', unit: '', def: 0, options: ADV_SRC_SIMPLE([[1, 'LittleMachineShop (drilling table)'], [2, 'University of Florida design lab']]), wide: true, sec: ['Your own figures', true] },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'spn', label: 'Spindle', unit: '', def: 0, options: [[0, 'Main spindle'], [1, 'Driven (live) tool']] },
  ].concat(advMachineSec()),
  suggest: (v, W, s) => { const r = advDrillRun(v, W, s); return r && !r.none ? { f: r.fSug / r.k } : {}; },
  calc: (v, W, s) => {
    const r = advDrillRun(v, W, s);
    if (!r) return [];
    if (r.none) return [R('Starting speed', 'No publisher in the table lists this material for this drill material: type your own cutting speed (Advanced)', '', 0)];
    const inch = r.inch, k = r.k, lu = lenU(s), dpF = inch ? 4 : 3;
    const fHow = r.fL ? (r.f < r.f0 * (1 - 1e-9) ? 'yours, reduced to the top feed of the machine' : 'yours, locked') : r.f < r.f0 * (1 - 1e-9) ? 'reduced from ' + fmt(r.f0 / k, dpF) + ' to fit ' + (ADV_LIMITS[r.limit] || 'the machine').toLowerCase() : 'suggested: University of Florida table for this diameter';
    const rows = [
      R('Spindle speed', r.rpm, 'RPM', 0),
      R('Feed per revolution (' + fHow + ')', r.f / k, feedRevU(s), dpF, undefined, { big: true, hl: 'Feed per rev', hsub: fHow }),
      R('Feed rate', r.vf / k, feedMinU(s), inch ? 2 : 0, undefined, { big: true, hl: 'Feed rate' }),
      R('Cutting speed at the drill', inch ? r.vcA / FT_M : r.vcA, spdU(s), 0),
    ];
    const pl = W.drill_point_length(r.dmm, r.pt), q = W.mrr_drilling_cm3_min(r.dmm, r.vf);
    rows.push(R('Point length to add to the depth', pl / k, lu, dpF));
    if (v.depth > 0) { const t = W.drill_time_min(v.depth * k, pl, r.f, r.rpm); rows.push(R('Time to depth (depth and point at the feed)', t * 60, 's', 1)); }
    rows.push(R('Removal rate', inch ? q / IN3_CM3 : q, inch ? 'in3/min' : 'cm3/min', 2));
    if (isFinite(r.kc)) {
      rows.push(R('Torque', inch ? r.tq * NM_LBFIN : r.tq, inch ? 'lbf in' : 'N m', inch ? 1 : 2), R('Feed force (thrust)', inch ? r.thrust / LBF_N : r.thrust, inch ? 'lbf' : 'N', 0));
      if (isFinite(r.pSp)) rows.push(R('Spindle power needed', r.pSp, 'kW', 2));
      rows.push(R('Specific cutting force kc at the lip (Iscar group ' + r.g[0] + ')', r.kc, 'N/mm2', 0));
    } else rows.push(R('Torque, thrust and power', 'No specific cutting force is published for this material group', '', 0));
    rows.push(R('From the table: cutting speed (' + (v.vown > 0 ? 'your own figure' : r.e.pub + (r.cool < 1 ? ', before the coolant factor' : '')) + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 0));
    rows.push(R('From the table: spindle speed', r.rpmTab, 'RPM', 0));
    rows.push(R('From the table: feed range for this diameter (University of Florida)', fmt(inch ? r.fLo : r.fLo * IN_MM, dpF) + ' to ' + fmt(inch ? r.fHi : r.fHi * IN_MM, dpF) + ' ' + feedRevU(s), '', 0));
    if (r.cool < 1) rows.push(R('Coolant factor on speed and feed (University of Florida, oil by hand)', r.cool, 'x', 2));
    if (r.fell) rows.push(R('Publisher', r.fell + ' Using ' + r.e.pub + '.', '', 0));
    if (r.din >= 0.5 - 1e-9) rows.push(cfNote('Two editions of the University of Florida table differ from 1/2 in up: the lab handout prints ' + (r.din >= 1 ? '0.012 to 0.020' : '0.008 to 0.012') + ' in/rev (used here), the web page ' + (r.din >= 1 ? '0.016 in/rev and up' : '0.008 to 0.016 in/rev') + '.'));
    if (v.depth > 0 && v.depth * k > 3 * r.dmm) rows.push(cfNote('Deeper than 3 diameters: without through-tool coolant the University of Florida page says to drop the speed by up to half and to peck. Move the speed slider down.'));
    if (r.tm === 1) rows.push(cfNote('Carbide: the speed is 2.5 times the HSS figure (one publisher) and the feed band is the HSS one. A carbide drill maker\'s own chart will be higher: use it if you have it.'));
    if (v.cool === 3) rows.push(cfNote('Dry or mist: no publisher in the table prints a factor for it, so the table figures are used unchanged.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => { const r = advDrillRun(v, W, s); if (!r) return ''; const tmc = toolMatCard(v.tm || 2, v.coat || 0, v.mat); return r.none ? tmc : '<div class="tiles">' + advHoleTiles(r, s) + '</div>' + advHoleCard(r, s, 'feed') + tmc; },
  table: (v, W, s) => {
    const r = advDrillRun(v, W, s);
    if (!r) return null;
    const inch = s === 'inch', sp = x => fmt(inch ? x : x * FT_M, 0);
    const rows = r.entries.map(e => [e.pub, e.row, advRange(e.v[0], e.v[1], sp) + ' ' + spdU(s), e === r.e && !(v.vown > 0) ? 'used' : '']);
    if (r.oo) rows.push([ADV_PUB.oo, r.oo[0] + ' (tool material and operation not stated)', advRange(r.oo[1], r.oo[2], sp) + ' ' + spdU(s), 'for comparison']);
    return rows.length ? { fold: true, title: 'Sources: what each publisher prints for drilling this material', head: ['Publisher', 'Row as printed', 'Speed', ''], rows, text: true } : null;
  },
  sends: (v, W, s) => {
    const r = advDrillRun(v, W, s);
    if (!r || r.none) return [];
    const k = r.k, out = [['Drilling cycle (G-code)', 'cycdrill', { label: 'the drilling advisor', rpm: Math.round(r.rpm), feed: +(r.vf / k).toPrecision(4), z: v.depth > 0 ? -(+(v.depth + W.drill_point_length(r.dmm, r.pt) / k).toPrecision(5)) : '', cycle: v.depth > 0 && v.depth * k > 3 * r.dmm ? 83 : 81 }]];
    out.push(['Log this cut', 'cutlog', { op: 'Drilling', material: r.m.name, tm: r.tm, coolant: advCoolLog(v), d: v.d, rpm: Math.round(r.rpm), speed: Math.round(r.inch ? r.vcA / FT_M : r.vcA), feed: +(r.f / k).toPrecision(4), feedu: 'rev' }]);
    if (r.g) out.push(['Thrust, torque and power in detail', 'drillforce', { d: v.d, f: r.f / k, speed: r.inch ? r.vcA / FT_M : r.vcA, pt: r.pt, grp: r.g[0], kc: '' }]);
    return out;
  },
  working: 'Order of work. 1: starting cutting speed from the chosen publisher\'s table for the material; the slider picks a place inside a printed range. A carbide drill takes 2.5 times the HSS speed. 2: feed per revolution from the table by drill diameter (under 1/8 in: up to 0.002 in/rev; 1/8 to 1/4: 0.002 to 0.004; 1/4 to 1/2: 0.004 to 0.008; 1/2 to 1: 0.008 to 0.012; 1 in and over: 0.012 to 0.020), low end for hard or strong materials. 3: coolant factor. 4: n = 1000 Vc / (pi D), held to the machine\'s top speed; feed rate Vf = fn x n, held to its top feed. 5: chip thickness of each lip h = (fn / 2) sin(point angle / 2); kc = kc1.1 x h^(-mc). 6: torque Mc = D^2 fn kc / 8000 N m, thrust Ff = 0.5 kc (D / 2) fn sin(point angle / 2) N, power Pc = Vc D fn kc / 240 000 kW, spindle power = Pc / efficiency, against P(n) = min(P_max, T_max x 2 pi n / 60 000). If the spindle is short, the feed per revolution is reduced; a feed you typed is locked and is left alone. Point length = (D / 2) / tan(point angle / 2). Time = (depth + point length) / (fn x n). Removal rate Q = pi/4 D^2 Vf.',
  source: 'Speeds: LittleMachineShop, "Cutting Speeds" (drilling table); University of Florida MAE design lab, "Speeds and Feeds" web page and EML2322L handout (HSS speeds, drill feeds by diameter, carbide factor 2.5, 60 % for oil by hand, deep holes). For comparison: Open Oregon, "Manufacturing Processes 4-5", Table 1. Forces: Sandvik Coromant drilling formulas with kc from the Iscar material groups (see Drill thrust, torque and power). See docs/sources.md, "Advisor".',
},
{
  id: 'advream', level: 'advanced', group: 'Drilling and tapping', title: 'Reaming advisor',
  pick: { map: { d: 'dia' }, types: ['Reamer'] },
  desc: 'Speed and feed for a machine reamer, and how much stock to leave for it, from four publishers shown side by side. The hole to drill first is the reamer size less that stock.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true },
    { id: 'd', label: 'Reamer diameter', unit: lenU(s), def: s === 'inch' ? 0.375 : 10 },
    { id: 'f', label: 'Feed per revolution (blank = suggested)', unit: feedRevU(s), def: '', lock: true },
    { id: 'src', label: 'Speed and feed from', unit: '', def: 0, wide: true, options: [[0, 'The first publisher that lists this material'], [1, 'LittleMachineShop reaming speed, twice the drill feed'], [2, 'ICS Cutting Tools reaming table'],
      [3, 'University of Florida: half the drill speed, twice the drill feed'], [4, 'Gammons: two thirds of the drill speed, 2 to 3 times the drill feed'], [9, 'My own speed']] },
    { id: 'ag', label: 'Feed in the printed range', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Gentle', 'Middle', 'Aggressive'] } },
    { id: 'sp', label: 'Speed in the printed range (fine finish: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { id: 'cool', label: 'Coolant', unit: '', def: 1, options: ADV_COOL, wide: true },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'spn', label: 'Spindle', unit: '', def: 0, options: [[0, 'Main spindle'], [1, 'Driven (live) tool']] },
    { level: 'advanced', id: 'nmax', label: 'Top spindle speed (blank = active machine)', unit: 'RPM', def: '' },
    { level: 'advanced', id: 'vfmax', label: 'Top feed rate (blank = active machine)', unit: 'mm/min', def: '' },
  ],
  suggest: (v, W, s) => { const r = advReamRun(v, W, s); return r && !r.none ? { f: r.fSug / r.k } : {}; },
  calc: (v, W, s) => {
    const r = advReamRun(v, W, s);
    if (!r) return [];
    const inch = r.inch, k = r.k, lu = lenU(s), dpF = inch ? 4 : 3, rows = [];
    if (r.none) rows.push(R('Speed and feed', 'No publisher in the table lists a reaming speed for this material: type your own cutting speed and feed', '', 0));
    else {
      rows.push(R('Spindle speed', r.rpm, 'RPM', 0),
        R('Feed per revolution (' + (r.fL ? 'yours, locked' : 'suggested: ' + r.e.pub + (r.e.fnote ? '; ' + r.e.fnote : '')) + ')', r.f / k, feedRevU(s), dpF, undefined, { big: true, hl: 'Feed per rev', hsub: r.fL ? 'yours, locked' : 'suggested: ' + r.e.pub }),
        R('Feed rate', r.vf / k, feedMinU(s), inch ? 2 : 0, undefined, { big: true, hl: 'Feed rate' }),
        R('Cutting speed at the reamer', inch ? r.vcA / FT_M : r.vcA, spdU(s), 0));
    }
    // Stock to leave, each publisher on its own line.
    const st = r.st, sh = x => fmt(inch ? x : x * IN_MM, inch ? 4 : 3);
    if (st) {
      rows.push(R('Stock to leave on the diameter (ICS Cutting Tools, by reamer size)', sh(st[1]) + ' to ' + sh(st[2]) + ' ' + lu, '', 0));
      rows.push(R('Hole to drill first, ICS: from', W.ream_predrill(r.dmm, st[2] * IN_MM) / k, lu, dpF), R('Hole to drill first, ICS: to', W.ream_predrill(r.dmm, st[1] * IN_MM) / k, lu, dpF));
    } else rows.push(R('Stock to leave (ICS Cutting Tools)', 'Not printed above 3/4 in', '', 0));
    rows.push(R('Stock to leave on the diameter (Gammons: about 3 % of the hole)', r.stock3 / k, lu, dpF), R('Hole to drill first, Gammons', W.ream_predrill(r.dmm, r.stock3) / k, lu, dpF));
    rows.push(R('Other printed figures', 'Gammons: usually 0.004 to 0.012 in (0.10 to 0.30 mm) on the diameter for finish reaming, rarely over 0.015 in (0.38 mm); 0.010 in on a 1/4 in hole, 0.015 in on 1/2 in, up to 0.025 in on 1-1/2 in. ICS: finishing 0.002 to 0.004 in (0.05 to 0.10 mm); roughing no more than 2 to 4 % of the diameter.', '', 0));
    if (!r.none) {
      rows.push(R('From the table: cutting speed (' + (v.vown > 0 ? 'your own figure' : r.e.pub) + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 0), R('From the table: spindle speed', r.rpmTab, 'RPM', 0));
      if (r.cool < 1) rows.push(R('Coolant factor on speed and feed (University of Florida, oil by hand)', r.cool, 'x', 2));
      if (r.fell) rows.push(R('Publisher', r.fell + ' Using ' + r.e.pub + '.', '', 0));
    }
    rows.push(cfNote('The publishers do not agree on reaming speed: Gammons prints two thirds of the drilling speed and, lower down the same page, a third to a half as a start. The table below shows each. A twist drill cuts 0.002 to 0.004 in oversize (Gammons), so check the drilled hole before trusting the stock.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => { const r = advReamRun(v, W, s); return !r || r.none ? '' : '<div class="tiles">' + advHoleTiles(r, s) + '</div>' + advHoleCard(r, s, 'feed'); },
  table: (v, W, s) => {
    const r = advReamRun(v, W, s);
    if (!r || !r.entries.length) return null;
    const inch = s === 'inch', sp = x => fmt(inch ? x : x * FT_M, 0), fd = x => fmt(inch ? x : x * IN_MM, inch ? 4 : 3);
    return { fold: true, title: 'Sources: what each publisher gives for reaming this material at this size', head: ['Publisher', 'Row or rule', 'Speed', 'Feed per revolution', ''],
      rows: r.entries.map(e => [e.pub, e.row, advRange(e.v[0], e.v[1], sp) + ' ' + spdU(s), advRange(e.fz[0], e.fz[1], fd) + ' ' + feedRevU(s) + (e.fnote ? ' (' + e.fnote + ')' : ''), e === r.e && !(v.vown > 0) ? 'used' : '']), text: true };
  },
  sends: (v, W, s) => {
    const r = advReamRun(v, W, s);
    if (!r || r.none) return [];
    return [['Log this cut', 'cutlog', { op: 'Reaming', material: r.m.name, coolant: advCoolLog(v), d: v.d, rpm: Math.round(r.rpm), speed: Math.round(r.inch ? r.vcA / FT_M : r.vcA), feed: +(r.f / r.k).toPrecision(4), feedu: 'rev' }]];
  },
  working: 'Speed: the reaming column of the speed table, or the class table of a reamer maker, or a rule against the drilling speed for the same material (half, or two thirds). Feed: the reamer maker\'s class table where it prints one, otherwise 2 (to 3) times the feed per revolution a drill of that diameter would take. n = 1000 Vc / (pi D), held to the machine\'s top speed; feed rate = fn x n, held to its top feed. Stock to leave: the reamer maker\'s table by diameter, and about 3 % of the hole diameter; hole to drill first = reamer diameter - stock on the diameter. No force or power is worked out: a reamer removes very little.',
  source: 'LittleMachineShop, "Cutting Speeds" (reaming column); ICS Cutting Tools, "Reaming recommendations" (stock removal, feeds, speeds); Gammons Hoaglund, "Reaming guide" (about 3 % stock, two thirds of drilling speed, 200 to 300 % of drilling feed); University of Florida MAE design lab, "Speeds and Feeds" (reamers at half the drill speed and twice its feed; drill feeds by diameter). See docs/sources.md, "Advisor".',
},
{
  id: 'advtap', level: 'advanced', group: 'Drilling and tapping', title: 'Tapping advisor',
  pick: { map: { d: 'dia' }, types: ['Tap'] },
  desc: 'Spindle speed and feed rate for a cutting tap from a published speed table for the material, held to your machine\'s top speed and top feed. The feed is always one pitch per revolution, so a limit slows the spindle, never the feed per revolution.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true },
    { id: 'd', label: 'Thread nominal diameter', unit: lenU(s), def: s === 'inch' ? 0.375 : 10 },
    s === 'inch' ? { id: 'tpi', label: 'Threads per inch', unit: 'tpi', def: 16 } : { id: 'p', label: 'Pitch', unit: 'mm', def: 1.5 },
    { id: 'depth', label: 'Thread depth (optional)', unit: lenU(s), def: s === 'inch' ? 0.6 : 15 },
    { id: 'sp', label: 'Speed in the printed range (hard stock, deep or blind holes: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'spn', label: 'Spindle', unit: '', def: 0, options: [[0, 'Main spindle'], [1, 'Driven (live) tool']] },
    { level: 'advanced', id: 'nmax', label: 'Top tapping speed (blank = top speed of the active machine)', unit: 'RPM', def: '' },
    { level: 'advanced', id: 'vfmax', label: 'Top feed rate (blank = active machine)', unit: 'mm/min', def: '' },
  ],
  calc: (v, W, s) => {
    const r = advTapRun(v, W, s);
    if (!r) return [];
    if (r.none) return [R('Tapping speed', 'The table lists no tapping speed for this material: type your own cutting speed (Advanced)', '', 0)];
    const inch = r.inch, k = r.k, rows = [
      R('Spindle speed', r.rpm, 'RPM', 0),
      R('Feed rate (pitch x spindle speed)', r.vf / k, feedMinU(s), inch ? 4 : 2, undefined, { big: true, hl: 'Feed rate', hsub: 'pitch x spindle speed' }),
      R('Feed per revolution (the pitch)', r.p / k, feedRevU(s), inch ? 5 : 3, undefined, { big: true, hl: 'Feed per rev', hsub: 'the pitch' }),
      R('Cutting speed at the thread diameter', inch ? r.vcA / FT_M : r.vcA, spdU(s), 1),
    ];
    if (v.depth > 0) rows.push(R('Time in and out (the stop and reversal at the bottom not counted)', W.tap_time_min(v.depth * k, r.p, r.rpm) * 60, 's', 1));
    rows.push(R('From the table: cutting speed (' + (v.vown > 0 ? 'your own figure' : 'RedLine Tools, general purpose taps') + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 1));
    rows.push(R('From the table: spindle speed', r.rpmTab, 'RPM', 0));
    rows.push(R('Whole RPM', 'The speed is rounded down to a whole RPM and the feed worked from that, so S and F in the program multiply out to exactly one pitch per revolution.', '', 0));
    rows.push(cfNote('One publisher only: no second open table of tapping speeds was found to check RedLine Tools against. The row is for general purpose cutting taps; a tap maker\'s own chart for a coated, spiral point or forming tap will differ: use it if you have it.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => {
    const r = advTapRun(v, W, s);
    if (!r || r.none) return '';
    const feed = advTile('Top feed', r.limit === 8 ? 'Held to it' : r.mach.vf > 0 ? 'Inside' : 'Not checked', r.limit === 8 ? 'held to the top feed ' + advOf(r.mach.vfSrc) : r.mach.vf > 0 ? 'inside the top feed ' + advOf(r.mach.vfSrc) : 'no machine picked', r.limit === 8 ? 'caution' : 'good');
    return '<div class="tiles">' + advHoleTiles(r, s) + feed + '</div>' + advTapCard(r, s);
  },
  table: (v, W, s) => {
    const r = advTapRun(v, W, s);
    if (!r) return null;
    const inch = s === 'inch', sp = x => fmt(inch ? x : x * FT_M, inch ? 0 : 1);
    return { title: 'What RedLine Tools prints for general purpose taps', head: ['Row as printed', 'Speed', ''],
      rows: Object.keys(ADV_TAP).map(key => { const e = ADV_TAP[key]; return [e[0], advRange(e[1], e[2], sp) + ' ' + spdU(s), e === r.e ? (v.vown > 0 ? 'this material' : 'used') : '']; }), text: true };
  },
  sends: (v, W, s) => {
    const r = advTapRun(v, W, s);
    if (!r || r.none) return [];
    const k = r.k, thr = r.inch ? { tpi: v.tpi } : { p: v.p };
    return [['Tapping cycle (G-code)', 'cycdrill', { label: 'the tapping advisor', cycle: 84, rpm: Math.round(r.rpm), feed: +(r.vf / k).toPrecision(6), pitch: r.inch ? v.tpi : v.p, z: v.depth > 0 ? -v.depth : '' }],
      ['Tap torque and power', 'taptorque', Object.assign({ kind: 1, d: v.d, mat: ADV_TAP_KC[r.m.id] || 0, kc: '', rpm: Math.round(r.rpm) }, thr)]];
  },
  working: 'Cutting speed Vc from the printed range for the material; the slider picks a place inside the range. Table spindle speed n = 1000 Vc / (pi d) with d the nominal thread diameter. A tap must advance one pitch per revolution, so feed rate Vf = P x n and the feed per revolution is never changed: n = the smallest of the table speed, the top spindle speed and (top feed rate / P), rounded down to a whole RPM. Time in and out = 2 x depth / Vf; the stop and reversal at the bottom are not counted. Inch threads: P = 25.4 / TPI.',
  source: 'RedLine Tools, "Taps tech": speed table for general purpose taps (surface feet per minute by material). One publisher; see docs/sources.md, "Advisor". Feed rate = pitch x spindle speed: Haas Automation, G84 tapping guide (see Drilling cycles). n = 1000 Vc / (pi d): the cutting speed formula used throughout.',
},
{
  id: 'advplunge', level: 'advanced', group: 'Speeds and feeds', title: 'Plunge roughing',
  pick: { map: { d: 'dia', z: 'flutes' } },
  desc: 'Roughing by feeding an end mill straight down, stepping along and going down again. The push is along the spindle, its stiffest direction, so it suits long tools and light machines. Speed and feed down from the milling tables and a published plunging rule, with the cusp the plunges leave and the removal rate.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true },
    { id: 'tm', label: 'Tool material', unit: '', def: 1, options: [[1, 'Solid carbide'], [2, 'High speed steel (HSS)']] },
    { id: 'rule', label: 'Plunging rule from', unit: '', def: 1, options: ADV_PLUNGE.map(x => [x.id, x.pub + ': ' + x.how]), wide: true },
    { id: 'd', label: 'End mill diameter D', unit: lenU(s), def: s === 'inch' ? 0.5 : 12 },
    { id: 'z', label: 'Number of flutes', unit: '', def: 4 },
    { id: 'ae', label: 'Stepover into the stock', unit: lenU(s), def: s === 'inch' ? 0.125 : 3 },
    { id: 'step', label: 'Spacing between plunges along the wall', unit: lenU(s), def: s === 'inch' ? 0.125 : 3 },
    { id: 'depth', label: 'Depth of each plunge (optional)', unit: lenU(s), def: s === 'inch' ? 0.75 : 20 },
    { id: 'len', label: 'Length of the row (optional)', unit: lenU(s), def: s === 'inch' ? 2 : 50 },
    { id: 'fz', label: 'Feed per tooth down (blank = suggested)', unit: lenU(s), def: '', lock: true },
    { id: 'ag', label: 'Aggressiveness (chip load in the printed range)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Gentle', 'Middle', 'Aggressive'] } },
    { id: 'sp', label: 'Speed in the printed range (hard stock: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { id: 'cool', label: 'Coolant', unit: '', def: 1, options: ADV_COOL, wide: true },
    { level: 'advanced', id: 'src', label: 'Starting figures from', unit: '', def: 0, options: ADV_MILL_SRC, wide: true },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed for side milling (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'fzown', label: 'Your own chip load for side milling (wins over the table)', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'spn', label: 'Spindle', unit: '', def: 0, options: [[0, 'Main spindle'], [1, 'Driven (live) tool']] },
  ].concat(ADV_MACHINE_FIELDS),
  suggest: (v, W, s) => { const r = advPlungeRun(v, W, s); return r && !r.none ? { fz: r.fSug / r.k } : {}; },
  calc: (v, W, s) => {
    const r = advPlungeRun(v, W, s);
    if (!r) return [];
    if (r.none) return [R('Starting figures', 'No publisher in the table lists this material for this tool material: type your own cutting speed and chip load (Advanced)', '', 0)];
    const inch = r.inch, k = r.k, lu = lenU(s), dpF = inch ? 5 : 4, dpL = inch ? 4 : 3;
    const fHow = r.fL ? (r.fz < r.f0 * (1 - 1e-9) ? 'yours, reduced to the top feed of the machine' : 'yours, locked') : r.fz < r.f0 * (1 - 1e-9) ? 'reduced from ' + fmt(r.f0 / k, dpF) + ' to fit ' + (ADV_LIMITS[r.limit] || 'the machine').toLowerCase() : 'suggested: ' + r.rule.pub;
    const rows = [
      R('Spindle speed', r.rpm, 'RPM', 0),
      R('Feed rate straight down', r.vf / k, feedMinU(s), inch ? 2 : 1, undefined, { big: true, hl: 'Feed rate down' }),
      R('Feed per tooth down (' + fHow + ')', r.fz / k, lu, dpF, undefined, { big: true, hl: 'Feed per tooth', hsub: fHow }),
      R('Cutting speed at the rim', inch ? r.vcA / FT_M : r.vcA, spdU(s), 0),
    ];
    if (r.step > 0) {
      const cusp = W.plunge_cusp(r.dmm, r.step);
      rows.push(isFinite(cusp) ? R('Cusp left on the wall between plunges', cusp / k, lu, dpL) : R('Cusp left on the wall', 'The spacing is more than the cutter diameter: the plunges do not meet', '', 0));
      if (r.ae > 0) {
        const mx = W.plunge_max_step(r.dmm, r.ae);
        rows.push(R('Largest spacing at which the plunges still meet inside this stepover', mx / k, lu, dpL));
        if (r.step > mx * (1 + 1e-9)) rows.push(cfNote('The plunges are too far apart for this stepover: stock is left standing between them. Keep the spacing under ' + fmt(mx / k, dpL) + ' ' + lu + '.'));
        rows.push(R('Removal rate while going down', inch ? r.q / IN3_CM3 : r.q, inch ? 'in3/min' : 'cm3/min', 2));
      }
    }
    if (v.depth > 0) rows.push(R('Time for one plunge to depth', W.plunge_rough_time_min(v.depth * k, r.vf, 1) * 60, 's', 1));
    if (v.len > 0 && r.step > 0) {
      const n = W.plunge_count(v.len * k, r.step);
      rows.push(R('Plunges in the row (one at each end)', n, '', 0));
      if (v.depth > 0) rows.push(R('Time going down for the row (retracts and moves not counted)', W.plunge_rough_time_min(v.depth * k, r.vf, n), 'min', 2));
    }
    if (isFinite(r.pSp)) rows.push(R('Spindle power needed (estimate: removal rate x kc)', r.pSp, 'kW', 2), R('Specific cutting force kc at the feed per tooth (Iscar group ' + r.g[0] + ')', r.kc, 'N/mm2', 0));
    rows.push(R('Plunging rule (' + r.rule.pub + ')', r.rule.how, '', 0));
    rows.push(R('From the table: cutting speed for side milling (' + (v.vown > 0 ? 'your own figure' : r.e.pub) + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 0));
    rows.push(R('From the table: chip load for side milling (' + (v.fzown > 0 ? 'your own figure' : r.e.pub) + ')', r.chipTab / k, lu, dpF));
    if (r.cool < 1) rows.push(R('Coolant factor on speed and feed (University of Florida, oil by hand)', r.cool, 'x', 2));
    if (r.fell) rows.push(R('Publisher', r.fell + ' Using ' + r.e.pub + '.', '', 0));
    rows.push(cfNote('The publishers do not agree on how far to cut the feed for plunging (25 %, 35 to 50 %, under 50 %), and only one of them also cuts the speed. The table below shows each as printed. The University of Florida "feed" is read here as the feed per tooth; read as the feed rate it would be a third higher.'));
    if (r.ae > 0 && W.plunge_max_step(r.dmm, r.ae) >= r.dmm * (1 - 1e-12)) rows.push(cfNote('The stepover is half the diameter or more, so the centre of the cutter is in the cut, where the cutting speed falls to zero: the end mill must cut over centre.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => { const r = advPlungeRun(v, W, s); return !r || r.none ? '' : '<div class="tiles">' + advHoleTiles(r, s) + '</div>' + advHoleCard(r, s, 'feed per tooth'); },
  table: (v, W, s) => {
    const r = advPlungeRun(v, W, s);
    return r ? { fold: true, title: 'Sources: what each publisher prints about plunging an end mill', head: ['Publisher', 'As printed', 'Used here as', ''], rows: ADV_PLUNGE.map(x => [x.pub, x.row, x.how, x === r.rule ? 'used' : '']), text: true } : null;
  },
  sends: (v, W, s) => {
    const r = advPlungeRun(v, W, s);
    return !r || r.none ? [] : [['Milling advisor for the same tool', 'advmill', { mat: v.mat, tm: v.tm, d: v.d, z: v.z }]];
  },
  working: 'Order of work. 1: cutting speed and chip load for side milling from the chosen publisher\'s table for the material, tool material and cutter diameter. 2: the plunging rule: a factor on the speed and a factor on the feed per tooth. 3: coolant factor. 4: n = 1000 Vc / (pi D), held to the machine\'s top speed; feed rate down Vf = n x z x fz, held to its top feed. 5: removal rate while going down Q = stepover x spacing x Vf (each plunge clears a strip one stepover wide and one spacing long; the cusps a row leaves are taken by the next row). 6: power Pc = Q x kc / 60 000 with kc = kc1.1 x fz^(-mc) (the end teeth cut a chip as thick as the feed per tooth), spindle power = Pc / efficiency, against P(n) = min(P_max, T_max x 2 pi n / 60 000); if the spindle is short the feed per tooth is reduced, unless it is locked. Cusp between plunges = R - sqrt(R^2 - (spacing / 2)^2). Largest spacing that still meets inside the stepover = 2 sqrt(ae (D - ae)), or D from a stepover of half the diameter up. Time = plunges x depth / Vf.',
  source: 'Plunging rules: University of Florida MAE design lab, "Speeds and Feeds" (75 % speed, 25 % feed); CGS Tool, general purpose end mill speeds and feeds sheet (reduce feed per tooth 50 to 65 %); MIT Center for Bits and Atoms, feeds and speeds calculator notes, "Plunge rate" (less than 50 % of the feed rate). Speeds and chip loads: the milling advisor tables. Power: Sandvik Coromant formula with kc from the Iscar material groups. Cusp, spacing and removal rate: own geometry with core tests. See docs/sources.md, "Advisor".',
},
{
  id: 'advturn', level: 'advanced', group: 'Speeds and feeds', title: 'Turning advisor',
  pick: { map: { re: 'cr', cbf0: 'fn_min', cbf1: 'fn_max', cba0: 'ap_min', cba1: 'ap_max' }, types: ['Turning insert', 'Boring bar', 'Other'] },
  desc: 'Speed, feed and depth of cut for turning or boring from a published speed table and the nose radius of the insert, checked against the lathe for top speed, power and torque, with the finish the feed will leave. Type your own feed or depth and it is locked.',
  fields: s => [
    { id: 'mat', label: 'Work material', unit: '', def: 3, options: ADV_MAT_OPTIONS, wide: true, sec: ['The job'] },
    { id: 'd', label: 'Diameter being cut', unit: lenU(s), def: s === 'inch' ? 1 : 25 },
    { id: 'cool', label: 'Coolant', unit: '', def: 1, options: ADV_COOL, wide: true },
    { id: 'tm', label: 'Tool material', unit: '', def: 1, options: [[1, 'Carbide insert']].concat(TOOLMAT_OPTIONS.slice(1)), sec: ['The tool'] },
    ADV_COAT_FIELD,
    { id: 're', label: 'Nose radius of the tool', unit: lenU(s), def: s === 'inch' ? 0.0156 : 0.4 },
    { id: 'f', label: 'Feed per revolution (blank = suggested)', unit: feedRevU(s), def: '', lock: true, sec: ['The cut'] },
    { id: 'ap', label: 'Depth of cut (blank = suggested)', unit: lenU(s), def: '', lock: true },
    { id: 'ag', label: 'Feed for the nose radius (fine finish: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['A third of the radius', 'Middle', 'Half the radius'] } },
    { id: 'sp', label: 'Speed in the printed range (hard stock: low)', unit: '', def: 50, slider: { min: 0, max: 100, step: 5, labels: ['Low', 'Middle', 'High'] } },
    { level: 'advanced', id: 'kap', label: 'Entering angle (90 = square shoulder)', unit: 'deg', def: 95, sec: ['Insert and chip breaker', true] },
    { level: 'advanced', id: 'cbf0', label: 'Chip breaker range: feed from (insert box or catalogue)', unit: feedRevU(s), def: '' },
    { level: 'advanced', id: 'cbf1', label: 'Chip breaker range: feed to', unit: feedRevU(s), def: '' },
    { level: 'advanced', id: 'cba0', label: 'Chip breaker range: depth of cut from', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'cba1', label: 'Chip breaker range: depth of cut to', unit: lenU(s), def: '' },
    { level: 'advanced', id: 'src', label: 'Starting speed from', unit: '', def: 0, options: [[0, 'LittleMachineShop turning table'], [9, 'My own speed']], sec: ['Your own figures', true] },
    { level: 'advanced', id: 'vown', label: 'Your own cutting speed (wins over the table)', unit: spdU(s), def: '' },
    { level: 'advanced', id: 'nmax', label: 'Top spindle speed (blank = active machine)', unit: 'RPM', def: '', sec: ['Machine limits (blank = the active machine)', true] },
    { level: 'advanced', id: 'pmax', label: 'Spindle power (blank = active machine)', unit: 'kW', def: '' },
    { level: 'advanced', id: 'tmax', label: 'Spindle torque (blank = active machine)', unit: 'N·m', def: '' },
    { level: 'advanced', id: 'eta', label: 'Machine efficiency', unit: '0-1', def: 0.8 },
    { level: 'expert', id: 'tn', label: 'Tool life: your Taylor exponent n', unit: '', def: '', sec: ['Expert: tool life', true] },
    { level: 'expert', id: 'tcn', label: 'Tool life: your Taylor constant C (speed for 1 min life)', unit: spdU(s), def: '' },
  ],
  suggest: (v, W, s) => { const r = advTurnRun(v, W, s); return r && !r.none ? { f: r.fSug / r.k, ap: r.apSug / r.k } : {}; },
  calc: (v, W, s) => {
    const r = advTurnRun(v, W, s);
    if (!r) return [];
    if (r.badKap) return [R('Entering angle', 'Must be under 180 degrees', '', 0)];
    if (r.none && r.other && !r.needRe) return [R('Starting figures', 'No speed table for cermet, ceramic, CBN or PCD tools is built in: type the maker\'s cutting speed for the grade (Advanced, Your own figures)', '', 0)];
    if (r.none) return [R('Starting figures', r.needRe ? 'Enter the nose radius of the tool, or type your own feed' : 'LittleMachineShop prints no turning speed for this material: type your own cutting speed (Advanced)', '', 0)];
    const inch = r.inch, k = r.k, lu = lenU(s), dpF = inch ? 4 : 3;
    const lim = (ADV_LIMITS[r.limit] || '').toLowerCase();
    const rows = [
      R('Spindle speed', r.rpm, 'RPM', 0),
      R('Feed per revolution (' + (r.fL ? 'yours, locked' : r.reduced === 3 ? 'reduced to fit ' + lim : r.fHow) + ')', r.f / k, feedRevU(s), dpF, undefined, { big: true, hl: 'Feed per rev', hsub: r.fL ? 'yours, locked' : r.reduced === 3 ? 'reduced to fit ' + lim : r.fHow }),
      R('Depth of cut (' + (r.apL ? 'yours, locked' : r.reduced === 1 ? 'reduced from ' + fmt(r.ap0 / k, dpF) + ' to fit ' + lim : r.apHow) + ')', r.ap / k, lu, dpF),
      R('Cutting speed at the diameter', inch ? r.vcA / FT_M : r.vcA, spdU(s), 0),
      R('Removal rate', inch ? r.q / IN3_CM3 : r.q, inch ? 'in3/min' : 'cm3/min', 2),
    ];
    if (isFinite(r.kc)) {
      rows.push(R('Cutting force', inch ? r.fc / LBF_N : r.fc, inch ? 'lbf' : 'N', 0));
      if (isFinite(r.pSp)) { rows.push(R('Spindle power needed', r.pSp, 'kW', 2)); if (inch) rows.push(R('Spindle power needed', r.pSp * KW_HP, 'hp', 2)); rows.push(R('Spindle torque needed', inch ? r.tq * NM_LBFIN : r.tq, inch ? 'lbf in' : 'N m', inch ? 1 : 2)); }
      rows.push(R('Specific cutting force kc at this chip (Iscar group ' + r.g[0] + ')', r.kc, 'N/mm2', 0));
    } else rows.push(R('Force and power', 'No specific cutting force is published for this material group', '', 0));
    if (v.tn > 0 && v.tcn > 0) rows.push(R('Tool life at this speed (Taylor, your n and C)', W.taylor_life(inch ? r.vcA / FT_M : r.vcA, v.tn, v.tcn), 'min', 0));
    if (r.hasCb) {
      const rng = (a, b, u2) => (a > 0 && b > 0 ? fmt(a / k, dpF) + ' to ' + fmt(b / k, dpF) : a > 0 ? 'from ' + fmt(a / k, dpF) : b > 0 ? 'up to ' + fmt(b / k, dpF) : 'not given') + (a > 0 || b > 0 ? ' ' + u2 : '');
      rows.push(R('Chip breaker range of the insert', 'Feed ' + rng(r.cb[0], r.cb[1], feedRevU(s)) + ', depth ' + rng(r.cb[2], r.cb[3], lu) + ': ' + advCbWords(r.cbFlag), '', 0));
      if (r.fMoved) rows.push(cfNote('The nose radius rule gives ' + fmt(r.fNose / k, dpF) + ' ' + feedRevU(s) + ', which is outside the chip breaker range, so the suggested feed was moved to the edge of the range. A different nose radius or chip breaker would suit both.'));
      if (r.cbFlag & 5) rows.push(cfNote('Below the chip breaker range: the chip is too thin or too narrow for the breaker to work, so expect long chips, and at a very low feed the edge rubs instead of cutting (Seco Tools).' + (r.reduced === 1 || r.reduced === 3 ? ' The cut was reduced to fit ' + lim + ': a breaker made for lighter cuts would suit it better.' : '')));
      if (r.cbFlag & 10) rows.push(cfNote('Above the chip breaker range: the insert is loaded past what the geometry is made for and may break (Seco Tools). Lower the feed or the depth, or use a breaker made for heavier cuts.'));
    }
    if (r.re > 0) { const ra = W.ra_theoretical(r.f, r.re); rows.push(R('Finish the feed leaves (theoretical Ra)', inch ? ra / IN_MM * 1e6 : ra * 1000, inch ? 'uin' : 'um', inch ? 0 : 2)); }
    rows.push(R('From the table: cutting speed (' + (v.vown > 0 ? 'your own figure' : r.e.pub + (r.cool < 1 ? ', before the coolant factor' : '')) + ')', inch ? r.vTab / FT_M : r.vTab, spdU(s), 0));
    rows.push(R('From the table: spindle speed', r.rpmTab, 'RPM', 0));
    if (r.re > 0) rows.push(R('Feed range for this nose radius (a third to a half of it)', fmt(r.fLo / k, dpF) + ' to ' + fmt(r.fHi / k, dpF) + ' ' + feedRevU(s), '', 0));
    if (r.cool < 1) rows.push(R('Coolant factor on speed and feed (University of Florida, oil by hand)', r.cool, 'x', 2));
    if (!(v.vown > 0)) rows.push(cfNote('The speed table is printed for a light cut: 0.004 in/rev (0.10 mm/rev), 0.040 in (1.0 mm) deep, 180 minutes of tool life. A heavier feed or depth shortens tool life at the same speed: move the speed slider down for roughing.'));
    if (v.cool === 3) rows.push(cfNote('Dry or mist: no publisher in the table prints a factor for it, so the table figures are used unchanged.'));
    rows.push(R('Note', ADV_START_NOTE, '', 0));
    return rows;
  },
  panel: (v, W, s) => {
    const r = advTurnRun(v, W, s);
    if (!r) return '';
    const tmc = toolMatCard(v.tm || 1, v.coat || 0, v.mat);
    if (r.none) return tmc;
    const cbT = r.hasCb ? advTile('Chip breaker', r.cbFlag ? 'Outside' : 'Inside', advCbWords(r.cbFlag), r.cbFlag & 10 ? 'over' : r.cbFlag ? 'caution' : 'good') : '';
    return '<div class="tiles">' + advHoleTiles(r, s) + cbT + '</div>' + advHoleCard(r, s, 'feed or depth') + tmc;
  },
  widget: (v, W, s) => { const r = advTurnRun(v, W, s); return r && !r.none && r.hasCb ? el => advCbChart(el, r, s) : null; },
  table: (v, W, s) => {
    const r = advTurnRun(v, W, s);
    if (!r) return null;
    const inch = s === 'inch', sp = x => fmt(inch ? x : x * FT_M, 0), lm = ADV_LMS[r.m.lms], rows = [];
    if (lm) rows.push([ADV_PUB.lms, lm[0] + ', HSS', advRange(lm[1][0], lm[1][1], sp) + ' ' + spdU(s), r.tm === 2 && !(v.vown > 0) ? 'used' : ''], [ADV_PUB.lms, lm[0] + ', carbide', advRange(lm[2][0], lm[2][1], sp) + ' ' + spdU(s), r.tm === 1 && !(v.vown > 0) ? 'used' : '']);
    if (r.oo) rows.push([ADV_PUB.oo, r.oo[0] + ' (tool material and operation not stated)', advRange(r.oo[1], r.oo[2], sp) + ' ' + spdU(s), 'for comparison']);
    return rows.length ? { fold: true, title: 'Sources: what each publisher prints for this material', head: ['Publisher', 'Row as printed', 'Speed', ''], rows, text: true } : null;
  },
  sends: (v, W, s) => {
    const r = advTurnRun(v, W, s);
    if (!r || r.none) return [];
    const k = r.k;
    return [['Cut time for a pass', 'passtime', { f: r.f / k, rpm: Math.round(r.rpm) }], ['Finish from nose radius and feed', 'finish', { f: r.f / k, r: v.re }],
      ['Tool life and cost per part', 'toollife', { v: Math.round(r.inch ? r.vcA / FT_M : r.vcA) }],
      ['Log this cut', 'cutlog', { op: 'Turning', material: r.m.name, tm: r.tm, coolant: advCoolLog(v), notes: 'Work diameter ' + v.d + ' ' + lenU(s) + '.', rpm: Math.round(r.rpm), speed: Math.round(r.inch ? r.vcA / FT_M : r.vcA), feed: +(r.f / k).toPrecision(4), feedu: 'rev', ap: +(r.ap / k).toPrecision(4) }]];
  },
  working: 'Chip breaker range (optional, Advanced): the feed and depth range the insert maker prints for the chip breaker. The suggested feed and depth are held inside it, and the cut is marked inside or outside on a small chart. Order of work. 1: starting cutting speed from the table for the material and tool material; the slider picks a place inside the printed range. 2: feed per revolution from the nose radius: the publisher recommends a corner radius of 2 to 3 times the feed, so the feed is between a third and a half of the radius. 3: depth of cut: the 0.040 in (1.0 mm) the speed table is based on, unless you type your own. 4: coolant factor. 5: n = 1000 Vc / (pi D) at the diameter being cut, held to the lathe\'s top speed. 6: chip thickness h = fn sin(entering angle); kc = kc1.1 x h^(-mc). 7: cutting force Fc = kc x ap x fn; power Pc = Fc x Vc / 60 000 kW; spindle power = Pc / efficiency; torque = P x 60 000 / (2 pi n), against P(n) = min(P_max, T_max x 2 pi n / 60 000). If the spindle is short the depth is reduced; if you locked the depth, the feed; if you locked both, nothing is changed and the card says the cut is over the limit. Theoretical finish Ra = fn^2 / (32 r) x 1000 um, a lower bound.',
  source: 'Speeds: LittleMachineShop, "Cutting Speeds" (turning table: HSS and carbide, for 0.004 in/rev, 0.040 in depth, 180 min tool life). For comparison: Open Oregon, "Manufacturing Processes 4-5", Table 1. Feed from nose radius: Mitsubishi Materials, technical information for turning, "Corner radius" (a corner radius of 2 to 3 times the feed). Forces: Kienzle with kc from the Iscar material groups; power and torque: Sandvik Coromant turning formulas. See docs/sources.md, "Advisor".',
},
);

// 0.8.0: the machine limit boxes show inch units in inch mode (advMachine and the cut check convert them back).
const ADV_INCH_UNITS = { vfmax: ['mm/min', 'in/min'], pmax: ['kW', 'hp'], tmax: ['N·m', 'lbf·ft'] };
TOOLS.forEach(t => {
  if (typeof t.fields !== 'function') return;
  const orig = t.fields;
  t.fields = s => { const fs = orig(s); return s !== 'inch' ? fs : fs.map(f => ADV_INCH_UNITS[f.id] && f.unit === ADV_INCH_UNITS[f.id][0] ? Object.assign({}, f, { unit: ADV_INCH_UNITS[f.id][1] }) : f); };
});
