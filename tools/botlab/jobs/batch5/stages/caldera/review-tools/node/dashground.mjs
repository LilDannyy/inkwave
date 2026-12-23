// SEED= MAP= CLOCK= N=: bodies on the ground beside the living boss (it walks, turns, charges) and by edges made to dash; which of them 938f088a's check takes, which the tree's takes, who dies, how far off the reckoned landing is
import { match } from './match.mjs';
const env = process.env, { m, frame, G, THREE } = await match(env.MAP || 'caldera', { mode: env.MODE || 'boss' }), root = env.ROOT, B = G.boss;
const { SUB_KITS } = await import(root + '/src/game/kits/registry.js'), K = SUB_KITS.dash, rnd = Math.random, r = (v) => +v.toFixed(2);
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) if (a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }
const a = m.actors.find((x) => x.bot && !x.isLocal && x.team === 0), brain = a.bot, N = G.nav.nodes, SM = m.stage, L = 4.5, clock = +(env.CLOCK || 100), GOAL = +(env.N || 2000); a.setSub('dash'); a.setWeapon('shooter');
const old = (b, a, yaw) => { const sx = Math.sin(yaw), sz = Math.cos(yaw), x0 = a.pos.x, y0 = a.pos.y, z0 = a.pos.z, x1 = x0 + sx * L, z1 = z0 + sz * L; if (!b._dryLine(x0, y0, z0, x1, z1) || !b._fatLos(x0, y0, z0, x1, y0, z1)) return false; const ahead = b._landAhead(0.25);
  for (let s = 0.5; s <= L + 0.75; s += 0.5) { const gy = G.level.groundHeight(x0 + sx * s, z0 + sz * s, y0 + 0.6); if (gy === -Infinity || gy < y0 - 2) return false; if (SM && SM.wet(x0 + sx * s, z0 + sz * s, gy, ahead)) return false; } return true; };
const T = {}, E = { on: [], off: [], met: [] }; let tries = 0;
for (let n = 0; n < GOAL && tries < 400000; tries++) {
  const boss = B && n % 2 === 0; let q, y;
  if (boss) { const w = rnd() * 6.2832, d = 1.6 + rnd() * 4.5, k = (rnd() - 0.5) * 5, s = Math.sin(B.yaw), c = Math.cos(B.yaw), cx = B.pos.x + s * k, cz = B.pos.z + c * k, x = cx + Math.sin(w) * d, z = cz + Math.cos(w) * d; q = { x, z, y: G.level.groundHeight(x, z, B.pos.y + 1.2) }; y = Math.atan2(cx - x, cz - z) + (rnd() - 0.5) * 2.4; }
  else { q = N[(rnd() * N.length) | 0]; y = rnd() * 6.2832; let e = 0; for (let d = 3; d < 8 && !e; d += 0.25) { const g = G.level.groundHeight(q.x + Math.sin(y) * d, q.z + Math.cos(y) * d, q.y + 0.6); if (g < q.y - 0.5) e = d; } if (!e) continue; }
  if (!(q.y > -50) || SM?.wet?.(q.x, q.z, q.y, 3) || G.level.pointInside(new THREE.Vector3(q.x, q.y + 0.7, q.z), 0.4)) continue;
  m.time = clock; if (!a.alive) { for (let i = 0; i < 600 && !a.alive; i++) frame(1 / 60); continue; }
  const wr = a.weaponRunner; wr.reset?.(); a.pos.set(q.x, q.y + 0.01, q.z); a.vel.set(0, 0, 0); a.invuln = 9; a.hp = 100; a.ink = 100; a.form = 'kid'; a.smoothY = 0; a.climbing = false; a.grounded = true; a.superJumpState = null; if (B && B.hp < B.maxHp * 0.7) B.hp = B.maxHp;
  frame(1 / 60); if (!a.grounded || !a.alive) continue; wr.subLatch = false; wr.airDashUsed = false; a._prevIntent.sub = false;
  if (!old(brain, a, y)) continue; const nw = K.landing ? K.landing(brain, a, y, L) : true, A = { ...(K.AIR_LAND || {}) }, x0 = a.pos.x, z0 = a.pos.z, y0 = a.pos.y, bp = B ? [r(B.pos.x), r(B.pos.z), r(B.yaw), B.move?.id || '-', r(B.vel.length()), r(B.turn)] : 0;
  brain.dashDir = { x: Math.sin(y), z: Math.cos(y) }; a.intent.sub = true; let t = 0, dashed = false, at = null, push = 0, kn = false; a._bossEase && (a._bossEase.at = -9);
  for (let i = 0; i < 80 && a.alive; i++) { a.invuln = 9; frame(1 / 60); a.intent.sub = false; t += 1 / 60; if (wr.dashT > 0) dashed = true; if (a.vel.y > 3) kn = true; if (!at && t >= (A.t || 0.35) - 0.009) at = [a.pos.x, a.pos.z, a.pos.y, a.grounded]; if (i > 30 && a.grounded) break; }
  if (!dashed) { T.nodash = (T.nodash || 0) + 1; continue; } n++;
  const k = (boss ? 'boss ' : 'edge ') + (nw ? 'yes' : 'no:' + A.why) + (A.met ? ' met' : '') + (A.off ? ' off' : '') + (a.alive ? '' : ' DIED'); T[k] = (T[k] || 0) + 1;
  if (nw && !a.alive) console.log('DEAD', JSON.stringify({ from: [x0, y0, z0].map(r), dir: [Math.sin(y), Math.cos(y)].map(r), A, at: at && at.map((v) => +v), bp, kn, end: [a.pos.x, a.pos.y, a.pos.z].map(r) }));
  if (nw && at && a.alive) { const e = Math.hypot(at[0] - A.x, at[1] - A.z); E[A.met ? 'met' : A.off ? 'off' : 'on'].push(e); if (env.V && A.met && e > 0.5) console.log('ERR', r(e), JSON.stringify({ from: [x0, y0, z0].map(r), dir: [Math.sin(y), Math.cos(y)].map(r), said: [r(A.x), r(A.z), r(A.t)], is: at.map((v) => r(+v)), bp, kn })); }
}
console.log('T', JSON.stringify(T, Object.keys(T).sort())); for (const k in E) { const e = E[k].sort((x, y) => x - y); if (e.length) console.log(k, e.length, 'median', r(e[e.length >> 1]), 'p90', r(e[(e.length * 0.9) | 0]), 'max', r(e.at(-1)), 'over 0.5:', e.filter((v) => v > 0.5).length); }
console.log('DONE'); process.exit(0);
