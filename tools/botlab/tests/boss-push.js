// [b5-caldera] fix round A5.1: HULLBREAKER's body never moves anybody off their floor into a stage hazard or over an edge.
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-push.js tools/botlab/run.sh tools/botlab/page.cjs
//   (PAGE_ARGS='only=east,south,shore,mid,ram,collar,hook,mac,ease,rolls,leap'; 'prop' only when named: fix round A6.3, below; on any
//   other boss stage only 'hook' and 'ease' run. An option is read after a ';' or a ',' alike; one that nothing reads fails the run)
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
// ease   fix rounds A6.4, A6.5: a body in the boss is eased out, at 30 / 60 / 144 Hz, on every boss stage (its own block below).
// rolls  fix round A6.18: one Twinfire roll or Dash Pellet at the boss by the lava, a body with no brain (its own block below).
// leap   fix round A6.24: a player's Sponge Mitts leap charged beside the boss (its own block below).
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
  // [b5-caldera] fix round A6.21: the options are cut at ';' and ',' alike ('only=rolls,seed=6181,n=60' ran the default seed), and one that nothing reads is said, not dropped
  const PARTS = ['east', 'south', 'shore', 'mid', 'ram', 'collar', 'hook', 'mac', 'ease', 'rolls', 'leap', 'prop'], READ = { only: PARTS, hz: ['ease', 'rolls', 'leap'], site: ['ease'], part: ['ease'], jit: ['ease'], seed: ['rolls', 'leap', 'prop'], n: ['rolls', 'leap', 'prop'], from: ['prop'] }, OPT = {}, wrong = [];
  { let key = null; for (const q of String(window.__pageArgs || '').split(/[;,\s]+/).filter(Boolean)) { const e = q.indexOf('='); if (e >= 0) { key = q.slice(0, e); OPT[key] ||= []; } if (key === null) wrong.push(q); else if (q.length > e + 1) OPT[key].push(q.slice(e + 1)); } }
  const only = OPT.only || null, want = (k) => !only || only.includes(k);
  const boss = G.boss || window.__G.boss, S = m.stage, Lv = m.lava, cal = g.mapDef?.id === 'caldera';
  R('a boss match', m.mode === 'boss' && !!boss, { map: g.mapDef?.id, lava: !!Lv });
  if (!boss) return out;
  for (const k in OPT) { const who = READ[k]; if (!who || !OPT[k].length || (k !== 'only' && !who.some((p) => (cal || p === 'ease') && (p === 'prop' ? only?.includes(p) : want(p)))) || (k === 'only' ? OPT[k].some((p) => !PARTS.includes(p)) : !['site', 'part'].includes(k) && OPT[k].some((v) => !(+v >= 0))) || (['seed', 'n', 'from', 'jit'].includes(k) && OPT[k].length > 1)) wrong.push(k + '=' + OPT[k]); }   // (one value each: a second one would be dropped)
  if (OPT.part?.some((p) => !['found', 'walk', 'air', 'hold'].includes(p))) wrong.push('part=' + OPT.part);
  if (!cal && only) for (const p of only) if (p !== 'hook' && p !== 'ease') wrong.push('only=' + p + ' (Highmark only)');
  if (wrong.length) { R('options: every one is read by a part that runs', false, { wrong, args: String(window.__pageArgs), read: READ }); return out; }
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
  if (want('ease') || (cal && (want('rolls') || want('leap')))) await EASE_();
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

  // [b5-caldera] fix rounds A6.4, A6.5: the push eases a body out, on every boss stage and at any frame rate (PAGE_ARGS
  // 'only=ease;site=open,edge,block;hz=30,60,144;part=found,walk,air;jit=<seed>': any of them alone).
  // Sites: open  the north causeway's middle / the roomiest spot of the boss's ground on the other stages
  //        edge  (caldera) 0.4 m inside the north causeway's east edge, and 3 more spots 0.45 m from the lava
  //        block (caldera) 0.5 m off the Pour Floor's block's east face; every stage: up to 3 spots 0.5 m off a crate, a wall,
  //              a tree the boss can stand by (picked by a seeded walk over its ground, 7 m apart)
  // Parts: found an idle kid put 0.1-2.2 m deep in each push circle and in each overlap of two, the boss standing / walking
  //              3.8 m/s / turning 1.75 rad/s either way (so its arm comes back at a body just eased out) / charging 16 m/s
  //        walk  a kid holding the stick at the boss, a squid swimming at it in its own ink, a kid hopping at it, one doing two Twinfire rolls at it, one dashing at it twice, from just
  //              outside its outline and from 0.6 m in, the boss standing (as in a slam, a frenzy's rest, the stun), turning, walking
  //        hold  (not by default: 'part=hold') the kid with the stick at the boss and the squid swimming at it for the whole of each
  //              move the boss stands in, set off by its real brain in phase 3 (slam, sweep, frenzy, and the 3.3 s stun): the
  //              longest it is over 0.3 m deep, at every edge and block site, with the floor's width there
  //        air   (block sites) an idle kid hopping, one falling at 20 m/s, the boss walking, turning, charging at it
  // Judged from outside, over the whole of _pushActors, by the test's own look at the level (never by what boss.js says):
  //   far     a frame's push longer than a circle it is in came on along it + BOSS_PUSH_EASE x dt (+ 0.02 m)
  //   fro     two pushes running opposite ways (over 0.1 m each, dot < -0.5); netFro: the same of the body's NET move (its own +
  //           collision + push): any for an idle body, 3 or more pairs for one that moves by itself
  //   solid   the push left the body reaching into a solid by more than before it (+ 0.02 m), or its middle in one
  //   grew    deeper than the frame before (over 0.05 m, 'mid's line) though the nearest way has been open since it came in
  //   sinks   out, then over 0.05 m deep two frames running though the nearest way has been open since it came in (walked into
  //           from outside)
  //   (a dash goes 0.49 m in its first frame and is a few frames easing out of that: the frame it is pressed in is no `grew`, and it `sinks`
  //   when it is over 0.05 m deep for 0.1 s running. The frame a roll or a dash is pressed in and the next, its step in and the push's way
  //   back, are no `netFro`: the kid's own)
  //   late    its nearest way open in every frame and not out within depth / EASE + 0.15 s
  //   held    not moved, over 0.05 m deep, though a straight way out is open (36 ways looked at; for a body no deeper than 0.3 m
  //           those on its own side: one that touches the boss is not drawn through it; at most 3.9 m long, 0.5 s) in 8 looks running (0.16 s)
  //   moved   nowhere to go, idle, and still moved more than 0.02 m in a frame
  //   spell   more than 0.3 m deep for over 0.5 s after a way out opened (a straight one of at most 3.9 m, what the easing goes in
  //           0.5 s: one right through the boss may be longer); an idle body PUT deep in it: + 0.15 s
  //   spot    left on a spot the stage refused; lava: in the lava (idle bodies; one that moves itself: fix round A6.18, when the same
  //           scene with the push switched off leaves it dry). (Off a pier into the sea on the stages that answer
  //           no pushOk: listed, as ever)
  async function EASE_() {
    const CF = await import('./src/config.js'), EASE = CF.BOSS_PUSH_EASE || 8, DASH = CF.SUBS.dash, nav = boss.nav, C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]), _p = new V3();
    const arg = (k) => OPT[k] || null, siteArg = arg('site'), partArg = arg('part'), HZS = (arg('hz') || ['30', '60', '144']).map(Number);
    const fr = (dt) => { if (m.state === 'playing' && m.time < 120) m.time = 150; const k = g._skipRender; g._skipRender = true; g._frame(dt); g._skipRender = k; };
    const fy = cal ? 1.2 : nav.floorY;
    const world = (w, u) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw); return [boss.pos.x + s * w + c * u, boss.pos.z + c * w - s * u]; };
    const local = (x, z) => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), dx = x - boss.pos.x, dz = z - boss.pos.z; return [dx * s + dz * c, dx * c - dz * s]; };
    // the depth in the union, exact: the nearest point of the circles' common outline → [depth, way (ahead, aside)]
    const free = (w, u, i, j) => C0.every(([z, r], k) => k === i || k === j || Math.hypot(w - z, u) >= r - 1e-9), cross = [];
    C0.forEach(([p, r], i) => C0.forEach(([q, t], j) => { if (j <= i) return; const l = q - p, e = (l * l + r * r - t * t) / (2 * l), h2 = r * r - e * e; if (h2 > 0) for (const sg of [1, -1]) if (free(p + e, sg * Math.sqrt(h2), i, j)) cross.push([p + e, sg * Math.sqrt(h2)]); }));
    const nearest = (w, u) => {
      if (C0.every(([z, r]) => Math.hypot(w - z, u) >= r)) return [0, 0, 0];
      let b = Infinity, bw = 0, bu = 0; const take = (qw, qu) => { const d = Math.hypot(qw - w, qu - u); if (d < b) { b = d; bw = (qw - w) / (d || 1); bu = (qu - u) / (d || 1); } };
      C0.forEach(([z, r], i) => { const d = Math.hypot(w - z, u), qw = d > 1e-6 ? z + ((w - z) / d) * r : z, qu = d > 1e-6 ? (u / d) * r : r; if (d < r && free(qw, qu, i, i)) take(qw, qu); });
      for (const q of cross) take(q[0], q[1]);
      return [b, bw, bu];
    };
    const depthAt = (x, z) => nearest(...local(x, z))[0];
    // the test's own look at the level: how far the body (the collision's capsule) reaches into a solid; the floor; a way
    const PH = G.physics;
    const pen = (x, y, z, sq) => { const fit = (k) => PH.bodyFits(_p.set(x, y, z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, k); if (fit(0.001)) return 0; let lo = 0, hi = PLAYER.radius; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (fit(k)) hi = k; else lo = k; } return hi; };
    const floor = (x, z, f, sq) => { const gh = L.groundHeight(x, z, f + PLAYER.stepUp + 0.05, sq); return Number.isFinite(gh) && (!Lv || (gh >= f - 0.5 && !Lv.covers(x, z, gh, 0))) ? gh : null; };
    // is (ux, uz) a way out from (x0, z0): floor (the lava stage's; elsewhere any), no solid, until it is out, and `more` m on
    const wayOpen = (x0, y0, z0, ux, uz, sq, more) => {
      let f = y0, out = 0; const p0 = pen(x0, y0, z0, sq) + 0.015;
      if (Lv) { const g0 = L.groundHeight(x0, z0, y0 + 0.05, sq); if (g0 < f - 0.5) return false; }   // (on a lip by the rim of its foot: no judging)
      for (let d = 0.05; d < 9; d += 0.05) {
        if (!out && d > 3.9) return false;
        const x = x0 + ux * d, z = z0 + uz * d, fl = floor(x, z, f, sq); if (fl === null) return false;
        if (fl > f || fl > f - 0.5) f = fl;
        if (!out && depthAt(x, z) === 0) out = d;
        if (!out || d < out + more - 0.3) { if (pen(x, f, z, sq) > p0) return false; }
        if (out && d >= out + more) return true;
      }
      return false;
    };
    const anyOpen = (t) => { const n = nearest(...local(t.x, t.z)), s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), nx = n[1] * s + n[2] * c, nz = n[1] * c - n[2] * s; for (let k = 0; k < 36; k++) { const a = (k * Math.PI) / 18, ux = Math.cos(a), uz = Math.sin(a); if (n[0] <= 0.3 && ux * nx + uz * nz < 0.05) continue; if (wayOpen(t.x, t.y, t.z, ux, uz, t.sq, 0.35)) return true; } return false; };
    const places = [];
    C0.forEach(([z, r], i) => { for (const d of [0.1, 0.5, 1.0, 1.6, 2.2]) for (let k = 0; k < 6; k++) { const t = ((k + 0.25) * Math.PI) / 3, w = z + Math.cos(t) * (r - d), u = Math.sin(t) * (r - d); places.push({ in: 'circle ' + i, w, u }); } });
    for (const [i, j] of [[0, 1], [1, 2]]) {
      const [z1, r1] = C0[i], [z2, r2_] = C0[j], l = z2 - z1, t = (l * l + r1 * r1 - r2_ * r2_) / (2 * l), h = Math.sqrt(r1 * r1 - t * t);
      for (const f of [-0.95, -0.7, -0.45, -0.2, 0.02, 0.2, 0.45, 0.7, 0.95]) places.push({ in: 'overlap ' + i + j, w: z1 + t, u: f * h });
    }
    // round the outline: 0.15 m outside it and 0.6 m in
    const around = []; for (const d of [-0.15, 0.6]) for (let k = 0; k < 12; k++) { const t = ((k + 0.5) * Math.PI) / 6, i = Math.cos(t) > 0.4 ? 0 : Math.cos(t) < -0.4 ? 2 : 1, w = C0[i][0] + Math.cos(t) * (C0[i][1] - d), u = Math.sin(t) * (C0[i][1] - d); if (d > 0 || nearest(w, u)[0] === 0) around.push({ in: 'round', w, u }); }
    const motions = { stand: [0, 0], walk: [3.8, 0], turn: [0, 1.75], 'turn-': [0, -1.75], charge: [16, 0] };
    let mot = motions.stand, pose = false;
    const upd0 = brain.update; let real_ = false;
    brain.update = function (dt) {
      if (real_) { this.cool = 99; this.retarget = 99; this.goalT = 99; const p = boss.pos.clone(), y = boss.yaw; real.call(this, dt); if (!boss.move) { boss.pos.copy(p); boss.yaw = y; boss.vel.set(0, 0, 0); boss.turn = 0; } return; }   // (part=hold: the brain's own move, then it stands)
      const b = this.b; b.bt += dt; b.visible = true; b.anim = 0; b.move = null; b.stunned = false; b.invuln = true;
      const nx = b.pos.x + Math.sin(b.yaw) * mot[0] * dt, nz = b.pos.z + Math.cos(b.yaw) * mot[0] * dt, ny = b.yaw + mot[1] * dt;
      if (pose && !nav.poseOk(nx, nz, ny)) mot = motions.stand; else { b.pos.x = nx; b.pos.z = nz; b.yaw = ny; }   // (the boss only where it can stand)
      b.vel.set(Math.sin(b.yaw) * mot[0], 0, Math.cos(b.yaw) * mot[0]); b.turn = mot[1];
    };
    // what one push did to the kid
    const push0 = boss._pushActors, S0 = S?.pushOk; let Fs = [], asks = null, prevC = null;
    if (S) S.pushOk = function (a, x, z, vx, vz) { const v = S0.call(this, a, x, z, vx, vz); if (asks && a === me) asks.push([x, z, !!v]); return v; };
    boss._pushActors = function (dt) {
      if (noPush === true || (noPush === 'press' && (rolled ||= !!lineNow())) || (noPush === 'leap' && (rolled ||= !!me.weaponRunner.kit?.leaping))) return;
      const C = C0.map(([z]) => world(z, 0)), x0 = me.pos.x, y0 = me.pos.y, z0 = me.pos.z, sq = me.form === 'squid', n = nearest(...local(x0, z0)), at = C.map(([x, z], i) => Math.hypot(x0 - x, z0 - z) < C0[i][1]);
      const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw), nx = n[1] * s + n[2] * c, nz = n[1] * c - n[2] * s, came = (ux, uz) => { let ap = 0; if (prevC) C.forEach(([x, z], i) => { const dx = x - prevC[i][0], dz = z - prevC[i][1]; if (at[i] && Math.hypot(dx, dz) < 0.6) ap = Math.max(ap, dx * ux + dz * uz); }); return ap; };
      const open = n[0] > 0 && me.grounded && wayOpen(x0, y0, z0, nx, nz, sq, 0.35 + (came(nx, nz) / dt) * 0.25), p0 = n[0] > 0 ? pen(x0, y0, z0, sq) : 0;
      const v0 = [me.vel.x, me.vel.z], vn = Math.min(0, v0[0] * nx + v0[1] * nz), lp = !!me.weaponRunner.kit?.leaping, tm = performance.now();   // [b5-caldera] A6.24b
      asks = [];
      push0.call(this, dt); pushNo++; if (lp && n[0] > 0) pushMs.push(performance.now() - tm);
      const mx = me.pos.x - x0, mz = me.pos.z - z0, len = Math.hypot(mx, mz);
      Fs.push({ d0: n[0], d1: depthAt(me.pos.x, me.pos.z), m: [mx, mz], len, x0, z0, x: me.pos.x, y: me.pos.y, z: me.pos.z, sq, g: me.grounded, open, p0, p1: len > 1e-6 ? pen(me.pos.x, me.pos.y, me.pos.z, sq) : p0,
        bound: (len > 1e-6 ? came(mx / len, mz / len) : 0) + EASE * dt, spot: len < 1e-6 || !asks.length || asks.some((q) => q[2] && Math.hypot(q[0] - me.pos.x, q[1] - me.pos.z) < 1e-6), k: me._bossEase?.k, dt, no: pushNo, v: [v0[0] - vn * nx, v0[1] - vn * nz] });
      prevC = C; asks = null;
      // [b5-caldera] A6.24b (part leap, row 2): the same scene again, in this push the body left with the one cut or the other, and the push off from then on
      if (force?.no === pushNo) {
        let [vx, vz] = force.zero ? [0, 0] : force.v;
        if (!force.zero) { const h = PLAYER.footRadius + 0.25 * Math.hypot(vx, vz); let ex = 0, ez = 0; for (let i = 0; i < 8; i++) { const qx = Math.cos(i * Math.PI / 4), qz = Math.sin(i * Math.PI / 4); if (!S0.call(S, me, me.pos.x + qx * h, me.pos.z + qz * h) || !S0.call(S, me, me.pos.x + qx * h * 0.5, me.pos.z + qz * h * 0.5)) { ex += qx; ez += qz; } } const el = Math.hypot(ex, ez), ve = el > 1e-3 ? (vx * ex + vz * ez) / el : 0; if (ve > 0) { vx -= (ve * ex) / el; vz -= (ve * ez) / el; } }
        me.vel.x = vx; me.vel.z = vz; noPush = true;
      }
    };
    const upd = me.bot?.update, sample0 = G.paint.sample;
    const HOLD = ['slam', 'sweep', 'frenzy', 'stun'];
    // (jit=<seed>: every scene's spot moved up to 3 cm, its yaw up to 2 degrees, the clock up to 0.2 s: the same places met a little
    // differently, so that a run which passes by luck shows)
    const jit = +(arg('jit') || [0])[0]; let jh = jit * 7919 + 1; const jr = () => { jh = (Math.imul(jh, 1103515245) + 12345) & 0x7fffffff; return (jh / 0x7fffffff) * 2 - 1; };
    const shake = (K, yaw, P) => {
      for (let i = 0; i < 6; i++) {
        const k = [K[0] + jr() * 0.03, K[1] + jr() * 0.03], y = yaw + jr() * 0.035, s = Math.sin(y), c = Math.cos(y), f = floor(k[0], k[1], fy, false);
        if (f !== null && Math.abs(f - (floor(K[0], K[1], fy, false) ?? f)) < 0.05 && pen(k[0], f, k[1], false) === 0 && (!P.pose || nav.poseOk(k[0] - s * P.w - c * P.u, k[1] - c * P.w + s * P.u, y))) return [k, y];
      }
      return [K, yaw];
    };
    let noPush = false, rolled = false, pushNo = 0, force = null, pushMs = [];   // [A6.18] the control: the same scene, the boss's push a no-op; [A6.21] 'press': from the first frame of the roll or the dash on
    const lineNow = () => { const w = me.weaponRunner; return w.dashT > 0 ? w.dashDir : w.dodgeT > 0 ? w.dodgeDir : w.dodge ? w._dodgeDir : null; };
    const one = (site, K, yaw, P, mo, inp, hz, ctl = false) => {
      const dt = 1 / hz; mot = motions.stand; pose = false; noPush = ctl;
      if (jit && !ctl) { [K, yaw] = shake(K, yaw, P); boss.bt += Math.abs(jr()) * 0.2; }
      if (!me.alive) me.respawn();
      me.hp = PLAYER.hp; me.invuln = 99; me.form = 'kid'; me.climbing = false; me.superJumpState = null; me.vel.set(0, 0, 0); me.jumpBuffer = 0;
      const it = me.intent; const still = () => { it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; }; still();
      const y0 = floor(K[0], K[1], fy, false) ?? L.groundHeight(K[0], K[1], fy + 1.3), pd = L.spawnPads[me.team];
      boss.yaw = yaw; boss.pos.set(0, fy, 0); { const [x, z] = world(P.w, P.u); boss.pos.x = K[0] - x; boss.pos.z = K[1] - z; }
      const bx = boss.pos.x, bz = boss.pos.z;
      for (let i = 0; i < 3; i++) { me.pos.set(pd.x + 3, pd.y + 0.05, pd.z); me.vel.set(0, 0, 0); fr(dt); }
      boss.pos.x = bx; boss.pos.z = bz; boss.yaw = yaw;
      const fall = inp === 'fall';
      me.pos.set(K[0], y0 + (fall ? 2.2 : 0.01), K[1]); me.vel.set(0, fall ? -20 : 0, 0); me.grounded = !fall; mot = motions[mo] || motions.stand; pose = P.pose;
      const setPiece = HOLD.includes(mo);
      if (setPiece) {
        boss.phase = 3; boss.target = me.nid ?? me.slot; brain.pendingPhase = 0; brain.plan = null; brain.path = null; brain._tl = null; brain._reloc = null;
        if (mo === 'stun') boss.move = { id: 'charge', t0: +(boss.bt - 0.71).toFixed(3), d: [0.7, 0.01, 3.3], p: { x: boss.pos.x, y: boss.pos.y, z: boss.pos.z, yaw, L: 0, wall: 1, v: 16, stun: 1 } };
        else brain._start({ id: mo, face: yaw }, me);
        real_ = true;
      }
      const own = inp === 'kid' || inp === 'swim' || inp === 'hop' || inp === 'roll' || inp === 'dash', w0 = me.weaponId; let rolls = 0, pressN = -9;
      if (inp === 'roll') me.setWeapon('twins'); me.weaponRunner.endDodge();
      me.bot && (me.bot.update = function () { still(); if (inp === 'hop' || inp === 'jump') it.jump = Math.floor(G.time * 3) % 2 === 0; if (inp === 'swim') it.squid = true; if (own) { const dx = boss.pos.x - me.pos.x, dz = boss.pos.z - me.pos.z, l = Math.hypot(dx, dz) || 1; it.move.set(dx / l, 0, dz / l); if (inp === 'roll' && rolls < 2 && me.weaponRunner.dodgeT <= 0) { rolls++; pressN = n; me.weaponRunner.dodgeDir.set(dx / l, 0, dz / l); me.weaponRunner.dodgeT = me.weapon.rollTime; } if (inp === 'dash' && rolls < 2 && !(me.weaponRunner.dashT > 0)) { rolls++; pressN = n; me.weaponRunner.startDash(dx / l, dz / l, DASH.dashDist, DASH.dashTime, DASH.endSpeed, false); } } });
      if (inp === 'swim') G.paint.sample = () => me.team + 1;
      const d0 = nearest(P.w, P.u)[0], r = { site, in: P.in, at: [r2(P.w), r2(P.u)], K: K.map(r2), mo, inp, yaw: r2(yaw), hz, d0: r2(d0), far: 0, fro: 0, netFro: 0, solid: 0, grew: 0, sinks: 0, late: 0, held: 0, moved: 0, spell: 0, spot: 0, lava: 0, out: null, max: 0, over: 0, deepT: 0, noWay: 0 };
      let last = null, clean = true, wasOut = d0 === 0, sank = 0, inT = 0, px = me.pos.x, pz = me.pos.z, lastN = null, ox = px, oz = pz, pairs = 0, openRun = 0, sp = 0, spOpen = null, n = 0, stop = false; const trail = [], say = (k, F, x) => { r[k]++; r.first ||= n; (r.when ||= {})[k] ||= [n, r2(F.d0), r2(F.d1), x]; };
      const T = setPiece ? 6 : mo.startsWith('turn') ? 1.8 : 1.4;
      for (let f = 0; f < T * hz && !stop; f++) {
        Fs = []; fr(dt); if (setPiece && !boss.move) stop = true;
        if (!me.alive || (Lv && Lv.under(me.pos))) { if (Lv) { if (!own) { r.lava++; r.when ||= { lava: [n] }; } else r.ownLava = 1; } else r.sea = 1; break; }
        for (const F of Fs) {
          n++; const t = n * F.dt, net = [F.x - px, F.z - pz], nl = Math.hypot(net[0], net[1]); px = F.x; pz = F.z;
          if (!r.when || n < r.first + 12) { trail.push([n, F.k, r2(F.d0), r2(F.d1), 'push', F.m.map(r2), 'net', net.map(r2), F.open ? 'open' : '-', F.g ? '' : 'air', r2(F.p0), r2(F.p1), r2(F.x), r2(F.y), r2(F.z)]); if (trail.length > 32) trail.shift(); }
          r.max = Math.max(r.max, r2(F.len)); r.over = Math.max(r.over, r2(F.len - F.bound));
          if (F.len > F.bound + 0.02) say('far', F, r2(F.len - F.bound));
          if (last && last.len > 0.1 && F.len > 0.1 && (last.m[0] * F.m[0] + last.m[1] * F.m[1]) / (last.len * F.len) < -0.5) say('fro', F);
          if (lastN && nl > 0.1 && lastN[2] > 0.1 && (lastN[0] * net[0] + lastN[1] * net[1]) / (nl * lastN[2]) < -0.5 && F.d0 > 0 && n > pressN + 2 && ++pairs >= (own ? 3 : 1)) say('netFro', F, r2(nl));
          lastN = [...net, nl];
          if (F.p1 > F.p0 + 0.02 || (F.len > 1e-6 && !F.sq && L.pointInside(_p.set(F.x, F.y + PLAYER.stepUp + 0.05, F.z), 0) && !L.pointInside(_p.set(F.x0, F.y + PLAYER.stepUp + 0.05, F.z0), 0))) say('solid', F, [r2(F.p0), r2(F.p1)]);
          if (!F.spot && Math.hypot(F.x - ox, F.z - oz) > 1e-6) say('spot', F); ox = F.x; oz = F.z;
          if (F.d0 > 1e-6) {
            if (!F.open) clean = false;
            inT += F.dt;
            if (clean && !wasOut && (inp !== 'dash' || n > pressN + 1) && F.d1 > 0.05 && F.d1 > (last ? last.d1 : inp === 'roll' ? d0 + 0.21 : d0) + 0.01) say('grew', F);   // (a roll set off inside: its first 0.2 m came before the push first saw it)
            if (clean && !wasOut && !own && inT > d0 / EASE + 0.15 && F.d1 > 0.01) say('late', F, r2(inT));
            if (wasOut && clean && F.d1 > 0.05) { if (++sank >= (inp === 'dash' ? 0.1 / F.dt : 2)) say('sinks', F); } else sank = 0;
            // held?
            const stay = F.len < 0.02 && F.d1 > 0.05;
            if ((stay || F.d1 > 0.3) && F.g && n % Math.max(1, Math.round(0.02 / F.dt)) === 0) { const o = F.open || anyOpen(F); if (o && F.d1 > 0.3 && spOpen === null) spOpen = sp; if (!o) r.noWay++; if (o && stay) { if (++openRun >= 8) say('held', F); } else openRun = 0; if (!o && !own && nl > 0.02 && F.len > 1e-6 && F.k === 0) say('moved', F, r2(nl)); } else if (!stay) openRun = 0;
          } else { sank = 0; openRun = 0; }
          if (F.d1 > 0.3) { sp += F.dt; r.deepT = Math.max(r.deepT, r2(sp)); if (spOpen !== null && sp - spOpen > (inp === 'idle' ? 0.65 : 0.5)) say('spell', F, r2(sp)); } else { sp = 0; spOpen = null; }
          if (F.d1 <= 1e-3) { if (r.out === null) r.out = r2(t); wasOut = true; clean = true; inT = 0; } else if (F.d0 > 0 && last && last.d1 <= 1e-3) { clean = F.open; }
          last = F;
        }
      }
      G.paint.sample = sample0; mot = motions.stand; pose = false; if (inp === 'roll') me.setWeapon(w0);
      if (setPiece) { real_ = false; boss.move = null; boss.stunned = false; for (const q of [...boss.hz.moves]) boss.hz.moves.splice(boss.hz.moves.indexOf(q), 1); }
      if (r.ownLava && !ctl) { if (!one(site, K, yaw, P, mo, inp, hz, true).ownLava) { r.lava++; (r.when ||= {}).lava = [n]; } noPush = false; }   // [A6.18] its own way into the lava, or the push's?
      if (r.when) r.trail = trail; return r;
    };
    // ---- the sites
    const sites = [], X = Math.PI / 2, third = (k) => places.filter((_, i) => i % 3 === k);
    const spots = (test, n) => {   // up to n spots beside which the boss can stand, 7 m apart, by a seeded walk over its ground
      const ids = [...nav.planIds], got = []; let h = 7; for (let i = ids.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) & 0x7fffffff; const j = h % (i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      for (const id of ids) { if (got.length >= n) break; const [cx, cz] = nav.xz(id); let hit = false; for (let k = 0; k < 24 && !hit; k++) for (const d of [2, 2.5, 3, 3.5, 4]) { const x = cx + Math.cos((k * Math.PI) / 12) * d, z = cz + Math.sin((k * Math.PI) / 12) * d, gh = floor(x, z, fy, false); if (gh === null || Math.abs(gh - fy) > 0.3 || pen(x, gh, z, false) > 0 || got.some((q) => Math.hypot(q[0] - x, q[1] - z) < 7) || !test(x, z)) continue; got.push([x, z]); hit = true; break; } }
      return got;
    };
    const inside = (x, z) => L.pointInside(_p.set(x, fy + 0.6, z), 0), ring = (x, z, r, fn) => { let n = 0; for (let k = 0; k < 8; k++) if (fn(x + Math.cos(k * Math.PI / 4) * r, z + Math.sin(k * Math.PI / 4) * r)) n++; return n; };
    const byPose = (K, PL, n) => { const out = []; for (let q = 0; q < 24; q++) for (const P of PL) { const yaw = (q * Math.PI) / 12, s = Math.sin(yaw), c = Math.cos(yaw); if (nav.poseOk(K[0] - s * P.w - c * P.u, K[1] - c * P.w + s * P.u, yaw)) out.push([yaw, { ...P, pose: true }]); } const st = Math.max(1, out.length / n), u = []; for (let i = 0; i < out.length; i += st) u.push(out[i | 0]); return u; };
    if (cal) sites.push(['open', [0, 17], places.map((P) => [0.3, P])]);
    else {
      // (its home on calamari has walls 2.6 m to either side, and a kid the boss presses against a wall is not on open floor)
      let K = null, room = 0;
      for (const i of nav.planIds) { const [x, z] = nav.xz(i), c = Math.min(nav.wallClear(x, z), nav.floorClear(x, z)); if (c > room) { room = c; K = [x, z]; } }
      sites.push(['open', K, places.map((P) => [0.3, P])]);
    }
    if (cal) {
      const ex = edgeAt(0, 17.5, 1, 1.2) - 0.4;
      sites.push(['edge', [ex, 17.5], [0, X, -X].flatMap((y) => third(0).map((P) => [y, P]))]);
      spots((x, z) => { const e = ring(x, z, 0.45, (px, pz) => floor(px, pz, fy, false) === null && !inside(px, pz)); return e > 0 && e < 5; }, 3).forEach((K, i) => sites.push(['edge' + (i + 2), K, byPose(K, places, 60)]));
      sites.push(['block', [5.5, 3.0], [0, X, -X].flatMap((y) => third(1).map((P) => [y, P]))]);
    }
    spots((x, z) => { const e = ring(x, z, 0.5, inside); return e > 0 && e < 4; }, cal ? 2 : 3).forEach((K, i) => sites.push(['block' + (cal || i ? i + (cal ? 2 : 1) : ''), K, byPose(K, places, 60)]));
    if (!cal) R('ease: this stage has a solid within reach of the boss\'s ground', sites.some((s) => s[0].startsWith('block')), sites.map((s) => [s[0], s[1].map(r2)]));
    const KEYS = ['far', 'fro', 'netFro', 'solid', 'grew', 'sinks', 'late', 'held', 'moved', 'spell', 'spot', 'lava'];
    for (const s of siteArg || []) if (!sites.some((q) => q[0].startsWith(s))) R('options: every site named is one of this stage', false, { site: s, sites: sites.map((q) => q[0]) });
    if (cal && want('rolls')) await ROLLS_();
    if (cal && want('leap')) await LEAP_();
    if (want('ease')) for (const [site, K, PL] of sites) for (const hz of HZS) {
      if (siteArg && !siteArg.some((s) => site.startsWith(s))) continue;
      if (partArg && partArg.includes('hold')) {
        // (how wide the floor is at the spot: the narrowest of 8 lines through it, floor to floor's end)
        let wide = Infinity; for (let k = 0; k < 8; k++) { let w = 0; for (const sg of [1, -1]) { let f = floor(K[0], K[1], fy, false) ?? fy; for (let d = 0.1; d < 12; d += 0.1) { const gh = floor(K[0] + Math.cos(k * Math.PI / 8) * d * sg, K[1] + Math.sin(k * Math.PI / 8) * d * sg, f, false); if (gh === null || L.pointInside(_p.set(K[0] + Math.cos(k * Math.PI / 8) * d * sg, gh + 0.6, K[1] + Math.sin(k * Math.PI / 8) * d * sg), 0)) break; f = gh; w += 0.1; } } wide = Math.min(wide, w); }
        const H = []; for (const [yaw, P] of byPose(K, around, 10)) for (const mo of HOLD) for (const inp of ['kid', 'swim']) H.push(one(site, K, yaw, P, mo, inp, hz));
        const longest = {}; for (const r of H) { const k = r.mo + '/' + r.inp; longest[k] = Math.max(longest[k] || 0, r.deepT); }
        const badH = H.filter((r) => r.when);
        R(`hold (${site}, ${hz} Hz): a kid with the stick at the boss and a squid swimming at it, the boss standing in a slam, a sweep, a frenzy, the stun: never over 0.5 s more than 0.3 m deep with a way out open, never deeper by walking`, badH.length === 0 && H.length > 0, { n: H.length, at: K.map(r2), floorWidth: r2(wide), longestDeep: longest, over05s: H.filter((r) => r.deepT > 0.5).map((r) => [r.mo, r.inp, r.yaw, r.at, r.deepT, 'no way for ' + r2(r.noWay * 0.02)]).slice(0, 10), bad: badH.slice(0, 4) });
        continue;
      }
      const rows = [], wants = (p) => !partArg || partArg.includes(p), thin = hz === 60 ? 1 : 3;
      if (wants('found')) for (const mo of Object.keys(motions)) PL.forEach(([yaw, P], i) => { if (i % thin === 0) rows.push(one(site, K, yaw, P, mo, 'idle', hz)); });
      if (wants('walk')) { const W = byPose(K, around, hz === 60 ? 24 : 12); for (const inp of ['kid', 'swim', 'hop', 'roll', 'dash']) for (const mo of ['stand', 'turn', 'turn-', 'walk']) for (const [yaw, P] of W) rows.push(one(site, K, yaw, P, mo, inp, hz)); }
      if (wants('air') && site.startsWith('block')) { const W = byPose(K, around, hz === 60 ? 24 : 12); for (const inp of ['jump', 'fall']) for (const mo of ['walk', 'turn', 'turn-', 'charge']) for (const [yaw, P] of W) rows.push(one(site, K, yaw, P, mo, inp, hz)); }
      const bad = rows.filter((r) => r.when), runsWith = {}; for (const k of KEYS) runsWith[k] = rows.filter((r) => r[k]).length;
      const by = {}; for (const r of rows) { const b = (by[r.inp + '/' + r.mo] ||= { n: 0, bad: 0, deepT: 0, outMax: 0, stay: 0 }); b.n++; if (r.when) b.bad++; b.deepT = Math.max(b.deepT, r.deepT); if (r.out === null) b.stay++; else b.outMax = Math.max(b.outMax, r.out); }
      const seen = {}, show = bad.filter((r) => { const k = Object.keys(r.when)[0]; seen[k] = (seen[k] || 0) + 1; return seen[k] <= 2; });
      R(`ease (${site}, ${hz} Hz): a body in the boss is eased out, never thrown, never into a solid, never to and fro; walked into from outside it does not sink in; it walks into the boss nowhere; held only where every way is refused`, bad.length === 0 && rows.length > 0, { n: rows.length, at: K.map(r2), runsWith, intoTheSea: rows.filter((r) => r.sea).map((r) => [r.at, r.yaw, r.mo, r.inp]), longestMove: Math.max(...rows.map((r) => r.max)), mostOverTheBound: Math.max(...rows.map((r) => r.over)), longestDeep: Math.max(...rows.map((r) => r.deepT)), noWayAt: rows.filter((r) => r.noWay * 0.02 > 0.2).map((r) => [r.at, r.yaw, r.mo, r.inp, r2(r.noWay * 0.02)]).slice(0, 12), by, bad: show.slice(0, 8) });
    }
    boss._pushActors = push0; if (S) S.pushOk = S0; brain.update = upd0; if (me.bot) me.bot.update = upd;

    // [b5-caldera] fix round A6.18 (ruling 28): the boss may turn a roll or a dash as a wall does, never off its floor. A body with
    // NO brain (me.bot null: the autopilot's writes the stick), ONE press of a Twinfire roll, a dualies roll or a Dash Pellet through the real
    // buttons, within 60 degrees of the boss, from 0.1 to 3 m outside its outline, starting within 1 m of the lava or on a lip;
    // the boss stands, walks at it at 3.8 m/s, charges (14-17 m/s), turns (1.75 and 3.5 rad/s); the stick then held at the boss
    // ('boss') or let go ('free'). PAGE_ARGS 'only=rolls;hz=30,60,144;seed=6180;n=25' (n scenes for each of the 24 kinds and each rate).
    // A lava death counts when the same scene with the push switched off has none. [A6.21] Each of those is run once more with the push off from the first
    // frame of the roll or the dash on: still in the lava = the boss had shoved the kid BEFORE it, and the roll was its own (ruling 43): counted in `only`, listed
    // under `shovedBefore`, no fault. A roll or a dash the boss had in hand and that ends in the lava is one. The three scenes of A6.18's review by name. Then review 6's 8 scenes by name (adv3.mjs SEED=7201: at 938f088a all
    // 8 die, without the push none), and a roll along a lip beside the boss: it goes on along the lip, it does not stop there.
    async function ROLLS_() {
      // KNOWN OLDER SEEDS (ruling 44, batch 6): a red line on these says nothing new, the same scenes are red at 6e40815d (its boss.js under this test).
      // to and fro: seed=6181;n=60 at 30 Hz (a roll at a charging boss), seed=44801;n=12 at 60 Hz (a dash at one). Over 0.3 m deep for over 0.5 s:
      // seed=44802 at 30 Hz (a roll, a charge, 0.63 s) and, with the dualies, at 144 Hz (a walk; 0.53 to 0.56 s on either tree, by what ran before it), seed=44801;n=12 at 30 Hz (dualies, a charge, 0.53 s)
      const seed = +(arg('seed') || [6180])[0], N = +(arg('n') || [25])[0], w0 = me.weaponId, s0 = me.sub?.id ?? me.subId, bot0 = me.bot; let h = seed;
      const rnd = () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const wet = (x, z) => { const g = L.groundHeight(x, z, 2.5); return !(g > 0.6) || Lv.covers(x, z, g, 0); }, dry = (x, z) => { const g = L.groundHeight(x, z, 2.5); return g > 0.9 && g < 2 && !Lv.covers(x, z, g, 0) && !L.pointInside(_p.set(x, g + 0.6, z), 0); };
      const ring8 = (x, z, r, fn) => { for (let k = 0; k < 8; k++) if (fn(x + Math.cos(k * Math.PI / 4) * r, z + Math.sin(k * Math.PI / 4) * r)) return true; return false; };
      const lip = (x, z) => { const g = L.groundHeight(x, z, 2.6); return ring8(x, z, 0.3, (a, b) => { const q = Math.abs(L.groundHeight(a, b, 2.6) - g); return q > 0.15 && q < 0.75; }); };
      const cells = [], seen = new Set();
      for (const i of nav.planIds) { const [cx, cz] = nav.xz(i); for (let k = 0; k < 12; k++) for (const d of [0, 1.5, 3, 4.5]) { const x = Math.round((cx + Math.cos(k * Math.PI / 6) * d) * 2) / 2, z = Math.round((cz + Math.sin(k * Math.PI / 6) * d) * 2) / 2, key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); if (dry(x, z) && (ring8(x, z, 0.5, wet) || ring8(x, z, 1, wet) || lip(x, z))) cells.push([x, z]); } }
      // o: { hz, T, at, boss: [x, z, yaw], mot: [m/s, rad/s], kind, drive(it, t) }: the scene once; ctl: the push a no-op
      const WPN = { roll: 'twins', dual: 'dualies', dash: 'shooter' };
      const run = (o, ctl) => {
        const dt = 1 / o.hz, pd = L.spawnPads[me.team], it = me.intent, still = () => { it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
        noPush = false; rolled = false; mot = motions.stand; pose = false; me.bot = null; still();
        if (!me.alive) me.respawn();
        me.superJumpState = null; me.climbing = false; me.form = 'kid'; me.jumpBuffer = 0; me.weaponRunner.reset(); me.setWeapon(WPN[o.kind]); me.setSub('dash'); me._bossEase = null; me._bossPush = null;
        G.projectiles.clear?.(); G.subs?.clear?.();
        const place = () => { boss.pos.set(o.boss[0], nav.floorAt(o.boss[0], o.boss[1]), o.boss[1]); boss.yaw = o.boss[2]; };
        for (let i = 0; i < 2; i++) { place(); me.pos.set(pd.x + 3, pd.y + 0.05, pd.z); me.vel.set(0, 0, 0); fr(dt); }
        place(); me.pos.set(o.at[0], L.groundHeight(o.at[0], o.at[1], 2.5) + 0.005, o.at[1]); me.vel.set(0, 0, 0); me.grounded = true; mot = o.mot; pose = true; noPush = ctl;
        const r = { lava: 0, over: 0, solid: 0, fro: 0, deep: 0, went: 0, pressed: 0, tr: [] }; let last = null, lastN = null, px = me.pos.x, pz = me.pos.z, sp = 0, pairs = 0, x0 = px, z0 = pz;
        for (let f = 0; f < o.T * o.hz; f++) {
          still(); o.drive(it, f / o.hz); me.invuln = 99; me.hp = PLAYER.hp; me.ink = PLAYER.inkMax; if (m.time < 100) m.time = 150;
          Fs = []; fr(dt);
          if (lineNow()) r.pressed = 1;
          for (const F of Fs) {
            const nx = F.x - px, nz = F.z - pz, nl = Math.hypot(nx, nz); px = F.x; pz = F.z;
            if (F.len > F.bound + 0.02) r.over++;
            if (F.p1 > F.p0 + 0.02) r.solid++;
            if (last && last.len > 0.1 && F.len > 0.1 && (last.m[0] * F.m[0] + last.m[1] * F.m[1]) / (last.len * F.len) < -0.5) r.fro++;
            if (lastN && nl > 0.1 && lastN[2] > 0.1 && (lastN[0] * nx + lastN[1] * nz) / (nl * lastN[2]) < -0.5 && F.d0 > 0 && ++pairs >= 3) r.fro++;
            sp = F.d1 > 0.3 ? sp + F.dt : 0; r.deep = Math.max(r.deep, sp); last = F; lastN = [nx, nz, nl];
          }
          r.went = Math.max(r.went, Math.hypot(me.pos.x - x0, me.pos.z - z0));
          if (r.tr.length < 60) { const D = lineNow(); r.tr.push([f, r2(me.pos.x), r2(me.pos.y), r2(me.pos.z), me.grounded ? 'g' : 'a', 'v', r2(me.vel.x), r2(me.vel.z), D ? ['line', r2(D.x), r2(D.z)] : '-', 'k', me._bossEase?.k, 'boss', r2(boss.pos.x), r2(boss.pos.z), r2(boss.yaw)]); }
          if (!me.alive || Lv.under(me.pos) || me.pos.y < -0.2) { r.lava = r2((f + 1) / o.hz); break; }
        }
        r.end = [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)]; r.deep = r2(r.deep); noPush = false; me.bot = bot0; mot = motions.stand; return r;
      };
      // (the dualies last and from numbers of their own: a seed's rolls and dashes are the scenes they were before A6.21)
      const kinds = ['roll', 'dash', 'dual'], main = rnd; let hd = seed ^ 0x2f6b1d; const MO = ['stand', 'walk', 'charge', 'turn'], AFTER = ['boss', 'free'];
      for (const hz of HZS) {
        const by = {}, bad = [], tot = { n: 0, pressed: 0, lava: 0, ctlLava: 0, only: 0, shovedBefore: 0, over: 0, solid: 0, fro: 0, deepest: 0, over05: 0 };
        const own = []; for (const kind of kinds) for (const mo of MO) for (const after of AFTER) {
          const rnd = kind === 'dual' ? () => { const h0 = h; h = hd; const v = main(); hd = h; h = h0; return v; } : main;
          const q = (by[kind + '/' + mo + '/' + after] = { n: 0, lava: 0, only: 0, deep: 0 }); let tries = 0;
          while (q.n < N && tries++ < 20000) {
            const c = cells[(rnd() * cells.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, a = rnd() * 6.283, dist = 2.3 + rnd() * 3.5, yr = rnd() * 6.283, off = (rnd() - 0.5) * 2.09, cv = rnd();
            if (!dry(x, z)) continue;
            const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'walk' || mo === 'charge' ? a + yr / 6.283 - 0.5 : yr; if (!nav.poseOk(bx, bz, yaw)) continue;
            const gap = Math.min(...C0.map(([cz, R]) => Math.hypot(x - bx - Math.sin(yaw) * cz, z - bz - Math.cos(yaw) * cz) - R)); if (gap < 0.1 || gap > 3) continue;
            const to = Math.atan2(bx - x, bz - z) + off, dx = Math.sin(to), dz = Math.cos(to);
            const drive = (it, t) => {
              if (t < 0.12) it.move.set(dx, 0, dz); else if (after === 'boss') { const ex = boss.pos.x - me.pos.x, ez = boss.pos.z - me.pos.z, l = Math.hypot(ex, ez) || 1; it.move.set(ex / l, 0, ez / l); }
              if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; }
            };
            const o = { hz, T: 1.2, at: [x, z], boss: [bx, bz, yaw], kind, drive, mot: { stand: [0, 0], walk: [3.8, 0], charge: [14 + cv * 3, 0], turn: [0, [1.75, -1.75, 3.5, -3.5][(cv * 4) | 0]] }[mo] };
            const r = run(o, false); q.n++; tot.n++; tot.pressed += r.pressed; let only = false;
            if (r.lava) { tot.lava++; q.lava++; if (run(o, true).lava) tot.ctlLava++; else { only = true; tot.only++; q.only++;
              const p = run(o, 'press'); if (p.lava) { only = false; tot.shovedBefore++; own.push({ kind, mo, after, at: [r2(x), r2(z)], boss: [r2(bx), r2(bz), r2(yaw)], dir: [r2(dx), r2(dz)], lava: r.lava, withThePushOffFromTheRollOn: p.lava, end: r.end }); } } }
            for (const k of ['over', 'solid', 'fro']) if (r[k]) tot[k]++;
            q.deep = Math.max(q.deep, r.deep); tot.deepest = Math.max(tot.deepest, r.deep); if (r.deep > 0.5) tot.over05++;
            if (only || r.over || r.solid || r.fro || r.deep > 0.5) bad.push({ kind, mo, after, at: [r2(x), r2(z)], boss: [r2(bx), r2(bz), r2(yaw)], dir: [r2(dx), r2(dz)], lavaOnlyWithThePush: only ? r.lava : 0, over: r.over, solid: r.solid, fro: r.fro, deep: r.deep, end: r.end, trail: bad.length < 3 ? r.tr : undefined });
          }
        }
        R(`rolls (${hz} Hz): a player's one roll or dash at the boss within 1 m of the lava or on a lip: no lava death that the same press without the push has not (one shoved before its roll apart: shovedBefore); no push over the bound, into a solid, to and fro; never over 0.3 m deep for more than 0.5 s`, bad.length === 0 && tot.n === N * MO.length * AFTER.length * kinds.length && tot.pressed > tot.n * 0.95, { seed, cells: cells.length, ...tot, shoved: own, by, bad: bad.slice(0, 12) });
      }
      // review 6's 8 scenes (adv3.mjs SEED=7201, 60 Hz): the stick at the boss, a roll / a dash pressed again and again for 1.5 s
      const EIGHT = [
        ['roll', [4.683, 19.292], [1.7709, 12.3626, 0.15985], [14.5157, 0]], ['roll', [15.798, 0.611], [13.0958, -3.2467, 0.47578], [3.8, 0]], ['dash', [13.724, 6.926], [13.8402, 1.1433, 6.0275], [14.1139, 0]], ['dash', [-10.18, -22.647], [-14.392, -24.8787, 1.3164], [3.8, 0]],
        ['dash', [4.975, 12.114], [2.9053, 6.6518, 0.22471], [16.1636, 0]], ['dash', [-4.592, -21.396], [-2.7828, -14.661, 3.33921], [16.2796, 0]], ['dash', [4.398, 22.88], [7.6626, 26.2036, 4.08907], [3.8, 0]], ['roll', [17.129, 21.401], [9.6844, 26.1438, 2.05282], [16.1026, 0]]];
      const rows = EIGHT.map(([kind, at, bs, mt], i) => {
        const drive = (it, t) => { const dx = boss.pos.x - me.pos.x, dz = boss.pos.z - me.pos.z, l = Math.hypot(dx, dz) || 1; it.move.set(dx / l, 0, dz / l); me.aimYaw = Math.atan2(dx, dz); if (kind === 'roll') { it.fire = true; it.jump = (t * 5 | 0) % 2 === 1; } else it.sub = (t * 3 | 0) % 2 === 1; };
        const o = { hz: 60, T: 1.5, at, boss: bs, kind, drive, mot: mt }, on = run(o, false), off = run(o, true);
        return { scene: '7201-' + (i + 1), kind, at, lava: on.lava, end: on.end, withoutThePush: off.lava, deep: on.deep, over: on.over, solid: on.solid, fro: on.fro, trail: on.lava ? on.tr : undefined };
      });
      R('rolls: review 6\'s 8 scenes (SEED=7201: 3 rolls, 5 dashes at the boss, each in the lava at 938f088a and dry without the push): 0 in the lava', rows.every((r) => !r.lava && !r.over && !r.solid && !r.fro && r.deep <= 0.5), { dead: rows.filter((r) => r.lava).length, deadWithoutThePush: rows.filter((r) => r.withoutThePush).length, rows });
      // [A6.21] A6.18's review (mine0.mjs, SEED=44105 ids 3942 and 6691, SEED=44106 id 1512): a charging boss shoves the kid ALONG its roll or its dash without bending
      // the line; the stick let go. At 938f088a and at 6e40815d each ends in the lava, dry without the push and dry with it off from the roll on
      const THREE_ = [
        ['44105-3942', 'dual', 60, [-11.07451, -23.67029], [-13.74082, -27.31745, 0.606049], 15.67253, [-0.861289, 0.508116]], ['44105-6691', 'dual', 144, [14.332131, -4.859349], [11.188131, -1.386457, 2.497369], 15.24285, [0.56936, 0.822088]],
        ['44106-1512', 'dash', 60, [8.319076, 7.870464], [3.064919, 9.232974, 1.938519], 15.61113, [-0.310373, 0.950615]]];
      const rows3 = THREE_.map(([scene, kind, hz, at, bs, v, d]) => {
        const drive = (it, t) => { if (t < 0.12) it.move.set(d[0], 0, d[1]); if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
        const o = { hz, T: 1.1, at, boss: bs, kind, drive, mot: [v, 0] }, on = run(o, false), off = run(o, true), press = run(o, 'press');
        return { scene, kind, hz, at, pressed: on.pressed, lava: on.lava, end: on.end, withoutThePush: off.lava, withThePushOffFromTheRollOn: press.lava, deep: on.deep, over: on.over, solid: on.solid, fro: on.fro, trail: on.lava ? on.tr : undefined };
      });
      R('rolls: the 3 scenes of A6.18\'s review (two dualies rolls, one dash: a charging boss shoves the kid along its own line, the stick let go; each in the lava at 6e40815d, dry without the push): 0 in the lava', rows3.every((r) => r.pressed && !r.lava && !r.withoutThePush && !r.withThePushOffFromTheRollOn && !r.over && !r.solid && !r.fro && r.deep <= 0.5), { dead: rows3.filter((r) => r.lava).length, rows: rows3 });
      // along the north causeway's east lip (0.3 to 0.6 m in), the boss's flank beside it, the press along the lip and up to 30 degrees into the boss,
      // against the same press by the boss 3.2 m further in, where the lava is out of a roll's reach
      const al = [], ex = edgeAt(0, 17.5, 1, 1.2);
      for (const hz of HZS) for (const kind of kinds) for (const sg of [1, -1]) for (const ins of [0.3, 0.45, 0.6]) for (const turn of [0, 0.25, 0.5]) for (const gap of [0.02, 0.15]) {
        const kz = 17.5 - sg * 1.2, dx = -Math.sin(turn), dz = sg * Math.cos(turn);
        const o = (kx) => ({ hz, T: 0.45, at: [kx, kz], boss: [kx - C0[1][1] - gap, 17.5 - C0[1][0], 0], kind, mot: [0, 0], drive: (it, t) => { if (t < 0.12) it.move.set(dx, 0, dz); if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } } });
        const on = run(o(ex - ins), false), mid = run(o(ex - ins - 3.2), false); al.push({ hz, kind, sg, ins, turn, gap, lava: on.lava, went: r2(on.went), inTheMiddle: r2(mid.went), end: on.end, tr: on.tr });
      }
      const badA = al.filter((r) => r.lava || r.went < 0.8 * r.inTheMiddle);
      R('rolls: along a lip beside the boss (the north causeway\'s east edge, 0.3-0.6 m in, up to 30 degrees into the boss) a roll or a dash goes on along the lip: at least 0.8 of the way the same press goes by the boss in the middle of the causeway, never into the lava', badA.length === 0, { n: al.length, edge: r2(ex), least: Math.min(...al.map((r) => r2(r.went / r.inTheMiddle))), ways: al.filter((r) => r.hz === HZS[0]).map((r) => [r.kind, r.sg, r.ins, r.turn, r.gap, r.went, r.inTheMiddle]), bad: badA.slice(0, 4) });
      me.setWeapon(w0); if (s0) me.setSub(s0);
    }

    // [b5-caldera] fix round A6.24 (ruling 54): the boss's hand asks a Mitts leap for its whole flight. A body with NO brain charges a leap in
    // place beside the boss through the real buttons (fire, then jump, 0.15 to 0.6 s), the push on all the while, and lets go; the boss
    // stands, walks at it at 3.8 m/s or turns at 1.75 rad/s. The free flight is the same scene with the push off from the frame of the release on.
    // PAGE_ARGS 'only=leap;hz=30,60,120;seed=6240;n=100' (n leaps for each motion and stick; the second row 6 n for each motion, the third n)
    async function LEAP_() {
      const seed = +(arg('seed') || [6240])[0], N = +(arg('n') || [100])[0], w0 = me.weaponId, bot0 = me.bot, bt0 = boss.bt; let h = seed;
      const rnd = () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const wet = (x, z) => { const g = L.groundHeight(x, z, 2.5); return !(g > 0.6) || Lv.covers(x, z, g, 0); }, dry = (x, z) => { const g = L.groundHeight(x, z, 2.5); return g > 0.9 && g < 2 && !Lv.covers(x, z, g, 0) && !L.pointInside(_p.set(x, g + 0.6, z), 0); };
      const near = [], lips = [], seen = new Set();   // dry floor with the lava within 2.5 m; within 1.05 m
      m.time = 150; fr(1 / 60);
      for (const i of nav.planIds) { const [cx, cz] = nav.xz(i); for (let k = 0; k < 12; k++) for (const d of [0, 1.5, 3, 4.5]) { const x = Math.round((cx + Math.cos(k * Math.PI / 6) * d) * 2) / 2, z = Math.round((cz + Math.sin(k * Math.PI / 6) * d) * 2) / 2, key = x + ',' + z; if (seen.has(key)) continue; seen.add(key); if (!dry(x, z)) continue; const at = [0.35, 0.7, 1.05, 1.5, 2, 2.5].find((q) => { for (let j = 0; j < 12; j++) if (wet(x + Math.cos(j * Math.PI / 6) * q, z + Math.sin(j * Math.PI / 6) * q)) return true; return false; }); if (at) near.push([x, z]); if (at <= 1.05) lips.push([x, z]); } }
      const HAND = (await import('./src/game/kits/mitts.js')).MITTS.hand;   // (A6.24b: the flights the hand has flown, `most` for one body in one step; none on a tree without the cap)
      // o: { hz, at, boss: [x, z, yaw], mot, dir, pitch, hold, stick: [x, z] while it charges }; off: the push off from the release on; cut: { no, zero | v }, the push's work in its no-th frame set to that cut, and none after it
      const run = (o, off, cut = null) => {
        const dt = 1 / o.hz, pd = L.spawnPads[me.team], it = me.intent, still = () => { it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.jump = it.special = false; };
        noPush = false; rolled = false; mot = motions.stand; pose = false; me.bot = null; still(); m.time = 150;
        if (!me.alive) me.respawn();
        me.superJumpState = null; me.climbing = false; me.form = 'kid'; me.jumpBuffer = 0; me.weaponRunner.reset(); me.setWeapon('mitts'); G.projectiles.clear?.(); G.subs?.clear?.();
        const place = () => { boss.pos.set(o.boss[0], nav.floorAt(o.boss[0], o.boss[1]), o.boss[1]); boss.yaw = o.boss[2]; };
        for (let i = 0; i < 3; i++) { place(); me.pos.set(pd.x + 3, pd.y + 0.05, pd.z); me.vel.set(0, 0, 0); fr(dt); }
        place(); me.pos.set(o.at[0], L.groundHeight(o.at[0], o.at[1], 2.5) + 0.005, o.at[1]); me.vel.set(0, 0, 0); me.grounded = true; me._bossEase = null; me._bossPush = null; mot = o.mot; pose = true; if (off) noPush = 'leap'; pushNo = 0; force = cut; boss.bt = 100; boss._pushN = boss._heldN = 0;   // (no scene hangs on how long the one before it ran)
        const r = { lava: 0, way: 0, deep: 0, deepT: 0, touched: 0, leapt: 0, hang: 0, last: null }; let from = null, sp = 0;
        for (let f = 0; f < (o.hold + 2.3) * o.hz; f++) {
          const t = f / o.hz; still(); if (t < o.hold && o.stick) it.move.set(o.stick[0], 0, o.stick[1]); it.fire = t > 0.03 && t < o.hold; it.jump = t > 0.06 && t < o.hold; me.aimYaw = o.dir; me.aimPitch = o.pitch; me.invuln = 99; me.hp = PLAYER.hp; me.ink = PLAYER.inkMax;
          const x = me.pos.x, z = me.pos.z; Fs = []; fr(dt); const k = me.weaponRunner.kit;
          if (k?.leaping && !from) { from = [x, z]; r.leapt = 1; }
          for (const F of Fs) if (from) { if (F.d0 > 0) { r.touched++; r.last = F; } r.deep = Math.max(r.deep, F.d1); sp = F.d1 > 0.3 ? sp + F.dt : 0; r.deepT = Math.max(r.deepT, sp); }
          if (from) r.way = Math.hypot(me.pos.x - from[0], me.pos.z - from[1]);
          if (k?.leaping && me.grounded) r.hang++;
          if (!me.alive || Lv.under(me.pos) || me.pos.y < -0.2) { r.lava = r2(t + dt); break; }
        }
        r.from = from; r.end = [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)]; if (me.weaponRunner.kit?.leaping && !r.lava) r.hang++; noPush = false; force = null; me.bot = bot0; mot = motions.stand; return r;
      };
      const gapped = (a, e) => { let miss = 0; const l = Math.hypot(e[0] - a[0], e[2] - a[1]); for (let d = 0.2; d < l; d += 0.2) if (wet(a[0] + (e[0] - a[0]) * d / l, a[1] + (e[2] - a[1]) * d / l)) miss++; return miss >= 3; };
      // one scene: a kid by the boss's outline (gap0 to gap1 m outside it), its leap within `fan` of straight away from it (`to`: straight at it)
      const scene = (cells, mo, stick, hz, fan, to, gap0, gap1) => {
        for (let i = 0; i < 20000; i++) {
          const c = cells[(rnd() * cells.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, w = rnd() * 6.283, d = 1.9 + rnd() * (2.6 + gap1), yr = rnd(), dv = (rnd() - 0.5) * 2 * fan, q = rnd(), sg = rnd() < 0.5 ? 1 : -1; if (!dry(x, z)) continue;
          const bx = x - Math.sin(w) * d, bz = z - Math.cos(w) * d, yaw = mo === 'walk' ? w + (yr - 0.5) * 0.6 : yr * 6.283; if (!nav.poseOk(bx, bz, yaw)) continue;
          const gap = Math.min(...C0.map(([cz, R]) => Math.hypot(x - bx - Math.sin(yaw) * cz, z - bz - Math.cos(yaw) * cz) - R)); if (gap < gap0 || gap > gap1) continue;
          return { hz, at: [x, z], boss: [bx, bz, yaw], dir: w + dv + (to ? Math.PI : 0), pitch: (q - 0.4) * 0.6, hold: 0.15 + q * 0.45, stick: stick === 'away' ? [Math.sin(w), Math.cos(w)] : null, mot: { stand: [0, 0], walk: [3.8, 0], turn: [0, 1.75 * sg] }[mo] };
        }
        return null;
      };
      const say = (o) => ({ at: o.at.map(r2), boss: o.boss.map(r2), dir: r2(o.dir), hold: r2(o.hold) }), HZL = (arg('hz') || ['60']).map(Number), MO = ['walk', 'turn', 'stand'];
      const def = seed === 6240 && N === 100, was = (T, hz) => def && T[hz] ? T[hz] : null;   // (what 913db8a1's boss.js and mitts.js give on the same scenes; for other seeds only what needs no such number is judged)
      const WAS1 = { 60: { only: 2 }, 30: { only: 3 }, 120: { only: 2 } }, WAS2 = { 60: { only: 17, saved: 128 }, 30: { only: 17, saved: 125 }, 120: { only: 16, saved: 126 } }, WAS3 = { 60: { deep: 0.29, deepT: 0, over: 0 }, 30: { deep: 0.47, deepT: 0.05, over: 1 }, 120: { deep: 0.53, deepT: 0.06, over: 2 } };
      for (const hz of HZL) {
        const most = hz === 60 ? 0.02 : 0.04; pushMs = []; if (HAND) HAND.most = HAND.asks = HAND.flights = HAND.capped = 0;   // (ruling 55 d; a, below)
        {
          const by = {}, bad = []; let n = 0, only = 0, hang = 0;
          for (const stick of ['idle', 'away']) for (const mo of MO) {
            const q = (by[mo + '/' + stick] = { n: 0, touched: 0, cancelled: 0, only: 0 });
            for (let tries = 0; q.n < N && tries < 20 * N; tries++) {
              const o = scene(near, mo, stick, hz, Math.PI / 3, false, -0.1, 0.5); if (!o) break; const free = run(o, true); if (!free.leapt || free.lava || free.way < 2.5 || !gapped(free.from, free.end)) continue;
              const on = run(o, false); q.n++; n++; if (on.touched) q.touched++; hang += on.hang ? 1 : 0;
              if (on.lava) { q.only++; only++; } else if (on.way < 0.4 * free.way) q.cancelled++; else continue;
              if (bad.length < 12) bad.push({ mo, stick, ...say(o), lava: on.lava, way: r2(on.way), freeWay: r2(free.way), end: on.end, freeEnd: free.end });
            }
          }
          const w = was(WAS1, hz);
          R(`leap (${hz} Hz): a Mitts leap charged beside the boss and aimed within 60 degrees of straight away from it, whose free flight crosses lava and lands dry: at most ${100 * most} in 100 end under 40 % of their free way, beside a walking, a turning and a standing boss; no more end in the lava than at 913db8a1`, n === 6 * N && Object.values(by).every((q) => q.cancelled <= most * N) && only <= (w ? w.only : 0.01 * n) && !hang, { seed, n, only, at913db8a1: w, stillLeapingOnTheGround: hang, by, bad });
        }
        {
          const by = {}, dead = []; let n = 0, only = 0, proven = 0, saved = 0, hang = 0;
          for (const mo of MO) {
            const q = (by[mo] = { n: 0, touched: 0, lava: 0, only: 0, saved: 0 });
            for (let tries = 0; q.n < 6 * N && tries < 60 * N; tries++) {
              const o = scene(lips, mo, 'idle', hz, Math.PI, false, -0.1, 0.5); if (!o) break; const on = run(o, false); if (!on.leapt) continue; q.n++; n++; if (on.touched) q.touched++; hang += on.hang ? 1 : 0; if (on.lava) q.lava++;
              const free = on.touched ? run(o, true) : on; if (free.lava && !on.lava) { q.saved++; saved++; }
              if (on.lava && !free.lava) {
                q.only++; only++; const F = on.last, zero = run(o, false, { no: F.no, zero: true }), part = run(o, false, { no: F.no, v: F.v }), c = !!zero.lava && !!part.lava; if (c) proven++;
                dead.push({ mo, ...say(o), lava: on.lava, noneDry: c, end: on.end, freeEnd: free.end, allOut: [zero.lava, zero.end], partOut: [part.lava, part.end] });
              }
            }
          }
          const w = was(WAS2, hz);
          R(`leap (${hz} Hz): Mitts leaps in all directions from a lip beside the boss: at most 1 in 200 ends in the lava that is dry with the push off from its release on, and at most half of 913db8a1's; all of these but one at most are leaps for which nothing the hand could do was dry (flown again from its last frame in hand with all the speed out, and with the part toward the missing floor out: both end in the lava); the push saves as many as there (within 5 %)`, n === 3 * 6 * N && only <= n / 200 && only - proven <= 1 && (!w || (only <= w.only / 2 && saved >= 0.95 * w.saved)) && !hang, { seed, n, only, noneDry: proven, saved, at913db8a1: w, stillLeapingOnTheGround: hang, by, dead: dead.slice(0, 12) });
        }
        {
          const by = {}, worst = []; let n = 0, deep = 0, deepT = 0, over = 0, sum = 0;
          for (const mo of MO) {
            const q = (by[mo] = { n: 0, touched: 0, deep: 0, deepT: 0, over: 0, lava: 0 });
            for (let tries = 0; q.n < N && tries < 20 * N; tries++) {
              const o = scene(near, mo, 'idle', hz, Math.PI / 6, true, 0, 3); if (!o) break; const on = run(o, false); if (!on.leapt) continue; q.n++; n++; if (on.touched) q.touched++; if (on.lava) q.lava++;
              q.deep = Math.max(q.deep, r2(on.deep)); q.deepT = Math.max(q.deepT, r2(on.deepT)); if (on.deepT > 0) { q.over++; worst.push({ mo, ...say(o), deep: r2(on.deep), deepT: r2(on.deepT), end: on.end }); } sum += on.deepT;
            }
            deep = Math.max(deep, q.deep); deepT = Math.max(deepT, q.deepT); over += q.over;
          }
          const w = was(WAS3, hz);
          R(`leap (${hz} Hz): a leap at the boss from all round it is stopped by it as it was: never deeper in it, nor longer over 0.3 m deep, than at 913db8a1`, n === 3 * N && (!w || (deep <= w.deep + 0.01 && deepT <= w.deepT + 0.02 && over <= w.over)), { seed, n, deep, deepT, over, sumT: r2(sum), at913db8a1: w, by, worst: worst.slice(0, 12) });
        }
        {   // [b5-caldera] fix round A6.24b (ruling 55 a): what the hand's asks cost. The count is the same on every machine; the ms (of the push in every step with a leaping body in the boss) only trips at twice the ruling's limit
          const v = pushMs.sort((a, b) => a - b), ms = v.length ? { steps: v.length, mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), p99: +v[(v.length * 0.99) | 0].toFixed(2), max: +v[v.length - 1].toFixed(2), over2ms: v.filter((q) => q > 2).length } : null;
          R(`leap (${hz} Hz): the hand flies at most ${HAND ? HAND.max : 'a fixed number of'} whole flights for one body in one step of the game, and the push costs at most 2 ms at p99 with a leap in hand`, HAND && HAND.max <= 12 && HAND.flights > 0 && HAND.most <= HAND.max && ms && ms.p99 <= 2, { hand: HAND || null, ms });
        }
      }
      me.setWeapon(w0); boss.bt = bt0; me._bossEase = null; me._bossPush = null;
    }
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
  //       own edge guard lets it, the kid as far as a 0.6 m look ahead lets it (along the edge too, since A6.18); [A6.18] the kid rolling or dashing at the boss once) placed 0.25-3 m inside a lava edge of the
  //       boss's ground (a floor cell of the 1.2 / 1.8 tiers with the lava below beside it, within 4.5 m of its plan),
  //       the boss 2.3-5 m off (a charge 5-10 m), 3 s each
  async function A63() {
    const nav = boss.nav, brain = boss.brain, realUpd = brain.update, realPush = boss._pushActors, realHurt = boss.hz._hurtLocal;
    const num = (k, d) => OPT[k] ? +OPT[k][0] : d;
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
    const steerVec = new V3(), meBot = me.bot, meW = me.weaponId, meS = me.subId;
    const setup = (A, kind, sq, beh, tx, tz, nx, nz, off) => {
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
        me.bot = meBot; me.bot && (me.bot.update = idle);
      } else {
        // [A6.18] (the autopilot's brain clears the kid's stick each frame before its update: the kid 'prop' told to walk stood. Off for
        // its scenes; 'mac' keeps the kid that stands pressed against the block, which is what it is about)
        me.bot = off === undefined ? meBot : null; a.weaponRunner.reset(); a.setWeapon(beh === 'roll' ? 'twins' : 'shooter'); if (beh === 'dash') a.setSub('dash');
        a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.sub = a.intent.jump = a.intent.special = false; a.intent.squid = sq;
      }
      let t = 0;
      return { a, drive: kind === 'bot' ? null : () => {
        const it = a.intent; it.squid = sq; it.fire = it.sub = it.jump = it.special = false;
        if (beh === 'roll' || beh === 'dash') {   // [A6.18] a player's one press at the boss (within 60 degrees), the stick held at it afterwards
          const dx = boss.pos.x - a.pos.x, dz = boss.pos.z - a.pos.z, q = Math.atan2(dx, dz) + (t < 0.12 ? off : 0); it.move.set(Math.sin(q), 0, Math.cos(q));
          if (beh === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; }
          t += 1 / 60; return;
        }
        const w = want(); let ok = true;
        if (beh === 'at' || (beh === 'along' && off !== undefined)) { const look = 0.6 + Math.hypot(a.vel.x, a.vel.z) * 0.17; if (lowAt(a.pos.x + w.x * look, a.pos.z + w.z * look) || lowAt(a.pos.x + w.x * 0.45, a.pos.z + w.z * 0.45)) ok = false; }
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
      const S0 = setup(P.A, P.kind, P.sq, P.beh, P.tx, P.tz, P.nx, P.nz, P.off);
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
        let kind = r() < 0.5 ? 'bot' : 'kid', sq = r() < 0.35; const beh = ['stand', 'along', 'at', 'roll', 'dash'][(r() * 5) | 0], press = beh === 'roll' || beh === 'dash'; if (press) { kind = 'kid'; sq = false; }
        const sgn = r() < 0.5 ? 1 : -1;
        return { i, mv, ph, A: [r2(ax), r2(az)], E: [r2(E[0]), r2(E[1])], nx: E[2], nz: E[3], tx: tx * sgn, tz: tz * sgn, bx: r2(bx), bz: r2(bz), yaw, dir: sgn, kind, sq, beh, off: press ? (((i * 7919) % 1000) / 1000 - 0.5) * 2.09 : 0, rs: (seed * 31 + i) >>> 0 };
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
      const beh = {}; for (const r of rows) { const b = (beh[r.kind + '/' + r.beh] ||= { n: 0, onLava: 0, ctlLava: 0, only: 0 }); b.n++; b.onLava += +r.on.lava; b.ctlLava += +r.ctl.lava; b.only += +(r.on.lava && !r.ctl.lava); }
      const by = {}; for (const r of rows) { const k = r.mv.replace(/\(.*/, ''); by[k] ||= { n: 0, pushed: 0, onLava: 0, ctlLava: 0 }; by[k].n++; if (r.on.pushed) by[k].pushed++; if (r.on.lava) by[k].onLava++; if (r.ctl.lava) by[k].ctlLava++; }
      R(`prop: seed ${seed}, placements ${from}-${from + count - 1} (${edges.length} edge cells): 0 lava deaths with the boss's body that the control (body off) does not have`, bad.length === 0 && rows.length >= count * 0.9, { seed, from, count, edges: edges.length, ran: rows.length, skipped, by, beh, pushedRuns: rows.filter((r) => r.on.pushed > 0).length, bad, ctlOnly: rows.filter((r) => r.ctl.lava && !r.on.lava).map((r) => r.i), sample: rows.slice(0, 2) });
    }
    brain.update = realUpd; boss._pushActors = realPush; boss.hz._hurtLocal = realHurt;
    me.bot = meBot; me.weaponRunner.reset(); me.setWeapon(meW); if (meS) me.setSub(meS);
  }
})();
