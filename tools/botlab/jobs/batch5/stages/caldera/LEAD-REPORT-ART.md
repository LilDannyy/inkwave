# Highmark Foundry, acceptance polish: builder report (Opus, 2026-12-17, two sessions)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Session 1 started at
c760675f and stopped at code 4f1cd971 (report 14daf8e4). Session 2 (after the machine restart) continued from there.
**Code head of the phase: 098e32dc.** Scratch commits (pictures, this report) on top. Everything ran on this machine under the
SLOTS=3 lock, one Electron of mine at a time (another stage's builder shared the lock; its load kept the 1-minute average at
6–10 most of the session). Pictures: session 1 `out/accept-polish/`, session 2 `out/accept-polish2/` (JPEG < 300 KB).
Nothing below is claimed without a picture or a result line; the scratch logs are in
`/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder2/` (session 2) and `.../caldera-builder/` (session 1).

## Commits of the phase
- Session 1: 9ea64c75, a7a4e4a5, 4f1cd971 (code); 4938a048 (cards); scratch 1586392a + e10deff9 (the committed sweep cameras
  `review-tools/views-<set>.json`), 33a543b2 (sweep pictures), 14daf8e4 (report). 651e602c "(scratch) JOB-37 baseline" is the
  lead's, not mine.
- Session 2: 7283b16c (lava-match's stuck rule, lava.js F10), 7833e5b1 + 5c30c77b (perimeter brick, panes, strata ribs, dusk
  hemisphere), 2d56c7d5 (committed ink cameras + ink-shoot.sh), bec90556 (cards), 098e32dc (the brick body clear of the
  wall ends: probe-cover2 back to wallFight 0); scratch 3b8a4422, 43fd98e2 (pictures), this report.

## Hard limits at 098e32dc
- `node build/check-maps.mjs caldera caldera.bazookarp caldera.boss`: `caldera 1805 pieces ok`, `caldera.bazookarp 1867 pieces
  ok`, `caldera.boss 1674 pieces ok`.
- Play data: the hash of `layoutFor(LAYOUT, mode)` (every block incl. paint flags, zones, tower, bazookarp, boss, lava, decor,
  pads; pattern / colour left out) is identical at c760675f, 4f1cd971 and the head: turf / zones / tower `8890827c628b`,
  bazookarp `deb42849fe12`, boss `ec7f1e539c02`. Against 8082e99a only pattern, colour, mural, the ten paint:false blocks of
  the nine granted tags and the decor lamps differ (session 1). Session 2 changed no block, no paint flag, no collider: only
  props.js (drawn dressing, no colliders: caldera-art "colliders 0"), backdrop.js, the sunset theme in layout.js, two tests.
- stage-audit at the head's art (5c30c77b; 098e32dc only moved drawn dressing): turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3,
  boss 1/1, each "lightmap applied (baked for this build, not stale)"; `spawn → mid {"secs":[5.95,6.27]}` (blockout 5.95 /
  6.27); `tower: 100 s to the goal {"toGoal":[100,100]}`. No level face changed in either session, so no re-bake (the AO bake
  ray-traces colliders only; layoutHash 173e599d unchanged).
- `tools/botlab/tests/caldera-art.js` **8/8** at 098e32dc: colliders 0, verticesBelow7m 0, ghosts 0, lavaGhosts 0, decor lamps
  4, floorFight 0, wallFight 0.
- `review-tools/probe-props2.js` **3/3** at 098e32dc, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- `review-tools/probe-cover2.js` at 098e32dc: **floorFight 0, wallFight 0**, floorCov 7.6, wallCov 136.8 (its tag lines FAIL by
  design: they list coverage). (At 5c30c77b it read wallFight 1.2 — the new brick body's ends crossed rim-ridge and coping
  faces; fixed in 098e32dc, see item 2.)

## The polish list, item by item (both sessions)

### 1. Every eye-level object passes the stranger's test — DONE
- Session 1: the sweep's cluster sheets showed one cause behind almost every unnamed box — every cover object, small building
  and the hall wore the stage's columnar-basalt surface. `layout.js` ends with `TAG_LOOK` (surface pattern / colour only):
  riveted iron plate for cast and machine pieces (the four ladle stands: green iron cradles), coursed stone for plinths,
  cairns, outcrops, parapets, timber for planters, beds, bins, flasks, pattern crates, weatherboard / corrugated iron for the
  office, pattern bay, winch and machine houses; about 35 types re-surfaced after going through all 152 cluster sheets. The
  cairn's plug and pin, the capstan's bars and drum lid and the planter rosettes sat on walkable tops: removed / stowed.
- Proof: session 1 `out/accept-polish/before-after-day-low-0..2.jpg`, `sweep-<set>-00..07.jpg`; session 2
  `out/accept-polish2/sweep-<set>-00..07.jpg` (all four sets at 5c30c77b, first view of every cluster, from the committed
  cameras, CONSOLE 0 lines in each set).
- Residuals looked at and left: the organ stumps and spatter cones stay rock; the gauge deck is a concrete slab (reads as one);
  the stilling drum reads as a low iron hatch.

### 2. Buildings and walls — DONE
- Session 1: Casting Hall brick courses in relief, stone string course, lit framed clerestories (arch.js); pattern bay and
  machine house plinth, pilasters, cornice, framed door; office and winch house weatherboard.
- Session 2, the perimeter (`props.js caldera_walls`): the walls' colliders are hidden (paint:false) and only plinth,
  pilasters, belt girder, panes and coping were drawn, so the perimeter read as a screen of lit panes with the crater showing
  through, and the panes were cream / near-white at dusk. Now a brick body (5 cm inside the collider's faces, 15 cm short of
  each wall's ends) with mortar courses every 0.3 m clear of the window band, and the panes a dim, low-chroma amber
  (`#a87448` × 0.7, was `#ffb469` × 1.1) behind a 4 × 3 glazing grid.
  - The first body (4 cm short of the ends) crossed 1.2 m² of paintable rim-ridge and coping faces (probe-cover2 at
    5c30c77b: wallFight 1.2); an offline copy of the probe's test over the layout's blocks found the end clearance that
    crosses none (15 cm); probe-cover2 at 098e32dc: wallFight 0, wallCov unchanged.
- Proof: `out/accept-polish2/ba-day-low-caldera-wall-0.jpg`, `ba-day-low-caldera-wall-1.jpg`, `ba-dusk-high-caldera-wall-0.jpg`,
  `ba-dusk-low-caldera-wall-2.jpg`, `ba-day-low-rim-ridge-2.jpg`, `ba-dusk-high-rim-ridge-0.jpg` — the sweep tool's own
  BEFORE (4f1cd971 / a7a4e4a5) / AFTER (5c30c77b) sheets from the committed cameras.

### 3. The Organ Pipes — DONE
- Session 1: a rock shader on the rider columns (lavaFx.js, tagged `[b5-caldera]`, moves with them, no geometry): tone per
  facet, grain, vesicles, irregular cross-joints, chipped arrises; caps and bands keep their colours.
- Session 2: the LOW / HIGH proof from the sweep's own shots: `out/accept-polish2/organ-low-day-organA-0.jpg` /
  `organ-high-day-organA-0.jpg`, `organ-low-day-organB-0.jpg` / `organ-high-day-organB-0.jpg`, `organ-low-dusk-organL-0.jpg` /
  `organ-high-dusk-organL-0.jpg`: banded, jointed rock; the stepped hex plinths at LOW and the stacked step plates with their
  yellow hand-holds at HIGH read as a climb from the island. Nothing changed in session 2.

### 4. The backdrop — DONE, one residual
- Session 1: vent cone 64 × 22 with erosion flutes, strata ledges, rock noise; the white smoke balls replaced by layered
  translucent smoke; crater strata given a gentle relief.
- Session 2: every stratum of the crater's inner wall ends in a rib (the band face rises near-vertical to just under it, the
  rib juts 0.5–1.5 m with a dark underside, its top a shelf of the bed's own rock). A first try with lit, pale shelves and
  overhanging band faces read as grey slabs hung on the wall in the day card; corrected before the sweeps.
  `out/accept-polish2/rim-strata-before-after-card-crop.jpg` (4f1cd971 over the head), `card-day.jpg`, `card-dusk.jpg`.
- Residual: the crater wall below ~7 m is behind the perimeter walls, so the ribs show above the perimeter only. The pale
  wedge under the crest left of the gauge in the day card (the spillway notch's crest seen past the rim) was there at
  4f1cd971 (grey then); not changed.

### 5. Dusk — PARTLY (violet reduced, not gone; ink loudest measured from committed cameras)
- Session 1: hemisphere sky term #a498d4 → #aaa6c2, ground term warmer. Session 2: sky term a warm grey #b4aaae, intensity
  1.12 → 1.2. Dark-violet share (hue 235–320°, sat > 0.2, value < 0.55) of the lower two thirds over all 509 dusk-HIGH sweep
  views (`violet.py`, one definition for all three): c760675f 45.1 % → 4f1cd971 35.8 % → 5c30c77b 29.4 % (mean luma 48.4 /
  49.9 / 49.2). Visible still in shade (`sweep-dusk-high-*.jpg`). Close lamp glows are not blown; the perimeter panes are no
  longer cream.
- Ink loudest: the review's K3 was lost, so session 2 committed its cameras: `review-tools/ink-cams.json` (K5a / K5b on
  Alpha's island edge, K5c its mirror on Bravo's, all over the Slump looking at the dry edge, as K3 framed it) and
  `review-tools/ink-shoot.sh`. At 098e32dc, background as chromatic as the ink (lower two thirds):
  - K5a: day tangerine 1.4 / 3.0 % (LOW / HIGH), aqua-cherry 2.5 / 4.4 %; dusk 0.0 / 0.0 %, 1.4 / 4.0 %.
  - K5b: day 0.0 / 0.8 %, 0.0 / 3.1 %; dusk 0.0 / 0.9 %, 0.4 / 2.6 %.
  - K5c: day 3.2 / 6.9 %, 5.2 / **10.3 %**; dusk 3.6 / **9.2 %**, 4.4 / **8.9 %**.
  - Every loud pixel is a lava seam (`of_which_redlava` equals the share in every frame); the ink's median chroma is
    161–203. K5a / K5b are within Halyard's worst 7.4 %; K5c at HIGH is over it, by the seams of a lava-heavier frame (the
    review-1 ruling: ink still leads, do not brighten the seams). Neither session changed the lava or the ink.
    `out/accept-polish2/ink-loudest.jpg`.

### 6. Ink shows wherever a kid can stand — DONE
- probe-cover2 at 098e32dc: floorFight 0, wallFight 0, floorCov 7.6, wallCov 136.8 (identical to 4f1cd971). Per tag (covered /
  wall m²): surge office 45 / 165 (27 %), gauge machine house 10.2 / 30.8 (33 %), firebrick store 9.9 / 39.1, ladle stand
  9 / 45.2, pattern bay 4 / 16.2 (25 %), the rest ≤ 25 % except two read over a third by the probe's 0.3 m grid:
  - cairn 11.3 / 30.7 (37 %; session 1's report said 5.3 — its own finer copy; this committed probe read 11.3 at 4f1cd971
    too). By area the cairn's trims are 0.34 m of each 1.2 m face (footing 0.10, two beds 0.08 each, capstone edge 0.08:
    28 %); the grid's cell centres at 0.45 and 0.75 m fall on the two beds, so two of four rows count whole. Justified, not
    changed.
  - race bollard 2 / 5.9 (34 %): the probe counts the torus rings' bounding boxes.
  paint:false still only on the nine granted tags (ten blocks).

### 7. Engine minors — PARTLY
- **Bazookarp 9.25 s stuck bot, tower stuck 1.5–2.4 %:** two matches per mode with DIAG=1 at 2d56c7d5 (code as the head):
  - karp-match: knockouts at 120 / 114 s, bots stuck 0.1 % / 1 % (holding on purpose 9.3 / 13.1 %), **episodes over 5 s 0 / 0**,
    in-game issue log stuck-bot entries 0 / 0, carrier stuck 0 s.
  - tower-match: 322 s (OT) / 300 s, stuck 2.0 % / 0.1 %, **episodes over 5 s 0 / 0**, issue-log entries 0 / 0 (match 1's
    2 % is Pip, a perch charger, 2–2.5 s at a time on its perch at [9.5, 4.65, 11.1]).
  - JOB-37's "stuck" bots came from `lava-match.js` alone: it judged stuck without the holds the mode harnesses and the game
    leave out — its Bazookarp bots stood at their keeper / perch / breaker spots (botsKarp's `kHoldUntil`) and its tower bot
    rode the tower. lava-match now uses the game's own rule (`BotBrain.holdingOnPurpose()` + tower riders, as
    `issueLog.bots()`, karp-match and tower-match) and reports `holdPct` beside `stuckPct` (7283b16c).
  - lava-match with that rule at the head's code (300 s each): **tower** stuck 0.08 % (holding on purpose 18.6 %), no episode
    of 2 s or more, 0 lava deaths, 0 sea falls; **bazookarp** stuck 0.86 % (holding 9.5 %), longest 3 s (Pip retreating at
    [-10.1, 1.2, -30.3]), 0 lava deaths, 0 sea falls, 7/7. The tower run is 6/7: the Organ-lookout claim check failed with a
    bow as the only long kit (Bubbles' claims ended "busy" and "splatted") — the same finding as JOB-37's Zone Control match,
    not addressed in this phase.
- **lava.js F8c / F10:** F8c with the failing kit forced (`PAGE_ARGS w1=blade`): 76 / 76 trials up, 0 deaths (60/60); no cause
  left to fix in the engine at this head. F10 (a 27 s fight from the pads: in one run of six neither claimant got up) now
  fights a second time from the pads when the first has nobody up, both attempts reported (7283b16c). lava.js 60/60 at the
  head's engine twice (the second, with the F10 change and w1=blade: F10 up at its first attempt).
- **Rule 47 part e — needs the lead's ruling (not applied):** at the head the steered tries still die 13 (LOW) / 14 (HIGH)
  times, all on tide-board #842 / #1668 (6 + 6 each level) and gauge-machine-house #711 (1 / 2), pushing on or steering across
  after a squid climb (idle and steering back: 0 deaths; the gate passes). By the map standard these tops would be
  non-inkable (no climb), but that is a paint-flag change outside the nine granted blocks, and item 6 says paint:false only
  on the nine: the two rules conflict, so I left it for the lead.
- **Not done:** boss camp 1 / 30 (needs probe-bosscamp10 × 30, which is not in the tree), the squid's 11.8 m/s overshoot at LOW
  (no repro in the tree: review 10's probe is lost), the push-off on the Tide Boards (part of the ruling above).

### 8. Bake and cards — DONE
- No re-bake (no level face changed in either session; stage-audit "baked for this build, not stale" in all five modes).
- Cards re-rendered at 5c30c77b (`stageart.cjs`, SS 2 → 1920 × 1080 + 480 px webp, bec90556): day mean **113.7** / top third
  **163.0** (Halyard 118.0 / 174.0: −4 % / −6 %), dusk **80.8** / 118.5 (the lead's 91: −11 %). 098e32dc moved the brick body's
  ends 11 cm, invisible at card scale. `out/accept-polish2/card-day.jpg`, `card-dusk.jpg`.
- GPU method C (`gpu-sustained.js` 'Cdone', ms per frame of 30 back-to-back renders + a fence; perf6's eight views; caldera and
  Halyard alternated in one sitting, each run started only at a 1-minute load under 6) at 43fd98e2 (code = 098e32dc): round 1
  day caldera **7.72** / Halyard **7.59** = **×1.02**; dusk caldera **11.0** / Halyard **9.55** = **×1.15** (gate ≤ 1.2×). Round 2
  was cut off by the budget after caldera day (5.89); the machine's load swung 5–60 between runs (another builder's jobs),
  so take these as one round, not a mean. perf6 (draw calls / triangles) was not reached.

## Tests at the head (this machine, one at a time)
- lava.js **60/60** at 14daf8e4's test and again **60/60** with 7283b16c's F10 change (that run with w1=blade); lava-karp **10/10**; stage-mods (MAP=testbox) **36/36**; world-build
  (MAP=halyard) **5/5** — run at 14daf8e4's engine with session 2's visual edits on disk; session 2 touched no engine file.
- lava-bots: **6/7** then **7/7**. The failed run's gate had 2 fight deaths in 360 bot-trials (≤ 1 allowed): a Mitts bot whose
  leap was pushed off course mid-air over the edges scenario at 65 s, and a Twins bot's duel footwork off the Ladle Road at
  66 s; 0 escape deaths. Unrelated to the art (no collider changed); the re-run passed.
- lava-audit: rules 14/21/22/25/38/42/45/46 **9/9** (at 5c30c77b, after the backdrop change); rule 47 a,c,d,e **2/2**; 47 b
  low,high **2/2**; rule 44 split by level (one run hit the 900 s watchdog at load 8–18): lv=low **23/23**, lv=high **25/25**; 47 b r30,r60 **2/2** and r90,f50 **2/2** (as one run r30,r60,r90,f50 hit the watchdog). Rule 47 part e (listed, not gated): 13 / 14 steered deaths, all on tide-board #842 / #1668 and gauge-machine-house #711, as at JOB-36.
- caldera-art 8/8, probe-props2 3/3 (totals 0), probe-cover2 fight 0 / 0, stage-audit × 5 — above.
- Sweeps: four sets × 509 views at 5c30c77b, CONSOLE 0 in each.

## Shared files touched
- Session 1: `src/fx/lavaFx.js` (one `[b5-caldera]` block). Session 2: `tools/botlab/tests/lava-match.js` and
  `tools/botlab/tests/lava.js` (tests, `[b5-caldera]`). Everything else is stage-owned: caldera `layout.js`, `arch.js`,
  `props.js`, `backdrop.js`, `assets/stages/caldera-*.webp`, the review tools.

## Unfinished
1. **Rule 47 part e needs the lead's ruling** (Tide Boards #842 / #1668, gauge machine house #711 non-inkable by the map
   standard vs item 6's "paint:false only on the nine granted blocks"); the Tide Board push-off goes with it.
2. **Boss camp 1 / 30** and **the squid's overshoot at LOW**: not started — their probes (probe-bosscamp10, review 10's
   overshoot case) are not in the tree, so neither a fix nor its proof could be made here.
3. **Dusk violet** reduced (45.1 → 29.4 % of the lower frame on the dusk-HIGH sweep), not gone.
4. **Ink loudest:** K5c at HIGH reads 6.9–10.3 % (all lava seams) against Halyard's 7.4 %; K5a / K5b are within it. Needs the
   lead's reading (the seams were not touched).
5. **The Organ-lookout claim with a bow as the only long kit** (lava-match tower 6/7; JOB-37 zones) — not addressed.
6. GPU method C has one round (×1.02 day, ×1.15 dusk), not two; perf6 (draw calls / triangles at LOW and HIGH) not run.
7. The four sweeps were shot at 5c30c77b; 098e32dc only moved the perimeter's brick body 11 cm in from each wall end (proved by
   probe-cover2 / caldera-art / probe-props2 at 098e32dc), not re-shot.
