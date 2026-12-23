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
// only; only=movers,own,dash,climb,land,edges,crown,stone,walls: those parts):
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
// fix round A6.15 (ruling 21: a bubble never puts a body where it does not fit, never takes back the lift of the floor under it):
//   crown  — (caldera) both Organ L lookouts at LOW, in the rise, at HIGH, a kid standing, walking back to the middle or hopping, a bubble
//            let go beside it (n=80 a row, seed=7) or really blown from Organ B (in the fall: from beside the lookout; n / 2): 0 lava deaths, 0 bodies through the
//            crown, 0 in a pipe, and no standing kid shaken to
//            and fro (over 5 frames that undo the one before), no feet over 0.03 m under the rising deck,
//            nobody hanging in the air over 0.15 s between a bubble and a wall. And in the FALL (A6.19, ruling 37; lava t 66 to 72), a
//            kid standing or pressing into the bubble: its feet at most 0.05 m over the sinking deck, no frame over the bound. Off by the open north flat (onto Organ B) is counted, not a fault; the walker stops there
//   stone  — (caldera; A6.20, ruling 40) a kid or a squid at the shore side of a Pumice stone that sinks, standing or pressing, a bubble at rest
//            beside it, or walking about on it (A6.22, ruling 46) (twelve fixed trials, four bobs of the bubble each): its feet never over 0.05 m above the floor for longer than 0.1 s, no
//            death the same moves without the bubble do not have, nobody out at the bubble's far side, nobody's middle in a solid
//   walls  — (caldera) two corners, a bubble drifting at a kid: no frame over the bound, its middle in no wall; on any stage, a
//            lane between two walls with a bubble that fills it: 3 s of pressing (a run, a swim, Dash Pellets, Twinfire rolls) never
//            gets a body past its middle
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
    // ================================================================================================ fix round A6.15
    // (a bubble as the special lets it go: its own drift, slowing down, and its own 9 s; the squad's fire is off)
    const drifting = (x, y, z, r, an) => { const w = new Bub(__G.specials, me0); w.r = r; w.pos.set(x, y, z); w.release(new V3(Math.cos(an), 0, Math.sin(an))); __G.specials.world.push(w); return w; };
    let seed = +(opt.seed || 7); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const middleIn = () => { const sq = V.form === 'squid'; return lvl.pointInside(new V3(V.pos.x, V.pos.y + (sq ? PLAYER.squidBodyLift : PLAYER.stepUp) + RAD, V.pos.z), 0); };
    const N15 = +(opt.n || 80);
    // ---- the lookout's crown: a bubble squeezes nobody through it
    if (want('crown') && !(Lv && g.mapDef?.id === 'caldera')) R('crown: no lookout on this stage: skipped', true);
    if (want('crown') && Lv && g.mapDef?.id === 'caldera') for (const hz of HZS) {
      DT = 1 / hz; const HX = 10, HZ0 = 12.8, FENCE = [150, 210, 270, 330, 30].map((d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]);
      // where a body is on (or off) its organ, in the south organ's frame: past the pipes' middle line (2.02 m out) on one of the
      // five fenced sides (on the lake side the stub, 1 m high, stands for them: over its top, past its outer edge), or past the open north flat's edge, the way up from Organ B
      const side = (s) => { const x = s * V.pos.x + HX, z = s * V.pos.z + HZ0; return Math.hypot(x, z) > 6 ? 'away' : FENCE.some(([a, b], i) => x * a + z * b > (i === 2 && V.pos.y - lvl.groundHeight(-s * HX, -s * HZ0, 9) > 0.6 ? 2.35 : 2.02)) ? 'crown' : z > 2.17 ? 'north' : null; };
      const at = (t) => { clear(); Lv.debugT(t); g.match.time = 180 - t; tick(); };
      const onTop = (x, z, r0) => { const y = lvl.groundHeight(x, z, 9); return __G.physics.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false) ? y : null; };
      const disc = (x, z, r) => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; };
      const kill0 = E.pos.clone(), upd0 = E.bot.update;
      // (known, ruling 41 c: at 30 Hz with seed=332 the row 'hopping, HIGH' fails, hang 1 s: a hopping kid between a bubble and the crown. The same on
      // d878dfe0, older than these rows; left for batch 6. Other seeds may meet it too)
      const rows = []; for (const [t0, nm] of [[5, 'LOW'], [34, 'the rise'], [48, 'HIGH']]) for (const how of ['standing', 'walking back to the middle', 'hopping']) for (const blown of how === 'hopping' ? [false] : [false, true]) rows.push([t0, nm, how, blown]);
      // (A6.19, ruling 37: the deck sinks from about t 70 to 80; each trial starts somewhere in 66 .. 72. It takes a bubble whose middle is
      // low, beside the lookout, reaching in between the pipes: let go there, or blown from the two spots of open floor beside it, where
      // the lava stands over its (invulnerable) owner. One blown from Organ B lies too high: it never showed the fault)
      const BESIDE = [[-7.05, -12.5], [-12.5, -10.5]];
      for (const how of ['standing', 'pressing into the bubble']) for (const blown of [false, true]) rows.push([66, 'the fall', how, blown]);
      if (opt.crown === 'fall') rows.splice(0, rows.length - 4);   // (PAGE_ARGS only=crown;crown=fall: these four alone)
      const { GroundHit } = await import('./src/game/physics.js'), GH = new GroundHit();
      for (const [t0, nm, how, blown] of rows) {
        const back = how[0] === 'w', hop = how[0] === 'h', press = how[0] === 'p', fall = t0 === 66, cap = (PLAYER.runSpeed * (press ? 2 : 1) + SPECIALS.blower.drift) * DT + 0.02;
        const n = blown ? Math.ceil(N15 / 2) : N15, c = { n: 0, died: 0, crown: 0, inSolid: 0, north: 0, rescued: 0, blown: 0, worst: 0, top: 0, shook: 0, under: 0, hang: 0 }, bad = []; if (fall) Object.assign(c, { inAir: 0, air: 0, airFor: 0, over: 0, cap: r2(cap) });
        for (let guard = 0; c.n < n && guard < n * 40; guard++) {
          const s = c.n % 2 ? 1 : -1, tt = blown && t0 === 34 ? 31 : fall ? 66 + rnd() * 6 : t0; at(tt);
          const [x, z] = disc(s * HX * -1, s * HZ0 * -1, 1.75), y = onTop(x, z); if (y === null || hop && y - lvl.groundHeight(-s * HX, -s * HZ0, 9) > 0.5) continue;
          let ex, ez, ey; if (blown && fall) { const q = BESIDE[Math.floor(rnd() * 2)]; ex = s * (q[0] + (rnd() - 0.5) * 0.5); ez = s * (q[1] + (rnd() - 0.5) * 0.5); ey = lvl.groundHeight(ex, ez, 1.8); if (!(ey > 0) || Math.hypot(x - ex, z - ez) < 0.9) continue; } else if (blown) { [ex, ez] = disc(-s * HX, -s * 9.14, 1.12); ey = onTop(ex, ez); if (ey === null || Math.hypot(x - ex, z - ez) < 0.9) continue; }
          c.n++; put(x, y + 0.01, z); g.match.time = 180 - tt; V.grounded = true; V.invuln = 0;   // (put sets the match's clock, and the lava's with it)
          for (let i = 0; i < 2; i++) tick();
          V.pos.set(x, lvl.groundHeight(x, z, y + 0.6), z); V.vel.set(0, 0, 0); V.grounded = true; const y0 = V.pos.y; c.top = Math.max(c.top, r2(y0));
          let w = null, off = null, bore = 0, air = 0, airF = 0, over = 0, airAt = null, turns = 0, lx = 0, lz = 0, hang = 0; const deck = y0 - lvl.groundHeight(-s * HX, -s * HZ0, 9) < 0.5; const res0 = Lv.stats?.rescues || 0, pp = V.pos.clone(), say = [r2(x), r2(y0), r2(z)];
          if (blown) {
            me0.specialActive = null; me0.superJumpState = null; if (!me0.alive) me0.respawn(); me0.pos.set(ex, ey + 0.01, ez); me0.vel.set(0, 0, 0); me0.netTp = (me0.netTp || 0) + 1; me0.grounded = true; me0.invuln = 1e6;
            const ay = Math.atan2(x - ex, z - ez) + (rnd() - 0.5) * 0.5, ap = Math.atan2(y0 - ey, Math.hypot(x - ex, z - ez)) * 0.8, hold = 0.5 + rnd() * 0.7;
            me0.aimYaw = ay; me0.aimPitch = ap; me0.specialId = 'blower'; me0.special = me0.specialCost(); me0._startSpecial(); let t = 0;
            me0.bot.update = () => { t += 1 / 60; me0.intent.move.set(0, 0, 0); me0.aimYaw = ay; me0.aimPitch = ap; me0.intent.fire = bore > 0.1 && bore < 0.1 + hold; };
          } else if (fall) {
            const a = Math.atan2(z + s * HZ0, x + s * HX) + (rnd() - 0.5) * 1.6, d = 2.4 + rnd() * 1.2, bx = -s * HX + Math.cos(a) * d, bz = -s * HZ0 + Math.sin(a) * d;
            w = drifting(bx, y0 - 2.4 + rnd() * 2, bz, 2.1, Math.atan2(z - bz, x - bx) + (rnd() - 0.5) * 0.6);
          } else {
            const to = rnd() * 6.283, a = to + Math.PI + (rnd() - 0.5) * 1.2, d = rnd() * 2.6, r = rnd() < 0.3 ? 1.2 : 2.1;
            w = drifting(x + Math.cos(a) * d, y0 + r * 0.85 + rnd() * 0.4, z + Math.sin(a) * d, r, to + (rnd() - 0.5) * 1.2);
          }
          for (let i = 0; i < 11.5 / DT; i++) {
            bore = i * DT; stop(); if (back && !off) { const dx = -s * HX - V.pos.x, dz = -s * HZ0 - V.pos.z, l = Math.hypot(dx, dz); if (l > 0.4) it.move.set(dx / l, 0, dz / l); }
            if (hop) it.jump = bore % 0.9 < 0.05;
            if (press && !off && w && !w.dead) { const dx = w.pos.x - V.pos.x, dz = w.pos.z - V.pos.z, l = Math.hypot(dx, dz); if (l > 0.1) it.move.set(dx / l, 0, dz / l); }
            pp.copy(V.pos); tick(); if (blown && !w) w = __G.specials.world.find((b) => b.kind === 'bubble' && !b.dead && b.owner === me0) || null;
            if (!V.alive) { c.died++; bad.push(['died', r2(bore), off, ...say, ...pp.toArray().map(r2)]); break; }
            if (middleIn()) { c.inSolid++; bad.push(['in a solid', r2(bore), ...say, ...V.pos.toArray().map(r2)]); break; }
            if ((Lv.stats?.rescues || 0) > res0) { c.rescued++; break; }   // (the stub's top is a roof: the stage takes a kid held on it off, actor.js _roofHeldStep)
            if (!off && (off = side(s))) { if (off === 'crown') { c.crown++; bad.push(['crown', r2(bore), ...say, ...V.pos.toArray().map(r2)]); } else c.north++; }
            hang = !V.grounded && V.pos.distanceTo(pp) < 1e-3 ? hang + DT : 0; c.hang = Math.max(c.hang, hang);   // (hanging in the air between a bubble and a wall)
            if (!off) c.under = Math.max(c.under, lvl.groundHeight(-s * HX, -s * HZ0, 9) - V.pos.y);   // (its feet under the deck)
            if (fall && !off && V.grounded) {   // (its feet over the floor under its own footprint; and a frame over the bound, on the deck: the stub's roof slides a body itself)
              const f = __G.physics.groundProbe(V.pos.x, V.pos.y, V.pos.z, 0.05, 0.6, PLAYER.footRadius, GH, false), h = f.hit ? V.pos.y - f.y : 0; if (h > 0.05) airF += DT; if (h > air) { air = h; airAt = [r2(bore), ...V.pos.toArray().map(r2), r2(f.y)]; }
              if (pp.y - lvl.groundHeight(-s * HX, -s * HZ0, 9) < 0.5 && Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z) > cap) over++;
            }
            const mx = V.pos.x - pp.x, mz = V.pos.z - pp.z; if (!off) c.worst = Math.max(c.worst, Math.hypot(mx, mz));
            if (how[0] === 's' && deck && !off) { if (Math.hypot(mx, mz) > 0.03 && mx * lx + mz * lz < -0.0003) turns++; lx = mx; lz = mz; }   // (to and fro, frame after frame; not the stub's roof: its slide is the stage's)
            if (w && w.dead && (blown || bore > 9.1)) break;
          }
          if (turns > 5) { c.shook++; bad.push(['shook', turns, ...say]); }
          if (fall) { c.air = Math.max(c.air, r2(air)); c.airFor = Math.max(c.airFor, r2(airF)); if (air > 0.05) { c.inAir++; bad.push(['feet over the deck', r2(air), 'for', r2(airF), 's', ...airAt]); } if (over) { c.over++; bad.push(['over the bound', over, ...say]); } }
          if (w) c.blown++; if (blown) { me0.intent.fire = false; if (me0.specialActive) me0.specialActive.done = true; me0.bot.update = () => { me0.intent.move.set(0, 0, 0); me0.intent.fire = false; }; }
        }
        c.worst = r2(c.worst); c.under = r2(c.under); c.hang = r2(c.hang);
        R(`crown ${hz} Hz: ${blown ? 'a bubble blown from ' + (fall ? 'beside the lookout' : 'Organ B') : 'a bubble let go by it'} at a kid on the lookout (both), ${how}, ${nm}: nobody in the lava, nobody through the crown, nobody in a pipe, no standing kid shaken to and fro, nobody's feet under the deck, nobody hanging in the air${fall ? ', nobody\'s feet over 0.05 m above the sinking deck, no frame over the bound' : ''}`, c.n === n && c.blown === n && !c.died && !c.crown && !c.inSolid && !c.shook && c.under <= 0.03 && c.hang <= 0.15 && !(c.inAir || c.over), { ...c, bad: bad.slice(0, 8) });
      }
      me0.bot.update = upd0; me0.pos.copy(kill0); V.invuln = 1e6; clear(); Lv.debugT(12); tick();
    }
    // ---- a Pumice stone that sinks beside the shore: its rock meets the lower body by a few cm, and the wall puts it aside as it goes down
    if (want('stone') && !(Lv && g.mapDef?.id === 'caldera')) R('stone: no sinking stones on this stage: skipped', true);
    if (want('stone') && Lv && g.mapDef?.id === 'caldera') {
      const { GroundHit } = await import('./src/game/physics.js'), GH = new GroundHit();
      // (stone, lava clock at the start, x, z, a squid?, its bubbles: dx, dz, the middle over the feet, r; the walk's first way). Each stone is gone at t 76.1. The last
      // standing one, the last pressing one and the walking ones (the first hangs at 60 Hz, the second at 30, near (21.84, 0.15)): A6.22 (ruling 46), a kerb within a step of the foot, a kerb's corner under the body
      const TR = {
        standing: [['race5', 73.2, -23.172, -0.861, 0, [[0.612, -2.391, 0.824, 2.1]]], ['race7', 71.45, -16.48, 2.236, 0, [[-2.047, 1.047, 0.578, 2.1]]], ['race1~', 72.5, 20.244, 12.039, 0, [[-1.823, -1.682, 0.6, 2.1]]],
          ['race7~', 71.85, 16.574, -0.235, 1, [[1.392, -1.471, 0.519, 2.1], [1.789, 1.97, 0.762, 2.1]]], ['race1', 71.17, -19.942, -13.238, 1, [[1.201, 0.493, 0.544, 0.9]]], ['race5', 71.536, -23.615, -2.752, 0, [[2.277, -0.491, 0.437, 2.1]]]],
        'pressing into the bubble': [['race7~', 72.34, 16.419, -2.198, 0, [[1.818, -1.148, 0.541, 2.1]]], ['race1', 73.1, -19.997, -12.869, 0, [[1.176, 2.003, 0.572, 2.1]]], ['race6', 72.62, -21.069, 2.319, 0, [[1.085, -0.564, 0.58, 0.9]]], ['race1~', 71.46, 19.109, 13.664, 0, [[-0.439, -2.251, 1.463, 2.1], [2.253, -0.317, 0.229, 0.9]]]],
        'walking about on it': [['race5~', 71.362, 23.855, 1.239, 0, [[-0.06, 2.73, 0.501, 0.9], [-1.243, -0.041, 0.741, 0.9]], 1.535], ['race5~', 71.372, 23.902, 1.612, 0, [[-0.115, 2.241, 0.501, 0.9], [-1.337, -0.441, 0.741, 0.9]], 1.021]],
      };
      for (const hz of HZS) for (const [how, list] of Object.entries(TR)) {
        DT = 1 / hz; const c = { n: 0, set: 0, held: 0, hung: 0, air: 0, airFor: 0, died: 0, through: 0, inSolid: 0, deep: -9 }, bad = [];
        const one = ([id, t0, x, z, sq, bs, wa], ph, rep) => {
          clear(); Lv.debugT(t0); g.match.time = 180 - t0; tick(); const Q = Lv.riders.find((q) => q.r.id === id), y = lvl.groundHeight(x, z, Q.top + 0.4), q = { set: Q.solid && Math.abs(y - Q.top) < 0.05, rec: [], run: 0, air: 0, deep: -9 };
          put(x, y + 0.01, z); g.match.time = 180 - t0; V.grounded = true; V.invuln = 0; it.squid = !!sq; for (let i = 0; i < 2; i++) tick();
          const y0 = V.pos.y, h0 = V._bub?.held || 0, ws = rep ? [] : bs.map(([dx, dz, h, r]) => { const w = drifting(x + dx, y0 + h, z + dz, r, 0); w.vel.set(0, 0, 0); w.ph = ph; w._x = -dx; w._z = -dz; return w; }); let row = 0, off = false;
          for (let i = 0; i < (77 - t0) / DT; i++) {
            stop(); it.squid = !!sq; if (rep) { if (rep[i]) it.move.set(rep[i][0], 0, rep[i][1]); } else if (how[0] === 'p') { const w = ws.reduce((b, w) => w.pos.distanceTo(V.pos) < b.pos.distanceTo(V.pos) ? w : b), dx = w.pos.x - V.pos.x, dz = w.pos.z - V.pos.z, l = Math.hypot(dx, dz); if (!w.dead && l > 0.1) it.move.set(dx / l, 0, dz / l); }
            else if (how[0] === 'w' && !off) { const a = wa + Math.floor(i * DT / 0.7) * 2.4, rx = Q.r.x - V.pos.x, rz = Q.r.z - V.pos.z, l = Math.hypot(rx, rz); if (l > 1.1) it.move.set(rx / l, 0, rz / l); else it.move.set(Math.cos(a), 0, Math.sin(a)); off = l > 2.6; }
            q.rec.push([it.move.x, it.move.z]); tick(); if (!V.alive) { q.died = r2(t0 + i * DT); break; }
            if (middleIn()) q.ins = r2(t0 + i * DT);
            const f = V.grounded ? __G.physics.groundProbe(V.pos.x, V.pos.y, V.pos.z, 0.05, 0.8, PLAYER.footRadius, GH, !!sq) : null, h = f?.hit ? V.pos.y - f.y : 0; row = h > 0.05 ? row + 1 : 0; q.run = Math.max(q.run, row); if (h > q.air) { q.air = h; q.at = [r2(t0 + i * DT), ...V.pos.toArray().map(r2), r2(f.y)]; }
            for (const w of ws) if (!w.dead) { const d = depth(w, V.pos); q.deep = Math.max(q.deep, d); if (d > 0.2 && (V.pos.x - w.pos.x) * w._x + (V.pos.z - w.pos.z) * w._z < 0) q.thru = true; }
          }
          q.held = (V._bub?.held || 0) - h0; for (const w of ws) w.dead = true; return q;
        };
        for (const T of list) for (const ph of [0, 1.57, 3.14, 4.71]) {
          const q = one(T, ph), say = [T[0], T[2], T[3], T[4] ? 'squid' : 'kid', 'bob', ph]; c.n++; if (q.set) c.set++; if (q.held) c.held++; c.air = Math.max(c.air, r2(q.air)); c.airFor = Math.max(c.airFor, r2(q.run * DT)); c.deep = Math.max(c.deep, r2(q.deep));
          if (q.run * DT > 0.1 + 1e-6) { c.hung++; bad.push(['feet over the floor', r2(q.air), 'for', r2(q.run * DT), 's', ...say, ...q.at]); }
          if (q.thru) { c.through++; bad.push(['through', ...say]); } if (q.ins) { c.inSolid++; bad.push(['in a solid', q.ins, ...say]); }
          if (q.died && !one(T, ph, q.rec).died) { c.died++; bad.push(['died', q.died, ...say]); }
        }
        R(`stone ${hz} Hz: a bubble at rest beside a kid or a squid at the shore side of a sinking stone, ${how}: down with the stone (feet over 0.05 m above it for 0.1 s at most), no death the bubble makes, nobody through it, nobody in a solid`, c.set === c.n && c.held > 0 && !c.hung && !c.died && !c.through && !c.inSolid, { ...c, bad: bad.slice(0, 8) });
      }
      V.invuln = 1e6; clear(); Lv.debugT(12); tick();
    }
    // ---- beside walls: two corners of Highmark, where a body was thrown up to 1.29 m in a frame
    if (want('walls') && !(Lv && g.mapDef?.id === 'caldera')) R('walls: Highmark\'s two corners: not on this stage: skipped', true);
    if (want('walls') && Lv && g.mapDef?.id === 'caldera') for (const hz of HZS) {
      DT = 1 / hz; const cap = (PLAYER.runSpeed + SPECIALS.blower.drift) * DT + 0.02;
      for (const [nm, t0, x, y, z, b] of [['the Casting Floor\'s corner by the causeway\'s foot', 5, 5.64, 0, -12.26, [1.73, 1.93, -1.21, 8.81]], ['the Ladle Road\'s bend by the vent hood', 34, 23.96, 2.4, -5.58, [0.26, 1.99, 0.32, 4.03]]]) {
        const c = { n: 0, over: 0, inSolid: 0, died: 0, worst: 0 }; let at = null; const n = Math.ceil(N15 / 2);
        for (let guard = 0; c.n < n && guard < n * 20; guard++) {
          const vx = x + (rnd() - 0.5) * 0.6, vz = z + (rnd() - 0.5) * 0.6; if (Math.abs(lvl.groundHeight(vx, vz, y + 0.4) - y) > 0.05 || !__G.physics.bodyFits(new V3(vx, y + 0.03, vz), RAD, PLAYER.stepUp, PLAYER.height, false)) continue;
          c.n++; clear(); Lv.debugT(t0); g.match.time = 180 - t0; tick(); put(vx, y + 0.01, vz); g.match.time = 180 - t0; V.grounded = true; for (let i = 0; i < 3; i++) tick(); V.pos.set(vx, y, vz); V.vel.set(0, 0, 0);
          const w = drifting(vx + b[0] + (rnd() - 0.5) * 0.4, y + b[1], vz + b[2] + (rnd() - 0.5) * 0.4, 2.1, b[3] + (rnd() - 0.5) * 0.5), pp = V.pos.clone(); let worst = 0, ins = false;
          for (let i = 0; i < 9.4 / DT && V.alive; i++) { stop(); pp.copy(V.pos); tick(); const m = Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z); if (m > worst) { worst = m; if (m > c.worst) { c.worst = m; at = [r2(i * DT), ...pp.toArray().map(r2)]; } } ins = ins || middleIn(); }
          w.dead = true; if (worst > cap) c.over++; if (ins) c.inSolid++; if (!V.alive) c.died++;
        }
        c.worst = r2(c.worst); R(`walls ${hz} Hz: a kid standing at ${nm}, a bubble drifting at it: no frame over (run + drift) dt + 0.02 m, its middle in no wall`, c.n === n && !c.over && !c.inSolid && !c.died, { ...c, cap: r2(cap), at });
      }
      Lv.debugT(12); tick();
    }
    // ---- and it stays a wall where walls stand beside it: a lane as wide as `W` (two solid boxes set up on the open spot), a bubble
    // in it that fills it, a kid pressing into it for 3 s from either side, along either wall or the middle, straight or into the
    // wall as well; open behind the kid, and closed 1 m behind it (the bubble's drift pins it there)
    if (want('walls')) {
      const yaw = Math.atan2(DX, DZ), box = () => lvl.addDynamic({ tag: 'test-wall' }), WL = [box(), box(), box()], park = () => WL.forEach((b, i) => { lvl.moveDynamic(b, new V3(1e4 + i * 10, -50, 1e4), new V3(0.1, 0.1, 0.1), 0); b.solid = false; });
      const set = (b, l, h, hl, hh) => { b.solid = true; lvl.moveDynamic(b, new V3(cx + DX * l - DZ * h, gy + 2, cz + DZ * l + DX * h), new V3(hh, 2.2, hl), yaw); };
      for (const hz of HZS) for (const form of ['kid', 'squid', 'kid with a Dash Pellet every 0.5 s', 'kid rolling its Twinfires']) {
        const dash = form.includes('Dash'), roll = form.includes('roll'); if (dash) V.setSub('dash'); V.setWeapon(roll ? 'twins' : w0);
        DT = 1 / hz; let n = 0, through = 0, over = 0, inS = 0, mxw = 0; const bad = [], cap = (PLAYER.runSpeed * (form === 'squid' ? 2 : dash || roll ? 6 : 1) + 1.4) * DT + 0.02 + PLAYER.runSpeed * DT;
        for (const W of [1.2, 1.8, 2.6, 3.4]) for (const r of [2.1, 1.2]) for (const from of [1, -1]) for (const lat of [-1, 0, 1]) for (const lean of [0, 0.6]) for (const drift of [0, 1.4]) for (const shut of drift ? [false, true] : [false]) for (const o of [0, 0.4]) {
          const RR = Math.sqrt(r * r - (0.8 - 0.85 * r) ** 2) + RAD; if (W / 2 - RAD + o > RR - 0.1) continue;   // (o: the bubble's middle that far across; it still fills the lane)
          const half = W / 2, hs = lat * (half - RAD - 0.002), l0 = -from * (r + RAD + 0.15); n++;
          park(); clear(); put(cx + DX * l0 - DZ * hs, gy + 0.02, cz + DZ * l0 + DX * hs);
          for (const [i, k] of [[0, 1], [1, -1]]) set(WL[i], 0, k * (half + 0.3), 9, 0.3); if (shut) set(WL[2], l0 - from * (1 + RAD + 0.3), 0, 0.3, half);
          for (let i = 0; i < 4; i++) tick(); V.pos.set(cx + DX * l0 - DZ * hs, gy + 0.002, cz + DZ * l0 + DX * hs); V.vel.set(0, 0, 0);
          const w = mk(cx - DZ * o, gy + 0.85 * r, cz + DX * o, r); w.vel.set(-from * DX * drift, 0, -from * DZ * drift); const pp = V.pos.clone(); let past = -9, worst = 0, ins = false;
          const lx = DX * from * Math.cos(lean) - DZ * (lat || 1) * Math.sin(lean), lz = DZ * from * Math.cos(lean) + DX * (lat || 1) * Math.sin(lean);
          for (let i = 0; i < 3 / DT; i++) { stop(); it.move.set(lx, 0, lz); it.squid = form === 'squid'; if (dash) { it.sub = Math.floor(i * DT / 0.25) % 2 === 0; V.ink = 100; } if (roll) { it.fire = i > 3; it.jump = Math.floor(i * DT / 0.1) % 3 === 1; V.ink = 100; } w.life = 60; pp.copy(V.pos); tick(); worst = Math.max(worst, Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z)); ins = ins || middleIn(); past = Math.max(past, from * ((V.pos.x - w.pos.x) * DX + (V.pos.z - w.pos.z) * DZ)); }
          w.dead = true; mxw = Math.max(mxw, worst); if (past > 0) through++; if (ins) inS++; if (worst > cap) over++;
          if (past > 0 || ins || worst > cap) bad.push({ W, r, o, from, lat, lean, drift, shut, past: r2(past), worst: r2(worst), ins });
        }
        R(`walls ${hz} Hz: a ${form} pressing for 3 s into a bubble that fills a walled lane (1.2 to 3.4 m wide): never past its middle, let alone out on the far side`, !through && !inS && !over, { n, through, inSolid: inS, over, worst: r2(mxw), cap: r2(cap), bad: bad.slice(0, 8) });
      }
      park();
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
