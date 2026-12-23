// MODE=boss|turf SEED= WEAPON= SPECIAL= : deaths.mjs's match, one compact JSON line a death + one END line; reads only, no Math.random of its own
import { match } from './match.mjs';
const env = process.env, map = 'caldera', mode = env.MODE || 'boss', { m, frame, G } = await match(map, { mode }), root = env.ROOT;
const { on } = await import(root + '/src/core/ctx.js'), { MAIN_KITS } = await import(root + '/src/game/kits/registry.js'), { ZC_STATS } = await import(root + '/src/game/specials.js');
const r = (v) => +v.toFixed(2), B = G.boss, who = m.actors.filter((a) => a.bot), P1 = m.local;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of who) { if (env.WEAPON) a.setWeapon(env.WEAPON); if (env.SPECIAL) a.setSpecial(env.SPECIAL); }
let t = 0, n = 0; const C = { p1Charge: 0, otherCharge: 0, p1Leaps: 0, otherLeaps: 0, p1Lunges: 0, p1Zips: 0, sp1: 0 }, causes = {}, last = new Map(who.map((a) => [a, {}])), ring = new Map(who.map((a) => [a, []]));
const K = MAIN_KITS.mitts, j0 = K.jump; K.jump = (R, it) => { const was = R.kit?.charging, x = j0(R, it); if (!was && R.kit?.charging) { C[R.a === P1 ? 'p1Charge' : 'otherCharge']++; last.get(R.a).charge = t; } return x; };
on('mitts:leap', (e) => { C[e.actor === P1 ? 'p1Leaps' : 'otherLeaps']++; const L = last.get(e.actor); if (L) { L.leap = t; L.leapFrom = [r(e.actor.pos.x), r(e.actor.pos.y), r(e.actor.pos.z)]; L.player = L.charge !== undefined && t - L.charge < 1.6 && !(e.actor.weaponRunner.kit.botWant >= 0); } });
on('special:use', (e) => { if (e.actor === P1) C.sp1++; });
on('splatted', (e) => { const a = e.victim; causes[e.cause] = (causes[e.cause] || 0) + 1; if (!last.has(a) || !['lava', 'water', 'sea'].includes(e.cause)) return; n++; const L = last.get(a), ago = (x) => (x === undefined ? null : r(t - x));
  console.log('DEATH', JSON.stringify({ seed: +env.SEED, cause: e.cause, name: a.name, p1: a === P1, team: a.team, w: a.weaponId, t: r(t), at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], by: e.attacker ? e.attacker.name || 'boss' : null, ago: { leap: ago(L.leap), playerCharge: ago(L.charge), lunge: ago(L.lunge), zip: ago(L.zip), hang: ago(L.hang), ground: ago(L.ground) }, playerLeap: L.player, from: L.leapFrom, trail: ring.get(a).slice(-60).filter((_, i) => i % 6 === 0) })); });
for (let f = 0; f < 180 * 60 && m.state !== 'finish' && !(B && B.dead); f++) {
  t += 1 / 60; frame(1 / 60);
  for (const a of who) { const L = last.get(a), k = a.weaponRunner?.kit, s = a.specialActive; if (!a.alive) continue;
    if (k?.lunge > 0) { if (a === P1 && !(t - L.lunge < 0.05)) C.p1Lunges++; L.lunge = t; } if (s?.zip) { if (a === P1 && !(t - L.zip < 0.05)) C.p1Zips++; L.zip = t; } if (s?.hang > 0) L.hang = t; if (a.grounded) L.ground = t;
    const H = ring.get(a); H.push([r(t), a.form[0] + (a.grounded ? 'g' : 'a'), r(a.pos.x), r(a.pos.y), r(a.pos.z), r(a.vel.x), r(a.vel.y), r(a.vel.z), a.bot?.mode, s?.id || '-'].join(' ')); if (H.length > 60) H.shift(); }
}
console.log('END', JSON.stringify({ seed: +env.SEED, mode, w: env.WEAPON || '', sp: env.SPECIAL || '', n, t: r(t), P1w: P1.weaponId, ...C, zc: ZC_STATS && { r: ZC_STATS.botRefused, h: ZC_STATS.letGoHeld }, causes })); process.exit(0);
