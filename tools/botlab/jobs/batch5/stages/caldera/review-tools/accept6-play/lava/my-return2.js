// reviewer's trial: Ink Jet / Zipline returns to a top that moves (the Organs, the Pumice stones): kid (the local player), nothing pressed
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const THREE = await import('three'), core = await import('./src/game/lavaCore.js'), { on } = await import('./src/core/ctx.js');
  const r2 = (v) => Math.round(v * 100) / 100, P = (p) => [r2(p.x), r2(p.y), r2(p.z)], V = (x, y, z) => new THREE.Vector3(x, y, z), HZ = 30;
  const Lv = g.match.lava, W = Lv.W, nav = __G.nav, M = W.navMeta, lvl = __G.level, dbg = g.debug, me = g.match.local;
  dbg.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / HZ); } finally { g._skipRender = false; } };
  if (opt.fix) {   // what a fix would do (in this page only): a take-off spot with no floor in the region is lost; a spot on an Organ is its top at touchdown
    const lost = Lv._landLost; Lv._landLost = function (p, t1) { if (lost.call(this, p, t1)) return true; const o = this.riders.some((q) => !q.r.sink && core.inRider(q.r, p.x, p.z, 0.1)); return !o && W.inRegion(p.x, p.z) && lvl.groundHeight(p.x, p.z, p.y + 0.3) < p.y - 2; };
    const sj = Lv.superJumpLanding; Lv.superJumpLanding = function (a, s) { sj.call(this, a, s); for (const q of this.riders) if (!q.r.sink && core.inRider(q.r, s.to.x, s.to.z, 0.1) && Math.abs(s.to.y - q.top) < 3) s.to.y = Math.max(s.to.y, core.riderTop(q.r, this.yAt(this.clock.t + (s.dur || 1.5)), this.sched) + 0.02); };
  }
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.1, p.z); a.invuln = 1e6; }
  const res = {}, bad = []; let n = 0, home = 0; const lands = [];
  const which = (opt.r || 'organL,organL~,organB,organA~,race1,race3~,race5,race7').split(','), T = (opt.t || '16,24,28,32,36,40,48,58,64,67,69,71,73').split(',').map(Number);
  for (const id of which) { const q = Lv.riders.find((z) => z.r.id === id), ri = Lv.riders.indexOf(q);
    for (const t0 of T) for (const sp of ['jetpack', 'zipcaster']) for (let v = 0; v < +(opt.v || 2); v++) {
      Lv.debugT(t0); frame();
      if (!q.solid) continue;
      const nodes = nav.nodes.filter((z) => M.rider[z.id] === ri && M.kind[z.id] === 2 && M.pose[z.id] === (q.r.sink ? 1 : 1)), nd = nodes[Math.floor((v + 0.5) * nodes.length / +(opt.v || 2))]; if (!nd) continue;
      if (!me.alive) me.respawn(); __G.specials?.end?.(me, 'swap'); me.specialActive = null; me.superJumpState = null; me.weaponRunner?.reset?.();
      me.pos.set(nd.x, q.top + 0.03, nd.z); me.vel.set(0, 0, 0); me.grounded = false; me.invuln = 0; me.lastDamage = 99;
      for (let i = 0; i < 3; i++) frame();
      if (!me.alive || !me.grounded) continue;
      me.setSpecial(sp); me.special = me.specialCost(); me._startSpecial();
      const s = me.specialActive, mk = s?.marker, from = P(me.pos), t1 = Lv.clock.t; let died = null, sj = false, land = null, end = null, warn = Lv.st.warn, down = null;
      const off = on('splatted', (e) => { if (e.victim === me && !died) died = { t: r2(Lv.clock.t), at: P(me.pos), cause: e.cause }; });
      for (let i = 0; i < 14 * HZ && !died; i++) { frame(); if (me.specialActive !== s && end === null) end = r2(Lv.clock.t); if (me.superJumpState) { sj = true; if (me.superJumpState.to) down = P(me.superJumpState.to); } if (end !== null && !me.superJumpState && me.grounded && !land && me.alive) { land = { t: r2(Lv.clock.t), at: P(me.pos), foot: Lv._foot(me).kind }; for (let k = 0; k < HZ && !died; k++) frame(); break; } }
      off(); n++; if (sj) lands.push([id, sp, t0, from, died ? 'DIED' : land && land.at, r2(q.top)]); const K = (res[id] ||= {}), key = t0 + ' ' + sp; K[key] = (K[key] || '') + (died ? 'X' : sj ? 'o' : '-'); if (sj) home++;
      if (died) bad.push({ id, sp, set: r2(t1), from, returnTo: down, top: r2(q.top), ended: end, flew: sj, land, died, moves: (mk?.moves || []).map((m) => [r2(t1 + m.t), m.to]) });
    } }
  R('returns to a moving top (' + (opt.fix ? 'WITH the fix tried in the page' : 'as built') + '): the kid lives 1 s after the return', bad.length === 0, { runs: n, flewHome: home, died: bad.length, map: res });
  R('the deaths', bad.length === 0, bad.slice(0, 40));
  R('landings (set-off spot, landed, the top then)', true, lands);
  return out;
})()
