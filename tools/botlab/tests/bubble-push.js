// [b5-caldera] fix round A6.1: the Bubble Blower's bubble pushes an enemy out of itself no faster than a walk plus its drift,
// and never onto a spot the stage refuses (specials.js Bubble.update; before, the enemy was set on the bubble's surface in
// one frame, up to 2.5 m, whatever lay there). On Highmark Foundry at LOW, a real bubble (blown by a bot's Bubble Blower),
// set over a second bot of the other team:
//   flat — on the open Pour Floor, the bubble's centre 0.3 m off it: out of the bubble within 0.6 s (the wall still works),
//          never more than (runSpeed + drift) / 60 + 0.02 m in a frame
//   edge — on dry floor at the island's lake edge, the centre 0.3 m inland of it (the push points at the lava): never moved
//          more than that in a frame, never onto lava (alive after 1.5 s, its feet on dry floor)
//   wall — a kid, a squid and a dashing kid steered into the bubble: none gets through it
//   dash — a Dash Pellet dash started inside the bubble, out of it and deeper into it (kits/dash.js pushOut had the same
//          one-frame set): no frame over the dash's own move + the bubble's push + one substep
//   At 773c02f4 9 of 13 pass (flat, edge and both dash bounds fail at 1.94 m in a frame); at ae30dc49 11 (the dashes)
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/bubble-push.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const { PLAYER, SPECIALS } = await import('./src/config.js');
  const r2 = (v) => Math.round(v * 1000) / 1000, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, S = g.match.stage;
  if (!Lv || !S) { R('caldera with its lava and stage module', false, null); return out; }
  dbg.freeze();
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  for (const b of bots) { b.bot.update = () => { b.intent.move.set(0, 0, 0); }; b.intent.fire = false; const pad = lvl.spawnPads[b.team]; b.pos.set(pad.x, pad.y + 0.1, pad.z); b.invuln = 1e6; }
  me.pos.set(0, 30, 0); me.invuln = 1e6;
  const E = bots.find((b) => b.team === 0), V = bots.find((b) => b.team === 1);
  Lv.debugT(12); dbg.step(1000 / 60);
  // a real bubble: E blows one (its Bubble Blower), then it is set where the case needs it (a fresh one for each case)
  let bu = null, death = null;
  const blow = () => {
    for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true;
    E.specialActive = null; E.respawn(); E.invuln = 1e6; E.pos.set(0, 1.85, 3.5); E.vel.set(0, 0, 0); dbg.step(100);
    E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial();
    E.intent.fire = true; dbg.step(1300); E.intent.fire = false; dbg.step(100);
    bu = __G.specials.world.find((w) => w.kind === 'bubble' && !w.held && !w.dead) || null; death = null;
    if (E.specialActive) E.specialActive.done = true;
    if (bu) for (const k of ['explode', '_pop']) { const f = bu[k]; bu[k] = function (...q) { death = k + ' ' + String(new Error().stack).split('\n').slice(2, 6).map((l) => l.trim().replace(/\(?file.*\//, '(')).join(' < '); return f.apply(this, q); }; }
    return bu;
  };
  R('a bubble blown by the Bubble Blower', !!blow(), bu ? { r: r2(bu.r) } : null);
  if (!bu) return out;
  const cap = (PLAYER.runSpeed + SPECIALS.blower.drift) / 60 + 0.02;
  const frame = () => { g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; } };
  // (the bubble's reach at the body: its sphere at the body's waist + the body's radius, as Bubble.update has it)
  const reach = () => Math.sqrt(Math.max(0, bu.r * bu.r - (V.pos.y + 0.8 - bu.pos.y) ** 2)) + PLAYER.radius;
  const run = (vx, vz, cx, cz, secs, each = null) => {
    blow(); if (!bu) return { dead: true, worst: 99, bubble: { listed: false } };
    const gy = lvl.groundHeight(vx, vz, 3);
    V.pos.set(vx, gy + 0.02, vz); V.vel.set(0, 0, 0); V.grounded = false; if (!V.alive) V.respawn();
    for (let i = 0; i < 4; i++) frame();
    V.pos.set(vx, gy + 0.02, vz); V.vel.set(0, 0, 0);
    bu.pos.set(cx, gy + 0.8, cz); bu.vel.set(0, 0, 0); bu.r = SPECIALS.blower.rMax; bu.life = 9;
    let worst = 0, worstOver = 0, deep = 0, outAt = null; const trail = [], b0 = { dead: bu.dead, listed: __G.specials.world.includes(bu), y: r2(bu.pos.y) };
    for (let i = 0; i < secs * 60; i++) {
      const px = V.pos.x, pz = V.pos.z;
      bu.vel.set(0, 0, 0); if (each) each(i); const v0 = Math.hypot(V.vel.x, V.vel.z); frame(); const v1 = Math.hypot(V.vel.x, V.vel.z);
      if (i === 0) Object.assign(b0, { after: [r2(bu.pos.x), r2(bu.pos.y), r2(bu.pos.z)], r: r2(bu.r), deadAfter: bu.dead, death });
      if (!V.alive) return { dead: true, worst: r2(worst), bubble: b0, trail };
      const m = Math.hypot(V.pos.x - px, V.pos.z - pz); if (m > worst) worst = m;
      const over = m - Math.max(v0, v1) / 60; if (over > worstOver) worstOver = over;
      deep = Math.max(deep, reach() - Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z));
      if (i < 12 || i % 15 === 0) trail.push([i, r2(V.pos.x), r2(V.pos.y), r2(V.pos.z), r2(m)]);
      if (outAt === null && Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z) >= reach() - 0.02) outAt = (i + 1) / 60;
    }
    return { dead: false, worst: r2(worst), over: r2(worstOver), deep: r2(deep), end: r2(Math.hypot(V.pos.x - bu.pos.x, V.pos.z - bu.pos.z)), outAt, at: [r2(V.pos.x), r2(V.pos.y), r2(V.pos.z)], dryHere: S.pushOk(V, V.pos.x, V.pos.z), bubble: b0, trail };
  };
  const overlaps = (q) => q.bubble.listed && !q.bubble.dead && !q.bubble.deadAfter && q.worst > 0.01;
  // flat: the Pour Floor (1.8, out to z -5: then a 0.6 m step down, which pushOk refuses), room for the whole way out
  const flat = run(0, -2.0, 0, -1.7, 1.0);
  R('flat: the bubble was there, over the body', overlaps(flat), flat.bubble);
  R('flat: pushed out of the bubble within 0.6 s (the bubble still walls an enemy off)', !flat.dead && flat.outAt !== null && flat.outAt <= 0.6, flat);
  R('flat: never more than (runSpeed + drift) / 60 + 0.02 m in a frame (' + r2(cap) + ')', flat.worst <= cap, { worst: flat.worst, cap: r2(cap) });
  // wall: a kid, a squid and a dashing kid steered into a bubble 4 m off do not get through it
  for (const form of ['kid', 'squid', 'dash']) {
    const q = run(0, 0.5, 0, -3.2, 1.2, (i) => {
      const it = V.intent; V.bot.update = () => { it.move.set(0, 0, -1); it.squid = form === 'squid'; };
      if (form === 'dash' && i === 6) V.weaponRunner.startDash(0, -1, 4.5, 0.22, 7, false);
    });
    V.bot.update = () => { V.intent.move.set(0, 0, 0); V.intent.squid = false; }; V.weaponRunner.dashT = 0;
    R('wall: a ' + form + ' steered into the bubble never gets through it (its centre stays the body\'s far side, never over 0.6 m in)', !q.dead && !q.bubble.deadAfter && q.at[2] > -3.2 + 0.5 && q.deep <= 0.6, { ...q, trail: undefined });
  }
  // dash inside: a body the bubble has over it, dashing: never set on the surface in one frame (kits/dash.js pushOut)
  for (const [to, dx, dz] of [['out of', 0, -1], ['deeper into', 0, 1]]) {
    const q = run(0, -1.2, 0, -0.9, 1.0, (i) => { if (i === 1) V.weaponRunner.startDash(dx, dz, 4.5, 0.22, 7, false); });
    V.weaponRunner.dashT = 0;
    R('dash: a body inside the bubble dashing ' + to + ' it never moves over its own speed + a walk + the drift + one dash substep (0.2 m, the rim) + 0.02 m in a frame', !q.dead && q.over <= cap + 0.2, { over: q.over, cap: r2(cap + 0.2), trail: q.trail });
  }
  // edge: walk out from the island's centre along a bearing to the last spot pushOk takes; the bubble 0.3 m inland of it
  let ex = null, ez = null;
  const dx = 0.686, dz = 0.728;   // (the bearing)
  // (the body stands on each spot's own floor: pushOk asks for floor near its feet)
  let ey = lvl.groundHeight(dx * 4, dz * 4, 3);
  for (let d = 4; d < 18; d += 0.05) {
    const x = dx * d, z = dz * d, gy = lvl.groundHeight(x, z, ey + 0.5);
    V.pos.set(x, gy > -50 ? gy : ey, z);
    if (gy > -50 && S.pushOk(V, x, z)) { ex = x; ez = z; ey = gy; } else if (ex !== null) break;
  }
  R('edge: the island\'s last dry spot on the bearing (0.686, 0.728)', ex !== null, ex !== null ? [r2(ex), r2(ey), r2(ez)] : null);
  if (ex === null) return out;
  const vx = ex - dx * 0.25, vz = ez - dz * 0.25;
  const edge = run(vx, vz, vx - dx * 0.3, vz - dz * 0.3, 1.5);
  R('edge: the bubble was there, over the body', edge.bubble.listed && !edge.bubble.dead && !edge.bubble.deadAfter, edge.bubble);
  R('edge: the push pointing at the lava never puts the body in it (alive after 1.5 s, on floor the stage takes)', !edge.dead && edge.dryHere, edge);
  R('edge: never more than (runSpeed + drift) / 60 + 0.02 m in a frame', edge.worst <= cap, { worst: edge.worst, cap: r2(cap) });
  return out;
})();
