# A6.14 accepted; A6.17: three small things its review left (the lead, 2026-12-23, 23:45)

Branch `b5-caldera-a6-14`, worktree `/Users/danielosling/Desktop/1/st-b5-caldera-ret`. This file is the binding order
for round A6.17; it is a file of its own so that the branches merge without a conflict in LEAD-NOTES.md. The lead
copies it into LEAD-NOTES at the release merge.

## A6.14 came back: ACCEPTED at 799f4950 (code 096cecbb)
The builder's report is `LEAD-REPORT-A6-14.md`; the code review
(`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-14-review/review-a6-14.json`) is PASS:
no blocker, no major, four minors. Under `src/` only `src/game/lava.js` and `showPreview` in `src/game/kits/mitts.js`
changed.
- The return from a moving top: with the player's brain off, Ink Jet and Zipline on all 14 stones at every second 60
  to 75 and on all 6 Organs at every second 20 to 50 and 60 to 75: 0 deaths in the reviewer's 896 + 1128 + 564 + 840
  returns, every Organ landing on the top, the marker never over open lava, never back, at most one move. The same
  page on eeda2456: stones 168 of 168 dead, Organ L 38 of 52. The builder's lava-spret 24/24 (12/24 on the old file),
  net-spret 10/10 (8/10 on the old source; markers 0.007 m apart on the two screens), fuzz 75 of 620 dead before, 0
  after. Seeded matches: the per-frame hash is identical in three of four, and the fourth differs where a jump to a
  teammate on Organ L aims at the top as it will be (right).
- The Mitts' cross lies on the lava (y -0.55 at LOW, 0.85 at HIGH); Halyard's stays on the sea; the leap, its flight
  check and the bots' use are unchanged (60 Mitts presses hash-identical).
- Round A5.3's line "the kid lands dry in every case" is corrected in the report: it was true of its own cases only,
  and one of them had passed because the test's brain walked the kid away.

## Rulings on the four minors
**Ruling 27 (a return onto a stone).** A return or a super jump lands on a Pumice stone only if the stone is up at
touchdown and for **3 s** after (it was 1.5 s: the reviewer's idle kids burnt from 1.52 s after landing, 60 of 196;
a kid coming out of a flight needs the time to see where it is and step off). Otherwise the return goes to the dry
node, as now. Nothing else about stones changes (a kid who walks onto a sinking stone is the stage's game).

**Ruling 31 (the Ink Jet's hover).** The Ink Jet hovers by the height it was set off at, as before A6.14; only the
place it RETURNS to rides with the top. (A6.14 moved `s.origin`, and `specials.js` 1686 hovers by `s.origin.y`: a kid
set off on Organ L in the rise hovered up to 1.8 m higher over the lake, and lower in the fall. Nobody ordered that.)
One small hunk in `src/game/specials.js`: the take-off height kept in a field of its own (`hoverY`), used where the
hover reads `s.origin.y`.

**Ruling 32 (the cross must be seen).** The Mitts' "no landing" cross on a stage's own liquid is drawn so that the
player sees it: not hidden behind a rim it lies behind (the arc's line is drawn without a depth test already), and
readable against the lava (a dark or white outline, and a size that holds at 13 m and more). On the sea (Halyard and
every stage without a liquid of its own) the cross does not change by a pixel.

**The fourth minor (the report's gates):** the round adds the list "owed to the Mac mini" for A6.14 and A6.17 with the
exact command lines.

Also noted, no order: a special set off in a hop over an ordinary floor returns to the spot in the air and drops up to
about 2 m onto that floor (nobody dies of it). An overtime cancel or a stage-clock correction during the flight home
is untested: batch 6 list.

## The order, A6.17
One builder; small. Under `src/`:
1. `src/game/lava.js` `_landLost`: the stone margin by ruling 27 (the one number, and its comment). The marker's rule
   in `returnSpot` ("never back onto a stone") stays.
2. `src/game/specials.js`: the Ink Jet's hover by ruling 31 (one hunk at the jet's start and one where the hover
   reads the height; the Zipline has no hover, check that nothing else reads `origin.y` for a height).
3. `src/game/kits/mitts.js`: the preview's cross by ruling 32 (`showPreview` and where the cross's mesh and material
   are made; for the liquid case only: if the look is changed by a second mesh or material, the sea's cross keeps the
   old one).
Each hunk tagged `[b5-caldera]`, one commit an item. Nothing else under `src/`.

Proof (plain node unless said; "before" = 799f4950, and eeda2456 where named):
- 1: lava-spret 24/24; the reviewer's page `caldera-a6-14-review/ret.js` (its "post" set: Zipline set off at 62.6 to
  68.6 on the stones, watched 4 s after landing): no idle kid burns sooner than 3 s after touchdown, and the count of
  returns sent to the dry node before and after; the stones set (896) and the fuzz (`a6-14-fuzz.js`, three seeds): 0
  deaths; lava.js 60/60; lava-leap 3/3; lava-notch 3/3.
- 2: the reviewer's `hover.js` (flown out over the lake): Organ L set off at 37, at 69, and race5 at 71: the height
  after 6 s equals eeda2456's within 0.02 m (6.33, 8.44, 5.00); the return still lands on the top (lava-spret's Organ
  rows, the reviewer's Organ set 1128 of 1128 on the top); a seeded Turf War on Halyard and on caldera with the whole
  lobby on the Ink Jet: Halyard's per-frame hash identical to 799f4950's, caldera's differs only where a jet was set
  off on a moving top (say where).
- 3: pictures into `out/a6-17/` (jpg), before and after, each from the player's camera: the island at LOW aiming at
  the lake (the case where the cross was hidden behind the Casting Floor's rim), a bank at LOW, the lake at HIGH, a
  far aim (13 m or more), and Halyard aiming at the sea (identical before and after: compare the two files' pixels
  and give the number that differ). mitts-flight 2/2, mitts-special 2/2, lava-leap 3/3; a real PlayerController's
  60 Mitts presses give the same all-actor hash as 799f4950.
- In Electron on this Mac only the pictures and ONE run of lava.js; everything else of an Electron gate goes into the
  report under "owed to the Mac mini" (the Mac mini is paused by the user: queue NO job).
Report: `LEAD-REPORT-A6-17.md` (a new file), with the "owed to the Mac mini" list for A6.14 and A6.17 together.
Then a short read-only review.

## A6.17 came back (the lead, 2026-12-24, 01:25): items 1 and 3 accepted; ruling 31 WITHDRAWN (ruling 33)
Builder's report `LEAD-REPORT-A6-17.md` (head df77cb04); review
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-17-review/review-a6-17.json`: REDO on one
major, in item 2 only.
- **Item 1, the stone margin (019c190a): accepted.** The reviewer's own 480 returns on four stones: 0 deaths at
  landing, the soonest idle burn 3.43 s after touchdown, the marker never over open lava, never back, at most one
  move. The builder: soonest 3.32 s (1.55 before), 28 burnt within 4 s (66 before), 168 of 196 sent to a dry node (130).
- **Item 3, the cross (0a7ffdbb): accepted.** The liquid case has its own mesh: red with a white and a dark edge,
  drawn over what hides it, leaning to the camera, holding its size from 14 m on. Seen at once in all five lava views
  (`out/a6-17/mitts-cross-before-after.jpg`: the lead looked too). The sea's cross: 0 pixels differ in the preview at
  both Halyard spots (fixed camera, the sea's clock stopped: `out/a6-17/ha-*-mark.png` against `hb-*-mark.png`).
- **Item 2, the hover: the ruling was wrong.** Ruling 31 as written (584c6079) dropped kids into the lava: `end()`
  in specials.js flies a kid home only from more than 2.5 m away, and a jet held at its take-off height hangs only
  about 1.5 m over a top that has risen 2.35 m, so a kid 0.4 to 1 m off Organ L's rim got no flight home: 124 dead of
  900 (0 at 799f4950). The builder's exception (bc402a90) took that to 0 but made a step in the height at 3.2 m, and
  it fired on tops that stand still too (0.42 m too high beside Organ L: the reviewer's major).

**Ruling 33 (replaces ruling 31).** The Ink Jet's hover reads the height of the place it returns to, as A6.14 left
it and as the code always did ("never lower than above the take-off point"); on a top that moves, that place and so
the hover ride with the top. That is what keeps the jet more than 2.5 m from its return place, and so what makes
`end()` fly everybody home; it is one smooth motion with the column, and over the lake it holds the jet's height
over the lava as the lava moves. It reaches nothing a jet set off on the risen top does not reach. Both hover commits
are reverted by the lead: `src/game/specials.js` is 799f4950's again, byte for byte, and A6.14's review of the hover
(1128 of 1128 returns on the top, 0 of 900 at the rim) stands. The reviewer of A6.14 offered this choice ("or have
the lead accept it in the notes"); the lead took the other one first and was wrong.

The lead re-ran at the reverted head, in plain node: lava-spret hz=60, `a6-17-rim.js`, the reviewer's `stones.js`,
the fuzz on three seeds (results in the commit that follows this one, and in
`/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/lead-a6-17/`).
TELL THE USER: an Ink Jet set off on an Organ column hovers with the column as it rises and falls.
