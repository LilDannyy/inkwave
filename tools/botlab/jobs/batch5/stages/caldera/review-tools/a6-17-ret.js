(async () => {
  const g = window.__inkwave, out = [], opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const core = await import('./src/game/lavaCore.js'), { on } = await import('./src/core/ctx.js');
  const HZ = +(opt.hz || 30), r2 = (v) => +v.toFixed(2), P = (p) => [r2(p.x), r2(p.y), r2(p.z)];
  const Lv = g.match.lava, W = Lv.W, lvl = __G.level, me = g.match.local;
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; };
  me.bot = null; still(me);
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; still(a); }
  const mate = g.match.actors.find((a) => a !== me && a.team === me.team);
  const f = () => g._frame(1 / HZ);
  const floorAt = (p) => lvl.groundHeight(p.x, p.z, p.y + 0.35);
  let seed = +(opt.seed || 11); const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const reset = (a) => { if (!a.alive) a.respawn(); __G.specials.end(a, 'swap'); a.specialActive = null; a.superJumpState = null; a.weaponRunner?.reset?.(); still(a); a.vel.set(0, 0, 0); a.grounded = false; const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.05, p.z); a.invuln = 0; a.lastDamage = 99; };
  const run = (R, t0, sp, who, off, move) => {
    const r = R.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    __G.projectiles?.clear?.(); __G.subs?.clear?.();
    Lv.debugT(t0 - 1.5); f(); for (const a of g.match.actors) { reset(a); if (a !== me && a !== mate) a.invuln = 1e6; }
    if (!R.solid) return { skip: 'down' };
    const J = who === 'bot' ? mate : me, U = who === 'mate' ? mate : J;
    U.pos.set(r.x + off[0] * c + off[1] * s, R.top + 0.03, r.z - off[0] * s + off[1] * c);
    while (Lv.clock.t < t0) f();
    if (!U.alive || !U.grounded || !core.inRider(r, U.pos.x, U.pos.z, 0.3) || Math.abs(U.pos.y - R.top) > 0.15) return { skip: 'not on top' };
    const from = P(U.pos), o = { from, mk: [], open: 0, jumps: 0, back: 0, offTop: 0 };
    let died = null, spEnd = null; const un = on('splatted', (e) => { if (e.victim === J && !died) died = { t: r2(Lv.clock.t), at: P(J.pos), cause: e.cause, sj: !!J.superJumpState, sp: !!J.specialActive }; });
    let S0 = null; if (sp !== 'none') { U.setSpecial(sp); U.special = U.specialCost(); U._startSpecial(); S0 = U.specialActive; }
    const mk = S0?.marker, T0 = Lv.clock.t; let jumped = false, movedOff = false, flew = null, land = null, end = T0 + 15, ang = rnd() * 6.283;
    while (Lv.clock.t < end && !died) {
      const dt = Lv.clock.t - T0;
      if (who === 'mate' && !jumped && dt > (sp === 'none' ? 0 : 1 + 4 * rnd0)) { jumped = J.superJump(U); if (!jumped) { un(); return { skip: 'no jump' }; } }
      if (sp === 'zipcaster' && who !== 'mate' && !movedOff && dt > 1) { movedOff = true; const q = zipTo[(rnd() * zipTo.length) | 0]; J.pos.set(q[0], q[1], q[2]); J.vel.set(0, 0, 0); J.grounded = false; }
      if (sp === 'jetpack' && move) U.intent.move.set(dt > 0.5 && dt < 2.5 ? Math.cos(ang) : 0, 0, dt > 0.5 && dt < 2.5 ? Math.sin(ang) : 0);
      const was = mk && mk.pos.clone(); f();
      if (mk && !mk.done) {
        const p = mk.pos, d = Math.hypot(p.x - was.x, p.z - was.z), mv = Math.hypot(p.x - from[0], p.z - from[2]);
        if (d > 0.4) { o.jumps++; o.mk.push([r2(Lv.clock.t), P(p)]); if (mv < 0.5) o.back++; }
        if (o.jumps && (floorAt(p) < p.y - 0.5 || Lv.covers(p.x, p.z, floorAt(p), 0))) o.open++;
        if (!r.sink && Math.abs(p.y - R.top) > 0.1) o.offTop++;
      }
      if (J.superJumpState?.phase === 'flight') flew = P(J.superJumpState.to);
      if (flew && !J.superJumpState && !land && J.alive) { land = { t: r2(Lv.clock.t), at: P(J.pos), fl: r2(floorAt(J.pos)), top: r2(R.top), solid: R.solid, g: J.grounded }; end = Lv.clock.t + +(opt.post || 1.5); }
    }
    un(); return { ...o, died, flew, land, top: r2(R.top), solid: R.solid, endAt: P(J.pos) };
  };
  let rnd0 = 0.5;
  const zipTo = [[7.5, 1.25, 7.5], [-7.5, 1.25, -7.5]]; for (const a of [0, 1]) { const p = lvl.spawnPads[a]; zipTo.push([p.x, p.y + 0.05, p.z]); }
  const riders = Lv.riders.filter((R) => (opt.set === 'stone' ? R.r.sink : !R.r.sink) && (!opt.ids || opt.ids.split(',').includes(R.r.id)));
  if (opt.list) return [{ name: 'riders', ok: true, info: Lv.riders.map((R) => ({ id: R.r.id, sh: R.r.shape, r: R.r.r, p: R.r.parts.map((q) => [q.ox, q.oz, q.hx, q.hz, r2(q.yaw), q.y0, q.y1, q.body]), t: [R.r.top0, R.r.top1], sink: R.r.sink, at: [R.r.x, R.r.z] })) }];
  const ts = []; for (const q of (opt.t || '60-75').split(',')) { const [a, b] = q.split('-').map(Number); for (let t = a; t <= (b ?? a); t += +(opt.dt || 1)) ts.push(t + +(opt.ph || 0)); }
  const spots = (R) => { const e = R.r.parts[0], k = R.r.shape === 'hex' ? e.hz : Math.min(e.hx, e.hz); return (opt.spots || '0,0 0.7,-0.7 -1,0 0.3,1').split(' ').map((q) => q.split(',').map((v) => +v * k)); };
  const K = {}, bad = [];
  for (const sp of (opt.sp || 'jetpack').split(',')) for (const R of riders) for (const t of ts) for (const off of spots(R)) {
    rnd0 = rnd(); const v = run(R, t, sp, opt.who || 'me', off, opt.move);
    const k = (K[sp + ' ' + R.r.base] ||= { n: 0, skip: 0, noFlight: 0, dead: 0, burntNoFlight: 0, onTop: 0, topThereNotOn: 0, dry: 0, hOff: 0, popped: 0, open: 0, jumps2: 0, back: 0, mkOffTop: 0 });
    if (v.skip) { k.skip++; continue; } k.n++;
    let why = null;
    if (v.died) { if (v.flew) { k.dead++; why = 'dead'; } else { k.burntNoFlight++; if (sp === 'jetpack') why = 'dead no flight'; } } else if (!v.flew) k.noFlight++;
    if (v.land && !v.died) {
      const on = core.inRider(R.r, v.land.at[0], v.land.at[2], 0.3) && Math.abs(v.land.at[1] - v.land.top) < 0.3;
      if (on) k.onTop++; else if (v.land.solid) { k.topThereNotOn++; if (!R.r.sink) why = 'off the top'; } else k.dry++;
      if (!(v.land.at[1] - v.land.fl < 0.3) && !v.land.g) { k.hOff++; why ||= 'height'; }
      if (Math.hypot(v.land.at[0] - v.flew[0], v.land.at[2] - v.flew[2]) > 0.35 || Math.abs(v.land.at[1] - v.flew[1]) > 0.35) { k.popped++; why ||= 'popped'; }
    }
    if (v.open) { k.open++; why ||= 'marker over lava'; } if (v.jumps > 1) { k.jumps2++; why ||= 'marker jumps'; } if (v.back) { k.back++; why ||= 'back'; } if (v.offTop) { k.mkOffTop++; why ||= 'marker off top'; }
    if (why) bad.push({ why, id: R.r.id, t, sp, off: off.map(r2), ...v });
  }
  for (const k in K) out.push({ name: k, ok: !K[k].dead && !K[k].open && !K[k].back, info: K[k] });
  out.push({ name: 'bad ' + bad.length, ok: !bad.length, info: bad.slice(0, +(opt.max || 25)) }); return out;
})()
