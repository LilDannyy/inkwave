// H5: a special's return / a mate's super jump comes down on a MOVING top (A6.14, A6.17) with an ENEMY bubble over the spot (A6.15 to A6.22). args: n, seed, hz, bub=0|1, top=organ|stone|all, press=1 (after the landing it runs one way for 0.4 s)
(async () => {
  const g = window.__inkwave, out = [], opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('='))), HZ = +(opt.hz || 60), B = opt.bub !== '0';
  const Lv = g.match.lava, L = __G.level, me = g.match.local, { on } = await import('./src/core/ctx.js'), { SPECIALS } = await import('./src/config.js'), { inRider } = await import('./src/game/lavaCore.js'); const r2 = (v) => +v.toFixed(2), P = (p) => [r2(p.x), r2(p.y), r2(p.z)];
  let seed = +(opt.seed || 5); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, f = () => g._frame(1 / HZ);
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = a.intent.special = false; }; me.bot = null; still(me);
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; still(a); a.invuln = 1e6; }
  const mate = g.match.actors.find((a) => a !== me && a.team === me.team), E = g.match.actors.find((a) => a.team !== me.team); let bu = null;
  const blow = () => { for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; E.specialActive = null; E.invuln = 1e6; E.pos.set(0, 1.85, 3.5); E.vel.set(0, 0, 0); for (let i = 0; i < 6; i++) f(); E.setSpecial('blower'); E.special = E.specialCost(); E._startSpecial(); E.intent.fire = true; for (let i = 0; i < HZ * 1.4; i++) f(); E.intent.fire = false; for (let i = 0; i < 8; i++) f(); bu = __G.specials.world.find((w) => w.kind === 'bubble' && !w.held && !w.dead); if (E.specialActive) E.specialActive.done = true; };
  const K = {}, bad = []; let n = 0, tr = 0;
  while (n < +(opt.n || 200) && tr++ < 4000) {
    const R = Lv.riders[(rnd() * Lv.riders.length) | 0], stone = !!R.r.sink; if (opt.top === 'organ' && stone || opt.top === 'stone' && !stone) continue;
    const t0 = stone ? 46 + rnd() * 20 : 28 + rnd() * 50, how = ['jetpack', 'zipcaster', 'mate'][(rnd() * 3) | 0], an = rnd() * 6.2832, off = rnd() * 2.2, ba = rnd() * 6.2832, bd = rnd() * 1.2, pa = rnd() * 6.2832;
    if (B && (!bu || bu.dead)) { Lv.debugT(15); blow(); if (!bu) { out.push({ name: 'no bubble', ok: false }); return out; } }
    if (bu) { bu.pos.set(0, 60, 0); bu.vel.set(0, 0, 0); bu.life = 9; }
    Lv.debugT(t0); if (!me.alive) me.respawn(); for (const a of [me, mate]) { __G.specials.end(a, 'swap'); a.specialActive = null; a.superJumpState = null; a.vel.set(0, 0, 0); a.invuln = 0; if (!a.alive) a.respawn(); } still(me); f(); if (!R.solid) continue;
    const x = R.r.x + Math.sin(an) * off, z = R.r.z + Math.cos(an) * off; if (!inRider(R.r, x, z)) continue; if (!__G.physics.bodyFits(me.pos.clone().set(x, R.top + 0.02, z), 0.38, 0.45, 1.5, false)) continue;
    const who = how === 'mate' ? mate : me; const pad = L.spawnPads[me.team]; if (how === 'mate') me.pos.set(pad.x, pad.y + 0.05, pad.z); who.pos.set(x, R.top + 0.02, z); who.vel.set(0, 0, 0); for (let i = 0; i < 4; i++) f(); if (!who.alive || !who.grounded) continue;
    let died = null, tl = null, t = 0, flew = false; const un = on('splatted', (e) => { if (e.victim === me && !died) died = { cause: e.cause, at: P(me.pos), t: r2(Lv.clock.t) }; });
    if (how === 'mate') me.superJump(mate); else { me.setSpecial(how); me.special = me.specialCost(); me._startSpecial(); if (me.specialActive && me.specialActive.dur) me.specialActive.dur = Math.min(me.specialActive.dur, 2 + rnd() * 5); }
    let c = null, moved = 0, lp = null, maxStep = 0, py = 0, deep = 0;
    while (t < 14 && !died && !(tl !== null && t > tl + 2.5)) {
      if (how === 'zipcaster' && t > 0.8 && t < 0.8 + 1.5 / HZ) { me.pos.set(pad.x, pad.y + 0.05, pad.z); me.vel.set(0, 0, 0); }
      const s = me.superJumpState; if (s && s.phase === 'flight') { flew = true; if (B && s.t > s.dur - 0.3 && !c) { c = [s.to.x + Math.sin(ba) * bd, s.to.z + Math.cos(ba) * bd]; bu.r = SPECIALS.blower.rMax; bu.pos.set(c[0], s.to.y + 0.8, c[1]); bu.vel.set(0, 0, 0); bu.over = new Set(); } }
      if (opt.press && tl !== null) { const go = t < tl + 0.4; me.intent.move.set(go ? Math.sin(pa) : 0, 0, go ? Math.cos(pa) : 0); }
      if (c) { bu.life = 9; bu.vel.set(0, 0, 0); if (bu.dead) c = null; } const px = me.pos.x, pz = me.pos.z; f(); t += 1 / HZ;
      if (flew && !me.superJumpState && tl === null) { tl = t; lp = me.pos.clone(); } else if (tl !== null) { maxStep = Math.max(maxStep, Math.hypot(me.pos.x - px, me.pos.z - pz)); if (me.alive) moved = Math.hypot(me.pos.x - lp.x, me.pos.z - lp.z); if (stone ? false : inRider(R.r, me.pos.x, me.pos.z)) deep = Math.max(deep, Math.abs(me.pos.y - R.top)); }
    }
    un(); still(me); if (!flew || tl === null && !died) continue; n++; const k = K[(stone ? 'stone ' : 'organ ') + how] ||= { n: 0, dead: 0, maxMoved: 0, maxStep: 0, maxOffTop: 0 }; k.n++; k.maxMoved = Math.max(k.maxMoved, r2(moved)); k.maxStep = Math.max(k.maxStep, r2(maxStep)); k.maxOffTop = Math.max(k.maxOffTop, r2(deep)); if (died) { k.dead++; bad.push({ id: R.r.id, how, t0: r2(t0), start: [r2(x), r2(z)], land: lp && P(lp), bub: c && c.map(r2), died, after: tl && r2(t - tl), pa: r2(pa) }); }
  }
  for (const k in K) out.push({ name: k, ok: !K[k].dead, info: K[k] }); out.push({ name: 'bad ' + bad.length + ' of ' + n, ok: !bad.length, info: bad.slice(0, 14) }); return out;
})()
