// [b5-caldera] fix round A6.3: a logging copy of review-tools/bosslava.js (Boss Battle on Highmark, stepped 180 s at 60 Hz).
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs
// Same match, same pass line (no squad death in the lava). On top of it, every frame, for each squad body within 6 m of the
// boss: the boss's position, yaw and move; the body's position at the frame's start, after its own update (physics), after the
// boss's push and at the frame's end; which push branch moved it (plain / slide k / refused / none) and pushOk's answers;
// its velocity, grounded, form, intent and the edge guard's move in and out. Two kinds of event dump the last 90 frames:
//   lava   a squad death in the lava;
//   drop   a body the boss's body moved in the last 0.5 s that leaves the boss's floor (0.5 m under its 1.2 m tier),
//          lava death or not (the same fault, seen more often);
//   inside a squad body whose middle (0.3 m over the feet) is inside a solid (the last 40 frames).
(async () => {
  const g = window.__inkwave, m = g.match, dbg = g.debug, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const boss = __G.boss, Lv = m.lava, S = m.stage, L = __G.level;
  R('boss match + lava', m.mode === 'boss' && !!boss, { lava: !!Lv, y: Lv ? +Lv.y.toFixed(2) : null });
  if (!boss) return out;
  const { on } = await import('./src/core/ctx.js');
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
  boss._pushActors = function () {
    for (const a of squad) { const r = rec(a); if (r) { r.prePush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; r.preV = [r2(a.vel.x), r2(a.vel.z)]; } }
    inPush = true;
    const res = push0();
    inPush = null;
    for (const a of squad) { const r = rec(a); if (r) r.postPush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; }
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
  S.pushOk = function (a, x, z) {
    const v = pok0(a, x, z);
    if (inPush) { const R0 = rec(a); if (R0) (R0.pok ||= []).push([r2(x), r2(z), v ? 1 : 0, curA === a ? 's' : 'p']); }
    return v;
  };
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
  const lava = events.filter((e) => e.kind === 'lava'), drops = events.filter((e) => e.kind === 'drop' || e.kind === 'inside');
  R('no squad death in the lava (Boss Battle holds it LOW)', lava.length === 0, { lavaY: Lv ? r2(Lv.y) : null, simT: r2(simT), deaths: events.filter((e) => e.kind !== 'drop').map((e) => e.cause || 'lava'), lava });
  R('drops (a body the boss moved in the last 0.5 s off its floor), information', true, { n: drops.length, drops });
  return out;
})();
