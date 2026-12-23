// MAP= MODE=boss|turf SEED= WEAPON= SUB= : one seeded match; every dash a bot asked for / took (ground, air), every death in the lava with its trail. Reads only.
import { match } from './match.mjs';
const env = process.env, map = env.MAP || 'caldera', mode = env.MODE || 'boss', { m, frame, G } = await match(map, { mode }), root = env.ROOT;
const { on } = await import(root + '/src/core/ctx.js'), { SUB_KITS } = await import(root + '/src/game/kits/registry.js'), { THREAT_STATS } = await import(root + '/src/game/bots.js');
const r = (v) => +v.toFixed(2), B = G.boss, who = m.actors.filter((a) => a.bot), P1 = m.local;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of who) { if (env.WEAPON) a.setWeapon(env.WEAPON); if (env.SUB && (mode !== 'boss' || a.team === 0)) a.setSub(env.SUB); }
let t = 0, n = 0; const C = { gAsk: 0, gTake: 0, aAsk: 0, aTake: 0 }, D = { g: 0, a: 0 }, causes = {}, last = new Map(who.map((a) => [a, {}])), ring = new Map(who.map((a) => [a, []]));
const K = SUB_KITS.dash, b0 = K.botAct, taken = () => ['dashDodge', 'dashBreak', 'dashClose', 'dashRush'].reduce((s, k) => s + THREAT_STATS[k], 0);
K.botAct = function (b, ...x) { const a = b.a, air = !a.grounded, dl = b._dryLine, own = Object.hasOwn(b, '_dryLine'), t0 = taken(); let asked = false; b._dryLine = function (...q) { asked = true; return dl.apply(this, q); };
  const v = b0.call(this, b, ...x); if (own) b._dryLine = dl; else delete b._dryLine; if (asked) { C[air ? 'aAsk' : 'gAsk']++; if (taken() > t0) C[air ? 'aTake' : 'gTake']++; } return v; };
on('sub:dash', (e) => { D[e.air ? 'a' : 'g']++; const L = last.get(e.actor); if (L) { L.dash = t; L.air = e.air; L.from = [e.from.x, e.from.y, e.from.z].map(r); L.dir = [r(e.dir.x), r(e.dir.z)]; L.land = null; L.push = 0; L.hit = 0; } });
if (B) { const pa = B._pushActors; B._pushActors = function (dt) { const P = who.map((a) => [a.pos.x, a.pos.z]); pa.call(this, dt); who.forEach((a, i) => { const d = Math.hypot(a.pos.x - P[i][0], a.pos.z - P[i][1]); if (d > 1e-4 && !last.get(a).land) last.get(a).push = (last.get(a).push || 0) + d; a.__p = d > 1e-4 ? r(d) : 0; }); }; }
on('splatted', (e) => { const a = e.victim; causes[e.cause] = (causes[e.cause] || 0) + 1; if (!last.has(a) || !['lava', 'water', 'sea'].includes(e.cause)) return; n++; const L = last.get(a), ago = L.dash === undefined ? null : r(t - L.dash);
  console.log('DEATH', JSON.stringify({ seed: +env.SEED, cause: e.cause, name: a.name, p1: a === P1, team: a.team, w: a.weaponId, sub: a.sub?.kind, t: r(t), at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], by: e.attacker ? e.attacker.name || 'boss' : null, dash: ago !== null && ago < 4 ? { ago, air: L.air, from: L.from, dir: L.dir, landed: L.land, pushed: r(L.push || 0) } : null }));
  if (env.ROWS) for (const l of ring.get(a).slice(-env.ROWS)) console.log('   ' + l); });
for (let f = 0; f < 180 * 60 && m.state !== 'finish' && !(B && B.dead); f++) {
  t += 1 / 60; frame(1 / 60);
  for (const a of who) { if (!a.alive) continue; const L = last.get(a); if (a.grounded && L.dash !== undefined && !L.land && t - L.dash > 0.03 && !(a.weaponRunner.dashT > 0)) L.land = [r(t - L.dash), r(a.pos.x), r(a.pos.y), r(a.pos.z)];
    if (env.ROWS) { const H = ring.get(a); H.push([r(t), a.form[0] + (a.grounded ? 'g' : 'a'), r(a.pos.x), r(a.pos.y), r(a.pos.z), 'v', r(a.vel.x), r(a.vel.y), r(a.vel.z), 'it', r(a.intent.move.x), r(a.intent.move.z), a.intent.squid ? 'S' : '', 'push', a.__p || 0, a.bot?.mode, a.specialActive?.id || '-', a.weaponRunner.dashT > 0 ? 'dash' : '', B ? r(Math.hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z)) + ' ' + (B.move?.id || '-') : ''].join(' ')); if (H.length > 130) H.shift(); } }
}
console.log('END', JSON.stringify({ seed: +env.SEED, mode, w: env.WEAPON || '', n, t: r(t), ...C, dg: D.g, da: D.a, causes })); process.exit(0);
