# Highmark Foundry, acceptance polish: builder report (Opus, 2026-12-17)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started at c760675f
(the lead's acceptance-phase notes). Code head **4f1cd971**; cards 1 commit later; scratch (pictures, this report) on top.
Everything ran on this machine under the SLOTS=3 lock, one Electron at a time. Pictures: `out/accept-polish/` (JPEG < 300 KB).
The previous builder's report is superseded: nothing below is claimed without a picture or a result line.

## The approach (why most of the art change is one table)
The sweep's own cluster sheets (all four sets, start head) showed one cause behind almost every "cube a stranger can't name":
every cover object, every small building and the hall wore the stage's columnar-basalt surface (`SURF.basalt`, big polygon
joints) — at eye level each read as a cracked-stone box with a badge. The block's surface is the face's look only (pattern and
colour; no size, place, paint flag, nav or physics input; the AO bake ray-traces colliders only and `layoutHash` hashes face
geometry only), so `layout.js` now ends with **`TAG_LOOK`**: per tag, the material the thing is made of — riveted iron plate
(kit `metalpanel`) for the cast / machine pieces, coursed stone (kit `brick` bond in stone greys) for plinths, cairns,
outcrops and parapets, timber (`planks`) for planters, beds, bins, flasks and pattern crates, weatherboard / corrugated iron
for the office, pattern bay, winch and machine houses. Colours checked against rule 38 (sRGB luminance ≥ 0.35; two first
picks at 0.339 / 0.350 were lifted). Relief stays in the props (within 8.5 cm, nothing on walkable tops).

## Hard limits, before → after
- `node build/check-maps.mjs caldera caldera.bazookarp caldera.boss`: `caldera 1805 pieces ok`, `caldera.bazookarp 1867 pieces
  ok`, `caldera.boss 1674 pieces ok` — before and after (full output byte-identical to c760675f).
- Play data: a hash of `layoutFor(LAYOUT, mode)` for turf / zones / tower / bazookarp / boss (single + half + zones + tower +
  bazookarp + boss + lava + decor + pads, **paint flags included**, only `pattern` / `color` left out) is identical at
  c760675f and 4f1cd971 (`8890827c628b` ×3, `deb42849fe12`, `ec7f1e539c02`). Against 8082e99a the only differing fields are
  pattern, colour, mural, the ten paint:false blocks (the nine granted tags) and the decor lamps — as ruled. Climb-audit,
  cover-map, spawn-mid, tower-check and lava-audit read only those inputs, so they are unchanged by construction; measured:
  stage-audit `spawn → mid {"secs":[5.95,6.27]}` (blockout 5.95 / 6.27), `tower: 100 s to the goal {"len":100,"toGoal":[100,100]}`.
- `tools/botlab/tests/caldera-art.js` **8/8** (`colliders 0`, `verticesBelow7m 0`, `ghosts 0`, `lavaGhosts 0`, `decor lamps 4`,
  `floorFight 0`, `wallFight 0.1` — the test's own coarser sampler; probe-cover2 below is the gate).
- `review-tools/probe-props2.js` **3/3**, `totals {"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- `review-tools/probe-cover2.js`: `floorFight 0, wallFight 0` (before: wallFight 3.0 after my first pass, 0.112 after the
  second — found by a finer copy of the probe; at 4f1cd971 `floorCov 7.6, wallCov 136.8, wallFight 0`).
- stage-audit (lightmap "baked for this build, not stale"): turf 3/3 (1625 rows), zones 3/3, tower 4/4, bazookarp 3/3 (1617),
  boss 1/1 (1577).
- Test chain at 4f1cd971 (lava.js, lava-karp, lava-bots, stage-mods, world-build, lava-audit in five parts): see "Tests" —
  results are appended as they complete; what had not completed at the budget's end is listed under Unfinished.

## The polish list, item by item

### 1. Every eye-level object passes the stranger's test — FIXED (pictures), with residuals named
- Ladle stands (all four): green riveted iron plate cradles (TAG_LOOK `ladle-stand` → metalpanel #4a6656) under the round-9b
  stanchions, saddles, spout and chain. Then EVERY cluster sheet was gone through (152 clusters, one view each per set): iron
  plate for valve chest, vent hood, slag pot, three bollard kinds, capstan, drain grates, drum stack, cable drum, stilling drum,
  lamp-post rack, gallery lamps, gauge post, ferry castings, hornito skips, gauge piers, socket collars, ladle cradle, chain bin,
  mould stack; coursed stone for lamp plinths, cairns, outcrops, terrace / ladle / gauge-post parapets; timber for planters,
  sand bin, casting bed, moulding floor, flask stacks, pattern crates.
- Cairn props reworked so the coursed stone (and ink) shows: footing, two slab beds, drill lines, capstone edge (17 % of the
  wall); the benchmark plug and lewis pin, the capstan's bars and drum lid, and the planter rosettes were ON walkable tops —
  removed / stowed on a face (`nothing on a walkable top`).
- Proof: `out/accept-polish/before-after-day-low-0.jpg … -2.jpg` (same camera, c760675f vs 4f1cd971, 30 clusters);
  `sweep-<set>-00 … -07.jpg` for day-low, day-high, dusk-low, dusk-high (first view of every cluster, from
  `review-tools/views-<set>.json`, committed in 1586392a / the dusk-low commit; the four files are identical: 509 views).
- Residuals (looked at, not changed): the organ stumps and spatter cones stay basalt rock (they are rock); stilling drum and
  gauge deck read as plain smooth grey masses at close range; the stone crate's pale basalt body (the standard, untouched).

### 2. Buildings and walls — FIXED for the hall, office, pattern bay, machine / winch houses; perimeter unchanged
- Casting Hall: brick courses in relief (mortar beds every 0.3 m, staggered head joints at 4.8–9.6 m), a stone string course,
  framed lit clerestory windows in each bay (arch.js). Sweep `casting-hall.0.x`: flat red sheet → brick wall (before/after
  sheet 1; `card-day.jpg` shows the facade with its windows).
- Surge office → weatherboard; winch house → weatherboard; gauge machine house → corrugated iron; pattern bay → weatherboard;
  pattern bay and machine house get plinth, corner pilasters, cornice and a framed door opening (frame only: the leaf is the
  paintable face, ink shows), the pattern bay on its one free face (its other three abut the gallery, hall and stair: trims there
  were 2.8 m² coplanar).
- Not done: the perimeter `caldera_walls` (clerestory bands) were not reworked; their window panes read cream / near-blown at
  dusk (`sweep-dusk-high-01.jpg`, rim-ridge.0.0).

### 3. The Organ Pipes — PARTLY: rock shader on the columns; not judged at the bar
- lavaFx.js `[b5-caldera]`: the rider columns' body colour gets a shader in the column's own frame (moves with it, adds no
  geometry): a tone per facet, grain, vesicles, streaks, irregular cross-joint grooves, chipped darker arrises; bands, steps
  and cap keep their colours. In the sheets (`lava:organL:*`, socket-collar.*) the columns now read as banded rock, not flat
  grey; at thumbnail size the grain reads as speckle. The step plates are unchanged (bright, yellow handles). I did not get a
  dedicated LOW/HIGH climb sheet for the step reading.

### 4. The backdrop — FIXED in form (vent, smoke, strata); rim relief subtle
- Vent cone: 64 × 22 (was 32 × 14), 22 wandering erosion ribs / gullies, strata ledges, rock noise, flat facets.
- Smoke: the opaque white icosahedra replaced by layered translucent billboards (one sprite material, a noisy puff drawn once),
  warm at the throat, steam-white in the column, ash-grey downwind; the rim fumaroles the same. `card-day.jpg`: faceted,
  banded cone with a translucent wisp, no white balls.
- Crater wall strata given relief (hard bands jut ~1 m, soft ones recede, edges wander); at eye level the effect is modest.

### 5. Dusk — PARTLY
- Sunset hemisphere: sky term less violet (#a498d4 → #aaa6c2), ground term warmer and stronger. Measured on all 509 dusk-HIGH
  views (lower two thirds, dark violet pixels): 24.3 % → 20.7 %, mean luma 48.4 → 49.9. Violet shade remains visible
  (`sweep-dusk-high-*.jpg`); not "no purple murk" yet. Lamp glows on the causeway are not blown; the perimeter clerestory panes
  are (item 2 residual).
- Ink loudest: the review's K3 camera was lost with the old scratchpad. My lava-heavy camera (island → Slump, from
  [-12.6, 3.1, -2.0] to [-22, 0.4, -7]) gives `bg_as_loud_share` day tangerine LOW 0.0 / HIGH 13.9 %, aqua-cherry LOW 3.7 /
  HIGH 15.3 %; dusk tangerine 2.1 / 15.8 %, aqua-cherry 7.8 / 15.6 % — `of_which_redlava` equals the whole share in every
  case (only the lava's seams reach the ink's chroma; the ink ring is small at HIGH: 2.6 % of pixels). This pass changed neither
  the lava nor the ink; the number is camera-bound and NOT comparable with Halyard's 7.4 %. Unproven, listed.

### 6. Ink shows wherever a kid can stand — FIXED
- probe-cover2 at 4f1cd971: `floorFight 0`, `wallFight 0`, `floorCov 7.6`, live covered wall `wallCov 136.8` (round 9b: 132.2 with 0.2 fight). Per tag (covered / wall m²):
  surge-office 45 / 165 (27 %), gauge-machine-house 11.3 / 30.8 before the window came out (now under a third), ferry-castings
  10.6 / 110.8, firebrick-store 9.9 / 39.1, ladle-stand 9 / 45.2, cairn 5.3 / 30.7 (was 16.5), cupola-house 4.9 / 107.9,
  gauge-pier 4.4 / 49.9, pattern-bay 4 / 16.2, winch-house 3.7 / 26.9, pattern-shop 3.3 / 33.6, tide-board 2.6 / 13.2,
  lamp-plinth 2.3 / 18.7, race-bollard 2 / 5.9 (its footing narrowed after; the probe counts torus bounding boxes), the rest
  < 2. All trims under a third of their face. paint:false unchanged (the nine granted tags, ten blocks).

### 7. Engine minors — NOT DONE (ruled out of this pass's reach, with reasons)
- F8c / F10: not touched; lava.js at 4f1cd971 is in the chain (result below if it finished). The causes are bot-escape timing
  (F8c, 1 in 76) and a 27 s fight from the pads (F10); a robust fix needs engine work I did not reach.
- Rule 47 part e (Tide Boards #842 / #1668, gauge machine house #711): by the map standard an unreachable or deadly top is
  non-inkable and slides a kid off — that means paint:false on those blocks' faces, a paint-flag change outside the granted
  nine, which the hard limits forbid without the lead's ruling. **Asked for a ruling**, not applied.
- Bazookarp 9.25 s stuck bot, tower stuck 1.5–2.4 %, boss camp 1/30, squid overshoot, push-off: not started.

### 8. Bake and cards — DONE / ruled
- Bake: the AO bake (`build/bake-ao.cjs`) ray-traces the colliders with the game's physics; this pass changed no collider and no
  face (`layoutHash` 173e599d unchanged, check-maps and the play-data hash identical), so a re-bake reproduces the shipped
  atlases; stage-audit reads "baked for this build, not stale" in all five modes (above). Not re-run.
- Cards re-rendered at 4f1cd971 (`stageart.cjs`, SS 2 → 1920 × 1080 and 480 px webp): day mean **114.5** / top third **163.2**
  (Halyard by the same measure 118.0 / 174.0: −3 % / −6 %), dusk **80.7** / 118.4 (the lead's 91: −11 %; Halyard by my
  measure 86.7: −7 %). Within 15 %. `out/accept-polish/card-day.jpg`, `card-dusk.jpg`.

## Shared files touched
- `src/fx/lavaFx.js`: one block after the `basalt` material in `_riders()`, tagged `[b5-caldera]` (onBeforeCompile).
- Stage-owned only otherwise: `src/world/stages/caldera/layout.js` (TAG_LOOK, sunset hemi), `arch.js`, `props.js`,
  `backdrop.js`; `assets/stages/caldera-*.webp`. No net code, no records, no Math.random / Date (backdrop uses `rnd`).

## Commits
9ea64c75, a7a4e4a5, 4f1cd971 (code); the cards commit after it; scratch: 1586392a and the dusk-low views (cameras),
33a543b2 (sweep pictures), this report.

## Tests (at 4f1cd971, this machine, one at a time)
- caldera-art.js **8/8**; probe-cover2 `floorFight 0, wallFight 0` (its tag lines FAIL by design: they list coverage);
  probe-props2 **3/3** totals all zero (run at a7a4e4a5; 4f1cd971 changed only block surfaces, no prop).
- stage-audit turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1 ("lightmap applied (baked for this build, not stale)").
- Sweeps: four sets × 509 views from the committed cameras, `CONSOLE 0 unique warning/error line(s)`.
- **Not completed within the budget** (queued in the same chain after the probes, still running when I stopped): lava.js,
  lava-karp.js, lava-bots.js, stage-mods (MAP=testbox), world-build, lava-audit in five parts (rules 14/21/22/25/38/42/45/46; 44;
  47 a,c,d,e; 47 b low/high; 47 b r30/r60/r90/f50). Their logs land in the scratchpad as `t3-*.log`; nothing in this pass
  touches their inputs except lavaFx.js's column material (a shader on the look mesh), but they are unproven at this head.
