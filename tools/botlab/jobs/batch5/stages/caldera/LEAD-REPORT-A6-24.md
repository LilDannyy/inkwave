# A6.24: the boss's hand asks a Mitts leap for its whole flight (builder's report, Opus, 2026-12-24)

**The mend is built; no fallback.** Deaths only with the push rise in no row, and every body not in a leap moves as before, bit for bit. Four things for you to weigh:
1. **Cost.** One ask is 0.6 ms at the median but 9 ms at p99 and 13 ms at worst. A frame with a leap in hand can lose most of its 16.7 ms (section 5).
2. **`hz=120` is not clean.** boss-push `only=leap;hz=120` is 3/4: 3 of 100 leaps beside a turning boss are cancelled, the bound is 2. 60 Hz (the default) and 30 Hz are 4/4.
3. **One leap at the boss of 15,600 goes clearly deeper** (0.06 to 0.56 m, 120 Hz). Set by set the deepest and the longest are the same as before (section 4).
4. **mbot.mjs does not give 361 / 3 / 165 again.** It gives 361 / 0 / 154. The check's own number (361 taken) is the same; the flights differ because the mend also holds for a bot's leap in the hand.

"Before" is 913db8a1, "after" is a3d85e9c. Plain node unless it says Electron. Logs: `.botlab/b5-scratch/caldera-a6-24/log/` (`-b`, `-a`); probes: `review-tools/a6-24/`.

## 1. Reproduced: the reading holds
natural 7001: 57 / 40 / 22 / 13 / 6 / 0. away 4: 177 of 418. kinds 21: 30 / 26 / 181. All as in the order. (`ANY=1 FAN=180 SEED=7003` gives 14 dead and 44 saved for N=300 idle stand and walk here, not the checker's 4 and 63. I did not find his exact arguments; both trees below ran the same ones.)

**Cancelled** (away 4, mitts-walk-1), release frame, body at (-12.39, 7.3), 0.24 m deep, `leapV` (-8.14, 10.2):
- it leads out of the boss (11 m/s along the way out), so nothing is taken for that;
- the push is on another way than the nearest and takes out what goes against it: (-10.45, 7.62);
- `_keeps`: no. The part toward the missing floor out: (-6.23, -2.58). `_keeps`: no. All out: (0, 0);
- next frame it is 13 m/s off `leapV`, `slid` is true. It lands 1.4 m off instead of 13.7 m.

**Bent** (kinds 21, mitts-stand-27): one frame of touch, 0.05 m deep, 7.94 m/s into the boss. (3.69, 13.51) becomes (-3.81, 10.89), `_keeps` says yes, `slid`; it is in the lava 1.27 s later.

## 2. The mend
`boss.js` `_pushOne` for a kid whose kit flew a leap this frame, in the air, on a stage with pushOk; `mitts.js` `leapDry`, which is `flyLeap` given a leap under way.
- **Dry: it goes on**, first on the kid's own line less the part into the boss, else as the push left it.
- **Not dry:** in the last frame the boss has it, the part toward the missing floor out if that flight is dry, else all of the speed if that is. Before that frame, or with nothing dry, today's code.
- **Aimed at the boss** (within 45 degrees of straight into it where it touches): today's code, then the same question in the last frame in hand.

Three choices are mine, not the ruling's words: the 45 degrees, asking for the cuts only in the last frame, and trying the kid's own line first. Without the first two, leaps at the boss went deeper (0.29 to 0.68 m in the test's set). At 60 degrees, 4 of 100 leaps past a turning boss were still cancelled.

**Your list**
- **Which frames.** The early return at the top stays: over no floor the hand does nothing, so past the lip a leap is the kid's own. `kit.seen` keeps out a stale leap bit after a special or a super jump took the body.
- **What flight.** Its speed now, all three parts; the 2.2 m/s rule; the air's drag; walls; run-out; the lava at that time. Flown at the frame's own time step: at a fixed 1/60 s, 1 of 1800 leaps at 120 Hz died by centimetres. Against the real flight with the push off: 583 of 583 right at 60 and at 90, 120 and 144 Hz, 580 at 30 Hz, 578 at 45 Hz (one of those said dry and was wet).
- **How sure.** The kid's own line is judged as it is. A bent one also from 0.12 m to each side and on, with and without drag, on floor that stays 1.5 s. It is asked again in every frame in hand.
- **Roofs.** Landing on one counts as dry: the roof's own slide avoids the lava.
- **Charge ram.** kinds `MO=charge` SEED=21, 900 leaps: dead only with the push 1, then 0; saved 25, then 29.
- **Landing.** No leap was left flying on the ground or at the end, in 2700 leaps of the test at each rate.
- **Cling. Thin.** Only 17 leaps off a wall beside the boss could be set up; both trees give the same counts, none dead, none hanging. A leap bent into a clingable wall I did not test on its own.
- **30 and 120 Hz.** Section 3.
- **Online, by reading.** `_pushActors` skips `a.remote`, so each kid is pushed on its owner's client (bots on the host's), where `releaseLeap` has set `leapV`. A kit rebuilt by `netApply` never reaches the new branch. Nothing new is sent.
- **Stages without pushOk.** `S` is null, so no leap is asked (read, and the four matches in section 4 are identical).
- **A6.23's stand-in.** It calls `_keepLine` only, which is not touched.

One inexact spot: the stage's `wet` remembers the last bot updated, and looks further ahead for spots within 3 m of that bot. So a bot by the landing can change an answer.

## 3. The three sets
Before, then after. Cancelled: under 40 % of the free way (kinds: `stop`, under 35 %, which counts leaps into the boss too). "By hand": dead by the hand after the release, counted by kinds only.

| set | leaps | cancelled | dead only with the push | by hand | saved |
|---|---|---|---|---|---|
| natural 7001 | 600 | 138, 2 | 3, 0 | | |
| natural 8241 (mine) | 600 | 123, 5 | 4, 0 | | |
| natural 8242 (mine) | 600 | 140, 3 | 6, 0 | | |
| natural 7002 walk, 30 Hz | 120 | 46, 1 | 0, 0 | | |
| natural 7002 walk, 120 Hz | 120 | 47, 0 | 1, 1 | | |
| natural 7001 walk, 30 Hz | 120 | 59, 2 | 0, 0 | | |
| natural 7001 walk, 120 Hz | 120 | 55, 1 | 0, 0 | | |
| natural all round 7003, idle, N=300 | 600 | 177, 143 | 14, 0 | | 44, 54 |
| natural all round 7003, six rows | 600 | 142, 111 | 9, 0 | | 41, 54 |
| natural all round 8243 (mine) | 600 | 136, 103 | 4, 0 | | 44, 60 |
| natural all round 8244 (mine) | 600 | 147, 120 | 5, 0 | | 45, 59 |
| away 4 | 418 | 177, 10 | 5, 1 | | |
| away 3 | 394 | 157, 9 | 10, 4 | | |
| away 8241 (mine) | 390 | 197, 13 | 5, 0 | | |
| away 8242 (mine) | 361 | 150, 5 | 8, 4 | | |
| kinds 21 | 2700 | 681, 528 | 30, 2 | 26, 0 | 181, 203 |
| kinds 11 | 2700 | 656, 459 | 24, 3 | 19, 0 | 195, 219 |
| kinds 8241 (mine) | 2700 | 693, 510 | 24, 4 | 18, 0 | 183, 207 |
| kinds 8242 (mine) | 2700 | 666, 482 | 20, 1 | 16, 0 | 204, 236 |
| kinds 8245 (mine), 30 Hz | 2700 | 668, 488 | 24, 1 | 21, 0 | 208, 228 |
| kinds 8246 (mine), 120 Hz | 1800 | 462, 339 | 13, 2 | 11, 0 | 110, 122 |

`sum.py b a` prints every row: deaths rise in none, saved falls in none. natural 7001 row by row, before 57 / 40 / 22 / 13 / 6 / 0, after 1 / 0 / 0 / 0 / 1 / 0. The highest single row after is 3 of 100 (8242, walking, idle).
What still dies in kinds was shoved during the crouch: its leap was its own (ruling 43). In away.mjs the first deaths I traced had their own line said dry, with touches before the release; I did not sort them all.
(c) cases: none among the test's deaths; the sets do not count them.

**The test** (`boss-push.js`, part `leap`, default on Highmark, seed 6240)

| | before | after |
|---|---|---|
| 60 Hz | 2/4: up to 46 of 100 cancelled; 17 dead of 1800; 128 saved | 4/4: at most 2 of 100; 0 dead; 146 saved |
| 30 Hz | 2/4: up to 46; 17 dead; 125 saved | 4/4: at most 2; 0 dead; 144 saved |
| 120 Hz | 2/4: up to 51; 16 dead; 126 saved | **3/4**: 3 of 100 beside a turning boss; the row on deaths passes |

The bounds taken from 913db8a1 hold for seed 6240 and n=100 only; other seeds are judged by the fixed limits alone.

## 4. Proof
**Not in a leap: 0 lines differ.** mine0 44105 (1935 lines) and 44106 (15,003), mine 44102 and 44103 (1935, 1932), rv 62211 and 62213 (10,590, 10,605), far (1080), kinds with every kind but mitts SEED=11 N=250 (76), roll2 (39 lines, 0 mismatches).

**Matches, hash identical in every frame:** caldera boss 62405 (twins, dash), 62406 (default, bomb), 62407 (Mitts); calamari, treehills, kelpline, bluestone with Mitts and dash; caldera Turf War with Mitts bots 62408 and 62409 (11 and 15 leaps).

**Pages:** boss-push `rolls` 7/7, default parts 39/39; bosslava-trace 14/14 twice; boss-wedge `only=turn` 2/2; sub-dash `boss` 4/4; lava-leap 3/3; mitts-flight 2/2; mitts-special 2/2. dashm on the seven seeds: no lava death.

**boss-wedge failed once at the head** (2/3: the boss stayed 20 s from one of 112 states). That run had no seed. With SEED=1, 2, 3 both trees pass 3/3 with identical output, so I take it for an older chance failure of the page, not this change. I did not look for its cause.

**Leaps at the boss** (`into.mjs`, 9 seeds, 30, 60 and 120 Hz, 15,600 leaps, each scene started afresh)

| | before | after |
|---|---|---|
| deepest | 2.07 m | 2.07 m |
| longest over 0.3 m | 0.55 s | 0.55 s |
| leaps over 0.3 m deep | 102 | 99 |
| their seconds together | 14.15 | 13.76 |
| ended in the lava | 234 | 16 |

Per seed the deepest and longest are equal too. Seed 8 (120 Hz) has 10 such leaps for 9 and 1.65 s for 1.48. Seconds in the boss at any depth rise by a few per cent, also among leaps dry on both trees.

**Electron on this Mac:** boss-push `only=leap` 4/4 at the final code; mitts-flight 2/2 at the first game commit (fd788812; not repeated after the later two). No console errors.

## 5. Cost
Kinds, 900 leaps, load about 4.

| ms | mean | median | p99 | max |
|---|---|---|---|---|
| one ask | 2.17 | 0.62 | 9.2 | 12.9 |
| push, a leap in hand, before | 0.05 | 0.03 | 0.24 | 0.81 |
| push, a leap in hand, after | 0.66 | 0.05 | 8.6 | 12.9 |

A leap makes 3 asks at the median, 21 at p99. The dear ones are bent leaps: up to eight flights an ask. Ruling 30's lines do not move (bosslava-trace 72101, two runs a tree: average 0.019 to 0.022 ms, p99 0.13 to 0.14, before and after); no leap is flown there.
A cheaper ask (fewer side flights, or stopping the first wet one sooner) is the obvious next step, but the death counts would have to be taken again.

## 6. Open
1. The cost above.
2. Row 1 at 120 Hz: a leap past a turning boss whose bent flight is wet is still cut, about 1 to 3 in 100.
3. The deeper leap: into.mjs SEED=8 HZ=120 N=400, turn-339. It meets the boss 38 degrees off its side and runs on along it.
4. Clings, nearly untested. No online run.
5. **How I ran things.** At 14:52 three node runs went at once for some seconds, one over the limit. The round took about six hours, not two and a half. The 60 and 30 Hz sets were run before the last game commit (the time step), which changes nothing at those rates; natural 7001 at both rates and kinds 21 run again gave the same output.

## 7. Owed to the Mac mini (nothing queued)
```
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=leap;hz=30' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/boss-wedge.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/sub-dash.js PAGE_ARGS=boss tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/mitts-flight.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/lava-leap.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/mitts-special.js tools/botlab/run.sh tools/botlab/page.cjs
(R=$(git rev-parse --show-toplevel); cd tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-24 && ROOT=$R HARN=$R TMP_DIR=/tmp MODE=boss SEED=21 N=300 KIND=mitts MO=stand,walk,turn SCRIPT=./kinds.mjs node --import ../node/hook.mjs leapcost.mjs)
```

## Commits
Game: fd788812, the 45 degrees after it, a3d85e9c (`boss.js`, `mitts.js`). Then `boss-push.js`, the probes, and this report.
