// perf6 cameras and CPU counts, followed by gpu-sustained method C.
(async () => {
  const g = window.__inkwave,
    G = window.__G,
    out = [],
    THREE = await import('three');
  const { DEFAULT_SETTINGS } = await import('./src/config.js');
  const avg = (xs) => +(xs.reduce((x, y) => x + y, 0) / xs.length).toFixed(2);
  const time = window.__pageArgs;
  if (!['day', 'dusk'].includes(time)) throw new Error('Set PAGE_ARGS to day or dusk');
  for (const id of ['halyard', 'breakwater', 'coral', 'switchback', 'halyard']) {
    const started = performance.now();
    await g.api.startMatch({ mapId: id, mode: 'turf', duration: 180, time });
    const load = performance.now() - started;
    g.debug.freeze();
    Object.assign(g.settings, DEFAULT_SETTINGS);
    g.R.applySettings(g.settings);
    g.R.setDynamicScale(1);
    for (const a of g.match.actors) {
      a.bot = null;
      a.character.root.visible = false;
      a.character.setVisible?.(false);
    }
    G.projectiles.clear();
    g.settings.fov = 75;
    const views = [];
    for (const [x, y, z] of G.level.layout.spawnPads) {
      for (const dz of [3 * Math.sign(z), 0])
        views.push([
          [x, y + 1.7, z + dz],
          [0, 1, 0],
        ]);
    }
    for (const [x, z] of [
      [15, 0],
      [-15, 0],
      [0, 15],
      [0, -15],
    ])
      views.push([
        [x, 1.7, z],
        [0, 1.2, 0],
      ]);
    const samples = [],
      gl = G.renderer.getContext();
    for (const [f, l] of views) {
      const from = new THREE.Vector3(...f),
        look = new THREE.Vector3(...l);
      g.rig.cinematic(from, from, look, look, 99, () => {});
      for (let i = 0; i < 40; i++) g.debug.step(1000 / 60);
      const { calls, triangles } = G.renderer.info.render,
        cpu = g.perf.render;
      gl.finish();
      const t = performance.now();
      for (let i = 0; i < 30; i++) g.R.render();
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      for (;;) {
        const st = gl.clientWaitSync(fence, 0, 0);
        if (st === gl.ALREADY_SIGNALED || st === gl.CONDITION_SATISFIED) break;
        if (st === gl.WAIT_FAILED || performance.now() - t > 20000) throw new Error('GPU fence failed');
        await new Promise((r) => setTimeout(r, 0));
      }
      const done = (performance.now() - t) / 30;
      gl.deleteSync(fence);
      samples.push({ calls, triangles, cpu, done });
    }
    const stats = Object.fromEntries(['calls', 'triangles', 'cpu', 'done'].map((key) => [key, avg(samples.map((s) => s[key]))]));
    out.push({
      name: 'perf ' + id + ' ' + time,
      ok:
        gl.drawingBufferWidth === 1600 &&
        gl.drawingBufferHeight === 900 &&
        g.mapDef.id === id &&
        stats.calls > 0 &&
        stats.triangles > 0,
      info: { ...stats, load: Math.round(load), width: gl.drawingBufferWidth, height: gl.drawingBufferHeight },
    });
    g.debug.unfreeze();
  }
  const ratio = (row, metric) => row.info[metric] / ((out[0].info[metric] + out[4].info[metric]) / 2);
  const ratios = out.slice(1, -1).map((row) => {
    const info = Object.fromEntries(['cpu', 'done', 'calls', 'triangles'].map((key) => [key, ratio(row, key)]));
    return { name: row.name + ' vs Halyard', ok: out.every((x) => x.ok) && Object.values(info).every((x) => x <= 1.2), info };
  });
  return out.concat(ratios);
})();
