// SEED= MAPID= ROOT= : a whole Turf War with bots, every actor's state in every frame hashed; NO Bubble Blower in it (counted)
import { match } from '../node/match.mjs';
const { m, frame, G } = await match(process.env.MAPID, { mode: 'turf' }); let h1 = 0x811c9dc5, h2 = 7, f = 0; const b = new Float64Array(1), u = new Uint32Array(b.buffer);
const add = (v) => { b[0] = v; for (const x of u) { h1 = Math.imul(h1 ^ x, 0x01000193) >>> 0; h2 = (Math.imul(h2, 31) + x) >>> 0; } };
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const SP = ['slam', 'jetpack', 'zipcaster', 'kraken', 'stamp', 'crab', 'storm', 'booyah']; m.actors.forEach((a, i) => a.setSpecial(SP[i]));
let bub = 0, sp = 0; const st = G.specials.start; G.specials.start = function (a, id) { sp++; return st.call(this, a, id); };
for (; f < 200 * 60 && m.state !== 'finish'; f++) { frame(1 / 60); for (const w of G.specials.world) if (w.kind === 'bubble') bub++; for (const a of m.actors) { add(a.pos.x); add(a.pos.y); add(a.pos.z); add(a.vel.x); add(a.vel.y); add(a.vel.z); add(a.hp); add(a.ink); add(a.alive ? 1 : 0); add(a.stats.turf); } }
console.log('HASH', process.env.MAPID, 'seed', process.env.SEED, h1.toString(16), h2.toString(16), 'frames', f, 'specials', sp, 'bubble frames', bub); process.exit(0);
