// [b5-caldera] fix round A5.1: HULLBREAKER's body never moves anybody off their floor into a stage hazard or over an edge.
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js tools/botlab/run.sh tools/botlab/page.cjs
//   (PAGE_ARGS='only=east,south,shore,mid,ram,collar,hook,mac,ease'; 'prop' only when named: fix round A6.3, below; on any
//   other boss stage only 'hook' and 'ease' (its open floor) run)
// The boss's brain is replaced by a scripted walk (no moves, no hazards) so the push itself is what is measured: the local
// player is parked and the body walks past it and into it, at a walk (3 m/s) and a charge (14 m/s), at several offsets.
// east   Highmark's north causeway, its east edge (review 5's bosslava: 9 squad bots shoved over it into the lava in one
//        round): the kid 0.3 m inside the edge; the body passes at 1.0 / 1.75 / 2.5 m from it and walks straight at it.
//        Never in the lava, the floor under its centre never lower than 0.5 m below the causeway, standing on it at the end.
// south  the south causeway's west edge by its south end, where it meets the shore (review 5's deaths at (-6.2, -21.7)).
// shore  the shore's coping north of the Lakefront (the lava to the north of it), the body walking west along the shore.
// mid    the middle of the causeway: the push still works (the kid moved at least 0.5 m; the body walks into it from outside,
//        so it is never left inside the body's push circle by more than 0.05 m after a frame) — the rule did not switch the
//        push off.
// ease   fix round A6.4: a kid found 0.1 to 2.2 m deep in the body is eased out, never thrown (its own block below).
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
  if (want('ease')) await EASE_();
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
  // (mac runs by default; prop only on request: only=prop — it is long)
  if (cal && (want('mac') || (only && only.includes('prop')))) await A63();
  return out;

  // [b5-caldera] fix round A6.4 (the lead's ruling: the push eases a body out, it never throws it metres in one frame). The kid
  // is put 0.1, 0.5, 1.0, 1.6 and 2.2 m deep in each of the body's three push circles (on six sides) and in each overlap of
  // two (nine places across it), the boss standing / walking 3.3 m/s / turning 1.75 rad/s either way / charging 14 m/s:
  //   open   on open floor (caldera: the north causeway's middle; any other boss stage: the roomiest spot of the boss's ground)
  //   edge   the kid 0.4 m inside the north causeway's east edge, the boss facing along it / at the lava / away from it
  //   block  the kid 0.5 m off the Pour Floor's block's east face, the boss facing it / along it / away from it
  // Every frame of the first 1.2 s, of the whole push (all of _pushActors): the move at most what a circle the kid is in
  // moved along it + BOSS_PUSH_EASE x dt (+ 0.02 m); never two frames running opposite ways (over 0.1 m each, dot < -0.5);
  // the depth (to the nearest point of the circles' common outline) never growing over a frame whose way out was not
  // refused (1 cm of slack; up to 0.05 m, 'mid's line, it is a body in contact, not one inside); never left on a spot the stage refused or with its middle in a solid; and out within depth / EASE + 0.15 s of
  // frames that were not refused.
  async function EASE_() {
    const EASE = (await import('./src/config.js')).BOSS_PUSH_EASE || 8, nav = boss.nav, C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]), _p = new V3();
    const world = (w, u) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw); return [boss.pos.x + s * w + c * u, boss.pos.z + c * w - s * u]; };
    // the depth in the union, by brute force: the nearest of 720 rim points of each circle that no other circle covers
    const rim = []; C0.forEach(([z, r], i) => { for (let k = 0; k < 720; k++) { const t = (k * Math.PI) / 360, w = z + Math.cos(t) * r, u = Math.sin(t) * r; if (C0.every(([z2, r2_], j) => j === i || Math.hypot(w - z2, u) >= r2_ - 1e-9)) rim.push([w, u]); } });
    const local = (x, z) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), dx = x - boss.pos.x, dz = z - boss.pos.z; return [dx * s + dz * c, dx * c - dz * s]; };
    const depthL = (w, u) => { if (C0.every(([z, r]) => Math.hypot(w - z, u) >= r)) return 0; let b = Infinity; for (const q of rim) b = Math.min(b, Math.hypot(q[0] - w, q[1] - u)); return b; };
    const places = [];
    C0.forEach(([z, r], i) => { for (const d of [0.1, 0.5, 1.0, 1.6, 2.2]) for (let k = 0; k < 6; k++) { const t = ((k + 0.25) * Math.PI) / 3, w = z + Math.cos(t) * (r - d), u = Math.sin(t) * (r - d); places.push({ in: 'circle ' + i, w, u }); } });
    for (const [i, j] of [[0, 1], [1, 2]]) {
      const [z1, r1] = C0[i], [z2, r2_] = C0[j], l = z2 - z1, t = (l * l + r1 * r1 - r2_ * r2_) / (2 * l), h = Math.sqrt(r1 * r1 - t * t);
      for (const f of [-0.95, -0.7, -0.45, -0.2, 0.02, 0.2, 0.45, 0.7, 0.95]) places.push({ in: 'overlap ' + i + j, w: z1 + t, u: f * h });
    }
    const motions = [['stand', 0, 0], ['walk', 3.3, 0], ['turn', 0, 1.75], ['turn', 0, -1.75], ['charge', 14, 0]];
    let mot = motions[0];
    const upd0 = brain.update;
    brain.update = function (dt) { const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.move = null; b.stunned = false; b.invuln = true; const v = mot[1]; b.pos.x += Math.sin(b.yaw) * v * dt; b.pos.z += Math.cos(b.yaw) * v * dt; b.yaw += mot[2] * dt; b.vel.set(Math.sin(b.yaw) * v, 0, Math.cos(b.yaw) * v); b.turn = mot[2]; };
    // what one frame's push did to the kid
    const push0 = boss._pushActors, S0 = S?.pushOk; let F = null, asks = null, prevC = null;
    if (S) S.pushOk = function (a, x, z, vx, vz) { const v = S0.call(this, a, x, z, vx, vz); if (asks && a === me && vx !== undefined) asks.push([x, z, !!v]); return v; };
    boss._pushActors = function (dt) {
      const C = C0.map(([z]) => world(z, 0)), x0 = me.pos.x, z0 = me.pos.z, before = depthL(...local(x0, z0)), at = C.map(([x, z], i) => Math.hypot(x0 - x, z0 - z) < C0[i][1]);
      asks = [];
      push0.call(this, dt);
      const mx = me.pos.x - x0, mz = me.pos.z - z0, len = Math.hypot(mx, mz);
      let ap = 0; if (prevC && len > 1e-6) C.forEach(([x, z], i) => { const dx = x - prevC[i][0], dz = z - prevC[i][1]; if (at[i] && Math.hypot(dx, dz) < 0.5) ap = Math.max(ap, (dx * mx + dz * mz) / len); });
      F = { before, after: depthL(...local(me.pos.x, me.pos.z)), m: [mx, mz], len, bound: ap + EASE * dt, no: asks.some((q) => !q[2]), spot: len < 1e-6 || !asks.length || asks.some((q) => q[2] && Math.hypot(q[0] - me.pos.x, q[1] - me.pos.z) < 1e-6) };
      prevC = C; asks = null;
    };
    const one = (site, K, yaw, P, mo) => {
      mot = motions[0];
      if (!me.alive) me.respawn();
      me.hp = PLAYER.hp; me.invuln = 99; me.form = 'kid'; me.climbing = false; me.superJumpState = null; me.vel.set(0, 0, 0);
      const y0 = L.groundHeight(K[0], K[1], 2.5 + (cal ? 0 : boss.pos.y));
      boss.yaw = yaw; boss.pos.set(0, cal ? 1.2 : y0, 0); { const [x, z] = world(P.w, P.u); boss.pos.x = K[0] - x; boss.pos.z = K[1] - z; }
      const pd = L.spawnPads[me.team]; me.pos.set(pd.x + 3, pd.y + 0.05, pd.z);
      const bx = boss.pos.x, bz = boss.pos.z; step(2); boss.pos.x = bx; boss.pos.z = bz; boss.yaw = yaw;
      me.pos.set(K[0], y0 + 0.01, K[1]); me.vel.set(0, 0, 0); me.grounded = true; mot = mo;
      const d0 = depthL(P.w, P.u), r = { site, in: P.in, at: [r2(P.w), r2(P.u)], mo: mo[0] + (mo[2] < 0 ? '-' : ''), yaw: r2(yaw), d0: r2(d0), far: 0, fro: 0, grew: 0, spot: 0, solid: 0, lava: false, open: 0, no: 0, max: 0, over: 0, out: null };
      let last = null; const trail = [];
      for (let f = 0; f < 72; f++) {
        step();
        if (!me.alive || (Lv && Lv.under(me.pos))) { r.lava = true; break; }
        if (F.before <= 1e-3 && F.len < 1e-6) { if (r.out === null) r.out = f; last = null; if (f > 40) break; continue; }
        if (trail.length < 24) trail.push([f, r2(F.before), r2(F.after), F.m.map(r2), r2(F.bound), F.no ? 'no' : '']);
        r.max = Math.max(r.max, r2(F.len)); r.over = Math.max(r.over, r2(F.len - F.bound));
        if (F.len > F.bound + 0.02) r.far++;
        if (last && last.len > 0.1 && F.len > 0.1 && (last.m[0] * F.m[0] + last.m[1] * F.m[1]) / (last.len * F.len) < -0.5) r.fro++;
        if (!F.no && F.after > 0.05 && F.after > (last ? last.after : d0) + 0.01) { r.grew++; (r.grewAt ||= []).push([f, r2(last ? last.after : d0), r2(F.after)]); }
        if (!F.spot) r.spot++;
        if (L.pointInside(_p.set(me.pos.x, me.pos.y + 0.3, me.pos.z), 0)) r.solid++;
        if (r.out === null) { if (F.after <= 0.01) r.out = f + 1; else if (F.no) r.no++; else r.open++; }
        last = F;
      }
      r.late = r.open / 60 > d0 / EASE + 0.15;
      if (r.far || r.fro || r.grew || r.spot || r.solid || r.lava || r.late) r.trail = trail;
      return r;
    };
    const sites = [];
    if (cal) {
      const ex = edgeAt(0, 17.5, 1, 1.2);
      sites.push(['open', [0, 17], [0.3], places], ['edge', [ex - 0.4, 17.5], [0, Math.PI / 2, -Math.PI / 2], places.filter((_, i) => i % 3 === 0)], ['block', [5.5, 3.0], [0, Math.PI / 2, -Math.PI / 2], places.filter((_, i) => i % 3 === 1)]);
    } else {
      // (the roomiest spot of the boss's ground: its home on calamari has walls 2.6 m to either side, and a kid the boss presses
      // against a wall is not on open floor)
      let K = null, room = 0;
      for (const i of nav.planIds) { const [x, z] = nav.xz(i), c = Math.min(nav.wallClear(x, z), nav.floorClear(x, z)); if (c > room) { room = c; K = [x, z]; } }
      boss.pos.y = nav.floorAt(K[0], K[1]); sites.push(['open', K, [0.3], places]);
    }
    const siteArg = (/site=([\w,]+)/.exec(String(window.__pageArgs || '')) || [])[1]?.split(',') || null;   // ('only=ease;site=edge': that site alone)
    for (const [site, K, yaws, PL] of sites) {
      if (siteArg && !siteArg.includes(site)) continue;
      const rows = [];
      for (const yaw of yaws) for (const mo of motions) for (const P of PL) rows.push(one(site, K, yaw, P, mo));
      const n = (k) => rows.filter((r) => r[k]).length, bad = rows.filter((r) => r.trail), outs = rows.filter((r) => r.out !== null).map((r) => r.out / 60);
      const by = {}; for (const r of rows) { const b = (by[r.mo] ||= { n: 0, far: 0, fro: 0, grew: 0, late: 0, stay: 0, max: 0, outMax: 0 }); b.n++; for (const k of ['far', 'fro', 'grew', 'late']) if (r[k]) b[k]++; if (r.out === null) b.stay++; else b.outMax = Math.max(b.outMax, r2(r.out / 60)); b.max = Math.max(b.max, r.max); }
      bad.sort((a, b) => b.max - a.max);
      R(`ease (${site}): a kid found inside the boss's body is eased out: no move over the bound, never to and fro, never deeper, never onto a refused spot or into a solid, out within depth / ${EASE} + 0.15 s unrefused`, bad.length === 0, { n: rows.length, at: K.map(r2), runsWith: { overTheBound: n('far'), toAndFro: n('fro'), deeper: n('grew'), badSpot: n('spot'), inSolid: n('solid'), lava: n('lava'), late: n('late') }, longestMove: Math.max(...rows.map((r) => r.max)), mostOverTheBound: Math.max(...rows.map((r) => r.over)), slowestOut: r2(Math.max(0, ...outs)), refusedSome: rows.filter((r) => r.no).length, stillInAt1_2s: rows.filter((r) => r.out === null).map((r) => [r.in, r.at, r.mo, r.yaw, r.no]).slice(0, 40), by, bad: bad.slice(0, 6) });
    }
    boss._pushActors = push0; if (S) S.pushOk = S0; brain.update = upd0; mot = motions[0];
  }

  // [b5-caldera] fix round A6.3 (the lead's sharpened rule: the boss's body — push, slide, ram — never leaves a body where it
  // then goes off its floor). Two scenes, each run twice: with the boss's body, and as the control with the body switched
  // off (no push, no ram; the same boss motion, actor and intent). A lava death counts against the rule only when the
  // control does not have it.
  // mac   the Mac mini's place (bosslava JOB-43 run 10, Inky Vee at t 116.4: carried 3.7-5.7 m/s over the 1.2 m floor
  //       into the Pour Floor's block — top 1.8, x/z within ±5 — by its NE corner, then down through the island into the
  //       lava) and its twin on the north face (bosslava-trace: Tako): the body by the face, the boss walking at it or
  //       turning beside it, pressing it into the block; kid / squid, the kid / a bot (96 pairs)
  // prop  the property scene: `n` (400) seeded placements (seed printed; PAGE_ARGS 'only=prop,seed=6303,from=0,n=400') of
  //       the boss in each of its moves in turn (walk, turn, charge, sweep, slam, barrage, frenzy; phase 2-3) and one actor
  //       (a bot or the kid; kid or squid form; standing, walking along the edge, walking at the edge — a bot as far as its
  //       own edge guard lets it, the kid as far as a 0.6 m look ahead lets it) placed 0.25-3 m inside a lava edge of the
  //       boss's ground (a floor cell of the 1.2 / 1.8 tiers with the lava below beside it, within 4.5 m of its plan),
  //       the boss 2.3-5 m off (a charge 5-10 m), 3 s each
  async function A63() {
    const nav = boss.nav, brain = boss.brain, realUpd = brain.update, realPush = boss._pushActors, realHurt = boss.hz._hurtLocal;
    const args = String(window.__pageArgs || ''), num = (k, d) => { const v = (new RegExp(k + '=(\\d+)').exec(args) || [])[1]; return v === undefined ? d : +v; };
    const seed = num('seed', 6303), from = num('from', 0), count = num('n', 400);
    const mb32 = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const { rng } = await import('./src/core/ctx.js');
    const _q = new V3();
    const floorAt = (x, z) => { const gh = L.groundHeight(x, z, 2.5); return gh > 1.1 && gh < 1.9 && !(Lv && Lv.covers(x, z, gh, 0)) && !L.pointInside(_q.set(x, gh + 0.5, z), 0) ? gh : null; };
    const lowAt = (x, z) => { const gh = L.groundHeight(x, z, 2.5); return !(gh > 0.6) || (Lv && Lv.covers(x, z, gh, 0)); };
    const bot = m.actors.find((a) => a.bot && a !== me), B = bot.bot;
    const idleBots = () => { for (const a of m.actors) { if (a === me || a === bot) continue; if (a.bot) a.bot.update = idle; const pd = L.spawnPads[a.team]; a.pos.set(pd.x + (a.slot || 0) * 0.9, pd.y + 0.05, pd.z); a.vel.set(0, 0, 0); } };
    const parkActor = (a) => { const pd = L.spawnPads[a.team]; a.pos.set(pd.x + 3, pd.y + 0.05, pd.z); a.vel.set(0, 0, 0); };
    // the actor: placed, its form, and what it is asked to do each frame
    const steerVec = new V3();
    const setup = (A, kind, sq, beh, tx, tz, nx, nz) => {
      const a = kind === 'bot' ? bot : me, other = kind === 'bot' ? me : bot;
      parkActor(other); if (other === bot) B.update = idle;
      if (!a.alive) a.respawn();
      a.hp = PLAYER.hp; a.invuln = 99; a.ink = PLAYER.inkMax; a.form = 'kid'; a.climbing = false; a.superJumpState = null;
      a.pos.set(A[0], L.groundHeight(A[0], A[1], 2.5) + 0.02, A[1]); a.vel.set(0, 0, 0); a.grounded = false;
      const want = () => beh === 'along' ? steerVec.set(tx, 0, tz) : beh === 'at' ? steerVec.set(-nx, 0, -nz) : steerVec.set(0, 0, 0);
      if (kind === 'bot') {
        delete B.update; delete B._steer; B.reset(); B.setDifficulty('normal'); B.mode = 'boss';
        const st0 = Object.getPrototypeOf(B)._steer;
        B._steer = function () { this.a.intent.squid = sq; return beh === 'stand' ? st0.call(this, 1 / 60).set(0, 0, 0) : want().clone(); };
        me.bot && (me.bot.update = idle);
      } else {
        a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.sub = a.intent.jump = a.intent.special = false; a.intent.squid = sq;
      }
      return { a, drive: kind === 'bot' ? null : () => {
        const it = a.intent; it.squid = sq; it.fire = it.sub = it.jump = it.special = false;
        const w = want(); let ok = true;
        if (beh === 'at') { const look = 0.6 + Math.hypot(a.vel.x, a.vel.z) * 0.17; if (lowAt(a.pos.x + w.x * look, a.pos.z + w.z * look) || lowAt(a.pos.x + w.x * 0.45, a.pos.z + w.z * 0.45)) ok = false; }
        it.move.set(ok ? w.x : 0, 0, ok ? w.z : 0);
      } };
    };
    // the edges: floor cells of the boss's tiers with the lava below beside them, within 4.5 m of its plan (1 m apart)
    const plan = new Set(); for (const i of nav.planIds) { const [x, z] = nav.xz(i); plan.add(Math.round(x) + ',' + Math.round(z)); }
    const nearPlan = (x, z) => { for (let dx = -5; dx <= 5; dx++) for (let dz = -5; dz <= 5; dz++) if (Math.hypot(dx, dz) <= 4.5 && plan.has((Math.round(x) + dx) + ',' + (Math.round(z) + dz))) return true; return false; };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const i of nav.planIds) { const [x, z] = nav.xz(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const edges = [], seen = new Set(), D8 = [...Array(8)].map((_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
    for (let x = x0 - 5; x <= x1 + 5; x += 0.5) for (let z = z0 - 5; z <= z1 + 5; z += 0.5) {
      if (floorAt(x, z) === null) continue;
      let sx = 0, sz = 0;
      for (const [ux, uz] of D8) if (lowAt(x + ux * 0.5, z + uz * 0.5)) { sx += ux; sz += uz; }
      const sl = Math.hypot(sx, sz);
      if (sl < 0.1 || !nearPlan(x, z)) continue;
      const key = Math.round(x) + ',' + Math.round(z);
      if (seen.has(key)) continue;
      seen.add(key); edges.push([x, z, -sx / sl, -sz / sl]);
    }
    const MOVESL = ['walk', 'turn', 'charge', 'sweep', 'slam', 'barrage', 'frenzy'];
    // the boss's motion: scripted (walk, turn) or the real brain set off on a move at the actor (cool held: no second)
    const scripted = { k: null };
    const scriptUpd = function (dt) {
      const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.invuln = true;
      const px = b.pos.x, pz = b.pos.z, py = b.yaw, S0 = scripted.k;
      if (S0.id === 'walk') {
        const nx2 = b.pos.x + Math.sin(b.yaw) * S0.v * dt, nz2 = b.pos.z + Math.cos(b.yaw) * S0.v * dt;
        if (!S0.pose || nav.poseOk(nx2, nz2, b.yaw)) { b.pos.x = nx2; b.pos.z = nz2; }
      } else if (S0.id === 'turn') { const ny = b.yaw + S0.dir * S0.rate * dt; if (!S0.pose || nav.turnOk(b.pos.x, b.pos.z, ny)) b.yaw = ny; }
      b.pos.y += (nav.floorAt(b.pos.x, b.pos.z) - b.pos.y) * Math.min(1, dt * 5);
      if (dt > 0) { b.vel.set((b.pos.x - px) / dt, 0, (b.pos.z - pz) / dt); b.turn = (b.yaw - py) / dt; }
    };
    const startBoss = (P, a, rs) => {
      for (const mv of [...boss.hz.moves]) { const i = boss.hz.moves.indexOf(mv); if (i >= 0) boss.hz.moves.splice(i, 1); }
      boss.move = null; boss.stunned = false; boss.anim = 0; boss.visible = true; boss.invuln = true; boss.phase = P.ph;
      boss.pos.set(P.bx, nav.floorAt(P.bx, P.bz), P.bz); boss.yaw = P.yaw; boss.vel.set(0, 0, 0); boss._bodyPrev = null; boss.target = a.nid ?? a.slot;
      brain.path = null; brain.plan = null; brain.goal = null; brain.speed = 0; brain.stuckT = 0; brain.pendingPhase = 0; brain._tl = null; brain._reloc = null;
      if (rng) brain.rnd = rng(rs);
      if (P.mv === 'walk' || P.mv === 'turn') { scripted.k = { id: P.mv, v: P.v || [0, 2.9, 3.3, 3.8][P.ph], rate: [0, 1.25, 1.45, 1.75][P.ph], dir: P.dir, pose: !P.free }; brain.update = scriptUpd; return P.mv; }
      brain.update = realUpd; brain.cool = 99; brain.retarget = 99;
      const face = Math.atan2(a.pos.x - boss.pos.x, a.pos.z - boss.pos.z);
      if (P.mv === 'charge') { const lane = brain._lane(boss.yaw); if (!lane) { scripted.k = { id: 'walk', v: 3.8, dir: 1, pose: true }; brain.update = scriptUpd; return 'walk(no lane)'; } boss.yaw = lane.yaw; brain._start({ id: 'charge', face: lane.yaw, lane }, a); }
      else { boss.yaw = face; brain._start({ id: P.mv, face }, a); }
      brain.cool = 99;
      return boss.move ? P.mv : P.mv + '(not started)';
    };
    const runOne = (P, body) => {
      boss._pushActors = body ? realPush : function () {};
      boss.hz._hurtLocal = body ? realHurt : function () {};
      G.projectiles.clear(); G.subs?.clear?.(); G.specials?.clear?.();
      const S0 = setup(P.A, P.kind, P.sq, P.beh, P.tx, P.tz, P.nx, P.nz);
      const mvName = startBoss(P, S0.a, P.rs);
      const a = S0.a, y0 = a.pos.y;
      let lava = false, died = false, minY = Infinity, pushed = 0, nearest = Infinity, t = 0, ins = 0;
      const trail = [];
      for (let f = 0; f < 180; f++) {
        if (S0.drive) S0.drive();
        const px = a.pos.x, pz = a.pos.z;
        step(); t = f + 1;
        if (!a.alive) { died = true; break; }
        if (Lv && Lv.under(a.pos)) lava = true;
        minY = Math.min(minY, a.pos.y);
        if (L.pointInside(_q.set(a.pos.x, a.pos.y + 0.3, a.pos.z), 0)) ins++;
        nearest = Math.min(nearest, Math.hypot(a.pos.x - boss.pos.x, a.pos.z - boss.pos.z));
        if (a._bossPush && a._bossPush.bt === boss.bt) pushed++;
        if (f % 6 === 0) trail.push([f, r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), a.grounded ? 'g' : 'a', a.form === 'squid' ? 's' : 'k', r2(boss.pos.x), r2(boss.pos.z), r2(boss.yaw), boss.move?.id || '-']);
        if (lava) break;
      }
      return { mv: mvName, ins, lava: lava || (died && !a.alive), died, minY: r2(minY), dy: r2(minY - y0), pushed, nearest: r2(nearest), end: [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)], trail };
    };
    const runPair = (P) => { const on = runOne(P, true), ctl = runOne(P, false); return { on, ctl }; };
    const place = (i) => {
      const r = mb32(seed * 1000003 + i * 7919);
      for (let tries = 0; tries < 60; tries++) {
        const E = edges[(r() * edges.length) | 0], u = 0.25 + r() * 2.75, j = (r() - 0.5);
        const tx = -E[3], tz = E[2], ax = E[0] + E[2] * u + tx * j, az = E[1] + E[3] * u + tz * j;
        if (floorAt(ax, az) === null) continue;
        const mv = MOVESL[i % MOVESL.length], ph = r() < 0.5 ? 2 : 3;
        const dB = mv === 'charge' ? 5 + r() * 5 : 2.3 + r() * 2.7, ang = r() * Math.PI * 2;
        const bx = ax + Math.sin(ang) * dB, bz = az + Math.cos(ang) * dB;
        const toA = Math.atan2(ax - bx, az - bz), yaw = mv === 'turn' ? r() * Math.PI * 2 : toA + (r() - 0.5) * (mv === 'walk' ? 1.6 : 0.5);
        if (!nav.poseOk(bx, bz, yaw)) continue;
        const kind = r() < 0.5 ? 'bot' : 'kid', sq = r() < 0.35, beh = ['stand', 'along', 'at'][(r() * 3) | 0], sgn = r() < 0.5 ? 1 : -1;
        return { i, mv, ph, A: [r2(ax), r2(az)], E: [r2(E[0]), r2(E[1])], nx: E[2], nz: E[3], tx: tx * sgn, tz: tz * sgn, bx: r2(bx), bz: r2(bz), yaw, dir: sgn, kind, sq, beh, rs: (seed * 31 + i) >>> 0 };
      }
      return null;
    };
    idleBots();
    if (want('mac')) {
      // the body pressed against a face of the Pour Floor's block (top 1.8) on the 1.2 m floor: by the NE corner on the east
      // face (the Mac mini's Inky Vee), on the north face (bosslava-trace's Tako at (-1.6, 5.0)); the boss walks at it
      // head-on (1.2 and 2.9 m/s), at it 40° either way (1.2 m/s), or turns in place beside it (1.75 rad/s, both ways)
      const rows = [];
      const spots = [[5.4, 4.45, 1, 0], [5.4, 3.0, 1, 0], [-1.6, 5.4, 0, 1], [3.0, 5.4, 0, 1]];   // x, z, face normal
      const motions = [['walk', 0, 1.2], ['walk', 0, 2.9], ['walk', 0.7, 1.2], ['walk', -0.7, 1.2], ['turn', 1, 0], ['turn', -1, 0]];
      for (const [kx, kz, fnx, fnz] of spots) for (const [mv, o, v] of motions) for (const kind of ['kid', 'bot']) for (const sq of [false, true]) {
        const inv = Math.atan2(-fnx, -fnz);   // the yaw pointing into the face
        let bx, bz, yaw;
        if (mv === 'walk') { const hy = inv + o; yaw = hy; bx = kx - Math.sin(hy) * 4.0; bz = kz - Math.cos(hy) * 4.0; }
        else { const side = o * 0.9; const ang = inv + Math.PI + side; bx = kx + Math.sin(ang) * 2.6; bz = kz + Math.cos(ang) * 2.6; yaw = Math.atan2(kx - bx, kz - bz) - o * 1.4; }
        const tx = -fnz, tz = fnx;   // along the face
        const P = { i: rows.length, mv, ph: 3, v, free: true, A: [kx, kz], nx: fnx, nz: fnz, tx, tz, bx, bz, yaw, dir: o, kind, sq, beh: sq ? 'along' : 'stand', rs: 7 + rows.length };
        const { on, ctl } = runPair(P);
        rows.push({ at: [kx, kz], mv, o, v, kind, sq, on: { lava: on.lava, ins: on.ins, minY: on.minY, pushed: on.pushed, end: on.end }, ctl: { lava: ctl.lava, ins: ctl.ins, minY: ctl.minY }, trail: (on.lava && !ctl.lava) || on.ins > ctl.ins + 2 ? on.trail.slice(0, 20) : undefined });
      }
      const bad = rows.filter((r) => r.on.lava && !r.ctl.lava), inside = rows.filter((r) => r.on.ins > r.ctl.ins + 2);
      R('mac: the Mac mini\'s place and its twin (a body pressed by the boss against the Pour Floor\'s block): never pressed into it (its middle inside the block more than 2 frames beyond the control), never in the lava (a lava death the control has not)', bad.length === 0 && inside.length === 0, { n: rows.length, pushed: rows.filter((r) => r.on.pushed > 0).length, inside, bad, lower: rows.filter((r) => r.on.minY < 1.0).map((r) => [r.at, r.mv, r.o, r.kind, r.sq, r.on.end]), ctlLava: rows.filter((r) => r.ctl.lava).length, sample: rows.slice(0, 3) });
    }
    if (only && only.includes('prop')) {
      const rows = [], skipped = [];
      for (let i = from; i < from + count; i++) {
        const P = place(i);
        if (!P) { skipped.push(i); continue; }
        const { on, ctl } = runPair(P);
        rows.push({ i, mv: on.mv, ph: P.ph, kind: P.kind, sq: P.sq, beh: P.beh, A: P.A, E: P.E, boss: [P.bx, P.bz, r2(P.yaw)], on: { lava: on.lava, minY: on.minY, pushed: on.pushed, nearest: on.nearest, end: on.end }, ctl: { lava: ctl.lava, minY: ctl.minY, end: ctl.end }, trail: on.lava && !ctl.lava ? on.trail : undefined });
      }
      const bad = rows.filter((r) => r.on.lava && !r.ctl.lava);
      const by = {}; for (const r of rows) { const k = r.mv.replace(/\(.*/, ''); by[k] ||= { n: 0, pushed: 0, onLava: 0, ctlLava: 0 }; by[k].n++; if (r.on.pushed) by[k].pushed++; if (r.on.lava) by[k].onLava++; if (r.ctl.lava) by[k].ctlLava++; }
      R(`prop: seed ${seed}, placements ${from}-${from + count - 1} (${edges.length} edge cells): 0 lava deaths with the boss's body that the control (body off) does not have`, bad.length === 0 && rows.length >= count * 0.9, { seed, from, count, edges: edges.length, ran: rows.length, skipped, by, pushedRuns: rows.filter((r) => r.on.pushed > 0).length, bad, ctlOnly: rows.filter((r) => r.ctl.lava && !r.on.lava).map((r) => r.i), sample: rows.slice(0, 2) });
    }
    brain.update = realUpd; boss._pushActors = realPush; boss.hz._hurtLocal = realHurt;
  }
})();
