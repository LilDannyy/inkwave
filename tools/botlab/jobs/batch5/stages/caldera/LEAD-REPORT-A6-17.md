# A6.17: the stone's 3 s, the Ink Jet's hover, the Mitts' cross on the lava (builder report, Opus, 2026-12-24)

> **LEAD, 2026-12-24 01:25: item 2 of this report (the Ink Jet's hover, commits 584c6079 and bc402a90) was REVERTED by the lead.**
> Ruling 31 is withdrawn (ruling 33 in `LEAD-ORDER-A6-17.md`): `src/game/specials.js` is 799f4950's again. Items 1 and 3 stand.
> Read every line about the hover below as history. The fixed-camera comparison of Halyard's cross is `out/a6-17/ha-sea0-mark.png`, `ha-sea1-mark.png` against `hb-sea0-mark.png`, `hb-sea1-mark.png`.

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-ret`, branch `b5-caldera-a6-14` (pushed to `fork`).
Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-17/` ("S/"). "Before" is 799f4950.

| commit | what |
|---|---|
| 019c190a | item 1: `src/game/lava.js`, `_landLost` |
| 584c6079 | item 2: `src/game/specials.js`, the hover by ruling 31 as written |
| 0a7ffdbb | item 3: `src/game/kits/mitts.js`, the preview's cross |
| bc402a90 | item 2, a second commit: one exception to ruling 31, **please rule on it** (next section) |

## To rule on: ruling 31 as written dropped kids into the lava
`end()` in `specials.js` flies a kid home only if it is more than 2.5 m from its return place. With the hover left at the
take-off height, a kid set off on Organ L's rim in the rise hangs only about 1.5 m over the risen top. If it drifts 0.4 to 1 m
off the rim, it is within 2.5 m, gets no flight home, and falls into the lake.
- Organ L and its twin, set off on the rim at 34 to 38 s, held 0.4 to 1.8 m outside it (`a6-17-rim.js`, 900 returns):
  **0 dead at 799f4950, 124 dead with ruling 31 as written (584c6079), 0 dead now** (`S/rim-799.log`, `rim-after.log`, `rim-fix.log`).
- The mend is in the same place, where the hover reads the height: within 3.2 m (across) of a return place that has risen above
  the take-off height, the kid hovers at least 3.2 m over that place. Further out over the lake ruling 31 holds to the letter.
  On a top that does not move, and on every other stage, the line does nothing.
- The other way is to drop the exception and change the 2.5 m test in `end()`. That is outside the three places, so I left it.
- 632 random flights round Organ L (`a6-17-drift.js`): all fly home, 0 dead, before and now.

## Item 1, the stone (ruling 27): 1.5 s is 3 s
Zipline set off at 62.6 to 68.6 on all 14 stones, watched 4 s after landing, kid idle (196 returns; my second spot on the
stone may differ from the reviewer's, so the before-count is 66 where the review has 60):

| | before | after |
|---|---|---|
| burnt within 4 s of landing | 66 | 28 |
| the soonest after touchdown | 1.55 s | **3.32 s** |
| sent to a dry node | 130 | 168 |

Stones set, Ink Jet, 896 returns: 0 deaths; 616 go to a dry node (504 in the review's run at 799f4950). Fuzz, three seeds (482, 489, 476
returns): 0 deaths. Its second line still says FAIL: those are the hops over an ordinary floor noted in the order.

## Item 2, the hover (ruling 31)
`hoverY` is kept at the jet's start and read by the hover. No other code reads `origin.y` for a height; the Zipline has no hover.
Flown out over the lake, height after 6 s (`hover.js`):

| set off | eeda2456 | 799f4950 | now |
|---|---|---|---|
| Organ L at 37 | 6.33 | 8.14 | 6.33 |
| Organ L at 69 | 8.44 | 7.39 | 8.44 |
| race5 at 71 | 5.00 | 3.81 | 5.00 |

All six rows equal eeda2456's in every second printed. Organ set: 1128 of 1128 on the top.

Seeded 200 s Turf Wars, everybody on the Ink Jet, per-frame hash against 799f4950: Halyard identical on 3 of 3 seeds. Caldera identical
on seeds 101 and 202, where no jet was set off on an Organ or a stone. On seed 303 it first differs at frame 8170, 14 frames after a bot's jet
set off on Organ A's twin (stage time 131.7). A jet on Organ L's twin at 51, earlier in that match, changed nothing: the top stood still. 0 lava deaths.

## Item 3, the cross (ruling 32)
- On a stage's own liquid there is now a second mesh, `prevXL`: the red cross with a white and a dark edge. It is drawn without a
  depth test, leans up toward the camera, and keeps its size on the screen from 14 m on.
- The first try (facing the camera, almost twice as large) looked like a sticker on the screen; I made it smaller and laid it back.
- I looked at all five lava views, `out/a6-17/mitts-cross-before-after.jpg` (left before, right after): island at LOW (it was hidden behind the
  Casting Floor), bank at LOW, lake at HIGH, bank at HIGH, and from Organ L's top at HIGH (16.4 m from the kid, 21.5 m from the camera). It
  is seen at once in each.
- The sea keeps `prevX`, its mesh and material untouched. Two game screenshots can't be compared directly: the water and effects run on, and two runs
  of the SAME tree differ in 182,383 to 332,847 pixels. So the page draws the scene again from a fixed camera with the sea's clock stopped and
  kids and effects hidden. Halyard, before against after:

| pixels that differ, of 486,000 | the preview alone | the whole scene |
|---|---|---|
| first sea spot | 0 | 0 |
| second sea spot | 0 | 947 |

  I did not trace the 947; the cross itself is the same there. The page's third spot shows the ring, not a cross; the ring pulses with the clock and differs.
- A real PlayerController's 60 Mitts presses: the hash at first **differed** from 799f4950. The cause is the harness: three.js draws every new object's
  id from the seeded `Math.random`, and the new mesh draws a few more. In two copies of the trees whose ids come from a counter of their own, the logs
  are identical byte for byte on two seeds (`S/plu-*.log`).

## Gates
| gate | result | where | run at |
|---|---|---|---|
| lava-spret, 60 Hz | 24/24 | node | bc402a90 |
| the Organ set, rim, drift, hover, match hashes, player hashes | as above | node | bc402a90 |
| lava-leap, mitts-flight, mitts-special | 3/3, 2/2, 2/2 | node | 0a7ffdbb |
| lava-notch | 3/3 | node | 584c6079 |
| stones set, fuzz, the 4 s watch | as above | node | 0a7ffdbb |
| lava.js, one run | 60/60, console errors none | Electron | 0a7ffdbb |
| pictures | console errors none | Electron | 0a7ffdbb |

bc402a90 changes only the Ink Jet's hover beside a risen top. lava.js does not run in plain node, so it has not run at bc402a90.

## Owed to the Mac mini (A6.14 and A6.17 together)
Not queued. From the repo root at the release head, with that machine's `BOTLAB_OUT` and `SLOTS=3`. First:

    export MAP=caldera MODE=turf WATCHDOG=3600000; R="tools/botlab/run.sh tools/botlab/page.cjs"; T=tools/botlab/tests

A6.14's lines that ran in node only:

    PAGE=$T/lava-leap.js $R
    PAGE=$T/lava-notch.js $R
    PAGE=$T/lava-audit.js PAGE_ARGS='rules=44;lv=low' $R
    PAGE=$T/lava-audit.js PAGE_ARGS='rules=44;lv=high' $R
    PAGE=$T/lava-audit.js PAGE_ARGS='rules=47;r47=a,c,d' $R
    PAGE=$T/lava-audit.js PAGE_ARGS='rules=47;r47=b;r47lv=low,high' $R
    PAGE=$T/lava-bots.js PAGE_ARGS='only=specials;trials=20;hz=60;sp=storm/barrage_burst/bubbler/zooka/booyah/barrage_mystery' $R
    PAGE=$T/lava-bots.js PAGE_ARGS='only=specials;trials=20;hz=60;sp=barrage/barrage_seeker/sonar/wail/drainbow' $R
    PAGE=$T/lava-spret.js PAGE_ARGS='hz=60' $R

A6.17's, because the return, the jet or the preview changed after their last Electron run:

    PAGE=$T/lava-spret.js PAGE_ARGS='hz=30' $R
    PAGE=$T/lava.js $R
    PAGE=$T/mitts-flight.js PAGE_ARGS='hz=30' $R
    PAGE=$T/mitts-special.js $R
    PAGE=$T/lava-bots.js PAGE_ARGS='only=specials;trials=20;hz=60;sp=jetpack/zipcaster/surf/kraken/stamp/crab' $R
    PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-17-rim.js $R
    WATCHDOG=1500000 WIPSTAGES=1 CLIENTS=2 NET=$T/net-spret.cjs tools/botlab/run.sh tools/botlab/netpage.cjs     # three times

JOB-92 and JOB-93 (`tools/botlab/jobs/batch5/bluestone/`, commits 246a0f12 and af7f4d51) carry the A6.14 lines but are pinned to older heads
(d8b2de35, 096cecbb): use the lines above instead.

## Open
1. The exception to ruling 31, above.
2. An idle kid can still burn from 3.32 s after landing on a stone: that is the ruling's margin.
3. net-spret was not run this round. No record changed; the hover runs on the owner's screen only.
4. The cross was judged at full charge. A short leap at lava close by draws it at its plain size, 1.4 m bars; I took no picture of that.

Tools added in `review-tools/`: `a6-17-cross.js` with `a6-17-page.cjs` (page.cjs that writes the pictures to files: `PICS=<prefix>`, `SEEDR=`),
`a6-17-rim.js`, `a6-17-drift.js`, `a6-17-ret.js`, `a6-17-hover.js`, `node/mhash.mjs`.
