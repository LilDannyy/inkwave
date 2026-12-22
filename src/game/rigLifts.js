// Each hydraulic pair runs half a cycle apart. The transverse shuttle has its own
// longer stroke. Derive poses from absolute stage time, including late joins.
import { RigCrane } from './rigCrane.js';
import { Vector3 } from 'three';
import { G } from '../core/ctx.js';
import { buildLook, disposeLook, shovable } from './stageKit.js';
import { registerStageMod } from './stageMods.js';

function stroke(u, { travel, wait }) {
  const half = travel + wait;
  // Ease each leg separately so both docks get a complete boarding window.
  const f = u < half ? Math.min(1, u / travel) : Math.max(0, 1 - (u - half) / travel);
  return f * f * (3 - 2 * f);
}

class RigLifts {
  constructor(match, data) {
    this.match = match;
    this.level = G.level;
    this.crane = new RigCrane(match, data.crane);
    this.decks = data.decks.map((d) => ({
      ...d,
      from: new Vector3(...d.from),
      to: new Vector3(...d.to),
      half: new Vector3(d.width / 2, 0.18, d.depth / 2),
      look: buildLook({ type: 'saltLift', ...d }),
    }));
    this.seek(0);
  }
  place(d, t, snap) {
    const half = d.travel + d.wait;
    d.phase = (t + (d.reversed ? half : 0)) % (2 * half);
    const pos = d.look.position.lerpVectors(d.from, d.to, stroke(d.phase, d));
    pos.y -= d.half.y;
    if (!d.block) return;
    this.level.moveDynamic(d.block, pos, d.half);
    if (snap) d.block.dp.setScalar(0);
  }
  seek(t) {
    for (const d of this.decks) this.place(d, t, true);
    this.crane.place(t, true);
  }
  update(dt, t) {
    if (this.match.state !== 'playing') return;
    for (const d of this.decks) {
      // Register after the static nav and mode-specific fields are built.
      const first = !d.block;
      if (first) d.block = this.level.addDynamic({ tag: d.grate ? 'shuttle' : 'elevator', grate: d.grate });
      this.place(d, t, first);
      for (const a of this.match.actors) {
        if (shovable(a) && a.grounded && a.ground?.block === d.block.id && !(d.grate && a.form === 'squid')) a.pos.add(d.block.dp);
      }
    }
    this.crane.update(t);
  }
  noPlace(p, r = 0) {
    return this.crane.noPlace(p, r);
  }
  prompt(a) {
    if (this.match.state !== 'playing') return null;
    const warning = this.crane.prompt(a);
    if (warning) return warning;
    for (const d of this.decks) {
      const { x, y, z } = a.pos;
      if (d.grate) {
        if (Math.abs(x - d.from.x) <= d.half.x && Math.abs(z) < d.to.z + d.half.z + 2 && y >= d.from.y - 0.1)
          return 'Shuttle · Stay in kid form';
        continue;
      }
      if (Math.abs(z - d.from.z) > d.half.z || Math.abs(x - d.from.x) > d.half.x + 2) continue;
      const half = d.travel + d.wait;
      const leg = d.phase % half;
      const up = d.phase < half;
      if (leg < d.travel) return up ? 'Lift rising' : 'Lift descending';
      const seconds = Math.ceil(half - leg);
      return 'Lift ' + (up ? 'down' : 'up') + ' in ' + seconds + 's';
    }
    return null;
  }
  // Take a docked shortcut opportunistically. Static paths always retain the ramps.
  botAct(b, dt, it, move) {
    const a = b.a, goal = G.nav.nodes[b.goal];
    if (!a.grounded) return;
    if (b.rigDeck != null && b.rigDeck !== a.ground?.block) {
      // Finish the step onto solid floor before returning to normal steering.
      // The ground probe changes blocks while the back foot is still on the lip.
      const deck = this.decks.find(d => d.block?.id === b.rigDeck);
      if (deck) {
        const beyond = (a.pos.x - deck.from.x) * b.rigSide - deck.half.x;
        if (beyond >= -0.4 && beyond < 0.6 && Math.abs(a.pos.z - deck.from.z) < deck.half.z) {
          it.squid = it.jump = false;
          move.set(b.rigSide, 0, 0);
          return;
        }
      }
      b.rigDeck = null;
    }
    for (const d of this.decks) {
      if (d.grate || !d.block) continue;
      const riding = a.ground?.block === d.block.id;
      const half = d.travel + d.wait;
      const docked = d.phase % half >= d.travel;
      const high = d.phase < half;
      const dz = d.from.z - a.pos.z;
      if (!riding) {
        if (!goal || !docked || half - d.phase % half < 0.8 || Math.abs(dz) > d.half.z - 0.7) continue;
        const side = high ? -1 : 1;
        const dx = (d.from.x - a.pos.x) * side;
        if ((goal.x - d.from.x) * side < d.half.x || dx < d.half.x || dx > d.half.x + 1.5) continue;
        if (Math.abs(a.pos.y - (high ? d.to.y : d.from.y)) > 0.2) continue;
        b.rigDeck = d.block.id;
        b.rigSide = side;
      } else if (b.rigDeck !== d.block.id) {
        // A rider who dropped onto the table can take the next available dock.
        b.rigDeck = d.block.id;
        b.rigSide = high ? 1 : -1;
      }
      // Hold the boarding decision through a replan. Centre up on the wide
      // lower table so the exit clears the supply bin beside its far lip.
      const side = b.rigSide;
      const exit = docked && high === (side > 0);
      const dx = d.from.x - a.pos.x;
      b.guardOff = true;
      it.squid = it.jump = false;
      move.set(exit ? side : Math.abs(dx) > 0.5 ? Math.sign(dx) : 0, 0, Math.abs(dz) > 0.4 ? Math.sign(dz) : 0).normalize();
      return;
    }
  }
  dispose() {
    this.crane.dispose();
    for (const d of this.decks) disposeLook(d.look);
    if (this.decks[0]?.block) this.level.clearDynamic();
  }
}
registerStageMod({ key: 'rigLifts', order: 25, world: ({ data }) => ({ data }), match: (m, w) => new RigLifts(m, w.data) });
