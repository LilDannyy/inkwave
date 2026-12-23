// one seeded Boss match, everything the review counts, by its own measure. SEED WEAPON SUB HZ ROWS
const N = (process.env.HARN || process.env.ROOT) + '/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const env = process.env, root = env.ROOT, hz = +(env.HZ || 60), dt = 1 / hz;
const { m, frame, G, L } = await match('caldera'), B = G.boss, S = m.stage;
const { on } = await import(root + '/src/core/ctx.js'), { FLOOR_BODY } = await import(root + '/src/boss/bossNav.js'), { PLAYER, BOSS_PUSH_EASE: EASE } = await import(root + '/src/config.js');
const { movePhaseAt } = await import(root + '/src/boss/bossHazards.js');
const r = (v) => +v.toFixed(2), C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]), V = G.scene.position.constructor, _p = new V();
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const squad = m.actors.filter((a) => a.team === 0 || a.bot);
for (const a of squad) { if (env.WEAPON) a.setWeapon(env.WEAPON); if (env.SUB) a.setSub(env.SUB); }
const circ = () => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw); return C0.map(([z, q]) => [B.pos.x + s * z, B.pos.z + c * z, q]); };
// depth in the union (own: sampled along 72 rays, the shortest way out)
const ray = (C, x, z, ux, uz) => { let t = 0; for (let n = 0; n < 6; n++) { let more = 0; for (const [cx, cz, R] of C) { const px = x + ux * t - cx, pz = z + uz * t - cz, q = px * px + pz * pz - R * R; if (q >= -1e-7) continue; const h = px * ux + pz * uz; t += -h + Math.sqrt(h * h - q); more = 1; } if (!more) break; } return t; };
const inC = (C, x, z) => Math.max(...C.map((c) => c[2] - Math.hypot(x - c[0], z - c[1])));
const depth = (C, x, z) => { if (inC(C, x, z) <= 0) return 0; let b = 99; for (let k = 0; k < 72; k++) b = Math.min(b, ray(C, x, z, Math.cos(k * Math.PI / 36), Math.sin(k * Math.PI / 36))); return b; };
const pen = (x, y, z, sq) => { const P = G.physics, f = (k) => P.bodyFits(_p.set(x, y, z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, k); if (f(0.001)) return 0; let lo = 0, hi = PLAYER.radius; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (f(k)) hi = k; else lo = k; } return hi; };
let t = 0, Cp = null, ms = 0, pn = 0; const st = { moved: 0, over: 0, longest: 0, refusedSpot: 0, solid: 0, mid: 0, fro: 0 }, ev = [], cur = new Map(), sp = [], ring = new Map(squad.map((a) => [a, []])), lastPush = new Map(), near = new Map(), D = new Map(), LM = new Map();
const push0 = B._pushActors;
B._pushActors = function (d) {
  const C = circ(), P = squad.map((a) => [a, a.pos.x, a.pos.y, a.pos.z, a.alive, a.form === 'squid', a.grounded]);
  const own0 = new Map(P.map(([a, x, y, z, al]) => [a, S.pushOk(a, x, z)]));
  const T0 = performance.now(); push0.call(this, d); ms += performance.now() - T0; pn++;
  for (const [a, x, y, z, al, sq, g] of P) { if (!al) continue; const mx = a.pos.x - x, mz = a.pos.z - z, l = Math.hypot(mx, mz), dd = depth(C, x, z), d1 = depth(C, a.pos.x, a.pos.z);
    a.__push = l > 1e-4 ? [r(mx), r(mz)].join() : '-';
    if (l > 1e-4) { st.moved++; st.longest = Math.max(st.longest, l); lastPush.set(a, t);
      let ap = 0; if (Cp) C.forEach((c, i) => { if (Math.hypot(x - c[0], z - c[1]) < c[2]) { const vx = c[0] - Cp[i][0], vz = c[1] - Cp[i][1]; if (Math.hypot(vx, vz) < 0.6) ap = Math.max(ap, (vx * mx + vz * mz) / l); } });
      if (l > ap + EASE * d + 0.02) { st.over++; ev.push(['over', r(t), a.name, r(l), r(ap)]); }
      if (l > 0.005 && own0.get(a) && !S.pushOk(a, a.pos.x, a.pos.z)) { st.refusedSpot++; ev.push(['REFUSEDSPOT', r(t), a.name, r(x), r(y), r(z), r(mx), r(mz)]); }
      const p0 = pen(x, y, z, sq), p1 = pen(a.pos.x, a.pos.y, a.pos.z, sq); if (p1 > p0 + 0.02) { st.solid++; ev.push(['SOLID', r(t), a.name, r(p0), r(p1), r(a.pos.x), r(a.pos.z)]); }
      if (L.pointInside(_p.set(a.pos.x, a.pos.y + 0.5, a.pos.z), 0) && !L.pointInside(_p.set(x, y + 0.5, z), 0)) { st.mid++; ev.push(['MID', r(t), a.name]); }
      const q = LM.get(a); if (q && t - q[2] < 0.03 && l > 0.1 && Math.hypot(q[0], q[1]) > 0.1 && (mx * q[0] + mz * q[1]) / l / Math.hypot(q[0], q[1]) < -0.5) { st.fro++; ev.push(['fro', r(t), a.name]); } LM.set(a, [mx, mz, t]); }
    const hi = y > B.pos.y + 4.2;
    if (dd > 0.3 && !hi) { let c = cur.get(a); if (!c) cur.set(a, (c = { who: a.name, w: a.weaponId, t: r(t), n: 0, max: 0, held: 0, at: [r(x), r(y), r(z)], mv: B.move?.id || 'walk' })); c.n++; c.max = Math.max(c.max, dd); if (l < 1e-4) c.held++; } else if (cur.has(a)) { const c = cur.get(a); cur.delete(a); sp.push(c); if (env.SPR && c.n * dt > 0.45) { console.log('SPELL', c.who, c.n, c.t); for (const l of ring.get(a).slice(-c.n - 4)) console.log('   ' + l); } }
    // near the rim (within 0.5 m of it, on its floor): how long, does it fight, does it get anywhere
    const nr = !hi && inC(C, a.pos.x, a.pos.z) > -0.5; let q = near.get(a); if (!q) near.set(a, (q = { s: 0, run: 0, max: 0, fire: 0, idle: 0, idleRun: 0, idleMax: 0 }));
    if (nr) { q.s += d; q.run += d; q.max = Math.max(q.max, q.run); const act = a.intent.fire || Math.hypot(a.vel.x, a.vel.z) > 0.7; if (a.intent.fire) q.fire += d; if (!act) { q.idle += d; q.idleRun += d; q.idleMax = Math.max(q.idleMax, q.idleRun); } else q.idleRun = 0; } else q.run = q.idleRun = 0;
  }
  Cp = C;
};
on('sub:dash', (e) => { D.set(e.actor, { t, air: e.air, from: [e.from.x, e.from.y, e.from.z].map(r), dir: [r(e.dir.x), r(e.dir.z)], d: +(t && 1) }); st.dash = (st.dash || 0) + 1; if (e.air) st.airDash = (st.airDash || 0) + 1; });
const downs = {}, dmg = {}; const mvId = () => B.move ? B.move.id : 'none'; const lava = [];
on('damage', (e) => { if (squad.includes(e.victim) && e.source === 'boss') { const k = mvId(); dmg[k] = (dmg[k] || 0) + e.amount; } });
on('splatted', (e) => { if (!squad.includes(e.victim)) return; const a = e.victim, k = e.cause === 'boss' ? 'boss/' + mvId() : e.cause; downs[k] = (downs[k] || 0) + 1;
  if (['lava', 'water', 'sea'].includes(e.cause)) { const d = D.get(a); lava.push([e.cause, a.name, a.weaponId, a === m.local, r(t)]); console.log('DEATH', JSON.stringify({ seed: +env.SEED, cause: e.cause, who: a.name, w: a.weaponId, sub: a.sub?.kind, p1: a === m.local, t: r(t), at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], sincePush: lastPush.has(a) ? r(t - lastPush.get(a)) : null, dash: d && t - d.t < 3 ? { ...d, ago: r(t - d.t) } : null })); for (const l of ring.get(a).slice(-(+env.ROWS || 45))) console.log('   ' + l); } });
// the boss's idle: no move, no set piece, not stunned, under 0.15 m in the last second
let idle = 0, idleMax = 0, idleAt = null, yawTurn = 0, y0 = B.yaw, dist = 0, bx = B.pos.x, bz = B.pos.z; const bh = [];
const hist = new Map(), open = new Map(), stuck = [];
const W0 = performance.now(); let f = 0;
for (; f < 180 * hz && m.state !== 'finish' && !B.dead; f++) {
  t += dt; frame(dt);
  dist += Math.hypot(B.pos.x - bx, B.pos.z - bz); bx = B.pos.x; bz = B.pos.z; const turned = Math.abs(B.yaw - y0); y0 = B.yaw; bh.push([bx, bz]); if (bh.length > hz) bh.shift();
  if (!B.move && !B.anim && !B.stunned && Math.hypot(bx - bh[0][0], bz - bh[0][1]) < 0.15) { idle += dt; yawTurn += turned; if (idle > idleMax) { idleMax = idle; idleAt = [r(t), r(bx), r(bz), 'yaw turned', r(yawTurn)]; } } else idle = yawTurn = 0; if (env.IDL && t > +env.IDL - 12 && t < +env.IDL + 1 && f % 15 === 0) console.log('B', r(t), r(bx), r(bz), 'yaw', r(B.yaw), 'mv', mvId(), 'plan', B.brain.plan?.id, 'cool', r(B.brain.cool), 'uw', B.brain._uw ? r(B.brain._uw.to) : '-', 'path', B.brain.path ? B.brain.pi + '/' + B.brain.path.length : '-', 'tl', !!B.brain._tl, 'stun', B.stunned, 'back', r(B.brain._wedge?.back || 0));
  for (const a of squad) { const H = ring.get(a); H.push([r(t), a.form[0] + (a.grounded ? 'g' : 'a'), r(a.pos.x), r(a.pos.y), r(a.pos.z), 'v', r(a.vel.x), r(a.vel.y), r(a.vel.z), 'it', r(a.intent.move.x), r(a.intent.move.z), a.intent.jump ? 'J' : '', a.intent.squid ? 'S' : '', 'push', a.__push || '-', 'k', a._bossEase?.k, a.bot?.mode, a.specialActive?.id || '-', a.superJumpState ? 'SJ' : '', a.weaponRunner.dashT > 0 ? 'DASH' : '', a.weaponRunner.dodgeT > 0 ? 'roll' : '', a.weaponRunner.kit?.leaping ? 'leap' : '', 'bd', r(Math.hypot(a.pos.x - bx, a.pos.z - bz)), mvId()].join(' ')); if (H.length > 160) H.shift(); }
  if (f % (hz / 4 | 0) === 0) for (const a of squad) { if (!a.bot) continue; const h = hist.get(a) || []; hist.set(a, h); h.push([t, a.pos.x, a.pos.z]); while (t - h[0][0] > 3) h.shift();
    const wants = a.alive && !a.superJumpState && !a.weaponRunner?.charging && !a.bot.holdingOnPurpose() && !a.specialActive?.pin;
    if (wants && h.length >= 11 && Math.max(...h.map((p) => Math.hypot(p[1] - a.pos.x, p[2] - a.pos.z))) < 1) { let e = open.get(a); if (!e) { open.set(a, (e = { t: r(t), who: a.name, w: a.weaponId, at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], dur: 0, push: 0 })); stuck.push(e); } e.dur += 0.25; if (lastPush.has(a) && t - lastPush.get(a) < 0.25) e.push++; } else open.delete(a); }
}
const wall = performance.now() - W0, moves = {}; for (const q of B.log.moves) moves[q[1]] = (moves[q[1]] || 0) + 1;
const nq = [...near.values()], sum = (k) => r(nq.reduce((s, q) => s + q[k], 0));
console.log('END', JSON.stringify({ seed: +env.SEED, W: env.WEAPON || '', sub: env.SUB || '', hz, t: r(t), hp: r(Math.max(0, B.hp / B.maxHp)), lava, downs, dmg: Object.fromEntries(Object.entries(dmg).map(([k, v]) => [k, Math.round(v)])), moves, dist: Math.round(dist), ...st, longest: r(st.longest), idleMax: r(idleMax), idleAt, spells: sp.length, sp05: sp.filter((c) => c.n * dt > 0.5), sp02: sp.filter((c) => c.n * dt > 0.2).length, stuck5: stuck.filter((e) => e.dur > 5), near: { s: sum('s'), fire: sum('fire'), idle: sum('idle'), longest: r(Math.max(...nq.map((q) => q.max))), idleLongest: r(Math.max(...nq.map((q) => q.idleMax))) }, msFrame: r(wall / f), msPush: +(ms / pn).toFixed(4), ev: ev.slice(0, 12) }));
process.exit(0);
