// reviewer's trial: Mitts bots (own brains) and a kid leaping at every lava edge class, LOW / rise / HIGH / fall
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 30), only = opt.only || 'bot,kid', CAP = +(opt.cap || 380) * 1000;
  const THREE = await import('three'), { MITTS } = await import('./src/game/kits/mitts.js'), { on } = await import('./src/core/ctx.js'), { WEAPONS } = await import('./src/config.js');
  let s0 = +(opt.seed || 11) >>> 0; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const Lv = g.match.lava, W = Lv.W, M = W.navMeta, nav = __G.nav, lvl = __G.level, dbg = g.debug, V = (x, y, z) => new THREE.Vector3(x, y, z), r2 = (v) => Math.round(v * 100) / 100;
  dbg.freeze();
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  const idle = new Map(); for (const b of bots) { idle.set(b, b.bot.update); b.bot.update = () => {}; b.setWeapon('mitts'); }
  const frame = (hz) => { g._skipRender = true; try { g._frame(1 / hz); } finally { g._skipRender = false; } };
  const still = (a) => { a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; a.intent.sub = a.intent.special = false; };
  const put = (a, p) => { if (a.specialActive) { __G.specials?.end?.(a, 'splat'); a.specialActive = null; } a.weaponRunner?.reset?.(); if (!a.alive) a.respawn(); a.superJumpState = null; a.vel.set(0, 0, 0); still(a); a.pos.copy(p); a.grounded = false; a._lavaFoot = null; a.invuln = 1e6; a.ink = 100; a.form = 'kid'; a.lastAttacker = null; };
  const openAt = (x, z, y) => { const gy = lvl.groundHeight(x, z, y + 0.3); return W.inRegion(x, z) && (gy === -Infinity || gy < 0.95) && !(gy > y - 0.3); };
  // classes: dry nodes with open lava (HIGH) within 1.6 m, by the floor's tag
  const cls = {};
  for (const n of nav.nodes) {
    if (!nav.valid[n.id] || M.kind[n.id] !== 0 || n.y > 4.6) continue;
    let dir = null; for (let k = 0; k < 16 && !dir; k++) for (const d of [0.8, 1.6]) { const dx = Math.cos(k * Math.PI / 8), dz = Math.sin(k * Math.PI / 8); if (openAt(n.x + dx * d, n.z + dz * d, n.y)) { dir = [dx, dz]; break; } }
    if (!dir) continue;
    let tag = '?'; for (const id of lvl.queryBlocks(n.x - 0.01, n.z - 0.01, n.x + 0.01, n.z + 0.01, [])) { const b = lvl.blocks[id]; if (b.solid && Math.abs(b.aabbMax.y - n.y) < 0.12) { tag = b.tag || '#' + id; break; } }
    (cls[tag] ||= []).push({ n, dir });
  }
  // round the Tide Boards and the gauge machine house: dry nodes within 7 m
  for (const t of ['tide-board', 'gauge-machine-house', 'pour-floor']) { const bs = lvl.blocks.filter((b) => b.tag === t); const L = []; for (const n of nav.nodes) if (nav.valid[n.id] && M.kind[n.id] === 0 && n.y < 4.6) for (const b of bs) { const d = Math.hypot(n.x - b.center.x, n.z - b.center.z); if (d < 7 && d > 2) { L.push({ n, dir: [(b.center.x - n.x) / d, (b.center.z - n.z) / d] }); break; } } cls['near ' + t] = L; }
  R('classes', true, Object.fromEntries(Object.entries(cls).map(([k, v]) => [k, v.length])));
  const PH = [['LOW', 12], ['rise', 33.5], ['HIGH', 48], ['fall', 69]];
  const names = Object.keys(cls).filter((k) => cls[k].length >= 2);
  const dead = new Map(), leaps = [];
  on('splatted', (e) => { dead.set(e.victim, { cause: e.cause, t: r2(Lv.clock.t), at: e.victim.pos.toArray().map(r2), mode: e.victim.bot?.mode, kit: { ...((k) => k ? { leaping: k.leaping, slid: k.slid, cling: k.cling, charging: k.charging } : {})(e.victim.weaponRunner?.kit) } }); });
  on('mitts:leap', (e) => leaps.push([e.actor, r2(Lv.clock.t), e.to.toArray().map(r2), e.kind]));
  const standable = (x, z, y0) => { const gy = lvl.groundHeight(x, z, y0 + 2.5); return gy > 0.95 && gy < 5 && __G.physics.bodyFits(V(x, gy + 0.02, z), 0.4, 0.35, 1.5) ? gy : null; };
  if (only.includes('bot')) {
    const T = [bots.filter((b) => b.team === 0), bots.filter((b) => b.team === 1)], per = {}, deaths = [], wall0 = performance.now();
    const stuck = [];
    let trials = 0, bt = 0, secs = 0;
    for (const k in MITTS.botStats) MITTS.botStats[k] = 0;
    for (let round = 0; performance.now() - wall0 < CAP && round < +(opt.rounds || 40); round++) for (const [pn, t0] of PH) {
      if (performance.now() - wall0 > CAP) break;
      Lv.debugT(t0 + rnd() * 1.5); frame(60);
      for (const b of bots) { b.bot.update = () => {}; const p = lvl.spawnPads[b.team]; put(b, V(p.x, p.y + 0.1, p.z)); }
      { const p = lvl.spawnPads[me.team]; put(me, V(p.x, p.y + 0.1, p.z)); }
      const pairs = [], used = [];
      const slots = [[T[0][0], T[1][0]], [T[1][1], T[0][1]], [T[0][2], T[1][2]]].filter(([a, b]) => a && b);
      for (const [a, d] of slots) for (let tr = 0; tr < 60; tr++) {
        const c = names[(round * 3 + pairs.length + Math.floor(rnd() * names.length)) % names.length], e = cls[c][Math.floor(rnd() * cls[c].length)], n = e.n;
        if (used.some((q) => Math.hypot(q.x - n.x, q.z - n.z) < 22)) continue;
        // the foe: dry standable floor 6-11 m off within 60 deg of the way over the lava
        let foe = null; for (let q = 0; q < 30 && !foe; q++) { const an = Math.atan2(e.dir[1], e.dir[0]) + (rnd() - 0.5) * 2.1, D = 5 + rnd() * 6.5, x = n.x + Math.cos(an) * D, z = n.z + Math.sin(an) * D, gy = standable(x, z, n.y); if (gy !== null && Math.abs(gy - n.y) < 3) foe = V(x, gy + 0.02, z); }
        if (!foe) continue;
        used.push(n); put(a, V(n.x, n.y + 0.02, n.z)); put(d, foe); a.bot.update = idle.get(a); a.bot.path = null; a.bot.repath = 0; a.bot.goalTimer = 0; a.bot._lavaEsc = false; a.bot._look = null; if (a.bot._mitts) { a.bot._mitts.leapCd = 0; a.bot._mitts.escapeCd = 0; a.bot._mitts.wallCd = rnd() * 3; }
        a.hp = rnd() < 0.3 ? 30 : 100; pairs.push([a, d, c, n, foe]); break;
      }
      if (!pairs.length) continue;
      dead.clear(); leaps.length = 0; Lv._wb = null;
      const tr = pairs.map(() => []), st = pairs.map(() => 0);
      for (let i = 0; i < 7 * HZ; i++) { for (const [, d] of pairs) still(d); frame(HZ); secs += pairs.length / HZ;
        pairs.forEach(([a], j) => { if (a.alive) { tr[j].push([r2(Lv.clock.t), ...a.pos.toArray().map(r2), a.grounded ? 1 : 0, r2(Math.hypot(a.vel.x, a.vel.z)), a.weaponRunner.kit?.leaping ? 'L' : a.weaponRunner.kit?.cling ? 'C' : '', a.bot.mode]); if (tr[j].length > 1.5 * HZ) tr[j].shift(); } }); }
      trials++;
      pairs.forEach(([a, d, c, n, foe], j) => { bt++; const P = ((per[c] ||= {})[pn] ||= { n: 0, leaps: 0, lava: 0 }); P.n++; P.leaps += leaps.filter((l) => l[0] === a).length; const D = dead.get(a); if (D && (D.cause === 'lava' || D.cause === 'water')) { P.lava++; deaths.push({ c, pn, from: [n.x, n.y, n.z], foe: foe.toArray().map(r2), D, leaps: leaps.filter((l) => l[0] === a).map((l) => l.slice(1)), trail: tr[j].filter((_, i) => i % 2 === 0) }); } });
    }
    R('Mitts bots over every lava edge class: 0 lava deaths', deaths.length === 0, { trials, botTrials: bt, botSecs: Math.round(secs), stats: { ...MITTS.botStats }, per, deaths: deaths.slice(0, 8), nDeaths: deaths.length });
    for (const b of bots) b.bot.update = () => {};
  }
  if (only.includes('kid')) {
    // the kid: isBot off (its leap is the player's: aim yaw/pitch, fire + jump held); the arc preview's landing against what comes
    const wall0 = performance.now(), per = {}, un = [], perched = [], fast = []; let n0 = 0, dry = 0;
    const cr = bots.slice(0, 6), o = { kind: 'none', pos: V(0, 0, 0), normal: V(0, 0, 0), hitPt: V(0, 0, 0), block: -1, t: 0, n: 0 }, tv = V(0, 0, 0);
    for (let round = 0; performance.now() - wall0 < CAP && round < +(opt.krounds || 200); round++) for (const [pn, t0] of PH) {
      if (performance.now() - wall0 > CAP) break;
      Lv.debugT(t0 + rnd() * 1.5); frame(60);
      for (const b of bots) { const p = lvl.spawnPads[b.team]; put(b, V(p.x, p.y + 0.1, p.z)); }
      const L = [];
      for (const a of cr) for (let tr = 0; tr < 40; tr++) { const c = names[Math.floor(rnd() * names.length)], e = cls[c][Math.floor(rnd() * cls[c].length)], n = e.n; if (L.some((l) => Math.hypot(l.n.x - n.x, l.n.z - n.z) < 5)) continue; put(a, V(n.x, n.y + 0.02, n.z)); L.push({ a, c, n, yaw: Math.atan2(e.dir[0], e.dir[1]) + (rnd() - 0.5) * 2.2, pitch: [0, 0.15, -0.2, 0.4][Math.floor(rnd() * 4)], ch: 0.15 + rnd() * 0.6 }); break; }
      dead.clear(); leaps.length = 0;
      const saved = cr.map((a) => a.isBot); cr.forEach((a) => { a.isBot = false; });
      for (const l of L) { l.last = l.a.pos.clone(); l.maxStep = 0; l.pre = null; }
      try {
        for (let i = 0; i < 3.6 * HZ; i++) {
          const t = i / HZ;
          for (const l of L) { const a = l.a; still(a); a.aimYaw = l.yaw; a.aimPitch = l.pitch; const hold = t > 0.15 && t < 0.15 + l.ch; if (hold) { a.intent.fire = true; a.intent.jump = true; } if (!hold && t > 0.15 && !l.pre && a.weaponRunner.kit?.charging) { MITTS.predictLeap(a.pos, MITTS.leapVelocity(a, a.weaponRunner.kit, a.weaponRunner.kit.charge, tv), o, null); l.pre = { kind: o.kind, pos: o.pos.toArray().map(r2), wetNow: Lv.covers(o.pos.x, o.pos.z, o.pos.y, 0), wetAt: Lv.covers(o.pos.x, o.pos.z, o.pos.y, (o.t || 1) + 1) }; } }
          frame(HZ);
          for (const l of L) { const a = l.a; if (!a.alive) continue; const m = Math.hypot(a.pos.x - l.last.x, a.pos.z - l.last.z), v = Math.hypot(a.vel.x, a.vel.z); if (m > Math.max(v, l.v0 || 0) / HZ + 0.3 && (a.netTp || 0) === (l.tp ?? (a.netTp || 0))) fast.push([l.c, pn, r2(m), r2(v), a.pos.toArray().map(r2)]); l.v0 = v; l.tp = a.netTp || 0; l.last.copy(a.pos); }
        }
      } finally { cr.forEach((a, i) => { a.isBot = saved[i]; }); }
      for (const l of L) { if (!l.pre) continue; n0++; const P = ((per[l.c] ||= {})[pn] ||= { n: 0, previewDry: 0, dryDied: 0, died: 0 }); P.n++; const D = dead.get(l.a), isDry = (l.pre.kind === 'ground' && !l.pre.wetAt) || l.pre.kind === 'wall'; if (D) P.died++; if (isDry) { P.previewDry++; dry++; if (D && (D.cause === 'lava' || D.cause === 'water')) { P.dryDied++; un.push({ c: l.c, pn, from: [l.n.x, l.n.y, l.n.z], yaw: r2(l.yaw), pre: l.pre, D }); } }
        if (l.a.alive && !l.a.grounded && !l.a.weaponRunner.kit?.cling) perched.push([l.c, pn, l.a.pos.toArray().map(r2)]); const gb = l.a.alive && l.a.grounded ? lvl.blocks[l.a.ground.block] : null; if (gb && l.a.isRoofFor(gb)) perched.push(['roof', l.c, pn, gb.tag, l.a.pos.toArray().map(r2)]); }
    }
    R('the kid leaping at every class (information: the preview said dry floor and it still died, stick let go)', true, { leaps: n0, previewDry: dry, dryDied: un.length, eg: un.slice(0, 25), per });
    R('no body moved faster than its speed + 0.3 m in a frame', fast.length === 0, { n: fast.length, eg: fast.slice(0, 10) });
    R('nobody left in the air or on a roof 2.5 s later', perched.length === 0, { n: perched.length, eg: perched.slice(0, 12) });
  }
  return out;
})()
