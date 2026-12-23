import { run, r, mb, dry, inC, C0, nav, cells } from './lib.mjs';
const seed = +(process.env.SEED || 1), rnd = mb(seed), n = +(process.env.N || 400), hz = +(process.env.HZ || 60), after = process.env.AFTER || 'boss', near = +(process.env.NEAR || 99);
const CL = cells.filter((c) => c[2] <= near);
for (const kind of (process.env.KIND || 'roll,dash').split(',')) for (const mo of (process.env.MO || 'stand,walk').split(',')) {
  const T = { n: 0, on: 0, off: 0, raw: 0, onlyBoss: 0, onlyBend: 0, within1: 0 }; const J = []; let tries = 0;
  while (T.n < n && tries++ < 60000) {
    const c = CL[(rnd() * CL.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, a = rnd() * 6.283, dist = 2.3 + rnd() * 3.5, yr = rnd() * 6.283, off = (rnd() - 0.5) * 2.09;
    if (dry(x, z) === null) continue;
    const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'stand' ? yr : a + (yr / 6.283 - 0.5); if (!nav.poseOk(bx, bz, yaw)) continue;
    const C = C0.map(([q, R]) => [bx + Math.sin(yaw) * q, bz + Math.cos(yaw) * q, R]), d0 = inC(C, x, z); if (d0 > -0.1 || d0 < -3) continue;
    const to = Math.atan2(bx - x, bz - z) + off, dx = Math.sin(to), dz = Math.cos(to); T.n++;
    const drive = (it, t, A) => { if (t < 0.12) it.move.set(dx, 0, dz); else if (after === 'boss') { const ex = bx - A.pos.x, ez = bz - A.pos.z, l = Math.hypot(ex, ez) || 1; it.move.set(ex / l, 0, ez / l); }
      if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
    const o = { hz, T: 1.2, boss: [bx, bz, yaw], mot: mo === 'stand' ? { v: 0, w: 0 } : { v: 3.8, w: 0 }, bodies: [{ at: [x, z], sub: 'dash', weapon: kind === 'roll' ? 'twins' : 'shooter', drive }] };
    const on = run(o)[0]; if (!on.lava) continue; T.on++; if (on.lava < 0.7) T.within1++;
    const of = run({ ...o, mode: 'off' })[0], ra = run({ ...o, mode: 'raw' })[0]; if (of.lava) T.off++; else T.onlyBoss++; if (ra.lava) T.raw++; else T.onlyBend++;
    J.push([[r(x), r(z), 'lava ' + c[2] + ' m'], 'boss', r([bx, bz, yaw]), 'dir', r([dx, dz]), 'dead at', on.lava, on.end, 'boss off', of.lava, 'unbent', ra.lava]); if (process.env.TRAIL && J.length === 1) for (const l of run({ ...o, trail: 1 })[0].tr.slice(0, 50)) console.log('     ', l);
  }
  console.log('OWN', kind, mo, 'after', after, hz + 'Hz', 'near', near, JSON.stringify(T)); for (const j of J) console.log('   ', JSON.stringify(j));
}
process.exit(0);
