// The cone is clipped by level geometry, never by a barrier or another actor.
// Shot owners decide interception. Only the tank owner adds charge.
import * as THREE from 'three';
import { G } from '../core/ctx.js';
import { netRec, KIT_GHOSTS } from './kits/registry.js';
const rel = new THREE.Vector3(), q = rel.clone(), sample = rel.clone(), body = rel.clone();

function contains(s, p, pad = 0) {
  const d = s.def;
  rel.subVectors(p, s.origin);
  const z = rel.dot(s.dir);
  if (z < 0 || z > d.range + pad) return false;
  if (rel.addScaledVector(s.dir, -z).lengthSq() > (d.mouth + d.spread * z + pad) ** 2) return false;
  return G.physics.los(s.origin, p);
}
// Short projectile sweeps and the explosion-to-victim segment both use this volume.
function crosses(s, start, finish) {
  const n = Math.max(1, Math.ceil(start.distanceTo(finish) / 0.45));
  for (let i = 0; i <= n; i++) if (contains(s, q.lerpVectors(start, finish, i / n))) return true;
  return false;
}
function fill(s, damage) {
  if (s?.kind !== 'suck' || s.phase !== 'suction' || !(damage > 0)) return;
  s.tank = Math.min(s.def.capacity, s.tank + damage);
  if (s.tank >= s.def.capacity && !s.ghost) s.ready();
}
export const vortex = {
  contains, fill,
  // Local paint droplets are cosmetic online. Only replicated gameplay shots
  // count there, so particle quality cannot change a networked tank.
  drop(pos, colors, i, size) {
    for (const a of G.actors) {
      const s = a.specialActive;
      if (s?.kind !== 'suck' || !s.live) continue;
      const c = G.teamColors[1 - a.team];
      if (Math.abs(colors[i]-c.r) + Math.abs(colors[i+1]-c.g) + Math.abs(colors[i+2]-c.b) > 0.05) continue;
      if (!contains(s, pos)) continue;
      if (!G.netm) fill(s, size * 12);
      return true;
    }
    return false;
  },
  // A charger's ink line has no projectile. Walk from the muzzle to the
  // first potential hit, so a rear shot reaches the user before the funnel.
  catchRay(owner, start, dir, length, damage) {
    const shot = { owner, team: owner.team, pos: new THREE.Vector3() };
    const n = Math.ceil(length / 0.35);
    for (let i = 0; i < n; i++) {
      const t = length * i / n;
      shot.pos.copy(start).addScaledVector(dir, t);
      if (this.catchShot(shot, shot.pos, damage)) return t;
    }
    return length;
  },
  catchShot(shot, prev, damage, pos = shot.pos) {
    for (const a of G.actors) {
      const s = a.specialActive;
      if (a.team === shot.team || s?.kind !== 'suck' || !s.live || !crosses(s, prev, pos)) continue;
      const amount = damage > 0 ? damage : 12;
      if (!shot.ghost && !shot.owner?.remote) {
        if (s.ghost) netRec(shot.owner, 'vac', ['charge', a.nid, s.gid, amount]);
        else fill(s, amount);
      }
      G.fx?.burst(pos, rel.copy(s.dir).negate(), G.teamColors[shot.team], { count: 4, speed: 4, size: 0.08 });
      return true;
    }
    return false;
  },
  guards(victim, from) {
    body.copy(victim.pos); body.y += victim.form === 'squid' ? 0.35 : 0.85;
    for (const a of G.actors) {
      const s = a.specialActive;
      if (a.team !== victim.team || s?.kind !== 'suck' || !s.live) continue;
      if (rel.subVectors(from, a.pos).dot(s.dir) <= 0) continue;
      if (crosses(s, from, body)) return true;
    }
    return false;
  }
};

// Limit the search to a box around the cone, then test enemy floor cells only.
// Runs of consecutive cells keep the online record small even on solid ink.
export function cleanFloor(a, s) {
  const paint = G.paint, level = G.level, p = s.origin, d = s.def;
  const mid = sample.copy(p).addScaledVector(s.dir, d.range / 2), r = d.range / 2 + d.mouth + d.spread * d.range;
  const ids = level.queryBlocks(mid.x - r, mid.z - r, mid.x + r, mid.z + r, []);
  const cells = [];
  let area = 0;
  for (const id of ids) {
    const b = level.blocks[id];
    if (b.absent || b.grate) continue;
    for (const fid of b.faces) {
      const f = level.faces[fid];
      if (!f?.atlas || f.n.y < 0.6) continue;
      rel.subVectors(mid, f.origin);
      if (Math.abs(rel.dot(f.n)) > r) continue;
      const u = rel.dot(f.u), v = rel.dot(f.v);
      const i0 = Math.max(0, Math.floor((u - r) / f.cu)), i1 = Math.min(f.nu, Math.ceil((u + r) / f.cu));
      const j0 = Math.max(0, Math.floor((v - r) / f.cv)), j1 = Math.min(f.nv, Math.ceil((v + r) / f.cv));
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
        const k = f.grid + j * f.nu + i;
        if (paint.grid[k] !== 2 - a.team) continue;
        q.copy(f.origin).addScaledVector(f.u, (i + 0.5) * f.cu).addScaledVector(f.v, (j + 0.5) * f.cv).addScaledVector(f.n, 0.04);
        if (!contains(s, q)) continue;
        area += f.cu * f.cv;
        cells.push(k);
      }
    }
  }
  if (!cells.length) return;
  paint.eraseCells(cells);
  fill(s, area * d.groundCharge);
  if (!G.netm) return;
  const runs = ['floor'];
  for (const k of cells) {
    const i = runs.length - 1;
    if (i && runs[i-1] + runs[i] === k) runs[i]++;
    else runs.push(k, 1);
  }
  netRec(a, 'vac', runs);
}
KIT_GHOSTS.vac = {
  ghost(a, data) {
    if (data[0] === 'charge') {
      const user = G.netm.byNid.get(data[1]), s = user?.specialActive;
      if (user && !user.remote && a.team !== user.team && s?.gid === data[2]) fill(s, data[3]);
    } else if (data[0] === 'floor') {
      const ids = [];
      for (let i = 1; i < data.length && ids.length < 4096; i += 2) {
        for (let j = 0; j < Math.min(4096, data[i+1]); j++) {
          const k = data[i] + j;
          if (G.paint.grid[k] === 2 - a.team) ids.push(k);
        }
      }
      G.paint.eraseCells(ids);
    }
  }
};
