# Bluestone Junction — acceptance review 2 answered (LEAD-REPORT, 2026-12-18, fix round A2)

Acceptance review 2 (63cd9e94) said REDO on one major (polish item 3: net-eras' Iron Bridge cells still differ after a flip
in 3 of 8 runs) and five minors. The machine had restarted; this round started at 63cd9e94 (tree clean). Everything ran on
this machine, one Electron of mine at a time under SLOTS=3; every timing / online run waited for a 1-minute load under 6
(quoted per run). Logs and scripts: the scratchpad `bluestone-builder4/` (`net.sh`, `art.sh`, `gate.sh`, `gate.out`, `logs/`,
`gate/`).

**Commits:** 394b3f13 (the major), f8236bf5 (minor 1: frames test), 16f07f6e + c2f365a1 (minors 3–5: art, cards), 643d63e3
(NET.md), 2e28b4e7 (scratch: menu-start DIAG), then this report and `out/fix-a2/` (scratch). Final gate at **2e28b4e7**.

| # | review issue | state |
|---|---|---|
| major | net-eras: Iron Bridge cells differ after a flip (4 of 5 runs; lagged 1 of 3) | **fixed and proven** — cause found with per-cell evidence: neither (a) nor (b) of the review's guesses, but the wire's rounding; net-eras 14/14 ×6 and lagged 8/8 ×6 at load < 6, differ 0 and footprint mismatch 0 in every try; eras-jump c (guard) 4/4 |
| minor 1 | eras-jump frames red on the ruled front frame | **fixed** — the front frame on its own line at 60 ms (passes 5/5: 6.3–58.6 ms); 'frames' is still red in 3 of 5 gated runs, each time on a render stall that is not a jump's (below) |
| minor 2 | intro frames > 100 ms after the lift, Bluestone 3/8 vs Halyard 0/8 | **diagnosed, not fixed, not closed** — 10 starts per stage with the GL spy: no stage work found in any slow frame; Bluestone 4/10, Halyard 2/10 |
| minor 3 | TODAY's cab-shelter / CAFE kiosk windows blank white; 3000s cabmen shelter a white box | **fixed** (the class: every shelter room) |
| minor 4 | 3000s news kiosk words cut off | **fixed** |
| minor 5 | stage-select cards predate fix round 3; pale lilac dusk | **fixed** — both re-rendered at this head, the dusk card lit as the 3000s |

## The major — net-eras' Iron Bridge cells

**Evidence first.** net-eras now records, on both screens, every splat that changes a bridge cell or lands within 6 m of it
(painter or replay, this screen's stage time, its et — the wire's, or for an own splat the one it sent —, the gate's verdict
for the bridge at that et, centre / radius / seed as this screen painted them, and the cells it changed). For a cell that
differs at the end it prints the cell (index, world position, value on each screen), the splats behind it on each screen with
their twin on the other screen (same seed), and each splat's edge-test value at that cell (`d / (r × wobble)`, ≤ 0.97 inks).
A run before the fix (`logs/net-diag2-1.log`, load 5.68; the test's shots now sit a few mm off the wire's 0.01 m grid, as real
shots do) failed exactly as in the review — `differ 2, differPerTry [2,2,2,2,2,2]` — and named the cause:
```
cell 101161 (top, 1.516, -0.2, -32.125): host 2, guest 0
  host  (replay): c (0.5, 0, -32.3)       r 1.1  seed 0.301              et 31.82  gate true  -> changed it   edge 0.9691
  guest (painter): c (0.4963, 0, -32.3041) r 1.1  seed 0.30114148114112804 et 31.82  gate true  -> did not     edge 0.9723
(cell 101138 the same splat: 0.9697 vs 0.9733.) flip: host t 31.274, guest t 31.274. footprintMismatch 1.
```
Same splat, same et, same gate verdict on both screens (true: 0.55 s after the flip, outside the guard) — so neither (a) a
replay landing after the receiver's flip nor (b) a spread straddling it. **The painter painted its splat with its unrounded
centre and seed; the record carries them rounded (`r2` centre / radius, `r3` seed / stretch), so every receiver painted a
footprint a few mm away and a fringe cell crossed the 0.97 edge on one screen only.** It is steady within a run (the same
cells, no later splat covers them) and intermittent between runs (random seeds and positions) — JOB-37's pattern and the
review's. 4af3dd39 (et rounding) was the same class of fault in the gate; this is it in the footprint. It applies to every
splat online, not only the bridge's: the bridge is just where the test looks.

**Fix** (`src/world/paint.js`, tagged `[b5-bluestone]`, 7 lines + 2 helpers): online, right after `recSplat`, the painter
paints what it sent — centre and radius rounded to 0.01 m, seed and stretch to 0.001, stretchAmt to 0.01, exactly as
`NetMatch._play` rebuilds them (a stretch that rounds to zero is dropped, as the replay drops it). The caller's vectors are
not touched (module scratch vectors; `opts` copied). Offline nothing changes. docs/NET.md "Ink and hits" says so.
The test now also fails if any splat changed different cells on the two screens (`footprintMismatch`), so the cause is
caught even when a later splat would have hidden it.

**Proof** (the review's measure, `net.sh`, each run at load < 6; logs `logs/net-full-{1..5}.log`, `logs/net-lag-{1..5}.log`,
`gate/net-eras*.log`):
```
before the fix   net-eras only=turf (jittered shots): RESULT 7/8, differ 2, differPerTry [2,2,2,2,2,2], footprintMismatch 1
after            net-eras ×5 (full):   RESULT 14/14 ×5, 368 cells, differ 0, differPerTry [0] every run   (load 4.92–5.41)
                 lagged ×5 (netlag 150 / jitter 50, only=turf): RESULT 8/8 ×5, differ 0, [0] every run  (load 5.13–5.88)
                 at the final head 2e28b4e7: net-eras RESULT 14/14 (load 5.65), lagged RESULT 8/8 (load 5.63),
                 "differ":0,"differPerTry":[0],"footprintMismatch":0 in both
                 footprintMismatch 0 in every post-fix run (13 runs: 1 check run, 5 + 5, the gate's 2)
eras-jump c (guard, fx) at the head: RESULT 4/4
```
Every other net-eras check passed in every run (groups flip together, clocks agree, devices end on both screens, host change,
Practice).

## Minor 1 — eras-jump frames: the lead's ruling in the test (f8236bf5)
Step 8 is now two lines: "the main jump's own front frame (J + 1.4–1.55, ruled by the lead) under 60 ms", and "no other
frame over 50 ms during a jump". Gated ×5 at the head (load 5.41–5.87): the front-frame line **PASS 5/5** (6.3, 35.5, 58.6,
53.1, 51.7 ms). The suite: 4/5, 5/5, 4/5, 5/5, 4/5 — the three fails are not jump frames: run 1 a 703.5 ms frame at J + 0.15
spent inside one `drawElements` (694.6 ms) with the same page's no-jump inking baseline at 511.8 ms; run 3 the Bravo-viewer
jump's 833.6 ms frame inside render with the page's no-jump baseline at 447.5 ms; run 5 the sunset jump's 54.7 ms frame at
J + 4.32 (render 53 ms, after its done; baseline 11.6). That is the GPU-process stall item 2 ruled out as not the stage's
(Halyard's control: stall-plain.js). So 'frames' is green exactly when the accepted bar holds, and red when the machine
stalls. The art-tests run of frames (ungated, load ~15) failed the same way (210 / 133 / 122 ms inside render).

## Minor 2 — intro frames after the lift: diagnosed, not closed
`menu-start.cjs` gained DIAG=1 / GLSPY=1 (2e28b4e7, scratch): for each seen frame over 100 ms after the lift, the long tasks
(PerformanceObserver), every GL call over 8 ms (every method of the context wrapped, as stall-diag.js does) and the
renderer's programs / textures / geometries before and after it. Run ×5 per stage alternated (10 starts each), cold shader
cache, load 5.06–5.96 (`gate/msd-*.log`):
```
               starts with a seen frame > 100 ms after the last black frame     what was in those frames
Bluestone      4 of 10: 233.3 @3.17 (dusk), 116.7 @10.07 + 150 @10.24 (day),     no GL call over 8 ms, no program linked,
               216.6 @4.27 + 200.1 @8.65 (day), 283.3 @4.46 (day)                 no texture or geometry added
Halyard        2 of 10: 216.6 @5.11 (dusk), 183.2 @3.64 + 150 @8.14 (dusk)         the same: nothing
```
No slow frame on either stage had any slow call or new GPU resource on our side; the screen was fully up (opacity 0) in all
of them. The long-task observer recorded nothing in any run, not even for the START click's 283–383 ms frame, so in this
harness it is blind and proves nothing either way. The GL spy itself adds cost (both stages' lift windows had such a frame
this time: Bluestone 2 of 10, Halyard 1 of 10, against 0 of 16 / 0 of 16 without it last round). Bluestone 4/10 against
Halyard 2/10 is not "the same rate", so I do not close the item; I found no Bluestone work behind those frames to move into
`_warmStage`. first-frames-cold at the head: RESULT 6/6 (Bluestone worstIntro 22.9, worstPlay 17.7, gaps 0, load 3939 ms;
Halyard 32.5 / 10.8 / 0 / 3198).

## Minors 3–5 — the art (16f07f6e, c2f365a1; level art only, no geometry)
Sweep tool on the review's own cameras (`VIEWS=` and `BEFORE=` its `sw/e*-*/`), the classes named and their neighbours
(`ONLY=^(cab-shelter|cabmen-shelter|news-kiosk|tram-shelter|hotel-stair|knee-flight|balcony-post)\.`), all six sets, console
clean in all six (`CONSOLE 0 unique warning/error line(s)`):
```
e1 day / dusk: CHANGED 0 (the 1880s windows, which worked, are untouched)
e2 day / dusk: CHANGED 7: cab-shelter.0 hotel-stair.0 knee-flight.0 balcony-post.0 balcony-post.1 tram-shelter.0 cabmen-shelter.0
e3 day / dusk: CHANGED 7: cab-shelter.0 hotel-stair.0 knee-flight.0 balcony-post.0 balcony-post.1 news-kiosk.0 cabmen-shelter.0
(e2 re-shot after c2f365a1 for the shelters: CHANGED 3: cab-shelter.0 tram-shelter.0 cabmen-shelter.0)
```
Sheets read (`out/fix-a2/sweep-*.jpg`, before over after):
- **TODAY's two coffee kiosks** (the green cab shelter by the hotel stair, the CAFE kiosk at Prow Place): behind the glass the
  cafe's room (bsRoom kind 3: the counter, shelves of cups and tins, the tiled floor, the ceiling's light panels) and a chalk
  menu board hung inside each pane with ESPRESSO and chalk rows; lit at dusk.
- **The class, every shelter room TODAY:** the shelter room (kind 9: the tram shelter's) had white walls under white panels —
  the same blank pane; its walls are a painted sage-grey now, so the bench and the route map read (tram-shelter.0, e2).
- **The 3000s cab shelters** (both, kind 9 in the 3000s): a lit kiosk instead of the white void — a slate back wall with a
  route screen in light (the line and its stops), a vending panel of lit tiles, a warm oak bench, a planter strip.
- **The 3000s news kiosk:** MARKET, LIVE MUSIC and NEWS one word a row, each fitted to the face's width less 0.34 m (the side
  face too), no longer scrolling off the panel; the rows breathe in turn. TODAY's contrast kept (light on dark smart glass).
- **The cards** (`assets/stages/bluestone-{day,dusk}[-sm].webp`, 223 / 28 KB and 267 / 33 KB): re-rendered at this head with
  stageart.cjs (SS 2), day `ERA_FROM=1 ERA_TO=2 FRONT=30`, dusk `ERA_FROM=2 ERA_TO=3 FRONT=30 ERA_ENV=3` — stageart.cjs gained
  `TIMES` and `ERA_ENV=n` (tagged): the world lit as era n's after a real jump, settled 30 frames, so the dusk card's 3000s
  are the dark graded 3000s, not TODAY's lights on pearl. `out/fix-a2/cards-old-new-halyard.jpg` (old | new | Halyard; day
  over dusk), looked at: the day card is the same picture at this head; the dusk card lost the lilac-white wash (the dome,
  the pearl and the glass read in shade, lit seams and towers). The card was rendered before c2f365a1's tram-shelter line,
  which is not visible at the card's distance.
Re-baked after the last change (`gate.out`): `bluestone 22885`, `.tower 506dab2b`, `.bazookarp`, `.boss` — **byte-identical**
(`git status assets/lightmaps` empty).

## Final gate at 2e28b4e7 (`bluestone-builder4/gate.sh`, `gate.out`)
```
== bake: byte-identical (zones shares turf)
== check-maps: bluestone 712 ok (568 / 590 / 700) · .tower 706 · .zones 712 · .bazookarp 762 · .boss 710 ok
== eras-static 23/23 · eras-world 12/12 · 7/7 · 3/3 · eras-look 22/22
== eras-jump: first 1/1 · a 8/8 · b 7/7 · c (guard, fx) 4/4 · e (sky, freeze, modes) 7/7 · frames (gated ×5) 4/5, 5/5, 4/5, 5/5, 4/5
   (front-frame line 5/5; the fails are render stalls, minor 1)
== eras-hud 12/12 · eras-modes 6/6 · stage-mods (testbox) 36/36 · world-build halyard 5/5, bluestone 5/5
== eras-bake: RESULT 3/3 (load 5.47)
== climb-audit e1/e2/e3: 144 climbs, 0 barred · cover-map e1–e3 PASS · spawn-mid 6.13 / 6.46 s every era
== tower-check e1/e2/e3: 73.99 / 73.99 m, holes 0, issues 0
== stage-audit turf / zones / tower / bazookarp / boss × e1–e3: 15/15 "PASS lightmap applied (baked for this build, not stale)", "no lightmap" lines 0
== net-eras: RESULT 14/14 (load 5.65) · lagged: RESULT 8/8 (load 5.63), differ 0, footprintMismatch 0
== first-frames-cold: RESULT 6/6 (load 5.58)
```

## Shared files touched this round
- `src/world/paint.js` — `splat`: the painter's own online splat canonicalised to the record's values (7 lines, 2 helpers;
  tagged `[b5-bluestone]`). Every stage, every mode online.
- `docs/NET.md` — "Ink and hits", one sentence.
- `tools/botlab/stageart.cjs` — `TIMES`, `ERA_ENV` (tagged). `tools/botlab/tests/net-eras.cjs`, `tools/botlab/tests/eras-jump.js`
  (the stage's own tests).

## Unfinished, uncertain
- Minor 2 is not closed: Bluestone 4/10 against Halyard 2/10 starts with a > 100 ms frame after the lift, and nothing of ours
  is in those frames (no GL call over 8 ms, no new program / texture / geometry). The long-task observer is blind in this
  harness, so main-thread work outside GL calls is not ruled out by measurement.
- 'frames' still reports red when the machine's GPU process stalls (3 of 5 gated runs); the ruled front frame passes 5/5.
- Not touched: the Bazookarp placeholder data.

---

# Bluestone Junction — acceptance review 1 answered (LEAD-REPORT, 2026-12-18, fix round A1)

Acceptance review 1 (44fcff1e) said REDO on one major (polish item 6: a 166–300 ms frame as the fade lifts after a
time-of-day change) and five minors. This round started at 44fcff1e after the machine restarted (tree clean, nothing
half-done). Everything ran on this machine, one Electron of mine at a time under SLOTS=3; every timing run waited for a
1-minute load under 6 (the load is quoted per run). Logs and tools: the scratchpad `bluestone-builder3/` (not committed).

**Commits:** 41488361 (the major), 396a9414 (minors 2–4: art), 0092563e (minor 5: run.sh FRESH=1), then this report and
`out/fix-a1/` (scratch). Final gate at **0092563e**: every test below passes there.

| # | review issue | state |
|---|---|---|
| major | item 6: a frame over 100 ms as the fade lifts after a time-of-day change | **fixed and proven** — cause confirmed and removed (GPU work still queued when the fade lifted); 16 cold starts per stage at two heads: no frame over 100 ms while the fade lifts (15 starts ≤ 33 ms, one exactly 100.0 ms); review: 166–300 ms in 3 of 4 |
| minor 1 | eras-jump frames: other stalls over 50 ms | **not a stage-code fix** (the review's own control: Halyard stalls the same way, more often); frames part passes 4/4 at the head |
| minor 2 | 3000s cover read as bare white boxes | **fixed** — bike dock, fountain, troughs, the bollard benches and the buffer dressed; six sweep sets |
| minor 3 | ticket booths' blank faces (1880s, TODAY) | **fixed** — every booth face: the 1880s a clerk's grille and a TICKETS timetable board, TODAY a departures screen |
| minor 4 | plain 1880s cable tram | **fixed** — lined panels, CABLE TRAMWAYS, route board FLOUNDERS ST, fleet number 14 |
| minor 5 | the claim that perf6 needs a run outside the lock | **withdrawn and fixed** — the review's numbers recorded below; `run.sh` gained `FRESH=1` |

## The major — the fade lift after a time-of-day change

**Cause (measured, scratch `ms-diag.cjs`: every warm step, `env.setTheme`, the eras' warm, `R.render` wrapped with
timings, the fade's opacity, renderer programs and a long-task observer).** With the menu at day and a day match after a
dusk match, the eras' new-theme work (cloud bakes, three PMREM env maps, the three looks drawn once: `_warmClouds`) and
`_warmStage`'s own frame ran behind the black screen in about 40 ms of **CPU**; their **GPU** work was still queued when the
fade began to lift. The first visible frame then took 516–850 ms with **no long task on the main thread** and no program
compiled (diag runs 1–2: `seen 849.9 ms at 2.29 s (opacity 0.95 -> 0)`, no longtask after 1.38 s). `_warmClouds` does end in
`gl.finish()`, but in Chromium that returns at once (the full warm measured 4.6 ms including it), so nothing waited for
the GPU. Halyard has the same lift but only one cloud bake: little queued, no stall.

**Fix (`src/main.js`, tagged `[b5-bluestone]`, 18 lines).** `_warmStage` (every faded flow: `startMatch`, `_netStage`, so
also the practice swap) ends with `await this._gpuDrain()`: a WebGL2 fence (`fenceSync(SYNC_GPU_COMMANDS_COMPLETE)`), polled
once a frame (the main thread stays free; capped at 2 s; context loss and a missing fence fall through), then one more
black frame. The drain shows exactly the hidden cost: Bluestone `-> day` 23–858 ms, `-> dusk` 9–20 ms; Halyard 10–113 ms.
`tools/botlab/jobs/batch5/bluestone/menu-start.cjs` now also prints **LIFT**: the frames from the last black frame to 2 s
after it (the review's failing window), and per start the START click, the lift and the later frames separately.

**Proof — the review's measure** (`menu-start.cjs`, cold `--disable-gpu-shader-disk-cache`, Bluestone and Halyard
alternated, both directions: day menu → dusk match, then quit → day match), 5 rounds at 41488361/396a9414 and 3 rounds at
the final head 0092563e, every start at load 2.9–5.9:
```
                 frames while the fade lifts (opacity < 0.98)    seen frames > 100 ms after the lift (not the START click)
Bluestone        ≤ 33.3 ms in 15 starts; 100.0 ms once           4 in 16 starts, 1.3–6 s after the lift, screen fully up:
                 (0.95 -> 0.56; that start's drain was 858 ms)   166.5 @3.64 and 250.1 @7.64 (one start), 150.1 @4.54 and
                                                                 300 @8.49 (another)
Halyard          ≤ 16.8 ms in 16 starts                          2 in 16 starts: 200 @2.84, 249.9 @3.70 (screen fully up)
review (before)  Bluestone '-> day' 166.6 / 249.9 / 300.0 / 100.0 at opacity 0.95 -> 0.08–0.56, 3 of 4 runs
```
The script's LIFT line (the last black frame + 2 s, so it also counts the first frames after the fade): Bluestone 7 of 8
runs (the eighth: the 166.5 ms frame 1.3 s after the lift), Halyard 6 of 8. The START click's 217–283 ms frame is on both
stages (as the review found). The other seen frames sit 1.3–6 s after the lift, in the intro, on both stages (the review's own runs: Bluestone
133–316 ms at 6.7–10.5 s, Halyard 116–183 ms at 7.1–11.5 s); in my diagnostic runs such frames had no long task and no
program compiled — the same GPU-process stall as minor 1, not the fade, not stage code. The strict "no seen frame over
100 ms besides the click" holds for neither stage on this machine; for the lift itself it holds 16/16 (one frame of
exactly 100.0 ms, the line the review also drew).
first-frames-cold at the head: `RESULT 6/6` (bluestone worstIntro 20.4, worstPlay 9, gaps 0, loadMs 3646; halyard 15.6 /
9.6 / 0 / 3035); eras-look `RESULT 22/22` (its (i), the looks after the lights, included).

## Minor 1 — eras-jump frames

No stage-code fix (the review's own reading, with its Halyard control: stall-plain.js Halyard 3 / 4 / 3 frames over 100 ms
per 1920, Bluestone 1 / 0 / 0). The frames part passes at the head: `eras-jump-d (only=frames): RESULT 4/4`. For the lead:
item 2 out of Bluestone's acceptance, the GPU-process stall to the engine (beta round 2).

## Minors 2–4 — the art (396a9414; level art and one prop, no collider, no layout, no level face geometry)

The sweep tool with the review's own cameras (`VIEWS=` its views.json, `BEFORE=` its shots) on every cluster of the
classes named (ONLY=bike-dock|goods-wagon|fountain|trough|bollards|buffer|ticket-booth|tram|grip-car), in all six sets
(1880s, TODAY, 3000s × day, dusk), console clean in all six (`CONSOLE 0 unique warning/error line(s)`):
```
e1 day / dusk: CHANGED 5: ticket-booth.0 ticket-booth.1 ticket-booth.2 bollards.1 tram.0
e2 day / dusk: CHANGED 4: ticket-booth.0 ticket-booth.1 ticket-booth.2 bollards.0
e3 day / dusk: CHANGED 15: ticket-booth.2 bollards.0–5 trough.0–3 goods-wagon.0 bike-dock.0 fountain.0 buffer.0
```
(bollards in e1 / e2 and ticket-booth.2 in e3 changed only behind: a dressed piece in the background of their views.)
Sheets (before over after) in `out/fix-a1/` (18, all under 190 KB), each read:
- **The 3000s' cover (minor 2, the whole class).** The review's "goods-wagon.0" in the 3000s is the bike dock (the wagon is
  1880s/TODAY only: `eras '12'`; its camera looks at the dock). **Bike dock:** e-bikes docked side-on along both long faces
  (graphite tyres, pale hubs, frame and bars, a sage battery), a charge post between bays with its green-white light, a lit
  route-map plate on each end, the bays' lids on top. **Fountain:** a water wall — between the plinth and the brim each face
  is a sheet of water over dark glass with streaks running down, the arcs of light rising through it; the bowl of light on
  top kept. **Troughs (all four):** garden bars — a glazed slot onto the planting along each face, a running water line of
  light under it, the top planted with white flowers. The same class beyond the named views: **the bollard benches**
  (six clusters: a pale-oak seat lip with its shadow line, two panels) and **the buffer** (a dark glass pad behind its ring of
  light, a foot line). Planters, bins, crates, carts, café pods, benches already carry their trade (review's sheets 01–05).
- **The ticket booths (minor 3, every booth, every wide face).** 1880s: inside the window a brass clerk's grille over its
  lower half and a cream timetable board with TICKETS and its rows; TODAY: a departures screen across the window's top
  (times in white, destinations in amber). The 3000s' TRAVEL board was already there. Read at day and dusk from the
  review's (6.5, 1.7, −8.5) and (8.5, 1.7, −6.5).
- **The 1880s cable tram (minor 4).** The dado in three lined panels (maroon lining, a gilt line inside), CABLE TRAMWAYS in
  maroon across the middle panel, FLOUNDERS ST on a dark green route board along the clerestory, the fleet number 14 in gilt
  on a maroon dash panel at each end (era-1 buckets only: wood, metal). Read day and dusk.

Re-baked after the change (`tools/botlab/bake.cjs` all five variants): `bluestone 22885`, `.tower 506dab2b`, `.bazookarp
53634355`, `.boss d472b6af`, zones shares turf — **byte-identical** to the committed lightmaps (`git status assets/lightmaps`
empty): the art changed no geometry.

## Minor 5 — perf6 inside the lock

The claim in the last report was wrong; the review's numbers (a fresh profile per page, inside SLOTS=3): perf6 day ×7 rounds
calls ×0.84–0.85 Halyard (224 / 219 / 222 vs 262), triangles ×0.41–0.45, cpuRender median 5.77 / 5.14 / 5.99 vs 6.05 ms
(×0.85–0.99); dusk ×3 calls ×0.83–0.90, cpuRender ×0.79–0.89. `tools/botlab/run.sh` now takes **FRESH=1** (a new empty
profile under BOTLAB_OUT for that run, removed at exit, still inside the slot lock). Sanity at the head (one round, not a
measure): `perf6 FRESH=1 halyard: quality high, shadows on, calls 269, tris 3.31 M, 4.9 ms`; `bluestone e1: quality high,
shadows on, calls 249, tris 1.52 M, 4.24 ms`.

## Final gate at 0092563e (scratch `bluestone-builder3/gate.sh`, `gate.out`)
```
== bake: bluestone 22885 · .zones (shares turf: nothing to bake) · .tower 506dab2b · .bazookarp 53634355 · .boss d472b6af; byte-identical
== check-maps: bluestone 712 ok (568 / 590 / 700) · .tower 706 ok (562 / 584 / 694) · .zones 712 ok · .bazookarp 762 ok (618 / 640 / 750) · .boss 710 ok (566 / 588 / 698)
== eras-static: RESULT eras-static 23/23
== eras-world: 12/12 · 7/7 · 3/3
== eras-look: RESULT 22/22
== eras-jump: first 1/1 · a 8/8 · b 7/7 · c 4/4 · d (frames) 4/4 · e (sky, freeze, modes) 7/7
== eras-hud: 12/12 · eras-modes: 6/6 · stage-mods (testbox): 36/36 · world-build halyard 5/5, bluestone 5/5
== eras-bake: RESULT 3/3 (load 5.72)
== climb-audit e1/e2/e3: 144 climbs, 0 barred · cover-map floor cells 5006 / 5166 / 5688 · spawn-mid 6.13 / 6.46 s (every era)
== tower-check e1/e2/e3: 73.99 / 73.99 m, holes none, clearance clean
== stage-audit turf / zones / tower / bazookarp / boss × e1–e3: 15/15 "PASS lightmap applied (baked for this build, not stale)", no "no lightmap" line in any log
== net-eras: RESULT 14/14, 368 cells, 0 differ (load 4.48) · lagged: RESULT 8/8, 0 differ (load 4.59)
== first-frames-cold: RESULT 6/6 (load 5.90)
== menu-start ×3 alternated: LIFT 1/1 Bluestone 3 of 3, Halyard 3 of 3
```

## Shared files touched this round
- `src/main.js` — `_warmStage` ends in `await this._gpuDrain()`; `_gpuDrain()` (new, 15 lines). Tagged `[b5-bluestone]`. It
  applies to every stage's faded start (Halyard's drain: 10–113 ms behind the black screen).
- `tools/botlab/run.sh` — `FRESH=1` (5 lines, tagged).

## Unfinished, uncertain
- The intro's occasional GPU-process stall (1.3–6 s after the lift, both stages, no main-thread work) is not the fade's and
  not removable by stage code — the same engine item as minor 1.
- Not judged by the review and not touched: the Bazookarp placeholder data (Bravo 100–0 knockout) — for the Bazookarp
  integration.

---

# Bluestone Junction — the acceptance phase, continued (LEAD-REPORT, 2026-12-18)

The second builder of the acceptance phase picked up at 1aa2f988 after the machine restarted (nothing was half-done: the
tree was clean). Same rules: everything on this machine, one Electron of mine at a time under SLOTS=3, every timing / GPU
run waited for a 1-minute load under 6. **Another stage's builder ran an Electron beside nearly every run of mine** (a
sampler every 2 s counted foreign renderers: present in 10–18 of 13–20 samples of every timing run); a quiet machine never
came. Logs: the scratchpad `bluestone-builder2/` (not committed); result lines are quoted here.

**Code at this head:** `src/`, `assets/`, `build/` and `tools/botlab/tests/` are byte-identical to 2320e461, where the first
builder ran the final suite (section "Final checks at the head" below) — so those results stand for this head. This round
changed only the harness `tools/botlab/match.cjs` (item 5) and added the scratch probe `stall-plain.js` (item 2).

| # | item | state at this head |
|---|------|-------|
| 1 | missing lightmaps | **fixed and proven** (first builder; unchanged) |
| 2 | the ~400 ms stall | **ruled out as the stage's, with a control**: the same 150–665 ms frames (the renderer stuck in one ordinary GL call, no compile, no upload) happen in plain play with no jump, and on **Halyard** as often (Halyard 26 frames > 100 ms in 7680, Bluestone 19). In eras-jump frames ×10 the jump windows had one such frame (1 run of 10). Not removable by stage code. The main jump's own front frame (46.7–67.8 ms here, the lead's accepted exception) trips the test's 50 ms line in 4 of 10 runs |
| 3 | net-eras Iron Bridge cells | **fixed and proven** (first builder; unchanged) |
| 4 | bots onto jump 1's new ground | **fixed and proven** (first builder); one Turf War at this head: jump 1 7/8, jump 2 6/8 within 30 s |
| 5 | stuck bots > 5 s | **closed**: the generic match.cjs now judges "stuck" by the game's own rule (as the issue log and tower- / karp-match do). Bazookarp ×4, Tower ×3, Turf ×1: **0 episodes over 5 s** |
| 6 | load and menu | **proven behind the fade** (first builder; unchanged). The forced live switch (~730 ms) does not exist in the game; the START click's ~250 ms (both stages) → beta round 2 |
| 7 | art residuals | **fixed and proven** (first builder; unchanged) |
| — | GPU gate by method C | **met** ×0.97–1.10 Halyard (≤ 1.2×), every era, day and dusk; perf6 not validly re-run (see below) |

### Item 2 — the stall: the control says it is not the stage's

1. **eras-jump 'frames' ×10 at this head** (`frames.sh`: each run waits for load < 6 and samples foreign Electron renderers):
   ```
   f1  4/4  front —     other worst 12.8   baselines (no jump) 527.3 / 206.9   foreign 10/18
   f2  3/4  front 67.8  other worst 31.2   baselines 392.6 / 547.3            foreign 14/20
   f3  4/4  front 48.0  other worst 13.8   baselines 329.6 / 469.3            foreign 11/19
   f4  4/4  front 46.7  other worst 13.9   baselines 8.4 / 8.5                foreign 16/18
   f5  4/4  front 47.3  other worst 24.4   baselines 8.4 / 335.5              foreign 17/18
   f6  3/4  front 55.0  other worst 15.4   baselines 11.4 / 283.7             foreign 16/17
   f7  3/4  front 51.3  other worst 14.5   baselines 6.7 / 9.3                foreign 16/17
   f8  3/4  front 51.3  other worst 15.0   baselines 9.4 / 10.9               foreign 16/17
   f9  4/4  front 49.4  other worst 16.4   baselines 8.4 / 262.9              foreign 16/17
   f10 3/4  front 50.8  other worst 214.1 (J + 4.07, idle, render 213, programs 0)   baselines 7.1 / 7.3   foreign 18/19
   ```
   ("front" = the main jump's own front frame at J + 1.47–1.50 s; "other worst" = every other frame from J − 0.5 to done +
   1.5; "baselines" = the test's own 240 plain frames and 240 inking frames run BEFORE the jump, no era work at all.)
   Excluding the front frame, 9 of 10 runs had no frame over 50 ms in the jump windows (worst 12.8–31.2 ms); the side jumps'
   worst 12.3–27.1 ms in every run. The four FAILs at 51.3–67.8 ms are the front frame itself; the one stall is f10's.
   **The test's own no-jump baselines had a 200–550 ms frame in 7 of 10 runs** (the first builder's batches too: frames2
   10/10, frames3 7/8, frames4 6/10 — re-read from its logs). The stall is not the jump's.
2. **The control** (`stall-plain.js`, new: the same two baselines in 4 blocks, 1920 frames per page, any stage; Halyard has
   no eras), Halyard and Bluestone alternated, 4 pages each:
   ```
   halyard   1: over 100 ms 4   max 260.5 | bluestone 1: 5  max 285.2
   halyard   2: 4               max 284.2 | bluestone 2: 4  max 271.1
   halyard   3: 7               max 600.9 | bluestone 3: 3  max 198.3
   halyard   4: 11              max 664.6 | bluestone 4: 7  max 235.2
   total     Halyard 26 / 7680 frames (p50 3.3–3.7, p99 5.9–6.4)  ·  Bluestone 19 / 7680 (p50 3.2–3.3, p99 6.3–6.4)
   ```
   Same signature on both: the render stuck in ONE ordinary call (`uniformMatrix4fv 596.5 ms`, `bufferSubData 206.6`,
   `uniform4fv 219.7` on Halyard; `uniformMatrix4fv 211.1` on Bluestone), programs +0, at random moments 1.5–8.4 s after
   load. A foreign Electron was rendering in 11–13 of 13–15 samples of every page.
   **Reading:** the GPU process stalls the WebGL client on this shared machine for every stage alike — the reference stage
   more often than Bluestone. No stage code runs in those frames and none can remove them. What remains owed is only the
   quiet-machine run, which this machine could not give (a foreign renderer in ≥ 55 % of every run's samples); the
   control replaces it as the evidence that the stage is not the cause.
3. **The front frame** (the lead's accepted exception, "31–37 ms on an M4, ~50 ms here"): 46.7–67.8 ms here, spent in one
   GL call too (`uniformMatrix4fv 47.2`, `drawElements 49.7`). It sits on the test's 50 ms line on this machine, so
   'frames' passes 4/4 in about half the runs. The test was not loosened.

### Item 5 — stuck bots: the generic harness now uses the game's rule

The generic `match.cjs` counted a bot as stuck unless it was a zone guard (zHoldUntil) or a perch. The game's own rule
(`BotBrain.holdingOnPurpose`, used by the in-game issue log `src/core/issueLog.js`, and by tower-match / karp-match) also
leaves out a Tower Command waiter (tHoldUntil), a Bazookarp keeper / breaker / grabber at its spot (kHoldUntil), a tower
rider and a carrier charging the Carp Shot. That is why the first builder saw 7.5–15 s "episodes" in match.cjs and none in
the issue log or the modes' harnesses.
- First I tried the bots side (a paint goal never the spot the bot stands on, bots.js) — no effect (Bazookarp ×4 still
  5.25–18.5 s), because in Bazookarp the paint goal comes from botsKarp.js `karpGoal`, not `_pickPaintGoal`; reverted.
  A nav probe (`pocket.js`, scratch) from every stuck spot: a path out exists for both teams, with and without the shell's
  masks — no nav pocket.
- **Fix (d05627ab, `tools/botlab/match.cjs`, 3 lines tagged `[b5-bluestone]`):** `holding` = `a.bot.holdingOnPurpose()`,
  and `wants` also leaves out tower riders and the Carp Shot's charge, exactly as `issueLog.bots`; an episode shows the
  karp role. Holds are still reported in "stuck … counting holds on purpose".
- After (DIAG=1, 180 s each):
  ```
  bazookarp 21/22/23/24: 0 / 0 / 0 / 0 episodes over 5 s (one of 2 s: a grabber refilling)   (before: 15, 5.75, 5.5 s)
  tower 21/22/23:        0 / 0 / 0                                                        (before: 7.5, 9.25 s; 6.75, 5.5, 5.5 s)
  turf 11: 0 · issue-log stuck rows: 0 in every match · console 0 everywhere
  ```
  (the tower 'before' row: 6.75 / 5.5 / 5.5 s are the tower riders at checkpoint (−19.5, −7.5) / (−19.5, −29.5), with
  holdingOnPurpose already in and the rider rule not yet.) Turf War at this head, item 4's figure: jump 1 7/8, jump 2 6/8
  bots on new ground within 30 s (one match, seed 11).

### GPU gate

**Method C — MET** (`gate.sh`: gpu-sustained.js 'Cdone', 2 rounds, Halyard and Bluestone e1–e3 alternated in one
sitting, day and dusk, each page at load < 6 — 5.1–6.0 at the starts; a foreign Electron rendering beside most of them):
```
SUMMARY method C (the gate): GPU throughput ms per frame, mean of 2 rounds | / halyard (same time of day)
  bluestone e1   day  C 5.80 (x1.00)     dusk C 6.05 (x1.06)
  bluestone e2   day  C 5.61 (x0.97)     dusk C 5.92 (x1.03)
  bluestone e3   day  C 5.78 (x1.00)     dusk C 6.33 (x1.10)
  halyard        day  C 5.79             dusk C 5.72
```
The gate is ≤ 1.2× Halyard in every era, day and dusk: met (×0.97–1.10). The ratio is higher than the Mac mini's JOB-28
(×0.88–0.94) mostly because Halyard runs faster here (5.7–5.8 ms against 7.0–7.3 there) while Bluestone moved less
(5.6–6.3 against 6.2–6.8); one sitting on a shared GPU, two rounds per cell (round spread ≤ 0.3 ms).

**perf6 — not a usable record this round.** One partial round ran locally (10 pages: every cell once, two twice) before I
stopped it for time. It used the shared botlab profile slots, not JOB-25's fresh default profile, and the numbers show it:
Halyard drew 89 calls by day and 127 at dusk, Bluestone e1 / e2 at dusk 78 / 79 against e3's 127 — settings differ between
slots, so the ratios (calls ×0.61–1.51, cpuRender ×0.89–1.18) compare unlike pages. No draw call, program or pass was added
since JOB-25 (×0.83–0.95 calls, ×0.73–0.86 cpuRender on the Mac mini); a valid re-run needs a fresh profile per page
(`BOTLAB_OUT=<fresh dir> SLOTS=1`, as JOB-25), i.e. a run outside the shared lock that this machine's rules do not allow.

### Commits of this round
- d05627ab match.cjs judges stuck by the game's rule (item 5)
- cb864b5f (scratch) stall-plain.js, the control (item 2)
- this report: the next (scratch) commit

### Shared files touched this round
- `tools/botlab/match.cjs` (harness, 3 lines tagged `[b5-bluestone]`): `holding` = `BotBrain.holdingOnPurpose()`; `wants`
  leaves out tower riders and the Carp Shot's charge (as `src/core/issueLog.js`); an episode shows `kRole`.
- Nothing in `src/` (the first builder's four tagged hooks are unchanged: netmatch.js recSplat, paint.js splat,
  stageMods.js goalPick, bots.js _pickPaintGoal).

### Unfinished / uncertain (the whole phase)
- **Item 2:** the stall is not removed and cannot be by stage code (Halyard shows it as often). eras-jump 'frames' still
  fails here when either the stall lands in the jump window (1 run in 10 this round) or the main jump's accepted front
  frame crosses 50 ms (4 in 10: 51.3–67.8 ms). A frames ×10 on a quiet machine was never possible: a foreign renderer ran
  beside every run.
- **Item 6:** a forced live time-of-day switch with the menu open still costs ~730 ms on Bluestone (Halyard ~500): not a
  path the game has. The START click's ~250 ms frame (both stages) → beta round 2.
- **perf6** not validly re-run (above). Method C was re-run and passes.
- The full art-tests suite was not re-run at this head: the game code and tests are byte-identical to 2320e461, where it
  ran (results below), and the frames part was re-run ×10 here.


## Earlier in this phase (the first builder, 2026-12-17; kept as it was)

# Bluestone Junction — the acceptance phase: the polish list (LEAD-REPORT, 2026-12-17)

Branch `b5-stage-bluestone` (worktree `st-b5-bluestone`), from new-stages 8e78f191 / the lead's 857d628a. The lead's scope,
order and rules are LEAD-NOTES "The acceptance phase (the lead, 2026-12-17)". Everything ran on this machine (the Mac mini
is gone), one Electron of mine at a time under the shared SLOTS=3 lock; the other stage's builder ran 1–2 Electrons beside
mine the whole session (load 4–11). Timing and online runs waited for a 1-minute load under 6. Earlier reports follow this
section unchanged (fix round 3 first). The stage stays **BETA** until the acceptance review.

Scratch tools added (all in `tools/botlab/jobs/batch5/bluestone/`): `stall-loop.js`, `stall-diag.js` (item 2),
`menu-tod.cjs`, `menu-start.cjs`, `menu-hitch.cjs` (item 6, the last copied from botlab-b5-bluestone for the record).
Pictures: `tools/botlab/jobs/batch5/stages/bluestone/out/accept-polish/` (JPEG, under 300 KB). Logs: the scratchpad
`bluestone-builder/` (not committed); the result lines are quoted here.

## Summary, item by item

| # | item | state |
|---|------|-------|
| 1 | missing lightmaps | **fixed and proven** — bluestone.bazookarp baked; stage-audit 13/13 "lightmap applied, not stale" in every mode and era |
| 2 | the ~400 ms stall near the settle | **diagnosed, not fixed** — reproduced; it is the renderer blocked inside one ordinary GL call waiting on the GPU process; no game work in it (no compile, upload, GC, era update). Not removable from the stage's code; frames ×10 does NOT pass on this shared machine |
| 3 | net-eras 13/14 (2 Iron Bridge cells) | **fixed and proven** — cause found (the painter judged its own splat on its unrounded clock, receivers on the 0.01 s record); net-eras 14/14 ×3, lagged 8/8 ×3, 0 cells differ |
| 4 | bots onto jump 1's new ground | **fixed and proven** — 8/8, 7/8, 7/8, 8/8 within 30 s in four Turf War matches (review 3: 2/8), turf within the noise |
| 5 | stuck bots > 5 s | **met by the modes' own harnesses** (turf ×6, zones ×2, tower-match ×2, karp-match ×2: 0 episodes over 5 s, 0 issue-log rows); the generic match.cjs in tower / bazookarp mode still shows 7.5–15 s "episodes" (tower riders at a checkpoint; one Bazookarp paint bot at the free zone's edge) — reported, not fixed |
| 6 | load and menu | **proven behind the fade** — a start from the Bluestone menu at another time of day: no seen frame over 100 ms of Bluestone's (the one seen 250 ms frame is the start click's, Halyard 267 ms too); first-frames-cold 6/6; a forced live switch in the open menu still costs ~730 ms on Bluestone (Halyard ~500: the environment's own bake) — that switch does not exist in the game |
| 7 | art residuals | **fixed and proven** — the 3000s names read like TODAY's (sweep, every era, day and dusk); eras-look (h) made robust |

## 1. Missing lightmaps — fixed, proven

`node tools/botlab/bake.cjs bluestone bluestone.zones bluestone.tower bluestone.bazookarp bluestone.boss` (run.sh):
- `bluestone: done in 190.8 s (hash 22885, 1142/2048 rows used)` — byte-identical to the shipped PNG/JSON (not stale)
- `bluestone.zones: this stage has no zones variant (built bluestone) — nothing to bake` (Zone Control builds the shared world)
- `bluestone.tower: done in 302.0 s (hash 506dab2b, 1141/2048 rows used)` — byte-identical
- `bluestone.bazookarp: done in 310.0 s (hash 53634355, 1161/2048 rows used)` — **new** (commit ad1bb491)
- `bluestone.boss: done in 303.1 s (hash d472b6af, 1142/2048 rows used)` — byte-identical

stage-audit per mode and era (the line it prints, all 13 runs; no "no lightmap" line in any log):
```
== stage-audit turf e1/e2/e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"turf","rows":1142} RESULT 3/3 (×3)
== stage-audit zones e1/e2/e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"zones","rows":1142} RESULT 3/3 (×3)
== stage-audit tower e1/e2/e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"tower","rows":1141} RESULT 4/4 (×3)
== stage-audit bazookarp e1/e2/e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"bazookarp","rows":1161} RESULT 3/3 (×3)
== stage-audit boss e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"boss","rows":1142} RESULT 1/1
```
No level face changed after the bake (item 7 changes the level shader only), so no re-bake was due; the final stage-audit /
eras-bake lines are in "Final checks" below.

## 2. The ~400 ms stall around the settle — diagnosed, not fixed

What I measured (all with `--disable-gpu-shader-disk-cache`, cold, every page):
1. **stall-loop.js** — 10 real jumps on one page (each with its 20 s pre-bell and warning, cycling 1→2→3→1, ink every frame,
   EVERY WebGL and 2D-canvas call timed), `--js-flags=--trace-gc`: `PASS stall-loop: 10 real jumps … 3873 frames J − 0.5 …
   done + 2: frames over 50 ms 0` (p50 4.5, p99 8.7, max 11.8 ms). V8 in the renderer: 918 collections, the longest pause
   7.9 ms (an incremental Mark-Compact). **GC is ruled out.**
2. **stall-diag.js** — the frames test's main jump replayed 4× per page, with and without `gl.finish()` after every frame:
   0 frames over 50 ms in 8 jumps; `gl.finish` after each frame took 0.0–0.1 ms (the GPU finishes each frame inside it — no
   backlog). The main jump's own front frame is 40–48 ms there, spent inside ONE GL call (`uniformMatrix4fv 40.9 ms`,
   `bufferSubData 44.3 ms`).
3. **eras-jump 'frames' ×10** (the lead's proof, unchanged test): 7/10 runs clean of the stall; f3 `459.3 ms at J + 0.92`
   (main), f5 `67.6 ms at 2.45` (sunset 3→1, render 66.3), f8 `47.7 / 67.3 ms at 4.32` (render 46.8 / 66). The main jump's
   own front frame 41–51 ms at J + 1.45–1.48.
4. **'frames' ×10 again with the main loop split** (the test now records each frame's render ms and its slowest GL call):
   f2 `716.2 ms at J + 3.55, render 714.6`; side-jump spikes 46–111 ms, all inside render.
5. **'frames' ×8 with every GL call timed** (`PAGE_ARGS='only=frames glspy=1'`): f5 `716.3 ms at J + 2.2 — bindFramebuffer
   710 ms`; f7 `273.7 ms at done + 0.5 — uniformMatrix4fv 270 ms`, the next frame `uniform3fv 97.3 ms`.
6. **'frames' ×10 after 30 s of wall time idle** (`idle=30`: does the load's parallel shader compile still run when the test
   starts? no): f4 `258.6 / 303.7 / 203.7 ms` (all three jumps of the run), f5 `443.1 ms at J + 0.07`, f8 `170.3 ms —
   drawElements 167.6` and its side jumps 195.7 / 182.5; the other 7 runs clean.

**Reading.** The long frame is the renderer stopped inside a single, ordinary GL call — `bindFramebuffer`, `uniformMatrix4fv`,
`uniform3fv`, `drawElements` — calls that do no work of their own: the WebGL client is waiting for the GPU process. In that
frame no program is compiled (`renderer.info.programs` +0), no texture or geometry is uploaded (+0), the era update is
≤ 3 ms, the heap does not drop (no GC: item 1 of this list), and its moment is random (J + 0.07, 0.92, 2.2, 3.55, done + 0.5,
the settle), clustered by run (f4 and f8 above: every jump of the run spiked). Every run was taken with another builder's
Electron rendering on the same GPU (1–2 others in each run). It is NOT the settle's code (JOB-32/33's settle spike stays
closed: no frame at done + 0.7 has a compile or bake) and nothing in the stage's frame can be made cheaper to avoid it. My
reading is GPU-process contention on a shared GPU (or the GPU process's own housekeeping), which no game code can remove;
the honest proof that it is absent on a quiet machine (frames ×10 with nobody else's Electron running) could not be run
here. **Not fixed; frames ×10 does not pass on this machine (3 of 10 runs failed in each of the four batches).** The main
jump's own front frame (40–53 ms here) is the lead's accepted exception.

The 170 ms gap 0.2 s into play (JOB-34): first-frames-cold at the head (item 6): `worst gap between frames 65.3 ms
(over 100: 0)` — not seen.

## 3. net-eras 13/14 (2 Iron Bridge cells) — fixed, proven

**Cause.** A replayed splat carries its painter's stage time on the wire as `r2(et)` (0.01 s); every receiver's ink guard
judges it at that time. The painter itself judged its own splat at its unrounded clock (`SM.t`). A splat painted within
5 ms of a flip's guard edge (flip + 0.5 s) was inked on one screen and guarded on the other: net-eras' guest paints the
bridge every ~60 ms from flip − 0.42 to + 0.6, so a run crosses that edge — the few fringe cells no later splat covers stay
different for good ("the same 2 cells in each of 6 tries" within a run; other runs pass).

**Fix** (`src/net/netmatch.js` recSplat returns the time it sent; `src/world/paint.js` splat uses it before its own clock;
2 lines, tagged `[b5-bluestone]`; commit 4af3dd39). Offline nothing changes (no record, no rounding).

**Proof.**
- eras-jump 'guard' (new check, the edge swept in 0.25 ms steps from flip + 0.494 to + 0.506 s with the real
  `NetMatch.recSplat`): "the verdicts agree" — see Final checks (eras-jump c).
- net-eras three times and the lagged run three times (load < 6 at each start):
```
== net-eras 1: RESULT 14/14  0 FAIL   "cells":368,"inked":93,"differ":0,"differPerTry":[0]
== net-eras lagged 1: RESULT 8/8  0 FAIL   "cells":368,"inked":87,"differ":0,"differPerTry":[0]
== net-eras 2: RESULT 14/14  0 FAIL   "cells":368,"inked":50,"differ":0,"differPerTry":[0]
== net-eras lagged 2: RESULT 8/8  0 FAIL   "cells":368,"inked":90,"differ":0,"differPerTry":[0]
== net-eras 3: RESULT 14/14  0 FAIL   "cells":368,"inked":91,"differ":0,"differPerTry":[0]
== net-eras lagged 3: RESULT 8/8  0 FAIL   "cells":368,"inked":49,"differ":0,"differPerTry":[0]
```

## 4. Bots onto jump 1's new ground — fixed, proven

- A new module hook `goalPick(a)` (stageMods.js R_HOOKS + StageRun.goalPick, tagged); bots.js `_pickPaintGoal` takes up to
  14 of its 28 candidates from it (one tagged line); StageEras.goalPick answers a fresh node (new in this era, valid now,
  within 38 m) for the 30 s after a done (the ×2 fresh weight was already there).
- At a done every bot's paint goal falls due at once (`_replan`: `goalTimer = 0`), so a bot does not walk out its old 4–7 s
  goal first. Commits e2eb9b78, 5f05ae6c.

Turf War 180 s, Bluestone, era schedule (the match.cjs ERAS lines):
```
head 3: turf 39.4 / 27.6 | jump 1: 8/8 within 30 s (8 within 20 s), median 1.6 s  | jump 2: 8/8, median 4.8 s  | stuck 0 %
head 4: turf 28.6 / 39.3 | jump 1: 7/8 (7 within 20 s), median 13.88 s           | jump 2: 8/8, median 8.81 s | stuck 0 %
head 5: turf 29.3 / 41.8 | jump 1: 7/8 (7 within 20 s), median 9.35 s            | jump 2: 8/8, median 6.41 s | stuck 0 %
head 6: turf 32.6 / 32.3 | jump 1: 8/8 (7 within 20 s), median 6.15 s            | jump 2: 7/8, median 9.6 s  | stuck 0.1 %
before (4af3dd39) 1: turf 34.8 / 33.4 | jump 1: 6/8 | jump 2: 7/8
before (4af3dd39) 2: turf 20.2 / 34.6 | jump 1: 5/8 | jump 2: 8/8
(the first goalPick without the done reset: 3/8 and 7/8 — the reset is what makes it reliable)
```
Inked share (both teams) 67.0 / 67.9 / 71.1 / 64.9 % against 68.2 / 54.8 % before — within the noise (higher if
anything); the winners split 2–2. Review 3 measured 2/8 for jump 1.

## 5. Stuck bots — met by the modes' harnesses; two generic-harness cases reported

DIAG=1 everywhere:
- Turf War ×6 (match.cjs): `DIAG: 0 stuck episode(s) of 2 s or more` in all six.
- Zone Control ×2 (match.cjs): 0 episodes of 2 s or more.
- Tower Command ×2 (`tower-match.cjs`, the mode's harness): `STUCK episodes over 5 s: 0 | ISSUELOG stuck-bot entries this
  match: 0` both; stuck 0 % / 0.1 %.
- Bazookarp ×2 (`karp-match.cjs`): `STUCK episodes over 5 s: 0 | ISSUELOG stuck-bot entries this match: 0` both; carrier
  stuck 0 s; 4 episodes of 2–2.75 s in run 2.
- The generic `match.cjs` run with MODE=tower / bazookarp (2 each) does show longer ones: tower 7.5 s and 9.25 s at
  (∓20.2, 1.6, ∓7.5) — a paint-mode bot standing on the tower deck at its checkpoint (19.5, 8): a tower rider, which the
  in-game issue log and tower-match.cjs both exclude (match.cjs does not know the tower); Bazookarp 15 s at
  (24.5, 1, 59.5) — a brush bot whose paint goal is the node it stands on at the edge of Bravo's free zone, and 5–5.75 s at
  (−17.6, 0, −10.7) and (11.7, 1.2, 34.1). With the karp bots' own roles (karp-match) none of these occur. Bluestone's
  Bazookarp data is still the stub (`routes: {}`, LEAD-NOTES: "the per-era Bazookarp checks run at integration"), so I did
  not touch the bots' Bazookarp paint goals: **left for the Bazookarp integration**. No nav or collider fault was found.
  (The desktop log's rows are from 2026-10-17, before the art phase.)

## 6. Load and menu — proven behind the fade

- `first-frames-cold.sh` (STAGES=bluestone,halyard): `RESULT 6/6`; Bluestone load 3884 ms, worst intro 21.9 ms, worst
  play 9.1 ms, worst gap 65.3 ms (over 100: 0), warm 915 ms, no program compiled in the first frames or 20 s of play;
  Halyard 3141 ms / 21.2 / 9.6 / 15.6, warm 175 ms.
- **The real flow** (`menu-start.cjs`: the menu at day on Bluestone, START a dusk match, quit, START a day match; rAF in real
  time; a frame counts as seen unless the fade overlay was black at both ends):
  `bluestone day menu -> dusk match: seenOver100 1 (250 ms at 0.56 s, overlay 0 — the start click), seenWorst 100 (overlay
  0.92→1), 50, 33.4 | black frames 633 / 583 ms` · `-> day match: seenOver100 0, seenWorst 66.7 (overlay 0.95→0.7)`.
  Halyard, same tool: `seenWorst 266.6 ms at 0.57 s (the click), 83.3, 50 | black 917` · `-> day: seenWorst 100 (0.95→0.56)`.
  The time-of-day change (setTheme, the eras' cloud and env-map bakes, gl.finish) all happens behind the black fade
  (startMatch / startNetMatch / the practice swap all fade to black first, and _warmStage drains the GPU before the fade
  lifts). The one seen frame over 100 ms is the START click's (~250 ms on both stages: audio init / menus closing,
  before the fade begins) → beta round 2 (the menu), not the stage.
- A live switch in the OPEN menu does not exist in the game (the theme only changes inside those three faded flows).
  Forced anyway (`menu-tod.cjs`, setTheme as startMatch does, no fade): Bluestone `583 + 317 ms`, `617 + 300`, `967`;
  without the slicing below one frame of `1000 / 850 / 1083 ms`; Halyard `483 + 317`, `550 + 200`, `533 + 333` — the
  environment's own setTheme bake (clouds + PMREM + far reflection, shared by every stage) is ~800 ms of GPU on either. I
  sliced Bluestone's share (eras.js `_warmClouds(slice)`: one bake, env map or look per frame when a theme switches while
  the world is up, no gl.finish; the load path unchanged) — it halves the worst frame, but the bar (100 ms) is only met by
  keeping the switch behind the loading screen, which the game does.

## 7. Art residuals — fixed, proven

**The 3000s shop names** (levelart.js, the 3000s branch only; commit 8c489ca1). They read softer because the name sat on a
smaller panel (0.26 m, the word at hw × 1.05) of pale glass that glowed and let the room behind show through: light letters
on light grey. Now the panel is TODAY's sign (gf − 0.5 … gf − 0.16, the word at hw × 1.15), opaque dark smart glass (no
room through it, no glow of its own), the name in light: TODAY's contrast, inverted. The 3000s fascia band (cafe, news,
tram stop, ferry, boat hire) was pale gold on near-white: now dark with the word in light. No atlas cell was needed (the
45-word grid is unchanged).

The sweep tool round the shopfront / fascia clusters (`ONLY='^(arcade-[a-z]+|terrace|hotel|hotel-[a-z]+|cafe|news-kiosk|
tram-shelter|tram-shed|boathouse|ferry-office|boat-shed)\.'`), every era, day and dusk, before (4af3dd39) and after with
BEFORE= (18 / 18 / 17 clusters per set, console 0 every run). CHANGED (a view > 1 %):
- e3 day: hotel.0 2.4 %, boathouse.0 1.3, arcade-grille.0 1.1, arcade-grille.1 1.8, news-kiosk.0 3.7, cafe.0 1.8,
  hotel-oriel.0 4.3, tram-shed.0 2.0 — the names; e3 dusk: the same seven, 1.4–4.1 %
- e2 day, e2 dusk, e1 day: **none** (TODAY and the 1880s untouched); e1 dusk: ferry-office.0 1.2 % (a splash's phase in
  view .1, not the art)

I looked at every changed sheet and at the crops. Pictures:
- `out/accept-polish/item7-names-today-vs-3000s.jpg` — the same sweep cameras, TODAY | 3000s before | 3000s after, day and
  dusk: the 3000s "BAR" / "CAFE" now read at TODAY's size and contrast (before: a faint gold word floating on grey glass);
- `out/accept-polish/item7-sweep-e{1,2,3}-{day,dusk}.jpg` — the six sets (the hotel, boathouse and arcade sheets, before
  over after).
One honest note: the panel moved up to TODAY's height, so from the sweep's 1.7 m eye right under an awning (boathouse.0.3)
the name sits at the top edge of the frame, as TODAY's does.

**eras-look (h)** flaked once (22/255 at the see-through window). The prepass pair through the window was grabbed with the
local kid visible, and the kid's shading follows a sky snapshot refreshed by wall time (character.js skyColors, every
250 ms): on a slow machine the two grabs could fall either side of a refresh. The pair is now grabbed with the kid hidden
(what shows through the window — the street behind the cart — still catches a prepass twin that wrote depth there); the
window-opens check keeps the kid. Final result below.

## Hard limits — before and after

check-maps, the five variants, identical at the base (857d628a) and the head (diffed): `bluestone 712 pieces ok`,
`bluestone.tower 706`, `bluestone.zones 712`, `bluestone.bazookarp 762`, `bluestone.boss 710`; per era 568 / 590 / 700
(tower 562 / 584 / 694; bazookarp 618 / 640 / 750; boss 566 / 588 / 698). No layout, collider or level face changed in this
round (the diff touches no layout.js / dress / props file). climb-audit, cover-map, spawn-mid and tower-check per era: see
Final checks (before: review 3 / JOB-34 — 144 climbs 0 barred; floor cells 5006 / 5166 / 5688; tower 73.99 m, no holes).

## Final checks at the head

At the head (after every change of this round; `art-tests.sh` plus eras-bake and the guard part alone; load 4–7):
```
== check-maps: bluestone#1 568 · #2 590 · #3 700 · bluestone 712 pieces ok  (the five variants: see Hard limits)
== eras-static: RESULT eras-static 23/23
== eras-world-12: RESULT 12/12 · eras-world-34: RESULT 7/7 · eras-world-5: RESULT 3/3
== eras-look: RESULT 22/22  0 FAIL            ((h) passes with the kid hidden for the prepass pair)
== eras-jump-first: RESULT 1/1 · a (sched,flip,fall,shove): 8/8 · b (rescue,sjland,device,zip): 7/7 · c (guard,fx): 4/4
== eras-jump-d (frames): RESULT 3/4  1 FAIL   — the main jump passes; the sunset side jump had one 123.6 ms frame at
   done + 0.5, 122.9 ms of it inside render, programs 0, textures 0 (item 2's stall)
== eras-jump-e (sky,freeze,modes): RESULT 7/7
== eras-jump guard (alone): RESULT 2/2 — "PASS step 8 (acceptance item 3): online, a splat at the guard's edge is judged
   on the painter's screen as its record is judged everywhere … the verdicts agree {"disagree":[]}"
   (the same test on the base code 857d628a: RESULT 1/2, FAIL — disagree at flip + 0.500 … 0.501 s, want false / got true)
== eras-hud: RESULT 12/12 · eras-modes: RESULT 6/6
== stage-mods (MAP=testbox): RESULT 36/36 · world-build halyard 5/5, bluestone 5/5
== climb-audit e1/e2/e3: PASS climb edges barred by a railing {"climbs":144,"bad":[],"n":0} (each)
== cover-map e1/e2/e3: floorCells 5006 / 5166 / 5688, within 5 m 99.6 %, largest open radius 7 m (identical to review 3)
== spawn-mid e1/e2/e3: PASS spawn to mid {"t0":{"m":72.4,"s":6.13},"t1":{"m":76.2,"s":6.46}} (each)
== tower-check e1/e2/e3: length 73.99 / 73.99 m, holes none, clearance clean (each)
== eras-bake: RESULT 3/3
== net-eras 14/14 ×3, lagged 8/8 ×3 (item 3)
```
stage-audit at the head (every mode and era, after item 7):
```
== stage-audit turf e1: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"turf","rows":1142} RESULT 3/3
== stage-audit turf e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"turf","rows":1142} RESULT 3/3
== stage-audit turf e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"turf","rows":1142} RESULT 3/3
== stage-audit zones e1: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"zones","rows":1142} RESULT 3/3
== stage-audit zones e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"zones","rows":1142} RESULT 3/3
== stage-audit zones e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"zones","rows":1142} RESULT 3/3
== stage-audit tower e1: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"tower","rows":1141} RESULT 4/4
== stage-audit tower e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"tower","rows":1141} RESULT 4/4
== stage-audit tower e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"tower","rows":1141} RESULT 4/4
== stage-audit bazookarp e1: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"bazookarp","rows":1161} RESULT 3/3
== stage-audit bazookarp e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"bazookarp","rows":1161} RESULT 3/3
== stage-audit bazookarp e3: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"bazookarp","rows":1161} RESULT 3/3
== stage-audit boss e2: PASS lightmap applied (baked for this build, not stale)  {"id":"bluestone","mode":"boss","rows":1142} RESULT 1/1
```
The GPU gate by method C was NOT re-run: it waited for a 1-minute load under 6 from 23:44 to 00:05 and the load rose to
12–23 (the other builder's runs); measured under that load it would not be a gate number. This round adds no draw call,
no program and no pass; the only shader change is a few ALU ops in the 3000s branch of the level art. JOB-34's record
(×0.87–0.94 of Halyard) stands until the acceptance review re-measures.

## Commits (b5-stage-bluestone, pushed to the fork)
- ad1bb491 the Bazookarp variant's lightmap (item 1)
- 4af3dd39 the painter judges its own splat on the time its record carries; eras-jump 'guard' edge sweep (item 3)
- e2eb9b78 goalPick hook + StageEras.goalPick; `_warmClouds(slice)`; stall-loop / menu-tod / menu-hitch tools (items 4, 6, 2)
- 909d2e93 eras-jump 'frames' split (render, slowest GL call, glspy); stall-diag.js; menu-start.cjs (items 2, 6)
- 5f05ae6c the done's goal reset, 14 candidates (item 4)
- 8c489ca1 the 3000s names; eras-look (h) robust (item 7)
- 2320e461 eras-jump `idle=N` (item 2)
- 14156ee0 (scratch) item 7 pictures; this report: the next (scratch) commit

## Shared files touched (for the integrator; every hook tagged `[b5-bluestone]`)
- `src/net/netmatch.js` recSplat: returns the time it sent (1 line).
- `src/world/paint.js` splat: `sentEt` (3 lines).
- `src/game/stageMods.js`: `goalPick` in R_HOOKS and StageRun.goalPick (2 lines).
- `src/game/bots.js` _pickPaintGoal: candidates from `stage.goalPick` (2 lines).
- Bluestone's own: `src/game/eras.js` (goalPick, the done's goal reset, `_warmClouds(slice)`), `src/world/stages/bluestone/
  levelart.js` (the 3000s names), `assets/lightmaps/bluestone.bazookarp.{json,png}`.
- Tests: `tools/botlab/tests/eras-jump.js` (guard: the net edge sweep; frames: render / GL split, `glspy=1`, `idle=N`),
  `tools/botlab/tests/eras-look.js` ((h) the kid hidden for the prepass pair).

## Unfinished, uncertain
- **Item 2**: the stall is diagnosed (a GPU-process wait inside one GL call, no game work), not removed; frames ×10 fails
  3 runs in 10 on this shared machine. A quiet-machine frames ×10 is owed to confirm it is contention.
- **Item 5**: Bazookarp's paint bots under the generic harness (one 15 s episode at the free zone's edge) — the Bazookarp
  integration's (the stage's karp data is the stub); the tower-rider "episodes" are match.cjs's accounting.
- **Item 6**: a forced live time-of-day switch in the open menu costs ~730 ms (Halyard ~500); not reachable in the game.
  The START click's ~250 ms frame (both stages) → beta round 2 (the menu).
- **The GPU gate by method C was not re-run** (load 12–23 when it was due; see Final checks). Not re-run either: perf6 (no change to draw calls or programs except the 3000s branch
  of the level art, a few ALU ops).

---

## The report after fix round 3 (kept as it was: Bluestone Junction — the art phase: the place, in three eras (LEAD-REPORT, after fix round 3))

Branch `b5-stage-bluestone`, worktree `st-b5-bluestone`. Earlier reports are in git history: the engine phase at `12a57cc7`, the
art phase's first at `f2e8c182`, fix round 1 at `8188097a`, fix round 2 at `cbdf1b0e`. Review 3 (`LEAD-REVIEW.json`,
`review:bluestone#9`, at `866e11ec`) said **redo**: one major, three minors. The lead's scope and order for this round are in
LEAD-NOTES "After review 3": (a) the major first, (b) the five cover pieces, (c) real words. This report covers fix round 3
first; fix round 2, fix round 1 and the art phase follow, as they were written. The stage stays **BETA** (`config.js` keeps
`beta: true`).

**Summary of fix round 3.**
- **(a) The major is fixed.** A real jump now applies the new era's lights: the sky's light colours blend through the
  time-lapse, the world's lights and the grade blend in from done to done + 0.7 s, and from then on every value equals what a
  seek (a late joiner) gets.
  - eras-look (i), new, compares every light, grade, sky, fog, star and lamp value with a debugJump's: equal.
  - With the done pulse over, the frame after a real jump equals the seek's (mean 0.03/255).
  - The 3000s dusk reads 48.1 after a real jump and 48.0 by debugJump; the reviewed code read 115.
  - The review's real-vs-instant pair, re-shot with its own tool, now matches: 'mid' at 1600 × 900 reads 48 / 52 at dusk,
    and the 3000s' share of the lower frame above 200/255 is 5.1–6.9 %. The review's real match had 13–27 %.
- **The settle changes only uniform values and texture references.** JOB-28 caught one 451 ms frame that this round caused,
  from cloud bake steps that ran after a jump with no pre-bell. Every era's clouds and env map are now built once at load and
  swapped in by reference, and every state the settle can show is drawn once at load.
- **The ~400 ms frames that remain are not resolved.** JOB-30 and JOB-31 each had one run in three or four with several such
  frames. Some fall at the side jumps' settle, but others fall where this round runs nothing (the warning at J − 0.42,
  mid-jump). Reviews before this round saw the same kind of frame (JOB-25: 421.7 ms at J + 0.93). JOB-32 and JOB-33, below,
  test whether they are this round's: they are not this round's — JOB-32 found one (429.5 ms) in the reviewed code and none in five runs at the head, and JOB-33 found none in three runs at the final code with the GPU shader disk cache off.
- **(b) The five cover pieces are dressed** in the 1880s and TODAY: the fountain, the horse trough, the ash bin, the coal bin
  and the mooring blocks.
- **(c) Real words up close.** The level art's pseudo-lettering function is gone. All 29 of its uses now show real words from
  the mural atlas (45 words) or a plain panel.
- **Constraints held.** Play geometry is untouched (check-maps identical in every variant and era). The lightmap still
  applies ("not stale"). The GPU gate by method C is met (×0.88–0.94). net-eras passes 14/14, lagged 8/8.

## Fix round 3 (2026-10-25): review 3's REDO, issue by issue

Pictures are in `out/fix3/`, plus the day sweep pages in `bluestone/out/sweep/fix3/day/` and the dusk ones in `…/dusk/`. I
looked at all of them.

Scratch tools and jobs, in `tools/botlab/jobs/batch5/bluestone/`:
- `fx3-shots.cjs`: the review's `rv3-shots.cjs` with the shot size and the real shots' offsets as options;
- `aj.sh`;
- JOB-28, JOB-29, JOB-30.

### Review issue 1 (major) — a real jump never applied the new era's lights

**Cause, as the review found.** At done + 0.7 s the 'env' event ran `_envEra(J.to, false)` and then `_envFinal`.
`_envFinal` set only the sky colours, haze, sun direction, fog and env map. Only `setTheme` set the rest, and it ran only
through debugJump or a seek. So a match kept the 1880s' values for all of these through both jumps:
- sun;
- sky / sea sun (`uSunLight`);
- hemisphere;
- `scene.environmentIntensity`;
- grade;
- the sky's ground, glows, sun disk and cloud colours;
- night and stars;
- clouds.

Worse, once the room had jumped, a seek to the era it already showed skipped `setTheme`.

**Fix** (`5f48f231`, `118eff1f`):
- **`Environment.applyLights(T, F, k, part)`** (shared `src/world/environment.js`, `[b5-bluestone]`). Factored out of
  `setTheme`, which now calls it and sets exactly the values it set before.
  - It sets: sun colour and intensity, `uSunLight`, the hemisphere sky / ground / intensity, `environmentIntensity`, the
    grade, `uGround`, `uHorizonGlow`, `uGlowColor`, `uGlowParams`, `uSunDisk`, `uCloudLit`, `uCloudShade`, `uNight`, the
    stars, and the lighthouse beam.
  - With F and k < 1 it blends from theme F's values (linear-space colours, a blended grade object). `part` is 'sky' or
    'world'.
  - Halyard is unaffected: its frame before and after the change differs by a mean of 0.03–0.05/255 per cell, less than two
    runs of the same tree (3.5–4.1).
- **The era engine** (`src/game/eras.js`):
  - **J → done:** the time-lapse blends the sky's part with the sky colours. The world's lights and the grade are held as
    they always were, so ink stays as readable.
  - **done → done + 0.7 s:** `_lightsIn` blends the world's part (sun, sky / sea sun, hemisphere, sky IBL, grade with
    exposure, tints and bloom) from the old era to the new one, so nothing pops.
  - **done + 0.7 s:** `_envFinal` sets everything `setTheme` would, exactly: sky, haze, sun direction, cloud parameters,
    sun radius, sea colours and sea sun, sea ambient, `env.applyLights(T)`, fog, clouds and env map. A late joiner's seek
    and the room's jump therefore give the same look. The FX lighting follows on both paths.
- **The clouds** (`118eff1f`). A look's clouds are a ray-marched bake: about 0.45 s of GPU on an M4, and 0.5–1.1 s on this
  loaded Mac.
  - `EraWorld._warmClouds` bakes every era's clouds for the match's time of day once, at load (`StageWorld.warm`, behind
    the faded screen), using `env.cloudBakeInto(T, rt)`.
  - The GPU is drained there (`gl.finish`), so none of that work is still queued when the intro or a jump draws.
  - The cache holds one 2048 × 640 half-float target per look, two as a rule. If the time of day is switched later (tests,
    tools), the cache is re-baked on the next frame.
  - In a jump the sky only cross-fades to the cached texture through the time-lapse (`uCloudTex2` / `uCloudMix`: a second
    sample behind a uniform branch, nothing extra at rest). The texture pointer is swapped at the settle.
  - So no cloud bake runs from the pre-bell until after the jump. A look that is not cached keeps its old clouds and counts
    `stats.cloudMiss`; the tests assert 0.
  - The env map works the same way (`a20c9748`). Each era's PMREM is built at load with that era's sky and cached clouds
    (`env.envMapFor`), and the settle swaps it in by reference (`env.useEnvMap`): no PMREM pass and no new render target at
    the settle. `envMiss` counts a fallback; the diagnosis asserts 0.
  - `_warmLooks` (`956c4038`) then renders one real frame per era with that era's lights, grade, env map and clouds, and the
    cross-fade branch on, and puts the era in force back. Nothing the settle can show is first drawn inside a match.
- **The frames at the settle, step by step.**
  - **JOB-28** (frames run 2, the sunset 3 → 1 jump started by debugJump with no pre-bell): 451.2 ms at J + 4.8, 449.1 ms in
    render. A per-frame GPU probe (`probe/theme-gpu.js`, a fence after every frame) found the cause: the round's first cloud
    scheme baked in tiles in the pre-bell, and a jump with no pre-bell finished the bake after the settle, one step per
    frame, at 5–40 ms of GPU each. One tile, sized by its first row's cost, ran into the costly rows just over the horizon
    (36–41 ms). Fixed by baking every look at load (`118eff1f`).
  - **JOB-30** (run 3 of 3): Bravo 2 → 3, 387.1 ms at J + 4.83 (render 385.9); sunset 3 → 1, 379.5 ms at J + 4.8; the main
    jump 416.7 at J + 0.95 and 403.2 at J + 4.6. I instrumented a real side jump (`settle-diag.js`, per frame: GL
    `compileShader` / `linkProgram`, `renderer.info` programs / textures / geometries, PMREM passes, render ms). At the
    settle nothing compiles or links a shader and the program and texture counts do not change. The settle did run one PMREM
    pass and one `texImage2D` (a new PMREM target) and pointed `scene.environment` at a new texture. Now it does neither
    (`a20c9748`): the Mac mini's settle-diag in JOB-31 shows no PMREM pass and no allocation, `envMiss` 0.
  - **JOB-31** (frames ×4): runs 2–4 are clean in all three jumps. Run 1, the job's first page, had four frames: Bravo 407.5
    at J + 4.85 (render 405.2), sunset 411.2 at J + 4.87, and the main jump 415.2 at J − 0.42 (in the warning, where this round
    runs nothing) and 347.7 at J + 2.67.
  - The coordinator read this as a cold GPU shader cache (a variant first used at the settle, compiled by the GPU process and
    cached on disk afterwards). Locally, with `--disable-gpu-shader-disk-cache` on the Electron command line (`run.sh`
    passes it through), every page cold:
    - settle-diag shows no frame over 21 ms from J + 4.62 to 4.9 in either side jump, with or without the reference swap;
    - frames: Bravo 14.8 / 15.1 ms, sunset 18.4 / 20.3 ms.
    - I could not reproduce the spike. I added the warm anyway (`_warmLooks`, above).
  - JOB-32 (the reviewed code's src against the head, alternating, cache on) and JOB-33 (the head with the cache off) are the
    Mac mini's verdict: JOB-32's head ran 5 of 5 clean, while its reviewed-code src had a 429.5 ms frame in the main jump (base-4, J + 2.8). JOB-33 ran 3 of 3 clean with the cache off, at the final code.
- **Tests:**
  - **eras-jump 'sky', corrected.** It now runs at dusk, where the eras' lights differ (by day the 1880s and TODAY share
    them). It holds the grade and the world's lights from J to done only, then asserts:
    - at done + 0.3–0.6 the exposure lies between the two eras';
    - at done + 1.2 the sun, hemisphere, sky IBL, `uSunLight`, grade and sky light colours equal the new era's theme,
      compared by value.
  - **eras-look part 5 (i), new** (alone: `PAGE_ARGS=only=6`). A match started at dusk runs both jumps on its own clock,
    with no debugJump. It asserts:
    - at done + 2, every light, grade, sky, fog, star and lamp value equals a debugJump's to that era;
    - the exposure blends from done to done + 0.7;
    - no cloud bake runs from 39 s played to done + 2 of jump 2, and the sky is on the cache's texture;
    - the 'mid' camera's lower frame is ≥ 34 in the page's own frame at done + 2 and done + 4.5, and within 2/255 of the
      debugJump's;
    - the 3000s' share above 200 is ≤ 7 % and its Cobalt-hue share ≤ 5 %;
    - with the pulse over, the frame equals a seek's at the same `uTime` (mean ≤ 1/255).
  - **Both checks fail on the reviewed code** (9012ec65, a scratch worktree, same tests) and pass at the head. On the
    reviewed code:
    - (i): the real jump keeps sun 3.5 / hemi 2.1 / env 1.2 / exposure 1.2 in TODAY and the 3000s; the 3000s' lower-frame
      median is 115.2 with 16.0 % above 200; the real-vs-seek frame mean is 51.4/255.
    - 'sky': nothing reaches the new era's values.
- **Measured** (eras-look (i), this Mac):

  | dusk | sun · hemi · env · exposure | 'mid' median (done + 4.5) | share > 200 | Cobalt-hue |
  |---|---|---|---|---|
  | TODAY, real jump | 3.9 · 2.2 · 0.75 · 1.08 | 42.8 | 1.75 % | 0.98 % |
  | TODAY, debugJump | 3.9 · 2.2 · 0.75 · 1.08 | 42.9 | 1.74 % | 0.99 % |
  | 3000s, real jump | 3.2 · 0.8 · 0.3 · 1.0 | 48.1 | 6.05 % | 0 % |
  | 3000s, debugJump | 3.2 · 0.8 · 0.3 · 1.0 | 48.0 | 6.05 % | 0 % |
  | 3000s, real jump, reviewed code | 3.5 · 2.1 · 1.2 · 1.2 (the 1880s') | 114.6 | 15.95 % | 0.1 % |

  Exposure through jump 2's settle: 1.08 at done, 1.039 at done + 0.35, 1.0 at done + 0.75.
- **The review's real-vs-instant pair, re-shot.** Same method (`art3/afterjump`, `ajmetric.py`), with the 'mid' camera added
  at 1600 × 900 (shoot.cjs's size). Picture: `out/fix3/major-dusk-real-vs-instant.jpg`.
  - Column 1 is the review's real 3000s match, washed lilac-white. Columns 2–3 are the 3000s after a real jump and after a
    debugJump: the same picture. Columns 4–5 are TODAY, with its pink clouds and glow now in a match.
  - Dusk, after a real jump:
    - 'mid' reads TODAY 48 (instant 49) and the 3000s 52 (51); the acceptance is ≥ 40.
    - The 3000s' share above 200/255 is circus 5.3, knee 6.9, mid 5.8, quay 5.1, Swimston 6.6 % (≤ 7 %; the review's real
      match had 13.4–26.8 %).
    - Medians, real / instant: circus 71 / 71, knee 60 / 60, quay 48 / 48, Swimston 81 / 81.
  - TODAY's quay reads 55 / 51 because an FX puff passes in front of the camera, not because of the light; I looked.
  - By day, real and instant were equal before and still are. Table: `out/fix3/major-ajmetric.txt`.
  - The review's Swimston "instant" shot had caught the previous camera's frame; `fx3-shots.cjs` takes a throwaway frame
    first.
- **Online.** Nothing new crosses the wire: each screen derives its lights from the era it shows, and the cloud cache is per
  screen. JOB-28: net-eras 14/14 (the ruled 2-cell Iron Bridge divergence did not show; not chased) and lagged 8/8. The seek
  path and the jump path give the same look, so a late joiner matches the room.
- **GPU gate, method C** (JOB-28, 2 rounds, day / dusk):

  | | day (ms) | dusk (ms) |
  |---|---|---|
  | e1 | 6.19 | 6.42 |
  | e2 | 6.29 | 6.71 |
  | e3 | 6.56 | 6.81 |
  | Halyard | 7.00 | 7.27 |

  ×0.88–0.94: met. The cross-fade sample is behind a uniform branch.

### Review issue 3 (minor) — five 1880s / TODAY cover pieces were plain boxes

**Fix** (`e639ef2d`). A new era prop, `dress.js` `bluestone_coverdress`, placed by `props.js` on every fountain, trough,
bins, coal-bin and bollards block of both halves:
- no collider;
- everything within 8.5 cm of the faces (mouldings 2.5–6 cm proud; spout and cup bowl 8.2 cm);
- nothing standing on the walkable tops (a lip's top is 1.25 cm over the top, at its edge);
- ≤ 5 materials per era mask.

The level art draws the surfaces. Per piece:
- **Drinking fountain** (1880s, TODAY):
  - a moulded basin lip, a string course, and a chamfered plinth course;
  - on two faces, a bronze lion's head with its spout over a cup bowl on an iron bracket;
  - on the other two, a PUBLIC FOUNTAIN 1886 plaque (1880s) or a push-button tap plate marked PUSH (TODAY);
  - level art: a fluted pedestal, a sunk panel, and water standing about 5 cm down inside the bronze rim (the basin's inner
    wall in shade, ripples).
- **Horse trough:**
  - 1880s: a rolled iron lip with ball corners, riveted iron hoops, a band under the lip, and a raised J. KNOX & CO ·
    FOUNDERS 1884 maker's plate;
  - TODAY: an oak capping and a CITY GARDENS planter plate.
- **Hoki Lane ash bin** (1880s): upright timber slats and lid boards (level art), two iron bands, corner angle irons, a timber
  lid rim, and a ST JAMES / PARISH stencil.
- **Coal bin** (1880s, TODAY):
  - riveted iron plates with rust at the foot (level art);
  - a lid line, hinge knuckles, and a hasp and padlock;
  - 1880s: the coalman's chalk tally (12 CWT); TODAY: the museum's COAL BIN C.1890 · TRAMWAY MUSEUM label.
- **Mooring blocks** (1880s): a dressed bluestone cap and a chamfered base course (props); pick-tooled bluestone with a rust
  streak under each iron ring (level art). The old "V.R." pseudo-lettering is removed.

**Pictures**, taken from the review's own sweep cameras (`art3/sweep/sw-e1-*/views.json`):
- `out/fix3/cover-before-after-day.jpg`: the review's shot over this round's, 1880s and TODAY;
- `out/fix3/cover-eras-day.jpg`, `cover-eras-dusk.jpg`: every era;
- `out/fix3/cover-zoom-e1.jpg`: close-ups.

The 3000s versions are fix round 2's and unchanged.

### Review issue 2 (minor) — the pseudo-lettering read as placeholder blocks up close

**Fix** (`529866e6`). `bsText` is removed; all 29 of its uses are replaced.
- **The words.** `levelart.js` `WORDS` / `WORD_GRID` holds 45 words. `murals.js` draws them into the mural atlas's stage
  region, in free space at (1040, 624): cells of 200 × 42 px, alpha coverage, serif for the 1880s and sans for TODAY and the
  3000s.
- **The shader.** `bsWord` samples a word at an explicit level of detail.
- **The colour per era:** gilt with a shadow, or paint, in the 1880s; paint TODAY; light on dark smart glass in the 3000s.

Where the words now are:
- **Arcade and Swimston fascias, by trade:**

  | 1880s | TODAY and the 3000s |
  |---|---|
  | CHOCOLATIER | CHOCOLATIER |
  | TOYS & GAMES | TOYS |
  | HAIRDRESSER | BARBER |
  | COFFEE PALACE | CAFE |
  | BOOKSELLER | BOOKS |
  | FLORIST | FLORIST |
  | OUTFITTER | CLOTHING |

  The arcade's upper-wall name panels TODAY carry the same trades.
- **The hotel:** PUBLIC BAR, DINING ROOM, SALOON, then BAR, BISTRO, HOTEL.
- **Ticket booths:**
  - 1880s: BOOKING OFFICE on the concourse booth, TICKETS on the forecourt booth;
  - TODAY: TOP UP over a TICKETS screen;
  - 3000s: a TRAVEL light panel, and the route in light with its stops and TRAVEL on the glass.
- **Hut fascias:** CABMEN'S REST / CAFE, NEWSAGENT / NEWS, CABLE TRAMS / TRAM STOP, FERRY OFFICE / FERRY, BOAT HIRE.
- **Kiosks and boards:**
  - the arcade kiosk: NEWS;
  - the 3000s news kiosk: a ticker of NEWS / LIVE MUSIC / MARKET;
  - the 3000s tram shelter: TRAM STOP over a route in light;
  - the ferryman's box: FERRY under its route.
- **Small pieces:** RECYCLE (TODAY's bin), ESPRESSO (the cart), CAFE / ESPRESSO (the chalkboard), CABLE TRAMS (the grip
  car), CAFE (the chimney's band).
- **Posters:** the hoardings' GRAND OPENING 1889. Every poster headline is real: AUCTION, THEATRE ROYAL, TO LET, GREAT SALE,
  CIRCUS, then LIVE MUSIC, FESTIVAL, MARKET. The small print is ruled lines.
- **Plain panels instead of letters:** the crates' 'this way up' arrows, the goods wagon's number plate, the deck's plaque,
  the statue's tablet, the 3000s vitrine's label line.
- **`bsText` kept nowhere:** every place it drew is within a few metres of a walkable point.

**Pictures:**
- `out/fix3/words-close-day.jpg`, `words-close-dusk.jpg`: the arcade's Swimston front, inside the arcade, the concourse booth,
  the forecourt booth and the hotel bar, in every era;
- `out/fix3/words-sweep-kiosk-bins-cart-posters.jpg`, `words-sweep-crates-huts-kiosks.jpg`: the review's sweep cameras;
- `out/fix3/words-zoom-3000s-arcade.jpg`.

The 3000s names first read pale-on-pale by day; they are now light on dark smart glass.

### The round's checks
- **Frozen geometry, before (9012ec65) and after (the head).**
  - check-maps is identical: bluestone 712 (568 / 590 / 700), .tower 706 (562 / 584 / 694), .zones 712 (568 / 590 / 700),
    .bazookarp 762 (618 / 640 / 750), .boss 710 (566 / 588 / 698). All "ok", the strips over 25 m as before.
  - No collider was added, and no layout or nav input changed.
  - Before (JOB-27, the same source as 9012ec65) and after (JOB-28 at the major, and locally at the head 849a4c76):

    | check | e1 | e2 | e3 |
    |---|---|---|---|
    | climb-audit (climbs, barred) | 144, 0 | 144, 0 | 144, 0 |
    | cover-map floor cells | 5006 | 5166 | 5688 |
    | cover-map within 5 m | 99.6 % | 99.6 % | 99.5 % |
    | cover-map largest open circle | 7 m | 7 m | 7 m |
    | spawn-mid | passes | passes | passes |
    | tower-check | 73.99 m, no holes, clearance clean | same | same |
- **The bake.** No level face changed. stage-audit for turf / zones / tower in e1–e3 and boss in e2 all report "lightmap
  applied (baked for this build, not stale)" (JOB-28); JOB-30 repeats turf e1–e3 at the head.
- **JOB-28** (Mac mini, c40bb27b, the major): everything in art-tests passed:

  | test | result |
  |---|---|
  | eras-static | 23/23 |
  | eras-world | 12/12, 7/7, 3/3 |
  | eras-look | 22/22 |
  | eras-jump first | 1/1 |
  | eras-jump a / b / c / d / e | 8/8, 7/7, 3/3, 4/4, 7/7 |
  | eras-hud | 12/12 |
  | eras-modes | 6/6 |
  | stage-mods | 36/36 |
  | world-build, both stages | 5/5 |

  Also: (i) alone 2/2 ×2; first 1/1 ×2; eras-bake 3/3; stage-audit 10/10; net-eras 14/14; lagged 8/8; GPU gate by C met.
  Frames: run 1 4/4, run 2 2/4 — the 451 ms frame above, plus the old unmeasured stall (437.9 ms at J + 2.45, its parts
  1.4 ms).
- **JOB-29** (Mac mini, f03f8511: (b), (c), and the major with the tiled bake, before the cache): the day sweep in every era;
  eras-look 22/22, first 1/1, world-build 5/5. Frames 4/4; the worst frames were the main jump 31.9 ms at J + 1.47, Bravo
  11.2, theme 13.1.
- **JOB-30** (Mac mini, bd33835d, the cloud cache):
  - frames 4/4, 4/4, 2/4 (run 3 above). The worst frames of the clean runs: main jump 33.6 / 34.6, Bravo 13.4 / 11.4, sunset
    18.5 / 13.2.
  - first 1/1 ×2, sky 7/7, eras-look (i) 2/2. With the pulse over, after the real jump TODAY reads 45.5 (debugJump 45.6) and
    the 3000s 48 (48), share above 200 5.92 %.
  - the dusk sweep in every era (pages looked at, recompressed under 300 KB);
  - stage-audit turf e1–e3 "not stale"; check-maps unchanged.
- **JOB-31** (Mac mini, 1b86e9ed, env maps by reference):
  - frames 2/4, 4/4, 4/4, 4/4. The worst frames of runs 2–4: main jump 31.3 / 31.9 / 36.3, Bravo 11.6 / 12.2 / 13.5, sunset
    14.4 / 13.9 / 12.8. Run 1 is described above.
  - settle-diag 4/4; first 1/1 ×2; sky; eras-look.
- **JOB-32** (Mac mini, de8e927e — env maps by reference, before the warm; frames ×5 at the head alternating with ×5 at the
  reviewed code's src 9012ec65, GPU shader cache on). The worst frame per run:

  | | main jump | Bravo 2 → 3 | sunset 3 → 1 |
  |---|---|---|---|
  | head (5 runs, all 4/4) | 35.7 / 36.3 / 33.0 / 33.4 / 35.3 | 11.9 / 12.1 / 14.1 / 15.9 / 13.0 | 14.3 / 14.2 / 14.1 / 12.9 / 14.3 |
  | reviewed code (5 runs) | 33.7 / 32.4 / 33.1 / **429.5** (J + 2.8) / 32.3 | 14.7 / 14.0 / 10.9 / 11.0 / 13.8 | 13.1 / 13.0 / 12.7 / 13.7 / 16.5 |

  The ~400 ms frame happens without this round.
- **JOB-33** (Mac mini, 83bea627: the final code with the warm). The flag `--disable-gpu-shader-disk-cache` was on the
  Electron command line of every page (`run.sh` passes it through), so every page was cold.
  - frames 4/4 ×3. The worst frame per run: main jump 36.8 / 35.1 / 33.9 ms (its own front frame at J + 1.5, as before the
    round), Bravo 2 → 3 10.1 / 9.6 / 11.3, sunset 3 → 1 15.0 / 15.7 / 14.0.
  - settle-diag 4/4 cold: no compile or link, no PMREM pass with the reference swap, `envMiss` 0, worst frame ≤ 17.4 ms.
  - first 1/1 cold.
- **Local, this Mac** (one Electron at a time, load 6–20):
  - at the cache commit: eras-look (i) 2/2, first 1/1, sky / freeze / modes 7/7; frames 4/4 (main jump 38.7 ms at J + 1.45,
    Bravo 14.0, theme 19.4);
  - after (c): eras-static 23/23, world-build 5/5 on both stages, stage-mods 36/36.
  - eras-look (h) failed once at load 11–12: the see-through window with and without the prepass differed by max 22/255 at
    a few pixels (mean 0.000). The immediate re-run passed (part 5 10/10), and JOB-28 and JOB-29 passed 22/22.

### Commits and files
**Code:**
- `5f48f231`: the lights and the tests;
- `118eff1f`: the cloud cache;
- `a20c9748`: env maps by reference;
- `956c4038`: the settle states warmed at load;
- `e639ef2d`: (b);
- `529866e6`: (c).

**Scratch:** `25d959ac`, `111a6140`, `c40bb27b`, `ee4a5c6e`, `08d9a1f8`, `994ff5c7`, `1b86e9ed`, the JOB-32 and JOB-33
scripts, and this report.

**Shared files:**
- `src/world/environment.js`, `[b5-bluestone]`: `applyLights` (out of `setTheme`, the same values), `blendGrade`,
  `cloudBakeInto`, `envMapFor`, `useEnvMap`, `_withSky`, `_makeCloudRT`, `_cloudPrimaryT` recorded in `_bakeClouds`, and the
  `uCloudTex2` / `uCloudMix` uniforms with the sky's gated second sample.
- `src/game/eras.js`.
- Otherwise the stage's own folder (`dress.js`, `props.js`, `levelart.js`, `murals.js`) and `eras-jump.js` / `eras-look.js`.

### Decisions where the brief left a gap
- **When the light comes in.** The sky's light colours blend with the time-lapse. The world's lights and the grade blend from
  done to done + 0.7 s: the engine always held them through the front so ink stays as readable, and the review asked for
  that blend.
- **Clouds and env maps built at load, not sliced** (the coordinator's first option). It costs about 0.45 s of GPU per
  look's clouds (two as a rule) plus three PMREM passes, behind the faded screen. That adds about 40 MB of GPU memory, on
  Bluestone only: two 2048 × 640 half-float cloud targets and three 768 × 1024 env maps.
- **The words.** Each shop's name is its trade, in the order of the rooms behind its glass; the 1880s names use the trades'
  own words of the time. The city is never named: TODAY's bin says RECYCLE, the 1880s bin a parish.

unfinished:
- **The ~400 ms "bad run" frames are not explained.** They predate this round (JOB-25: 421.7 ms at J + 0.93; JOB-32: 429.5 ms
  in the reviewed code). With earlier versions of this round they also fell at the side jumps' settle (JOB-28, JOB-30, JOB-31
  run 1). At the final code, eight Mac mini runs (JOB-32 head ×5, JOB-33 ×3, the cache off) had no frame over 50 ms in any
  jump. Eight runs cannot prove the settle never stalls. The cause is still unknown (LEAD-NOTES has it as a beta round 2 item).
- **The new load-time work is unmeasured.** At a Bluestone match's load, or when the time of day changes, the round adds:
  - two cloud bakes (~0.45 s of GPU each on an M4);
  - three PMREM passes and three warm frames;
  - a `gl.finish`.

  That happens behind the faded screen, and also once per time of day in the menu backdrop's idle warm, where it can pause
  the menu for about a second. I did not run `first-frames.cjs`, so the intro's first frames after it are unmeasured. GPU
  memory grows by about 40 MB on Bluestone.
- **Not re-run at the final code:** net-eras and lagged (last run at the major, JOB-28: 14/14, 8/8; nothing new crosses the
  wire), the GPU gate by method C (last at the major, JOB-28: ×0.88–0.94; the caches add no per-frame work at rest), perf6,
  and eras-world / eras-hud / eras-modes (last in JOB-28).
- **eras-look (h) failed once locally** at load 11–12, after (c): the see-through window's edge, max 22/255 at a few pixels.
  It passed on the re-run and in JOB-28, JOB-29 and JOB-31 (22/22). It reads as a load-dependent flake; I did not confirm
  that.
- **The main jump's own front frame** is 31–37 ms on the Mac mini and 38–52 ms on this loaded Mac. It predates the round
  and sits near the 50 ms bound locally.
- **The 3000s' shop names read through semi-transparent smart glass;** they are legible, but softer than TODAY's painted ones.
- **The words** are 45 fixed cells. A new trade or sign needs a cell, and the grid is full (5 × 9 in the free space).

## Fix round 2 (2026-10-25): the second independent review's REDO, issue by issue

Pictures: `out/fix2/` (all looked at), the stage cards `out/fix2/cards/`, the eye-level sweeps at this round's head
`bluestone/out/sweep/fix2/{day,dusk}/` (Mac mini JOB-23 / JOB-24; all 30 pages looked at). Probes and jobs (scratch, in
`tools/botlab/jobs/batch5/bluestone/`): `gpu-ab.js`, `gpu-sustained.js`, `idcheck.js`, `idle.js`, `gshoot.cjs`; JOB-20 … JOB-26.

### Review issue 1 (blocker) — the GPU gate
**What the timer was.** I attributed the gap first with the gate's own timer (JOB-20: `gpu-ab.js`, one page per config,
every variant measured beside the base): the level's material was the one big lever (a plain material −9.6 to −13 ms on
Bluestone, −1.3 to −3.9 on Halyard), every part of it 1–3 ms and none dominant; the art per style −0.5 to −1.7 each (a
'skip:N' row runs the same program but skips style N's branch for its fragments: shader work, the same fragments). The
first cut (below) saved 2–4 ms by that timer (JOB-21: ×1.54–1.64 Halyard after, ×1.65–1.72 before). Its readings then
stopped making physical sense — 'off' switches that made frames SLOWER (bloom off +6 to +12 ms on Bluestone, GTAO off and
the sea hidden slower on Halyard), an empty scene at 15 ms, attribution rows that never added up — so I timed the same
`R.render` three ways (JOB-22, quiet Mac mini, perf6's eight views, 2 rounds, this head and review 2's src):

| GPU ms per frame | A: the gate's timer (a query per frame, gl.finish after each) | C: 30 renders back to back + a fence (the GPU's throughput) |
|---|---|---|
| Halyard day / dusk | 25.5 / 25.8 | 7.35 / 7.33 |
| Bluestone e1 day / dusk | 40.8 / 42.5 (×1.60 / ×1.65) | **6.28 / 6.61 (×0.85 / ×0.90)** |
| Bluestone e2 day / dusk | 41.8 / 42.8 (×1.64 / ×1.66) | **6.37 / 6.73 (×0.87 / ×0.92)** |
| Bluestone e3 day / dusk | 42.5 / 44.4 (×1.66 / ×1.72) | **6.56 / 6.94 (×0.89 / ×0.95)** |
| review 2's src e1 / e2 / e3, day | 42.6 / 44.5 / 47.4 | 6.96 / 7.19 / 7.33 (×0.95 / ×0.98 / ×1.00) |
| review 2's src e1 / e2 / e3, dusk | 46.0 / 46.6 / 47.0 | 7.35 / 7.44 / 7.57 (×1.00 / ×1.02 / ×1.03) |

C is a wall-clock measure that cannot be out by more than the CPU's issue time (0.8–1.0 ms a frame on both stages): 30
frames that each "cost 44 ms" by the timer finish in 0.2 s. Locally three more tests point the same way: the timer round
the render alone with no sim step (A2) reads Bluestone ×1.03 Halyard where A reads ×1.32; an idle gap of 4–16 ms before
each timed frame halves the timer's reading on both stages (it counts queueing behind earlier GPU work, not the frame's
own execution: `idle.js`); and **bloom off reads +11.5 ms by the timer but −0.5 to −1.4 ms by C** — the bloom-off "anomaly"
the review asked me to find is the timer's, not a double draw (no extra pass exists: the composer skips the disabled pass).
The lead ruled (LEAD-NOTES "The GPU gate, corrected"): **the gate's method is C; by it the gate is met at the head
(×0.85–0.95) and was met at review 2's src (×0.95–1.03); issue 1 is closed; no further GPU work this round**; the first cut
stays if it changes no picture and the prepass shows no fault.

**JOB-26** (Mac mini at `35381026`, this round's code; 2 rounds; e2 and Halyard; ms per frame):

| | C, the GPU's throughput: day / dusk | ÷ Halyard | A, the old timer: day / dusk | A2, the timer round the render alone |
|---|---|---|---|---|
| Halyard as is | 7.05 / 7.14 | ×1.00 | 26.9 / 27.5 | 17.1 / 17.6 |
| Bluestone e2 as built | **6.18 / 6.62** | **×0.88 / ×0.93** | 41.3 / 42.5 (×1.53 / ×1.55) | 16.9 / 18.5 (×0.99 / ×1.05) |
| … the full program at rest, no prepass (the level as before the cut) | 7.25 / 7.55 | ×1.03 / ×1.06 | 46.0 / 48.6 | 20.4 / 21.1 |
| … no prepass (static programs only) | 6.47 / 7.00 | ×0.92 / ×0.98 | 42.2 / 44.7 | 18.2 / 19.7 |
| … bloom off | 5.45 / 5.73 (−0.7 / −0.9) | ×0.77 / ×0.80 | **56.6 / 58.6 (+15 / +16)** | 18.4 / 19.4 |
| Halyard bloom off | 6.17 / 6.18 (−0.9 / −1.0) | ×0.87 | 28.9 / 29.8 (+2.0 / +2.3) | 16.1 / 16.5 |

So by the GPU's own throughput the cut saves 1.07 ms by day and 0.93 at dusk on e2 (15 % / 12 % of the frame's real GPU time): the
static programs ~0.8 / 0.55, the prepass 0.3 / 0.4. Bloom off makes the frame cheaper on both stages by C and dearer by
the timer — the "anomaly" is the timer's. The timer round the render alone (A2) puts Bluestone at ×0.99–1.05 Halyard; with
a CPU-side gap of 8–16 ms before each timed frame the timer reads 7.8–8.5 ms on both stages instead of 17–18 (`idle.js`):
it counts waiting behind earlier GPU work.

**The first cut** (`2d4f7a6b`, `dbe15f36`, `d5077600`) — what it does and its proof:
- **Static level programs at rest** (`eras.js` `_staticMat` / `_levelProgram`; `eraFx.js` and `levelart.js` under
  `ERA_STATIC` / `ERA_NOW`): while no front, warning, done pulse or frozen still is on, the level meshes draw with a program
  per era in which the era is a compile-time constant — no per-fragment era, front band, flicker, pulse or cut, and the
  level art folds to that era's code alone; the full program from the warning to the pulse's end. All four programs are
  compiled at load (`_precompile` renders a frame with each: 12 programs, 0.4–3.4 s at load on this loaded Mac); eras-jump
  'first' finds no program compiled from J − 20 to done + 1.5 (Mac mini JOB-21 1/1 ×2; JOB-25 1/1 ×2).
- **A depth prepass** at rest: per level mesh a twin sharing its position / aEra buffers, colour off, drawn first, polygon
  offset, absent pieces collapsed, out of the shadow and GTAO passes, the see-through window round the local player left
  out with a margin (the twins set its feet height themselves, `dbe15f36`: with last frame's height a few pixels of the
  window could lag — the check below caught it, max 21/255).
- **The generic level shader** (`levelMaterial.js`, 4 lines tagged `[b5-bluestone]`, the only shared file this round): on
  the texlib path the 4-octave noise and the fine noise are computed only where they are read (murals, Halyard's drain) and
  the coping's stone only where the coping shows. The same picture on every stage.
- **No hex anti-tiling on Bluestone's level** (`LAYOUT.levelTexlib.hex = false`: render, asphalt and rubber take the grid
  mode's per-tile flips; its own material's uniforms only; `W._hexOff` keeps what was there).
- **Proof that no picture changed:** eras-look part 5 **(h)** (new): at rest every prepass twin shows exactly with its level
  mesh and the level draws with its era's static program; in the warning, the jump and the done pulse no twin shows and
  the program is the full one; with and without the prepass the frame is identical at five places in every era (max 0) and
  through the see-through window round the local player standing behind the Swimston cart (max 0–2/255; the window open:
  mean change 9.5–11.3/255) — locally 8/8 in part 5. The static program against the full one at rest: max 0–1/255 (three
  cameras × three eras). `idcheck.js`: the generic shader patched back to its original code gives the same frame (max 0–1/255
  at four places in every era; two identical renders 0–2); hex on against off: mean 0–0.9/255, the noise placed
  differently, no repeat at eye level (`out/fix2/gpu-hex-on-left-off-right-e2.jpg`, looked at).
- Not pursued after the lead's ruling: one program per art style, a baked art atlas, LOD by distance, the lamp loops (their
  rows by the old timer are in JOB-20 / JOB-21).

### Review issue 2 (major) — the 1880s and TODAY dusks were murk
- **Fix** (`4f34e405`, layout.js `ERAS.look`): the hues kept, the fill raised. **1880s** sunset: hemi 0.62 → **2.1**, env
  0.44 → **1.2**, a lighter lilac-grey ground bounce (#b8a8b8), the violet fill a little less saturated (#8a84b8), key 3.0 →
  **3.5**, exposure **1.2** and a softer shadow tint. **TODAY** sunset: hemi 0.6 → **2.2** with a less saturated blue-lilac
  fill (#8c8cb8; at env 1.1 the pink-violet sky's reflections made the streets Grape-like, so env stays **0.75**), ground
  bounce #b8a4b0, exposure **1.08**.
- **Measured** (the review's method: the median of the lower two thirds of the frame, Rec.601; no ink):

  | at dusk | shoot.cjs 'mid' (1600 × 900) | the knee | Hoki Lane | the quay | Swimston |
  |---|---|---|---|---|---|
  | 1880s before → after | 15.9 → **43.5** | 12.7 → 53.2 | 7.4 → 36.0 | 20.0 → 54.3 | 22.2 → 63.3 |
  | TODAY before → after | 22.7 → **47.7** | 13.0 → 45.0 | 12.2 → 36.1 | 21.2 → 47.1 | 39.0 → 69.2 |
  | 3000s before → after | 45.2 → **49.9** | 48.9 → 60.1 | 24.8 → 29.0 | 41.3 → 47.8 | 72.2 → 81.1 |

  (Halyard's 'mid' at dusk: 49.) The ink stays the loudest (the review's ink pairs at the final head): the non-ink
  Tangerine-like background at dusk **2.3 / 3.5 / 0.1 %** (Halyard 30.9 %); Grape-like 6.5 / 10.3 / 0.2 % (Halyard 16.0 %);
  background as saturated as the ink ≤ 0.4 % (one 3000s Hoki view with under 2,000 low-chroma 'Grape' pixels reads 33 % —
  an artefact of a near-empty ink mask; the other 3000s views 0 %); every team ink against its ground ΔE 67.8–111.5.
- **Check added:** eras-look part 5 **(g)**: from the 'mid' camera at dusk the lower frame's median ≥ 34/255 in the page's own
  frame in every era (it reads ~4 lower than shoot.cjs's 1600 × 900 shot of a match started at dusk: 40.0 / 42.7 / 48.4 at
  this head; the reviewed look 13.7 / 19.6 / 43.0 fails it — run at that look before committing) and the 3000s' Cobalt-hue
  share ≤ 5 %.
- **Pictures:** `out/fix2/issue2-dusk-before-after.jpg` (the mid preset, the knee, Hoki Lane and the quay: the 1880s and
  TODAY before / after, the 3000s after) — the concourse, the booths, cover faces, kerbs and setts read under the violet
  sky; the dusk sweep (JOB-24): cover faces, not silhouettes, in every era. One thing the dusk sweep shows: on the Boathouse
  deck looking west (deck-rail.0) the low sun's glint on the planks is bright in the 1880s (the key light raised to 3.5).

### Review issue 3 (major) — the trams were blank slabs
- **Fix** (`a85f6179`, props.js; era props only, the 2.6 × 6 × 3.2 m collider covered as before):
  - **TODAY** (DESIGN §5.2): a low-floor tram, white and graphite, a thin yellow band; graphite skirts over the bogies; the
    glazing from 1.25 to 2.6 m in separate panes in black frames with the lit saloon behind (a ceiling strip, seat backs,
    passengers' heads, a grab pole, the sky in the upper glass); two pairs of doors per side, their leaves glazed, yellow
    edges where they meet and at the jambs, a door button; at each end a raked windscreen with the driver and his desk
    behind it under the lit destination blind **11 FLOUNDERS ST**, the fleet number **6012** on the dash, headlights;
    air-conditioning pods and a single-arm pantograph on the roof. Era 2's buckets only.
  - **3000s** (DESIGN §2.10): a pearl lower body hovering over the light-rail plinth on a sheet of light (the gap glows:
    nothing is seen through the cover), a rounded clear-glass capsule (era 3's glass bucket) over a lit saloon — a pearl
    frame of ribs and posts, moss-green seats on pearl bases, standing passengers, a ceiling of light — with an opaque
    partition along its middle (a decision: the tram is cover, and see-through cover would show players behind it), a
    pearl roof with white-gold seams, FLOUNDERS ST in light along its flanks.
- **Pictures:** `out/fix2/issue3-trams-e123.jpg` (the side, the end and the west kerb in every era, day and dusk); the
  sweeps' tram rows (tram.0 in e2 / e3, day and dusk).

### Review issue 4 (major) — the stage-select cards showed a blockout backdrop
- **Fix** (`29705647`, `0ffc37c6`): **the backdrop dressed** (backdrop.js): the land the far city stands on with a stone
  promenade and an avenue of trees along every quay, parks with trees, streets between the blocks (every era: the
  constant); the 1880s terraces under pitched roofs in slate or red tile (the card looks down on them: no bare grey tops);
  **wharf sheds** along the river banks east and west in the 1880s and mid-rise apartments with roof gardens on the same
  banks TODAY; the tall ships with a pointed bow, a raked stern, a white strake, a bowsprit and **sails set**; the paddle
  steamer with a bow and a rubbing strake. **Today's office towers** (props.js `bluestone_glasstower`): blue-grey curtain
  walls between mullions every ~1 m, floor bands, offices lit behind the glass in an irregular pattern (pale by day, lit at
  dusk), the Customs House's with a **stepped gold crown**, a lit band and a mast — the "near-black box" on the dusk card
  was this tower at dusk (a raycast on the card's camera: an era-2 prop at (−27.3, 13–18, −7.4)). **The Customs House's
  3000s vertical farm** (`bluestone_farmtower`, DESIGN §5.2's green-glass louvres and planting) instead of a spire: a pearl
  frame round a green-glass core, louvres across every face, planting over every slab, white-gold seams, a ring of light
  on its roof; the sky-bridge now leaves from its north face.
- **Re-rendered** with stageart.cjs (ERA_FROM=1 ERA_TO=2 FRONT=30 by day, ERA_FROM=2 ERA_TO=3 FRONT=30 at dusk, SS 2),
  installed as `assets/stages/bluestone-{day,dusk}[-sm].webp`. **Pictures:** `out/fix2/cards/card-{day,dusk}.jpg`,
  `cards-vs-halyard.jpg` (looked at beside Halyard's at the same size): the top third is a city on land now — roofs, trees,
  quays, sheds, a tall ship under sail by day; at dusk lit terraces and towers and today's gold-crowned tower. It is not
  Halyard's painted skyline across open water (the camera looks down into a city), but nothing reads as blockout.

### Review issue 5 (minor) — the drum's ceiling over mid
- **Fix** (`f351342c`, props.js `bluestone_drumceiling`, a centre prop, era buckets, no collider): an octagonal plate just
  under the drum (y 7.98–8.0, inset 5 cm from its faces) closes the sky-coloured seam between the drum's OCT pieces; under
  it, within 8.5 cm, coffers — eight radial ribs and two octagonal rings, bosses at the crossings, a moulded rim and a rose
  round Tartar's: the 1880s coffered timber with gilt bosses, TODAY cream coffers with a gold rim, the 3000s white coffers
  with light seams.
- **Pictures:** `out/fix2/issue5-drum-ceiling-e123.jpg` (the review's Ccircusw camera and one straight up under Tartar, every
  era, day and dusk): no seam, the coffers per era.

### Review issue 6 (minor) — the 3000s violet dusk tinted the city into Cobalt's hue
- **Fix** (`4f34e405`): the 3000s sunset's fill and sky middle a neutral lilac-grey (#a29eb6 / #8a84b0), a warm white key
  (#fff2e2), env 0.3 with the fill at 0.8, a softer shadow tint (0.95, 0.96, 1.05), the era tint white-gold (1.0, 0.99, 0.97
  instead of a blue cast), and the 3000s paving a warm pale stone (levelart GROUND, era 3) — the Cobalt ink stood on a
  blue-grey ground of nearly its own hue.
- **Measured** (the review's ink pairs, the 3000s at dusk): Cobalt-hue background **14.8 % → 0.8 %**; Cobalt against the
  ground it covers **ΔE 51.7 → 68.9** (target ≥ 65; Halyard 87.6); eras-look (g) holds the Cobalt share.
- **Picture:** `out/fix2/issue6-cobalt-e3-dusk-before-after.jpg`.

### Review issue 7 (minor) — the 3000s furniture, the statue plinth, the pieces that never changed
- **Fix** (`1779f17c`; the tops of all these pieces are walkable, so everything is level art or within 8.5 cm of a face):
  - the **hover cart**: a canopy in sage and cream stripes over a display of goods (muted: the ink stays loudest), the body
    riding on a gap of light (a dark recess over a white-gold strip at its foot), its goods in crates on top;
  - the **café pods**: a glass band onto the lit counter (cups, the machine), a light ring at the brim and a **parasol of
    light** on top (eight ribs of light from the centre and their glow);
  - the **recycling pods**: a **sorting lid** in three colours with marks of light and the same three as bands down the faces;
  - the **statue plinth** as a monument in every era (no figure: its top is walkable): a base course, a cornice of two
    mouldings, a **bronze relief per era** in a moulded frame — the lord mayor in his chain and top hat, a tram conductor
    with his cap and ticket machine, the time traveller holding a light — its inscription, and a **wreath** against its
    circus face per era (`bluestone_wreath`, within 8 cm: laurel, flowers and a ribbon; white flowers round a ring of light);
  - the **drinking fountain** a fountain of light in the 3000s (arcs of light up a pearl drum, rings running out across the
    bowl; granite in the 1880s and TODAY: a heritage fountain);
  - the **buffer stop** a buffer of light in the 3000s (a ring and a bar of light on pearl);
  - the **wharf decks' timber rails** (the Customs dock's, the Boathouse deck's) per era: timber (1880s), painted steel
    (TODAY, a new `steel` rail kind), glass (3000s).
- **Pictures:** `out/fix2/issue7-furniture-e123-{day,dusk}.jpg` (cart, café, bins, fountain, statue, buffer, rails in every
  era); the day sweep's e3 pages (cart.0 / 1, bins.0, cafe.0, fountain.0, statue-plinth.0, buffer.0, customs-dock.0,
  dock-stair.0, deck-rail.0) and e1 / e2 (the timber and steel rails). Left as they were: the bike dock and the benches
  (the pearl family with moss seats), the mooring posts (bluestone with iron bollards in every era).

### Review issue 8 (minor) — carried: the end-of-match beat, the timetabled tram, bots on jump 1's new ground
Not built: outside this round's brief (dressing, shaders and the engine's art-phase items). LEAD-NOTES records no decision
on DESIGN §3.10 or the tram's timetable; both remain the lead's to build or cut. The bots' fresh-ground lever
(`_pickPaintGoal` from `E.fresh` for 30 s after done) is the balance pass's; no balance set was run this round.

### The round's tests
- **Local** (this Mac, one Electron at a time, load 7–35): eras-look 19/19, then part 5 8/8 with (h); eras-static 23/23;
  check-maps (bluestone 712, per era 568 / 590 / 700, as before); eras-jump guard/fx 3/3, sky/freeze/modes 6/6, frames 4/4
  (the jump frame 48 ms at J + 1.47 at load 7), 'first' 0/1 once at load 10–18 (no program compiled; the warning frame's era
  update 12.8 ms over its 10 ms bound — the callout's DOM 5.3, audio 3.8, the ring 3.6: the CPU-load failure fix round 1 also
  saw once); world-build bluestone 5/5 and halyard 5/5; eras-world part 5 3/3.
- **Mac mini:** JOB-20 / JOB-21 (attribution by the old timer; JOB-21 also eras-jump first 1/1 ×2 and frames 4/4 + 3/4),
  JOB-22 (the timer against throughput), JOB-23 (the day sweep: 511 / 523 / 582 views of 155 / 157 / 171 clusters, console 0;
  15 pages looked at), JOB-24 (the dusk sweep: the same counts, console 0; 15 pages looked at), JOB-25 (the suite, the bake,
  online, perf6: below), JOB-26 (the cut by throughput: issue 1).
- **JOB-25** (Mac mini at `413d5a09`, this round's code incl. `dbe15f36`; load 2.7): the whole suite — eras-static 23/23,
  eras-world 12/12, 7/7, 3/3, **eras-look 20/20** (with (g) and (h)), eras-jump first 1/1, a 8/8, b 7/7, c 3/3, d (frames)
  4/4, e 6/6, eras-hud 12/12, eras-modes 6/6, stage-mods 36/36, world-build halyard 5/5 and bluestone 5/5, climb-audit /
  cover-map / spawn-mid 1/1 in every era, tower-check 73.99 m, no holes, clearance clean in every era; check-maps unchanged
  (bluestone 712, per era 568 / 590 / 700); eras-jump 'frames' three more runs 4/4, 4/4 and **3/4** (one frame of 421.7 ms at
  J + 0.93 with the era update 0.1 ms and the render 1.4 ms: the stall sits outside both, the same unmeasured kind as JOB-16's
  422 ms and JOB-21's 379.5 ms; the jump frame itself 33–36 ms) and 'first' 1/1; **eras-bake 3/3**, stage-audit turf / zones /
  tower in eras 1–3 and boss in era 2 all "lightmap applied (baked for this build, not stale)"; **net-eras 14/14, lagged 8/8**;
  **perf6** against Halyard (3 runs, medians): calls ×0.84 / ×0.86 / ×0.95 by day and ×0.93 / ×0.83 / ×0.85 at dusk,
  triangles ×0.39–0.45, cpuRender ×0.81 / ×0.83 / ×0.86 and ×0.73 / ×0.76 / ×0.76.
- **Online / bots:** nothing new crosses the wire (the trams, ceilings, wreaths, rails and looks are era props and level art
  keyed by the era every screen derives; the static programs and the prepass are per screen); no nav input changed.

### The round's commits and files
**Code:** `4f34e405` (the dusks, eras-look (g)), `2d4f7a6b` (the GPU cut), `a85f6179` (the trams), `f351342c` (the drum's
ceiling), `29705647` (the backdrop, the towers, the farm), `1779f17c` (the furniture, the monument, fountain, buffer, rails),
`0ffc37c6` (the cards), `dbe15f36` (the prepass's feet height, eras-look (h)), `d5077600` (`_hexOff`).
**Scratch:** JOB-20 … JOB-26 and the probes, `fc4f5227` (the cards' pictures), `fd514118` and `c6a310f8` (the pictures), this
report. **Shared files:** `src/world/levelMaterial.js` (4 lines tagged `[b5-bluestone]`, the same picture: big / fine / the
coping's stone computed only where read); the rest is the stage's own folder, its module (`src/game/eras.js`,
`src/fx/eraFx.js`), `tools/botlab/tests/eras-look.js` and `assets/stages/bluestone-*`. Program keys on Bluestone: the level's
full program `inkwave-level-v8-eras-bsart`, at rest `…-bsart-static1` / `-static2` / `-static3`.

## Fix round 1 (2026-10-25): the independent review's REDO, issue by issue

(As answered then. Its GPU-time paragraphs (issue 7, § 6) use the timer query that fix round 2 showed does not measure
the GPU's time: see fix round 2, issue 1, for the corrected numbers.)

The review (`LEAD-REVIEW.json`, at `f2e8c182`) found the street-level rewrite real but the stage's heart and its 3000s
new ground below the bar: Tartar still the blockout box, the 3000s' glass opaque slabs, blank hero buildings and
structures, the per-era dusk looks never applied, the hotel and Hoki Lane barely changing, the warning's flicker
invisible, two flaky tests. Every fix is dressing, shader or the engine's art-phase code; **no collider or layout
change** (check-maps piece counts identical: 712 / 706 / 712 / 762 / 710, per era 568 / 590 / 700; the lightmaps still
apply, not stale). Pictures: `out/fix1/` (sheets `out/fix1/sheets/`, the eight places `out/fix1/places/`), all looked at.

### Review issue 1 (major) — the 3000s' glass is opaque; the Halo's underside a bare slab
- **Fix** (`dec4ac74`): `dress.js` `kind: 'glass'` rails (the Halo, the three glass stairs, the Iron Bridge in the 3000s)
  are now clear panels in a new **'glass' era bucket** (`eras.js _glassMat`: ~22 % pale tint, a fresnel edge to ~70 %,
  `depthWrite: false`, double-sided, no shadow, out of the GTAO override pass) between **slim pearl posts every ~1.5 m**,
  under a pearl handrail with the **white-gold light rail** on top and a pearl foot with a light line. Era 3's prop
  materials: gloss, glow, metal, rubber, glass = 5 (rule 40 holds: eras-look step 7). The decks' **undersides**
  (level art DECK, faces with normal −y): the Halo and the 3000s' landings as **pearl coffers with white-gold seams** and
  a soft light in each coffer; the timber decks' undersides show joists.
- **Proof:** `sheets/issue1-glass-{day,dusk}.jpg` (the review's cameras haloeye, halounder, bridge, halotop in every era:
  the bridge, the stairs and the Halo seen through their rails; the coffered underside from the balcony landing);
  eras-look 18/18 (step 7 lists `props:glass@e4`).

### Review issue 2 (major) — Commander Tartar is still the blockout box
- **Fix** (`71297b01`, `df8489ee`): `props.js` `D.bluestone_tartar` rebuilt as a **cream-and-brass cradle telephone**,
  the same three parts EraFx animates: **body** — a tapered rounded body (a superellipse loft) on a moulded base with a
  brass band and a shoulder bead, on each face (Alpha's and Bravo's) a brass bezel, a cream number plate and a **finger
  stop**; the **two-forked cradle** on top; the **curly cord** from the mouthpiece down his end; **two domed brass bells
  with a striker** under him (the face players on the circus floor see); the **coiled cord he hangs by** from a brass
  rose on the drum's ceiling (y 8; the drum is solid from 8 to 10, so DESIGN's 7 m to the crown is out of sight).
  **dial** — on each face a brass finger wheel with **ten finger holes** and their numbers, the warm-lit centre card
  (still the warmest light under the dome), spinning about (0, 6.6) as before. **handset** — an earpiece and a
  mouthpiece cup on a curved grip, resting in the forks. The pickup animation fits the new model: the handset lifts
  0.16 m off its forks and tilts 0.18 rad about its own middle (it rose 0.45 m about the pivot into the ceiling).
  7 draw calls (was 6).
- **Proof:** `sheets/issue2-tartar-{day,dusk}.jpg` (the review's tartarside / tartar cameras and a close-up, every era);
  `sheets/issue2-tartar-ring-pickup-dial.jpg`, `issue2-tartar-pickup.jpg` (J − 15 ringing, J − 0.6 the receiver up,
  J + 0.2 dialling); eras-jump 'fx' now also checks the receiver lifts ≥ 0.12 m and its vertices stay under the ceiling
  (0.15 m, top 7.97 m): 3/3; eras-look (e) the intro ring 1/1.

### Review issue 3 (major) — hero buildings and the 3000s' new pieces read as blank panels and boxes
- **Fix** (`6d016212`, `ffd9dd73`, `5d6ae632`, `234383a8`): **rooms behind the glass** — the level art traces the view
  ray into a box room behind each pane (interior mapping: back wall, side walls receding, floor, ceiling, lit by their
  own light, brighter at dusk — `gBsRoom`, not the flat cream add):
  - **(a) the shopfronts**, every era: each shop a trade — the arcade's run in order **a chocolatier** (boxes with gold
    ribbons), **a toy shop** (blocks and teddies), **a barber** (white tiles, a long mirror over bottles, two red barber's
    chairs), a café, books and papers, a florist, a clothier; TODAY a **glazed door with a brass push plate** and a kick
    plate and the sky's reflection by the view angle (lighter up top); the 3000s the same rooms seen **through pearl glass
    at about half** under each shop's light sign; the 1880s gas-lit behind the small panes.
  - **(b) the 3000s Boathouse — the Tide Pavilion:** clear glazing between white mullions every ~1.2 m on a pearl sill,
    a light seam at the eaves, inside one room the face's length: the **rowing eights racked** along a timber wall with
    oars, planting in pots along the floor.
  - **(c) the floating garden's 2.6 m piece is a glasshouse:** `levelArtOf` gives `garden-planter` blocks over 2 m tall
    their own style (the piece, its tag and its collider unchanged): a pearl frame, glazing bars every 0.6 m and a
    transom, benches of potted plants and hanging greenery inside, a white-gold light along the eaves and the roof's
    ridge, the roof glazed over the plants (its planting bed on top removed).
  - **(d) the 3000s' small structures each with their function:** the **ferryman's box** — on each face the river's
    route in light (the line and its four stops) over the timetable; the **news kiosk** — hologram headlines scrolling in
    light; the **tram shelter** — its seat with a moss top under the timetable screen; the **cab shelters** — a wide
    window onto their bench, route map and light. And in the 1880s and TODAY too, rooms behind every small structure's
    window (the shelters' benches, the news kiosk's papers on shelves, the ferry office's charts, the boat shed's boats)
    and behind the **ticket booths' windows** (the booking clerk's office) — they were flat lit panes at dusk (the
    builder's own open item, "the forecourt booth"); the 1880s boathouse's **boat doors** drawn as doors (boards, a
    ledge-and-brace Z, strap hinges, matte and solid).
  - **From this round's sweeps** (JOB-13 by day, JOB-14 at dusk, every era, all 30 pages looked at — `bluestone/out/
    sweep/fix1/{day,dusk}/`): rooms behind the **civic arches** (the GPO's public hall, the hotel's bar, the boiler
    house) and the **engine hall** behind the Engine House's great arches (the winding wheels), in the 3000s seen through
    pearl glass at about half — they were flat cream / orange panes at dusk or blank pale arches; the 3000s' **horse
    troughs** joined the pearl family (they stayed granite boxes) and the tram museum's **coal bin** stands in a pearl
    vitrine (a black box at eye level). `f1896455`, `4616da47`, `616c3480`, `97cc76f4`, `4b5e2fc6`; the trace runs only
    where a pane shows it (`f2972104`).
- **Proof:** `sheets/issue3-shops-{day,dusk}.jpg` (the review's arcadeshops, the arcade's Swimston front, boathouseE3,
  glasshouse cameras in every era), `issue3-struct-{day,dusk}.jpg` (ferry box, news kiosk, tram shelter, cab shelter),
  `issue3-huts-rooms.jpg`, `issue3-booth-room.jpg`, `issue3-sweepfix-*.jpg`, `issue3-sweep-fixes-trough-coalbin.jpg`;
  the sweeps (JOB-13 / JOB-14): the same view and cluster counts as JOB-9 / JOB-10 (511 / 523 / 582 views of 155 / 157 /
  171 clusters), console 0; the 30 pages looked at — what they showed is the list above (taken before those fixes).

### Review issue 4 (major) — the per-era dusk looks never apply
- **Cause, as the review found:** `eras.look[1].theme.dusk` — the environment asks for the theme's name, `sunset`
  (config.js bluestone `times: { dusk: 'sunset' }`), and `sun:` is not a THEMES key; era 3's sky in `all` washed the
  sunset.
- **Fix** (`f122b1ba`): `layout.js` `ERAS.look` keyed by theme names with real THEMES keys. **1880s** `sunset`: a violet
  twilight (zenith #3f3766, horizon #a996c2, lilac-grey clouds, a pale warm key `sunColor` #ffe6c8 at 3.0 instead of the
  base #ffac4c at 4.6, a violet sky fill, warm-neutral highlights); its haze in `all`, its warm horizon by `day`.
  **TODAY** `sunset`: a pink-violet sunset (horizon #f4a0b4, pink glow and clouds, key #ffd4bc at 3.9). **3000s**: its
  bright sky moved to `day`; `sunset` a cool violet dusk (zenith #3a3080, lilac horizon #ccc0ec, key #efe8ff, a clear
  haze).
- **Measured** (`sheets/issue4-dusk-ink-*.jpg`, the review's ink cameras, the lemon-grape palette so no Tangerine is on
  screen; share of Tangerine-like pixels — hue 10–45°, saturation ≥ 0.5, value ≥ 0.3 — the same metric on the review's
  pictures and on Halyard's):

  | at dusk | e1 before → after | e2 before → after | e3 before → after |
  |---|---|---|---|
  | Swimston | 20.3 → **6.8 %** | 22.8 → **4.0 %** | 12.8 → **0.1 %** |
  | the knee | 19.6 → **9.5 %** | 16.0 → **3.3 %** | 9.9 → **0.2 %** |
  | Hoki Lane | 13.4 → **5.0 %** | 11.2 → **2.5 %** | 5.9 → **0.0 %** |
  | the circus | 4.9 → **0 %** | 0.2 → **0 %** | 2.6 → **0 %** |

  (after: the final head `0aeea997`; before: the reviewer's own pictures re-measured with this metric — the review's
  21.9 % for Swimston e1 is the same picture by its own threshold)

  Halyard at dusk, the same metric: 30.4–40.6 %. The hotel wall at the knee at e1 dusk against Tangerine ink: before
  (29°, 0.85, 0.58) vs ink (29°, 0.93, 0.62) — the same colour; after (29°, **0.56, 0.47**) vs ink (25°, 0.98, 0.61).
  What is left in the 1880s is warm material (brick, timber, gas-lit windows), DESIGN §5's sepia from materials.
- **Check added:** eras-look part 5 **(f)**: every `eras.look` key is a theme name or a THEMES key (the old data fails it:
  `1.dusk`, `1.dusk.sun`), and at dusk the three skies differ (the same camera up at the sky: mean change e1↔e2 10.1,
  e2↔e3 11.9, e1↔e3 11.4 /255, threshold 6) with the 1880s' zenith in force: PASS.
- `sheets/issue4-dusk-before-after.jpg` (the quay and Hoki Lane at dusk, the reviewed head and now), `places-*-dusk`.

### Review issue 5 (minor) — upper storeys barely change 1880s → TODAY; Hoki Lane barely changes TODAY → 3000s
- **Fix** (`460b305c`, `0f2ad377`): the **Young & Jackfish** repainted per era in the level art, not only tinted: the
  1880s a **bluestone ashlar ground storey under grey-ochre render**; TODAY **cream render with ochre dressings** (string
  course, cornice, window surrounds, quoins) and **gold lettering on green fascias** with a gilt bead; the 3000s pale
  pearl. TODAY's **beer-garden umbrellas** (cream and maroon, `dress.js` `bluestone_umbrella`) stand in the balcony's two
  roof-top planters, the canopies' rims 2.65 m over the balcony floor. **Hoki Lane's street art in the 3000s** turned
  to slow-moving light (DESIGN §5.1): `murals.js` draws the 3000s version from the pieces before their chalk wear (an edge
  filter on a blurred copy: the shapes' outlines in white-gold over a faint pale ghost, 480 px under the mural in the
  atlas); the level art samples it in era 3 (still under mural 7's era mask) and runs the light slowly along the lines.
- **Proof:** `sheets/issue5-hotel-hoki-{day,dusk}.jpg` (the quay, the hotel from the circus, the viaduct wall, every
  era), `issue5-hoki-light.jpg`; eras-look 12c (mural masks) PASS with Hoki's era-3 change 26.4/255 (was the same mural).

### Review issue 6 (minor) — the warning's sepia flicker does not read
- **Fix** (`5bd102f2`): what is about to vanish (level pieces and era props alike) goes to **sepia rising with the warning
  to full at its peak** (warnK 1 in the last 3 s), under a **projector's flicker** — the whole piece ±20–25 % at 9 Hz
  (`eraFlick`) — with a little grain. The 1880s' **paper on shared walls** (the arcade's hoardings, the bills on the
  viaduct, in the lane and on the poster column) flickers with them in jump 1's warning (it too is rewritten).
- **Check raised:** eras-look (b) — ≥ **8/255** over the vanishing pieces' own pixels (was ≥ 1.5 over a box: 2.45
  measured): **8.62** (frames 7.4–8.6), red/blue toward the film tone, the street beside them 0; and the hoardings
  ≥ 4/255: **6.25**. `sheets/issue6-flicker.jpg` (before the warning, three warning frames).

### Review issue 7 (minor) — frame budget and HUD layout unproven; eras-hud flaky
- **The Mac mini at this round's head (JOB-12, `7ac4bf62`, quiet: load 2.3):** eras-jump 'frames' **4/4 ×3** — the jump's
  worst frame 34.3 / 33.9 / 32.4 ms (J + 1.5), the Bravo 2 → 3 and sunset 3 → 1 jumps' worst 12–13 ms, nothing after
  done over 13 ms (the review's 0.5 s post-done stalls do not repeat on a quiet machine; locally under load 7–100 I saw
  the same kind once, 427 ms in the render at J + 4.32, with a no-jump baseline max of 254 ms on the same page); 'first'
  1/1 ×3 (no program compiled from J − 20 to done + 1.5); the GPU probe 9/9. Locally at the final head 'first' failed
  once at load 34 (the warning frame's update 28 ms, 17 of it the callout's DOM; no program compiled) and passed on the
  re-run (7.2 ms).
- **The Mac mini at the final head (JOB-16, `a42cdc70`, load 2.0):** 'first' 1/1 ×2, 'frames' 4/4 ×2 (the jump's worst
  frame 41.8 / 37.1 ms — JOB-12 had 32–34) and then **3/4 once** inside the art-tests run (the check that failed is not in
  the returned lines). The whole suite otherwise full: eras-static 23/23, eras-world 12/12, 7/7, 3/3, **eras-look 18/18**,
  eras-jump a / b / c / e 8/8, 7/7, 3/3, 6/6, eras-hud 12/12, eras-modes 6/6, stage-mods 36/36, world-build 5/5 ×2,
  climb-audit / cover-map / spawn-mid 1/1 and tower-check clean per era, check-maps unchanged, eras-bake 3/3, stage-audit
  turf e1–e3 "lightmap applied (not stale)". **JOB-17** (`b41ff37a`, the final code): 'frames'
  4/4 ×3 at the head and 4/4 ×3 at JOB-12's src (`7ac4bf62`), alternating — the jump frame's worst **30.3 / 31.7 / 37.7 ms
  at the head against 13.1 / 17.1 / 31.6 at JOB-12's src**: the round's later shader work (the rooms behind the huts,
  booths, civic arches and engine hall) costs the jump frame ~5–15 ms; still under the 50 ms limit in 8 of the 9 runs at
  the final code, one 3/4 unexplained. The static views' GPU time is unchanged by it (gpu-time.sh, the same job: head
  44.5 / 46.0 / 46.1 ms against 44.6 / 45.7 / 45.7, eras 1 / 2 / 3; Halyard 25.5–32.6 in that job: ×1.36–1.42).
- **eras-hud** (`ca80d0b6`): the cause was the test — the era band's 0.18 s move is a CSS transition on wall time, which
  the frozen, stepped page does not always advance: the two failing runs measured it 83 % and 91 % of the way (291, 298
  for a settled 307). The layout checks now read it with the transition off after two stepped frames and boxes
  unchanged across two animation frames, and assert the band's own margin (1.2 % of the HUD) under what it clears.
  EraHud also watches the size of what it clears (a ResizeObserver per new child) and re-places in the next frame.
  Locally 12/12 ×3 at load 6–7 (2 of 3 failed before the transition fix); Mac mini 12/12 ×3.
- **perf6 against Halyard (Mac mini JOB-12, fresh default profile, 3 runs, medians):** calls ×0.77–0.95, triangles
  ×0.36–0.38, cpuRender ×0.77–0.87, every era, day and dusk (the review's local ×1.05–1.17 at dusk was the loaded Mac).
- **GPU time — a finding the brief's measure does not cover** (JOB-15, Mac mini; `gpu-views.js`: the GPU's own time per
  frame by timer query, median of 24 frames at perf6's eight views, the default settings, high quality): **this round
  adds ≤ 2 %** (the reviewed head's src → this round's, ×2 each: day e1 43.3 → 43.6–44.3 ms, e2 44.2–44.6 → 45.3, e3
  45.3–45.5 → 45.1–46.2; dusk e1 46.4–47.4 → 45.6–46.8, e2 46.7–47.8 → 46.8–47.0, e3 46.6–47.4 → 47.5–47.8). But
  **Bluestone's frames cost ×1.6–1.9 Halyard's GPU time** there (Halyard 24.3–28.2 ms) and ×1.45 locally (32 vs 22 ms,
  the same session) — fewer calls and a third of the triangles, so it is fragment cost. A local A/B with the level art
  switched off: 32.0–32.4 → 26.5–26.8 ms, so **the level-art shader is ~5.5 ms (~17 %) of a Bluestone frame**; without
  it the stage is ~×1.2 Halyard. Hiding parts of the scene in turn (`gpu-attr.js`, locally, the same page): Bluestone
  37–40 ms → **20.4 ms with the level meshes hidden** (props −2, backdrop −2, sky / water −3); Halyard 21.5–23.6 → 21.3
  with its level hidden. So **Bluestone's level material costs ~17–19 ms of GPU a frame where Halyard's costs ~1–2**:
  of it the art chunk ~4.5–5.5 ms and the era re-skin (`eras.remap`) ~1.6 ms (local A/Bs: 34.4 → 32.8 without the
  remap → 28.3 without the art too); ~10 ms is not yet attributed (the era extension's other work, the stage's own
  surface slots, the level's shadow / GTAO passes). This
  predates the round (the engine and art phases' level material); the review's perf probe (calls, triangles, CPU
  render time) could not see it. Levers, not pulled: profile the era chunk (its texlib re-skin, the per-fragment era
  bit) and the stage's own surface slots; a quality-scaled art chunk (the rooms and the finer patterns off on low);
  early-outs by distance. **The lead decides whether the bar covers GPU time — I would profile it before the stage
  leaves BETA.**

### Review issue 8 (minor) — carried: the end-of-match beat, the timetabled tram, bots on jump 1's new ground
Not built in this round, by the brief ("dressing, shaders and the engine's art-phase items only"): §3.10's beat is the
lead's to keep or cut (to be recorded in LEAD-NOTES), the tram's timetable is DESIGN's "if the budget allows", and the
bots' fresh-ground goal is the balance pass's lever. Measured this round (local, Turf War 3:00 / Zone Control 5:00 at
dusk): jump 1's new ground 4/8 and 2/8 bots within 30 s, jump 2's 8/8 (median 6.4 s) and 4/8; both ERAS lines clean
(shoves 0, rescues 0, 52 flips, 0 on a vanishing top or inside an appearing piece, 0 splats by a jump), console 0.

### The round's other changes
- The stage-select **cards re-rendered** at this art (`4a112ad4`, again at the final head `0aeea997`): day = jump 1 (TODAY inside the curtain with the
  hotel's umbrellas and Tartar the telephone), dusk = jump 2 under TODAY's pink-violet sunset with the 3000s inside.
- New files: `tools/botlab/jobs/batch5/bluestone/gpu-views.js`, `gpu-attr.js` (scratch probes), JOB-12 … JOB-17; the
  Mac mini helper added `gpu-time.sh` (JOB-15's measure as a reusable job step).

## 0. The merge (first)
- `git merge new-stages` at `1150bf38`: no conflicts (the beta, the beta fixes, Gulper Aquarium's finished art with
  `tools/botlab/stage-sweep.cjs`, Highmark's engine). After it: check-maps `bluestone`, `.tower`, `.zones`,
  `.bazookarp`, `.boss` ok in eras 1–3 (712 / 706 / 712 / 762 / 710 pieces; #1 568, #2 590, #3 700); eras-world parts
  1–2 12/12, 3–4 7/7. The lead's uncommitted COMMON.md edit (the Mac mini is back) was identical to new-stages' and came
  in with the merge.
- new-stages moved by two commits during the round (Highmark's re-bake `8082e99a`, beta-content.js `c3e7f7f3`):
  merged again at `66cfe6ed`, no conflicts.

## 1. What I built, item by item against the brief and the user's words

### Item 4a first (LEAD-NOTES: "the art phase's first commit"): superJumpLanding — `b9c6208f`
`StageEras.superJumpLanding(a, s)` (the registry's charge → flight hook): if the era piece under the landing is absent
at touchdown and the floor then left is water or a bare roof, the landing moves to the nearest node (≤ 12 m) whose floor
stands at touchdown and that is valid in the era the jump goes to (valid in the era in force as well first — the
rescue's own order); none: the jumper's pad. `_floorAtT` reads the floor among the blocks standing at stage time t.
`tests/eras-jump.js 'sjland'` runs the reviewer's probe (Practice rewind; bridge-2, bridge-3, garden-11; touchdown 0.3 s
after the flip): with the hook 3/3 alive on the punt, one redirect each; the control with the hook off 3/3 splat.

### Item 1 — three looks of the same streets ("old trams and buildings and design" → today → "super futuristic")
**The level art** (`src/world/stages/bluestone/levelart.js`, new, 1,205 lines; `LAYOUT.levelArt` / `levelArtOf`).
Every block carries `aArt = (style, ±(param + 1))` through the era engine's `level.geomAttrs` (the sign is the half:
Bravo's twins are drawn in Alpha's frame). The era module splices the art's fragment chunk **between** its own two
halves: the era bit (`eraOneHot`: shared surfaces by their side of the front, era pieces by their own era) and the
re-skins first, then the art paints the bare surface, then the era's tint, the warning's sepia flicker, the done pulse
and the front's cut act on what it painted. Everything is under the ink; no geometry, collider or paint cell changes.
- **Buildings** (DESIGN §5.1; 13 entries in `BLDS`: family, bays, storeys, wall top, plinth, street fronts): a bluestone
  plinth course, string courses and a cornice line in every era; per era —
  - the **1880s**: timber shopfronts (panelled stall risers, small panes in slender bars, gilt-lettered fascias on
    green / maroon / navy), sash windows in four lights lit by gas at dusk, the GPO's rusticated ground floor with
    arched windows and keystones, the Royal Arcade **under construction** (its Swimston front in timber hoardings with
    bill posters and the GRAND OPENING 1889 banner, its upper walls raw brick in a scaffold of poles and ledgers, its
    floor boards and builders' dust), the viaduct's arches as **stables with boarded doors** and bills pasted on its
    piers, the Boathouse's green-and-cream rowing shed with boat doors;
  - **TODAY**: plate glass in slim dark frames with goods on shelves, tiled stall risers, painted fascias with sign
    panels, the hotel repainted cream and ochre, the arcade's mosaic floor (black and white diamonds, a red border, brass
    stars), blind arcading with the shops' name panels, tags and gig posters in the lanes, the Boathouse café's windows;
  - the **3000s**: pearl glass shopfronts with their interiors (light shelves, a display, planting), white-gold light
    seams at the string courses, cornices and corners, the Customs House's farm wall and storey seams, **living walls**
    (planting modules in pearl frames) on the piers, the columns, the arcade and the lanes, the Boathouse as a glass
    pavilion (fix round 1: until then a flat white wall with a faint grid — now clear glazing between mullions with the
    rowing club's room inside).
- **Cover** (every cover block: crates, bins, bollard blocks, troughs, benches, planters, ring beds, carts, the fountain,
  the statue plinth, the café tables, the museum's coal bin and buffer stop, mooring posts, the bike dock): each its own
  material and trim per era — ash barrels / green wheelie bins / white recycling pods; a granite mounting block with
  hitching rings / a slatted bench with bike hoops / a pearl bench with a moss seat; a costermonger's barrow of produce /
  an espresso cart / a hover cart; a horse trough with water / planted / a light planter; flower beds in cast-iron
  edging / grasses and lilies / white flowers round a light line; the 3000s' street furniture one pearl family (shadow
  gap, light at the foot, fluted faces, an engraved roundel, a moss or oak seat).
- **Small structures**: phone kiosks (unchanged in every era: Tartar's), ticket booths (timber / glass with a lit info
  screen / smart glass with the timetable in light), the poster column (theatre bills / gig posters / light adverts),
  the cab shelters, news kiosk, tram shelter, ferry office, boat shed and ferryman's box (timber huts with fascias,
  windows and doors per era), the goods wagon (V.R. timber / the heritage siding's red), the 1880s produce stacks, the grip
  car, the arcade's kiosk and flower stall (stacked bricks and lime sacks → a newsagent and buckets of flowers → a pearl
  kiosk and a plant stall).
- **Streets**: bluestone kerbstones and gutters along Swimston's carriageway, dish drains down Hoki and Degrayling Lanes,
  the **tram tracks per era** on both lines (cable slot rails → grooved rails with lane lines and a yellow no-standing
  line → a pale light-rail guideway with a white-gold line), a zebra crossing TODAY, light lines in the 3000s; mural 10
  (the forecourt's turntable ring and the depot tracks) and mural 5 (the concourse's inlaid dial) as floor art.
- **The station**: the columns' sandstone pedestals (moulded, panelled), the iron shafts fluted green (1880s) / cream and
  gold (TODAY) / white with living walls and lit flutes (3000s), the drum's render and lettering band per era, the clock
  beam.
- **Light**: windows lit at dusk (gas-warm / warm white / pearl), the 3000s' seams on their own brighter accumulator, lamp
  pools on the floors under the six lamp spots in each era's lamp colour.

**The dressing** (`kit.js`, `arch.js`, `dress.js` new; `props.js` placements; ≤ 5 materials per era mask, rule 40 —
eras-look 7: `metal`, `wood`, `gloss`, `glow`, `rubber`; era 3 since fix round 1: `gloss`, `glow`, `metal`, `rubber`, `glass`):
**Commander Tartar** (fix round 1: the cream-and-brass cradle telephone, above), the station's iron (capitals, the eight iron arches under the
drum, the drum's cornice and pilasters), the **dome per era** (fresh copper with gilt ribs / weathered verdigris / white
under the lattice of light to 22 m), **FLOUNDERS STREET STATION on the drum in every era's lettering** (gilt / gold lit at
dusk / letters of light), the **clock row per era** (timber cases with Roman numerals / lit opal dials / rings of light)
with the destination plates (INKOPOLIS, THE CAPE, SALTWATER, NORTH QUAY, KELP HILL), cornices with dentils and coped
parapets on every building, the GPO's balustrade and **its clock on the parapet under the dome's line** (DESIGN §8.3),
the hotel's pediment (1868) and urns, the buildings' words per era (POST OFFICE / GPO · SHOPS / THE G.P.O. GARDENS;
YOUNG & JACKFISH, HOTEL, SKY HOTEL; OPENING 1889 / ROYAL ARCADE; H.M. CUSTOMS · BONDED / CUSTOMS HOUSE · GALLERY ·
LOFTS / FARM 03 · VERTICAL FARM; CABLE TRAMWAY ENGINE HOUSE 1885 / TRAM MUSEUM · DEPOT / FLOAT-TRAM DOCK; ROWING CLUB /
BOATHOUSE CAFE / TIDE PAVILION), the rooftops per era (the arcade's ROYAL ARCADE frame and catenary gantries and a big
screen TODAY; the planted pergola of light, the maglev tube, the Customs House's sky-bridge and farm, the chimney's beam
in the 3000s; DESIGN §5.2's towers and spires kept), the arcade's iron-and-glass vault (half glazed under builders'
planks in the 1880s) and the **striker clock with its two fish-folk giants** over the north mouth, the Young &
Jackfish's iron lace (frieze and post brackets), enamel street plates (SWIMSTON ST, CUSTOMS LANE, HOKI LANE, DEGRAYLING
LANE, FLOUNDERS ST, PROW PLACE, THE QUAY), the kiosks' TELEPHONE plates and domes, hanging shop signs per era (carved
emblems / lit blade signs / light panels), **lamps per era** on the six shared spots (a fluted gas lamp with a square
lantern / a heritage street light / a white light mast with a ring of light), wall lamps in the lanes per era, a railing
for every rail collider by kind (iron lace, gallery rail, timber, rope, the Iron Bridge's lattice TODAY and glass in the
3000s, glass on the Halo and the stairs — fix round 1: clear panels between pearl posts; they were opaque slabs), the 1880s' telephone wires on roof poles and TODAY's tram catenary on span
wires with rosettes, planting per era on every roof-top planter, the 3000s' floating café pods over Degrayling Lane and
drones over Swimston, cast-iron bollards on the mooring blocks, rowing eights on the Boathouse's racks.

**The backdrop** (`backdrop.js`): one city mesh per era with the far scenery's own facade shader (HZ_CITY: window rows by
day, lit windows at dusk) plus one plain set (≤ 2 draw calls a set; the cap is 6); the 1880s' terraces, cathedral, shot
tower, exhibition dome, gasometers, smoking chimneys, tall ships and a paddle steamer; TODAY's glass towers, the gold
crown, the shot tower's cone, the lattice spire, stadium lights and an observation wheel; the 3000s' arcologies with
hanging gardens and sky-bridges, the bells over the shot tower and the dome, floating gardens, the sea wall across the
river's mouths, the orbital ring's arc and the storm bank. The city now stands on land (north and south of the river,
banks east and west, quay walls; nothing in the channel) — before, the boxes floated in the water (seen on the first
stage card). Fix round 2: the land dressed (stone promenades with avenues of trees along the quays, parks, streets), pitched
roofs on the 1880s terraces, wharf sheds (1880s) and apartments (TODAY) on the river banks, the tall ships under sail.

**Surfaces** (`surfaces.js`, the three reserved slots): `bluestone` basalt pitchers (225 × 112 mm, vesicles, polished
crowns, gritty joints — the constant), `granite` road setts (the 1880s carriageways; eras.remap keeps asphalt / pavers),
`sandstone` coursed ashlar with a drafted margin and batting (on walls; flags on tops), tinted by each block's colour so
the Customs House, the engine house and the viaduct read as bluestone ashlar.

**Proof (item 1).** The same camera in all three eras at the eight places, day and dusk (`out/art/places-*`, sheets
`sheet-places-{a,b}-{day,dusk}.jpg`); `tests/eras-look.js` part 5 (a): at four places the facades render differently in
every era (mean change between eras 12.6–88.8/255); the sweep in each era (below).

### Item 2 — the Halyard bar everywhere (the sweep in each era, day and dusk)
- Run on this Mac first (eras 1, 2, 3 by day, `scratchpad` overviews) — what they showed was fixed: the Customs House
  had shopfronts (now civic arches only), the 1880s stairs had TODAY's yellow nosings (iron / stone treads now), flat
  ring beds (flower beds), a purple fountain (granite), the arcade's kiosk and flower stall undressed, the ferry office
  bare above its windows (a fascia and a door), the rowing racks bare (eights), the 3000s' cover were bare white boxes
  (the pearl family), green blotches for gardens (living-wall modules), 28 grid lines drawn inverted (see §6).
- The final sweeps on the Mac mini (JOB-9 by day, JOB-10 at dusk, eras 1–3; 511 / 523 / 582 views of 155 / 157 / 171
  clusters; the clusters with no eye-level view are the overhead or absent pieces: the drum, the dome, the lantern, the
  clock beam, the turret, the arcade's roof, the chimney, and the pieces absent in that era) came back as 30 overview
  pages (`tools/botlab/jobs/batch5/bluestone/out/sweep/{day,dusk}/`, each cluster's first view, 35 per page). Fixed from
  them: the rowing eights stood upright like bottles; the 3000s' ticket booths and arcade kiosk were blank white (smart
  glass with the timetable in light). Bravo's twins: JOB-11 (§4).
- Signage, iron lace, bluestone kerbs, the station's clocks and dome per era, FLOUNDERS STREET STATION on the drum in
  every era's lettering: item 1's list.

### Item 3 — the jump's look
- **The clean sweeping edge** (`eraFx.js`): the 20 cm block dissolve is gone. During a live jump an era piece of either
  era stays up and each fragment takes its era from its own side of the front — level pieces, era props and their
  shadows (the depth material discards by the front too) — so one line rewrites shared facades, era pieces and props
  together, with the Roman-numeral curtain riding it. A frozen still keeps each piece whole on its group's side (the
  engine's stage-art rule). Proof: eras-look part 5 (c): points on the Degrayling crates' top, the front held through
  their middle: drawn exactly beyond the front (2.1 % off, all on the line's pixels).
- The holograms, the wire beads, the time-lapse sky: the engine's, unchanged; the **wire pulses now run along real
  wires** (Tartar's wires: `levelart.js` WIRES — from the drum to the parapets and roof poles: up Swimston, Prow Place and
  Hoki Lane, the quay, the punt crossing, the knee's river walk; `eras.pulses` follow them; black wire in the 1880s and
  TODAY, a light filament in the 3000s).
- Pictures: `out/art/jump{1,2}-{swimston,knee}-{J-10,J+0,J+1.5,J+3,done+1}-day.jpg` and their sheets; the stage-art
  cards (`out/art/card-day-1to2-r30.jpg`, `card-dusk-2to3-r30.jpg`; installed as `assets/stages/bluestone-{day,dusk}
  [-sm].webp`; re-rendered at fix round 2, `out/fix2/cards/`): day is jump 1 frozen at r 30 (TODAY inside the curtain, the 1880s outside), dusk jump 2 (the 3000s
  inside — the Halo, the white dome under its lattice, the glass stairs — TODAY outside).

### Item 4 — the engine's art-phase list
1. superJumpLanding: above.
2. **Lamps per era** (ENGINE rule 42): `decor.lamps` holds six spots per half (DESIGN §5.7's spots were drawn for the X —
   four stand in the river or on a walkable deck on the Z — so each now stands in a roof-top planter where the street
   needs light); the era module sets the decor glass's light from `eras.look[e].lamps` and blends it through the
   time-lapse; the decor's iron bodies are hidden (each era's own lamp props stand on the spots, built round the decor's
   light). eras-look part 5 (d).
3. **Tartar rings once in the intro fly-in** (DESIGN §3.5): at 0.7 s into the intro (the ring's look runs on the intro's
   own clock; `stats.introRing`). eras-look part 5 (e).
4. **The sepia flicker pixel check**: first strengthened to 45 % film tone (2.45/255 — the review: still unreadable);
   fix round 1: full sepia at the warning's peak under a ±20–25 % projector flicker, the 1880s' paper on shared walls
   flickering too; eras-look (b) ≥ 8/255 over the vanishing pieces' pixels: 8.62, the hoardings 6.25, the street 0.
5. **Rule 22's accept text** reads the measured 3.75 m.
6. **Every jump picture re-shot** with `eras-shots2.cjs` (`out/engine/`, the current HUD): §4.

### Item 5 — play geometry frozen; the bake; performance
- **No collider, no layout geometry change.** check-maps every variant in every era: the same piece counts as after the
  merge (712 / 706 / 712 / 762 / 710; per era 568 / 590 / 700 …); the union nav graph identical before and after the art
  (5,952 nodes, per-era valid 4,808 / 4,958 / 5,844, 36,602 edges); cover-map floorCells 5,006 / 5,166 / 5,688, within
  5 m 99.6 / 99.6 / 99.5 %, largest open circle 7 m (DESIGN §8.8's numbers); spawn → mid 6.13 / 6.46 s every era;
  climb-audit 144 climbs, 0 barred, every era (the union graph's: since the engine, `?era=n` no longer filters the
  layout, so the blockout's 130 / 130 / 144 is the union's 144 in each); tower-check 73.99 / 73.99 m, no holes,
  clearance clean, both rides a knockout, every era. Dressing on faces stays within 8.5 cm; nothing on a walkable top
  (lamps and planting stand on roof-top planters, poles on roof tops; overhead pieces ≥ 2.6 m over a route).
- **The nine-pass bake** (Mac mini JOB-7: `bluestone`, `bluestone.tower`, `bluestone.boss`, era 1/2/3 into R/G/B): the
  three PNGs came back **byte-identical** to the committed ones (the art adds no collider; the layout hashes 22885,
  506dab2b, d472b6af unchanged), so assets/lightmaps is unchanged; stage-audit with the bakes: turf / zones / tower ×
  eras 1–3 and boss era 2 all full ("lightmap applied").
- **Performance against Halyard per era** (the reviewer's fixed-view probe perf6.js, a fresh default profile, day and
  dusk, 3 runs alternating; medians, Bluestone ÷ Halyard). At fix round 1's head (Mac mini JOB-12, `7ac4bf62`):

  | | calls | triangles | cpuRender |
  |---|---|---|---|
  | day e1 / e2 / e3 | ×0.77 / ×0.81 / ×0.79 | ×0.37 / ×0.36 / ×0.37 | ×0.77 / ×0.81 / ×0.86 |
  | dusk e1 / e2 / e3 | ×0.93 / ×0.95 / ×0.86 | ×0.37 / ×0.37 / ×0.38 | ×0.83 / ×0.85 / ×0.87 |

  (Halyard: 245–267 calls, 3.27–3.33 M triangles, 8.12–8.19 ms; the art phase's JOB-8 measured calls ×0.83–0.90,
  cpuRender ×0.79–0.84. Fix round 2, JOB-25: calls ×0.83–0.95, triangles ×0.39–0.45, cpuRender ×0.73–0.86.) The GPU's own frame time: fix round 1's JOB-15 (§ fix round 1, issue 7). eras-jump 'frames' on
  the Mac mini ×3 at this head: the jump frame's 32–34 ms is the worst, nothing over 13 ms after done.

## 2. Decisions where the brief left a gap (for the lead)
1. **The art lives mostly in the level shader** (under the ink, per block and per era), not in props: it is the only way
   every face changes at street level along the front's line without a collider, a draw call or a triangle per face.
   Props carry what must stand off a face (signs, lamps, wires, iron, the dome).
2. **The level art goes between the era chunk's two halves** (`eraLevelExt(U, grate, art)`), so the era tint, the
   flicker, the done pulse and the cut act on painted facades (they were overwritten when the art ran after them).
3. **The clean edge for era pieces is per fragment during a live jump**; collision still flips per group at r_g (the
   visual and the collider differ by at most half a group, ≤ 4 m, ≤ 0.16 s at 25 m/s — the 0.3 s dissolve's own window).
   A frozen still keeps the per-group rule.
4. **The sepia flicker strengthened** to 45 % film tone and a ±7 % brightness flicker (it was invisible on warm pieces).
5. **Lamp spots moved onto the Z** (DESIGN §5.7's were the X's): six roof-top planters per half.
6. **Murals 5 and 10 are floor art** in the shader, not atlas murals (no layout field added; the eras.murals entries
   stay).
7. **Tartar's wires**: five per half from the drum, anchored on parapets and roof poles at ≥ 4.5 m over routes; the
   pulses follow them in every era (a light filament in the 3000s).
8. **The backdrop city stands on land**: the river runs east–west through the arena's corners; land north and south,
   banks east and west.
9. **The stage cards** are installed (`assets/stages/bluestone-*.webp`, as the other stages'); the stage keeps its BETA
   badge. Fix round 1 re-rendered both.
10. (fix round 1) **Rooms behind windows by interior mapping in the level shader** — no geometry, no draw call, a room
   per pane that moves with the view; the trades are assigned in order along the arcade (a chocolatier, a toy shop, a
   barber, a café, books, a florist, a clothier), elsewhere by a hash.
11. (fix round 1) **The glass rails get their own transparent era bucket** ('glass', built by the era module): era 3's
   props now use gloss, glow, metal, rubber and glass (5); no other era uses glass.
12. (fix round 1) **Tartar hangs by a short coiled cord from the drum's ceiling** (y 8: the drum is solid 8–10, so
   DESIGN's 7 m cord to the crown cannot be seen); his bells hang under him (the face the circus floor sees), the cord
   he hangs by is set behind the handset so the pickup clears it; the pickup lifts the handset 0.16 m (not 0.45).
13. (fix round 1) **The floating garden's 2.6 m piece is drawn as a glasshouse** without changing its tag or collider:
   `levelArtOf` picks `garden-planter` blocks taller than 2 m; its planting bed on top is removed.
14. (fix round 1) **The dusk palette per era** (DESIGN §5.6 / §5.7 gave the 1880s' colours; TODAY's pink-violet and the
   3000s' violet dusk are mine, with pale key lights so no era paints the facades orange).

15. (fix round 2) **The dusk palette's fill per era**: the hues of fix round 1 kept, the hemisphere fill and environment
   raised and a per-era exposure (1880s 1.2, TODAY 1.08) until the 'mid' preset reads ≥ 40/255 like Halyard's; TODAY's env
   held at 0.75 (more mirrored the pink-violet sky into the streets as Grape-like purple). The 3000s dusk neutral lilac-grey
   with a warm white key, a white-gold era tint and warm pale paving (Cobalt contrast).
16. (fix round 2) **The dusk check's threshold in eras-look (g) is 34 in the page's own frame** (1512 × 945, the theme switched
   in place), which reads ~4 under shoot.cjs's 1600 × 900 shot of a match started at dusk (the review's ≥ 40 acceptance is
   measured there: 43.5 / 47.7 / 49.9).
17. (fix round 2) **The float-tram's glass hides an opaque partition**: it is cover; clear glass all through would show
   players behind it (the collider blocks shots and ink either way).
18. (fix round 2) **The 3000s furniture and the statue plinth stay level art** (their tops are walkable: no canopy, parasol
   or statue may stand on them; the wreath is the one prop, within 8 cm of a face). The plinth is a monument with a relief
   per era, not a statue.
19. (fix round 2) **The wharf decks' timber rails change per era** (timber / painted steel / glass: a new `steel` kind), and
   the Customs House's 3000s rooftop is DESIGN §5.2's vertical farm instead of a spire (the sky-bridge re-anchored to it).
20. (fix round 2) **The GPU cut**: static level programs per era at rest (four level programs compiled at load), a depth
   prepass at rest, the shared level shader's noise / coping computed only where read (`levelMaterial.js`, the same
   picture), no hex anti-tiling on Bluestone's level. The gate is measured by throughput (the lead's ruling).

## 3. Online and bots
- **Online:** nothing new crosses the wire. The art is a pure function of the era state each screen already derives from
  the shared stage clock (the level shader's era bit, the era props' buckets, the backdrop sets, the lamps' colour);
  superJumpLanding runs on the jumper's own screen at launch and the existing 'superjump' record carries the moved
  landing to every screen (as the lava's does). No record, no field added; docs/NET.md unchanged.
- **Bots:** no nav input changed (the union graph is identical); the bots' danger layer, pre-positioning and fresh-ground
  goals are the engine's. Matches: §4.

## 4. Tests, pictures, balance
**Fix round 2:** § fix round 2, "The round's tests" (local, and the Mac mini's JOB-20 … JOB-26: the suite, the sweeps by
day and at dusk, the bake and audits, online, perf6, the GPU by throughput). Earlier rounds below.
**Local (this Mac, shared, one Electron at a time; `local-logs/art/`):** eras-static 23/23; eras-world 12/12, 7/7, 3/3
(part 5: the other stages build with no era world); eras-look 16/16 (with part 5 (a)–(d)), then part 5 again with (e) the intro ring: 5/5; eras-jump first 1/1, sched/flip/fall/shove 8/8, rescue/sjland/device/zip 7/7, guard/fx 3/3,
frames 4/4, sky/freeze/modes 6/6; eras-hud 12/12; eras-modes 6/6; stage-mods 36/36; world-build halyard 5/5, bluestone
5/5; check-maps every stage (only Halyard's old 25.7° ramp, as before) and every Bluestone variant in every era ok;
climb-audit / cover-map / spawn-mid 1/1 each in every era; tower-check clean in every era.
**Bot matches (local, at the art's head; `local-logs/art/match-*.txt`), the ERAS lines clean in both:**
- Turf War 3:00: `ERAS shoves 0 rescues 0 flips 52 | at a flip: on a vanishing top 0, inside an appearing piece 0 | in an
  appearing box before its flip 0 bot-s | splats by a jump 0 | era 3, started in era 1, 2 jumps`; stuck 0 %, no episode
  over 5 s; turf 34.4 / 22.8 %; new ground within 30 s: jump 1 2/8, jump 2 5/8 (median 9.9 s).
- Zone Control 5:00: the same ERAS line (shoves 0, rescues 0, 52 flips, 0 on a vanishing top or in an appearing piece,
  0 splats by a jump); stuck 0.4 % (0.9 % with holds on purpose), no episode over 5 s; Bravo on time, 57 – 57 (penalty);
  new ground within 30 s: jump 1 1/8, jump 2 5/8 (the engine's issue 7, the balance pass's lever).
**Mac mini:** JOB-7 (the bake, stage-audit per mode and era: all full; lightmaps.js 3/4 — Highmark's worlds unlit at that
head, since fixed by the second merge with its re-bake), JOB-8 (perf, above), JOB-9 / JOB-10 (the sweeps), JOB-11
(Bravo's twins by day in eras 1–3: the same view and cluster counts as Alpha's, console 0, 15 pages under `out/sweep/twin/`).
**Pictures (all JPEG < 300 KB except the Mac mini's sweep pages ≤ 1 MB):** `stages/bluestone/out/art/` — places
(8 × 3 eras × day/dusk) and their four sheets, the jump sequences (2 jumps × 2 views × 5 moments) and their sheets, the
two cards; `bluestone/out/sweep/{day,dusk}/` (30 pages); `stages/bluestone/out/engine/` — 35 pictures re-shot with eras-shots2.cjs at the art's head (the run's last section, the lightmap probe, throws on a duplicate `const S` in that old probe and the harness ends on its watchdog after every picture is written; not fixed: scratch).
Looked at: every places sheet, both jump sheets, both cards, the engine's pulses picture, the sweep pages e1 day 1–5,
e2 day 1 and 3, e3 day 1 and 3, e1 dusk 1, e3 dusk 2, the twins' e2 day 3 (and the three local day sweeps' full
overviews before the fixes). Not looked at one by one: the other 18 Mac mini pages and 14 twin pages.
**Fix round 1:** on the Mac mini at `7ac4bf62` (JOB-12): eras-jump first 1/1 ×3, frames 4/4 ×3, the GPU probe 9/9,
eras-hud 12/12 ×3, the whole art-tests.sh suite (eras-static 23/23, eras-world 12/12, 7/7, 3/3, eras-jump a–e 8/8, 7/7,
3/3, 4/4, 6/6, eras-hud 12/12, eras-modes 6/6, stage-mods 36/36, world-build 5/5 ×2, climb-audit / cover-map / spawn-mid
per era 1/1, tower-check clean per era), eras-bake 3/3, stage-audit turf e1–e3 "lightmap applied (not stale)";
eras-look 17/18 there — 12c, the mural masks, fixed in `0f2ad377` and 18/18 locally at the head. Locally at the head:
eras-look 18/18, eras-static 23/23, eras-jump guard/fx 3/3, sky/freeze/modes 6/6, eras-modes 6/6, eras-hud 12/12 ×3,
check-maps identical to the reviewed head; a Turf War 3:00 and a Zone Control 5:00 at dusk with clean ERAS lines and
console 0 (§ fix round 1, issue 8). Sweeps: JOB-13 / JOB-14 (§ fix round 1). Pictures: `out/fix1/`.
**Balance:** none run (the consolidated pass's); the art changes no play.

## 5. Commits; files
**Code:** `b9c6208f` (superJumpLanding + eras-jump 'sjland'), `f6b3407e` (the first art pass: levelart, kit, arch, dress,
surfaces, backdrop, layout, eras.js hooks, era prop colours), `d9e60328` (the clean edge, the flicker, the art between the
era halves, Tartar's wires, the 3000s' walls and furniture, land under the backdrop; eras-look part 5), `8d5c45a1` (28
grid lines un-inverted), `974f12e7`, `ad2fa3cf` (from the sweeps), `4edc9d9d` (the stage cards), `343c6919` (eras-look (e), the STAGE-MODS row).
**Merges:** `1150bf38`, `66cfe6ed` (new-stages); `269d5234` and later merges of `botlab-b5-bluestone` (the Mac mini's results).
**Fix round 1:** `f122b1ba` (the dusk looks, eras-look (f)), `dec4ac74` (the glass, the undersides), `71297b01` (Tartar),
`6d016212`, `ffd9dd73`, `5d6ae632`, `234383a8` (rooms behind the glass, the pavilion, the glasshouse, the 3000s' small
structures, the huts and booths, the boat doors), `460b305c`, `0f2ad377` (the hotel per era, the umbrellas, Hoki Lane's
light), `5bd102f2` (the warning's old film, eras-look (b)), `ca80d0b6` (eras-hud, EraHud's size watch), `df8489ee`
(Tartar's pickup, eras-jump 'fx'), `97cc76f4`, `4b5e2fc6`, `f1896455`, `4616da47`, `616c3480` (from the round's sweeps:
the troughs and coal bin, the boat doors, the engine hall, the civic arches, the 3000s' arches), `f2972104` (the room
trace only behind panes), `4a112ad4`, `0aeea997` (the cards); scratch: JOB-12 … JOB-15, their results, `c1023ecf` and the
later picture commits, this report.
**Scratch:** `3376402e` (tools), `7fcb79cf` (pictures), `5f000a2d` (the engine pictures, the logs), JOB-7 … JOB-11 and
their results, this report.
**Fix round 2:** `4f34e405`, `2d4f7a6b`, `a85f6179`, `f351342c`, `29705647`, `1779f17c`, `0ffc37c6`, `dbe15f36`, `d5077600`;
scratch JOB-20 … JOB-26, `fc4f5227`, `fd514118`, `c6a310f8`, this report.
**Shared files: `src/world/levelMaterial.js` since fix round 2** (4 lines tagged `[b5-bluestone]`, the same picture on every
stage); before it none. Every other change is in the stage's own folder (`src/world/stages/bluestone/*`), its module (`src/game/
eras.js`, `src/fx/eraFx.js`), its tests (`tools/botlab/tests/eras-look.js`, `eras-jump.js`, fix round 1 also
`eras-hud.js`), `assets/stages/bluestone-*`
and one doc row (`docs/STAGE-MODS.md` H8c: the level-art splice). For the integrator: the level program key on Bluestone
is now `inkwave-level-v8-eras-bsart` (eras-look accepts it).

## 6. Unfinished, flaky or uncertain
- **The end-of-match beat** (DESIGN §3.10: the dead future, "…So that is how it ends.", the inward rewind, "Returning to
  the Professor.") is not built — not on the brief's list; still the lead's to keep or cut.
- **Not done from the engine's "left to the art pass" list:** jump 2's hexagonal-shard curtain (the curtain is the
  engine's, pearl in jump 2), era ambiences (sound), a check of the curtain's brass foot against Tangerine ink; the tram
  still waits at its stop (no timetable).
- **Dusk glass:** fixed in fix round 1 (rooms behind the shops, booths and huts).
- **The sweep pages** I did not look at one by one: 18 of the 30 Mac mini pages and 14 of the 15 twin pages.
- **The 28 inverted grid lines** (fixed in `8d5c45a1`) mean the earliest local pictures in the scratchpad show darker
  joints than the stage has; the committed pictures are after the fix.
- **Frame time:** repeated on the quiet Mac mini at fix round 1's head (JOB-12): the jump frame 32–34 ms, nothing after
  done over 13 ms, ×3.
- **(fix round 2) GPU time — closed by the lead's ruling:** the ×1.4–1.9 of fix round 1 was the timer query's, not the
  GPU's (fix round 2, issue 1); by throughput Bluestone is ×0.85–0.95 Halyard at fix round 2's cut, ×0.95–1.03 before it.
  The timer's mechanism on WebGL-over-Metal is not fully explained (it reads queueing behind earlier GPU work: an idle gap
  before each frame halves it); gpu-time.sh is no longer a gate method.
- **(fix round 1) Not built, by the brief:** the end-of-match beat (§3.10), the tram's timetable, the bots' fresh-ground
  goal on jump 1 (the balance pass) — review issue 8; jump 2's hexagonal-shard curtain; era ambiences.
- **(fix round 1) Tartar's coiled cord** is short (from the drum's ceiling at y 8, which the drum's solid 8–10 m hides
  above); DESIGN's 7 m cord to the crown cannot be seen from play.
- **(fix round 1) Upper-floor windows** still light as flat warm panes at dusk (a deliberate city-at-night read; the
  shopfronts, booths, huts, civic arches and the engine hall have rooms).
- **(fix round 1) eras-jump 'first'** failed once locally at load 34 (a 28 ms warning frame, the callout's DOM; no shader
  compiled) and passed on the re-run, ×3 on the Mac mini (JOB-12) and ×2 at the final head (JOB-16).
- **(fix round 1) The jump frame's margin:** at the final code its worst frame is 30–42 ms (JOB-16 / JOB-17), against
  13–34 at JOB-12's head — the later rooms (huts, booths, civic arches, engine hall) cost the jump frame ~5–15 ms; 'frames'
  passed 8 of 9 runs, one 3/4 inside JOB-16's suite with the failing check not returned. Lever if the lead wants the
  margin back: drop the rooms from the small structures (keep the shopfronts', the pavilion's and the glasshouse's), or
  one room path instead of eleven inlined calls.
- **Climb-audit 144 vs DESIGN §8.8's 130 in eras 1–2:** the audit now counts the union graph in every era (unchanged by
  the art); not a regression.
- **(fix round 2) eras-jump 'frames'**: one run in four on the Mac mini still meets a single stall of 380–420 ms early in the
  jump (J + 0.85–0.93) with the era update and the render both under 2 ms — outside the stage's code as measured, the same
  as JOB-16's before this round; not explained. Every other frame of the jump ≤ 36 ms.
- **(fix round 2) eras-jump 'first' locally** failed once at load 10–18 on its 10 ms bound for the warning frame's era
  update (12.8 ms: the callout's DOM, audio, the ring; no program compiled); on the quiet Mac mini 1/1 ×4.
- **(fix round 2) The cards** read as a city on land now, but not as Halyard's painted skyline: the art camera looks down
  into the city, so the backdrop is roofs, trees and quays rather than a horizon (DESIGN §5.8's camera kept).
- **(fix round 2) TODAY's river at dusk** mirrors the pink-violet sky strongly (Grape-like background 10 %, Halyard 16 %);
  the Boathouse deck looking west shows a bright sun glint on its planks at dusk in the 1880s (the key raised to 3.5).
- **(fix round 2) Left as they were in the 3000s:** the bike dock and the benches (the pearl family with moss seats), the
  mooring posts (bluestone with iron bollards in every era), the phone kiosks (Tartar's, by design).
- **(fix round 2) Review issue 8** (the end-of-match beat, the tram's timetable, the bots' fresh-ground lever): the lead's.
- The stage stays BETA until the lead accepts the art.
