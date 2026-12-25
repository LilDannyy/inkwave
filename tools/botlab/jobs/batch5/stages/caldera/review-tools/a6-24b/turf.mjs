// turf.mjs: MODE=turf MAP= SEED= WEAPON=: a bot match, every frame hashed (node/mhash.mjs with a weapon for all), the Mitts leaps counted
import fs from 'node:fs'; import { createHash } from 'node:crypto';
const { match } = await import('../node/match.mjs');
const { m, frame, G } = await match(process.env.MAP || 'caldera', { mode: process.env.MODE || 'turf' }); const { on } = await import(process.env.ROOT + '/src/core/ctx.js');
let leaps = 0; on('mitts:leap', () => leaps++); for (const a of m.actors) if (process.env.WEAPON) a.setWeapon(process.env.WEAPON);
if (process.env.SPECIAL) for (const a of m.actors) a.setSpecial?.(process.env.SPECIAL);
const r = (v) => +v.toFixed(5), H = [], ev = []; let h = '', dead = 0, i = 0;
on('splatted', (e) => { if (e.cause === 'lava') { dead++; ev.push([i, 'LAVA', e.victim.name]); } });
on('special:start', (e) => { if (e.actor && e.id === 'jetpack') ev.push([i, 'jet', e.actor.name, e.actor.pos.x.toFixed(2), e.actor.pos.y.toFixed(2), e.actor.pos.z.toFixed(2), m.lava ? +m.lava.clock.t.toFixed(1) : 0, m.lava?._deckOf?.(e.actor.pos)?.r.id || '']); });
on('superjump', (e) => { if (e.phase === 'flight') ev.push([i, e.home ? 'home' : 'sj', e.actor.name, e.to.x.toFixed(2), e.to.y.toFixed(3), e.to.z.toFixed(2), m.lava?.st?.phase, m.lava?._foot ? '' : '']); });
for (; i < 60 * 200 && m.state !== 'ended' && m.state !== 'over'; i++) { frame(1 / 60); h = createHash('md5').update(h + m.actors.map((a) => [r(a.pos.x), r(a.pos.y), r(a.pos.z), r(a.hp), +a.alive, r(a.ink)].join()).join('|')).digest('hex').slice(0, 10); H.push(h); }
console.log('HASH leaps', leaps, H.length, 'frames', h, 'lava deaths', dead, 'jumps', ev.length, m.state); process.exit(0);
