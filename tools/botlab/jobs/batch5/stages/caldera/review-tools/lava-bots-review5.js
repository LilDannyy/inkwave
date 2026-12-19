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
  const { on } = await import('./src/core/ctx.js');
  const W = __G.lavaWorld, Lv = g.match?.lava, dbg = g.debug, nav = __G.nav, M = W?.navMeta, lvl = __G.level;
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
  const runTrial = (crewSpots, t0, secs) => {
    Lv.debugT(t0); for (let i = 0; i < 2; i++) dbg.step(1000 / 60);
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
      if (window.__HOOK) window.__HOOK(i, crew);
      dbg.step(1000 / HZ);
      crew.forEach((b, k) => {
        if (!b.alive) return;
        const it = b.intent, bb = b.bot, nx = bb.path && bb.pi < bb.path.length ? nav.nodes[bb.path[bb.pi]] : null, f = b._lavaFoot?.f;
        let near = 9; for (const o of g.match.actors) if (o !== b && o.alive) near = Math.min(near, Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) + (Math.abs(o.pos.y - b.pos.y) > 1.2 ? 9 : 0));
        if (bb._lavaEsc) escAt[k] = Lv.clock.t;
        { const D = doom[k], w = win(); if (!w) D.on = false;   // (ruling 1: standing = grounded on its own feet, no special or Super Jump carrying it)
          if (w && b.grounded && !b.specialActive && !b.superJumpState) { const fk = Lv._foot(b).kind, at = [r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)];
            if ((w === 1 && fk === 1) || (w === 2 && fk === 2)) { D.on = true; D.dry = 0; D.lastDoom = at; } else if (fk === 0) { D.dry += 1 / HZ; D.lastDry = at; if (D.dry >= 0.5) D.on = false; } } }
        const wr = b.weaponRunner, gb = b.ground?.block >= 0 ? lvl.blocks[b.ground.block] : null;
        let dev = ''; for (const d of __G.subs?.items || []) if (d.pos && d.state !== 'dead' && Math.hypot(d.pos.x - b.pos.x, d.pos.z - b.pos.z) < 1.5) dev += d.kind + ':' + d.state + ' ';
        const T = trail[k]; T.push([r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), b.grounded ? 'g' : 'a', r2(Math.hypot(b.vel.x, b.vel.z)), r2(it.move.x), r2(it.move.z), (it.jump ? 'J' : '') + (it.squid ? 'S' : '') + (it.fire ? 'F' : ''), bb.mode, f ? f.kind : '-', bb._lavaEsc ? 'E' : '', nx ? [r2(nx.x), r2(nx.y), r2(nx.z)] : null, r2(near),
          [r2(b.vel.x), r2(b.vel.z)], bb._mvStage || null, gb ? (gb.tag || '#' + gb.id) + (gb.roof ? '/roof' : '') + (gb.rail ? '/rail' : '') + (gb.dynamic ? '/dyn' : '') : null, (b.sub?.kind || '') + (wr?.mainLocked ? '/L' : '') + (wr?.glide ? '/G' : '') + (wr?.aimingSub ? '/A' : '') + (b.specialActive ? '/sp:' + b.specialActive.kind : '') + (bb.guardOff ? '/gOff' : ''), dev || null]);
        bb._mvStage = null;
        if (SWIMV && b.form === 'squid' && b.intent.squid && b.submerged && b.grounded && !b.superJumpState && !b.specialActive && lavaNow(b.pos, 1.0)) {   // (swimming: not a Super Jump's landing nor a special's ride)
          const v = Math.hypot(b.vel.x, b.vel.z); if (v > swimV) { swimV = v; swimAt = [r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), bb.mode, bb._lavaEsc ? 'E' : '', r2(Math.hypot(it.move.x, it.move.z))]; }
        }
        if (T.length > 2 * HZ) T.shift();
        if (i % Math.round(HZ / 2) === 0) coarse[k].push([r2(Lv.clock.t), r2(b.pos.x), r2(b.pos.y), r2(b.pos.z), bb.mode, f ? f.kind : '-', bb._lavaEsc ? 'E' : '', bb.goal >= 0 && nav.nodes[bb.goal] ? [r2(nav.nodes[bb.goal].x), r2(nav.nodes[bb.goal].y), r2(nav.nodes[bb.goal].z)] : null]);
      });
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
  let SWIMV = false;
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
  // ink laid round each spot (2.5 m), so a hop from there reaches only 0.73 m; from the rise warning (24.7) for 20 s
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
      for (const [b, p] of uniq) enemyInk(p, b.team);
      res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.4)]), 24.7, 20));
    }
    __G.paint.clear();
    report('faces (the rise warning, in enemy ink at the foot of a 1.3–1.9 m face: ' + pickF.length + ' spots of ' + cands.length + ')', res, 6);
    R('faces: the spots', true, pickF.map((n) => [n.x, n.y, n.z]));
    times.faces = r2((performance.now() - t5) / 1000);
  }
  // ---------------------------------------------------------------- tallshelf (reviewer 5): every drowning floor at the foot of a face too tall to hop (1.8-3.4 m), both halves, kits rotating, every other trial with the crew forced into paint mode
  if (ONLY.includes('tallshelf')) {
    const t6 = performance.now(), res = [];
    const KITS = (opt.kits || 'blade,roller,charger,blaster,shooter,brush,twins,spinner,bow,mitts').split(',');
    const cand = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1 && n.y < 0.6 && nav.nodes.some((q) => nav.valid[q.id] && q.y - n.y > 1.8 && q.y - n.y < 3.4 && Math.hypot(q.x - n.x, q.z - n.z) < 2.6));
    const pk = [];
    while (pk.length < 30 && pk.length < cand.length) { let best = null, bd = -1; for (const n of cand) { const d = Math.min(...pk.map((q) => Math.hypot(q.x - n.x, q.z - n.z)), 99); if (d > bd) { bd = d; best = n; } } pk.push(best); }
    for (let tr = 0; tr < TRIALS; tr++) {
      const spots = [];
      for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], pk[(tr * 6 + i) % pk.length]]); spots.push([T1[(tr + i) % T1.length], pk[(tr * 6 + i + 3) % pk.length]]); }
      const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
      uniq.forEach(([b], i) => { const K = KITS[(tr + i) % KITS.length]; if (b.weapon?.kind !== K) b.setWeapon(K); });
      if (tr % 2) for (const [b] of uniq) { b.bot.mode = 'paint'; }
      res.push(runTrial(uniq.map(([b, n]) => [b, jit(V(n.x, n.y + 0.02, n.z), 0.4)]), [24.7, 29.8, 31.5, 33.0][tr % 4], 18));
    }
    report('tallshelf (every drowning floor under a 1.8-3.4 m face: ' + pk.length + ' spots of ' + cand.length + ')', res, 6);
    R('tallshelf: the spots', true, pk.map((n) => [r2(n.x), r2(n.y), r2(n.z)]));
    times.tallshelf = r2((performance.now() - t6) / 1000);
  }
  // ---------------------------------------------------------------- spret (reviewer 5): A4 §3 — a Jetpack / Zipcaster set off on the shelf at the warning; its return must not land in the lava
  if (ONLY.includes('spret')) {
    const LIST = (opt.sp || 'jetpack/zipcaster/surf').split('/'), KIT = opt.kit || 'shooter';
    const base = [V(-19.5, 0.12, 21.6), V(-20.3, 0.12, 21.0), V(-17.5, 0.02, 21.5)];
    for (const sp of LIST) {
      const res = []; let started = 0; const lands = [];
      for (let tr = 0; tr < TRIALS; tr++) {
        const spots = [];
        for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], base[i]]); spots.push([T1[(tr + i) % T1.length], twin(base[i])]); }
        const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
        for (const [b] of uniq) { if (b.weapon?.kind !== KIT) b.setWeapon(KIT); b.setSpecial(sp); }
        const st = new Map();
        window.__HOOK = (i, crew) => {
          if (i === 3) for (const b of crew) { if (!b.alive) continue; b.special = b.specialCost(); try { if (b.specialReady()) { b._startSpecial(); if (b.specialActive) { started++; st.set(b, [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)]); } } } catch (e) {} }
          for (const b of crew) { const S = st.get(b); if (S && !S.done && b.alive && !b.specialActive && !b.superJumpState && b.grounded) { S.done = true; lands.push({ who: b.name, from: S.slice(0, 3), to: [r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)], t: r2(Lv.clock.t), d: r2(Math.hypot(b.pos.x - S[0], b.pos.z - S[2])), foot: Lv._foot(b).kind }); } }
        };
        res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), tr % 2 ? 31.5 : 29.8, 16));
        window.__HOOK = null;
      }
      report('spret-' + sp + ' (set off on the Slump shelf at the warning, ' + KIT + '; started ' + started + ')', res, 6);
      R('spret-' + sp + ': landings (first grounded frame after the special, d from launch, foot kind 0 dry)', lands.every((l) => l.foot === 0), { started, n: lands.length, wet: lands.filter((l) => l.foot !== 0), far: lands.filter((l) => l.d > 12), sample: lands.slice(0, 8) });
    }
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
  // (the lead's gate, fix round 3: 0 deaths during an escape and at most 1 fight death per 360 bot-trials in total)
  // (fix round A4: a run's line allows ceil(botTrials / 360) fight deaths — 2 in 600; ruling 3: the lead judges five runs together)
  if (gate.botTrials) R(`the gate: 0 escape deaths, ≤ ceil(bot-trials / 360) fight deaths (${gate.botTrials} here: ${Math.ceil(gate.botTrials / 360)})`, gate.esc === 0 && gate.fight <= Math.ceil(gate.botTrials / 360), gate);
  R('timing (wall s per scenario)', true, { times, trials: TRIALS, hz: HZ, total: r2((performance.now() - t0) / 1000) });
  return out;
})();
