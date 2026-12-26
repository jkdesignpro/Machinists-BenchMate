//! Turning profile from a drawing: the outside (or bore) of a turned part as
//! diameter and Z points with G02 / G03 arcs, taken from the lines, arcs and
//! polylines of a DXF file.
//!
//! The drawing is read the way a turned part is drawn: the axis runs left to
//! right. Every line and arc is turned into a radius as a function of Z. The
//! outside profile is the largest radius at each Z (the upper envelope), the
//! bore the smallest radius above the axis (the lower envelope), so shoulder
//! edges, hidden lines and the other half of a full view do not matter. The
//! envelope is exact: the pieces are cut at every end, quadrant and crossing,
//! and an arc stays an arc.
//!
//! Type I roughing (G71) cannot cut a recess, so on request the profile runs
//! straight over grooves and undercuts, and says where.

use crate::dxf::Doc;
use crate::sketch::{intersections, prims, Prim};

type P = (f64, f64);

/// Which end of the drawing is the front face (Z0).
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Front { Right, Left, DrawingZero }

#[derive(Clone, Debug)]
pub struct Opts {
    /// Layer index to use, or None for all.
    pub layer: Option<usize>,
    pub bore: bool,
    pub front: Front,
    /// Y of the centreline in the drawing, or None to find it.
    pub centre: Option<f64>,
    /// Length from the front face at which the profile stops (program units).
    pub stop: Option<f64>,
    /// Run straight over grooves and undercuts.
    pub bridge: bool,
    /// Drawing units to program units.
    pub scale: f64,
    /// Bore only: diameter of the hole already there; the profile ends where it would go below it.
    pub prebore: Option<f64>,
}

/// One point of the profile and how it is reached: 0 a line, 2 a G02 arc, 3 a G03 arc of radius r.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Pt { pub dia: f64, pub z: f64, pub kind: u8, pub r: f64 }

#[derive(Clone, Debug, Default)]
pub struct Out {
    pub pts: Vec<Pt>,
    /// Recesses passed over: (z from, z to, diameter at the deepest point).
    pub bridged: Vec<(f64, f64, f64)>,
    /// Y of the centreline used (drawing units) and how it was found.
    pub centre: f64, pub centre_how: &'static str,
    pub notes: Vec<String>,
}

/// A piece of the drawing as radius over Z, z0 < z1. `up`: the upper half of the circle.
#[derive(Clone, Copy, Debug)]
enum Kind { Line, Arc { cz: f64, cr: f64, r: f64, up: bool } }
#[derive(Clone, Copy, Debug)]
struct Piece { z0: f64, z1: f64, r0: f64, r1: f64, k: Kind }

impl Piece {
    fn at(&self, z: f64) -> f64 {
        match self.k {
            Kind::Line => self.r0 + (self.r1 - self.r0) * (z - self.z0) / (self.z1 - self.z0),
            Kind::Arc { cz, cr, r, up } => { let h = (r * r - (z - cz).powi(2)).max(0.0).sqrt(); if up { cr + h } else { cr - h } }
        }
    }
    /// Z between `a` and `b` where the piece, monotone there, has radius `v`.
    fn z_at(&self, v: f64, a: f64, b: f64) -> f64 {
        match self.k {
            Kind::Line => self.z0 + (self.z1 - self.z0) * (v - self.r0) / (self.r1 - self.r0),
            Kind::Arc { cz, cr, r, .. } => { let h = (r * r - (v - cr).powi(2)).max(0.0).sqrt(); if (a + b) / 2.0 >= cz { cz + h } else { cz - h } }
        }.clamp(a.min(b), a.max(b))
    }
}

const TOO_MANY: usize = 4000;

/// Find the centreline: a layer named as one, then symmetry, then Y = 0.
fn find_centre(doc: &Doc, all: &[Prim], size: f64) -> Result<(f64, &'static str), String> {
    let tol = 1e-5 * size;
    let named = |n: &str| { let n = n.to_ascii_uppercase(); ["CENT", "AXIS", "CTR", "MITTE", "AXE", "MIDDLE"].iter().any(|k| n.contains(k)) || n == "CL" };
    let mut ys: Vec<f64> = vec![];
    for it in &doc.items {
        if !doc.layers.get(it.layer).is_some_and(|l| named(&l.0)) { continue; }
        for p in prims(&it.geo) { if let Prim::Seg { a, b } = p { if (a.1 - b.1).abs() <= tol && (a.0 - b.0).abs() > 0.05 * size && !ys.iter().any(|y| (y - a.1).abs() <= tol) { ys.push(a.1); } } }
    }
    if ys.len() == 1 { return Ok((ys[0], "the line on the centreline layer")); }
    let (lo, hi) = yrange(all);
    let mid = (lo + hi) / 2.0;
    if hi - lo > tol && all.len() <= 1500 {
        let on = |p: P| all.iter().any(|q| q.distance(p) <= 10.0 * tol);
        let flip = |p: P| (p.0, 2.0 * mid - p.1);
        if all.iter().all(|p| { let m = p.mid().map(|m| on(flip(m))).unwrap_or(true); let e = p.ends().map(|(a, b)| on(flip(a)) && on(flip(b))).unwrap_or(true); m && e }) {
            return Ok((mid, "the drawing is the same above and below it"));
        }
    }
    if lo >= -tol || hi <= tol { return Ok((0.0, "Y0 of the drawing")); }
    Err(format!("The centreline is not clear: the drawing runs from Y {:.4} to Y {:.4} and is not the same above and below its middle. Type the Y of the centreline", lo, hi))
}

fn yrange(all: &[Prim]) -> (f64, f64) {
    let (mut lo, mut hi) = (f64::MAX, f64::MIN);
    for p in all { for q in bounds(p) { lo = lo.min(q.1); hi = hi.max(q.1); } }
    (lo, hi)
}
/// Ends and, for an arc, the quadrant points on it.
fn bounds(p: &Prim) -> Vec<P> {
    match *p { Prim::Seg { a, b } => vec![a, b], Prim::Arc { c, r, s, e, full } => if full { vec![(c.0 - r, c.1 - r), (c.0 + r, c.1 + r)] } else { crate::dxf::arc_bound_points(c, r, s, e) } }
}

/// The turning profile of a drawing. See the module text.
pub fn profile(doc: &Doc, o: &Opts) -> Result<Out, String> {
    if !(o.scale > 0.0) { return Err("Bad unit scale".into()); }
    let mut out = Out::default();
    let mut all: Vec<Prim> = vec![];
    let mut circles = 0;
    for it in doc.items.iter().filter(|i| o.layer.is_none_or(|l| l == i.layer)) {
        for p in prims(&it.geo) {
            if let Prim::Arc { full: true, .. } = p { circles += 1; continue; }
            if p.length() > 0.0 { all.push(p); }
        }
    }
    if all.is_empty() { return Err(if circles > 0 { "Only full circles were found. The side view of the part is needed, not the end view".into() } else { "No lines or arcs found on that layer".to_string() }); }
    if all.len() > TOO_MANY { return Err(format!("{} lines and arcs is too many (at most {}). Pick the layer with the part outline, or clear the other views in the sketcher", all.len(), TOO_MANY)); }
    if circles > 0 { out.notes.push(format!("{} full circle{} left out (cross holes or an end view)", circles, if circles == 1 { "" } else { "s" })); }
    let (mut x0, mut x1) = (f64::MAX, f64::MIN);
    for p in &all { for q in bounds(p) { x0 = x0.min(q.0); x1 = x1.max(q.0); } }
    let (ylo, yhi) = yrange(&all);
    let size = (x1 - x0).max(yhi - ylo);
    if !(x1 - x0 > 1e-9 * size) || !size.is_finite() { return Err("The drawing has no length along X. The part must lie with its axis left to right".into()); }
    let (yc, how) = match o.centre { Some(y) => (y, "typed"), None => find_centre(doc, &all, size)? };
    out.centre = yc; out.centre_how = how;
    let tol = 1e-6 * size;
    // Lines lying on the axis say nothing about the part and often stick out past its ends.
    all.retain(|p| !matches!(p, Prim::Seg { a, b } if (a.1 - yc).abs() <= 10.0 * tol && (b.1 - yc).abs() <= 10.0 * tol));
    if all.is_empty() { return Err("Only the centreline was found".into()); }
    let (mut x0, mut x1) = (f64::MAX, f64::MIN);
    for p in &all { for q in bounds(p) { x0 = x0.min(q.0); x1 = x1.max(q.0); } }
    // Drawn below the axis only: turn it over.
    let (ylo, yhi) = yrange(&all);
    let below = yhi - yc <= 10.0 * tol && ylo - yc < -10.0 * tol;
    let sy = if below { -o.scale } else { o.scale };
    let (sx, xo) = match o.front { Front::Right => (o.scale, x1), Front::Left => (-o.scale, x0), Front::DrawingZero => (o.scale, 0.0) };
    let tz = |p: P| ((p.0 - xo) * sx, (p.1 - yc) * sy);
    let tol = tol * o.scale;
    // Pieces as radius over z; the same pieces as Prim in (z, r) for the crossings.
    let mut pcs: Vec<Piece> = vec![];
    let mut touches: Vec<f64> = vec![]; // z where something other than the axis itself reaches the axis
    for p in &all {
        match *p {
            Prim::Seg { a, b } => {
                let (mut a, mut b) = (tz(a), tz(b));
                if a.0 > b.0 { std::mem::swap(&mut a, &mut b); }
                if a.1.min(b.1) <= 10.0 * tol && a.1.max(b.1) >= -10.0 * tol { touches.push(if (b.1 - a.1).abs() > tol { a.0 + (b.0 - a.0) * (-a.1 / (b.1 - a.1)).clamp(0.0, 1.0) } else { a.0 }); }
                if b.0 - a.0 > tol { pcs.push(Piece { z0: a.0, z1: b.0, r0: a.1, r1: b.1, k: Kind::Line }); }
            }
            Prim::Arc { c, r, s, e, .. } => {
                let (cc, rr) = (tz(c), r * o.scale);
                let sw = crate::sketch::sweep(s, e);
                // Cut at the quadrants, so that each part is a function of z and monotone.
                let mut cuts = vec![0.0, sw];
                for q in 0..8 { let d = q as f64 * 90.0 - s.rem_euclid(360.0); if d > 1e-7 && d < sw - 1e-7 { cuts.push(d); } }
                cuts.sort_by(f64::total_cmp);
                for w in cuts.windows(2) {
                    let pt = |d: f64| { let t = (s + d).to_radians(); tz((c.0 + r * t.cos(), c.1 + r * t.sin())) };
                    let (mut a, mut b, m) = (pt(w[0]), pt(w[1]), pt((w[0] + w[1]) / 2.0));
                    if a.0 > b.0 { std::mem::swap(&mut a, &mut b); }
                    if a.1.min(b.1) <= 10.0 * tol && a.1.max(b.1) >= -10.0 * tol { touches.push(if a.1.abs() < b.1.abs() { a.0 } else { b.0 }); }
                    if b.0 - a.0 > tol { pcs.push(Piece { z0: a.0, z1: b.0, r0: a.1, r1: b.1, k: Kind::Arc { cz: cc.0, cr: cc.1, r: rr, up: m.1 >= cc.1 } }); }
                }
            }
        }
    }
    if pcs.is_empty() { return Err("Only upright lines were found, so there is no length to turn. The part must lie with its axis left to right".into()); }
    let as_prim = |p: &Piece| match p.k {
        Kind::Line => Prim::Seg { a: (p.z0, p.r0), b: (p.z1, p.r1) },
        Kind::Arc { cz, cr, r, .. } => {
            let an = |z: f64, y: f64| (y - cr).atan2(z - cz).to_degrees();
            let (a, b) = (an(p.z0, p.r0), an(p.z1, p.r1));
            if crate::sketch::sweep(a, b) <= 180.0 { Prim::Arc { c: (cz, cr), r, s: a, e: b, full: false } } else { Prim::Arc { c: (cz, cr), r, s: b, e: a, full: false } }
        }
    };
    let mut zs: Vec<f64> = pcs.iter().flat_map(|p| [p.z0, p.z1]).collect();
    let pr: Vec<Prim> = pcs.iter().map(as_prim).collect();
    for i in 0..pcs.len() { for j in i + 1..pcs.len() {
        if pcs[i].z1 <= pcs[j].z0 || pcs[j].z1 <= pcs[i].z0 { continue; }
        for q in intersections(&pr[i], &pr[j]) { zs.push(q.0); }
    } }
    let front = pcs.iter().map(|p| p.z1).fold(f64::MIN, f64::max).min(if o.front == Front::DrawingZero { f64::MAX } else { 0.0 });
    let back = pcs.iter().map(|p| p.z0).fold(f64::MAX, f64::min);
    let stop = match o.stop { Some(l) if l > 0.0 => (front.min(0.0) - l).max(back), Some(_) => return Err("The length to stop at must be more than 0".into()), None => back };
    zs.push(stop);
    zs.retain(|z| *z >= stop - tol && *z <= front + tol);
    zs.sort_by(|a, b| b.total_cmp(a)); // front to back
    zs.dedup_by(|a, b| (*a - *b).abs() <= tol);
    if zs.len() < 2 { return Err("Nothing is left between the front face and the length to stop at".into()); }
    let sgn = if o.bore { -1.0 } else { 1.0 };
    let eps = 10.0 * tol;
    let mut raw: Vec<Pt> = vec![];       // points of the profile, radius in `dia` until the end
    let mut src: Vec<Option<(f64, f64, bool)>> = vec![]; // the circle each arc came from
    let mut bridged: Vec<(f64, f64, f64)> = vec![];
    let pre = o.prebore.filter(|d| o.bore && *d > 0.0).map(|d| d / 2.0);
    let push = |raw: &mut Vec<Pt>, src: &mut Vec<Option<(f64, f64, bool)>>, r: f64, z: f64, arc: Option<(f64, f64, f64, bool)>| {
        let (kind, rad, from) = match arc { Some((cz, cr, ar, up)) => (if up { 3 } else { 2 }, ar, Some((cz, cr, up))), None => (0, 0.0, None) };
        if let Some(l) = raw.last().copied() {
            if (l.z - z).abs() <= tol && (l.dia - r).abs() <= tol { return; }
            let n = raw.len();
            if n >= 2 {
                let pp = raw[n - 2];
                let join = match (from, src[n - 1]) {
                    (Some(a), Some(b)) => (a.0 - b.0).abs() <= eps && (a.1 - b.1).abs() <= eps && a.2 == b.2 && (l.r - rad).abs() <= eps,
                    // In line, and going the same way.
                    (None, None) => { let (u, v) = ((l.z - pp.z, l.dia - pp.dia), (z - l.z, r - l.dia)); let (lu, lv) = (u.0.hypot(u.1), v.0.hypot(v.1)); (u.0 * v.1 - u.1 * v.0).abs() <= eps * lu.max(lv) && u.0 * v.0 + u.1 * v.1 > 0.0 }
                    _ => false,
                };
                if join { raw[n - 1].z = z; raw[n - 1].dia = r; return; }
            }
        }
        raw.push(Pt { dia: r, z, kind, r: rad }); src.push(from);
    };
    // The envelope: the outermost (bore: innermost) piece in each stretch between two cuts.
    let env: Vec<Option<Piece>> = zs.windows(2).map(|w| {
        let zm = (w[0] + w[1]) / 2.0;
        let mut best: Option<(f64, Piece)> = None;
        for p in &pcs {
            if p.z0 > zm || p.z1 < zm { continue; }
            let r = p.at(zm);
            if r <= eps { continue; }
            if best.is_none_or(|(b, _)| sgn * r > sgn * b) { best = Some((r, *p)); }
        }
        best.map(|b| b.1)
    }).collect();
    for (i, w) in zs.windows(2).enumerate() {
        let (za, zb) = (w[0], w[1]);
        let Some(pc) = env[i] else {
            if o.bore && raw.len() > 1 { out.notes.push(format!("The bore ends at Z{:.4}", za)); break; }
            return Err(format!("Nothing is drawn above the centreline between Z{:.4} and Z{:.4}. If the file holds more than one view, pick the layer of the side view or clear the others in the sketcher", za, zb));
        };
        let (mut ra, mut rb) = (pc.at(za), pc.at(zb));
        let arc = match pc.k { Kind::Arc { cz, cr, r, up } => Some((cz, cr, r, up)), Kind::Line => None };
        let cur = raw.last().map(|l| l.dia);
        // A blind bore: something closes it down to the axis here, and it never comes back to this size
        // (the edge of a recess is also drawn across the bore, but there the bore goes on behind it).
        if o.bore { if let Some(c) = cur { if ra > c + eps && touches.iter().any(|t| (t - za).abs() <= eps)
            && !zs.windows(2).zip(&env).skip(i).any(|(v, p)| p.is_some_and(|p| p.at(v[0]).min(p.at(v[1])) <= c + eps)) { out.notes.push(format!("The bore ends at Z{:.4}: something closes it there", za)); break; } } }
        let (mut zs0, mut ze) = (za, zb);
        let mut last = false;
        if let Some(pb) = pre {
            if ra <= pb + eps && rb <= pb + eps {
                if raw.is_empty() { return Err("The bore at the front is not larger than the hole already there. Check the pre-bore diameter".into()); }
                push(&mut raw, &mut src, pb, za, None);
                out.notes.push(format!("The profile ends at Z{:.4}, where the hole already there is as large as the bore", za)); break;
            }
            if rb < pb - eps { ze = pc.z_at(pb, za, zb); rb = pb; last = true; }
        }
        if raw.is_empty() { push(&mut raw, &mut src, ra, za, None); }
        let mut m = raw.last().unwrap().dia;
        // A step up to a new shoulder comes first; the piece behind it may fall away again.
        if sgn * ra > sgn * m + eps { push(&mut raw, &mut src, ra, za, None); m = ra; }
        if o.bridge {
            let (qa, qb, qm) = (sgn * ra, sgn * rb, sgn * m);
            let deep = if qa < qb { ra } else { rb };
            let mut note = |z1: f64| match bridged.last_mut() { Some(l) if (l.1 - za).abs() <= eps => { l.1 = z1; if sgn * deep < sgn * l.2 { l.2 = deep; } } _ => bridged.push((za, z1, deep)) };
            if qb <= qm + eps {
                if qa < qm - eps || qb < qm - eps { note(ze); push(&mut raw, &mut src, m, ze, None); if last { break; } continue; }
            } else if qa < qm - eps {
                let z = pc.z_at(m, za, zb);
                note(z); push(&mut raw, &mut src, m, z, None);
                zs0 = z; ra = m;
            }
        }
        if (ra - m).abs() > eps { push(&mut raw, &mut src, ra, zs0, None); }
        push(&mut raw, &mut src, rb, ze, arc);
        if last { out.notes.push(format!("The profile ends at Z{:.4}, where the hole already there is as large as the bore", ze)); break; }
    }
    if raw.len() < 2 { return Err("The profile has only one point".into()); }
    out.pts = raw.into_iter().map(|p| Pt { dia: 2.0 * p.dia, ..p }).collect();
    out.bridged = bridged.into_iter().map(|(a, b, r)| (a, b, 2.0 * r)).filter(|b| (b.0 - b.1).abs() > eps).collect();
    Ok(out)
}

/// The profile as the G71 page takes it: diameter and Z on each line, arcs with G02 or G03 and R.
pub fn to_text(pts: &[Pt], dp: usize) -> String {
    let n = |v: f64| { let s = format!("{:.*}", dp, v); let s = s.trim_end_matches('0').trim_end_matches('.'); if s == "-0" { "0".to_string() } else { s.to_string() } };
    pts.iter().map(|p| { let mut s = format!("{} {}", n(p.dia), n(p.z)); if p.kind > 0 { s += &format!(" G0{} R{}", p.kind, n(p.r)); } s }).collect::<Vec<_>>().join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dxf::{Geo, Item};

    fn doc(g: Vec<Geo>) -> Doc { Doc { layers: vec![("0".into(), 7), ("CENTERLINE".into(), 4)], items: g.into_iter().map(|geo| Item { layer: 0, geo }).collect() } }
    fn ln(a: P, b: P) -> Geo { Geo::Line { a, b } }
    fn chain(p: &[P]) -> Vec<Geo> { p.windows(2).map(|w| ln(w[0], w[1])).collect() }
    fn opts() -> Opts { Opts { layer: None, bore: false, front: Front::Right, centre: None, stop: None, bridge: true, scale: 1.0, prebore: None } }
    fn same(got: &[Pt], want: &[(f64, f64, u8, f64)]) {
        assert_eq!(got.len(), want.len(), "{got:?}");
        for (g, w) in got.iter().zip(want) { assert!((g.dia - w.0).abs() < 1e-3 && (g.z - w.1).abs() < 1e-3 && g.kind == w.2 && (g.r - w.3).abs() < 1e-3, "{got:?}"); }
    }
    // The G71 page's own metric example, as radius over x.
    const SHAFT: [P; 6] = [(0.0, 10.0), (-2.0, 12.0), (-15.0, 12.0), (-15.0, 18.0), (-17.0, 20.0), (-40.0, 20.0)];
    const WANT: [(f64, f64, u8, f64); 6] = [(20.0, 0.0, 0, 0.0), (24.0, -2.0, 0, 0.0), (24.0, -15.0, 0, 0.0), (36.0, -15.0, 0, 0.0), (40.0, -17.0, 0, 0.0), (40.0, -40.0, 0, 0.0)];

    #[test] fn half_view_open_chain() { same(&profile(&doc(chain(&SHAFT)), &opts()).unwrap().pts, &WANT); }

    /// Both halves, faces, shoulder edges and a centreline that sticks out, anywhere on the sheet.
    #[test] fn full_view_anywhere() {
        for layer in [0usize, 1] {
            let (ox, oy) = (100.0, 37.0);
            let up: Vec<P> = SHAFT.iter().map(|p| (p.0 + ox, p.1 + oy)).collect();
            let dn: Vec<P> = SHAFT.iter().map(|p| (p.0 + ox, oy - p.1)).collect();
            let mut g = chain(&up); g.extend(chain(&dn));
            for i in [0usize, 1, 2, 3, 4, 5] { g.push(ln(up[i], dn[i])); }
            let mut d = doc(g);
            d.items.push(Item { layer, geo: ln((ox - 50.0, oy), (ox + 10.0, oy)) });
            let o = profile(&d, &opts()).unwrap();
            assert!((o.centre - oy).abs() < 1e-9);
            same(&o.pts, &WANT);
        }
    }

    #[test] fn front_left_inch_to_mm_and_below() {
        let g: Vec<P> = SHAFT.iter().map(|p| (-p.0 / 25.4 + 3.0, -p.1 / 25.4)).collect();
        let o = profile(&doc(chain(&g)), &Opts { front: Front::Left, scale: 25.4, ..opts() }).unwrap();
        same(&o.pts, &WANT);
    }

    /// A ball nose of radius 5, a cylinder, a 3 mm fillet into a shoulder and a 2 mm outside corner radius.
    #[test] fn arcs_stay_arcs() {
        let g = vec![Geo::Arc { c: (-5.0, 0.0), r: 5.0, start: 0.0, end: 90.0 }, ln((-5.0, 5.0), (-17.0, 5.0)),
            Geo::Arc { c: (-17.0, 8.0), r: 3.0, start: 180.0, end: 270.0 }, ln((-20.0, 8.0), (-20.0, 13.0)),
            Geo::Arc { c: (-22.0, 13.0), r: 2.0, start: 0.0, end: 90.0 }, ln((-22.0, 15.0), (-30.0, 15.0))];
        let o = profile(&doc(g), &opts()).unwrap();
        same(&o.pts, &[(0.0, 0.0, 0, 0.0), (10.0, -5.0, 3, 5.0), (10.0, -17.0, 0, 0.0), (16.0, -20.0, 2, 3.0), (26.0, -20.0, 0, 0.0), (30.0, -22.0, 3, 2.0), (30.0, -30.0, 0, 0.0)]);
        // The generator takes it, and its text reads back to the same numbers.
        let t = to_text(&o.pts, 4);
        assert_eq!(t.lines().nth(1).unwrap(), "10 -5 G03 R5");
        assert_eq!(t.lines().nth(3).unwrap(), "16 -20 G02 R3");
    }

    #[test] fn grooves_are_passed_over_or_kept() {
        let g = chain(&[(0.0, 10.0), (-10.0, 10.0), (-10.0, 7.0), (-13.0, 7.0), (-13.0, 10.0), (-20.0, 10.0), (-25.0, 8.0), (-35.0, 14.0), (-40.0, 14.0)]);
        let o = profile(&doc(g.clone()), &opts()).unwrap();
        // The cone from 8 to 14 over 10 mm passes radius 10 after 3.3333 mm.
        same(&o.pts, &[(20.0, 0.0, 0, 0.0), (20.0, -28.333333, 0, 0.0), (28.0, -35.0, 0, 0.0), (28.0, -40.0, 0, 0.0)]);
        assert_eq!(o.bridged.len(), 2);
        assert!((o.bridged[0].0 + 10.0).abs() < 1e-3 && (o.bridged[0].1 + 13.0).abs() < 1e-3 && (o.bridged[0].2 - 14.0).abs() < 1e-3);
        assert!((o.bridged[1].0 + 20.0).abs() < 1e-3 && (o.bridged[1].1 + 28.3333).abs() < 1e-3 && (o.bridged[1].2 - 16.0).abs() < 1e-3);
        let k = profile(&doc(g), &Opts { bridge: false, ..opts() }).unwrap();
        assert_eq!(k.pts.len(), 9); assert!(k.bridged.is_empty());
    }

    /// A section with a counterbore, a blind bottom, the outside and the edges seen across the bore.
    #[test] fn bore_from_a_section() {
        let mut g = chain(&[(0.0, 20.0), (-2.0, 18.0), (-12.0, 18.0), (-12.0, 13.0), (-30.0, 13.0), (-30.0, 0.0)]);
        g.extend(chain(&[(0.0, 20.0), (0.0, 25.0), (-50.0, 25.0), (-50.0, 0.0)]));
        g.push(ln((-12.0, 13.0), (-12.0, 0.0))); g.push(ln((-2.0, 18.0), (-2.0, 0.0)));
        let o = profile(&doc(g.clone()), &Opts { bore: true, prebore: Some(12.0), ..opts() }).unwrap();
        same(&o.pts, &[(40.0, 0.0, 0, 0.0), (36.0, -2.0, 0, 0.0), (36.0, -12.0, 0, 0.0), (26.0, -12.0, 0, 0.0), (26.0, -30.0, 0, 0.0)]);
        // A larger hole already there ends the profile where the bore meets it.
        let o = profile(&doc(g.clone()), &Opts { bore: true, prebore: Some(30.0), ..opts() }).unwrap();
        same(&o.pts, &[(40.0, 0.0, 0, 0.0), (36.0, -2.0, 0, 0.0), (36.0, -12.0, 0, 0.0), (30.0, -12.0, 0, 0.0)]);
        assert_eq!(profile(&doc(g), &opts()).unwrap().pts.len(), 2); // outside: plain 50 mm bar
        // A through bore with a recess whose edges are drawn across it: passed over, not taken for the bottom.
        let mut g = chain(&[(0.0, 10.0), (-20.0, 10.0), (-20.0, 13.0), (-24.0, 13.0), (-24.0, 10.0), (-40.0, 10.0)]);
        g.extend(chain(&[(0.0, 10.0), (0.0, 25.0), (-40.0, 25.0), (-40.0, 10.0)]));
        g.push(ln((-20.0, 13.0), (-20.0, 0.0))); g.push(ln((-24.0, 13.0), (-24.0, 0.0)));
        let o = profile(&doc(g), &Opts { bore: true, ..opts() }).unwrap();
        same(&o.pts, &[(20.0, 0.0, 0, 0.0), (20.0, -40.0, 0, 0.0)]);
        assert_eq!(o.bridged.len(), 1); assert!((o.bridged[0].2 - 26.0).abs() < 1e-3);
    }

    #[test] fn stop_and_gap_and_refusals() {
        let o = profile(&doc(chain(&SHAFT)), &Opts { stop: Some(16.0), ..opts() }).unwrap();
        same(&o.pts, &[WANT[0], WANT[1], WANT[2], WANT[3], (38.0, -16.0, 0, 0.0)]);
        let mut g = chain(&SHAFT); g.push(ln((20.0, 5.0), (30.0, 5.0)));
        assert!(profile(&doc(g), &opts()).unwrap_err().contains("Nothing is drawn"));
        assert!(profile(&doc(vec![Geo::Circle { c: (0.0, 0.0), r: 3.0 }]), &opts()).is_err());
        assert!(profile(&doc(vec![ln((0.0, 0.0), (0.0, 9.0))]), &opts()).is_err());
        assert!(profile(&doc(chain(&[(0.0, -3.0), (-5.0, 9.0), (-9.0, 9.0)])), &opts()).unwrap_err().contains("centreline"));
    }

    /// Random lines and arcs: the profile must equal a brute-force envelope sampled along Z, and with
    /// grooves passed over it must be the running maximum of that envelope.
    #[test] fn against_brute_force() {
        let mut s = 12345u64;
        let mut rnd = |a: f64, b: f64| { s = s.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); a + (b - a) * ((s >> 33) as f64 / (1u64 << 31) as f64) };
        for case in 0..300 {
            let mut g = vec![ln((-50.0, 1.0), (0.0, 1.0))]; // a floor, so that there is no gap
            for _ in 0..6 { let (a, b) = ((rnd(-50.0, 0.0), rnd(1.0, 30.0)), (rnd(-50.0, 0.0), rnd(1.0, 30.0))); g.push(ln(a, b)); }
            for _ in 0..5 { let r = rnd(2.0, 9.0); let c = (rnd(-41.0, -9.0), rnd(12.0, 25.0)); let s0 = rnd(0.0, 360.0); g.push(Geo::Arc { c, r, start: s0, end: (s0 + rnd(20.0, 340.0)) % 360.0 }); }
            let d = doc(g);
            let all: Vec<Prim> = d.items.iter().flat_map(|i| prims(&i.geo)).collect();
            let brute = |x: f64| all.iter().flat_map(|p| intersections(p, &Prim::Seg { a: (x, 0.0), b: (x, 100.0) })).map(|q| q.1).fold(f64::MIN, f64::max);
            for bridge in [false, true] {
                let o = profile(&d, &Opts { bridge, centre: Some(0.0), ..opts() }).unwrap();
                let seg: Vec<(P, P)> = o.pts.windows(2).map(|w| ((w[0].z, w[0].dia / 2.0), (w[1].z, w[1].dia / 2.0))).collect();
                let val = |x: f64| { let i = seg.iter().position(|(a, b)| a.0 >= x && b.0 <= x && a.0 - b.0 > 1e-9).unwrap(); let (a, b) = seg[i]; let q = o.pts[i + 1];
                    if q.kind == 0 { a.1 + (b.1 - a.1) * (x - a.0) / (b.0 - a.0) }
                    else { let ((cr, cz), _) = crate::gcode::lathe_arc_centre((a.1, a.0), (b.1, b.0), q.r, q.kind == 3).unwrap(); let h = (q.r * q.r - (x - cz).powi(2)).max(0.0).sqrt(); if q.kind == 3 { cr + h } else { cr - h } } };
                // An even grid, and both sides of every end, arc top and crossing, so that no peak is missed.
                let mut xs: Vec<f64> = (0..4000).map(|k| -(k as f64 + 0.37) * 50.0 / 4000.0).collect();
                let mut sp: Vec<f64> = all.iter().flat_map(|p| bounds(p)).map(|q| q.0).collect();
                for a in 0..all.len() { for b in a + 1..all.len() { sp.extend(intersections(&all[a], &all[b]).iter().map(|q| q.0)); } }
                for x in sp { xs.push(x - 1e-7); xs.push(x + 1e-7); }
                xs.retain(|x| *x < -1e-6 && *x > -50.0 + 1e-6);
                xs.sort_by(|a, b| b.total_cmp(a));
                let mut run = f64::MIN;
                for x in xs {
                    let b = brute(x); run = run.max(b);
                    let (g, want) = (val(x), if bridge { run } else { b });
                    // Within 1e-4 of an upright step both sides are right.
                    let step = o.pts.windows(2).any(|w| (w[0].z - w[1].z).abs() < 1e-9 && (w[0].z - x).abs() < 1e-4);
                    assert!((g - want).abs() < 2e-3 || step, "case {case} bridge {bridge} x {x}: {g} against {want}");
                }
                if bridge { for w in o.pts.windows(2) { assert!(w[1].dia >= w[0].dia - 1e-6 && w[1].z <= w[0].z + 1e-9); } }
            }
        }
    }
}
