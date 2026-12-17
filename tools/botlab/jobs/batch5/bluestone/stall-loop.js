// acceptance phase, item 2 (the unmeasured stall around the settle): a looped real-jump page. N jumps (PAGE_ARGS 'n=10'),
// each with the 20 s pre-bell and the warning (debugJump inS 20.2, as eras-jump 'frames'), cycling 1 → 2 → 3 → 1, ink going
// down every frame as in play. Every frame from J − 0.5 to done + 2 is split by part (the match, paint flush, render,
// minimap, HUD, env, fx, ...), and EVERY WebGL and 2D-canvas call is timed: a call over 8 ms is named with its frame. The
// JS heap before / after each frame shows a collection (a drop). Run it with --js-flags=--trace-gc to see V8's pauses:
//   MAP=bluestone PAGE=tools/botlab/jobs/batch5/bluestone/stall-loop.js PAGE_ARGS='n=10' \
//     tools/botlab/run.sh --disable-gpu-shader-disk-cache --js-flags=--trace-gc tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [], dbg = g.debug, E = g.match.eras, W = __G.eraWorld, THREE = await import('three');
  const BUDGET = 1000 * +(/budget=(\d+)/.exec(String(window.__pageArgs || ''))?.[1] || 600);
  const N = +(/n=(\d+)/.exec(String(window.__pageArgs || ''))?.[1] || 10), INK = !/ink=0/.test(String(window.__pageArgs || ''));
  dbg.freeze();
  for (const a of g.match.actors) { if (a.bot) a.bot.update = () => {}; if (a.intent) { a.intent.move?.set(0, 0, 0); a.intent.fire = false; } }
  const step1 = () => dbg.step(1000 / 60);
  const step = (s) => { for (let i = 0, n = Math.max(1, Math.round(s * 60)); i < n; i++) step1(); };
  // the parts of a frame
  const part = {}, wrapT = (o, k, label) => { if (!o || typeof o[k] !== 'function') return; const f = o[k].bind(o); o[k] = (...a) => { const t0 = performance.now(); try { return f(...a); } finally { part[label] = (part[label] || 0) + performance.now() - t0; } }; };
  const m = g.match;
  wrapT(m, 'update', 'match'); wrapT(m, 'updateController', 'ctrl'); wrapT(__G.paint, 'flush', 'paintFlush'); wrapT(g.R, 'render', 'render');
  wrapT(g.minimap, 'update', 'minimap'); wrapT(g.hud, 'update', 'hud'); wrapT(__G.env, 'update', 'env'); wrapT(__G.fx, 'update', 'fx');
  wrapT(__G.subs, 'update', 'subs'); wrapT(__G.specials, 'update', 'specials'); wrapT(__G.projectiles, 'update', 'proj'); wrapT(g.decor, 'update', 'decor');
  wrapT(g.props, 'update', 'props'); wrapT(__G.cues, 'update', 'cues'); wrapT(g.rig, 'update', 'rig'); wrapT(g.showcase, 'update', 'showcase');
  wrapT(E, 'update', 'eras'); wrapT(W.fx, 'update', 'eraFx'); wrapT(__G.audio, 'setListener', 'listener'); wrapT(g, '_updateAmbience', 'ambience');
  wrapT(g, '_updateLocalLoops', 'loops'); wrapT(g.screenfx, 'update', 'screenfx'); wrapT(__G.net, 'update', 'net'); wrapT(g.swimWake, 'update', 'wake');
  // every GL and 2D call
  const slow = []; let frameNo = 0;
  const wrapAll = (obj, proto, tag) => { for (const k of Object.getOwnPropertyNames(proto)) { let d; try { d = Object.getOwnPropertyDescriptor(proto, k); } catch (e) { continue; } if (!d || typeof d.value !== 'function' || k === 'constructor') continue; const f = d.value; obj[k] = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { const ms = performance.now() - t0; if (ms > 8) slow.push({ f: frameNo, call: tag + '.' + k, ms: +ms.toFixed(1), arg: typeof a[0] === 'number' ? a[0] : a[0]?.constructor?.name }); } }; } };
  const gl = __G.renderer.getContext();
  wrapAll(gl, Object.getPrototypeOf(gl), 'gl');
  wrapAll(CanvasRenderingContext2D.prototype, CanvasRenderingContext2D.prototype, '2d');
  const heap = () => performance.memory?.usedJSHeapSize || 0;
  const nodes = __G.nav.nodes, v = new THREE.Vector3();
  const frames = [], long = [], jumps = [];
  let splatI = 0;
  E.debugJump(1, { instant: true }); step(0.5);
  const tStart = performance.now();
  for (let k = 0; k < N; k++) {
    // (the match's clock drives the stage clock (duration − time): both pushed out together, so the match never ends)
    m.time += 60; m.duration += 60;
    const to = E.era === 3 ? 1 : E.era + 1, J = E.debugJump(to, { inS: 20.2 });
    let worst = 0, nF = 0;
    // (the pre-bell and the warning stepped 15 frames at a time, one render each, to J − 1.5: the window is what is timed)
    for (let q = 0; q < 200 && E.S.clock.t < J.at - 1.5 - 0.25; q++) dbg.step(250);
    if (performance.now() - tStart > BUDGET) break;
    for (let guard = 0; guard < 2400 && E.S.clock.t < J.doneAt + 2; guard++) {
      const inWin = E.S.clock.t >= J.at - 0.5;
      if (INK) { const n = nodes[(splatI++ * 7919) % nodes.length]; v.set(n.x, n.y + 0.4, n.z); __G.paint.splat(v, 1.2, splatI & 1); }
      for (const kk in part) part[kk] = 0;
      frameNo++;
      const h0 = heap(), t0 = performance.now(); step1(); const ms = performance.now() - t0, h1 = heap();
      if (!inWin) { if (ms > 50) long.push({ jump: k, pre: true, t: +(E.S.clock.t - J.at).toFixed(2), ms: +ms.toFixed(1), heapMB: +((h1 - h0) / 1e6).toFixed(1), heap: +(h1 / 1e6).toFixed(0), parts: Object.fromEntries(Object.entries(part).filter(([, x]) => x > 1).map(([a, x]) => [a, +x.toFixed(1)])), slow: slow.filter((s) => s.f === frameNo), wall: +(t0 - tStart).toFixed(0) }); continue; }
      nF++; frames.push(ms); if (ms > worst) worst = ms;
      if (ms > 50) long.push({ jump: k, jx: `${J.from}>${J.to}`, t: +(E.S.clock.t - J.at).toFixed(2), phase: E.phase, ms: +ms.toFixed(1), heapMB: +((h1 - h0) / 1e6).toFixed(1), heap: +(h1 / 1e6).toFixed(0), parts: Object.fromEntries(Object.entries(part).filter(([, x]) => x > 1).map(([a, x]) => [a, +x.toFixed(1)])), slow: slow.filter((s) => s.f === frameNo), wall: +(t0 - tStart).toFixed(0) });
    }
    jumps.push({ k, jx: `${J.from}>${J.to}`, frames: nF, worst: +worst.toFixed(1) });
    await new Promise((r) => setTimeout(r, 50));
  }
  frames.sort((a, b) => a - b);
  const over = long.filter((x) => !x.pre);
  out.push({ name: `stall-loop: ${N} real jumps (pre-bell + warning, ink every frame), ${frames.length} frames J − 0.5 … done + 2: frames over 50 ms ${over.length}`, ok: true,
    info: { jumps, p50: +frames[frames.length >> 1].toFixed(1), p99: +frames[Math.floor(frames.length * 0.99)].toFixed(1), max: +frames[frames.length - 1].toFixed(1), long, slowCalls: slow.length, slowTop: [...slow].sort((a, b) => b.ms - a.ms).slice(0, 12) } });
  return out;
})()
