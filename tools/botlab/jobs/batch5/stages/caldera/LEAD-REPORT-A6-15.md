# A6.15 — Highmark Foundry: a bubble squeezes nobody through the lookout's crown — builder report (Opus, 2026-12-23)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-crown`, branch `b5-caldera-a6-15` (pushed to `fork`), started from eeda2456. **Code and tests cc3a52a9. Under src/ only `src/game/bubbleHold.js` changed.**
"Before" is eeda2456's tree. Scratch: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-15/` (`runs/` one file a run). The trial pages I changed or wrote: `review-tools/a6-15/`.

**Verdict I would give myself:** the squeeze is gone: 0 bodies through the crown where 19 to 71 a run went before. **The fallback is NOT in:** a bubble holds a body on a rising floor as on any other.
**Point a is not met to the letter:** the reviewers' trial still counts 0 to 2 lava deaths in 480. Those kids leave by the open north flat, stand on dry floor, and the trial's own "walk home" then steers them into the lake (section a).

## Addendum by the second builder (2026-12-24, 01:00 to 02:00): what was left
**No code under src/ changed since cc3a52a9.** One test commit, 8ae5cf1b. The sections below stand, except where this one says otherwise.

1. **net-bubble-roll is settled: the test's fault, not the mend's.** The autopilot's brain has its special full from the first frame and
   sometimes sets it off before the test stills the brain. A Zooka then holds A's trigger for 8 s, into the first of the three attempts;
   there the first press is a jump, not a roll. A frame trace caught it (`runs/g-rolltr31.txt`: `active zooka` at the start, still active at the press).
   - A Zooka forced on: the old test on **eeda2456's tree** fails the same line the same way, rolls 1, 2, 2 (`g-roll-before-oldtest-forced`).
   - The test now ends that special first. A Zooka forced on: 7/7; plain: 7/7 (`g-roll-after-newtest-forced`, `g-roll-after-newtest`).
2. **Point a, at the final bubbleHold.js, all four seeds and both rates** (the *-stay check below ran one commit earlier and on fewer seeds):

   | trial | died | through the crown | left by the north flat, alive |
   |---|---|---|---|
   | the reviewers' own (section a) | 9 of 5040 | 0 | 516 |
   | the same, the walk to the middle stopped once the kid is off the top (`g1-stay-*`) | **0 of 5040** | 0 | 533 |

   - **Still not the letter of the order.** It allows the north flat only "under the kid's own steps", and 376 of the 2520 STANDING kids were
     carried out over it by the bubble (that, or the kid's own walk, for the 2520 who walk: 157). They stand on Organ B's dry top, alive.
   - I did not shut the flat: a drop of up to 0.5 m onto dry floor is what pushOk allows everywhere, so that is a new rule, not a mend.
   - The rise is clean at the crown (0 through it, 0 feet under the deck), so ruling 21's fallback is still not in.
3. **Single Electron runs here** that were missing (swap 5.6 GB, level 1):

   | run | result | log in `runs/` |
   |---|---|---|
   | caldera-pocket at the final code | 8/8, console errors none | `g-pocket` |
   | net-bubble-size with lag | 24/24 | `g-size-lag` |
   | parts `crown` and `walls` on eeda2456's bubbleHold.js, 60 Hz | 2/23: every row of both parts fails, the 2 are set-up lines | `g-old-parts60` |
   | the reviewers' trial-walls only=lookout, seed 3, 60 Hz | 7/7 (0 of 480 died) | `g-el-look3-60` |

### Owed to the Mac mini (paused by the user; nothing waits on it)
- **JOB-98** (queued, pinned at cc3a52a9, same src): the whole gate again, plus what ran in node only: the two parts on the old file at 30 Hz,
  the lookout trial at 30 Hz, trial-real at 60 and 30 Hz. It carries the OLD net-bubble-roll: a 6/7 there with rolls 1, 2, 2 is the fault in 1.
- **JOB-99** is withdrawn: its question is answered.
- If JOB-98 does not run, in Electron at the release head (`tools/botlab/run.sh tools/botlab/page.cjs`, `MAP=caldera MODE=turf`; RV = `tools/botlab/jobs/batch5/stages/caldera/review-tools/accept6-play`):
  - `PAGE=$RV/engine/trial-walls.js PAGE_ARGS="only=lookout;n=80;seed=3;hz=30"`
  - `PAGE=$RV/verify-engine/trial-real.js PAGE_ARGS="only=look;n=20;seed=77;hz=60"`, and `n=30;seed=77;hz=30`
  - on a tree with eeda2456's bubbleHold.js: `PAGE=tools/botlab/tests/bubble-push.js PAGE_ARGS="only=crown,walls;hz=30"`
  - The two trials at 30 Hz and trial-real can show the few deaths of section a.

## What changed in bubbleHold.js, and which trace asked for it
| line | piece | the trace that asked for it | without it (the rest in) |
|---|---|---|---|
| 40 `fits`, used in `easeOut` 191 | a spot the body does not fit in is refused; all refused: it stays | death 1: the ease presses 0.01 m a frame into two pipes, `collideBody` gives 0.001 back, after 30 frames it throws the body out the far side. The slow squeeze is the same thing between two pipes | 14 kids shaken to and fro; 53 of 540 kids through a walled lane |
| 132 in `holdOut` | the same question of the rim's spot; no: back to where it stood | hold and collision undoing each other, 0.12 to 0.46 m every frame, until the collision wins | 62 of 540 kids through a lane, 7 of 40 over the bound at the bend |
| 49, called at 113 `lift` | the mark goes up with the floor under it | the rise: `hit === 2` set the feet back 4 mm a frame, to 0.73 m under the deck. Also on the Ladle Road's scree: eased under a 0.3 m step, held under it, then set on it 0.37 m aside in one frame | feet 0.36 m under the deck |
| 150, end of `holdOut` | held where it does not fit: back to the mark; if that does not fit either, the walls' way stands | a safety net; no trace needed the full backstop of ruling 21, so that is not built | not measured alone |
| 189 in `easeOut` | not back the way it was eased within the last 0.5 s | **my own first version's fault:** with the fit question a kid in a pocket of the crown shook 0.12 m to and fro every frame (387 of 5720 eased frames; before the round 28 of 10304; now 0 of 5703) | 34 kids shaken |
| 135 in `holdOut` | a body falling between a bubble and a wall goes on falling | **also mine:** a kid who hopped there hung in the air for up to 1.35 s (8 of 762) | 1.35 s; now 0.03 s |

## a. The lookout trials (plain node; both organs in every run) — crown 0, deaths not 0
Died / went through the crown:

| trial | before | cc3a52a9 |
|---|---|---|
| trial-walls lookout, seed 3, 60 / 30 Hz (480 each) | 34 / 71 and 35 / 71 | 0 / 0 and 1 / 0 |
| seeds 11, 29, 101 at 60 Hz | not run | 0, 1, 0 / 0 |
| seeds 11, 29, 101 at 30 Hz | not run | 1, 2, 0 / 0 |
| trial-real seed 77 (240 at 60 Hz, 360 at 30 Hz) | 6 / 19 and 17 / 36 | 1 / 0 and 1 / 0 |
| trial-real seed 5 (same) | 13 / 36 and 13 / 23 | 1 / 0 and 1 / 0 |

- **The deaths left** (5 in 3840 placed, 4 in 1200 blown) are all of the mode that walks to the middle in a straight line, after it left by the north flat. From Organ B or the causeway that line crosses the lake.
  - With that walk stopped once the kid is off the top and nothing else changed (`*-stay.js`), the eight runs that had deaths have **0**.
  - With the bubble removed the moment the kid is off the top (`*-pop.js`), 6 kids still die in those eight runs, so the walk alone is enough to kill.
  - Both checks ran one commit before the final one (75cf0177); the counts of the plain trial are the same at both.
- **Not only by their own steps:** a bubble does ease kids, standing ones too, out over the north flat onto Organ B (48 to 69 of 480 leave there by any cause; 52 and 59 before). It is dry floor within the 0.5 m drop pushOk allows. In 1 of the 6 such deaths I could split by who moved the body, the bubble had done the last push over the edge. If you want the north flat shut to a bubble's push, that is a new rule.
- 1 to 5 of 480 are taken off the stub's roof by the stage's own rescue (3 and 4 before).
- Random players (762 a run, kid, squid, hops, Dash Pellets, one or two bubbles): out between the pipes at deck height 54 before, 0 now at 60 Hz. At 30 Hz 54 before; 2 now, both at the north corner and also in the control without a bubble. They still jump over the crown by themselves from the stub, with or without a bubble (deaths 104 without, 74 with, 146 before; the middle figure from an earlier commit of this round).

## b. Beside walls — PASS for the two spots; the sweep has one frame over 0.3 m at 60 Hz, not the bubble's
| | before, 60 / 30 Hz | now |
|---|---|---|
| Casting Floor's corner, 40 trials: over the bound; in a solid; longest frame | 40 / 38; 40 / 40; 0.77 / 0.95 m | 0 / 0; 0 / 0; 0.13 / 0.25 m |
| Ladle Road's bend, 40 trials | 27 / 19; 22 / 19; 1.16 / 1.15 m | 0 / 0; 0 / 0; 0.13 / 0.25 m |

Bounds 0.143 m and 0.267 m. Before the last commit also 150 trials a spot on two seeds at both rates: 0 over.
- **Sweep, Highmark (1103 spots here, 300 trials):** nobody's middle in a solid (before 11 bodies, up to 8.85 s); 0 over 0.3 m at 60 Hz (before 7).
- **Sweep, Halyard:** standing kids and squids 0. One pressing kid at 0.35 m, the same before and in the reviewer's own log: by the trace the collision at a kerb, the bubble not touching it.
- At 30 Hz the trial's fixed 0.3 m is under a running kid's own step plus the ease (0.47 m): 30 and 43 over it, the longest 0.43 m. Standing bodies 0.
- **Side effect to know:** Halyard has no pushOk, so a bubble pushes kids off its piers as before; standing kids 4 before, 7 now of 75; all modes together 46 before, 42 now.

## c. New parts of bubble-push.js — PASS, and they fail on the old file
- `crown`: LOW, the rise, HIGH; standing, walking back, hopping; placed (80 a row) and really blown from Organ B (40 a row). Counts deaths, bodies through the crown, middles in a pipe, shaking, feet under the deck, hanging in the air.
- `walls`: the two spots, and a walled lane (1.2 to 3.4 m, a kid, a squid, Dash Pellets, Twinfire rolls, 540 cases each, from both sides, open and closed behind). Without lava the two spots are skipped and the lane still runs.
- **On eeda2456's bubbleHold.js:** `crown` RESULT 2/14 at 60 Hz (the 2 are the set-up lines; hopping rows not in yet), 2/26 over both rates; `walls` RESULT 2/10. In the lane 30 of 288 kids came past the bubble's middle; now 0 of 540 for each move.
- **With the mend, node:** 17/17 and 8/8 at each rate. In Electron the whole file at cc3a52a9: section d.

## d. What passed before
**The Mac mini gave nothing back tonight:** JOB-98 (this whole gate, pinned at cc3a52a9) and JOB-99 are queued, but its runner has returned no result since JOB-91 at 17:01, and JOB-92, pushed at 19:46, is still ahead of mine.
So I ran the gate here, in Electron through run.sh, one run at a time, swap 5.5 to 5.7 GB, level 1. JOB-96 and JOB-97 are withdrawn (older commits).

| test | at cc3a52a9, Electron | log in `runs/` |
|---|---|---|
| bubble-push, Highmark, 60 and 30 Hz | 78/78, 78/78, console errors none | `el-bp-cal60`, `el-bp-cal30` |
| bubble-push, Halyard, 60 and 30 Hz | 43/43, 43/43, none | `el-bp-hal60`, `el-bp-hal30` |
| sub-dash | 48/48, none | `el-subdash` |
| sp-rules | 45/45, none | `el-sprules` |
| lava-audit rule 47 e | 2/2, none | `el-audit` |
| net-bubble-size, plain | 24/24 | `el-size` |
| net-blower-team | 6/6 | `el-team` |
| caldera-pocket | 8/8, none (on the working tree about the last commit but one, not run again) | `el-pocket` |
| **net-bubble-roll** | **7/7 in 3 runs of 5, 6/7 in 2** (the first of the five on the working tree before the last commit); eeda2456 7/7 in 3 of 3 | `el-roll*` |

**net-bubble-roll is not settled.** Both failures are the same line, "A rolled twice at it, three times": in the first of the three attempts one roll was counted, not two. The bubble held in every run (never past the rim). The test's own comment names a long first frame that swallows presses.
In node 640 double rolls at a bubble (four frame rates, 80 starts each, Saltpan and Halyard) count two rolls every time, before and after. So I think it is the test's press, but 2 of 5 against 0 of 3 does not prove it. JOB-99 runs it 8 times on each tree.

## e. No bubble, no change — PASS
Turf War, 180 s, seeds 5 and 6, on caldera and Halyard, no Bubble Blower: the hash over every actor's state in every frame is the same before and after in all four (`runs/hash.txt`, `runs/final-hash.txt`; caldera 2bd4a609 and d20909dd, Halyard e711df8d and bdf5a252).

## f. Cost, four enemy bodies held at once, node, 2000 frames, ms a frame
| | before median / worst | after median / worst |
|---|---|---|
| open floor | 0.033 / 0.12 | 0.047 / 0.17 |
| the crown in the rise | 0.015 / 0.08 | 0.111 / 0.42 |
| pressed at the crown | 0.037 / 0.18 | 0.061 / 0.25 |
| at the crown, three bubbles | 0.040 / 0.30 | 0.078 / 0.33 |

Added: 0.01 to 0.10 ms at the median, 0.13 ms at the 99th percentile. The worst frames are the highest of three passes on a busy Mac and jump about (the rise: 0.15, 0.16 and 0.42 ms; one earlier pass 0.65), so I do not read the single 0.34 ms over as the code's.

## Open
1. **Yours to rule:** may a bubble carry a kid out over the lookout's open north flat onto Organ B's dry top? It does now, as before the round.
   If not, that is a new rule in `easeOut`; if so, point a is met but for the trial's own walk into the lake (9 of 5040).
2. Owed to the Mac mini: see the addendum.
3. A kid wedged in a pocket of the crown now stands still with the bubble over them until it has drifted off or popped. That is
   ruling 21's "the body stays"; nobody has looked at it in the game.
4. Halyard has no pushOk: bubbles still carry kids off its piers (standing kids 4 of 75 before, 7 now; all modes 46 before, 42 now).
5. The ablation figures in the first table are from the commits before the last; `lift`'s from the final test file on the code before it.
6. The round took about six hours, not three.
