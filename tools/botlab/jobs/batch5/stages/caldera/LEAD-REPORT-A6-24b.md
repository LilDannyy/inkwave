# A6.24b: the leap ask made cheap (builder's report, Opus, 2026-12-26)

**Ruling 55 (a) is met on every seed and rate the order names, with (b) holding: deaths only with the push are the same number as at b2670828 in every one of the 22 sets.** Final game code: 79b4c9ad.

For you to weigh:
1. **30 Hz is close to the line if both steps count.** main.js splits a frame longer than 1/45 s into two steps, and the hand runs in each. One step: p99 0.61 to 0.64 ms. Both summed: p99 1.004, 0.987 and 0.984 ms in the three runs, max 2.6. The first is over 1.0 by 0.004.
2. **A bigger set finds frames over 2 ms in which the hand asks nothing.** With N=600 (SEED=21), a kid held beside the boss at (-9.3, -6.6) costs 2 to 3 ms a step for about 17 steps in the push's own search for a way out. Two steps make up to 5.2 ms at 30 Hz. 913db8a1 does the same (max 3.0 a step, 5.3 a frame). I measured this one step before the final code; nothing in that search changed since. I left it: the order lets nothing change for bodies that are not in a leap.
3. **The cap is 12 flights a step, not 3 or 4.** A flight now costs a tenth of what it did. The last four are kept for the way straight down.
4. **Cancelled leaps in the kinds sets rise by 2 to 4 %**, with the charge ram from 50 to 53 (3,384 to 3,477 over all sets, 5,782 at 913db8a1). That is the price of the mend for the stray deep leap. Natural and away sets move by one leap at most.

"Before" is 913db8a1, "A6.24" is b2670828, "now" is 79b4c9ad. Plain node unless it says Electron. Logs: `.botlab/b5-scratch/caldera-a6-24b/log/`; scripts: `review-tools/a6-24b/`.

## 1. Where the time went at b2670828
`where.mjs`, kinds SEED=9362 N=300, alone, 1,074 frames with an ask.

| ask | asks | flights an ask | ms an ask, mean / max | ms a flight, mean / max |
|---|---|---|---|---|
| own line | 210 | 1 | 0.69 / 1.4 | 0.46 / 1.4 (with the next row) |
| at the boss (asked in the last frame) | 433 | 1 | 0.35 / 1.0 | |
| bent, dry | 403 | 8 | 5.2 / 14.8 | 0.65 / 3.6 |
| bent, wet | 101 | 1.7 | 0.73 / 4.6 | |
| straight down | 43 | 4 | 1.65 / 2.7 | 0.41 / 0.9 |

- Flights in one frame: mean 3.9, most 20.
- **Four fifths of a flight was `groundProbe`:** nine rays under the feet in every step, most of them through empty air (2.1 of 2.6 s, with timers on).
- `collideBody` took about an eighth, the lava's `wet` 2 %.

## 2. What I changed
**A flight, same answer to the last bit** (`mitts.js`, only for the hand's flights; a bot's own check runs the old lines):
- The blocks round the body are gathered once every few metres. A step asks the level only where a block's box reaches the body or the rays.
- Under the feet the middle ray goes first. A ring ray is cast only where a block stands high enough to count.
- Checked by a hash over every ask, its answer and every flight's result: equal to b2670828.

**A flight, answer changed by a hair:** the last 0.6 m of the run-out goes in steps of 5 cm. At 0.4 m/s it was 100 frames.

**Fewer flights:**
- A bent line is flown 4 times, not 8: from its spot with the drag and without, and from 0.12 m to each side without. I flew all eight for every ask of 7,200 leaps: of about 750 wet ones, the four I dropped found ten that the others had not.
- The same question put twice in a step is flown once.
- **The cap:** `HAND.max` 12 flights for one body in one step, counted in `MITTS.hand`. What cannot be asked within it is not dry. My first version had 8 in all, and one leap of 3,000 died because the way straight down was no longer asked. So own and bent lines stop at 8, and straight down may use the last 4.

I did not use an answer from one frame to the next, nor a cheaper ask before the last frame: neither was needed.

**The stray deep leap (minor 3), mended.** The boss turned into it as fast as the push eased it out. A leap that flies within 45 degrees of straight against the way the push takes it, for more than 0.012 s, now counts as one at the boss. turn-339: 0.062 m before, 0.561 at A6.24, 0.061 now.

**The missed cut (minor 1), mended within the cap.** It happens where the boss stops short at a pose it cannot stand in. The hand remembers that it left a leap uncut because a touch was foreseen; if the touch does not come, it asks and cuts in the next frame. oracle3 SEED=9341 N=300: 1 dead at A6.24, 0 now. A second such scene (boss-push seed 62411), met 81 slightly different ways: 54 die at A6.24, 0 now.

## 3. Cost
`cost.mjs` (the measure of `leapcost.mjs`, and the frame at 30 Hz), N=300 x stand / walk / turn, each run alone, three times. ms of the whole push in frames with a leap in hand.

| seed, rate | frames | p99 | max | over 2 ms | over 4 ms |
|---|---|---|---|---|---|
| 21, 60 Hz | 4,128 | 0.61, 0.62, 0.64 | 2.2, 2.0, 2.3 | 2, 1, 2 | 0 |
| 9361, 60 Hz | 4,915 | 0.82, 0.82, 0.81 | 1.8, 2.4, 2.1 | 0, 2, 1 | 0 |
| 9362, 60 Hz | 4,711 | 0.69, 0.72, 0.72 | 2.3, 2.5, 2.3 | 1, 1, 1 | 0 |
| 21, 120 Hz | 8,119 | 0.64, 0.62, 0.66 | 3.2, 3.4, 3.1 | 4, 5, 5 | 0 |
| 21, 30 Hz, a step | 4,182 | 0.62, 0.64, 0.61 | 2.3, 2.1, 2.1 | | 0 |
| 21, 30 Hz, a frame (two steps) | 2,361 | 1.004, 0.987, 0.984 | 2.6, 2.4, 2.3 | 3, 3, 2 | 0 |

The limit is 1 frame in 200 over 2 ms; the worst here is 1 in 787. Most of these frames are among the first few asks of the process (index 0 to 149 in every run), so I take them for code not yet compiled.
On the same machine, SEED=9361 at 60 Hz: before p99 0.23, max 1.6; A6.24 p99 7.84, max 14.3, 490 frames over 2 ms. `leapcost.mjs` itself, SEED=9361 now: push p99 0.82, max 1.7; one ask p99 1.1.

| by kind, SEED=9361, ms an ask | A6.24 mean / p99 / max | now mean / p99 / max | flights now, mean / most |
|---|---|---|---|
| own line and at the boss | 0.45 / 1.35 / 1.5 | 0.05 / 0.26 / 0.9 | 1 / 1 |
| bent | 4.5 / 9.5 / 14.3 | 0.29 / 1.41 / 1.7 | 3.6 / 4 |
| straight down | 1.7 / 3.0 / 3.0 | 0.09 / 0.28 / 0.3 | 4 / 4 |

**Flights in one step: most 12, the cap.** It cut an ask short once in each cost run, twice at most in a page run.
Ruling 30's lines (bosslava-trace, SEED=72101) do not move: average 0.019 ms before and now, p99 0.121 and 0.123.

## 4. The sets
Before, A6.24, now. The first two columns are the A6.24 round's own logs of the same commands; I ran natural 7001 (both trees) and kinds 8245 (A6.24) again and got the same output. "Cancelled" and "by hand" as in LEAD-REPORT-A6-24.md section 3.

| set | leaps | cancelled | dead only with the push | by hand | saved |
|---|---|---|---|---|---|
| natural 7001 | 600 | 138, 2, 2 | 3, 0, 0 |  |  |
| natural 8241 | 600 | 123, 5, 5 | 4, 0, 0 |  |  |
| natural 8242 | 600 | 140, 3, 3 | 6, 0, 0 |  |  |
| natural 7002 walk, 30 Hz | 120 | 46, 1, 1 | 0, 0, 0 |  |  |
| natural 7002 walk, 120 Hz | 120 | 47, 0, 0 | 1, 1, 1 |  |  |
| natural 7001 walk, 30 Hz | 120 | 59, 2, 2 | 0, 0, 0 |  |  |
| natural 7001 walk, 120 Hz | 120 | 55, 1, 1 | 0, 0, 0 |  |  |
| natural all round 7003, idle, N=300 | 600 | 177, 143, 142 | 14, 0, 0 |  | 44, 54, 54 |
| natural all round 7003, six rows | 600 | 142, 111, 112 | 9, 0, 0 |  | 41, 54, 54 |
| natural all round 8243 | 600 | 136, 103, 103 | 4, 0, 0 |  | 44, 60, 60 |
| natural all round 8244 | 600 | 147, 120, 121 | 5, 0, 0 |  | 45, 59, 59 |
| away 4 | 418 | 177, 10, 10 | 5, 1, 1 |  |  |
| away 3 | 394 | 157, 9, 10 | 10, 4, 4 |  |  |
| away 8241 | 390 | 197, 13, 14 | 5, 0, 0 |  |  |
| away 8242 | 361 | 150, 5, 5 | 8, 4, 4 |  |  |
| kinds 21 | 2700 | 681, 528, 543 | 30, 2, 2 | 26, 0, 0 | 181, 203, 204 |
| kinds 11 | 2700 | 656, 459, 478 | 24, 3, 3 | 19, 0, 0 | 195, 219, 219 |
| kinds 8241 | 2700 | 693, 510, 525 | 24, 4, 4 | 18, 0, 0 | 183, 207, 207 |
| kinds 8242 | 2700 | 666, 482, 499 | 20, 1, 1 | 16, 0, 0 | 204, 236, 236 |
| kinds 21, charge ram | 900 | 65, 50, 53 | 1, 0, 0 | 1, 0, 0 | 25, 29, 29 |
| kinds 8245, 30 Hz | 2700 | 668, 488, 501 | 24, 1, 1 | 21, 0, 0 | 208, 228, 228 |
| kinds 8246, 120 Hz | 1800 | 462, 339, 347 | 13, 2, 2 | 11, 0, 0 | 110, 122, 122 |
| **all** |  | 5782, 3384, 3477 | 210, 23, 23 | 112, 0, 0 | 1280, 1471, 1472 |

Row by row (`tab.py b m a`): no row's deaths differ from A6.24, none is above before, and no row saves fewer than 95 % of A6.24's.

## 5. Proof
- **Not in a leap, 0 lines differ from 913db8a1:** mine0 44105 and 44106, mine 44102 and 44103, rv 62211 and 62213, far, kinds with every kind but mitts (SEED=11 N=250), roll2.
- **Nine matches, hash identical:** caldera boss 62405, 62406, 62407 (Mitts); calamari, treehills, kelpline, bluestone; caldera Turf War with Mitts bots 62408 and 62409.
- **A bot's own check:** `mbot.mjs N=200 SEED=5` takes 126 + 117 + 118 = 361; none dead.
- **The model** (`oracle3.mjs`, the lab without the "under -0.2 is dead" shortcut), asks flown for real:

| | asks flown | said dry, was wet | said wet, was dry | off at the end, median / p95 / worst |
|---|---|---|---|---|
| 60 Hz, now (seeds 9341, 9344) | 3,784 | 0 | 56 | 0.004 / 0.007 / 4.0 m |
| 60 Hz, A6.24, same seeds | 3,738 | 0 | 57 | 0.004 / 0.007 / 4.0 m |
| 30 Hz, now | 964 | 0 | 12 | 0.004 / 0.79 / 7.1 m |
| 120 Hz, now | 970 | 0 | 8 | 0.004 / 0.006 / 3.6 m |

  The metres are for the kid's own line. I did not look into the far ones; the review found them to be leaps that slide off a roof.
- **Roofs (ruling 55 g):** of 5,980 leaps the hand had, 171 came down on a roof; 170 slid to dry floor, 1 was still on the roof when its scene ended, 0 ended in the lava.
- **Cling probe** (SEED=1 N=200, 17 leaps): the same output on all three trees. Still thin.

**Leaps at the boss**, nine `into.mjs` sets, 15,600 leaps, before / A6.24 / now:

| set | deepest, m | longest over 0.3 m, s | sum over 0.3 m, s | ended in the lava |
|---|---|---|---|---|
| 1 | 2.07 / 2.07 / 2.07 | 0.32 / 0.32 / 0.32 | 1.65 / 1.65 / 1.65 | 30 / 0 / 0 |
| 2 | 1.97 / 1.97 / 1.97 | 0.33 / 0.33 / 0.33 | 1.90 / 1.90 / 1.90 | 29 / 3 / 3 |
| 3 | 1.64 / 1.64 / 1.64 | 0.40 / 0.40 / 0.40 | 1.25 / 1.25 / 1.25 | 28 / 4 / 4 |
| 4 | 0.78 / 0.78 / 0.78 | 0.23 / 0.23 / 0.23 | 0.97 / 0.75 / 0.75 | 27 / 3 / 3 |
| 5 | 0.85 / 0.85 / 0.85 | 0.23 / 0.23 / 0.23 | 1.38 / 1.08 / 1.08 | 24 / 1 / 1 |
| 6 | 0.92 / 0.92 / 0.92 | 0.25 / 0.25 / 0.25 | 0.58 / 0.58 / 0.58 | 21 / 2 / 2 |
| 7, 30 Hz | 1.53 / 1.53 / 1.53 | 0.45 / 0.45 / 0.45 | 2.47 / 2.47 / 2.47 | 26 / 3 / 3 |
| 8, 120 Hz | 1.67 / 1.67 / 1.67 | 0.39 / 0.39 / 0.39 | 1.48 / 1.65 / 1.43 | 13 / 0 / 0 |
| 9, 120 Hz | 1.81 / 1.81 / 1.81 | 0.55 / 0.55 / 0.55 | 2.47 / 2.43 / 2.43 | 36 / 0 / 0 |
| all | | | 14.15 / 13.77 / 13.55 | 234 / 16 / 16 |

No set is worse than before in any column. Seconds in the boss at any depth, for leaps dry on both trees, change by -0.4 to +3.4 %.

**Pages, at the final code:** boss-push default parts 43/43 (with `leap`), `only=rolls` 7/7, `only=leap` at 30 and at 120 Hz 5/5 each, `seed=62411` 5/5; bosslava-trace 14/14; boss-wedge SEED=1, 2, 3 3/3 each, `only=turn` 2/2; sub-dash `boss` 4/4; lava-leap 3/3; mitts-flight 2/2; mitts-special 2/2. dashm on the seven seeds: no lava death.

**Electron on this Mac, at the final code:** boss-push `only=leap` 5/5 (push p99 0.4 ms, max 1.4, most 10 flights); mitts-flight 2/2.

## 6. The test, part `leap`
- **Row 1:** 2 in 100 at 60 Hz, 4 in 100 at 30 and 120 Hz.
- **Row 2:** each death by the hand is flown again from its last frame in hand, with all the speed out and with the part toward the missing floor out. It is a (c) case only if both end in the lava. For every seed: at most 1 in 200 such deaths, at most one of them not a (c) case. With the cuts switched off, seed 62411 gives 17 deaths, none a (c) case, and the row fails; the old row would have called them proven.
- **New row:** flights in a step never above the cap, and push p99 at most 2 ms.
- On 913db8a1 rows 1, 2 and the new one fail (60, 30 and 120 Hz: 2/5). On b2670828 only the new one fails (4/5): it has no counter, and its p99 was 7.5 ms.
- No death was left at my head on the default seed, so the re-flying has only been seen to answer "not a (c) case"; a true (c) case has not come up.

## 7. How I ran things, and what is open
1. **A breach:** early on, while two set runs were going, I started two short node runs beside them, because my own gate counted wrongly. Three ran at once for perhaps a minute. The gate was mended and later runs kept to two. During the Electron runs two node runs of mine were also going.
2. The laptop slept from the 24th to the 26th in the middle of a cost run; I threw that run away.
3. The sets were run at three stages (cap 8, cap 12, final). The numbers here are the final ones only.
4. The cost was measured on this Mac alone. The page row trips at 2 ms p99, so a machine three times slower may trip it.
5. Not tested: online (nothing new is sent), a leap bent into a clingable wall on its own.

## 8. Owed to the Mac mini: the whole round, A6.24 and A6.24b (nothing queued)
```
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=leap;hz=30' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=leap;hz=120' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=leap;seed=62411' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/boss-wedge.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/sub-dash.js PAGE_ARGS=boss tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/mitts-flight.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/lava-leap.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=turf WATCHDOG=900000 PAGE=tools/botlab/tests/mitts-special.js tools/botlab/run.sh tools/botlab/page.cjs
(R=$(git rev-parse --show-toplevel); cd tools/botlab/jobs/batch5/stages/caldera/review-tools/a6-24b && for q in "21 60" "9361 60" "9362 60" "21 30" "21 120"; do set -- $q; ROOT=$R HARN=$R TMP_DIR=/tmp MODE=boss SEED=$1 HZ=$2 N=300 KIND=mitts MO=stand,walk,turn SCRIPT=./kinds.mjs node --import ../node/hook.mjs cost.mjs | grep -E '^(COST|KIND)'; done)
```
The last one is plain node (bash) and should run with nothing beside it.

## Commits
Game: 855bedeb and 79b4c9ad (`boss.js`, `mitts.js`; the second also one bound in the test). Test: b5e124d1. Then this report and the scripts.
