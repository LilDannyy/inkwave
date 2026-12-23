// netpush.mjs <map>: a Boss Battle in which every squad body is pushed by the boss AS A GUEST SEES IT: the host boss's own snapshots (pack, 20 Hz, JSON), the
// real NetMatch._sampleBoss at a playback time LAG s behind (JIT: packets late by up to that; STALL: 1 packet run of 0.4 s lost each ~5 s), the real _pushActors.
const ND = '/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/accept6-boss-rest/head/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(ND + 'match.mjs'); const env = process.env, root = env.ROOT, map = process.argv[2], LAG = +(env.LAG || 0), JIT = +(env.JIT || 0), STALL = +(env.STALL || 0);
const { m, frame, G, L, THREE } = await match(map), B = G.boss; const { on } = await import(root + '/src/core/ctx.js'), { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), { Boss } = await import(root + '/src/boss/boss.js'), { NetMatch } = await import(root + '/src/net/netmatch.js');
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
if (env.SUB) for (const a of m.actors) a.setSub(env.SUB); if (env.WEAPON) for (const a of m.actors) a.setWeapon(env.WEAPON);
let sd = +env.SEED * 7 + 1; const rnd = () => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return sd / 0x7fffffff; };
const r = (v) => +v.toFixed(2), sq = m.actors.filter((a) => a.team === 0), push = Boss.prototype._pushActors, V3 = THREE.Vector3;
const g = Object.create(B); Object.assign(g, { sim: false, pos: B.pos.clone(), vel: new V3(), yaw: B.yaw, bt: B.bt, _bodyPrev: undefined, _yawP: undefined, _pushN: 0, _heldN: 0, net: { buf: [], err: new V3(), errV: new V3(), prev: null, ready: false, handoff: false } });
const peer = { tr: undefined }, N = { match: { boss: g }, peers: new Map([['h', peer]]), s: { hostId: 'h' } }, wire = []; let t = 0, tick = 0, stallTo = -1;
const depth = (P, yaw, x, z) => { const s = Math.sin(yaw), c = Math.cos(yaw), Q = FLOOR_BODY.map((b) => [P.x + s * b.z, P.z + c * b.z, b.r + 0.75]); if (Q.every((q) => Math.hypot(x - q[0], z - q[1]) >= q[2])) return 0; let best = 9; for (const q of Q) for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, px = q[0] + Math.cos(a) * q[2], pz = q[1] + Math.sin(a) * q[2]; if (Q.every((w) => w === q || Math.hypot(px - w[0], pz - w[1]) >= w[2])) best = Math.min(best, Math.hypot(px - x, pz - z)); } return best; };
const O = { map, seed: +env.SEED, LAG, JIT, STALL, moved: 0, max: 0, over03: 0, fro: 0, deaths: {}, lava: [], gapMax: 0, gapMean: 0, gapN: 0 }, spG = [], spH = [], cG = new Map(), cH = new Map(), last = new Map(), pt = new Map(), hist = new Map();
const spell = (M, out, a, d) => { if (d > 0.3) { let c = M.get(a); if (!c) M.set(a, (c = { who: a.name, t: r(t), n: 0, max: 0, mv: B.move?.id || 'walk', at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)] })); c.n++; c.max = Math.max(c.max, r(d)); } else if (M.has(a)) { const c = M.get(a); M.delete(a); out.push(c); } };
B._pushActors = function (dt = 1 / 60) {
  t += dt; if ((tick -= dt) <= 0) { tick += 0.05; if (STALL && t > stallTo + 5 && rnd() < 0.05) stallTo = t + 0.4; wire.push([t < stallTo ? stallTo : t + LAG * 0.4 + rnd() * JIT, JSON.stringify(B.pack(false)), t]); }
  wire.sort((p, q) => p[0] - q[0]); while (wire.length && wire[0][0] <= t) { const w = wire.shift(), snap = Boss.unpack(JSON.parse(w[1]), w[2]), buf = g.net.buf; if (!buf.length || snap.t > buf[buf.length - 1].t) { buf.push(snap); if (buf.length > 40) buf.splice(0, buf.length - 40); } }
  peer.tr = t - LAG; if (peer.tr <= 0 || !g.net.buf.length) return; NetMatch.prototype._sampleBoss.call(N, dt); const S = g.net.cur, n = g.net; if (!S) return;
  const px = g.pos.x, pz = g.pos.z; g.pos.set(S.x + n.err.x, S.y + n.err.y, S.z + n.err.z); g.yaw = S.yaw; g.turn = S.turn; g.vel.set((g.pos.x - px) / dt, 0, (g.pos.z - pz) / dt); if (g.vel.lengthSq() > 400) g.vel.set(S.vx, 0, S.vz); g.bt = Math.max(g.bt, S.bt); g.visible = !!(S.f & 8);
  const gap = Math.hypot(g.pos.x - B.pos.x, g.pos.z - B.pos.z); O.gapMax = Math.max(O.gapMax, gap); O.gapMean += gap; O.gapN++;
  const P = sq.map((a) => [a.pos.x, a.pos.z]); push.call(g, dt);
  sq.forEach((a, i) => { const x = a.pos.x - P[i][0], z = a.pos.z - P[i][1], d = Math.hypot(x, z); if (!a.alive || a.superJumpState || a.pos.y > g.pos.y + 4.2) { cG.delete(a); cH.delete(a); hist.delete(a); return; }
    if (d > 1e-4) { O.moved++; O.max = Math.max(O.max, d); if (d > 0.3) O.over03++; pt.set(a, t); } const q = last.get(a); if (d > 0.1 && q && t - q[2] < 0.1 && q[0] * x + q[1] * z < -0.5 * d * Math.hypot(q[0], q[1])) O.fro++; if (d > 0.1) last.set(a, [x, z, t]);
    spell(cG, spG, a, depth(g.pos, g.yaw, a.pos.x, a.pos.z)); const h = hist.get(a) || []; hist.set(a, h); h.push([a.pos.x, a.pos.z]); if (h.length > Math.round(LAG * 60)) { const o = h.shift(); spell(cH, spH, a, depth(B.pos, B.yaw, o[0], o[1])); } }); };
B.pushV = (a, pad) => Boss.prototype.pushV.call(g, a, pad);
on('splatted', (e) => { if (e.victim.team !== 0) return; O.deaths[e.cause] = (O.deaths[e.cause] || 0) + 1; if (e.cause === 'lava') O.lava.push({ who: e.victim.name, w: e.victim.weaponId, sub: e.victim.sub?.kind, t: r(t), at: [r(e.victim.pos.x), r(e.victim.pos.z)], pushedAgo: pt.has(e.victim) ? r(t - pt.get(e.victim)) : null, dash: e.victim.weaponRunner?.dashT }); });
while (t < 180 && m.state === 'playing' && !B.dead) frame(1 / 60); if (!t) while (m.state === 'playing' && t < 180) frame(1 / 60);
const T = (A) => ({ spells: A.length, over05: A.filter((c) => c.n > 30).length, over065: A.filter((c) => c.n > 39).map((c) => ({ ...c, s: r(c.n / 60) })).slice(0, 5), longest: r(Math.max(0, ...A.map((c) => c.n)) / 60) });
console.log('NP ' + JSON.stringify({ ...O, max: r(O.max), gapMax: r(O.gapMax), gapMean: r(O.gapMean / O.gapN), guest: T(spG), host: T(spH) })); process.exit(0);
