//! Job time and quote (feature idea 16): machine time for a batch from setup and
//! cycle times, its cost at an hourly rate, and a price from a markup or a margin.
//! Shop arithmetic; the rates, times and percentages are the user's own.
//!
//! Definitions (docs/sources.md, section "Job time and quote"):
//! * Batch time = setup + quantity made x cycle time; setup is spread over the batch,
//!   so the cost per part falls as the quantity rises.
//! * Quantity made with a scrap allowance s (%): the good quantity / (1 - s / 100),
//!   rounded up to whole parts.
//! * Markup is profit as a share of cost: price = cost (1 + m / 100).
//!   Margin is profit as a share of price: price = cost / (1 - m / 100).

/// Parts to make for `good` good parts with a scrap allowance `scrap_pct` (0..<100 %).
pub fn parts_to_make(good: f64, scrap_pct: f64) -> f64 {
    if !(good > 0.0) || !(0.0..100.0).contains(&scrap_pct) { return f64::NAN; }
    let n = good / (1.0 - scrap_pct / 100.0);
    // a whole part, without turning 10.000000001 into 11
    (n - 1e-9).ceil().max(good.ceil())
}

/// Minutes for a batch of one operation: setup + quantity x cycle.
pub fn batch_minutes(setup_min: f64, cycle_min: f64, qty: f64) -> f64 {
    if !(setup_min >= 0.0 && cycle_min >= 0.0 && qty >= 0.0) { return f64::NAN; }
    setup_min + qty * cycle_min
}

/// Cost of a batch of one operation at `rate_h` per hour.
pub fn batch_cost(setup_min: f64, cycle_min: f64, qty: f64, rate_h: f64) -> f64 {
    if !(rate_h >= 0.0) { return f64::NAN; }
    batch_minutes(setup_min, cycle_min, qty) / 60.0 * rate_h
}

/// Price from a cost: `kind` 0 markup on cost, 1 margin on price (pct below 100).
pub fn price_from_cost(cost: f64, pct: f64, kind: f64) -> f64 {
    if !(cost >= 0.0) || !pct.is_finite() { return f64::NAN; }
    if kind as i32 == 1 { if pct >= 100.0 { f64::NAN } else { cost / (1.0 - pct / 100.0) } } else { cost * (1.0 + pct / 100.0) }
}

/// The markup (kind 0) or margin (kind 1) in % that a price gives on a cost.
pub fn pct_from_price(cost: f64, price: f64, kind: f64) -> f64 {
    if !(cost > 0.0 && price > 0.0) { return f64::NAN; }
    if kind as i32 == 1 { (price - cost) / price * 100.0 } else { (price - cost) / cost * 100.0 }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn close(a: f64, b: f64) { assert!((a - b).abs() < 1e-9, "{a} vs {b}"); }
    #[test] fn quote() {
        close(parts_to_make(100.0, 0.0), 100.0);
        close(parts_to_make(100.0, 5.0), 106.0); // 105.26 -> 106
        close(parts_to_make(90.0, 10.0), 100.0); // exactly 100, not 101
        close(batch_minutes(60.0, 4.5, 100.0), 510.0);
        close(batch_cost(60.0, 4.5, 100.0, 90.0), 765.0);
        close(price_from_cost(100.0, 25.0, 0.0), 125.0);
        close(price_from_cost(100.0, 20.0, 1.0), 125.0);
        close(pct_from_price(100.0, 125.0, 0.0), 25.0);
        close(pct_from_price(100.0, 125.0, 1.0), 20.0);
        assert!(price_from_cost(100.0, 100.0, 1.0).is_nan());
        assert!(parts_to_make(10.0, 100.0).is_nan());
    }
}
