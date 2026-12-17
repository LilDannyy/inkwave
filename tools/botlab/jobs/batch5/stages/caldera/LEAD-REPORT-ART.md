# Highmark Foundry, acceptance review 1 answered: builder report (Opus, 2026-12-18, one session)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started at the review's
commit 6114b3d8 (code = 80df3a5f). **Code head: 6fe0abef.** Everything ran on this machine under the SLOTS=3 lock, one Electron
of mine at a time. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder3/` (logs `t-*.log`, the queue
`q2.out`, sweeps `sweep-<set>/`). Pictures: `out/accept1-fix/` (JPEG < 300 KB). The previous builder's report is in git history
(80df3a5f); nothing below rests on it. **Verdict I would give myself: not done** — three majors and part of a blocker are open
(see "Unfinished").

## Commits
- 80a80021 boss dressing, horizon moved onto the rim, coverdress.js, backdrop (scree fans, rim step eased, apron strata).
- 900b07da dusk glare / glows, office z-fights + decal 11, Organ L shader, seam chroma, caldera-art per mode.
- 6fe0abef coverdress inside the 8.5 cm envelope and off abutting faces.
- (scratch) this report and `out/accept1-fix/`.

## Hard limits at 6fe0abef (all from `q2.out`)
- `check-maps`: caldera 1805 ok, caldera.bazookarp 1867 ok, caldera.boss 1674 ok. No block, collider or paint flag changed
  (layout.js: only TAG_LOOK pattern / colour for drum-stack, cable-drum, slump-hornito, slag-pot, and the sunset theme;
  murals.js: decal 11's place).
- stage-audit: turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1, every one "lightmap applied (baked for this build, not
  stale)"; spawn → mid [5.95, 6.27]; tower 100 s to the goal. No level face changed, so no re-bake.
- climb-audit 1/1, cover-map 1/1, spawn-mid 1/1, tower-check `{"len":[100,100],"holes":0,"issues":0,...}`.
- probe-props2 (review-tools) **3/3 in all five modes, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`**.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 133.1 (was 7.6 / 136.8).
- caldera-art.js **8/8 in all five modes** (MODE=turf, zones, tower, bazookarp, boss).
- stage-mods (MAP=testbox) 36/36, world-build (MAP=halyard) 5/5, lava-karp 10/10.
- lava.js **60/60, 60/60, 60/60** (each started at a 1-min load under 6: 2.6, 5.2, 4.7).
- **lava-bots 5/7** (one run): the edges scenario had 1 escape death in 120 bot-trials (Riptide, twins, at 65.6 s, at
  [-16.38, 0.94, 3.05], "fight" → "escape"), so the 0-escape-death gate failed. Not re-run, not traced. coverdress adds no
  collider and no nav change (probe-props2 body 0, caldera-art colliders 0), but this is open until a clean re-run.
- **lava-audit was NOT run at this head** (queued after the ink shoot; the session ended first). Its last result is the
  review's at 80df3a5f; no block, collider, nav or lava data changed since.
- Sweeps: all four sets × 509 views at 6fe0abef from the committed `review-tools/views-<set>.json`, CONSOLE 0 in each.

## The review's issues

### Blocker 1 — Boss Battle draws dressing with no collider: FIXED
- props.js: every placement on a `noBoss` block is `notIn: 'boss'` (tide board, capstan, chain bollard on the Moorings, both
  mooring bollards, stone crate, ingot bars on the island, the island's ladle stand, slag pot; the ladle car went with the
  re-cast below). `caldera_piece_skins` and `caldera_pour_floor_dressing` get a Boss Battle copy (`onlyIn: 'boss', boss: true`)
  that skips noBoss blocks and the gauge piers' lamps; the new `caldera_coverdress` does the same.
- caldera-art.js's ghost / lava checks now use the placements of the mode the level was built in.
- Proof: probe-props2 MODE=boss 3/3, totals all 0 (was 2/14, 36,794 ghosts); same in turf / zones / tower / bazookarp;
  caldera-art 8/8 in all five modes. I did not re-shoot the reviewer's four boss pictures (its cameras are in its scratch only).

### Blocker 2 — floating horizon sheds, stacks, tank: FIXED
- A probe of what lies under them (`hz-probe.js`): SE shed 0 stood over the Spillway Bridge's deck, sheds 1–3 and the tank over
  the Spillway arm's lava (no ground), the NW sheds over the Slump's cliff walls. Nothing there may carry them, so
  `caldera_horizon_dressing` is now empty and the works stand on the rim crest behind each hall (backdrop.js §5): a brick
  undercroft 22 m deep with buttresses and a stone coping, three brick sawtooth sheds (plinth, cornice, pilasters, windows,
  sills, toothed roofs), three banded brick stacks, the tank on a trestle over a brick pad, the radio mast as a lattice. It
  replaces the plain grey foundation box the review saw past the rim.
- Proof: sweep day-low / dusk-high `terrace-parapet.1.0` and `lower-surge-steps.0.3` show no sheds and no sky under anything
  (`out/accept1-fix/f1-office-sheds-pourfloor.jpg`); my backdrop cameras incl. the review's island view SE (`bk-mid-SE`) and the
  card camera (`f1-backdrop-cams-day.jpg`).

### Blocker 3 — eye-level boxes: PARTLY (better, not passed)
- New `src/world/stages/caldera/coverdress.js` (`caldera_coverdress`) dresses EVERY block of each tag, both halves, in the
  block's frame: gallery-lamp (feeder pillar: plinth, cap lip, beaded arrises, door with hinges / hasp / padlock / "NO 4",
  louvres, a lamp column to a lantern 2.35 m over the gallery), ladle-stand + ladle-cradle (flanged riveted angles, bands,
  trunnion saddles with brass pins, spout guard, chain, SWL plate), cable-drum (timber reel: flanges, cable turns, stencil),
  drum-stack (oil drums: chimes, hoops, bungs, stencils), slag-pot (rim with slag runs, stiffeners, trunnions, lugs), vent-hood
  (louvres, angles, flanged duct stub, plate), drain-grates (frame flanges, grille, stub), chain / mooring / race bollards
  (rounded arrises, skirt, flared cap, rope or chain, cast "HMF 1931"), mould-stack (flask tiers, sand partings, handles,
  pins, clamps), slump-hornito (rock look, spatter lumps, glowing crack, sulphur), lamp-post-rack (angles, standards laid along
  it), sand-bin (straps, stencil, shovel). The old per-object placements of those tags were removed (several hid their parts
  inside the box). Relief stays within 8.5 cm, is skipped on faces that abut another block, and bands sit between probe-cover2's
  sample rows (per-tag cover ≤ 27 %).
- Proof: `out/accept1-fix/f1-objects-recast-day-low.jpg` (sweep day-low at 6fe0abef, the review's named views). By my own
  eye: the cable drum, drum stack, mould stack, drain grates, gallery pillar and the ladle stands now read as what they are; **the
  lamp-post rack (also the "green box" in crest-stair.0.0 / sand-bin.0.0), the bollards, the slag pot and the hornito still
  read mostly as boxes**. Not done.

### Major — dusk glows blown to white: PARTLY
- The blobs were not lamps (decor lamp lights forced off: identical frames). They are the low sun's specular glare on iron
  plates and copings, spread by bloom, plus window glows. Changes: sunset `sunIntensity` 5.4 → 4.1, `hemiIntensity` 1.2 → 1.42,
  bloom [0.65, 0.45, 1.2] → [0.42, 0.35, 1.9]; window / lamp glows warmer and ×0.6; the office's glazing and door no longer
  z-fight; lavaFx embers / steam fade within 4 m of the camera and are capped at 48 px ([b5-caldera]).
- Proof (sweep dusk-low at 6fe0abef, share of frame at luma ≥ 225): views over 0.5 % **43 → 10**; pour-floor.0.4 5.8 → 3.64 %,
  gauge-post.0.1 5.1 → 3.07, lakefront.0.0 4.2 → 1.56, surge-office.0.4 18.4 → under 0.5, outcrop.1.2 / cairn.0.1 under 0.5.
  **pour-floor.0.4 and gauge-post.0.1 still have a white sun glint (≥ 245: 1.7 %, 1.6 %)** — not fixed. The cards were not
  re-rendered after the sun change (dusk brightness unmeasured).

### Major — Organ L does not read as columnar basalt: FIXED by my eye
- lavaFx's [b5-caldera] rock shader: a wide column (r > 1.8, the lookout) is split into four columns per facet, each with its
  own tone and a sparse staggered joint rhythm, dark vertical grooves between them and a lighter uneven cap course; the stacked
  rings and two of three iron bands removed from the lookout; the crown pipes take the rock shader (grain, cross-joints).
- Proof: `out/accept1-fix/f1-organs-day-dusk-high.jpg` (the review's organ cameras, day / dusk HIGH). Dusk HIGH faces in shade
  are still violet (the minor).

### Major — backdrop primitives: PARTLY
- Done: scree pyramids replaced by displaced, vertex-coloured talus fans seated on the wall's foot with fallen blocks; the plain
  grey horizon block replaced by the rim works (blocker 2); the apron's slopes beside the notches in height strata with relief;
  the rim's radius step behind the halls eased over 8°; the ocean entry's steam balls removed.
- **Not done: the "hopper".** A raycast from the card camera puts it on the level's own cliff wall `caldera-wall #1780`
  (x 33.5, y 6.1–7.5, z 2.7, Bravo's turn of Alpha's), not the backdrop: a pale wedge under a dark top on a frozen level face.
  `f1-card-crop-day.jpg` still shows it. Fixing it needs a look at that wall's segments (a drawn fill or its texture) — not
  started. The cards were not re-rendered.

### Major — decal 11: PARTLY
- The blocks on the glazing and the door were z-fights (glass and door leaf in their sash's / surround's faces): fixed (sweep
  surge-office.0.2 / 0.4 day and dusk: clean glass and door). The stencil panel moved to [1.5, 4.0, 3.6, 1.6] (4 × 1.6 m under
  the eaves) — **but the sweep's surge-office views frame the wall below it, so it is still not seen there.** Not proven.

### Major — ink-loudest gate: FIXED
- lavaFx [b5-caldera]: the seams' weaker channels are lifted toward the strongest (same brightest channel, so the lit share
  is unchanged): an orange heat instead of saturated scarlet.
- Proof: ink-shoot.sh from the committed ink-cams.json at 900b07da's lava (theme differs only at dusk): background as
  chromatic as the ink, day: K5a 0.09 / 0.04 % (tc LOW / HIGH), 0.10 / 0.05 % (ac); K5b 0 everywhere; K5c 0.01 / 0.0 % (tc),
  0.04 / 0.01 % (ac; was 5.5 / 9.9). Dusk: every frame ≤ 0.08 %. `f1-ink-k5c-ac-high-day.jpg`. (The final head's ink run is in
  the queue: `ink2/metric-*.txt`.)

### Major — GPU at HIGH by day 1.24–1.37× Halyard: NOT DONE
- No profiling and no method-C run this session. (The changes add vertex-coloured backdrop geometry and coverdress parts; the
  ember sprites are now capped at 48 px.)

### Major — lava.js F8b: NOT REPRODUCED, NOT FIXED
- lava.js 60/60 three times in a row at 6fe0abef; F8b passed each time. I did not trace case A.

### Major — the report claims: this report quotes only the queue's result lines and the pictures named.

### Minors
- Rule 47 part e (Tide Boards / gauge machine house): awaits the lead's ruling, unchanged; boss camp 1/30 and the overshoot
  probe: not started.
- Cover over a third on cairn / race bollard: per-tag cover now race-bollard 1.6 / 5.9 m² (27 %); the cairn not changed.
- Dusk violet: not addressed beyond the theme's sky fill (+18 %).

## Shared files touched
- `src/fx/lavaFx.js` (three `[b5-caldera]` blocks: particle fade / cap, seam chroma, organ shader + pipe colour, lookout rings).
- `tools/botlab/tests/caldera-art.js` (mode-aware ghost checks).
- Stage-owned: `src/world/stages/caldera/{coverdress.js (new), props.js, arch.js, backdrop.js, layout.js, murals.js}`.

## Unfinished (in order of weight)
1. Blocker 3: lamp-post rack, bollards, slag pot and hornito still read as boxes in the sweep.
2. Dusk: sun glints on the Pour Floor and the Gauge Post still white at their core; cards not re-rendered.
3. Backdrop "hopper": on the level's cliff wall #1780, not fixed.
4. Decal 11 not visible in the sweep's office views (moved above them).
5. GPU method C at HIGH not measured or improved.
6. lava.js F8b not traced (3/3 clean here).
7. lava-bots 5/7 (one escape death in edges) — re-run and trace; lava-audit not run at the head.
8. Minors as listed.
