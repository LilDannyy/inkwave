// ways.mjs <map> kx kz yaw ahead aside motion from to [step] [idle|kid|swim|hop|jump]: one scene; at each frame the boss's place and every straight way out (each 7.5 degrees) that boss.js would take, with its length
import { scenes } from './scene.mjs';
const [map, kx, kz, yaw, a0, a1, mo, f0, f1, st = 1, inp = 'idle'] = process.argv.slice(2); const s = await scenes(map), { boss, me } = s;
const M = { stand: [0, 0], walk: [3.8, 0], turn: [0, 1.75], 'turn-': [0, -1.75], charge: [16, 0] }[mo];
const push = boss._pushActors; let f = 0; const r = (v) => +v.toFixed(2); const I = { idle: {}, kid: { move: 'boss' }, swim: { move: 'boss', squid: true, ink: true }, hop: { move: 'boss', jump: true }, jump: { jump: true } }[inp];
boss._pushActors = function (dt) {
  const on = f >= 0 && me.alive && s.depth(me.pos.x, me.pos.z) > 0; let line = '';
  const x0 = me.pos.x, z0 = me.pos.z;
  push.call(this, dt);
  if (globalThis.GO) { if (f >= +f0 && f <= +f1 && (f - f0) % +st === 0) {
    const x = me.pos.x, z = me.pos.z; me.pos.x = x0; me.pos.z = z0; const sn = Math.sin(boss.yaw), c = Math.cos(boss.yaw), got = []; boss._overlap(me);
    for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24, ux = Math.cos(a), uz = Math.sin(a), len = boss._exitLen(x0, z0, ux, uz, sn, c); if (len > 0.001 && len < 7) { let d = 0.05, ok = true; for (; d < len + 0.05; d += 0.1) if (!s.G.physics.bodyFits({ x: x0 + ux * d, y: me.pos.y, z: z0 + uz * d }, s.PLAYER.radius, s.PLAYER.stepUp, s.PLAYER.height, false, Math.max(0.02, 0))) { ok = false; break; } got.push([Math.round(a * 180 / Math.PI), r(len), ok ? 'OK' : 'x' + r(d)]); } }
    got.sort((p, q) => p[1] - q[1]); me.pos.x = x; me.pos.z = z;
    console.log(`f${f} k${me._bossEase?.k} at ${r(x0)},${r(me.pos.y)},${r(z0)}${me.grounded ? "" : "a"} d ${r(s.depth(x0, z0))} push ${r(x - x0)},${r(z - z0)} boss ${r(boss.pos.x)},${r(boss.pos.z)} v ${r(boss.vel.x)},${r(boss.vel.z)} | open: ${got.filter((g) => g[2] === 'OK').slice(0, 6).map((g) => g[0] + ':' + g[1]).join(' ')} | shut: ${got.filter((g) => g[2] !== 'OK').slice(0, 5).map((g) => g.join(':')).join(' ')}`);
  } f++; }
};
const run0 = s.frame; globalThis.GO = false; const upd = boss.brain.update; boss.brain.update = function (dt) { if (Math.hypot(me.pos.x - kx, me.pos.z - kz) < 1) globalThis.GO = true; return upd.call(this, dt); };
s.run({ kid: [+kx, +kz], at: [+a0, +a1], yaw: +yaw, v: M[0], w: M[1], hz: +(process.env.HZ || 60), T: +(process.env.T || 1.4), ...I, by: map === 'caldera' ? 1.2 : boss.nav.floorY }); process.exit(0);
