// BenchMate worked examples for the calculators (0.9.0): published numbers, run live on the page and on
// the Verification page. Each entry is { name, sys, vals, expect: [[label, unit, value, tolerance]], source, note }
// and is checked by proofRun in app.js. Only values a tool maker, standard, textbook or course prints go in
// here; the tolerance allows for the publisher's rounding. No formulas here.
const KHK_SRC = 'KHK (Kohara Gear Industry), Gear Technical Reference, "Calculation of gear dimensions", ';
// Nothing on the machine may cap a published example, so the examples for the advisors switch the limits off.
const NO_CAP = { nmax: 1e6, vfmax: 1e6, pmax: 1e6, tmax: 1e6 };
const KMT_ARC = 'Kennametal, "ID and OD circular and helical interpolation", catalogue pp. M443 to M444 (copy at mscdirect.com).';
const CTE_BORE = 'E. Isakov, "Boring: calculating deflection", Cutting Tool Engineering, 15 July 2019 (ctemag.com).';
const TGRIT = 'ToolGrit, "How to plan a machining coolant top-up or correction", September 2026 (toolgrit.com).';
const FIRG = 'Firgelli Automations (R. Dickson), "';
const OMNI_TP = 'Omni Calculator, True position calculator (K. Nelaturu; omnicalculator.com).';
const ETB = 'The Engineering ToolBox, engineeringtoolbox.com/';
const PROOFS = {
  spurgear: [
    { name: 'Module 3, 12 and 24 teeth, 20 degrees', sys: 'mm', vals: { mp: 3, z1: 12, z2: 24, pa: 20, x1: 0, x2: 0 },
      expect: [['Centre distance', 'mm', 54.000, 0.0005], ['Gear 1: reference', 'mm', 36.000, 0.0005], ['Gear 2: reference', 'mm', 72.000, 0.0005], ['Gear 1: base', 'mm', 33.829, 0.0005], ['Gear 2: base', 'mm', 67.658, 0.0005],
        ['Gear 1: tip (', 'mm', 42.000, 0.0005], ['Gear 2: tip (', 'mm', 78.000, 0.0005], ['Gear 1: root', 'mm', 28.500, 0.0005], ['Gear 2: root', 'mm', 64.500, 0.0005], ['Gear 1: whole depth', 'mm', 6.750, 0.0005]],
      source: KHK_SRC + 'table 4.1 (standard spur gears).' },
    { name: 'Module 3, 12 and 24 teeth with profile shift 0.6 and 0.36', sys: 'mm', vals: { mp: 3, z1: 12, z2: 24, pa: 20, x1: 0.6, x2: 0.36 },
      expect: [['Centre distance', 'mm', 56.4999, 0.0001], ['Working pitch diameter, gear 1', 'mm', 37.667, 0.0006], ['Working pitch diameter, gear 2', 'mm', 75.333, 0.0006], 
        ['Tip diameter for standard clearance, gear 1', 'mm', 44.840, 0.0006], ['Tip diameter for standard clearance, gear 2', 'mm', 79.400, 0.0006], ['Gear 1: root', 'mm', 32.100, 0.0006], ['Gear 2: root', 'mm', 66.660, 0.0006]],
      source: KHK_SRC + 'table 4.3 (profile shifted spur gears).', note: 'KHK shortens the tips of a shifted pair so the clearance at the root stays standard; BenchMate shows that as "Tip diameter for standard clearance", beside the unshortened tip of each gear.' }],
  helicalgear: [{ name: 'Normal module 3, 12 and 60 teeth, helix 30 degrees, shift 0.09809', sys: 'mm', vals: { mp: 3, z1: 12, z2: 60, pa: 20, beta: 30, x1: 0.09809, x2: 0 },
    expect: [['Transverse pressure angle', 'deg', 22.79588, 0.00001], ['Centre distance', 'mm', 125.000, 0.0006], ['Gear 1: pitch', 'mm', 41.569, 0.0006], ['Gear 2: pitch', 'mm', 207.846, 0.0006], ['Gear 1: base', 'mm', 38.322, 0.0006], ['Gear 2: base', 'mm', 191.611, 0.0006],
      ['Gear 1: tip', 'mm', 48.153, 0.001], ['Gear 2: tip', 'mm', 213.842, 0.0006], ['Gear 1: root', 'mm', 34.657, 0.001], ['Gear 2: root', 'mm', 200.346, 0.0006]],
    source: KHK_SRC + 'table 4.9 (profile shifted helical gears, normal system).', note: 'KHK cuts off the fourth decimal of the tip and root of gear 1 (48.1539, 34.6578).' }],
  worm: [{ name: 'Axial module 3, double thread, 30-tooth wheel, 44 mm worm', sys: 'mm', vals: { mp: 3, z1: 2, z2: 30, d1: 44 },
    expect: [['Lead angle', 'deg', 7.76517, 0.00001], ['Wheel pitch diameter', 'mm', 90.000, 0.0005], ['Centre distance', 'mm', 67.000, 0.0005]],
    source: KHK_SRC + 'table 4.23 (worm gear pair, axial module system).' }],
  gearmeasure: [
    { name: 'Module 1, 20 teeth over 1.7 mm pins, and over 2 teeth', sys: 'mm', vals: { mp: 1, z: 20, pa: 20, beta: 0, x: 0, dp: 1.7, k: 2 },
      expect: [['Measurement over pins', 'mm', 22.2941, 0.0001], ['Span measurement', 'mm', 4.7083, 0.0001]], source: 'MESYS AG, online gear calculation (calc.mesys.ch).' },
    { name: 'Module 1, 30 teeth, profile shift -0.0412', sys: 'mm', vals: { mp: 1, z: 30, pa: 20, beta: 0, x: -0.0412, dp: 1.7, k: 3 },
      expect: [['Measurement over pins', 'mm', 32.2380, 0.0001], ['Span measurement', 'mm', 7.7723, 0.0001]], source: 'MESYS AG, online gear calculation: the upper tooth thickness limit of its example.' },
    { name: 'Module 3, 24 teeth, profile shift 0.4, span', sys: 'mm', vals: { mp: 3, z: 24, pa: 20, beta: 0, x: 0.4, dp: '' },
      expect: [['Span: teeth spanned', null, 4, 0], ['Span measurement', 'mm', 32.8266, 0.0001]], source: 'KHK, Gear Technical Reference, span measurement example.' }],
  mrr: [{ name: 'Power for turning mild steel', sys: 'mm', vals: { speed: 120, doc: 3, f: 0.2, kc: 3100, eta: 0.8 },
    expect: [['Power at the spindle', 'kW', 4.65, 0.005]], source: 'Mitsubishi Materials, "Cutting power for turning" (mmc-carbide.com, technical information, formulas): 120 m/min, 3 mm deep, 0.2 mm/rev, Kc 3100 MPa, machine coefficient 80 %.' }],
  advturn: [{ name: 'Power for turning, own speed and feed', sys: 'mm', vals: Object.assign({ d: 50, vown: 120, f: 0.2, ap: 3, kap: 90 }, NO_CAP), expect: [['Removal rate', null, 72, 0.01]], source: 'Mitsubishi Materials, "Cutting power for turning": 3 mm deep, 0.2 mm/rev and 120 m/min, the 3 x 0.2 x 120 = 72 of its worked example (cm3/min).' }],
  advmill: [
    { name: '1 in 4-flute HSS end mill in aluminium', sys: 'inch', vals: Object.assign({ tm: 2, d: 1, z: 4, vown: 250, fzown: 0.008, ae: 1, ap: 0.1, L: 2, lf: '', lim: 1 }, NO_CAP), expect: [['Spindle speed', 'RPM', 950, 19], ['Table feed', 'in/min', 30, 0.6]],
      source: 'University of Florida, EML2322L, "Drilling and milling speeds and feeds": 250 sfm and 0.008 in per tooth give about 950 rpm and about 30 in/min.', note: 'The handout rounds to the nearest 50 rpm; exact is 954.9 rpm and 30.56 in/min.' },
    { name: '1/2 in 3-flute carbide end mill in aluminium', sys: 'inch', vals: Object.assign({ tm: 1, d: 0.5, z: 3, vown: 625, fzown: 0.004, ae: 0.5, ap: 0.1, L: 1.5, lf: '', lim: 1 }, NO_CAP), expect: [['Spindle speed', 'RPM', 4700, 118], ['Table feed', 'in/min', 56, 1.4]],
      source: 'University of Florida, MAE design lab, "Speeds and Feeds", example 2B (web.mae.ufl.edu/designlab).', note: 'The page rounds the speed down to a round figure; exact is 4774.6 rpm and 57.3 in/min.' }],
  advdrill: [
    { name: '1/4 in HSS drill in soft cast iron', sys: 'inch', vals: Object.assign({ d: 0.25, vown: 100, f: 0.004, tm: 2 }, NO_CAP), expect: [['Spindle speed', 'RPM', 1500, 30], ['Feed rate', 'in/min', 6.0, 0.12]],
      source: 'University of Florida, EML2322L, "Drilling and milling speeds and feeds": 100 sfm and 0.004 in/rev give about 1500 rpm and 6.0 in/min.', note: 'Exact is 1527.9 rpm and 6.11 in/min.' },
    { name: '0.59 in drill, 165 SFM, 0.006 in/rev', sys: 'inch', vals: Object.assign({ d: 0.59, vown: 165, f: 0.006, tm: 1 }, NO_CAP), expect: [['Spindle speed', 'RPM', 1068.8, 1.1]],
      source: 'Mitsubishi Materials, "Formulas for drilling" (mmc-carbide.com).', note: 'The page works with pi = 3.14.' }],
  advream: [{ name: '1/4 in HSS reamer in mild steel', sys: 'inch', vals: Object.assign({ d: 0.25, vown: 50, f: 0.008 }, NO_CAP), expect: [['Spindle speed', 'RPM', 750, 15], ['Feed rate', 'in/min', 6.0, 0.12]],
    source: 'University of Florida, MAE design lab, "Speeds and Feeds", example 1B: half the drill\'s speed and twice its feed.', note: 'Exact is 763.9 rpm and 6.11 in/min.' }],
  grindspeed: [{ name: '16 in wheel at 12,000 sfm, work at 40 rpm', sys: 'inch', vals: { mode: 0, ds: 16, vs: 12000, nw: 40 }, expect: [['Wheel rpm', 'RPM', 2866, 1.5]],
    source: 'J. Badger, "Origins of chatter", Cutting Tool Engineering, 15 April 2011 (ctemag.com).', note: 'The article works with pi = 3.14; with pi it is 2864.8 rpm.' }],
  section: [{ name: 'Equal angle 4 x 4 x 1/2 in', sys: 'inch', vals: { sec: 6, sb: 4, sh: 4, st: 0.5 }, expect: [['Area A', null, 3.75, 0.005], ['Centroid y', null, 1.18, 0.005]],
    source: 'AISC Steel Construction Manual, by name: L4x4x1/2 is listed with an area of 3.75 in2 and a centroid at 1.18 in.', note: 'The manual includes the rolled fillets; BenchMate uses sharp corners. Both round to the same figures here.' }],
  taper: [
    { name: 'Taper ratio of 5 in to 2.5 in over 3 in', sys: 'inch', vals: { D: 5, d: 2.5, L: 3 }, expect: [['per unit', null, 0.83, 0.005]], source: 'Xometry, "Taper" (xometry.com/resources/machining/taper), by Dean McClements: K = (5 - 2.5) / 3 = 0.83.' }],
  fatigue: [{ name: 'Surface factor of machined steel, Sut 455 MPa', sys: 'mm', vals: { sut: 455, fin: 1 }, expect: [['Surface factor ka', null, 0.89, 0.005]], source: 'Engineers Edge, fatigue surface factors (Marin), check row.' },
    { name: 'Surface factor of machined steel, Sut 875 MPa', sys: 'mm', vals: { sut: 875, sy: 700, fin: 1 }, expect: [['Surface factor ka', null, 0.75, 0.005]], source: 'Engineers Edge, fatigue surface factors (Marin), check row.' }],
  bend: [
    { name: '45 degree bend, 5 mm sheet, 2 mm radius, K 0.35', sys: 'mm', vals: { t: 5, r: 2, a: 45, k: 0.35 }, expect: [['Bend allowance', 'mm', 2.945, 0.0005]], source: 'Omni Calculator, "Bend allowance" (omnicalculator.com/physics/bend-allowance), by Luciano Mino.' },
    { name: '30 degree bend, 15 mm sheet, 5 mm radius, K 0.43', sys: 'mm', vals: { t: 15, r: 5, a: 30, k: 0.43 }, expect: [['Bend deduction', 'mm', 4.723, 0.0006]], source: 'Omni Calculator, "Bend allowance", bend deduction example.' },
    { name: '160 degree bend, 0.25 in sheet, 0.25 in radius, K 0.446', sys: 'inch', vals: { t: 0.25, r: 0.25, a: 160, k: 0.446, f1: 3.836, f2: 3.836 }, expect: [['Outside setback', 'in', 2.836, 0.001], ['Bend allowance', 'in', 1.010, 0.001], ['Bend deduction', 'in', 4.662, 0.002], ['Flat length', 'in', 3.010, 0.002]],
      source: 'Steve Benson, "Sheet metal bending calculation basics", The Fabricator, 9 November 2012 (thefabricator.com).', note: 'The article rounds its factors to 0.017453 and 0.0078.' },
    { name: '120 degree bend, 0.062 in sheet, 0.062 in radius, K 0.446', sys: 'inch', vals: { t: 0.062, r: 0.062, a: 120, k: 0.446, f1: 1.214, f2: 1.214 }, expect: [['Outside setback', 'in', 0.214, 0.001], ['Bend allowance', 'in', 0.187, 0.001], ['Bend deduction', 'in', 0.241, 0.002], ['Flat length', 'in', 2.187, 0.002]],
      source: 'Steve Benson, The Fabricator, the same article.' }],
  toollife: [{ name: 'Speed for 60 minutes of life, n 0.25, 10 minutes at 300 m/min', sys: 'mm', vals: { v: 300, n: 0.25, t: 10, tt: 60 }, expect: [['Taylor constant C', null, 533.48, 0.01], ['Speed for target', null, 191.68, 0.01]],
    source: 'King Saud University, Industrial Engineering, IE 352 sample question and answer, 16 May 2012 (fac.ksu.edu.sa), by A. El-Sherbeeny.', note: 'The handout has slips in some lines in between; these two results follow from its inputs.' }],
  planetary: [{ name: 'Sun 20 teeth, ring 60 teeth, ring held', sys: 'mm', vals: { zs: 20, zr: 60 }, expect: [['Ring held', null, 4, 1e-9]], source: 'Blake Flournoy, "How to calculate planetary gear ratio", Sciencing (sciencing.com): 80 / 20, 4:1.' }],
  chaindrive: [{ name: '17 and 51 teeth, 1 in pitch, 19 in centres', sys: 'inch', vals: { no: 80, n1: 17, n2: 51, c: 19 }, expect: [['Chain length, even', null, 74, 0]],
    source: 'U.S. Tsubaki, "Chain drive selection", BS/DIN roller chain, selection example (chains.ustsubaki.com).', note: 'Tsubaki prints 73.35 pitches before rounding; its own formula gives 73.54, as BenchMate does. Both round up to 74 links.' }],
  column: [{ name: 'Aluminium 2024: where Euler takes over from Johnson', sys: 'mm', vals: { E: 73.1, Sy: 324, L: 1000 }, expect: [['ransition', null, 66.7, 0.05]], source: 'Wikipedia, "Johnson\'s parabolic formula": yield 324 MPa, E 73.1 GPa, the Euler equation applies above a slenderness of 66.7.' }],
  // ---- 0.11.0 ----
  arcfeed: [
    { name: 'Inside arc: 4 in bore, 3 in cutter', sys: 'inch', vals: { fe: 35.7, R: 2, d: 3 }, expect: [['Internal arc: tool-centre feed', null, 8.9, 0.05]], source: KMT_ARC },
    { name: 'Outside arc: 5 in boss, 2 in cutter', sys: 'inch', vals: { fe: 38.2, R: 2.5, d: 2 }, expect: [['External arc: tool-centre feed', null, 53.5, 0.05]], source: KMT_ARC }],
  helix: [{ name: '0.750 in hole, 0.375 in cutter, 1.5 degree ramp', sys: 'inch', vals: { mode: 1, D: 0.75, d: 0.375, ang: 1.5 }, expect: [['Tool-centre path diameter', null, 0.375, 0.00005], ['Pitch per turn', null, 0.0309, 0.00006]],
    source: 'Industrial Monitor Direct, "Helical boring feedrate calculator for CNC machining", April 2026 (industrialmonitordirect.com), verification part.', note: 'A table higher up the same page prints 0.0616 for the same case; its own formula and the rest of the page give 0.0309.' }],
  chipthin: [[35, 4.2, 1.05, 0.01], [10, 1.2, 1.70, 0.04], [5, 0.6, 2.30, 0.02]].map(([p, ae, f, tol]) => ({ name: 'Width of cut ' + p + ' % of the diameter', sys: 'mm', vals: { d: 12, ae }, expect: [['Chip thinning factor', null, f, tol]],
    source: 'Dapra, "Radial chip thinning" (dapra.com): feed factors by width of cut; 5 % is given as a feed increase of 130 %.' + (p === 10 ? ' The table rounds 1.667 up to 1.70.' : '') })),
  leadthin: [[90, 1, 0.005], [75, 1.03, 0.006], [65, 1.1, 0.005], [60, 1.15, 0.006], [45, 1.4, 0.015], [30, 2, 0.005]].map(([k, f, tol]) => ({ name: 'Entering angle ' + k + ' degrees', sys: 'mm', vals: { kind: 1, kap: k, hex: 0.1 }, expect: [['Feed factor', null, f, tol]],
    source: 'Iscar, milling technical guide, table 19 (feed factor by entering angle).' })),
  balleff: [
    ...[[0.25, [[0.010, 0.098], [0.030, 0.162], [0.070, 0.224]]], [0.375, [[0.020, 0.169], [0.050, 0.255], [0.120, 0.350]]], [0.5, [[0.010, 0.140], [0.050, 0.300], [0.150, 0.458]]], [0.75, [[0.030, 0.294], [0.120, 0.550], [0.300, 0.735]]]]
      .flatMap(([d, rows]) => rows.map(([ap, de]) => ({ name: d + ' in ball, ' + ap + ' in deep', sys: 'inch', vals: { d, ap, tilt: 0 }, expect: [['Effective', 'in', de, 0.00055]], source: 'Helical Solutions, Machining Guidebook, 2016, effective cutting diameter of ball end mills.' }))),
    { name: '1/2 in ball, depth 20 % of the diameter', sys: 'inch', vals: { d: 0.5, ap: 0.1, tilt: 0 }, expect: [['Effective', 'in', 0.400, 0.0005]], source: 'IMCO Carbide Tool, "Adjustments for ball nose end mills", pp. 134 to 135.' }],
  ballcusp: [[0.125, 0.0125, 0.0003], [0.25, 0.025, 0.0006], [0.375, 0.0375, 0.0009], [0.5, 0.05, 0.0013], [0.75, 0.075, 0.0019]].map(([d, st, h]) => ({ name: d + ' in ball, step-over 10 %', sys: 'inch', vals: { d, st }, expect: [['Cusp height', 'in', h, 0.00006]],
    source: 'IMCO Carbide Tool, "Adjustments for ball nose end mills", pp. 134 to 135 (it prints the step-overs to three places).' })),
  boringbar: [
    { name: '1 in steel bar, 4 in overhang, 207.8 lbf', sys: 'inch', vals: { mat: 1, d: 1, L: 4, F: 207.8, E: 30 }, expect: [['Tip deflection, tangential', 'thou', 3, 0.05]], source: CTE_BORE },
    { name: '25.4 mm steel bar, 101.6 mm overhang, 911.1 N', sys: 'mm', vals: { mat: 1, d: 25.4, L: 101.6, F: 911.1, E: 206 }, expect: [['Tip deflection, tangential', 'um', 75.7, 0.1]], source: CTE_BORE }],
  multistart: [{ name: 'Pitch 4 mm, one start, 18 mm pitch diameter', sys: 'mm', vals: { pitch: 4, n: 1, e: 18 }, expect: [['Lead angle', 'deg', 4.05, 0.006]], source: 'Keyence, Machining knowledge, formulas (keyence.com): lead angle of a thread.' }],
  tankvol: [
    { name: 'Standing, 24 in diameter, 32 in high, filled to 28 in', sys: 'inch', vals: { orient: 1, d: 24, l: 32, h: 28 }, expect: [['Tank when full', 'gal (US)', 62.7, 0.05], ['Liquid in the tank', 'gal (US)', 54.8, 0.05]], source: 'Omni Calculator, Tank volume (H. Pamula; omnicalculator.com), worked example.' },
    ...[[500, 100, 28.0, 0.05], [1000, 100, 40.9, 0.05], [500, 300, 123, 0.5], [1800, 300, 279, 0.5], [1000, 500, 393, 0.5], [1200, 1000, 1010, 5], [1800, 1000, 1450, 5]].map(([d, h, l, tol]) => ({ name: 'Lying, ' + d + ' mm diameter, 1 m long, ' + h + ' mm deep', sys: 'mm', vals: { orient: 0, d, l: 1000, h }, expect: [['Liquid in the tank', 'L', l, tol]],
      source: 'The Engineering ToolBox (2007), volumes of partially filled horizontal cylindrical tanks, m3 per metre (engineeringtoolbox.com).' }))],
  coolconc: [{ name: '2.5 Brix with a factor of 2', sys: 'mm', vals: { brix: 2.5, k: 2 }, expect: [['oncentration', '%', 5, 0.001]], source: TGRIT }],
  coolmix: [[5, 5, 1, 19], [6, 1, null, null], [4, 9, null, null]].map(([c, mk, conc, wat]) => ({ name: '80 L at ' + c + ' %, filled to 100 L, target 5 %', sys: 'mm', vals: { v: 80, c, t: 5, full: 100 },
    expect: [['Top-up to full: mix strength', '%', mk, 0.001]].concat(conc === null ? [] : [['Top-up: concentrate', 'L', conc, 0.001], ['Top-up: water', 'L', wat, 0.001]]), source: TGRIT })),
  beam: [
    { name: 'Cantilever UB 305 x 127 x 42, 5 m, 3000 N at the end', sys: 'mm', vals: { sup: 0, L: 5000, P: 3000, a: 5000, w: '', E: 200, sec: 8, I: 81960000, c: 150 }, expect: [['eflection', 'mm', 7.6, 0.05], ['tress', 'MPa', 27.4, 0.06]], source: ETB + 'cantilever-beams-d_1848.html.' },
    { name: 'Simply supported UB 305 x 127 x 42, 5 m, 6 N/mm', sys: 'mm', vals: { sup: 1, L: 5000, P: '', w: 6, E: 200, sec: 8, I: 81960000, c: 150 }, expect: [['eflection', 'mm', 2.98, 0.005], ['tress', 'MPa', 34.3, 0.05]], source: ETB + 'beam-stress-deflection-d_1312.html.' },
    { name: 'W12 x 35, 100 in, 100 lb/in', sys: 'inch', vals: { sup: 1, L: 100, P: '', w: 100, E: 29, sec: 8, I: 285, c: 6.25 }, expect: [['eflection', 'in', 0.016, 0.0005], ['bending stress', 'ksi', 2.741, 0.001]], source: ETB + 'beam-stress-deflection-d_1312.html.' },
    { name: 'W12 x 35, 100 in, 10 000 lb in the middle', sys: 'inch', vals: { sup: 1, L: 100, P: 10000, a: 50, w: '', E: 29, sec: 8, I: 285, c: 6.25 }, expect: [['eflection', 'in', 0.025, 0.0005], ['bending stress', 'ksi', 5.482, 0.001]], source: ETB + 'beam-stress-deflection-d_1312.html.' }],
  torsion: [
    { name: '50 mm shaft, 1 m, 1000 N m', sys: 'mm', vals: { D: 50, L: 1000, T: 1000, G: 79 }, expect: [['Largest shear stress', 'MPa', 40.8, 0.1], ['wist', 'deg', 1.2, 0.05]], source: ETB + 'torsion-shafts-d_947.html.' },
    { name: '50 x 30 mm hollow shaft, 1 m, 1000 N m', sys: 'mm', vals: { D: 50, d: 30, L: 1000, T: 1000, G: 79 }, expect: [['Largest shear stress', 'MPa', 46.8, 0.1], ['wist', 'deg', 1.4, 0.05]], source: ETB + 'torsion-shafts-d_947.html.' },
    { name: '15 mm shaft, 50 N m', sys: 'mm', vals: { D: 15, T: 50 }, expect: [['Polar moment', null, 4970, 1], ['Largest shear stress', 'MPa', 75.45, 0.05]], source: 'NPTEL, IIT Madras, Strength of Materials (M. S. Sivakumar), module 3, torsion, problem 2.' }],
  critspeed: [{ name: '1 in steel shaft, 31 in span, gears of 35 and 55 lb', sys: 'inch', vals: { sup: 1, L: 31, D: 1, E: 30, m1: 35, x1: 7, m2: 55, x2: 20 }, expect: [['Rayleigh', 'rpm', 1191.8, 3], ['Dunkerley', 'rpm', 1148.8, 3]],
    source: 'Union College, MER419 Machine Design 1, lecture 6 "Shafts: critical frequency" (rbb.union.edu), slides 12 to 14: 124.8 and 120.3 rad/s.', note: 'The gear positions stand in a figure. 7 and 20 in from the left bearing give the static deflections that the slides print (0.01944 and 0.02722 in).' }],
  gdtfast: [
    { name: 'Floating, 10.5 mm hole and 10 mm fastener', sys: 'mm', vals: { mode: 1, H: 10.5, F: 10 }, expect: [['Position tolerance at MMC', 'mm', 0.5, 0.0005]], source: FIRG + 'Floating fastener calculator", February 2026 (firgelliauto.com).' },
    { name: 'Fixed, 10.5 mm hole and 10 mm fastener', sys: 'mm', vals: { mode: 2, H: 10.5, F: 10 }, expect: [['Equal split, each part', 'mm', 0.25, 0.0005]], source: FIRG + 'Fixed fastener calculator", December 2026 (firgelliauto.com).' },
    { name: 'Fixed, M8 bolt in an 8.4 mm smallest hole', sys: 'mm', vals: { mode: 2, H: 8.4, F: 8 }, expect: [['Equal split, each part', 'mm', 0.2, 0.0005]], source: FIRG + 'Fixed fastener calculator", December 2026 (firgelliauto.com).' }],
  gdtbonus: [
    ...[[0.502, 0, 0.028], [0.505, 0.003, 0.031], [0.508, 0.006, 0.034]].map(([act, b, t]) => ({ name: 'Hole 0.502 to 0.508, position 0.028 at MMC, actual ' + act, sys: 'inch', vals: { int: 1, mc: 1, lo: 0.502, hi: 0.508, tol: 0.028, act }, expect: [['Bonus', 'in', b, 0.00005], ['Total', 'in', t, 0.00005]], source: OMNI_TP })),
    { name: 'The same hole at LMC, actual 0.502', sys: 'inch', vals: { int: 1, mc: 2, lo: 0.502, hi: 0.508, tol: 0.028, act: 0.502 }, expect: [['Bonus', 'in', 0.006, 0.00005], ['Total', 'in', 0.034, 0.00005]], source: OMNI_TP },
    { name: 'Hole from 8.40 mm, position 0.20 at MMC, actual 8.52', sys: 'mm', vals: { int: 1, mc: 1, lo: 8.4, hi: 8.6, tol: 0.2, act: 8.52 }, expect: [['Bonus', 'mm', 0.12, 0.0005], ['Total', 'mm', 0.32, 0.0005]], source: FIRG + 'Fixed fastener calculator", December 2026 (firgelliauto.com).' }],
  gdtconv: [{ name: 'Plus and minus 0.20 both ways', sys: 'inch', vals: { tx: 0.2 }, expect: [['Position diameter', 'in', 0.5657, 0.0001]], source: OMNI_TP, note: 'Omni prints the largest distance from the true position, 0.2828; the position diameter is twice that.' }],
};
Object.keys(PROOFS).forEach(id => { const t = TOOLS.find(x => x.id === id); if (t) t.proof = (t.proof || []).concat(PROOFS[id]); });
