//! Getting a picture of a page ready for text recognition (feature idea 17, scanned data sheets).
//!
//! Text recognition engines read lines of text well and ruled, coloured tables badly: the
//! rules run into the figures and the engine takes a row for a sentence. So the page is taken
//! apart here first, and the engine is given one table cell at a time:
//! 1. a local threshold (the pixel against the mean around it), so paper that is grey, tinted
//!    or unevenly lit does not matter; light text on a dark band is turned round;
//! 2. the tilt is found from how sharply the rows of text stand apart, and taken out;
//! 3. long thin straight runs, the rules of the table, are removed;
//! 4. what is left is joined into characters, and characters into pieces of text; a gap wider than about three
//!    quarters of a character height starts a new piece, which is what the gap between two columns is.
//!
//! The methods are the usual ones: Bradley and Roth's adaptive threshold with an integral
//! image, a projection profile for the tilt, run lengths for the rules, connected components.

/// A piece of text on the page, in pixels of the straightened picture.
#[derive(Clone, Debug, PartialEq)]
pub struct Piece { pub x0: usize, pub y0: usize, pub x1: usize, pub y1: usize,
    /// Decimal points seen in the picture, as the number of characters to the left of each, and how many
    /// characters there are: a check on what is read.
    pub dots: Vec<usize>, pub chars: usize,
    /// Gaps wide enough for a point where none was seen, counted the same way.
    pub wide: Vec<usize> }

pub struct Page {
    pub w: usize, pub h: usize,
    /// Cleaned grey picture: dark text on white, the rules gone.
    pub px: Vec<u8>,
    pub pieces: Vec<Piece>,
    /// Tilt that was taken out, degrees (positive: the page was turned clockwise).
    pub tilt: f64,
    /// Median height of a character, pixels.
    pub char_h: f64,
}

/// Sums over rectangles in constant time.
struct Integral { w: usize, s: Vec<u32> }
impl Integral {
    fn new(px: &[u8], w: usize, h: usize) -> Self {
        let mut s = vec![0u32; (w + 1) * (h + 1)];
        for y in 0..h { let mut row = 0u32; for x in 0..w { row = row.wrapping_add(u32::from(px[y * w + x])); s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1].wrapping_add(row); } }
        Integral { w: w + 1, s }
    }
    fn mean(&self, x0: usize, y0: usize, x1: usize, y1: usize) -> f64 {
        let t = self.s[y1 * self.w + x1].wrapping_sub(self.s[y0 * self.w + x1]).wrapping_sub(self.s[y1 * self.w + x0]).wrapping_add(self.s[y0 * self.w + x0]);
        f64::from(t) / ((x1 - x0) * (y1 - y0)) as f64
    }
}

/// Ink (true) by the local mean: good enough to find the tilt and the size of the text.
fn ink(px: &[u8], w: usize, h: usize) -> Vec<bool> {
    let it = Integral::new(px, w, h);
    let r = (w.max(h) / 60).clamp(8, 80);
    let mut b = vec![false; w * h];
    for y in 0..h { for x in 0..w {
        let (x0, x1, y0, y1) = (x.saturating_sub(r), (x + r + 1).min(w), y.saturating_sub(r), (y + r + 1).min(h));
        let m = it.mean(x0, y0, x1, y1); let g = f64::from(px[y * w + x]);
        // Contrast against the ground around it, dark on light or light on dark.
        let c = if m >= 115.0 { m - g } else { g - m };
        b[y * w + x] = c > 0.13 * m.max(255.0 - m);
    } }
    b
}

/// Largest (or smallest) value within `r` of each pixel, along rows and then columns.
fn extreme(px: &[u8], w: usize, h: usize, r: usize, big: bool) -> Vec<u8> {
    let pass = |src: &[u8], n: usize, m: usize, at: &dyn Fn(usize, usize) -> usize| -> Vec<u8> {
        let mut out = vec![0u8; src.len()]; let mut q: std::collections::VecDeque<usize> = Default::default();
        for i in 0..n { q.clear(); for j in 0..m + r {
            if j < m { let v = src[at(i, j)]; while q.back().is_some_and(|&k| { let u = src[at(i, k)]; if big { u <= v } else { u >= v } }) { q.pop_back(); } q.push_back(j); }
            if j >= r { let c = j - r; while q.front().is_some_and(|&k| k + r < c) { q.pop_front(); } if let Some(&k) = q.front() { out[at(i, c)] = src[at(i, k)]; } }
        } }
        out
    };
    let a = pass(px, h, w, &|i, j| i * w + j); pass(&a, w, h, &|i, j| j * w + i)
}

/// Ink again, now that the size of the text is known: a pixel against the ground a stroke's width away, so
/// the edge of a tinted box is not taken for ink. Strokes are thinner than `ch` x 0.7; solid areas drop out.
fn strokes(px: &[u8], w: usize, h: usize, ch: f64) -> (Vec<bool>, Vec<u8>, Vec<u8>, f64) {
    let r = ((0.36 * ch).round() as usize).max(2);
    let close = extreme(&extreme(px, w, h, r, true), w, h, r, false); let open = extreme(&extreme(px, w, h, r, false), w, h, r, true);
    let it = Integral::new(px, w, h); let m = ((1.6 * ch) as usize).max(6);
    // The ground is what covers most of the area: is it nearer the lightest or the darkest there is around?
    let (hi, lo) = (extreme(px, w, h, m, true), extreme(px, w, h, m, false));
    let mut d = vec![0u8; w * h];
    for y in 0..h { for x in 0..w { let k = y * w + x; let dark = 2.0 * it.mean(x.saturating_sub(m), y.saturating_sub(m), (x + m + 1).min(w), (y + m + 1).min(h)) < f64::from(hi[k]) + f64::from(lo[k]); d[k] = if dark { px[k].saturating_sub(open[k]) } else { close[k].saturating_sub(px[k]) }; } }
    // How dark full ink is on this page: the level only the darkest tenth of the inked pixels pass.
    let mut hist = [0usize; 256]; for &v in &d { hist[v as usize] += 1; }
    let tot: usize = hist[24..].iter().sum(); let mut acc = 0; let mut full = 60usize; for v in (24..256).rev() { acc += hist[v]; if acc * 10 >= tot { full = v; break; } }
    let t = (0.38 * full as f64).max(20.0);
    (d.iter().map(|&v| f64::from(v) > t).collect(), d.iter().map(|&v| (255.0 - (f64::from(v) - 0.12 * full as f64).max(0.0) * 255.0 / (0.88 * full as f64)).clamp(0.0, 255.0) as u8).collect(), d, full as f64)
}

/// Tilt in degrees: the angle at which the rows of ink stand apart most sharply.
fn tilt(b: &[bool], w: usize, h: usize) -> f64 {
    let step = (w * h / 400_000).max(1);
    let pts: Vec<(f64, f64)> = (0..w * h).filter(|&i| b[i]).step_by(step).map(|i| ((i % w) as f64, (i / w) as f64)).collect();
    if pts.len() < 200 { return 0.0; }
    let score = |deg: f64| -> f64 {
        let t = deg.to_radians().tan(); let off = w as f64 * t.abs();
        let mut hist = vec![0f64; h + 2 * off as usize + 3];
        for &(x, y) in &pts { let v = y - x * t + off; hist[v as usize] += 1.0; }
        hist.windows(2).map(|p| (p[1] - p[0]) * (p[1] - p[0])).sum()
    };
    let best = |from: f64, to: f64, st: f64| -> f64 { let n = ((to - from) / st).round() as i32; (0..=n).map(|i| from + f64::from(i) * st).map(|a| (a, score(a))).max_by(|p, q| p.1.total_cmp(&q.1)).map_or(0.0, |p| p.0) };
    let a = best(-6.0, 6.0, 0.25); let a = best(a - 0.25, a + 0.25, 0.05);
    // Only believe it when it is clearly better than leaving the page alone.
    if a.abs() < 0.1 || score(a) < 1.05 * score(0.0) { 0.0 } else { a }
}

/// Turn the picture back by `deg` about its middle (bilinear; new corners are white).
fn turn(px: &[u8], w: usize, h: usize, deg: f64) -> Vec<u8> {
    let (s, c) = deg.to_radians().sin_cos(); let (cx, cy) = (w as f64 / 2.0, h as f64 / 2.0);
    let mut out = vec![255u8; w * h];
    for y in 0..h { for x in 0..w {
        let (dx, dy) = (x as f64 - cx, y as f64 - cy);
        let (sx, sy) = (cx + dx * c - dy * s, cy + dx * s + dy * c);
        if sx < 0.0 || sy < 0.0 || sx >= (w - 1) as f64 || sy >= (h - 1) as f64 { continue; }
        let (ix, iy) = (sx as usize, sy as usize); let (fx, fy) = (sx - ix as f64, sy - iy as f64);
        let g = |a: usize, b: usize| f64::from(px[b * w + a]);
        out[y * w + x] = ((g(ix, iy) * (1.0 - fx) + g(ix + 1, iy) * fx) * (1.0 - fy) + (g(ix, iy + 1) * (1.0 - fx) + g(ix + 1, iy + 1) * fx) * fy).round() as u8;
    } }
    out
}

#[derive(Clone, Copy)]
struct Blob { x0: usize, y0: usize, x1: usize, y1: usize, n: usize }
impl Blob { fn w(&self) -> usize { self.x1 - self.x0 } fn h(&self) -> usize { self.y1 - self.y0 } }

/// Connected components (8 neighbours) with their label per pixel (0 = none).
fn blobs(b: &[bool], w: usize, h: usize) -> (Vec<Blob>, Vec<u32>) {
    let mut lab = vec![0u32; w * h]; let mut out = vec![]; let mut st = vec![];
    for i in 0..w * h {
        if !b[i] || lab[i] != 0 { continue; }
        let id = out.len() as u32 + 1; let mut r = Blob { x0: w, y0: h, x1: 0, y1: 0, n: 0 };
        lab[i] = id; st.push(i);
        while let Some(k) = st.pop() {
            let (x, y) = (k % w, k / w); r.n += 1; r.x0 = r.x0.min(x); r.y0 = r.y0.min(y); r.x1 = r.x1.max(x + 1); r.y1 = r.y1.max(y + 1);
            for ny in y.saturating_sub(1)..(y + 2).min(h) { for nx in x.saturating_sub(1)..(x + 2).min(w) { let q = ny * w + nx; if b[q] && lab[q] == 0 { lab[q] = id; st.push(q); } } }
        }
        out.push(r);
    }
    (out, lab)
}

fn median(mut v: Vec<usize>) -> f64 { if v.is_empty() { return 0.0; } v.sort_unstable(); v[v.len() / 2] as f64 }
/// Median height of the blobs that could be a figure or a letter.
fn char_height(bl: &[Blob]) -> f64 { median(bl.iter().filter(|r| r.h() >= 7 && r.h() <= 120 && r.w() * 10 >= r.h() && r.w() <= 2 * r.h() && r.n * 8 >= r.w() * r.h()).map(Blob::h).collect()) }

/// Take out long thin straight runs. `across`: horizontal ones, else vertical ones.
fn rules_out(b: &mut [bool], w: usize, h: usize, across: bool, min_len: usize, max_thick: usize, max_gap: usize) {
    let (n, m) = if across { (h, w) } else { (w, h) };
    let at = |i: usize, j: usize| if across { i * w + j } else { j * w + i };
    let mut kill = vec![];
    for i in 0..n { let mut j = 0; while j < m {
        if !b[at(i, j)] { j += 1; continue; }
        // A run, over small gaps (a broken scan of a line).
        let s = j; let mut e = j; let mut q = j;
        while q < m && q - e <= max_gap + 1 { if b[at(i, q)] { e = q; } q += 1; }
        if e + 1 - s >= min_len { for k in s..=e { if b[at(i, k)] {
            // How thick is the ink here, across the run? Letters standing on the line are left.
            let (mut a, mut z) = (i, i); while a > 0 && b[at(a - 1, k)] && i - a <= max_thick { a -= 1; } while z + 1 < n && b[at(z + 1, k)] && z - i <= max_thick { z += 1; }
            if z - a < max_thick { for u in a..=z { kill.push(at(u, k)); } }
        } } }
        j = e + 1;
    } }
    for k in kill { b[k] = false; }
}

/// The whole preparation. `px` is grey, 0 black to 255 white, row by row.
pub fn prepare(px: &[u8], w: usize, h: usize) -> Option<Page> {
    if w < 20 || h < 20 || px.len() < w * h || w * h > 60_000_000 { return None; }
    let first = ink(&px[..w * h], w, h);
    let a = tilt(&first, w, h);
    let turned = if a != 0.0 { Some(turn(&px[..w * h], w, h, a)) } else { None };
    let px = turned.as_deref().unwrap_or(&px[..w * h]);
    let ch = char_height(&blobs(&if a != 0.0 { ink(px, w, h) } else { first }, w, h).0);
    if ch < 5.0 { return Some(Page { w, h, px: vec![255; w * h], pieces: vec![], tilt: a, char_h: ch }); }
    let thick = ((0.3 * ch) as usize).max(3); let mg = (0.06 * ch) as usize;
    let (mut b, mut clean, dark, full) = strokes(px, w, h, ch);
    let mut lines = b.clone();
    rules_out(&mut lines, w, h, true, (4.5 * ch) as usize, thick, mg);
    let mut v = b.clone(); rules_out(&mut v, w, h, false, (2.2 * ch) as usize, thick, mg);
    for i in 0..w * h { if b[i] && !(lines[i] && v[i]) { b[i] = false; clean[i] = 255; } }
    let (bl, lab) = blobs(&b, w, h);
    let ch = { let c = char_height(&bl); if c >= 5.0 { c } else { ch } };
    // Specks, frames, drawings and what is left of a rule are not text. A decimal point is.
    let text = |r: &Blob| { let (bw, bh) = (r.w() as f64, r.h() as f64);  bh <= 2.6 * ch && bw <= 6.0 * ch && !(bw < 0.12 * ch && bh > 1.6 * ch) && !(bw > 1.5 * ch && bh < 0.25 * ch) };
    let ok: Vec<bool> = bl.iter().map(text).collect();
    // Characters into pieces: same line, and a gap of less than about a character height.
    let mut ids: Vec<usize> = (0..bl.len()).filter(|&i| ok[i]).collect(); ids.sort_by_key(|&i| (bl[i].x0, bl[i].y0));
    let c: Vec<Blob> = ids.iter().map(|&i| bl[i]).collect();
    let mut up: Vec<usize> = (0..c.len()).collect();
    fn root(up: &mut [usize], mut i: usize) -> usize { while up[i] != i { up[i] = up[up[i]]; i = up[i]; } i }
    let gap = 0.75 * ch; let small = |r: &Blob| r.h() as f64 <= 0.45 * ch;
    for i in 0..c.len() { for j in i + 1..c.len() {
        if c[j].x0 as f64 > c[i].x0 as f64 + 6.5 * ch + gap { break; }
        if c[j].x0 as f64 - c[i].x1 as f64 > gap { continue; }
        // Characters of one line: their heights overlap.
        let same = |p: &Blob, q: &Blob| (p.y1.min(q.y1) as f64 - p.y0.max(q.y0) as f64) >= 0.5 * p.h().min(q.h()) as f64;
        if !small(&c[i]) && !small(&c[j]) && same(&c[i], &c[j]) { let (x, y) = (root(&mut up, i), root(&mut up, j)); if x != y { up[y.max(x)] = x.min(y); } }
    } }
    // Points, dashes and the like go to the nearest character on each side, and join the two when those are on one line.
    let tall: Vec<usize> = (0..c.len()).filter(|&i| !small(&c[i])).collect(); let mut join = vec![];
    for i in 0..c.len() { if small(&c[i]) {
        let (mut l, mut r): (Option<(f64, usize)>, Option<(f64, usize)>) = (None, None);
        for &j in &tall {
            if c[j].x0 as f64 > c[i].x1 as f64 + gap { break; }
            if (c[i].y0 as f64) < c[j].y0 as f64 - 0.45 * ch || c[i].y1 as f64 > c[j].y1 as f64 + 0.35 * ch { continue; }
            let right = c[j].x0 + c[j].x1 >= c[i].x0 + c[i].x1; let d = if right { c[j].x0 as f64 - c[i].x1 as f64 } else { c[i].x0 as f64 - c[j].x1 as f64 };
            let side = if right { &mut r } else { &mut l }; if d <= gap && side.is_none_or(|q| d < q.0) { *side = Some((d, j)); }
        }
        match (l, r) {
            (Some(p), Some(q)) => { let (u, v) = (&c[p.1], &c[q.1]); if (u.y1.min(v.y1) as f64 - u.y0.max(v.y0) as f64) >= 0.5 * u.h().min(v.h()) as f64 { join.push((i, p.1)); join.push((i, q.1)); } else { join.push((i, if p.0 <= q.0 { p.1 } else { q.1 })); } }
            (Some(p), None) | (None, Some(p)) => join.push((i, p.1)),
            _ => {}
        }
    } }
    for (i, j) in join { let (x, y) = (root(&mut up, i), root(&mut up, j)); if x != y { up[y.max(x)] = x.min(y); } }
    let mut g: std::collections::BTreeMap<usize, (Piece, f64)> = Default::default();
    for (i, r) in c.iter().enumerate() { let k = root(&mut up, i); let e = g.entry(k).or_insert((Piece { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, dots: vec![], chars: 0, wide: vec![] }, 0.0)); e.0.x0 = e.0.x0.min(r.x0); e.0.y0 = e.0.y0.min(r.y0); e.0.x1 = e.0.x1.max(r.x1); e.0.y1 = e.0.y1.max(r.y1); e.1 = f64::max(e.1, r.h() as f64); }
    g.retain(|_, x| x.1 > 0.45 * ch);
    // Only the pixels of those pieces stay, with the grey edge around them. A speck on its own goes; a speck beside
    // a figure stays, because on a coarse scan that is what a decimal point is.
    let mut used = vec![false; bl.len() + 1]; for i in 0..c.len() { if g.contains_key(&root(&mut up, i)) { used[ids[i] + 1] = true; } }
    let mut keep = vec![false; w * h];
    for y in 0..h { for x in 0..w { if used[lab[y * w + x] as usize] { for ny in y.saturating_sub(1)..(y + 2).min(h) { for nx in x.saturating_sub(1)..(x + 2).min(w) { keep[ny * w + nx] = true; } } } } }
    for i in 0..w * h { if !keep[i] { clean[i] = 255; } }
    // A decimal point is the easiest thing on the page to lose and the worst: count them, and make faint ones plain.
    let side = 0.17 * ch; let at: Vec<usize> = (0..c.len()).map(|i| root(&mut up, i)).collect();
    for &j in &tall { if let Some(p) = g.get_mut(&at[j]) { p.0.chars += 1; } }
    // Characters of each piece from left to right; a point is looked for in every gap between two that stand side by side.
    let mut lines: std::collections::BTreeMap<usize, Vec<Blob>> = Default::default();
    for &j in &tall { lines.entry(at[j]).or_default().push(c[j]); }
    // The usual space between characters: a point needs room, so a wide gap without a point is a doubt.
    let mut gaps: Vec<f64> = lines.values().flat_map(|v| v.windows(2).map(|q| q[1].x0 as f64 - q[0].x1 as f64)).filter(|&g| g < 0.5 * ch).collect();
    gaps.sort_by(f64::total_cmp); let usual = gaps.get(gaps.len() / 2).copied().unwrap_or(0.15 * ch).max(0.0);
    for (k, v) in lines { let Some(p) = g.get_mut(&k) else { continue }; for (n, q) in v.windows(2).enumerate() {
        let (l, r) = (q[0], q[1]); if r.x0 <= l.x1 + 1 || (r.x0 - l.x1) as f64 > 0.75 * ch || l.y1.abs_diff(r.y1) as f64 > 0.25 * ch || (l.h().min(r.h()) as f64) < 0.7 * ch { continue; }
        let base = l.y1.min(r.y1); let (x0, x1) = (l.x1, r.x0);
        // The darkest run of ink at the foot of the gap, against what there is higher up in it.
        let low = (base as f64 - 0.26 * ch) as usize..(base + (0.1 * ch) as usize + 1).min(h); let mid = (base as f64 - 0.78 * ch).max(0.0) as usize..(base as f64 - 0.4 * ch) as usize;
        // Leave out the soft edge of the characters themselves.
        let soft = usize::from(x1 - x0 >= 4); let cols = x0 + soft..x1 - soft;
        let col = |x: usize, rows: std::ops::Range<usize>| rows.map(|y| f64::from(dark[y * w + x])).fold(0.0, f64::max);
        let Some((cx, foot)) = cols.clone().map(|x| (x, col(x, low.clone()))).max_by(|a, b| a.1.total_cmp(&b.1)) else { continue };
        let above = col(cx, mid);
        let wide = (x1 - x0) as f64 >= usual + 0.2 * ch;
        let dip = |r: std::ops::Range<usize>| r.map(|x| col(x, low.clone())).fold(f64::MAX, f64::min) < 0.6 * foot;
        let stands = foot >= 0.4 * full && dip(x0..cx) && dip(cx + 1..x1);
        if foot < 0.24 * full || foot < 2.0 * above || !(wide || stands) { if (x1 - x0) as f64 >= usual + 0.27 * ch { p.0.wide.push(n + 1); } continue; }
        let half = (0.5 * side).max(1.0); let cx = cx as f64 + 0.5;
        p.0.dots.push(n + 1);
        for y in (base as f64 - 2.0 * half).round().max(0.0) as usize..base.min(h) { for x in ((cx - half).round() as usize).max(x0)..((cx + half).round() as usize).min(x1) { clean[y * w + x] = 0; } }
    } }
    let mut pieces: Vec<Piece> = g.into_values().map(|x| x.0).collect();
    pieces.sort_by_key(|p| (p.y0, p.x0));
    Some(Page { w, h, px: clean, pieces, tilt: a, char_h: ch })
}

/// What is wrong with a piece as read, for the person checking it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Doubt { No, Unsure, Point, Odd }

/// Tidy what the engine read in one piece and say whether to trust it. `sure` is the engine's own
/// confidence, 0 to 100; `dots` and `chars` are what the picture showed.
/// A point the engine left out is put back when the picture shows where it belongs.
pub fn check(read: &str, sure: f64, dots: &[usize], chars: usize, wide: &[usize]) -> (String, Doubt) {
    let mut t: String = read.trim().chars().map(|c| match c { '\u{2010}'..='\u{2015}' | '\u{2500}' | '\u{2212}' => '-', '\u{2018}' | '\u{2019}' | '`' => '\'', '\u{201c}' | '\u{201d}' => '"', '\t' | '\n' | '\r' => ' ', c => c }).collect();
    while t.contains("--") { t = t.replace("--", "-"); }
    if !t.chars().any(|c| c.is_ascii_digit()) { return (t.clone(), if sure < 60.0 && !t.is_empty() { Doubt::Unsure } else { Doubt::No }); }
    // Marks the engine makes up in front of a figure.
    let lead = t.find(|c: char| c.is_alphanumeric() || "(.<>+-\u{b1}\u{f8}\u{d8}\u{3c6}\u{3d5}#$".contains(c)).unwrap_or(0); t = t[lead..].trim_end_matches(['\'', '"', '\u{b0}', '|', '_']).trim().to_string();
    while let Some(k) = t.rfind(' ') { if t[k + 1..].chars().all(|c| "-;:.,'|_".contains(c)) { t.truncate(k); t = t.trim_end().to_string(); } else { break; } }
    let points = |t: &str| t.matches('.').count() + t.matches(',').count();
    let full = |c: char| !c.is_whitespace() && !".,-'\"~:".contains(c);
    let mut doubt = Doubt::No;
    if points(&t) < dots.len() {
        doubt = Doubt::Point;
        if t.chars().filter(|&c| full(c)).count() == chars {
            let had: Vec<usize> = { let mut n = 0; t.chars().filter_map(|c| { if full(c) { n += 1; None } else if c == '.' || c == ',' { Some(n) } else { None } }).collect() };
            let mut out = String::new(); let mut n = 0;
            for c in t.chars() { if full(c) { if n > 0 && dots.contains(&n) && !had.contains(&n) { while out.ends_with(' ') { out.pop(); } out.push('.'); } n += 1; } out.push(c); }
            if points(&out) == dots.len() { t = out; doubt = Doubt::No; }
        }
    } else if points(&t) > dots.len() && t.chars().filter(|&c| full(c)).count() <= 14 { doubt = Doubt::Point; }
    // A gap wide enough for a point between two digits that were read as neighbours.
    if doubt == Doubt::No && !wide.is_empty() {
        let v: Vec<char> = t.chars().collect(); let full_n = v.iter().filter(|&&c| full(c)).count(); let mut n = 0;
        for (i, &c) in v.iter().enumerate() { if full(c) { n += 1; }
            if full_n != chars { if v.iter().all(|c| c.is_ascii_digit()) { doubt = Doubt::Point; } break; }
            if c.is_ascii_digit() && wide.contains(&n) && v.get(i + 1).is_some_and(|c| c.is_ascii_digit()) { doubt = Doubt::Point; } }
    }
    // Numbers no table prints: 04, 0.10.3, 1O5.
    let b: Vec<char> = t.chars().collect(); let mut i = 0;
    while i < b.len() {
        if !(b[i].is_ascii_digit() || b[i] == '.') { i += 1; continue; }
        let s = i; while i < b.len() && (b[i].is_ascii_digit() || b[i] == '.' || b[i] == ',') { i += 1; }
        let n: String = b[s..i].iter().collect(); let n = n.trim_end_matches(['.', ',']);
        if n.matches('.').count() > 1 || (n.len() > 1 && n.starts_with('0') && n.as_bytes()[1].is_ascii_digit()) { doubt = Doubt::Point; }
        if doubt == Doubt::No && i < b.len() && "OolISB".contains(b[i]) && b.get(i + 1).is_none_or(|c| c.is_ascii_digit() || c.is_whitespace()) { doubt = Doubt::Unsure; }
    }
    if doubt == Doubt::No && !range_holds(&t) { doubt = Doubt::Odd; }
    if t.matches('(').count() != t.matches(')').count() && doubt == Doubt::No { doubt = Doubt::Unsure; }
    if doubt == Doubt::No && sure < 60.0 { doubt = Doubt::Unsure; }
    (t, doubt)
}

/// Characters lower than this many pixels cannot be trusted: on test copies figures were then read wrongly
/// with nothing to show it.
pub const SMALL: f64 = 12.0;

/// The same piece read twice, at two sizes: the text to use and whether to trust it.
/// Each reading is the text and doubt from `check` and the engine's confidence.
pub fn settle(a: (&str, Doubt, f64), b: (&str, Doubt, f64), char_h: f64) -> (String, Doubt) {
    let bare = |t: &str| t.chars().filter(|c| !c.is_whitespace()).collect::<String>();
    let hard = |d: Doubt| matches!(d, Doubt::Point | Doubt::Odd);
    let same = bare(a.0) == bare(b.0);
    // The reading that nothing speaks against, then the surer one.
    let first = (hard(a.1), -a.2) <= (hard(b.1), -b.2);
    let (t, d) = if first { (a.0, a.1) } else { (b.0, b.1) };
    let digits = t.chars().any(|c| c.is_ascii_digit()) || a.0.chars().any(|c| c.is_ascii_digit());
    let doubt = if hard(d) { d } else if !same && digits || digits && char_h < SMALL { Doubt::Unsure }
        else if same && a.2.max(b.2) >= 45.0 { Doubt::No } else { d };
    (t.to_string(), doubt)
}

/// "90 (40-140)": the figure in front lies inside its range, and the range runs upwards. True for anything else.
fn range_holds(t: &str) -> bool {
    let v: Vec<f64> = t.split(|c: char| !(c.is_ascii_digit() || c == '.')).filter(|s| !s.is_empty()).filter_map(|s| s.parse().ok()).collect();
    if v.len() != 3 || !t.contains('(') || !t.ends_with(')') || !t.starts_with(|c: char| c.is_ascii_digit()) || t.chars().any(char::is_alphabetic) || !t.contains('-') { return true; }
    v[1] <= v[0] && v[0] <= v[2]
}

/// Values out of step with their neighbours in a row or a column: more than four times
/// the one before and the one after, or less than a quarter of both. NaN is skipped.
pub fn out_of_step(v: &[f64]) -> Vec<bool> {
    let k: Vec<usize> = (0..v.len()).filter(|&i| v[i] > 0.0 && v[i].is_finite()).collect();
    let mut out = vec![false; v.len()];
    if k.len() < 3 { return out; }
    let far = |a: f64, b: f64| if a > 4.0 * b { 1 } else if b > 4.0 * a { -1 } else { 0 };
    for p in 0..k.len() {
        let near: Vec<usize> = if p == 0 { vec![1, 2] } else if p + 1 == k.len() { vec![p - 1, p - 2] } else { vec![p - 1, p + 1] };
        let (a, b) = (far(v[k[p]], v[k[near[0]]]), far(v[k[p]], v[k[near[1]]]));
        out[k[p]] = a != 0 && a == b;
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    // A 5 by 7 figure face, enough to draw made-up tables with.
    const FACE: [(char, [u8; 7]); 12] = [
        ('0', [14, 17, 17, 17, 17, 17, 14]), ('1', [4, 12, 4, 4, 4, 4, 14]), ('2', [14, 17, 1, 2, 4, 8, 31]), ('3', [31, 2, 4, 2, 1, 17, 14]),
        ('4', [2, 6, 10, 18, 31, 2, 2]), ('5', [31, 16, 30, 1, 1, 17, 14]), ('6', [6, 8, 16, 30, 17, 17, 14]), ('7', [31, 1, 2, 4, 8, 8, 8]),
        ('8', [14, 17, 17, 14, 17, 17, 14]), ('9', [14, 17, 17, 15, 1, 2, 12]), ('H', [17, 17, 17, 31, 17, 17, 17]), ('E', [31, 16, 16, 30, 16, 16, 31])];

    struct Pic { px: Vec<u8>, w: usize, h: usize }
    impl Pic {
        fn new(w: usize, h: usize, v: u8) -> Pic { Pic { px: vec![v; w * h], w, h } }
        fn fill(&mut self, x0: usize, y0: usize, x1: usize, y1: usize, v: u8) { for y in y0..y1.min(self.h) { for x in x0..x1.min(self.w) { self.px[y * self.w + x] = v; } } }
        /// Text with its top left at x, y; k pixels for each square of the face.
        fn text(&mut self, t: &str, x: usize, y: usize, k: usize, v: u8) -> usize {
            let mut x = x;
            for c in t.chars() {
                if c == '.' { self.fill(x, y + 6 * k, x + k, y + 7 * k, v); x += 2 * k; continue; }
                let g = FACE.iter().find(|f| f.0 == c).unwrap().1;
                for (r, bits) in g.iter().enumerate() { for b in 0..5 { if bits >> (4 - b) & 1 == 1 { self.fill(x + b * k, y + r * k, x + (b + 1) * k, y + (r + 1) * k, v); } } }
                x += 6 * k;
            }
            x
        }
        fn turned(&self, deg: f64) -> Pic {
            let (s, c) = deg.to_radians().sin_cos(); let (cx, cy) = (self.w as f64 / 2.0, self.h as f64 / 2.0);
            let mut o = Pic::new(self.w, self.h, 255);
            for y in 0..self.h { for x in 0..self.w { let (dx, dy) = (x as f64 - cx, y as f64 - cy); let (a, b) = (cx + dx * c - dy * s, cy + dx * s + dy * c);
                if a >= 0.0 && b >= 0.0 && (a as usize) < self.w && (b as usize) < self.h { o.px[y * self.w + x] = self.px[b as usize * self.w + a as usize]; } } }
            o
        }
    }
    const ROWS: [[&str; 4]; 6] = [["3.3", "120", "0.15", "45"], ["4.2", "110", "0.2", "50"], ["5", "95", "0.22", "52"], ["6.8", "80", "0.25", "60"], ["8.5", "72", "0.28", "64"], ["10.2", "65", "0.3", "70"]];
    fn table(paper: u8, ink: u8, rules: bool) -> Pic {
        let mut p = Pic::new(900, 620, paper);
        for (r, row) in ROWS.iter().enumerate() { for (c, t) in row.iter().enumerate() { p.text(t, 90 + 190 * c, 70 + 84 * r, 3, ink); } }
        if rules { for r in 0..=6 { p.fill(50, 38 + 84 * r, 830, 40 + 84 * r, ink); } for c in 0..=4 { p.fill(50 + 190 * c, 38, 52 + 190 * c, 544, ink); } }
        p
    }
    fn dots(p: &Page) -> usize { p.pieces.iter().map(|b| b.dots.len()).sum() }

    #[test] fn a_ruled_table_gives_one_piece_for_each_cell() {
        for (paper, ink) in [(255, 0), (200, 40), (30, 240)] { for rules in [false, true] {
            let t = table(paper, ink, rules); let p = prepare(&t.px, t.w, t.h).unwrap();
            assert_eq!(p.pieces.len(), 24, "paper {paper} rules {rules}");
            assert!((p.char_h - 21.0).abs() <= 2.0, "{}", p.char_h);
            assert!(p.tilt.abs() < 0.3, "{}", p.tilt);
            let want: usize = ROWS.iter().flatten().filter(|t| t.contains('.')).count(); assert_eq!(dots(&p), want, "paper {paper} rules {rules}");
        } }
    }
    #[test] fn points_are_placed_between_the_right_figures() {
        let t = table(255, 0, true); let p = prepare(&t.px, t.w, t.h).unwrap();
        let mut v: Vec<&Piece> = p.pieces.iter().collect(); v.sort_by_key(|b| ((b.y0 + 20) / 84, b.x0));
        for (b, t) in v.iter().zip(ROWS.iter().flatten()) {
            assert_eq!(b.chars, t.chars().filter(|c| *c != '.').count(), "{t}");
            assert_eq!(b.dots, t.find('.').into_iter().collect::<Vec<_>>(), "{t}");
        }
    }
    #[test] fn a_tilted_page_is_set_straight() {
        for deg in [-4.0, -1.5, 2.0, 3.5] {
            let t = table(255, 0, true).turned(deg); let p = prepare(&t.px, t.w, t.h).unwrap();
            assert!((p.tilt.abs() - f64::abs(deg)).abs() < 0.35, "{deg} {}", p.tilt);
            assert_eq!(p.pieces.len(), 24, "{deg}");
        }
    }
    #[test] fn odd_pictures_do_not_fail() {
        for (w, h) in [(0, 0), (1, 1), (5, 900), (900, 5), (40, 40)] { let _ = prepare(&vec![128; w * h], w, h); }
        assert!(prepare(&[0; 10], 100, 100).is_none());
        let mut s = 7u32; for (w, h) in [(200, 160), (333, 90)] { let px: Vec<u8> = (0..w * h).map(|_| { s = s.wrapping_mul(1664525).wrapping_add(1013904223); (s >> 24) as u8 }).collect(); let _ = prepare(&px, w, h); }
        for v in [0, 255] { let p = prepare(&vec![v; 300 * 300], 300, 300); assert!(p.is_none_or(|p| p.pieces.is_empty())); }
    }
    #[test] fn a_lost_point_is_put_back_or_marked() {
        assert_eq!(check("33", 95.0, &[1], 2, &[]), ("3.3".into(), Doubt::No));
        assert_eq!(check("0.15 (0.05-025)", 90.0, &[1, 5, 8], 11, &[]).0, "0.15 (0.05-0.25)");
        // The picture shows a point, but the figures do not count up: marked, not guessed.
        assert_eq!(check("33", 95.0, &[1], 3, &[]), ("33".into(), Doubt::Point));
        // A wide gap and no point seen.
        assert_eq!(check("42", 95.0, &[], 2, &[1]).1, Doubt::Point);
        assert_eq!(check("4 2", 95.0, &[], 2, &[1]).1, Doubt::No);
        // A point the picture does not show.
        assert_eq!(check("4.2", 95.0, &[], 2, &[]).1, Doubt::Point);
    }
    #[test] fn odd_numbers_are_marked() {
        for t in ["04", "0.10.3", "0503"] { assert_eq!(check(t, 95.0, &[], 0, &[]).1, Doubt::Point, "{t}"); }
        assert_eq!(check("90 (40140)", 95.0, &[], 7, &[]).1, Doubt::No); // left to the second reading
        assert_eq!(check("40 (20-10)", 95.0, &[], 6, &[]).1, Doubt::Odd);
        assert_eq!(check("40 (20-60)", 95.0, &[], 6, &[]), ("40 (20-60)".into(), Doubt::No));
        assert_eq!(check("0", 95.0, &[], 1, &[]).1, Doubt::No);
        assert_eq!(check("\u{a9} 120\u{2014}\u{2014}170 -", 95.0, &[], 6, &[]).0, "120-170");
        assert_eq!(check("Stainless", 90.0, &[], 9, &[]), ("Stainless".into(), Doubt::No));
        assert_eq!(check("", 0.0, &[], 0, &[]), (String::new(), Doubt::No));
    }
    #[test] fn two_readings_must_agree() {
        let no = Doubt::No;
        assert_eq!(settle(("5.183", no, 74.0), ("5.153", no, 70.0), 14.0).1, Doubt::Unsure);
        assert_eq!(settle(("120", Doubt::Unsure, 50.0), ("120", Doubt::Unsure, 48.0), 14.0), ("120".into(), no));
        assert_eq!(settle(("120", no, 95.0), ("120", no, 95.0), 9.0).1, Doubt::Unsure);
        assert_eq!(settle(("42", Doubt::Point, 95.0), ("4.2", no, 80.0), 14.0), ("4.2".into(), Doubt::Unsure));
        assert_eq!(settle(("Steel", no, 95.0), ("Steel", no, 95.0), 9.0).1, no);
    }
    #[test] fn a_figure_out_of_step_shows() {
        assert_eq!(out_of_step(&[2.5, 3.3, 42.0, 5.0, 6.8]), [false, false, true, false, false]);
        assert_eq!(out_of_step(&[25.0, 3.3, 4.2]), [true, false, false]);
        assert_eq!(out_of_step(&[1.0, 2.0, 3.0, 4.0]), [false; 4]);
        assert_eq!(out_of_step(&[f64::NAN, 1.0, 100.0]), [false; 3]);
    }
}
