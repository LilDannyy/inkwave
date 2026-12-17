// [b5-bluestone] acceptance item 6, the real flow: with <MAP> as the menu backdrop at day, START a match at dusk (and then
// back: quit to the menu, start at day) the way the menus do (api.startMatch: the screen fades to black, the look
// switches, the stage warms behind it, the fade lifts, the intro). requestAnimationFrame intervals in real time with the
// fade overlay's opacity at each end: a frame counts as SEEN unless the screen was black (opacity ≥ 0.98) at both ends.
// The bar: no seen frame over 100 ms. Prints MENU-START per start, LIFT (review 1: the frames as the fade lifts only) and RESULT.
//   MAP=bluestone tools/botlab/run.sh [--disable-gpu-shader-disk-cache] tools/botlab/jobs/batch5/bluestone/menu-start.cjs
const { app } = require('electron');
require(process.env.S + '/offscreen-boot.cjs');
const MAP = process.env.MAP || 'bluestone', SECS = +(process.env.SECS || 12);
setTimeout(() => { console.log('WATCHDOG'); app.exit(1); setTimeout(() => process.exit(1), 3000); }, +(process.env.WATCHDOG || 400000));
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
    await wait(4000);
    const rows = [];
    for (const to of ['dusk', 'day']) {
      const r = await js(`(async () => { const g = window.__inkwave, fe = document.getElementById('fade');
        const op = () => +(getComputedStyle(fe).opacity || 0);
        const S = []; let last = performance.now(), lastOp = op(), run = true;
        // (acceptance review 2, minor) DIAG=1: what is behind a slow frame after the lift — the long tasks (PerformanceObserver),
        // every GL call over 8 ms (GLSPY=1: the context's calls wrapped, as stall-diag.js does), the programs and textures
        // the renderer holds at each frame (a program linked or a texture first bound shows as a step)
        const DIAG = ${process.env.DIAG === '1'}, LT = [], GC = [], RI = () => { const i = (window.__G && __G.renderer && __G.renderer.info) || null; return i ? [i.programs ? i.programs.length : 0, i.memory.textures, i.memory.geometries] : [0, 0, 0]; };
        let po = null, glO = null;
        if (DIAG && typeof PerformanceObserver === 'function') { try { po = new PerformanceObserver((l) => { for (const e of l.getEntries()) LT.push([+((e.startTime - T0) / 1000).toFixed(3), +e.duration.toFixed(1)]); }); po.observe({ entryTypes: ['longtask'] }); } catch (e) { po = null; } }
        if (DIAG && ${process.env.GLSPY === '1'} && window.__G && __G.renderer) { const gl = __G.renderer.getContext(); glO = {};
          for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(gl))) { const fn = gl[k]; if (typeof fn !== 'function' || k === 'constructor') continue; glO[k] = fn;
            gl[k] = function (...a) { const c0 = performance.now(); try { return fn.apply(this, a); } finally { const d = performance.now() - c0; if (d > 8) GC.push([+((c0 - T0) / 1000).toFixed(3), k, +d.toFixed(1)]); } }; } }
        const f = (now) => { const o = op(); S.push([+(now - last).toFixed(1), +lastOp.toFixed(2), +o.toFixed(2), +((now - T0) / 1000).toFixed(2), ...(DIAG ? RI() : [])]); last = now; lastOp = o; if (run) requestAnimationFrame(f); };
        const T0 = performance.now(); requestAnimationFrame(f);
        await new Promise((r) => setTimeout(r, 300));
        g.api.startMatch({ mapId: '${MAP}', time: '${to}', mode: 'turf', duration: 180 });
        await new Promise((r) => setTimeout(r, ${SECS * 1000})); run = false;
        if (po) po.disconnect(); if (glO) { const gl = __G.renderer.getContext(); for (const k in glO) gl[k] = glO[k]; }
        const seen = S.filter((x) => !(x[1] >= 0.98 && x[2] >= 0.98)), black = S.filter((x) => x[1] >= 0.98 && x[2] >= 0.98);
        // (review 1) the seen frames by phase: the START click (before the screen is black), the fade lift (the last black
        // frame to 2 s after it), the match after that (the intro, play: the same on every stage on this machine)
        const b0 = black.length ? black[0][3] : 0, b1 = black.length ? black[black.length - 1][3] : 0, top = (a) => [...a].sort((p, q) => q[0] - p[0]).slice(0, 2);
        const click = seen.filter((x) => x[3] <= b0), lift = seen.filter((x) => x[3] > b1 && x[3] <= b1 + 2), after = seen.filter((x) => x[3] > b1 + 2);
        return { to: '${to}', theme: g.theme, state: g.match?.state, frames: S.length, seenOver100: seen.filter((x) => x[0] > 100).length, seenOver50: seen.filter((x) => x[0] > 50).length,
          seenWorst: [...seen].sort((a, b) => b[0] - a[0]).slice(0, 4), blackWorst: [...black].sort((a, b) => b[0] - a[0]).slice(0, 3), blackMs: +black.reduce((s, x) => s + x[0], 0).toFixed(0),
          slowAfter: DIAG ? after.filter((x) => x[0] > 100).map((x) => { const i = S.indexOf(x), p = S[i - 1] || x, t1 = x[3], t0 = t1 - x[0] / 1000 - 0.002;
            return { at: t1, ms: x[0], longTasks: LT.filter((l) => l[0] + l[1] / 1000 >= t0 && l[0] <= t1), glOver8: GC.filter((c) => c[0] >= t0 && c[0] <= t1), programs: [p[4], x[4]], textures: [p[5], x[5]], geometries: [p[6], x[6]] }; }) : undefined,
          longTasksAfter: DIAG ? LT.filter((l) => l[0] > b1 + 2).slice(0, 12) : undefined,
          liftOver100: lift.filter((x) => x[0] > 100).length, liftWorst: top(lift), clickWorst: top(click), afterWorst: top(after), gpuDrainMs: g.gpuDrainMs }; })()`);
      rows.push(r);
      console.log(`MENU-START ${MAP} day menu -> ${to} match: ${JSON.stringify(r)}`);
      await js(`window.__inkwave.quitToMenu ? window.__inkwave.quitToMenu() : 0`);
      await wait(4000);
    }
    const o100 = rows.reduce((s, r) => s + r.seenOver100, 0), worst = Math.max(...rows.map((r) => (r.seenWorst[0] || [0])[0]));
    const l100 = rows.reduce((s, r) => s + r.liftOver100, 0), lw = Math.max(...rows.map((r) => (r.liftWorst[0] || [0])[0]));
    console.log(`LIFT ${l100 === 0 ? 1 : 0}/1 the fade lifts on ${MAP} after a time-of-day change: worst frame from the last black frame to 2 s after it ${lw} ms, over 100 ms ${l100}`);
    console.log(`RESULT ${o100 === 0 ? 1 : 0}/1 starts from the ${MAP} menu at another time of day: worst seen frame ${worst} ms, seen frames over 100 ms ${o100}`);
    if (errs.length) console.log('CONSOLE ERRORS ' + errs.length + ': ' + [...new Set(errs)].slice(0, 3).join(' | '));
    app.quit();
  });
});
