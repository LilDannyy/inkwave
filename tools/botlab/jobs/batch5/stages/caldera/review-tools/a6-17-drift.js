// A6.17: random: an Ink Jet set off anywhere on Organ L in the rise, steered at random round the rim until it ends: does anybody miss the way home? n=, seed=
(async () => {
  const g = window.__inkwave, opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('='))), Lv = g.match.lava, me = g.match.local, { on } = await import('./src/core/ctx.js'), { inRider } = await import('./src/game/lavaCore.js');
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }; me.bot = null; still(me); const r2 = (v) => +v.toFixed(2);
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; still(a); a.invuln = 1e6; }
  let sd = +(opt.seed || 5); const rnd = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; }; const K = { n: 0, skip: 0, flew: 0, dead: 0, dropDry: 0 }, bad = [];
  for (let i = 0; i < +(opt.n || 300); i++) {
    const R = Lv.riders.filter((x) => x.r.base === 'organL' || x.r.id.startsWith('organL'))[i & 1], t0 = 32 + rnd() * 9, an = rnd() * 6.283, rr = rnd() * 2.4; __G.specials.end(me, 'swap'); me.specialActive = null; me.superJumpState = null; if (!me.alive) me.respawn(); still(me); Lv.debugT(t0 - 0.6); g._frame(1 / 60);
    me.pos.set(R.r.x + Math.sin(an) * rr, R.top + 0.03, R.r.z + Math.cos(an) * rr); me.vel.set(0, 0, 0); me.invuln = 0; me.hp = 100; while (Lv.clock.t < t0) g._frame(1 / 60);
    if (!me.alive || !me.grounded || !inRider(R.r, me.pos.x, me.pos.z, 0.2) || Math.abs(me.pos.y - R.top) > 0.15) { K.skip++; continue; }
    me.setSpecial('jetpack'); me.special = me.specialCost(); me._startSpecial(); const s = me.specialActive; let flew = false, dead = false, T = 0, tx = 0, tz = 0, next = 0, last; const un = on('splatted', (e) => { if (e.victim === me) dead = true; });
    while (T < 11 && !dead) { if (T >= next) { next = T + 0.3 + rnd() * 1.5; const q = rnd() * 6.283, d = 1 + rnd() * 3; tx = R.r.x + Math.sin(q) * d; tz = R.r.z + Math.cos(q) * d; me.intent.jump = rnd() < 0.15; } else me.intent.jump = false;
      const dx = tx - me.pos.x, dz = tz - me.pos.z, d = Math.hypot(dx, dz), k = me.specialActive && d > 0.05 ? Math.min(1, d) / d : 0; me.intent.move.set(dx * k, 0, dz * k); if (me.specialActive === s) last = [r2(me.pos.y - s.origin.y), r2(Math.hypot(me.pos.x - s.origin.x, me.pos.z - s.origin.z)), r2(R.top)]; g._frame(1 / 30); T += 1 / 30; if (me.superJumpState) flew = true; }
    un(); K.n++; if (flew) K.flew++; else if (!dead) K.dropDry++; if (dead) { K.dead++; bad.push({ t0: r2(t0), last, flew }); }
  } return [{ name: 'random round Organ L', ok: !K.dead, info: { ...K, bad: bad.slice(0, 6) } }]; })()
