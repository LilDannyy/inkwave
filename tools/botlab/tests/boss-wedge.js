// [b5-caldera] fix round A5.1: HULLBREAKER never wedges at the south causeway's neck (and its twin, the stage is a 180° turn).
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/boss-wedge.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
//   (default: the squad held at its pad, so the boss walks its own goals — the gate; PAGE_ARGS=live: the bots play on,
//   information only: a fight may hold it at the spot; PAGE_ARGS=only=turn: the turn case alone, half a minute)
// boss-check run 4 at 48751cec: 97 s within 6 m of (-4.8, -24.4), camps 9, back-outs 7. Traced: from there its path's
// corner (-4.25, -24.25) is within 1.1 m and was skipped; the straight line to the next waypoint (-1.75, -21.25) puts its
// belly 0.17 m over the lava's edge at the first step (F0: floor clearance 1.33 < 1.5), every retry, back-out and re-path
// cut the same corner (bossBrain _walk; at 48751cec 36 of the 72 states below stayed 25 s). The boss is put down round
// the spot and its twin (3 x 3 spots 0.6-0.8 m apart, 8 headings), its walk's state cleared, 20 s each: gated, it is
// 6 m away inside 15 s from every state where a pose fits (a spot where none fits at any heading is no state it can be in:
// listed apart).
// [b5-caldera] fix round A6.13, the turn case: the boss in a heading its nav refuses turned one frame one way and the next
// frame back, for ever (57 and 61 s on the Mac mini: JOB-90, JOB-91). It is put down in those two poses and the first one's
// half-turn twin, phase 3, no path: it starts a move or is 0.3 m away within 4 s (at 458cba1b it stands in all of them).
(async () => {
  const g = window.__inkwave, m = g.match, dbg = g.debug, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const boss = __G.boss; if (!boss || !boss.brain) { R('boss', false); return out; }
  const args = String(window.__pageArgs || ''), live = /live/.test(args), only = (/only=(\w+)/.exec(args) || [])[1];
  dbg.freeze();
  const nav = boss.nav, Bn = boss.brain, r2 = (v) => +(+v).toFixed(2);
  const step = (s) => { const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) dbg.step(1000 / 60); };
  if (!live) for (const a of m.actors) if (a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; }
  step(8);
  const cellInfo = (x, z) => { const i = nav.cell(x, z); return { plan: i >= 0 ? nav.plan[i] : null, noGo: nav.noGo ? nav.noGo[i] : null, Dw: r2(nav.Dw[i]), Dv: r2(nav.Dv[i]), turns: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (nav.turnOk(x, z, (k * Math.PI) / 4) ? 1 : 0)).join(''), poses: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => (nav.poseOk(x, z, (k * Math.PI) / 4) ? 1 : 0)).join('') }; };
  const grid = []; for (let z = -27; z <= -21; z += 0.5) { let row = ''; for (let x = -9; x <= 3; x += 0.5) { const i = nav.cell(x, z); row += i < 0 ? ' ' : nav.plan[i] ? (nav.noGo && nav.noGo[i] ? 'n' : 'P') : nav.Dv[i] > 0.5 ? '.' : '~'; } grid.push(z.toFixed(1) + ' ' + row); }
  R('(information) the boss plan round the spot (x -9..3 by 0.5 → , z -27..-21 ↓; P plan, n noGo, . floor not in plan, ~ no floor)', true, { grid, at: cellInfo(-4.8, -24.2) });
  const clearWalk = () => { Bn.path = null; Bn.goal = null; Bn.goalT = 0; Bn.pi = 0; Bn.stuckT = 0; Bn.speed = 0; Bn._tl = null; Bn._tw = 0; Bn._detour = null; Bn._wedge = null; Bn._cross = null; Bn.plan = null; Bn.cool = 1.5; Bn._reloc = null; Bn._anchor = null; Bn._camps = 0; Bn._backs = 0; Bn._half = null; if (Bn._bad) Bn._bad.length = 0; boss.anim = 0; boss.invuln = false; boss.stunned = false; m.time = Math.max(m.time, 90); };
  const run = (x, z, yaw) => {
    clearWalk(); boss.pos.x = x; boss.pos.z = z; boss.yaw = yaw; boss.move = null;
    let away = null, still = 0, maxStill = 0, prev = { x, z }, at12 = null, spell = 0;
    for (let t = 1; t <= 20; t++) {
      step(1);
      const p = boss.pos, d = Math.hypot(p.x - prev.x, p.z - prev.z);
      if (d < 0.15 && !boss.move) { still++; maxStill = Math.max(maxStill, still); } else still = 0;
      if (away === null && Math.hypot(p.x - x, p.z - z) > 6) away = t;
      if (Math.hypot(p.x - x, p.z - z) <= 6) spell++;
      if (t === 12 && away === null) at12 = { pos: [r2(p.x), r2(p.z)], yaw: r2(boss.yaw), move: boss.move?.id ?? null, goal: Bn.goal ? Bn.goal.map(r2) : null, path: Bn.path ? Bn.path.map((w) => w.map(r2)).slice(0, 6) : null, pi: Bn.pi, wedge: Bn._wedge ? { tryT: r2(Bn._wedge.tryT), back: r2(Bn._wedge.back) } : null, detour: Bn._detour ? r2(Bn._detour.yaw) : null, tl: !!Bn._tl, stuckT: r2(Bn.stuckT), speed: r2(Bn.speed), camps: Bn._camps, backs: Bn._backs, here: cellInfo(p.x, p.z) };
      prev = { x: p.x, z: p.z };
    }
    return { away, spell, maxStill, backs: Bn._backs || 0, camps: Bn._camps || 0, at12 };
  };
  if (g.mapDef?.id === 'caldera' && (!only || only === 'turn')) {
    // (JOB-91 gave no yaw for the second place: two headings of it that looped. Their goals as the Mac mini logged them)
    const PI = Math.PI, P = [[3.39, -23.95, -9.75, [-13.75, 1.75]], [-3.39, 23.95, -9.75 + PI, [13.75, -1.75]], [-0.92, 24.82, 5.7, [-1.25, -0.75]], [-0.92, 24.82, 6.0, [-1.25, -0.75]]];
    const hp0 = boss.hp, ph0 = boss.phase, res = [];
    for (const [x, z, yaw, goal] of P) {
      clearWalk(); Bn._uw = null; Bn.cool = 0; Bn.goal = goal.slice(); Bn.pendingPhase = 0; boss.move = null; boss.phase = 3; boss.hp = boss.maxHp * 0.3; boss.pos.x = x; boss.pos.z = z; boss.yaw = yaw;
      const refused = !nav.turnOk(x, z, yaw); let t = 0, by = null, flips = 0, last = 0;
      while (t < 4 && !by) { const y0 = boss.yaw; step(1 / 60); t += 1 / 60; const sg = Math.sign(boss.yaw - y0); if (sg && last && sg !== last) flips++; if (sg) last = sg; if (boss.move) by = 'move ' + boss.move.id; else if (Math.hypot(boss.pos.x - x, boss.pos.z - z) > 0.3) by = 'walk'; }
      res.push({ at: [x, z, r2(yaw)], refused, by, s: r2(t), flips });
    }
    boss.move = null; boss.phase = ph0; boss.hp = hp0; clearWalk();
    R('turn: in a heading its nav refuses, it turns out one way: a move started or 0.3 m away within 4 s, from each pose the Mac mini saw it stand in', res.every((q) => q.refused && q.by), res);
  }
  if (only === 'turn') return out;
  const rows = [], unfit = []; let n = 0, stay15 = 0, worstSpell = 0, backsAll = 0;
  if (g.mapDef?.id !== 'caldera') { R('(not Highmark Foundry: nothing to check)', true); return out; }
  for (const sg of [1, -1]) for (const x0 of [-5.6, -4.8, -4.0]) for (const z0 of [-24.8, -24.2, -23.6]) for (let k = 0; k < 8; k++) {
    const x = sg * x0, z = sg * z0;
    // (a spot where no heading's pose fits — its belly over the lava's edge at every heading — is no state the boss can
    // be in: every walk step keeps a pose that fits or the turn's rule, and neither holds there; listed apart, not gated)
    if (![0, 1, 2, 3, 4, 5, 6, 7].some((h) => nav.poseOk(x, z, (h * Math.PI) / 4))) { unfit.push([x, z]); continue; }
    const q = run(x, z, (k * Math.PI) / 4 + (sg < 0 ? Math.PI : 0)); n++; backsAll += q.backs; worstSpell = Math.max(worstSpell, q.spell);
    if (q.spell >= 15) stay15++;
    if (q.spell >= 15 || q.backs > 0) rows.push({ from: [x, z, k * 45 + (sg < 0 ? 180 : 0)], ...q });
  }
  R(`${live ? '(information: a fight may hold it there) ' : ''}wedge probe (${live ? 'squad live' : 'squad held'}): put down round (∓4.8, ∓24.2), it is 6 m away inside 15 s from every state`, live || stay15 === 0, { states: n, stay15, worstSpell, backsAll, unfitStarts: unfit.length, unfit: unfit.slice(0, 4), rows: rows.slice(0, 20) });
  return out;
})();
