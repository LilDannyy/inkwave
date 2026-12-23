// one line a scene: a roll / a dash at the boss anywhere on its ground, the body's whole flight hashed, how near a spot the stage refuses came to it (lava, or a drop of 0.5 m from
// the floor before it: 16 rays of 8 m, every 0.15 m, from every third place it was at). Run on two trees and compared by far.py: a scene far from every refused spot must be the same to the bit.
import { createHash } from 'node:crypto';
import { run, r, mb, dry, inC, C0, nav, cells, m, L, B } from './lib.mjs';
const rnd = mb(+(process.env.SEED || 8101)), n = +(process.env.N || 400), S = m.stage; let asked = 0, changed = 0; const kl = B._keepLine;
if (kl) B._keepLine = function (a, s, D, ...x) { asked++; const px = D.x, pz = D.z; kl.call(this, a, s, D, ...x); if (D.x !== px || D.z !== pz) changed++; };
for (const hz of [30, 60, 144]) for (const kind of ['roll', 'dash']) for (const v of [0, 3.8]) for (let k = 0, tr = 0; k < n && tr < 60000; tr++) {
  const c = cells[(rnd() * cells.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, a = rnd() * 6.283, dist = 2.3 + rnd() * 3.5, yr = rnd() * 6.283, off = (rnd() - 0.5) * 2.09; if (!(c[2] > 3) || dry(x, z) === null) continue;
  const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = v ? a + (yr / 6.283 - 0.5) : yr; if (!nav.poseOk(bx, bz, yaw)) continue; const d0 = inC(C0.map(([q, R]) => [bx + Math.sin(yaw) * q, bz + Math.cos(yaw) * q, R]), x, z); if (d0 > -0.1 || d0 < -2) continue; k++;
  const to = Math.atan2(bx - x, bz - z) + off, dx = Math.sin(to), dz = Math.cos(to), H = createHash('sha256'), P = []; asked = changed = 0;
  const drive = (it, t, A) => { H.update([A.pos.x, A.pos.y, A.pos.z, A.vel.x, A.vel.y, A.vel.z].join()); P.push([A.pos.x, A.pos.y, A.pos.z]); it.move.set(dx, 0, dz); if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
  const q = run({ hz, T: 0.7, boss: [bx, bz, yaw], mot: { v, w: 0 }, bodies: [{ at: [x, z], sub: 'dash', weapon: kind === 'roll' ? 'twins' : 'shooter', drive }] })[0];
  let near = 9; for (let i = 0; i < P.length; i += 3) for (let j = 0; j < 16; j++) { let fl = P[i][1]; for (let d = 0.15; d < Math.min(near, 8); d += 0.15) { const X = P[i][0] + Math.cos(j * Math.PI / 8) * d, Z = P[i][2] + Math.sin(j * Math.PI / 8) * d, g = L.groundHeight(X, Z, fl + 0.6); if (g < fl - 0.45 || m.lava.covers(X, Z, g, 0)) { near = d; break; } fl = g; } }
  console.log('FAR', hz, kind, v, k, 'near', near, 'pushed', q.pushed, 'asked', asked, 'changed', changed, H.digest('hex').slice(0, 24));
}
process.exit(0);
