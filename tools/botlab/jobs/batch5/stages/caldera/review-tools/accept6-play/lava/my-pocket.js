// reviewer's trial: a kid and a squid driven into the buttress and the two leftover wedge slots, with hops, then turned round
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'), { PLAYER: P } = await import('./src/config.js'), { A } = await import('./src/world/stages/caldera/geo.js');
  let s0 = 77; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, ph = __G.physics, V = (x, y, z) => new THREE.Vector3(x, y, z);
  dbg.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; } };
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  for (const b of bots) { b.bot.update = () => {}; b.intent.move.set(0, 0, 0); const p = lvl.spawnPads[b.team]; b.pos.set(p.x, p.y + 0.1, p.z); b.invuln = 1e6; }
  const a = bots[0]; a.isBot = false;
  const butt = lvl.blocks.filter((b) => b.tag === 'gauge-post-buttress');
  R('two buttresses, paint off, a roof', butt.length === 2 && butt.every((b) => b.roof), butt.map((b) => [b.id, r2(b.center.x), r2(b.aabbMax.y), r2(b.center.z), b.roof, b.paint]));
  const sites = {
    'buttress Bravo': { c: A(10.3, 6.9), y: 2.4, r: 4.5 }, 'buttress Alpha': { c: A(10.3, 6.9).map((v) => -v), y: 2.4, r: 4.5 },
    'post roof Bravo': { c: A(9.6, 8.4), y: 3.6, r: 1.0 }, 'post roof Alpha': { c: A(9.6, 8.4).map((v) => -v), y: 3.6, r: 1.0 },
    'island wedge +': { c: [11.5, -2.0], y: 1.2, r: 3.5 }, 'island wedge -': { c: [-11.5, 2.0], y: 1.2, r: 3.5 },
    'Organ L/B +': { c: [11.4, -10.4], y: 1.2, r: 3 }, 'Organ L/B -': { c: [-11.4, 10.4], y: 1.2, r: 3 } };
  for (const [nm, S] of Object.entries(sites)) {
    const res = { drives: 0, pinned: 0, notOut: [], pressedLong: [], throws: [], died: 0, maxY: -9, onButt: 0, sinkMax: 0 };
    for (let k = 0; k < 160; k++) {
      const an = rnd() * 6.283, d = 0.8 + rnd() * S.r, x = S.c[0] + Math.cos(an) * d, z = S.c[1] + Math.sin(an) * d, gy = lvl.groundHeight(x, z, S.y + 0.8);
      if (!(Math.abs(gy - S.y) < 0.7) || !ph.bodyFits(V(x, gy + 0.02, z), P.radius, P.stepUp, P.height * 0.9)) continue;
      const t0 = [12, 36, 50][k % 3], squid = !!(k & 1), hop = (k >> 1) % 3;   // 0 none, 1 a hop every 0.6 s, 2 hold
      Lv.debugT(t0); frame();
      if (!a.alive) a.respawn(); a.weaponRunner?.reset?.(); a.pos.set(x, gy + 0.02, z); a.vel.set(0, 0, 0); a.grounded = false; a.invuln = 1e6; a.ink = 100; a.roofT = 0;
      if (squid) for (const q of [0, 0.5, 1]) { const sx = x + (S.c[0] - x) * q, sz = z + (S.c[1] - z) * q, sy = lvl.groundHeight(sx, sz, S.y + 0.8); if (sy > 0) __G.paint.splat(V(sx, sy + 0.05, sz), 1.3, a.team, { instant: true }); }
      res.drives++;
      const tx = S.c[0] + (rnd() - 0.5) * 1.2, tz = S.c[1] + (rnd() - 0.5) * 1.2, p0 = a.pos.clone(); let still = 0, best = 0, last = a.pos.clone(), dead = false;
      const step = (mx, mz, i) => { a.intent.move.set(mx, 0, mz); a.intent.squid = squid; a.intent.fire = false; a.intent.jump = hop === 2 ? i % 30 < 20 : hop === 1 ? i % 36 === 5 : false; const v0 = Math.hypot(a.vel.x, a.vel.z), q = a.pos.clone(), tp = a.netTp || 0; frame(); if (!a.alive) { dead = true; return; } const m = Math.hypot(a.pos.x - q.x, a.pos.z - q.z), v1 = Math.hypot(a.vel.x, a.vel.z); if (m > Math.max(v0, v1) / 60 + 0.25 && (a.netTp || 0) === tp) res.throws.push([r2(m), r2(v1), q.toArray().map(r2), a.pos.toArray().map(r2), squid]); if (a.grounded) { res.maxY = Math.max(res.maxY, a.pos.y); const b = lvl.blocks[a.ground.block]; if (b?.tag === 'gauge-post-buttress') res.onButt++; } };
      for (let i = 0; i < 100 && !dead; i++) { const dx = tx - a.pos.x, dz = tz - a.pos.z, l = Math.hypot(dx, dz) || 1; const far = l < 0.25 ? 0 : 1; step(far * dx / l, far * dz / l, i); if (dead) break; if (far && a.grounded && a.pos.distanceTo(last) < 0.02) still += 1 / 60; else still = 0; best = Math.max(best, still); last.copy(a.pos); }
      if (dead) { res.died++; continue; }
      const at = a.pos.clone(), fits = ph.bodyFits(V(at.x, at.y + 0.02, at.z), P.radius, P.stepUp, P.height * 0.9, squid);
      if (best > 0.5 && !fits) res.pinned++;
      // turn round: walk back to the start 1 s
      for (let i = 0; i < 60 && !dead; i++) { const dx = p0.x - a.pos.x, dz = p0.z - a.pos.z, l = Math.hypot(dx, dz) || 1; if (l < 0.3) break; step(dx / l, dz / l, 0); }
      if (dead) { res.died++; continue; }
      const moved = Math.hypot(a.pos.x - at.x, a.pos.z - at.z), want = Math.min(1, Math.hypot(p0.x - at.x, p0.z - at.z));
      if (moved < 0.4 * want && want > 0.5) res.notOut.push({ squid, hop, t0, at: at.toArray().map(r2), end: a.pos.toArray().map(r2), start: p0.toArray().map(r2), moved: r2(moved) });
    }
    res.maxY = r2(res.maxY);
    R(nm + ': a body pressed in walks back out within 1 s, no throw, nobody on the buttress', res.notOut.length === 0 && res.throws.length === 0 && res.onButt === 0, { ...res, notOutN: res.notOut.length, throwsN: res.throws.length, notOut: res.notOut.slice(0, 6), throws: res.throws.slice(0, 6) });
  }
  return out;
})()
