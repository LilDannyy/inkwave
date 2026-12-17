// [b5-bluestone] acceptance item 6: a time-of-day change in the OPEN MENU with <MAP> as the backdrop. Boots to the menu
// (?map=<MAP>&time=day), waits until the backdrop's warm-up is done (Bluestone: eraWorld._warmed) and SETTLE s more, then
// switches the look the way startMatch / a room does (env.setTheme, the scene's environment, fx.setLighting, the night)
// to dusk, samples requestAnimationFrame intervals in real time for SECS s, back to day, SECS s more. Prints MENU-TOD
// with the worst frames after each switch and how many passed 50 / 100 ms (the bar: none over 100 ms).
//   MAP=bluestone SECS=6 tools/botlab/run.sh [--disable-gpu-shader-disk-cache] tools/botlab/jobs/batch5/bluestone/menu-tod.cjs
const { app } = require('electron');
require(process.env.S + '/offscreen-boot.cjs');
const MAP = process.env.MAP || 'bluestone', SECS = +(process.env.SECS || 6), SETTLE = +(process.env.SETTLE || 5);
setTimeout(() => { console.log('WATCHDOG'); app.exit(1); setTimeout(() => process.exit(1), 3000); }, +(process.env.WATCHDOG || 300000));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let claimed = false;
app.on('browser-window-created', (_, win) => {
  if (claimed) return; claimed = true;
  win.webContents.setBackgroundThrottling(false);
  const errs = [];
  win.webContents.on('console-message', (e) => { const m = String(e.message); if (/error/i.test(String(e.level))) errs.push(m.slice(0, 200)); });
  let started = false;
  win.webContents.on('did-finish-load', async () => {
    if (started) return; started = true;
    const js = (c) => win.webContents.executeJavaScript(c, true);
    await win.loadURL(`app://inkwave/index.html?map=${MAP}&time=day`);
    for (let i = 0; i < 160; i++) { if (await js('!!window.__inkwave?.api && !!window.__inkwave.match')) break; await wait(250); }
    for (let i = 0; i < 80; i++) { if (await js('!window.__G.eraWorld || !!window.__G.eraWorld._warmed')) break; await wait(250); }
    await wait(SETTLE * 1000);
    const rows = [];
    for (const to of ['dusk', 'day', 'dusk']) {
      const r = await js(`(async () => { const g = window.__inkwave, G = window.__G, C = await import('./src/config.js');
        const S = { t: [] }; let last = performance.now(), run = true;
        const f = (now) => { S.t.push(+(now - last).toFixed(1)); last = now; if (run) requestAnimationFrame(f); }; requestAnimationFrame(f);
        await new Promise((r) => setTimeout(r, 300));
        const theme = C.mapTheme(g.mapDef, '${to}'), t0 = performance.now(), n0 = S.t.length;
        g.time = '${to}'; g.theme = theme; G.env.setTheme(theme); if (G.env.envMap) G.scene.environment = G.env.envMap; G.fx.setLighting?.(G.env.getSkyColors?.()); g._applyNight?.();
        const callMs = +(performance.now() - t0).toFixed(1);
        await new Promise((r) => setTimeout(r, ${SECS * 1000})); run = false;
        const after = S.t.slice(n0), ew = G.eraWorld;
        return { to: '${to}', theme, callMs, frames: after.length, over50: after.filter((x) => x > 50).length, over100: after.filter((x) => x > 100).length, worst: [...after].sort((a, b) => b - a).slice(0, 5),
          firstFrames: after.slice(0, 12), before: S.t.slice(1, n0).sort((a, b) => b - a).slice(0, 2), eras: ew ? { cloudTheme: ew._cloudTheme, clouds: ew._cloudCache?.size, envs: ew._envCache?.size, warmMs: ew.stats?.cloudWarmMs, bakes: ew.stats?.cloudBakes, slices: ew.stats?.warmSlices } : null }; })()`);
      rows.push(r);
      console.log(`MENU-TOD ${MAP} -> ${to}: ${JSON.stringify(r)}`);
    }
    const worst = Math.max(...rows.map((r) => r.worst[0] || 0)), o100 = rows.reduce((s, r) => s + r.over100, 0);
    console.log(`RESULT ${o100 === 0 ? 1 : 0}/1 menu time-of-day changes on ${MAP}: worst frame ${worst} ms, frames over 100 ms ${o100}`);
    if (errs.length) console.log('CONSOLE ERRORS ' + errs.length + ': ' + [...new Set(errs)].slice(0, 3).join(' | '));
    app.quit();
  });
});
