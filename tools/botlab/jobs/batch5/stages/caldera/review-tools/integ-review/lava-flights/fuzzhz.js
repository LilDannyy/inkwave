// A6.14: random returns: any place round the lake (nodes, rider tops, in the air over the lake), any time, an Ink Jet or a Zipline (moved to the pad after 1 s), or a teammate's jump; deaths within 1.4 s of a landing
(async () => {
  const g = window.__inkwave, out = [], opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const Lv = g.match.lava, W = Lv.W, lvl = __G.level, me = g.match.local, nav = __G.nav, M = W.navMeta, { on } = await import('./src/core/ctx.js'); const r2 = (v) => +v.toFixed(2), P = (p) => [r2(p.x), r2(p.y), r2(p.z)];
  me.bot = null; const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }; still(me);
  for (const a of g.match.actors) if (a !== me) { a.bot.update = () => {}; still(a); a.invuln = 1e6; }
  const mate = g.match.actors.find((a) => a !== me && a.team === me.team); let seed = +(opt.seed || 7); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const nodes = nav.nodes.filter((n) => nav.valid[n.id] && W.proxAt(n.x, n.z, 0.8) > 0.0), K = { n: 0, flew: 0, landed: 0, dead: 0, noFloor: 0, byKind: {} }, bad = [];
  const HZ = +(opt.hz || 30), f = () => g._frame(1 / +(opt.hz || 30));
  for (let i = 0; i < +(opt.n || 500); i++) {
    const t0 = 12 + rnd() * 150, how = ['node', 'rider', 'air'][i % 3], sp = ['jetpack', 'zipcaster', 'mate', 'matejet'][Math.floor(rnd() * 4)], who = sp.startsWith('mate') ? mate : me; Lv.debugT(t0); f();
    let x, y, z; const n = nodes[Math.floor(rnd() * nodes.length)], R = Lv.riders[Math.floor(rnd() * Lv.riders.length)];
    if (how === 'node') { x = n.x; y = n.y + 0.03; z = n.z; if (Lv.covers(x, z, y, 0.5)) continue; }
    else { x = R.r.x + (rnd() - 0.5) * (how === 'air' ? 6 : 1.6); z = R.r.z + (rnd() - 0.5) * (how === 'air' ? 6 : 1.6); y = (R.solid ? R.top : Lv.y + 0.4) + 0.03 + (how === 'air' ? 0.4 + rnd() * 0.8 : 0); if (how === 'rider' && !R.solid) continue; if (lvl.pointInside({ x, y: y + 0.5, z }, 0.3)) continue; }
    for (const a of [me, mate]) { if (!a.alive) a.respawn(); __G.specials.end(a, 'swap'); a.specialActive = null; a.superJumpState = null; a.vel.set(0, 0, 0); a.grounded = false; const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.05, p.z); a.invuln = 0; }
    who.pos.set(x, y, z); if (how !== 'air') for (let k = 0; k < 2; k++) f(); if (!who.alive) continue;
    let died = null, land = null, flew = null, s = null; const un = on('splatted', (e) => { if (e.victim === me && !died) died = { t: r2(Lv.clock.t), at: P(me.pos) }; });
    if (sp !== 'mate') { who.setSpecial(sp === 'matejet' ? 'jetpack' : sp); who.special = who.specialCost(); who._startSpecial(); s = who.specialActive; }
    if (sp === 'mate') me.superJump(mate);
    const from = P(who.pos);
    for (let k = 0, end = 13 * HZ; k < end && !died; k++) {
      if (k === HZ && sp === 'zipcaster') { const p = lvl.spawnPads[me.team]; me.pos.set(p.x, p.y + 0.05, p.z); me.vel.set(0, 0, 0); }
      if (k === Math.round(HZ * 3.4) && sp === 'matejet') me.superJump(mate);
      f(); if (me.superJumpState?.phase === 'flight') flew = P(me.superJumpState.to); if (flew && !land && !me.superJumpState && me.alive) { land = { t: r2(Lv.clock.t), at: P(me.pos), floor: r2(lvl.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.35)) }; end = k + Math.round(1.4 * HZ); }
      if (k > 4.4 * HZ && !flew && sp.startsWith('mate')) break;
    }
    un(); if (!flew) continue; K.n++; const key = how + ' ' + sp, B = (K.byKind[key] ||= [0, 0]); B[0]++; if (died) { K.dead++; B[1]++; }
    if (land && !(land.floor > land.at[1] - 0.6)) K.noFloor++;
    if (died || (land && !(land.floor > land.at[1] - 0.6))) bad.push({ i, how, sp, t0: r2(t0), from, flew, land, died });
  }
  out.push({ name: 'random returns', ok: !K.dead, info: K }, { name: 'bad', ok: !bad.length, info: bad.slice(0, 25) }); return out;
})()
