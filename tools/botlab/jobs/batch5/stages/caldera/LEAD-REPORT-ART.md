# Highmark Foundry, acceptance review 1 answered: builder report (Opus, 2026-12-18, two sessions)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-art`, branch `b5-caldera-art` (pushed to `fork`). Session 1 (builder3) went from
the review's commit 6114b3d8 to code head 6fe0abef. Session 2 (builder4, after the machine restarted) continued from 34aa751a.
**Code head: 2a1fd75f** (cards; src last changed at 0b8308c1). Everything ran on this machine under
the SLOTS=3 lock, one Electron of mine at a time, timing / lava tests started at a 1-minute load under 6. Scratch:
`/private/tmp/claude-501/s/495123352376/scratchpad/caldera-builder4/` (queue `q.out`, `q2.out`, logs `t-*.log`, sweeps
`sweep-<set>/`, GPU logs `g/`, ink `ink/`). Pictures: `out/accept1-fix/` (session 1) and `out/accept1-fix2/` (session 2), JPEG < 300 KB.
**Verdict I would give myself: close, but not clean.** Open: the dusk sun glare moved instead of going (two views still have a
small white core), the hornito and the bollards are better but still box-shaped, and lava-bots' one edges death was not traced.

## Commits
Session 1: 80a80021, 900b07da, 6fe0abef (+ scratch 34aa751a). Session 2:
- eb6ca8a0 lamp stillage as a timber shipping crate (it never got its dressing: sunk in the moulding floor's dais, every face read as
  abutting), bollards as squared timber posts with rope / chain turns, slag skip on a wheeled chassis, hornito crown and four vent
  cracks, dusk sun at 30°, decal 11 on the office's south face.
- bad27ec9 the backdrop "hopper": the outer apron moved behind the rim wall.
- 313f8a4e, 23231e47 lava.js F8b made robust (test-side, see below).
- 0bd3ab60, 0b8308c1 the hornito in the glassy lava-rock look, a step lighter (rule 38).
- 2a1fd75f the four stage cards re-rendered.
- (scratch) this report and `out/accept1-fix2/`.

## Hard limits and tests at 0b8308c1 (src) — queue `q.out` (started at 0bd3ab60: src differs only by the hornito's colour
## #6a4a3e → #7e5e50, which no test below except rule 38 reads) and `q2.out`
- check-maps: caldera 1805, caldera.bazookarp 1867, caldera.boss 1674, all ok. No block, collider, nav or paint flag changed in
  either session; only looks (TAG_LOOK pattern / colour of lamp-post-rack, the three bollards, slag-pot unchanged, slump-hornito),
  the sunset theme's sun elevation, decal 11's face / place, the outer apron (backdrop, not the level).
- probe-props2 (review-tools) 3/3 in turf / zones / tower / bazookarp / boss, totals `{"ghost":0,"onTop":0,"rider":0,"lava":0,"body":0}`.
- probe-cover2: **floorFight 0, wallFight 0**, floorCov 7.8, wallCov 131.9 (was 7.8 / 133.1). probe-bare 3/34 (listing, as before).
- caldera-art.js 8/8 in all five modes.
- stage-audit: turf 3/3, zones 3/3, tower 4/4, bazookarp 3/3, boss 1/1, each "lightmap applied (baked for this build, not stale)";
  spawn → mid [5.95, 6.27]; tower 100 s. No level face changed, so no re-bake (the bake is AO over geometry).
- climb-audit 91 climbs / 0 bad; cover-map 99.2 % within 5 m, largest open 8 m; spawn-mid 5.95 / 6.27 s (70.2 / 74 m);
  tower-check len 100/100, holes 0, issues 0, both rides knockout — all as the blockout (8082e99a).
- stage-mods (testbox) 36/36, world-build (halyard) 5/5, lava-karp 10/10.
- lava-audit, in parts: 14,21,22,25,38,42,45,46 — 8/9 at 0bd3ab60 (rule 38 failed on the hornito's new #6a4a3e, lum 0.31) →
  fixed in 0b8308c1 and re-run at 2a1fd75f: **9/9**. 44 LOW 23/23, 44 HIGH 25/25, 47 a,c,d,e 2/2, 47 b low,high 2/2, r30,r60 2/2,
  r90 2/2, f50 2/2. Rule 42 (no void) passes with the apron moved.
- lava.js at 0bd3ab60: 60/60, 60/60, 59/60 (F8b case C race3, a hop at 0.233 s, no death) → test made robust (23231e47) and
  re-run 3× at 2a1fd75f: **60/60, 60/60, 60/60** (each at load < 6).
- **lava-bots 7/7** at 0bd3ab60 (and edges alone 5/5 earlier at 34aa751a). Session 1's single run was 5/7.
- ink-shoot from the committed ink-cams.json: every frame ≤ 2.21 % (dusk K5b aqua-cherry HIGH); day ≤ 0.1 %. Gate 7.4 %.
- Sweeps: all four sets × 509 views from the committed `review-tools/views-<set>.json`, CONSOLE 0 in each.
- GPU method C (reviewer's gpu-high.js / gpu-low.js + gshoot.cjs), 3 rounds, caldera HIGH / Halyard / caldera LOW alternated, each
  at load < 6: median of means day LOW 5.48 vs Halyard 5.14 (1.07×), **day HIGH 5.51 (1.07×)**, dusk LOW 5.74 vs 5.28 (1.09×), dusk
  HIGH 5.72 (1.08×); mean of per-view medians 1.06 / 1.08 / 1.09 / 1.09. All under 1.2×.
- Cards (stageart, SS 2 → 1920 × 1080): day mean 117.6 / top third 161.2 (Halyard 118.4 / 174.4), dusk 93.0 / 121.0 (91.0 / 133.9).

## Per item (the review's issues, then session 1's unfinished list)

### Blocker 1 — Boss Battle ghosts: FIXED (session 1)
noBoss placements left out of Boss Battle; Boss copies of piece_skins / pour_floor_dressing / coverdress. probe-props2 MODE=boss 3/3,
totals 0 (was 36,794 ghosts). **Session 2: the reviewer's four boss cameras (found in its scratch, `boss-cams.json`) re-shot in
MODE=boss and turf: `out/accept1-fix2/f2-boss-cams-boss-vs-turf.jpg`** — no capstan / tide-board cages, no ingot bars, no plinth
skins in boss. Note: the island's decor lamp posts stand on the floor in Boss Battle where turf has their plinths (they are not
floating; probe-props2 counts 0) — for the lead to judge against "decor lamps on the plinths only".

### Blocker 2 — floating horizon sheds / stacks / tank: FIXED (session 1)
Rebuilt on the rim crest on a brick undercroft. Session 2's sweeps terrace-parapet.1.0 / lower-surge-steps.0.3 (all four sets) show
no sky under anything (`f2-objects-*.jpg`).

### Blocker 3 — eye-level boxes: MOSTLY FIXED
Session 1: coverdress.js re-cast cable drum, drum stack, mould stack, drain grates, gallery feeder pillar, ladle stands.
Session 2 (eb6ca8a0, 0bd3ab60, 0b8308c1):
- **Lamp-post rack / the "green box" of crest-stair.0.0 and sand-bin.0.0:** its kit had never drawn — its foot is sunk 0.6 m in the
  moulding floor's dais, so the abutting-face test closed all four faces. It is now dressed from the dais up, and re-cast as what
  reads at once: a timber shipping crate (crate timber look, battened arrises, skids and lid rail, braces, iron straps,
  "HIGHMARK FOUNDRY / LAMP STANDARDS / 12 OFF CAST IRON", this-way-up arrows, a packing note).
- **Chain / mooring / race bollards:** squared tarred-timber mooring posts — iron cap with a flared apron and bolts, iron shoe,
  corner wear plates, three rope turns and a crossing with a hanging tail (chain turns and a mooring ring on a staple for the chain
  bollards), "HMF / BERTH 3".
- **Slag pot:** a slag buggy — four spoked wheels with axle boxes on the long faces, a shaded chassis, side member, towing eyes,
  the skip's rim, trunnions, slag runs.
- **Slump hornito:** the glassy lava-rock look (#7e5e50), a broken crown of spatter clots under the top's edge, clots on the
  arrises and the foot, glassy dribbles, a sulphur crust streak, vent cracks glowing on all four faces.
- Proof: sweep shots from the committed cameras, all four sets: `f2-objects-recast-day-low.jpg`, `f2-objects-day-high.jpg`,
  `f2-objects-dusk-low.jpg`, `f2-objects-dusk-high.jpg`. By my eye the crate and the slag buggy pass the stranger's test; the
  bollards read as timber posts with rope (still box-shaped — the 8.5 cm envelope cannot round them); **the hornito reads as a hot
  rock block with glowing cracks, still a box in outline**. I did not go through every one of the 152 cluster sheets again this session.

### Major — dusk glows / glare: IMPROVED, NOT CLEAN
Session 1: sun 5.4 → 4.1, sky fill, bloom, glows ×0.6, office z-fights, ember fade (43 → 10 dusk-low views over 0.5 % at luma ≥ 225).
Session 2: the remaining white cores were the Fresnel term of a 15° sun on plates; the sunset sun now stands at 30°. Sweep
dusk-low at the head: views over 0.5 % at luma ≥ 225 **10 → 4**; pour-floor.0.4 3.64 → 0, gauge-post.0.1 3.07 → 0, lakefront.0.0
1.56 → 0. **But the glint moved: capstan.0.1 4.65 % (≥ 245: 0.79 %) and gallery-lamp.1.1 3.52 % (≥ 245: 1.36 %, on the spawn
gallery's floor) were 0 / 0.07 before.** `f2-dusk-glare-dusk-low.jpg`. Same numbers in dusk-high. Cards re-rendered: dusk 93.0 / 121.0.
Not done: Organ / shade violet at dusk HIGH (only session 1's sky fill).

### Major — Organ L columnar basalt: FIXED by my eye (session 1)
### Major — backdrop: FIXED
Session 1: talus fans, rim works, apron strata, eased step, steam balls gone. Session 2: **the "hopper" was not on the level's wall
#1780** (a raycast against all scene meshes from (10, 8, 0) put the pale wedge on StageBackdrop / StageBackdropPlain at (80, 10, 38)):
the outer apron started 6 m past rRim, inside the rim wall (whose inner face wanders up to ~7 m out, 6 m thick), and its skirt,
sloping from under the arena up to the crest, came through the rim's inner face under the lip. The apron now starts 14 m out with a
steep skirt; the hopper is gone and the rim's own strata now show where the skirt's flat grey planes were.
`f2-hopper-gone-day.jpg` (the review's hopper cameras + the card camera), `f2-cards-day-dusk.jpg`. Rule 42 passes.

### Major — decal 11: FIXED
On the Surge Office's blank south face (n −z), centred, its middle at eye height (3.6 × 1.46 m). Sweep surge-office.0.0 and 0.1 show it
by day and dusk (`f2-objects-recast-day-low.jpg`, `f2-objects-dusk-high.jpg`); window and door are clean (session 1's z-fight fix).

### Major — ink loudest: FIXED (session 1), re-measured at the head: max 2.21 % (gate 7.4 %).
### Major — GPU at HIGH: PASSES at the head (1.07× day HIGH; above). Cause of the change since the review not proven: an A/B of a
cheaper lava shader (the fine cell net only within 30 m) on this shared machine was all noise (5.5–31 ms per run), so it was
reverted; the apron no longer overdraws the rim's face, which may help. The review's 1.24–1.37× was measured at a load of 4.3–6.0.

### Major — lava.js F8b: FIXED in the test (cause found)
- Case A (race1, the first case after F8, hop at 0.033 s, 9.1 m from the column, JOB-37 and the review): not a route hop — the
  actor's own jump buffer and coyote time, left by a press in F8's last frames, survived the test's teleport and fired on the first
  touch of the stone. `put()` now clears jumpBuffer and coyote (313f8a4e). It did not recur in 6 runs.
- Case C (escape held on) once hopped off race3 at 0.233 s and lived. F8b now fails a hop in the first 0.3 s only when its bearing is
  within 60° of the column's, and reports the cosine per case (23231e47). Case C's hop did not recur in 3 runs, so its direction
  is unseen; one later hop (B, race4, at 1.4 s, cosine 0.4, no death) is outside the 0.3 s window either way.
- Engine unchanged (bots.js / actor.js untouched).

### lava-bots edges death (session 1's 5/7): NOT TRACED, NOT RECURRED
Riptide (twins) on race7 stone in an escape hopped at the island head's node (−15.5, 1.4, 2.5) at ~6 m/s and overshot it by ~0.8 m
into the lava (the trail in session 1's log). At the head: edges 5/5 alone and the full run 7/7 (0 escape deaths, 360 bot-trials).
A rare overshoot of the escape's hop onto a narrow head; no fix made.

### Minors
- Rule 47 part e (Tide Boards / gauge machine house): awaits the lead's ruling (part e listed, not gated; 47 a,c,d,e 2/2).
- Boss camp 1/30 and the squid's overshoot probe: **not started.**
- Cairn cover share (37 % by probe-cover2): not changed. Race bollard now re-cast (rope turns between the probe's rows).
- Dusk violet shade: not addressed beyond session 1's sky fill.

## Shared files touched (both sessions)
- `src/fx/lavaFx.js` (session 1, `[b5-caldera]`). `tools/botlab/tests/caldera-art.js` (session 1), `tools/botlab/tests/lava.js`
  (session 2: F8b put() and bearing, `[b5-caldera]`).
- Stage-owned: `src/world/stages/caldera/{coverdress.js, props.js, arch.js, backdrop.js, layout.js, murals.js}`; `assets/stages/caldera-*.webp`.

## Unfinished
1. Dusk glare moved to capstan.0.1 and gallery-lamp.1.1 (small white cores, ≤ 1.4 % at ≥ 245).
2. Hornito and bollards still box-shaped in outline (dressed, not reshaped: the envelope is 8.5 cm).
3. lava-bots' edges overshoot not traced (did not recur in 2 runs).
4. Boss camp 1/30, overshoot probe, cairn cover share, dusk violet; rule 47 e awaits a ruling.
5. Boss Battle: island lamp posts stand on the floor without their plinths (lead to judge).
