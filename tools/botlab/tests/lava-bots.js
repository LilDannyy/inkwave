// The lava's bots, repeated (ENGINE.md §6 step 8; fix round 2: the single-run F7 / F8 in lava.js were flaky and skipped
// deaths "on dry ground"). Every scenario runs `trials` times (default 20) on both halves at once: each team's crew on
// its own half (30–50 m apart: the escape is measured, not a fight at the lava's edge), brains on, invulnerable to
// weapons (the lava ignores that); everyone else parked on their pads with brains off and the local player high over
// the far end, so nobody is knocked in. EVERY lava death of a crew bot fails the scenario, wherever it happens; each one
// comes with its frame trail (the last 1.6 s).
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/lava-bots.js PAGE_ARGS='only=ledges;trials=20' WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
// Scenarios (PAGE_ARGS only=…, comma-separated; default all):
//   ledges — 3 bots per team on the drowning ledges (the Slump shelf, the Casting Floor, the Spillway ford, the bays) at
//            the rise warning (24.7 → 44.7: the ledges turn deadly at 38.8)
//   stones — 3 bots per team on the Pumice stones at HIGH (58 → 79: the fall warning at 60, the stones deadly at 76.2),
//            rotating through all seven stones of each half (Race 1–5 and the second Race's 6–7)
//   shelf  — (fix round A3; only on request) acceptance review 3's escape death as a repro: 3 bots per team (blades by
//            default, kit=…) on Bravo's Slump shelf under the coping's 2.2 m face, Alpha's twin, and the Horn Step above,
//            from the rise warning (29.8 / 31.5) for 12 s
//   swim   — (fix round A3; only on request) review 10's overshoot: bots swimming in their own ink beside open lava at
//            LOW; no swim over 8 m/s with the lava within 1 m
//   edges  — 3 bots per team parked on the dry 1.2 m edges over the Casting Floors, the Spillways, the Slump heads (the
//            north head's tip by the Horn Step, the lake corner) through a rise (24 → 46) and a fall (60 → 82)
//   faces  — (fix round A4; only on request) acceptance review 4's hz=60 escape death as a class: 3 bots per team on
//            drowning floor at the foot of a 1.3–1.9 m face (every such floor node, spread), standing in ENEMY ink (a hop
//            reaches 0.73 m there), at the rise warning; kits rotate (blaster first: review 4's Casting Floor SE corner)
//   mitts  — (fix round A5.2; only on request) the lead's A4 §2 gate: Mitts bots on both teams in pairs round the places
//            Mitts leaps went into the lava (the island's coping, the Spillway Bridge, the causeway, the Socket Collar, the
//            Ladle Road, round A4's two hz=60 starts, race7 → the gauge house), 24 → 82 (a rise and a fall), an engagement
//            every 5 s; 0 lava deaths; leaps taken and refused printed (by the lava / away from it, per minute of fight),
//            bodies overlapping and bodies thrown listed. On a stage with no lava (Halyard) only=mitts runs the same fight
//            as the yardstick for how often a Mitts bot leaps
//   specials — (fix round A5.3; only on request) the lead's A4 §3 gate: the shelf scenario with every special of SPECIAL_ORDER
//            (or sp=a/b) set off at the warning, 20 trials each; 0 lava deaths; every Ink Jet / Zipline return landing listed
//            (dry, ≤ 12 m from the launch) with its marker's moves
//   spown  — (fix round A5.3; only on request) the shelf with the bots' own body specials at full gauge: none set off from a
//            floor the rise covers once the warning is on; 0 lava deaths
//   zips   — (fix round A5.3; only on request) Zipline bots fighting on dry floor by the lava through a rise and a fall (the
//            Moorings among the starts); 0 lava deaths; zips taken and refused printed
// What is counted (fix round A4, the lead's ruling 1 said exactly, LEAD-NOTES "Fix round A4" §4):
//   an ESCAPE death is a lava death, between a move's warning and its end, of a bot that stood (grounded on its own
//   feet, no special carrying it) on a floor this move takes — a floor the lava reaches in a rise's window, a sinking
//   stone in a fall's — at or after the warning, and has not since stood 0.5 s on dry floor. Its escape flag does not
//   matter. Gate: 0. Every other lava death is a FIGHT death: a run's line allows ceil(botTrials / 360); the lead judges
//   five runs together (at most 8 in 3000). Each death prints its trial, who, kit, mode, special, t, where, which kind
//   and why (the last doomed floor and the last dry floor stood on, with their times).
// The swim check (fix round A4): "lava" there is OPEN lava a body can enter — the surface over the floor now (the stage's
//   wet: the floor under the level + kill, or no floor in the region) at the point AND all round the foot's ring
//   (PLAYER.footRadius: physics.groundProbe holds a body up until its whole footprint is off, so a seam narrower than
//   the foot never takes one; review 4 found a 0.2–0.35 m void seam at the deck-stair's foot at (±10.6, ±8.7) that the
//   old check read as lava 1 m off) — on rings 0.5 m apart to 1 m, 12 directions; the bots' cap (bots.js _lavaNear /
//   _lavaOpen) reads the same open lava on rings 0.5 m apart, 24 directions (every point of the check's among them)
(async () => {
  const g = window.__inkwave, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const ONLY = (opt.only || 'ledges,stones,edges').split(','), TRIALS = +(opt.trials || 20), HZ = +(opt.hz || 30);
  const THREE = await import('three');
  const { SPECIALS } = await import('./src/config.js');
  const { on } = await import('./src/core/ctx.js');
  const W = __G.lavaWorld, Lv = g.match?.lava, dbg = g.debug, nav = __G.nav, M = W?.navMeta, lvl = __G.level;
  // (fix round A5.2) `only=mitts` on a stage with no lava (Halyard): the same Mitts fight, the yardstick for how often a
  // Mitts bot leaps in a fight where nothing refuses a leap for the lava
  if ((!W || !Lv) && ONLY.length === 1 && ONLY[0] === 'mitts') return mittsDry(g, R, out, opt, TRIALS, HZ, THREE, on);
  R('the lava module runs', !!W && !!Lv);
  if (!W || !Lv) return out;
  dbg.freeze();
  const idle = new Map();
  const freezeBots = () => { for (const a of g.match.actors) if (a.bot) { if (!idle.has(a)) idle.set(a, a.bot.update); a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; } };
  freezeBots();
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const r2 = (v) => Math.round(v * 100) / 100;
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  const revive = (a) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; }   // (fix round A4: no special carried over between trials — a Kraken)
    a.weaponRunner?.reset?.();   // (fix round A4: nor a kit's state — a blade frozen mid-charge at one trial's end released its charged cut at the next one's first frame and lunged 1.05 m at 10.8 m/s off the shelf, before its brain had run)
    if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); a.intent.move.set(0, 0, 0); a.intent.squid = false; a.intent.jump = false; a.intent.fire = false; a.lastDamage = 99; a.lastAttacker = null; };
  const put = (a, p) => { revive(a); a.pos.copy(p); a.vel.set(0, 0, 0); a.grounded = false; a._lavaFoot = null; };
  const rid = (id) => Lv.riders.find((x) => x.r.id === id);
  const twin = (p) => V(-p.x, p.y, -p.z);
  const T0 = bots.filter((b) => b.team === 0), T1 = bots.filter((b) => b.team === 1);
  const bTeam = [T0, T1];
  // (fix round A3, swim: open lava there now — the surface over the floor, no look-ahead — on rings 0.5 m apart to r)
  // (fix round A4: OPEN lava — see the header — at the point and round the foot's ring)
  const FR = (await import('./src/config.js')).PLAYER.footRadius + 0.01;
  const wetPt = (x, z, y) => Lv.covers(x, z, lvl.groundHeight(x, z, y), 0);
  const openLava = (x, z, y) => { if (!wetPt(x, z, y)) return false; for (let k = 0; k < 8; k++) if (!wetPt(x + Math.cos(k * Math.PI / 4) * FR, z + Math.sin(k * Math.PI / 4) * FR, y)) return false; return true; };
  const lavaNow = (p, r) => { for (let d = 0.5; d <= r + 1e-6; d += 0.5) for (let k = 0; k < 12; k++) { if (openLava(p.x + Math.cos(k * Math.PI / 6) * d, p.z + Math.sin(k * Math.PI / 6) * d, p.y + 0.3)) return true; } return false; };
  // (fix round A4, ruling 1: the move's window — a rise's warning and the rise, a fall's warning and the fall)
  const win = () => { const st = Lv.st; if (!st) return 0; if ((st.warn && st.next?.to === 'high') || st.phase === 'rise') return 1; if ((st.warn && st.next?.to === 'low') || st.phase === 'fall') return 2; return 0; };
  // (every lava death of a crew bot, with its trail: t, x, y, z, grounded, |v|, move x / z, J S F, mode, foot kind, E, next node)
  // ([A5.3] pre: run once the clock is set, before the crew is placed — the faces scenario lays its enemy ink there)
  const runTrial = (crewSpots, t0, secs, pre = null) => {
    Lv.debugT(t0); for (let i = 0; i < 2; i++) dbg.step(1000 / 60);
    if (pre) pre();
    freezeBots();
    for (const b of bots) { const pad = lvl.spawnPads[b.team]; put(b, V(pad.x + (b.bot ? 0 : 0), pad.y + 0.1, pad.z)); b.invuln = 1e6; }
    { const pad = lvl.spawnPads[me.team]; put(me, V(pad.x, pad.y + 0.1, pad.z)); me.invuln = 1e6; }   // (on its pad: a bot super-jumping to a teammate hovering over the chute fell in)
    // (fix round A4, review 4: no two crew bodies placed inside each other — the shelf's two base spots stood 1.0 m apart and
    // a jitter put a Kraken blade 0.51 m from another body, shoved off the shelf on the first frame: spots kept ≥ 1.1 m apart)
    { const placed = []; crewSpots = crewSpots.map(([b, p]) => { let q = p; for (let k = 0; k < 24 && placed.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 1.1 && Math.abs(o.y - q.y) < 1.2); k++) q = jit(p, 0.6 + k * 0.1); placed.push(q); return [b, q]; }); }
    const crew = crewSpots.map(([b]) => b);
    crewSpots.forEach(([b, p]) => { put(b, p); b.bot.update = idle.get(b); b.bot.path = null; b.bot.repath = 0; b.bot.goalTimer = 0; b.bot._lavaEsc = false; b.bot._look = null; b.invuln = 1e6; });
    Lv._lp = null;
    const deaths = [], trail = crew.map(() => []), coarse = crew.map(() => []), escAt = crew.map(() => -9);
    // (ruling 1: per bot, the last doomed floor it stood on in this window, the last dry floor, and its dry time since)
    const doom = crew.map(() => ({ on: false, dry: 0, lastDoom: null, lastDry: null }));
    let swimV = 0, swimAt = null;   // (fix round A3: the fastest swim with the lava within 1 m — scenario swim)
    // (fix round 3, the lead's gate: a death during an escape — escaping within its last 1 s — is unfair and fails at once;
    // the others are fight deaths, ≤ 1 per 360 bot-trials over the whole run)
    const off = on('splatted', (e) => { const k = crew.indexOf(e.victim); if (k >= 0) { const D = doom[k], esc = !!win() && D.on; deaths.push({ who: e.victim.name, kit: e.victim.weapon?.kind || e.victim.weapon?.id, cause: e.cause, by: !!e.attacker, t: r2(Lv.clock.t), esc, why: esc ? 'stood on floor this move takes (last at ' + JSON.stringify(D.lastDoom) + '), no 0.5 s on dry since' : 'had reached dry floor (last doomed ' + JSON.stringify(D.lastDoom) + ', last dry ' + JSON.stringify(D.lastDry) + ', ' + r2(D.dry) + ' s dry)' + (win() ? '' : ' / outside a move\'s window'), flag: Lv.clock.t - escAt[k] < 1.0, mode: e.victim.bot?.mode, sp: e.victim.specialActive?.kind || null, at: [r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)], start: crewSpots[k][1].toArray().map(r2), coarse: coarse[k].slice(), trail: trail[k].slice(-Math.round(1.6 * HZ)) }); } });
    const n = Math.round(secs * HZ);
    for (let i = 0; i < n; i++) {
      dbg.step(1000 / HZ);
      crew.forEach((b, k) => {
        if (!b.alive) return;
        const it = b.intent, bb = b.bot, nx = bb.path && bb.pi < bb.path.length ? nav.nodes[bb.path[bb.pi]] : null, f = b._lavaFoot?.f;
        let near = 9; for (const o of g.match.actors) if (o !== b && o.alive) near = Math.min(near, Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) + (Math.abs(o.pos.y - b.pos.y) > 1.2 ? 9 : 0));
        if (bb._lavaEsc) escAt[k] = Lv.clock.t;
        if (i === 0) { const w0 = win(), p0 = crewSpots[k][1];   // (fix round A5.3, A4 §3: a bot lifted by a special before its first grounded frame still started on the floor it was put on)
          if (w0 === 1 && W.inRegion(p0.x, p0.z) && lvl.groundHeight(p0.x, p0.z, p0.y + 0.3) < W.high + 0.15 - 0.02) { doom[k].on = true; doom[k].lastDoom = [r2(Lv.clock.t), r2(p0.x), r2(p0.y), r2(p0.z), 'start']; } }
        { const D = doom[k], w = win(); if (!w) D.on = false;   // (ruling 1: standing = grounded on its own feet, no special or Super Jump carrying it)
          if (w && b.grounded && !b.specialActive && !b.superJumpState) { const fk = Lv._foot(b).kind, at = [r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)];
            if ((w === 1 && fk === 1) || (w === 2 && fk === 2)) { D.on = true; D.dry = 0; D.lastDoom = at; } else if (fk === 0) { D.dry += 1 / HZ; D.lastDry = at; if (D.dry >= 0.5) D.on = false; } } }
        const wr = b.weaponRunner, gb = b.ground?.block >= 0 ? lvl.blocks[b.ground.block] : null;
        let dev = ''; for (const d of __G.subs?.items || []) if (d.pos && d.state !== 'dead' && Math.hypot(d.pos.x - b.pos.x, d.pos.z - b.pos.z) < 1.5) dev += d.kind + ':' + d.state + ' ';
        const T = trail[k]; T.push([r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), b.grounded ? 'g' : 'a', r2(Math.hypot(b.vel.x, b.vel.z)), r2(it.move.x), r2(it.move.z), (it.jump ? 'J' : '') + (it.squid ? 'S' : '') + (it.fire ? 'F' : ''), bb.mode, f ? f.kind : '-', bb._lavaEsc ? 'E' : '', nx ? [r2(nx.x), r2(nx.y), r2(nx.z)] : null, r2(near),
          [r2(b.vel.x), r2(b.vel.z)], bb._mvStage || null, gb ? (gb.tag || '#' + gb.id) + (gb.roof ? '/roof' : '') + (gb.rail ? '/rail' : '') + (gb.dynamic ? '/dyn' : '') : null, (b.sub?.kind || '') + (wr?.mainLocked ? '/L' : '') + (wr?.glide ? '/G' : '') + (wr?.aimingSub ? '/A' : '') + (b.specialActive ? '/sp:' + b.specialActive.kind : '') + (bb.guardOff ? '/gOff' : '') + (wr?.kit?.mitts ? (wr.kit.charging ? '/CH' : '') + (wr.kit.leaping ? '/LEAP' + (wr.kit.slid ? 's' : '') : '') + (wr.kit.cling ? '/CL' : '') : ''), dev || null]);
        bb._mvStage = null;
        if (MFRAME) MFRAME(b, bb, k);
        if (SWIMV && b.form === 'squid' && b.intent.squid && b.submerged && b.grounded && !b.superJumpState && !b.specialActive && lavaNow(b.pos, 1.0)) {   // (swimming: not a Super Jump's landing nor a special's ride)
          const v = Math.hypot(b.vel.x, b.vel.z); if (v > swimV) { swimV = v; swimAt = [r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), bb.mode, bb._lavaEsc ? 'E' : '', r2(Math.hypot(it.move.x, it.move.z))]; }
        }
        if (T.length > 2 * HZ) T.shift();
        if (i % Math.round(HZ / 2) === 0) coarse[k].push([r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), bb.mode, f ? f.kind : '-', bb._lavaEsc ? 'E' : '', bb.goal >= 0 && nav.nodes[bb.goal] ? [r2(nav.nodes[bb.goal].x), r2(nav.nodes[bb.goal].y), r2(nav.nodes[bb.goal].z)] : null]);
      });
      if (MSTEP) MSTEP(i);
    }
    off();
    freezeBots();
    return { deaths: deaths.filter((d) => d.cause === 'lava'), other: deaths.filter((d) => d.cause !== 'lava').map((d) => [d.who, d.cause, d.t]), alive: crew.filter((b) => b.alive).length, esc: crew.map((b) => b.bot.escN || 0), swimV, swimAt };
  };
  // (fix round 3: a jittered spot stays on its floor — one jittered over the lake's edge fell in at the trial's start)
  const jit = (p, r) => { for (let k = 0; k < 8; k++) { const q = V(p.x + (Math.random() - 0.5) * r, p.y, p.z + (Math.random() - 0.5) * r), gy = lvl.groundHeight(q.x, q.z, p.y + 0.5); if (Math.abs(gy - (p.y - 0.02)) < 0.15 && lvl.groundHeight(q.x + 0.3, q.z, p.y + 0.5) > p.y - 0.4 && lvl.groundHeight(q.x - 0.3, q.z, p.y + 0.5) > p.y - 0.4 && lvl.groundHeight(q.x, q.z + 0.3, p.y + 0.5) > p.y - 0.4 && lvl.groundHeight(q.x, q.z - 0.3, p.y + 0.5) > p.y - 0.4) return q; } return V(p.x, p.y, p.z); };
  // (fix round 3: the trail also keeps the move the stage's botAct left, the velocity, the floor's tag and the bot's sub
  // state, and any device within 1.5 m — what overrode an escape's move, what pushed a body over a lip)
  { const orig = Lv.botAct; Lv.botAct = function (b, dt, it, move, vis) { const r = orig.call(this, b, dt, it, move, vis); b._mvStage = [Math.round(move.x * 100) / 100, Math.round(move.z * 100) / 100]; return r; }; }
  let SWIMV = false, MFRAME = null, MSTEP = null, crewNow = [];   // ([A5.3] crewNow: shared by mitts, specials, zips)
  const gate = { botTrials: 0, esc: 0, fight: 0, list: [] };
  const report = (name, res, n) => {
    const all = res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d })));
    const esc = all.filter((d) => d.esc);
    gate.botTrials += res.length * n; gate.esc += esc.length; gate.fight += all.length - esc.length;
    gate.list.push(...all.map((d) => [name.split(' ')[0], d.trial, d.who, d.kit, d.mode, d.sp, d.esc ? 'escape' : 'fight', d.t, d.at, d.why]));
    R(`${name}: ${res.length} trials × ${n} bots — no crew bot dies in the lava during an escape (every death counted; fight deaths: the gate below)`, esc.length === 0,
      { lavaDeaths: all.length, escapeDeaths: esc.length, fightDeaths: all.length - esc.length, botTrials: res.length * n, alive: res.map((r) => r.alive), other: res.flatMap((r) => r.other), escapes: res.reduce((s, r) => s + r.esc.reduce((a, b) => a + b, 0), 0), deaths: all.slice(0, 4) });
  };
  const t0 = performance.now(), times = {};

  // ---------------------------------------------------------------- the drowning ledges at the rise warning
  if (ONLY.includes('ledges')) {
    // Alpha's half's ledge spots (Bravo's are their 180° twins): the Slump shelf (its length), the Casting Floor, the
    // Spillway ford, the bay ledges — each a floor node the lava drowns
    const cand = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1 && n.y < 0.3 && n.x + n.z * 0.0 < 1e9 && (n.z < 0 || (n.x < -14 && n.z < 4)));
    const A = cand.filter((n) => Math.hypot(n.x, n.z) > 6).sort(() => Math.random() - 0.5);
    const pick = (k) => A[k % A.length];
    const res = [];
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { const n = pick(tr * 3 + i); spots.push([T0[(tr + i) % T0.length], V(n.x, n.y + 0.02, n.z)]); spots.push([T1[(tr + i) % T1.length], twin(V(pick(tr * 3 + i + 1).x, pick(tr * 3 + i + 1).y + 0.02, pick(tr * 3 + i + 1).z))]); }
      // (no bot twice in one trial)
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.6)]), 24.7, 20));
    }
    report('ledges (the rise warning: the Slump shelf, the Casting Floor, the ford, the bays)', res, 6);
    times.ledges = r2((performance.now() - t0) / 1000);
  }

  // ---------------------------------------------------------------- the stones at the fall warning
  if (ONLY.includes('stones')) {
    const t1 = performance.now();
    const sA = W.riders.filter((r) => r.sink && !r.id.endsWith('~')), sB = W.riders.filter((r) => r.sink && r.id.endsWith('~'));
    const onStone = (r) => { const ri = W.riders.indexOf(r), ns = nav.nodes.filter((q) => M.rider[q.id] === ri && M.pose[q.id] === 1); const n = ns[Math.floor(Math.random() * ns.length)]; return V(n.x, rid(r.id).top + 0.02, n.z); };
    const res = [];
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], sA[(tr * 3 + i) % sA.length]]); spots.push([T1[(tr + i) % T1.length], sB[(tr * 3 + i + 2) % sB.length]]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      // (placed after the clock is set: the stones are up at 58)
      Lv.debugT(58); dbg.step(16);
      res.push(runTrial(uniq.map(([b, r]) => [b, onStone(r)]), 58, 21));
    }
    report('stones (the fall warning: every stone of both Races, race6 / race7 included)', res, 6);
    times.stones = r2((performance.now() - t1) / 1000);
  }

  // ---------------------------------------------------------------- dry 1.2 m edges over the ledges, a rise and a fall
  if (ONLY.includes('edges')) {
    const t2 = performance.now();
    // Alpha's half: dry nodes on the 1.1–1.5 m tier with a drop to a drowning floor or to open lava beside them (the
    // causeway's sides and the island's edge over the Casting Floor, the Lakefront and the Horn Step over the Spillway,
    // the Slump heads), ten spread by farthest-point sampling — plus the two walk-offs the review saw: the Horn Step's
    // tip by the north head (−19.4, 8.4…9.9) and the north head's lake corner (−23.8, −1.6)
    const open = (x, z, y) => W.inRegion(x, z) && lvl.groundHeight(x, z, y + 0.3) < y - 0.6;
    const half = (n) => n.z < -1 || (n.x < -14 && n.z < 11);
    const cands = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 0 && n.y > 1.0 && n.y < 1.6 && half(n) &&
      (n.nb.some((e) => M.kind[e.to] === 1) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => open(n.x + Math.cos(k * Math.PI / 4) * 1.1, n.z + Math.sin(k * Math.PI / 4) * 1.1, n.y))));
    const pickN = [];
    const must = [V(-19.85, 1.2, 9.6), V(-25.3, 1.3, -1.9)].map((p) => { let best = null, bd = 9; for (const n of cands) { const d = Math.hypot(n.x - p.x, n.z - p.z); if (d < bd) { bd = d; best = n; } } return best; }).filter(Boolean);
    pickN.push(...must);
    while (pickN.length < 12 && cands.length) { let best = null, bd = -1; for (const n of cands) { const d = Math.min(...pickN.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } pickN.push(best); }
    const spotsA = pickN.map((n) => V(n.x, n.y + 0.02, n.z));
    R('edges: the spots stand on dry floor (≥ HIGH + kill), both halves', spotsA.every((p) => lvl.groundHeight(p.x, p.z, p.y + 0.1) >= 0.95 && lvl.groundHeight(-p.x, -p.z, p.y + 0.1) >= 0.95), spotsA.map((p) => [r2(p.x), r2(p.y), r2(p.z), r2(lvl.groundHeight(-p.x, -p.z, p.y + 0.1))]));
    const res = [];
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], spotsA[(tr * 3 + i) % spotsA.length]]); spots.push([T1[(tr + i) % T1.length], twin(spotsA[(tr * 3 + i + 5) % spotsA.length])]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      const a = runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), 24, 22), b2 = runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), 60, 22);
      res.push({ deaths: [...a.deaths, ...b2.deaths], other: [...a.other, ...b2.other], alive: Math.min(a.alive, b2.alive), esc: [...a.esc, ...b2.esc] });
    }
    report('edges (dry 1.2 m edges over the Casting Floor, the Spillway, the heads: a rise, then a fall)', res, 6);
    times.edges = r2((performance.now() - t2) / 1000);
  }
  // ---------------------------------------------------------------- faces (fix round A4): review 4's hz=60 escape death, as a class
  // every drowning floor node at the foot of a 1.3–1.9 m face up to dry floor (a nav edge rising that much), Alpha's half,
  // spread by farthest-point sampling (the Casting Floor's SE corner under the 1.5 m coping first), Bravo's twins; enemy
  // ink laid round each spot (2.5 m), so a hop from there reaches only 0.73 m; from the rise warning (24.7) for 20 s (A5.3: the
  // ink is laid after the clock is set, in every trial: before, only trial 0 had it)
  if (ONLY.includes('faces')) {
    const t5 = performance.now(), res = [];
    const KITS = (opt.kits || 'blaster,roller,charger,blade,shooter,brush').split(',');
    const half = (n) => n.z < -1 || (n.x < -14 && n.z < 11);
    const cands = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1 && half(n) && n.nb.some((e) => M.kind[e.to] === 0 && nav.nodes[e.to].y - n.y >= 1.3 && nav.nodes[e.to].y - n.y <= 1.9));
    const pickF = []; { let best = null, bd = 9; for (const n of cands) { const d = Math.hypot(n.x - 10.3, n.z + 19.6); if (d < bd) { bd = d; best = n; } } if (best) pickF.push(best); }
    while (pickF.length < 12 && pickF.length < cands.length) { let best = null, bd = -1; for (const n of cands) { const d = Math.min(...pickF.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } pickF.push(best); }
    const enemyInk = (p, team) => { for (const r of [0, 0.9, 1.8, 2.5]) for (let i = 0; i < (r ? 10 : 1); i++) { const an = (i / 10) * Math.PI * 2, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r, gy = lvl.groundHeight(x, z, p.y + 0.4); if (Math.abs(gy - p.y) < 0.4) __G.paint.splat(V(x, gy + 0.05, z), 1.2, 1 - team, { instant: true }); } };
    for (let tr = 0; tr < TRIALS; tr++) {
      __G.paint.clear();
      const spots = [];
      for (let i = 0; i < 3; i++) { const n = pickF[(tr * 3 + i) % pickF.length], m = pickF[(tr * 3 + i + 1) % pickF.length]; spots.push([T0[(tr + i) % T0.length], V(n.x, n.y + 0.02, n.z)]); spots.push([T1[(tr + i) % T1.length], twin(V(m.x, m.y + 0.02, m.z))]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      uniq.forEach(([b], i) => { const K = KITS[(tr + i) % KITS.length]; if (b.weapon?.kind !== K) b.setWeapon(K); });
      // ([b5-caldera] fix round A5.3: laid once the clock is set — laid before it, the clock's jump back from the last trial's
      // HIGH burned it off every floor under HIGH, so only trial 0 stood its bots in enemy ink)
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.4)]), 24.7, 20, () => { for (const [b, p] of uniq) enemyInk(p, b.team); }));
    }
    __G.paint.clear();
    report('faces (the rise warning, in enemy ink at the foot of a 1.3–1.9 m face: ' + pickF.length + ' spots of ' + cands.length + ')', res, 6);
    R('faces: the spots', true, pickF.map((n) => [n.x, n.y, n.z]));
    times.faces = r2((performance.now() - t5) / 1000);
  }
  // ---------------------------------------------------------------- shelf (fix round A3): acceptance review 3's ledges trial 16, as a repro
  // a blade bot on Bravo's Slump shelf (-19.5, 0.1, 21.6) under the coping's node (-20.5, 2.3, 23.5) in the rise warning;
  // spots on the shelf, its twin (Alpha's), and the coping above it (where trial 16's bot walked down from), t0 29.8 / 31.5
  // (not in the default run: PAGE_ARGS 'only=shelf;trials=20[;kit=blade]')
  if (ONLY.includes('shelf')) {
    const t3 = performance.now(), res = [];
    const KIT = opt.kit || 'blade';
    const base = [V(-19.5, 0.12, 21.6), V(-20.3, 0.12, 21.0), V(-21.45, 2.32, 15.8)];
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], base[i]]); spots.push([T1[(tr + i) % T1.length], twin(base[i])]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      for (const [b] of uniq) if (b.weapon?.kind !== KIT) b.setWeapon(KIT);
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.5)]), tr % 2 ? 31.5 : 29.8, 12));
    }
    report('shelf (review 3\'s ledges trial 16 as a repro: Bravo\'s Slump shelf, Alpha\'s twin, the Horn Step above; ' + KIT + ')', res, 6);
    times.shelf = r2((performance.now() - t3) / 1000);
  }
  // ---------------------------------------------------------------- swim (fix round A3): review 10's overshoot, recreated
  // 3 bots per team on dry ground beside open lava at LOW, their own ink laid round them (1.5–7 m) so they swim; brains on
  // for 12 s. No lava death, and no swim faster than 8 m/s with the lava within 1 m (uncapped they reach the swim's 11.8)
  if (ONLY.includes('swim')) {
    const t4 = performance.now(), res = [];
    Lv.debugT(5); dbg.step(16);
    const LY = Lv.y, wetNow = (x, z, y) => { const gy = lvl.groundHeight(x, z, y + 0.3); return gy === -Infinity ? W.inRegion(x, z) : !!Lv.wet(x, z, gy, 0); };
    const cands = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 0 && n.y > LY + 0.6 && n.y < 3 && n.z < -1 && [0, 1, 2, 3, 4, 5, 6, 7].some((k) => wetNow(n.x + Math.cos(k * Math.PI / 4) * 3, n.z + Math.sin(k * Math.PI / 4) * 3, n.y)));
    const pickS = [];
    while (pickS.length < 12 && cands.length) { let best = null, bd = -1; for (const n of cands) { const d = Math.min(...pickS.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } pickS.push(best); }
    const inkRing = (p, team) => { for (const r of [1.5, 3, 4.5, 6, 7]) for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + r, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r, gy = lvl.groundHeight(x, z, p.y + 0.6); if (gy > LY + 0.2 && Math.abs(gy - p.y) < 1.4) __G.paint.splat(V(x, gy + 0.05, z), 1.6, team, { instant: true }); } };
    SWIMV = true;
    for (let tr = 0; tr < TRIALS; tr++) {
      __G.paint.clear();
      const spots = [];
      for (let i = 0; i < 3; i++) { const n = pickS[(tr * 3 + i) % pickS.length], m = pickS[(tr * 3 + i + 5) % pickS.length]; spots.push([T0[(tr + i) % T0.length], V(n.x, n.y + 0.02, n.z)]); spots.push([T1[(tr + i) % T1.length], twin(V(m.x, m.y + 0.02, m.z))]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      for (const [b, p] of uniq) inkRing(p, b.team);
      res.push(runTrial(uniq.map(([b, p]) => [b, p]), 5, 12));
    }
    SWIMV = false; __G.paint.clear();
    report('swim (LOW: bots swimming in their own ink beside open lava, review 10\'s overshoot)', res, 6);
    const vmax = Math.max(0, ...res.map((r) => r.swimV));
    R('swim: no swim faster than 8 m/s with the lava within 1 m (the bots cap a swim at 7 m/s within 2.5 m of it)', vmax <= 8, { maxSwimNearLava: r2(vmax), worst: res.reduce((w, r) => (r.swimV > (w?.[0] ?? -1) ? [r2(r.swimV), r.swimAt] : w), null), perTrial: res.map((r) => r2(r.swimV)), spots: pickS.map((n) => [n.x, n.y, n.z]) });
    times.swim = r2((performance.now() - t4) / 1000);
  }
  // ---------------------------------------------------------------- mitts (fix round A5.2): the lead's A4 §2 / A5.2 gate
  // Mitts bots on BOTH teams, in pairs (one of each team) round the places Mitts leaps went into the lava: the island's
  // coping at (7.14, 1.34, 7.59) (the fall), the Spillway Bridge (the rise), the causeway (the fall), the Socket Collar (the
  // rise), the Ladle Road's node (−27.5, 2.4, 25.5) (A4 §2's 2 m shift), round A4's two hz=60 leaps (from (14.1, 2.3,
  // −26.6) and (−13.65, 1.2, −5.85)) and review 5's race7 → gauge house (its stone sunk at the start: the coping by it).
  // Each anchor's enemy starts 5–11 m off on dry floor, in sight, across the lava on odd trials and beside it on even ones;
  // the trial runs 24 → 82 (the rise warning, the rise, HIGH, the fall warning, the fall). Brains on, invulnerable to
  // weapons, so they keep fighting (fight mode) and keep leaping. Leaps taken and refused are counted, and split by the
  // take-off: AWAY from the lava (no floor the lava reaches at HIGH within 6 m) or by it; with the fight time spent away /
  // by it, for the rate (leaps per bot-minute of fight) set against Halyard's (the same page with only=mitts there).
  // (not in the default run: PAGE_ARGS 'only=mitts;trials=20')
  if (ONLY.includes('mitts')) {
    const t6 = performance.now(), res = [];
    const { MITTS } = await import('./src/game/kits/mitts.js');
    const BS = MITTS.botStats || null, bs0 = BS ? JSON.parse(JSON.stringify(BS)) : null;
    const HI = Lv.sched.high, KILL = 0.15;
    const lavaFloor = (x, z, y) => W.inRegion(x, z) && lvl.groundHeight(x, z, y + 0.5) < HI + KILL;
    const nearLava = (p) => { if (lavaFloor(p.x, p.z, p.y)) return true; for (const r of [1.5, 3, 4.5, 6]) for (let k = 0; k < 12; k++) if (lavaFloor(p.x + Math.cos(k * Math.PI / 6) * r, p.z + Math.sin(k * Math.PI / 6) * r, p.y)) return true; return false; };
    const snap = (x, y, z, dy = 0.45) => { let best = null, bd = 2.5; for (const n of nav.nodes) { if (!nav.valid[n.id] || M.kind[n.id] !== 0 || Math.abs(n.y - y) > dy) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } return best; };
    const nearestY = (x, z, y0, y1, r = 8) => { let best = null, bd = r; for (const n of nav.nodes) { if (!nav.valid[n.id] || M.kind[n.id] !== 0 || n.y < y0 || n.y > y1) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } return best; };
    const ANCH = [
      ['coping (7.14, 1.34, 7.59)', snap(7.14, 1.34, 7.59)],
      ['Spillway Bridge', nearestY(-17.04, 32.91, 2.1, 2.5)],
      ['causeway', snap(4.6, 1.2, 17.5)],
      ['Socket Collar', nearestY(11.5, 12.5, 1.25, 1.42)],
      ['Ladle Road (-27.5, 2.4, 25.5)', snap(-27.5, 2.4, 25.5) || nearestY(-26.16, 27.95, 2.2, 2.6)],
      ['A4 hz=60 (14.1, 2.3, -26.6)', snap(14.1, 2.3, -26.6)],
      ['A4 hz=60 (-13.65, 1.2, -5.85)', snap(-13.65, 1.2, -5.85)],
      ['race7 / gauge house (-18.29, 1.25, 1.61): the dry floor by race7', nearestY(-18.29, 1.61, 1.0, 1.6)],
    ];
    R('mitts: the anchors (snapped to a nav node)', ANCH.every(([, n]) => !!n), ANCH.map(([s, n]) => [s, n ? [n.x, n.y, n.z, M.kind[n.id]] : null]));
    const dryN = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 0);
    const crosses = (p, q) => { for (let s = 0.1; s < 0.95; s += 0.1) { const x = p.x + (q.x - p.x) * s, z = p.z + (q.z - p.z) * s; if (lavaFloor(x, z, Math.max(p.y, q.y))) return true; } return false; };
    const partner = (n, across) => {
      const c = dryN.filter((q) => { const d = Math.hypot(q.x - n.x, q.z - n.z); return d > 5 && d < 11 && Math.abs(q.y - n.y) < 2.4 && __G.physics.los(V(n.x, n.y + 1.1, n.z), V(q.x, q.y + 1.0, q.z)); });
      const pref = c.filter((q) => crosses(n, q) === across);
      const L = pref.length ? pref : c;
      return L.length ? L[Math.floor(Math.random() * L.length)] : null;
    };
    const leaps = [], fightT = { near: 0, far: 0 }, overlap = [];
    let pairs = [];
    // (an engagement every 5 s: invulnerable bots close to punching range and stay there, and a Mitts bot pounces from
    // 5.5–12.5 m — so each pair's second bot is set down again 6–11 m from the first, in sight, on dry floor, across the
    // lava and beside it in turn, when both stand on their feet and neither is mid-leap)
    const busyK = (b) => { const k = b.weaponRunner?.kit; return !!k && (k.charging || k.leaping || k.cling); };
    const reSpace = (A, B, across) => {
      if (!A.alive || !B.alive || !A.grounded || !B.grounded || busyK(A) || busyK(B) || A.superJumpState || B.superJumpState || A.specialActive || B.specialActive) return false;
      const p = A.pos, c = dryN.filter((q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d > 6 && d < 11 && Math.abs(q.y - p.y) < 2.4 && !Lv.covers(q.x, q.z, q.y, 6) && g.match.actors.every((o) => o === B || !o.alive || Math.hypot(o.pos.x - q.x, o.pos.z - q.z) > 1.2) && __G.physics.los(V(p.x, p.y + 1.1, p.z), V(q.x, q.y + 1.0, q.z)); });
      const pref = c.filter((q) => crosses(p, q) === across), L = pref.length ? pref : c;
      if (!L.length) return false;
      const q = L[Math.floor(Math.random() * L.length)];
      B.pos.set(q.x, q.y + 0.02, q.z); B.vel.set(0, 0, 0); B.grounded = false; B.bot.path = null; B.bot.repath = 0; B.bot.goalTimer = 0;
      return true;
    };
    let reN = 0;
    let iNow = 0; const i0 = () => iNow;
    MSTEP = (i) => { iNow = i + 1; for (const P of pairs) if (P.moved) { P.moved = false; last.delete(P.B); } if (i % Math.round(5 * HZ) !== Math.round(5 * HZ) - 1) return; for (const P of pairs) { P.n++; if (reSpace(P.A, P.B, P.n % 2 === 1)) { reN++; last.delete(P.B); } } };
    const offLeap = on('mitts:leap', (e) => { if (!crewNow.includes(e.actor)) return; const b = e.actor; leaps.push({ t: r2(Lv.clock.t), who: b.name, mode: b.bot?.mode, from: e.from.toArray().map(r2), to: e.to.toArray().map(r2), kind: e.kind, c: r2(e.charge), far: !nearLava(e.from) }); });
    const last = new Map(), jumps = [];
    MFRAME = (b, bb, k) => {
      if (bb.mode === 'fight' && b.grounded) fightT[nearLava(b.pos) ? 'near' : 'far'] += 1 / HZ;
      // (a body moved further in a frame than its velocity carries it, + 0.25 m: who was beside it, the stage's push rule)
      { const L = last.get(b), sp = Math.hypot(b.vel.x, b.vel.z), mv = L ? Math.hypot(b.pos.x - L.x, b.pos.z - L.z) : 0;
        if (L && L.t === i0() - 1 && mv > Math.max(sp, L.sp) / HZ + 0.25 && !b.superJumpState && lvl.spawnPads.every((pd) => Math.hypot(pd.x - b.pos.x, pd.z - b.pos.z) > 8)) jumps.push({ t: r2(Lv.clock.t), who: b.name, from: [r2(L.x), r2(L.y), r2(L.z)], to: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], m: r2(mv), v: r2(sp), g: b.grounded, near: g.match.actors.filter((o) => o !== b && o.alive && Math.hypot(o.pos.x - L.x, o.pos.z - L.z) < 1.2 && Math.abs(o.pos.y - L.y) < 1.2).map((o) => [o.name, r2(Math.hypot(o.pos.x - L.x, o.pos.z - L.z)), crewNow.includes(o) ? 'crew' : 'parked']), noPush: !!__G.match?.stage?.noPush?.(b), kit: b.weaponRunner?.kit?.leaping ? 'leap' : '', sp: b.specialActive?.kind || null });
        last.set(b, { x: b.pos.x, y: b.pos.y, z: b.pos.z, sp, t: i0() }); }
      // (the Ladle Road question: two living bodies within 0.2 m of each other, within 1.2 m in height, for 0.5 s or more)
      for (const o of g.match.actors) { if (o === b || !o.alive || Math.abs(o.pos.y - b.pos.y) > 1.2 || Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) > 0.2) continue;
        const key = b.name + '|' + o.name, L = overlap.find((x) => x.key === key && Lv.clock.t - x.t1 < 0.1);
        if (L) { L.t1 = r2(Lv.clock.t); L.at = [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)]; } else overlap.push({ key, t0: r2(Lv.clock.t), t1: r2(Lv.clock.t), at: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], other: o.bot ? (crewNow.includes(o) ? 'crew' : 'parked') : 'local', oSj: !!o.superJumpState }); }
    };
    for (let tr = 0; tr < TRIALS; tr++) {
      __G.paint.clear();
      const spots = []; pairs = [];
      for (let i = 0; i < 3; i++) {
        const [, n] = ANCH[(tr * 3 + i) % ANCH.length]; if (!n) continue;
        const q = partner(n, tr % 2 === 1) || n;
        const tA = (tr + i) % 2, bA = bTeam[tA][(tr + i) % bTeam[tA].length], bB = bTeam[1 - tA][(tr + i) % bTeam[1 - tA].length];
        spots.push([bA, V(n.x, n.y + 0.02, n.z)], [bB, V(q.x, q.y + 0.02, q.z)]);
        pairs.push({ A: bA, B: bB, n: tr % 2 });
      }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      for (const [b] of uniq) if (b.weapon?.kind !== 'mitts') b.setWeapon('mitts');
      crewNow = uniq.map(([b]) => b);
      pairs = pairs.filter((P) => crewNow.includes(P.A) && crewNow.includes(P.B));
      last.clear(); iNow = 0;
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.4)]), 24, 58));
    }
    MFRAME = null; offLeap(); crewNow = [];
    report('mitts (Mitts bots on both teams fighting round the leap deaths\' places, 24 → 82: a rise and a fall)', res, 6);
    { const n = res.reduce((s, r) => s + r.deaths.length, 0); R('mitts: 0 lava deaths (A4 §2 / A5.2: every lava death of a Mitts bot here fails the line)', n === 0, { lavaDeaths: n, deaths: res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d }))).slice(0, 6) }); }
    const far = leaps.filter((l) => l.far), byMode = {}; for (const l of leaps) byMode[l.mode] = (byMode[l.mode] || 0) + 1;
    const bsD = BS ? Object.fromEntries(Object.keys(BS).map((k) => [k, BS[k] - (bs0[k] || 0)])) : null;
    R('mitts: leaps taken and refused (information; a gate passed by bots that never leap proves nothing)', leaps.length > 0, {
      taken: leaps.length, takenAway: far.length, takenByLava: leaps.length - far.length, byMode, kinds: leaps.reduce((o, l) => ((o[l.kind] = (o[l.kind] || 0) + 1), o), {}),
      fightMinAway: r2(fightT.far / 60), fightMinByLava: r2(fightT.near / 60),
      perFightMinAway: r2(far.length / Math.max(1e-6, fightT.far / 60)), perFightMinByLava: r2((leaps.length - far.length) / Math.max(1e-6, fightT.near / 60)),
      decisions: bsD, respaced: reN, sample: leaps.slice(0, 6) });
    MSTEP = null;
    R('mitts: bodies overlapping 0.5 s or more (information: the Ladle Road question)', true, { n: overlap.filter((o) => o.t1 - o.t0 >= 0.5).length, list: overlap.filter((o) => o.t1 - o.t0 >= 0.5).slice(0, 12) });
    R('mitts: a body thrown — moved further in a frame than its speed carries it, + 0.25 m (information: the Ladle Road question)', true, { n: jumps.length, list: jumps.slice(0, 12) });
    times.mitts = r2((performance.now() - t6) / 1000);
  }
  // ---------------------------------------------------------------- specials (fix round A5.3): the lead's A4 §3 / A5.3 gate
  // the shelf scenario's spots and times (Bravo's Slump shelf, Alpha's twin, the Horn Step above; 29.8 / 31.5 in the rise
  // warning), every crew bot's special set to the one under test, its gauge full and set off 0.1 s in (actor._startSpecial,
  // the Mac mini's JOB-39c repro built properly), for each special of SPECIAL_ORDER (or sp=a/b/…), 14 s a trial (a
  // Zipline's 8.5 s and its flight home land inside it). 0 lava deaths each; for Ink Jet and Zipline every return landing
  // listed — the first frame grounded on its own feet after the special and its super jump: where, the foot's kind (0: dry),
  // the distance from the launch (≤ 12 m) — and the return marker's moves (when, from where, to where)
  // (not in the default run: PAGE_ARGS 'only=specials;trials=20[;kit=blade][;sp=jetpack/zipcaster]')
  if (ONLY.includes('specials')) {
    const t7 = performance.now();
    const { SPECIAL_ORDER } = await import('./src/config.js');
    const KIT = opt.kit || 'blade', base = [V(-19.5, 0.12, 21.6), V(-20.3, 0.12, 21.0), V(-21.45, 2.32, 15.8)];
    const SPS = opt.sp ? opt.sp.split('/') : SPECIAL_ORDER.slice();
    const sum = [];
    for (const sp of SPS) {
      const t8 = performance.now(), res = [], errs = [], lands = [], moves = [];
      let started = 0, st = new Map();
      MSTEP = (i) => {
        if (i === 2) for (const b of crewNow) { try { __G.specials?.end?.(b, 'swap'); b.specialActive = null; b.setSpecial(sp); b.special = b.specialCost(); b._startSpecial(); const s = b.specialActive; if (s) { started++; st.set(b, { from: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], t: r2(Lv.clock.t), s, done: false, sj: false }); } } catch (err) { errs.push(String(err?.message || err).slice(0, 140)); } }
        for (const b of crewNow) {
          const S = st.get(b); if (!S || S.done) continue;
          if (!b.alive) { S.done = true; continue; }
          if (b.superJumpState) S.sj = true;
          if (b.specialActive === S.s || b.superJumpState || !b.grounded) continue;
          S.done = true;
          if (!S.s.jumpBack) continue;
          const mk = S.s.marker;
          lands.push({ who: b.name, t0: S.t, from: S.from, to: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], t: r2(Lv.clock.t), d: r2(Math.hypot(b.pos.x - S.from[0], b.pos.z - S.from[2])), foot: Lv._foot(b).kind, jumped: S.sj, marker: mk ? [r2(mk.pos.x), r2(mk.pos.y), r2(mk.pos.z)] : null, mk: mk?.moves ? mk.moves.slice() : [] });
          if (mk?.moves?.length) moves.push(...mk.moves.map((m) => ({ who: b.name, launchT: S.t, at: r2(S.t + m.t), from: m.from, to: m.to })));
        }
      };
      for (let tr = 0; tr < TRIALS; tr++) {
        const spots = [];
        for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], base[i]]); spots.push([T1[(tr + i) % T1.length], twin(base[i])]); }
        const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
        for (const [b] of uniq) if (b.weapon?.kind !== KIT) b.setWeapon(KIT);
        crewNow = uniq.map(([b]) => b); st = new Map();
        res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.5)]), tr % 2 ? 31.5 : 29.8, 14));
      }
      MSTEP = null; crewNow = [];
      for (const b of bots) { try { __G.specials?.end?.(b, 'swap'); } catch (e) { /* */ } b.specialActive = null; }
      const n = res.reduce((s, r) => s + r.deaths.length, 0);
      report('specials-' + sp + ' (set off 0.1 s into the shelf trial, in the rise warning, ' + KIT + '; started ' + started + ' of ' + res.length * 6 + ')', res, 6);
      R('specials-' + sp + ': 0 lava deaths (A4 §3 / A5.3)', n === 0 && !errs.length, { lavaDeaths: n, started, errs: [...new Set(errs)].slice(0, 3), deaths: res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d }))).slice(0, 3), wall: r2((performance.now() - t8) / 1000) });
      if (SPECIALS[sp]?.kind === 'jetpack' || SPECIALS[sp]?.kind === 'zipcaster' || sp === 'jetpack' || sp === 'zipcaster') {
        const bad = lands.filter((l) => l.foot !== 0 || l.d > 12);
        R('specials-' + sp + ': every return lands on dry floor (foot kind 0) ≤ 12 m from the launch; the marker where it landed', bad.length === 0 && lands.length > 0 && lands.every((l) => !l.marker || Math.hypot(l.marker[0] - l.to[0], l.marker[2] - l.to[2]) < 3), {
          n: lands.length, wet: bad, maxD: Math.max(0, ...lands.map((l) => l.d)), moved: lands.filter((l) => l.mk.length).length, markerOff: lands.filter((l) => l.marker && Math.hypot(l.marker[0] - l.to[0], l.marker[2] - l.to[2]) >= 3).slice(0, 4),
          list: lands.map((l) => [l.who, l.t0, l.from, l.to, l.t, l.d, l.foot, l.mk.length ? l.mk.map((m) => [r2(l.t0 + m.t), m.to]) : '-']) });
      }
      sum.push([sp, n, started]);
    }
    R('specials: the summary (special, lava deaths, set off)', sum.every((x) => x[1] === 0), sum);
    times.specials = r2((performance.now() - t7) / 1000);
  }
  // ---------------------------------------------------------------- zips (fix round A5.3): review 5 play issue 3 as a class
  // Zipline bots on dry floor beside the lava through a rise and a fall (24 → 82): pairs of one bot of each team, the anchor
  // on a dry spot by the lava (the Moorings (14.64, 1.8, 24.13) where review 5's Sprinkle zipped into it, its twin, the dry
  // spots spread over dry floor within 4.5 m of the lava's reach), its enemy 7–15 m off in sight (set down again every 5 s, across the lava and beside it
  // in turn); the Zipline set off again whenever it has ended and the bot stands where the stage lets it (botSpecial)
  // (a bot that loses sight paints: its sub throws then press the tether too). 0 lava deaths;
  // zips taken and refused printed. (not in the default run: PAGE_ARGS 'only=zips;trials=20')
  if (ONLY.includes('zips')) {
    const t9 = performance.now(), res = [];
    const { ZC_STATS } = await import('./src/game/specials.js');
    const KITS = (opt.kits || 'brolly,shooter,roller,charger,blaster,brush').split(',');
    const dryN = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 0 && n.y > 0.95);
    const nearLavaN = (n) => [1.5, 3, 4.5].some((r) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => { const x = n.x + Math.cos(k * Math.PI / 4) * r, z = n.z + Math.sin(k * Math.PI / 4) * r; return W.inRegion(x, z) && lvl.groundHeight(x, z, n.y + 0.3) < Lv.sched.high + 0.15; }));
    const snapD = (x, y, z) => { let best = null, bd = 3; for (const n of dryN) { if (Math.abs(n.y - y) > 0.6) continue; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; best = n; } } return best; };
    const anchors = [snapD(14.64, 1.8, 24.13), snapD(-14.64, 1.8, -24.13)].filter(Boolean);
    const cands = dryN.filter((n) => n.y < 2.6 && nearLavaN(n));
    while (anchors.length < 12 && cands.length) { let best = null, bd = -1; for (const n of cands) { const d = Math.min(...anchors.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } anchors.push(best); }
    R('zips: the anchors (dry, by the lava; the Moorings and its twin first)', anchors.length >= 4, anchors.map((n) => [n.x, n.y, n.z]));
    const lavaFloorH = (x, z, y) => W.inRegion(x, z) && lvl.groundHeight(x, z, y + 0.5) < Lv.sched.high + 0.15;
    const crosses = (p, q) => { for (let s = 0.1; s < 0.95; s += 0.1) if (lavaFloorH(p.x + (q.x - p.x) * s, p.z + (q.z - p.z) * s, Math.max(p.y, q.y))) return true; return false; };
    const partnerOf = (p, B, across) => { const c = dryN.filter((q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d > 7 && d < 15 && Math.abs(q.y - p.y) < 3 && !Lv.covers(q.x, q.z, q.y, 6) && g.match.actors.every((o) => o === B || !o.alive || Math.hypot(o.pos.x - q.x, o.pos.z - q.z) > 1.2) && __G.physics.los(V(p.x, p.y + 1.1, p.z), V(q.x, q.y + 1.0, q.z)); }); const pref = c.filter((q) => crosses(p, q) === across), L = pref.length ? pref : c; return L.length ? L[Math.floor(Math.random() * L.length)] : null; };
    const z0 = { zips: ZC_STATS.zips, ref: ZC_STATS.botRefused || 0, lg: ZC_STATS.letGoHeld || 0 };
    let dryNo = 0, dryAsk = 0, restarts = 0, held = 0, pairs = [];
    const wrapped = new Set();
    for (const b of bots) { if (wrapped.has(b)) continue; wrapped.add(b); const f = b.bot._zipDry; b.bot._zipDry = function (s) { const r = f.call(this, s); if (crewNow.includes(b)) { dryAsk++; if (!r) dryNo++; } return r; }; }
    MSTEP = (i) => {
      for (const b of crewNow) {
        if (!b.alive || b.specialActive || b.superJumpState || !b.grounded) continue;
        if (Lv.botSpecial && Lv.botSpecial(b.bot, 'zipcaster') === false) { held++; continue; }   // (the bot's own rule; a head before it has none)
        try { b.setSpecial('zipcaster'); b.special = b.specialCost(); b._startSpecial(); if (b.specialActive) restarts++; } catch (e) { /* */ }
      }
      if (i % Math.round(5 * HZ) !== Math.round(5 * HZ) - 1) return;
      for (const P of pairs) { P.n++; const { A, B } = P; if (!A.alive || !B.alive || !A.grounded || !B.grounded || A.superJumpState || B.superJumpState || A.specialActive?.zip || B.specialActive?.zip) continue; const q = partnerOf(A.pos, B, P.n % 2 === 1); if (q) { B.pos.set(q.x, q.y + 0.02, q.z); B.vel.set(0, 0, 0); B.grounded = false; B.bot.path = null; B.bot.repath = 0; B.bot.goalTimer = 0; } }
    };
    for (let tr = 0; tr < TRIALS; tr++) {
      __G.paint.clear();
      const spots = []; pairs = [];
      for (let i = 0; i < 3; i++) {
        const n = anchors[(tr * 3 + i) % anchors.length], q = partnerOf(n, null, tr % 2 === 1) || n;
        const tA = (tr + i) % 2, bA = bTeam[tA][(tr + i) % bTeam[tA].length], bB = bTeam[1 - tA][(tr + i) % bTeam[1 - tA].length];
        spots.push([bA, V(n.x, n.y + 0.02, n.z)], [bB, V(q.x, q.y + 0.02, q.z)]);
        pairs.push({ A: bA, B: bB, n: tr % 2 });
      }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      uniq.forEach(([b], i) => { const K = KITS[(tr + i) % KITS.length]; if (b.weapon?.kind !== K) b.setWeapon(K); });
      crewNow = uniq.map(([b]) => b);
      pairs = pairs.filter((P) => crewNow.includes(P.A) && crewNow.includes(P.B));
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), 24, 58));
    }
    MSTEP = null; crewNow = [];
    for (const b of bots) { try { __G.specials?.end?.(b, 'swap'); } catch (e) { /* */ } b.specialActive = null; }
    report('zips (Zipline bots fighting on dry floor by the lava, 24 → 82: a rise and a fall; the Moorings among the starts)', res, 6);
    { const n = res.reduce((s, r) => s + r.deaths.length, 0); R('zips: 0 lava deaths (A5.3)', n === 0, { lavaDeaths: n, deaths: res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d }))).slice(0, 4) }); }
    const taken = ZC_STATS.zips - z0.zips, refFire = (ZC_STATS.botRefused || 0) - z0.ref;
    R('zips: zips taken and refused (a gate passed by bots that never zip proves nothing)', taken > 0, { taken, refusedAtTheTether: refFire, hangsHeldFromALetGo: (ZC_STATS.letGoHeld || 0) - z0.lg, zipDryAsked: dryAsk, zipDryNo: dryNo, ziplineStarts: restarts, startsHeldByTheLava: held });
    times.zips = r2((performance.now() - t9) / 1000);
  }
  // ---------------------------------------------------------------- spown (fix round A5.3): the bots' own rule (A4 §3)
  // the shelf scenario's spots and times, each crew bot holding a full gauge of a special that moves or parks its body (Ink
  // Jet, Zipline, Surf N' Turf, Kraken, Mega Stamp, Crab Rig, Cheer Orb in turn), its brain deciding when to set it off.
  // Counted from the special:start event: set off while standing on a floor the rise covers, in the warning or the rise
  // (must be 0: botSpecials.js bodySpecialOk / stageMods botSpecial), set off elsewhere (they still use them), and the
  // refusals; 0 lava deaths. (not in the default run: PAGE_ARGS 'only=spown;trials=20')
  if (ONLY.includes('spown')) {
    const t10 = performance.now(), res = [];
    const { SPECIAL_STATS } = await import('./src/game/botSpecials.js');
    const SPS = (opt.sp || 'jetpack/zipcaster/surf/kraken/stamp/crab/booyah').split('/'), KIT = opt.kit || 'shooter';
    const base = [V(-19.5, 0.12, 21.6), V(-20.3, 0.12, 21.0), V(-17.5, 0.02, 21.5)];
    const held0 = SPECIAL_STATS.lavaHeld || 0, starts = { doomed: [], dry: 0, air: 0 };
    const offS = on('special:start', ({ actor: b, id }) => {
      if (!crewNow.includes(b)) return;
      const w = win(), L = lastF.get(b), fk = L && L.g ? L.fk : -1;   // (the frame before: a start lifts the body at once)
      if (w === 1 && fk === 1) starts.doomed.push([b.name, id, r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)]);
      else if (fk === -1) starts.air++; else starts.dry++;
    });
    const lastF = new Map();
    MSTEP = (i) => { for (const b of crewNow) { if (i === 0) b.special = b.specialCost(); lastF.set(b, { g: b.grounded && !b.specialActive, fk: b.grounded ? Lv._foot(b).kind : -1 }); } };
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], base[i]]); spots.push([T1[(tr + i) % T1.length], twin(base[i])]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      uniq.forEach(([b], i) => { if (b.weapon?.kind !== KIT) b.setWeapon(KIT); b.setSpecial(SPS[(tr + i) % SPS.length]); });
      crewNow = uniq.map(([b]) => b);
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.5)]), tr % 2 ? 31.5 : 29.8, 14));
    }
    MSTEP = null; crewNow = []; offS();
    for (const b of bots) { try { __G.specials?.end?.(b, 'swap'); } catch (e) { /* */ } b.specialActive = null; b.special = 0; }
    report('spown (the bots\' own body specials, full gauges, on the shelf in the rise warning; ' + KIT + ')', res, 6);
    const n = res.reduce((s, r) => s + r.deaths.length, 0);
    R('spown: no bot sets off a special that moves or parks its body from a floor the rise covers once the warning is on; 0 lava deaths', starts.doomed.length === 0 && n === 0,
      { startedOnDoomedFloor: starts.doomed.slice(0, 8), startedOnDryFloor: starts.dry, startedInTheAir: starts.air, refusedFrames: (SPECIAL_STATS.lavaHeld || 0) - held0, lavaDeaths: n, deaths: res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d }))).slice(0, 3) });
    times.spown = r2((performance.now() - t10) / 1000);
  }
  // (the lead's gate, fix round 3: 0 deaths during an escape and at most 1 fight death per 360 bot-trials in total)
  // (fix round A4: a run's line allows ceil(botTrials / 360) fight deaths — 2 in 600; ruling 3: the lead judges five runs together)
  if (gate.botTrials) R(`the gate: 0 escape deaths, ≤ ceil(bot-trials / 360) fight deaths (${gate.botTrials} here: ${Math.ceil(gate.botTrials / 360)})`, gate.esc === 0 && gate.fight <= Math.ceil(gate.botTrials / 360), gate);
  R('timing (wall s per scenario)', true, { times, trials: TRIALS, hz: HZ, total: r2((performance.now() - t0) / 1000) });
  return out;

  // (fix round A5.2) the yardstick on a stage with no lava (Halyard): three Mitts bots a team in pairs, each pair's two 5–11 m
  // apart in sight on random floor nodes, brains on, invulnerable to weapons, 58 s a trial: leaps taken per bot-minute of
  // fight (grounded, fight mode), the same count the mitts scenario makes away from the lava
  async function mittsDry(g, R, out, opt, TRIALS, HZ, THREE, on) {
    const dbg = g.debug, nav = __G.nav, lvl = __G.level, r2 = (v) => Math.round(v * 100) / 100, V = (x, y, z) => new THREE.Vector3(x, y, z);
    const { MITTS } = await import('./src/game/kits/mitts.js');
    const BS = MITTS.botStats || null, bs0 = BS ? JSON.parse(JSON.stringify(BS)) : null;
    dbg.freeze();
    const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me), idle = new Map();
    const freeze = () => { for (const a of bots) { if (!idle.has(a)) idle.set(a, a.bot.update); a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; } };
    const revive = (a) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; } a.weaponRunner?.reset?.(); if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); a.intent.move.set(0, 0, 0); a.lastDamage = 99; a.lastAttacker = null; };
    const put = (a, p) => { revive(a); a.pos.copy(p); a.vel.set(0, 0, 0); a.grounded = false; };
    const T = [bots.filter((b) => b.team === 0), bots.filter((b) => b.team === 1)];
    const N = nav.nodes.filter((n) => nav.valid[n.id] && !n.wet && Math.hypot(n.x - lvl.spawnPads[0].x, n.z - lvl.spawnPads[0].z) > 12 && Math.hypot(n.x - lvl.spawnPads[1].x, n.z - lvl.spawnPads[1].z) > 12);
    const leaps = []; let crew = [], fight = 0, deaths = 0, pairs = [];
    const busyK = (b) => { const k = b.weaponRunner?.kit; return !!k && (k.charging || k.leaping || k.cling); };
    const partnerOf = (p, B) => { const c = N.filter((m) => { const d = Math.hypot(m.x - p.x, m.z - p.z); return d > 6 && d < 11 && Math.abs(m.y - p.y) < 2.4 && g.match.actors.every((o) => o === B || !o.alive || Math.hypot(o.pos.x - m.x, o.pos.z - m.z) > 1.2) && __G.physics.los(V(p.x, p.y + 1.1, p.z), V(m.x, m.y + 1.0, m.z)); }); return c.length ? c[Math.floor(Math.random() * c.length)] : null; };
    const off = on('mitts:leap', (e) => { if (crew.includes(e.actor)) leaps.push({ mode: e.actor.bot?.mode, kind: e.kind }); });
    const offS = on('splatted', (e) => { if (crew.includes(e.victim)) deaths++; });
    for (let tr = 0; tr < TRIALS; tr++) {
      freeze(); __G.paint.clear();
      for (const b of bots) { const pad = lvl.spawnPads[b.team]; put(b, V(pad.x, pad.y + 0.1, pad.z)); b.invuln = 1e6; }
      { const pad = lvl.spawnPads[me.team]; put(me, V(pad.x, pad.y + 0.1, pad.z)); me.invuln = 1e6; }
      crew = [];
      for (let i = 0; i < 3; i++) {
        let n = null, q = null;
        for (let k = 0; k < 60 && !q; k++) { n = N[Math.floor(Math.random() * N.length)]; const c = N.filter((m) => { const d = Math.hypot(m.x - n.x, m.z - n.z); return d > 5 && d < 11 && Math.abs(m.y - n.y) < 2.4 && __G.physics.los(V(n.x, n.y + 1.1, n.z), V(m.x, m.y + 1.0, m.z)); }); q = c.length ? c[Math.floor(Math.random() * c.length)] : null; }
        if (!q) continue;
        const a = T[(tr + i) % 2][i % T[(tr + i) % 2].length], b = T[1 - (tr + i) % 2][i % T[1 - (tr + i) % 2].length];
        for (const [x, p] of [[a, n], [b, q]]) { if (x.weapon?.kind !== 'mitts') x.setWeapon('mitts'); put(x, V(p.x, p.y + 0.02, p.z)); x.bot.update = idle.get(x); x.bot.path = null; x.bot.repath = 0; x.bot.goalTimer = 0; crew.push(x); }
        pairs.push([a, b]);
      }
      for (let i = 0, n = Math.round(58 * HZ); i < n; i++) {
        dbg.step(1000 / HZ); for (const b of crew) if (b.alive && b.grounded && b.bot.mode === 'fight') fight += 1 / HZ;
        // (the same engagement every 5 s as the mitts scenario: the second bot set down again 6–11 m off, in sight)
        if (i % Math.round(5 * HZ) === Math.round(5 * HZ) - 1) for (const [A, B] of pairs) { if (!A.alive || !B.alive || !A.grounded || !B.grounded || busyK(A) || busyK(B) || A.superJumpState || B.superJumpState || A.specialActive || B.specialActive) continue; const q = partnerOf(A.pos, B); if (q) { B.pos.set(q.x, q.y + 0.02, q.z); B.vel.set(0, 0, 0); B.grounded = false; B.bot.path = null; B.bot.repath = 0; B.bot.goalTimer = 0; } }
      }
      pairs = [];
    }
    off(); offS(); freeze();
    const bsD = BS ? Object.fromEntries(Object.keys(BS).map((k) => [k, BS[k] - (bs0[k] || 0)])) : null;
    R('mitts (no lava: ' + (__G.level?.name || g.match?.map || '?') + '): leaps per bot-minute of fight, the yardstick', leaps.length > 0, { taken: leaps.length, fightMin: r2(fight / 60), perFightMin: r2(leaps.length / Math.max(1e-6, fight / 60)), byMode: leaps.reduce((o, l) => ((o[l.mode] = (o[l.mode] || 0) + 1), o), {}), kinds: leaps.reduce((o, l) => ((o[l.kind] = (o[l.kind] || 0) + 1), o), {}), decisions: bsD, splats: deaths, trials: TRIALS, hz: HZ });
    return out;
  }
})();
