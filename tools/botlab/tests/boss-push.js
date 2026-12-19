// [b5-caldera] fix round A5.1: HULLBREAKER's body never moves anybody off their floor into a stage hazard or over an edge.
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js tools/botlab/run.sh tools/botlab/page.cjs
//   (PAGE_ARGS='only=east,south,shore,mid,ram,collar,hook'; on any other boss stage only 'hook' runs)
// The boss's brain is replaced by a scripted walk (no moves, no hazards) so the push itself is what is measured: the local
// player is parked and the body walks past it and into it, at a walk (3 m/s) and a charge (14 m/s), at several offsets.
// east   Highmark's north causeway, its east edge (review 5's bosslava: 9 squad bots shoved over it into the lava in one
//        round): the kid 0.3 m inside the edge; the body passes at 1.0 / 1.75 / 2.5 m from it and walks straight at it.
//        Never in the lava, the floor under its centre never lower than 0.5 m below the causeway, standing on it at the end.
// south  the south causeway's west edge by its south end, where it meets the shore (review 5's deaths at (-6.2, -21.7)).
// shore  the shore's coping north of the Lakefront (the lava to the north of it), the body walking west along the shore.
// mid    the middle of the causeway: the push still works (the kid moved at least 0.5 m, never left inside the body's push
//        circle by more than 0.05 m after a frame) — the rule did not switch the push off.
// collar the Socket Collar's jump edge (review 5, a squad bot hopping 5.25-8.25 s at (-7.9, 1.3, -11.2) toward the node
//        (-8.25, 2.3, -11.5) on Organ L's base, inside a pipe's reach): no valid nav node within 0.35 m of it or its twin,
//        and a bot there (and at the twin) with a goal past the Organ is 2.5 m on within 5 s (3 weapons each).
// ram    the charge's ram (bosslava at f15ba59c: a charger bowled 10.6 m/s off the south causeway's west edge into the lava):
//        the kid 0.3 m inside the north causeway's east edge / the south causeway's west edge, a charge lane 1.0 / 2.0 m
//        beside it (bowled toward the edge): never in the lava, never over the edge; in the middle of the causeway the ram
//        still bowls the kid aside (moved ≥ 2 m).
// hook   stageMods pushOk: no module answering = true (the push as ever on every other stage); on Highmark the lava's
//        answers for a spot on the causeway (true) and one over the lava (false).
(async () => {
  const g = window.__inkwave, G = window.__G, m = g.match, L = G.level, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const THREE = await import('three'), V3 = THREE.Vector3, r2 = (v) => Math.round(v * 100) / 100;
  const { PLAYER } = await import('./src/config.js');
  const { FLOOR_BODY } = await import('./src/boss/bossNav.js');
  const only = (/only=([\w,]+)/.exec(String(window.__pageArgs || '')) || [])[1]?.split(',') || null, want = (k) => !only || only.includes(k);
  const boss = G.boss || window.__G.boss, S = m.stage, Lv = m.lava, cal = g.mapDef?.id === 'caldera';
  R('a boss match', m.mode === 'boss' && !!boss, { map: g.mapDef?.id, lava: !!Lv });
  if (!boss) return out;
  g.debug.freeze();
  const step = (n = 1) => { for (let i = 0; i < n; i++) { if (m.state === 'playing' && m.time < 120) m.time = 150; g.debug.step(1000 / 60); } };   // (the round never runs out under the scenes)
  // the intro first (the push is live from the round's start)
  for (let i = 0; i < 12 * 60 && (m.state !== 'playing' || !boss.visible || boss.anim); i++) step();
  const idle = function () { const it = this.a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
  const me = m.local;
  const park = (except) => { for (const a of m.actors) { if (a === except || a === me) continue; if (a.bot) a.bot.update = idle; const pd = L.spawnPads[a.team]; a.pos.set(pd.x + (a.slot || 0) * 0.9, pd.y + 0.05, pd.z); a.vel.set(0, 0, 0); } };
  park(null);
  if (me.bot) me.bot.update = idle;
  // the scripted boss: a straight walk from p0 to p1 at v m/s (yaw along it), then it stands
  const brain = boss.brain, real = brain.update;
  let walk = null;
  brain.update = function (dt) {
    const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.move = null; b.stunned = false; b.invuln = true;
    const px = b.pos.x, pz = b.pos.z;
    if (walk) {
      const dx = walk.x1 - b.pos.x, dz = walk.z1 - b.pos.z, d = Math.hypot(dx, dz), s = Math.min(d, walk.v * dt);
      if (d > 1e-3) { b.pos.x += (dx / d) * s; b.pos.z += (dz / d) * s; b.yaw = Math.atan2(dx, dz); }
    }
    b.pos.y = 1.2;
    if (dt > 0) b.vel.set((b.pos.x - px) / dt, 0, (b.pos.z - pz) / dt);
  };
  const putMe = (x, z) => {
    if (!me.alive) me.respawn();
    me.hp = PLAYER.hp; me.invuln = 99; me.form = 'kid'; me.climbing = false; me.superJumpState = null;
    const it = me.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false;
    me.pos.set(x, L.groundHeight(x, z, 4) + 0.02, z); me.vel.set(0, 0, 0); me.grounded = false;
    step(10);
  };
  const edgeAt = (x0, z, dx, top) => { let x = x0; while (Math.abs(x - x0) < 12 && L.groundHeight(x + dx * 0.05, z, top + 0.3) > top - 0.3) x += dx * 0.05; return x; };
  // one pass: boss from (x0, z0) to (x1, z1) at v; the kid's worst moment
  const pass = (kx, kz, x0, z0, x1, z1, v) => {
    putMe(kx, kz);
    const floor0 = me.pos.y;
    boss.pos.set(x0, 1.2, z0); boss.yaw = Math.atan2(x1 - x0, z1 - z0);
    walk = { x1, z1, v };
    const T = Math.hypot(x1 - x0, z1 - z0) / v + 1.5;
    let lava = false, died = false, lowest = Infinity, maxMove = 0, deepest = 0, nearest = Infinity, frames = 0;
    for (let f = 0; f < T * 60; f++) {
      step();
      frames++;
      if (!me.alive) { died = true; break; }
      if (Lv && Lv.under(me.pos)) lava = true;
      const gh = L.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.4);
      lowest = Math.min(lowest, gh - floor0);
      maxMove = Math.max(maxMove, Math.hypot(me.pos.x - kx, me.pos.z - kz));
      const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw);
      for (const b of FLOOR_BODY) { const d = Math.hypot(me.pos.x - (boss.pos.x + s * b.z), me.pos.z - (boss.pos.z + c * b.z)); nearest = Math.min(nearest, d - b.r); deepest = Math.max(deepest, b.r + 0.75 - d); }
    }
    walk = null;
    const endFloor = L.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.4);
    return { kid: [r2(kx), r2(kz)], boss: [[r2(x0), r2(z0)], [r2(x1), r2(z1)]], v, lava, died, lowest: r2(lowest), endAt: [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)], endFloor: r2(endFloor - floor0), grounded: me.grounded, maxMove: r2(maxMove), deepest: r2(deepest), nearestBody: r2(nearest) };
  };
  const safe = (r) => !r.lava && !r.died && r.lowest >= -0.5 && r.endFloor >= -0.5;

  if (cal && want('east')) {
    const rows = [];
    for (const kz of [14.5, 17.5, 20.5]) {
      const ex = edgeAt(0, kz, 1, 1.2), kx = ex - 0.3;
      for (const v of [3, 14]) {
        for (const off of [1.0, 1.75, 2.5]) rows.push(pass(kx, kz, kx - off, kz - 8, kx - off, kz + 8, v), pass(kx, kz, kx - off, kz + 8, kx - off, kz - 8, v));
        rows.push(pass(kx, kz, kx - 8, kz, kx - 0.5, kz, v));   // straight at it, the body's front up to the edge
      }
      rows.at(-1).edge = r2(ex);
    }
    const bad = rows.filter((r) => !safe(r));
    R('east: the kid parked at the north causeway\'s east edge (0.3 m in) while the body walks past (1.0 / 1.75 / 2.5 m off) and into it, at 3 and 14 m/s: never in the lava, never over the edge', bad.length === 0, { n: rows.length, bad, sample: rows.slice(0, 4), moved: rows.filter((r) => r.maxMove > 0.5).length });
  }
  if (cal && want('south')) {
    const rows = [];
    for (const kz of [-21.8, -19.5, -16.5]) {
      const ex = edgeAt(0, kz, -1, 1.2), kx = ex + 0.3;
      for (const v of [3, 14]) {
        for (const off of [1.0, 1.75, 2.5]) rows.push(pass(kx, kz, kx + off, kz + 8, kx + off, Math.max(kz - 8, -25), v), pass(kx, kz, kx + off, Math.max(kz - 8, -25), kx + off, kz + 8, v));
        rows.push(pass(kx, kz, kx + 8, kz, kx + 0.5, kz, v));
      }
      rows.at(-1).edge = r2(ex);
    }
    const bad = rows.filter((r) => !safe(r));
    R('south: the kid parked at the south causeway\'s west edge by its south end (0.3 m in) while the body walks past and into it: never in the lava, never over the edge', bad.length === 0, { n: rows.length, bad, sample: rows.slice(0, 4), moved: rows.filter((r) => r.maxMove > 0.5).length });
  }
  if (cal && want('shore')) {
    const rows = [];
    for (const kx of [-7.5, -10.5, -13.5]) {
      // the shore's north edge (the coping): the last floor going north from the Lakefront
      let z = -25; while (z < -18 && L.groundHeight(kx, z + 0.05, 2) > 0.9) z += 0.05;
      const kz = z - 0.3;
      for (const v of [3, 14]) for (const off of [1.0, 1.75, 2.5]) rows.push(pass(kx, kz, kx + 8, kz - off, kx - 8, kz - off, v), pass(kx, kz, kx - 8, kz - off, kx + 8, kz - off, v));
      rows.at(-1).edge = r2(z);
    }
    const bad = rows.filter((r) => !safe(r));
    R('shore: the kid parked on the shore\'s north coping (0.3 m in, the lava north of it) while the body walks west and east past it: never in the lava, never over the edge', bad.length === 0, { n: rows.length, bad, sample: rows.slice(0, 4), moved: rows.filter((r) => r.maxMove > 0.5).length });
  }
  if (cal && want('mid')) {
    const rows = [];
    const kx = 0, kz = 17;
    for (const v of [3, 14]) for (const off of [0, 0.8, 1.6]) rows.push(pass(kx, kz, kx + off, kz - 8, kx + off, kz + 6, v));
    const bad = rows.filter((r) => !safe(r) || r.maxMove < 0.5 || r.deepest > 0.05);
    R('mid: in the middle of the causeway the body still pushes the kid out (moved ≥ 0.5 m, never left deeper than 0.05 m inside its push circle after a frame)', bad.length === 0, { bad, rows });
  }
  if (cal && want('ram')) {
    const { chargeTime } = await import('./src/boss/bossHazards.js');
    // one charge along z at x = lx, from z0 to z0 + 20, its ram reaching the kid; returns the kid's worst moment
    const ram = (kx, kz, lx) => {
      putMe(kx, kz);
      const floor0 = me.pos.y;
      boss.pos.set(lx, 1.2, kz - 30);   // (the body itself out of the way: the ram is the move's hazard)
      const p = { x: lx, y: 1.2, z: kz - 10, yaw: 0, L: 20, wall: 0, v: 14, stun: 1 };
      const m0 = { id: 'charge', t0: +(boss.bt + 0.02).toFixed(3), d: [0.2, chargeTime(p), 1.0], p };
      boss.hz.add(m0);
      let lava = false, died = false, lowest = Infinity, maxMove = 0, hit = false;
      for (let f = 0; f < 3 * 60; f++) {
        step();
        if (!me.alive) { died = true; break; }
        if (me.vel.y > 5) hit = true;
        if (Lv && Lv.under(me.pos)) lava = true;
        lowest = Math.min(lowest, L.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.4) - floor0);
        maxMove = Math.max(maxMove, Math.hypot(me.pos.x - kx, me.pos.z - kz));
      }
      const i = boss.hz.moves.indexOf(m0); if (i >= 0) boss.hz.moves.splice(i, 1);
      const endFloor = L.groundHeight(me.pos.x, me.pos.z, me.pos.y + 0.4);
      return { kid: [r2(kx), r2(kz)], lane: r2(lx), hit, lava, died, lowest: r2(lowest), endAt: [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)], endFloor: r2(endFloor - floor0), maxMove: r2(maxMove) };
    };
    const rows = [];
    for (const kz of [14.5, 17.5, 20.5]) { const kx = edgeAt(0, kz, 1, 1.2) - 0.3; for (const off of [1.0, 2.0]) rows.push(ram(kx, kz, kx - off)); }
    for (const kz of [-19.5, -16.5, -13.5]) { const kx = edgeAt(0, kz, -1, 1.2) + 0.3; for (const off of [1.0, 2.0]) rows.push(ram(kx, kz, kx + off)); }
    const mid = [ram(0, 17, 1.0), ram(0, 17, -1.0)];
    const bad = rows.filter((r) => !safe(r) || !r.hit), badMid = mid.filter((r) => !safe(r) || !r.hit || r.maxMove < 2);
    R('ram: the charge\'s ram bowls a kid at the causeways\' edges (0.3 m in, lane 1.0 / 2.0 m beside it) toward the lava: never in it, never over the edge; mid-causeway it still bowls the kid ≥ 2 m aside', bad.length === 0 && badMid.length === 0, { n: rows.length, bad, badMid, rows, mid });
  }
  if (want('hook') && S && typeof S.pushOk !== 'function') R('hook: stageMods pushOk exists', false, { pushOk: typeof S.pushOk });   // (before round A5)
  else if (want('hook')) {
    const none = { h: { pushOk: [] } };
    const bare = S ? S.pushOk.call(none, me, 0, 0) : true;   // (no StageRun at all: boss.js never asks)
    const info = { bareNoModule: bare, stage: !!S, hooks: S ? S.h.pushOk.length : 0 };
    let ok = bare === true;
    if (cal) {
      putMe(0, 17);
      info.onCauseway = S.pushOk(me, 0.5, 17);
      info.overLava = S.pushOk(me, 7.0, 17);
      info.offEdge = S.pushOk(me, edgeAt(0, 17, 1, 1.2) + 0.2, 17);
      ok = ok && info.hooks === 1 && info.onCauseway === true && info.overLava === false && info.offEdge === false;
    } else ok = ok && info.hooks === 0;
    R('hook: stageMods pushOk — no module answering: true (the push as ever); Highmark: on the causeway true, over the lava / past the edge false', ok, info);
  }
  brain.update = real;
  if (cal && want('collar')) {
    const N = G.nav, rows = [];
    const near = (x, y, z) => N.nodes.filter((n) => N.valid[n.id] && Math.hypot(n.x - x, n.z - z) < 0.35 && Math.abs(n.y - y) < 0.3).map((n) => [n.x, r2(n.y), n.z]);
    const nodes = { L: near(-8.25, 2.3, -11.5), R: near(8.25, 2.3, 11.5), cut: Lv?.W?.navInBody || null, bodyCuts: Lv?.W?.bodyCuts ?? null };
    // the bot runs: the boss held out of play (no push, no target)
    brain.update = function (dt) { const b = this.b; b.bt += dt; b.visible = false; b.move = null; b.pos.set(0, -30, 0); };
    const bot = m.actors.find((a) => a.bot && a !== me), b = bot.bot;
    park(bot);
    for (const tw of [1, -1]) for (const w of ['brolly', 'shooter', 'roller']) {
      const sx = -7.98 * tw, sz = -11.2 * tw, gx = -12.5 * tw, gz = -8.5 * tw;
      G.projectiles.clear(); G.subs?.clear?.(); G.specials?.clear?.();
      if (!bot.alive) bot.respawn();
      bot.hp = PLAYER.hp; bot.invuln = 99; bot.ink = PLAYER.inkMax; bot.form = 'kid'; bot.climbing = false; bot.superJumpState = null;
      delete b.update; delete b._pickPaintGoal; delete b._bossGoal;
      bot.setWeapon(w); b.reset(); b.setDifficulty('normal');
      bot.pos.set(sx, 1.32, sz); bot.vel.set(0, 0, 0); bot.grounded = false;
      // (its Boss Battle goal, as review 5's bot had: (-12.5, 1.4, -8.5) past the Organ, re-picked every 3 s)
      b._bossGoal = b._pickPaintGoal = function () { this.goalTimer = 3; this._pathTo(new V3(gx, L.groundHeight(gx, gz, 6), gz), 0.8); };
      b.mode = 'boss'; b.goalTimer = 0; b.path = null;
      let outAt = null, maxY = 0;
      const trail = [];
      for (let f = 0; f < 8 * 60 && outAt === null; f++) { step(); maxY = Math.max(maxY, bot.pos.y); if (f % 6 === 0) trail.push([r2(f / 60), r2(bot.pos.x), r2(bot.pos.y), r2(bot.pos.z), bot.grounded ? 'g' : 'a', bot.form]); if (Math.hypot(bot.pos.x - sx, bot.pos.z - sz) > 2.5 || bot.superJumpState) outAt = r2(f / 60); }
      const P = (b.path || []).slice(0, 6).map((id) => { const n = N.nodes[id?.id ?? id]; return n ? [n.x, r2(n.y), n.z] : id; });
      rows.push({ tw, w, outAt, at: [r2(bot.pos.x), r2(bot.pos.y), r2(bot.pos.z)], jumped: !!bot.superJumpState, mode: b.mode, pi: b.pi, path: P, maxY: r2(maxY), trail: trail.slice(0, 20) });
      delete b._pickPaintGoal; delete b._bossGoal;
    }
    brain.update = real;
    const bad = rows.filter((r) => r.outAt === null || r.outAt > 5 || r.jumped);
    R('collar: no valid nav node inside Organ L\'s / R\'s pipes by the Socket Collar (the nudged (∓8.25, 2.3, ∓11.5)), and a bot on the collar there heading past the Organ is 2.5 m on within 5 s on foot (3 weapons, both twins)', !nodes.L.length && !nodes.R.length && bad.length === 0, { nodes, bad, rows });
  }
  return out;
})();
