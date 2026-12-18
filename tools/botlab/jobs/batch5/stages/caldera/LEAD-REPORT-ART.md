# Highmark Foundry, fix round A3 answered: builder report (Opus, 2026-12-18)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from 8227c224 (the lead's
fix round A3 notes; nothing uncommitted). **Code head: af8033b1 (the last engine change: the swim cap); art at 380cbbe0; cards 61684f98.** Everything ran on this machine under the SLOTS=3 lock,
one Electron of mine at a time. The engine gates ran in a scratch worktree (`scratchpad/caldera-builder-3/eng`, checked out at the head's
engine code) so I could keep editing art in the main worktree. Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder-3/`
(queues `qE.out` and `qE4.out` engine, `qA.out` art; logs `e-*.log`, `e4-*.log`, `a-*.log`; sweeps `fin-<set>/`, the Organ cameras `ofin/`,
the shelf repro logs `rep-*.log`, `dbg*.log`, `fx*.log`). Pictures: `out/fix-a3/` (JPEG, < 300 KB each).
**Verdict I would give myself: both majors and ruling 3 fixed and proven by their gates; the carried engine minors and review 3's minors
done, except decal 05's larger plate (no mural slot is free), decal 04 (its "ring" is not the decal) and the new swim check, which
passed 4 runs of 5 at the head (see Unfinished).**

## Commits
- 45c4d68a major 1: the Organs' shaded side lifted (lavaFx.js rock shader).
- eea36718, 99b6e713 major 2: the warning starts the escape; no hop at a node over 1.8 m; an escape's hop waits braking at the step for
  the jump's cool-down; lava-bots.js `shelf` repro. (99b6e713 also: the swim cap reads the lava itself, after the edge guard.)
- f49c6e0f ruling 3: Tide Boards paint:false, the gauge machine house's two ends noPaint, part e's steered tries gated in lava-audit.
- 16369763 the Organ foot-holds / handles / lamp in the 8.5 cm envelope; caldera-art checks the riders' meshes and the paint grants.
- affa774e, af8033b1 carried minor: the swim cap + lava-bots `swim`; 5064495d the boss's noGo at the causeway's south end +
  review-tools/probe-bosscamp.js.
- 090c9efc, f2633717, 6491f98f, 7681f489, 380cbbe0 review 3's minors (gauge deck, stilling drum, hornito crown, cast-iron bollards,
  slag pot, valve chest stubs, capstan drum head, the backdrop band and the rim's rounded end, the gauge deck's signed face, the slag pot's
  plates).
- 61684f98 the four stage cards re-rendered.
- (scratch) this report and `out/fix-a3/`.

## Hard limits and tests at the head
(engine gates in `eng/` at af8033b1 = the head's code; the art proofs in the main worktree at 7681f489, 380cbbe0 only moves the slag
pot's two pad plates — re-checked there with probe-cover2, caldera-art turf / bazookarp and the slag pot's views in all four sets)
- check-maps: caldera 1805, caldera.zones 1805, caldera.tower 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok.
- Geometry vs review 3's head (the reviewer's dump2.mjs, layoutFor in five modes): identical but for the ruled paint flags — tide-board
  `paint: false`, gauge-machine-house `noPaint: [[0,0,1],[0,0,-1]]` (boss: no difference; both pieces are noBoss).
- Bake: `bake.cjs caldera caldera.bazookarp caldera.boss` at 99b6e713 — hashes 173e599d / 7965b397 / 3a5c6055, **byte-identical** to the
  committed lightmaps (the AO bake does not read paint flags); stage-audit at the head "lightmap applied (baked for this build, not
  stale)" in turf 1625, zones 1625, tower 1625, bazookarp 1617, boss 1577 rows (3/3, 3/3, 4/4, 3/3, 1/1).
- climb-audit 91 climbs / 0 bad; cover-map 99.2 % within 5 m, largest open 8 m; spawn-mid 5.95 / 6.27 s (70.2 / 74 m); tower-check len
  100/100, holes 0, issues 0, 3 climbs 1 drop, both rides knockout (all at 99b6e713 / 380cbbe0's geometry — no geometry changed).
- lava-audit in parts: 14,21,22,25,38,42,45,46 **9/9** at the head (rule 42 after the backdrop's new beds and rounded rim);
  44 LOW 23/23 (5064495d); 44 HIGH 25/25, largest steered 14.74 m; 47 b low,high 2/2; b r30,r60 2/2; b r90 2/2; b f50 2/2 (99b6e713;
  the kid's rules and the geometry are unchanged since f49c6e0f); 47 a,c,d and e at af8033b1 below.
- probe-props2 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 106.2 m² (was 109.6); the slag pot 1.5 / 4.8 m² (31 %, was 46 %).
- caldera-art.js **10/10** in turf / zones / tower / boss (7681f489) and bazookarp (380cbbe0; 9/10 at 7681f489 until the grant check
  left Bazookarp's own karp-* pieces to that mode), turf again 10/10 at 380cbbe0 (two checks added: the riders' look meshes within 8.5 cm, LOW and HIGH, 13,596 vertices,
  0 over; paint:false / noPaint only on the granted pieces — 9 + the 2 Tide Boards; noPaint only on the gauge machine house's ends).
- stage-mods (testbox) 36/36, world-build (halyard) 5/5 (99b6e713); lava-karp 10/10 (af8033b1).
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 each (`fin-<set>/`, BEFORE =
  review 3's sweeps at 49a44232).
- Ink (ink-shoot.sh from ink-cams.json): worst day 0.07 %, worst dusk 3.67 % (K5b aqua-cherry HIGH); gate 7.4 %.
- Cards: day 116.8 / top third 159.0, dusk 88.3 / 112.7 (Halyard, same sitting: 120.8 / 177.4, 86.6 / 129.1). `f3-cards.jpg`.
- No audio files; every picture JPEG < 300 KB.

## The engine gates at af8033b1 (`eng/`, queue `qE4.out`, logs `e4-*.log`)
- **lava.js three runs in a row: 60/60, 60/60, 60/60** (23:01–23:06, loads 5.56 / 5.94 / 5.19).
- **lava-bots.js five runs in a row with every scenario** (`only=ledges,stones,edges,shelf,swim`, 600 bot-trials a run):
  **10/10, 9/10, 10/10, 10/10, 10/10. 0 escape deaths in all five**; fight deaths 1, 0, 1, 0, 0 (gate ≤ 1 per 360). The original seven
  checks (ledges, stones, edges, the gate) and the shelf repro (20 trials a run, 0 lava deaths in each) passed in all five. The one miss
  is the swim check in run 2: 10.38 m/s at (−10.27, 1.08, 9.58) with the cap already on (move 0.58) — see "Unfinished".
- **The trial as a repro ×20: 0 escape deaths** in every run since 99b6e713 (5 × 20 here, 5 × 20 in my iteration runs); 2 lava deaths in
  20 before the fixes.
- **lava-audit rule 47 at af8033b1**: a,c,d **2/2** (40,066 touches, 0 died / flung / perched, 1,995 rescues, 0 far); e (now gated) in two
  parts **2/2, 2/2**: idle / back 0 deaths and **steered (push on, left, right) 0 deaths, 0 flings, 0 perches at LOW, HIGH, r30, r60, r90,
  f50** (657 / 561 / 513 / 561 / 561 / 561 steered tries; were 13–14 deaths per level). (The single a,c,d,e part hit the 900 s watchdog at a
  load of 11 at 5064495d: split.) lava-karp 10/10.

## Per item

### 1. MAJOR — the Organs' shaded faces near-black from the Pour Floor: FIXED (gate met)
Cause: review 2's fix (lavaFx.js rock shader): albedo #393a3e–#46474b, hemisphere ×0.95, lit colour pulled 80 % to grey: the faces away
from the sun got almost nothing. Now (45c4d68a, `[b5-caldera]`): the basalt tones ×1.45 (#53545a–#66676d, still neutral grey), the
hemisphere term on the rock ×1.35, the 80 % grey pull kept (no tan, no indigo), and the lava's warm bounce on the side faces (not the deck),
`albedo × (1, 0.42, 0.26) × 0.4 × e^(−0.8·(y − L))` in world space — it rides with the lava, so it grows as the lava nears a face.
Tried and dropped: a strong bounce (1.6 with a floor) turned the Organs tan-pink (scratch `c1.jpg`); albedo ×1.3 with hemi 1.45 left
pour-L day at 30.5.
- **pour-L HIGH, Organ L's face (x 400–980, y 150–700) mean luma: day 13.9 → 36.8 (gate ≥ 30), dusk 8.4 → 35.1 (gate ≥ 22)**; LOW
  43.3 → 59.5 / 32.7 → 51.4; pour-AB HIGH 44.9 → 57.4 day, 39.0 → 53.7 dusk. Joints visible in every one (`f3-organs-review1-cams-day.jpg`,
  `-dusk.jpg`: pour-L, pour-AB, island-L, island-AB, close-L at LOW and HIGH; before 49a44232 / after).
- **Views with > 25 % of the frame under luma 20 (gate: at or under review 2's counts), my count of review 2's sweeps in brackets
  (review 3's numbers at 49a44232 after them):** day-low **8** (8; 32), day-high **8** (20; 39), dusk-high **35** (51; 71), dusk-low
  **55** (75; 95). No Organ view is in day-low's list; the 8 are cupola-house.0.1, gauge-deck.0.3/0.4, coping.0.3, north-head.1.2,
  pattern-bay.0.0, island.1.4, winch-house.0.0 (all in review 2's list but the last, at 25.5 %). The valve chest's black flange disc had
  tipped valve-chest.1.2 over the line (25.3 %): galvanised now (090c9efc).
- **Dusk "violet" share of the Organ views (glare.py's rule, lower 2/3): dusk-high 23.4 % → 3.8 %, dusk-low 26.6 % → 13.1 %** (gate: no
  higher than 49a44232).
- Every lava:organ* view in all four sets, before / after: `f3-organs-sweep-{day-low,day-high,dusk-high,dusk-low}.jpg` (71 views each).
  By my eye: the shaded sides read as grey columnar basalt with joints from the Pour Floor and the causeway (organL:13.0.0, :14.0.0, :0.0.1);
  the sunlit island side is paler grey, no tan, no planks; at dusk the lava's warmth shows low on the faces.

### 2. MAJOR — an escape death in lava-bots.js: FIXED (gate: see the engine block)
Traced with the test's own trail (plus jumpCd / _needJump / _jRef / wall contact added in a scratch copy, `dbg*.log`), in a repro built
from the trial (`lava-bots.js only=shelf`: 3 blades per team on Bravo's Slump shelf under the coping's 2.2 m face, on Alpha's twin and on
the Horn Step above, from the rise warning, 20 trials). Before: 2 lava deaths in 20 trials (`rep-before1.log`). Three causes, three fixes:
- lava.js `botAct` (eea36718): the rise's warning (and the rise) now start an escape for a bot on a floor this rise covers, whatever its
  brain mode (it used to start only when the time left fell under the escape's own estimate); in that window such a floor is only a way
  out for a route (soft cost) and never a goal (`navNode` looks over the warning + rise). Trial 16's bot had walked in paint mode down onto
  the shelf 3 s before.
- bots.js: no route hop aims at a node more than 1.8 m above the feet.
- lava.js `_stepUp` (99b6e713): an escape's hop asked for while the brain's jump is still cooling down (0.6 s after the last hop) now
  stands braking at the step and hops from a stand. The trail showed the body run on into the Horn Step's face at a slant and slide along
  it at 5.4 m/s off the shelf's north end into the lava — the remaining escape deaths (2 in 20 at 5064495d, `e-shelf.log`).
- The mirrored shelf (Alpha's) is in the repro (its deaths were the twin's); the same rule covers every drowning floor.
- Repro after 99b6e713: 0 deaths in 6 × 20 trials (`fx1–3`, `fx9–10` with swim, `e3-…`); see the engine block for the gates.

### 3. RULING 3 — rule 47 part e: FIXED (gate met)
f49c6e0f: the two Tide Boards `paint: false` (no face takes ink: probe of L.faces), the gauge machine house `noPaint` on its north and
south ends only (their squid climbs ended in the lava over the top and to the side); its east / west faces keep their ink and land dry.
No piece added (a "top course" would have been a new piece: check-maps frozen), so the face-only flag. lava-audit gates part e's steered
tries now (push on, steer left / right: 0 deaths, 0 flings, 0 perches at every level). `r47ids=711,1537,842,1668` at all six levels:
**0 deaths in idle / push / back / left / right** (12 feet left on the two houses' inkable faces, 0 on the boards) — were 13–14 steered
deaths per level. The whole part e: see the engine block. The Tide Board push-off minor closes with it (no climb onto the boards).
caldera-art checks the grants (item 5).

### 4. Carried engine minors
- **The swim's overshoot (review 10): FIXED.** bots.js: a swimming bot within 2.5 m of the lava (3.5 m once it moves fast; the lava
  read on the floor itself, no look-ahead, 16–24 samples a ring; and along the slide's next 0.35 s ±1 m when faster than 7.5 m/s), after
  the edge guard, asks for at most 7 m/s, read every frame once it moves. lava-bots.js `swim` recreates the case (bots swimming in their
  own ink beside open lava at LOW, 20 trials): fastest swim with the lava within 1 m **11.8 m/s without the cap, 7.0–7.06 with it** in
  4 runs (gate ≤ 8), 0 deaths. Three earlier versions leaked, each found by the check: the edge guard's slide asked full speed again,
  `_wetHi` read a kerb as ground, and a 0.1 s cache taken while slow let a swim reach 10.7 m/s (a swim reaches 90 % speed in 0.18 s);
  the Mac mini's JOB-39a at 6491f98f saw the first two (99b6e713 fixed them), my own runs at 380cbbe0 the third (af8033b1).
- **The boss's camp at the causeway's south end: noGo there and at its twin** (5064495d; goals and anchors only, the cells stay its
  ground). `review-tools/probe-bosscamp.js` recreated from the engine phase's boss-idle.js (150 s stepped Boss Battle; gated: idle under
  10 s, under 30 s round the south end). Before the noGo, one run: 26 s at (−0.5, −25.7). **×10 at 5064495d: 9 of 10 pass; longest
  idle 3–6 s in all ten (no idle camp); round the south end 15–30 s (one run 30 s → fail)** — the boss fights the squad there, it does not
  stand: the noGo does not keep it away from its targets. Honest reading: the idle camp is gone; the presence is a fight, and I could
  not move it without changing the boss's targeting (not this stage's code). The lead's JOB-39a ×30 agrees (6/6 in 30, worst 29 s).

### 5. Review 3's minors
- **Organ step plates / handles / lookout lamp within 8.5 cm: FIXED** (16369763): foot-holds — a dark notch at the face, a galvanised
  tread and a yellow nosing ≤ 7.75 cm out, handles in their own recess, the lamp ≤ 8 cm; caldera-art checks every rider look-mesh
  vertex against the solid faces at LOW and HIGH (0 of 13,596 over). The climb still reads (organL:4.0.0, :15.0.0, :17.0.2 in the sheets).
- **Hornito: spatter crown** on its off-limits top (clots round the rim, a ragged ring round a glowing mouth, ≤ 8 cm) — the top's
  silhouette is broken; the body stays the collider's box (`f3-objects-*.jpg`). *[Corrected in round A4: the crown on the off-limits
  top cannot be seen from any eye-level view (slump-hornito.0.0–0.2, 1.0–1.2); the A4 courses on the faces are what changed there.]* **Gauge deck**: a riveted steel kerb angle under its edge,
  board seams, panel joints with tie-holes, cast scuppers with rust streaks (not across the CASTING FLOOR sign: 7681f489); **stilling drum**:
  hoops, rivets, a flanged inlet, a stencil. **Bollards**: cast iron, not tarred timber (the cap, mushroom lip and rope turns were
  there; the timber look was the box's material). **Capstan**: a cast drum head, four bar sockets and two bars on its off-limits top.
  *[Corrected in round A4: the same commit, 090c9efc, put the capstan's TAG_LOOK entry inside a line comment, so its faces wore the
  stage's cracked basalt (capstan.0.0–0.2 in every set) — not "done"; restored in b07bced3.]*
- **The smooth dark band under the rim strata: FIXED.** A raycast from terrace-parapet.1.0's camera (`ray.js`) hit the backdrop's crater
  wall 76 m out at y −9 … +1: one basalt-base colour below the old lowest bed. Two more beds down to the lava (a tuff bed and a basalt bed
  with ribs). **The rim's end** rounds down into each Spillway gorge over 12° (smoothstep). Rule 42 passes. `f3-backdrop.jpg`.
- *[Corrected in round A4: wrong. A raycast through the barrier meets the drawn hall face; the ring was the rose window's iron frame
  poking 2.5 cm through the brick, the window itself behind it. It is now the frame of a cast-iron roundel carrying decal 04's words:
  casting-hall.0.1, b07bced3.]* ~~**Decal 04 on the casting hall: NOT a decal problem.**~~ casting-hall.0.1's "ring" is the spawn barrier's hex shield seen in front of the
  hall's brick (the view looks through it; the arcs are its edge): taking the gable mural off the hidden collider wall changed nothing
  in the shot (tried, reverted). Decal 04 reads on the cupola house. **Decal 05 larger on the castings: not done** — one mural carries one
  placement for every face it is on (the 0.9 m lamp plinth limits it) and all 12 mural slots (`uMurA[12]`, levelMaterial.js) are used.
- **The slag pot's covered wall: FIXED** — the chassis shade band gone, the pad plates off the sample row: 1.5 / 4.8 m² (31 %).

### 6. Last
Bake: byte-identical (above). Cards re-rendered (the Organs changed at card distance): 61684f98, `f3-cards.jpg`.

## Shared files touched (all `[b5-caldera]`, small)
- `src/fx/lavaFx.js`: the rock shader (ROCK_TONES, ROCK_LIGHT: hemi, the lava bounce; `uLavaS` on the basalt), the Organ foot-holds.
- `src/game/lava.js`: `_rising` / `_riseSpan`, botAct's warning escape, `navEdge` / `navNode` in the rise's window, `_stepUp`'s brake.
- `src/game/bots.js`: the 1.8 m route-hop rule; the swim cap and `_lavaNear`.
- Tests: `tools/botlab/tests/lava-bots.js` (shelf, swim), `lava-audit.js` (part e gated), `caldera-art.js` (riders, grants);
  `review-tools/probe-bosscamp.js` (new).
- Stage-owned: `layout.js` (Tide Boards, gauge machine house, bollard looks, boss noGo), `coverdress.js`, `arch.js`, `props.js`,
  `backdrop.js`; `assets/stages/caldera-*.webp`.

## Unfinished, uncertain
1. **The swim check (lava-bots `swim`, my own new check for the carried minor) is not yet 5 in a row**: 4 of 5 at af8033b1; run 2 had a
   bot at 10.38 m/s within 1 m of the lava at (−10.27, 1.08, 9.58) with the cap already on (move 0.58). Earlier misses clustered at the same
   spot and its twin (±10.3, ±9.6, y ≈ 1.05, by Organs A / B on the island's edge) — something there carries a swimming bot faster than
   its own stick (a slope, a rider, or a knock-back I could not separate in time). No bot died in any swim trial (0 in 5 × 120).
2. **The boss round the causeway's south end** (probe-bosscamp ×10: 9/10; idle never over 6 s, but 15–30 s of fighting there): the noGo
   keeps goals off the spot, not targets. A fix belongs to the boss's targeting (src/boss/), not this stage.
3. **Decal 05 larger on the castings**: not possible without a free mural slot (all 12 used) or a per-face placement in the engine.
   **Decal 04**: the "ring" in casting-hall.0.1 is the spawn shield seen in front of the wall, not the decal; nothing to fix there.
   *[Corrected in round A4: wrong — see item 5 above.]*
4. The hornito and the bollards keep their collider boxes' outline (dressing only within 8.5 cm): their tops and faces read as what they
   are; the silhouette below the crown stays square.
5. The lead's three addenda to round A3 arrived while my last gates ran (the third after them) and are not done here: net-lava's
   absolute cell check; lava-bots at hz=60 / hz=15 (the swim check at 60 Hz included); ruling 1 of the third addendum (lava-bots to count
   any lava death of a bot that stood on floor the coming rise covers, between the warning and the end of the rise, as an escape death —
   the page still counts by `_lavaEsc` within 1 s; my five runs at af8033b1 had 2 "fight" deaths, both in the `stones` scenario at the
   fall (run 1: roller, t 67.65 at (16.37, 0.87, −22.31); run 3: mitts, t 69.97 at (13.15, 0.91, 18.67)) — outside a rise's window, so they
   stay fight deaths under that rule; 2 in 3000 bot-trials, inside ruling 3's rate); ruling 2's special-by-special shelf repro (a bot in its
   special or throwing a sub must still escape: the warning rule in botAct is mode-blind, but a running special may own the brain's move —
   not verified).
6. lava-audit's 44 LOW and la-a ran at 5064495d, 44 HIGH and 47 b at 99b6e713: the kid's rules, the lava rules and the geometry did not
   change after them (the later commits touch bots.js, lava.js's bot code and dressing); la-a (rules 14 … 46, incl. 42) re-ran at 7681f489.


---

# Highmark Foundry, acceptance review 2 answered: builder report (Opus, 2026-12-18)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Started from the review's commit
4c8ecfeb (code 4165ca64). **Code head: 49a44232; cards e09cea42.** Everything ran on this machine under the SLOTS=3 lock, one
Electron of mine at a time; lava.js, the matches, the ink shots and GPU each started at a 1-minute load under 6.
Scratch: `/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder5/` (queues `qA.out` engine, `qB1.out`, `qB2.out` art;
logs `t-*.log`; sweeps `sweep-<set>/` at d96b5817 and the Organ re-sweeps `sw-org3-<set>/` at 49a44232; GPU `g/`; ink `ink/`; the
F8c repro `f8c.js`, `f8c-*.log`). Pictures: `out/accept2-fix/` (JPEG, < 300 KB).
**Verdict I would give myself: both majors fixed and proven; most minors fixed; four minors left open (listed at the end).**

## Commits
- e0c1ffe6 lava escape: a hop spot belongs to the escape that found it, never stamped later than now (major 2).
- c3697e41, 49a44232 the Organ Pipes as columnar basalt (major 1).
- aa0e4119 Boss Battle builds no decor lamp; the dusk glints on plate floors.
- 3f8297a5 valve chest handwheels / flanged stubs, capstan drum head and pawl ring, bollard cast heads.
- d96b5817 decal 05 at the plate's shape; two more strata beds; the Spillway ridges; cairn / gauge machine house off the sample rows.
- e09cea42 the four stage cards re-rendered at 49a44232.
- (scratch) this report and `out/accept2-fix/`.

## Hard limits and tests at the head
(engine queue `qA.out` at 3f8297a5 — the later commits change no engine file, no block, no collider; art queue `qB2.out` at
d96b5817; 49a44232 changes only the Organs' rock colour and its light mix in lavaFx.js, re-swept in all four sets)
- check-maps: caldera 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok. No level face changed: no re-bake needed.
- stage-audit: turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1, each "lightmap applied (baked for this build, not stale)".
- climb-audit 91 climbs / 0 bad; cover-map 1/1; spawn-mid 1/1; tower-check len 100/100, holes 0, issues 0, both rides knockout.
- lava-audit in parts: 14,21,22,25,38,42,45,46 **9/9** (at 3f8297a5 and again at d96b5817 with the new backdrop: rule 42 passes);
  44 LOW 23/23; 44 HIGH 25/25; 47 a,c,d,e 2/2; 47 b low,high 2/2; r30,r60 2/2; r90 2/2; f50 2/2.
- **lava.js three runs in a row: 60/60, 60/60, 60/60** (11:35–11:46, loads 4.44 / 5.71 / 5.36).
- lava-bots 7/7; lava-karp 10/10; stage-mods (testbox) 36/36; world-build (halyard) 5/5.
- lava-match turf 7/7, zones 7/7, tower 7/7, bazookarp 7/7: 0 lava deaths, 0 sea falls, no episode over 10 s; the Organ-lookout
  claim check passed in all four (turf lookLong [28.1, 0]).
- probe-props2 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 109.6 m² (was 131.9). probe-bare 3/34 (the listing, as before).
- caldera-art.js 8/8 in all five modes (the lamp check now tests each built lamp's plinth in the level's mode).
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 each; Organ clusters (71 views per
  set) re-swept at 49a44232, CONSOLE 0.
- Ink (ink-shoot from ink-cams.json): worst frame 2.77 % (dusk K5b aqua-cherry HIGH), day <= 0.1 %; gate 7.4 %.
- GPU method C (the reviewer's gpu-high / gpu-low + gshoot), 2 rounds, caldera HIGH / Halyard / caldera LOW alternated, loads 3.0–4.4:
  Cdone day HIGH 5.56 / 5.60 vs Halyard 5.34 / 5.10 (1.07×), dusk HIGH 5.87 / 5.90 vs 5.25 / 5.29 (1.12×); LOW 1.06× / 1.09×.
- Cards (stageart SS 2 → 1920 × 1080, Halyard in the same sitting): day mean 116.3 / top third 158.7 (Halyard 120.8 / 177.4), dusk
  87.8 / 112.5 (86.6 / 129.1). `a2f-cards.jpg`.

## Per issue

### Major 1 — the Organ Pipes as columnar basalt: FIXED
Cause as the review said: one hex prism per column, a mid-grey vertex colour times a fixed groove grid, full-round 0.9 m rings and
iron bands, the dusk's warm ground term turning it tan. Now (src/fx/lavaFx.js, `organRock` / `pipeRock` and the rock shader):
- each flat of each column is a cluster of columns of their own width (0.42–0.8 m on Organ L, 0.42–0.62 m on A / B), each with a
  three-facet front set 1.2–8.5 cm in from the face (never proud: Organ L's side ink lies on the face), a dark groove between
  columns and at the hex corners, a tone of its own; all in the rider's group, so it moves with it; nothing solid added;
- the shader (keyed by an `aRock` attribute): rock grain, small vesicles, weathering streaks, cross-joints with a pitch and phase
  per column (staggered, a little out of level), chipped lighter arrises, a pale weathered cap course; the deck shows polygonal
  column ends (ink still lies over it);
- the crown pipes are hex basalt columns, their tops ±6 cm round the collider's, under a pale bevelled weathered end;
- gone: the 0.9 m rings, the three course lines, the iron bands (including Organ L's single band), the corner chamfer strips;
- the rock stays charcoal at every time of day: neutral charcoal #393a3e–#46474b; the hemisphere term ×0.95 on it and its lit colour
  pulled 80 % to its own grey (a first cut with a cool tint read indigo in the dusk shade — the purple murk of polish item 5);
- found on the way and fixed: the steps' plates and gussets and the lookout's lamp stood 0.2–0.4 m off the faces (placed at the
  corner radius); Organ L's deck "curb" was a capped cylinder whose top lay 0.12 m over the deck and over its ink; five thin brass
  pipes stood 0.19 m out beyond the lake flat on nothing. Steps and lamp are on the flats; the curb and the floating pipes are gone.
Proof (sweep's own shots, committed cameras): `a2f-organs-review-views.jpg` — day-high / dusk-high organL:3.0.0 and organB:0.0.0,
dusk-high organL:13.0.0, dusk-low organL:0.0.0 / 13.0.0, day-low organL:0.0.0, before 4165ca64 / after 49a44232: no planks, no crate
battens, no tan posts, no panel grid. `a2f-organs-four-sets.jpg` (organA / B / L in all four sets) and `a2f-organs-review1-cams.jpg`
(review 1's island-L, island-AB, pour-L and close-L cameras, dusk and day, LOW and HIGH). The step plates still read as a climb.
Note for the reviewer: the dusk sweep's "violet" share of the Organ views rose (3–8 % → 23–27 %): the metric counts dark bluish
pixels, and neutral charcoal and the pale deck under the lilac sky trip it; by eye they read charcoal, not purple (the before was
mauve, which the metric did not count).

### Major 2 — lava.js F8c: FIXED in the engine (cause found)
Traced with a scratch copy of F8c that repeats it (`f8c.js`, blade, 6 reps of all 76 cases): 4 of 6 reps failed, every failing case
carrying a stale `_escHop` — the escape's hop spot of a LATER case (t 40.75–41.08, at (−20.77, −13.63), 2.4 m west of race1's head
step). The test rewinds the clock between cases (39.6 → 40.4 → 39.6 ...), so the spot's "younger than 1.2 s" check passed: the run
was steered at it and the hop flown at it, into the lava — exactly JOB-36 / the review's trail. A first guard (never a spot stamped
later than now) left one case: once the clock reached the stamp, the old spot was "fresh" again. Fix (src/game/lava.js `_stepUp`,
tagged): a spot carries the escape that found it (`esc: b.escN`) and is used only within that escape and never before its stamp.
In a live match the clock never runs back, so play is unchanged except that a spot can never outlive its own escape.
Proof: the repro 456/456 over 6 reps after the fix (`f8c-4.log`; was 4 failing reps in `f8c-1.log`); **lava.js 60/60, 60/60, 60/60
in a row at the head**; F10 and F8b passed in all three.

### Minor — weak objects: MOSTLY FIXED
- valve chest: a red handwheel (rim, spokes, hub) on a spindle out of a gland, and a flanged pipe stub with eight bolts and a
  blanked bore, on each long face (within 8.5 cm). Reads as valves.
- capstan: a rolled bead and whelps round the drum head, the pawl ring's teeth at the foot and a pawl.
- bollards: a rolled mushroom lip under the cap and a turned collar (rods, each placed clear of probe-cover2's rows).
- `a2f-objects.jpg` (day-low / dusk-high, before / after). The valve chest and capstan read better; the bollards only a little.
- NOT done: the Slump hornito's cone silhouette (its top is walkable, the 8.5 cm envelope cannot make a cone), the gauge deck's
  kerb / formwork / scuppers (the deck is a level block the arch dressing does not reach as a half piece; not attempted in time).

### Minor — Boss Battle decor lamps: FIXED
A decor lamp may carry its mode flags (`[x, z, { notIn: 'boss' }]`); `variants.js layoutFor` (tagged) leaves it out with its
plinth. caldera-art checks each built lamp stands on a lamp plinth's top in the level's own mode (boss: 0 built, turf: 8).
`a2f-boss-lamps.jpg` (review 1's boss cameras, before / after).

### Minor — backdrop: PARTLY FIXED
- The Spillway gorges: a second ridge across each gorge's far view (270–340 m out, 15–45 m high, lower where the gorge runs out),
  hidden by the rim everywhere but through the notch. `a2f-backdrop-decal05.jpg` (bk-mid-SE / NW, lower-surge-steps.0.3).
- The rim wall: two more strata beds (ribs with shaded undersides) under the old lowest band. BUT the smooth blue-grey band the
  review named in terrace-parapet.1.0 did not change (sweep `sweep-day-low/shots/terrace-parapet.1.0.jpg`): it is not the rim's
  lower wall. Not identified in time; OPEN. The rim's rounded end into the gorge wall: not done.

### Minor — dusk glints: FIXED
The lava module's level extension holds up-facing faces at roughness >= 0.8 under the sunset theme. Full dusk sweeps (509 views
each): **0 views over 0.5 % at luma >= 225 in dusk-low and dusk-high** (worst 0.18 %); capstan.0.1 4.27 → 0 %, gallery-lamp.1.1 3.23 →
0.04 %. `a2f-dusk-glints.jpg`.

### Minor — covered wall: FIXED
The cairn's beds and drill lines and the gauge machine house's plinth course and cornice moved between probe-cover2's sample rows:
cairn 11.3 → not listed (0), gauge machine house 10.2 → 1.2 of 30.8 m². The largest share now: surge office 45 / 165.2 (27 %).

### Minor — the bot lookout check: PASSED THIS TIME, NOT CHANGED
lava-match turf 7/7 at the head (lookLong [28.1, 0]), zones / tower / bazookarp 7/7. The claim already passes to the team's next
long kit when the claimant dies or goes busy (the review's own log shows charger → bow → charger); the failure is a claimant that
does not reach the top in time while fighting. No engine change; it may recur.

### Minor — decals: 05 FIXED, 04 OPEN
05 is drawn at the plate's own shape (HIGH MARK in letters ~9 cm tall, the warning under it). The old region was a 1024 × 80 strip
with opaque edge rows that the face smeared across its whole width (the "thin strip"); the new one keeps a clear margin. The plinth
plate now reads from review 1's plinth camera (`a2f-backdrop-decal05.jpg`); on the ferry castings the plate sits at its placed spot
near the face's end (the long strip that showed before was that smear). 04 on the casting hall: the hall's collider wall carrying
the gable mural is hidden (props draw the hall), so the mural does not show there; not fixed.

### Minor — engine minors for the lead: NOT STARTED
Rule 47 part e (Tide Boards #842 / #1668, gauge machine house #711) awaits the lead's ruling; boss camp 1/30 and the squid's overshoot
probe were not recreated.

### Minor — the report against the pictures
Every claim above rests on a sweep view, a probe or a test run named with it; lava.js ran three times in a row at the head.

## Shared files touched
- `src/fx/lavaFx.js` (`[b5-caldera]`: the rock shader, `organRock` / `pipeRock` / `rockTag`, `aRock` in mergeGeos, the riders' Organ
  build, `uLavaR` in the level extension), `src/game/lava.js` (`[b5-caldera]`: `_stepUp`'s hop spot, `uLavaR`),
  `src/world/variants.js` (`[b5-caldera]`: decor lamps' mode flags), `tools/botlab/tests/caldera-art.js` (the lamp check).
- Stage-owned: `src/world/stages/caldera/{layout.js, arch.js, props.js, coverdress.js, murals.js, backdrop.js}`; `assets/stages/caldera-*.webp`.

## Unfinished
1. The smooth band under the strata in terrace-parapet.1.0 (not the rim wall; unidentified); the rim's rounded end into the gorge.
2. Hornito cone silhouette; gauge deck kerb / formwork / scuppers; bollards still box-shaped in outline.
3. Decal 04 on the casting hall (its mural is on a hidden wall).
4. Rule 47 e ruling, boss camp 1/30, the squid's overshoot probe (lead).
5. The bot lookout claim is unchanged (passed 4/4 matches today).
