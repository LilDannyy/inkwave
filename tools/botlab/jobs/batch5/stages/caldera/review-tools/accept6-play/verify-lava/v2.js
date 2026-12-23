// second reviewer's variation: 60 Hz, the kid RIDES the top from 6 s earlier (no late teleport), own spots, a control (no special), a teammate's super jump
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: JSON.parse(JSON.stringify(i ?? null)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const core = await import('./src/game/lavaCore.js'), { on } = await import('./src/core/ctx.js');
  const r2 = (v) => Math.round(v * 100) / 100, P = (p) => [r2(p.x), r2(p.y), r2(p.z)], HZ = +(opt.hz || 60);
  const Lv = g.match.lava, W = Lv.W, lvl = __G.level, me = g.match.local; g.debug.freeze();
  const still0 = () => { if (!me.bot && me.intent) { me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.jump = false; } };
  const frame = () => { still0(); g._skipRender = true; try { g._frame(1 / HZ); } finally { g._skipRender = false; } };
  if (opt.fix) {
    const lost = Lv._landLost; Lv._landLost = function (p, t1) { if (lost.call(this, p, t1)) return true; const o = this.riders.some((q) => !q.r.sink && core.inRider(q.r, p.x, p.z, 0.1)); return !o && W.inRegion(p.x, p.z) && lvl.groundHeight(p.x, p.z, p.y + 0.3) < p.y - 2; };
    const sj = Lv.superJumpLanding; Lv.superJumpLanding = function (a, s) { sj.call(this, a, s); for (const q of this.riders) if (!q.r.sink && core.inRider(q.r, s.to.x, s.to.z, 0.1) && Math.abs(s.to.y - q.top) < 3) s.to.y = Math.max(s.to.y, core.riderTop(q.r, this.yAt(this.clock.t + (s.dur || 1.5)), this.sched) + 0.02); };
  }
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.1, p.z); a.invuln = 1e6; }
  me.bot = null; const still = () => { me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.jump = false; }; still();
  const mate = g.match.actors.find((a) => a !== me && a.team === me.team && a.bot);
  const reset = (a) => { if (!a.alive) a.respawn(); __G.specials?.end?.(a, 'swap'); a.specialActive = null; a.superJumpState = null; a.weaponRunner?.reset?.(); };
  const put = (a, q, x, z) => { reset(a); a.pos.set(x, q.top + 0.03, z); a.vel.set(0, 0, 0); a.grounded = false; a.invuln = 0; };
  const run = (q, sp, t0, off, who) => {
    const x = q.r.x + off[0], z = q.r.z + off[1];
    Lv.debugT(t0 - 4); frame(); if (!q.solid) return { skip: 'not solid' };
    put(who, q, x, z); if (who !== me) { reset(me); const p = lvl.spawnPads[me.team]; me.pos.set(p.x, p.y + 0.05, p.z); me.vel.set(0, 0, 0); }
    while (Lv.clock.t < t0) frame();
    if (!who.alive || !who.grounded || !core.inRider(q.r, who.pos.x, who.pos.z, 0)) return { skip: 'fell/' + who.alive + P(who.pos) };
    const from = P(who.pos), T0 = Lv.clock.t; let died = null, flew = null, jumped = false, mark = null, land = null, clockEnd = T0 + 14;
    const offE = on('splatted', (e) => { if (e.victim === me && !died) died = { t: r2(Lv.clock.t), at: P(me.pos), cause: e.cause }; });
    let s = null; if (sp !== 'none') { who.setSpecial(sp); who.special = who.specialCost(); who._startSpecial(); s = who.specialActive; }
    while (Lv.clock.t < clockEnd && !died) {
      if (who !== me && !jumped && Lv.clock.t > T0 + 4) { jumped = me.superJump(who); if (!jumped) { clockEnd = 0; } }
      frame();
      if (s && me.superJumpState?.to && me.superJumpState.phase === 'flight') { if (!flew) mark = s.marker ? P(s.home || s.origin) : null; flew = P(me.superJumpState.to); }
      if (flew && !me.superJumpState && me.alive && me.grounded && !land) { land = P(me.pos); clockEnd = Lv.clock.t + 1.5; }
    }
    offE();
    return { from, flew, mark, land, died, top: r2(q.top), end: P(me.pos), moves: (s?.homeLog || []).map((m) => [r2(T0 + m.t), m.to]) };
  };
  const spots = [[0, 0], [0.55, 0.2], [-0.4, -0.5]];
  const sets = JSON.parse(opt.sets ? decodeURIComponent(opt.sets) : 'null') || [
    ['stone', ['race1', 'race5~', 'race7~', 'race3'], [66, 68, 70, 72], ['jetpack', 'zipcaster', 'none'], 'me'],
    ['organL', ['organL', 'organL~'], [24, 33, 35, 37, 39, 45], ['jetpack', 'zipcaster', 'none'], 'me'],
    ['mate-stone', ['race1', 'race5~'], [70, 72], ['jetpack'], 'mate'],
    ['mate-organL', ['organL', 'organL~'], [33, 36, 39], ['jetpack'], 'mate']];
  for (const [name, ids, ts, sps, w] of sets) {
    const tab = {}, rows = [];
    for (const id of ids) { const q = Lv.riders.find((k) => k.r.id === id); if (!q) { rows.push('no rider ' + id); continue; }
      for (const t of ts) for (const sp of sps) for (const o of spots) {
        const r = run(q, sp, t, o, w === 'me' ? me : mate), K = tab[sp + ' ' + t] ||= { n: 0, skip: 0, flew: 0, dead: 0, onTop: 0, off: 0 };
        if (r.skip) { K.skip++; rows.push([id, t, sp, r.skip]); continue; }
        K.n++; if (r.flew) K.flew++; if (r.died) K.dead++; else if (Math.abs(r.end[1] - r.top) < 0.3 && core.inRider(q.r, r.end[0], r.end[2], 0.3)) K.onTop++; else K.off++;
        rows.push([id, t, sp, r]);
      } }
    R(name + (opt.fix ? ' FIX' : ''), Object.values(tab).every((k) => !k.dead), { tab }); R(name + ' rows', true, rows);
  }
  return out;
})()
