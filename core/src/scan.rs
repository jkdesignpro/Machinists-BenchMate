//! Getting a picture of a page ready for text recognition (feature idea 17, scanned data sheets).
//!
//! Text recognition engines read lines of text well and ruled, coloured tables badly: the
//! rules run into the figures and the engine takes a row for a sentence. So the page is taken
//! apart here first, and the engine is given one table cell at a time:
//! 1. a local threshold (the pixel against the mean around it), so paper that is grey, tinted
//!    or unevenly lit does not matter; light text on a dark band is turned round;
//! 2. the tilt is found from how sharply the rows of text stand apart, and taken out; on a photo taken at an
//!    angle the slope is found near the top and the bottom, and the lean of the rules near the left and right;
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
    pub wide: Vec<usize>,
    /// Text standing on its side, reading upwards.
    pub side: bool,
    /// Left and right of each character.
    pub cx: Vec<(usize, usize)> }

pub struct Page {
    pub w: usize, pub h: usize,
    /// Cleaned grey picture: dark text on white, the rules gone.
    pub px: Vec<u8>,
    /// The picture as it was, only set straight: for showing beside what was read.
    pub flat: Vec<u8>,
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
    // Whole columns of pixels are left out on a large picture: single pixels left out make a pattern of their own.
    let step = (b.iter().filter(|&&v| v).count() / 300_000).max(1);
    let pts: Vec<(f64, f64)> = (0..w * h).filter(|&i| b[i] && i % w % step == 0).map(|i| ((i % w) as f64, (i / w) as f64)).collect();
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

/// A page photographed at an angle: rows and columns each run together towards one side. The slope of the rows is
/// taken near the top and near the bottom, the lean of the upright rules near the left and near the right, and
/// both change evenly between. Returns (slope of the rows, its change down the page, lean of the columns, its
/// change across the page), or None when the page is flat, which `turn` handles better.
fn keystone(b: &[bool], w: usize, h: usize, deg: f64, ch: f64) -> Option<[f64; 4]> {
    let (cx, cy) = (w as f64 / 2.0, h as f64 / 2.0);
    let step = (b.iter().filter(|&&v| v).count() / 200_000).max(1);
    let pts: Vec<(f64, f64)> = (0..w * h).filter(|&i| b[i] && i % w % step == 0).map(|i| ((i % w) as f64 - cx, (i / w) as f64 - cy)).collect();
    // Ink in long upright runs: the rules between columns.
    let mut up = vec![]; let need = (1.3 * ch) as usize;
    for x in 0..w { let mut y = 0; while y < h { if !b[y * w + x] { y += 1; continue; } let s = y; while y < h && b[y * w + x] { y += 1; } if y - s >= need { for k in s..y { up.push((k as f64 - cy, x as f64 - cx)); } } } }
    if up.len() > 200_000 { let k = (up.len() / 200_000 + 1) as f64; up.retain(|p| (p.0 + cy).round() % k == 0.0); }
    // How sharply the ink falls into lines, for points (along, across) with slope t + u * across.
    let sharp = |p: &[(f64, f64)], size: f64, t: f64, u: f64| -> f64 { let mut hist = vec![0f64; 2 * size as usize + 3]; for &(a, c) in p { let v = (c - a * t) / (1.0 + a * u) + size; if v >= 0.0 && (v as usize) < hist.len() { hist[v as usize] += 1.0; } } hist.windows(2).map(|q| (q[1] - q[0]) * (q[1] - q[0])).sum() };
    let slopes = |p: &[(f64, f64)], size: f64, from: f64| -> Option<(f64, f64, f64)> {
        if p.len() < 400 { return None; }
        let mut c: Vec<f64> = p.iter().map(|q| q.1).collect(); c.sort_by(f64::total_cmp); let q = |f: f64| c[(f * (c.len() - 1) as f64) as usize];
        // The middle of the ink in the first and the last third, and its best slope there.
        let part = |lo: f64, hi: f64| -> (f64, f64) {
            let (lo, hi) = (q(lo), q(hi)); let v: Vec<(f64, f64)> = p.iter().copied().filter(|x| x.1 >= lo && x.1 <= hi).collect();
            let at = |d: f64| sharp(&v, size, (from + d).to_radians().tan(), 0.0);
            let best = |a: f64, st: f64, n: i32| (-n..=n).map(|i| a + st * f64::from(i)).map(|d| (d, at(d))).max_by(|x, y| x.1.total_cmp(&y.1)).map_or(a, |x| x.0);
            let d = best(best(0.0, 0.25, 24), 0.05, 5); ((lo + hi) / 2.0, (from + d).to_radians().tan())
        };
        let (a, z) = (part(0.0, 0.33), part(0.67, 1.0)); if z.0 - a.0 < 0.15 * size { return None; }
        let u = (z.1 - a.1) / (z.0 - a.0); let t = a.1 - u * a.0;
        // A little finer, both together.
        let mut best = (sharp(p, size, t, u), t, u);
        for _ in 0..2 { let (t0, u0) = (best.1, best.2); for i in -3..=3 { for k in -3..=3 { let (t, u) = (t0 + f64::from(i) * 0.0008, u0 + f64::from(k) * 0.0006 / size); let v = sharp(p, size, t, u); if v > best.0 { best = (v, t, u); } } } }
        Some((best.1, best.2, best.0 / sharp(p, size, from.to_radians().tan(), 0.0).max(1.0)))
    };
    let rows = pts; let r = slopes(&rows, h as f64, deg); let c = slopes(&up, w as f64, -deg);
    let good = |s: &Option<(f64, f64, f64)>| s.filter(|v| v.2 >= 1.15 && v.0.abs() < 0.2);
    let (r, c) = (good(&r), good(&c)); if r.is_none() && c.is_none() { return None; }
    let t = deg.to_radians().tan(); let (r, c) = (r.unwrap_or((t, 0.0, 1.0)), c.unwrap_or((-t, 0.0, 1.0)));
    Some([r.0, r.1, c.0, c.1])
}
/// Lay the rows level and the columns upright.
fn flatten(px: &[u8], w: usize, h: usize, k: [f64; 4]) -> Vec<u8> {
    let (cx, cy) = (w as f64 / 2.0, h as f64 / 2.0); let mut out = vec![255u8; w * h];
    for y in 0..h { let v = y as f64 - cy; let t = k[0] + k[1] * v; for x in 0..w {
        // Where the row and the column through this point cross on the photo.
        let u = x as f64 - cx; let r = k[2] + k[3] * u; let sx = (u + v * r) / (1.0 - t * r); let sy = v + sx * t; let (sx, sy) = (sx + cx, sy + cy);
        if sx < 0.0 || sy < 0.0 || sx >= (w - 1) as f64 || sy >= (h - 1) as f64 { continue; }
        let (ix, iy) = (sx as usize, sy as usize); let (fx, fy) = (sx - ix as f64, sy - iy as f64); let g = |a: usize, b: usize| f64::from(px[b * w + a]);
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
    let photo = keystone(&first, w, h, a, char_height(&blobs(&first, w, h).0).max(5.0));
    let turned = if let Some(k) = photo { Some(flatten(&px[..w * h], w, h, k)) } else if a != 0.0 { Some(turn(&px[..w * h], w, h, a)) } else { None };
    let px = turned.as_deref().unwrap_or(&px[..w * h]);
    let ch = char_height(&blobs(&if turned.is_some() { ink(px, w, h) } else { first }, w, h).0);
    if ch < 5.0 { return Some(Page { w, h, px: vec![255; w * h], flat: px.to_vec(), pieces: vec![], tilt: a, char_h: ch }); }
    let thick = ((0.3 * ch) as usize).max(3); let mg = (0.06 * ch) as usize;
    let (mut b, mut clean, dark, full) = strokes(px, w, h, ch);
    let mut lines = b.clone();
    rules_out(&mut lines, w, h, true, (4.5 * ch) as usize, thick, mg);
    let mut v = b.clone(); rules_out(&mut v, w, h, false, (2.2 * ch) as usize, thick, mg);
    // Where the upright rules stood: they part cells, however close the text comes.
    // Pale ones are not dark enough to count as ink, but run on where text has gaps between its rows.
    let pale: Vec<bool> = dark.iter().map(|&d| f64::from(d) > 0.13 * full).collect(); let mut pv = pale.clone(); rules_out(&mut pv, w, h, false, (2.8 * ch) as usize, thick, mg + 1);
    let bar: Vec<bool> = (0..w * h).map(|i| (b[i] && !v[i]) || (pale[i] && !pv[i])).collect();
    for i in 0..w * h { if pale[i] && !pv[i] && !b[i] { clean[i] = 255; } }
    for i in 0..w * h { if b[i] && !(lines[i] && v[i]) { b[i] = false; clean[i] = 255; } }
    let (bl, lab) = blobs(&b, w, h);
    let ch = { let c = char_height(&bl); if c >= 5.0 { c } else { ch } };
    // Specks, frames, drawings and what is left of a rule are not text. A decimal point is.
    let text = |r: &Blob| { let (bw, bh) = (r.w() as f64, r.h() as f64);  bh <= 2.6 * ch
        // Letters run together on a soft picture make one wide blob, with paper showing through it.
        && (bw <= 6.0 * ch || (bh <= 1.7 * ch && bw <= 40.0 * ch && (r.n as f64) < 0.7 * bw * bh)) && !(bw < 0.12 * ch && bh > 1.6 * ch) && !(bw > 1.5 * ch && bh < 0.25 * ch) };
    // A stroke in line with an upright rule is a piece of it that broke off, unless a character stands right beside it (a 1).
    let broken = |r: &Blob| r.w() as f64 <= 0.3 * ch && {
        let far = (12.0 * ch) as usize; let (x0, x1) = (r.x0.saturating_sub(1), (r.x1 + 1).min(w));
        let on = (r.y0.saturating_sub(far)..(r.y1 + far).min(h)).filter(|&y| bar[y * w + x0..y * w + x1].iter().any(|&q| q)).count() as f64;
        (on >= 2.5 * ch || ((r.h() as f64) < 0.75 * ch && r.h() as f64 > 0.45 * ch)) && !bl.iter().any(|q| q.h() as f64 >= 0.6 * ch && q.h() as f64 <= 1.8 * ch && (q.x0 != r.x0 || q.y0 != r.y0) && q.y1.min(r.y1) as f64 - q.y0.max(r.y0) as f64 >= 0.6 * r.h() as f64 && (q.x0 as f64 - r.x1 as f64).max(r.x0 as f64 - q.x1 as f64) <= 0.4 * ch)
    };
    // A faint rule comes through as strokes of all lengths, one under the other, where a column of 1s or of
    // brackets has one height. Nothing as high as a character is taken out here.
    let mut ok: Vec<bool> = bl.iter().map(|r| text(r) && !broken(r)).collect();
    let mut thin: Vec<usize> = (0..bl.len()).filter(|&i| bl[i].w() as f64 <= 0.3 * ch && bl[i].h() > 2 * bl[i].w()).collect(); thin.sort_by_key(|&i| bl[i].x0 + bl[i].x1);
    let mut a0 = 0;
    for z in 0..thin.len() {
        while (bl[thin[z]].x0 + bl[thin[z]].x1) as f64 / 2.0 - (bl[thin[a0]].x0 + bl[thin[a0]].x1) as f64 / 2.0 > 0.12 * ch { a0 += 1; }
        let g = &thin[a0..=z]; if g.len() < 5 { continue; }
        let m = median(g.iter().map(|&i| bl[i].h()).collect());
        if g.iter().filter(|&&i| (bl[i].h() as f64 - m).abs() > 0.15 * m).count() * 2 >= g.len() { for &i in g { if (bl[i].h() as f64) < 0.75 * ch { ok[i] = false; } } }
    }
    // Characters into pieces: same line, and a gap of less than about a character height.
    let mut ids: Vec<usize> = (0..bl.len()).filter(|&i| ok[i]).collect(); ids.sort_by_key(|&i| (bl[i].x0, bl[i].y0));
    let c: Vec<Blob> = ids.iter().map(|&i| bl[i]).collect();
    let mut up: Vec<usize> = (0..c.len()).collect();
    fn root(up: &mut [usize], mut i: usize) -> usize { while up[i] != i { up[i] = up[up[i]]; i = up[i]; } i }
    let parted = |p: &Blob, q: &Blob| { let (a, z) = if p.x0 <= q.x0 { (p, q) } else { (q, p) }; let (y0, y1) = (a.y0.max(z.y0), a.y1.min(z.y1)); let (x0, x1) = (a.x1.saturating_sub(1), (z.x0 + 1).min(w));
        x0 < x1 && y0 < y1 && [y0, (y0 + y1) / 2, y1 - 1].iter().filter(|&&y| bar[y * w + x0..y * w + x1].iter().any(|&q| q)).count() >= 2 };
    let gap = 0.75 * ch; let small = |r: &Blob| r.h() as f64 <= 0.45 * ch;
    for i in 0..c.len() { for j in i + 1..c.len() {
        if c[j].x0 as f64 > c[i].x1 as f64 + gap { break; }
        // Characters of one line: their heights overlap.
        let same = |p: &Blob, q: &Blob| (p.y1.min(q.y1) as f64 - p.y0.max(q.y0) as f64) >= 0.5 * p.h().min(q.h()) as f64;
        if !small(&c[i]) && !small(&c[j]) && same(&c[i], &c[j]) && !parted(&c[i], &c[j]) { let (x, y) = (root(&mut up, i), root(&mut up, j)); if x != y { up[y.max(x)] = x.min(y); } }
    } }
    // Points, dashes and the like go to the nearest character on each side, and join the two when those are on one line.
    let tall: Vec<usize> = (0..c.len()).filter(|&i| !small(&c[i])).collect(); let mut join = vec![];
    for i in 0..c.len() { if small(&c[i]) {
        let (mut l, mut r): (Option<(f64, usize)>, Option<(f64, usize)>) = (None, None);
        for &j in &tall {
            if c[j].x0 as f64 > c[i].x1 as f64 + gap { break; }
            if (c[i].y0 as f64) < c[j].y0 as f64 - 0.45 * ch || c[i].y1 as f64 > c[j].y1 as f64 + 0.35 * ch { continue; }
            // A flat stroke at the head or the foot of the line is what is left of a rule; a dash stands in the middle.
            if c[i].w() as f64 > 0.3 * ch && c[i].w() * 2 > c[i].h() * 3 { let m = ((c[i].y0 + c[i].y1) as f64 / 2.0 - c[j].y0 as f64) / c[j].h() as f64; if !(0.25..=0.8).contains(&m) { continue; } }
            let right = c[j].x0 + c[j].x1 >= c[i].x0 + c[i].x1; let d = if right { c[j].x0 as f64 - c[i].x1 as f64 } else { c[i].x0 as f64 - c[j].x1 as f64 };
            let side = if right { &mut r } else { &mut l }; if d <= gap && side.is_none_or(|q| d < q.0) && !parted(&c[i], &c[j]) { *side = Some((d, j)); }
        }
        match (l, r) {
            (Some(p), Some(q)) => { let (u, v) = (&c[p.1], &c[q.1]); if (u.y1.min(v.y1) as f64 - u.y0.max(v.y0) as f64) >= 0.5 * u.h().min(v.h()) as f64 { join.push((i, p.1)); join.push((i, q.1)); } else { join.push((i, if p.0 <= q.0 { p.1 } else { q.1 })); } }
            (Some(p), None) | (None, Some(p)) => join.push((i, p.1)),
            _ => {}
        }
    } }
    for (i, j) in join { let (x, y) = (root(&mut up, i), root(&mut up, j)); if x != y { up[y.max(x)] = x.min(y); } }
    let mut g: std::collections::BTreeMap<usize, (Piece, f64)> = Default::default();
    for (i, r) in c.iter().enumerate() { let k = root(&mut up, i); let e = g.entry(k).or_insert((Piece { x0: r.x0, y0: r.y0, x1: r.x1, y1: r.y1, dots: vec![], chars: 0, wide: vec![], side: false, cx: vec![] }, 0.0)); e.0.x0 = e.0.x0.min(r.x0); e.0.y0 = e.0.y0.min(r.y0); e.0.x1 = e.0.x1.max(r.x1); e.0.y1 = e.0.y1.max(r.y1); e.1 = f64::max(e.1, r.h() as f64); }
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
    // A thin stroke standing apart at either end, higher or lower than the characters: a bit of a rule. A 1 is as high as the rest.
    let mut row: std::collections::BTreeMap<usize, Vec<Blob>> = Default::default(); for &j in &tall { row.entry(at[j]).or_default().push(c[j]); }
    for (k, v) in row { let Some(p) = g.get_mut(&k) else { continue }; if v.len() < 3 { continue; }
        let stray = |a: &Blob, d: usize| a.w() as f64 <= 0.3 * ch && d as f64 > 0.35 * ch && !(0.82..=1.25).contains(&(a.h() as f64 / ch));
        let n = v.len(); if stray(&v[0], v[1].x0.saturating_sub(v[0].x1)) { p.0.x0 = v[1].x0; p.0.chars -= 1; for d in p.0.dots.iter_mut().chain(p.0.wide.iter_mut()) { *d -= 1; } p.0.dots.retain(|&d| d > 0); p.0.wide.retain(|&d| d > 0); }
        if stray(&v[n - 1], v[n - 1].x0.saturating_sub(v[n - 2].x1)) { p.0.x1 = v[n - 2].x1; p.0.chars -= 1; }
    }
    // The height of a piece is that of its characters: what is left of a rule below or above them does not count.
    let mut tops: std::collections::BTreeMap<usize, (Vec<usize>, Vec<usize>)> = Default::default();
    for &j in &tall { if c[j].h() as f64 >= 0.6 * ch { let e = tops.entry(at[j]).or_default(); e.0.push(c[j].y0); e.1.push(c[j].y1); } }
    for (k, (a, z)) in tops { if a.len() < 2 { continue; } if let Some(p) = g.get_mut(&k) { p.0.y0 = p.0.y0.max((median(a) - 0.4 * ch).max(0.0) as usize); p.0.y1 = p.0.y1.min((median(z) + 0.4 * ch) as usize); } }
    for &j in &tall { if let Some(p) = g.get_mut(&at[j]) { if c[j].x0 >= p.0.x0 && c[j].x1 <= p.0.x1 { p.0.cx.push((c[j].x0, c[j].x1)); } } }
    let mut pieces: Vec<Piece> = g.into_values().map(|x| x.0).filter(|p| p.y1 > p.y0).collect();
    on_side(&mut pieces, ch);
    pieces.sort_by_key(|p| (p.y0, p.x0));
    Some(Page { w, h, px: clean, flat: px.to_vec(), pieces, tilt: a, char_h: ch })
}

/// Single characters stacked much closer than rows of a table can be are one label standing on its side.
fn on_side(v: &mut Vec<Piece>, ch: f64) {
    let one = |p: &Piece| p.chars <= 1 && (p.x1 - p.x0) as f64 <= 1.5 * ch && (p.y1 - p.y0) as f64 <= 1.8 * ch;
    let mut idx: Vec<usize> = (0..v.len()).filter(|&i| one(&v[i])).collect(); idx.sort_by_key(|&i| v[i].y0);
    let mut stacks: Vec<Vec<usize>> = vec![];
    for i in idx {
        let p = &v[i];
        let hit = stacks.iter_mut().find(|s| { let q = &v[s[s.len() - 1]]; let lap = p.x1.min(q.x1) as f64 - p.x0.max(q.x0) as f64; lap >= 0.5 * (p.x1 - p.x0).min(q.x1 - q.x0) as f64 && p.y0 as f64 - q.y1 as f64 <= 0.35 * ch });
        match hit { Some(s) => s.push(i), None => stacks.push(vec![i]) }
    }
    let mut gone = vec![false; v.len()]; let mut new = vec![];
    for s in stacks.into_iter().filter(|s| s.len() >= 2 && s.iter().filter(|&&i| v[i].chars == 1).count() >= 2) {
        let of = |f: fn(&Piece) -> usize| s.iter().map(|&i| f(&v[i])).collect::<Vec<_>>();
        let min = |a: Vec<usize>| a.into_iter().min().unwrap_or(0); let max = |a: Vec<usize>| a.into_iter().max().unwrap_or(0);
        new.push(Piece { x0: min(of(|p| p.x0)), y0: min(of(|p| p.y0)), x1: max(of(|p| p.x1)), y1: max(of(|p| p.y1)), dots: vec![], chars: s.len(), wide: vec![], side: true, cx: vec![] });
        for i in s { gone[i] = true; }
    }
    let mut i = 0; v.retain(|_| { i += 1; !gone[i - 1] }); v.extend(new);
}

/// The picture of one piece for the engine, its characters scaled to `to` pixels high, with a white edge:
/// width, height and grey pixels.
pub fn cut(p: &Page, i: usize, to: f64) -> Option<(usize, usize, Vec<u8>)> {
    let b = p.pieces.get(i)?; let s = to / p.char_h; let edge = 14.0;
    if !(s.is_finite() && s > 0.0) { return None; }
    let (w, h) = ((((b.x1 - b.x0) as f64 * s).round() + 2.0 * edge) as usize, (((b.y1 - b.y0) as f64 * s).round() + 2.0 * edge) as usize);
    if w * h > 20_000_000 { return None; }
    let at = |x: i64, y: i64| -> f64 { if x < b.x0 as i64 - 1 || y < b.y0 as i64 - 1 || x > b.x1 as i64 || y > b.y1 as i64 || x < 0 || y < 0 || x >= p.w as i64 || y >= p.h as i64 { 255.0 } else { f64::from(p.px[y as usize * p.w + x as usize]) } };
    let mut o = vec![255u8; w * h];
    for y in 0..h { for x in 0..w {
        let (u, v) = ((x as f64 - edge + 0.5) / s + b.x0 as f64 - 0.5, (y as f64 - edge + 0.5) / s + b.y0 as f64 - 0.5);
        let (i, j) = (u.floor(), v.floor()); let (a, c) = (u - i, v - j); let (i, j) = (i as i64, j as i64);
        o[y * w + x] = ((at(i, j) * (1.0 - a) + at(i + 1, j) * a) * (1.0 - c) + (at(i, j + 1) * (1.0 - a) + at(i + 1, j + 1) * a) * c).round() as u8;
    } }
    if b.side { let mut t = vec![255u8; w * h]; for y in 0..h { for x in 0..w { t[x * h + h - 1 - y] = o[y * w + x]; } } return Some((h, w, t)); }
    Some((w, h, o))
}

/// What is wrong with a piece as read, for the person checking it.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Doubt { No, Unsure, Point, Odd }

/// The stroke in "mm/rev" or "m/min" is easily read as a letter, and a feed per rev is then taken for something else.
fn units(t: &str) -> String {
    let mut o = t.to_string();
    for (a, z) in [("mm", "rev"), ("mm", "min"), ("mm", "tooth"), ("in", "rev"), ("ft", "min"), ("m", "min")] { for x in ["J", "j", "I", "i", "l", "1", "|", "!", "f", "t"] {
        let from = format!("{a}{x}{z}"); let mut k = 0;
        // Only where a unit can start: "mimin" is m/min, "aluminium" has no unit in it.
        while let Some(i) = o[k..].find(&from).map(|i| i + k) { let alone = !o[..i].ends_with(char::is_alphabetic) && !o[i + from.len()..].starts_with(char::is_alphabetic); if alone { o.replace_range(i..i + from.len(), &format!("{a}/{z}")); } k = i + a.len(); }
    } }
    o
}

/// Tidy what the engine read in one piece and say whether to trust it. `sure` is the engine's own
/// confidence, 0 to 100; `dots` and `chars` are what the picture showed.
/// A point the engine left out is put back when the picture shows where it belongs.
pub fn check(read: &str, sure: f64, dots: &[usize], chars: usize, wide: &[usize]) -> (String, Doubt) {
    let mut t: String = read.trim().chars().map(|c| match c { '\u{2010}'..='\u{2015}' | '\u{2500}' | '\u{2212}' => '-', '\u{2018}' | '\u{2019}' | '`' => '\'', '\u{201c}' | '\u{201d}' => '"', '\t' | '\n' | '\r' => ' ', c => c }).collect();
    while t.contains("--") { t = t.replace("--", "-"); }
    t = units(&t);
    if !t.chars().any(|c| c.is_ascii_digit()) {
        // Stray marks around a name.
        let word = |c: char| c.is_alphanumeric() || "()%/\"".contains(c); if t.chars().any(char::is_alphanumeric) { t = t.trim_start_matches(|c| !word(c)).trim_end_matches(|c: char| !word(c) && c != '.').to_string(); }
        return (t.clone(), if sure < 60.0 && !t.is_empty() { Doubt::Unsure } else { Doubt::No }); }
    // The diameter sign is not in the engine's alphabet: it comes out as one of these.
    let v: Vec<char> = t.chars().collect(); let dia = t.to_lowercase().contains("dia") || v.windows(2).any(|w| "\u{a2}&@\u{ae}#\u{f8}\u{d8}".contains(w[0]) && w[1].is_ascii_digit());
    t = v.iter().enumerate().map(|(i, &c)| if v.get(i + 1).is_some_and(|d| d.is_ascii_digit()) && ("\u{a2}&@\u{ae}#\u{f8}\u{d8}".contains(c) || (dia && c == '$')) && !(i > 0 && v[i - 1].is_alphanumeric()) { '\u{d8}' } else { c }).collect();
    let mut taken = false;
    if let Some(k) = t.rfind("-") { // "from 10.1 to 916.0": the second sign read as a figure
        let num = |s: &str| s.trim().parse::<f64>().ok();
        let a = t[..k].rfind('\u{d8}').and_then(|j| num(&t[j + 2..k])).or_else(|| if dia { t[..k].split_whitespace().last().and_then(num) } else { None }); let z = &t[k + 1..];
        if let (Some(a), Some(z0), Some(z1)) = (a, num(z), z.trim().get(1..).and_then(num)) { if "9068".contains(z.trim().chars().next().unwrap_or(' ')) && z0 > 8.0 * a && z1 > a && z1 < 8.0 * a { t = format!("{}-\u{d8}{}", &t[..k], &z.trim()[1..]); taken = true; } }
    }
    // Marks the engine makes up in front of a figure.
    let lead = t.find(|c: char| c.is_alphanumeric() || "(.<>+-\u{b1}\u{f8}\u{d8}\u{3c6}\u{3d5}#$".contains(c)).unwrap_or(0); t = t[lead..].trim_end_matches(['\'', '"', '\u{b0}', '|', '_']).trim().to_string();
    // "26.1-10 mm": a range that runs backwards until its first figure is taken for the sign.
    if let Some((a, z)) = t.trim_end_matches("mm").trim().split_once('-') {
        let num = |s: &str| s.trim().parse::<f64>().ok(); let sign = a.chars().next().is_some_and(|c| "2068O\u{d8}".contains(c));
        if let (true, Some(a0), Some(z), Some(a1)) = (sign, num(a), num(z), a.get(1..).and_then(num)) { if a0 > z && a1 > 0.0 && a1 < z && t.trim().ends_with("mm") { t = format!("\u{d8}{}", &t[1..]); taken = true; } }
    }
    while let Some(k) = t.rfind(' ') { if t[k + 1..].chars().all(|c| "-;:.,'|_".contains(c)) { t.truncate(k); t = t.trim_end().to_string(); } else { break; } }
    let points = |t: &str| t.matches('.').count() + t.matches(',').count();
    let full = |c: char| !c.is_whitespace() && !".,-'\"~:".contains(c);
    let mut doubt = if taken { Doubt::Unsure } else { Doubt::No };
    if points(&t) < dots.len() {
        doubt = Doubt::Point;
        if t.chars().filter(|&c| full(c)).count() == chars {
            let had: Vec<usize> = { let mut n = 0; t.chars().filter_map(|c| { if full(c) { n += 1; None } else if c == '.' || c == ',' { Some(n) } else { None } }).collect() };
            let mut out = String::new(); let mut n = 0;
            for c in t.chars() { if full(c) { if n > 0 && dots.contains(&n) && !had.contains(&n) { while out.ends_with(' ') { out.pop(); } out.push('.'); } n += 1; } out.push(c); }
            if points(&out) == dots.len() { t = out; doubt = if taken { Doubt::Unsure } else { Doubt::No }; }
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

/// Columns set so close that a row of figures was read as one: "feed 0.02 0.05 0.07" is four pieces. Only runs
/// of three plain numbers or more, or two with a point in each, are taken apart; "1 1/2" and "12 000" are not.
/// Gives each part with its left and right.
pub fn split(t: &str, p: &Piece) -> Vec<(usize, usize, String)> {
    let whole = || vec![(p.x0, p.x1, t.to_string())];
    let plain = |w: &str| w.chars().any(|c| c.is_ascii_digit()) && w.chars().all(|c| c.is_ascii_digit() || c == '.') && w.matches('.').count() <= 1;
    let w: Vec<&str> = t.split_whitespace().collect(); let first = w.iter().position(|x| plain(x)).unwrap_or(w.len()); let nums = &w[first..];
    if nums.len() < 2 || !nums.iter().all(|x| plain(x)) || w[..first].iter().any(|x| x.chars().any(|c| c.is_ascii_digit())) { return whole(); }
    if nums.len() == 2 && !nums.iter().all(|x| x.contains('.')) { return whole(); }
    if nums.iter().skip(1).all(|x| x.len() == 3 && !x.contains('.')) && nums[0].len() <= 3 { return whole(); } // 1 250 000
    let mut parts: Vec<String> = vec![]; if first > 0 { parts.push(w[..first].join(" ")); } parts.extend(nums.iter().map(|x| x.to_string()));
    let n = |s: &str| s.chars().filter(|&c| !c.is_whitespace() && c != '.').count(); let all: usize = parts.iter().map(|s| n(s)).sum();
    let mut k = 0; let mut out = vec![];
    for s in parts { let e = k + n(&s); if e == k { return whole(); }
        // Where the characters stand, when as many were seen as were read; else by their share of the length.
        let (a, z) = if p.cx.len() == all { (p.cx[k].0, p.cx[e - 1].1) } else { let f = |i: usize| p.x0 + (p.x1 - p.x0) * i / all; (f(k), f(e).max(f(k) + 1)) };
        out.push((a, z, s)); k = e; }
    out
}

/// A row of rpm for one material: rpm times diameter is the cutting speed, the same all along the row. Marks the
/// values that miss it by more than 3 %. Rows that do not follow one speed (rounded to suit a machine) are left alone.
pub fn rpm_misfits(dia: &[f64], rpm: &[f64]) -> Vec<bool> {
    let n = dia.len().min(rpm.len()); let mut out = vec![false; n];
    let good: Vec<usize> = (0..n).filter(|&i| dia[i] > 0.0 && rpm[i] > 0.0 && dia[i].is_finite() && rpm[i].is_finite()).collect();
    if good.len() < 4 { return out; }
    let mut v: Vec<f64> = good.iter().map(|&i| dia[i] * rpm[i]).collect(); v.sort_by(f64::total_cmp); let m = v[v.len() / 2];
    let off: Vec<usize> = good.iter().copied().filter(|&i| (dia[i] * rpm[i] / m - 1.0).abs() > 0.03).collect();
    if off.len() * 3 <= good.len() { for i in off { out[i] = true; } }
    out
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
    #[test] fn a_piece_is_cut_out_at_the_size_asked_for() {
        let t = table(255, 0, true); let p = prepare(&t.px, t.w, t.h).unwrap(); let i = p.pieces.iter().position(|b| b.chars == 3).unwrap();
        let (w, h, px) = cut(&p, i, 36.0).unwrap(); assert_eq!(px.len(), w * h);
        let rows: Vec<usize> = (0..h).filter(|y| px[y * w..(y + 1) * w].iter().any(|&v| v < 100)).collect(); let tall = rows[rows.len() - 1] - rows[0] + 1;
        assert!((34..=39).contains(&tall), "{tall}"); assert!(px[..w].iter().all(|&v| v == 255));
        assert!(cut(&p, 9999, 36.0).is_none() && cut(&p, i, f64::NAN).is_none());
    }
    #[test] fn a_tilted_page_is_set_straight() {
        for deg in [-4.0, -1.5, 2.0, 3.5] {
            let t = table(255, 0, true).turned(deg); let p = prepare(&t.px, t.w, t.h).unwrap();
            assert!((p.tilt.abs() - f64::abs(deg)).abs() < 0.35, "{deg} {}", p.tilt);
            assert_eq!(p.pieces.len(), 24, "{deg}");
        }
    }
    #[test] fn a_photo_taken_at_an_angle_is_squared_up() {
        let t = table(255, 0, true); let k = [0.03, 1.2e-4, -0.02, 1.0e-4];
        // The photo: the table seen through the reverse of `flatten`, found by a few rounds of correction.
        let (cx, cy) = (t.w as f64 / 2.0, t.h as f64 / 2.0); let mut p = Pic::new(t.w, t.h, 255);
        for y in 0..t.h { for x in 0..t.w { let (sx, sy) = (x as f64 - cx, y as f64 - cy); let (mut u, mut v) = (sx, sy);
            for _ in 0..12 { v = sy - sx * (k[0] + k[1] * v); u = sx - v * (k[2] + k[3] * u); }
            let (a, b) = (u + cx, v + cy); if a >= 0.0 && b >= 0.0 && (a as usize) < t.w && (b as usize) < t.h { p.px[y * t.w + x] = t.px[b as usize * t.w + a as usize]; } } }
        let g = prepare(&p.px, p.w, p.h).unwrap(); assert_eq!(g.pieces.len(), 24);
        // Rows level and columns upright again.
        let mut v: Vec<&Piece> = g.pieces.iter().collect(); v.sort_by_key(|b| b.y0);
        for r in v.chunks(4) { let y: Vec<usize> = r.iter().map(|b| b.y1).collect(); assert!(y.iter().max().unwrap() - y.iter().min().unwrap() <= 4, "{y:?}"); }
        let mut v: Vec<&Piece> = g.pieces.iter().collect(); v.sort_by_key(|b| b.x0);
        for c in v.chunks(6) { let x: Vec<usize> = c.iter().map(|b| b.x0).collect(); assert!(x.iter().max().unwrap() - x.iter().min().unwrap() <= 12, "{x:?}"); }
    }
    #[test] fn odd_pictures_do_not_fail() {
        for (w, h) in [(0, 0), (1, 1), (5, 900), (900, 5), (40, 40)] { let _ = prepare(&vec![128; w * h], w, h); }
        assert!(prepare(&[0; 10], 100, 100).is_none());
        let mut s = 7u32; for (w, h) in [(200, 160), (333, 90)] { let px: Vec<u8> = (0..w * h).map(|_| { s = s.wrapping_mul(1664525).wrapping_add(1013904223); (s >> 24) as u8 }).collect(); let _ = prepare(&px, w, h); }
        for v in [0, 255] { let p = prepare(&vec![v; 300 * 300], 300, 300); assert!(p.is_none_or(|p| p.pieces.is_empty())); }
    }
    #[test] fn a_rule_parts_cells_however_close_the_text() {
        let mut p = Pic::new(900, 500, 255);
        for r in 0..5 { p.text("H", 100, 60 + 80 * r, 3, 0); p.text("HE", 126, 60 + 80 * r, 3, 0); p.text("120", 300, 60 + 80 * r, 3, 0); }
        let n = |p: &Pic| prepare(&p.px, p.w, p.h).unwrap().pieces.len();
        assert_eq!(n(&p), 10); p.fill(119, 20, 121, 470, 0); assert_eq!(n(&p), 15);
    }
    #[test] fn a_label_on_its_side_is_one_piece() {
        let mut t = table(255, 0, false);
        // "HEH" reading upwards, left of the table.
        let mut l = Pic::new(60, 30, 255); l.text("HEH", 2, 2, 3, 0);
        for y in 0..l.h { for x in 0..l.w { let v = l.px[y * l.w + x]; t.px[(300 - x) * t.w + 20 + y] = v; } }
        let p = prepare(&t.px, t.w, t.h).unwrap(); let i = p.pieces.iter().position(|b| b.side).expect("side");
        assert_eq!((p.pieces.len(), p.pieces[i].chars), (25, 3)); let (w, h, _) = cut(&p, i, 36.0).unwrap(); assert!(w > h, "{w} {h}");
    }
    #[test] fn figures_in_tight_columns_are_taken_apart() {
        let mut p = Piece { x0: 0, y0: 0, x1: 100, y1: 10, dots: vec![], chars: 10, wide: vec![], side: false, cx: vec![] };
        let s = |t: &str, p: &Piece| split(t, p).into_iter().map(|x| x.2).collect::<Vec<_>>();
        assert_eq!(s("feed 0.025 0.07 0.10", &p), ["feed", "0.025", "0.07", "0.10"]); assert_eq!(s("0.08 0.09", &p), ["0.08", "0.09"]);
        for t in ["1 1/2", "12 000", "1 250 000", "90 (40-140)", "M6 x 1.0", "10 12", "Alloy 6061 2024 7075 T6", ""] { assert_eq!(s(t, &p), [t]); }
        p.cx = (0..6).map(|i| (i * 10 + usize::from(i > 2) * 40, i * 10 + 8 + usize::from(i > 2) * 40)).collect();
        assert_eq!(split("1.23 4.56", &p), [(0, 28, "1.23".to_string()), (70, 98, "4.56".to_string())]);
    }
    #[test] fn unit_strokes() { for (a, b) in [("Feed (mmJrev)", "Feed (mm/rev)"), ("Speed (mimin)", "Speed (m/min)"), ("mm|min", "mm/min"), ("Aluminium", "Aluminium"), ("m/min", "m/min")] { assert_eq!(check(a, 90.0, &[], 0, &[]).0, b); } }
    #[test] fn diameter_signs() {
        for (a, b) in [("Drill Dia. $3.0-\u{a2}6.0", "Drill Dia. \u{d8}3.0-\u{d8}6.0"), ("Drill Dia. $10.1-916.0", "Drill Dia. \u{d8}10.1-\u{d8}16.0"), ("Dia. &6.1-&10.0", "Dia. \u{d8}6.1-\u{d8}10.0"), ("26.1-10 mm", "\u{d8}6.1-10 mm"), ("23-6 mm", "\u{d8}3-6 mm"), ("\u{a9}27.1-12 mm", "\u{d8}7.1-12 mm"), ("Drill Dia. 10.1-916.0", "Drill Dia. 10.1-\u{d8}16.0"), ("210.1-16 mm", "\u{d8}10.1-16 mm"), ("6.1-10 mm", "6.1-10 mm"), ("20-6", "20-6"), ("$12.30", "$12.30"), ("A#4", "A#4")] { assert_eq!(check(a, 90.0, &[1, 1], 0, &[]).0, b); }
        assert_eq!(check("\u{2018}K} Gray cast iron |", 90.0, &[], 0, &[]).0, "K} Gray cast iron");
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
    #[test] fn rpm_follows_the_diameter() {
        let d = [2.0, 4.0, 5.0, 8.0, 10.0]; assert_eq!(rpm_misfits(&d, &[7960.0, 3980.0, 3180.0, 1990.0, 1590.0]), [false; 5]);
        assert_eq!(rpm_misfits(&d, &[7960.0, 3980.0, 3780.0, 1990.0, 1590.0]), [false, false, true, false, false]);
        assert_eq!(rpm_misfits(&d, &[2000.0, 1600.0, 1200.0, 1000.0, 800.0]), [false; 5]);
    }
    #[test] fn a_figure_out_of_step_shows() {
        assert_eq!(out_of_step(&[2.5, 3.3, 42.0, 5.0, 6.8]), [false, false, true, false, false]);
        assert_eq!(out_of_step(&[25.0, 3.3, 4.2]), [true, false, false]);
        assert_eq!(out_of_step(&[1.0, 2.0, 3.0, 4.0]), [false; 4]);
        assert_eq!(out_of_step(&[f64::NAN, 1.0, 100.0]), [false; 3]);
    }
}
