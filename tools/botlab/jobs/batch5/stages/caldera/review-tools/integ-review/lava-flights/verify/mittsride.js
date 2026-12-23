// [b5-caldera] Highmark Foundry, fix round A6.1: a Mitts bot's leap is as dry as its own check says (kits/mitts.js botFlightOk).
// Seeded leaps from the dry floor round the lava, with the lava LOW, rising, HIGH and falling: each is set to its release and
// the game's own release check (botReleaseOk: landingOk + botFlightOk) takes or refuses it; a taken one is flown by the game
// with the brain off and the stick let go (so nothing but the leap decides) for 2.6 s. A lava death is a leap the check
// called dry and was not. Several bots fly at once, set down 4 m or more apart. The page's Math.random is not used.
//   1. the scene of the traced death (lava-bots mitts, A6.1's run 3, trial 10): from (0.21, 1.8, -2.68) at t 65.43, 14.07 m/s
//      along (-0.93, -0.36), apex 4.55 — over the lake at HIGH onto Organ A's corner; and its twin; at small shifts of the
//      start and heading (what the corner's edge turns on); here botFlightOk alone is asked and its yes is flown;
//   2. the property: n seeded leaps.
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/mitts-flight.js WATCHDOG=2400000 tools/botlab/run.sh tools/botlab/page.cjs
//   PAGE_ARGS: hz=30 (default) or 60, n=<leaps> (default 2000), seed=<s>, only=scene|prop
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'), { MITTS } = await import('./src/game/kits/mitts.js'), { on } = await import('./src/core/ctx.js'), { WEAPONS, PLAYER: P } = await import('./src/config.js');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 30), N = +(opt.n || 2000), only = opt.only || 'scene,prop';
  let s0 = +(opt.seed || 7) >>> 0; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const Lv = g.match?.lava, dbg = g.debug, nav = __G.nav, lvl = __G.level, r2 = (v) => Math.round(v * 100) / 100, V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (!Lv) { R('a stage with lava', false); return out; }
  dbg.freeze();
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me), w = Object.values(WEAPONS).find((x) => x.kind === 'mitts') || {};
  for (const a of g.match.actors) if (a.bot) a.bot.update = () => {};
  for (const b of bots) if (b.weapon?.kind !== 'mitts') b.setWeapon('mitts');
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; if ('sub' in a.intent) a.intent.sub = false; if ('special' in a.intent) a.intent.special = false; };
  const put = (a, p) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; } a.weaponRunner?.reset?.(); if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); still(a); a.pos.copy(p); a.grounded = false; a._lavaFoot = null; a.invuln = 1e6; a.ink = 100; a.form = 'kid'; };
  const dead = new Map(), left = new Map(), lands = new Map();
  on('splatted', (e) => { if (e.cause === 'lava') dead.set(e.victim, [r2(Lv.clock.t), ...e.victim.pos.toArray().map(r2)]); });
  on('mitts:leap', (e) => left.set(e.actor, [e.to.toArray().map(r2), e.kind, r2(e.charge)]));
  on('actor:land', (e) => { if (left.has(e.actor) && !lands.has(e.actor)) { const b = lvl.blocks[e.actor.ground.block]; lands.set(e.actor, [e.pos.toArray().map(r2), b ? b.tag || '#' + b.id : null]); } });
  // fly a set of leaps [{p, yaw, pitch, c}] at stage time t (one bot each); returns per leap {taken, dead, …}
  const fly = (t, L) => {
    Lv.debugT(t - 0.1); dbg.step(1000 / 60);
    for (const a of g.match.actors) { const pad = lvl.spawnPads[a.team]; put(a, V(pad.x, pad.y + 0.1, pad.z)); }
    L.forEach((l, i) => put(bots[i], l.p));
    for (let i = 0; i < 4; i++) dbg.step(1000 / 60);
    dead.clear(); left.clear(); lands.clear(); Lv._wb = null;
    const trail = L.map(() => []);
    L.forEach((l, i) => { const a = bots[i], k = a.weaponRunner.kit; l.ready = !!(a.alive && a.grounded && k && k.mitts && Math.hypot(a.pos.x - l.p.x, a.pos.z - l.p.z) < 0.3); if (!l.ready) return; a.pos.x = l.p.x; a.pos.z = l.p.z; Object.assign(k, { charging: true, charge: l.c, chargeT: l.c * w.leapChargeTime, chargeAir: 0, full: false, botWant: l.c, botYaw: l.yaw, botPitch: l.pitch, botKind: 'ground' }); if (l.force) { k.relOk = true; Object.defineProperty(k, 'relT', { get: () => __G.time, set() {}, configurable: true }); } });
    for (let i = 0; i < 2.6 * HZ; i++) { for (const a of bots) still(a); dbg.step(1000 / HZ); L.forEach((l, j) => { const a = bots[j]; if (a.alive && left.has(a)) trail[j].push([r2(Lv.clock.t), ...a.pos.toArray().map(r2), a.grounded ? 1 : 0, r2(a.vel.y)]); }); if (i === 2) { let any = false; for (const a of bots) any ||= left.has(a); if (!any) break; } }
    L.forEach((l, i) => { const k = bots[i].weaponRunner.kit; if (l.force && k) { delete k.relT; k.relT = -1; } });
    return L.map((l, i) => ({ ready: l.ready, taken: left.has(bots[i]), to: left.get(bots[i]), land: lands.get(bots[i]), dead: left.has(bots[i]) && dead.get(bots[i]) || null, trail: trail[i] }));
  };
  const sum = (rs) => ({ ready: rs.filter((r) => r.ready).length, taken: rs.filter((r) => r.taken).length, died: rs.filter((r) => r.dead).length });
  const show = (l, t, r) => ({ t, from: l.p.toArray().map(r2), yaw: r2(l.yaw), pitch: l.pitch, c: r2(l.c), planned: r.to, landed: r.land, dead: r.dead, trail: r.trail.slice(-24).filter((_, i) => i % 2 === 0) });
  // ------------------------------------------------------------------ 1. the traced death
  if (only.includes('scene')) {
    // the charge and pitch that give the trail's 14.07 m/s over the ground (the kit's own launch, asked for its speeds)
    let best = null; const tmp = V(0, 0, 0);
    for (const pitch of [0, 0.05, -0.1]) for (let c = 0; c <= 1; c += 0.005) { const s = { botWant: c, botYaw: 0, botPitch: pitch, cling: false }; const v = MITTS.leapVelocity(bots[0], s, c, tmp), e = Math.abs(Math.hypot(v.x, v.z) - 14.07); if (!best || e < best.e) best = { e, c, pitch, vh: r2(Math.hypot(v.x, v.z)), vy: r2(v.y) }; }
    const asks = [], cost = [];
    const rs = [], ls = [], yaw0 = Math.atan2(-13.12, -5.1);
    for (const tw of [0, 1]) for (let y = 0; y < 13; y++) for (let q = 0; q < 24; q++) { const dy = (y - 6) * 0.008; ls.push({ p: V((tw ? -1 : 1) * (0.21 + (q - 11.5) * 0.02), 1.8, (tw ? -1 : 1) * (-2.68 + (q - 11.5) * 0.0078)), yaw: yaw0 + dy + (tw ? Math.PI : 0), pitch: best.pitch, c: best.c }); }
    for (const l of ls) { const k = MITTS.K(bots[0].weaponRunner), o = { kind: 'none', pos: V(0, 0, 0), normal: V(0, 0, 0), hitPt: V(0, 0, 0), block: -1, t: 0, n: 0 }, was = { ...MITTS.botStats };
      Lv.debugT(65.4); dbg.step(1000 / 60); Lv._wb = null; put(bots[0], l.p); Object.assign(k, { botWant: l.c, botYaw: l.yaw, botPitch: l.pitch, botKind: 'ground', cling: false }); MITTS.predictLeap(bots[0].pos, MITTS.leapVelocity(bots[0], k, l.c, tmp), o, null); const q0 = performance.now(), ok = MITTS.botFlightOk(bots[0], k, l.c), ms = performance.now() - q0, b = lvl.blocks[o.block]; k.botWant = -1; cost.push(ms);
      asks.push([o.kind, ...o.pos.toArray().map(r2), b?.tag || o.block, ok ? 'ok' : Object.keys(was).find((x) => x.startsWith('ref') && MITTS.botStats[x] > was[x])]);
      if (ok) { l.force = true; rs.push(fly(65.4, [l])[0]); } else rs.push({ ready: true, taken: false, dead: null, trail: [] }); }
    const s = sum(rs); R('the traced leap over Organ A’s corner at HIGH and its twin, ' + ls.length + ' small shifts: no leap botFlightOk calls dry ends in the lava', s.died === 0 && s.ready > ls.length * 0.9, { launch: best, msPerAsk: { median: r2(cost.sort((a, b) => a - b)[cost.length >> 1]), p95: r2(cost[Math.floor(cost.length * 0.95)]), max: r2(cost[cost.length - 1]) }, asks: asks.filter((_, i) => i % 23 === 0), ...s, first: rs.map((r, i) => [r, ls[i]]).filter(([r]) => r.dead).slice(0, 3).map(([r, l]) => show(l, 65.4, r)) });
  }
  // ------------------------------------------------------------------ 2. the property
  if (only.includes('prop')) {
    const near = nav.nodes.filter((n) => { if (n.valid === false) return false; for (let k = 0; k < 16; k++) for (const d of [3, 6, 9]) if (Lv.W.inRegion(n.x + Math.cos(k * Math.PI / 8) * d, n.z + Math.sin(k * Math.PI / 8) * d)) return true; return false; });
    const T = [30, 36, 37.5, 39, 40.5, 42, 43.5, 45, 60, 66, 70, 71.5, 73, 74.5, 76, 78], per = {}, all = [], died = [], stood = [];
    let ready = 0, taken = 0;
    for (let i = 0; i < N;) {
      const t = T[Math.floor(rnd() * T.length)] + rnd() * 1.5, L = [];
      Lv.debugT(t); dbg.step(1000 / 60);
      for (let tr = 0; tr < 60 && L.length < Math.min(bots.length, N - i); tr++) {
        const R = Lv.riders[Math.floor(rnd() * Lv.riders.length)]; if (!R.solid) continue; const an = rnd() * 6.2832, d = Math.sqrt(rnd()) * 2.6, p = V(R.r.x + Math.sin(an) * d, R.top + 0.02, R.r.z + Math.cos(an) * d), gy = lvl.groundHeight(p.x, p.z, R.top + 0.3);
        if (!(Math.abs(gy - R.top) < 0.05) || !__G.physics.bodyFits(p, 0.38, 0.45, 1.5, false) || L.some((l) => Math.hypot(l.p.x - p.x, l.p.z - p.z) < 1.2)) continue;
        p.y = gy + 0.02; L.push({ p, yaw: rnd() * Math.PI * 2, pitch: [0, 0.05, -0.1][Math.floor(rnd() * 3)], c: rnd() });
      }
      if (!L.length) { i++; continue; }
      fly(t, L).forEach((r, j) => { if (r.ready) ready++; if (r.dead) { if (r.trail.filter((x) => x[4]).length / HZ >= 1.4) { stood.push(show(L[j], r2(t), r)); r.dead = null; } }   // (1.4 s or more on its feet first: the lava came to it, a brain walks off)
        if (r.taken) taken++; const key = Math.floor(t); if (r.taken) per[key] = (per[key] || 0) + 1; if (r.dead) died.push(show(L[j], r2(t), r)); all.push(r); });
      i += L.length;
    }
    R('property: ' + N + ' seeded leaps (seed ' + (opt.seed || 7) + ', ' + HZ + ' Hz), ' + taken + ' taken: none ends in the lava', died.length === 0 && taken > N * 0.1, { ready, taken, died: died.length, perT: per, counts: { ...MITTS.botStats }, list: died.slice(0, 14), stoodAndDrowned: stood.map((x) => [x.t, x.from, x.landed, x.dead]) });
  }
  return out;
})()
