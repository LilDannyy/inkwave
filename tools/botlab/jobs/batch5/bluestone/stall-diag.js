// acceptance item 2 (the ~400 ms "unmeasured" frame of eras-jump 'frames', J + 0.9 … 4.9 s, 1 run in 3–5): the frames
// test's main jump replayed exactly (240 frames, 240 inking frames, the jump in 20.2 s, every frame stepped and rendered
// back to back), each frame split (era update / render / the rest), and the GL calls that
// can block timed (a call over 8 ms is named). PAGE_ARGS 'pace=1': the GPU drained (gl.finish, outside the timed frame)
// after every frame, as a vsync-paced game loop never runs more than a frame or two ahead. 'reps=N' jumps on one page.
//   MAP=bluestone PAGE=tools/botlab/jobs/batch5/bluestone/stall-diag.js PAGE_ARGS='pace=0 reps=3' tools/botlab/run.sh --disable-gpu-shader-disk-cache tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [], dbg = g.debug, E = g.match.eras, W = __G.eraWorld, THREE = await import('three');
  const A = String(window.__pageArgs || ''), PACE = /pace=1/.test(A), REPS = +(/reps=(\d+)/.exec(A)?.[1] || 1);
  dbg.freeze();
  for (const a of g.match.actors) { if (a.bot) a.bot.update = () => {}; if (a.intent) { a.intent.move?.set(0, 0, 0); a.intent.fire = false; } }
  const gl = __G.renderer.getContext(), P = __G.paint, m = g.match;
  // (a fence's status only updates between tasks (the WebGL spec), so the backlog is not countable inside this synchronous
  //  loop: the GPU's share is shown instead by pace=1 — the same frames with the GPU drained after each, its time apart)
  let finMs = 0;
  const backlog = () => +finMs.toFixed(1);
  const slow = []; let frameNo = 0;
  for (const k of ['readPixels', 'getParameter', 'getError', 'finish', 'flush', 'clientWaitSync', 'getProgramParameter', 'getShaderParameter', 'texImage2D', 'texSubImage2D', 'bufferData', 'bufferSubData', 'getUniformLocation', 'getExtension', 'generateMipmap', 'copyTexSubImage2D', 'blitFramebuffer', 'invalidateFramebuffer', 'drawElements', 'drawArrays', 'drawElementsInstanced', 'clear', 'uniformMatrix4fv', 'useProgram', 'bindFramebuffer']) {
    const f = gl[k]; if (typeof f !== 'function') continue;
    gl[k] = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { const ms = performance.now() - t0; if (ms > 8) slow.push({ f: frameNo, call: k, ms: +ms.toFixed(1) }); } };
  }
  for (const k of ['drawImage', 'getImageData', 'putImageData', 'save', 'fill', 'stroke', 'fillRect', 'clearRect']) {
    const proto = CanvasRenderingContext2D.prototype, f = proto[k];
    proto[k] = function (...a) { const t0 = performance.now(); try { return f.apply(this, a); } finally { const ms = performance.now() - t0; if (ms > 8) slow.push({ f: frameNo, call: '2d.' + k, ms: +ms.toFixed(1), w: this.canvas?.width }); } };
  }
  const Rr = g.R, rend0 = Rr.render.bind(Rr), upd0 = E.update.bind(E); let fu = 0, fren = 0;
  Rr.render = (...a) => { const r0 = performance.now(); try { return rend0(...a); } finally { fren += performance.now() - r0; } };
  E.update = (dt, t) => { const u0 = performance.now(); try { return upd0(dt, t); } finally { fu += performance.now() - u0; } };
  const frame = () => {
    fu = 0; fren = 0; frameNo++;
    const bl = backlog(), t0 = performance.now(); dbg.step(1000 / 60); const ms = performance.now() - t0;
    if (PACE) { const f0 = performance.now(); gl.finish(); finMs = performance.now() - f0; }
    return [+ms.toFixed(1), bl, +fu.toFixed(1), +fren.toFixed(1), +(ms - fu - fren).toFixed(1)];
  };
  const step = (s) => { for (let i = 0, n = Math.max(1, Math.round(s * 60)); i < n; i++) frame(); };
  const tAt = (t) => step(Math.max(0, t - E.S.clock.t));
  const rows = [];
  for (let rep = 0; rep < REPS; rep++) {
    m.time += 60; m.duration += 60;
    E.debugJump(1, { instant: true });
    const base = []; for (let i = 0; i < 240; i++) base.push(frame());
    const nodes = __G.nav.nodes; for (let i = 0; i < 240; i++) { const n = nodes[(i * 7919) % nodes.length]; P.splat(new THREE.Vector3(n.x, n.y + 0.4, n.z), 1.2, i & 1); base.push(frame()); }
    const J = E.debugJump(2, { inS: 20.2 });
    step(0.4); tAt(J.at - 9.6); tAt(J.at - 0.5);
    const blPre = backlog(), fr = [];
    const s0 = slow.length;
    while (E.S.clock.t < J.doneAt + 1.5) { const r = frame(); fr.push([...r, +(E.S.clock.t - J.at).toFixed(2), frameNo]); }
    const worst = [...fr].sort((a, b) => b[0] - a[0]).slice(0, 4);
    const blMax = Math.max(...fr.map((r) => r[1]));
    rows.push({ rep, pace: PACE, finishMsAtJminus05: blPre, finishMsMax: blMax, finishMsMedian: [...fr.map((r) => r[1])].sort((a, b) => a - b)[fr.length >> 1], medianMs: [...fr.map((r) => r[0])].sort((a, b) => a - b)[fr.length >> 1],
      worst: worst.map((r) => ({ ms: r[0], prevFinishMs: r[1], eraUpd: r[2], render: r[3], rest: r[4], t: r[5], slow: slow.filter((s) => s.f === r[6]) })), over50: fr.filter((r) => r[0] > 50).length, slowInJump: slow.slice(s0).length, baseMax: Math.max(...base.map((r) => r[0])) });
  }
  Rr.render = rend0; E.update = upd0;
  out.push({ name: `stall-diag (pace ${PACE ? 'on: gl.finish after each frame' : 'off: frames back to back, as eras-jump frames'}), ${REPS} main jumps: frames over 50 ms ${rows.reduce((s, r) => s + r.over50, 0)}`, ok: true, info: rows });
  return out;
})()
