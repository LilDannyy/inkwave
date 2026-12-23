// A6.17: Organ L in the rise (and the stones in the fall), an Ink Jet flown from its rim (rim = m from the middle) D m further out and held there until it ends: does the kid come home?
(async () => {
  const g = window.__inkwave, out = [], Lv = g.match.lava, lvl = __G.level, me = g.match.local, r2 = (v) => +v.toFixed(2), { on } = await import('./src/core/ctx.js'), { inRider } = await import('./src/game/lavaCore.js');
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }; me.bot = null; still(me);
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; still(a); a.invuln = 1e6; }
  const K = {}, bad = [];
  for (const id of ['organL', 'organL~']) for (const t0 of [34, 35, 36, 37, 38]) for (const D of [0.4, 0.7, 1, 1.4, 1.8]) for (let q = 0; q < 24; q++) {
    const R = Lv.riders.find((x) => x.r.id === id), an = q * Math.PI / 12 + 0.02; __G.specials.end(me, 'swap'); me.specialActive = null; me.superJumpState = null; if (!me.alive) me.respawn(); still(me); Lv.debugT(t0 - 1); g._frame(1 / 60);
    let rim = 1; while (inRider(R.r, R.r.x + Math.sin(an) * (rim + 0.05), R.r.z + Math.cos(an) * (rim + 0.05))) rim += 0.05; rim -= 0.05; me.pos.set(R.r.x + Math.sin(an) * rim, R.top + 0.03, R.r.z + Math.cos(an) * rim); me.vel.set(0, 0, 0); me.invuln = 0; me.lastDamage = 99; me.hp = 100; while (Lv.clock.t < t0) g._frame(1 / 60);
    const y0 = me.pos.y, tx = R.r.x + Math.sin(an) * (rim + D), tz = R.r.z + Math.cos(an) * (rim + D); if (!me.alive || !me.grounded || Math.abs(y0 - R.top) > 0.15) { (K.skip ||= { n: 0 }).n++; continue; } me.setSpecial('jetpack'); me.special = me.specialCost(); me._startSpecial(); const s = me.specialActive; let flew = false, dead = false, h = null, T = 0; const un = on('splatted', (e) => { if (e.victim === me) dead = e.cause || true; });
    while (T < 14 && !dead) { const dx = tx - me.pos.x, dz = tz - me.pos.z, d = Math.hypot(dx, dz), k = Math.min(1, d); me.intent.move.set(d > 0.05 && me.specialActive ? dx / d * k : 0, 0, d > 0.05 && me.specialActive ? dz / d * k : 0); if (me.specialActive === s) h = [r2(me.pos.y), r2(Math.hypot(me.pos.x - R.r.x, me.pos.z - R.r.z)), r2(me.pos.distanceTo(s.origin))]; g._frame(1 / 30); T += 1 / 30; if (me.superJumpState) flew = true; }
    un(); const k = K['D ' + D] ||= { n: 0, flew: 0, dead: 0, deadNoFlight: 0, top: 0 }; k.n++; if (flew) k.flew++; if (dead) { k.dead++; if (!flew) k.deadNoFlight++; } else if (Math.abs(me.pos.y - R.top) < 0.3) k.top++;
    if (dead) bad.push({ id, t0, D, q, y0: r2(y0), end: h, flew, dead });
  }
  for (const k in K) out.push({ name: k, ok: !K[k].dead, info: K[k] }); out.push({ name: 'bad ' + bad.length, ok: !bad.length, info: bad.slice(0, 12) }); return out;
})()
