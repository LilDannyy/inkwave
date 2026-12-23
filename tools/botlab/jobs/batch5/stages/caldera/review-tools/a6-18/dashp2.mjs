import { run, r, mb, dry, inC, C0, nav, B, L, circ, m } from './lib.mjs';
const kind = process.env.KIND || 'dash', seed = +(process.env.SEED || 61), rnd = mb(seed), n = +(process.env.N || 40), hz = +(process.env.HZ || 60);
const spots = [['north causeway', 0, 17], ['south causeway', 0, -17], ['causeway head by the shore', -3.5, -22.5]];
const tot = {};
for (const [nm, cx, cz] of spots) { let k = 0, tries = 0; const T = { on: [], off: [], wall: [], edge: [] }; const rows = [];
  while (k < n && tries++ < 20000) {
    const bx = cx + (rnd() - 0.5) * 5, bz = cz + (rnd() - 0.5) * 6, yaw = [0, Math.PI, 0.25, Math.PI - 0.25, Math.PI / 2, -0.25][(rnd() * 6) | 0]; if (!nav.poseOk(bx, bz, yaw)) continue;
    const s = Math.sin(yaw), c = Math.cos(yaw), side = rnd() < 0.5 ? 1 : -1, w = (rnd() - 0.5) * 3.4, u = side * (2.3 + rnd() * 2.2), x = bx + s * w + c * u, z = bz + c * w - s * u; if (dry(x, z) === null) continue;
    const C = C0.map(([q, R]) => [bx + s * q, bz + c * q, R]); if (inC(C, x, z) > -0.1) continue;
    const to = Math.atan2(bx - x, bz - z) + (rnd() - 0.5) * 1.6, dx = Math.sin(to), dz = Math.cos(to); let hit = false; for (let d = 0; d < 4; d += 0.1) if (inC(C, x + dx * d, z + dz * d) > 0.15) hit = true; if (!hit) continue;
    const hold = rnd() < 0.5, walk = rnd() < 0.5, g = L.groundHeight(x, z, 2.5); k++;
    const drive = (it, t) => { if (kind === 'dash') { if (t < 0.24 || hold) it.move.set(dx, 0, dz); it.sub = t > 0.02 && t < 0.15; } else { if (t < 0.3 || hold) it.move.set(dx, 0, dz); it.fire = t < 0.35; it.jump = t > 0.05 && t < 0.12; } };
    const o = { hz, T: 1.6, boss: [bx, bz, yaw], mot: walk ? { v: 2.9, w: 0 } : { v: 0, w: 0 }, bodies: [{ at: [x, z], sub: 'dash', weapon: kind === 'dash' ? 'shooter' : 'twins', drive }] };
    const q = {}; for (const mode of ['on', 'off', 'wall', 'edge']) { q[mode] = run({ ...o, mode })[0]; T[mode].push(q[mode]); }
    rows.push({ boss: r([bx, bz, yaw]), walk, from: r([x, g, z]), dir: r([dx, dz]), hold, on: q.on.lava ? 'LAVA' + q.on.lava : 'dry', to: q.on.end, off: q.off.lava ? 'LAVA' : 'dry', offTo: q.off.end, wall: q.wall.lava ? 'LAVA' : 'dry', edge: q.edge.lava ? 'LAVA' : 'dry', edgeTo: q.edge.end, ref: q.on.refused, over: q.on.over, solid: q.on.solid, run: r(q.on.maxRun), d: r(q.on.maxD), o });
  }
  const L4 = (a) => a.filter((q) => q.lava).length, J = rows.filter((q) => q.on !== 'dry' && q.off === 'dry');
  console.log('SPOT', nm, kind, 'n', k, 'lava with the boss', L4(T.on), 'boss not there', L4(T.off), '| only with the boss', J.length, 'only without', rows.filter((q) => q.on === 'dry' && q.off !== 'dry').length, '| bent as by a wall', L4(T.wall), 'edge part cut', L4(T.edge), '| push onto a refused spot', rows.reduce((s, q) => s + q.ref, 0), 'over the bound', rows.reduce((s, q) => s + q.over, 0), 'into a solid', rows.reduce((s, q) => s + q.solid, 0), 'longest >0.3 deep', Math.max(...rows.map((q) => q.run)), 'deepest', Math.max(...rows.map((q) => q.d)));
  // A6.18: whose death is it? the push switched off 0.45 s in (the press ends its roll / dash by 0.34 s): still dead = the kid walked there itself with its
  // held stick; both it and the control without the push given 1 s more
  let own = 0; for (const q of J) { const { o, ...z } = q, cut = run({ ...o, T: 2.6, mode: 'on', offAfter: Math.round(0.45 * hz) })[0], ctl = run({ ...o, T: 2.6, mode: 'off' })[0]; if (cut.lava && q.on.slice(4) > 0.45) own++; console.log('  ', JSON.stringify({ ...z, pushOffAfterTheRoll: cut.lava || 'dry', controlWithOneSecondMore: ctl.lava || 'dry' })); }
  console.log('  WHOSE', nm, 'only with the boss', J.length, 'of them the kid walking on by itself after its roll', own, 'the roll itself', J.length - own);
  if (process.env.TRAIL) for (const q of J.filter((q) => q.d === 0.05 || q.boss[1] === 17.51 || q.walk)) { console.log('--- trail of the first'); for (const l of run({ ...q.o, mode: 'on', trail: 1 })[0].tr.slice(0, 60)) console.log('   ', l); }
}
process.exit(0);
