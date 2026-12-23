// a6-18-review/lib.mjs with every run hashed frame by frame (HASHES=1: a line a run): two trees must give the same lines. mine.mjs, mine0.mjs, rv.mjs beside it run on it
import { createHash } from 'node:crypto'; let runN = 0;
// my own scenes: a PLAYER (no brain) or two bodies, the real boss with a scripted motion, on Highmark
const N = (process.env.HARN || process.env.ROOT) + '/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const root = process.env.ROOT;
export const { m, frame, G, L } = await match('caldera', { autopilot: !process.env.STICK });   /* STICK=1: the player has its PlayerController */ export const B = G.boss, S = m.stage, me = m.local, nav = B.nav;
const { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), { PLAYER, BOSS_PUSH_EASE } = await import(root + '/src/config.js'); export { PLAYER }; export const EASE = BOSS_PUSH_EASE || 8;
export const r = (v, n = 2) => Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? +v.toFixed(n) : v; const V = G.scene.position.constructor, _p = new V();
for (let i = 0; i < 2000 && (m.state !== 'playing' || !B.visible || B.anim); i++) frame(1 / 60);
const idle = function () { const it = this.a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
export const you = [me, m.actors.find((a) => a !== me)];
for (const a of m.actors) if (a.bot && !you.includes(a)) a.bot.update = idle;
for (const a of you) { a.bot = null; }
export const C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
export const circ = () => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw); return C0.map(([z, q]) => [B.pos.x + s * z, B.pos.z + c * z, q]); };
const ray = (C, x, z, ux, uz) => { let t = 0; for (let n = 0; n < 6; n++) { let more = 0; for (const [cx, cz, R] of C) { const px = x + ux * t - cx, pz = z + uz * t - cz, q = px * px + pz * pz - R * R; if (q >= -1e-7) continue; const h = px * ux + pz * uz; t += -h + Math.sqrt(h * h - q); more = 1; } if (!more) break; } return t; };
export const inC = (C, x, z) => Math.max(...C.map((c) => c[2] - Math.hypot(x - c[0], z - c[1])));
export const depth = (C, x, z) => { if (inC(C, x, z) <= 0) return 0; let b = 99; for (let k = 0; k < 72; k++) b = Math.min(b, ray(C, x, z, Math.cos(k * Math.PI / 36), Math.sin(k * Math.PI / 36))); return b; };
export const pen = (x, y, z, sq) => { const P = G.physics, f = (k) => P.bodyFits(_p.set(x, y, z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, k); if (f(0.001)) return 0; let lo = 0, hi = PLAYER.radius; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (f(k)) hi = k; else lo = k; } return hi; };
export const solid = (x, y, z) => L.pointInside(_p.set(x, y, z), 0);
export const dry = (x, z, y = 1.2) => { const g = L.groundHeight(x, z, y + 1.3); return g > y - 0.3 && g < y + 0.8 && !m.lava.covers(x, z, g, 0) && !solid(x, g + 0.6, z) ? g : null; };
const push0 = B._pushActors; let mot = { v: 0, w: 0 };
B.brain.update = function (dt) { const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.move = null; b.stunned = false; b.invuln = true; const px = b.pos.x, pz = b.pos.z, py = b.yaw; const M = mot.at ? mot.at(b, dt) : mot;
  const ny = b.yaw + M.w * dt, nx = b.pos.x + Math.sin(ny) * M.v * dt, nz = b.pos.z + Math.cos(ny) * M.v * dt; if (nav.poseOk(nx, nz, ny)) { b.pos.x = nx; b.pos.z = nz; b.yaw = ny; } else if (nav.turnOk(b.pos.x, b.pos.z, ny)) b.yaw = ny; if (dt > 0) { b.vel.set((b.pos.x - px) / dt, 0, (b.pos.z - pz) / dt); b.turn = (b.yaw - py) / dt; } };
B.hz._hurtLocal = function () {};
let rec = null;
B._pushActors = function (d) {
  const P = you.map((a) => [a, a.pos.x, a.pos.y, a.pos.z, a.form === 'squid', a.alive, S.pushOk(a, a.pos.x, a.pos.z)]), C = circ();
  if (rec?.mode === 'off' || (rec && rec.f >= rec.offAfter)) { rec.C = C; return; }   // (offAfter: the push on up to that frame, then off)
  const raw = you.map((a) => [a.weaponRunner.dashDir?.clone(), a.weaponRunner.dodgeDir?.clone()]); push0.call(this, d);
  if (!rec) return;
  P.forEach(([a, x, y, z, sq, al, ok0], i) => { const R = rec.b[i]; if (!R || !al) return; const mx = a.pos.x - x, mz = a.pos.z - z, l = Math.hypot(mx, mz), dd = depth(C, x, z), d1 = depth(C, a.pos.x, a.pos.z);
    if (l > 1e-4) { R.pushed++; R.longest = Math.max(R.longest, l); let ap = 0; if (rec.C) C.forEach((c, k) => { if (Math.hypot(x - c[0], z - c[1]) < c[2]) { const vx = c[0] - rec.C[k][0], vz = c[1] - rec.C[k][1]; if (Math.hypot(vx, vz) < 40 * d) ap = Math.max(ap, (vx * mx + vz * mz) / l); } });
      if (l > ap + EASE * d + 0.02) R.over++; if (l > 0.005 && ok0 && !S.pushOk(a, a.pos.x, a.pos.z)) R.refused++; const p0 = pen(x, y, z, sq), p1 = pen(a.pos.x, a.pos.y, a.pos.z, sq); if (p1 > p0 + 0.02) R.solid++;
      const q = R.lm; if (q && q[2] === rec.f - 1 && l > 0.1 && Math.hypot(q[0], q[1]) > 0.1 && (mx * q[0] + mz * q[1]) / l / Math.hypot(q[0], q[1]) < -0.5) R.fro++; R.lm = [mx, mz, rec.f]; }
    if (d1 > 0.3) { R.run++; R.maxRun = Math.max(R.maxRun, R.run * d); } else R.run = 0; R.maxD = Math.max(R.maxD, d1); if (solid(a.pos.x, a.pos.y + 0.5, a.pos.z)) R.mid++;
    if (rec.trail) R.tr.push([rec.f, a.form[0] + (a.grounded ? 'g' : 'a'), ...r([x, y, z]), 'push', ...r([mx, mz], 3), 'k', a._bossEase?.k, 'd', r(dd), 'v', ...r([a.vel.x, a.vel.y, a.vel.z], 1), a.weaponRunner.dashT > 0 ? 'DASH ' + r([a.weaponRunner.dashDir.x, a.weaponRunner.dashDir.z]) : '', a.weaponRunner.dodgeT > 0 ? 'ROLL ' + r([a.weaponRunner.dodgeDir.x, a.weaponRunner.dodgeDir.z]) : '', a.weaponRunner.kit?.leaping ? 'LEAP' : '', 'boss', ...r([B.pos.x, B.pos.z, B.yaw])].join(' '));
  });
  // variants: what a dash / roll would do if the boss bent it as a wall does (rec.mode 'wall': its own line again once clear of the body), or with the part toward missing floor cut out of it ('edge')
  you.forEach((a, i) => { const o = rec.o[i], w = a.weaponRunner; if (!o) return; for (const [on, key] of [[w.dashT > 0, 'dashDir'], [w.dodgeT > 0, 'dodgeDir']]) { if (!on) { o[key] = null; continue; } o[key] ||= raw[i][key === 'dashDir' ? 0 : 1].clone();
    if (rec.mode === 'wall' && inC(C, a.pos.x, a.pos.z) < -0.02) w[key].copy(o[key]);
    if (rec.mode === 'edge' && a.grounded && inC(C, a.pos.x, a.pos.z) > -0.3) { const sp = Math.max(4, Math.hypot(a.vel.x, a.vel.z)), dl = Math.hypot(w[key].x, w[key].z); if (dl > 1e-3 && !S.pushOk(a, a.pos.x, a.pos.z, w[key].x / dl * sp, w[key].z / dl * sp)) { let ex = 0, ez = 0; const mm = 0.24 + 0.25 * sp; for (let k = 0; k < 8; k++) { const qx = Math.cos(k * Math.PI / 4), qz = Math.sin(k * Math.PI / 4); if (!S.pushOk(a, a.pos.x + qx * mm, a.pos.z + qz * mm) || !S.pushOk(a, a.pos.x + qx * mm / 2, a.pos.z + qz * mm / 2)) { ex += qx; ez += qz; } } const el = Math.hypot(ex, ez) || 1, n = (w[key].x * ex + w[key].z * ez) / el; if (n > 0) { w[key].x -= n * ex / el; w[key].z -= n * ez / el; } } } } });
  rec.C = C;
};
const park = (a, i) => { const p = L.spawnPads[0]; a.pos.set(p.x + 2.5 + i, p.y + 0.05, p.z); a.vel.set(0, 0, 0); };
// o: { hz, T, mode, boss: [x, z, yaw], mot, bodies: [{ at: [x, z], y?, weapon?, sub?, vel?, drive(it, f, a) }], trail }
export function run(o) {
  const hz = o.hz || 60, dt = 1 / hz; mot = { v: 0, w: 0 }; rec = null; m.time = 150; G.projectiles.clear?.(); G.subs?.clear?.();
  const place = () => { B.pos.set(o.boss[0], nav.floorAt(o.boss[0], o.boss[1]), o.boss[1]); B.yaw = o.boss[2]; };
  you.forEach((a, i) => { if (!a.alive) a.respawn(); const b = o.bodies[i]; a.superJumpState = null; a.climbing = false; a.weaponRunner.reset(); if (b?.weapon && a.weaponId !== b.weapon) a.setWeapon(b.weapon); if (b?.sub && a.sub?.kind !== b.sub) a.setSub(b.sub); a._bossEase = null; a._bossPush = null; const it = a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; park(a, i); });
  m.actors.forEach((a, i) => { if (!you.includes(a)) { if (!a.alive) a.respawn(); park(a, i + 2); } });
  place(); frame(dt); place(); you.forEach(park); frame(dt); place(); B._bodyPrev = null; B._yawP = null;
  o.bodies.forEach((b, i) => { const a = you[i]; a.pos.set(b.at[0], b.y ?? L.groundHeight(b.at[0], b.at[1], 2.5) + 0.005, b.at[1]); a.vel.set(...(b.vel || [0, 0, 0])); a.grounded = !b.y; a.hp = 100; a.ink = 100; a.invuln = 99; a.form = 'kid'; });
  mot = o.mot || { v: 0, w: 0 }; rec = { f: 0, offAfter: o.offAfter ?? Infinity, mode: o.mode || 'on', trail: o.trail, C: null, o: [{}, {}], b: o.bodies.map(() => ({ pushed: 0, longest: 0, over: 0, refused: 0, solid: 0, mid: 0, fro: 0, run: 0, maxRun: 0, maxD: 0, tr: [], lava: 0 })) };
  const HH = createHash('sha256'); const R = rec, ps = G.paint.sample; if (o.ink) G.paint.sample = () => 1;
  for (let f = 0; f < (o.T || 1.5) * hz; f++) { R.f = f; if (m.time < 100) m.time = 150; o.bodies.forEach((b, i) => { const a = you[i]; if (!a.alive || R.b[i].lava) return; const it = a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; b.drive?.(it, f / hz, a); a.invuln = 99; a.ink = 100; });
    frame(dt); HH.update([B.pos.x, B.pos.z, B.yaw].join()); o.bodies.forEach((b, i) => { const a = you[i], w = a.weaponRunner; HH.update([a.pos.x, a.pos.y, a.pos.z, a.vel.x, a.vel.y, a.vel.z, w.dashT, w.dashDir?.x, w.dashDir?.z, w.dodgeT, w.dodgeDir?.x, w.dodgeDir?.z, a._bossEase?.k].join()); }); o.bodies.forEach((b, i) => { const a = you[i], q = R.b[i]; if (!q.lava && (!a.alive || m.lava.under(a.pos) || a.pos.y < -0.2)) { q.lava = +((f + 1) / hz).toFixed(2); q.end = r([a.pos.x, a.pos.y, a.pos.z]); } }); }
  o.bodies.forEach((b, i) => { const a = you[i]; R.b[i].end ||= r([a.pos.x, a.pos.y, a.pos.z]); }); G.paint.sample = ps; rec = null; if (process.env.HASHES) console.log('RUN', ++runN, HH.digest('hex').slice(0, 20)); return R.b;
}
export const mb = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// floor cells near the boss's ground with the lava within d m
export const cells = []; { const seen = new Set(); for (const i of nav.planIds) { const [cx, cz] = nav.xz(i); for (let k = 0; k < 12; k++) for (const d of [0, 1.5, 3, 4.5]) { const x = Math.round((cx + Math.cos(k * Math.PI / 6) * d) * 2) / 2, z = Math.round((cz + Math.sin(k * Math.PI / 6) * d) * 2) / 2, key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); if (dry(x, z) === null) continue; let e = 9; for (const q of [0.5, 1, 1.5, 2, 3]) { let hit = 0; for (let j = 0; j < 8; j++) { const X = x + Math.cos(j * Math.PI / 4) * q, Z = z + Math.sin(j * Math.PI / 4) * q, g = L.groundHeight(X, Z, 2.5); if (g < 0.6 || m.lava.covers(X, Z, g, 0)) hit = 1; } if (hit) { e = q; break; } } cells.push([x, z, e]); } } }
