# A6.18: a roll or a dash the boss has bent never leads off its floor (builder's report, 2026-12-24)

Branch `b5-caldera-a6-18`, cut from 938f088a. "Before" is 938f088a's `src/`; "after" is `boss.js` at 8cc3140a (the last
game code). Everything is plain node unless it says Electron. Logs:
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-18/log/` and `n/`; new probes in
`review-tools/a6-18/`.

**Result:** in the order's scenes and seeds no roll or dash the boss has bent ends in the lava. The new tests fail on the old
`boss.js` and pass on the new one. Three things are for you to judge, under "Open".

## 1. What was built
**`src/boss/boss.js` (the only file under `src/`)**
- `lineOf`, `lineLeft` (line 48): the line a roll or a dash is on, and how many metres of it are left.
- `_pushOne` (337 to 340): notes whether the boss has bent the line, then calls `_keepLine`. All of it is inside
  `if (S)`, so a stage without pushOk never gets there.
- `_keepLine` (350), the rule:
  1. The whole rest of the bent line is asked of `pushOk`. If it is allowed, nothing changes.
  2. If not, the smallest turn that is allowed is taken, up to 45 degrees, in steps of 7.5. The line keeps only its
     part that way, and never more than the kid's own press had that way.
  3. If no turn does, the line is cut to 3/4, 1/2, 1/4 or 0: the kid ends at the lip, or stays where it is.
- Line 314: the comment of ruling 29 at the take-back. No change of behaviour.

**Where I left the reviewer's patch, and why**
- It asked with 0.25 s at the FIRST speed for the whole roll (4.3 m for a roll, 7.5 m for a dash, also in the last frame).
  Mine asks what is really left.
- It used `12` for `wr.dodge`; the dualies' real first speed is 14 m/s (1.5 x rollDist / rollTime).
- It also cut lines the boss had never touched, such as a kid's own roll off a ledge. Ruling 28 speaks of the line "as the
  boss has bent it", so mine leaves those alone (see Open 1).
- My first version stopped a roll along a lip beside the boss after 0.5 m. The new test found it. The line may now
  lead up to 20 degrees into the boss, so it follows the boss's round side through the gap.

**Tests**
- `boss-push.js` 'ease': an own-moving body that dies in the lava is run again without the push, and fails when that one
  lives; 'dash' beside 'roll'.
- 'prop': the kid rolls or dashes. **Found on the way:** since A6.3 the autopilot's brain cleared the kid's stick there, so
  prop's "along" and "at" KID stood still. In prop it walks now ('mac' keeps the standing kid on purpose).
- 'rolls' (new; runs by default on Highmark): as ordered, plus "a roll along a lip beside the boss goes on".
- Allowances in 'ease', for judging: the frame a roll or dash is pressed in and the next do not count as net to-and-fro;
  a dash's press frame is no "grew"; a dash "sinks" only after 0.1 s (it covers 0.49 m in one frame). The rejected
  `roll-line.patch` still fails 7 of 7 sites with them.
- `bosslava-trace.js`: every move judged, the take-back and airborne spells apart, the push timed. The look ahead has 4 cm
  of slack in height, because it steps finer than pushOk (a ramp's end read 0.505 m; the same frame fails before).
- `push-cost.js`: ceiling 0.8 ms, information.

## 2. The "think about" list
| Question | Answer |
|---|---|
| The first speeds | dash `dashV0`, roll `rollDist / (0.7 rollTime)` = 16.2 m/s: right. Dualies: 14, not 12. `line.mjs`: my reckoning against the way really flown, 30/60/144 Hz, roll, dualies, dash, air dash: 0 to 0.24 m too long, never short. |
| A roll along a lip | Goes on: at least 0.86 of the way the same press goes by the boss with no lava near (216 presses). |
| A line cut to nothing | The kid stands for the rest of the roll (at most 0.3 s) and the push eases it out. Longest over 0.3 m deep: 0.42 s in 'rolls', at most 0.45 s for a rolling or dashing body in 'ease'. (One idle body PUT deep into a turning boss at edge4: 0.53 s, the same before; the test allows it 0.65.) |
| Cut, then bent again | Both only ever shorten the line. To and fro 0 in every default run; one hit on an extra seed (Open 3). |
| 30, 60, 144 Hz | 'rolls', 'ease' and own.mjs at all three. |
| Two bodies | adv3 `TWO=1 SEED=7302`, 1440 bodies: deaths only with the push 19 before, 0 after. |
| Bots' checks (A6.13, A6.16) | Seeds 24, 31 and 39: 1 death each before, 0 after. Their check is now stricter than the flight where the boss is in the way. |
| The other boss stages | `_keepLine` reached 0 times; hashes identical (3 f). |

## 3. Proof
**a. The review's scenes** (deaths only with the push / only because of the bend)

| Set | before | after |
|---|---|---|
| adv3 SEED=7201, 600 bodies | 8 | 0 |
| own 5513, 60 Hz, 2400 | 73 / 75 | 0 / 0 |
| own 5513, 30 Hz, 1200 | 45 (verifier) | 0 / 0 |
| own 5513, 144 Hz, 1200 | 50 (verifier) | 0 / 0 |
| own 5511, 4000 | 22 / 18 (verifier) | 0 / 0 |
| own 5512, 4000 | 27 / 24 (verifier) | 0 / 0 |
| own 6101 and 6102 (mine), 4800 | not run | 0 / 0 |

**b. dashp: NOT 0 by the letter.** "Only with the boss" before to after: SEED=61 2 to 1, SEED=611 8 to 5, rolls of
SEED=612 4 to 0. The 6 that are left are not the roll's: the kid holds one direction blindly for 1.6 s and walks into the lake
1.3 to 1.6 s after the press. With the push switched off 0.45 s in, after the roll, all 6 still die (`dashp2.mjs`).
By that same measure the "before" deaths of these three seeds were walk-offs too.

**c. 110 matches** (before: the reviewer's logs at the same code): over the bound 0, into a solid 0, to and fro 0, squad lava
deaths 0, stuck over 5 s 0. Spells over 0.5 s: the same 3 before and after. 90 of 110 matches are identical to the last figure.

| Fight, seeds 90101 to 90120 | before | after |
|---|---|---|
| Boss HP at the end, median | 9.5 % | 8 % |
| Sunk | 7 of 20 | 7 of 20 |
| Downs a match | 6.9 | 7.45 |
| Sweep damage a match | 125 | 129 |

All six moves are played.

**d. dashm, the squad's lava deaths:** before 7 in the 10 matches (24, 31, 39, 119; blade 4, 21, 42), after 1. The one left is seed
119, a dash the push never touched that runs off an edge: A6.16's case. Seeds 2, blade 41 and mitts 115 have no death at
938f088a in this harness either.

**e. Gates**
- boss-push, every default part, 'ease' and 'rolls' at 30/60/144 Hz: 38/38. prop seeds 6303 and 88117, 400 each: pass.
- 'ease' at 60 Hz on calamari, treehills and kelpline: 7/7 each.
- The same tests on the old `boss.js`: 'rolls' 2/6 (only with the push 10, 10 and 17 of 400 at 30, 60 and 144 Hz; the 8 named scenes 8
  of 8 dead); 'ease' lava deaths 11, 7 and 15 at edge, edge2 and edge4; prop fails on 2.
- bosslava-trace: 12 seeds (6 default, 3 Twinfires, 3 Dash), 43 021 moves. 11 passed at once; 71109 failed on the ramp above,
  as it does before, and passes with the 4 cm. Take-backs 2903, 113 of them on refused spots, at most 7.7 cm.
- The push's cost, worst of those seeds: 0.032 ms average, 0.20 ms p99.
- probe-bosscamp 7/7 on 20 seeds; boss-check 6/6; boss-wedge `only=turn` 2/2.

**f. Hashes**
- calamari, treehills and kelpline (default, and Twinfires with Dash), bluestone (default): identical, 7 of 7.
- Highmark, `far.mjs`, 1800 presses: no refused spot within 5.5 m, 152 of 152 identical; nearer, all 1565 whose line was not
  cut are identical too.

**g. Electron on this Mac, one run each:** 'rolls' 6/6, 'ease' edge4 4/4, bosslava-trace 14/14 (push 0.031 ms average,
0.2 ms p99); no console errors. The trace ran before the 4 cm slack went in.

## 4. Owed to the Mac mini (nothing queued)
Each with `MAP=caldera MODE=boss WATCHDOG=900000`, then `tools/botlab/run.sh tools/botlab/page.cjs`:
- `PAGE=tools/botlab/tests/boss-push.js` (every default part)
- `PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=prop,seed=88117,n=400'`
- `PAGE=tools/botlab/tests/bosslava-trace.js` (12 times)
- `PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/probe-bosscamp.js` (5 times)
- `PAGE=tools/botlab/jobs/stretch/boss-check.js`
- `PAGE=tools/botlab/tests/boss-wedge.js PAGE_ARGS='only=turn'`
- `PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/push-cost.js` (plain node at 8cc3140a: 9/9, worst median 0.70 ms, on a busy Mac)
- With `MAP=calamari`, `treehills`, `kelpline`: `PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=hook,ease'`

## 5. Open
1. **The kid's own line after a shove (your ruling).** 'rolls' on an extra seed (6181, n=60, 2880 presses): one death only with
   the push, against 87 before. A charge had shoved the kid 0.6 m toward the lip, and then it pressed a roll that led off
   by itself; the boss never bent that line. Dropping the "bent" condition at line 340 should stop such a roll, but would also stop a
   kid's deliberate roll off a ledge while touching the boss. Not tried.
2. **The Pour Floor's edge (your ruling).** pushOk refuses any drop over 0.5 m, dry or not, so a bent roll also stops at that
   block's harmless 0.6 m step. Walking has had the same since A6.3.
3. The same extra seed shows one net to-and-fro at 30 Hz (a roll at a charging boss); the old code also has one there.
   So 'rolls' passes on its default seed and fails on 6181 through 1 and 3.
4. Not run: a real stick through PlayerController against the boss (the bodies have no brain and use the real buttons);
   dualies against the boss; two clients online (the push runs on a body's owner, and no record changed).

## Commits
b4e99a23, 7f21753c, 8cc3140a (`boss.js`), 477d2903 (`boss-push.js`), 697270b8, 2558387c (the trace, push-cost, the comment).
