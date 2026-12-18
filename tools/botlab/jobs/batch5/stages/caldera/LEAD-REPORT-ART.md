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
