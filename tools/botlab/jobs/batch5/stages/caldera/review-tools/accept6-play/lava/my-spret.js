// [b5-caldera] fix round A5.3 (LEAD-NOTES A4 §3 / A5.3): the kid's page check for "a special's return never lands anybody
// in the lava". The local player (no bot brain: its own controller, nothing pressed) sets off an Ink Jet and a Zipline
//   shelf-warn  on Bravo's Slump shelf (-19.5, 0.1, 21.6) in the rise warning (29.8 and 31.5: the Mac mini's two set-off
//               times, whose returns came down on the drowned shelf at 40.0 and 41.6): the return marker moves to dry floor
//               at once (the warning is on and the shelf is under the lava at touchdown), the kid flies there and lands dry.
//               An Ink Jet kid hovers where it took off (the case where the return must be flown even though the take-off
//               spot is within 2.5 m); a Zipline kid is moved by the test to the Horn Step above (-21.45, 2.3, 15.8) 1 s in,
//               standing in for a zip up there (a kid left on the shelf burns before the return)
//   island-low  on the island's top (the dry 1.2 m floor round the Casting Floor) at LOW, 3 s before the rise warning: the
//               control — the take-off spot stays dry, the marker never moves, the return lands where it was set off
//   cast-low    on the Casting Floor beside the island (a floor the rise covers) at LOW, 3 s before the warning, the kid
//               moved by the test onto the island 1 s in: the warning comes on mid-special; the marker moves only if the
//               floor will be under the lava at touchdown (with these durations it will not: the return lands where it was
//               set off, 5 s into the warning, on a floor the rise takes later — the lead's rule moves a return only from a
//               spot the lava covers at landing — so the gate is: not covered then nor 1.5 s on, alive, the marker where
//               it lands)
// Printed per case: where it was set off, the marker's moves (when, from, to), where and when the kid landed, the foot's
// kind there (0: dry), the distance from the take-off spot; and the kid alive.
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/lava-spret.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 30);
  const THREE = await import('three');
  const W = __G.lavaWorld, Lv = g.match?.lava, dbg = g.debug, nav = __G.nav, M = W?.navMeta, lvl = __G.level;
  R('the lava module runs', !!W && !!Lv);
  if (!W || !Lv) return out;
  dbg.freeze();
  const V = (x, y, z) => new THREE.Vector3(x, y, z), r2 = (v) => Math.round(v * 100) / 100, P = (p) => [r2(p.x), r2(p.y), r2(p.z)];
  const me = g.match.local;
  // everyone else parked on their pads, brains off, untouchable
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; }
  const park = () => { for (const a of g.match.actors) if (a !== me) { if (!a.alive) a.respawn(); const pad = lvl.spawnPads[a.team]; a.pos.set(pad.x, pad.y + 0.1, pad.z); a.vel.set(0, 0, 0); a.invuln = 1e6; } };
  // the rise warning's start (the schedule: the first rise's warning)
  Lv.debugT(5); dbg.step(16);
  const st0 = Lv.st, warnAt = st0.next ? st0.next.at - Lv.sched.T.warn : 24.7;
  const near = (x, y, z, ok, r = 6) => { let best = null, bd = r; for (const n of nav.nodes) { if (!nav.valid[n.id] || !ok(n)) continue; const d = Math.hypot(n.x - x, n.z - z) + Math.abs(n.y - y); if (d < bd) { bd = d; best = n; } } return best; };
  const isl = near(7.5, 1.2, 7.5, (n) => M.kind[n.id] === 0 && n.y > 1.0 && n.y < 1.5);
  const cast = isl && near(isl.x, 0.1, isl.z, (n) => M.kind[n.id] === 1 && n.y < 0.5, 16);
  R('the spots (the island top, the Casting Floor beside it; the rise warning starts at ' + r2(warnAt) + ')', !!isl && !!cast, { isl: isl && [isl.x, isl.y, isl.z], cast: cast && [cast.x, cast.y, cast.z, M.kind[cast.id]] });
  const shelf = V(-19.5, 0.12, 21.6), horn = V(-21.45, 2.32, 15.8);
  const cases = [];
  for (const sp of ['jetpack', 'zipcaster']) {
    for (const t0 of [29.8, 31.5]) cases.push({ name: 'shelf-warn ' + sp + ' @' + t0, sp, at: shelf, t0, moveTo: sp === 'zipcaster' ? horn : null, expectMove: true });
    if (isl) cases.push({ name: 'island-low ' + sp, sp, at: V(isl.x, isl.y + 0.02, isl.z), t0: warnAt - 3, moveTo: null, expectMove: false });
    if (cast && isl) cases.push({ name: 'cast-low ' + sp, sp, at: V(cast.x, cast.y + 0.02, cast.z), t0: warnAt - 3, moveTo: V(isl.x, isl.y + 0.02, isl.z), expectMove: null, notCovered: true });
  }
  cases.length = 0;
  { const ridTop = (id, t) => { Lv.debugT(t); dbg.step(16); const R = Lv.riders.find((q) => q.r.id === id); return R; };
    const ids = Lv.riders.map((q) => q.r.id);
    R('riders', true, ids);
    const stones = Lv.riders.filter((q) => q.r.sink).map((q) => q.r.id), organs = Lv.riders.filter((q) => !q.r.sink).map((q) => q.r.id);
    for (const sp of ['jetpack', 'zipcaster']) {
      for (const [id, t] of [[stones[0], 59], [stones[2], 63], [stones[4], 66], [stones[6], 68.5], [stones[8] || stones[1], 70], [organs[0], 28], [organs[1], 36], [organs[2], 62], [organs[organs.length - 1], 68], [organs[organs.length - 2], 33]]) cases.push({ name: 'rider ' + id + ' ' + sp + ' @' + t, sp, rider: id, t0: t, moveTo: null, expectMove: null, own: true });
      const drown = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1);
      for (let k = 0; k < 8; k++) { const n = drown[Math.floor((k + 0.5) * drown.length / 8)]; cases.push({ name: 'drowning floor ' + [n.x, n.y, n.z] + ' ' + sp + ' @' + (25 + k * 1.4), sp, at: V(n.x, n.y + 0.02, n.z), t0: 25 + k * 1.4, moveTo: null, expectMove: null, own: true }); }
    } }
  for (const C of cases) {
    Lv.debugT(C.t0); for (let i = 0; i < 2; i++) dbg.step(1000 / 60);
    park();
    if (!me.alive) me.respawn();
    __G.specials?.end?.(me, 'swap'); me.specialActive = null; me.superJumpState = null;
    __G.projectiles?.clear?.(); __G.subs?.clear?.(); __G.paint?.clear?.();   // (nothing left from the case before)
    me.weaponRunner?.reset?.();
    if (C.rider) { const q = Lv.riders.find((z) => z.r.id === C.rider); C.at = V(q.r.x, q.top + 0.03, q.r.z); C.top = r2(q.top); }
    me.pos.copy(C.at); me.vel.set(0, 0, 0); me.grounded = false; me.invuln = 0; me.lastDamage = 99; me.lastAttacker = null;
    for (let i = 0; i < 3; i++) dbg.step(1000 / HZ);
    me.setSpecial(C.sp); me.special = me.specialCost(); me._startSpecial();
    const tag = () => { const gb = me.ground?.block >= 0 ? lvl.blocks[me.ground.block] : null; return gb ? (gb.tag || '#' + gb.id) + (gb.dynamic ? '/dyn' : '') : (me.grounded ? 'actor?' : 'air'); };
    const onAt = tag();
    const s = me.specialActive, mk = s?.marker, from = P(me.pos), tStart = r2(Lv.clock.t);
    let land = null, died = null, sj = false, endT = null, warnSeen = null;
    const deathOff = (await import('./src/core/ctx.js')).on('splatted', (e) => { if (e.victim === me && !died) died = { t: r2(Lv.clock.t), at: P(me.pos), cause: e.cause }; });
    const n = Math.round(16 * HZ);
    for (let i = 0; i < n; i++) {
      dbg.step(1000 / HZ);
      if (warnSeen === null && Lv.st.warn) warnSeen = r2(Lv.clock.t);
      if (C.moveTo && i === HZ && me.specialActive === s) { me.pos.copy(C.moveTo); me.vel.set(0, 0, 0); me.grounded = false; }
      if (me.specialActive !== s && endT === null) endT = r2(Lv.clock.t);
      if (me.superJumpState) sj = true;
      if (endT !== null && !land && me.alive && !me.superJumpState && me.grounded) {
        land = { t: r2(Lv.clock.t), at: P(me.pos), foot: Lv._foot(me).kind, gy: r2(lvl.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.3)), lava: r2(Lv.y), covered: Lv.covers(me.pos.x, me.pos.z, me.pos.y, 1.5), on: tag(), near: g.match.actors.filter((o) => o !== me && o.alive && Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z) < 1.5).map((o) => o.name) };
        for (let k = 0; k < 2 * HZ; k++) dbg.step(1000 / HZ);   // (2 s on it: still alive?)
        break;
      }
      if (died) break;
    }
    deathOff();
    const moves = mk?.moves || [];
    const mkAt = mk ? P(mk.pos) : null, dFrom = land ? r2(Math.hypot(land.at[0] - from[0], land.at[2] - from[2])) : null;
    const ok = !!s && !!land && !died && me.alive && (C.own ? !land.covered : C.notCovered ? !land.covered : land.foot === 0) && dFrom <= 12 && (!mkAt || Math.hypot(mkAt[0] - land.at[0], mkAt[2] - land.at[2]) < (sj ? 1.0 : 2.5))   // (no flight home within 2.5 m of it: the game's own rule)
     
      && (C.expectMove === null || (C.expectMove ? moves.length > 0 : moves.length === 0));
    R(C.name + (C.notCovered ? ': lands where the lava is not at touchdown (nor 1.5 s on: the rule), alive' : ': lands dry') + (C.expectMove === true ? ', the marker moved' : C.expectMove === false ? ', the marker stayed' : '') + ' (where it was, where it went, when)', ok, {
      setOff: { t: tStart, at: from, on: onAt }, warningOn: warnSeen ?? (Lv.st.warn ? 'already' : null), movedByTest: C.moveTo ? P(C.moveTo) : null,
      marker: { moves: moves.map((m) => ({ t: r2(tStart + m.t), from: m.from, to: m.to })), endAt: mkAt },
      ended: endT, flewHome: sj, landed: land, dFromTakeOff: dFrom, died, alive: me.alive, redirects: Lv.stats.redirects || 0, returnMoves: Lv.stats.returnMoves || 0 });
  }
  return out;
})();
