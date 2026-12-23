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
// Fix round A6.14 (ruling 20): the tops that MOVE. The local player's brain is OFF (page.cjs boots with ?autopilot, so P1 has one:
// until this round the kid of the cases above walked about), it stands on the top from 4 s before the set-off, nothing pressed;
// a Zipline kid is moved by the test to the island 1 s in (the stand-in for a zip away):
//   stones      race1, race4~, race7: set off at 66, 69, 71, 73 (the fall is 70 to 80), both specials
//   organ       Organ L and its twin at 24, 30, 34, 37, 40, 45 (the rise is 35 to 45), five spots on the top, both specials
//   rim         the fall and the rise on Organs A, B, L: the middle, the very rim (its middle outside the top), set off in a hop,
//               also over Organ L's stub; and a hop over a stone in the rise
//   mate        a teammate's super jump to a kid in an Ink Jet on a stone (72) and on Organ L (33, 36, 39), and to one who
//               only stands there
//   bot         a bot's own return from Organ L and from a stone
// Each: alive 1.2 s after the landing, within 0.5 m of a floor that is there; on an Organ, on its top (within 0.3 m); an
// Organ's marker is on its top in every frame (0.1 m); a marker that moved off its take-off spot is over a floor in every
// frame, moves once and never comes back. PAGE_ARGS 'only=base,stones,organ,rim,bot,mate' (default all), 'hz=60'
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
  const only = opt.only ? opt.only.split(',') : null, part = (k) => !only || only.includes(k);
  const V = (x, y, z) => new THREE.Vector3(x, y, z), r2 = (v) => Math.round(v * 100) / 100, P = (p) => [r2(p.x), r2(p.y), r2(p.z)];
  const me = g.match.local;
  me.bot = null; me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.jump = me.intent.sub = false;   // (A6.14: ?autopilot gives P1 a brain)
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
    if (isl) cases.push({ name: 'island-low ' + sp, sp, at: V(isl.x, isl.y + 0.02, isl.z), t0: warnAt - 3, moveTo: sp === 'zipcaster' ? horn : null, expectMove: false });   // (A6.14: a Zipline kid with no brain stayed on the spot and never flew home; it did before only because its brain walked it off)
    if (cast && isl) cases.push({ name: 'cast-low ' + sp, sp, at: V(cast.x, cast.y + 0.02, cast.z), t0: warnAt - 3, moveTo: V(isl.x, isl.y + 0.02, isl.z), expectMove: null, notCovered: true });
  }
  for (const C of part('base') ? cases : []) {
    Lv.debugT(C.t0); for (let i = 0; i < 2; i++) dbg.step(1000 / 60);
    park();
    if (!me.alive) me.respawn();
    __G.specials?.end?.(me, 'swap'); me.specialActive = null; me.superJumpState = null;
    __G.projectiles?.clear?.(); __G.subs?.clear?.(); __G.paint?.clear?.();   // (nothing left from the case before)
    me.weaponRunner?.reset?.();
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
    const ok = !!s && !!land && !died && me.alive && (C.notCovered ? !land.covered : land.foot === 0) && dFrom <= 12 && (!mkAt || Math.hypot(mkAt[0] - land.at[0], mkAt[2] - land.at[2]) < (sj ? 1.0 : 2.5))   // (no flight home within 2.5 m of it: the game's own rule)
     
      && (C.expectMove === null || (C.expectMove ? moves.length > 0 : moves.length === 0));
    R(C.name + (C.notCovered ? ': lands where the lava is not at touchdown (nor 1.5 s on: the rule), alive' : ': lands dry') + (C.expectMove === true ? ', the marker moved' : C.expectMove === false ? ', the marker stayed' : '') + ' (where it was, where it went, when)', ok, {
      setOff: { t: tStart, at: from, on: onAt }, warningOn: warnSeen ?? (Lv.st.warn ? 'already' : null), movedByTest: C.moveTo ? P(C.moveTo) : null,
      marker: { moves: moves.map((m) => ({ t: r2(tStart + m.t), from: m.from, to: m.to })), endAt: mkAt },
      ended: endT, flewHome: sj, landed: land, dFromTakeOff: dFrom, died, alive: me.alive, redirects: Lv.stats.redirects || 0, returnMoves: Lv.stats.returnMoves || 0 });
  }

  // ---------------------------------------------------------------- fix round A6.14: the tops that move
  const core = await import('./src/game/lavaCore.js'), { on } = await import('./src/core/ctx.js');
  const frame = () => { g._skipRender = true; try { g._frame(1 / HZ); } finally { g._skipRender = false; } };
  const mate = g.match.actors.find((a) => a !== me && a.team === me.team && a.bot);
  const away = isl ? V(isl.x, isl.y + 0.03, isl.z) : horn;
  const fresh = (a) => { if (!a.alive) a.respawn(); __G.specials?.end?.(a, 'swap'); a.specialActive = null; a.superJumpState = null; a.weaponRunner?.reset?.(); a.vel.set(0, 0, 0); a.grounded = false; a.lastDamage = 99; };
  const floorAt = (p) => lvl.groundHeight(p.x, p.z, p.y + 0.35);
  // one trial. o: { id, t0, sp ('none': just stands there), at: [dx, dz] in the rider's own frame, hop (m), who: 'me' | 'mate' | 'bot' }
  const trial = (o) => {
    const me = o.who === 'bot' ? mate : g.match.local;   // (who: 'bot': a bot's own return, its brain stilled like everybody's)
    const Q = Lv.riders.find((k) => k.r.id === o.id), r = Q.r, c = Math.cos(r.yaw), s = Math.sin(r.yaw), x = r.x + o.at[0] * c + o.at[1] * s, z = r.z - o.at[0] * s + o.at[1] * c;
    const who = o.who === 'mate' ? mate : me, isOrgan = !r.sink;
    __G.projectiles?.clear?.(); __G.subs?.clear?.();
    Lv.debugT(o.t0 - (o.hop ? 0.1 : 4)); frame(); park(); fresh(me); if (who !== me) fresh(who);
    if (!Q.solid) return { bad: 'the top is not up' };
    const pad = lvl.spawnPads[me.team]; me.pos.set(pad.x, pad.y + 0.05, pad.z); me.invuln = 0;
    who.pos.set(x, Q.top + 0.03 + (o.hop || 0), z); who.invuln = 0;
    while (Lv.clock.t < o.t0) { frame(); if (o.hop) { who.pos.set(x, Q.top + 0.03 + o.hop, z); who.vel.set(0, 0, 0); } }
    if (!who.alive || (!o.hop && !who.grounded)) return { bad: 'not standing at the set-off', at: P(who.pos) };
    const from = V(who.pos.x, who.pos.y, who.pos.z), T0 = Lv.clock.t; let died = null, flew = null, land = null, wrong = null, sp = null, jumped = false, off = 0;
    const un = on('splatted', (e) => { if (e.victim === me && !died) died = { t: r2(Lv.clock.t), at: P(me.pos), cause: e.cause }; });
    if (o.sp !== 'none') { who.setSpecial(o.sp); who.special = who.specialCost(); who._startSpecial(); sp = who.specialActive; }
    const mk = sp?.marker; let hopped = 0;
    for (let i = 0, end = 15 * HZ; i < end && !died; i++) {
      if (who !== me && !jumped && Lv.clock.t > T0 + (sp ? 4 : 0)) { jumped = me.superJump(who); if (!jumped) { wrong = 'no jump'; break; } }
      if (who === me && o.sp === 'zipcaster' && i === HZ && me.specialActive === sp) { me.pos.copy(away); me.vel.set(0, 0, 0); me.grounded = false; }
      const was = mk ? mk.pos.clone() : null;
      frame();
      if (mk && !mk.done && !wrong) {
        const p = mk.pos, moved = Math.hypot(p.x - from.x, p.z - from.z) > 0.8;
        if (Math.hypot(p.x - was.x, p.z - was.z) > 0.5) hopped++;
        if (isOrgan && (moved || Math.abs(p.y - Q.top) > 0.1)) wrong = { marker: P(p), top: r2(Q.top), t: r2(Lv.clock.t) };
        if (off && !moved) wrong = { back: P(p), t: r2(Lv.clock.t) };
        if (moved) { off = 1; if (floorAt(p) < p.y - 0.5) wrong = { noFloor: P(p), t: r2(Lv.clock.t) }; }
      }
      if (me.superJumpState?.phase === 'flight') flew = P(me.superJumpState.to);
      if (flew && !me.superJumpState && !land && me.alive) { land = { t: r2(Lv.clock.t), at: P(me.pos), floor: r2(floorAt(me.pos)), top: r2(Q.top), g: me.grounded }; end = i + Math.round(1.2 * HZ); }
    }
    un();
    // (on the very rim a body stands with its middle over nothing: grounded there counts)
    const onTop = land && core.inRider(r, land.at[0], land.at[2], 0.3) && Math.abs(land.at[1] - land.top) < 0.3;
    const ok = !!flew && !!land && !died && me.alive && (land.floor > land.at[1] - 0.5 || land.g) && (!isOrgan || (onTop && core.inRider(r, me.pos.x, me.pos.z, 0.3) && Math.abs(me.pos.y - Q.top) < 0.3)) && !wrong && hopped <= 1;
    return { ok, dead: !!died, onTop: !!onTop, row: { id: o.id, t: o.t0, sp: o.sp, at: o.at, hop: o.hop, from: P(from), flew, land, died, end: P(me.pos), wrong, hopped } };
  };
  const set = (name, list) => {
    const bad = [], K = { trials: list.length, dead: 0, onTop: 0, elsewhere: 0 };
    for (const o of list) { const v = trial(o); if (v.dead) K.dead++; else if (v.onTop) K.onTop++; else K.elsewhere++; if (!v.ok) bad.push(v.row || { ...o, ...v }); }
    R(name, !bad.length, { ...K, failed: bad.length, rows: bad.slice(0, 12) });
  };
  const mk = (ids, ts, sps, ats, more = {}) => ids.flatMap((id) => ts.flatMap((t0) => sps.flatMap((sp) => ats.map((at) => ({ id, t0, sp, at, ...more })))));
  const five = [[0, 0], [1.2, 0.5], [-1.2, 0.5], [0.1, 1.3], [1.25, -0.6]], L2 = ['organL', 'organL~'], ST = ['race1', 'race4~', 'race7'];
  if (part('stones')) for (const sp of ['jetpack', 'zipcaster']) set('stones: ' + sp + ' set off on a Pumice stone at 66, 69, 71, 73: lands on a floor, alive; the marker moves once at most, never over the lava', mk(ST, [66, 69, 71, 73], [sp], [[0, 0], [0.4, -0.6]]));
  if (part('organ')) for (const sp of ['jetpack', 'zipcaster']) set('organ: ' + sp + ' set off on Organ L at 24 to 45: lands on its top; the marker rides with it', mk(L2, [24, 30, 34, 37, 40, 45], [sp], five));
  if (part('rim')) {
    set('rim: an Ink Jet and a Zipline on Organs A, B and L in the rise and the fall', mk(['organA', 'organB~', 'organL'], [34, 38, 41, 66, 69, 72], ['jetpack', 'zipcaster'], [[0, 0]]));
    set('rim: an Ink Jet from the very rim of A and B (the middle of the body just outside the top)', mk(['organA', 'organB~'], [38, 69], ['jetpack'], [[1.42, 0], [-1.42, 0], [1.2, -0.62]]));
    set('rim: an Ink Jet set off 1 m up in a hop over A, B, L and over L\'s stub', [...mk(['organA', 'organB~'], [24, 37, 69], ['jetpack'], [[0, 0.3]], { hop: 1 }), ...mk(L2, [24, 37, 69], ['jetpack'], [[0, 0.5], [0, -1.2]], { hop: 1.2 })]);
    set('rim: an Ink Jet from a stone in the rise (it comes up 1 m under the marker), standing and in a hop', [...mk(ST, [42, 43.5], ['jetpack'], [[0, 0]], { hop: 0.05 }), ...mk(ST, [42, 43.5, 66], ['jetpack'], [[0, 0]], { hop: 1 }), ...mk(['race3', 'race3~'], [44, 64], ['jetpack'], [[0.5, 0], [0.85, 0]], { hop: 1.1 })]);   // (race 3: over its boulder)
  }
  if (part('bot')) set('bot: a bot\'s own Ink Jet and Zipline set off on Organ L in the rise and the fall and on a stone', [...mk(L2, [30, 36, 40, 69, 72], ['jetpack', 'zipcaster'], [[0, 0], [1.2, 0.5]], { who: 'bot' }), ...mk(ST, [66, 71], ['jetpack', 'zipcaster'], [[0, 0]], { who: 'bot' })]);
  if (part('mate')) {
    const w = { who: 'mate' }, three = [[0, 0], [1.2, 0.5], [-1.2, 0.5]];
    set('mate: a super jump to a teammate in an Ink Jet set off on a stone at 72', mk(ST, [72], ['jetpack'], [[0, 0], [0.4, -0.6]], w));
    set('mate: a super jump to a teammate in an Ink Jet set off on Organ L at 33, 36, 39', mk(L2, [33, 36, 39], ['jetpack'], three, w));
    set('mate: a super jump to a teammate standing on a stone at 66, 70, 72, 74', mk(ST, [66, 70, 72, 74], ['none'], [[0, 0], [0.4, -0.6]], w));
    set('mate: a super jump to a teammate standing on Organ L at 33, 36, 39, 42 and in the fall', mk(L2, [33, 36, 39, 42, 69, 72, 75], ['none'], three, w));
    set('mate: a super jump to a teammate standing on Organs A and B in the rise and the fall', mk(['organA', 'organB~'], [36, 39, 72, 75], ['none'], [[0, 0], [0.8, 0]], w));
  }
  return out;
})();
