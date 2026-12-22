// one Boss Battle in node: every spell over 0.5 s more than 0.3 m deep in the boss, with its frames
import fs from 'node:fs';
let s = +(process.env.SEED || 1) >>> 0; Math.random = () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const { match } = await import('./match.mjs'); const root = process.env.ROOT;
const map = process.argv[2] || 'caldera', secs = +(process.argv[3] || 180), hz = +(process.env.HZ || 60);
const { m, frame, G, L } = await match(map), boss = G.boss, S = m.stage;
const { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), { PLAYER } = await import(root + '/src/config.js');
const C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
const local = (x, z) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), dx = x - boss.pos.x, dz = z - boss.pos.z; return [dx * s + dz * c, dx * c - dz * s]; };
const free = (a, u, i, j) => C0.every(([z, r], k) => k === i || k === j || Math.hypot(a - z, u) >= r - 1e-9);
const X = []; C0.forEach(([p, r], i) => C0.forEach(([q, t], j) => { if (j <= i) return; const l = q - p, e = (l * l + r * r - t * t) / (2 * l), h2 = r * r - e * e; if (h2 > 0) for (const sg of [1, -1]) if (free(p + e, sg * Math.sqrt(h2), i, j)) X.push([p + e, sg * Math.sqrt(h2)]); }));
const depth = (x, z) => { const [a, u] = local(x, z); if (C0.every(([zc, r]) => Math.hypot(a - zc, u) >= r)) return 0; let b = Infinity; C0.forEach(([zc, r], i) => { const d = Math.hypot(a - zc, u) || 1e-9, qa = zc + ((a - zc) / d) * r, qu = (u / d) * r; if (free(qa, qu, i, i)) b = Math.min(b, Math.abs(r - d)); }); for (const q of X) b = Math.min(b, Math.hypot(q[0] - a, q[1] - u)); return b; };
const cur = new Map(), spells = [], last = new Map(); let asks = null, t = 0; const S0 = S?.pushOk, push0 = boss._pushActors; let ms = 0, nf = 0; const lava = [];
if (S) S.pushOk = function (a, x, z, vx, vz) { const v = S0.call(this, a, x, z, vx, vz); if (asks && vx !== undefined) { let q = asks.get(a); if (!q) asks.set(a, (q = [])); q.push([x - a.pos.x, z - a.pos.z, v ? 1 : 0, Math.hypot(vx, vz)]); } return v; };
boss._pushActors = function (dt) {
  const P = m.actors.map((a) => [a, a.pos.x, a.pos.z, a.pos.y, a.vel.x, a.vel.z, depth(a.pos.x, a.pos.z), a.alive]); asks = new Map(); const t0 = performance.now(); push0.call(this, dt); ms += performance.now() - t0; nf++;
  for (const [a, x, z, y, vx, vz, d0, al] of P) {
    const L0 = last.get(a); const hi = y > boss.pos.y + 4.2; const d1 = depth(a.pos.x, a.pos.z), mv = Math.hypot(a.pos.x - x, a.pos.z - z);
    const row = { t, d0, d1, push: [a.pos.x - x, a.pos.z - z], own: L0 ? [x - L0[0], z - L0[1]] : [0, 0], v0: [vx, vz], v1: [a.vel.x, a.vel.z], at: [a.pos.x, y, a.pos.z], g: a.grounded ? 1 : 0, f: a.form[0], it: [a.intent.move.x, a.intent.move.z], k: a._bossEase?.k, bv: [boss.vel.x, boss.vel.z, boss.turn], mv: boss.move ? boss.move.id : 'walk', l: local(x, z), asks: asks.get(a) || [] };
    last.set(a, [a.pos.x, a.pos.z]);
    if (al && !hi && d0 > 0.3) { let c = cur.get(a); if (!c) cur.set(a, (c = { who: a.name, kit: a.weaponId, rows: [], no: 0 })); c.rows.push(row); if (mv < 1e-4) c.no++; } else if (cur.has(a)) { const c = cur.get(a); cur.delete(a); if (c.rows.length > hz / 2) spells.push(c); }
  } asks = null; };
m.actors.forEach(() => 0); const { on } = await import(root + '/src/core/ctx.js'); on('splatted', (e) => { if (e.cause === 'lava') lava.push([e.victim.name, t.toFixed(1)]); });
const T0 = Date.now(); for (let i = 0; i < 12 * hz && m.state !== 'playing'; i++) frame(1 / hz);
for (let i = 0; i < secs * hz && m.state !== 'finish' && !boss.dead; i++) { t += 1 / hz; frame(1 / hz); }
const r = (v, n = 2) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? +v.toFixed(n) : v);
console.log(`${map} seed ${process.env.SEED || 1} t ${t.toFixed(0)} spells>0.5s ${spells.length} lava ${JSON.stringify(lava)} push ${(ms / nf).toFixed(3)} ms/frame  wall ${((Date.now() - T0) / 1000).toFixed(0)} s`);
for (const c of spells) console.log(`  ${c.who} ${c.kit} t ${c.rows[0].t.toFixed(2)} n ${c.rows.length} max ${Math.max(...c.rows.map((q) => q.d0)).toFixed(2)} no ${c.no} ${c.rows[0].mv} at ${r(c.rows[0].at)}`);
if (process.env.ROWS) { spells.sort((a, b) => b.rows.length - a.rows.length); for (const c of spells.slice(0, +process.env.ROWS)) { console.log('---', c.who, c.kit); for (const q of c.rows) console.log(`t${r(q.t)} d ${r(q.d0)}>${r(q.d1)} own ${r(q.own, 3)} push ${r(q.push, 3)} v ${r(q.v0, 1)}>${r(q.v1, 1)} it ${r(q.it, 1)} ${q.f}${q.g ? 'g' : 'a'} at ${r(q.at)} L ${r(q.l)} bv ${r(q.bv, 1)} k${q.k} ${q.mv} asks ${q.asks.map((e) => r(e[0]) + ',' + r(e[1]) + (e[2] ? '+' : '-') + '@' + r(e[3], 1)).join(' ')}`); } }
process.exit(0);
