import { run, r, mb, dry, inC, depth, C0, nav, B, L, cells, m, solid } from './lib.mjs';
const seed = +(process.env.SEED || 71), n = +(process.env.N || 60), rnd = mb(seed), HZ = (process.env.HZ || '30,60,144').split(',').map(Number), two = !!process.env.TWO, want = process.env.SITES?.split(','), wantI = process.env.INP?.split(',');
const lipAt = (x, z) => { const g = L.groundHeight(x, z, 2.6); for (let k = 0; k < 8; k++) { const h = L.groundHeight(x + Math.cos(k * Math.PI / 4) * 0.3, z + Math.sin(k * Math.PI / 4) * 0.3, 2.6); if (h > 0.9 && Math.abs(h - g) > 0.15 && Math.abs(h - g) < 0.75) return true; } return false; };
const nearSolid = (x, z, d) => { const g = L.groundHeight(x, z, 2.6); for (let k = 0; k < 8; k++) if (solid(x + Math.cos(k * Math.PI / 4) * d, g + 0.6, z + Math.sin(k * Math.PI / 4) * d)) return true; return false; };
const sites = { edge: cells.filter((c) => c[2] <= 1), block: cells.filter((c) => Math.min(Math.hypot(c[0] - 5.5, c[1] - 3), Math.hypot(c[0] + 5.5, c[1] + 3)) < 3), lip: cells.filter((c) => lipAt(c[0], c[1])), solid: cells.filter((c) => nearSolid(c[0], c[1], 0.7)) };
const inputs = ['idle', 'kid', 'swim', 'hop', 'roll', 'dash', 'lunge'], mots = ['stand', 'walk', 'charge', 'turn', 'turn-', 'sweep', 'sweep-'];
const T = {}, bad = []; let N = 0;
for (const site of Object.keys(sites)) { if (want && !want.includes(site)) continue; const S = sites[site]; if (!S.length) { console.log('no cells', site); continue; }
  for (const inp of inputs) { if (wantI && !wantI.includes(inp)) continue; for (const hz of HZ) { let k = 0, tries = 0; const q = { n: 0, pushed: 0, over: 0, refused: 0, solid: 0, mid: 0, fro: 0, over05: 0, maxRun: 0, longest: 0, lavaOn: 0, onlyOn: 0 };
    while (k < n && tries++ < 6000) {
      const c = S[(rnd() * S.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45; if (dry(x, z) === null) continue; const mo = mots[(rnd() * mots.length) | 0];
      const a = rnd() * 6.283, dist = mo === 'charge' ? 5 + rnd() * 4 : mo === 'walk' ? 3.6 + rnd() * 1.5 : 2.3 + rnd() * 2.2, bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'charge' || mo === 'walk' ? a + (rnd() - 0.5) * 0.5 : rnd() * 6.283; if (!nav.poseOk(bx, bz, yaw)) continue;
      const C = C0.map(([q1, R]) => [bx + Math.sin(yaw) * q1, bz + Math.cos(yaw) * q1, R]); if (inC(C, x, z) > 0) continue; k++;
      const drv = (it, t, A) => { const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z, l = Math.hypot(dx, dz) || 1; if (inp !== 'idle') it.move.set(dx / l, 0, dz / l); A.aimYaw = Math.atan2(dx, dz); A.aimPitch = 0.1;
        if (inp === 'swim') it.squid = true; if (inp === 'hop') it.jump = (t * 4 | 0) % 2 === 0; if (inp === 'roll') { it.fire = true; it.jump = (t * 5 | 0) % 2 === 1; } if (inp === 'dash') it.sub = (t * 3 | 0) % 2 === 1; if (inp === 'lunge') { it.fire = true; it.jump = t > 0.05 && t < 0.35; } };
      const bodies = [{ at: [x, z], weapon: inp === 'roll' ? 'twins' : inp === 'lunge' ? 'mitts' : 'shooter', sub: 'dash', drive: drv }];
      if (two) { const x2 = x + (rnd() - 0.5) * 1.2, z2 = z + (rnd() - 0.5) * 1.2; if (dry(x2, z2) === null || inC(C, x2, z2) > 0) { k--; continue; } bodies.push({ ...bodies[0], at: [x2, z2] }); }
      const ch = 14 + rnd() * 3, M = { stand: { v: 0, w: 0 }, walk: { v: 3.8, w: 0 }, charge: { v: ch, w: 0 }, turn: { v: 0, w: 1.75 }, 'turn-': { v: 0, w: -1.75 }, sweep: { v: 0, w: 3.5 }, 'sweep-': { v: 0, w: -3.5 } }[mo];
      const o = { hz, T: 1.5, ink: inp === 'swim', boss: [bx, bz, yaw], mot: M, bodies }; const on = run(o); let off = null; let wl = null, eg = null; if (on.some((b) => b.lava)) { off = run({ ...o, mode: 'off' }); wl = run({ ...o, mode: 'wall' }); eg = run({ ...o, mode: 'edge' }); }
      on.forEach((b, i) => { q.n++; N++; if (b.pushed) q.pushed++; for (const e of ['over', 'refused', 'solid', 'mid', 'fro']) if (b[e]) q[e]++; if (b.maxRun > 0.5) q.over05++; q.maxRun = Math.max(q.maxRun, r(b.maxRun)); q.longest = Math.max(q.longest, r(b.longest)); if (b.lava) { q.lavaOn++; if (!off[i].lava) { q.onlyOn++; if (wl[i].lava) q.wall = (q.wall || 0) + 1; if (eg[i].lava) q.edgeCut = (q.edgeCut || 0) + 1; } }
        const why = [b.over && 'over', b.refused && 'refused', b.solid && 'solid', b.mid && 'mid', b.fro && 'fro', b.maxRun > 0.5 && 'spell', b.lava && !off[i].lava && 'LAVA'].filter(Boolean); if (why.length) bad.push([why, site, inp, mo, hz, i, { ...o, bodies: undefined }, bodies.map((b) => r(b.at, 3)), r(b.maxRun), r(b.maxD), b.lava, b.end, o]); });
    } T[[site, inp, hz]] = q; console.log(site, inp, hz + 'Hz', JSON.stringify(q)); } } }
console.log('TOTAL', N, 'bodies; bad', bad.length); const seen = {};
for (const b of bad) { const o = b.pop(); console.log('BAD', JSON.stringify(b)); const key = b[0].join() + b[2]; if ((seen[key] = (seen[key] || 0) + 1) <= 2 && process.env.TRAIL) for (const l of run({ ...o, trail: 1 })[b[5]].tr.slice(0, 110)) console.log('      ', l); }
process.exit(0);
