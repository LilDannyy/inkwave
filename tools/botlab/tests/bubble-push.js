// [b5-caldera] fix round A6.1: the Bubble Blower's bubble pushes an enemy out of itself no faster than a walk plus its drift,
// and never onto a spot the stage refuses (specials.js Bubble.update; before, the enemy was set on the bubble's surface in
// one frame, up to 2.5 m, whatever lay there). On Highmark Foundry at LOW, a real bubble (blown by a bot's Bubble Blower),
// set over a second bot of the other team:
//   flat — on the open Pour Floor, the bubble's centre 0.3 m off it: out of the bubble within 0.6 s (the wall still works),
//          never more than (runSpeed + drift) / 60 + 0.02 m in a frame
//   edge — on dry floor at the island's lake edge, the centre 0.3 m inland of it (the push points at the lava): never moved
//          more than that in a frame, never onto lava (alive after 1.5 s, its feet on dry floor)
//   wall — a kid, a squid and a dashing kid steered into the bubble: none gets through it
//   dash — a Dash Pellet dash started inside the bubble, out of it and deeper into it (kits/dash.js pushOut had the same
//          one-frame set): no frame over the dash's own move + the bubble's push + one substep
//   At 773c02f4 9 of 13 pass (flat, edge and both dash bounds fail at 1.94 m in a frame); at ae30dc49 11 (the dashes)
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/bubble-push.js WATCHDOG=1800000 tools/botlab/run.sh tools/botlab/page.cjs
// fix round A6.6 (the lead's ruling: a bubble is a WALL to every enemy move, on every stage, and it never throws anybody;
// src/game/bubbleHold.js). On ANY stage (MAP=halyard too), each at 60 and at 30 frames a second (PAGE_ARGS hz=60 or 30: one
// only; only=movers,own,dash,climb,land,edges: those parts):
//   movers — every move that writes a body's velocity or position or is faster than a run, from outside at a full (2.1 m) and
//            a 0.9 m bubble that stands, drifts at 0.5 or at 1.4 m/s against it: never deeper past the rim than one substep
//            (0.2 m; read between the frames too), so never out of the far side, and no frame longer than the move's own
//            longest without a bubble + (run + drift) dt + 0.02 m. The control (no bubble) must reach past the bubble's middle
//   dash   — from outside head on, off centre and along the surface, and into two overlapping bubbles: never in; from inside
//            (0.8 m off the middle, 0.2 / 0.5 / 1.0 rad off it): out by any side, no farther than its own dash
//   climb  — a squid climbing its own ink into a bubble at the wall;  land — a super jump and a respawn into a bubble: eased out
//   own    — the bubble's own team: through it as if it were not there
//   edges  — (caldera) a bubble let go over a body at the Pour Floor's 0.6 m step: out sideways, never down it; a dash along
//            that edge 0.15 m inside a rim: its middle never past the floor; the same along the island's own edge
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const { PLAYER, SPECIALS } = await import('./src/config.js');
  const THREE = await import('three');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const ONLY = opt.only ? opt.only.split(',') : null, want = (k) => !ONLY || ONLY.includes(k), HZS = (opt.hz || '60,30').split(',').map(Number);
  const r2 = (v) => Math.round(v * 1000) / 1000, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, S = g.match.stage;
  dbg.freeze();
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  for (const b of bots) { b.bot.update = () => { b.intent.move.set(0, 0, 0); }; b.intent.fire = false; const pad = lvl.spawnPads[b.team]; b.pos.set(pad.x, pad.y + 0.1, pad.z); b.invuln = 1e6; }
  me.bot && (me.bot.update = () => { me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.sub = me.intent.jump = me.intent.special = false; }); me.invuln = 1e6;
  if (Lv) me.pos.set(0, 30, 0);
  const E = bots.find((b) => b.team === 0), V = bots.find((b) => b.team === 1);
  if (Lv) Lv.debugT(12); dbg.step(1000 / 60);

  // ================================================================================================ fix round A6.6
  await (async () => {
    const { MITTS } = await import('./src/game/kits/mitts.js');
    const V3 = THREE.Vector3, RAD = PLAYER.radius, me0 = E;
    // the real Bubble class, off one a Bubble Blower blew
    for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true;
    me0.specialActive = null; me0.respawn(); me0.invuln = 1e6; dbg.step(100);
    me0.specialId = 'blower'; me0.special = me0.specialCost(); me0._startSpecial();
    me0.intent.fire = true; dbg.step(300);
    const first = __G.specials.world.find((w) => w.kind === 'bubble');
    me0.intent.fire = false; dbg.step(100); if (me0.specialActive) me0.specialActive.done = true; dbg.step(1000);
    R('A6.6: a real bubble to build the others from', !!first); if (!first) return;
    const Bub = first.constructor, clear = () => { for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; };
    const mk = (x, y, z, r, by = me0) => { const w = new Bub(__G.specials, by); Object.defineProperty(w, 'r', { get: () => r, set() {} });   /* (enemy fire and a dash's blast shrink it: not here) */ w.life = 60; w.pos.set(x, y, z); w.release(new V3(1, 0, 0)); w.vel.set(0, 0, 0); __G.specials.world.push(w); return w; };
    clear();
    const w0 = V.weaponId, sub0 = V.subId;
    // an open flat spot: a corridor along D, `half` m to each side, the bubble's middle at its middle
    const spot = (() => {
      const fits = (x, y, z) => { const gy = lvl.groundHeight(x, z, y + 0.5); if (!(Math.abs(gy - y) < 0.04) || (S && S.wet(x, z, gy, 1))) return false; return __G.physics.bodyFits(new V3(x, y + 0.05, z), RAD, PLAYER.stepUp, PLAYER.height, false) && lvl.groundHeight(x, z, y + 6) - y < 0.05; };
      for (const [L0, L1, H] of [[6, 6, 3.5], [5, 5, 3], [4.2, 4.2, 2.6], [4, 3.2, 2.2], [3.8, 2.5, 1.6]]) for (const n of [...__G.nav.nodes].sort((p, q) => Math.hypot(p.x, p.z) - Math.hypot(q.x, q.z))) {
        const gy = lvl.groundHeight(n.x, n.z, n.y + 0.5); if (!fits(n.x, gy, n.z)) continue;
        if (lvl.spawnPads.some((p) => Math.hypot(p.x - n.x, p.z - n.z) < 14)) continue;
        for (let k = 0; k < 8; k++) {
          const an = k * Math.PI / 4, dx = Math.sin(an), dz = Math.cos(an); let ok = true;
          for (let l = -L0; l <= L1 && ok; l += 0.6) for (let h = -H; h <= H && ok; h += 0.7) ok = fits(n.x + dx * l - dz * h, gy, n.z + dz * l + dx * h);
          if (ok) return { x: n.x, y: gy, z: n.z, dx, dz, room: [L0, L1, H] };
        }
      }
      return null;
    })();
    R('A6.6: an open flat spot', !!spot, spot && Object.fromEntries(Object.entries(spot).map(([k, v]) => [k, Array.isArray(v) ? v : r2(v)]))); if (!spot) return;
    const { x: cx, y: gy, z: cz, dx: DX, dz: DZ } = spot, it = V.intent;
    // how deep past the rim (the bubble's sphere, the body's radius all round, met by the body between its waist and its feet: over its top only clear of it): > 0 inside
    const depth = (w, p) => { const f = p.y - w.pos.y; return w.r - Math.hypot(Math.max(0, Math.hypot(p.x - w.pos.x, p.z - w.pos.z) - RAD), f > 0 ? f : Math.min(0, f + 0.8)); };
    const stop = () => { it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
    let script = null; V.bot.update = () => { if (script) script(); };
    const put = (x, y, z) => {
      script = null; stop(); g.match.time = 170; if (V.bot) V.bot._zipDry = () => true; if (V.specialActive) { try { __G.specials.end(V, 'time'); } catch { /* */ } V.specialActive = null; } V.carry = null; V.superJumpState = null;
      if (!V.alive) V.respawn();
      V.weaponRunner.reset(); if (V.weaponRunner.dashT) V.weaponRunner.dashT = 0;
      V.pos.set(x, y, z); V.vel.set(0, 0, 0); V.netTp = (V.netTp || 0) + 1; V.ink = 100; V.hp = PLAYER.hp; V.invuln = 1e6; V.grounded = false; V.climbing = false; V.form = 'kid'; V.jumpBuffer = V.fireBuffer = 0; V.kidT = 9;
      V.yaw = V.aimYaw = Math.atan2(DX, DZ); V.aimPitch = 0; V.status.shield = 0; V.airTime = 0; V.hardLand = 0;
      if (V.bot) { V.bot.aimYaw = V.aimYaw; V.bot.aimPitch = 0; }
    };
    let DT = 1 / 60;
    const tick = () => { g._skipRender = true; try { g._frame(DT); } finally { g._skipRender = false; } };
    const start = (id) => { V.specialId = id; V.special = V.specialCost(); V._startSpecial(); return V.specialActive; };
    const go = () => it.move.set(DX, 0, DZ);
    // every mover: { secs, gap (m off the rim), up (the body's start over the floor), by (the bubble's middle over the floor;
    // default 0.85 r, afloat on the deck), at (its start along D, off the bubble's middle), init, act(i, t) before each frame }
    const J = (i, n, e = 0) => { it.jump = i >= n && i < n + 2 || (e > 0 && i >= e && i < e + 2); };
    const f60 = (n) => Math.round(n * 60 * DT > 0 ? n / (60 * DT) : n);
    const MOVES = {
      'kid, running': { act() { go(); } },
      'squid on dry floor': { act() { go(); it.squid = true; } },
      'squid in its own ink': { ink: true, act() { go(); it.squid = true; } },
      'kid, hopping': { act(i, t) { go(); it.jump = Math.floor(t / 0.35) % 2 === 1; } },
      'swim jump': { ink: true, act(i, t) { go(); it.squid = true; it.jump = t > 0.1 && t < 0.2; } },
      'Twinfire, one roll': { roll: 1, w: 'twins', act(i) { go(); it.fire = true; J(i, f60(4)); } },
      'Twinfire, two chained rolls': { roll: 2, w: 'twins', act(i) { go(); it.fire = true; J(i, f60(4), f60(12)); } },
      'Dualies roll (off the roster)': { w: 'dualies', act(i) { go(); it.fire = true; J(i, f60(12)); } },
      'Dash Pellet, ground': { sub: 'dash', act(i) { go(); it.sub = i === 2; } },
      'Dash Pellet, air': { sub: 'dash', act(i) { go(); J(i, 1); it.sub = i === f60(8); } },
      'Mitts leap': { w: 'mitts', secs: 1.0, act(i) { if (i !== 2) return; const k = V.weaponRunner.kit, v = MITTS.leapVelocity(V, k, 1, new V3()); V.vel.copy(v); V.grounded = false; V.coyote = 0; k.leaping = true; k.leapT = 0; k.slid = false; k.leapV.set(v.x, 0, v.z); k.leapH = Math.hypot(v.x, v.z); k.trailP.copy(V.pos); } },
      'Mitts leap, low charge': { w: 'mitts', secs: 1.0, act(i) { if (i !== 2) return; const k = V.weaponRunner.kit, v = MITTS.leapVelocity(V, k, 0.15, new V3()); V.vel.copy(v); V.grounded = false; V.coyote = 0; k.leaping = true; k.leapT = 0; k.slid = false; k.leapV.set(v.x, 0, v.z); k.leapH = Math.hypot(v.x, v.z); k.trailP.copy(V.pos); } },
      'Cutlass charged cut and lunge': { w: 'blade', secs: 2.6, act(i, t) { it.fire = t > 0.05 && t < 1.6; go(); } },
      'Kraken, hops and dives': { secs: 1.6, init() { start('kraken'); }, act(i, t) { go(); it.fire = Math.floor(t / 0.15) % 2 === 1; } },
      'Crab Rig, rolling': { init() { start('crab'); }, act() { go(); it.squid = true; } },
      'Mega Stamp, charging': { init() { start('stamp'); }, act() { go(); it.fire = true; } },
      'Ink Jet': { by: 4.6, up: 3.7, secs: 1.8, init() { start('jetpack'); V.vel.set(0, 0, 0); }, act() { go(); } },
      'Zipline': { secs: 0.8, init() { start('zipcaster'); }, act(i) { if (V.aimPoint) V.aimPoint.set(cx + DX * 3.4, gy - 0.3, cz + DZ * 3.4); it.sub = i === 2; } },
      'Tidal slam, from the rim': { secs: 1.6, still: true, init() { start('slam'); }, act() { go(); } },
      'Tidal slam, falling on it': { still: true, at: -0.6, up: 6, secs: 0.8, init() { start('slam'); V.specialActive.phase = 'hang'; V.specialActive.t = 9; }, act() { go(); } },
      'a kid falling on it': { still: true, at: -0.6, up: 6, act() { go(); } },
      'Cheer Orb, held up': { secs: 1.2, still: true, init() { start('booyah'); }, act() {} },
      'a knock (Bubble Guard, Kraken: 10 m/s)': { act(i) { if (i === 2) __G.specials._knock(V, { pos: new V3(V.pos.x - DX, V.pos.y, V.pos.z - DZ) }, 10); } },
      'the boss\'s knock (9 m/s, 7 up)': { act(i) { if (i === 2) { V.vel.x += DX * 9; V.vel.z += DZ * 9; V.vel.y = 7; V.grounded = false; } } },
      'a carrier, kicked by its Carp Shot': { init() { V.carry = { since: 0, sp: 0, gun: null, kick: new V3(), j: {} }; }, act(i) { go(); if (i === 2 && V.carry) V.carry.kick.set(DX * 6, 0, DZ * 6); } },
      'carried by a floor (2 m/s: the tower\'s write)': { secs: 1.6, act() { V.pos.x += DX * 2 * DT; V.pos.z += DZ * 2 * DT; } },
      'pushed by another body (5.5 m/s, written after its own frame: the soft push, a boss\'s side)': { secs: 1.6, act() {}, post() { V.pos.x += DX * 5.5 * DT; V.pos.z += DZ * 5.5 * DT; } },
    };
    const only1 = opt.move ? decodeURIComponent(opt.move) : null;
    const drive = (M, r, drift, bubble, off = 0) => {
      const by = M.by ?? 0.85 * r, reach0 = Math.abs(0.8 + (M.up || 0) - by) < r ? Math.sqrt(r * r - (0.8 + (M.up || 0) - by) ** 2) + RAD : RAD;
      const s0 = M.at !== undefined ? M.at : -(reach0 + (M.gap ?? 0.12));
      if (M.w && V.weaponId !== M.w) V.setWeapon(M.w); if (M.sub && V.subId !== M.sub) V.setSub(M.sub);
      clear(); put(cx + DX * s0 - DZ * off, gy + (M.up || 0) + 0.02, cz + DZ * s0 + DX * off); tick();
      if (M.ink) for (let l = -4; l <= 4; l += 0.7) for (let h = -1; h <= 1; h += 1) __G.paint.splat(new V3(cx + DX * l - DZ * h, gy + 0.1, cz + DZ * l + DX * h), 1.1, V.team, { seed: 0.5 });
      if (!M.up) { for (let i = 0; i < 6; i++) tick(); }
      V.pos.set(cx + DX * s0 - DZ * off, gy + (M.up || 0) + 0.002, cz + DZ * s0 + DX * off); V.vel.set(0, 0, 0); if (M.up) V.grounded = false;
      const w = bubble ? mk(cx, gy + by, cz, r, bubble === 'own' ? V : me0) : null;
      if (M.init) M.init();
      let rolls = 0; const wr = V.weaponRunner; let dz = 0;
      let deep = -9, at = null, worst = 0, far = -9, sEnd = 0; const n = Math.round((M.secs || 1.1) / DT), q = new V3(), c = new V3(), pp = V.pos.clone(), pc = w ? w.pos.clone() : new V3();
      for (let i = 0; i < n; i++) {
        stop(); pp.copy(V.pos); if (w) { pc.copy(w.pos); w.vel.set(-DX * drift, 0, -DZ * drift); w.life = 60; w.charge = 0; }
        script = null; M.act(i, i * DT);
        tick(); if (M.post) M.post(i);
        if (wr.dodgeT > dz + 0.05) rolls++; dz = wr.dodgeT;
        if (!V.alive) return { dead: true, i };
        worst = Math.max(worst, Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z));
        if (w) for (let k = 1; k <= 8; k++) { q.lerpVectors(pp, V.pos, k / 8); c.lerpVectors(pc, w.pos, k / 8); const d = depth({ pos: c, r }, q); if (d > deep) { deep = d; at = [i, r2(q.x - c.x), r2(q.y - gy), r2(q.z - c.z)]; } }
        sEnd = (V.pos.x - (w ? w.pos.x : cx)) * DX + (V.pos.z - (w ? w.pos.z : cz)) * DZ; far = Math.max(far, sEnd);
      }
      stop(); if (w) w.dead = true; V.carry = null;
      return { deep: r2(deep), at, worst: r2(worst), far: r2(far), end: r2(sEnd), rolls };
    };
    if (want('movers')) for (const hz of HZS) {
      DT = 1 / hz;
      for (const [name, M] of Object.entries(MOVES)) {
        if (only1 && !name.includes(only1)) continue;
        try {
          const rows = []; let bad = 0, ctl = '';
          for (const r of [2.1, 0.9]) {
            const C = drive(M, r, 0, false); ctl += ` r ${r}: to ${C.far}`;
            if (C.dead || (!M.still && C.far < 0) || (M.roll && C.rolls !== M.roll)) { bad++; rows.push({ r, control: C }); }
            for (const drift of [0, 0.5, 1.4]) {
              const q = drive(M, r, drift, true), cap = C.worst + (PLAYER.runSpeed + drift) * DT + 0.02;
              const ok = !q.dead && q.deep <= 0.2 && q.worst <= cap; if (!ok) bad++;
              rows.push({ r, drift, ok, deep: q.deep, worst: q.worst, cap: r2(cap), end: q.end, ...(ok ? {} : { at: q.at, rolls: q.rolls }) });
            }
          }
          R(`mover ${hz} Hz: ${name}: never over 0.2 m past the rim of a full or a 0.9 m bubble, standing or drifting at it`, !bad, { control: ctl, rows: rows.map((q) => (q.control ? q : [q.r, q.drift, q.ok ? 'ok' : 'BAD', 'deep ' + q.deep, 'frame ' + q.worst + '/' + q.cap, 'end ' + q.end, ...(q.at ? [q.at, q.rolls] : [])])) });
        } catch (e) { R(`mover ${hz} Hz: ${name}: threw`, false, String(e.stack || e).slice(0, 400)); }
      }
    }
    V.carry = null;
    // ---- the bubble's own team goes through it as if it were not there
    if (want('own')) for (const hz of HZS) {
      DT = 1 / hz; const rows = [];
      for (const name of ['kid, running', 'squid in its own ink', 'kid, hopping', 'Twinfire, two chained rolls', 'Dash Pellet, ground', 'Kraken, hops and dives', 'Zipline', 'a kid falling on it']) {
        const M = MOVES[name], C = drive(M, 2.1, 0, false), q = drive(M, 2.1, 0, 'own');
        rows.push([name, C.end, q.end, C.worst, q.worst, !C.dead && !q.dead && Math.abs(C.end - q.end) <= 0.02 && Math.abs(C.worst - q.worst) <= 0.02]);
      }
      R(`own ${hz} Hz: the bubble's own team passes through a full bubble exactly as with none there (end and longest frame within 0.02 m)`, rows.every((q) => q[5]), rows);
    }
    // ---- the dash, from outside and from inside
    if (want('dash')) for (const hz of HZS) {
      DT = 1 / hz; if (V.subId !== 'dash') V.setSub('dash');
      const run1 = (bubs, x, z, ang, secs = 1) => {   // (bubs: [along, across, r]; x, z: along, across; ang off D)
        clear(); put(cx + DX * x - DZ * z, gy + 0.02, cz + DZ * x + DX * z); for (let i = 0; i < 6; i++) tick();
        V.pos.set(cx + DX * x - DZ * z, gy + 0.002, cz + DZ * x + DX * z); V.vel.set(0, 0, 0);
        const ws = bubs.map(([l, h, r]) => mk(cx + DX * l - DZ * h, gy + 0.85 * r, cz + DZ * l + DX * h, r));
        const c = Math.cos(ang), s = Math.sin(ang), ux = DX * c - DZ * s, uz = DZ * c + DX * s, p0 = V.pos.clone(), pp = p0.clone(), q = new V3();
        let deep = -9, worst = 0, len = 0, out1 = null, dashing = true;
        for (let i = 0; i < Math.round(secs / DT); i++) {
          stop(); if (i === 0) { it.move.set(ux, 0, uz); it.sub = true; } pp.copy(V.pos); tick();
          if (i > 0 || V.weaponRunner.dashT > 0) dashing = dashing && V.weaponRunner.dashT > 0;
          const m = Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z); worst = Math.max(worst, m); if (dashing) len = Math.hypot(V.pos.x - p0.x, V.pos.z - p0.z);
          for (const w of ws) for (let k = 1; k <= 8; k++) deep = Math.max(deep, depth(w, q.lerpVectors(pp, V.pos, k / 8)));
          if (out1 === null && ws.every((w) => depth(w, V.pos) <= 0.01)) out1 = r2((i + 1) * DT);
        }
        for (const w of ws) w.dead = true;
        return { deep: r2(deep), worst: r2(worst), dash: r2(len), out: out1, end: [r2((V.pos.x - cx) * DX + (V.pos.z - cz) * DZ), r2(-(V.pos.x - cx) * DZ + (V.pos.z - cz) * DX)] };
      };
      const B = [[0, 0, 2.1]], RR = Math.sqrt(2.1 * 2.1 - (0.8 - 1.785) ** 2) + RAD, free = run1([], -RR, 0, 0), rows = [];
      for (const r of [2.1, 0.9]) {
        const q0 = Math.sqrt(r * r - (0.8 - 0.85 * r) ** 2) + RAD;
        rows.push(['head on', r, run1([[0, 0, r]], -q0 - 0.1, 0, 0)]);
        for (const o of [0.2, 0.6, 0.9]) rows.push([`${o} across`, r, run1([[0, 0, r]], -Math.sqrt(Math.max(0, q0 * q0 - (o * q0) ** 2)) - 0.1, o * q0, 0)]);
        rows.push(['along the surface', r, run1([[0, 0, r]], 0, q0 + 0.005, 0)]);
        rows.push(['along it, 0.15 rad in', r, run1([[0, 0, r]], 0, q0 + 0.005, -0.15)]);
      }
      const y2 = 1.2, rx = Math.sqrt(RR * RR - y2 * y2);
      rows.push(['between two overlapping', 2.1, run1([[0, y2, 2.1], [0, -y2, 2.1]], -rx - 0.1, 0, 0)]);
      rows.push(['between two overlapping, aside', 2.1, run1([[0, y2, 2.1], [0, -y2, 2.1]], -rx - 0.4, 0.3, 0.2)]);
      const bad = rows.filter((q) => !(q[2].deep <= 0.2) || q[2].worst > free.worst + PLAYER.runSpeed * DT + 0.02);
      R(`dash ${hz} Hz: from outside (head on, off centre, along the surface, two bubbles overlapping) it never goes into a bubble`, free.dash > 4 && !bad.length, { free, bad, rows: bad.length ? undefined : rows.map((q) => [q[0], q[1], q[2].deep, q[2].end]) });
      const ins = [];
      for (const a of [0, 0.2, 0.5, 1.0, Math.PI]) ins.push([a, run1(B, -0.8, 0, a)]);
      const badI = ins.filter(([, q]) => q.out === null || q.out > 0.6 || q.dash > free.dash + 0.02 || q.worst > free.worst + PLAYER.runSpeed * DT + 0.02);
      R(`dash ${hz} Hz: from inside a bubble let go over it (0.8 m off its middle, 0 / 0.2 / 0.5 / 1.0 rad off it and straight away): out by any side, no farther than its own dash`, !badI.length, { free: free.dash, ins });
    }
    // ---- a super jump and a respawn into a bubble: eased out, no throw
    if (want('land')) for (const hz of HZS) {
      DT = 1 / hz;
      for (const what of ['super jump', 'respawn']) {
        clear(); put(cx - DX * 3.4, gy + 0.02, cz - DZ * 3.4); for (let i = 0; i < 6; i++) tick();
        const w = mk(cx, gy + 1.785, cz, 2.1); let landed = false, worst = 0, outAt = null, t = 0; const pp = V.pos.clone(), to = new V3(cx - DX * 0.4, gy, cz - DZ * 0.4);
        if (what === 'super jump') V.superJump(to, { instant: true });
        for (let i = 0; i < 4 / DT && t < 1; i++) {
          stop(); w.vel.set(0, 0, 0); w.life = 60; pp.copy(V.pos);
          if (what === 'respawn' && i === 1) { V.pos.copy(to); V.netTp++; pp.copy(V.pos); landed = true; }
          const fl = !!V.superJumpState; tick();
          if (landed) { t += DT; worst = Math.max(worst, Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z)); if (outAt === null && depth(w, V.pos) <= 0.02) outAt = r2(t); }
          else if (fl && !V.superJumpState) landed = true;
        }
        w.dead = true;
        R(`land ${hz} Hz: a ${what} into a bubble: eased out within 0.6 s, never over (run + drift) dt + 0.02 m in a frame`, landed && outAt !== null && outAt <= 0.6 && worst <= PLAYER.runSpeed * DT + 0.02, { landed, outAt, worst: r2(worst), cap: r2(PLAYER.runSpeed * DT + 0.02) });
      }
    }
    // a real respawn (it drops 4.5 m onto its own pad) with a bubble standing on the spot
    if (want('land')) for (const hz of HZS) {
      DT = 1 / hz; clear(); put(cx, gy + 0.02, cz); V.respawn(); const px = V.pos.x, py = V.pos.y - 4.5, pz = V.pos.z;
      const w = mk(px + 0.3, py + 1.785, pz, 2.1); V.alive = false; V.respawnTimer = 0.05; let t = 0, worst = 0, outAt = null, deep = -9, back = false; const pp = V.pos.clone();
      for (let i = 0; i < 4 / DT && t < 2.5; i++) { stop(); w.vel.set(0, 0, 0); w.life = 60; pp.copy(V.pos); const was = V.alive; tick(); if (!was) { back = V.alive; continue; } t += DT; worst = Math.max(worst, Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z)); deep = Math.max(deep, depth(w, V.pos)); if (outAt === null && V.grounded && depth(w, V.pos) <= 0.02) outAt = r2(t); }
      w.dead = true; V.invuln = 1e6;
      R(`land ${hz} Hz: a real respawn over a bubble on its pad: held up on it (never over 0.2 m in), on the floor outside it within 2 s, never over (run + drift) dt + 0.02 m in a frame`, back && V.alive && deep <= 0.2 && outAt !== null && outAt <= 2 && worst <= PLAYER.runSpeed * DT + 0.02, { back, outAt, worst: r2(worst), cap: r2(PLAYER.runSpeed * DT + 0.02), deep: r2(deep) });
    }
    // ---- a squid climbing its own ink into a bubble at the wall
    if (want('climb')) {
      const H = new (await import('./src/game/physics.js')).Hit(); let W = null;
      const ray = (x, y, z, ax, az, d) => { __G.physics.raycast(new V3(x, y, z), new V3(ax, 0, az), d, H); return H.hit && Math.abs(H.normal.y) < 0.1 && H.face >= 0 && lvl.blocks[H.block]?.paint !== false ? { d: H.dist, n: H.normal.clone(), x: H.point.x, z: H.point.z } : null; };
      for (const n of __G.nav.nodes) { if (W) break; if (S && S.wet(n.x, n.z, n.y, 60)) continue;
        for (let k = 0; k < 16 && !W; k++) { const an = k * Math.PI / 8, ax = Math.sin(an), az = Math.cos(an), h0 = ray(n.x, n.y + 0.4, n.z, ax, az, 3); if (!h0) continue;
          const nx = h0.n.x, nz = h0.n.z, bx = h0.x + nx * 0.5, bz = h0.z + nz * 0.5; let ok = Math.abs(lvl.groundHeight(bx, bz, n.y + 0.5) - n.y) < 0.05;
          for (const y of [0.3, 1, 2, 3, 3.8]) for (const o of [-0.8, 0, 0.8]) { const q = ray(bx - nz * o, n.y + y, bz + nx * o, -nx, -nz, 0.8); if (!q || Math.abs(q.d - 0.5) > 0.03) ok = false; }
          if (ok) W = { x: bx, y: n.y, z: bz, nx, nz }; } }
      R('climb: a wall 3.8 m high to climb', !!W, W && [r2(W.x), r2(W.y), r2(W.z)]);
      if (W) for (const hz of HZS) {
        DT = 1 / hz; const rows = [];
        for (const r of [0, 2.1, 0.9]) {
          clear(); put(W.x, W.y + 0.02, W.z); tick();
          for (let y = 0; y <= 3.8; y += 0.4) __G.paint.splat(new V3(W.x - W.nx * 0.45, W.y + y, W.z - W.nz * 0.45), 0.9, V.team, { seed: 0.5 });
          for (let i = 0; i < 6; i++) tick();
          const by = 2.2 + r, w = r ? mk(W.x + W.nx * 0.1, W.y + by, W.z + W.nz * 0.1, r) : null; let deep = -9, top = 0, climbed = false, worst = 0; const pp = V.pos.clone();
          for (let i = 0; i < 1.2 / DT; i++) { stop(); it.move.set(-W.nx, 0, -W.nz); it.squid = true; if (w) { w.vel.set(0, 0, 0); w.life = 60; w.pos.set(W.x + W.nx * 0.1, W.y + by, W.z + W.nz * 0.1); } pp.copy(V.pos); tick(); climbed = climbed || V.climbing; top = Math.max(top, V.pos.y - W.y); worst = Math.max(worst, V.pos.distanceTo(pp)); if (w) deep = Math.max(deep, depth(w, V.pos)); }
          if (w) w.dead = true; rows.push({ r, climbed, top: r2(top), deep: r2(deep), worst: r2(worst) });
        }
        R(`climb ${hz} Hz: a squid climbing its own ink stops at a bubble's rim (never over 0.2 m past it)`, rows[0].climbed && rows[0].top > 2.6 && rows.slice(1).every((q) => q.climbed && q.deep <= 0.2), rows);
      }
    }
    // ---- caldera: the way out along an edge, and the dash along one
    if (want('edges') && Lv) for (const hz of HZS) {
      DT = 1 / hz; const y0 = lvl.groundHeight(0, -4.8, 3), okAt = (x, z) => { const k = V.pos.clone(); V.pos.set(0, y0, -4.8); V.grounded = true; const v = S.pushOk(V, x, z); V.pos.copy(k); return v; };
      let ez = null; for (let z = -4.8; z > -6; z -= 0.01) { if (!okAt(0, z)) { ez = z + 0.01; break; } }
      R(`edges ${hz} Hz: the Pour Floor's step`, ez !== null, [r2(y0), ez === null ? null : r2(ez)]); if (ez === null) continue;
      for (const back of [0.05, 0.3]) for (const drift of [0, 0.5]) {
        clear(); put(0, y0 + 0.02, ez + back); for (let i = 0; i < 6; i++) tick(); V.pos.set(0, y0 + 0.002, ez + back); V.vel.set(0, 0, 0);
        const w = mk(0, y0 + 1.785, ez + back + 0.3, 2.1); let worst = 0, outAt = null, low = 9; const pp = V.pos.clone();
        for (let i = 0; i < 1.5 / DT; i++) { stop(); w.vel.set(0, 0, -drift); w.life = 60; pp.copy(V.pos); tick(); worst = Math.max(worst, Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z)); low = Math.min(low, V.pos.y); if (outAt === null && depth(w, V.pos) <= 0.03) outAt = r2((i + 1) * DT); if (outAt !== null) break; }
        w.dead = true; const cap2 = (PLAYER.runSpeed + drift) * DT + 0.02;
        R(`edges ${hz} Hz: a bubble let go over a body ${back} m from the step (its middle 0.3 m inland, drift ${drift}): out sideways along the edge, on the floor, never down the step`, V.alive && outAt !== null && outAt <= 0.8 && low > y0 - 0.1 && worst <= cap2, { outAt, worst: r2(worst), cap: r2(cap2), low: r2(low - y0), end: [r2(V.pos.x), r2(V.pos.z)] });
      }
      if (V.subId !== 'dash') V.setSub('dash');
      const rows = [];
      for (const sx of [1, -1]) for (const bub of [false, true]) {
        const RR = Math.sqrt(2.1 * 2.1 - (0.8 - 1.785) ** 2) + RAD;
        clear(); put(-sx * 1.5, y0 + 0.02, ez + 0.05); for (let i = 0; i < 6; i++) tick(); V.pos.set(-sx * 1.5, y0 + 0.002, ez + 0.05); V.vel.set(0, 0, 0);
        const w = bub ? mk(-sx * 1.5, y0 + 1.785, ez + 0.05 + RR - 0.15, 2.1) : null; let past = -9, dashed = false;
        for (let i = 0; i < 0.3 / DT; i++) { stop(); if (i === 0) { it.move.set(sx, 0, 0); it.sub = true; } if (w) { w.vel.set(0, 0, 0); w.life = 60; } tick(); dashed = dashed || V.weaponRunner.dashT > 0; past = Math.max(past, ez - 0.01 - V.pos.z); }
        if (w) w.dead = true; rows.push({ sx, bub, dashed, past: r2(past), end: [r2(V.pos.x), r2(V.pos.y - y0), r2(V.pos.z)] });
      }
      R(`edges ${hz} Hz: a dash along the edge 0.05 m off it, 0.15 m inside a bubble's rim: its middle never past the floor`, rows.every((q) => q.dashed && q.past <= 0.001), rows);
    }
    // the same dash along the island's own edge (where pushOk ends: lava, or a drop over 0.5 m): straight stretches of it, by bearing
    if (want('edges') && Lv) for (const hz of HZS) {
      DT = 1 / hz; if (V.subId !== 'dash') V.setSub('dash');
      const at = (x, z, y) => { const k = V.pos.clone(), g0 = V.grounded; V.pos.set(x, y, z); V.grounded = true; const v = S.pushOk(V, x, z); V.pos.copy(k); V.grounded = g0; return v; };
      const last = (an, down) => { const dx = Math.sin(an), dz = Math.cos(an); let y = lvl.groundHeight(dx * 4, dz * 4, 3), d0 = null, y0 = y; for (let d = 4; d < 18; d += 0.02) { const gy1 = lvl.groundHeight(dx * d, dz * d, y + 0.5); if (!(gy1 > y - (down ? 0.75 : 0.5)) || !at(dx * d, dz * d, gy1)) break; y = gy1; d0 = d; y0 = gy1; } if (d0 === null) return null; const gb = lvl.groundHeight(dx * (d0 + 0.4), dz * (d0 + 0.4), y0 + 0.05); return { x: dx * d0, z: dz * d0, y: y0, past: !(gb > -50) ? 'no floor' : S.wet(dx * (d0 + 0.4), dz * (d0 + 0.4), gb, 0) ? 'lava' : 'floor ' + r2(gb - y0) }; };
      const rows = [], per = {}, no = { none: 0, step: 0, long: 0, alone: 0 }; let tried = 0;
      for (let kk = 0; kk < 144; kk++) {   // (its first edge out from the middle, then the last one, past the Pour Floor's step)
        const k = kk % 72, down = kk >= 72, an = k * Math.PI / 36, p = last(an, down), o = last(an + 0.12, down); if (!p || !o) { no.none++; continue; } if (Math.abs(p.y - o.y) > 0.05) { no.step++; continue; }
        let tx = o.x - p.x, tz = o.z - p.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; if (l > 2.2) { no.long++; continue; }
        const inx = -p.x * 1, inz = -p.z * 1; let nx = -tz, nz = tx; if (nx * inx + nz * inz < 0) { nx = -nx; nz = -nz; }   // (inland)
        if ((per[p.past] || 0) >= 3) continue; const run2 = (bub) => { const x = p.x + nx * 0.05, z = p.z + nz * 0.05, RR = Math.sqrt(2.1 * 2.1 - (0.8 - 1.785) ** 2) + RAD;
          clear(); put(x + nx, p.y + 0.02, z + nz); for (let i = 0; i < 6; i++) tick(); V.pos.set(x, p.y + 0.002, z); V.vel.set(0, 0, 0); V.grounded = true;
          const w = bub ? mk(x + nx * (RR - 0.15), p.y + 1.785, z + nz * (RR - 0.15), 2.1) : null; let off = 0, dashed = false;
          for (let i = 0; i < 0.22 / DT; i++) { stop(); if (i === 0) { it.move.set(tx, 0, tz); it.sub = true; } if (w) { w.vel.set(0, 0, 0); w.life = 60; } tick(); dashed = dashed || V.weaponRunner.dashT > 0; if (!V.alive) { off = 99; break; } if (!at(V.pos.x, V.pos.z, V.grounded ? V.pos.y : p.y)) off++; }
          if (w) w.dead = true; return { off, dashed, end: [r2(V.pos.x), r2(V.pos.y - p.y), r2(V.pos.z)] }; };
        const C = run2(false); tried++; if (C.off || !C.dashed) { no.alone++; continue; }   // (the dash alone leaves the floor there: no straight edge)
        per[p.past] = (per[p.past] || 0) + 1; rows.push({ deg: k * 5, past: p.past, at: [r2(p.x), r2(p.y), r2(p.z)], ...run2(true), alone: C.end });
      }
      R(`edges ${hz} Hz: a dash along the island's own edge (lava or a drop past it), 0.05 m off it, 0.15 m inside a bubble's rim: its middle never past the floor (${rows.length} straight stretches where the dash alone stays on)`, rows.length >= 1 && rows.every((q) => q.dashed && !q.off), { tried, no, rows });
    }
    clear(); put(cx, gy + 0.05, cz); V.setWeapon(w0); V.setSub(sub0); script = null; DT = 1 / 60; stop();
    V.bot.update = () => { V.intent.move.set(0, 0, 0); };
  })();
  if (!Lv || (ONLY && !want('old'))) return out;
  // a real bubble: E blows one (its Bubble Blower), then it is set where the case needs it (a fresh one for each case)
  let bu = null, death = null;
  const blow = () => {
    for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true;
    E.specialActive = null; E.respawn(); E.invuln = 1e6; E.pos.set(0, 1.85, 3.5); E.vel.set(0, 0, 0); dbg.step(100);
    E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial();
    E.intent.fire = true; dbg.step(1300); E.intent.fire = false; dbg.step(100);
    bu = __G.specials.world.find((w) => w.kind === 'bubble' && !w.held && !w.dead) || null; death = null;
    if (E.specialActive) E.specialActive.done = true;
    if (bu) for (const k of ['explode', '_pop']) { const f = bu[k]; bu[k] = function (...q) { death = k + ' ' + String(new Error().stack).split('\n').slice(2, 6).map((l) => l.trim().replace(/\(?file.*\//, '(')).join(' < '); return f.apply(this, q); }; }
    return bu;
  };
  R('a bubble blown by the Bubble Blower', !!blow(), bu ? { r: r2(bu.r) } : null);
  if (!bu) return out;
  const cap = (PLAYER.runSpeed + SPECIALS.blower.drift) / 60 + 0.02;
  const frame = () => { g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; } };
  // (the bubble's reach at the body: its sphere at the body's waist + the body's radius, as Bubble.update has it)
  const reach = () => Math.sqrt(Math.max(0, bu.r * bu.r - (V.pos.y + 0.8 - bu.pos.y) ** 2)) + PLAYER.radius;
  const run = (vx, vz, cx, cz, secs, each = null) => {
    blow(); if (!bu) return { dead: true, worst: 99, bubble: { listed: false } };
    const gy = lvl.groundHeight(vx, vz, 3);
    V.pos.set(vx, gy + 0.02, vz); V.vel.set(0, 0, 0); V.grounded = false; if (!V.alive) V.respawn();
    for (let i = 0; i < 4; i++) frame();
    V.pos.set(vx, gy + 0.02, vz); V.vel.set(0, 0, 0);
    bu.pos.set(cx, gy + 0.8, cz); bu.vel.set(0, 0, 0); bu.r = SPECIALS.blower.rMax; bu.life = 9;
    let worst = 0, worstOver = 0, deep = 0, outAt = null; const trail = [], b0 = { dead: bu.dead, listed: __G.specials.world.includes(bu), y: r2(bu.pos.y) };
    for (let i = 0; i < secs * 60; i++) {
      const px = V.pos.x, pz = V.pos.z;
      bu.vel.set(0, 0, 0); if (each) each(i); const v0 = Math.hypot(V.vel.x, V.vel.z); frame(); const v1 = Math.hypot(V.vel.x, V.vel.z);
      if (i === 0) Object.assign(b0, { after: [r2(bu.pos.x), r2(bu.pos.y), r2(bu.pos.z)], r: r2(bu.r), deadAfter: bu.dead, death });
      if (!V.alive) return { dead: true, worst: r2(worst), bubble: b0, trail };
      const m = Math.hypot(V.pos.x - px, V.pos.z - pz); if (m > worst) worst = m;
      const over = m - Math.max(v0, v1) / 60; if (over > worstOver) worstOver = over;
      deep = Math.max(deep, reach() - Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z));
      if (i < 12 || i % 15 === 0) trail.push([i, r2(V.pos.x), r2(V.pos.y), r2(V.pos.z), r2(m)]);
      if (outAt === null && Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z) >= reach() - 0.02) outAt = (i + 1) / 60;
    }
    return { dead: false, worst: r2(worst), over: r2(worstOver), deep: r2(deep), end: r2(Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z)), outAt, at: [r2(V.pos.x), r2(V.pos.y), r2(V.pos.z)], dryHere: S.pushOk(V, V.pos.x, V.pos.z), bubble: b0, trail };
  };
  const overlaps = (q) => q.bubble.listed && !q.bubble.dead && !q.bubble.deadAfter && q.worst > 0.01;
  // flat: the Pour Floor (1.8, out to z -5: then a 0.6 m step down, which pushOk refuses), room for the whole way out
  const flat = run(0, -2.0, 0, -1.7, 1.0);
  R('flat: the bubble was there, over the body', overlaps(flat), flat.bubble);
  R('flat: pushed out of the bubble within 0.6 s (the bubble still walls an enemy off)', !flat.dead && flat.outAt !== null && flat.outAt <= 0.6, flat);
  R('flat: never more than (runSpeed + drift) / 60 + 0.02 m in a frame (' + r2(cap) + ')', flat.worst <= cap, { worst: flat.worst, cap: r2(cap) });
  // wall: a kid, a squid and a dashing kid steered into a bubble 4 m off do not get through it
  for (const form of ['kid', 'squid', 'dash']) {
    const q = run(0, 0.5, 0, -3.2, 1.2, (i) => {
      const it = V.intent; V.bot.update = () => { it.move.set(0, 0, -1); it.squid = form === 'squid'; };
      if (form === 'dash' && i === 6) V.weaponRunner.startDash(0, -1, 4.5, 0.22, 7, false);
    });
    V.bot.update = () => { V.intent.move.set(0, 0, 0); V.intent.squid = false; }; V.weaponRunner.dashT = 0;
    R('wall: a ' + form + ' steered into the bubble never gets through it (its centre stays the body\'s far side, never over 0.6 m in)', !q.dead && !q.bubble.deadAfter && q.at[2] > -3.2 + 0.5 && q.deep <= 0.6, { ...q, trail: undefined });
  }
  // dash inside: a body the bubble has over it, dashing: never set on the surface in one frame (kits/dash.js pushOut)
  for (const [to, dx, dz] of [['out of', 0, -1], ['deeper into', 0, 1]]) {
    const q = run(0, -1.2, 0, -0.9, 1.0, (i) => { if (i === 1) V.weaponRunner.startDash(dx, dz, 4.5, 0.22, 7, false); });
    V.weaponRunner.dashT = 0;
    R('dash: a body inside the bubble dashing ' + to + ' it never moves over its own speed + a walk + the drift + one dash substep (0.2 m, the rim) + 0.02 m in a frame', !q.dead && q.over <= cap + 0.2, { over: q.over, cap: r2(cap + 0.2), trail: q.trail });
  }
  // edge: walk out from the island's centre along a bearing to the last spot pushOk takes; the bubble 0.3 m inland of it
  let ex = null, ez = null;
  const dx = 0.686, dz = 0.728;   // (the bearing)
  // (the body stands on each spot's own floor: pushOk asks for floor near its feet)
  let ey = lvl.groundHeight(dx * 4, dz * 4, 3);
  for (let d = 4; d < 18; d += 0.05) {
    const x = dx * d, z = dz * d, gy = lvl.groundHeight(x, z, ey + 0.5);
    V.pos.set(x, gy > -50 ? gy : ey, z);
    if (gy > -50 && S.pushOk(V, x, z)) { ex = x; ez = z; ey = gy; } else if (ex !== null) break;
  }
  R('edge: the island\'s last dry spot on the bearing (0.686, 0.728)', ex !== null, ex !== null ? [r2(ex), r2(ey), r2(ez)] : null);
  if (ex === null) return out;
  const vx = ex - dx * 0.25, vz = ez - dz * 0.25;
  const edge = run(vx, vz, vx - dx * 0.3, vz - dz * 0.3, 1.5);
  R('edge: the bubble was there, over the body', edge.bubble.listed && !edge.bubble.dead && !edge.bubble.deadAfter, edge.bubble);
  R('edge: the push pointing at the lava never puts the body in it (alive after 1.5 s, on floor the stage takes)', !edge.dead && edge.dryHere, edge);
  R('edge: never more than (runSpeed + drift) / 60 + 0.02 m in a frame', edge.worst <= cap, { worst: edge.worst, cap: r2(cap) });
  return out;
})();
