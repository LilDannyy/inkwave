// launch.mjs <map> : SEED=n; every frame an actor rises over 0.45 m (no super jump, no special): which step of its update did it
import { match } from './match.mjs';
const map = process.argv[2]; const { m, frame, G } = await match(map); const r = (v) => +v.toFixed(2);
const A = Object.getPrototypeOf(m.actors[0]), log = new Map(), last = new Map();
const wrap = (o, k, get) => { const f = o[k]; if (!f) return; o[k] = function (...q) { const a = get(this, q); if (!a) return f.apply(this, q); const y = a.pos.y, x = a.pos.x, z = a.pos.z, v = f.apply(this, q); if (Math.abs(a.pos.y - y) > 0.02 || Math.hypot(a.pos.x - x, a.pos.z - z) > 0.02) (log.get(a) || log.set(a, []).get(a)).push([k, r(a.pos.x - x), r(a.pos.y - y), r(a.pos.z - z)]); return v; }; };
for (const k of ['_resolve', '_updateClimb', '_spawnBarrier', '_updateDash', '_mantle', 'update', '_move', '_integrate']) wrap(A, k, (t) => t);
const byPos = new Map(m.actors.map((a) => [a.pos, a])); wrap(Object.getPrototypeOf(G.physics), 'collideBody', (t, q) => byPos.get(q[0]));
let n = 0; const hist = new Map(m.actors.map((a) => [a, []]));
for (let f = 0; f < 60 * 185 && n < 12; f++) { log.clear(); const y0 = m.actors.map((a) => [a.pos.x, a.pos.y, a.pos.z, a.vel.y]); frame(1 / 60);
  m.actors.forEach((a, i) => { const H = hist.get(a); H.push([a.form[0], a.grounded ? 'g' : 'a', a.climbing ? 'c' : '', r(a.pos.x), r(a.pos.y), r(a.pos.z), 'vy', r(a.vel.y)].join(' ')); if (H.length > 5) H.shift(); const dy = a.pos.y - y0[i][1]; if (a.alive && dy > 0.45 && dy < 3 && !a.superJumpState && !a.specialActive) { n++; console.log(map, a.name, a.weaponId || a.weapon?.id, 't', r(f / 60), 'dy', r(dy), JSON.stringify(log.get(a)), '\n   ', H.join(' | ')); } }); }
process.exit(0);
