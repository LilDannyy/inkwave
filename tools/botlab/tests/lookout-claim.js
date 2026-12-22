// [b5-caldera] Highmark Foundry, fix round A6.6: Tower Command's lookout claim (src/game/lava.js _lookPlan / _lookUse, fix round
// A6.1) has rules of its own; this is the test that fails without them. One long-range bot (a charger, the only long kit in
// the match, its own brain on, nobody near) stands on its side's lookout (Organ L, and its twin for the other team) and the plan
// claims it. The tower is held where the test puts it (its update off). Each scene at LOW (from the rise warning) and at HIGH:
//   keep — the tower in reach, its role a charger's (perch): it keeps the claim and the top for 7 s (so what follows is the rule's doing);
//   A    — its role turns to ride: the claim is gone within 0.6 s, and it is off the top within 6 s by a route it planned,
//          stays off it and lives (5 s more);
//   B, C — the tower goes out of reach + 3 m: the claim is gone 2 s later (1.5 … 3.1 s), off the top within 6 s as in A; the
//          tower comes back 3 s after the release: no new claim before the 8 s ban is over, one within 4 s after it;
//   D    — (HIGH) the tower stays out of reach past the ban: no new claim until it is back (10 s after the release), then one.
//   MAP=caldera MODE=tower PAGE=tools/botlab/tests/lookout-claim.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
//   PAGE_ARGS: hz=60 (default) or 30, reps=<seeds a scene> (default 2), only=<keep,A,BC,D>, at=<low,high>, team=<0|1>
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'), { towerPlan } = await import('./src/game/bots.js'), { on } = await import('./src/core/ctx.js');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), REPS = +(opt.reps || 2), ONLY = (opt.only || 'keep,A,BC,D').split(','), AT = (opt.at || 'low,high').split(','), TEAMS = opt.team === undefined ? [0, 1] : [+opt.team];
  const m = g.match, Lv = m.lava, T = m.tower, lvl = __G.level, dbg = g.debug, r2 = (v) => Math.round(v * 100) / 100;
  if (!Lv || !T) { R('Tower Command on a stage with lava', false, { map: lvl.layout?.id, tower: !!T }); return out; }
  dbg.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / HZ); } finally { g._skipRender = false; } };   // (one real frame of 1 / HZ s: debug.step(33 ms) would run two of 1/60)
  const rnd0 = Math.random; let s0 = 1;
  Math.random = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  T.update = () => {};
  const setS = (s) => { T.s = s; T._place(); }, bots = m.actors.filter((a) => a.bot && a !== m.local), brain = new Map(bots.map((a) => [a, a.bot.update])), P = towerPlan(), role = P.roleOf.bind(P);
  // (the team plan would deal the only bot near the tower the ride within a second or two, a rule-A release in every scene: the
  // test deals the claimant's role, a charger's own 'perch', until scene A turns it to ride)
  let rider = null, crew = null; P.roleOf = (a) => (a === rider ? 'ride' : a === crew ? 'perch' : role(a));
  const calm = (a) => { a.intent.move.set(0, 0, 0); for (const k of ['fire', 'squid', 'jump', 'sub', 'special']) a.intent[k] = false; };
  const put = (a, x, y, z) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; } a.weaponRunner?.reset?.(); if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); calm(a); a.pos.set(x, y, z); a.grounded = false; a._lavaFoot = null; a.invuln = 1e6; a.ink = 100; a.special = 0; a.form = 'kid'; };
  for (const a of m.actors) if (a.bot) { a.bot.update = () => calm(a); a.setWeapon('mitts'); }   // (no long kit but the scene's own)
  const charger = Object.entries((await import('./src/config.js')).WEAPONS).find(([, w]) => w.kind === 'charger')[0];
  let died = null; on('splatted', (e) => { died = [e.victim.name, e.cause || null, ...e.victim.pos.toArray().map(r2)]; });
  const floorOf = (a) => { if (!a.grounded || !(a.ground?.block >= 0)) return null; const b = lvl.blocks[a.ground.block], i = b?.lavaRider ? Lv.riders.indexOf(b.lavaRider) : -1; return i >= 0 ? Lv.W.riders[i].id || 'rider' + i : 'floor'; };
  const scene = (kind, at, team, seed) => {
    s0 = (seed * 7919 + team * 131 + (at === 'high' ? 17 : 0)) >>> 0; rider = null; died = null;
    const a = (crew = bots.find((b) => b.team === team)), b = a.bot, plan = Lv._lp || (Lv._lp = Lv._lookSetup()), W = plan[team];
    for (const x of bots) { x.bot.update = () => calm(x); x.bot._look = null; x.bot._lookBan = -1e9; x.bot.tRole = null; x.bot._lavaEsc = null; x.bot.path = null; x.bot.target = null; x.bot.mode = 'paint'; if (x !== a && x.weapon.kind !== 'mitts') x.setWeapon('mitts'); }
    for (const w of plan) if (w) { w.claim = null; w.L = null; }
    if (a.weaponId !== charger) a.setWeapon(charger);
    setS(0); Lv.debugT(at === 'high' ? 46 : 25.1);
    for (const x of m.actors) { const pad = lvl.spawnPads[x.team]; put(x, pad.x, pad.y + 0.1, pad.z); }
    const reach = b._range() * 1.05, dT = () => Math.hypot(T.pos.x - W.x, T.pos.z - W.z), near = dT();
    let far = 0, fd = 0; for (let s = -T.path.len[1]; s <= T.path.len[0]; s += 1) { setS(s); if (dT() > fd) { fd = dT(); far = s; } } setS(0);
    // on the top: the lookout's node nearest its middle
    const top = Lv.riders[W.ri].top, n = W.ids.map((id) => __G.nav.nodes[id]).sort((p, q) => Math.hypot(p.x - W.x, p.z - W.z) - Math.hypot(q.x - W.x, q.z - W.z))[0];
    put(a, n.x, top + 0.03, n.z);
    const L = { kind, at, team, seed, reach: r2(reach), near: r2(near), far: r2(fd), trail: [], floors: [], claims: [] };
    let t = 0, tc = -1, rel = -1, offAt = -1, routed = 0, back = false, last = -1, claim = false;
    const now = () => Lv.clock.t;
    const tick = () => {
      frame(); t += 1 / HZ;
      const c = W.claim === b && !!b._look;
      if (c !== claim) { claim = c; L.claims.push([r2(now()), c ? 'claim' : 'gone']); }
      const f = floorOf(a); if (f && f !== L.floors[L.floors.length - 1]?.[1]) L.floors.push([r2(now()), f]);
      if (rel >= 0 && offAt < 0) routed = Math.max(routed, b.path ? b.path.length - (b.pi | 0) : 0);
      if (t - last >= 0.5) { last = t; L.trail.push([r2(now()), ...a.pos.toArray().map(r2), f, b.mode, b.tRole, b.path ? b.path.length + '/' + b.pi : '-', c ? 'C' : '']); }
    };
    const on2 = () => Lv._onLookout(a, W.ri);
    for (let i = 0; i < 1.2 * HZ && !(claim && on2()); i++) tick();
    L.ready = claim && a.alive && on2() && near <= reach && fd > reach + 3;
    if (!L.ready) { L.bad = ['no claim to start with']; return L; }
    b.update = brain.get(a); b.repath = 0; b.goalTimer = 0;
    for (let i = 0; i < 1 * HZ; i++) tick();
    L.held = claim && on2(); L.bad = L.held ? [] : ['it did not hold the top before the scene']; tc = now();
    const say = (ok, what) => { if (!ok) L.bad.push(what); };
    if (kind === 'keep') { let ok = true; for (let i = 0; i < 6 * HZ; i++) { tick(); ok &&= claim && on2(); } say(ok, 'it left the claim or the top with the tower in reach'); say(a.alive && !died, 'splatted'); return L; }
    if (kind === 'A') rider = a; else setS(far);
    for (let i = 0; i < 4.5 * HZ && rel < 0; i++) { tick(); if (!claim) rel = now(); }
    L.released = rel < 0 ? null : r2(rel - tc);
    say(rel >= 0 && (kind === 'A' ? rel - tc <= 0.6 : rel - tc >= 1.5 && rel - tc <= 3.1), 'the claim: released after ' + L.released + ' s'); if (rel < 0) return L;
    // off the top, and what comes after it
    const till = kind === 'A' ? 11 : kind === 'BC' ? 12.4 : 12.4; let again = -1, onAgain = false, floorsN = L.floors.length;
    while (now() - rel < till && a.alive) {
      tick();
      if (offAt < 0 && !on2() && a.grounded) offAt = now();
      if (offAt >= 0 && again < 0 && on2()) onAgain = true;
      if (kind === 'BC' && !back && now() - rel >= 3) { back = true; setS(0); }
      if (kind === 'D' && !back && now() - rel >= 10) { back = true; setS(0); }
      if (again < 0 && claim) again = now();
      if (again >= 0 && now() - again > 0.3) break;
    }
    L.off = offAt < 0 ? null : r2(offAt - rel); L.routed = routed; L.landed = L.floors.slice(floorsN)[0]?.[1] || null; L.again = again < 0 ? null : r2(again - rel); L.died = died;
    say(offAt >= 0 && offAt - rel <= 6, 'on the top ' + (L.off ?? 'for good') + ' s after the release'); say(routed >= 2, 'no route planned off it (' + routed + ')');
    say(a.alive && !died, 'splatted'); if (kind === 'A') { say(!onAgain, 'back up on the top'); say(again < 0, 'a rider claimed again'); }
    if (kind === 'BC') { say(!(again >= 0 && again - rel < 7.9), 'a new claim inside the ban'); say(again >= 0 && again - rel <= 12, 'no new claim after the ban'); }
    if (kind === 'D') { say(!(again >= 0 && again - rel < 10), 'a new claim with the tower out of reach'); say(again >= 0 && again - rel <= 12, 'no new claim with the tower back'); }
    return L;
  };
  const NAME = { keep: 'keep: with the tower in reach and the perch role the claimant holds the top', A: 'A: made the rider, it lets the claim go and is off the top within 6 s by a route, alive', BC: 'B, C: with the tower out of reach for 2 s it lets go and is off the top within 6 s; no new claim in the 8 s ban, one after it', D: 'D: no new claim after the ban while the tower is out of reach, one once it is back' };
  try {
    for (const kind of ['keep', 'A', 'BC', 'D']) { if (!ONLY.includes(kind)) continue;
      for (const at of ['low', 'high']) { if (!AT.includes(at) || (kind === 'D' && at === 'low')) continue;
        const L = []; for (const team of TEAMS) for (let s = 1; s <= REPS; s++) L.push(scene(kind, at, team, s));
        const bad = L.filter((l) => l.bad.length);
        R(NAME[kind] + ' — ' + at.toUpperCase() + ', ' + HZ + ' Hz', L.length > 0 && !bad.length, { ok: L.length - bad.length, of: L.length, runs: L.map((l) => ({ team: l.team, released: l.released, off: l.off, routed: l.routed, landed: l.landed, again: l.again, bad: l.bad })), reach: L[0].reach, near: L[0].near, far: L[0].far, first: bad.slice(0, 2).map((l) => ({ claims: l.claims, floors: l.floors, died: l.died, trail: l.trail })) });
      } }
  } finally { Math.random = rnd0; }
  return out;
})()
