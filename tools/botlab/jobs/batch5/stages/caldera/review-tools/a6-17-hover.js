(async () => {
  const g = window.__inkwave, out = [], Lv = g.match.lava, lvl = __G.level, me = g.match.local, r2 = (v) => +v.toFixed(2);
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }; me.bot = null; still(me);
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; still(a); a.invuln = 1e6; }
  for (const [id, t0, dx, dz] of [['organL', 34, -1, 0], ['organL', 37, -1, 0], ['organL', 69, -1, 0], ['race5', 68, 1, 0], ['race5', 71, 1, 0], ['race4', 71, 1, -0.4]]) {
    const R = Lv.riders.find((q) => q.r.id === id); Lv.debugT(t0 - 1); g._frame(1 / 60); if (!me.alive) me.respawn(); __G.specials.end(me, 'swap'); me.specialActive = null; me.superJumpState = null; still(me);
    me.pos.set(R.r.x, R.top + 0.03, R.r.z); me.vel.set(0, 0, 0); me.invuln = 1e6; while (Lv.clock.t < t0) g._frame(1 / 60);
    const y0 = me.pos.y; me.setSpecial('jetpack'); me.special = me.specialCost(); me._startSpecial(); const s = me.specialActive, rows = [];
    for (let i = 0; i < 60 * 6.8 && me.specialActive === s; i++) { me.intent.move.set(i < 45 ? dx : 0, 0, i < 45 ? dz : 0); g._frame(1 / 60); if (i % 60 === 59) { const f = lvl.groundHeight(me.pos.x, me.pos.z, me.pos.y + .5); rows.push([r2(me.pos.y), f === -Infinity ? 'lake' : r2(f), r2(me.pos.y - Lv.y)]); } }
    out.push({ name: id + ' ' + t0 + ' y0 ' + r2(y0) + ' [y, floor, over lava] each s', ok: true, info: rows });
  } return out; })()
