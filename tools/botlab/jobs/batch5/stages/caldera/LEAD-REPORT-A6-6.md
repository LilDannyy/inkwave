# A6.6 — Highmark Foundry, fix round A6: the Bubble Blower's bubble is a wall to every enemy move, on every stage (Opus, 2026-12-22)

Worktree `/Users/danielosling/Desktop/1/st-b5-caldera-eng3`, branch `b5-caldera-eng3`, from b5-caldera-art 50cc16b3.

## Part 1. The bubble's wall
Two builders. The first (cut off by the crash) left dd67bbb8 and 7ba9bc31 and no report; I read them against the order, ran every
gate, and changed **no game code**: `git diff 7ba9bc31 HEAD -- src` is empty. Mine: more cases in `tests/bubble-push.js`, two faults
in `tests/net-bubble-roll.cjs`, `review-tools/bubble-bots.js`, this report. So every run at 7ba9bc31, 022f4aa8 or 9765f040 ran the head's
game. All gate runs were on the Mac mini: JOB-60, JOB-61, JOB-62, JOB-63 (`bluestone/results/` on `botlab-b5-bluestone`).

### What the roll did at 50cc16b3: the review's issue 1 is TRUE (JOB-61, JOB-63: the head's bubble-push.js on a `git archive` of 50cc16b3)
@ROLL@

The new file at 50cc16b3 passes 19/37 on Halyard and 33/57 on Highmark, at 60 and at 30 Hz alike; at the head 37/37 and 57/57. Failing
there besides the rolls (any of the six bubble rows): hop, swim jump, Dash Pellet in the air, Mitts leap (full and low charge), Kraken,
Ink Jet, **Zipline (straight through a full bubble)**, both Tidal slams, a falling kid, Cheer Orb, the boss's knock, the Dualies roll; the climb
(2.06 m deep), the dash from inside, the Pour Floor's four "sideways" cases (`outAt` null: the body stayed inside) and both dashes along an edge
(0.084 m past the floor). So the review named one move of a class of fourteen.

### The hold as built (`src/game/bubbleHold.js`)
- **(a) `holdOut`, from outside.** `holdMark` (actor.js:270) notes where the body stands at the start of its frame; after every step the way
  since the mark is walked in pieces of 0.2 m or less and only its own way into a bubble is taken back, never by more than the piece itself.
  It reads positions, not which move wrote them, so a new kit is held without being listed. Three callers: `subs.blockActor`
  (subs.js:1100: every plain step, and every roll, leap and dash substep), the Zipline's own steps (specials.js:1975), and `_finishFrame`
  (actor.js:1314) for a special that moves the body itself.
- The rim is the bubble's sphere widened by the body's radius, met by the body between its waist and its **feet**: a kid coming over the top must
  clear it with their feet. One that comes down on it is held up and slides off, at most 0.1 m a frame.
- **(b) `easeOut`, found inside** (Bubble.update, specials.js:1150; let go over a body, drifted over it, a landing): straight out, else 45° to either side,
  else along either tangent, the first the stage's `pushOk` takes; at most (run + drift) × dt a frame, all bubbles together. All refused: it stays.
- Where the rim's spot is one the stage refuses and the body's own was not, it goes back to where it stood (item 4; the order said "take away the
  inward velocity only": this does that and also leaves the body on its own last spot, so it cannot end past the floor).
- A dash that starts inside a bubble leaves by any side, no farther than itself; from outside it never crosses. dash.js's comment says so.

### The table of movers
Every row ran from outside at a full (2.1 m) and a 0.9 m bubble, standing and drifting at the body at 0.5 and 1.4 m/s, 60 and 30 Hz, Halyard and Highmark.
"Deepest" is the most past the rim in any of them (allowed 0.2 m), read between frames too. Test lines are in `tests/bubble-push.js`.

| move | its velocity / position is written | held at | test line | deepest, 50cc16b3 → head |
|---|---|---|---|---|
@TABLE@

**Left alone on purpose:** a super jump in flight (overhead; it lands where its marker says, a landing in a bubble is rule b, tested), a pipe ride (the
stage owns the body, actor.js:269), a teleport (`netTp`: respawn, the lava's rescue), a remote player's body (its own client holds it).
**No body of its own:** Surf N' Turf throws a buoy; its owner walks. There is no rail ride: a railing is walked on. A Tempest's or Vortex's pull and
the Mega Stamp's lunge add to the velocity and go through the plain step.
**Held only by rule (b):** what moves a body outside its own frame (the soft push match.js:320, the tower match's `_carry` tower.js:610, HULLBREAKER's
body boss.js:200, a railcar's shove, a flying Brolly canopy). The bubble eases back at up to 6 m/s plus its drift; a push slower than that stays within
0.16 m (row "pushed by another body"). **Not proven:** the boss's own body pressing somebody into a bubble faster than that; the boss then wins,
which I think is right (the other choice is a body inside the boss). No scene with the real boss was run; its push is being rewritten in the other worktree.

### The list
@LIST@

### Gates
@GATES@

### Found, not mine
@FOUND@

### Not done, not proven
@OPEN@
