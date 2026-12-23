// [b5-caldera] fix round A6.5: ms a frame of HULLBREAKER's whole push (boss.js _pushActors) with 8 bodies round it at Highmark's edges.
// Information since fix round A6.18 (ruling 30): the push's cost is judged in a real match (tests/bosslava-trace.js); this extreme
// set-up, eight bodies at once, has a ceiling of 0.8 ms.
//   MAP=caldera MODE=boss PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/push-cost.js tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, G = window.__G, m = g.match, boss = G.boss, out = [];
  const { FLOOR_BODY } = await import('./src/boss/bossNav.js'), C0 = FLOOR_BODY.map((b) => [b.z, b.r + 0.75]);
  g.debug.freeze();
  for (let i = 0; i < 12 * 60 && (m.state !== 'playing' || !boss.visible || boss.anim); i++) g.debug.step(1000 / 60);
  const q = (a, k) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)], r3 = (v) => Math.round(v * 1000) / 1000;
  // (the page's clock ticks in 0.1 ms: 20 pushes of one frame's set-up are timed together)
  for (const [name, bx, bz, yaw] of [['north causeway, east edge', 4.1, 17.5, 0], ['Pour Floor\'s block', 7.2, 2.0, 3.0], ['north causeway, west edge, across it', -2.6, 15, 1.57]]) for (const [n, d, mv] of [['at the rim, walking at it', 0.05, 1], ['0.8 m deep, idle', 0.8, 0], ['1.6 m deep, walking', 1.6, 1]]) {
    const t = [];
    for (let k = 0; k < 160; k++) {
      boss.pos.set(bx, 1.2, bz); boss.yaw = yaw + k * 0.02;
      let sum = 0;
      for (let rep = 0; rep < 20; rep++) {
        boss.bt += 1 / 60;
        m.actors.forEach((a, i) => {
          // (each on the floor: where its place is over the lava, the next one round that has some)
          const c = C0[[0, 1, 2, 0, 2, 0, 2, 1][i]], s = Math.sin(boss.yaw), cs = Math.cos(boss.yaw); a.alive = true; a.grounded = true;
          for (let j = 0; j < 24; j++) { const th = (i + j * 0.5) * 0.785 + k * 0.05, w = c[0] + Math.cos(th) * (c[1] - d), u = Math.sin(th) * (c[1] - d), x = bx + s * w + cs * u, z = bz + cs * w - s * u, gh = G.level.groundHeight(x, z, 2.4); a.pos.set(x, gh, z); if (gh > 1.1 && !m.lava.covers(x, z, gh, 0)) break; }
          const dx = bx - a.pos.x, dz = bz - a.pos.z, l = Math.hypot(dx, dz) || 1; a.vel.set((dx / l) * 6 * mv, 0, (dz / l) * 6 * mv); const E = a._bossEase; if (E) { E.x = a.pos.x; E.z = a.pos.z; E.at = boss.bt - 1 / 60; E.bt = -9; } });
        const t0 = performance.now(); boss._pushActors(1 / 60); sum += performance.now() - t0;
      }
      if (k >= 40) t.push(sum / 20);
    }
    out.push({ name: `push cost: ${name}, 8 bodies ${n}: median under 0.8 ms (information: a ceiling)`, ok: q(t, 0.5) < 0.8, info: { median: r3(q(t, 0.5)), p95: r3(q(t, 0.95)), max: r3(q(t, 0.999)), did: m.actors.map((a) => a._bossEase?.k) } });
  }
  return out;
})();
