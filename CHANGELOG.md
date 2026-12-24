# Changelog

All notable changes to Machinists BenchMate. Versions follow semver.

## [Unreleased]

## [0.11.0] - 2026-12-24
Scanned pages, and many more published checks.

### Added
- **Tool maker data from scanned PDFs and photos** (Reference > Shop): pick a scanned data sheet or take a picture of the page. BenchMate sets the page straight, reads every cell twice, repairs the usual slips (a lost decimal point, a zero read as the diameter sign) and shows the table beside the picture. Every number it is not certain of is marked, so you check those and not the whole page. It all runs on your device: nothing is uploaded. The reader loads the first time you use it. Handwriting, very small print and badly creased pages are not read well.
- **Catalogue tables that failed before**: headings on two lines or on their side, a title above the table, materials beside a row of sizes, group headings over several columns, rows of speeds and feeds with the material in the middle.
- **Remembered columns**: correct the columns of a maker's table once, and the next page with the same headings is set the same way. BenchMate says so when it does.
- **Published checks on 47 more tools**, and more on some that had them: ACME, trapezoidal, buttress, Whitworth, UNJ, miniature and pipe threads, helical inserts, thread gauges, tap drills and tap limits, plating, press fits, inch fits, dovetails, taper over rollers, indexing, tolerance stacks, bonus tolerance and fasteners, capability, control charts, gauge R&R, sampling, temperature, bearings, O-rings, knurling, insert codes, wire gauges, units, areas and tanks, chip thinning, ball end mills, arc and helical feeds, boring bars, beams, shafts and coolant. The Verification page now runs 881 values on 104 tools; 874 agree and the seven others are explained on their line.

### Fixed
- **Tool maker data: a feed per revolution under a group heading was taken as a feed per tooth.** If you imported a drill or turning table in 0.10.0 with "Feed" above several columns, look at the feed unit on those records.
- A label that could not be read no longer mixes the materials above and below it.
- A field that may be left blank (such as the point load on a beam) is no longer marked red when it is blank.

## [0.10.0] - 2026-12-24
Your drawings, your tool makers' data and your own cuts.

### Added
- **G71 / G70 from a drawing**: open a DXF of the part (or use the 2D sketcher's drawing) and the roughing profile is written for you, outside or bore. Half view, full view or section; the centreline, the front face and the units are found or picked; fillets and radii stay arcs (G02 and G03 with R). Grooves and undercuts, which G71 type I cannot cut, are passed over and listed with their Z and depth. The profile is exact: it is checked against a brute-force outline on 300 random parts.
- **Tool maker data** (Reference > Shop): read speeds, feeds and tools from a maker's PDF data sheet, a Fusion tool library (`.tools` or `.json`), a CSV file or a table you paste. BenchMate finds the tables, works out what each column is (English, German and common French, Italian and Spanish headings), and shows them so you can correct a column, a diameter band or the units before you save. Tools can be added to the tool library. Every record keeps its maker, document, page and date. All of it stays on your device. A scanned PDF (pictures of pages) cannot be read.
- **Your own numbers in the milling, turning, drilling and reaming advisors**: the cuts in your cut log and the maker data that fit the job, with *Use* buttons. Cuts that worked are averaged with the published table, which counts as two cuts; the panel lists each cut, what it counts for and why. A cut logged as not working gives a warning when the numbers on the page are as fast. Nothing changes until you press a button, and *Back to the table* undoes it.
- **Cut log**: has the tool material (a cut without it is listed, but not averaged), and the drilling and reaming advisors have *Log this cut* too.

### Changed
- **The first visit to the web version is quicker.** Guides, drawings and pages that only one tool uses load after the first screen. Measured in a slowed browser: an old PC 1.2 to 0.9 s, a mid-range phone on 4G 2.1 to 1.6 s, a cheap phone on slow 4G 7.7 to 4.8 s. Later visits open from the device in about half a second, as before.
- G71 / G70: a rounded arc end that turns the curve back by less than the control's own step (0.001 mm, 0.0001 in) is no longer refused as an undercut.

## [0.9.0] - 2026-12-24
Proof, phones and shop records.

### Added
- **Worked examples on the everyday tools**: spindle speed (five examples), milling feed (five), lathe feed, cut time for a pass, surface finish from nose radius, thread wires, bolt circle (hole positions) and true position now show published worked examples from Mitsubishi Materials, Keyence, Little Machine Shop, Engineers Edge, J. Nilsson's tutorials and CNCCookbook beside BenchMate's answer, with the publisher's rounding noted (some work with pi = 3.14). A worked example can now check a cell of a tool's table (such as a hole's X and Y).
- **Checked against published values** on the tools that draw their own page: thread data (M10 x 1.5 6g and 6H, 1/4-20 2A and 2B), ISO fits (eleven classes from 40 to 1300 mm), hardness (HRC 30 to 60 against Mitutoyo's chart), bar weight (Carpenter and PMPA), the sine bar (a 13-row table) and the vibration check.
- **Verification page** (Reference > Checks, and in Simple mode): every worked example and table check, run live on this device, with pass or fail, the publisher and the number of publishers. 313 of 318 values agree, on 57 tools. The five that do not are shown side by side with the reason: Brinell at HRC 50 (the ISO 18265 and ASTM E140 tables differ) and the four 2-4 1/2 class 2A limits (0.0001 in; an exact half that no single rounding rule fits).
- **More published worked examples**: gears (KHK's own tables for spur, shifted, helical and worm pairs; MESYS for pins and span), cutting power, the milling, drilling, reaming and turning advisors, grinding speed, tapers, bends (The Fabricator, Omni), tool life, chain length, planetary ratio, section properties, columns and fatigue; and bolt torque against Fastenal's inch and metric charts and the VDI 2230 table.
- **Bolt torque**: an optional nut factor K gives the torque by the short method, T = K D F, beside the full calculation.
- **Tool life**: works out Taylor's C from n and one known cutting speed and tool life.
- **Vibration check** (Milling > Tool behaviour, Measure > Measuring): a typed reading at one frequency converted between acceleration, velocity and displacement (peak, RMS, peak to peak, metric and inch); or a CSV from any accelerometer or data logger (time and up to three axes) or this device's own motion sensor, giving velocity and acceleration RMS in a band, the spectrum, the largest peaks and which are spindle harmonics or tooth passing. Save a reading as a baseline and compare later readings with it (dB and ratio), with a warning when the speed, band or source differ. No severity chart is used (ISO 20816 is not public). Everything stays on the device.
- **Job time and quote** (Reference > Shop): operations with setup and cycle time and an hourly rate, scrap allowance, material, outside work, tooling and packing; a price from a markup or a margin, and the price per part at quantities from 1 to 1000. The G-code simulator sends its estimated cycle time to it.
- **Cut log: what worked** (Reference > Shop): log speeds, feeds, depths, coolant, tool life and notes by material, tool and machine; search, filter by result, edit, export and import CSV. The milling and turning advisors have *Log this cut*.
- **Arrange the tools inside a workspace**: an *Arrange* button on each workspace page (and in the side panel's Arrange mode) moves tools up or down in their section; *Back to the standard order* undoes it.

### Changed
- **Phones and narrow windows**: a strip above the bottom bar shows the main result while it is scrolled out of sight (tap it to jump back); tool descriptions are cut to two lines (tap to read all); larger buttons on touch screens; the search box no longer shows the Ctrl+K hint.
- **Web version**: published on every merge to main (a release tag was refused by the github-pages environment in 0.8.1), so the web version and the release stay in step.
- Hardness: the lookup of the two table rows either side of a value is shared by the hardness page and the Verification page.

### Fixed
- **Bolt torque, metric class 8.8: the default proof stress was the wrong way round.** It used 600 MPa up to M16 and 580 above; it is 580 up to M16 and 600 above (TR Fastenings, Bossard, Optimas, and Fastenal's torque chart). Preload set as a percentage of proof load was 3.4 % too high up to M16 and 3.3 % too low above. If you wrote down a class 8.8 torque from an earlier version, work it out again.
- **Unified thread limits**: tolerances are now kept to six decimals and only the limits are rounded (the rule C&W Manufacturing states), with an exact half going to the even digit as in the printed tables. 1/4-20 2B maximum pitch diameter is 0.2224 (was 0.2223). All 105 values of a gauge maker's chart now agree (102 before); a few other sizes change by 0.0001 in.
- **Milling advisor froze** when a tool diameter, flute count or stick-out was typed with far too many digits; the stability limit is now solved directly.
- **Phone result strip** was missing on a page that was already open when the window turned narrow (such as turning a tablet).
- **Turning advisor and boring bar** accepted an entering angle of 180 degrees or more; they now say it must be under 180.

## [0.8.1] - 2026-11-17
Getting ready for public feedback.

### Added
- **Web version on GitHub Pages**: a workflow (`.github/workflows/pages.yml`) publishes the app to https://jkdesignpro.github.io/Machinists-BenchMate/ whenever a release is published, so BenchMate can be tried in a browser without installing; it works offline after the first visit. The owner turns Pages on once (Settings > Pages > Source: GitHub Actions).
- **App icons for the web version** (from the desktop icon) in the manifest and the page, so browsers can offer to install it as an app; a page description for link previews.
- **Feedback forms** on GitHub: *Wrong value or formula* (asks for the source), *Bug* and *Feature idea*. The menu says where to report a problem.
- **README**: current status, a link to the web version, four screenshots (`docs/screenshots/`) and a Feedback section.

## [0.8.0] - 2026-11-13
Work on the feedback after using 0.7.0.

### Added (second feedback round, 2026-11-13)
- **Coated threads** (Threads > Coated threads) now starts from the thread itself: pick Unified or ISO metric, type the size and pitch, the class (1A to 3B, or a grade and position such as 6g or 6H) and the coating thickness, and choose a plan. *Allowance* (external threads with an allowance) shows the allowance, the thickest coating it takes (allowance / 4 on a 60 degree thread), the limits before and after coating and the check against basic size. *Meet the limits after coating* gives the before-coating limits of pitch, major and minor diameter for external and internal threads. Checked against Thread Check's 1/2-20 example. The old typed-in mode is kept.
- **Thread data**: the flats of the basic profile (P/8 at the major, P/4 at the minor diameter), the lead (helix) angle at the pitch diameter, and the best, largest and smallest measuring wire (0.57735 P, 1.010363 P, 0.505182 P; Thread Check prints the largest as 1.010362 P).
- **Micro drills #98 to #107** in the drill chart: #98 to #104 from four trade charts, #105 to #107 from two. They are beyond ASME B94.11M, which stops at #97; the tool says so.
- **Grinding** (Wheel and work speed): aggressiveness, 10^6 (vw / vs) sqrt(ae / de), with where it sits against the printed typical ranges (3 to 60, CTE; 5 to 200, Procedia CIRP), and the grit penetration depth (maximum undeformed chip thickness) when you enter the cutting point density and chip ratio.
- **Magnesium** in Material equivalents: AZ31B, AZ80A and ZK60A with ASTM, UNS, W.-Nr., ISO and other specifications, composition limits and properties as Aircraft Materials, Smiths High Performance and MakeItFrom print them.
- **Coatings**: AlCrSiN and polished (lapped) flutes added; colours taken out of the names, with a note that colour is no guide (makers dye coatings); each coating's tips now say what it is recommended for and what to avoid, from the makers, with disagreements side by side.
- **Starting speeds for cermet, ceramic, CBN and PCD** by work group, as the makers print them (tooling guide and the advisors' tool material card), with sourced tips (ceramics run dry, CBN mostly for finishing and needs rigidity).
- **Guide sections**: machining magnesium (chips, coolant, fire), high speed steel hardening and tempering with M2 from two makers side by side and cold treatment, metallurgy terms, how metals fail, micromachining, 3D tool compensation, threading insert shims and lead angle, straight pipe threads (NPSC, NPSL, NPSM, NPSF).
- **Calculator basic view**: a Basic / Full switch; Basic shows the digits and the four functions on bigger keys only.
- **Dashboard widgets**: size buttons S, M, W, L (new, two thirds) and F replace the cycling button, and a corner handle resizes by dragging: the width snaps to the nearest size and the height is free; double-click the handle to fit the height again.
- **Arcs in G71** (Turning > G71 / G70 cycle): a profile line can end in `G02 R2` or `G03 R2`, so corner radii and fillets go into the program as arcs. The arc is checked point by point (every 3 degrees) for the rise toward the chuck that Type I G71 needs, so a radius too small for its two points or an arc that turns back is refused with the line number. A note asks you to check G02 and G03 against your lathe's manual, as the view flips between front and rear tool posts.
- **Lines to arcs in the sketcher**: one button turns imported polylines (a DXF made of short lines) back into arcs and lines within a tolerance you set (default 0.01 mm, 0.0005 in), and reports how many segments it took out. Undo brings the lines back.
- **Settings to a file**: in the menu, *Save to file* writes every setting, favourite, dashboard, tool library entry, machine profile, saved input and sketch into one JSON file; *Load file* reads one back after asking, so you can move BenchMate to another computer or keep a backup. Files that are not BenchMate settings are refused.
- **Arrange the side panel**: an *Arrange* button on the Favourites and Workspaces headings shows up and down arrows to put them in your own order; the order is kept.
- **Offline web version**: the web version now stores itself on the first visit (a service worker) and opens without a network after that; a web app manifest is included. There is no app icon yet, so browsers may not offer to install it as an app. The desktop app does not need this and does not use it.

### Changed (second feedback round)
- The side panel: clicking the open workspace (Milling, Turning...) closes it; clicking again opens it.
- The assistant and the thread callout scan are parked for later on the roadmap (docs/feature-ideas.md).

### Fixed (second feedback round)
- Thread data and the other thread pickers: the size list was empty on opening and did not follow a change of thread type.
- Dashboard: a single click on a widget's resize handle no longer redraws the dashboard, so double-click to fit the height works.

### Not done, searched for
- UNR external minor diameter limits and involute spline fit class tolerances (ANSI B92.1, ISO 4156): no public source prints them outside the standards themselves; the pages read are listed in docs/sources.md.
- A vibration check from a phone's motion sensor: left for the phone version, as a desktop has no such sensor. The chatter listener (microphone) is already in Milling.

### Added (tool materials and coatings in the advisors)
- Milling and turning advisors: the tool material can now also be cermet, ceramic, CBN or PCD. No speed table for these is built in, so the advisor asks for the maker's cutting speed for the grade (and, for milling, its chip load) and then checks the cut as before.
- Milling, drilling and turning advisors: a new **Coating** box with 15 choices, the common ones first (uncoated, TiN, TiCN, TiAlN, AlTiN, AlCrN, ZrN, DLC, CVD diamond) and the rest under "More" (CVD multilayer on inserts, TiSiN and AlTiSiN nanocomposites, TiB2, CrN, MoS2, steam oxide). A find button beside the box narrows the list as you type.
- A **Tool material and coating** card under the result says what the choice suits and what it should not be used on for the chosen work material, worst first: for example PCD or diamond on steel or cast iron, or TiAlN and AlTiN on aluminium. Where the sources disagree (AlCrN on aluminium) both are shown. It lists each source's highest working temperature for the coating as printed, °F where the source prints °F, without converting. A coating never changes the speed or feed worked out: the maker's chart for the coated tool comes first.
- Seven new sources read on 2026-11-13: Production Machining (PMPA), AIMS Industrial Supplies (coatings and tool materials, counted as one publisher), NTK Cutting Tools, Kennametal, Mitsubishi Materials and WIDIA in Modern Machine Shop. AlCrN's 1100 °C is now printed by two publishers (Oerlikon Balzers and AIMS).

### Added (search, thread sizes, bandsaw sections)
- **Search** finds what is inside a page as well as the tools: a section heading of a guide or reference page is listed under its page, indented (at most three per page), and picking it opens the page at that section. Only headings are searched, never body text, so a common word such as "speed" gives a short list. The headings are gathered when the app is built (`scripts/build_search.py`, 197 headings in 19 pages). Tools are also found by the everyday words for them (for example "sfm", "chip load", "h7", "r10"), and a word that starts a word in the title counts for more than one inside a word.
- Typing a thread size in the search (M12, M10 x 1.25, 1/4-20) offers Thread data opened at that size; a metric size with no pitch opens the coarse pitch.
- **Thread lists in two steps**: Thread data, Tap drill, Bolt torque and Tap pitch diameter limits first ask the thread type (ISO metric coarse, ISO metric fine, UNC, UNF, UNEF, Other) and then list only the standard sizes of that type, instead of one long list. Changing between metric coarse and fine stays near the same diameter.
- **Other thread sizes in their own units**: a size that is not in the list is typed in the units of its thread system, whatever the units of the app: ISO metric as diameter and pitch in mm (M50 x 0.4), Unified as diameter in inches, a fraction such as 1/4 or 1-1/4 allowed, and threads per inch (1/4 x 10 TPI). A metric diameter with an inch pitch can no longer be typed. Recent sizes are named the same way.
- **Bandsaw**: more sections: square bar, hexagon bar lying on a flat, rectangle or flat bar, round tube, square and rectangular box section, and angle, each with its drawing. The sizes are named A (diameter, side, width or across flats), C (height the blade cuts down through) and t (wall or thickness). Area formulas in `core/src/millturn.rs` (`saw_section_ext`); tubes and angles are taken with sharp corners, so the area is a little over the real one.

### Added (milling strategy, backlash, what each tool is for)
- **Milling strategy: which roughing toolpath** (Milling > Engagement): for a slot, pocket, face, 3D surface or thin wall, the tool reach and your machine, it marks adaptive or trochoidal milling (high-efficiency milling), traditional roughing, plunge roughing and high-feed milling as a good fit, possible, less suited or not suited, with every reason and its source. A control that stutters on many short moves rules trochoidal out; where the sources disagree (how rigid a machine high-efficiency milling needs) both are shown; statements from one publisher are marked. The machine answers come from the active machine profile. Seven publishers read on 2026-11-13; see `docs/strategy.md`.
- **Backlash: linear and rotary axes, gears** (Measure and inspect, Programming > Rotary axis, Gears): the lost motion of an axis from the indicator test (Tormach, MachMotion), the play of a rotary axis turned into an angle or an angle into play at the part, and the backlash a gear pair gains when its centres open (KHK, one publisher). Formulas in `core/src/rotary.rs`; see `docs/backlash.md`.
- **What is this for?** A folded plain explanation at the top of eleven less familiar tools: preferred numbers, tolerance stack, process capability, control charts, gauge R&R, sampling plans, chatter finder, balancing, temperature compensation, runout and tool life. Preferred numbers explains where Renard's series came from and where they are used, from Kverneland (Machine Design, 1998) and Wikipedia, with one-publisher statements marked (see `docs/inspection.md`).

### Added (common profiles and sizes)
- **Common profiles and sizes** (Stock and sheet metal; Mechanics > Engineering): steel square and rectangular box tube, round tube, equal angle, IPE beams and parallel flange channels (metric), square tube, rectangular tube and equal angle (inch), and aluminium equal angle (inch), in the sizes two publishers list, each size marked when only one lists it; a flat bar of any typed width and thickness; and the T-slot aluminium framing series as Wikipedia and MISUMI name them, side by side. Picking a size draws the section and gives its area, stiffness and weight from the core, and sends it to Section properties or Beam deflection. See `docs/stock-sizes.md`.

### Changed (found in the review of the feedback)
- **Advisors in inch mode**: the machine limit boxes (top feed, spindle power and torque) are in in/min, hp and lbf·ft, and the cards give the top feed and the power in the page's units.
- **Thread type list**: BSW, BSF and BA, and BSP and NPT pipe threads, are in the list of thread types; picking one offers its own page (their form and tables differ from ISO metric and Unified).
- **Search** finds a tool when a word is misspelt ("threding", "trocoidal"): when nothing matches as typed, each word is matched to the nearest word in the tool names and everyday words, and the list says what it searched for.
- **Work volume**: the bolt circle is checked against the X and Y travel of the active machine, and the bar stock planner against its bar capacity.

### Added (formula fact check)
- **Fact check of the core formulas**: 23 functions (speeds and feeds, chip thickness, cusp height, helix pitch, bolt circle, surface finish, drilling, tailstock taper, sine bar, thread diameters, wires and tap drills) compared with values worked by hand or printed in ISO 724. All agree. Kept as a test, `core/tests/factcheck.rs`, with every expected value written as a number; see `docs/factcheck.md`.

### Added (engraving arcs)
- **Engraving**: a new box **Curves as arcs (G02, G03) within**. The Hershey letters are drawn with straight lines (the O of the plain letters is 20 lines at any size) and the program used to follow them line for line, which it still does by default. With a distance given, each run of three or more lines that lies within it of one circle (every point, and the bulge of every line) becomes one G02 or G03 with I and J: the O at 5 mm with 0.05 mm becomes four arcs and four lines instead of 20 lines. Arc fitting in `core/src/gcode.rs` (`fit_arcs`), with tests.

### Changed (machine profiles)
- **Machine builder by machine type**: pick mill, 5-axis mill, lathe, Swiss-type lathe, mill-turn, router or other, and the form asks only what that machine has: fourth axis, the layout of the rotary axes and tool centre point control on a 5-axis, C and Y axes, turret, sub spindle and tailstock on a lathe, guide bushing, gang, radial, axial and back-working tools on a Swiss-type, B-axis head on a mill-turn. New: work volume (travels, table, largest part, swing, turning diameter and length, bar capacity), sub spindle and live tool power, guideways per axis, linear scales, thermal compensation, measured backlash per axis, the maker's accuracy figures, how the control copes with many short moves, look-ahead and high-speed mode, probing, coolant through the spindle. Boxes the results are checked against are marked; lengths, feeds and masses show in the units of the top bar. Profiles saved by earlier versions open as before.
- A feed above the machine's top feed now names the limit in in/min in inch mode.

### Changed (drawings)
- **Thread data**: the drawing is now the basic 60° profile as the standards draw it: the nut above and the screw below sharing one outline, the fundamental triangle H dashed through one tooth with its truncations H/8 and H/4, the flats P/8 and P/4, 60°, the pitch, 5/8 H, and the diameters named for the nut and the screw (D, D2, D1 and d, d2, d1).

- **All drawings**: line weights in the 2:1 ratio of ISO 128 (thick outlines, thin dimension, hatching and centre lines), finer closed arrowheads, lighter dimension text and a lighter part tint, so parts read as outlines rather than blocks. The lathe chuck is drawn as a body in section with stepped jaws, and turning inserts show their clamping hole.
- **Every drawing reviewed** (all 293, page by page) and the crude ones redrawn as proper sections with dimensions:
  the **toolholder** approach angle (the holder at the work from above, the insert of the code's shape, kr from the feed, the lead angle when kr is 90° or less); the **insert section** (hatched, d, s, d1 and the flank angle); **nose radius compensation** (the part hatched, the nose at each end, the imaginary tip and the tip path, Z and X); the **GD&T tolerance zones** (13 characteristics, the datum reference frame, Rule #1 against independency, datum shift at MMB) with standard datum feature symbols and the part in section; the **cap screw in a counterbore**, the **T-slot** and the **O-ring gland** as sections; the **backlash** test (nut in section on the screw thread with the flank clearance, a dial indicator on the slide); the **dovetail** (pins drawn touching face and flank at the angle entered); the **compression spring** (near side of each coil as the wire, far side hidden, wire sections); the **Vickers** indenter (136° pyramid in its holder); the **sine bar** (rolls, bar, gauge block stack, L, H and the angle); and the **ball bearing** (rings in section with their raceway grooves, the shaft).
- **Dimensions**: a short upright dimension now writes its figure level beside the line instead of over the arrows.
- **Sampling plan**: the guide lines on the OC curve were filled black by mistake; they are thin dashed lines again.

### Changed (sources)
- Sources sit under their own folded **Sources** heading on every page. In the guides the source list at the bottom is folded, and the source keys after each statement and the Sources columns of the tables are hidden until you tick "Show the source keys" in any Sources fold (one setting for all pages). "to be verified" always stays in view; in tables it sits under a "Status" heading while the keys are hidden. Notes that end with a "Sources" heading fold the same way, and the advisors' tables of what each publisher prints are folded (open or shut is remembered).

### Changed (advisors)
- The inputs of the milling, drilling and turning advisors are grouped under headings: the job, the tool, the cut, with your own figures, the insert and chip breaker, the machine limits and the expert inputs folded away. Each heading remembers whether you left it open.
- Advisors (milling, plunge roughing, drilling, reaming, tapping, turning): the feed is now shown as large as the spindle speed at the top of the result, with a short note on where it came from, instead of only in the list below. The tiles under it no longer repeat the spindle speed and feed; they say only whether they are inside the machine's top speed and top feed.
- Any tool can now put more than one figure in the headline: a result row marked `big` sits beside the first one.
- The calculator button in a number box is now its own small key between the box and the unit, always there and dim until the pointer is over the box. It used to sit over the box's up and down arrows.
- A box that does not apply to the choices made (for example the second size of a round bar on the Bandsaw page) now stays where it is, greyed out and locked, instead of disappearing, so the other boxes no longer move about.
- Slitting saw speeds and feeds is now filed under Milling, and is listed in Milling > Speeds and feeds as well as in Sawing.
- Status line at the foot of the window: the sentence about Rust is gone; the warning to check results before cutting stays.

### Fixed
- Search box on the Mac: the system AutoFill could put a saved "localhost" login (another app's) in the search box as a chip that hid the typed text and could not be removed. The app runs at tauri://localhost on the Mac, so any password saved for localhost was offered. The box now stays read-only until it is clicked or focused, so AutoFill does not take it for a login box, and anything AutoFill puts in before the first keystroke is cleared.

## [0.7.0] - 2026-11-13
Stage 4 of the plan, part 2: tables of dimensions and calculations for the book rows that 0.6.0 left partial. Built on top of 0.6.0.

### Added (thread engagement)
- New tool **Thread engagement and breaking force** (Reference > Fasteners): for a metric or inch thread it gives the tensile stress area, the force that breaks the screw in tension (the tensile strength is your own entry and is never filled in), the basic pitch diameter, a simplified least length of engagement for a tapped part as strong as the screw, and the rules of thumb for steel, cast iron, brass, bronze and aluminium. Where the sources differ (aluminium: 2 diameters from Nord-Lock and Roymech, 1.5 from Fastenal) both figures are shown with their sources. Your own engagement length is compared with the simplified least length. The simplified length rests on one source and is marked "to be verified"; the detailed method of FED-STD-H28 could not be read from a free source and is not built. Checked against a published M10 x 1.5 row and a published 3/4-10 Grade 5 example. A section drawing to scale shows the screw in the tapped part with the engaged length.
- Formula library: three entries for the new tool.
- Fasteners guide: Fastenal added as a second source for the aim of thread engagement (it is no longer marked "to be verified") and for its own rule of thumb; link to the new calculator. 22 sources.

### Added (setup sheet: the operations in order)
- **Setup sheet**: a table of operations in order (number, what is done, holding and set-up, tools, speed, feed, what to check), numbered in steps of 10, kept with the sheet, in the JSON export and on the printout. Sheets saved before this version open with an empty list.

### Added (guide sections: calibrating a surface plate, V-blocks, laminates and hard rubber, the tool signature)
- Measurement guide: **calibrating a surface plate** (what is measured, the methods named, what sets the interval, lapping when out of limits) and a new section on **V-blocks** (uses, pairs, the two kinds of material, the vee, marking out and drilling across a bar).
- Materials guide: **Machining laminates and hard rubber** (what laminates are, tool wear and tool material, dust, coolant with the three sources side by side, heat, undersize holes, splitting layers, threads where the sources differ, and hard rubber from one old source, marked).
- Tooling guide: **The tool signature** (the seven figures in order, units with the differing nose radius unit, an example).
- Shop tools guide: the note under the dressing diamond tables names a product of 5000 as its example instead of working out a wheel size.

### Added (guide sections: back-up rings, surface grinding, grinding faults, dressing diamonds, choosing a tool steel)
- Bearings and seals guide: **Back-up rings for O-rings** (what they do, gap and hardness, when they are needed with the two differing pressure figures, which side, materials and kinds).
- Abrasive processes guide: **Surface grinding** (the wheel for the work, wheel and table speed, down feed and cross feed from two sources that differ, the magnetic chuck) and **Faults in cylindrical grinding** (a table of eight faults with causes and remedies, and why work burns).
- Shop tools guide: **Single-point diamond dressers** (carat size from the wheel, two tables side by side, drag angle, turning the diamond, depth of dressing).
- Materials guide: **Choosing a tool steel for the job** (wear against toughness, which grade for shock, abrasion, heat, moulds and cutting, and what to change when a tool fails).

### Added (guide sections: tensile test, heat and cold, steels by use, band speeds, grinding carbide, turning holders)
- Materials guide: **The tensile test** with our own drawing of the curve (stress and strain, Young's modulus, proportional and elastic limit, yield and proof stress, tensile strength, necking, elongation and reduction of area, true stress), **Heat and cold** (strength in the cold and the brittleness of ferritic steels, creep and its stages, stress relaxation) and **Steels by what they are used for** (a table from two suppliers side by side, tool steels and stainless).
- Shop tools guide: **Band speed by material** (three pages side by side in their own units, chips, where the sources differ) and **Grinding carbide tools** (green silicon carbide and diamond wheels, bond, grit, pressure, coolant).
- Tooling guide: **Choosing a turning tool holder** (shank, overhang, the kinds of clamping, interrupted cuts, hand, what to check before ordering).

### Added (guide sections: hardenability, case hardening, machinability, vibration, balancing, tightening, cutting conditions)
- Materials guide: **Hardenability** (hardness against hardenability, the Jominy end-quench test, the ideal critical diameter), **Case hardening** (carburising, carbonitriding, nitriding, ferritic nitrocarburising, induction and flame hardening in a table of temperatures and case depths, each figure with the source that prints it; steels, quenching, distortion, case hardness) and **Machinability** (what it means, how it is judged, the rating against B1112, carbon, sulphur and lead, stainless steel).
- Drives and maintenance guide: **Vibration in general** (free and forced vibration, resonance and its cure, damping, which quantity to measure) and **Balancing a rotor in place** (checking that it is unbalance, the reference, trial and trim runs, the size of the trial weight, one plane or two, safety).
- Fasteners guide: **Tightening methods** (torque control, torque plus angle, tightening to yield, hydraulic tensioning, heat, load-indicating washers).
- CNC knowledge guide: **Speed, feed and depth of cut: which to change** (what each does to tool life and finish, and the order in which to set them).

### Added (guide sections: adhesives, ratchets, factors of safety, fourth axis)
- Bearings and seals guide: **Retaining compounds** (what they are for, gaps, the fit, surfaces, heat), **Thread and flange sealants** (anaerobic sealants, PTFE tape and where not to use it, pipe dope, anaerobic against silicone on flanges, cut gaskets) and **Structural adhesives** (epoxy, acrylic, polyurethane and cyanoacrylate compared in a table).
- Machine elements guide: **Ratchets** with our own drawing of a wheel and pawl, **Elliptical gears**, and **Factors of safety** (what the factor is, design against realised factor, margin of safety, one older rule of thumb by kind of load, and typical figures from two publishers side by side where they differ).
- Milling toolpath guide: **A fourth axis: indexing and continuous cutting** (the A axis, 3+1, continuous 4-axis, wrapping, the brake, a caution on feed).
- Tooling guide: pipe taps, extension taps, interrupted thread taps and the combined drill and tap.

### Added (guide sections: coolant, grinders, taps, fasteners, spot tests)
- Shop tools guide: **Looking after a sump** (what to check and when, mixing and topping up, tramp oil, when to change the fluid), **Mist and skin** (the limit NIOSH recommends for coolant mist and how to keep it down), and **Bench and pedestal grinders: before you switch on** (ring test, wheel speed, the two guard gaps, where to stand).
- Tooling guide: **Rake and relief of a tap** and **Fluids for tapping**.
- Fasteners guide: **Counterbore, spotface and countersink** and **Counterfeit fasteners** (the marks on the head, tests, papers, the US Fastener Quality Act).
- Metal identification: three **chemical spot tests** (nitric acid, molybdenum, sulphur print) with their limits; the magnet test on stainless now has two sources.

### Added (guide sections: threads, subprograms, drives)
- Measurement guide: **Thread and ball micrometers** (what a thread micrometer reads, its anvils and how they go with the pitch, setting zero, why it does not agree with wires; ball, tube and blade micrometers).
- Tooling guide: **Thread mills** (kinds of cutter, what thread milling does better than tapping and where tapping wins, the direction for climb milling an internal thread, several radial passes).
- CNC lathe guide: **Threading** (G32 against G92 and G76, why the speed must stay fixed, tapered threads with G32 and in a cycle, more than one start, the start angle on a Haas).
- CNC knowledge guide: **Subprograms** (M98 and M99, repeats, Haas M97, nesting, what carries over, G65) with three worked examples of our own.
- Drives and maintenance guide: **Belt, chain or gears**, compared point by point; where the sources differ both views are shown.

### Added (units, signs and symbols; algebra; decimal places)
- **Units, signs, symbols and Greek letters** (was "SI prefixes, constants and Greek letters"): how the SI and inch-pound units are tied together (the yard and pound of 1959, the inch of exactly 25.4 mm), the seven SI base units, the 22 derived units with a name of their own, 26 mathematical signs and the letters used for 37 quantities. Where publishers print different letters (torque, pressure, density) all are shown.
- Formula library: six **algebra** entries (quadratic formula, powers, logarithms, change of base, factoring); two rest on one source and are marked.
- **Decimal places for all calculators**: a setting in the display menu (one fewer, standard, one more, two more), added to each calculator's own setting.

### Changed
- Tool guide, **broken tap removal**: each of the seven statements now has two or three publishers, with the limits one supplier gives (a clean break of M6 or larger for an extractor, alum only for aluminium parts, 3 mm of stub for welding).

### Added (probability, coordinates, plastics)
- New tool **Binomial and Poisson: chance of a count** (Measure and inspect > Quality): the chance of exactly a count, that count or fewer, that count or more, or a range of counts, for defectives in a sample (binomial) or events from a mean count (Poisson), with the mean, the standard deviation and a bar chart. For a binomial it shows the Poisson estimate beside the exact figure. Seven published examples are proofs on the page.
- CNC knowledge guide: new section **Working out coordinates**: absolute and incremental, arcs by centre (I, J, K) and by radius with the warning both sources give, links to the six tools that find the missing points, and three worked examples that the core works on the page.
- Machining plastics: the **family** of each of the twelve plastics (amorphous or semi-crystalline) and a table **Families of plastics**: thermoplastics against thermosets and what the two families mean for melting, chemicals, wear, shrinkage, impact and bonding. Where the sources differ (cost, heat) both views are printed.
- Formula library: four entries for the binomial and Poisson distributions.
- Core: `binomial_prob`, `binomial_between`, `poisson_prob`, `poisson_between` with one new test that reproduces every published example used (424 tests in all).

### Added (shop maths 3)
- New tool **Interpolation (one-way and two-way)** (Shop maths > Calculator and conversion): a value between two rows of a table, the reverse, and a value inside a cell of a two-way table from its four corners. It warns when the point lies outside the known values. Drawn.
- New tool **Normal distribution: share between limits** (Measure and inspect > Quality): share of parts below, above and between limits in per cent and parts per million, the standard score of each limit, and the value below which a given share falls, on a drawn bell curve.
- New tool **Line and circle (coordinates)** (Shop maths > Geometry): length, angle, slope and axis crossings of a line through two points; with a circle, the distance from the centre and the points where the line touches or cuts it. Drawn to scale.
- New tool **Ellipse, parabola and hyperbola** (Shop maths > Geometry): foci and eccentricity, the focal length of a dish from its width and depth, asymptotes, and a point on each curve. Drawn to scale.
- Formula library: nine groups of **trig identities** (two publishers; one line with one publisher is marked) and eleven entries for the four new tools.
- Every published worked example used is reproduced in the core tests (three new tests, 423 in all).

### Added (hexagon screws, nuts and washers)
- New page **Hexagon screws, nuts and washers** (Reference > Fasteners): metric hexagon head height and width across flats (ISO 4014 / ISO 4017), nut width and height (ISO 4032) and plain washer hole, outside diameter and thickness (ISO 7089) for M3 to M36, with a side view of the joint drawn to scale, and inch hexagon nut width and thickness from 1/4 to 1 in. Eight new sources. Where publishers differ (nut height at M6 and M24, washer hole at M10) every printed value is shown.
- **Spanner and hex key sizes**: a list of the metric and inch widths across flats together in order of size, each converted to the other unit, with the heads each one fits.
- Not added: inch hexagon bolt head heights. The two free tables that could be read cleanly disagree with each other, so nothing is shown.

### Added (thread forms and terms)
- New page **Thread forms and terms** (Reference > Guides): the parts of a thread with a drawing (major, minor and pitch diameter, pitch, crest, root, flank, thread angle), lead, starts and hand, ten thread forms with what each is for and a drawing of six of them, coarse and fine, straight and tapered, classes of fit, and 24 abbreviations found on drawings, taps and gauges. 12 public sources; statements with one publisher are marked.

### Added (shop maths 2)
- New tool **Depreciation schedule** (Shop > Shop helpers): straight line, declining balance (double declining by default, never below the salvage value) and sum of the years' digits, with every year listed and the book value drawn as bars. Three published schedules are reproduced.
- New tool **Block and tackle** (Reference > Machine elements): pull on the rope from the load and the rope parts that carry the moving block, with your own efficiency if you enter one (never filled in), and the rope hauled in for a lift, with a diagram. Not a rigging calculation.
- New tool **Squaring a corner (3-4-5 rule)** (Shop maths > Geometry): the diagonal that makes a corner square, the angle of the corner from the diagonal you measured, and the rise over a length for an angle, drawn to scale.
- Abrasive processes guide: new section **Sieves and mesh numbers** with the openings of sieves No. 4 to No. 635 as three sources print them, side by side (they do not all agree, and nothing is averaged). 24 sources.
- Formula library: nine entries for the three new tools.

### Book audit (second batch)
- MH24 (depreciation), MH133 (sieves and mesh), ED75 (pulley mechanisms) and BB29 (3-4-5 rule and rise for an angle) from partial to done.
- Re-audit of rows whose notes were out of date: MH145 (facing at constant surface speed has been in `partofftime` since 0.2.0), MH177 (the G and M code reference, the backplot with helical arcs, arc feed and helical interpolation cover it) and CN11 (the advisors give starting speeds and feeds by material) from partial to done.
- Counted after the second batch: 375 done, 173 partial, 48 missing.

### Book audit (third batch)
- MH218 (thread forms and definitions), BB6 (abbreviations for standard threads) and BB7 (thread forms used in engineering) from partial to done.
- Counted after the third batch: 378 done, 170 partial, 48 missing.

### Book audit (fourth batch)
- MH204 (metric hex screws, bolts, nuts and washers) and BB5 (socket size cross-reference inch and metric) from partial to done.
- Re-audit: BB49 (bolt and screw heads, types and drives) to done; its note predated the fasteners guide of 0.6.0, which covers eleven head shapes and six drives.
- MH202 (inch bolts, nuts and washers) stays partial: inch nuts added, bolt heads and washers not.
- Counted after the fourth batch: 381 done, 167 partial, 48 missing.

### Book audit (fifth batch)
- MH6 (analytic geometry), MH13 (trigonometry), MH19 (interpolation) and MH22 (probability and the normal distribution) from partial to done.
- Counted after the fifth batch: 385 done, 163 partial, 48 missing.

### Book audit (sixth batch)
- ED81 (binomial and Poisson distributions), MH174 (coordinate geometry in the CNC introduction), BB58 and ED62 (engineering plastics) from partial to done.
- Counted after the sixth batch: 389 done, 159 partial, 48 missing.

### Book audit (seventh batch)
- MH300 (mathematical signs and letter symbols), ED3 (units systems), ED7 (essential mathematics), U105 (decimal precision), BB13 and MH252 (broken taps) from partial to done; ED10 (engineering abbreviations) done on re-audit.
- Counted after the seventh batch: 396 done, 152 partial, 48 missing.

### Book audit (eighth batch)
- MH245 (thread and ball micrometers), MH260 (thread milling methods), MH181 (thread cutting on CNC lathes), MH182 (subprograms) and ED76 (drive types) from partial to done.
- Counted after the eighth batch: 401 done, 147 partial, 48 missing.

### Book audit (ninth batch)
- MH158 (metalworking fluids), MH166 (grinding wheel safety), MH249 (tapping), MH200 (grade marks and counterfeit fasteners) and MH51 (identifying metals) from partial to done. MH112 (counterboring) gained the practice and stays partial: counterbore sizes are listed for socket head cap screws only.
- Counted after the ninth batch: 406 done, 142 partial, 48 missing.

### Book audit (tenth batch)
- MH293 (adhesives and sealants), BB59 (engineering adhesives), ED43 (factors of safety), MH272 (elliptic and ratchet gearing) and CN35 (4-axis parts) from partial to done. BB8 (types of taps) done with the added kinds of tap. CN6 (common CNC tools) done on re-audit: the tools it names are described in the tooling, cutting tools and toolpath guides.
- Counted after the tenth batch: 413 done, 135 partial, 48 missing.

### Book audit (eleventh batch)
- MH56 (hardness and hardenability), MH58 (case hardening), MH134 (work materials: machinability), MH135 and MH136 (speed, feed and depth; selecting cutting conditions), MH198 (tightening methods), ED23 (dynamic balancing: the procedure) and ED24 (vibration) from partial to done. MH31 stays partial: the balancing procedure is added, the counterweight layout of lathe fixtures is not.
- Not found in the sources read and therefore not given: the scatter of each tightening method, a temperature for induction or flame hardening, and how the correction weight is worked out from the trial run.
- Counted after the eleventh batch: 421 done, 127 partial, 48 missing.

### Book audit (twelfth batch)
- MH49 (effect of temperature on strength), MH53 (applications of steels), MH132 (carbide tool grinding and diamond wheels), MH156 (band speeds), MH98 and BB69 (choosing a holder) from partial to done. MH33 gains the tensile test and stays partial (no stress concentration for stepped shafts or grooves); BB26 gains the speed table and stays partial (no blade widths).
- Counted after the twelfth batch: 427 done, 121 partial, 48 missing.

### Book audit (thirteenth batch)
- MH54 (tool steel selection), MH164 (dressing diamonds), MH167 (cylindrical grinding troubles) and MH169 (surface grinding) from partial to done. MH294 gains back-up rings and stays partial (no ISO 3601 G series, no -9xx sizes).
- Counted after the thirteenth batch: 431 done, 117 partial, 48 missing.

### Book audit (fourteenth batch)
- MH90 (surface plates, V-blocks and their calibration), MH96 (single-point tool terms) and MH160 (laminates and hard rubber) from partial to done.
- Counted after the fourteenth batch: 434 done, 114 partial, 48 missing.

### Book audit (fifteenth batch)
- CN80 (process planning form) from partial to done: the setup sheet now holds the operations in order.
- 435 done, 113 partial, 48 missing of 596 in-scope rows, 73 %; 102 more rows to done for the 90 % target.

### Fixed
- The tensile stress area returned a value for a pitch far too coarse for the diameter (the square of a negative stress diameter). It now returns no value and the new page says so.

### Book audit (first batch)
- MH201 (working strength, engagement length, breaking force, lock wire) from partial to done.

## [0.6.0] - 2026-11-12
Stage 4 of the plan, part 1: book references, in seventeen batches. Built on top of 0.5.0. The book audit (docs/parity-audit.md) stands at 367 done, 181 partial and 48 missing of 596 in-scope rows, 62 %; the target of 90 % is carried on in 0.7.0 and 0.8.0.

### Added (springs, belts and chains)
- New tool **Compression spring: rate, load and stress** (Reference > Machine elements): from the wire diameter, outside diameter, active coils and the kind of ends it gives the spring rate, spring index, Wahl stress factor, total coils, solid length and pitch, and the load and shear stress at solid, for a load or at a length, with the spring drawn to scale. Modulus of rigidity from two spring makers (two materials from one maker, marked), or your own. Checked against a published worked example.
- New tool **Belt drive: length, ratio and wrap**: the exact length of an open belt and the usual short formula, or the centre distance a belt of a known length gives, with the speed ratio, driven speed, belt speed and the wrap on each pulley, drawn to scale. Two published examples are reproduced.
- New tool **Roller chain drive: length and sprockets**: ANSI chain No. 25 to No. 240 or your own pitch; chain length in pitches rounded up to an even number, the centre distance that length needs, sprocket pitch diameters, ratio, driven speed and wrap, with notes when the centre distance is outside 30 to 50 pitches, the wrap is under 120° or the small sprocket has few teeth.
- Eight entries in the formula library.

### Added (machine tapers)
- **Machine tapers** has two more families: **Jarno** No. 2 to 20 (two publishers print the same table and a third the rule behind it: large end N/8 in, small end N/10 in, length N/2 in) and **Brown & Sharpe** No. 1 to 18. For Brown & Sharpe the two publishers print the same small ends but different plug lengths, and so different large ends, for No. 4, 5, 7, 9, 10 and 11: both are shown with "Sources differ". No. 16 to 18 and the taper per foot come from one publisher and say so.

### Added (gauges, pins, gear cutters)
- New page **Sheet metal and wire gauges** (Shop maths > Stock and sheet metal): what a gauge number is in inches and mm for steel (Manufacturers' Standard), galvanized, stainless and aluminium sheet and the US Standard gauge, and for wire the American wire gauge (worked out from its rule), the British Standard Wire Gauge and the tube wall and strip series. Each table value is shown as two publishers print it; the three places where they differ show both.
- New tool **Taper pins (inch series)** (Reference > Machine elements): No. 7/0 to No. 14, large end with commercial and precision limits, and the small end diameter for the length of the pin, with a drawing. The sizes come from one supplier's sheet of the standard and say so.
- **Spur gear data** shows the number of the involute form cutter (set of eight) for each gear: the diametral pitch series in inch mode, the module series, which is numbered the other way round, in mm mode.

### Added (fasteners)
- New page **Fasteners guide** (Reference > Guides): thread engagement (the rule of thumb from two sources, with a drawing), why fasteners come loose and ten ways of locking them, safety wire (drawing), set screw points (eight, with a drawing), screw heads (eleven) and drives (six), self-tapping screws (thread-forming against thread-cutting, seven kinds), pins (seven kinds, with a drawing), retaining rings (seven kinds), and British fasteners (Whitworth, BSF, BA, BSP, the cycle thread and how the spanners are marked). Eight sections, four drawings, 21 public sources from 13 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Pilot hole sizes for tapping screws, retaining ring grooves and head dimensions are not in yet.

### Added (drives and maintenance)
- New page **Drives and maintenance guide** (Reference > Guides): electric motors (stator and rotor, synchronous speed and slip with a drawing, a nameplate read field by field in fourteen rows), shaft alignment with dial indicators (offset and angle, soft foot, rim and face against reverse dial with a drawing, bracket sag, the check on the readings, thermal growth, one source's tolerance table), fluid power (force of a cylinder, the parts of a hydraulic circuit with a block diagram, pumps, hydraulics against pneumatics, air preparation, nine kinds of tube and hose fitting and how each seals), and machine vibration (severity zones A to D with a drawing, the zone boundaries for two machine groups, what a vibration points to). Four sections, four drawings, 16 public sources from 13 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". The vibration limits were read from two web pages about the ISO standards, not from the standards, and the page says so.

### Added (machine elements)
- New page **Machine elements guide** (Reference > Guides): friction (the laws, static and kinetic, a table of ten pairs with each source's coefficients; drawing), backlash in gears and screws (why it is needed, how it is made and shared, anti-backlash gears, compensation; drawing), gear materials with heat treatment and hardness, cams and followers (four kinds of cam, six terms, a drawing of a plate cam with its displacement diagram), plain bearings (forms, materials, PV limits, shaft, clearance and press fit), and leadscrews against ball screws (efficiency, self-locking, back-driving, preload, rolled and ground). Six sections, three drawings, 17 public sources from 11 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Where the friction tables and the leadscrew efficiencies differ, each figure is shown with its source.

### Added (special processes and finishing)
- New page **Special processes and finishing guide** (Reference > Guides): water jet, laser, plasma and flame cutting of plate (what each cuts, heat-affected zone, thickness quoted source by source; drawing of an abrasive water jet head), sinker, wire and hole drilling EDM, ultrasonic machining (drawing), abrasive flow, electron beam and photochemical machining, polishing and buffing with a table of compounds, wire brushes, black oxide, phosphate and chromate conversion coatings, anodising Types I to III and how much the part grows (drawing), decorative and hard chrome, zinc, cadmium, nickel and electroless nickel plating, hydrogen embrittlement, and thermal spraying. Eight sections, three drawings, 34 public sources from 24 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Seven points where the sources differ show each figure with its source.

### Added (drawings and weld symbols)
- New page **Drawings and weld symbols guide** (Reference > Guides): detail and assembly drawings and the parts list, ISO and ANSI sheet sizes, the title block, scales, nine line types (drawing of samples), first and third angle projection with the symbol of each (drawing), sections and hatching, welding symbols read the AWS A2.4 way and what ISO 2553 does differently (drawing of a symbol with its parts named), CAD file formats, model-based definition, and a table of thirteen drawing standards. Eight sections, three drawings, 26 public sources from 21 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Two points where the sources differ show both sides.

### Added (abrasive processes)
- New page **Abrasive processes guide** (Reference > Guides): the grinding ratio and spark-out, centerless grinding (why the work sits above centre, through-feed, infeed and end-feed, lobing; drawing of the wheels, blade and work), honing and its crosshatch (drawing), lapping with a lap softer than the work and flatness in light bands (drawing), diamond and CBN wheels (what each grinds, concentration, the shape code), belt grinding on a contact wheel, platen or slack belt, cut-off wheels, and mounted points. Seven sections, three drawings, 21 public sources from 14 publishers. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Five points where the sources differ show both sides.

### Added (bearings and seals)
- New page **Bearings and seals guide** (Reference > Guides): what each rolling bearing type carries, how to read a bearing number with its type code, series, bore number and suffixes (drawing of 6205-2RS C3 taken apart), tolerance classes (ISO, DIN and ABEC side by side), which ring gets the tight fit with the tolerance classes the sources name, mounting cold and with heat (drawing of the right and the wrong way to press), what a radial shaft seal asks of the shaft and the housing, and the threadlocker colours. Seven sections, three drawings, 20 public sources. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Four points where the sources differ show both figures.

### Added (cutting tools)
- New page **Cutting tools guide** (Reference > Guides): sixteen kinds of milling cutter with where the teeth are and what each is for, the tool materials from high speed steel to diamond with a ranking drawing, hardness and temperature figures and what each must not cut, the parts of a twist drill with a drawing, files (cuts, grades, shapes, filing practice and care), broaches (runs of teeth, rise per tooth, pitch, chip breakers, push and pull, rotary broaching) and boring tools with their overhang limits and what to do against chatter. Six sections, five drawings, 16 public sources. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Four points where the sources differ show both sides.

### Added (measurement)
- New page **Measurement guide** (Reference > Guides): the ways a tolerance is written (limits, unilateral, equal and unequal bilateral) with a drawing of the zones, the ten preferred metric fits on the hole and the shaft basis with what each is for, surface plate grades, flatness, care, support and calibration, checking a micrometer and a caliper against gauge blocks, checking a shaft for runout with V-blocks and a dial indicator, and the surface texture and lay symbols on a drawing. Six sections, three drawings, 19 public sources. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Three points where the sources differ show both figures.

### Added (materials)
- New page **Materials guide** (Reference > Guides): how to read what is stamped on the bar and printed on the certificate. SAE and AISI steel numbers with a table of 17 common series, low, medium and high carbon steel, tool steel letters with an example grade for each group, the five stainless steel families, four cast irons, aluminium alloy series and tempers (F, O, H, W, T, the H digits, T1 to T10, T651 and the other stress-relief codes), copper alloy tempers (H00 to H10, annealed, grain size and as-manufactured tempers), titanium grades, magnesium alloy names, nickel alloy families, zinc die casting alloys, how the Brinell, Rockwell, Vickers, Knoop, Leeb, Shore and Mohs tests work, eight forms of corrosion, and the four EN 10204 certificate types with what to check on a mill certificate. Ten sections, three drawings, 37 public sources. Every statement shows its source keys, and one with fewer than two independent publishers is marked "to be verified". Six points where the sources differ show both figures, among them the carbon ranges and the angle of the Vickers pyramid.

### Added (shop tools)
- New page **Shop tools guide** (Reference > Guides): sharpening a twist drill by hand and what each grinding fault does to the hole, grinding a lathe tool bit, hacksaw and band saw blades with blade break-in and a fault table, hole saw speeds for four diameters from two charts side by side, carbide burr cuts and speeds, choosing between neat oil, emulsion, semi-synthetic and synthetic fluid, and grinding wheel shapes, dressing and truing. Eight sections, three drawings, 18 public sources. Where two charts or suppliers give different figures both are shown.

### Added (CNC lathe and glossary)
- New page **CNC lathe guide** (Reference > Guides): the machine, eight ways to hold the work and when a collet beats a chuck, bar work with a puller or a feeder, the common tools and insert shapes, speeds and feeds, the toolpaths in the order they are run with the Haas cycle for each, parting off (centre height, overhang, feed near the centre, coolant) and live tools with the C axis. Nine sections, four drawings, nine public sources. Four points where the sources give different figures show both.
- New page **Glossary** (Reference > Guides): 108 shop and CNC words in plain language with a search box. 97 of them link to the page that explains the term.
- **Workholding guide**: an eleventh section, from a tenth source, on a flange of spare stock for the clamps, angle plates, dowel pins and shoulder bolts for two-sided plate parts, and several parts from one bar. These come from one source and are marked "to be verified".

### Added (milling toolpaths and workholding)
- New page **Milling toolpath guide** (Reference > Guides): how a part gets from the model to G-code, what 2D, 3D and 3+2 mean, the words every toolpath uses (stepover, stepdown, stock to leave, lead-in), a drawing and table of which toolpath suits which feature, contours with cutter compensation and a worked G41 example, pockets and slots with the ways in (helix, ramp, plunge), chamfer and radius milling, spot, drill and tap, the 3D toolpaths and when each suits, rest machining, pencil passes and 3D tolerances. Twelve sections, three drawings, seven public sources; every statement shows its source keys, and one with a single publisher is marked "to be verified".
- New page **Workholding guide** (Reference > Guides): rules that hold for every setup, the vise and its accessories, aligning a vise, jaw types, making and using soft jaws, squaring a block in six steps, step clamps and fixture plates, thin parts with vacuum, tape and glue, round parts and many parts. Ten sections, two drawings, nine public sources. Where two sources disagree (the heel height of a step clamp) both are shown.
- New tool **Chamfer mill** (Milling > Other milling): from the chamfer width, the tool angle and the tip flat, the Z depth of the tip, how far the tool centre runs out from the wall, the cutting diameter to work the speed out from, and the widest chamfer the cutter reaches, with a drawing to scale.

### Fixed
- `docs/feature-parity.md` gave the size of the formula library as 177; the count had been carried forward from an old figure. The library holds 312 entries.

### Added (CNC mill setup)
- New page **CNC mill setup guide** (Reference > Guides): from a cold machine to a proven first part. The order of work, power on and homing, the keys of the control and what they do, loading tools, four ways to measure a tool length (on the part with paper or a feeler, on a 1-2-3 block, on a tool setting probe, true length from the spindle nose) and what each puts in the work offset Z, the work offset in X and Y with an edge finder or an indicator, loading the program, running it the first time, adjusting for size, shutting down. Three drawings. Written from 13 public sources; every statement shows its sources, and one that rests on a single publisher is marked "to be verified". Key names are those of the Haas control, which the public guides describe.
- **CNC knowledge guide**: inch and millimetre (G20, G21), a table of the special characters in a program, spindle direction (M03, M04) with a drawing, constant surface speed (G96, G97) and its speed limit, and what chip load means.

### Added (shop maths)
- New tool **Prismoidal formula** (Shop maths > Geometry): volume of a tapering solid from its two end faces and the section halfway.
- New tool **Tank contents**: litres and gallons in a cylindrical tank with flat ends, lying or standing, from the depth of liquid, with a drawing.
- New page **Irregular area from equally spaced widths**: the trapezoidal rule and Simpson's rule, checked against three published examples.
- **Areas and volumes**: a circle shows the side of the square of equal area, a square the diameter of the circle of equal area.
- **Calculator**: sec, csc, cot, versin (versed sine), coversin and exsec.
- **Taper** (from Advanced mode): tailstock set-over for a taper turned between centres.

### Changed
- **Taper**: the half angle is worked out in the core, as every other result is.

### Added (units and symbols)
- **Unit converter**: acceleration, rotational speed, dynamic viscosity and kinematic viscosity (factors from the exact definitions in NIST SP 811, checked against its printed values).
- New tab **Prefixes and symbols** on the Unit and fraction conversion page: the 24 SI prefixes, the seven defining constants of the SI and the Greek alphabet with what each letter stands for in BenchMate's formulas. Every entry is printed the same by two publishers.

### Changed
- `docs/parity-audit.md` recounted against the app after 0.5.0: 76 rows that were still marked missing from the first audit are corrected. Nine more rows that the app already covered (unit converter, surface texture, stock weight, j and J fits) are corrected in the third batch.

## [0.5.0] - 2026-11-12
Stage 3 of the plan: the extras. Built on top of 0.4.0.

### Changed (knurling: four methods)
- Knurling blank diameter now has a Method box with four ways to a blank:
  1. diametral pitch knurl (64, 96, 128, 160 DP);
  2. circular pitch knurl (mm or TPI);
  3. measure and count the knurl you have: from a print (spaces counted and the length they cover) or from the wheel (teeth and diameter over the teeth, marked approximate);
  4. trial and error: a nine-step tick-off procedure, each step with its reason and its sources, plus the next blanks to try (0.005 in, 0.127 mm, either way), the growth measured on the trial piece and the blank for a wanted finished diameter at that growth.
- Ticks and typed values stay while the app is open and survive a change of units.
- New sources: Sherline, GenSwiss, Conrad Hoffman and pjsminilathe (quoting ANSI/ASME B94.6-1984). The diametral pitches now have two sources. Where the sources differ on speed, all figures are shown. Two things read and not used are listed on the page.
- `benchmate-core` `tooling`: `knurl_pitch_around`, `knurl_pitch_from_print`, `knurl_pitch_from_wheel`, `knurl_dp_from_wheel`, `knurl_growth`, `knurl_blank_for_finish`, `knurl_trial_step_mm`; tests `knurl_measure_and_count` (Hoffman's print example and the ANSI 96 DP wheel) and `knurl_trial`.

### Added (grinding: wheel to work rpm ratio)
- New tool **Wheel to work rpm ratio (waviness check)** in Grinding, sawing and gears > Grinding. Wheel rpm (typed, or from the surface speed) divided by the work rpm, with a verdict: close to a whole number (waves from a wheel that runs out build up), close to 1/4, 1/3, 1/2, 2/3 or 3/4 (scallops), or neither (what to aim for).
- Also shown: the work speeds to stay away from on either side, what happens as the wheel wears (at a constant surface speed the ratio passes through whole numbers; at a constant rpm it stays), the spacing of the waves on the work, and for a count of chatter marks its frequency and how it compares with the ratio.
- The rule comes from one author (J. Badger, Cutting Tool Engineering, three columns) and is marked single-source; a 2006 paper supports the mechanism. The limit for "close to" (0.02) is BenchMate's own and is shown as such. Two small differences from the printed examples are explained in `docs/sources.md`.
- `benchmate-core` `grinding`: `rpm_ratio`, `rpm_ratio_class`, `rpm_ratio_off_whole`, `rpm_ratio_off_fraction`, `work_rpm_for_ratio`, `marks_frequency_hz`, `wave_spacing` and helpers; tests on both published examples and on the author's good and bad ratios. Own drawing; two proofs on the page.

### Added (gun drilling)
- New tool **Gun drilling: speed, feed, coolant pressure and flow** in Holes and threads > Drilling, for single-flute gundrills from 0.125 to 1.000 in (3.18 to 25.4 mm).
- Cutting speed by material and hardness (eleven material groups, for high pressure and for spray mist, with the maker's percentage adjustments), rpm, feed per revolution by diameter, feed rate and time, coolant pressure and flow, and the longest unsupported drill length.
- The tables are Sterling Gun Drills'. For the steels, botek's guide ranges are shown on their own rows; where the two makers differ both stay visible. The pressure and flow table has one source and says so; UNISIG's general starting flow is shown beside it.
- Over 30 diameters deep the feed is cut by 20 % (Sterling). Between table sizes values are taken on a straight line; outside the table nothing is given.
- Seven "before you drill" notes (pilot hole or bushing, whip, pressure, coolant concentration, filtering and temperature, depth, straightness), each with its sources. Five things read and not used are listed with the reason.
- New core module `deephole` with tests; evidence file `data/refdata/gundrill-evidence.json` with build checks (tables complete, rising or falling as they must, no gap in botek's diameter rows). Own drawing.

### Added (tool wear guide)
- New page **Tool wear guide** in Reference > Guides: a picture index of ten ways an edge wears or fails, then a card for each with what you see, the causes and what to try. New own drawings: the edge "unfolded", with the rake face above the edge line and the flank below it, so the ten can be compared.
- Three wear types added to the seven the CNC guide had: fracture and breakage, flaking, and chip hammering. Flaking and chip hammering are each described by one of the two makers and are marked.
- Each card says whether it is gradual wear (flank and crater wear) or damage whose cause should be found.
- The CNC guide's tool wear section shows the same ten entries with the new drawings and links to the new page.

### Added (M codes per builder, macro system variables)
- **Macro reference: system variables.** A table of system variables per control under the macro facts, grouped (kinds of variable, inputs and outputs, tool data, alarm and timers, control state, modal values, positions, work offsets, settings, pallets). Type a number in the search box (5023, #3000) and the row whose range holds it is shown. Haas: 70 rows from the maker's mill manual (the control before the Next Generation Control). Fanuc: 19 rows, of which 10 have one source only and carry an orange "One source" badge.
- A number that is not listed for a control is reported as not confirmed, never taken from another control: Haas and Fanuc use the #2001 block for different things (length offset on Haas, length wear on Fanuc), and the page shows both.
- **G and M codes: three builders' M-code lists.** Doosan (HP5100 horizontal machining centre, 118 codes), DMG MORI (Mori Seiki NL lathes, 44 codes) and Mazak (INTEGREX e, 47 codes), each from the builder's own manual. They show why an M code must be checked per machine: M29 is rigid tapping on the Doosan list and switches the in-position check off on the Mori Seiki list.
- A machine profile whose control text names Doosan, DN Solutions, DMG or Mori now opens that builder's list.
- Recorded where sources differ: the macro variable number of one tool offset on Fanuc (two sources differ by one).
- Not found in a readable form, and listed as gaps on the page: Fanuc's own M-code and system variable tables, Haas Next Generation Control variable numbers, Doosan lathe M codes.

### Added (troubleshooting for drilling, tapping and grinding)
- **CNC guide**: three new troubleshooting tables. Drilling (10 problems: hole size, straightness, breakage, chipping, wear, chips, burrs), tapping (8: thread size, breakage, chips packing, wear, built-up edge, torn and bell-mouthed threads) and grinding (8: burn, chatter, finish, loading, out of round, feed lines, waves). Written in our own words from seven public pages; every row shows its sources, and a row that rests on one publisher is marked to be verified.
- Where two sources give opposite advice (feed against chipping at the centre of a drill) the row says so.

### Added (SAE parallel side splines)
- New tool **SAE parallel side splines** in Gears and splines (Expert): width, depth and small diameter of 4, 6, 10 and 16-spline fittings for a nominal diameter, in fits A (permanent), B (to slide when not under load) and C (to slide under load), the torque capacity per inch of length at 1000 psi and over a bearing length, and the splined hole drawn to scale. Inch and mm.
- The formulas come from one publisher (Machinery's Handbook) and the page says so; they were checked against 37 values printed in its tables. SAE lists the standard as obsolete for new designs: the page says so and points to the involute spline tool.
- A note appears when the size is outside the range the handbook tabulates, and 4 splines with fit C is refused (the standard has none).
- Two entries in the formula library.

### Added (thread extras)
- New tool **Rolled thread blank diameter** in Holes and threads > Tapping and thread data, for ISO metric (6g, 6h, 4h) and Unified (2A, 3A) threads: the blank diameter by a thread roll maker's rule (maximum pitch diameter less 0.002 in or 0.051 mm), the thread's pitch and major diameter limits, and the handbook's amounts for the size beside it. The two publishers give different rules; both are shown and nothing is merged.
- Enter the major diameter of a trial and the page gives the change to make to the blank (one third of the difference to the middle of the limits; one source, marked so).
- **Tap drill size**: enter a hole as measured and the page gives the thread engagement it produces with a cutting tap and with a forming tap, with a warning over 100 % and under 50 %.
- Two entries in the formula library.

### Added (wire EDM)
- New page **Wire EDM** in Grinding, sawing and gears, with three tabs. **Offset and kerf**: the width of the slot the wire leaves, the wire offset for the first cut (with the stock left for skim cuts) and for the final skim cut, and the smallest inside corner radius. **Taper**: how far a tapered wall moves sideways over its height, the angle from that distance, and how far apart sideways the wire guides must be. **Cut time**: area of the cut, time of the first cut and of up to four skim cuts, and the speed along the path, from the cutting rate.
- The spark gap, the stock and the cutting rate are inputs from the machine's cutting tables. Two published ranges for the gap on the first cut differ (0.001 to 0.002 in and 0.002 to 0.003 in): the page prints both.
- The formulas are in the core (`core/src/edm.rs`) with tests against a free EDM handbook's figures and two worked examples; five entries in the formula library.
- Not included: cutting rates and gaps per machine and wire, sinker EDM.

### Added (thread gauge limits)
- New tool **Thread gauge limits (GO and NOT GO)** in Holes and threads > Tapping and thread data, for Unified threads in classes 2A, 2B, 3A and 3B: the pitch diameter each member of a thread plug and a thread ring is made to, the gauge maker's X tolerance for the pitch and diameter, the smallest and largest size of each member, and a drawing of where the gauge zones sit in the thread's tolerance.
- A gauge maker's pitch diameter chart (15 common sizes) is shown beside the result. It agrees with BenchMate's thread limits in 102 of 105 values; the three that differ by 0.0001 in are shown with a "Chart differs" mark and are not changed (one of them is the 1/4-20 2B maximum already on the list of open questions).
- Thread data: the note under the Unified classes now says that the 3A and 3B pitch limits have been compared with that chart.
- Not included: ISO metric gauges (no public table of the ISO 1502 gauge tolerances could be read), setting plugs, wear limits.

### Added (gauge R&R)
- New tool **Gauge R&R (average and range method)** in Measure and inspect > Quality. Paste the readings of a study (2 to 5 appraisers, 2 to 4 trials, 2 to 10 parts): repeatability, reproducibility, gauge R&R and part variation, each as a share of the total variation, the gauge R&R against the tolerance, the number of distinct categories, and a bar chart against the 10 % and 30 % guidelines.
- The constants K1, K2 and K3 are worked out in the core and checked against the published ones; two published examples and a study worked by hand are core tests. Where programs differ (d2 or d2* for the repeatability) the page says which one BenchMate uses.
- Two entries in the formula library.

### Added (collet nut and pull stud torque)
- New tool **Collet nut and pull stud torque** in Turning > Tooling and Milling > Tool holding. Pick the ER collet size, the nut and the collet bore: the recommended torque from REGO-FIX's table (ER 8 to ER 50, standard and mini nut), the most the maker allows (25 % more), and Techniks' figure for the same size beside it. A small bore takes much less torque than a large one in the same nut, which is why the page asks for it.
- **Pull stud (retention knob) torque** for ISO 20 and 30, 40 and 50 taper holders from three makers (REGO-FIX, MariTool, Techniks), each as printed and in both units. They differ widely (40 taper: 50 N·m maximum, 45 to 55 ft-lb, 76 ft-lb), so all three are shown and nothing is averaged.
- Not covered, and said so on the page: other nut types and tapping collets, TG and DA collets, HSK and other holders without a pull stud, machine builders' own figures.

### Added (material card: composition and machinability)
- **Material equivalents: click a grade for its material card.** A composition chart, machinability rings and the property table, above what each source prints.
- **Composition chart.** One row per element with the limits as printed (a range, a maximum or a minimum), a bar, how many publishers print that limit and a status. 37 steels so far: nine carbon and free-cutting steels, 4130, 4140, 4340, 8620, 52100 and 23 stainless grades. Where two sources print different limits (304 carbon and chromium, 52100, silicon of the alloy steels) both are shown.
- **Machinability rings.** One ring per printed rating, with its condition, its reference material and the publisher. 31 steels on the "AISI 1212 = 100 %" scale from two tables; ratings for different conditions are never merged, so 1018 shows 70 % (cold drawn) and 78 % (condition not stated).
- Not started, and said so on the card: composition of aluminium, copper, titanium, nickel and cast iron grades and of tool steels.

### Fixed
- Knurling: the pitch round the circumference of a diagonal knurl was worked out in the page script. It now comes from the Rust core like every other number.

## [0.4.0] - 2026-11-12
Stage 2 of the plan: drawings and editors. Built on top of 0.3.0.

### Added (G-code editor and simulator)
- **G-code editor and simulator** (was "G-code backplot"): the program box is now an editor with **Undo and Redo** (buttons, Ctrl+Z and Ctrl+Y; every tidy, conversion, insert and delete can be undone), **Insert line** and **Delete line** at the current line, and **Save file**. Clicking in the program or in the listing sets the current line and block.
- **3D view with a view cube**: the mill path can be seen from the top, front, side or in 3D. Drag the 3D view to turn it, click a face of the cube to look straight at it, drag the cube to turn from any view. The origin shows its X, Y and Z axes.
- **Lathe or mill told from the program** (Machine: Auto): from words only one of them uses, such as T0101, G50 S, G96 and G71 with P and Q against G43 H, M06 and Y words. The page says which signs it found; when there are too few, the active machine decides. You can still pick Mill or Lathe yourself.
- **Playback speed**: 2, 8 or 30 blocks a second.
- **Tidy**: renumber the sequence numbers from a start by a step (numbered blocks only, or every block), or remove them; remove comments (the program name on the O line stays) and blank lines; one space between words or none; upper case. Blocks that name other blocks keep working: the P and Q of the lathe cycles G70 to G73, P of M97 and M99 and GOTO follow the new numbers, and numbers that are named are kept when the rest are removed.
- **Inch / mm**: convert a program between inch and mm. Lengths, feeds and G96 surface speeds are converted, G20 and G21 swapped, and on a lathe the whole-number depths of G74, G75 and G76 are converted as counts of the least input increment. You choose how a length with no decimal point is read (whole units, or least input increments); every lathe cycle block, macro statement and unusual word is listed for you to check. Offsets stored in the control are not in the program and are not converted, and the page says so.
- `benchmate-core`: new module `gtidy` (`tidy`, `convert_units`, `detect_machine`, `word_num`, `convert_length`, `convert_surface_speed`, `convert_increments`) with 10 tests.

### Added (2D sketcher and DXF)
- **2D sketcher** (Programming > Simulate and draw): draw points, lines one after another, arcs through three points, circles (centre and a point, or a typed radius `r5` or diameter `d10`), rectangles and one-line text, on named layers with a colour each. Points are clicked or typed: `x,y`, `@dx,dy` from the last point, `@length<angle`. Wheel to zoom, drag to move the view, Fit to see everything.
- **Snaps**: end, crossing, middle, centre, quadrant, tangent, square onto a line or circle, the nearest point on a line, and a grid with a spacing you choose. Each can be switched off. The nearest snap point in reach wins and the pointer says which kind it found. "Level or upright only" keeps new points at 0 or 90 degrees from the last one.
- **Select, measure, edit**: click an entity for its length, direction, radius, arc length, chord, perimeter and area. Two lines selected give the angle between them and where they meet (or how far apart they run); two holes or points give the centre distance; a line and a hole give the distance square to the line. **Measure** gives distance, X and Y parts and direction between any two points. Move, Copy, Delete, Clear, and **Undo and Redo** for every change (200 steps).
- **Open DXF**: reads LINE, CIRCLE, ARC, POINT, TEXT, MTEXT (as one line), LWPOLYLINE and 2D POLYLINE with their arcs, layers, layer colours and units. Everything else in the file (splines, ellipses, blocks, dimensions, hatches, 3D and paper-space entities) is counted and listed by type, never guessed at. A file that states no units is taken in the drawing units and the page says so. Binary DXF and DWG files are named as such.
- **Save DXF**: R2000 (units stored) or R12, with polylines or with every polyline written as separate lines and arcs. Degree, plus or minus and diameter signs in text are written as the `%%d`, `%%p` and `%%c` codes every DXF reader knows.
- **Drawing units**: mm or inch per drawing; changing them converts every size by 25.4 (or, unticked, only relabels the numbers).
- **DXF shapes**: new option **Outlines as separate lines and arcs**, for programs that draw the arcs of a polyline as straight lines or do not read polylines; and **Open in the sketcher** on every shape, to add to it or measure it.
- **Checked in other programs**: 44 sample files (every shape and two sketches, R2000 and R12, as polylines and as lines and arcs) were opened in LibreCAD 2.2.0.2, in the DXF importer of Inkscape 1.2.2 and in OpenSCAD 2021.01, and the size each program drew was compared with ours. LibreCAD and Inkscape agree on all 44. OpenSCAD agrees on the 29 it can read in full; it draws polyline arcs as straight lines and skips R12 polylines, which is what the new lines-and-arcs option is for. `scripts/check_dxf_cad.py` repeats the check. ezdxf reads all 78 sample files with no audit errors, and its own taking-apart of each polyline gives the same lines and arcs as ours, piece by piece.
- `benchmate-core`: new module `sketch` (the drawing, undo history, `snap_from`, `pick`, `info`, `between`, `arc3`, `rect`, `intersections`, `tangent_points`, `foot`, `measure`, `polar`, `ortho`, text form and display list) with 13 tests; `dxf` gains a general document (`Doc`, `Geo`), POINT and TEXT writing, `Doc::exploded`, `read_dxf` and 6 tests.

### Added (insert builder)
- **Insert designation: tap a code together.** The pickers are now one row of keys per position (shape, clearance, tolerance class, type, size, thickness, corner, hand); each shape key carries a small picture of the shape, each size key shows the inscribed circle and the size number it gives for the chosen shape. Typing a code lights the matching keys; tapping a key rewrites the code.
- **Live insert drawings, to scale.** A top view with the real outline (corner radii included), the inscribed circle, the cutting edge length, the corner angle and radius; and a section at the same scale with the thickness and the flanks leaning in by the clearance angle. Under them: cutting edge length, the straight part of the edge between the radii, where the radius meets the edge, how far the nose tip sits back from the sharp corner, centre to nose tip, corner height m, overall size and the bottom face of a positive insert. Round inserts are drawn as their circle. Shapes A, B, K and L are not fixed by the inscribed circle and stay a sketch without dimensions; a corner radius of half the inscribed circle or more is refused with the reason.
- **Fixing hole to size** for inserts with a cylindrical hole and 0 degree clearance (types A, M, G): d1 from ISO 3364 Table 1 (two sizes confirmed by a Tungaloy table). Other holes are a dashed circle for position only.
- **Linked to the advisor**: *Use in the turning advisor* and *Finish from this radius* open those pages with the insert's nose radius filled in (in the units in use); *Save to my tools* adds the insert to the tool library, where the advisors pick it; *Open in the sketcher* and *Download DXF* give the outline and its inscribed circle as a drawing in millimetres.
- **Checked against ISO 3364:1997**: the 18 corner heights m that the standard's public preview prints for triangular, square and 55 degree rhombic inserts are reproduced by the core to 0.001 mm (the standard works from the inch radii: code 08 is 1/32 in = 0.794 mm, not 0.8). The same standard adds evidence for the type letters: A, M and G have a cylindrical hole; A no chip breaker, M on one face, G on both (the chip breaker meaning of A, M and G and the hole of M are now Confirmed; the hole of G is one source).
- `benchmate-core`: new module `insert` (`corner_angles`, `sharp_corners`, `outline`, `dim`, `base_ic`, `doc`) with 8 tests; wasm exports `insert_outline`, `insert_dim`, `insert_base_ic`, `insert_dxf`.

### Added (live spline tooth profile)
- **Involute splines: the tooth space and its pin, enlarged and live.** Under the whole-spline picture there is now one tooth space of the shaft and one of the hub, to scale, with the teeth either side, the pitch circle, the base circle where it is in view, the measuring pin, its centre and the two points where it touches the flanks. The flanks are the true involute. Typing an actual tooth thickness, space width or pin size redraws it at once.
- **New results**: the diameter on which each pin touches the flanks (the pitch diameter for the ideal pin), and a warning when a pin cannot measure: it does not touch the involute flanks (too large, or too small to reach them), it sits on the root, or it does not stand proud of the teeth.
- **The drawing matches the computed dimensions**, by test: the thickness measured on the drawn profile at the pitch circle is the calculator's value, the pin centre is where the measurement over or between pins puts it, and the contact point is half a pin diameter from the centre (core test over four splines, external and internal, even and odd tooth counts; page test on the drawn picture, also with a typed thickness and space width).
- `benchmate-core`: `gears::space_view` and `space_view_flat` with 2 tests; wasm export `gear_space_view`.

### Added (feature control frame read out in plain words)
- **Feature control frame builder: the frame is read out.** The plain English paragraph has become a full read-out of the frame as built: the frame as it is said aloud, left to right; the demand in one sentence beside a sketch of the tolerance zone; the set-up order of the datums; a table that takes each box of the frame in turn and says what it means (the diameter sign, each modifier, each datum and its boundary); how the tolerance is usually checked and what is easy to get wrong. No quiz.
- **Worked sizes.** Type the size limits of the hole or pin and the read-out shows the actual size, bonus and tolerance allowed at maximum and at least material, and the virtual condition with the gauge it stands for. The numbers come from the core, the same formulas as the bonus calculator.
- **Linked on.** Buttons send the frame's values to the bonus and virtual condition calculator, the true position check and the unequal profile zone calculator, and open the datum explainer and the guide.
- An invalid frame is still read box by box, under a warning that it has no defined meaning.

### Added (text engraving)
- **Text engraving** (Programming, Cycle generators): type a text, pick one of nine stroke letter styles (the Hershey fonts: sans, serif, italic, bold, script and Gothic English, single and double line), give the height of the capitals, and see the text to scale. On a straight line at any angle or round a circle with the letter tops outward or inward; start, middle or end on the position typed; letter width, letter space and line pitch; mirror image for a mould or a stamp. Accented letters and signs such as Ø, ° and ± are in the fonts; a letter a font does not have is named and left out.
- **Results:** overall size and corners, letters, strokes (plunges), length engraved, length of the lifted moves, and the line width of a pointed cutter at the depth typed (tip flat + 2 x depth x tan of half the angle, checked against two published values).
- **Program:** plain G00/G01 for Generic ISO / Fanuc-style and Haas, with the same warning header as the other generators, cycle time and the active machine check. Strokes inside a letter are taken nearest end first and joined where they carry on, so the cutter lifts less.
- **Sent on:** Open in the simulator, Send to the sketcher, Save DXF (R2000 or R12). The DXF was opened in ezdxf in both forms with no errors and the same total length as the core reports.
- The font files are shipped unchanged in `data/fonts/hershey` with their own use notice; the acknowledgements it asks for are printed on the page and in the README.
- `benchmate-core`: new module `engrave` (SVG font reader, layout, stroke order, lengths, drawing) with 10 tests; `gcode::gen_engrave` with 2 golden programs and 3 more tests, one of which engraves every font and reads the program back in the simulator. wasm exports `engrave_font`, `engrave_layout`, `engrave_info`, `engrave_missing`, `engrave_program`, `engrave_dxf`, `engrave_v_width`, `engrave_v_depth`.
- The G-code editor and simulator can now be handed a finished program by another page.

### Added (rotary axis helper)
- **Rotary axis: where a point goes** (Programming, Rotary axis): a point on the part at A0, B0 or C0, the centre line of the axis and the angle it is sent to give the X, Y, Z of the point after the move, its distance from the axis, the straight-line distance it moved and the turn in words. The drawing looks along the axis from its + end and shows the point before and after, to scale, on the circle it travels.
- **Which way is plus** is a box, not a guess: ISO 841 states positive A, B and C for the tool relative to the work, so a table that carries the part turns the other way (the default), and builders do not always follow the standard. A row tells you to jog the axis a few degrees plus and compare with the drawing.
- **Rotary axis feed** (same section): for a diameter and the feed wanted along the surface, the degrees per minute of a block that only turns (type either, the other is filled), the length round the part, the length of a cut that turns and moves along the axis in one block, its time, the inverse time (G93) feed word and the rotary speed during the block. The drawing is the surface unrolled flat with the cut as the sloping line.
- The feed page reproduces the worked example of the Fadal user manual (4 in diameter, 90 degrees with 3 in along, 25 in/min: 4.3439 in, 517.97 degrees per minute, F5.755) and is checked against four more published values. Two lines on one source page that disagree with its own formula are recorded in `docs/rotary.md` and not used.
- No G94 feed word is printed for a block that turns and moves at once: controls read it differently and only one reading has a source. The page says so and gives the G93 word, which means the same on every control that has it.
- `benchmate-core`: new module `rotary` (`rotate_point`, `part_point`, `radius_from_axis`, `arc_length`, `angle_for_length`, `deg_per_min`, `surface_feed`, `move_length`, `move_time_s`, `inverse_time_f`, `rotary_rate`) with 5 tests. New document `docs/rotary.md`.

### Added (G-code snippets per control)
- **Cycle blocks only** on every program generator (drilling and tapping, thread milling, lathe threading, taper, groove and cut-off, keyway broaching, G71/G70, text engraving): a fold above the program with just the cycle blocks, to paste into a program of your own, and a Copy button. Comment lines at the top say what must already be set before the blocks: the modes, the spindle, and where the tool stands.
- **G-code box on the calculators**: Bolt circle and Rectangular hole grid (a drilling or tapping cycle at the holes), Drill point length (a drilling cycle to the depth), Spot and centre drill depth (a G82 spot cycle to the depth), Tap drill size (a G84 tapping cycle with the pitch of the thread), Spindle speed, Milling feed rate and Lathe feed (the spindle start and the feed word; on a lathe also constant surface speed with its G50 clamp, and feed per revolution or per minute). **Open in the full generator** carries the control, the cycle, the values and the holes over.
- **Per control**: the blocks are written in the dialect of the control picked in the box; until one is picked, the control named in the active machine is used. Generic ISO 6983 / Fanuc-style and Haas are supported, as for the generators. A machine with a control whose format is not confirmed yet (Siemens, Heidenhain, Mitsubishi, Okuma) is told so and gets nothing to copy.
- **Nothing invented**: a box starts with no spindle speed, feed or depth and asks for them. What the calculator knows (hole positions, depth, pitch) is filled in and locked.
- **Drill point length**: new optional box "Hole depth at full diameter" gives the depth to program to the drill point.
- `benchmate-core`: every generator marks its cycle blocks and `Program::snippet` holds them, so a snippet is always the same lines as the program; `gcode::gen_words` (spindle and feed words); `drill_tip_depth`. 23 golden snippets beside the 23 golden programs, each checked to be a run of whole lines of its program, free of program start and end codes, and readable by the simulator on its own; 3 more tests. New document `docs/snippets.md`.

### Fixed
- Insert designation: the type letter G (as in CNMG) showed no fixing hole, because no maker key that could be read printed it. ISO 3364 does.
- DXF text strings: a caret in a text is written as caret and space, as the DXF reference asks, so it is not read as a control character.

## [0.3.0] - 2026-11-11
Stage 1 of the plan: the physics behind speeds and feeds. Built on top of 0.2.0.

### Added (cutting forces)
- **Specific cutting force (kc)** (Turning and Milling, Speeds and feeds): pick a work material group (39 groups after VDI 3323: steels, stainless, cast irons, aluminium, copper alloys, high temperature alloys, titanium, hardened materials) and get kc at the chip thickness of your cut by Kienzle's formula, kc = kc1.1 x h^(-mc), for turning (feed and entering angle), drilling (feed and point angle) or a chip thickness you type. The table is Iscar's; what Sandvik Coromant and Mitsubishi Materials print for a similar material is shown beside it and never mixed in, because they differ (by half as much again for stainless steel). A graph shows kc against chip thickness with your cut marked.
- **Drill thrust, torque and power** (Holes and threads, Drilling): torque, feed force and net power from the drill diameter, feed, speed and point angle, with kc from the material group at the chip thickness of each lip or typed, and the share of the active machine's power at that speed.
- **Tap torque and power** (same page, second tab): torque for a cutting tap from the thread size and material (Md = kc x P^2 x d / 8000), or the range for a forming tap, and the power at your tapping speed. Metric pitch or threads per inch.
- **Chip thinning: entering angle and round inserts** (Milling, Engagement; second tab of the new Chip thinning page): the feed per tooth that gives the chip thickness you want on a 45 degree face mill, a high-feed cutter or a round insert at a given depth, or the chip a feed gives. Swap pair, table feed, drawing of the chip between two passes.
- **Slender part deflection** (Turning, Stock and workholding): how far a long thin part is pushed away from the tool and the oversize that leaves on the diameter, held in the chuck only, with a tailstock centre or between centres, with the other two set-ups shown for comparison and a drawing of the shape as turned.
- `benchmate-core`: new module `cutforce` (`kienzle_kc`, `lead_chip_thickness`, `lead_feed_for_chip`, `round_insert_kappa_deg`, `round_insert_hex`, `round_insert_fz_for_hex`, `drill_chip_thickness`, `drill_power_kw`, `drill_torque_nm`, `drill_thrust_n`, `tap_torque_nm`, `form_tap_torque_nm`, `power_from_torque_kw`, `turn_work_deflection`, `turn_work_deflection_max`), with tests; five drawings; smoke checks.

### Added (speeds and feeds advisor)
- **Milling advisor** (Milling, Speeds and feeds): pick the work material, the end mill and the kind of cut (slot, shoulder roughing, high-speed path, finishing). The advisor starts from a published cutting speed and chip load for that material, tool material and cutter diameter, suggests a width and depth of cut, raises the feed for chip thinning in a light cut, then checks the cut against the active machine (top speed, top feed, power and torque at that speed) and the stiffness of the tool. Three sliders in plain words: how hard the cut is, aggressiveness (place in the printed chip load range) and speed (place in the printed speed range). The table value is shown beside the corrected one.
- **Locks.** The width and depth boxes show the suggestion in grey when empty. Type your own value and it is locked (a padlock closes): the advice works around it and never changes it. If a limit is passed the depth comes down first; with the depth locked, the width; with both locked, the feed. The padlock button unlocks a value or locks the suggestion.
- **"What is limiting this cut" card** on every advisor: names the one limit that binds (tool deflection, spindle power, spindle torque, top spindle speed, top feed rate, or nothing) with one fix in plain words, above status tiles for speed, power and deflection that turn amber at 80 % of a limit and red above it.
- **Drilling advisor** (Holes and threads, Drilling): speed from the table for the material, feed per revolution from the table by drill diameter, checked against the machine, with torque, thrust and power, the point length to add to the depth, time to depth, removal rate, and a button that fills the drilling cycle generator (G81, or G83 when deeper than 3 diameters) with the speed, feed and depth.
- **Reaming advisor** (same place): speed and feed from four publishers side by side (they do not agree, and the page shows each), the stock to leave from two of them and the hole to drill first.
- **Tapping advisor** (same place): spindle speed for a cutting tap from a published table for the material, and the feed rate that goes with it. A tap must feed one pitch per revolution, so the machine's top speed or top feed slows the spindle and never changes the feed per revolution; the speed is rounded down to a whole RPM so S and F in the program multiply out exactly. Time in and out, and buttons that fill the tapping cycle (G84) and the tap torque page. One publisher, and the page says so.
- **Plunge roughing** (Milling, Speeds and feeds): speed and feed for roughing by feeding an end mill straight down and stepping along, from the milling tables and a published plunging rule. Three publishers print a rule and they do not agree (25 % of the feed with 75 % of the speed; 35 to 50 % of the feed; under 50 %): each is shown as printed and the most cautious is the default. Cusp left between plunges, the largest spacing that still meets, removal rate, time, a power estimate checked against the machine, a lockable feed per tooth and a drawing from above.
- **Turning advisor** (Turning, Speeds and feeds): speed from the table for HSS or carbide, feed from the nose radius of the insert (a third to a half of the radius), depth of cut, cutting force, power and torque against the lathe, and the finish the feed will leave. Feed and depth can be locked.
- **Boring bar: overhang and deflection** (was Boring bar deflection): pick the work material and the cutting force is worked out for you (or type kc or the force as before). The feed is suggested from the nose radius and the depth of cut is the deepest the bar will take inside the allowed deflection; a typed feed or depth is locked. An overhang slider in bar diameters is linked to the overhang box, and the drawing bends the bar as you drag it. A **damped (anti-vibration) bar** option uses the makers' overhang figures for damped bars. The limit card names the overhang (past the lowest figure the bar makers print for that kind of bar) or the bar deflection, with the overhang or depth that would fit, and a button sends the cut to the turning advisor for its speed.
- **Slitting saw speeds and feeds**: pick the work material and the saw material (HSS or carbide) for a starting speed and feed per tooth from a saw maker's sheet, with sliders for the place in the printed range. A typed speed or feed is locked and used as it is. The table shows what the sheet prints for carbide and HSS saws. One publisher, and the page says so.
- **Stability chart** in the milling advisor: the depth of cut at which chatter starts against spindle speed (stability lobes), with a speed marker you drag or move with a slider. The readout gives the limit at that speed, the chatter frequency, the nearest best speeds, and a button to run the advisor at the marked speed. The model is simple and says so: the tool alone as a round bar clamped at the holder, one vibration mode, damping ratio and force angle assumed unless you enter them. In Expert mode a tap test (natural frequency, stiffness, damping ratio) replaces the model. Where the best speeds are too close together to aim for, and where low-speed cuts sit above the line, the chart says what it cannot judge.
- **Chatter on the limit card** of the milling advisor: a Chatter tile says whether the cut is below or above the stability line at the advised speed. When power, torque and deflection all fit but the cut is above the line, the card names chatter and gives one fix: the next best speed the machine can reach, or the depth that fits. At low speeds, where the simple model cannot judge (it leaves out process damping), the tile says so and the card does not blame chatter.
- **Finish estimate** in the milling advisor: the theoretical Ra the feed leaves on the wall, with the figure for one tooth marking because of runout, and a button that opens the Milling surface finish page with the cut filled in.
- **Material removal rate and power** now checks the active machine: with the diameter being cut it works out the spindle speed, the power the spindle has at that speed (torque below the base speed, power above it) and the share the cut uses, and says when the cut is over the limit.
- **Publishers side by side**: each advisor ends with a table of what every publisher prints for that material, which one was used, and whether the others print a higher or lower speed. Nothing is averaged. 22 material classes; the starting tables are Harvey Tool, RedLine Tools, the University of Pennsylvania and University of Florida guides, LittleMachineShop, ICS Cutting Tools and Gammons Hoaglund (docs/sources.md, "Advisor").
- **Send to** buttons under the results of the advisors: the milling advisor opens the Cut check with the same cut, or the feed calculator; the turning advisor opens pass time and finish; the drilling advisor opens the drilling cycle and the thrust and torque page. The milling and turning advisors also open Tool life and cost per part with the cutting speed filled in (the Taylor exponent stays your own figure: no open table of exponents was found).
- **Milling advisor, ball nose**: pick a ball nose end and the spindle speed is set at the largest diameter in the cut, 2 x sqrt(ap x (D - ap)), so a shallow ball cut runs faster than a square end at the same table speed. The page shows that diameter and sends the cut to the Ball-nose cutters page.
- **Milling advisor, stick-out slider** (Short, Normal, Long) linked to the stick-out box, in tool diameters.
- **Tool life from your own Taylor figures** (Expert, milling and turning advisors): type your exponent n and constant C and the advisor shows the tool life at the advised speed.
- **Machine profiles**: spindle taper or holder, a rigidity class (sets where the advisor's "How hard is this cut" slider starts) and the holder and spindle stiffness from a push test, which the deflection checks use when their own box is blank.
- **Chip breaker range** in the turning advisor (Advanced): type the feed and depth range printed for the insert's chip breaker (insert box or catalogue) and the suggested feed and depth are held inside it. A tile and a small chart show whether the cut is inside the range; outside it the page says which side and what to expect. The tool library can store the range with an insert, and picking the insert fills it in. BenchMate ships no ranges of its own.
- **Holder and spindle stiffness** in the deflection checks (Tool deflection, Cut check and optimiser, Milling advisor; Advanced): enter the stiffness of the holder and spindle at the holder face in N/µm and the holder's give is added to the bending of the tool. The Tool deflection page works the stiffness out from a push test (a known pull on the holder and the indicator reading) and shows how much of the tip movement is the tool and how much the holder. Blank means rigid, as before, and the page now says so. BenchMate prints no typical stiffness: it is your own measurement.
- Page engine: a slider can be one half of a linked pair (the overhang slider and box).
- Page engine: slider fields with a word beside them, lockable fields with a suggestion, a results panel for tiles and cards, send buttons, and wrapping text tables.
- `benchmate-core`: new module `lobes` (`sdof_frf`, `cantilever_fn_hz`, `cantilever_tip_stiffness`, `ks_resultant`, `orientation_factors`, `lobe_blim`, `lobe_phase`, `lobe_rpm`, `lobe_critical_depth`, `lobe_limit_at_rpm`), with a published worked example (Tyler and Schmitz 2013, turning stability limit 0.37 mm) and a cross-check against a direct scan of every lobe.
- `benchmate-core`: new module `advisor` (`advise_mill`, `advise_turn`, `advise_drill`, `advise_hole`, `mill_engagement`, `drill_feed_range_in`, `ream_predrill`, `drill_time_min`, `mrr_drilling_cm3_min`, `advise_bore`, `bore_depth_for_deflection`, `bore_overhang_for_deflection`, `advise_tap`, `tap_time_min`, `chip_window`, `hold_in_range`, `advise_plunge`, `plunge_cusp`, `plunge_max_step`, `plunge_mrr_cm3_min`, `plunge_count`, `plunge_rough_time_min`, `range_pick`, `lerp_at`, `apply_factor`), with 24 tests: nine published worked examples (five from the University of Florida handout; Mitsubishi Materials face milling power, turning power and drilling speed, feed and time; Open Oregon end mill), which with the stability limit in `lobes` makes ten for the advisor, locked values never changing, and the right limit named in each test case. Four drawings; smoke checks for the default values, the locks and the limit card.

### Changed
- The drilling cycle generator can be filled from another tool.
- Radial chip thinning is now the first tab of a Chip thinning page.

## [0.2.0] - 2026-11-11
### Added (the 0.2.0 overhaul: shell and look)
- **Modes**: a Simple / Advanced / Expert selector in the top bar, remembered between runs. Simple lists 16 everyday tools with only their main inputs; Advanced lists every tool; Expert also opens every working, constant and evidence table. A mode never changes a calculation.
- **Workspaces**: the tools are regrouped by the job into Turning, Milling, Holes and threads, Grinding, sawing and gears, Measure and inspect, Shop maths, Programming and Reference, each with a landing page of cards. Related tools share one page with tabs (for example Feed conversions, Hole patterns, Limits and fits, True position, DXF shapes), so 156 tools sit on 126 pages.
- **Home dashboard**: a page of widgets you add, remove, resize and reorder (drag, or the arrow buttons). Widgets: any calculator in small form, favourites, recent tools, pinned results, the calculator, tip of the day, tool library and what's new. The first run asks what you mostly do and builds a starter layout.
- **Calculator panel**: the calculator opens over any page from the top bar or with Alt+C, and from the small calculator button in any number box, which puts the answer back into that box.
- **Calculator: lengths with units.** Type `12.7mm + 1/2 in`, `3 7/16"`, `5' 3 1/2"`, `5 thou` or `25 um` and the answer comes back in the app's unit, with the other unit beside it. Units: in, ft, thou, mm, cm, m, um. All conversions use the exact definitions (1 in = 25.4 mm, 1 ft = 12 in).
- **Calculator: degrees, minutes and seconds** typed as `29°30'15"`, anywhere an angle goes.
- **Calculator: Speed function** in the functions drawer: diameter with surface speed gives RPM, or RPM gives surface speed, in the app's units.
- Calculator: curly quotes, primes and the printed × ÷ − signs are read as typed or pasted. Bolt circle coordinates that should be 0 no longer show as a tiny number such as 6e-17.
- **Common controls on every calculator**: a large main result, more or fewer decimal places, reset, copy the results, pin a result (with its inputs) to Home, favourite star, and "Formula and sources". Boxes that must hold a number are marked when empty.
- **Linked pairs**: on Spindle speed, Milling feed, Lathe feed, C-axis feed and Ball-nose cusp, type in either box of a pair (for example surface speed or RPM) and the other is worked out.
- **Search** in the top bar (Ctrl+K or /) across every tool and tab, with keyboard selection.
- **Compact view**: one column, the tool list as a drawer and a bottom bar, for a narrow window. Auto (below 820 px), On or Off in the view menu.
- **Accent colour**: choose the colour of the selected keys, headings and highlights in the view menu, from eight swatches (amber is the standard) or any colour from a colour picker. It is remembered. The lettering on a key turns black or white to suit the colour, and where the colour is used as text it is lightened or darkened until it is readable on the panel.
- **What's new** page built from this changelog, and a **tip of the day** (BenchMate's own tips).
- **Drawing kit** (`app/dk.js`): one engineering-drawing style for all drawings (part outlines, centre lines, dimension lines, angle arcs, leaders, hatching) that follows the light and dark themes; first drawings for Spindle speed and Bolt circle.
- **A drawing on every calculator.** 93 drawings in the drawing-kit style, live and to scale where it helps and labelled with your own numbers: 28 for cutting (speeds and feeds, milling, turning, sawing, drilling, grinding), 15 for threads (one thread-form generator draws ISO, Unified, UNJ, Whitworth, ACME, trapezoidal, buttress and pipe forms from their real proportions), 26 for gears, GD&T and mechanics, 20 for fits, measuring and shop tools, plus spindle speed, bolt circle and hole grid. Every number written on a drawing is an input or a result from the Rust core; the JavaScript only places things. Tools with nothing typed yet show the same picture with letters in place of numbers.
- **Drawing panel**: screens that are not plain forms (thread tables, limits and fits, gauge blocks and others) get a folding "Drawing" panel at the top with their reference drawing; open or closed is remembered.
- `tests/smoke/shot.mjs`: takes a screenshot of any screen for checking layouts and drawings.
- `tests/smoke/sheet.mjs`: lays any set of drawings (or all) out on one contact sheet, in either unit system and theme, and fails if any part of a drawing falls outside its frame.
- The smoke test now checks that every calculator shows a drawing with its default inputs (reference tables, converters and managers are listed in the test as having nothing to draw).
### Changed (the 0.2.0 overhaul: shell and look)
- New look of BenchMate's own, **Machine control**: the app is styled as a CNC control panel. A dark enamel chassis, results on black readout screens with green digits, hard keys for buttons and tabs, amber for the selected key and for headings, and dimension lines in blue on the drawings. Square corners, no soft shadows, no background grid. Same bones as before: top bar, left rail, content area, token CSS.
- Dark is now the standard theme. The view menu has Dark, Light (a pale enamel panel with LCD-style readouts) and Auto (follows the system).
- The address now follows the screen (`#/home`, `#/w/turning`, `#/t/rpm`), so Back and Forward work and the app reopens where you left it. Input values are kept between runs.
- Smoke test rewritten for the new shell: first-run question, dashboard changes kept after a restart, every tool in all three modes and both unit systems, Compact view at 420 px, search, the three themes, the accent colour (swatch, picker, kept after a restart), linked pairs and the calculator.
### Fixed (the 0.2.0 overhaul: shell and look)
- Links to sources (for example on G and M codes) were the browser's default blue and purple, which was hard to read on a dark panel. They now use the accent colour.
- Desktop app: a link to a source on the web did nothing when clicked, because the app only loads its own pages. It now copies the address and says so.
- The G-code backplot redraws in the new colours when the accent colour changes, not only when the theme changes.
- Shaft torsion listed two rows both named "Angle of twist" (degrees and radians). The second is now "Angle of twist in radians".
### Added (everyday helpers)
- **Thread identifier** (Holes and threads): type the diameter and pitch you measured on an unknown screw, nut or tapped hole (pitch in mm or threads per inch) and it lists the closest standard threads from every thread table in the app: ISO metric, Unified (with the constant-pitch series), Whitworth, BSP, NPT, BA, ACME and Stub ACME, trapezoidal and miniature. Each row shows how far your diameter and pitch are from that thread and whether it is the closest, close or only possible, and opens that thread in its own tool. It warns when two threads fit about equally (for example 3/8-16 UNC and 3/8 in BSW). The search rule is BenchMate's own and is described on the page.
- **Limits and middle of a tolerance** (Measure and inspect): type a toleranced size as the drawing gives it (a size with two deviations, a size with an equal plus and minus, or two limits) and get both limits, the tolerance and the middle, which is the size to program so the same tolerance is left on both sides, in both unit systems.
- **Wear offset adjustment** (Measure and inspect, Programming): type the measured size and the target and get the change to make to the wear offset, with its sign, in words, and the new offset value. Covers a turned diameter or bore (X offset as a diameter or a radius), outside and inside sizes milled with cutter compensation (D as a radius or a diameter), depths below Z zero and heights left. The turned diameter and outside milled size rules are each confirmed by two publishers; the inside size, depth and height rules are BenchMate's own arithmetic from how G41 / G42 and G43 work, and the page says so and tells you to cut and measure again.
- `benchmate-core`: `pitch_tpi`, `thread_match`, `tol_limits` and `offset_adjust`, with tests; smoke checks for the three tools.
- **Milling surface finish** (Surface finish, third tab; also listed under Milling): theoretical Ra and Rt left on a floor by the corner radius, or on a wall by the cutter diameter, from the feed per tooth, both with every tooth cutting alike and with one tooth marking the surface because of runout (marks a feed per revolution apart). Drawing of the feed marks. Two sources for the floor and the wall formulas; the page lists what is not covered (sharp-cornered end mills on a floor, wiper flats).
- **RMS (Rq) on the surface finish conversions**: the RMS value for a sine-shaped profile (Ra x 1.11) and the Ra for an RMS number, with the ratios for four ideal profiles from the core and the measured ratios by process that Quality Magazine reports, and a plain warning that 1.11 is a low estimate and not a conversion.
- `benchmate-core`: `mill_finish`, `profile_rq_over_ra`, `rq_ra_convert`, with tests.
- **Worked example panel**: a calculator can now carry a published worked example. "Worked example: check the maths" under the result shows the example's inputs, the published answer and BenchMate's own answer side by side, marked Agrees or Differs, names the source, and loads the numbers into the calculator with one button. The first five are on Taper (the NPT pipe taper), Limits and middle of a tolerance (a 25 g6 shaft), Wear offset adjustment (Modern Machine Shop), Bandsaw cut time (Machinery's Handbook, by name) and Balancing (IRD Balancing). The test run fails if any example stops agreeing. More are added as each tool gets a named example.
- **Print a page**: a print button on every tool page. The paper shows the inputs, results, drawing, working and sources in black on white with a dated footer, without the menus.
- **Link with the numbers**: a link button on every tool page copies a link that reopens the calculator with the same numbers and units. In a browser it is a full address; in the desktop app, paste it into the search box and press Enter.

### Added (improved tools)
- **Tap drill size**: thread engagement slider (55 to 85 %, value shown) and a Cut tap / Form tap choice. Each tap type keeps its own engagement, starting at 75 % for cutting and 65 % for forming (USCTI and FM Carbide for cutting; Besly and FM Carbide for forming, quoted as ranges). The result shows the theoretical hole for both tap types and, for each, the nearest number, letter, fractional and metric drill below and above with the difference and the engagement that drill really gives.
- **Spot and centre drill depth**: pick a standard centre drill by type and size: inch plain (#000 to #10, 60, 82 or 90°) and bell type (#11 to #20), metric type A (ISO 866 / DIN 333 A), type B (ISO 2540) and type R (ISO 2541). Shows body, pilot diameter, pilot length (a range for metric), bell or d2 diameter and included angle, each with its publishers and status, the largest countersink the size can make, the depth to reach your countersink diameter (for both ends of a pilot length range) and the diameter at a depth. Data in `data/refdata/centredrills-evidence.json` from seven publishers and two ISO previews; single-source and differing values are marked.
- `benchmate-core`: `spot_chamfer_dia` (diameter a pointed tool cuts at a depth; was worked out in the screen) with tests, and table-size tests for `centre_drill_depth`.
- **Chord, arc and sagitta**: enter any two of radius, included angle, chord, sagitta and arc length (all ten pairs) and get the rest with segment and sector areas. Chord + arc length and sagitta + arc length are solved in the Rust core by bisection on a bracket where the function is monotonic; where two arcs fit (radius + chord, and some sagitta + arc length pairs) both are offered. The 3-point circle is unchanged.
- `benchmate-core`: `arc_from_two`, `arc_two_flat`, `arc_sl_peak` and a general `bisect`, with tests that rebuild minor and major arcs from every pair.
- **Unit converter, angles**: type an angle as degrees-minutes-seconds, % slope, slope 1 in n, taper per foot, taper ratio 1:x or rate of taper, and see it in every angle unit; any angle is also shown as DMS, slope and taper with the half angle. Factors are exact (1 gon = 0.9°); tests against ISO/R 1119 (1:20 = 2°51′51.1″), the grade-of-slope examples and the NPT taper.
- `benchmate-core`: `units::dms_to_deg`, `angle_form_from_deg`, `angle_form_to_deg` with tests.
- **Bandsaw cut time**: single piece or bundle (pieces across and layers high) for round bar, rectangle and tube: metal area, feed height, effective width, cut time from the down-feed and from the cutting rate, and time per piece. Cut time = metal area / cutting rate (Starrett Bulletin 193; Machinery's Handbook example 5.5 in² at 4 in²/min = 1.375 min as a test).
- `benchmate-core`: `saw_section` and `saw_cut_time` with tests (the section area was worked out in the screen before).
- **Part-off and groove time** (`partofftime`, Turning): time to part off, face or plunge from a start to an end diameter with feed per rev, at constant surface speed with a G50 / G92 spindle limit (taken from the active machine when left blank) or at constant rpm. Shows the diameter where the limit is reached, the time above and below it, the rpm at both ends, and the time at constant start rpm for comparison.
- `benchmate-core`: `partoff_time` (closed form in two regions, checked against numerical integration and Isakov's "about half the constant-rpm time") and `partoff_time_rpm`, with tests. The multi-pass turning time tool already had the spindle limit, so it is unchanged.
- **Bolt circle**: a table of every hole (number, angle, X, Y) with **Copy table** (for a spreadsheet) and **Copy as X Y lines** (to paste into a program), plus the angle between holes and the centre-to-centre distance of neighbouring holes. The decimals buttons apply to the table.
- **Gauge-block stack**: wear blocks. Enter the size of your wear blocks and the stack is built with one at each end and the fewest blocks from your set between them. The set you own, your own block list and the wear block size are remembered.
- **Workspace pages**: show the tools as cards or as a compact list (remembered).
- **Hardness conversion**: a scale picker (choose which scales to list; remembered) and a chart with every scale laid side by side on a common Vickers axis, built from the confirmed table rows, with the converted value marked.
- **Rectangular hole grid** (new tab in Hole patterns): rows and columns of holes, or a single line, as a table of X and Y in drilling order (back and forth, row by row) with the same two copy buttons, and a drawing with the holes numbered and the path between them.
- **Thread data and limits**: Recent threads (the last 10 looked up, newest first, kept in this browser, with Clear); a copy button on every value (the class tables copy a whole row, tab separated); "Thread mill this" and "Lathe G76 for this" open the program generators with the thread's diameter and pitch, internal or external.
- **Thread milling program**: "Fill from a standard thread" (ISO metric coarse and fine, Unified) from the same thread list as Thread data; the tool also takes a thread passed from another tool.
- **Lathe threading (G76 / G92)**: takes a thread passed from Thread data and fills the major diameter, pitch and internal or external.
- **G and M codes**: operation tags (Motion, Path control, Hole cycles, Turning cycles, Milling cycles, Threading, Compensation, Coordinates and offsets, Units and modes, Spindle and feed, Coolant and air, Program control, Probing and measuring, Machine functions) as filter chips that combine with the search and the other filters; a code can have several tags. The tags are BenchMate's own grouping of the meanings already in the data.
- **G and M codes**: click a row for an info drawer with everything the data holds on that code: meaning, note, modal group, mill or lathe, evidence, the same code on the other controls, any disagreement that names it, and its full sources. Nothing is added to the data.
- **Keyway broaching program**: save your own presets (a name and every input, in the units you saved them in), pick one to fill the form, delete one. Kept in this browser only; BenchMate ships no maker's presets or data.
- **Formula library**: a star on each formula and a Favourites chip that shows only the starred ones (kept in this browser).
- **Part-off and groove time**: a drawing of the blade travel with the diameters to scale, and the spindle speed against the diameter with the speed limit and the diameter where it is reached.
- **Keys and keyways**: the shaft, key and hub section is now drawn to scale with every dimension of the table marked (b, h, t1, t2 and the two check dimensions; W, H and the ASME check dimensions in inch), and is shown before a diameter is typed.
- **Fraction, decimal and mm**: a ruler with the value and the nearest fraction marked.
- **Shop economics**: a break-even chart (income and cost against the number of parts, with the loss and profit areas).
### Changed (improved tools)
- **Cut check and optimiser** (fix): with no flute length entered, the largest depth of cut is now capped at the stick-out (a cutter cannot cut deeper than it sticks out of the holder) and says so under "Set by". Before, it could report a depth longer than the tool. New core limit code `LIMIT_STICKOUT`, with a test.
- **Sheet-metal bend allowance**: warns when a flange is shorter than the outside setback (the flat length was shown without comment, and could be negative).
- **Spot and centre drill depth**: its live picture is now drawn by the drawing kit, in the chosen unit.
- **Drill size chart**: the nearest-drill finder now takes a diameter in inch or mm (its own unit choice) and shows, for each of the number, letter, fractional and metric series, the nearest drill at or below and above, with the difference in inch and mm and an "exact" mark.
- The spot and centre drill tool is now its own screen (it was a plain form) so each table value can show its sources.
- **Thread milling program**: the inputs are grouped into folding sections (Thread, Tool, Position, Cutting, Program output), each marked Ready or Needs input with what is missing; the program appears when every section is ready.
- **Formula library**: category chips replace the group drop-down, and the link to the tool is now an "Open calculator" button on each formula.

## [0.1.0] - 2026-11-11
### Added (tooling reference)
- **Tooling guide** (parity batch B3): tool geometry terms with our own drawings (rake and clearance, ISO entering angle and ANSI lead angle, helix, nose radius, chip breaker, edge hone), tool materials and grades (link to ISO 513), ten coatings with typical use and maximum temperature as printed by five publishers (Oerlikon Balzers, Hartner, GWS Tool Group, Brycoat, Jozef Stefan Institute; confirmed only where two agree, all values shown), end mills, drills and point geometry, reamers, taps, tap limits, saw blade pitch and broken tap removal. Statements carry source keys; single-source ones are marked "needs 2nd source".
- **Tap pitch diameter limits** (`taplimits`): inch H and L numbers (0.0005 in steps, 0.0010 in band over 1 in to 1-1/2 in) and metric D numbers (0.0005 in per OSG and 0.013 mm per USCTI, both shown), checked against the internal thread class, with a 40 % rule suggestion and OSG's printed recommendation for the sizes in hand.
- **Saw blade pitch (TPI)** (`sawtpi`): fewest TPI for three teeth in the thinnest wall (Starrett and RMT agree) and teeth in the longest cut against Starrett's 10 to 14 and RMT's 6 to 12.
- **Tap drill size**, forming mode: a table of what each publisher prints for the forming tap hole (North American Tool and Besly, two forming tap makers, now confirm D - 0.0068 x % x P; MSC's metric misprint and D - P/2 shortcut shown as printed).
- `benchmate-core`: `tap_h_limit`, `tap_l_limit_min`, `tap_d_limit`, `tap_limit_for_fraction`, `saw_teeth_in_cut`, `saw_min_tpi` with tests against OSG and USCTI examples; `data/refdata/tooling-evidence.json`; `docs/tooling.md`.
### Changed (tooling reference)
- Parity audit: MH97 and MH98 marked done and partial (insert and holder codes were already built); B3 rows updated and the summary recounted.
### Added (mechanics)
- New **Mechanics** group (parity batch B8). **Section properties**: area, centroid, Ix, Iy, product of inertia, principal second moments and axis angle, section modulus at each fibre, radii of gyration (and J for round bar and tube) for rectangle, hollow rectangle, round bar, tube, I-beam, channel, angle and tee, built up from rectangles (sharp corners), with a drawing.
- **Beam deflection and bending stress**: cantilever, simply supported and fixed both ends; point load anywhere and a uniform load (either or both); reactions, end moments, largest shear, moment, deflection and slope with their positions, span/deflection, M c / I; drawing of the deflected shape and the moment diagram. Shape fields appear only for the chosen section (new optional `when(v)` on registry fields).
- **Shaft torsion and power**: shear stress (outside and bore), angle of twist, stiffness, power from torque and speed or torque from power, G from E and Poisson's ratio, solid diameter for an allowable stress.
- **Column buckling**: Euler and Johnson with the switch-over at sqrt(2 pi^2 E / Sy), end conditions with theoretical K and the AISC recommended design values noted, allowable and applied load, column curve drawing.
- **Stress concentration (holes)**: round hole in a finite-width plate (net-section fit printed by fracturemechanics.org), elliptical hole (Inglis), Kf from your notch sensitivity. Stepped shafts, grooves and keyways are shown as not included: no free source prints a fit we could check.
- **Fatigue**: estimated endurance limit (labelled as an estimate), Marin surface and size factors from a free source, your own kc, kd, ke and Kf; factor of safety by modified Goodman, Soderberg, Gerber and first-cycle yield, with a fatigue diagram.
- **Centrifugal force and chuck grip**: F = m r omega^2 for any mass, jaw centrifugal force, grip left at speed for OD and ID gripping, speeds where one third and none of the grip remain, highest speed for the grip you need; with an explanation of grip loss.
- **Balancing (ISO 21940-11 grade G)**: permissible residual unbalance (g·mm, and oz·in in inch mode), centre-of-mass offset, two-plane split with the 30-70 % check, correction mass, force at speed, grade reached by a measured unbalance.
- **Critical speed of a shaft**: between bearings or overhung, up to three discs and the shaft's own mass; Rayleigh (upper) and Dunkerley (lower) estimates, exact plain-shaft value, static sag; assumptions on screen.
- `benchmate-core` module `mechanics` with 12 tests (AWC Design Aid 6 maxima, E I y'' = -M consistency of every beam case, Engineers Edge Marin check rows, Penn State/Norton Goodman example, IRD balancing example, exact single-disc and plain-shaft critical speeds); WebAssembly exports `mech_*`; formula library entries; `docs/mechanics.md`.
### Added (inspection round 2)
- **ANSI inch fits (RC, LC, LT, LN, FN)** (Limits and fits): ANSI B4.1 hole and shaft limits and limits of clearance or interference for RC1-RC9, LC1-LC11, LT1-LT6, LN1-LN3 and FN1-FN5 from 0 to 19.69 in, with every class of the family at that size, the ISO-style symbols and the class descriptions. Only one full table could be read (a university course reprint), so 491 of 492 rows are marked "needs 2nd source" (RC5 at 1.97-3.15 in is confirmed by an Engineers Edge example). The data build checks every row (fit limits against the hole and shaft limits, and one tolerance per grade and size range across classes); 5 rows that do not add up as transcribed are shown with a warning, not corrected.
- **ISO limits and fits**: j5, j6, j7 shafts and J6, J7, J8 holes (Simply Bearings, RoyMech, GOST 25346; j5/j6 over 18 to 80 mm shown as a disagreement), and sizes over 500 up to 3150 mm: IT1-IT18 and shafts d to u from one table each (Wikipedia, GOST 25346), every value checked against the ISO 286-1 formulas I = 0.004 D + 2.1 and the annex deviation formulas, holes by the general rule without delta.
- **Preferred numbers (Renard R5 to R80)**: list a series between two values with the theoretical value 10^(i/R), the rounding and the step, or find the nearest preferred number. R5, R10, R20 confirmed by two publishers; R40-only and R80 values single-source.
- **Control charts**: individuals and moving range, and X-bar and R for subgroups of 2 to 10, with the charts, limits and points beyond a limit marked. Constants from the NIST e-Handbook table, compared with the University of York table and with d2 and d3 computed by numerical integration (the York table differs from NIST in the last digit of seven D3/D4 values; the computed values round to NIST's). NIST's individuals-chart example is a core test.
- **Sampling plan OC curve**: probability of acceptance (binomial and Poisson), OC curve, 95 % and 10 % points and AOQL of any single sampling plan, with a short own-words explanation of how ISO 2859-1 and ANSI/ASQ Z1.4 choose plans; their tables are not included.
- `benchmate-core` module `inspect` (11 tests), WebAssembly exports, screens in `app/inspect.js`, evidence files `data/refdata/ansi-fits-evidence.json` and `preferred-evidence.json`, and `docs/inspection.md` with every source, count and disagreement.
### Added (materials reference)
- **Temper and heat-tint colours** (Materials): plain carbon steel oxide colours with the US Navy, West Yorkshire Steel and Wikipedia/Kraemer temperatures side by side (7 colours confirmed by two publishers within 10 °C, 1 with an outlier, 1 differs, 4 single source), stainless steel heat tint (BSSA chart, single source), what changes the colour. Titanium not given (no two sources with a temperature chart).
- **Heat treatment reference**: 12 terms in our own words with the publishers that use them; annealing, normalising, stress relieving, hardening, quench, tempering and ranges to avoid for 1045, 4140, 4340, O1, A2, D2, S7, H13, M2, 416, 420 and 440C from Uddeholm, Doerrenberg, Lucefin, Hudson, GMH, Atlas, Aalco and ATI (2 confirmed, 16 differ, 38 single source); 17-4PH solution treatment and H900 to H1150. No tempering-hardness table, because no two publishers print the same one.
- **Galvanic series and two-metal check**: seawater series (Gerr, V vs Ag/AgCl) cross-checked against Wikipedia's MIL-STD-889C order, and the Engineers Edge anodic index table; potential difference, which metal corrodes, Gerr's 0.20 V seawater rule and the 0.15 / 0.25 / 0.50 V environment limits (confirmed by Engineers Edge and Carr Lane).
- **Machining plastics**: 12 plastics with maximum service temperature (10 confirmed), expansion, annealing hold temperature and the starting turning data of Mitsubishi Chemical Advanced Materials, Ensinger and Boedeker side by side (they differ), with notes; density and expansion of plastics already in the material data are read from there, not duplicated.
- **Metal identification**: spark, magnet and chip tests (US Navy Steelworker manual) and file test, in our own words.
- `benchmate-core` module `matref` (galvanic difference, anode, limit check) with tests; WebAssembly exports `galv_diff`, `galv_anode`, `galv_within`; evidence in `data/refdata/matref-evidence.json`, built by `scripts/build_refdata.py`; `docs/materials-reference.md`.
### Added (gears and splines)
- New **Gears and splines** group. **Spur gear data**: reference, base, tip and root diameters, addendum, dedendum, pitches, tooth thickness on the reference circle and at the tip, undercut limit, and for a pair the working pressure angle, centre distance with profile shift, tips for standard clearance and contact ratio, from the module or diametral pitch, with a drawing of the true involute teeth. **Helical gears**: normal and transverse module and pressure angle, base helix angle, lead, axial pitch, virtual teeth, shifted centre distance, transverse, overlap and total contact ratio.
- **Gear measurement**: span over k teeth with the suggested k, over pins or balls and between pins (internal) with the ideal pin size and contact diameter, chordal tooth thickness and height. **Gear train ratio** (simple and compound, direction, and a change-gear finder for a wanted ratio from a gear set), **planetary gear set** (Willis), **worm and wheel** basics.
- **Involute splines** (ANSI B92.1 and ISO 4156, 30 degree flat root side fit): pitch and base diameters, basic tooth thickness and space width, major and minor diameters, measurement over and between pins. Basic values only; single-source factors are marked on the screen.
- `benchmate-core` module `gears` with 14 tests against the KHK Gear Technical Reference (Tables 4.3 and 4.9) and MESYS AG span and over-ball values; WebAssembly exports `gear_*`; `docs/gears.md` lists every source and what is still single-source.
### Added (G-code backplot)
- **G-code backplot (simulator)** (G-code cycles group): paste or load a mill or lathe program and see the programmed path in 2D, XY / XZ / YZ for the mill and Z against X radius for the lathe (diameter halved), rapids dashed, feeds solid; step, scrub or play through the blocks with the current line highlighted in the listing; zoom and pan. Statistics: feed and rapid distance, extents of all moves and of feed moves, feed, rapid and dwell time and the estimated cycle time (feed per minute, or per revolution with S, G96 with the G50 clamp; acceleration, tool changes and G28 travel ignored). Messages list every error and warning with its line number.
- Reads a practical subset of Generic ISO 6983 / Fanuc-style code (Haas the same; other controls shown as not yet supported): G0-G3 with I/J/K or R and helical arcs, G4, G17/G18/G19, G20/G21 switches, G90/G91, G94/G95 and lathe G98/G99, G96/G97/G50, G28 to the intermediate point, F/S/T/M/N words, bracket and semicolon comments, lathe X diameter with U/W. An arc whose start and end radius differ by more than the tolerance (0.005 mm / 0.0002 in, editable) is an error. Mill G73, G74, G81-G86 and G89 are drawn hole by hole; lathe G70 runs its P..Q contour and G90/G92/G94 are drawn as single cycles; G71-G76 and other cycles are reported as "not simulated yet". Clearly a backplot, not a machine verification.
- `benchmate-core` module `gsim` (parser, modal state, arcs, cycles, time) with tests: every golden program of the cycle generators reads back with no errors and the same feed and dwell time as the generator's own moves, arc maths (I/J/K against R, major arcs, full circles, helix, G18/G19, radius mismatch), incremental mode, unit switch, lathe diameter and CSS timing; WebAssembly exports `gsim_*`; screen in `app/gsim.js`; see `docs/gsim.md`.
### Added (threads round 3)
- **ACME and Stub ACME threads**: ASME B1.5 general purpose 2G, 3G, 4G and centralizing 2C, 3C, 4C, and ASME B1.8 Stub ACME; basic dimensions, screw and nut limits of size, lead angle, best wire and measurement over wires, starts. The limits reproduce a published 2-4 ACME table for all six classes.
- **Metric trapezoidal threads (Tr)**: ISO 2904 basic profile (clearance ac, d2, d3, D1, D4, h3, root radii, crest flat), multi-start lead, best wire; checked against eight published rows. Tolerances not included.
- **Buttress threads (7/45, ASME B1.9)**: basic heights, crest and root, pitch, minor and major diameters at maximum material; every constant derived again from the geometry.
- **UNJ and UNR**: UNJ root radius range, screw minor limits and nut minor minimum for any Unified size and class 2 or 3 (reproduces published UNJC 3A/3B rows); the UNR rounded-root rule.
- **Unified miniature (UNM)** 0.30 to 1.40 mm (ASME B1.10M): basic and design diameters checked against two publishers, published limits of size, two publisher misprints shown.
- **Constant-pitch UN series and UNS**: 8-UN, 12-UN and 16-UN lists up to 2 in with publisher counts and basic diameters; designation rules.
- **Helical insert (STI) tapped holes**: STI major, pitch and minor diameters (nominal + 1.299038 P) with the Recoil, Kato and Heli-Coil (via Vargus) limits side by side and their disagreements.
- **Plating and coating allowance**: pitch diameter change 2 t / sin(a/2) (4 t at 60 degrees, doubled for coated inserts) and before-coating limits for screws and nuts.
- **Multi-start lead and pitch** helper: lead, pitch, lead angle, index angle or axial shift between starts.
- **Thread measurement over wires** now covers 55 degree (Whitworth), 29 degree (ACME, Stub ACME) and 30 degree (trapezoidal) threads and takes a known pitch diameter. **Pipe threads** screen gains NPTF (Dryseal, ASME B1.20.3) notes.
- `benchmate-core` module `power_threads` with tests against MachiningDoctor, Torqbolt, RoyMech, The Engineering ToolBox, AMESweb, Thread Check, Recoil, Kato and Vargus rows; WebAssembly exports; evidence file `data/refdata/threads-power-evidence.json` (20 sources); screens in `app/threads3.js`.
### Added (CNC guide, nose radius compensation, formula library)
- **Tool nose radius compensation** (Turning): Z and X shifts for a chamfer at any angle (dz = r (1 - tan(θ/2)), dx = r (1 - tan((90° - θ)/2))), the imaginary-tip path for any chamfer, taper or arc with the end on a face, a diameter or free, any tip direction 0 to 9, the error left with no compensation, a to-scale drawing, and the same element programmed with G41/G42. Each tip number has its own drawing; the screen notes that Haas and MachMotion charts differ.
- `benchmate-core` module `tnrc` (tip vectors, closed forms, general line and arc solver) with tests against the formulas printed by Kentech/TWI Press and an Industry Arena thread, the nose-circle tangency, OD, ID, centre-tip, convex and concave cases; WebAssembly exports `tnrc_*`.
- New **Guides** group. **CNC knowledge guide**: ISO 841 axes and the right-hand rule, machine, work and tool coordinates, work offsets (G54-G59 and extended), tool length, radius and wear offsets, block and word format, modal groups, safe start line, comments, subprograms, climb and conventional milling, chip formation, seven tool wear types with causes and remedies (Mitsubishi Materials and Seco), turning and milling troubleshooting tables, workholding and a short shop safety page. Own drawings; every statement carries its source keys and is marked "to be verified" automatically when it has fewer than two independent public sources.
- **Formula library**: 151 formulas from 85 tools, searchable and filterable by group, each with variables and units, source keys and a button that opens the tool. Built from a registry (`app/formulas.js`); the smoke test checks that every entry names a real tool and every calculator has an entry.

### Added (measurement round 2 and shop maths)
- **Ball in a countersink or tapered bore**: height of a gauge ball over the face, the face diameter from a ball reading, and the included angle and face diameter from two balls, with a drawing. **Taper over rolls**: measurement over two rolls on gauge blocks for a known external taper, or the angle and small-end diameter from two readings.
- **Shrink and press fits**: growth for a temperature change; temperature to heat the hub, cool the shaft, or both, for an interference plus an assembly clearance; Lame press-fit pressure, hub hoop stress, holding torque and push-off force. Expansion coefficient, E, Poisson's ratio and friction are always your entries; a picker offers only CTE values two publishers agree on.
- **Unit converter**: 17 quantities (length, area, volume, mass, force, torque, pressure and stress, power, energy, speed, feed per minute, feed per rev, temperature, temperature difference, density, flow, angle), every unit at once, factors built from NIST SP 811 exact definitions.
- **Calculator**: typed expressions with brackets, powers, trig in degrees or radians, roots, logs, factorials, nCr, involute and DMS, parsed by our own parser in the Rust core (no eval), with error position; degrees-minutes-seconds converter, prime factors and linear interpolation.
- **Areas and volumes**: 10 plane figures (including regular polygons from across flats or across corners) and 11 solids, with drawings. **Compound angles**: true angle and slope direction from two drawing angles or two successive tilts, and the settings for a swivel and tilt, a compound sine plate (with block heights) or the two views.
- **Lathe change gears**: simple and compound trains from your own gears for a TPI, mm pitch, module or DP lead on your leadscrew, closest first with the pitch error. **Shop economics**: machine hourly rate (capital recovery factor), break-even quantity, simple and discounted payback and NPV, all inputs yours.
- **General tolerances (ISO 2768-1)**: linear, broken-edge and angular tolerances for f, m, c, v with every cell confirmed by two to five publishers (`data/refdata/iso2768-evidence.json`). **Micrometer and vernier reading**: our own scale drawings of metric and inch micrometers (with and without vernier) and vernier calipers at any value or a random one, with the breakdown on request (a reading aid, not a quiz). **Drawing abbreviations**: 65 abbreviations in our words, each with the publishers that list it (`data/refdata/abbrev-evidence.json`).
- `benchmate-core` modules `measure`, `units` and `expr` with tests against Mitutoyo and PGI micrometer readings, Biegert's gage-ball formula, a NIMI roller worked set-up, an Engineers Edge press-fit stress, NIST SP 811 printed factors and hand examples; WebAssembly exports; new screens in `app/maths.js`.
### Added (fasteners and machine elements)
- New **Fasteners** group. **Bolt grades**: ISO 898-1 classes 4.6 to 12.9, SAE J429 grades 2, 5 and 8, ASTM A574 socket head cap screws; proof, yield and tensile minimums with publisher counts (inch mode in ksi) and our own head-mark drawings.
- **Bolt torque and preload** (VDI 2230-1:2015, cited): tightening torque MA = F (0.16 P + 0.58 d2 muG + DKm/2 muK), permitted assembly preload from yield utilisation nu, preload from percent of proof load, or a known preload. Thread and head friction are required inputs with Bossard's friction classes shown beside them; bearing diameter from the across-flats and clearance tables or typed; results show d2, d0, stress area, DKm, torque with the share of pitch, thread and head friction, nut factor K and the assembly equivalent stress. Where publishers disagree on the strength used (ISO 8.8 proof), all values are listed.
- **Socket head cap screws** (ISO 4762, ASME B18.3): head diameter and height, hex key, clearance hole and counterbore (MSC and MISUMI side by side) with a drawing. **Clearance holes**: ISO 273 fine/medium/coarse M1.6 to M48 and inch close/normal/free, drill names converted with the drill chart. **Spanner and hex key sizes**: ISO 272, old DIN and JIS across flats, inch hex, and a lookup from a spanner size to the threads it fits. **T-slots** (ISO 299): slot, head space and depth min-max, bolt size, pitches, section drawing.
- New **Machine elements** group. **Keys and keyways**: metric (DIN 6885-1 / ISO 773) and inch (ASME B17.1) parallel keys from the shaft diameter, keyseat and hub depths and check dimensions (inch with the chordal height). **O-ring glands**: AS568 -001 to -475, piston, rod and face glands, squeeze, stretch (with cross-section reduction), gland fill against Global O-Ring and Apple Rubber guidance, and a groove suggested from your targets. **Bearing rating life**: L10 and L10h from C and P (ISO 281), the C needed for a life, and P = X Fr + Y Fa.
- `benchmate-core` module `fasteners` (stress areas ISO and Unified, VDI 2230 torque and permitted preload, nut factor, O-ring squeeze/stretch/fill and design helpers, bearing life, keyseat dimensions) with tests against MSC tensile loads, the marek VDI 2230 torque table, the Global O-Ring squeeze table and the ZKL L10 tables; WebAssembly exports.
- Evidence file `data/refdata/fasteners-evidence.json` (31 source entries). `scripts/build_refdata.py` builds every fastener table with exact-value consensus (13.5 and 14 are not merged), converts inch drill names, and stops if a row has no publisher.
### Added (GD&T round 3, desktop microphone, letter addresses)
- **GD&T guide:** composite profile section (upper row locates, lower row floats with orientation-only datums; same datums in the same order); datum letters (no I, O, Q; AA, AB after Z); statistical tolerance (ST) explained with its SPC note; projected zone and tangent plane wording sharpened; RFS circled S history by edition (required 1982, legacy option 1994, gone from 2009); ISO 5459:2024 edition 3 (2024-10) and ISO 22081:2021 as the replacement of ISO 2768-2:1989; position on planes (ISO yes, ASME no); two-point gauges and odd lobing. Each now has two independent public sources (new: PTC Creo help, GLS 2012 edition chart, Hexagon PC-DMIS help, SIS, BSI, Quality Magazine, Modern Machine Shop, PMPA). Still flagged "to be verified": resultant condition at LMC, position without datums on coaxial features, ISO invocation principle, MMC on profile in Y14.5-2018, the 2018 fastener appendix letter, V-block angle rule, spherical-zone and tangent-plane usage notes. Details in `docs/gdt.md`.
- **Feature control frame builder:** I, O, Q datum letters are now invalid (confirmed rule); projected zone, statistical tolerance and tangent plane notes no longer flagged.
- **G and M codes:** "Letter addresses" table A to Z, with a NIST RS274NGC column and a Haas mill column, each from its own document (parity BB73).
- **Desktop microphone** for the chatter finder: the app grants microphone requests from its own page (camera and screen capture denied), switches on WebKitGTK's media stream setting on Linux, and ships `desktop/Info.plist` (NSMicrophoneUsageDescription) and `desktop/Entitlements.plist` (audio-input entitlement for the hardened runtime). The release workflow re-signs macOS builds with the same entitlements and checks them. Verified on Linux (built app, virtual display, PulseAudio test tone found at 1233.4 Hz); macOS and Windows are set up but not tested here (see `docs/release.md`).
### Fixed
- Generated G-code comments no longer contain brackets inside brackets (for example `HOLE(S)` and `PASS(ES)`). Fanuc-style controls end a comment at the first `)`, so the rest of the comment could have been read as code. Comments now say `HOLES`, `PASSES`, `STROKES` and `PLUNGES`; no motion or number changed. Found by the G-code backplot.
- Grinding wheel marking and grit conversion screens failed to load (unescaped quote in `app/grinding.js`); `scripts/build-web.sh` now syntax-checks every UI script.
- Chatter finder listed the side lobes of one tone as separate peaks (a single 1234 Hz tone showed 1226, 1219 Hz and so on). Peaks inside the Hann main lobe (2 bins) of a stronger peak, or not 15 dB above its side-lobe envelope, are now dropped, as are peaks more than 40 dB below the largest; frequencies are still refined by parabolic interpolation. New tests with single tones (on and off bin, 44.1 and 48 kHz, drifting), two far and two close tones.
- Drill chart: searching `#7` (the search box's own example) listed 217 sizes whose decimals contain a 7. A `#<number>` search now finds that number drill only.
- Material equivalents: 30 designations in 19 grades that publishers do print (for example 4140 EN19, 904L 1.4539) were also listed as "unsourced, not printed by any source yet". The materials build now drops an unsourced entry that equals a printed value in the same field; no printed value changed.
- Surface finish: theoretical Ra and Rt in µm are shown to 2 decimals (Ra 0.33 µm showed as 0.3).
- Machine tapers: the Morse taper angle is labelled "included angle" (the cited table prints the half angle).
- These four were found by the QA audit (`docs/qa-audit-2026-11-11.md`); each has a check in `tests/smoke/smoke.mjs`.
### Added (calculators batch 3: small mill and lathe, chatter, grinding)
- **Milling:** radial chip thinning (feed for a target chip, engagement angle, with a drawing), corner and boss engagement (law of cosines, feed reduction into an inside corner), ball-nose cusp height and step-over (exact circle form), ball-nose effective diameter with tool tilt (speed and feed corrected), runout and chip load (per-tooth chip with dial-indicator TIR, feed that keeps the worst tooth at the target).
- **Turning:** lathe feed (mm/min and mm/rev), multi-pass roughing time with a per-pass table, boring bar deflection (steel, carbide, heavy metal or your own modulus; optional coolant bore; overhang guidance from Seco, Kennametal and Cutwel shown side by side), C-axis feed (degrees per minute, feed along the circumference, inverse time F for G93).
- New **Sawing** group: slitting saw (speed, feed, cut time) and bandsaw (chip per tooth from down-feed, blade speed and TPI; cut time from a cutting rate).
- **Spot and centre drill depth** for a chamfer diameter, and the reverse.
- New **Chatter and vibration** group: **chatter finder**. Type a chatter frequency, or record a few seconds with the microphone: the spectrum is drawn, peaks that are spindle or tooth-passing harmonics are marked, and stable spindle speeds (lobe table, nearest speeds above and below) are listed and checked against the active machine. Sound is analysed in memory only; plain messages when the microphone is refused, missing or not allowed on an insecure page.
- New **Grinding** group: wheel speed (m/s, sfpm, rpm for a speed; checked against the maximum speed you read off the wheel, which is never defaulted), cylindrical grinding (equivalent diameter, contact length, speed ratio, specific removal rate, equivalent chip thickness, traverse and plunge time), surface grinding time, **grit size conversion** (ANSI, FEPA F, FEPA P; each publisher's value with confirmed / differs / single-source badges, nearest equivalents) and a **wheel marking decoder** (for example 38A60-I8VBE or WA 60 K 7 V: abrasive, grit, grade, structure, bond, maker's record, with disagreements between sources shown).
- Evidence file `data/refdata/grinding-evidence.json` (eight publishers with URL and access date) built into `data/refdata.json` by `scripts/build_refdata.py`.
- Our own SVG drawings for engagement, cusp, ball-nose tilt, boring bar, spot drill, equivalent diameter and surface grinding.
- `benchmate-core` modules `millturn`, `chatter` (radix-2 FFT, Hann window, peak interpolation, harmonic detection) and `grinding`, with tests against published worked examples, hand examples, a direct DFT and brute-force scans. WebAssembly exports for each, plus a sample buffer for the microphone spectrum (`chat_buf_ptr`, `chat_add`, `chat_peaks`).
- A tool can now draw a diagram under its results (`diagram(v, sys)` in `app/tools.js`).
### Added (G and M code reference, macro reference)
- New **G-code reference** group. **G and M codes**: 903 rows for ten controls (generic ISO 6983 / RS-274 from NIST RS274NGC v3; Fanuc 0i-F Plus machining centre and 0i-F lathe with G-code systems A/B/C; Haas mill and lathe; Mitsubishi M70/M80; Mitsubishi MELDAS 60/60S; Siemens 840D sl native and ISO mode; Heidenhain TNC DIN/ISO; Okuma OSP-P200L; Mazak EIA/ISO turning). Control picker defaulting to the active machine profile's control (and lathe/mill from its type), search by code (G1 = G01) or keyword, G/M and mill/lathe filters, side-by-side compare of two controls with "not confirmed for this control" where a control's sources do not list the code, modal group, option flag, notes, and source with section/page per row (hover for title, edition and access date).
- **Macro reference**: Fanuc Custom Macro B (locals, argument letters, operators, IF/GOTO, IF/THEN, WHILE/DO/END, G65/G66), Haas macros (option, variable ranges, WH/DO/END, M97/M98/G65, G103 look-ahead, aliasing), Siemens R parameters, DEF variables, GOTOF/GOTOB, IF/LOOP/FOR/WHILE/REPEAT, Heidenhain Q-parameter jumps, Okuma VC variables and IF[...] N branches, Mitsubishi/MELDAS/Mazak macro calls.
- Disagreements between sources are listed (Fanuc G36 on lathes, parameter bits for A/B/C, #3000/#3006 behaviour, common variable ranges, Haas G87/G88, Haas M110/M111, Okuma G95 and M98/M99), and per-control gaps.
- Evidence file `data/refdata/gcodes-evidence.json` (sources with URL, edition, access date and kind; every row with source and section). `scripts/build_refdata.py` stops the build if a row has no source, names an unknown source, or is backed neither by the maker's (or builder's) document nor by two independent sources.
- `docs/gm-codes.md`: sources per control, coverage counts, gaps and disagreements.
### Added (desktop app and builds)
- Native desktop app with Tauri 2 (`desktop/`): window "Machinists BenchMate", 1280 x 840 (minimum 480 x 400), identifier `com.jkdesignpro.benchmate`. Serves `app/` from the bundle, fully offline: a Content-Security-Policy allows only the app's own files plus WebAssembly (`'wasm-unsafe-eval'`), and the window cannot navigate to any other site.
- Native save dialog for DXF, tool library, machine and setup sheet exports: `window.BenchMateSave` calls the app's own `save_file` command (dialog plugin, file written by the app to the path the user picks). The page gets no other native permission. Machine profile and setup sheet exports now go through `saveFile` too.
- Saved settings, machines, tools, favourites and setup sheets (localStorage) persist across launches; checked on Linux by restarting the built app.
- App icon: a flat two-colour vernier caliper (`desktop/icons/icon.svg`) and the generated icon set.
- GitHub Actions: `ci.yml` (version check, `cargo test`, WebAssembly build, headless Chromium smoke test of every tool in inch and mm under the desktop CSP, desktop crate clippy and tests) and `release.yml` (Windows x64 MSI and NSIS installer, Linux AppImage and .deb, macOS Apple Silicon ad hoc signed and verified `.app.zip` and `.dmg`, optional macOS Intel, draft GitHub Release with these notes and SHA-256 sums; optional SignPath signing for Windows).
- `scripts/check-versions.py` (version is the same in every Cargo.toml, Cargo.lock, tauri.conf.json and the UI label), `scripts/changelog-section.py` (release notes), `tests/smoke/`, `docs/release.md` (how to cut a release, SignPath Foundation, what users see on each OS).
### Added (G-code cycle generators)
- New **G-code cycles** group, seven tools. Every program carries a warning header (generated by BenchMate, check against your control manual, prove out in single block), G20/G21, and a decimal point in every coordinate and feed word.
- Drilling and tapping cycles: G81, G82, G83, G73 and G84 (rigid or floating; F = pitch x rpm) for a bolt circle, a grid (zigzag order) or pasted coordinates; G98/G99 return; hole list CSV download.
- Thread milling program: internal or external, right or left hand, climb or conventional, 90 degree arc-in and arc-out tangent to the thread, optional G41/G42 with a D register, radial and spring passes, single- or multi-form tools; path radius, tool-centre feed, helix angle and 3D helix feed.
- Lathe threading: Fanuc-style two-block G76 (P mmrraa, Q and P in least input increments), Haas one-block G76 (P1/P3), or one G92 block per pass with flank infeed; infeed table for constant volume (from the first cut, d x sqrt n, or over n passes), constant depth or custom depths, minimum cut, finish allowance and spring passes.
- Lathe taper program (external or internal, roughing along the cone, finish pass, optional nose radius compensation), groove and cut-off with CSS (G50 clamp, G96, G97 at the end, cut time with CSS), keyway broaching on a lathe or mill, G71/G70 rough and finish from a list of profile points (Fanuc-style two-block or Haas one-block).
- Per-control dialect table: generic ISO 6983 / Fanuc-style and Haas. Mitsubishi M70/M80, Siemens 840D ISO mode, Heidenhain ISO and Okuma OSP are listed as "not yet supported" and cannot be selected. Sources per cycle and dialect in `docs/cycles.md`.
- 2D backplot (XY for the mill, Z against X for the lathe) and an estimated cycle time (feed, rapid, dwell) with the rapid rate from the screen or the active machine profile; highest rpm and feed checked against the active machine.
- Machine profiles: optional rapid traverse rate.
- `benchmate-core` modules `cycles` (infeed tables, thread depths, thread-mill path radius and centre feed, helix feed, CSS rpm and plunge time, tapping feed) and `gcode` (dialects, generators, moves and time), with tests against the ISCAR infeed example, Harvey Performance and Travers thread-mill feeds, CSS hand example and numerical integration, and 21 golden-output programs. WebAssembly exports `cyc_run`, `cyc_text`, `cyc_move`, `cyc_time`, `cyc_info`, `cyc_table`, `cyc_supported`, `infeed`, `pattern_grid`, `holes_csv` and the formula functions.
### Added (CAD / DXF)
- New **CAD / DXF** group with seven screens: bolt circle (optional outside diameter and centre bore), hole grid on an optional plate with corner radius, straight and arc slot, rectangle with corner radii and four corner holes, regular polygon (across flats or corners, rotation, bore; shows across corners, across flats, side and area), circle and ring, keyhole / D-flat / double-D.
- Live SVG preview of the exact entities with overall width and height dimensions, hole callouts, a hole position table and the part extents; errors in plain words for impossible shapes (overlapping holes, corner radius too large, slot ends touching, holes breaking out).
- Download as DXF (Blob link; `saveFile` lets the native wrapper show a save dialog). R2000 (AC1015, LWPOLYLINE with bulges, handles, `$INSUNITS` 1 inch / 4 mm, `$MEASUREMENT`) or R12 (AC1009, POLYLINE/VERTEX). Layers OUTLINE, HOLES, CENTRE; optional centre marks, bolt pitch circle and slot centreline; origin at the centre or lower-left; file name editable.
- `benchmate-core` modules `dxf` (drawing model, exact arc extents, bulge to arc, polyline area and length, DXF writer) and `cad` (shape builders, `polygon_dims`), following the Autodesk DXF Reference. Tests read the output back with a small DXF parser and check units, handles, layers, extents, hole positions and outline areas against closed forms. WebAssembly: `dxf_build`, `text_ptr`, `polygon_dims`.
- `scripts/check_dxf.py`: loads and audits generated files with ezdxf; 50 sample files (all shapes, R2000/R12, inch/mm) load with 0 audit errors and 0 fixes, and the outline areas ezdxf reads match the closed forms.
- `docs/cad-dxf.md`: format sources, check table, validation record, open items.
### Added (tool library and favourites)
- **Tool library** (Setup): end mills, drills, taps, reamers, inserts and more with type, units, tool number, diameter, shank, flutes, flute length, overall length, stick-out, corner/nose radius, point angle, pitch, material, coating, maker, part number and notes; filter and search; edit, copy, delete; saved in the browser; JSON export and import that adds new tools and skips identical ones, never overwriting.
- "Fill from tool library" on spindle speed, milling feed, arc feed, helical interpolation, tool deflection, cut optimiser, drill point, tap drill (selects the matching standard thread and tap type) and surface finish (insert nose radius); lengths converted between inch and mm.
- **Favourites**: star a tool in the side list or with the button by its title; a Favourites group at the top of the list, kept in the browser.
### Fixed
- Phones (390 px): wide result tables scroll inside their box and long values and labels wrap, so no screen scrolls sideways (11 screens did before).
### Added (reference data, round 3: inserts, holders, cutting material groups, surface texture, hardness, knurling)
- Insert designation (ISO 1832): decode a metric turning insert code or build one from pickers; shape, clearance, tolerance class (d, m, s), type (hole and chipbreaker), size, thickness, corner, edge, hand and the maker's chipbreaker suffix. Our own SVG of the shape with its inscribed circle. The size number is computed from the inscribed circle (tangential polygon edge length) and checked against the Mitsubishi, Korloy and Walter size tables.
- Toolholder designation (ISO 5608): clamping system, insert shape, style with approach angle kr (with a sketch), clearance, hand, shank height and width, tool length letter, insert size; note on kr against the North American lead angle.
- Cutting material groups (ISO 513): P, M, K, N, S, H with colour, materials in our words and the meaning of the 01-50 number. S is printed as orange by one source and brown by another; both are shown.
- Surface texture: Ra in um and uin with the N grade (N6 printed as 0.5 um by one publisher against 0.8 um by three, shown), why Ra and Rz do not convert (ratio computed for ideal profiles), ISO 21920-1:2021 against ISO 1302:2002 in our words, typical Ra by process from two publishers side by side with the range both include.
- Hardness conversion for unalloyed and low alloy steel (ISO 18265 table as printed by Optimas and Bossard): HV, HB, HRC, HRB, HRA and tensile strength (MPa or ksi), linear interpolation between rows with the working shown, only on values both publishers print; steel-only, approximate caveats.
- Knurling blank diameter: whole tooth count for circular pitch (mm or TPI) or diametral pitch, straight or 30 degree diagonal and diamond; blanks for the tooth counts either side; maker pitches.
- `benchmate-core` module `tooling`: `insert_edge_length`, `insert_size_code`, `insert_shape_angles`, `knurl_blank_dia`, `knurl_teeth_exact`, `knurl_dp_to_cp` and the CP/DP forms, `profile_rz_over_ra`, `lerp`, with tests against maker examples; WebAssembly exports.
- Evidence files `data/refdata/inserts-evidence.json`, `iso513-evidence.json`, `surface-evidence.json`, `hardness-evidence.json`, `knurl-evidence.json`; `scripts/build_refdata.py` compares code meanings and ranges (a-b) per publisher.
### Added (geometry)
- Triangle solver: right or any triangle from any three values with at least one side; the ambiguous side-side-angle case shows both solutions with a picker; area and perimeter; own SVG drawing.
- Chord, arc, sagitta: solve from radius and angle, radius and chord, radius and sagitta, chord and sagitta, or radius and arc length; segment and sector areas; diagram. Circle through three points.
- Fillet and tangent points: corner fillet between two lines (tangent points, centre, tangent distance) and line-to-arc fillet (inside or outside the arc, either side of the line, up to two solutions), with drawings.
- Dovetail and V-groove over pins: male and female dovetail measurement over/between pins from the corner width or the top width and depth, contact check; V-groove pin height.
- Stock weight: round, hex, square, tube, flat/plate/sheet; per piece, batch and per metre or foot; density from Confirmed material data or entered.
- Sheet-metal bend allowance, outside setback, bend deduction, flat length of a two-flange part, K-factor from a test bend (K never defaulted).
- Sine bar and gauge-block stack: stack height for an angle and angle for a stack; fewest-block stack (exact search) from the metric 112 or inch 81-piece sets (confirmed by two makers), Mitutoyo 88/103/47/32 sets (one maker's listing, labelled) or your own list.
- Dividing head and rotary table: simple and angular indexing on your own hole circles, differential indexing with your own change gears (simple or compound train, idler rule).
- `benchmate-core` module `geometry` with tests (worked examples, brute-force and constructed-geometry checks); WebAssembly exports including list results through `list_out`.
- `docs/geometry.md`: sources, check table, decisions.
### Added (shop helpers)
- Process capability: paste measurements (production order) or enter mean and sigma. Cp, Cpk (within sigma: mean moving range / 1.128, or mean range / d2 for subgroups of 2-10), Pp, Ppk (overall sample standard deviation), one-sided limits, expected ppm below/above from the normal tails (within and overall), observed out-of-spec count, histogram SVG with normal fits and limit lines, warnings for fewer than about 50 values and for overall sigma well above within sigma.
- Temperature compensation: reading corrected to 20 °C (68 °F) for part and gauge expansion, with the reading a to-size part gives, deviation from drawing size and the uncertainty from the part coefficient. Coefficients are entered by the user or picked from Confirmed material data (none confirmed yet, which the screen says).
- Coolant concentration from refractometer reading x the fluid's factor (never defaulted), with an optional range check; coolant mix and top-up: concentrate or water to add, top-up mix strength to reach target when filling to full, fresh fill amounts.
- Fraction, decimal and mm converter: reads 1 3/8, 1-3/8, 3/8, 0.375, 0.375", 9.525 mm; nearest fraction at a chosen denominator (default 1/64) with error in inch and mm, plus a table for 1/4 to 1/64.
- Setup sheet: job, part, operation, machine from Machine profiles, tool list (T no., description, holder, stick-out, length and diameter offsets, notes), work offsets, notes; several sheets in the browser (localStorage), JSON export/import, print layout without the app frame.
- `benchmate-core` module `shop`: `cap_mean`, `cap_sigma_overall`, `cap_sigma_within`, `d2`, `cap_indices`, `cap_ppm`, `erfc`, `normal_pdf`, `histogram`, `sturges_bins`, `capability_flat`, `length_at_20`, `reading_for_length`, `thermal_growth`, `alpha_uncertainty`, `coolant_*`, `frac_nearest_num`, `frac_reduce`, `mixed_to_decimal`, with tests (hand example, NIST ppm table, d2 against NIST's A2 table). WebAssembly: shared input buffer (`buf_ptr`, `buf_len`) for list data, `cap_from_buf`, `cap_from_stats` and scalar exports.
- `docs/shop-helpers.md`: sources, statement check table, open items, decisions.
### Added (GD&T round 2)
- Composite position checker: up to 8 holes with basic and measured X/Y and actual size; upper row (PLTZF) checked per hole against its basic location with bonus; lower row (FRTZF) checked after the best shift of the zone group, plus a small rotation when only the primary datum is repeated in the lower row. Shows the tolerance the pattern needs, the best shift and rotation, and the residual per hole. Own diagram; guide section "Composite position" (composite vs multiple single-segment).
- Unequal profile (U) zone calculator: zone limits on the outside and inside of the material, equivalent offset and +/- t/2 for CMM software, pass/fail margin for a measured deviation.
- Datum reference frame and degrees of freedom explainer: step through A, A-B, A-B-C and see which of the six degrees of freedom each datum removes.
- `benchmate-core`: `true_position_dia_from_coords`, `composite_frtzf` (`CompositeResult`, exact convex minimax by nested golden-section search, tested against grid searches and a minimal enclosing circle), `composite_frtzf_flat`, `profile_unequal_limits`, `profile_unequal_offset`, `profile_unequal_margin`; WebAssembly exports `gdt_tp_coords`, `gdt_composite`, `gdt_profile_u_*`.
- Round 1 "to be verified" items reworked: confirmed MMB datum shift, meaning of the value after U, ISO coaxiality/concentricity and symmetry zones; corrected the MMC-on-profile warning (not allowed in Y14.5-2009) and narrowed the RFS-symbol conflict; ISO 2768-2 withdrawal date and ISO 22081 revision link from one catalogue. Outcome of all 15 items in `docs/gdt.md`. New sources: FARO, 3DCS, more GD&T Basics, Open Exam Prep and KEYENCE pages, Genorma.
### Added (reference data, round 2: pipe and British threads, machine tapers)
- Pipe threads (Threads): BSP G/R (ISO 228-1, ISO 7-1) and NPT (ASME B1.20.1).
  - Shows TPI, diameters, pitch diameters, ISO 7-1 gauge length, and NPT L1, E0, E1 and L2.
  - The NPT formulas are checked against the published E1 and L2 values.
- Whitworth and BA threads (Threads): BSW and BSF (BS 84 profile) and BA (BS 93: P = 0.9^n, D = 6 P^1.2, two significant figures), with TPI checked against two publishers.
- Machine tapers (Setup):
  - Morse 0 to 7, Jacobs, 7:24 steep tapers (ISO 7388-1/SK, BT, CAT) with retention knob threads and pull stud standard references, HSK-A and R8.
  - Each value shows its evidence status.
- Thread data: Unified 2B minor diameter limits (ASME B1.1 rule, reproduces 71 of 74 rows of a published table); 1A and 1B rows, marked as not checked; other ISO metric classes (4h, 6e, 6f, 6h, 8g, 5H, 6G, 7H), computed from the formulas and marked as not checked.
- Drill chart: a second publisher (MISUMI) for 40 metric sizes, now Confirmed.
- `benchmate-core`:
  - New `thread_forms` module: Whitworth profile, BA formulas, NPT E0/E1/L2, `round_sig`.
  - `un_minor_tol_2b` and `un_minor_2b`.
  - Tests against published NPT, BSW, BSF, BSP, BA and Unified 2B tables, and a comparison of the form-tap rule with a tap maker's (Balax) hole sizes.
### Fixed
- Unified internal pitch diameter tolerance: the class factor now applies to the unrounded 2A tolerance, which reproduces the published 2B table. Before, 20 of 74 rows were 0.0001 in off.
### Added (GD&T)
- New **GD&T** group. All rules written in our own words; standards (ASME Y14.5-2018 (R2024), ISO 1101:2017, ISO 5459:2024, ISO 2692:2021, ISO 8015:2011, ISO 22081:2021) cited by name only, editions checked on the ASME and ISO catalogue pages. Every rule is confirmed in two independent public sources or marked "to be verified" (`docs/gdt.md`).
- GD&T reference guide: purpose and datums (3-2-1, precedence, datum targets, MMB), Rule #1 versus ISO 8015 independency, all 14 characteristics (12 in Y14.5-2018 plus ISO concentricity/coaxiality and symmetry) with own SVG zone sketches, inspection notes and common mistakes, modifiers, ASME/ISO comparison, current editions and superseded practice (concentricity/symmetry removed in Y14.5-2018; ISO 2768-2 withdrawn). Source keys shown on every statement.
- Feature control frame builder: characteristic, zone shape, value, material condition, modifiers (P, F, T, U, ST, CF) and up to three datums with MMB/LMB; draws the frame, explains it in plain English and flags invalid or doubtful combinations.
- Calculators: true position check (2 x sqrt(dX^2 + dY^2), bonus, pass/fail); bonus, virtual and resultant condition (internal/external, MMC/LMC, RFS boundaries); position to/from plus/minus conversion; floating and fixed fastener formulas; one-dimensional tolerance stack (worst case and RSS, up to 10 dimensions).
- `benchmate-core` module `gdt`: `mmc_size`, `lmc_size`, `bonus_tolerance`, `total_tolerance`, `virtual_condition`, `resultant_condition`, `true_position_dia(_3d)`, `position_dia_from_plus_minus`, `plus_minus_from_position_dia`, fastener functions, `tolerance_stack`, `stack_worst_case`, `stack_rss`, with worked-example tests; matching WebAssembly exports (`gdt_*`).
- `docs/gdt.md`: sources with URLs and access dates, statement check table, open items, decisions.
### Added (materials: properties)
- Material properties per grade: density, Young's modulus, Rm, Rp0.2, elongation, hardness (on the printed scale, never converted), thermal expansion, thermal conductivity and machinability rating with its basis. Every value carries its condition (temper/heat treatment, size band, standard, gauge length or temperature) and whether it is a spec minimum/maximum/range, typical, or not stated.
- Evidence files `data/evidence/props-steels.json`, `props-nonferrous.json`, `props-ti-ni-castiron-plastics.json`: per source document the printed values, units as printed, verbatim rows, document revision/date and access date. Withdrawn standards (BS 970 EN series, BS 4659, DIN 1561, BS 2870-2874) and old editions are named.
- `scripts/build_materials.py`: converts to SI, groups by property/condition/basis, clusters values (density within 1 %, others exact or within 0.5 % after unit conversion, ranges by both ends), counts independent publishers, statuses Confirmed / Sources differ / Needs 2nd source; refuses mechanical values without a condition; writes the coverage table into `docs/material-equivalents.md`. Materials JSON schema 3.
- App: properties table in the grade detail (condition, value basis, publisher counts, alternatives and printed spread on disagreement, status), metric or inch units (lb/in³, Msi, ksi, µin/in·°F, BTU/h·ft·°F) following the inch/mm toggle; the open grade, search and filters survive a unit switch. Source panel shows each source's revision and printed property lines.
- First coverage: 36 of 127 grades, 513 condition groups, from 42 documents by 15 publishers (Outokumpu, Atlas Steels, Lucefin, Ovako, Dörrenberg, Aalco, Smiths, Diehl, MakeItFrom, TIMET, Special Metals, Aerospace Metals, KIPP, W.S. Hampshire, Aircraft Materials). Disagreements recorded, e.g. 2205 ASTM min Rm 655 vs 620 MPa, austenitic density 7.9 vs 8.0 and E 200 vs 193 GPa, 6082 conductivity 180 vs 160 W/m·K.
- Round 2 (`data/evidence/props-round2.json`): 54 of 128 grades, 764 condition groups, from 76 property documents by 22 publishers. New: Aalco stainless bar pages (416, 2205, 410, 420, 430, 440C, 304L, 316L), Aalco aluminium (6063, 5052, 5754, 1050A, 5251, 6262) and copper sheets, ColorMetal EN 755-2 bar minimums (2011, 2024, 6060, 6063, 6082, 7075), West Yorkshire Steel and Macsteel (EN24), Uddeholm (D2, H13, O1), VDM (Inconel 718), Special Metals (Inconel 625), Alumeco (CW617N, CW307G), Aerospace Metals (Ti-6Al-4V STA bar), MakeItFrom and Online Metals (1018).
- Round 3 (`data/evidence/props-round3.json`, `castiron-3.json`): 65 of 128 grades, 955 condition groups, from 103 property documents by 29 publishers. Second sources for Monel 400, Monel K-500, Inconel 600, Hastelloy C-276 (VDM, Zapp, Rolled Alloys), Ti grade 2 (TIMET, Alleima), GGG 40 (Kemptener Eisengießerei, KIPP), POM-C, PA 6 and PEEK (Ensinger, Mitsubishi Chemical Advanced Materials), 4130 and 8620 (Lucefin, Ovako); new PTFE values (Ensinger); first data for 12L14 and EN1A (Lucefin, ISO 683-4) and 15-5PH (Rolled Alloys, Aircraft Materials). GGG 40 designations from Marks GmbH and KIPP.
- Inconel 625 thermal conductivity checked against the Special Metals PDF: 68 Btu·in/ft²·h·°F (9.8 W/m·°C) at 70 °F, now recorded.
- Thermal expansion printed as ×10⁻⁵/K (plastics) and conductivity printed as W/(K·m) are now accepted.
- New grade 1018 (`data/evidence/steels-3.json`): AISI 1018 / UNS G10180 from two publishers; no EN number found yet.
- Recorded as printed, not corrected: Aalco 5083 density "265 g/cm³", Aalco 410 E 300 GPa. Inconel 625 conductivity left out (the extracted figures match its electrical resistivity). New disagreements: EN24 condition U Rm 925-1075 vs 925-1000 MPa, D2 annealed hardness and conductivity, Inconel 718 E 204 vs 199.9 GPa. Smiths C101 counted as a copy of Aalco.
- Density units "sg" and "g/cc", and unit spellings with superscripts, "°C" and "/m/" are now accepted. Grade publisher counts use designation rows only.
### Added (reference data: drills, tap drills, threads, limits and fits)
- Drill size chart (Drilling and tapping): fractional, letter, number (#1 to #97) and metric drills in decimal inch and mm, searchable, with a nearest-drill finder. Each size shows its evidence status: Exact, Confirmed, Confirmed with one outlier, or One source.
- Tap drill size (Drilling and tapping):
  - Cutting taps from the percent-of-thread formula, D - 1.299 P x %/100 (OSG, FM Carbide).
  - Forming taps from D - 0.0068 x % x P (FM Carbide, Engineers Edge).
  - Percent thread at the basic minor diameter and for the "D - P" rule of thumb, which is labelled as an approximation (about 77 %).
  - The nearest standard drills, with their percent thread.
- Thread data and limits (Threads):
  - ISO metric coarse/fine series (ISO 261/262) and UNC/UNF/UNEF series, with basic dimensions from the ISO 68-1 / ASME B1.1 basic profile.
  - ISO 965-1 6g/6H limits: the published value, with the formula value beside it.
  - Unified classes 2A/3A/2B/3B from the ASME B1.1-2024 formulas.
- ISO limits and fits (new group "Limits and fits"):
  - IT01 to IT18 and all hole and shaft fundamental deviations up to 500 mm (a to zc and A to ZC, except j/J), from published tables checked against two or more publishers.
  - Hole and shaft limits and presets for common fits.
  - The fit type (clearance, transition or interference) with its maximum and minimum values.
  - The formula value beside each table value, and notes on standard editions: ISO 286-1:2010 supersedes the 1988 rounding of js values.
- `benchmate-core`, with tests against published tables (table/formula exceptions are listed in the tests) and matching WebAssembly exports:
  - `threads` module: basic profile, tap drill formulas, ISO 965 tolerances with R40 rounding, ASME B1.1 class tolerances.
  - `fits` module: ISO 286 tolerance factor, IT formula, delta rule, shaft and hole limits, fit type.
- Evidence files in `data/refdata/`, and `scripts/build_refdata.py` (run by `scripts/build-web.sh`), which builds `data/refdata.json` with per-value publisher counts and disagreements.
- `docs/sources.md`: reference data sources, current standard editions, disagreements and unverified items.
### Added (milling: deflection and cut optimiser)
- Tool deflection (Milling): end mill as a two-section cantilever (solid shank + fluted length at an effective diameter), load at the tip. Force entered directly, or from net cutting power and speed (Ft = Pc x 60 000 / Vc) times a user-entered Fr/Ft ratio. Young's modulus presets: solid carbide 580 GPa (Ceratizit CTS20L), HSS M2 219 GPa (voestalpine data sheet), or enter E. Effective flute diameter / D is an editable input, blank by default (no verified source for a default).
- Cut check and optimiser (Milling): RPM, feed, MRR, mean and max chip thickness, net and spindle power, spindle torque, tangential and radial force, deflection; share of each limit used and which binds first; largest ap for the given ae (or largest ae for the given ap) inside deflection, spindle power, spindle torque (below base speed), flute length and tool diameter limits. Machine power/torque come from the active machine profile unless entered. RPM, feed and power rows carry machine checks.
- `benchmate-core`: `second_moment_round`, `cantilever_tip_deflection`, `stepped_cantilever_tip_deflection`, `tool_deflection_mm`, `tangential_force_n`, `engagement_angle_deg`, `chip_thickness_max`, `chip_thickness_mean`, `cut_check` (`CutInput`/`CutResult`), `proportional_limit`, `cut_optimise`, with worked-example tests (including stepped = uniform when diameters match, and a torque-limited case); matching WebAssembly exports.
- `docs/sources.md`: Gere and Goodno, Roark, Altintas, Kops and Vo, and the E preset sources.
### Changed (materials, evidence round 2)
- New evidence files `copper-2.json`, `aluminium-2.json`, `ti-ni-castiron-2.json` and `plastics.json`: second and third independent publishers for grades that had one (Smiths, Aircraft Materials, Righton Blackburns, Alumeco, KEMPER, Studer-Biennaform, Jacques Allemann for copper; Xometry for aluminium incl. JIS; VDM Metals, NeoNickel, Zapp, MakeItFrom for nickel and titanium incl. UNS; HDC and KIPP for cast iron incl. JIS FC/FCD and EN-GJL).
- Now 127 grades from 130 documents. Confirmed (before -> after): copper 3 -> 12 of 12, aluminium 9 -> 15 of 20, nickel 0 -> 6 of 6, titanium 0 -> 3 of 5 (grade 5 shows "Sources differ": 3.7164 and 3.7165 both printed), cast iron 0 -> 10 of 13, plastics 4 of 5 (new). Steels unchanged.
- New family: engineering plastics (acetal/POM, nylon/PA, PEEK, PTFE, UHMW-PE) with trade names, from Curbell, Aircraft Materials, Ensinger and Mitsubishi Chemical Advanced Materials.
- Fields: JIS for copper alloys; UNS for titanium and nickel; cast iron now has EN 1561/1563 name, EN number, old DIN name and W.-Nr., ASTM, old BS and JIS columns.
- Disagreements recorded, not fixed: NeoNickel prints Monel 400 as W.-Nr. 2.4630 (others 2.4360) and gives Ti 6-2-4-2 the Ti-6Al-4V numbers; KIPP gives GG-25 ASTM A48 No. 25 B where Kennametal and HDC give No 35 B; HDC and Kennametal give GGG 40 different ASTM grades; 3.3206 is printed for both 6060 and 6063; Aircraft Materials calls UHMWPE "polypropylene"; Smiths and Alumeco/KEMPER print CW004A/CW024A/CW008A where Aalco's table prints CR numbers.
### Changed (materials)
- Material data rebuilt on an evidence model: per-source printed values with verbatim rows, URLs and access dates (`data/evidence/`), consensus and status built by `scripts/build_materials.py`. Now 122 grades from 102 documents across steels, aluminium, copper alloys, titanium, nickel alloys and cast irons. Statuses: Confirmed / Sources differ / Needs 2nd source.
- App: per-value publisher counts, alternatives shown, click a grade for each source's exact printing; family and status filters.
- `docs/material-sources.md` generated list of every material source.
### Added (machines)
- Machine profiles: add machines (speed range, power, torque, live tool speed, max feed); pick the active machine in the top bar; results over a limit are highlighted with the reason. Power is checked against the torque curve at low speed. Export/import as a JSON file for air-gapped PCs.
- Core: `spindle_power_available_kw`, `torque_for_power_nm` with tests.
### Added (calculators, batch 2)
- Arc feed correction (Milling): tool-centre feed for internal (Fe x (R - r) / R) and external (Fe x (R + r) / R) arcs, with the ratios.
- Helical interpolation and ramping (Milling): tool-centre path diameter for a hole or boss, pitch per turn from ramp angle, ramp angle from pitch, axial feed for both control feed conventions (F in the plane: F tan a; F along the helix: F sin a).
- Bar stock planner (Turning): parts per bar, bar used per part, scrap per bar, bar and part weight for round, hex and square bar from a user-entered density, material cost per part from bar price.
- Tool life and cost per part (Speeds and feeds): Taylor tool life and speed (V T^n = C, n and C user inputs), cost per part, Gilbert minimum-cost and maximum-production tool life and speeds.
- `benchmate-core`: `arc_feed_internal/external`, `helix_*`, `bar_*` (with `BarShape`), `taylor_life`, `taylor_speed`, `cost_per_part`, `economic_tool_life`, `max_production_tool_life`, each with a cited source and worked-example tests; matching WebAssembly exports.
- App: tool fields can be drop-downs (`options` in `tools.js`).
### Added (materials)
- Material equivalents tool: search any designation across AISI/SAE, UNS, EN/W.-Nr., BS 970/4659, UK old EN, JIS and GB; per-value sources, Confirmed/Review status, disagreements in notes. 53 grades, 21 confirmed.
- `docs/sources.md`: full reference list for formulas, data and research. `docs/material-equivalents.md`: rules and roadmap.
### Changed
- Licence changed from GPLv3 to AGPLv3 (AGPL-3.0-or-later) at the copyright holder's request; crate metadata updated.
- README: scope is all machinists and machines, not one machine.
### Added (app)
- First UI: tool list with search, inch/mm toggle, light/dark theme, results with the working and source shown. Tools: spindle speed, milling feed rate, MRR and power, surface finish from nose radius, cut time, taper, drill point length, thread measurement over wires, bolt circle.
- `benchmate-wasm` crate: plain C-ABI WebAssembly wrapper so the UI uses the Rust formulas.
### Added
- `benchmate-core` 0.1.0: first formula set (RPM/SFM, Vc, feed per tooth, table feed, turning/milling MRR, spindle power, theoretical Rt/Ra, pass time, taper, drill point length, 60 deg thread pitch diameter, best wire and three-wire measurement, bolt circle) with unit tests. Each function cites its source in its doc comment.
- `docs/reference-feature-inventory.md`: checklist of tool categories machinists expect.
- `ui/tokens.css` and `docs/design.md`: design tokens matching Alkart Mega Wizard.
- `docs/vendor-data-and-learning.md`: design for manufacturer data, PDF import and the adaptive profile.
- Reference inventory extended with the full "New Features" list and sample screens.
- Reference inventory and parity tracker extended from the public website and store listing.
- Parity tracker: all-machinists scope rule, control profiles for G/M codes, tool library, from the full menu screenshots.
- Dropped quiz/mini game from parity scope.
- `docs/feature-ideas.md`: ranked ideas beyond parity.
