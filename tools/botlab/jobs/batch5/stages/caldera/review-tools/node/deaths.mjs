// deaths.mjs <map> [secs]: SEED=n, WEAPON=<id> (the whole squad's); one whole Boss Battle; every squad death in the lava (or the sea) with the body's last ROWS frames
// (default 100), wherever the boss was: the body before and after the push, its velocity, the stick before and after the edge guard
import { match } from './match.mjs';
const map = process.argv[2], secs = +(process.argv[3] || 180), ROWS = +(process.env.ROWS || 100), { m, frame, G } = await match(map), root = process.env.ROOT;
const { on } = await import(root + '/src/core/ctx.js'), r = (v) => +v.toFixed(2), B = G.boss, squad = m.actors.filter((a) => a.team === 0 || a.bot);
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
if (process.env.WEAPON) for (const a of squad) a.setWeapon(process.env.WEAPON);
const ring = new Map(squad.map((a) => [a, []])), now = new Map(); let t = 0, n = 0; const causes = {};
for (const a of squad) if (a.bot) { const eg = a.bot._edgeGuard; a.bot._edgeGuard = function (A, mv) { const i = [r(mv.x), r(mv.z)]; eg.call(this, A, mv); now.get(A).eg = i.join() + '>' + r(mv.x) + ',' + r(mv.z); }; }
const pa = B._pushActors; B._pushActors = function (dt) { const P = squad.map((a) => [a.pos.x, a.pos.z]); pa.call(this, dt); squad.forEach((a, i) => { const dx = a.pos.x - P[i][0], dz = a.pos.z - P[i][1]; if (Math.hypot(dx, dz) > 1e-4) now.get(a).push = [r(dx), r(dz)].join(); }); };
on('splatted', (e) => { const a = e.victim; causes[e.cause] = (causes[e.cause] || 0) + 1; if (!squad.includes(a) || (e.cause !== 'lava' && e.cause !== 'water' && e.cause !== 'sea')) return; n++;
  console.log('DEATH', map, 'seed', process.env.SEED, e.cause, a.name, a.weaponId, 'team', a.team, 't', r(t), 'at', r(a.pos.x), r(a.pos.y), r(a.pos.z), 'hit by', e.attacker ? e.attacker.name || 'boss' : '-', 'boss', r(B.pos.x), r(B.pos.z)); for (const l of ring.get(a)) console.log('   ' + l); });
for (let f = 0; f < secs * 60 && m.state !== 'finish' && !B.dead; f++) {
  for (const a of squad) now.set(a, {}); t += 1 / 60; frame(1 / 60);
  for (const a of squad) { const q = now.get(a), H = ring.get(a), b = a.bot; H.push([r(t), a.form[0] + (a.grounded ? 'g' : 'a'), r(a.pos.x), r(a.pos.y), r(a.pos.z), 'v', r(a.vel.x), r(a.vel.y), r(a.vel.z), 'it', r(a.intent.move.x), r(a.intent.move.z), a.intent.jump ? 'J' : '', a.intent.squid ? 'S' : '', 'eg', q.eg || '-', 'push', q.push || '-', 'k', a._bossEase?.k, b?.mode, a.specialActive?.id || '-', a.superJumpState ? 'SJ' : '', a.weaponRunner?.dodgeT > 0 ? 'dodge' : '', a.weaponRunner?.dashT > 0 ? 'dash' : '', a.weaponRunner?.kit?.leaping ? 'leap' : '', 'bd', r(Math.hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z)), B.move?.id || '-'].join(' ')); if (H.length > ROWS) H.shift(); }
}
console.log('END', map, 'seed', process.env.SEED, 'lava/water deaths', n, JSON.stringify(causes)); process.exit(0);
