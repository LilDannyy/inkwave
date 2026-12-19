// reviewer 5 (play): does the rise warning start an escape for a bot that is busy breaking the Bazookarp's shell
// (bots.js: karpAim sets thrAim, and the stage's botAct runs only when !thrAim || stageUrgent)?
// The shell rests on dry ground beside drowning floor; 3 bots per team are put on drowning floor within 4-14 m of it with
// a line of sight, in paint mode, at the rise warning; brains on; invulnerable to weapons. Counted: lava deaths, the frames
// each bot spent in karpAim (b.kBreaking fresh), escN, and where each one stood when the ledges turned deadly.
//   MAP=caldera MODE=bazookarp PAGE=.../karpbreak.js PAGE_ARGS='trials=10'
(async () => {
  const g = window.__inkwave, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const TRIALS = +(opt.trials || 10), CTRL = opt.ctrl === '1';
  const THREE = await import('three');
  const { on } = await import('./src/core/ctx.js');
  const m = g.match, Kp = m?.karp, Lv = m?.lava, W = __G.lavaWorld, M = W?.navMeta, nav = __G.nav, dbg = g.debug, lvl = __G.level;
  R('bazookarp + lava', !!Kp && !!Lv && !!M);
  if (!Kp || !Lv || !M) return out;
  dbg.freeze();
  const step = (s, hz = 30) => { const n = Math.max(1, Math.round(s * hz)); for (let i = 0; i < n; i++) dbg.step(1000 / hz); };
  const setT = (t) => { Lv.debugT(t); step(1 / 30); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const r2 = (v) => Math.round(v * 100) / 100;
  const bots = m.actors.filter((a) => a.bot && a !== m.local);
  const upd = new Map(bots.map((b) => [b, b.bot.update]));
  const freeze = () => { for (const b of bots) { b.bot.update = () => {}; b.intent.move.set(0, 0, 0); b.intent.fire = b.intent.squid = b.intent.jump = false; } };
  freeze();
  const F = Kp.field, sLow = F.stateOf('low'), sHigh = F.stateOf('high');
  const MV = Lv.sched.moves, TW = Lv.sched.T.warn, wRise = MV[0].t0 - TW, deadly = MV[0].t0 + 3.8;
  setT(18); step(0.2);
  const roLow = F.states[sLow].restOk, roHigh = F.states[sHigh].restOk;
  // dry rest nodes (restOk at HIGH) with drowning floor (kind 1) 4-14 m away in sight
  const kind1 = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1 && n.y < 0.6);
  const los = (p, q) => __G.physics.los(V(p.x, p.y + 1.1, p.z), V(q.x, q.y + 0.8, q.z));
  const rests = nav.nodes.filter((n) => nav.valid[n.id] && roHigh[n.id] && M.kind[n.id] === 0 && kind1.filter((k) => { const d = Math.hypot(k.x - n.x, k.z - n.z); return d > 4 && d < 14 && los(k, n); }).length >= 6);
  const pick = []; while (pick.length < 12 && pick.length < rests.length) { let best = null, bd = -1; for (const n of rests) { const d = Math.min(...pick.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } pick.push(best); }
  R('rest spots', pick.length > 0, { n: rests.length, pick: pick.map((n) => [r2(n.x), r2(n.y), r2(n.z)]) });
  const KITS = (opt.kits || 'shooter,blaster,charger,twins,spinner,roller,brush,blade,bow,brolly,bucket,mitts').split(',');
  const deaths = [], rows = [];
  const off = on('splatted', (e) => { if (bots.includes(e.victim)) deaths.push({ who: e.victim.name, cause: e.cause, t: r2(Lv.clock.t), at: [r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)], kit: e.victim.weapon?.kind, mode: e.victim.bot?.mode }); });
  let breakFrames = 0, crewFrames = 0;
  for (let tr = 0; tr < TRIALS; tr++) {
    freeze();
    const rn = pick[tr % pick.length];
    setT(wRise - 0.6);
    Kp._reform(V(rn.x, rn.y, rn.z), rn.id); step(0.1);
    for (const b of bots) { if (!b.alive) b.respawn(); b.superJumpState = null; const pad = lvl.spawnPads[b.team]; b.pos.set(pad.x, pad.y + 0.1, pad.z); b.vel.set(0, 0, 0); b.invuln = 1e6; }
    if (m.local) { const pad = lvl.spawnPads[m.local.team]; m.local.pos.set(pad.x, pad.y + 0.1, pad.z); m.local.invuln = 1e6; }
    const near = kind1.filter((k) => { const d = Math.hypot(k.x - rn.x, k.z - rn.z); return d > 4 && d < 14 && los(k, rn); });
    const crew = [];
    for (let i = 0; i < 6 && i < near.length; i++) {
      const team = bots.filter((x) => x.team === tr % 2), b = team[i % team.length]; if (crew.includes(b)) continue;
      const n = near[Math.floor((i + 0.5) * near.length / 6)];
      const K = KITS[(tr + i) % KITS.length]; if (b.weapon?.kind !== K) b.setWeapon(K);
      b.weaponRunner?.reset?.(); b.ink = 100;
      b.pos.set(n.x, n.y + 0.02, n.z); b.vel.set(0, 0, 0); b.grounded = false; b._lavaFoot = null;
      b.bot.update = upd.get(b); b.bot.path = null; b.bot.repath = 0; b.bot.goalTimer = 0; b.bot._lavaEsc = false; b.bot.mode = 'paint'; b.bot.escN = 0;
      crew.push(b);
    }
    step(0.5);
    const kb0 = new Map(crew.map((b) => [b, 0]));
    const d0 = deaths.length;
    let guard = 0; const lim = Math.ceil((deadly + 1.0 - Lv.clock.t) * 30) + 30;
    while (Lv.clock.t < deadly + 1.0 && guard++ < lim) {
      if (CTRL && Kp.shell) Kp.shell.state = 'broken';
      step(1 / 30);
      for (const b of crew) { crewFrames++; if (b.bot.kBreaking && G_time() - b.bot.kBreaking < 0.05) { breakFrames++; kb0.set(b, kb0.get(b) + 1); } }
    }
    rows.push({ guard, state: m.state, phase: Kp.phase, holder: Kp.holder ? Kp.holder.name : null, tr, rest: [r2(rn.x), r2(rn.y), r2(rn.z)], shell: Kp.shell?.state, crew: crew.map((b) => ({ who: b.name, kit: b.weapon?.kind, alive: b.alive, foot: Lv._foot(b).kind, at: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], breakS: r2(kb0.get(b) / 30), escN: b.bot.escN || 0, mode: b.bot.mode })), deaths: deaths.slice(d0) });
    freeze();
  }
  function G_time() { return __G.time; }
  off();
  const lava = deaths.filter((d) => /lava/i.test(String(d.cause)));
  R(`karpbreak: ${TRIALS} trials, crew on drowning floor in sight of the shell at the rise warning — no lava death`, lava.length === 0, { lavaDeaths: lava.length, deaths: deaths.slice(0, 12), breakS: r2(breakFrames / 30), crewS: r2(crewFrames / 30), ctrl: CTRL });
  R('rows', true, rows);
  return out;
})();
