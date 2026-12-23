// my own look at one Boss Battle: rev.mjs <map> ; ROOT, SEED. Reads only. (measures independent of the push's code)
const ND = '/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/accept6-boss-rest/head/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(ND + 'match.mjs'); const env = process.env, root = env.ROOT, map = process.argv[2];
const { m, frame, G, L, THREE } = await match(map), B = G.boss; const { on } = await import(root + '/src/core/ctx.js'), { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js');
const { PLAYER } = await import(root + '/src/config.js');
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
if (env.WEAPON) for (const a of m.actors) if (a.bot) a.setWeapon(env.WEAPON);
const r = (v) => +v.toFixed(2), sq = m.actors.filter((a) => a.team === 0); const C = () => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw); return FLOOR_BODY.map((b) => [B.pos.x + s * b.z, B.pos.z + c * b.z, b.r + 0.75]); };
const depth = (Q, x, z) => { let ins = false; for (const q of Q) if (Math.hypot(x - q[0], z - q[1]) < q[2]) ins = true; if (!ins) return 0; let best = 9; // nearest outline point, 96 rays
  for (const q of Q) for (let k = 0; k < 96; k++) { const a = k * Math.PI / 48, px = q[0] + Math.cos(a) * q[2], pz = q[1] + Math.sin(a) * q[2]; if (Q.every((w) => w === q || Math.hypot(px - w[0], pz - w[1]) >= w[2])) best = Math.min(best, Math.hypot(px - x, pz - z)); } return best; };
const V = new THREE.Vector3(), solid = (a, x, z) => !!L.pointInside(V.set(x, a.pos.y + 0.7, z), 0);
let t = 0; const O = { map, seed: +env.SEED, deaths: {}, byMove: {}, water: [], big: 0, maxPush: 0, inSolid: 0, moved: 0, sweepHits: 0, moveDmg: {} }, spell = new Map(), spells = [], pt = new Map(), touch = new Map();
const pa = B._pushActors; B._pushActors = function (dt) { const P = sq.map((a) => [a.pos.x, a.pos.z, a.alive]); pa.call(this, dt); const Q = C();
  sq.forEach((a, i) => { const [x, z, al] = P[i]; if (!al) { spell.delete(a); return; } const d = Math.hypot(a.pos.x - x, a.pos.z - z);
    if (d > 1e-4) { O.moved++; pt.set(a, t); touch.set(a, (touch.get(a) || 0) + 1); O.maxPush = Math.max(O.maxPush, d); if (d > 0.4) O.big++; if (!solid(a, x, z) && solid(a, a.pos.x, a.pos.z)) O.inSolid++; }
    const dd = a.pos.y > B.pos.y + 4.2 ? 0 : depth(Q, a.pos.x, a.pos.z); if (dd > 0.3 && env.WHO === a.name && t > +env.T0 && t < +env.T1) console.log(r(t), a.form, a.grounded, a.climbing || 0, [a.pos.x, a.pos.y, a.pos.z].map(r).join(), 'depth', r(dd), 'push', r(a.pos.x - x), r(a.pos.z - z), 'v', r(a.vel.x), r(a.vel.y), r(a.vel.z), 'it', r(a.intent.move.x), r(a.intent.move.z), 'k', a._bossEase?.k, 'boss', r(B.pos.x), r(B.pos.z), r(B.yaw), B.move?.id, a.specialActive?.id || '-', a.bot.mode); if (dd > 0.3) { let s = spell.get(a); if (!s) spell.set(a, (s = { who: a.name, w: a.weaponId, t: r(t), n: 0, max: 0, mv: B.move?.id || 'walk', at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)] })); s.n++; s.max = Math.max(s.max, r(dd)); } else if (spell.has(a)) { const s = spell.get(a); spell.delete(a); if (s.n > 30) spells.push(s); } }); };
on('damage', (e) => { if (e.victim.team === 0 && e.source === 'boss') { const k = B.move?.id || 'crab'; O.moveDmg[k] = r((O.moveDmg[k] || 0) + e.amount); } });
on('splatted', (e) => { if (e.victim.team !== 0) return; O.deaths[e.cause] = (O.deaths[e.cause] || 0) + 1; const k = B.move?.id || 'none'; O.byMove[k] = (O.byMove[k] || 0) + 1; if (['water', 'sea', 'lava', 'fall'].includes(e.cause)) O.water.push({ c: e.cause, who: e.victim.name, w: e.victim.weaponId, t: r(t), at: [r(e.victim.pos.x), r(e.victim.pos.z)], pushedAgo: pt.has(e.victim) ? r(t - pt.get(e.victim)) : null }); });
const hist = new Map(), open = new Map(), eps = []; let px = B.pos.x, pz = B.pos.z, dist = 0, idle = 0, maxIdle = 0;
while (t < 180 && m.state === 'playing' && !B.dead) { for (let k = 0; k < 15; k++) { t += 1 / 60; frame(1 / 60); }
  const d = Math.hypot(B.pos.x - px, B.pos.z - pz); dist += d; px = B.pos.x; pz = B.pos.z; if (d < 0.04 && !B.move) { idle += 0.25; maxIdle = Math.max(maxIdle, idle); } else idle = 0;
  for (const a of sq) { if (!a.bot) continue; const h = hist.get(a) || []; hist.set(a, h); h.push([t, a.pos.x, a.pos.z]); while (t - h[0][0] > 3) h.shift();
    const wants = a.alive && !a.superJumpState && !a.weaponRunner?.charging && !a.bot.holdingOnPurpose() && !a.specialActive?.pin;
    if (wants && h.length >= 11 && Math.max(...h.map((p) => Math.hypot(p[1] - a.pos.x, p[2] - a.pos.z))) < 1) { let e = open.get(a); if (!e) { open.set(a, (e = { t: r(t), name: a.name, w: a.weaponId, at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], dur: 0, t0: touch.get(a) || 0 })); eps.push(e); } e.dur += 0.25; e.push = (touch.get(a) || 0) - e.t0; e.bd = r(Math.hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z)); } else open.delete(a); } }
const mv = {}; for (const q of B.log.moves) mv[q[1]] = (mv[q[1]] || 0) + 1;
Object.assign(O, { t: r(t), hp: r(B.dead ? 0 : B.hp / B.maxHp), dead: B.dead, dist: r(dist), maxIdle, moves: mv, spells, stuck5: eps.filter((e) => e.dur > 5), stuck2: eps.filter((e) => e.dur >= 2).length, maxPush: r(O.maxPush), downs: Object.values(O.deaths).reduce((a, b) => a + b, 0) });
console.log('REV ' + JSON.stringify(O)); process.exit(0);
