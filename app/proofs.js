// BenchMate worked examples for the calculators (0.9.0): published numbers, run live on the page and on
// the Verification page. Each entry is { name, sys, vals, expect: [[label, unit, value, tolerance]], source, note }
// and is checked by proofRun in app.js. Only values a tool maker, standard, textbook or course prints go in
// here; the tolerance allows for the publisher's rounding. No formulas here.
const KHK_SRC = 'KHK (Kohara Gear Industry), Gear Technical Reference, "Calculation of gear dimensions", ';
// Nothing on the machine may cap a published example, so the examples for the advisors switch the limits off.
const NO_CAP = { nmax: 1e6, vfmax: 1e6, pmax: 1e6, tmax: 1e6 };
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
};
Object.keys(PROOFS).forEach(id => { const t = TOOLS.find(x => x.id === id); if (t) t.proof = (t.proof || []).concat(PROOFS[id]); });
