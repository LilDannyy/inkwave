// boss-flights lab: one scripted PLAYER body (no brain) beside the real boss on Highmark; every kind of lunge / flight; the same press with the push on and off
const H = process.env.HARN; const { match } = await import(H + '/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/match.mjs'); const root = process.env.ROOT, E = process.env;
export const { m, frame, G } = await match('caldera'); export const B = G.boss, S = m.stage, me = m.local, nav = B.nav, L = G.level;
const { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), { PLAYER } = await import(root + '/src/config.js'), { chargeDist } = await import(root + '/src/boss/bossHazards.js');
for (let i = 0; i < 2000 && (m.state !== 'playing' || !B.visible || B.anim); i++) frame(1 / 60);
for (const a of m.actors) if (a.bot && a !== me) a.bot.update = function () { const it = this.a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
me.bot = null;
export const r = (v, n = 2) => Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? +v.toFixed(n) : v;
export const mb = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const V = G.scene.position.constructor, C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
export const inBoss = (x, z, P = [B.pos.x, B.pos.z, B.yaw]) => Math.max(...C0.map(([q, R]) => R - Math.hypot(x - P[0] - Math.sin(P[2]) * q, z - P[1] - Math.cos(P[2]) * q)));
const solid = (x, y, z) => L.pointInside(new V(x, y, z), 0);
export const dry = (x, z, y = 1.2) => { const g = L.groundHeight(x, z, y + 1.3); return g > y - 0.3 && g < y + 0.8 && !m.lava.covers(x, z, g, 0) && !solid(x, g + 0.6, z) ? g : null; };
let mot = { v: 0, w: 0 }, ch = null, push = 'on', cur = null, noRam = false;
B.brain.update = function (dt) { const b = this.b, px = b.pos.x, pz = b.pos.z, py = b.yaw; b.bt += dt; b.visible = true; b.anim = 0; b.stunned = false; b.invuln = true; if (b.hp < b.maxHp) b.hp = b.maxHp;
  if (ch) { b.move = ch; const q = chargeDist(ch.p, b.bt - ch.t0, ch.d[0]); b.pos.x = ch.p.x + Math.sin(ch.p.yaw) * q; b.pos.z = ch.p.z + Math.cos(ch.p.yaw) * q; b.yaw = ch.p.yaw; }
  else { b.move = null; const ny = b.yaw + mot.w * dt, nx = b.pos.x + Math.sin(ny) * mot.v * dt, nz = b.pos.z + Math.cos(ny) * mot.v * dt; if (nav.poseOk(nx, nz, ny)) { b.pos.x = nx; b.pos.z = nz; b.yaw = ny; } else if (nav.turnOk(b.pos.x, b.pos.z, ny)) b.yaw = ny; }
  if (dt > 0) { b.vel.set((b.pos.x - px) / dt, 0, (b.pos.z - pz) / dt); b.turn = (b.yaw - py) / dt; } };
B.hz._damage = () => {}; const hurt = B.hz._hurtLocal; B.hz._hurtLocal = function (...x) { if (ch && !noRam) hurt.apply(this, x); };
const push0 = B._pushActors; B._pushActors = function (d) {
  if (push === 'off' || (cur && cur.t >= cur.offAt)) return; const x = me.pos.x, z = me.pos.z, vx = me.vel.x, vz = me.vel.z, ib = inBoss(x, z); push0.call(this, d);
  if (cur) { if (ib > 0) { cur.hand++; cur.deep = Math.max(cur.deep, inBoss(me.pos.x, me.pos.z)); } if (cur.trail) cur.trail.push([r(cur.t, 3), me.form[0] + (me.grounded ? 'g' : 'a'), ...r([x, me.pos.y, z]), 'push', ...r([me.pos.x - x, me.pos.z - z], 3), 'v', ...r([vx, vz], 1), '>', ...r([me.vel.x, me.vel.y, me.vel.z], 1), 'in', r(ib), 'k', me._bossEase?.k, 'B', ...r([B.pos.x, B.pos.z])].join(' ')); }
};
const clear = (it) => { it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
// o: { boss:[x,z,yaw], mot, ch (lead s) , at, y, vel, weapon, sub, special, prep: {T, f(it,t,a)}, drive(it,t,a), T, push, trail, begin(a), yaw }
export function run(o) {
  const dt = 1 / (o.hz || 60), a = me, pad = L.spawnPads[0]; m.time = 150; ch = null; mot = { v: 0, w: 0 }; push = 'off'; cur = null; noRam = !!o.noRam; G.projectiles.clear?.(); G.subs?.clear?.();
  if (a.specialActive) { G.specials.end(a, 'splat'); a.specialActive = null; } for (const w of [...(G.specials.world || [])]) if (w.kind === 'return') w.finish?.();
  if (!a.alive) a.respawn(); a.superJumpState = null; a.climbing = false; a.form = 'kid'; a.weaponRunner.reset(); if (a.weaponId !== (o.weapon || 'shooter')) a.setWeapon(o.weapon || 'shooter'); if (a.sub?.kind !== (o.sub || 'bomb')) a.setSub(o.sub || 'bomb');
  a.weaponRunner.dualRolls = 2; a.weaponRunner.rollsUsed = 0; a.weaponRunner.rollLock = 0; a.weaponRunner.subLatch = false; a.weaponRunner.airDashUsed = false; a._roofOff?.();
  const setB = () => { B.pos.set(o.boss[0], nav.floorAt(o.boss[0], o.boss[1]), o.boss[1]); B.yaw = o.boss[2]; }, keep = () => { a.hp = 100; a.ink = 100; a.invuln = 9; };
  setB(); clear(a.intent); a.pos.set(pad.x + 2, pad.y + 0.03, pad.z); a.vel.set(0, 0, 0); for (let i = 0; i < 12; i++) { keep(); frame(dt); setB(); }
  if (o.yaw !== undefined) { a.aimYaw = o.yaw; a.yaw = o.yaw; } a.aimPitch = o.pitch || 0;
  if (o.special) { a.specialId = o.special; a._startSpecial(); }
  if (o.prep) for (let t = 0; t < o.prep.T; t += dt) { keep(); clear(a.intent); a.aimYaw = o.yaw ?? a.aimYaw; a.aimPitch = o.pitch || 0; o.prep.f(a.intent, t, a); frame(dt); setB(); }
  const pr = o.check ? o.check(a) : 1; if (!pr) return null;
  if (!o.stay) { a.pos.set(o.at[0], o.y ?? L.groundHeight(o.at[0], o.at[1], 2.5) + 0.004, o.at[1]); a.vel.set(...(o.vel || [0, 0, 0])); a.grounded = o.y === undefined; a.groundN?.set(0, 1, 0); }
  a._bossEase = null; a._bossPush = null; setB(); B._bodyPrev = null; B._yawP = null; o.begin?.(a); mot = o.mot || mot; B.hz.moves.length = 0; B.hz.hits.clear();
  if (o.ch !== undefined) { const c = nav.cast(o.boss[0], o.boss[1], o.boss[2], 34); ch = { id: 'charge', t0: B.bt - 1 - o.ch, d: [1, 9, 1], p: { x: o.boss[0], y: B.pos.y, z: o.boss[1], yaw: o.boss[2], L: c.dist, wall: 0, v: 13, stun: 0 } }; B.hz.moves.push(ch); }
  push = o.push || 'on'; const q = cur = { offAt: o.offAt ?? Infinity, hand: 0, deep: 0, lava: 0, t: 0, air: 0, maxAir: 0, trail: o.trail ? [] : null, x0: a.pos.x, z0: a.pos.z, far: 0, nan: 0, stuck: 0, maxStuck: 0, went: 0 }; let ram = 0;
  const T = o.T || 1.6; for (let t = 0; t < T; t += dt) { q.t = t; keep(); clear(a.intent); if (o.yaw !== undefined) a.aimYaw = o.yaw; a.aimPitch = o.pitch || 0; o.drive?.(a.intent, t, a, q); frame(dt);
    if (B.hz.hits.size) ram = 1; const w = a.weaponRunner; if (w.dashT > 0 || w.dodgeT > 0 || w.dodge || w.kit?.leaping || w.kit?.lunge > 0) q.went = 1;
    if (!Number.isFinite(a.pos.x + a.pos.y + a.pos.z + a.vel.x + a.vel.z)) { q.nan = 1; break; } if (!a.grounded && !a.superJumpState && !a.specialActive?.body && !w.kit?.cling) { q.air += dt; q.maxAir = Math.max(q.maxAir, q.air); } else q.air = 0;
    if (inBoss(a.pos.x, a.pos.z) > 0.3 && a.pos.y < B.pos.y + 4.2) { q.stuck += dt; q.maxStuck = Math.max(q.maxStuck, q.stuck); } else q.stuck = 0;
    q.far = Math.max(q.far, Math.hypot(a.pos.x - q.x0, a.pos.z - q.z0)); if (!a.alive || m.lava.under(a.pos) || a.pos.y < -0.2) { q.lava = r(t + dt); break; } }
  q.end = r([a.pos.x, a.pos.y, a.pos.z]); q.ram = ram; cur = null; push = 'off'; ch = null; return q;
}
// lip cells (rv.mjs's way): dry floor with lava / a drop within dmax
export function lips(dmax = 1.05) { const cs = [], seen = new Set(), ds = []; for (let d = 0.35; d <= dmax + 1e-6; d += 0.35) ds.push(d);
  for (const i of nav.planIds) { const [cx, cz] = nav.xz(i); for (let ax = -5; ax <= 5; ax += 0.3) for (let az = -5; az <= 5; az += 0.3) { const x = Math.round((cx + ax) / 0.3) * 0.3 + 0.03, z = Math.round((cz + az) / 0.3) * 0.3 - 0.05, k = x.toFixed(1) + ',' + z.toFixed(1); if (seen.has(k)) continue; seen.add(k); const g = dry(x, z); if (g === null) continue; let e = 0;
    for (const q of ds) { for (let j = 0; j < 12 && !e; j++) { const X = x + Math.cos(j * Math.PI / 6) * q, Z = z + Math.sin(j * Math.PI / 6) * q, h = L.groundHeight(X, Z, g + 0.6); if (h < 0.6 || m.lava.covers(X, Z, h, 0)) e = q; } if (e) break; } if (e) cs.push([x, z, e]); } }
  const bl = new Map(); for (const c of cs) { const k = Math.floor(c[0] / 3) + ',' + Math.floor(c[1] / 3); if (!bl.has(k)) bl.set(k, []); bl.get(k).push(c); } return [...bl.values()]; }
// FIX=1: a sketch of the mend for a Mitts leap, in this page only: its own unbent line is left alone; a bent one is asked for its whole flight
if (E.FIX) { const k0 = Object.getPrototypeOf(B)._keeps, GR = PLAYER.gravity; B._keeps = function (a, SS, x, z, rx, rz) { const k = a.weaponRunner?.kit; if (!(k?.mitts && k.leaping && !a.grounded)) return k0.call(this, a, SS, x, z, rx, rz);
  const v = a.vel; if (Math.hypot(v.x - k.leapV.x, v.z - k.leapV.z) < 0.01) return true; const h = Math.hypot(v.x, v.z); if (h < 0.3) return true;
  let y = a.pos.y, vy = v.y, px = x, pz = z; for (let i = 0; i < 150; i++) { vy -= GR * (vy < 0 ? PLAYER.fallGravityMul : 1) * (Math.abs(vy) < PLAYER.apexBand ? PLAYER.apexGravityMul : 1) / 60; y += vy / 60; px += v.x / 60; pz += v.z / 60; const g = L.groundHeight(px, pz, y + 0.5); if (g > y - 0.02 && vy < 0) { for (const d of [0, 0.4, 0.8]) { const X = px + v.x / h * d, Z = pz + v.z / h * d, q = L.groundHeight(X, Z, g + 0.6); if (q < g - 0.6 || m.lava.covers(X, Z, q, 0)) return false; } return !m.lava.covers(px, pz, g, 0); } if (y < -0.3) return false; } return false; }; }
