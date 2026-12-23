# A6.19 — Highmark Foundry: a held body follows its floor down — builder report (Opus, 2026-12-24)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`, branch `b5-caldera-a6-15`. **Code and tests at 6377d891** (ed4ee5ca + 6377d891). Under `src/` only `src/game/bubbleHold.js`.
"Before" is d878dfe0's tree. Scratch and logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-19/` (`runs/`). My pages: `review-tools/a6-19/`.

**On the sinking lookout the fault is gone for every standing, walking and pressing kid tried.** (Corrected in A6.20: on a Pumice stone sinking beside the shore it was NOT gone, section 3.) Two other things are left, neither from the sinking floor:
- a kid who HOPS and lands against a bubble still counts as grounded a little early, at most 0.15 m up (section 2);
- a body wedged between a bubble and the face of a STATIC step, where it does not fit lower, stays up to 0.29 m over the low floor while pressed there. The same before (section 3).

## 1. The fault was commoner than the review said
| run at d878dfe0 | feet over 0.05 m above the floor while grounded |
|---|---|
| the reviewer's keep60 (112 trials in the fall) | 27, up to 0.45 m, up to 5.3 s in all; its own case is there (y 4.275 over a deck at 3.923) |
| 640 placed trials in the fall, 60 Hz / 30 Hz | 7 / 6, up to 0.45 m |

It takes a bubble whose middle is LOW, beside the lookout, reaching in between the pipes. All 27 came from the two spots of floor beside Organ L; bubbles blown from Organ B or from the lookout itself gave none.

## 2. The mend
`lift()` now also lowers the mark: if the body stood on a floor at its mark (`m.g`, new), the floor under the mark is asked with the feet's own probe (`stepDown`, rails too), and the mark goes down to it if the body fits there. The hold then keeps a height that is on the floor.

| after | result |
|---|---|
| keep60, the fall | the case is gone; 0 standing, walking or pressing kids over 0.05 m; 8 hopping ones, up to 0.09 m |
| 640 placed, 60 Hz / 30 Hz | 0 / 0; longest drop in a frame 0.01 m; 0 dead; 0 through the crown; 1 hopper over the top at each rate, as before |
| 320 trials at 120 Hz (placed and blown) | 29 before, 7 now, all hopping, up to 0.09 m |

- **The hoppers:** the frame a hop lands, the hold puts the body back to its height in the air and it still counts as grounded; it is on the floor within a frame or so. At HIGH, where nothing sinks, the same thing reaches 0.15 m. Before, it could last over 1 s. I left it, because the order says a body in the air is unchanged.
- At 120 Hz 2 hoppers die, before and after. One dies the same way with the bubble taken out; the other goes over the crown in that replay too, but lives.
- 13 (60 Hz) and 14 (30 Hz) of the 640 make a one-frame move over the reviewer's bound, the same counts before and after. I did not trace them; the review found nearly all of its own to be the stub's roof slide.

## 3. The order's "think about" list
| point | answer |
|---|---|
| the floor under the mark, not the raw spot | The probe is at the mark's own x, z. Kid and squid pressing off a step of 0.2 to 1 m into a bubble against its low side, 216 cases each at 60 and 30 Hz: 0 through, and the same depths as before. **Left over:** in 10 kid and 22 squid cases at 60 Hz the feet stay over 0.05 m above the low floor, some for over 1.5 s (kid 0.15 m, squid 0.29 m at most), nearly as before (9 to 10 and 22). In the cases I traced the body does not fit lower there (the step's corner is under it), and walls come before the bubble, so I refuse the drop |
| a sinking Pumice stone | **Corrected in A6.20 (this row said the kid goes down with it: not beside the shore).** In open stone it does. At the shore side the lower body meets the rock by a few cm, `lift()` refused the lower height, and a held kid or squid stayed in the air. `sink.js`, pressing, 40 trials a run, longest unbroken time over 0.05 m at 65da4611: 60 Hz seed 5 0.05 s, **88 1.87 s, 407 1.92 s**, 9917 0.02 s; 30 Hz seed 5 0, **1234 1.73 s, 407 1.77 s**, 9917 0; up to 0.45 m (seeds 88 and 1234: 2 of 40 trials each). My "0 at 30 Hz, one trial at 60 Hz" was seed 5 only. A standing kid too, with one bubble at rest: the reviewer's my-park.js and my-age.js, 26 of 1800 and 15 of 1800 over 0.1 s, up to 2.1 s; in A6.20's nine runs 86 of 8100. The seed 5 trial (0.18 s in all) is the bubble's push at a static kerb, as I wrote. Mended in A6.20 |
| on a climb, in the air | Not touched: it needs `grounded` now, `grounded` at the mark, and no climb |
| the rise | The upward branch keeps its old condition. Feet under the deck: 0.01 m at most, as before |
| 30, 60, 120 Hz | Section 2 |
| online | `lift` is still skipped when `netTp` changed since the mark, and a remote body is never held here. By reading only; the online tests are owed |

6377d891 adds one case by reasoning, not from a failing trial: a kid on a sinking stone pressing up onto a kerb at exactly its own old height.

## 4. Tests
Four rows in the fall in part 'crown' (each trial starts at lava t 66 to 72; both organs; n = 80 placed, 40 blown). `PAGE_ARGS='only=crown;crown=fall'` runs them alone. **On d878dfe0's file: RESULT 2/10, all 8 rows fail (the 2 are set-up lines). With the mend: 10/10.**

| row, d878dfe0 | feet over the deck | worst, longest | frames over the bound (trials) | now, feet over |
|---|---|---|---|---|
| 60 Hz, placed, standing | 3 of 80 | 0.447 m, 1.583 s | 1 | 0 |
| 60 Hz, blown, standing | 22 of 40 | 0.449 m, 2.75 s | 2 | 0 |
| 60 Hz, placed, pressing | 11 of 80 | 0.45 m, 2.617 s | 0 | 0 |
| 60 Hz, blown, pressing | 16 of 40 | 0.449 m, 2.283 s | 0 | 0 |
| 30 Hz, placed, standing | 3 of 80 | 0.44 m, 1.433 s | 0 | 0 |
| 30 Hz, blown, standing | 22 of 40 | 0.45 m, 2.233 s | 2 | 0 |
| 30 Hz, placed, pressing | 15 of 80 | 0.449 m, 3.067 s | 0 | 0 |
| 30 Hz, blown, pressing | 15 of 40 | 0.448 m, 2.133 s | 0 | 0 |

- The blown bubbles come from the two spots **beside the lookout**, not from Organ B: from B the rows passed on the old file. At that time lava covers those spots, so the blower there is invulnerable; a real player could not stand there.
- My first rows placed bubbles higher and mostly passed on the old file too. I also tried two bubbles from two sides: 2 of 80 standing kids were shaken to and fro, **the same 2 on d878dfe0**. That is an older fault, not in the rows; yours to rule.

## 5. Proof (item 3)
| check | result |
|---|---|
| bubble-push whole, caldera, node, 60 Hz and 30 Hz as two calls | 82/82 and 82/82 (78 + the 4 new rows each) |
| bubble-push whole, Halyard, node | 81/81 |
| the reviewer's my-wall.js (open floor, walled lanes, terrain; 60/30/120 Hz caldera, 60/30 Halyard; 8100 trials) | 0 through, 0 stuck, 0 in a solid afterwards; counts as the reviewer's at d878dfe0, but the one 120 Hz case at 0.21 m is now 0.13 m |
| Turf War without a Bubble Blower, seeds 17 and 23, both stages | all four hashes identical |
| **Electron, caldera, hz=60;n=40** | **82/82, console errors none** (`runs/el-caldera60`) |

**Cost**, four bodies held, median ms a frame (three passes each):

| | before | now |
|---|---|---|
| open floor | 0.044 | 0.163 |
| the crown in the rise | 0.108 | 0.158 |
| pressed at the crown | 0.060 | 0.159 |
| crown, three bubbles | 0.075 | 0.178 |

Up to +0.12 ms, under the 0.3 ms limit; the p99 is at most 0.24 ms. Single worst frames reach 0.83 ms (0.50 before) on a busy Mac.

## 6. Owed to the Mac mini (A6.15 and A6.19 together; nothing is queued by me)
JOB-98 is pinned at cc3a52a9, so it does not cover this round. At the release head, from the repo root, with `BOTLAB_OUT` and `SLOTS=3` set; a log without a RESULT line is a failure:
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
These must FAIL. Run them in a tree of the release head with only `src/game/bubbleHold.js` taken from the older commit (d878dfe0 for the first, eeda2456 for the other two):
```
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown;crown=fall' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown,walls;hz=60' WATCHDOG=1800000 $R tools/botlab/page.cjs
MAP=caldera MODE=turf PAGE=$P/bubble-push.js PAGE_ARGS='only=crown,walls;hz=30' WATCHDOG=1800000 $R tools/botlab/page.cjs
```
The lookout trials can show the few deaths of the trial's own walk into the lake (ruling 36).

## Open
1. The hop landing against a bubble (section 2).
2. A body wedged at a static step's face (section 3).
   **Corrected in A6.20:** not only at a static step: a held body at the shore side of a SINKING stone hung up to 0.45 m over it for up to 2.1 s (section 3, the stone row). Mended in A6.20, `LEAD-REPORT-A6-20.md`.
3. Two bubbles from two sides can shake a standing kid to and fro (section 4), before and after.
4. In Electron this round ran only the one ordered call; the online tests and the other pages have not run on this code.
