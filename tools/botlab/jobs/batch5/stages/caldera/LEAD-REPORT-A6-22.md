# A6.22 — Highmark Foundry: no held body left at a height with no floor over a sinking stone — builder report (Opus, 2026-12-24)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`, branch `b5-caldera-a6-15`. **Code and tests at d61e3fb5.** Under `src/` only `src/game/bubbleHold.js` (+35 -13).
"Before" is a24a2d8a's file (tree 5883a130). Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22/runs/`. Pages and scripts: `review-tools/a6-22/`.

**Both cases are mended, and the bubble is still a wall.** On 11,610 paired trials (your six seeds, each at 60, 30 and 120 Hz) bodies in the air for over 0.1 s went from 8 to 4. All 4 stand up on a static kerb or coping (ruling 47 a), and all 4 are there before too. **One of them is a walking kid, not a pressing one** (section 3), so the letter of item 3 is missed by that one.

## 1. The three cases at 5883a130
The review's page and seeds give its numbers again; with the mend none of the three hangs.

| case | before | now |
|---|---|---|
| standing, race5 from (-23.615, -2.752), 30 Hz | 0.436 m, 1.87 s | gone |
| pressing, race1~ from (19.109, 13.664), 30 Hz | 0.438 m, 2.13 s | gone |
| walking, race5~ at (21.838, 0.149), 60 Hz | 0.249 m, 1.07 s | gone |

## 2. The mend
- **`lift()` (ruling 46 a).** A higher floor found only under the rim of the foot, which the body did not step onto, no longer ends the function: the floor below is asked. If the floor under the body's own middle has risen, it returns as before.
- **`aside()` (ruling 46 b).** Where the wall's own way is refused, a ring search takes the nearest spot, in steps of 0.02 m up to what is left of SLIDE, in 16 directions. Each spot must pass what A6.20 asked: it fits, the same floor, pushOk. That check is now a function of its own, `settle()`.

Differences from the prototype: a spot refused by floor or pushOk does not end the search; the search starts away from the nearest bubble; it is bounded (below); the guard for a risen floor.

| the order's "think about" list | measured |
|---|---|
| (a) the rise | In the crown rows at 60 and 30 Hz the body was "up" in every frame the deck rose (220,704 times). With the body not up, the floor under its middle was at most 0.0001 m higher (1,339 times), and a real lip came 19 times. The guard against a risen floor never had to act; I kept it because the downward probe ignores a block it starts inside. All 40 crown rows pass |
| (b) which way the search goes | **No preference is needed, by the numbers.** Three first directions (away from the bubble, +x, the wall's way) on 2,400 trials gave the same result in every row. The search is rare: 3 to 5 times in 1,200 trials, always solved at 0.02 m. I kept "away from the bubble": it costs nothing and breaks a tie the right way |
| (b) depth into a bubble | Trial against trial, the largest rise in any row is 0.057 m; one bubble at rest at most 0.41 m, the same before and after (one trial at 30 Hz, seed 31337; 0.18 to 0.25 m in the other runs). See "two trials" below |
| the cost | below |
| a static step | Kid: 1 frame, as before. Squid: 0.293 m, up to 109 frames at 60 Hz, as before; at 120 Hz 197 frames, before 222. 0 through at 60, 30 and 120 Hz |
| online | **By reading only:** the new code runs only inside `lift`, which is skipped when `netTp` changed; a remote body is not held here |

**Two trials to read again.** Each trial now starts from the same random numbers (`sink-p.js`); without that, one changed trial shifts all later ones, and the plain my-sink.js run (60 Hz, seed 555) shows a row at 0.70 m before and 0.92 m now. Paired, that row does not rise.
- One walking kid between two drifting bubbles (race7, seed 16180, 60 Hz) goes 0.41 m deep, before 0.19 m. **That is over 0.15 m for one trial; its row's maximum is unchanged.** Every move there is the wall's own (A6.20's code), not the ring search. The two runs part by 1 mm at first and then drift.
- One squid (race5, blown, seed 16180, 30 Hz) ends on a blown bubble's far side, and did not before. `aside` moved it 0 m in that trial. In the same run set another trial no longer does (120 Hz: 93 before, 92 now).
- The review's race1 trial (age, 60 Hz, seed 16180): 228 on a far side before, 228 now, no new one.

**Cost, four bodies held, median ms a frame (middle of three passes):**

| | d878dfe0 | a24a2d8a | now |
|---|---|---|---|
| open floor | 0.045 | 0.168 | 0.167 |
| the crown in the rise | 0.110 | 0.160 | 0.160 |
| pressed at the crown | 0.061 | 0.162 | 0.161 |
| crown, three bubbles | 0.077 | 0.181 | 0.179 |
| all four put aside in every frame | 0.132 | 0.481 | 0.483 |
| **new: four searches in every frame, no spot found** | 0.027 | 0.339 | **0.780** |

The four usual scenes are at most +0.12 over d878dfe0. The prototype's full search came to 2.46 ms in the new scene, so I bounded it: it looks at the far end first (16 looks, not 80) and only goes on along the ways that fit there, and it searches once a frame. In trials the bound cost nothing: in every counted run a full search beside it never found a spot the bounded one missed.

## 3. What is left on the stones
Your six seeds, each at three rates (11,610 trials):

| run | who | in the air | cause |
|---|---|---|---|
| 60 Hz, 31337 | pressing, race1, y 1.5 | 0.90 s, 0.45 m | up on a static kerb, the height kept (B) |
| 60 Hz, 556 | pressing, race6, y 1.4 | 0.47 s, 0.44 m | up on a static coping (A) |
| 120 Hz, 556 | the same trial | 0.33 s, 0.43 m | A |
| 60 Hz, 16180 | **walking**, race5, y 1.5 | 0.117 s, 0.50 m | traced: it steps up onto the static kerb's top and the push sets it to and fro off it (A) |

A and B are the causes of `LEAD-REPORT-A6-20.md` section 3. Nobody's middle in a solid. Deaths with the bubble that the replay without it does not have: 201 before, 201 now.

**A6.20's twelve ordered runs:** 6 left, all among the 7. **Row 7 (park 30 Hz, seed 5077, race1) is gone:** it was the kerb's corner, not a limit; the search now finds its spot.

## 4. Tests and proof
**Part `stone`:** four more trials, now twelve, each over four bobs at 60 and 30 Hz. With exactly the order's starts, the pressing and the walking trial did not hang in the test's own set-up. So the pressing one starts from the ordered spot at lava clock 71.46 instead of 71.299, and there are **two** walking ones, starting up to 0.4 m from the review's: one hangs at 60 Hz, the other at 30 Hz.

| row | a24a2d8a's file | now |
|---|---|---|
| standing 60 / 30 Hz | 0 / 4 of 24 hang (0.44 m, 1.9 s) | 0 / 0 |
| pressing 60 / 30 Hz | 4 / 4 of 16 (0.53 m, 2.17 s) | 0 / 0 |
| walking 60 / 30 Hz | 4 / 4 of 8 (0.43 m, 1.93 s) | 0 / 0 |
| RESULT | **3/8** | **8/8** |

The standing trial hangs at 30 Hz only, on the old file too.

| check, plain node unless named | result |
|---|---|
| bubble-push whole | caldera 60 Hz 85/85, 30 Hz 85/85, Halyard 82/82 |
| **Electron, caldera `hz=60;n=40`** | **85/85, console errors none** |
| my-wall.js, caldera and Halyard, 60, 30, 120 Hz | 0 through; every row identical to before |
| my-fall.js, 60, 30, 120 Hz | identical to before: the lookout 0; the failing Organ A and B rows are the old ones |
| Turf War without a Bubble Blower, seeds 17 and 23, both stages | four hashes identical to d878dfe0 |

The twelve A6.20 runs, the comparison of search directions, the crown count and the traces ran on a copy of the file that only adds counters; all else ran the real file.

## 5. Owed to the Mac mini (A6.15, A6.19, A6.20 and A6.22 together; nothing is queued by me)
This list replaces the ones in the three older reports. At the release head, from the repo root, with `BOTLAB_OUT` and `SLOTS=3` set; a log without a RESULT line is a failure:
```
P=tools/botlab/tests; V=tools/botlab/jobs/batch5/stages/caldera/review-tools/accept6-play; R=tools/botlab/run.sh
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='hz=60' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='hz=30' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=halyard MODE=turf PAGE=$P/bubble-push.js WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/caldera-pocket.js WATCHDOG=900000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/lava-audit.js PAGE_ARGS='rules=47;r47=e' WATCHDOG=900000 $R tools/botlab/page.cjs
MAP=testbox MODE=turf PAGE=$P/sub-dash.js WATCHDOG=900000 $R tools/botlab/page.cjs
MAP=testbox MODE=turf PAGE=$P/sp-rules.js WATCHDOG=900000 $R tools/botlab/page.cjs
CLIENTS=2 Q0=autopilot Q1=autopilot NET=$P/net-bubble-roll.cjs WATCHDOG=1500000 $R tools/botlab/netpage.cjs
CLIENTS=3 Q0=autopilot Q1=autopilot Q2=autopilot NET=$P/net-bubble-size.cjs WATCHDOG=1500000 $R tools/botlab/netpage.cjs
CLIENTS=3 Q0=autopilot Q1=autopilot Q2=autopilot NET=$P/net-bubble-size.cjs NET_ARGS=lag=1 WATCHDOG=1500000 $R tools/botlab/netpage.cjs
CLIENTS=2 Q0=autopilot Q1=autopilot NET=$P/net-blower-team.cjs WATCHDOG=1500000 $R tools/botlab/netpage.cjs
MAP=caldera MODE=turf PAGE=$V/engine/trial-walls.js PAGE_ARGS='only=lookout;n=80;seed=3;hz=60' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$V/engine/trial-walls.js PAGE_ARGS='only=lookout;n=80;seed=3;hz=30' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$V/verify-engine/trial-real.js PAGE_ARGS='only=look;n=20;seed=77;hz=60' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$V/verify-engine/trial-real.js PAGE_ARGS='only=look;n=30;seed=77;hz=30' WATCHDOG=1800000 $R tools/botlab/page.cjs
```
These must FAIL. Run each in a tree of the release head with only `src/game/bubbleHold.js` taken from the commit named:
```
# a24a2d8a (A6.22: 3/8 in node)
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=stone' WATCHDOG=1800000 $R tools/botlab/page.cjs
# 65da4611 (A6.20)
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=stone' WATCHDOG=1800000 $R tools/botlab/page.cjs
# d878dfe0 (A6.19)
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown;crown=fall' WATCHDOG=1800000 $R tools/botlab/page.cjs
# eeda2456 (A6.15)
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown,walls;hz=60' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown,walls;hz=30' WATCHDOG=1800000 $R tools/botlab/page.cjs
```
The lookout trials can show the few deaths of the trial's own walk into the lake (ruling 36).

## Open
1. For you to rule: the walking kid up on the static kerb (0.117 s), and the one trial that is 0.22 m deeper between two drifting bubbles.
2. Batch 6, by ruling 47: causes A and B at static lips; the squid at a static step.
3. The online tests and the other Electron pages have not run on this code.
