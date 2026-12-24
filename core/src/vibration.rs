//! Vibration check (parity row U27): acceleration samples from any sensor (a phone's
//! motion sensor, an accelerometer or a data logger's CSV), the overall level in a
//! frequency band as acceleration and velocity RMS, the largest peaks, and the
//! change against a baseline taken the same way. Also the sine relations between
//! acceleration, velocity and displacement for a typed frequency and amplitude.
//!
//! Sources (docs/sources.md, section "Vibration"):
//! * Sine relations: for x = D sin(2 pi f t), v = 2 pi f D, a = (2 pi f)^2 D (peak
//!   values); RMS = peak / sqrt 2; peak to peak = 2 peak. Printed with worked
//!   examples by The Modal Shop ("why shake at 159.2 Hz") and Newport (vibration
//!   unit conversion), see docs/sources.md.
//! * Standard gravity g = 9.80665 m/s2 (3rd CGPM, 1901; NIST SP 330).
//! * Spectrum: the Hann-windowed amplitude spectrum of `chatter::amplitude_spectrum`
//!   (a sine of amplitude A reads A at its bin). Energy in a band from such a
//!   spectrum: sum of A^2 / 2 over the bins, divided by the window's equivalent
//!   noise bandwidth, 1.5 bins for Hann [HARRIS] F. J. Harris, Proc. IEEE 66(1),
//!   1978, table 1; [HEINZEL] G. Heinzel, A. Ruediger, R. Schilling, "Spectrum and
//!   spectral density estimation by the DFT", 2002.
//! * Averaging: Welch's method, power spectra of equal segments averaged
//!   [WELCH] P. D. Welch, IEEE Trans. Audio Electroacoust. 15(2), 1967 (here with
//!   no overlap).

use std::f64::consts::PI;
use crate::chatter::{amplitude_spectrum, pow2_floor};

/// Standard acceleration of gravity, m/s2.
pub const G0: f64 = 9.80665;
/// Equivalent noise bandwidth of the Hann window, in bins [HARRIS][HEINZEL].
pub const HANN_ENBW: f64 = 1.5;

/// Convert a sinusoidal vibration amplitude at frequency `f` (Hz) from one quantity to
/// another. Codes: 0 acceleration peak (m/s2), 1 acceleration RMS (m/s2), 2 acceleration
/// peak (g), 3 acceleration RMS (g), 4 velocity peak (mm/s), 5 velocity RMS (mm/s),
/// 6 velocity peak (in/s), 7 velocity RMS (in/s), 8 displacement peak (um),
/// 9 displacement peak to peak (um), 10 displacement peak to peak (mil, 0.001 in).
pub fn sine_vib(value: f64, from: f64, f: f64, to: f64) -> f64 {
    if !(f > 0.0) || !value.is_finite() { return f64::NAN; }
    let w = 2.0 * PI * f;
    let s2 = 2f64.sqrt();
    // to acceleration peak, m/s2
    let a = match from as i32 {
        0 => value, 1 => value * s2, 2 => value * G0, 3 => value * s2 * G0,
        4 => value / 1000.0 * w, 5 => value * s2 / 1000.0 * w, 6 => value * 0.0254 * w, 7 => value * s2 * 0.0254 * w,
        8 => value * 1e-6 * w * w, 9 => value / 2.0 * 1e-6 * w * w, 10 => value / 2.0 * 25.4e-6 * w * w,
        _ => return f64::NAN,
    };
    match to as i32 {
        0 => a, 1 => a / s2, 2 => a / G0, 3 => a / s2 / G0,
        4 => a / w * 1000.0, 5 => a / w * 1000.0 / s2, 6 => a / w / 0.0254, 7 => a / w / 0.0254 / s2,
        8 => a / (w * w) * 1e6, 9 => 2.0 * a / (w * w) * 1e6, 10 => 2.0 * a / (w * w) / 25.4e-6,
        _ => f64::NAN,
    }
}

/// RMS of samples about their mean.
pub fn rms_about_mean(x: &[f64]) -> f64 {
    if x.len() < 2 { return f64::NAN; }
    let m = x.iter().sum::<f64>() / x.len() as f64;
    (x.iter().map(|v| (v - m) * (v - m)).sum::<f64>() / x.len() as f64).sqrt()
}

/// Segment length for the averaged spectrum: the largest power of two not above
/// `n` and not above `max_seg`.
pub fn welch_segment(n: usize, max_seg: usize) -> usize { pow2_floor(n.min(max_seg)) }

/// Averaged (Welch, no overlap) Hann amplitude spectrum: the RMS over segments of
/// each bin's amplitude, so a steady sine of amplitude A still reads A.
pub fn welch_amplitude(x: &[f64], seg: usize) -> Vec<f64> {
    if seg < 8 || x.len() < seg { return vec![]; }
    let k = x.len() / seg;
    let mut acc = vec![0.0; seg / 2];
    for s in 0..k {
        let m = amplitude_spectrum(&x[s * seg..(s + 1) * seg]);
        for (a, v) in acc.iter_mut().zip(&m) { *a += v * v; }
    }
    acc.into_iter().map(|p| (p / k as f64).sqrt()).collect()
}

/// Acceleration RMS (input units) and velocity RMS (mm/s, input in m/s2) in the band
/// fmin..fmax from a Hann amplitude spectrum with bin spacing df.
pub fn band_rms(mag: &[f64], df: f64, fmin: f64, fmax: f64) -> (f64, f64) {
    if mag.is_empty() || !(df > 0.0) { return (f64::NAN, f64::NAN); }
    let (mut pa, mut pv) = (0.0, 0.0);
    for (k, a) in mag.iter().enumerate().skip(1) {
        let f = k as f64 * df;
        if f < fmin || f > fmax { continue; }
        pa += a * a / 2.0;
        let v = a / (2.0 * PI * f) * 1000.0;
        pv += v * v / 2.0;
    }
    ((pa / HANN_ENBW).sqrt(), (pv / HANN_ENBW).sqrt())
}

/// Change of a level against a baseline, in dB: 20 log10(now / base).
pub fn level_change_db(now: f64, base: f64) -> f64 {
    if !(now > 0.0 && base > 0.0) { return f64::NAN; }
    20.0 * (now / base).log10()
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64, t: f64) { assert!((a - b).abs() <= t, "{a} vs {b}"); }

    #[test] fn sine_relations() {
        // At 159.15 Hz (w = 1000 rad/s) 1 m/s2 peak = 1 mm/s peak = 1 um peak.
        let f = 1000.0 / (2.0 * PI);
        close(sine_vib(1.0, 0.0, f, 4.0), 1.0, 1e-12);
        close(sine_vib(1.0, 0.0, f, 8.0), 1.0, 1e-12);
        // 1 g peak at 100 Hz: velocity peak 9.80665 / (2 pi 100) m/s = 15.608 mm/s.
        close(sine_vib(1.0, 2.0, 100.0, 4.0), 15.6075, 1e-3);
        // round trips through every code
        for q in 0..11 { close(sine_vib(sine_vib(3.7, 5.0, 47.0, q as f64), q as f64, 47.0, 5.0), 3.7, 1e-12); }
        assert!(sine_vib(1.0, 0.0, 0.0, 4.0).is_nan());
        // The Modal Shop: at 159.2 Hz, 9.81 m/s2 is 9.81 mm/s and 9.81 um.
        close(sine_vib(9.81, 0.0, 159.2, 4.0), 9.81, 0.01);
        close(sine_vib(9.81, 0.0, 159.2, 8.0), 9.81, 0.01);
        // Newport (V = 61.4 A / f, in/s and g) and The Modal Shop: 1 g at 61.4 Hz is 1 in/s.
        close(sine_vib(1.0, 2.0, 61.4, 6.0), 1.0, 0.001);
    }

    #[test] fn band_rms_of_a_sine() {
        // 2 m/s2 peak at 50 Hz, fs 1000 Hz, off a bin centre: RMS 1.4142 m/s2,
        // velocity RMS 2 / (2 pi 50) / sqrt 2 * 1000 = 4.5016 mm/s.
        let fs = 1000.0; let n = 16384;
        let x: Vec<f64> = (0..n).map(|i| 0.3 + 2.0 * (2.0 * PI * 50.3 * i as f64 / fs).sin()).collect();
        let seg = welch_segment(n, 4096); assert_eq!(seg, 4096);
        let m = welch_amplitude(&x, seg);
        let (a, v) = band_rms(&m, fs / seg as f64, 2.0, 400.0);
        close(a, 2f64.sqrt(), 0.02);
        close(v, 2.0 / (2.0 * PI * 50.3) / 2f64.sqrt() * 1000.0, 0.07);
        close(rms_about_mean(&x), 2f64.sqrt(), 0.01);
    }

    #[test] fn level_change() {
        close(level_change_db(2.0, 1.0), 6.0206, 1e-4);
        assert!(level_change_db(0.0, 1.0).is_nan());
    }
}
