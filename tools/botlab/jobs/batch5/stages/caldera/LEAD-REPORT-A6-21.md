# A6.21: a roll or a dash the boss SHOVES never leads off its floor either (builder's report, 2026-12-24)

Branch `b5-caldera-a6-18`. "Before" is 6e40815d, "after" is a9c1bc66 (the only game commit). Plain node unless it says Electron.
Logs: `/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21/log/` and `n/`; new probes: `review-tools/a6-21/`.

**Result:** the change is in. The three named scenes die on the old `boss.js` and live on the new one, and nothing the order forbids turned up.
One number got slightly worse: one deep spell is 0.03 s longer (section 2, "Deep spells"). For you to judge: section 5.

## 1. What was built
- **`src/boss/boss.js`** (the only file under `src/`): `_pushOne` calls `_keepLine` in every frame it has a rolling or dashing body in hand (`if (D)`).
  The variable `bent` was dead and is gone. `E.ox`, `E.oz` (the pressed line) are kept: a new press is a line that is not the one the push left.
  I kept `else E.lx = E.lz = 9`, so a line left over from an earlier roll is never taken for the present one. `_keepLine` itself is unchanged.
- **`tools/botlab/tests/boss-push.js`, 'rolls':**
  - the three scenes by name; each must also be dry without the push and dry with it off from the roll on;
  - dualies as a third kind, with random numbers of their own, so a seed's rolls and dashes are the same scenes as before;
  - every push-only death is run again with the push off from the roll on. Still dead = shoved before its roll: counted in `only`, listed under `shoved`,
    no failure. **"From the press on" is measured from the first frame of the roll or dash**, not of the button: a Dash Pellet starts some frames
    after its button, and a shove in between is still one before the roll;
  - the known older seeds are named with their scenes in a comment.
- **Options** are read after `;` or `,` alike. An unknown key or part, an empty value, or an option that no running part reads fails the run
  (tried: `q=3`, `only=ease,n=60`, `hz=`, `only=roll`, `rolls`, `part=wlk`; each a FAIL line).

## 2. The "think about" list
**The three scenes** (stick let go; reproduced first with the reviewer's `mine0.mjs`)

| Scene | before: in the lava at | after |
|---|---|---|
| 44105 id 3942, dualies, 60 Hz | 0.65 s | dry |
| 44105 id 6691, dualies, 144 Hz | 0.58 s | dry |
| 44106 id 1512, dash, 60 Hz | 0.67 s | dry |

**A roll along a lip** still goes on: least 0.86 of the free way (324 presses, dualies now among them), as before. **Lines the boss never touches:**
`far.mjs`, 1800 presses, all identical (152 far from any refused spot, 1648 nearer).

**The price of ruling 43** (`price.mjs`, seeds 62101 and 62102: 5520 presses in ANY direction, within 1 m of the lava, starting 0 to 0.4 m inside the
boss's outline, the stick let go; twins, dualies, dash, 840 air dashes; 30, 60, 144 Hz)

| | before | after |
|---|---|---|
| In the boss's hand during the roll or dash | 3767 | 3767 |
| Line turned or cut | 1347 | 1948 |
| Lava deaths, the kid's own included | 889 | 612 (277 saved, 0 new) |
| Deaths only with the push | 31 | 11, none in the boss's hand during the roll |
| Over the bound / into a solid / to and fro | 0 / 0 / 1 | 0 / 0 / 0 |

- 623 presses fly differently (17 % of those in hand). Their median way falls from about 3.2 m to 1.2 m; 198 of them now go less than 0.5 m.
- **346 of those 623 were dry on both trees:** rolls that would have landed safely are shortened too. Looked at one by one for the first seed (140): 62 went down a
  dry step of over 0.5 m (ruling 44 a), 52 had ended within 0.75 m of the lava, 26 otherwise.
- No press that was never in hand changed. Over all presses the median way falls from 2.68 m to about 2.45 m.
- The reviewer's charge set (44106): all lava deaths 68 to 58, as measured in the review.

**Deep spells.** The reviewer's sets: the same spells over 0.5 s with the same lengths (0.62 and 0.55 s, the review's two, among them). In `price.mjs`, over 0.3 m for more than
0.3 s: 6 and 6, over 0.5 s: 0 and 0; 21 of 5520 presses are deep for longer (at most 0.3 s in all), 1 for shorter. **Not better everywhere:** in 'rolls' seed 44802
one dualies roll by a walking boss at 144 Hz is 0.56 s deep; before it was 0.53 s. That line was red before too.

**Rates, weapons, stick.** 30, 60 and 144 Hz, twins, dualies, dash and air dash are in the table above. `stick.mjs` 9101 to 9103 (pad, and dualies at 30 and 144 Hz): 0 deaths only
with the push in 5800 presses; over, solid, to and fro 0.

**The bots' dash check** (`dashm.mjs`, seeds 24, 31, 39): no lava death; every figure the same as before. **The cost:** section 3.

## 3. Proof
**The reviewer's presses** (deaths only with the push)

| Set | before | after | what is left |
|---|---|---|---|
| mine 44102 (8190) | 7 | 6 | shoved before the press: 1225, 2112, 4854; walk-off: 2326, 7453, 7501 |
| mine 44103 (8190) | 8 | 6 | shoved before: 370, 2009; walk-off: 1843, 4807, 7281, 8088 |
| mine 44104 (9450) | 6 | 6 | shoved before: 1434, 2311, 4380, 8717; walk-off: 2649, 3005 |
| mine0 44105 (8190) | 3 | 1 | walk-off: 4735 |
| mine0 44106, charge (2100) | 1 | 0 | |

"Shoved before" still die with the push off from the press on. All 10 walk-offs live when the stick is let go as the roll ends (`mine-letgo.mjs`, `mine0-letgo.mjs`). Over the bound and into
a solid 0; the to-and-fro hits are the same scenes as before.

- **own.mjs** 5511, 5512, 5513 (5513 at 30, 60, 144 Hz): 0. **adv3** 7201 and 7302 (`TWO=1`): 0 deaths; its three listed marks (two "refused", one "mid") are in the A6.18 logs as well.
- **'rolls'**, old `boss.js` against new:

| Seed | old | new | still red on the new one (each red on the old one too) |
|---|---|---|---|
| default 6180 | 6/7 (the three scenes) | 7/7 | |
| 6181, n=60 | 4/7 | 6/7 | one to-and-fro, 30 Hz |
| 44801, n=12 | 4/7 | 5/7 | one to-and-fro, 60 Hz; dualies 0.53 s deep, 30 Hz |
| 44802, n=25 | 4/7 | 5/7 | 0.63 s deep, 30 Hz; dualies 0.56 s (was 0.53), 144 Hz |
| 44803, n=25 | 6/7 | 7/7 | |

  Deaths only with the push on the new one: 0 on every seed and rate. (Each old run also fails the row of the three scenes.)
- **boss-push**, every default part: 39/39. **'ease'** at 60 Hz: calamari, treehills, kelpline 6/6 each.
- **40 matches** (the reviewer's seeds 73301-10, 73401-10, 73501-10, 73601-10; "before" is its logs): over the bound 0, into a solid 0, to and fro 0, squad lava deaths 0, stuck over 5 s 0, spells
  over 0.5 s 0. Sunk 30 of 40 on both. 39 of 40 identical in every counted figure; the other (twins 73410) goes another way, so twins' downs a match read 2.7 (3.4 before); dash 4.4, default 7.6, Mitts 5.4 unchanged.
- **Hashes**, seeded matches: calamari, treehills, kelpline (twins with dash), bluestone (default): identical; `_keepLine` reached 0 times.
- **bosslava-trace**, seeds 72101 to 72106 (two default, two twins, one dash, one twins with dash): 14/14 each. Push 0.019 to 0.032 ms average, 0.124 to 0.238 ms p99 (ruling 30: 0.15 and 0.5).
- **probe-bosscamp** 72301 to 72310: 7/7 each. **boss-check** 6/6. **boss-wedge** `only=turn` 2/2.
- **Electron on this Mac**, one run each, no console errors: 'rolls' 7/7 (the three scenes dry); bosslava-trace 14/14 (push 0.023 ms average, 0.2 ms p99).

## 4. Owed to the Mac mini: the one list for A6.18 and A6.21 (nothing queued)
From the repo root at this branch's head; `BOTLAB_OUT` and `SLOTS` as the runner sets them. The Electron runs of A6.18 were at its own code, so they are listed again.

```
MAP=caldera MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=ease' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=1800000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=east,south,shore,mid,ram,collar,hook,mac' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=1800000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=prop;seed=88117;n=400' tools/botlab/run.sh tools/botlab/page.cjs
MAP=calamari MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=hook,ease' tools/botlab/run.sh tools/botlab/page.cjs
MAP=treehills MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=hook,ease' tools/botlab/run.sh tools/botlab/page.cjs
MAP=kelpline MODE=boss WATCHDOG=3600000 PAGE=tools/botlab/tests/boss-push.js PAGE_ARGS='only=hook,ease' tools/botlab/run.sh tools/botlab/page.cjs
for i in $(seq 11); do MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs; done
for i in $(seq 5); do MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/probe-bosscamp.js tools/botlab/run.sh tools/botlab/page.cjs; done
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/jobs/stretch/boss-check.js tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/tests/boss-wedge.js PAGE_ARGS='only=turn' tools/botlab/run.sh tools/botlab/page.cjs
MAP=caldera MODE=boss WATCHDOG=900000 PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/push-cost.js tools/botlab/run.sh tools/botlab/page.cjs
```
'ease' on caldera has run in Electron only at edge4; how long the whole of it takes is not known.

## 5. Open
1. **Over the lava already.** A body in the air over no floor is let be by an older line at the top of `_pushOne`, before any line is asked. So a dash whose first frame carries the kid past the lip, or a jump over the lava past
   the boss, is not held back although the boss still touches it: 18 of the 612 deaths in `price.mjs`; I read 5 of them frame by frame. All 18 die without the push too. I left it: such a body has no floor to be kept on.
2. **Dry rolls shortened** (section 2): the 62 of 140 at a dry step would go with ruling 44 a (pushOk telling a dry drop from the lava).
3. Not run: two clients online (the push runs on a body's owner; no record changed); 'prop' in node this round (not a default part, not in the order).
4. **A slip in how I ran things:** from 04:19 to 04:38 a node batch that starts its next run by itself (the reviewer's sets and own.mjs) ran beside other node runs of mine, among them the loop over the 'rolls' seeds,
   and beside the Electron 'rolls' run. Never more than two node runs at once, the swap rule read before each. After that, one batch at a time.

## Commits
a9c1bc66 (`boss.js`), 38984651 and a9ec4ee5 (`boss-push.js`), 14b49062 (probes), and this report.
