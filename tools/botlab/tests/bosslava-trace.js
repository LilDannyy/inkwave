// [b5-caldera] fix round A6.3: a logging copy of review-tools/bosslava.js (Boss Battle on Highmark, stepped 180 s at 60 Hz).
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs
// Same match, same pass line (no squad death in the lava). On top of it, every frame, for each squad body within 6 m of the
// boss: the boss's position, yaw and move; the body's position at the frame's start, after its own update (physics), after the
// boss's push and at the frame's end; which push branch moved it (plain / slide k / refused / none) and pushOk's answers;
// its velocity, grounded, form, intent and the edge guard's move in and out. Two kinds of event dump the last 90 frames:
//   lava   a squad death in the lava;
//   drop   a body the boss's body moved in the last 0.5 s that leaves the boss's floor (0.5 m under its 1.2 m tier),
//          lava death or not (the same fault, seen more often);
//   inside a squad body whose middle (0.3 m over the feet) is inside a solid (the last 40 frames): fails its own line.
// And how far the push moves a body in one frame (every _pushRuled call on an owned squad body): the longest move per boss
// move, and every move over 0.5 m with the spot it left it on looked at again here, by the level itself: the last answer
// pushOk gave for that spot (with the velocity after the push), the floor under it and along that velocity for the foot's
// radius + 0.25 s, no solid at its middle, no solid or missing floor on the straight way there. A body moved onto a spot
// that was refused, or that fails that second look, fails the line.
// A line beside it gives the same over a whole frame.
(async () => {
  const g = window.__inkwave, m = g.match, dbg = g.debug, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const boss = __G.boss, Lv = m.lava, S = m.stage, L = __G.level;
  R('boss match + lava', m.mode === 'boss' && !!boss, { lava: !!Lv, y: Lv ? +Lv.y.toFixed(2) : null });
  if (!boss) return out;
  const { on } = await import('./src/core/ctx.js');
  const { movePhaseAt } = await import('./src/boss/bossHazards.js');
  dbg.freeze();
  const _pi = new (await import('three')).Vector3();
  const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const squad = m.actors.filter((a) => a.team === 0 || a.bot);
  const ring = new Map(squad.map((a) => [a, []]));
  let F = null;   // this frame's records: actor -> rec
  const rec = (a) => F && F.get(a);
  // the writers: the push (and its slide, and pushOk's answers), the edge guard
  const push0 = boss._pushActors.bind(boss), slide0 = boss._pushSlide.bind(boss);
  let inPush = null;
  const FR = { moved: 0, over: { 0.25: 0, 0.5: 0, 1: 0 }, by: {}, big: [] };
  boss._pushActors = function (dt) {
    for (const a of squad) { const r = rec(a); if (r) { r.prePush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; r.preV = [r2(a.vel.x), r2(a.vel.z)]; } }
    inPush = true;
    const res = push0(dt);
    inPush = null;
    for (const a of squad) {
      const r = rec(a); if (!r) continue;
      r.postPush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)];
      // (the whole frame: up to three body circles push one after the other; measured on any version of boss.js)
      const l = Math.hypot(r.postPush[0] - r.prePush[0], r.postPush[2] - r.prePush[2]), id = boss.move ? boss.move.id + '/' + movePhaseAt(boss.move, boss.bt - boss.move.t0) : 'walk';
      if (l > 1e-4) { FR.moved++; for (const k of [0.25, 0.5, 1]) if (l > k) FR.over[k]++; FR.by[id] = Math.max(FR.by[id] || 0, r3(l)); if (l > 1) FR.big.push({ t: r2(simT), who: a.name, move: id, len: r3(l), from: r.prePush, to: r.postPush }); }
    }
    return res;
  };
  let curA = null;
  boss._pushSlide = function (a, S2, cx, cz, r, len, nx, nz) {
    const x0 = a.pos.x, z0 = a.pos.z; curA = a;
    const ok = slide0(a, S2, cx, cz, r, len, nx, nz);
    curA = null;
    const R0 = rec(a); if (R0) (R0.slides ||= []).push({ c: [r2(cx), r2(cz)], len: r3(len), n: [r2(nx), r2(nz)], ok, d: [r3(a.pos.x - x0), r3(a.pos.z - z0)] });
    return ok;
  };
  const pok0 = S.pushOk.bind(S);
  // (the velocity goes through: without it the module answers by the rule before A6.3, and the run would not be this code's)
  let asks = null;
  S.pushOk = function (a, x, z, vx, vz) {
    const v = pok0(a, x, z, vx, vz);
    if (inPush && vx !== undefined) {   // (the ring round the spot asks without a velocity: not logged)
      if (asks) asks.push({ x, z, vx, vz, ok: !!v });
      const R0 = rec(a); if (R0) (R0.pok ||= []).push([r2(x), r2(z), v ? 1 : 0, curA === a || (asks && asks.length > 1) ? 's' : 'p']);
    }
    return v;
  };
  // how far one push moves a body, and the second look at the spot
  const { PLAYER } = await import('./src/config.js');
  const M = { calls: 0, moved: 0, refused: 0, over: { 0.25: 0, 0.5: 0, 1: 0 }, by: {}, big: [], bad: [] };
  const solidAt = (x, y, z) => L.pointInside(_pi.set(x, y, z), 0);
  if (boss._pushRuled) {
    const ruled0 = boss._pushRuled.bind(boss);
    boss._pushRuled = function (a, ...rest) {
      if (!squad.includes(a)) return ruled0(a, ...rest);
      const x0 = a.pos.x, z0 = a.pos.z, y0 = a.pos.y, v0 = [r2(a.vel.x), r2(a.vel.y), r2(a.vel.z)], d0 = rest[5];
      asks = [];
      const ok = ruled0(a, ...rest), Q = asks; asks = null;
      const x = a.pos.x, z = a.pos.z, len = Math.hypot(x - x0, z - z0), id = boss.move ? boss.move.id + '/' + movePhaseAt(boss.move, boss.bt - boss.move.t0) : 'walk';
      M.calls++; if (!ok) M.refused++;
      if (len > 1e-4) M.moved++;
      for (const k of [0.25, 0.5, 1]) if (len > k) M.over[k]++;
      const B = (M.by[id] ||= { n: 0, max: 0 }); B.n++; if (len > B.max) B.max = r3(len);
      if (len <= 1e-4) return ok;
      const q = Q.filter((e) => Math.abs(e.x - x) < 1e-6 && Math.abs(e.z - z) < 1e-6).pop();
      const row = { t: r2(simT), who: a.name, kit: a.weapon?.kind, move: id, len: r3(len), kind: Q.indexOf(q) > 0 ? 'slide' : 'push', depthOf: r2(d0), from: [r2(x0), r2(y0), r2(z0)], to: [r2(x), r2(z)], g: a.grounded ? 1 : 0, v0, squid: a.form === 'squid', ok: q ? q.ok : null };
      if (!q || !q.ok) { row.why = 'moved onto a spot not answered yes'; M.bad.push(row); return ok; }
      if (len > 0.5) {
        const sq = a.form === 'squid', feet = a.grounded ? y0 : Math.min(y0, L.groundHeight(x0, z0, y0 + 0.05, sq)), top = feet + PLAYER.stepUp + 0.05;
        const fl = (px, pz) => { const gh = L.groundHeight(px, pz, top, sq); return { gh: r2(gh), ok: gh >= feet - 0.5 && !(Lv && Lv.covers(px, pz, gh, 0)) }; };
        const v = Math.hypot(q.vx, q.vz), reach = PLAYER.footRadius + 0.25 * v;
        row.feet = r2(feet); row.floor = fl(x, z); row.vAfter = r2(v); row.reach = r2(reach); row.solid = solidAt(x, top, z) || solidAt(x, feet + 0.3, z); row.ahead = 'floor'; row.way = 'clear';
        for (let s = 0.1; s <= reach && v > 1e-3; s += 0.1) { const px = x + (q.vx / v) * s, pz = z + (q.vz / v) * s; if (solidAt(px, top, pz)) { row.ahead = 'wall at ' + r2(s); break; } if (!fl(px, pz).ok) { row.ahead = 'NO FLOOR at ' + r2(s); break; } }
        for (let s = 0.1; s < len; s += 0.1) { const px = x0 + ((x - x0) * s) / len, pz = z0 + ((z - z0) * s) / len; if (solidAt(px, Math.max(y0, feet) + 0.6, pz)) { row.way = 'solid at ' + r2(s); break; } if (!fl(px, pz).ok) { row.way = 'no floor at ' + r2(s); break; } }
        M.big.push(row);
        if (!row.floor.ok || row.solid || row.ahead.startsWith('NO')) { row.why = 'the second look'; M.bad.push(row); }
      }
      return ok;
    };
  }
  for (const a of squad) if (a.bot) {
    const b = a.bot, eg = b._edgeGuard.bind(b);
    b._edgeGuard = function (A, mv) { const i = [r2(mv.x), r2(mv.z)]; eg(A, mv); const R0 = rec(A); if (R0) R0.eg = [i, [r2(mv.x), r2(mv.z)]]; };
  }
  // after the actors' own update: wrap bossMode.update (it runs right after them)
  const bm = m.bossMode, bmu = bm.update.bind(bm);
  bm.update = function (dt) {
    for (const a of squad) { const r = rec(a); if (r) { r.phys = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; } }
    const bx = boss.pos.x, bz = boss.pos.z, by = boss.yaw;
    const res = bmu(dt);
    F.boss = [r3(boss.pos.x), r3(boss.pos.y), r3(boss.pos.z), r3(boss.yaw), r3(boss.pos.x - bx), r3(boss.pos.z - bz), r3(boss.yaw - by), boss.move?.id || '-', boss.movePhase || '-'];
    return res;
  };
  const events = [], deaths = [];
  const off = on('splatted', (e) => { if (squad.includes(e.victim)) deaths.push({ a: e.victim, cause: e.cause, t: r2(simT), at: [r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)] }); });
  const dump = (a) => ring.get(a).slice(-90).map((r) => r);
  let simT = 0;
  const lastPushT = new Map(), floorY = new Map();
  for (let i = 0; i < 180 * 60 && m.state !== 'finish' && !boss.dead; i++) {
    F = new Map();
    for (const a of squad) {
      if (!a.alive || a.remote) continue;
      if (Math.hypot(boss.pos.x - a.pos.x, boss.pos.z - a.pos.z) > 6) continue;
      F.set(a, { t: r3(simT + 1 / 60), p0: [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)] });
    }
    dbg.step(1000 / 60); simT += 1 / 60;
    for (const [a, r] of F) {
      r.p1 = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; r.v = [r2(a.vel.x), r2(a.vel.y), r2(a.vel.z)]; r.g = a.grounded ? 1 : 0; r.f = a.form === 'squid' ? 's' : 'k';
      r.it = a.intent ? [r2(a.intent.move.x), r2(a.intent.move.z), a.intent.squid ? 1 : 0] : null; r.mode = a.bot ? a.bot.mode : 'me';
      r.boss = F.boss; r.bd = r2(Math.hypot(boss.pos.x - a.pos.x, boss.pos.z - a.pos.z));
      r.alive = a.alive ? 1 : 0;
      const T = ring.get(a); T.push(r); if (T.length > 180) T.shift();
      const moved = r.prePush && r.postPush && Math.hypot(r.postPush[0] - r.prePush[0], r.postPush[2] - r.prePush[2]) > 1e-4;
      if (moved) lastPushT.set(a, simT);
      if (a.grounded) floorY.set(a, a.pos.y);
      // a drop: pushed in the last 0.5 s, now under the boss's lowest floor (1.2 m) by 0.5 m, in the air; or inside a solid
      r.ins = L.pointInside(_pi.set(a.pos.x, a.pos.y + 0.3, a.pos.z), 0) ? 1 : 0;
      if (r.ins && !a._a63in) { a._a63in = 1; events.push({ kind: 'inside', who: a.name, kit: a.weapon?.kind, t: r2(simT), at: [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)], pushedAgo: r2(simT - (lastPushT.get(a) ?? -9)), trail: dump(a).slice(-40) }); }
      if (!r.ins) a._a63in = 0;
      if (!a.grounded && simT - (lastPushT.get(a) ?? -9) < 0.5 && floorY.has(a) && floorY.get(a) > 1.1 && a.pos.y < 0.7 && !a._a63drop) {
        a._a63drop = simT;
        events.push({ kind: 'drop', who: a.name, kit: a.weapon?.kind, t: r2(simT), at: [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)], floor: r2(floorY.get(a)), trail: dump(a) });
      }
    }
    for (const a of squad) if (a._a63drop && a.grounded) a._a63drop = 0;
    // deaths this frame: dump the trail
    while (deaths.length) {
      const d = deaths.shift();
      if (d.cause === 'lava') events.push({ kind: 'lava', who: d.a.name, kit: d.a.weapon?.kind, t: d.t, at: d.at, trail: dump(d.a) });
      else events.push({ kind: 'death', who: d.a.name, cause: d.cause, t: d.t, at: d.at });
    }
  }
  off();
  const lava = events.filter((e) => e.kind === 'lava'), drops = events.filter((e) => e.kind === 'drop'), inside = events.filter((e) => e.kind === 'inside');
  R('no squad death in the lava (Boss Battle holds it LOW)', lava.length === 0, { lavaY: Lv ? r2(Lv.y) : null, simT: r2(simT), deaths: events.filter((e) => e.kind === 'death' || e.kind === 'lava').map((e) => e.cause || 'lava'), lava });
  R("no squad body's middle inside a solid within 6 m of the boss", inside.length === 0, { n: inside.length, inside });
  M.big.sort((a, b) => b.len - a.len);
  R('the push in one frame: never onto a spot refused; every move over 0.5 m stands on floor, floor ahead, no solid', M.bad.length === 0 && (M.calls > 0 || !boss._pushRuled), { ...M, big: M.big.slice(0, 12), bigN: M.big.length, notClear: M.big.filter((e) => e.way !== 'clear') });
  FR.big.sort((a, b) => b.len - a.len);
  R('the push over a whole frame (all three body circles), information', true, { ...FR, big: FR.big.slice(0, 12) });
  R('drops (a body the boss moved in the last 0.5 s off its floor), information', true, { n: drops.length, drops });
  return out;
})();
