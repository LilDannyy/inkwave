// sea.mjs <map> [secs]  (SEED, ROWS): one whole Boss Battle; squad water deaths with trail + the push's part; frames where the push alone took a body's
// middle off its floor; spells >0.5 s over 0.3 m deep; stuck >5 s. One JSON line "R ..." at the end.
import { match } from './match.mjs';
const map = process.argv[2], secs = +(process.argv[3] || 180), ROWS = +(process.env.ROWS || 120), { m, frame, G } = await match(map), root = process.env.ROOT;
const { on } = await import(root + '/src/core/ctx.js'), { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), r = (v) => +v.toFixed(3), B = G.boss, L = G.level;
const C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const squad = m.actors.filter((a) => a.team === 0);
const free = (a, u, i, j) => C0.every(([z, r], k) => k === i || k === j || Math.hypot(a - z, u) >= r - 1e-9), X = [];
C0.forEach(([p, r], i) => C0.forEach(([q, t], j) => { if (j <= i) return; const l = q - p, e = (l * l + r * r - t * t) / (2 * l), h2 = r * r - e * e; if (h2 > 0) for (const sg of [1, -1]) if (free(p + e, sg * Math.sqrt(h2), i, j)) X.push([p + e, sg * Math.sqrt(h2)]); }));
const loc = (x, z) => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw), dx = x - B.pos.x, dz = z - B.pos.z; return [dx * s + dz * c, dx * c - dz * s]; };
const depth = (x, z) => { const [a, u] = loc(x, z); if (C0.every(([zc, r]) => Math.hypot(a - zc, u) >= r)) return 0; let b = Infinity; C0.forEach(([zc, r], i) => { const d = Math.hypot(a - zc, u) || 1e-9, qa = zc + ((a - zc) / d) * r, qu = (u / d) * r; if (free(qa, qu, i, i)) b = Math.min(b, Math.abs(r - d)); }); for (const q of X) b = Math.min(b, Math.hypot(q[0] - a, q[1] - u)); return b; };
const floorAt = (a, x, z, y) => L.groundHeight(x, z, y + 0.45, a.form === 'squid') >= y - 0.5;
const ring = new Map(squad.map((a) => [a, []])), now = new Map(), cur = new Map(), hist = new Map(), open = new Map(), touch = new Map(); let t = 0, F = 0; const deaths = [], off = [], spells = [], stuck = []; let ms = 0, nf = 0;
for (const a of squad) if (a.bot) { const eg = a.bot._edgeGuard; a.bot._edgeGuard = function (A, mv) { const i = [r(mv.x), r(mv.z)]; eg.call(this, A, mv); const n = now.get(A); if (n) n.eg = i.join() + '>' + r(mv.x) + ',' + r(mv.z); }; }
const pa = B._pushActors;
B._pushActors = function (dt) {
  const P = squad.map((a) => [a.pos.x, a.pos.z, a.vel.x, a.vel.z, depth(a.pos.x, a.pos.z)]), t0 = performance.now(); pa.call(this, dt); ms += performance.now() - t0; nf++;
  squad.forEach((a, i) => { const p = P[i], dx = a.pos.x - p[0], dz = a.pos.z - p[1], n = now.get(a) || {}; now.set(a, n); n.d = p[4]; n.b = [p[0], p[1]]; n.v0 = [p[2], p[3]]; n.in = C0.map(([z, R], k) => { const [w, u] = loc(p[0], p[1]); return Math.hypot(w - z, u) < R ? k : ''; }).join('');
    if (a.alive && a.pos.y < B.pos.y + 4.2 && p[4] > 0.3) { let c = cur.get(a); if (!c) cur.set(a, (c = { n: 0, t, who: a.name, max: 0, at: [r(p[0]), r(p[1])] })); c.n++; c.max = Math.max(c.max, p[4]); } else if (cur.has(a)) { const c = cur.get(a); cur.delete(a); if (c.n > 30) spells.push([c.who, r(c.t), c.n, r(c.max), ...c.at]); }
    if (Math.hypot(dx, dz) > 1e-4) { n.push = [dx, dz]; touch.set(a, (touch.get(a) || 0) + 1);
      if (a.alive && a.grounded && floorAt(a, p[0], p[1], a.pos.y) && !floorAt(a, a.pos.x, a.pos.z, a.pos.y)) off.push([a.name, r(t), r(a.pos.x), r(a.pos.y), r(a.pos.z)]); } });
};
on('splatted', (e) => { const a = e.victim; if (!squad.includes(a) || !['lava', 'water', 'sea'].includes(e.cause)) return; const H = ring.get(a); let g = H.length - 1; while (g >= 0 && !H[g].g) g--;
  const W = H.slice(Math.max(0, g - 60), g + 1), sum = (k) => W.reduce((s, h) => h[k] ? [s[0] + h[k][0], s[1] + h[k][1]] : s, [0, 0]), pu = sum('push'), path = W.reduce((s, h) => s + (h.push ? Math.hypot(...h.push) : 0), 0), q0 = W[0], q1 = W[W.length - 1], net = q0 ? [q1.x - q0.x, q1.z - q0.z] : [0, 0], nl = Math.hypot(...net) || 1;
  // the last half second's own part against the push's, along the way off
  const D = { map, seed: process.env.SEED, cause: e.cause, who: a.name, w: a.weaponId, t: r(t), at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], by: e.attacker ? e.attacker.name || 'boss' : '-', left: q1 ? [r(q1.x), r(q1.y), r(q1.z)] : null, net: r(nl), push: r(path), pushAlong: r((pu[0] * net[0] + pu[1] * net[1]) / nl), lastPush: r(W.length && W.findLastIndex((h) => h.push) >= 0 ? (W.length - 1 - W.findLastIndex((h) => h.push)) / 60 : 9), airPush: r(H.slice(g + 1).reduce((s, h) => s + (h.push ? Math.hypot(...h.push) : 0), 0)), jump: H.slice(Math.max(0, g - 3), g + 3).some((h) => h.J), move: q1?.mv, mv: [...new Set(W.filter((h) => h.push).map((h) => h.mv))].join('/') };
  deaths.push(D); console.log('DEATH ' + JSON.stringify(D)); for (const h of H) console.log('   ' + h.s); });
for (; F < secs * 60 && m.state !== 'finish' && !B.dead; F++) {
  now.clear(); t += 1 / 60; frame(1 / 60);
  for (const a of squad) { const q = now.get(a) || {}, H = ring.get(a), b = a.bot, mv = B.move?.id || (Math.hypot(B.vel.x, B.vel.z) > 0.3 ? 'walk' : 'stand');
    H.push({ x: a.pos.x, y: a.pos.y, z: a.pos.z, g: a.grounded, push: q.push, J: a.intent.jump, mv, s: [r(t), a.form[0] + (a.grounded ? 'g' : 'a'), r(a.pos.x), r(a.pos.y), r(a.pos.z), 'v', (q.v0 || []).map(r).join(), '>', r(a.vel.x), r(a.vel.y), r(a.vel.z), 'it', r(a.intent.move.x), r(a.intent.move.z), a.intent.jump ? 'J' : '', 'eg', q.eg || '-', 'push', q.push ? q.push.map(r).join() : '-', 'k', a._bossEase?.k, 'in', q.in, 'dep', r(q.d || 0), 'way', a._bossEase ? r(a._bossEase.wx) + ',' + r(a._bossEase.wz) : '-', b?.mode, a.superJumpState ? 'SJ' : '', 'bd', r(Math.hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z)), mv, 'B', r(B.pos.x), r(B.pos.z), 'yaw', r(B.yaw), 'bv', r(B.vel.x), r(B.vel.z), 'yv', r(B._yawV || 0)].join(' ') }); if (H.length > ROWS) H.shift(); }
  if (F % 15 === 14) for (const a of squad) { if (!a.bot) continue; const h = hist.get(a) || []; hist.set(a, h); h.push([t, a.pos.x, a.pos.z]); while (t - h[0][0] > 3) h.shift();
    const wants = a.alive && !a.superJumpState && !a.weaponRunner?.charging && !a.bot.holdingOnPurpose() && !a.specialActive?.pin;
    if (wants && h.length >= 11 && Math.max(...h.map((p) => Math.hypot(p[1] - a.pos.x, p[2] - a.pos.z))) < 1) { let e = open.get(a); if (!e) { open.set(a, (e = { who: a.name, t: r(t), at: [r(a.pos.x), r(a.pos.z)], dur: 0, t0: touch.get(a) || 0 })); stuck.push(e); } e.dur += 0.25; e.push = (touch.get(a) || 0) - e.t0; } else open.delete(a); }
}
console.log('R ' + JSON.stringify({ map, seed: +process.env.SEED, t: r(t), deaths, off, spells, stuck: stuck.filter((e) => e.dur > 5).map(({ t0, ...e }) => e), ms: r(ms / nf) })); process.exit(0);
