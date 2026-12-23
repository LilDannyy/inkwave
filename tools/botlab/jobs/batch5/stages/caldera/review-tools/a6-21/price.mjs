// the price of ruling 43: one press of a roll / dualies roll / dash in ANY direction by the lava (within 1 m) while the boss has the kid in hand: 0 to 0.4 m
// inside its outline at the start. One line a press; run on two trees, then price.py. KIND=roll,dual,dash,air (air: a Dash Pellet 1.3 m up) MO=stand,walk,charge,turn SEED= N= HZ=. ONLY=hz,kind,mo,k/... TRAIL=1. The stick is let go after the press
import { run, r, mb, dry, inC, C0, nav, cells, B, S } from './lib.mjs';
const E = process.env, rnd = mb(+(E.SEED || 1)), n = +(E.N || 100), CL = cells.filter((c) => c[2] <= 1), wpn = { roll: 'twins', dual: 'dualies', dash: 'shooter', air: 'shooter' };
let turned = 0, hand = 0, asked = 0, cur = null; const kl = B._keepLine, po = B._pushOne, line = (w) => w.dashT > 0 ? w.dashDir : w.dodgeT > 0 ? w.dodgeDir : w.dodge ? w._dodgeDir : null;
B._keepLine = function (a, s, D, ...x) { asked++; const px = D.x, pz = D.z; kl.call(this, a, s, D, ...x); if (D.x !== px || D.z !== pz) turned++; };
B._pushOne = function (a, ...x) { if (a === cur && line(a.weaponRunner)) hand++; po.call(this, a, ...x); };
for (const hz of (E.HZ || '30,60,144').split(',').map(Number)) for (const kind of (E.KIND || 'roll,dual,dash').split(',')) for (const mo of (E.MO || 'stand,walk,charge,turn').split(',')) for (let k = 0, t = 0; k < n && t < 90000; t++) {
  const c = CL[(rnd() * CL.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, a = rnd() * 6.283, dist = 1.8 + rnd() * 3.4, yr = rnd() * 6.283, to = rnd() * 6.283, cv = rnd(); if (dry(x, z) === null || !S.pushOk({ grounded: true, form: 'kid', pos: { x, y: dry(x, z), z } }, x, z)) continue;
  const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'walk' || mo === 'charge' ? a + yr / 6.283 - 0.5 : yr; if (!nav.poseOk(bx, bz, yaw)) continue;
  const d0 = inC(C0.map(([q, R]) => [bx + Math.sin(yaw) * q, bz + Math.cos(yaw) * q, R]), x, z); if (d0 < 0 || d0 > 0.4) continue; k++;
  const dx = Math.sin(to), dz = Math.cos(to); let s0 = null, s1 = null; turned = hand = asked = 0;
  const drive = (it, t, A) => { cur = A; const on = !!line(A.weaponRunner); if (on) s0 ||= [A.pos.x, A.pos.z]; if (s0 && !s1) { if (!on) s1 = [A.pos.x, A.pos.z]; } if (t < 0.12) it.move.set(dx, 0, dz); if (kind === 'dash' || kind === 'air') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
  if (E.ONLY && !E.ONLY.split('/').includes([hz, kind, mo, k].join())) continue; const o = { hz, T: 1.1, boss: [bx, bz, yaw], mot: { stand: { v: 0, w: 0 }, walk: { v: 3.8, w: 0 }, charge: { v: 13 + cv * 4, w: 0 }, turn: { v: 0, w: cv < 0.5 ? 1.75 : -1.75 } }[mo], bodies: [{ at: [x, z], y: kind === 'air' ? dry(x, z) + 1.3 : undefined, sub: 'dash', weapon: wpn[kind], drive }] }, q = run(o)[0], h = hand, tn = turned, as = asked;
  const way = s0 && s1 ? Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) : -1; let off = null; if (q.lava) off = run({ ...o, mode: 'off' })[0].lava;
  console.log('P ' + JSON.stringify({ hz, kind, mo, k, went: !!s0, hand: h, asked: as, turned: tn, way: r(way, 3), lava: q.lava, off, deep: r(q.maxRun, 3), over: q.over, solid: q.solid, fro: q.fro, end: r(q.end, 4), at: r([x, z], 3), boss: r([bx, bz, yaw], 3), dir: r([dx, dz], 3) }));
  if (E.TRAIL) for (const l of run({ ...o, trail: 1 })[0].tr.slice(0, +E.TRAIL)) console.log('     ', l);
}
process.exit(0);
