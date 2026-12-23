// [b5-caldera] Highmark Foundry, fix round A6.6: the special gate (src/game/botSpecials.js bodySpecialOk, fix round A6.1): on a
// stage with a hazard floor a bot sets no special off in a Mitts leap or its crouch (one that takes the weapon stops the kit,
// and the leap comes down short, in the lake); it waits for the landing. This is the test that fails without it.
//   1. gate — a Mitts bot, its own brain on, its special ready and WANTED in every frame (its brain's wish is set just before
//      the brain's own last word, bots.js, reads the gate): n whole leaps between dry floors at LOW, each with a special
//      that takes the weapon (Howl Box) and with one that carries the body (Kraken) in turn: none set off from the crouch's
//      first frame to the touch-down, the leap flown to its end, and the same special set off within 0.5 s of it;
//   2. match — (only=match, its own run) one 180 s Turf War, every bot on the Mitts, nothing forced: specials used by them > 0,
//      and the longest a ready special was held by the gate at a time (a crouch and a leap: never over 6 s).
//      (touch-down: the floor, or a wall the leap clings to)
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/mitts-special.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
//   PAGE_ARGS: hz=60 (default) or 30, n=<leaps> (default 24), only=<gate|match> (default gate), seed=<s>
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'), { MITTS } = await import('./src/game/kits/mitts.js'), { bodySpecialOk } = await import('./src/game/botSpecials.js'), { on } = await import('./src/core/ctx.js'), { WEAPONS } = await import('./src/config.js');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), N = +(opt.n || 24), only = opt.only || 'gate', m = g.match, Lv = m.lava, dbg = g.debug, nav = __G.nav, lvl = __G.level, r2 = (v) => Math.round(v * 100) / 100;
  if (!Lv) { R('a stage with lava', false); return out; }
  dbg.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / HZ); } finally { g._skipRender = false; } };   // (one real frame of 1 / HZ s: debug.step(33 ms) would run two of 1/60)
  const bots = m.actors.filter((a) => a.bot && a !== m.local), kit = (a) => { const k = a.weaponRunner?.kit; return k && k.mitts ? k : null; };
  if (only.includes('match')) {
    const all = m.actors.filter((a) => a.bot), use = new Map(), S = { uses: 0, inLeap: 0, by: {}, readyS: 0, heldS: 0, heldMax: 0, leaps: 0 };
    for (const a of all) if (a.weapon?.kind !== 'mitts') a.setWeapon('mitts');
    const held = new Map();
    const o1 = on('special:use', (e) => { if (!all.includes(e.actor)) return; S.uses++; S.by[e.id] = (S.by[e.id] || 0) + 1; use.set(e.actor.name, (use.get(e.actor.name) || 0) + 1); const k = kit(e.actor); if (k && (k.charging || k.leaping)) S.inLeap++; });
    const o2 = on('mitts:leap', () => S.leaps++);
    let i = 0;
    for (; i < 185 * HZ && m.state === 'playing'; i++) {
      frame();
      for (const a of all) { const k = kit(a), rdy = a.alive && a.specialReady(), h = rdy && k && (k.charging || k.leaping); if (rdy) S.readyS += 1 / HZ; if (h) { S.heldS += 1 / HZ; held.set(a, (held.get(a) || 0) + 1 / HZ); S.heldMax = Math.max(S.heldMax, held.get(a)); } else held.set(a, 0); }
    }
    o1?.(); o2?.();
    for (const k of ['readyS', 'heldS', 'heldMax']) S[k] = r2(S[k]);
    R('match: a 180 s Turf War, ' + all.length + ' Mitts bots: they use their specials, none in a leap, the gate always opens again (held 6 s at most)', i > 170 * HZ && S.uses > 0 && S.inLeap === 0 && S.heldMax < 6, { simS: r2(i / HZ), ...S, perBot: Object.fromEntries(use) });
    return out;
  }
  let s0 = +(opt.seed || 5) >>> 0; const rnd0 = Math.random;
  Math.random = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const calm = (a) => { a.intent.move.set(0, 0, 0); for (const k of ['fire', 'squid', 'jump', 'sub', 'special']) a.intent[k] = false; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), w = WEAPONS.mitts, X = bots[0], b = X.bot, think = b.update, act = b.sp.act;
  const put = (a, p) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; } a.weaponRunner?.reset?.(); if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); calm(a); a.pos.copy(p); a.grounded = false; a._lavaFoot = null; a.invuln = 1e6; a.ink = 100; a.special = 0; a.form = 'kid'; };
  for (const a of m.actors) if (a.bot) a.bot.update = () => calm(a);
  X.setWeapon('mitts');
  let used = null, want = false; on('special:use', (e) => { if (e.actor === X) { const k = kit(X); used ||= { id: e.id, crouch: !!k?.charging, leap: !!k?.leaping, landed, left: left >= 0, i: step }; } });
  // (the touch-down is the kit's own event, on the floor or on a wall; the actor's 'land' is not sent for a soft one, under 3 m/s, as on a rim at the top of the arc. A 33 ms frame runs the match twice, and the landing and the special can both be in one)
  let landed = false, wall = false; on('mitts:land', (e) => { if (e.actor === X && left >= 0) landed = true; });
  let step = 0, left = -1; on('mitts:leap', (e) => { if (e.actor === X) left = step; });
  b.sp.act = function (dt, it, mv) { const r = act.call(this, dt, it, mv); if (want) it.special = true; return r; };
  const P = { kind: 'none', pos: V(0, 0, 0), normal: V(0, 0, 0), hitPt: V(0, 0, 0), block: -1, t: 0, n: 0 }, tmp = V(0, 0, 0);
  const dry = nav.nodes.filter((n) => nav.valid[n.id] !== false && nav.valid[n.id] !== 0 && !n.wet && Math.hypot(n.x, n.z) < 34 && !Lv.covers(n.x, n.z, n.y, 4));
  on('mitts:cling', (e) => { if (e.actor === X && e.on && left >= 0) landed = wall = true; });
  const L = []; let tries = 0, off = 0;
  try {
    while (L.length < N && tries++ < N * 40) {
      const n = dry[Math.floor(Math.random() * dry.length)], id = L.length % 2 ? 'kraken' : 'wail';
      Lv.debugT(12); __G.paint.clear();
      for (const a of m.actors) { const pad = lvl.spawnPads[a.team]; put(a, V(pad.x, pad.y + 0.1, pad.z)); }
      put(X, V(n.x, n.y + 0.02, n.z)); X.setSpecial(id); b.update = () => calm(X); want = false; used = null; left = -1; landed = wall = false;
      for (let i = 0; i < 4; i++) dbg.step(1000 / 60);
      const k = MITTS.K(X.weaponRunner); if (!X.grounded || !k) continue;
      const yaw = Math.random() * Math.PI * 2, c = 0.3 + Math.random() * 0.7;
      Object.assign(k, { botWant: c, botYaw: yaw, botPitch: 0, botKind: 'ground', cling: false });
      MITTS.predictLeap(X.pos, MITTS.leapVelocity(X, k, c, tmp), P, null);
      const ok = P.kind === 'ground' && Math.abs(P.pos.y - X.pos.y) < 1 && MITTS.botFlightOk(X, k, c, false); k.botWant = -1;
      if (!ok) continue;
      Object.assign(k, { charging: true, charge: 0, chargeT: 0, chargeAir: 0, full: false, botWant: c });
      X.special = X.specialCost(); b.update = think; b.path = null; b.target = null; b.mode = 'paint'; b.goalTimer = 0; want = true; step = 0;
      const q = { id, c: r2(c), refused: 0, open: 0, frames: 0, crouch: 0, land: null, used: null, d: null, plan: r2(Math.hypot(P.pos.x - X.pos.x, P.pos.z - X.pos.z)) }, p0 = X.pos.clone();
      for (; step < 6 * HZ; step++) {
        const kk = kit(X), busy = !!kk && (kk.charging || kk.leaping), was = used;
        if (q.land === null && busy) { q.frames++; if (kk.charging) q.crouch++; if (bodySpecialOk(b)) q.open++; else q.refused++; }
        frame();
        const k2 = kit(X), after = !!k2 && (k2.charging || k2.leaping);
        if (q.land === null && landed) { q.land = step + 1; q.wall = wall; q.d = r2(Math.hypot(X.pos.x - p0.x, X.pos.z - p0.z)); }
        if (used && !was) { q.used = used.crouch ? 'crouch' : used.leap || !used.landed ? 'leap' : 'after'; q.usedS = r2(q.land === null ? -1 : (step + 1 - q.land) / HZ); break; }
        if (q.land === null && busy && !after) { q.lost = left >= 0; break; }   // (called off in the crouch; or a leap that ended without a landing)
        if (q.land !== null && step + 1 - q.land > 0.6 * HZ) break;
      }
      want = false;
      if (left < 0 && (!used || (!used.crouch && !used.left))) { off++; continue; }   // (its own release check, or its brain, called the leap off: no leap to judge; nor is a special set off after that, at 30 Hz in the same frame)
      L.push(q);
    }
  } finally { Math.random = rnd0; b.sp.act = act; }
  const inLeap = L.filter((q) => q.used === 'crouch' || q.used === 'leap' || q.open > 0), after = L.filter((q) => q.used === 'after' && q.usedS >= 0 && q.usedS <= 0.5);
  R('gate: ' + N + ' leaps with a ready, wanted special (' + HZ + ' Hz): none set off from the crouch to the touch-down', L.length === N && !inLeap.length, { leaps: L.length, tries, calledOff: off, framesRefused: L.reduce((s, q) => s + q.refused, 0), framesOpen: L.reduce((s, q) => s + q.open, 0), bad: inLeap.length, inCrouch: L.filter((q) => q.used === 'crouch').length, inFlight: L.filter((q) => q.used === 'leap').length, first: inLeap.slice(0, 3) });
  R('gate: the same special is set off within 0.5 s of the touch-down', L.length === N && after.length === L.length, { ok: after.length, of: L.length, latest: Math.max(...after.map((q) => q.usedS)), onAWall: L.filter((q) => q.wall).length, late: L.filter((q) => !after.includes(q)).slice(0, 4), sample: L.slice(0, 2) });
  return out;
})()
