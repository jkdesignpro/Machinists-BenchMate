//! Cutting data and tool lists out of tool makers' tables: a CSV or pasted table, or the text of a
//! PDF page with its positions. The table is found, its columns are recognised from their headings
//! (English, with the common German, French, Italian and Spanish terms) and each row becomes one or
//! more records: material, diameter or diameter range, cutting speed and feed with the maker's own
//! range. Nothing is guessed silently: the page shows the table with the meaning given to each
//! column, and the user can change it before anything is kept.
//!
//! No maker's data is in here; the tests use made-up tables in the layouts makers use.

/// Text on a page: left edge, baseline (up), width, height. Text standing on its side has a height below
/// zero: then `y` is its lower end, `w` its thickness and `-h` its length up the page.
#[derive(Clone, Debug, PartialEq)]
pub struct Item { pub page: usize, pub x: f64, pub y: f64, pub w: f64, pub h: f64, pub s: String }

#[derive(Clone, Debug, Default, PartialEq)]
pub struct Grid { pub page: usize, pub head: Vec<String>, pub rows: Vec<Vec<String>>,
    /// Where the columns and rows are on the page (left and right; baseline and height). Empty for a text table.
    pub xs: Vec<(f64, f64)>, pub ys: Vec<(f64, f64)>,
    /// The heading says that the values are cutting speeds, with a material over each column: true for SFM.
    pub speeds: Option<bool> }

/// What a column holds.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Role { Skip, Material, Iso, Vc, Fz, Fn, Rpm, Vf, Ap, Ae, Dia, Teeth, Part, Shank, FluteLen, Oal, Radius, Quantity }
pub const ROLES: [(Role, &str); 18] = [(Role::Skip, "skip"), (Role::Material, "material"), (Role::Iso, "iso"), (Role::Vc, "vc"), (Role::Fz, "fz"), (Role::Fn, "fn"), (Role::Rpm, "rpm"), (Role::Vf, "vf"),
    (Role::Ap, "ap"), (Role::Ae, "ae"), (Role::Dia, "dia"), (Role::Teeth, "z"), (Role::Part, "part"), (Role::Shank, "shank"), (Role::FluteLen, "lcf"), (Role::Oal, "oal"), (Role::Radius, "cr"), (Role::Quantity, "quantity")];
pub fn role_name(r: Role) -> &'static str { ROLES.iter().find(|x| x.0 == r).unwrap().1 }
pub fn role_from(s: &str) -> Role { ROLES.iter().find(|x| x.1 == s).map(|x| x.0).unwrap_or(Role::Skip) }

/// A column: its role and, when its heading names one, the diameter (or range) it is for.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Col { pub role: Role, pub dlo: f64, pub dhi: f64 }

/// A value as makers print it: `nom` when one figure stands out, `lo` and `hi` when a range is given.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Val { pub nom: f64, pub lo: f64, pub hi: f64 }
const NONE: Val = Val { nom: f64::NAN, lo: f64::NAN, hi: f64::NAN };
impl Val { pub fn is_some(&self) -> bool { self.nom.is_finite() || self.lo.is_finite() || self.hi.is_finite() } }

#[derive(Clone, Debug, PartialEq)]
pub struct Rec {
    pub material: String, pub iso: String, pub part: String, pub dlo: f64, pub dhi: f64, pub teeth: f64,
    pub vc: Val, pub fz: Val, pub fnn: Val, pub rpm: Val, pub vf: Val, pub ap: String, pub ae: String,
    pub shank: f64, pub lcf: f64, pub oal: f64, pub cr: f64,
}

// ---------------------------------------------------------------- numbers

fn is_dash(c: char) -> bool { matches!(c, '-' | '\u{2010}'..='\u{2015}' | '\u{2212}' | '\u{2500}' | '~' | '\u{223c}' | '\u{301c}') }

/// One number: `0.07`, `0,07`, `.0005`, `1/4`, `1 1/2`, `1-1/4`, with a trailing inch mark or unit allowed.
/// `1,200` with exactly three digits after the comma and a non-zero whole part is read as a thousand.
pub fn number(s: &str) -> Option<f64> {
    let t: String = s.trim().chars().filter(|c| !matches!(c, '"' | '\u{201d}' | '\u{201c}' | '\u{2033}' | '\u{d8}' | '\u{f8}' | '\u{2300}' | '&' | '*' | '\u{2020}')).collect();
    let mut t = t.trim();
    for u in ["mm", "in.", "in", "sfm", "m/min", "rpm", "ipt", "ipm", "ipr", "dia.", "dia", "hrc", "hb"] {
        if t.len() > u.len() && t.is_char_boundary(t.len() - u.len()) && t[t.len() - u.len()..].eq_ignore_ascii_case(u) { t = t[..t.len() - u.len()].trim(); break; }
    }
    if t.is_empty() { return None; }
    if let Some((a, b)) = t.split_once('/') {
        let den: f64 = b.trim().parse().ok().filter(|d: &f64| *d > 0.0)?;
        let a = a.trim();
        let (whole, num) = match a.rfind(|c: char| c == ' ' || c == '-') { Some(i) => (a[..i].trim().parse::<f64>().ok()?, a[i + 1..].trim().parse::<f64>().ok()?), None => (0.0, a.parse::<f64>().ok()?) };
        return Some(whole + num / den).filter(|v| v.is_finite());
    }
    let ok = |c: char| c.is_ascii_digit() || c == '.' || c == ',';
    if !t.chars().all(ok) || !t.chars().any(|c| c.is_ascii_digit()) { return None; }
    let v = match (t.matches(',').count(), t.contains('.')) {
        (0, _) => t.to_string(),
        (_, true) => t.replace(',', ""),
        (1, false) => { let (a, b) = t.split_once(',').unwrap(); if b.len() == 3 && !a.is_empty() && a.trim_start_matches('0') != "" { t.replace(',', "") } else { t.replace(',', ".") } }
        _ => t.replace(',', ""),
    };
    v.parse::<f64>().ok().filter(|x| x.is_finite())
}

/// A cell: `90`, `175 - 350`, `250-180`, `90 (40 - 140)`, `<220`, `max. 220`, `0,01 -0,03`.
pub fn value(s: &str) -> Option<Val> {
    let t: String = s.trim().chars().map(|c| if is_dash(c) { '-' } else { c }).collect();
    let t = t.trim();
    if t.is_empty() { return None; }
    if let Some(i) = t.find(['(', '[']) {
        let inner = t[i + 1..].trim_end_matches([')', ']', ' ']);
        let (nom, r) = (number(&t[..i])?, value(inner)?);
        return Some(if r.lo.is_finite() && r.hi.is_finite() { Val { nom, ..r } } else { Val { nom, ..NONE } });
    }
    let low = t.to_ascii_lowercase();
    for p in ["<=", "<", "\u{2264}", "max.", "max", "up to", "bis"] { if let Some(r) = low.strip_prefix(p) { return number(r).map(|v| Val { hi: v, ..NONE }); } }
    for p in [">=", ">", "\u{2265}", "min.", "min", "from", "ab "] { if let Some(r) = low.strip_prefix(p) { return number(r).map(|v| Val { lo: v, ..NONE }); } }
    if let Some(v) = number(t) { return Some(Val { nom: v, ..NONE }); }
    let sep = low.replace(" to ", "-").replace("..", "-").replace(" bis ", "-");
    for (i, c) in sep.char_indices().skip(1) {
        if c != '-' { continue; }
        if let (Some(a), Some(b)) = (number(&sep[..i]), number(sep[i + 1..].trim_start_matches('-'))) { return Some(Val { nom: f64::NAN, lo: a.min(b), hi: a.max(b) }); }
    }
    None
}

// ---------------------------------------------------------------- columns

fn norm(s: &str) -> String {
    let mut o = String::from(" ");
    for c in s.to_lowercase().chars() {
        let c = match c { '\u{e4}' => 'a', '\u{f6}' => 'o', '\u{fc}' => 'u', '\u{e9}' | '\u{e8}' | '\u{ea}' => 'e', '\u{e0}' => 'a', '\u{f3}' | '\u{f2}' => 'o', '\u{b7}' | '\u{2022}' => ' ', c => c };
        if c.is_alphanumeric() || c == '/' || c == '\u{f8}' || c == '\u{2300}' { o.push(c); } else if !o.ends_with(' ') { o.push(' '); }
    }
    if !o.ends_with(' ') { o.push(' '); }
    o
}

/// What a heading means.
pub fn role_of(head: &str) -> Role {
    let h = norm(head);
    let any = |l: &[&str]| l.iter().any(|k| h.contains(k));
    if any(&["price", "preis", "prix", "prezzo", "stock ", "hardness", "harte", "tensile", "zugfest", "vdi", " neck ", "below shank", " reach ", "tolerance", "toleranz"]) { return Role::Skip; }
    // Units decide before words: mm/min holds "m/min", and "feed" alone says little.
    if any(&["mm/min", " ipm ", " in/min", " vf ", "inch/min", "feed rate mm/min", "vorschubgeschw"]) { return Role::Vf; }
    if any(&[" rpm ", " 1/min ", " u/min ", " min 1 ", "drehzahl", "spindle speed"]) || h.trim() == "n" { return Role::Rpm; }
    if any(&["mm/tooth", "/tooth", " ipt ", " fz ", "chip load", "chipload", "per tooth", "mm/z", "in/z", "zahnvorschub", " clpt ", "mm/zahn", "mm/dent", "per flute"]) { return Role::Fz; }
    if any(&["mm/rev", " ipr ", "in/rev", "/rev ", "per rev", " mm/u ", " mm/tr ", " fn ", " mm/giro", " f mm "]) { return Role::Fn; }
    if any(&[" sfm ", " m/min ", " vc ", "cutting speed", "surface speed", "schnittgeschw", "vitesse de coupe", "velocita di taglio", "velocidad de corte", "sf/min", "ft/min", "surface feet"]) { return Role::Vc; }
    if any(&["order", "part no", "part number", " art ", "artikel", "article", " edp", "bestell", " sku ", " item", " cat ", "catalog", "tool no", "product", " code", "reference"]) { return Role::Part; }
    if any(&["shank", "schaft", " sfdm ", " dcon ", " dmm ", " d2 "]) { return Role::Shank; }
    if any(&["flute length", "length of cut", " lcf ", " apmx ", " loc ", "schneidenlange", "cutting length", " l2 "]) { return Role::FluteLen; }
    if any(&["overall", " oal ", "gesamtlange", "total length", " l1 "]) { return Role::Oal; }
    if any(&["corner rad", "eckenrad", " radius ", " re ", " cr ", "rayon"]) { return Role::Radius; }
    if any(&[" ap ", "axial", "depth of cut", " doc ", "stepdown", "schnitttiefe"]) { return Role::Ap; }
    if any(&[" ae ", "radial", "width of cut", " woc ", "stepover", "schnittbreite"]) { return Role::Ae; }
    if any(&["flutes", "no of teeth", "number of teeth", " z ", " nof ", " zefp ", "zahne", " teeth ", " fl "]) { return Role::Teeth; }
    if any(&["iso group", " iso ", "material group", "materialgruppe"]) { return Role::Iso; }
    if any(&["material", "werkstoff", "workpiece", "matiere", "materiale"]) { return Role::Material; }
    if any(&["diameter", " dia ", " \u{f8}", " \u{2300}", "durchmesser", "diametre", "diametro", " d1 ", " dc ", " dcx ", " d "]) { return Role::Dia; }
    if any(&["feed", "vorschub", "avance", "avanzamento"]) { return Role::Fz; }
    if any(&["speed"]) { return Role::Vc; }
    Role::Skip
}

/// A diameter or diameter range named in a heading: `Drill Dia. Ø3.0 - Ø6.0`, `1/4" DIA`, `up to 1/4" Dia.`, `Ø 6`, `12`.
/// `bare` allows a plain number with no word or mark, for a heading row known to hold sizes.
pub fn dia_of(head: &str, bare: bool) -> Option<(f64, f64)> {
    let h = norm(head);
    let marked = head.contains(['\u{d8}', '\u{f8}', '\u{2300}', '"', '\u{201d}', '\u{2033}']) || [" dia ", "diam", "durchm"].iter().any(|k| h.contains(k));
    if !marked && !bare { return None; }
    if ["shank", "schaft"].iter().any(|k| h.contains(k)) { return None; }
    // Keep only what can be part of a size, one space elsewhere.
    let low: String = head.to_lowercase().replace(" to ", " - ").replace(" bis ", " - ").chars().map(|c| if is_dash(c) { '-' } else { c }).collect();
    let upto = low.contains("up to") || low.contains('<') || low.contains('\u{2264}');
    let mut nums: Vec<f64> = vec![];
    let mut words: Vec<String> = vec![String::new()];
    for c in low.chars() { if c.is_ascii_digit() || matches!(c, '.' | ',' | '/') { words.last_mut().unwrap().push(c); } else { if !words.last().unwrap().is_empty() { words.push(String::new()); } if c == '-' { *words.last_mut().unwrap() = "-".into(); words.push(String::new()); } } }
    let words: Vec<String> = words.into_iter().map(|w| w.trim_matches(|c| c == '.' || c == ',').to_string()).filter(|w| !w.is_empty()).collect();
    let mut i = 0;
    while i < words.len() {
        let w = &words[i];
        if w == "-" || w == "/" { i += 1; continue; }
        // "1 1/2" and "1-1/2"
        let next = words.get(i + 1).map(|n| if n == "-" { (words.get(i + 2), 2) } else { (Some(n), 1) });
        if let (Ok(a), Some((Some(f), step))) = (w.parse::<u32>(), next) { if f.contains('/') && !w.contains('/') { if let Some(v) = number(f) { if v < 1.0 && a >= 1 { nums.push(a as f64 + v); i += step + 1; continue; } } } }
        if let Some(v) = number(w) { if v > 0.0 { nums.push(v); } }
        i += 1;
    }
    match nums.len() { 1 if upto => Some((f64::NAN, nums[0])), 1 => Some((nums[0], nums[0])), 2 if nums[1] >= nums[0] => Some((nums[0], nums[1])), _ => None }
}

/// Is the text a name of a cutting quantity on its own (a row label such as `Vc, SFM`)?
/// What a row label such as Vc, fz or RPM stands for.
pub fn quantity(s: &str) -> Option<Role> {
    if s.len() > 24 || value(s).is_some() { return None; }
    let r = match s.trim().to_lowercase().trim_matches('.') { "pm" | "rprn" | "rpn" => Role::Rpm, _ => role_of(s) };
    if matches!(r, Role::Vc | Role::Fz | Role::Fn | Role::Rpm | Role::Vf | Role::Ap | Role::Ae) { Some(r) } else { None }
}

/// ISO 513 workpiece group (P, M, K, N, S, H) from a material's name, or "" when unclear.
pub fn iso_of(name: &str) -> &'static str {
    let h = norm(name);
    let any = |l: &[&str]| l.iter().any(|k| h.contains(k));
    let hrc = h.find("hrc").and_then(|i| { let rest: String = h[i + 3..].chars().skip_while(|c| *c == ' ').take_while(|c| c.is_ascii_digit()).collect(); let before: String = h[..i].trim_end().chars().rev().take_while(|c| c.is_ascii_digit()).collect::<String>().chars().rev().collect(); rest.parse::<f64>().ok().or(before.parse::<f64>().ok()) });
    // European steel and alloy numbers (EN 10027-2 and the DIN 17007 groups it came from): 1.4301, 3.4365, 2.4668.
    let b = name.as_bytes();
    for i in 0..b.len().saturating_sub(5) {
        let digit = |k: usize| b.get(k).is_some_and(|c| c.is_ascii_digit());
        if digit(i) && b[i + 1] == b'.' && (i + 2..i + 6).all(digit) && !digit(i + 6) && (i == 0 || !(digit(i - 1) || b[i - 1] == b'.')) {
            let g = match (b[i], b[i + 2]) { (b'0', b'6'..=b'8') => "K", (b'1', b'4') => "M", (b'1', _) => "P", (b'2', b'4') | (b'3', b'7') => "S", (b'2' | b'3', _) => "N", _ => "" };
            if !g.is_empty() { return g; }
        }
    }
    if any(&["alumin", " alu ", "brass", "messing", "copper", "kupfer", "bronze", "magnes", "plastic", "kunststoff", "non ferrous", "nonferrous", "acetal", "nylon", " wood", "zinc", " 6061", " 7075", " 6082", " 6063", " 5083", " 2024", " 7050", " c360", "laiton", "cuivre", "ottone", "graphite", "acrylic", "composite"]) { return "N"; }
    if any(&["titan", "inconel", "nickel", "hastelloy", "waspaloy", "hrsa", "superalloy", "super alloy", "heat resist", "monel", "cobalt chrome", "warmfest", "high temp"]) { return "S"; }
    if any(&["cast iron", "gusseisen", "grey iron", "gray iron", "ductile", "nodular", "malleable", " ggg", " gg ", "fonte", "ghisa", "fundicion"]) { return "K"; }
    if hrc.is_some_and(|v| v >= 45.0) || any(&["hardened", "gehartet", "trempe"]) { return "H"; }
    if any(&["stainless", "rostfrei", "inox", "austenit", "duplex", " 304", " 316", " 303", "17 4", "15 5", "martensit", "ferritic"]) { return "M"; }
    if any(&["steel", "stahl", "acier", "acciaio", "acero", " 1018", " 1045", " 4140", " 12l14"]) { return "P"; }
    ""
}

/// Recognise the columns. Also returns whether the table looks to be in inches (None = not clear).
pub fn guess(g: &Grid) -> (Vec<Col>, Option<bool>) {
    let n = g.head.len().max(g.rows.iter().map(|r| r.len()).max().unwrap_or(0));
    let head = |i: usize| g.head.get(i).map(|s| s.as_str()).unwrap_or("");
    let cells = |i: usize| g.rows.iter().filter_map(move |r| r.get(i)).map(|s| s.trim()).filter(|s| !s.is_empty() && *s != "-");
    let mut cols: Vec<Col> = (0..n).map(|i| Col { role: role_of(head(i)), dlo: f64::NAN, dhi: f64::NAN }).collect();
    if let Some(inch) = g.speeds { for c in cols.iter_mut() { c.role = Role::Vc; } return (cols, Some(inch)); }
    let numeric: Vec<bool> = (0..n).map(|i| { let (a, b) = cells(i).fold((0, 0), |(a, b), s| (a + usize::from(value(s).is_some()), b + 1)); b > 0 && a * 2 > b }).collect();
    // Medians, for headings that do not say enough.
    let med = |i: usize| -> f64 { let mut v: Vec<f64> = cells(i).filter_map(value).map(|v| if v.nom.is_finite() { v.nom } else if v.hi.is_finite() { v.hi } else { v.lo }).collect(); if v.is_empty() { return f64::NAN; } v.sort_by(f64::total_cmp); v[v.len() / 2] };
    let mut assumed = vec![false; n];
    for i in 0..n {
        let h = head(i).to_string();
        // Row labels: a column of names such as Vc, Fz, RPM.
        let q = cells(i).filter(|s| quantity(s).is_some()).count();
        if q >= 2 && q * 10 >= cells(i).count() * 6 { cols[i].role = Role::Quantity; continue; }
        let measures = matches!(cols[i].role, Role::Vc | Role::Fz | Role::Fn | Role::Rpm | Role::Vf);
        // A diameter in the heading of a speed or feed column.
        if numeric[i] && !matches!(cols[i].role, Role::Part | Role::Shank | Role::Radius | Role::FluteLen | Role::Oal) {
            if let Some((a, b)) = dia_of(&h, false) {
                if !measures && med(i) < a.max(b) * 0.5 { cols[i].role = Role::Fz; assumed[i] = true; }
                if matches!(cols[i].role, Role::Vc | Role::Fz | Role::Fn | Role::Rpm | Role::Vf) { cols[i].dlo = a; cols[i].dhi = b; }
            }
        }
    }
    // Bare sizes as headings (6 8 10 12): three or more in a row, rising, over much smaller values or beside row labels.
    let quant = cols.iter().any(|c| c.role == Role::Quantity);
    // "Drill diameter 3.0": the size is the last word.
    let size = |k: usize| { let h = head(k); let tail = h.split_whitespace().last().unwrap_or(""); if quant && h.len() > tail.len() && number(tail).is_some() { dia_of(tail, true) } else if h.chars().filter(|c| c.is_alphabetic()).count() <= 12 { dia_of(h, true) } else { None } };
    let mut i = 0;
    while i < n {
        let mut j = i; let mut last = 0.0;
        while j < n && numeric[j] { match size(j) { Some((a, b)) if a.is_finite() && a > last && b >= a => { last = a; j += 1; } _ => break } }
        if j >= i + 3 && (quant || (i..j).all(|k| med(k) < size(k).unwrap().0 * 0.5)) {
            for k in i..j { let (a, b) = size(k).unwrap(); assumed[k] = !quant && !matches!(cols[k].role, Role::Fn | Role::Fz) || assumed[k]; cols[k] = Col { role: if quant { Role::Skip } else if cols[k].role == Role::Fn { Role::Fn } else { Role::Fz }, dlo: a, dhi: b }; }
        }
        i = j.max(i + 1);
    }
    // A heading over a group stands over one of its columns: the others are what that one is. With none, the
    // words of the whole table decide between per rev and per tooth.
    let feed = |c: &Col| matches!(c.role, Role::Fn | Role::Fz);
    let words = norm(&g.head.join(" ")); let has = |l: &[&str]| l.iter().any(|k| words.contains(k));
    let rev = has(&["mm/rev", " ipr ", "in/rev", "per rev", " mm/u ", " drill", "bohrer", "reamer", "turning"]) && !has(&["mm/tooth", "/tooth", " ipt ", " fz ", "per tooth", "mm/z", "in/z"]);
    for i in 0..n { if !assumed[i] { continue; }
        let run = |v: &mut dyn Iterator<Item = usize>| v.take_while(|&k| feed(&cols[k]) && cols[k].dhi.is_finite()).find(|&k| !assumed[k]).map(|k| (k.abs_diff(i), cols[k].role));
        let near = [run(&mut (0..i).rev()), run(&mut (i + 1..n))].into_iter().flatten().min_by_key(|x| x.0);
        if let Some((_, r)) = near { cols[i].role = r; } else if rev { cols[i].role = Role::Fn; }
    }
    // Texts: the material is the text column whose cells name materials best.
    if !cols.iter().any(|c| c.role == Role::Material) {
        let score = |i: usize| cells(i).filter(|s| !iso_of(s).is_empty()).count();
        if let Some(b) = (0..n).filter(|&i| !numeric[i] && matches!(cols[i].role, Role::Skip | Role::Iso)).max_by_key(|&i| (score(i), n - i)) { if score(b) * 3 >= cells(b).count().max(1) { cols[b].role = Role::Material; } }
    }
    for i in 0..n {
        let letters = cells(i).filter(|s| s.len() <= 4 && s.chars().next().is_some_and(|c| "PMKNSH".contains(c)) && s.chars().skip(1).all(|c| c.is_ascii_digit() || c == '.')).count();
        if letters > 0 && letters * 10 >= cells(i).count() * 6 && cols[i].role != Role::Quantity { cols[i].role = Role::Iso; }
        // A material heading over numbers is not a material.
        if cols[i].role == Role::Material && numeric[i] { cols[i].role = Role::Skip; }
        if numeric[i] && cols[i].role == Role::Iso { cols[i].role = Role::Skip; }
    }
    // Diameters that are no numbers: something else.
    for i in 0..n { if cols[i].role == Role::Dia && cells(i).all(|s| dia_of(s, true).is_none()) { cols[i].role = Role::Skip; } }
    // One column each for the row's own facts.
    for r in [Role::Material, Role::Iso, Role::Dia, Role::Teeth, Role::Shank, Role::FluteLen, Role::Oal, Role::Radius] { let mut seen = false; for c in cols.iter_mut() { if c.role == r { if seen { c.role = Role::Skip; } seen = true; } } }
    let all = norm(&(g.head.join(" ") + " " + &g.rows.iter().flatten().filter(|s| quantity(s).is_some()).cloned().collect::<Vec<_>>().join(" ")));
    let inch = [" sfm ", " ipt ", " ipr ", " ipm ", "in/rev", "in/min", " inch", "in/tooth", "sf/min"].iter().any(|k| all.contains(k)) || g.head.iter().any(|h| h.contains(['"', '\u{201d}', '\u{2033}']));
    let mm = [" mm", " m/min "].iter().any(|k| all.contains(k));
    (cols, if inch != mm { Some(inch) } else { None })
}

/// The records of a table with the columns as given.
pub fn records(g: &Grid, cols: &[Col]) -> Vec<Rec> {
    let mut out: Vec<Rec> = vec![];
    let find = |r: Role| cols.iter().position(|c| c.role == r);
    let (cm, ci, cd, cq) = (find(Role::Material), find(Role::Iso), find(Role::Dia), find(Role::Quantity));
    let cell = |row: &Vec<String>, i: Option<usize>| i.and_then(|i| row.get(i)).map(|s| s.trim().to_string()).filter(|s| s != "-").unwrap_or_default();
    let one = |row: &Vec<String>, r: Role| find(r).and_then(|i| row.get(i)).and_then(|s| number(s)).unwrap_or(f64::NAN);
    let blank = || Rec { material: String::new(), iso: String::new(), part: String::new(), dlo: f64::NAN, dhi: f64::NAN, teeth: f64::NAN, vc: NONE, fz: NONE, fnn: NONE, rpm: NONE, vf: NONE, ap: String::new(), ae: String::new(), shank: f64::NAN, lcf: f64::NAN, oal: f64::NAN, cr: f64::NAN };
    let put = |rec: &mut Rec, r: Role, s: &str| -> bool {
        let v = value(s);
        match r { Role::Ap => { rec.ap = s.trim().into(); return false; } Role::Ae => { rec.ae = s.trim().into(); return false; } _ => {} }
        let Some(v) = v else { return false };
        match r { Role::Vc => rec.vc = v, Role::Fz => rec.fz = v, Role::Fn => rec.fnn = v, Role::Rpm => rec.rpm = v, Role::Vf => rec.vf = v, _ => return false }
        true
    };
    let useful = |r: &Rec| r.vc.is_some() || r.fz.is_some() || r.fnn.is_some() || r.rpm.is_some() || r.vf.is_some() || !r.part.is_empty() || r.oal.is_finite() || r.lcf.is_finite();
    let (mut mat, mut iso) = (String::new(), String::new());
    if let Some(q) = cq {
        // Rows are quantities, columns are diameters: a block runs until a quantity comes round again.
        let dc: Vec<usize> = (0..cols.len()).filter(|&i| cols[i].dhi.is_finite()).collect();
        let mut block: Vec<Rec> = vec![]; let mut seen: Vec<Role> = vec![];
        // "feed" alone: per rev in a table for drills or turning.
        let per_rev = { let h = norm(&g.head.join(" ")); [" drill", "bohr", "foret", "turning", "mm/r ", "reamer"].iter().any(|k| h.contains(k)) };
        let kind = |s: &str| quantity(s).map(|r| if r == Role::Fz && per_rev && matches!(norm(s).trim(), "feed" | "vorschub" | "avance" | "avanzamento") { Role::Fn } else { r });
        // The first label starts every block: with one of the others unread, a block must not run on into the next material.
        let start = g.rows.iter().find_map(|row| kind(&cell(row, Some(q))));
        for row in &g.rows {
            // The name is taken even when the label beside it could not be read.
            let m = cell(row, cm); if !m.is_empty() { mat = m; } let m = cell(row, ci); if !m.is_empty() { iso = m; }
            let Some(r) = kind(&cell(row, Some(q))) else { continue };
            if seen.contains(&r) || (Some(r) == start && !seen.is_empty()) { out.append(&mut block); seen.clear(); }
            seen.push(r);
            if block.is_empty() { block = dc.iter().map(|&i| Rec { dlo: cols[i].dlo, dhi: cols[i].dhi, ..blank() }).collect(); }
            for (b, &i) in block.iter_mut().zip(&dc) { put(b, r, &cell(row, Some(i))); if b.material.is_empty() { b.material = mat.clone(); } if b.iso.is_empty() { b.iso = iso.clone(); } }
        }
        out.append(&mut block);
    } else {
        for row in &g.rows {
            // A material or group cell left empty means the same as the row above.
            let m = cell(row, cm); if !m.is_empty() { mat = m; }
            let m = cell(row, ci); if !m.is_empty() { iso = m; }
            let mut base = Rec { material: mat.clone(), iso: iso.clone(), part: cols.iter().enumerate().filter(|c| c.1.role == Role::Part).map(|c| cell(row, Some(c.0))).find(|s| !s.is_empty()).unwrap_or_default(), teeth: one(row, Role::Teeth), shank: one(row, Role::Shank), lcf: one(row, Role::FluteLen), oal: one(row, Role::Oal), cr: one(row, Role::Radius), ..blank() };
            if let Some(v) = cd.and_then(|i| row.get(i)).and_then(|s| dia_of(s, true)) { base.dlo = v.0; base.dhi = v.1; }
            // Values with no diameter of their own hold for every diameter in the row.
            let mut groups: Vec<((f64, f64), Rec)> = vec![];
            let mut any = false;
            for (i, c) in cols.iter().enumerate() { if !c.dhi.is_finite() && matches!(c.role, Role::Vc | Role::Fz | Role::Fn | Role::Rpm | Role::Vf | Role::Ap | Role::Ae) {
                let s = cell(row, Some(i));
                // Speeds side by side for different materials: the material is in the heading.
                if cm.is_none() && c.role == Role::Vc && (g.speeds.is_some() || cols.iter().filter(|k| k.role == Role::Vc).count() > 1) { let mut r = base.clone(); if put(&mut r, c.role, &s) { r.material = g.head.get(i).cloned().unwrap_or_default(); out.push(r); } continue; }
                any |= put(&mut base, c.role, &s);
            } }
            for (i, c) in cols.iter().enumerate() { if c.dhi.is_finite() {
                let key = (c.dlo, c.dhi);
                let k = groups.iter().position(|x| x.0 .1 == key.1 && (x.0 .0 == key.0 || (x.0 .0.is_nan() && key.0.is_nan()))).unwrap_or_else(|| { groups.push((key, Rec { dlo: key.0, dhi: key.1, ..base.clone() })); groups.len() - 1 });
                if !put(&mut groups[k].1, c.role, &cell(row, Some(i))) && groups[k].1.dhi != key.1 { groups.remove(k); }
            } }
            if groups.is_empty() { if any || useful(&base) { out.push(base); } } else { out.extend(groups.into_iter().map(|g| g.1).filter(|r| r.fz.is_some() || r.fnn.is_some() || r.vf.is_some() || (r.vc.is_some() && !cols.iter().any(|c| matches!(c.role, Role::Fz | Role::Fn | Role::Vf))))); }
        }
    }
    out.retain(useful);
    for r in out.iter_mut() { let i = r.iso.chars().next().filter(|c| "PMKNSH".contains(*c)); r.iso = match i { Some(c) => c.to_string(), None => iso_of(&r.material).to_string() }; }
    out
}

// ---------------------------------------------------------------- text tables

/// A table typed, pasted or read from a CSV file: tab, semicolon, comma or bar between cells.
/// Lines above the first line with two or more values are headings and are joined per column.
pub fn from_text(text: &str) -> Option<Grid> {
    let text = text.trim_start_matches('\u{feff}');
    let lines: Vec<&str> = text.lines().filter(|l| !l.trim().is_empty()).collect();
    if lines.is_empty() { return None; }
    let count = |d: char| lines.iter().filter(|l| l.contains(d)).count() * 2 >= lines.len();
    // A comma is the separator only when no better one is there: it is also a decimal sign.
    let d = if count('\t') { '\t' } else if count(';') { ';' } else if count('|') { '|' } else if count(',') { ',' } else { return None };
    let split = |l: &str| -> Vec<String> {
        let (mut v, mut c, mut q) = (vec![], String::new(), false);
        let mut it = l.chars().peekable();
        while let Some(ch) = it.next() {
            if ch == '"' && (q || c.trim().is_empty()) { if q && it.peek() == Some(&'"') { c.push('"'); it.next(); } else { q = !q; } }
            else if ch == d && !q { v.push(c.trim().to_string()); c.clear(); } else { c.push(ch); }
        }
        v.push(c.trim().to_string()); v
    };
    let mut rows: Vec<Vec<String>> = lines.iter().map(|l| split(l)).filter(|r| r.iter().any(|c| !c.is_empty()) && !r.iter().all(|c| c.is_empty() || c.chars().all(|x| x == '-' || x == ':'))).collect();
    if d == '|' { for r in rows.iter_mut() { if r.first().is_some_and(|c| c.is_empty()) { r.remove(0); } if r.last().is_some_and(|c| c.is_empty()) { r.pop(); } } }
    let n = rows.iter().map(|r| r.len()).max().unwrap_or(0);
    if n < 2 { return None; }
    for r in rows.iter_mut() { r.resize(n, String::new()); }
    // A row of sizes under or beside a diameter heading is still a heading.
    let vals = |r: &Vec<String>| r.iter().filter(|c| value(c).is_some()).count();
    let mut h = rows.iter().position(|r| vals(r) >= 2 || (n == 2 && vals(r) >= 1)).unwrap_or(rows.len());
    if h < rows.len() && sizes_row(&rows, h, false) { h += 1; }
    let mut head = vec![String::new(); n];
    for r in &rows[..h] {
        let mut carry = String::new();
        for (i, c) in r.iter().enumerate() { if !c.is_empty() { carry = c.clone(); } let spans = c.is_empty() && !carry.is_empty() && h > 1 && dia_of(&carry, false).is_some(); if !c.is_empty() || spans { if !head[i].is_empty() { head[i].push(' '); } head[i].push_str(&carry); } }
    }
    Some(Grid { page: 0, head, rows: rows[h..].to_vec(), ..Default::default() })
}

/// Is row `k` a row of sizes over the values below it (rising, and much larger than those values)?
/// `named`: ISO or Material stands just above it, in the middle of a heading of two lines.
fn sizes_row(rows: &[Vec<String>], k: usize, named: bool) -> bool {
    let v: Vec<(usize, f64)> = rows[k].iter().enumerate().filter_map(|(i, c)| dia_of(c, true).filter(|d| d.0.is_finite()).map(|d| (i, d.0))).collect();
    // Two sizes are enough beside the words ISO or Material, which stand in a heading only.
    let named = named || rows[k].iter().any(|c| matches!(role_of(c), Role::Iso | Role::Material));
    if v.len() < (if named { 2 } else { 3 }) || !v.windows(2).all(|w| w[1].1 > w[0].1) { return false; }
    let marked = named || rows[k].iter().any(|c| dia_of(c, false).is_some() || c.contains('/'));
    let mut small = 0; let mut n = 0;
    for r in rows.iter().skip(k + 1).take(8) { for &(i, d) in &v { if let Some(x) = r.get(i).and_then(|c| value(c)) { n += 1; let x = if x.nom.is_finite() { x.nom } else { x.hi }; if x < d * 0.5 { small += 1; } } } }
    // Alternate rows of rpm and feed: sizes between the two.
    let named = rows[k + 1..].iter().take(4).filter(|r| r.iter().any(|c| quantity(c).is_some())).count() >= 2 && v.len() >= 4 && small * 3 >= n;
    n > 0 && (small == n || named || (marked && rows[k + 1..].iter().take(4).any(|r| r.iter().any(|c| quantity(c).is_some()))))
}

// ---------------------------------------------------------------- PDF tables

struct Cell { x0: f64, x1: f64, s: String }
struct Line { y: f64, h: f64, cells: Vec<Cell> }

/// Lines of cells from the text of one page: pieces closer than about a letter's width belong together.
fn lines_of(items: &[&Item], apart: bool) -> Vec<Line> {
    let mut v: Vec<&Item> = items.iter().copied().filter(|i| !i.s.trim().is_empty() && i.h > 0.0).collect();
    v.sort_by(|a, b| b.y.total_cmp(&a.y).then(a.x.total_cmp(&b.x)));
    let mut rows: Vec<(f64, f64, Vec<&Item>)> = vec![];
    for it in v {
        match rows.iter_mut().rev().take(4).find(|r| (r.0 - it.y).abs() <= 0.35 * r.1.min(it.h).max(0.5 * it.h)) { Some(r) => r.2.push(it), None => rows.push((it.y, it.h, vec![it])) }
    }
    rows.into_iter().map(|(y, h, mut v)| {
        v.sort_by(|a, b| a.x.total_cmp(&b.x));
        let mut cells: Vec<Cell> = vec![];
        for it in v {
            // A run with wide blanks inside is several cells.
            let n = it.s.chars().count().max(1) as f64; let cw = it.w / n;
            let mut pos = 0usize;
            let chars: Vec<char> = it.s.chars().collect();
            while pos < chars.len() {
                while pos < chars.len() && chars[pos] == ' ' { pos += 1; }
                let st = pos; let mut sp = 0;
                while pos < chars.len() && sp < 3 { if chars[pos] == ' ' { sp += 1; } else { sp = 0; } pos += 1; }
                let s: String = chars[st..pos].iter().collect(); let s = s.trim_end().to_string();
                if s.is_empty() { continue; }
                let (x0, x1) = (it.x + st as f64 * cw, it.x + (st + s.chars().count()) as f64 * cw);
                match cells.last_mut() {
                    Some(l) if !apart && x0 - l.x1 <= 0.45 * it.h => { if x0 - l.x1 > 0.12 * it.h && !l.s.ends_with(' ') { l.s.push(' '); } l.s.push_str(&s); l.x1 = l.x1.max(x1); }
                    _ => cells.push(Cell { x0, x1, s }),
                }
            }
        }
        Line { y, h, cells }
    }).collect()
}

/// The tables on the pages: runs of lines that share columns of values, with their headings.
pub fn from_items(items: &[Item]) -> Vec<Grid> { tables(items, false) }
/// The same for pieces that were already told apart on a picture: none are joined again.
pub fn from_pieces(items: &[Item]) -> Vec<Grid> { tables(items, true) }
fn tables(items: &[Item], apart: bool) -> Vec<Grid> {
    let mut out = vec![];
    let mut pages: Vec<usize> = items.iter().map(|i| i.page).collect(); pages.sort(); pages.dedup();
    for pg in pages {
        let its: Vec<&Item> = items.iter().filter(|i| i.page == pg).collect();
        let lines = lines_of(&its, apart); let side = side_labels(&its);
        let vals = |l: &Line| l.cells.iter().filter(|c| value(&c.s).is_some()).count();
        let mut k = 0;
        while k < lines.len() {
            if vals(&lines[k]) < 2 { k += 1; continue; }
            // The body: lines with values, with a few lines without between them and no large gap.
            let mut body = vec![k]; let mut j = k + 1; let mut miss = 0;
            let gap = |a: usize, b: usize| lines[a].y - lines[b].y;
            let mut step = f64::NAN;
            while j < lines.len() {
                let g = gap(*body.last().unwrap(), j);
                if g > (if step.is_finite() { 3.2 * step } else { 6.0 * lines[k].h }).max(3.0 * lines[k].h) { break; }
                if vals(&lines[j]) >= 2 && shares(&lines[*body.last().unwrap()], &lines[j]) { if !step.is_finite() || g > step * 0.5 { step = g; } body.push(j); miss = 0; } else { miss += 1; if miss > 8 { break; } }
                j += 1;
            }
            // Loose figures in the text above are not the start of the table.
            if body.len() >= 2 && vals(&lines[k]) * 2 < vals(&lines[body[1]]) { k += 1; continue; }
            let last = *body.last().unwrap();
            if body.len() >= 2 { if let Some(g) = grid(&lines, k, &body, pg, &side) { out.push(g); } } else if let Some(g) = one_row(&lines, k, pg) { out.push(g); }
            k = last + 1;
        }
    }
    out
}

/// Do two lines have at least half of their values in the same columns?
fn shares(a: &Line, b: &Line) -> bool {
    let v = |l: &Line| l.cells.iter().filter(|c| value(&c.s).is_some()).map(|c| (c.x0, c.x1)).collect::<Vec<_>>();
    let (va, vb) = (v(a), v(b));
    let hit = vb.iter().filter(|b| va.iter().any(|a| a.0 < b.1 && b.0 < a.1)).count();
    hit * 2 >= va.len().min(vb.len())
}

/// Split `items` (centres, in order) into runs, one for each of the `labels` (centres, in the same order), so that
/// each label stands as near as possible to the middle of its run. An item may be left out at the cost `skip`.
/// Gives the label of each item and the mean miss.
fn share_out(items: &[f64], labels: &[f64], skip: f64) -> Option<(Vec<Option<usize>>, f64)> {
    let (n, m) = (items.len(), labels.len());
    if m == 0 || m > n || n > 400 || m * n * n > 4_000_000 { return None; }
    let miss = |a: usize, b: usize, l: usize| ((items[a] + items[b - 1]) / 2.0 - labels[l]).abs();
    // best[l][e]: the first l labels over the first e items; where the last run starts, or usize::MAX for an item left out.
    let mut best = vec![vec![(f64::INFINITY, 0usize); n + 1]; m + 1]; best[0][0].0 = 0.0;
    for l in 0..=m { for e in 1..=n {
        let mut b = (best[l][e - 1].0 + skip, usize::MAX);
        if l > 0 { for a in l - 1..e { let c = best[l - 1][a].0 + miss(a, e, l - 1); if c < b.0 { b = (c, a); } } }
        best[l][e] = b;
    } }
    let cost = best[m][n].0; if !cost.is_finite() { return None; }
    let mut of = vec![None; n]; let (mut l, mut e, mut left) = (m, n, 0);
    while e > 0 { let a = best[l][e].1; if a == usize::MAX { e -= 1; left += 1; continue; } l -= 1; for o in &mut of[a..e] { *o = Some(l); } e = a; }
    Some((of, (cost - if left > 0 { skip * left as f64 } else { 0.0 }) / m as f64))
}

/// Something that can name a row, not a dash or a bit of a rule.
fn names_it(s: &str) -> bool { value(s).is_none() && s.chars().any(|c| c.is_alphanumeric() || c == '?') }

struct Label { x0: f64, x1: f64, mid: f64, s: String }

/// Labels standing on their side, two lines of one label joined.
fn side_labels(items: &[&Item]) -> Vec<Label> {
    let mut v: Vec<&Item> = items.iter().copied().filter(|i| i.h < 0.0 && !i.s.trim().is_empty()).collect();
    v.sort_by(|a, b| a.x.total_cmp(&b.x).then(b.y.total_cmp(&a.y)));
    // Pieces of one line, one above the other, are joined first.
    let mut runs: Vec<(f64, f64, f64, f64, String)> = vec![]; // x, w, low, high, text
    for it in v {
        let (lo, hi) = (it.y, it.y - it.h);
        match runs.iter_mut().find(|r| (r.0 - it.x).abs() < 0.4 * it.w && (lo - r.3).abs().min((r.2 - hi).abs()) < 0.6 * it.w) {
            Some(r) => { if lo >= r.2 { r.4.push(' '); r.4.push_str(it.s.trim()); } else { r.4 = format!("{} {}", it.s.trim(), r.4); } r.2 = r.2.min(lo); r.3 = r.3.max(hi); }
            None => runs.push((it.x, it.w, lo, hi, it.s.trim().to_string())),
        }
    }
    let mut out: Vec<Label> = vec![];
    for (x, w, lo, hi, s) in runs {
        let mid = (lo + hi) / 2.0;
        match out.iter_mut().find(|l| x - l.x1 < 0.7 * w && x > l.x0 && (l.mid - mid).abs() < w) { Some(l) => { l.x1 = x + w; l.s.push(' '); l.s.push_str(&s); } None => out.push(Label { x0: x, x1: x + w, mid, s }) }
    }
    out
}

/// Names that stand beside several rows (on their side, or in the middle of them) or run over two lines are given to
/// the rows they belong to. `loose`: the lines between the rows; `bodies`: the baseline and height of each row.
fn place_labels(g: &mut Grid, loose: &[&Line], side: &[Label]) {
    let n = g.rows.len(); if n < 2 || g.ys.len() != n { return; }
    let mid: Vec<f64> = g.ys.iter().map(|r| r.0 + 0.35 * r.1).collect();
    let step = (mid[0] - mid[n - 1]) / (n - 1) as f64; if step <= 0.0 { return; }
    // Names in the text columns.
    for k in 0..g.xs.len() {
        let filled = g.rows.iter().filter(|r| !r[k].is_empty()).count();
        if g.rows.iter().filter(|r| value(&r[k]).is_some()).count() * 2 > filled { continue; }
        // Vc, fz, rpm: one for each row, to the row it stands nearest to.
        let q = |s: &str| s.trim().len() > 1 && quantity(s).is_some();
        if g.rows.iter().filter(|r| q(&r[k])).count() * 2 >= filled.max(1) && g.rows.iter().any(|r| q(&r[k])) {
            for c in loose.iter().flat_map(|l| l.cells.iter().map(move |c| (l.y + 0.35 * l.h, c))).filter(|(_, c)| q(&c.s) && c.x0 < g.xs[k].1 && c.x1 > g.xs[k].0) {
                if let Some(i) = (0..n).find(|&i| (mid[i] - c.0).abs() < 0.45 * step && g.rows[i][k].is_empty()) { g.rows[i][k] = c.1.s.clone(); }
            }
            continue;
        }
        let mut names: Vec<Label> = vec![]; let mut off = false;
        for (i, r) in g.rows.iter().enumerate() { if !r[k].is_empty() { names.push(Label { x0: 0.0, x1: g.ys[i].1, mid: mid[i], s: r[k].clone() }); } }
        let mut late: Vec<(usize, String)> = vec![];
        for l in loose { for c in &l.cells { if names_it(&c.s) && c.x0 < g.xs[k].1 && c.x1 > g.xs[k].0 && !(0..g.xs.len()).any(|j| j != k && c.x0 < g.xs[j].1 && c.x1 > g.xs[j].0) {
            let m = l.y + 0.35 * l.h;
            // Hardly out of line with a row that has no name yet: that row's (a page that is not quite straight).
            match (0..n).find(|&i| (mid[i] - m).abs() < 0.28 * step && g.rows[i][k].is_empty() && !late.iter().any(|t| t.0 == i)) { Some(i) => { names.push(Label { x0: 0.0, x1: l.h, mid: mid[i], s: c.s.clone() }); late.push((i, c.s.clone())); } None => { off = true; names.push(Label { x0: 0.0, x1: l.h, mid: m, s: c.s.clone() }); } }
        } } }
        for (i, t) in late { g.rows[i][k] = t; }
        if names.is_empty() || !(off || g.rows[0][k].is_empty()) { continue; }
        names.sort_by(|a, b| b.mid.total_cmp(&a.mid));
        // One name for each row: each to its own.
        let near = |m: f64| (0..n).min_by(|&a, &b| (mid[a] - m).abs().total_cmp(&(mid[b] - m).abs())).unwrap_or(0);
        if names.len() == n && names.iter().enumerate().all(|(i, l)| near(l.mid) == i) { for (r, l) in g.rows.iter_mut().zip(names) { r[k] = l.s; } continue; }
        // Lines of one name: closer than rows can be.
        let mut one: Vec<(f64, f64, f64, String)> = vec![];
        for l in names { match one.last_mut() { Some(o) if off && o.1 - l.mid <= 1.3 * l.x1 && o.1 - l.mid < 0.8 * step => { o.1 = l.mid; if !o.3.ends_with('-') { o.3.push(' '); } o.3.push_str(&l.s); } _ => one.push((l.mid, l.mid, l.x1, l.s)) } }
        let at: Vec<f64> = one.iter().map(|o| (o.0 + o.1) / 2.0).collect();
        give(g, k, &mid, step, &at, &one.iter().map(|o| o.3.clone()).collect::<Vec<_>>());
    }
    // Labels on their side, one stack at a time.
    let mut used = vec![false; side.len()];
    for a in 0..side.len() {
        if used[a] { continue; }
        let mut st: Vec<usize> = (a..side.len()).filter(|&b| !used[b] && side[b].x0 < side[a].x1 && side[a].x0 < side[b].x1).collect();
        for &b in &st { used[b] = true; }
        st.retain(|&b| side[b].mid < mid[0] + 0.6 * step && side[b].mid > mid[n - 1] - 0.6 * step);
        if st.is_empty() || st.len() > n { continue; }
        let (x0, x1) = (side[a].x0, side[a].x1);
        // Beside or in the table, not far out in the margin.
        let (left, right) = (g.xs[0].0, g.xs[g.xs.len() - 1].1); if x1 < left - 8.0 * (x1 - x0) || x0 > right { continue; }
        st.sort_by(|&p, &q| side[q].mid.total_cmp(&side[p].mid));
        let k = match (0..g.xs.len()).find(|&k| g.xs[k].0 < x1 && x0 < g.xs[k].1) {
            Some(k) if g.rows.iter().all(|r| r[k].is_empty()) => k,
            Some(_) => continue,
            None => { let k = g.xs.iter().position(|c| c.0 > x0).unwrap_or(g.xs.len()); g.xs.insert(k, (x0, x1)); g.head.insert(k, String::new()); for r in &mut g.rows { r.insert(k, String::new()); } k }
        };
        let at: Vec<f64> = st.iter().map(|&b| side[b].mid).collect();
        give(g, k, &mid, step, &at, &st.iter().map(|&b| side[b].s.clone()).collect::<Vec<_>>());
    }
}
fn give(g: &mut Grid, k: usize, mid: &[f64], step: f64, at: &[f64], names: &[String]) {
    let down = |v: &[f64]| v.iter().map(|x| -x).collect::<Vec<_>>();
    match share_out(&down(mid), &down(at), f64::INFINITY) {
        Some((of, miss)) if miss <= 0.3 * step => for (r, &l) in g.rows.iter_mut().zip(&of) { if let Some(l) = l { r[k] = names[l].clone(); } },
        _ => { // no clear middle: each name to the row nearest to it
            for r in &mut g.rows { r[k].clear(); }
            for (y, s) in at.iter().zip(names) { let i = (0..mid.len()).min_by(|&a, &b| (mid[a] - y).abs().total_cmp(&(mid[b] - y).abs())).unwrap_or(0); let c = &mut g.rows[i][k]; if !c.is_empty() { c.push(' '); } c.push_str(s); }
        }
    }
}

/// A single row of cutting speeds with the materials over the columns.
fn one_row(lines: &[Line], k: usize, page: usize) -> Option<Grid> {
    let l = &lines[k];
    let xs: Vec<(f64, f64)> = l.cells.iter().filter(|c| value(&c.s).is_some()).map(|c| (c.x0, c.x1)).collect();
    if xs.len() < 3 { return None; }
    let n = xs.len(); let mut head = vec![String::new(); n]; let mut speeds = None; let mut above = l.y; let (left, right) = (xs[0].0, xs[n - 1].1);
    let at: Vec<f64> = xs.iter().map(|x| (x.0 + x.1) / 2.0).collect();
    for u in lines[..k].iter().rev().take(8) {
        if u.y - above > 3.5 * u.h.max(l.h) { break; } above = u.y;
        if let Some(inch) = u.cells.iter().find_map(|c| { let t = c.s.to_lowercase(); if t.contains("m/min") && !t.contains("mm/min") { Some(false) } else if t.contains("sfm") || t.contains("ft/min") { Some(true) } else { None } }) { speeds = Some(inch); break; }
        if u.cells.iter().filter(|c| value(&c.s).is_some()).count() > 1 { break; }
        let over: Vec<&Cell> = u.cells.iter().filter(|c| { let m = (c.x0 + c.x1) / 2.0; m > left - l.h && m < right + l.h }).collect();
        let mids: Vec<f64> = over.iter().map(|c| (c.x0 + c.x1) / 2.0).collect();
        let sp = if n > 1 { (at[n - 1] - at[0]) / (n - 1) as f64 } else { 1.0 };
        // Over single columns where they stand close to one, over groups when they stand in the middle of several.
        let near: Vec<Option<usize>> = mids.iter().map(|m| (0..n).find(|&i| (at[i] - m).abs() < 0.3 * sp)).collect();
        let mut add = |i: usize, s: &str| { head[i] = if head[i].is_empty() { s.to_string() } else { format!("{} {}", s, head[i]) }; };
        match share_out(&at, &mids, 0.3 * sp).filter(|_| near.iter().any(|i| i.is_none())) { Some((of, miss)) if miss <= 0.3 * sp => for (i, c) in of.iter().enumerate() { if let Some(c) = c { add(i, &over[*c].s); } }, _ => for (c, i) in over.iter().zip(near) { if let Some(i) = i { add(i, &c.s); } } }
    }
    if speeds.is_none() || head.iter().filter(|h| !iso_of(h).is_empty()).count() * 2 < n { return None; }
    let row = l.cells.iter().filter(|c| value(&c.s).is_some()).map(|c| c.s.clone()).collect();
    Some(Grid { page, head, rows: vec![row], xs, ys: vec![(l.y, l.h)], speeds })
}

fn grid(lines: &[Line], first: usize, body: &[usize], page: usize, side: &[Label]) -> Option<Grid> {
    // Columns: the union of the cells of the body, cell over cell. A cell spanning several is left out first.
    let mut iv: Vec<(f64, f64)> = vec![];
    let most = body.iter().map(|&i| lines[i].cells.len()).max()?;
    for &i in body.iter().filter(|&&i| lines[i].cells.len() * 3 >= most * 2) { for c in &lines[i].cells { iv.push((c.x0, c.x1)); } }
    iv.sort_by(|a, b| a.0.total_cmp(&b.0));
    let mut cols: Vec<(f64, f64)> = vec![];
    for (a, b) in iv { match cols.last_mut() { Some(l) if a < l.1 => l.1 = l.1.max(b), _ => cols.push((a, b)) } }
    // Running text beside the table (the facing page, a column of notes) is not part of it.
    let h = lines[first].h;
    let prose = |c: &(f64, f64)| { let v: Vec<&Cell> = body.iter().flat_map(|&i| &lines[i].cells).filter(|x| x.x0 < c.1 && x.x1 > c.0).collect(); !v.is_empty() && v.iter().map(|x| x.s.chars().count()).sum::<usize>() > 20 * v.len() && v.iter().filter(|x| value(&x.s).is_some()).count() * 8 <= v.len() };
    // Nor is a stray mark between the two.
    let bare = |c: &(f64, f64)| body.iter().flat_map(|&i| &lines[i].cells).filter(|x| x.x0 < c.1 && x.x1 > c.0).all(|x| !x.s.chars().any(char::is_alphanumeric));
    while cols.len() > 2 && cols[cols.len() - 1].0 - cols[cols.len() - 2].1 > 2.5 * h && prose(&cols[cols.len() - 1]) { cols.pop(); while cols.len() > 2 && bare(&cols[cols.len() - 1]) { cols.pop(); } }
    while cols.len() > 2 && cols[1].0 - cols[0].1 > 4.0 * h && prose(&cols[0]) { cols.remove(0); }
    if cols.len() < 2 { return None; }
    // A line closer to the first row than lines of text can be is the upper half of a name beside it.
    let tight = |l: &Line| l.y - lines[first].y < 0.95 * lines[first].h.min(l.h);
    // Unless the first line holds the sizes the columns stand for: then what is close above it is heading too.
    let word = |c: &Cell| matches!(role_of(&c.s), Role::Iso | Role::Material);
    let first_rows: Vec<Vec<String>> = body.iter().take(9).map(|&i| lines[i].cells.iter().fold(vec![String::new(); cols.len()], |mut r, c| { if let Some(k) = (0..cols.len()).find(|&k| cols[k].0 < c.x1 && c.x0 < cols[k].1) { if !r[k].is_empty() { r[k].push(' '); } r[k].push_str(&c.s); } r })).collect();
    let sizes = body.len() > 2 && sizes_row(&first_rows, 0, (0..first).rev().take_while(|&i| tight(&lines[i])).any(|i| lines[i].cells.iter().any(word)));
    let tight = |l: &Line| !sizes && tight(l);
    let last = *body.last()?; let end = lines[last].y - 0.95 * lines[last].h;
    let loose: Vec<&Line> = (0..first).rev().take_while(|&i| tight(&lines[i])).chain((first..lines.len()).take_while(|&i| lines[i].y > end).filter(|i| !body.contains(i))).map(|i| &lines[i]).collect();
    // Names that stand only between the rows have a column of their own.
    let mut more: Vec<(f64, f64, usize)> = vec![];
    for c in loose.iter().flat_map(|l| &l.cells).filter(|c| names_it(&c.s) && c.x1 > cols[0].0 - 25.0 * h && c.x0 < cols[cols.len() - 1].1 + 8.0 * h && !cols.iter().any(|k| c.x0 < k.1 && k.0 < c.x1)) {
        match more.iter_mut().find(|m| c.x0 < m.1 && m.0 < c.x1) { Some(m) => { m.0 = m.0.min(c.x0); m.1 = m.1.max(c.x1); m.2 += 1; } None => more.push((c.x0, c.x1, 1)) }
    }
    for m in more { if m.2 >= 2 && !cols.iter().any(|k| m.0 < k.1 && k.0 < m.1) { cols.push((m.0, m.1)); } }
    cols.sort_by(|a, b| a.0.total_cmp(&b.0));
    let col_of = |x0: f64, x1: f64| -> Option<usize> {
        let ov = |c: &(f64, f64)| c.1.min(x1) - c.0.max(x0);
        let i = (0..cols.len()).max_by(|&a, &b| ov(&cols[a]).total_cmp(&ov(&cols[b])))?;
        if ov(&cols[i]) > 0.0 { Some(i) } else { None }
    };
    let add = |s: &mut String, t: &str| { if !s.is_empty() { s.push(' '); } s.push_str(t); };
    let n = cols.len();
    let mut rows: Vec<Vec<String>> = body.iter().map(|&i| { let mut r = vec![String::new(); n]; for c in &lines[i].cells { if let Some(k) = col_of(c.x0, c.x1) { add(&mut r[k], &c.s); } } r }).collect();
    let mut names: Vec<bool> = (0..n).map(|k| sizes && matches!(role_of(&rows[0][k]), Role::Iso | Role::Material)).collect();
    // Headings: up to eight lines above, stopping at running text, another table or a wide gap.
    let mut head: Vec<Vec<String>> = vec![];
    let width = cols[n - 1].1 - cols[0].0;
    let mut below = first;
    for i in (0..first).rev().take(8) {
        let l = &lines[i]; if tight(l) { continue; }
        if l.y - lines[below].y > 4.0 * l.h.max(lines[below].h) { break; }
        if l.cells.iter().filter(|c| value(&c.s).is_some()).count() >= 3 && !l.cells.iter().any(|c| dia_of(&c.s, false).is_some()) { break; }
        if l.cells.len() == 1 && (l.cells[0].x1 - l.cells[0].x0) > 0.6 * width && l.cells[0].s.len() > 60 { break; }
        // Text from side to side with hardly a word that names a column: a paragraph above the table.
        let long = |c: &&Cell| c.x1 - c.x0; let all: f64 = l.cells.iter().filter(|c| c.x1 > cols[0].0 && c.x0 < cols[n - 1].1).map(|c| c.x1 - c.x0).sum();
        if all > 0.6 * width && l.cells.iter().filter(|c| role_of(&c.s) != Role::Skip || dia_of(&c.s, true).is_some()).map(|c| long(&c)).sum::<f64>() < 0.4 * all && l.cells.iter().map(|c| c.s.chars().filter(|x| x.is_alphabetic()).count()).sum::<usize>() > 45 { break; }
        // One text over the names and the columns beside them, with the names' own heading below it: the title.
        if l.cells.iter().any(|c| { let hit: Vec<usize> = (0..n).filter(|&k| cols[k].0 < c.x1 && c.x0 < cols[k].1).collect(); hit.len() >= 2 && hit.iter().any(|&k| names[k]) }) { break; }
        below = i;
        let mut r = vec![String::new(); n];
        let banded = l.cells.iter().filter(|c| dia_of(&c.s, false).is_some()).count();
        let mid = |c: &Cell| (c.x0 + c.x1) / 2.0;
        if banded >= 2 && l.cells.len() < n {
            // Headings over groups of columns: each column goes to the nearest, within half the spacing.
            let sp = l.cells.windows(2).map(|w| mid(&w[1]) - mid(&w[0])).fold(f64::MAX, f64::min);
            for (k, c) in cols.iter().enumerate() {
                let m = (c.0 + c.1) / 2.0;
                if let Some(b) = l.cells.iter().min_by(|a, b| (mid(a) - m).abs().total_cmp(&(mid(b) - m).abs())) { if (mid(b) - m).abs() <= 0.55 * sp { add(&mut r[k], &b.s); } }
            }
        } else {
            for c in &l.cells {
                let hit: Vec<usize> = (0..n).filter(|&k| cols[k].0 < c.x1 && c.x0 < cols[k].1).collect();
                if hit.is_empty() { // beside its column: the nearest one within a letter or two
                    if let Some(k) = (0..n).min_by(|&a, &b| { let d = |k: usize| (cols[k].0 - c.x1).max(c.x0 - cols[k].1); d(a).total_cmp(&d(b)) }) { if (cols[k].0 - c.x1).max(c.x0 - cols[k].1) < 2.0 * l.h { add(&mut r[k], &c.s); } }
                } else { for k in hit { add(&mut r[k], &c.s); } }
            }
        }
        for k in 0..n { names[k] |= matches!(role_of(&r[k]), Role::Iso | Role::Material); }
        head.push(r);
    }
    head.reverse();
    let mut ys: Vec<(f64, f64)> = body.iter().map(|&i| (lines[i].y, lines[i].h)).collect();
    if sizes { head.push(rows.remove(0)); ys.remove(0); }
    let mut h = vec![String::new(); n];
    for r in head { for (k, s) in r.into_iter().enumerate() { if !s.is_empty() { add(&mut h[k], &s); } } }
    let mut g = Grid { page, head: h, rows, xs: cols, ys, speeds: None };
    place_labels(&mut g, &loose, side);
    Some(g)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn v(s: &str) -> (f64, f64, f64) { let x = value(s).unwrap_or(NONE); let z = |a: f64| if a.is_nan() { -1.0 } else { a }; (z(x.nom), z(x.lo), z(x.hi)) }

    #[test] fn numbers_as_printed() {
        for (s, n) in [("0.07", 0.07), ("0,07", 0.07), (".0005\"", 0.0005), ("1/4\"", 0.25), ("1 1/2", 1.5), ("1-1/4", 1.25), ("1,200", 1200.0), ("0,125", 0.125), ("24000", 24000.0), ("12,000.5", 12000.5), ("6 mm", 6.0), ("\u{d8}8", 8.0), ("350 SFM", 350.0)] {
            assert!((number(s).unwrap() - n).abs() < 1e-12, "{s}");
        }
        for s in ["", "-", "M6", "P1.1", "Steel", "3xD", "1.5D", "0,8xD"] { assert!(number(s).is_none(), "{s}"); }
        assert_eq!(v("90 (40 \u{2500} 140)"), (90.0, 40.0, 140.0));
        assert_eq!(v("175 - 350"), (-1.0, 175.0, 350.0));
        assert_eq!(v("250-180"), (-1.0, 180.0, 250.0));
        assert_eq!(v("0,01 -0,03"), (-1.0, 0.01, 0.03));
        assert_eq!(v(".0006\"-.0012\""), (-1.0, 0.0006, 0.0012));
        assert_eq!(v("<220"), (-1.0, -1.0, 220.0));
        assert_eq!(v("1/4 - 1/2"), (-1.0, 0.25, 0.5));
        assert!(value("HRc30~40").is_none() && value("16665700-A").is_none());
    }
    #[test] fn headings() {
        for (h, r) in [("Cutting Speed (m/min)", Role::Vc), ("Vf (mm/min)", Role::Vf), ("n (1/min)", Role::Rpm), ("Feed (mm/rev)", Role::Fn), ("Feed Rate (fz mm/tooth)", Role::Fz), ("SFM", Role::Vc), ("Schnittgeschwindigkeit vc (m/min)", Role::Vc),
            ("Werkstoff", Role::Material), ("Shank Diameter", Role::Shank), ("Diameter", Role::Dia), ("Flute Length", Role::FluteLen), ("Overall Length", Role::Oal), ("Order Code", Role::Part), ("Price", Role::Skip), ("ap (mm)", Role::Ap), ("Z", Role::Teeth), ("Zugfestigkeit Rm [N/mm2]", Role::Skip), ("D1 (mm)", Role::Dia), ("ULTRA-N COATED Flute Length", Role::FluteLen), ("Plain Shank Order Code", Role::Part), ("Length Below Shank", Role::Skip), ("n", Role::Rpm), ("Neck Diameter", Role::Skip)] {
            assert_eq!(role_of(h), r, "{h}");
        }
        assert_eq!(dia_of("Drill Dia. &3.0 \u{2500} &6.0", false), Some((3.0, 6.0)));
        assert_eq!(dia_of("1/4\" to 1/2\" Dia.", false), Some((0.25, 0.5)));
        assert_eq!(dia_of("1 1/4\" DIA", false), Some((1.25, 1.25)));
        assert!(dia_of("up to 1/4\" Dia.", false).unwrap().1 == 0.25);
        assert_eq!(dia_of("12", true), Some((12.0, 12.0))); assert_eq!(dia_of("12", false), None);
        for (m, i) in [("Stainless Steel (300 Series)", "M"), ("Gray Cast Iron", "K"), ("Aluminium Alloy Casting", "N"), ("Low Carbon Steel", "P"), ("Hardened Steels HRc45~55", "H"), ("Titanium", "S"), ("Alloy Steels HB225", "P"), ("Einsatzstahl", "P"), ("Rostfreier Stahl", "M"), ("Widgets", ""), ("1.4301", "M"), ("X5CrNi18-10 / 1.4301", "M"), ("42CrMo4 (1.7225)", "P"), ("3.4365", "N"), ("2.4668", "S"), ("3.7165", "S"), ("0.6025", "K"), ("11.4301", ""), ("6082-T6", "N")] { assert_eq!(iso_of(m), i, "{m}"); }
    }

    /// Material rows, speed range, chip load range per diameter (made-up numbers).
    #[test] fn material_rows_with_a_column_per_diameter() {
        let g = from_text("Material\tSFM\t1/8\" DIA\t1/4\" DIA\t1/2\" DIA\nStainless Steel (300 Series)\t170-240\t.0002\"-.0004\"\t.0005\"-.0011\"\t.0012\"-.0024\"\nTitanium\t110-160\t.0002\"-.0003\"\t.0004\"-.0009\"\t\n").unwrap();
        let (c, inch) = guess(&g);
        assert_eq!(c.iter().map(|c| c.role).collect::<Vec<_>>(), [Role::Material, Role::Vc, Role::Fz, Role::Fz, Role::Fz]);
        assert_eq!(inch, Some(true));
        let r = records(&g, &c);
        assert_eq!(r.len(), 5);
        assert!(r[1].material.starts_with("Stainless") && r[1].iso == "M" && r[1].dlo == 0.25 && r[1].vc.lo == 170.0 && r[1].vc.hi == 240.0 && r[1].fz.hi == 0.0011);
        assert!(r[4].iso == "S" && r[4].dlo == 0.25);
    }
    /// Sizes alone in the heading row, single values, metric, decimal commas, semicolons.
    #[test] fn bare_sizes_and_decimal_commas() {
        let g = from_text("Werkstoff;vc (m/min);6;8;10;12\nBaustahl;140-180;0,03;0,04;0,05;0,065\nRostfreier Stahl;60-80;0,02;0,03;0,04;0,05\n").unwrap();
        let (c, inch) = guess(&g); let r = records(&g, &c);
        assert_eq!(inch, Some(false));
        assert_eq!(r.len(), 8);
        assert!(r[3].dlo == 12.0 && r[3].fz.nom == 0.065 && r[3].vc.hi == 180.0 && r[7].iso == "M");
    }
    /// One tool per row with everything in it.
    #[test] fn tool_rows() {
        let g = from_text("Art. No.,D1 (mm),Z,Vc (m/min),n (1/min),fz (mm),Vf (mm/min),ap (mm),ae (mm)\nAB-0601,6,1,452,24000,0.100,2400,0.6,6\nAB-0802,8,2,603,24000,0.120,5760,0.8,8\n").unwrap();
        let (c, _) = guess(&g); let r = records(&g, &c);
        assert_eq!(r.len(), 2);
        assert!(r[1].part == "AB-0802" && r[1].dlo == 8.0 && r[1].teeth == 2.0 && r[1].vc.nom == 603.0 && r[1].rpm.nom == 24000.0 && r[1].fz.nom == 0.12 && r[1].vf.nom == 5760.0 && r[1].ap == "0.8" && r[1].ae == "8");
    }
    /// Quantities as row labels, diameters as columns.
    #[test] fn quantity_rows() {
        let g = from_text("ISO\t\t1/4\t3/8\t1/2\nP\tVc, SFM\t310\t310\t310\n\tFz, IPT\t0.0012\t0.0018\t0.0025\n\tn, RPM\t4730\t3150\t2360\nM\tVc, SFM\t190\t190\t190\n\tFz, IPT\t0.0010\t0.0015\t0.0020\n\tn, RPM\t2900\t1930\t1450\n").unwrap();
        let (c, inch) = guess(&g); let r = records(&g, &c);
        assert_eq!(inch, Some(true)); assert_eq!(r.len(), 6);
        assert!(r[1].iso == "P" && r[1].dlo == 0.375 && r[1].vc.nom == 310.0 && r[1].fz.nom == 0.0018 && r[5].iso == "M" && r[5].rpm.nom == 1450.0);
    }

    /// rpm and feed on alternate rows, drills, one label not readable.
    #[test] fn a_missing_label_does_not_mix_materials() {
        let g = from_text("Material\t\tDrill diameter 2\t4\t5\nSteel\trpm\t4770\t2390\t1910\n\tfeed\t0.03\t0.06\t0.08\nBrass\t?\t11940\t5970\t4770\n\tfeed\t0.05\t0.09\t0.11\nIron\trpm\t7160\t3580\t2860\n\tfeed\t0.04\t0.08\t0.1\n").unwrap();
        let (c, _) = guess(&g); let r = records(&g, &c);
        assert_eq!(r.len(), 9, "{c:?} {g:?}");
        assert!(r[1].material == "Steel" && r[1].dlo == 4.0 && r[1].rpm.nom == 2390.0 && r[1].fnn.nom == 0.06, "{:?}", r[1]);
        assert!(r[4].material == "Brass" && !r[4].rpm.is_some() && r[4].fnn.nom == 0.09); assert!(r[7].material == "Iron" && r[7].rpm.nom == 3580.0);
    }

    /// A title over the table, ISO and Material in the row of the sizes, a heading over the group of feeds.
    #[test] fn sizes_beside_the_headings_and_a_title_above() {
        for (two, up) in [(false, 0.0), (true, 0.0), (false, 5.0), (true, 5.0)] {
            let mut v = vec![]; put(&mut v, 60.0, 780.0, "EX500 solid carbide drills, page 12"); put(&mut v, 60.0, 760.0, "Cutting speed and feed, external coolant");
            put(&mut v, 210.0, 740.0, "Vc"); put(&mut v, 320.0, 740.0, "Feed (mm/rev)");
            let mut row = |y: f64, a: &[&str]| for (i, s) in a.iter().enumerate().take(if two { 5 } else { 6 }).filter(|x| !x.1.is_empty()) { put(&mut v, [60.0, 90.0, 200.0, 280.0, 340.0, 400.0][i], y, s); };
            row(730.0 + up, &["ISO", "Material"]);
            row(730.0, &["", "", "(m/min)", "\u{d8}3-6 mm", "\u{d8}6.1-10 mm", "\u{d8}10.1-16 mm"]);
            row(710.0, &["P", "Alloy steel", "78 (58-98)", "0.10", "0.16", "0.22"]); row(690.0, &["M", "Stainless steel", "42 (30-54)", "0.06", "0.09", "0.13"]); row(670.0, &["K", "Grey cast iron", "88 (68-108)", "0.15", "0.22", "0.31"]);
            let g = &from_items(&v)[0]; let (c, inch) = guess(g); let r = records(g, &c);
            assert_eq!((g.rows.len(), r.len(), inch), (3, if two { 6 } else { 9 }, Some(false)), "{g:?} {c:?}");
            assert_eq!(c.iter().map(|x| role_name(x.role)).take(5).collect::<Vec<_>>(), ["iso", "material", "vc", "fn", "fn"], "{g:?}");
            assert!(r[1].material == "Alloy steel" && r[1].vc.nom == 78.0 && (r[1].dlo, r[1].dhi) == (6.1, 10.0) && r[1].fnn.nom == 0.16, "{:?}", r[1]);
        }
    }

    fn put(v: &mut Vec<Item>, x: f64, y: f64, s: &str) { v.push(Item { page: 1, x, y, w: s.chars().count() as f64 * 4.0, h: 8.0, s: s.into() }); }
    /// A drill sheet with speed and feed pairs under diameter bands, centred headings, and a second table below.
    #[test] fn page_with_bands() {
        let mut v = vec![];
        put(&mut v, 20.0, 700.0, "RECOMMENDED CONDITIONS");
        for (i, b) in ["Drill Dia. &3.0 \u{2500} &6.0", "Drill Dia. &6.1 \u{2500} &10.0"].iter().enumerate() { put(&mut v, 215.0 + 210.0 * i as f64, 680.0, b); }
        put(&mut v, 60.0, 665.0, "Work Material");
        for i in 0..2 { put(&mut v, 160.0 + 210.0 * i as f64, 665.0, "Cutting Speed (m/min)"); put(&mut v, 270.0 + 210.0 * i as f64, 665.0, "Feed (mm/rev)"); }
        for (k, (iso, m, a)) in [("N", "Aluminium Alloy", ["80 (30 \u{2500} 130)", "0.14 (0.05 \u{2500} 0.2)", "95 (45 \u{2500} 140)", "0.2 (0.1 \u{2500} 0.3)"]), ("", "Aluminium Casting", ["90 (50 \u{2500} 140)", "0.1 (0.05 \u{2500} 0.2)", "100 (60 \u{2500} 150)", "0.15 (0.1 \u{2500} 0.2)"]), ("K", "Gray Cast Iron", ["35 (20 \u{2500} 50)", "0.12 (0.1 \u{2500} 0.2)", "55 (35 \u{2500} 75)", "0.2 (0.1 \u{2500} 0.3)"])].iter().enumerate() {
            let y = 645.0 - 14.0 * k as f64;
            if !iso.is_empty() { put(&mut v, 35.0, y, iso); }
            put(&mut v, 55.0, y, m);
            for (i, s) in a.iter().enumerate() { put(&mut v, [165.0, 260.0, 375.0, 470.0][i], y, s); }
        }
        let t = from_items(&v);
        assert_eq!(t.len(), 1, "{t:?}");
        let (c, inch) = guess(&t[0]); let r = records(&t[0], &c);
        assert_eq!(inch, Some(false));
        assert_eq!(r.len(), 6, "{c:?} {t:?}");
        assert!(r[1].material == "Aluminium Alloy" && r[1].iso == "N" && r[1].dlo == 6.1 && r[1].dhi == 10.0 && r[1].vc == Val { nom: 95.0, lo: 45.0, hi: 140.0 } && r[1].fnn == Val { nom: 0.2, lo: 0.1, hi: 0.3 });
        assert!(r[4].iso == "K" && r[4].vc.nom == 35.0 && r[4].dhi == 6.0);
    }
    fn row(v: &mut Vec<Item>, y: f64, name: &str, a: &[&str]) { if !name.is_empty() { put(v, 60.0, y, name); } for (i, s) in a.iter().enumerate() { put(v, 200.0 + 70.0 * i as f64, y, s); } }
    fn heads(v: &mut Vec<Item>) { put(v, 60.0, 715.0, "Material"); put(v, 200.0, 715.0, "Vc (m/min)"); put(v, 270.0, 715.0, "fz (mm)"); }
    /// Groups named on their side, each in the middle of its rows.
    #[test] fn labels_on_their_side() {
        let mut v = vec![]; heads(&mut v);
        for i in 0..7 { row(&mut v, 700.0 - 14.0 * i as f64, ["Cast plate", "Bar", "Sheet", "Tube", "Forging", "Wire", "Rod"][i], &["120", "0.05"]); }
        // Rows 1 to 4 are P, 5 to 7 are M: middles 1.5 and 5 rows down.
        for (t, r, len) in [("P", 1.5, 5.0), ("M", 5.0, 5.0)] { v.push(Item { page: 1, x: 40.0, y: 700.0 + 2.8 - 14.0 * r - len / 2.0, w: 8.0, h: -len, s: t.into() }); }
        let g = from_items(&v); assert_eq!(g.len(), 1); let (c, _) = guess(&g[0]);
        assert_eq!(g[0].rows.iter().map(|r| r[0].as_str()).collect::<String>(), "PPPPMMM", "{:?}", g[0]);
        assert_eq!(c[0].role, Role::Iso); assert!(records(&g[0], &c).iter().rev().take(3).all(|r| r.iso == "M" && r.vc.nom == 120.0));
        assert_eq!(g[0].xs.len(), 4); assert_eq!(g[0].ys.len(), 7); assert_eq!(g[0].ys[1].0, 686.0);
    }
    /// A group letter upright in the middle of its rows: the rows above it belong to it too.
    #[test] fn labels_in_the_middle() {
        for (n, at, want) in [(5, vec![("P", 1.0), ("K", 3.5)], "PPPKK"), (4, vec![("P", 0.5), ("K", 2.5)], "PPKK"), (6, vec![("P", 0.0), ("K", 2.5), ("N", 5.0)], "PKKKKN")] {
            let mut v = vec![]; heads(&mut v);
            for i in 0..n { row(&mut v, 700.0 - 14.0 * i as f64, ["Plate", "Bar", "Sheet", "Tube", "Forging", "Wire"][i], &["120", "0.05"]); }
            for (t, r) in at { put(&mut v, 40.0, 700.0 - 14.0 * r, t); }
            let g = from_items(&v); assert_eq!(g.len(), 1, "{want}");
            assert_eq!(g[0].rows.iter().map(|r| r[0].as_str()).collect::<String>(), want, "{:?}", g[0].rows);
        }
        // At the top of its rows, as before: an empty cell means the same as above.
        let mut v = vec![]; heads(&mut v); for i in 0..4 { row(&mut v, 700.0 - 14.0 * i as f64, ["Plate", "Bar", "Sheet", "Tube"][i], &["120", "0.05"]); } put(&mut v, 40.0, 700.0, "P"); put(&mut v, 40.0, 672.0, "K");
        let g = from_items(&v); let (c, _) = guess(&g[0]); assert_eq!(records(&g[0], &c).iter().map(|r| r.iso.as_str()).collect::<String>(), "PPKK");
    }
    /// Names on two lines beside one row of values.
    #[test] fn names_on_two_lines() {
        let mut v = vec![]; put(&mut v, 60.0, 725.0, "Material"); put(&mut v, 200.0, 725.0, "Vc (m/min)"); put(&mut v, 270.0, 725.0, "fz (mm)");
        for (i, (a, b)) in [("Low carbon", "steels"), ("Stainless", "steels"), ("Grey cast", "iron")].iter().enumerate() {
            let y = 700.0 - 26.0 * i as f64; row(&mut v, y, "", &["120", "0.05"]); put(&mut v, 60.0, y + 5.0, a); put(&mut v, 60.0, y - 5.0, b);
        }
        let g = from_items(&v); assert_eq!(g.len(), 1); let (c, _) = guess(&g[0]); let r = records(&g[0], &c);
        assert_eq!(r.iter().map(|r| (r.material.as_str(), r.iso.as_str())).collect::<Vec<_>>(), [("Low carbon steels", "P"), ("Stainless steels", "M"), ("Grey cast iron", "K")], "{:?}", g[0]);
        assert_eq!(g[0].head[0], "Material");
    }
    /// One row of speeds, the materials over groups of columns.
    #[test] fn one_row_of_speeds() {
        let mut v = vec![]; put(&mut v, 60.0, 750.0, "Applications and Cutting Speed (m/min)");
        for (x, s) in [(60.0, "Carbon steel"), (225.0, "Aluminium"), (373.0, "Brass")] { put(&mut v, x, 730.0, s); }
        put(&mut v, 480.0, 722.0, "Titanium");
        for (i, s) in ["Short", "Long", "Short", "Long"].iter().enumerate() { put(&mut v, 200.0 + 70.0 * i as f64, 715.0, s); }
        for (i, s) in ["<210", "<440", "<200", "<260", "<60"].iter().enumerate() { put(&mut v, 200.0 + 70.0 * i as f64, 700.0, s); }
        let g = from_items(&v); assert_eq!(g.len(), 1); let (c, inch) = guess(&g[0]); let r = records(&g[0], &c);
        assert_eq!(inch, Some(false));
        assert_eq!(r.iter().map(|r| (r.material.as_str(), r.vc.hi)).collect::<Vec<_>>(), [("Aluminium Short", 210.0), ("Aluminium Long", 440.0), ("Brass Short", 200.0), ("Brass Long", 260.0), ("Titanium", 60.0)]);
        // The same numbers without a speed heading are left alone.
        v.remove(0); assert!(from_items(&v).is_empty());
    }
    /// Nothing is found in plain text, and odd input does not panic.
    #[test] fn odd_input() {
        assert!(from_text("just a line of words\nand another\n").is_none());
        let mut s = 7u64; let mut rnd = || { s = s.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407); (s >> 40) as usize };
        let abc: Vec<char> = "0123456789.,-/\"()<>~ \u{d8}\u{2500}DdiaSFMmmfzVc;\t|xX\u{e4}\u{fc}".chars().collect();
        for _ in 0..4000 {
            let t: String = (0..rnd() % 60).map(|_| abc[rnd() % abc.len()]).collect();
            let _ = (number(&t), value(&t), role_of(&t), dia_of(&t, true), iso_of(&t));
            let text: String = (0..rnd() % 200).map(|_| if rnd() % 12 == 0 { '\n' } else { abc[rnd() % abc.len()] }).collect();
            if let Some(g) = from_text(&text) { let (c, _) = guess(&g); let _ = records(&g, &c); }
            let it: Vec<Item> = (0..rnd() % 40).map(|_| Item { page: 1, x: (rnd() % 500) as f64, y: (rnd() % 60) as f64, w: (rnd() % 60) as f64, h: (rnd() % 16) as f64 - 4.0, s: (0..rnd() % 9).map(|_| abc[rnd() % abc.len()]).collect() }).collect();
            for g in from_items(&it) { let (c, _) = guess(&g); let _ = records(&g, &c); }
        }
    }
}
