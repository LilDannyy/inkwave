// ms a frame of the whole push with 8 bodies round the boss at an edge of Highmark
import { scenes } from './scene.mjs';
const s = await scenes('caldera'), { boss, m, G, L } = s, C0 = s.C0, P = Object.getPrototypeOf(boss), med = (a, q) => a.sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const [bx, bz, yaw] of [[4.1, 17.5, 0], [5.0, 3.0, 1.83], [-8.25, -20.5, 1.57]]) for (const [n, d, mv] of [['at the rim, walking at it', 0.05, 1], ['0.8 m deep, idle', 0.8, 0], ['1.6 m deep, walking', 1.6, 1]]) {
  const t = []; for (let k = 0; k < 400; k++) { boss.pos.set(bx, 1.2, bz); boss.yaw = yaw + k * 0.01; boss.bt += 1 / 60;
    m.actors.forEach((a, i) => { const c = C0[[0, 1, 2, 0, 2, 0, 2, 1][i]], th = i * 0.785 + k * 0.03, sn = Math.sin(boss.yaw), cs = Math.cos(boss.yaw), w = c[0] + Math.cos(th) * (c[1] - d), u = Math.sin(th) * (c[1] - d); a.alive = true; a.pos.set(bx + sn * w + cs * u, 1.2, bz + cs * w - sn * u); a.grounded = true; const dx = bx - a.pos.x, dz = bz - a.pos.z, l = Math.hypot(dx, dz) || 1; a.vel.set((dx / l) * 6 * mv, 0, (dz / l) * 6 * mv); if (a._bossEase) { a._bossEase.x = a.pos.x; a._bossEase.z = a.pos.z; a._bossEase.at = boss.bt - 1 / 60; a._bossEase.bt = -9; } });
    const t0 = performance.now(); P._pushActors.call(boss, 1 / 60); t.push(performance.now() - t0); }
  const q = t.slice(100); console.log([bx, bz], n, 'median', med(q, 0.5).toFixed(3), 'p95', med(q, 0.95).toFixed(3), 'max', med(q, 0.999).toFixed(3), 'k', m.actors.map((a) => a._bossEase?.k ?? a._bossEase?.inBt?.toFixed(0)).join()); }
process.exit(0);
