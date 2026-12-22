// Breakwater's travelling hoist. The two vertical strokes are separated by
// a high traverse so the load never sweeps anyone across an open edge.
import { Vector3 } from 'three';
import { PLAYER } from '../config.js';
import { G } from '../core/ctx.js';
import { buildLook, disposeLook, navClaim, navCommit, navNodesInBox, navRelease, shovable, shoveActor } from './stageKit.js';

function ease(f) {
  const u = Math.max(0, Math.min(1, f));
  return u * u * (3 - 2 * u);
}

export class RigCrane {
  constructor(match, data) {
    this.match = match;
    // BossNav plans against static walls. Stow the load over the cargo deck
    // for the whole boss round, including seeks, restarts and late joins.
    this.parked = match.mode === 'boss';
    this.data = data;
    const { width, height, depth, bays } = data;
    this.half = new Vector3(width, height, depth).multiplyScalar(0.5);
    this.bays = bays.map((p) => new Vector3(...p));
    this.load = buildLook({ type: 'saltLoad', width, height, depth });
    this.cables = buildLook({ type: 'saltCables', width });
    this.trolley = buildLook({ type: 'saltTrolley', width });
    this.signal = buildLook({ type: 'saltWarning', width, depth });
    this.closed = null;
  }

  place(t, snap) {
    const { warn, vertical, rest, traverse, clearance, railY } = this.data;
    if (this.parked) t = 0;
    const liftAt = warn + vertical + rest, moveAt = liftAt + vertical;
    const leg = moveAt + traverse, u = t % leg, i = Math.floor(t / leg) % 2;
    const bay = this.bays[i];
    const down = ease((u - warn) / vertical) - ease((u - liftAt) / vertical);
    const bottom = clearance + (bay.y - clearance) * down;
    const p = this.load.position.lerpVectors(bay, this.bays[1 - i], ease((u - moveAt) / traverse));
    p.y = bottom + this.half.y;
    this.trolley.position.set(p.x, railY, p.z);
    this.cables.position.set(p.x, p.y + this.half.y, p.z);
    this.cables.scale.y = railY - this.cables.position.y;
    this.signal.position.copy(bay);
    const warning = !this.parked && u < warn + vertical;
    if (!snap && warning !== this.signal.visible) {
      // The same two-note industrial horn and latch used by the aquarium.
      G.audio?.play?.(warning ? 'pipe_hoot' : 'pipe_clunk', { pos: bay, volume: 0.68 });
    }
    this.signal.visible = warning;
    this.signal.scale.setScalar(1 + 0.045 * Math.sin(t * 12));
    if (!this.block) return;
    G.level.moveDynamic(this.block, p, this.half);
    if (snap) this.block.dp.setScalar(0);

    // Close the footprint while the warning is showing, reopen as soon as
    // a standing kid can pass below. Keep all other navigation layers intact.
    const next = u < liftAt || bottom < bay.y + PLAYER.height + 0.4 ? bay : null;
    if (this.closed !== next) {
      this.closed = next;
      const layer = navClaim(this);
      if (layer && next) {
        const ids = navNodesInBox(bay.x, bay.z, 0, this.half.x, this.half.z, PLAYER.radius + 0.2, bay.y - 0.1, bay.y + 0.1);
        for (const id of ids) layer[id] = 1;
      }
      if (layer) navCommit(this.match.actors);
    }
  }

  update(t) {
    if (this.parked) return;
    const first = !this.block;
    if (first) this.block = G.level.addDynamic({ tag: 'crane-load', roof: true });
    this.place(t, first);
    if (!this.closed) return;
    const { x, y, z } = this.block.center;
    const pad = this.half.z + PLAYER.radius;
    for (const a of this.match.actors) {
      if (!shovable(a) || a.pos.y >= y + this.half.y - 0.05 || a.pos.y + PLAYER.height + 0.12 < y - this.half.y) continue;
      if (Math.abs(a.pos.x - x) >= this.half.x + PLAYER.radius || Math.abs(a.pos.z - z) >= pad) continue;
      // Both short exits lead onto the same deck. Never push along X, where
      // the deck ends in water. Test the nearest exit before the other side.
      const dz = (a.pos.z < z ? -1 : 1) * (pad + 0.18);
      // Keep the escape inside the landing marks, clear of the liferings on the lip.
      const exitX = x + Math.sign(a.pos.x - x) * Math.min(Math.abs(a.pos.x - x), this.half.x - 0.45);
      // A jumping kid can be more than floorFor's 1.6 m above the concrete.
      // Both exits are inside the same flat dock even at the apex of a jump.
      shoveActor(a, [[exitX, z + dz], [exitX, z - dz]], { floor: a.pos.y < this.closed.y + 1.55 });
    }
  }

  prompt(a) {
    if (this.signal.visible && Math.abs(a.pos.x - this.signal.position.x) < this.half.x + 2 &&
        Math.abs(a.pos.z - this.signal.position.z) < this.half.z + 2) return 'Crane lowering · Clear the stripes';
    return null;
  }

  noPlace(p, r) {
    return !this.parked && this.bays.some(b => Math.abs(p.x - b.x) < this.half.x + r && Math.abs(p.z - b.z) < this.half.z + r);
  }

  dispose() {
    navRelease(this);
    for (const look of [this.load, this.cables, this.trolley, this.signal]) disposeLook(look);
  }
}
