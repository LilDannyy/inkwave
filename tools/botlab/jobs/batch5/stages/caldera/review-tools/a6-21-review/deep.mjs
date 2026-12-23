import { run, r } from './lib.mjs';
const at = [11.16, 29.67], bs = [14.04, 26.38, 5.82], d = [-0.11, -0.99]; let best = null;
for (const press of [1, 0]) for (let i = 0; i < 40; i++) { const j = (k) => i ? (Math.sin(i * 7.3 + k * 2.1) * 0.005) : 0;
  const drive = (it, t) => { if (!press) return; if (t < 0.12) it.move.set(d[0], 0, d[1]); it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; };
  const o = { hz: 144, T: 1.2, boss: [bs[0] + j(1), bs[1] + j(2), bs[2] + j(3)], mot: { v: 3.8, w: 0 }, bodies: [{ at: [at[0] + j(4), at[1] + j(5)], sub: 'dash', weapon: 'dualies', drive }] }, q = run(o)[0];
  (best ||= {})[press] ||= []; best[press].push(q.maxRun); if (press && i === 0) { best.tr = run({ ...o, trail: 1 })[0].tr; } }
for (const p of [1, 0]) { const v = best[p].sort((a, b) => a - b); console.log(p ? 'pressed' : 'idle', 'deep s: min', r(v[0], 3), 'median', r(v[20], 3), 'max', r(v[39], 3), 'over .5:', v.filter((x) => x > 0.5).length, 'of 40'); }
best.tr.filter((l, i) => i % 6 === 0).slice(0, 30).forEach((l) => console.log(l)); process.exit(0);
