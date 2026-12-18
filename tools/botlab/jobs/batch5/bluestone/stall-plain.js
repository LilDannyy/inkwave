// acceptance item 2, the control (scratch): the eras-jump 'frames' test's two baselines — 240 plain frames, then 240 frames
// with ink going down every frame — on ANY stage (no era jump at all), repeated in blocks from the page's load on; every
// frame stepped and rendered back to back (dbg.step), timed with performance.now(), its render and slowest GL call split.
// If Halyard (no eras) shows the same 150-700 ms frames as Bluestone's baselines do, the stall is the machine's / the
// engine's, not the jump's. PAGE_ARGS 'blocks=N' (default 4).
//   MAP=halyard PAGE=tools/botlab/jobs/batch5/bluestone/stall-plain.js tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [], R = (name, ok, info) => out.push({ name, ok: !!ok, info }), dbg = g.debug, THREE = await import('three');
  const A = String(window.__pageArgs || ''), BLOCKS = +(/blocks=(\d+)/.exec(A)?.[1] || 4);
  const tLoad = performance.now();
  dbg.freeze();
  for (const a of g.match.actors) { if (a.bot) a.bot.update = () => {}; if (a.intent) { a.intent.move?.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = a.intent.special = false; } }
  const gl = __G.renderer.getContext(), P = __G.paint, nodes = __G.nav.nodes, Rr = g.R, rend0 = Rr.render.bind(Rr);
  let rm = 0, slowC = null;
  Rr.render = (...a) => { const r0 = performance.now(); try { return rend0(...a); } finally { rm += performance.now() - r0; } };
  const glK = ['drawElements', 'drawArrays', 'bufferSubData', 'bufferData', 'texSubImage2D', 'texImage2D', 'uniformMatrix4fv', 'readPixels', 'getParameter', 'clear', 'useProgram', 'bindFramebuffer', 'uniform3fv', 'uniform1f', 'uniform4fv'], glO = {};
  for (const k of glK) { const f = gl[k]; if (typeof f !== 'function') continue; glO[k] = f; gl[k] = function (...a) { const c0 = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - c0; if (d > 5 && (!slowC || d > slowC[1])) slowC = [k, +d.toFixed(1)]; } }; }
  const all = [], long = [];
  for (let b = 0; b < BLOCKS; b++) {
    for (let i = 0; i < 480; i++) {
      if (i >= 240) { const n = nodes[(i * 7919 + b * 131) % nodes.length]; P.splat(new THREE.Vector3(n.x, n.y + 0.4, n.z), 1.2, i & 1); }
      rm = 0; slowC = null;
      const pr0 = __G.renderer.info.programs?.length || 0, t0 = performance.now(); dbg.step(1000 / 60); const ms = performance.now() - t0;
      all.push(ms);
      if (ms > 100) long.push({ block: b, frame: i, ink: i >= 240, ms: +ms.toFixed(1), sinceLoadS: +((t0 - tLoad) / 1000).toFixed(2), render: +rm.toFixed(1), slowGL: slowC ? slowC.join(' ') : '', programs: (__G.renderer.info.programs?.length || 0) - pr0 });
    }
  }
  for (const k in glO) gl[k] = glO[k]; Rr.render = rend0;
  all.sort((a, b) => a - b);
  R(`stall-plain ${g.match.stage?.id || __G.level.layout?.id}: ${all.length} frames in ${BLOCKS} blocks (240 plain + 240 inking each), frames over 100 ms ${long.length}, over 50 ms ${all.filter((x) => x > 50).length}`, true,
    { map: __G.level.layout?.id, p50: +all[all.length >> 1].toFixed(1), p99: +all[Math.floor(all.length * 0.99)].toFixed(1), max: +all[all.length - 1].toFixed(1), over100: long.length, long: long.slice(0, 12) });
  return out;
})()
