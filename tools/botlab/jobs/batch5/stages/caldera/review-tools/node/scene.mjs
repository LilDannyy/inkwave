// scenes: one kid (the real Actor) and the real boss with a scripted motion on a real stage, any frame rate
import { match } from './match.mjs';
const root = process.env.ROOT;
export async function scenes(map) {
  const w = await match(map); const { m, frame, G, THREE, L } = w, boss = G.boss, me = m.local, V3 = THREE.Vector3;
  const { PLAYER, BOSS_PUSH_EASE } = await import(root + '/src/config.js'), { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js');
  for (let i = 0; i < 1200 && (m.state !== 'playing' || !boss.visible || boss.anim); i++) frame(1 / 60);
  const idle = function () { const it = this.a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
  for (const a of m.actors) { a.bot.update = idle; if (a !== me) { const p = L.spawnPads[0]; a.pos.set(p.x + a.slot * 0.9, p.y + 0.05, p.z); a.vel.set(0, 0, 0); } }
  const C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
  let mot = { v: 0, w: 0 };
  boss.brain.update = function (dt) { const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.move = null; b.stunned = false; b.invuln = true; const nx = b.pos.x + Math.sin(b.yaw) * mot.v * dt, nz = b.pos.z + Math.cos(b.yaw) * mot.v * dt, ny = b.yaw + mot.w * dt; if (mot.free || b.nav.poseOk(nx, nz, ny)) { b.pos.x = nx; b.pos.z = nz; b.yaw = ny; } else { mot = { v: 0, w: 0 }; b.vel.set(0, 0, 0); b.turn = 0; return; } b.vel.set(Math.sin(b.yaw) * mot.v, 0, Math.cos(b.yaw) * mot.v); b.turn = mot.w; };
  const local = (x, z) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), dx = x - boss.pos.x, dz = z - boss.pos.z; return [dx * s + dz * c, dx * c - dz * s]; };
  const world = (a, u) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw); return [boss.pos.x + s * a + c * u, boss.pos.z + c * a - s * u]; };
  // the depth in the union of the circles, exact: the nearest point of the common outline (a circle's rim not covered, or a crossing)
  const free = (a, u, i, j) => C0.every(([z, r], k) => k === i || k === j || Math.hypot(a - z, u) >= r - 1e-9);
  const X = []; C0.forEach(([p, r], i) => C0.forEach(([q, t], j) => { if (j <= i) return; const l = q - p, e = (l * l + r * r - t * t) / (2 * l), h2 = r * r - e * e; if (h2 > 0) for (const sg of [1, -1]) if (free(p + e, sg * Math.sqrt(h2), i, j)) X.push([p + e, sg * Math.sqrt(h2)]); }));
  const depth = (x, z) => { const [a, u] = local(x, z); if (C0.every(([zc, r]) => Math.hypot(a - zc, u) >= r)) return 0; let b = Infinity; C0.forEach(([zc, r], i) => { const d = Math.hypot(a - zc, u) || 1e-9, qa = zc + ((a - zc) / d) * r, qu = (u / d) * r; if (free(qa, qu, i, i)) b = Math.min(b, Math.abs(r - d)); }); for (const q of X) b = Math.min(b, Math.hypot(q[0] - a, q[1] - u)); return b; };
  // how far the body (the collision's capsule) reaches into a solid
  const _p = new V3(), pen = (x, y, z, sq) => { const P = G.physics, lift = sq ? PLAYER.squidBodyLift : PLAYER.stepUp, h = sq ? PLAYER.squidHeight : PLAYER.height; _p.set(x, y, z); let lo = 0, hi = PLAYER.radius + 0.38; if (P.bodyFits(_p, PLAYER.radius, lift, h, sq, 0.001)) return 0; for (let i = 0; i < 12; i++) { const k = (lo + hi) / 2; if (P.bodyFits(_p, PLAYER.radius, lift, h, sq, k)) hi = k; else lo = k; } return Math.min(hi, PLAYER.radius); };
  const push0 = boss._pushActors; let Fs = [], asks = null; const S = m.stage, S0 = S?.pushOk;
  if (S) S.pushOk = function (a, x, z, vx, vz) { const v = S0.call(this, a, x, z, vx, vz); if (asks && vx !== undefined) asks.push([+(x - asks.x0).toFixed(3), +(z - asks.z0).toFixed(3), v ? 1 : 0]); return v; };
  boss._pushActors = function (dt) { const x0 = me.pos.x, z0 = me.pos.z, sq = me.form === 'squid', v0 = [me.vel.x, me.vel.z]; asks = []; asks.x0 = x0; asks.z0 = z0; const d0 = depth(x0, z0); push0.call(this, dt); Fs.push({ k: me._bossEase?.k, y0: me.pos.y, d0, d1: depth(me.pos.x, me.pos.z), m: [me.pos.x - x0, me.pos.z - z0], x0, z0, v0, v1: [me.vel.x, me.vel.z], asks: [...asks], p0: pen(x0, me.pos.y, z0, sq), p1: pen(me.pos.x, me.pos.y, me.pos.z, sq), x: me.pos.x, y: me.pos.y, z: me.pos.z, g: me.grounded ? 1 : 0, sq: sq ? 1 : 0, bx: boss.pos.x, bz: boss.pos.z }); asks = null; };
  // o: { kid: [x, z] | [x, y, z], at: [ahead, aside] of the boss (its place follows) | boss: [x, z], yaw, v, w, move: [x, z] | 'boss', squid, ink, vel, T, hz }
  const run = (o) => {
    mot = { v: 0, w: 0 }; const hz = o.hz || 60, dt = 1 / hz;
    if (!me.alive) me.respawn();
    boss.yaw = o.yaw || 0; const by = o.by ?? boss.nav.floorY; boss.pos.set(0, by, 0);
    const kx = o.kid[0], kz = o.kid.at(-1), ky = o.kid.length === 3 ? o.kid[1] : L.groundHeight(kx, kz, by + 1.6);
    if (o.at) { const [x, z] = world(o.at[0], o.at[1]); boss.pos.x = kx - x; boss.pos.z = kz - z; } else { boss.pos.x = o.boss[0]; boss.pos.z = o.boss[1]; }
    const bx = boss.pos.x, bz = boss.pos.z, pd = L.spawnPads[0]; me.pos.set(pd.x + 3, pd.y + 0.05, pd.z); me.vel.set(0, 0, 0); me.superJumpState = null; me.climbing = false; me.hp = 100;
    me.bot.update = idle; frame(dt); frame(dt); boss.pos.x = bx; boss.pos.z = bz; boss.yaw = o.yaw || 0; for (let i = 0; i < 2; i++) { me.pos.set(pd.x + 3, pd.y + 0.05, pd.z); frame(dt); }
    me.pos.set(kx, ky + (o.kid.length === 3 ? 0 : 0.01), kz); me.vel.set(...(o.vel || [0, 0, 0])); me.grounded = o.kid.length !== 3; me.hp = 100; me.invuln = 99; mot = { v: o.v || 0, w: o.w || 0, free: o.free };
    me.bot.update = function () { idle.call(this); const it = me.intent; it.squid = !!o.squid; if (o.jump) it.jump = Math.floor(G.time * 4) % 2 === 0; let mv = o.move; if (mv === 'boss') { const dx = boss.pos.x - me.pos.x, dz = boss.pos.z - me.pos.z, l = Math.hypot(dx, dz) || 1; mv = [dx / l, dz / l]; } if (mv) it.move.set(mv[0], 0, mv[1]); };
    const ps = G.paint.sample; if (o.ink) G.paint.sample = () => 1;
    const out = []; let px = me.pos.x, pz = me.pos.z;
    for (let f = 0; f < (o.T || 1.2) * hz; f++) {
      if (m.time < 100) m.time = 150; Fs = [];
      frame(dt); if (!me.alive) { out.push({ f, dead: 1 }); break; }
      for (const F of Fs) { out.push({ f, ...F, own: [F.x0 - px, F.z0 - pz] }); px = F.x; pz = F.z; }
    }
    G.paint.sample = ps; return out;
  };
  return { ...w, boss, me, run, depth, pen, world, local, C0, PLAYER, EASE: BOSS_PUSH_EASE || 8 };
}
const r = (v, n = 3) => (Array.isArray(v) ? v.map((x) => r(x, n)) : typeof v === 'number' ? +v.toFixed(n) : v);
export const show = (T, from = 0, to = 40) => { for (const t of T.slice(from, to)) console.log(t.dead ? 'DEAD' : `f${t.f} k${t.k} d ${r(t.d0)}>${r(t.d1)} own ${r(t.own)} push ${r(t.m)} v ${r(t.v0, 1)}>${r(t.v1, 1)} at ${r([t.x, t.y, t.z], 2)} pen ${r(t.p0)}>${r(t.p1)} ${t.g ? '' : 'air'} ${JSON.stringify(t.asks).slice(0, 160)}`); };
