// fly2.mjs: only throws 458cba1b's own landing() takes (copied below); how many of them die, and which of those airLanding refuses.
// fly.mjs: real bodies thrown into an air dash with the stick let go, against airLanding's landing
import { match } from './match.mjs';
const { m, frame, G, THREE } = await match(process.env.MAP || 'caldera', { mode: 'turf' }), root = process.env.ROOT;
const { SUB_KITS } = await import(root + '/src/game/kits/registry.js'), K = SUB_KITS.dash;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) if (a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }
const a = m.actors.find((x) => x.bot && !x.isLocal), N = G.nav.nodes, brain = a.bot; a.setSub('dash'); a.setWeapon('shooter');
const old = (b, a, yaw, L) => { const sx = Math.sin(yaw), sz = Math.cos(yaw), x0 = a.pos.x, y0 = a.pos.y, z0 = a.pos.z, x1 = x0 + sx * L, z1 = z0 + sz * L; if (!b._dryLine(x0, y0, z0, x1, z1) || !b._fatLos(x0, y0, z0, x1, y0, z1)) return false; const SM = G.match?.stage, ahead = b._landAhead(0.25);
  for (let s = 0.5; s <= L + 0.75; s += 0.5) { const gy = G.level.groundHeight(x0 + sx * s, z0 + sz * s, y0 + 0.6); if (gy === -Infinity || gy < y0 - 2) return false; if (SM && SM.wet(x0 + sx * s, z0 + sz * s, gy, ahead)) return false; } return true; };
const T = { taken: 0, died: 0, diedRefused: 0, refused: 0, refusedLived: 0 };
let n = 0, both = 0, yes = 0, no = 0, dead = 0, maxD = 0, maxT = 0; const err = [], big = []; const rnd = Math.random;
while (n < 3000) { const q = N[(rnd() * N.length) | 0]; if (G.level.pointInside(new THREE.Vector3(q.x, q.y + 1.5, q.z), 0.4)) continue; m.time = 100;
  if (!a.alive) { for (let i = 0; i < 600 && !a.alive; i++) frame(1 / 60); }
  a.grounded = false; a.pos.set(q.x, q.y + 0.5 + rnd() * 1.4, q.z); a.vel.set(0, rnd() * 9 - 4, 0); a.airTime = 0.2; a.invuln = 1; a.hp = 100; a.ink = 100; a.form = 'kid'; a.weaponRunner.airDashUsed = false; a.weaponRunner.dashT = 0; a.intent.sub = false; a.smoothY = 0; a.coyote = 0; a.climbing = false; a.weaponRunner.subLatch = false;
  const y = rnd() * 6.2832; if (!old(brain, a, y, 3.5)) continue; K.AIR_LAND.t = -1; const ok = K.airLanding(brain, a, Math.sin(y), Math.cos(y), 3.5), P = { ...K.AIR_LAND };
  a._prevIntent.sub = false; brain.dashDir = { x: Math.sin(y), z: Math.cos(y) }; a.intent.sub = true; let t = 0, land = null, dashed = false;
  for (let i = 0; i < 130 && a.alive && !land; i++) { frame(1 / 60); a.intent.sub = false; t += 1 / 60; if (a.weaponRunner.dashT > 0) dashed = true; if (a.grounded && i > 1 && !(a.weaponRunner.dashT > 0)) land = [a.pos.x, a.pos.y, a.pos.z, t]; }
  if (!dashed && !land) { console.log('no dash', K.why(a)); }
  T.taken++; if (!a.alive) { T.died++; if (!ok) T.diedRefused++; } else if (!ok) T.refusedLived++; if (!ok) T.refused++;
  n++; ok ? yes++ : no++; if (ok && !a.alive) { dead++; console.log('DEAD though ok', q.x, q.y, q.z, y, JSON.stringify(P)); }
  if (land && P.t > 0) { both++; const d = Math.hypot(land[0] - P.x, land[2] - P.z); err.push(d); if (d > 0.15) big.push([d.toFixed(2), P.t.toFixed(2), land[3].toFixed(2)].join('/')); }
}
err.sort((x, y) => x - y); console.log(JSON.stringify(T)); console.log('DONE n', n, 'ok', yes, 'refused', no, 'died though ok', dead, 'compared', both, 'median', err[err.length >> 1].toFixed(3), 'p95', err[(err.length * 0.95) | 0].toFixed(3), 'max', err.at(-1).toFixed(3), 'big', big.length, big.slice(0, 8).join(' ')); process.exit(0);
