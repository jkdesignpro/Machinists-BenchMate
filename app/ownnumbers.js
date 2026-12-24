// SPDX-License-Identifier: AGPL-3.0-or-later
// "Your own numbers" under the milling, turning, drilling and reaming advisors: the cuts in the cut log and the
// maker data that fit the job in hand, and what the logged cuts make of the table's speed and feed.
// The correction itself is in the Rust core (core/src/learn.rs). Nothing is changed until a button is pressed.
const OWN = {
  advmill: { ops: ['Milling'], run: (...a) => advMillRun(...a), feed: 'fz', key: 'fzown', tab: r => r.chipTab },
  advturn: { ops: ['Turning', 'Boring'], run: (...a) => advTurnRun(...a), feed: 'fn', key: 'f' },
  advdrill: { ops: ['Drilling'], run: (...a) => advDrillRun(...a), feed: 'fn', key: 'f', tab: r => r.fSug },
  advream: { ops: ['Reaming'], run: (...a) => advReamRun(...a), feed: 'fn', key: 'f', tab: r => r.fSug },
};
// ---------- Is it the same material? ----------
const OWN_FAM = [['al', /alum|\balu\b|\b(2024|5083|6061|6063|6082|7050|7075)/], ['cu', /brass|bronze|copper|messing|kupfer|laiton|cuivre|ottone|\bc360/], ['pl', /plasti|acetal|acryl|nylon|delrin|peek|kunststoff/], ['ti', /titan|ti-?6/], ['ni', /inconel|nickel|hastelloy|waspaloy|monel/], ['mg', /magnes/], ['gr', /graphit/]];
const ownFam = t => (OWN_FAM.find(f => f[1].test(t)) || [''])[0];
const ownWords = t => (/\bhb\b/.test(t) ? [] : t.match(/[a-z]*\d+[a-z0-9]*|acetal|acrylic/g) || []).filter(x => /[a-z]/.test(x) || x.length > 2);
const ownIsoOf = new Map();
// 2 the same material (its name, or a grade the class names), 1 the same ISO 513 group, 0 another one.
function ownMat(name, m, iso) {
  const a = String(name || '').trim().toLowerCase(), b = m.name.toLowerCase();
  if (a && a === b) return 2;
  const fa = ownFam(a), fb = ownFam(b); if (fa && fb && fa !== fb) return 0;
  // A bare metal name: "brass" is the brass class. Heat treated steel is not the annealed class of the same grade.
  if (/^(alumini?um|alu|brass|bronze|titanium)$/.test(a) && b.startsWith(a.slice(0, 3))) return 2;
  const hard = /\bht\b|\bpht\b|prehard|pre-hard|heat.treat|\bhrc\b/;
  const wb = ownWords(b); if (a && hard.test(a) === /heat treated/.test(b) && ownWords(a).some(x => wb.some(y => x === y || (/^\d+$/.test(y) && x.startsWith(y) && /^\D/.test(x.slice(y.length)))))) return 2;
  if (!ownIsoOf.has(b)) ownIsoOf.set(b, mdIso(m.name));
  const g = iso || (a ? mdIso(a) : '');
  return g && g === ownIsoOf.get(b) ? 1 : 0;
}

// ---------- The cut log ----------
const ownTm = e => { if (e.tm) return +e.tm; const t = e.tool && ToolLib.all().find(x => x.name === e.tool), s = t ? String(t.material || '').toLowerCase() : ''; return /carbide/.test(s) ? 1 : /hss|high speed/.test(s) ? 2 : 0; };
// The logged cuts that fit, each with what it counts for and why not when it does not.
function ownCuts(o, v, W, sys, r, base) {
  const m = r.m, mach = (Profiles.active() || {}).name || '', k = sys === 'inch' ? IN_MM : 1, turn = o.ops[0] === 'Turning', tm = r.tm || 0, out = [];
  for (const e of clList()) {
    if (!o.ops.includes(e.op)) continue;
    const mt = ownMat(e.material, m); if (!mt) continue;
    const ek = e.sys === 'inch' ? IN_MM : 1, d = snum(e.d) * ek, z = snum(e.z), rpm = snum(e.rpm), fd = snum(e.feed) * ek;
    const vc = snum(e.speed) > 0 ? snum(e.speed) * (e.sys === 'inch' ? FT_M : 1) : rpm > 0 && d > 0 ? W.vc_from_rpm(rpm, d) : NaN;
    const rev = e.feedu === 'min' ? (rpm > 0 ? W.apply_factor(fd, 1 / rpm) : NaN) : e.feedu === 'tooth' ? (z > 0 ? W.apply_factor(fd, z) : NaN) : fd;
    const f = o.feed === 'fn' ? rev : e.feedu === 'tooth' ? fd : z > 0 ? W.apply_factor(rev, 1 / z) : NaN;
    if (!(vc > 0) && !(f > 0)) continue;
    const c = { e, vc, f, d, w: 0, rv: NaN, rf: NaN, why: '' }, et = ownTm(e), oil = /oil.*hand|by hand|brush/i.test(e.coolant || '') ? 0.6 : 1;
    if (mt < 2) c.why = 'same material group, another material';
    else if (tm && !et) c.why = 'tool material not logged';
    else if (tm && et !== tm) c.why = 'another tool material';
    else if (!base) c.why = '';
    else {
      const same = !!mach && e.machine === mach;
      let w = W.lrn_weight(turn ? 0 : v.d * k, turn ? 0 : d, same ? 1 : 0, e.result === 'ok' ? 1 : 0);
      if (!(w > 0)) c.why = d > 0 ? 'another size' : 'size not logged';
      // Milling: a slot and a light finishing cut do not take the same speed.
      const ae = snum(e.ae) * ek;
      if (w > 0 && o.key === 'fzown' && ae > 0 && r.ae > 0) { w *= W.lrn_weight(r.ae / r.dmm, ae / d, 1, 0); if (!(w > 0)) c.why = 'a much ' + (ae / d > r.ae / r.dmm ? 'wider' : 'narrower') + ' cut'; }
      if (w > 0) {
        c.w = w; c.same = same;
        // What the table says for that cut: its own diameter, teeth, width and coolant.
        const b = turn ? base : o.run({ ...base.v, d: d / k, z: z > 0 ? z : v.z }, W, sys);
        if (b && !b.none) {
          c.rv = vc / (b.vTab * oil);
          if (o.tab) { const thin = o.key === 'fzown' && ae > 0 ? W.rctf(ae, d) : 1; c.rf = f / (o.tab(b) * oil * thin); }
        }
      }
    }
    c.mt = mt; out.push(c);
  }
  return out.sort((a, b) => b.w - a.w || b.mt - a.mt || String(b.e.date).localeCompare(String(a.e.date)));
}

// ---------- Maker data ----------
function mdConv(r, sys) {
  if (r.sys === sys) return r;
  const inch = sys === 'inch', a = inch ? 1 / FT_M : FT_M, b = inch ? 1 / IN_MM : IN_MM, one = (x, k) => (x === null || x === undefined ? x : +(x * k).toPrecision(4)), v = (x, k) => (x ? x.map(y => one(y, k)) : x);
  return { ...r, sys, dlo: one(r.dlo, b), dhi: one(r.dhi, b), vc: v(r.vc, a), fz: v(r.fz, b), fn: v(r.fn, b), vf: v(r.vf, b) };
}
function ownMaker(o, v, r, sys, turn) {
  const k = sys === 'inch' ? IN_MM : 1, d = v.d * k;
  return mdAll().filter(x => o.ops.includes(x.op) && (x.vc || x.fz || x.fn)).map(x => {
    const mt = ownMat(x.mat, r.m, x.iso); if (!mt) return null;
    const q = x.sys === 'inch' ? IN_MM : 1, lo = x.dlo === null ? 0 : x.dlo * q, hi = x.dhi === null ? Infinity : x.dhi * q;
    if (!turn && (d < lo * 0.985 - 0.05 || d > hi * 1.015 + 0.05)) return null;
    return { x, mt };
  }).filter(Boolean).sort((a, b) => b.mt - a.mt);
}
// The number to start from: the maker's own, or the middle of the range. Nothing when only a limit is given.
const ownPick = (W, a) => (!a ? NaN : a[0] !== null ? a[0] : a[1] !== null && a[2] !== null ? W.range_pick(a[1], a[2], 0.5) : NaN);

// ---------- The panel ----------
function ownMount(res, id, v, sys) {
  const o = OWN[id], W = state.W; if (!o || !W) return;
  const r = o.run(v, W, sys); if (!r || !r.m) return;
  const inch = sys === 'inch', k = inch ? IN_MM : 1, turn = o.ops[0] === 'Turning', sp = x => fmt(inch ? x / FT_M : x, 0) + ' ' + spdU(sys), fd = x => fmt(x / k, inch ? 4 : 3) + ' ' + (o.feed === 'fz' ? lenU(sys) + ' per tooth' : feedRevU(sys));
  const bv = { ...v, vown: NaN, cool: 1, src: v.src === 9 ? 0 : v.src }; if (o.key !== 'f' || o.tab) bv[o.key] = NaN;
  let base = o.run(bv, W, sys); if (base && !base.none) base.v = bv; else base = null;
  const cuts = ownCuts(o, v, W, sys, r, base), makers = ownMaker(o, v, r, sys, turn);
  if (!cuts.length && !makers.length) return;
  let h = '<div class="h">Your own numbers</div>';
  const good = cuts.filter(c => c.w > 0 && c.e.result !== 'poor'), bad = cuts.filter(c => c.w > 0 && c.e.result === 'poor');
  const btn = []; let useV = NaN, useF = NaN;
  if (good.length) {
    const sum = key => { W.lrn_clear(); good.forEach(c => W.lrn_add(c[key], c.w)); return [W.lrn_get(0), W.lrn_get(1)]; };
    const [av, wv] = sum('rv'), [af, wf] = o.tab ? sum('rf') : [1, 0], cool = v.cool === 2 && o.key === 'f' ? 0.6 : 1;
    if (wv > 0) useV = W.apply_factor(base.vTab, av);
    if (wf > 0) useF = W.apply_factor(o.tab(base), af * cool);
    const n = good.length;
    h += '<p><b>From your cut log: ' + [useV > 0 ? sp(useV) : '', useF > 0 ? fd(useF) : ''].filter(Boolean).join(' and ') + '.</b> ' + (n === 1 ? 'One cut that worked fits' : n + ' cuts that worked fit') + ' this job. Averaged with the table, which counts as two cuts, ' +
      [useV > 0 ? 'the speed comes to ' + fmt(av, 2) + ' x the table\'s ' + sp(base.vTab) : '', useF > 0 ? 'the feed to ' + fmt(af, 2) + ' x its ' + fd(o.tab(base) * cool) : ''].filter(Boolean).join(' and ') + (v.cool === 2 ? ' (before the coolant factor on the speed)' : '') + '.</p>';
    btn.push('<button type="button" class="btn" data-own="log">Use these numbers</button>');
  }
  if (v.vown > 0 || v.fzown > 0) btn.push('<button type="button" class="btn sm" data-own="table">Back to the table</button>');
  // The cut as it stands now, against the ones that failed.
  const nowV = r.none ? NaN : r.vcA * (r.vcA > 0 ? 1 : NaN), nowF = r.none ? NaN : o.key === 'fzown' ? r.fz : r.f;
  bad.filter(c => W.lrn_near_failure(nowV, nowF, c.vc, c.f) > 0 || W.lrn_near_failure(useV, useF, c.vc, c.f) > 0).slice(0, 3).forEach(c => {
    h += '<p class="warn">Logged as not working on ' + sesc(c.e.date || 'an earlier job') + ': ' + [c.vc > 0 ? sp(c.vc) : '', c.f > 0 ? fd(c.f) : ''].filter(Boolean).join(' and ') + '. ' + (c.e.notes ? 'Your note: "' + sesc(String(c.e.notes).slice(0, 160)) + '". ' : '') + 'The numbers here are as fast or faster.</p>';
  });
  if (btn.length) h += '<p>' + btn.join(' ') + '</p>';
  if (cuts.length) h += '<details class="cysec" data-kept="1"' + (good.length ? '' : ' open') + '><summary><span class="cysh">Cut log: ' + cuts.length + (cuts.length === 1 ? ' entry' : ' entries') + ' on this kind of material</span></summary><div class="cysb"><div class="ownl">' +
    cuts.slice(0, 12).map(c => '<div><div class="mv">' + [c.vc > 0 ? sp(c.vc) + (c.w > 0 && c.rv > 0 ? ' <span class="ms">' + fmt(c.rv, 2) + ' x table</span>' : '') : '', c.f > 0 ? fd(c.f) + (c.w > 0 && c.rf > 0 ? ' <span class="ms">' + fmt(c.rf, 2) + ' x table</span>' : '') : ''].filter(Boolean).join('<br>') + '</div><div>' + sesc(c.e.material) + (c.d > 0 && !turn ? ', ' + fmt(c.d / k, inch ? 3 : 2) + ' ' + lenU(sys) : '') + '<div class="ms">' + sesc([c.e.tool, c.e.machine, c.e.date].filter(Boolean).join(', ')) + '</div></div><div>' + sesc((CL_RES.find(x => x[0] === c.e.result) || ['', ''])[1]) + '<div class="ms">' +
      (c.w > 0 ? c.e.result === 'poor' ? 'shown as a warning' : c.w >= 1 ? 'counts in full' : 'counts as ' + +c.w.toFixed(3) + ' of a cut' : 'not counted' + (c.why ? ': ' + c.why : '')) + '</div></div></div>').join('') + '</div>' + (cuts.length > 12 ? '<p class="ms">and ' + (cuts.length - 12) + ' more in the cut log</p>' : '') +
    '<p class="ms">In full: this material, tool material and machine, a diameter within a fifth' + (o.key === 'fzown' ? ' and about the same width of cut' : '') + '. Half for each of: another machine or none chosen, a size up to twice or down to half' + (o.key === 'fzown' ? ', a width up to twice or down to half' : '') + ', a result of "usable". The correction stays between 0.6 and 1.6.' + (turn ? ' Only the speed is corrected: the feed of a turning tool follows its nose radius.' : '') + '</p></div></details>';
  if (makers.length) h += '<details class="cysec" data-kept="1" open><summary><span class="cysh">Maker data: ' + makers.length + (makers.length === 1 ? ' record fits' : ' records fit') + '</span></summary><div class="cysb"><div class="ownl">' +
    makers.slice(0, 8).map(({ x, mt }, i) => { const c = mdConv(x, sys), a = ownPick(W, c.vc), b = ownPick(W, c[o.feed]); return '<div><div><b>' + sesc([x.maker, x.series].filter(Boolean).join(' ')) + '</b><div class="ms">' + sesc([x.part, x.doc + (x.page ? ' p. ' + x.page : '')].filter(Boolean).join(', ')) + '</div></div><div>' + sesc(x.mat || '') + (mt < 2 ? '<div class="ms">same group (' + sesc(x.iso || mdIso(x.mat)) + ')</div>' : '') + '<div>' + sesc(mdLine(c)) + '</div>' + (x.sys !== sys ? '<div class="ms">converted from ' + (x.sys === 'inch' ? 'inch' : 'metric') + '</div>' : '') + '</div><div>' + (a > 0 || b > 0 ? '<button type="button" class="btn sm" data-ownm="' + i + '">Use</button>' : '') + '</div></div>'; }).join('') +
    '</div>' + (makers.length > 8 ? '<p class="ms">and ' + (makers.length - 8) + ' more on the Tool maker data page</p>' : '') + '<p class="ms">These are for the maker\'s own tools. "Use" takes the maker\'s number, or the middle of a range.</p></div></details>';
  const box = document.createElement('div'); box.className = 'res mdbox own'; box.innerHTML = h; res.appendChild(box);
  const send = (a, b) => sendTo(id, { vown: a > 0 ? +a.toPrecision(4) : undefined, [o.key]: b > 0 ? +b.toPrecision(3) : undefined });
  const q = (s, f) => box.querySelectorAll(s).forEach(b => { b.onclick = () => f(b); });
  q('[data-own="log"]', () => send(useV > 0 ? (inch ? useV / FT_M : useV) : NaN, useF / k));
  q('[data-own="table"]', () => sendTo(id, { vown: '', [o.key]: '' }));
  q('[data-ownm]', b => { const c = mdConv(makers[+b.dataset.ownm].x, sys); send(ownPick(W, c.vc), ownPick(W, c[o.feed])); });
}
