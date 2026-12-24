//! Your own cuts against the table (feature idea 22): a correction to a published
//! speed or feed from the cuts a shop has logged as good.
//!
//! The method, on purpose small enough to check by hand (docs/sources.md, "Your own numbers"):
//! * Each good cut gives a ratio: what was used / what the table says for that same cut.
//!   A ratio beyond 2 or under 1/2 is counted as 2 or 1/2, so a typing slip cannot carry the result.
//! * A cut counts more the closer it is to the job in hand: `weight`.
//! * The table counts as `PRIOR` cuts at a ratio of 1. The correction is the weighted
//!   geometric mean of all of them: exp(sum(w ln r) / (PRIOR + sum(w))).
//!   This is the mean of a normal posterior for ln r when the table's own uncertainty
//!   is as large as that of a mean of `PRIOR` cuts. With no cuts it is exactly 1,
//!   with one it moves a third of the way, with many it goes to what the shop does.
//! * It never leaves 0.6 to 1.6 of the table.

/// How many good cuts the published table is worth.
pub const PRIOR: f64 = 2.0;
/// The correction stays between these.
pub const LIMITS: (f64, f64) = (0.6, 1.6);

/// How much one logged cut counts: 1 for a good cut and a half for a usable one; half on
/// another (or an unnamed) machine; full for a tool within a fifth of the diameter, half down to half or up
/// to twice the diameter, nothing beyond. A diameter of 0 on either side means it does not matter (turning).
pub fn weight(d: f64, d_log: f64, same_machine: bool, usable_only: bool) -> f64 {
    let q = if d > 0.0 && d_log > 0.0 { (d / d_log).min(d_log / d) } else if d == 0.0 || d_log == 0.0 { 1.0 } else { return 0.0 };
    let size = if q >= 0.8 - 1e-9 { 1.0 } else if q >= 0.5 - 1e-9 { 0.5 } else { 0.0 };
    size * if same_machine { 1.0 } else { 0.5 } * if usable_only { 0.5 } else { 1.0 }
}

/// The correction factor from (ratio, weight) pairs; pairs that make no sense are left out.
/// Returns the factor and the total weight behind it.
pub fn correction(cuts: &[(f64, f64)]) -> (f64, f64) {
    let (mut s, mut w) = (0.0, 0.0);
    for &(r, k) in cuts {
        if !(r > 0.0 && r.is_finite() && k > 0.0 && k.is_finite()) { continue; }
        s += k * r.clamp(0.5, 2.0).ln(); w += k;
    }
    ((s / (PRIOR + w)).exp().clamp(LIMITS.0, LIMITS.1), w)
}

/// Is a planned cut at or near one that failed? Speed and feed both at least 90 % of the failed
/// ones; a value not logged (NaN or 0) is not held against it, but one of the two must be known.
pub fn near_failure(v: f64, f: f64, v_bad: f64, f_bad: f64) -> bool {
    let known = |x: f64| x.is_finite() && x > 0.0;
    if !known(v_bad) && !known(f_bad) { return false; }
    (!known(v_bad) || v >= 0.9 * v_bad) && (!known(f_bad) || f >= 0.9 * f_bad)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn near(a: f64, b: f64) { assert!((a - b).abs() < 1e-9, "{a} {b}"); }

    #[test]
    fn no_cuts_is_the_table() { let (f, w) = correction(&[]); near(f, 1.0); near(w, 0.0); near(correction(&[(f64::NAN, 1.0), (-1.0, 1.0), (1.3, 0.0)]).0, 1.0); }

    #[test]
    fn by_hand() {
        // One cut at 1.331 x the table: a third of the way in the logarithm, 1.1.
        near(correction(&[(1.331, 1.0)]).0, 1.1);
        // Two at 1.21: half way, 1.1. Two of half weight: a third.
        near(correction(&[(1.21, 1.0); 2]).0, 1.1);
        near(correction(&[(1.331, 0.5); 2]).0, 1.1);
        // Faster and slower by the same factor cancel.
        near(correction(&[(1.25, 1.0), (0.8, 1.0)]).0, 1.0);
        near(correction(&[(1.25, 1.0), (0.8, 1.0)]).1, 2.0);
    }

    #[test]
    fn goes_to_the_shops_own_number_and_stays_in_the_limits() {
        assert!((correction(&[(1.3, 1.0); 200]).0 - 1.3).abs() < 0.005);
        near(correction(&[(1.9, 1.0); 500]).0, 1.6);
        near(correction(&[(0.1, 1.0); 500]).0, 0.6);
        // A slip of a factor of 100 moves it no more than a ratio of 2 would.
        near(correction(&[(100.0, 1.0)]).0, 2f64.powf(1.0 / 3.0));
    }

    #[test]
    fn always_between_the_table_and_the_cuts() {
        let mut x = 7u64;
        let mut rnd = || { x = x.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); (x >> 33) as f64 / (1u64 << 31) as f64 };
        for _ in 0..2000 {
            let n = 1 + (rnd() * 8.0) as usize;
            let c: Vec<(f64, f64)> = (0..n).map(|_| (0.6 + rnd(), 0.1 + rnd())).collect();
            let lo = c.iter().map(|x| x.0).fold(1.0, f64::min); let hi = c.iter().map(|x| x.0).fold(1.0, f64::max);
            let f = correction(&c).0; assert!(f >= lo - 1e-12 && f <= hi + 1e-12);
        }
    }

    #[test]
    fn weights() {
        near(weight(10.0, 10.0, true, false), 1.0); near(weight(10.0, 8.0, true, false), 1.0); near(weight(8.0, 10.0, true, true), 0.5);
        near(weight(10.0, 6.0, true, false), 0.5); near(weight(10.0, 6.0, false, true), 0.125); near(weight(10.0, 4.0, true, false), 0.0);
        near(weight(0.0, 50.0, false, false), 0.5); near(weight(f64::NAN, 5.0, true, false), 0.0);
    }

    #[test]
    fn failures() {
        assert!(near_failure(100.0, 0.1, 100.0, 0.1)); assert!(near_failure(91.0, 0.2, 100.0, 0.1));
        assert!(!near_failure(80.0, 0.1, 100.0, 0.1)); assert!(!near_failure(100.0, 0.05, 100.0, 0.1));
        assert!(near_failure(100.0, 0.05, 100.0, f64::NAN)); assert!(!near_failure(100.0, 0.05, f64::NAN, 0.0));
    }
}
