# A6.24: the boss's hand asks a Mitts leap for its whole flight (the lead, 2026-12-24, 10:50)

Branch `b5-caldera-a6-24`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-dash`, cut from the release head
55fa7d0b (code head 913db8a1: A6.13 to A6.23 all in). This file is the binding order for round A6.24, the LAST
round of review 6.

## What the cross-round review found (BF-1 and BF-2)
Records: `review-tools/integ-review/boss-flights-review.json` and `boss-flights-verify.json`; scripts in
`review-tools/integ-review/boss-flights/` (the reviewer's) and `…/boss-flights/verify/` (the checker's). Their
`go.sh` names the scratch folder they ran in: copy what you use into `review-tools/a6-24/` with a `go.sh` of your
own. Their logs are in `.botlab/b5-scratch/caldera-integ/boss-flights/log/` and `…/verify/log/` (read-only).

Both findings give the SAME counts on the tree before A6.13 (512a944f): they are older than review 6's later
rounds, and no round has looked at them.

**BF-1 (major).** `_pushOne` (src/boss/boss.js) ends by asking `_keeps`, which asks the stage's pushOk whether
there is floor under the next 0.25 s of the body's velocity (3.5 m at a leap's 13 m/s). A Sponge Mitts leap over a
gap of lava always fails that: the part of the velocity toward the gap is taken out, or all of it. mitts.js
`update()` then sees over 2.2 m/s between the body's velocity and the leap's line (`kit.leapV`), sets `kit.slid`
and never writes the launch speed again. One or two frames of the boss's touch are enough.
- Charged in place beside the boss with the push on, aimed within 60 degrees of straight away from it, the free
  flight crossing lava and landing dry (the checker's `verify/natural.mjs`, `N=100 SEED=7001`): leaps ended under
  40 % of their free way, stick idle / held away while charging: **walking boss 57 / 40 of 100, turning 22 / 13,
  standing 6 / 0**. At 30 Hz walking 24 and 22 of 60, at 120 Hz 27 and 20 of 60.
- The reviewer's `away.mjs` (the kid set 0.02 to 0.3 m into the boss at release): `N=300 SEED=4 KIND=mitts`: 177
  of 418 (66 of 219 standing, 111 of 199 walking); median way beside a walking boss 3.23 m for 12.36 m.
  One trail: walking boss, start (-12.79, 3.86): in the release frame (-4.7, 12.1) becomes (3.7, 3.7), the boss
  never touches the body again, it comes down 3.4 m off instead of 14.6 m.
- Proved by ablation (`NOKEEP=1 N=100 SEED=7001 … natural2.mjs`): with `_keeps` answering true for a leaping body
  the six counts go to 0, 0, 1, 0, 0, 0, **but lava deaths only with the push go from 3 to 7 of 600**. So "ask
  nothing" is not the mend.

**BF-2 (minor).** A leap that grazes the boss is bent and comes down in the lava up to a second later:
`SEED=21 N=900 KIND=mitts MO=stand,walk,turn … kinds.mjs`: 2700 leaps in all directions from lip cells, 1637
touched by the hand, **30 dead only with the push, 26 of them by the hand after the release** (4 of those still
dead when the kid steers back), **181 saved** by the push. Trail mitts-stand-215: one frame of contact 0.14 m
deep, 2.2 m up, turns (5.8, 9.4) into (-3.7, 3.7); the body drifts 1 s into the lava at (-6.16, -18.24); the free
leap lands dry at (2.13, -10.95). Charged in place, all directions (`ANY=1 FAN=180 SEED=7003 … natural.mjs`): 4 of
600 dead only with the push, 63 saved.

The reviewer's sketch (`lab.mjs`, `FIX=1`, line 53: a page-only patch of `_keeps`): cancelled leaps 177 to 4 of
418 and BF-2's 26 to 15, but deaths in the leap-away set rose from 5 to 13 of 418. Untuned; read it, do not copy it.

## Ruling
**Ruling 54 (the boss's hand and a Mitts leap).** A leap is judged as a roll or a dash is since rulings 28, 43
and 44: by the WHOLE of what is left of it, not by 0.25 s along the floor. In a frame the boss has a leaping
Mitts kid in hand (`kit.mitts`, `kit.leaping`, in the air), the velocity the hand leaves the body with is asked
for its whole flight to the landing and the run-out after it, by the kit's own flight model (`flyLeap` in
src/game/kits/mitts.js, which a bot's leap is checked with), the lava as it will be at that time:
- (a) it comes down dry on floor the stage allows: the velocity stays as it is. A leap away from the boss is the
  kid's own leap; the hand does not cut it;
- (b) it does not: the hand takes out what leads there, the least that makes the flight dry: first the part
  toward the missing floor (what `_pushOne` does today), if THAT flight is dry; else all of the horizontal speed,
  where the body then comes down dry on allowed floor (it drops beside the boss, as a cancelled leap does today);
- (c) nothing dry: what today's code leaves; counted by the test, each case named;
- a leap INTO the boss is stopped by it as today: the body is never deeper in the boss, nor longer in it, than at
  913db8a1; the into-the-boss part of the velocity is taken out before anything is asked, as today;
- a leap the hand never has is the kid's own, as a roll is (ruling 43).
What the boss does to every body that is NOT in a Mitts leap does not change by one bit.

## The order, A6.24
One builder. Under `src/` ONLY `src/boss/boss.js` and `src/game/kits/mitts.js`; the latter only so far as the
hand needs the kit's flight model for a leap already under way (an exported function, or `flyLeap` given the
state to start from). Each hunk tagged `[b5-caldera]`. A bot's own leap check (`botFlightOk` → `flyLeap`) must
get the same answer, number for number, as at 913db8a1.

1. FIRST reproduce at 913db8a1's src: natural.mjs `N=100 SEED=7001` (57 / 40 / 22 / 13 / 6 / 0), away.mjs
   `N=300 SEED=4 KIND=mitts` (177 of 418) and kinds.mjs `SEED=21 N=900 KIND=mitts MO=stand,walk,turn` (30 / 26 /
   181). Trace ONE cancelled leap and ONE bent leap frame by frame: the velocity before and after each step of
   `_pushOne` (the part into the boss; the step; `_keeps` and what it asked), `kit.slid`, `kit.leapV`. Say
   whether the reading above holds. If the cause is something else, stop and report it before building.
2. The mend by ruling 54. Think about, and answer each in the report with what you measured:
   - WHICH frames: only where `_pushOne` runs for a body with `kit.mitts && kit.leaping` in the air and `S` (the
     stage's pushOk) exists. For every other body the same arithmetic in the same order as today. The early
     return at the top of `_pushOne` ("in the air over no floor … lets it be") stays as it is: say what it
     already covers of a leap and what it does not;
   - WHAT flight: from the body's spot after the push's step, with the velocity the hand would leave, all three
     parts (the leap is under way: its vertical speed NOW, not the launch's), `slid` as mitts.js will set it in
     the next frame (over 2.2 m/s from `leapV`), the air drag `update()` applies to a slid one, the walls it meets,
     the landing and the run-out (flyLeap's 'refLand', 'refRun', 'refSlide'), the lava's height at that time;
   - `update()` writes `leapV` back every frame while the leap has not slid: a change of under 2.2 m/s by the hand
     is undone the next frame, only the step stays. The flight you ask must be the flight the body will fly;
   - HOW SURE: the boss may touch the body again in the next frames (a walking boss follows at 3.8 m/s, a
     charging one faster), and each touch steps it a few centimetres. The checker's ablation shows deaths rise if
     the answer is taken as exact. A margin on the landing, asking again in every frame in hand, or both: decide
     by the death counts;
   - a leap INTO the boss (the Mitts' own attack: the glove smash on the boss): deepest overlap and seconds over
     0.3 m deep, over a set of leaps aimed at the boss from all round it, at 913db8a1 and at your head: not worse;
   - the charge ram (`JUMP_V`: a body the charging boss throws) while a leap is charged or flown;
   - the landing: `kit.landT`, the landing protection and the smash where the hand dropped the kid ((b), all of
     the horizontal speed out): the kit must still end the leap as a landing, not hang in a leap state;
   - a cling: a leap from a wall cling beside the boss, and a leap that the hand bends into a clingable wall;
   - 30, 60 and 120 Hz (the flight model steps at 1/60 s);
   - ONLINE, by reading (nothing online is run here): which client runs `_pushOne` for a guest's kid; on a client
     where the kid is REMOTE its kit state comes from `netIn` (the `leaping` bit; is `leapV` set there?): the new
     branch must neither throw nor judge by a `leapV` of zero. Say what each side does and whether anything new
     has to be sent (it should not);
   - stages without pushOk (Calamari, Treehills, Kelpline, Bluestone): `S` is null, nothing is asked: 0 asks;
   - A6.23's stand-in body in kits/dash.js (`_fb`) calls `_keepLine` only; its weaponRunner has no `kit` and its
     `weapon` is null: nothing you add may be reached by it, or it reads `kit` with `?.`;
   - the COST of one ask (mean, p99, max in ms; how many asks a leap in hand makes) and of the push in a frame
     with a leaping body in hand. Ruling 30's ceilings for the push stay: bosslava-trace's cost lines must not
     move (no leap is flown there).
3. Tests: `tools/botlab/tests/boss-push.js` gets a part `leap` (in PARTS, in the default set on Highmark, its
   options `seed`, `n`, `hz` in READ), seeded, the leap charged in place with the push on as natural.mjs does
   (not set into the boss by hand), `me.bot = null` for a kid that presses nothing else:
   - row 1, BF-1: leaps aimed within 60 degrees of straight away from a walking, a turning and a standing boss,
     whose free flight (push off) crosses lava and lands dry: at most 2 in 100 of each end under 40 % of their
     free way; no more die only with the push than with 913db8a1's files on the same scenes;
   - row 2, BF-2: leaps in all directions from lip cells beside the boss: lava deaths only with the push and by
     the hand AFTER the release (dry with the push switched off from the release frame on): each one is a
     ruling 54 (c) case (the page proves it: no candidate was dry), and they are at most half of what 913db8a1's
     files give on the same scenes; the leaps the push saves are not fewer than there by more than 5 %;
   - row 3: leaps aimed at the boss: never deeper in it nor longer in it than the bound you measure at 913db8a1;
   - rows 1 and 2 must FAIL with 913db8a1's boss.js and mitts.js (show the run) and pass with yours; run them at
     60 Hz by default and say what `hz=30` and `hz=120` give.
4. Proof, plain node (before = 913db8a1; make your own copy under your scratch with `git archive`):
   - every body not in a leap, the boss is the same: `review-tools/a6-18-review/mine0.mjs` and `mine.mjs` on their
     seeds, `review-tools/a6-21-review/rv.mjs` on two seeds, `review-tools/a6-18/far.mjs`: identical position by
     position; the checker's `verify/roll2.mjs` 0 mismatches; kinds.mjs with every KIND but mitts at
     `SEED=11 N=250`: every count identical to 913db8a1;
   - boss-push `only=rolls` 7/7 and the default parts 39/39 plus yours; `bosslava-trace.js` 14/14 with its cost
     lines; `boss-wedge.js` 3/3 and `only=turn`; `sub-dash.js` `boss` 4/4 with worst 0.45;
   - Boss matches, per-frame hash identical to 913db8a1 (`review-tools/a6-21-review/hashes.sh`,
     `review-tools/node/mhash.mjs`): on caldera one with Dash Pellet kits, one without, and one with a Mitts
     SQUAD (Boss Battle bots never leap: identical too); one on each of calamari, treehills, kelpline, bluestone;
   - a bot's leap check is the same: one Turf match on caldera with Mitts bots hash-identical to 913db8a1;
     `lava-leap.js` 3/3, `mitts-flight.js` 2/2, `mitts-special.js` 2/2; the reviewer's `mbot.mjs N=200 SEED=5`
     gives its 361 / 3 / 165 again (BF-3 is NOT in this round);
   - the three sets, before and after, in ONE table: natural.mjs (its six rows at 60 Hz; walking at 30 and
     120 Hz; `ANY=1 FAN=180 SEED=7003`), away.mjs (`SEED=4` and `SEED=3`), kinds.mjs KIND=mitts (`SEED=21` and
     `SEED=11`), and two seeds of your own for each: cancelled, dead only with the push, by the hand after the
     release, saved, (c) cases. **Dead only with the push must not rise in ANY row.**
   - `review-tools/node/dashm.mjs` (SUB=dash MODE=boss) on seeds 24, 31, 39, 119 and WEAPON=blade 4, 21, 42:
     0 lava deaths each.
5. The report: `LEAD-REPORT-A6-24.md` (a NEW file), with a section "owed to the Mac mini" of exact command lines
   (it adds to the boss block of the final record; nothing is queued: the Mac mini is paused by the user).
6. In Electron on this Mac TWO single runs: `MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js
   PAGE_ARGS='only=leap' WATCHDOG=3600000` and `MAP=caldera MODE=turf PAGE=tools/botlab/tests/mitts-flight.js
   WATCHDOG=900000`.

**If it does not come clean** (a position differs for a body not in a leap; a hash differs; dead only with the
push rises in any row; boss-push's default parts or bosslava-trace move; a leap into the boss goes deeper): leave
`src/` and `tools/botlab/tests/` exactly as 913db8a1 has them and write the report: what you built, the numbers,
the scenes, and what stood in the way, for batch 6. No test row that fails at the head is added.

Then a read-only review.
