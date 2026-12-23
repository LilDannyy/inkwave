// reviewer: the Bazookarp match's stuck bot at (7.37, 1.3, -11.34) (next node (7.5, 1.3, -12.5), a walk edge), and its twin: drive and brain
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'), { PLAYER: P } = await import('./src/config.js'); const V = (x, y, z) => new THREE.Vector3(x, y, z), r2 = (v) => Math.round(v * 100) / 100;
  const lvl = __G.level, nav = __G.nav, Lv = g.match.lava, ph = __G.physics; g.debug.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; } };
  const bots = g.match.actors.filter((a) => a.bot && a !== g.match.local), idle = new Map();
  for (const b of bots) { idle.set(b, b.bot.update); b.bot.update = () => {}; b.intent.move.set(0, 0, 0); }
  const a = bots[0]; a.setWeapon('bucket'); a.invuln = 1e6;
  for (const sg of [-1]) {
    const blk = []; for (const id of lvl.queryBlocks(sg * 7.4 - 0.9, sg * -11.5 - 0.9, sg * 7.4 + 0.9, sg * -11.5 + 0.9, [])) { const b = lvl.blocks[id]; if (b.solid && b.aabbMax.y > 1.31) blk.push([id, b.tag || b.id, b.rail || 0, [r2(b.aabbMin.x), r2(b.aabbMin.y), r2(b.aabbMin.z)], [r2(b.aabbMax.x), r2(b.aabbMax.y), r2(b.aabbMax.z)]]); }
    const rows = []; let held = 0, n = 0;
    for (const t0 of [50, 72]) for (let x = 7.1; x <= 8.2; x += 0.09) for (let z = -11.6; z <= -10.9; z += 0.1) {
      const X = sg * x, Z = sg * z, gy = lvl.groundHeight(X, Z, 1.7); if (!(Math.abs(gy - 1.3) < 0.15) || !ph.bodyFits(V(X, gy + 0.02, Z), P.radius, P.stepUp, 1.5)) continue;
      if (Math.abs(Lv.clock.t - t0) > 1.5) { Lv.debugT(t0); frame(); } if (!a.alive) a.respawn();
      a.pos.set(X, gy + 0.02, Z); a.vel.set(0, 0, 0); a.grounded = false; n++;
      for (let i = 0; i < 50; i++) { const dx = sg * 7.5 - a.pos.x, dz = sg * -12.5 - a.pos.z, l = Math.hypot(dx, dz) || 1; if (l < 0.35) break; a.intent.move.set(dx / l, 0, dz / l); frame(); }
      a.intent.move.set(0, 0, 0); const l = Math.hypot(sg * 7.5 - a.pos.x, sg * -12.5 - a.pos.z); if (l > 0.5) { held++; if (rows.length < 12) rows.push([t0, r2(X), r2(Z), a.pos.toArray().map(r2)]); }
    }
    R('steered straight at (7.5, -12.5) x ' + sg + ': gets there', held === 0, { n, held, rows, blk });
    // the brain: that route given, for 6 s, 8 tries
    const br = [];
    for (let k = 0; k < 10; k++) for (const t0 of [50, 74]) { Lv.debugT(t0); frame(); if (!a.alive) a.respawn(); a.pos.set(sg * (7.37 + (k % 5) * 0.01), 1.32, sg * -11.34); a.vel.set(0, 0, 0); a.bot.update = idle.get(a); const n0 = nav.nearest(V(sg * 7.5, 1.3, sg * -11.5), 1.2), n1 = nav.nearest(V(sg * 7.5, 1.3, sg * -12.5), 1.2); a.bot.path = [n0, n1]; a.bot.pi = 1; a.bot.goal = n1; a.bot.goalTimer = 6; a.bot.repath = 6; const p0 = a.pos.clone(); let far = 0, tOut = null, mv = []; for (let i = 0; i < 360; i++) { frame(); if (i % 60 === 30) mv.push([r2(a.intent.move.x), r2(a.intent.move.z), r2(Math.hypot(a.vel.x, a.vel.z)), a.bot.mode, r2(a.bot.noProg)]); far = Math.max(far, a.pos.distanceTo(p0)); if (tOut === null && far > 1) tOut = r2(i / 60); } a.bot.update = () => {}; br.push([t0, tOut, r2(far), tOut === null || tOut > 2 ? mv : 0]); }
    R('the brain with that route x ' + sg + ': away within 3 s', br.every((b) => b[1] !== null && b[1] < 3), br);
  }
  return out;
})()
