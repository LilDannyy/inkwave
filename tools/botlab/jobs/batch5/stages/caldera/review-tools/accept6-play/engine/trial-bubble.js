// reviewer's trial: enemy bubbles (real class, real drift 0.5 m/s, real 9 s life) let go over kids near lava on Highmark
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const { PLAYER, SPECIALS } = await import('./src/config.js'), THREE = await import('three'), V3 = THREE.Vector3;
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), DT = 1 / HZ, N = +(opt.n || 24); let seed = +(opt.seed || 1); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, S = g.match.stage, W = Lv.W, RAD = PLAYER.radius;
  dbg.freeze();
  const acts = g.match.actors, me = g.match.local, bots = acts.filter((a) => a.bot && a !== me);
  if (me.bot) me.bot.update = () => { me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.sub = me.intent.jump = me.intent.special = false; }; me.invuln = 1e6;
  for (const b of bots) { b.bot.update = () => { b.intent.move.copy(b._mv || new V3()); b.intent.fire = b.intent.sub = b.intent.jump = b.intent.special = false; b.intent.squid = !!b._sq; }; b.invuln = 1e6; }
  const tick = () => { g._skipRender = true; try { g._frame(DT); } finally { g._skipRender = false; } };
  const E = bots.find((b) => b.team !== me.team) , T1 = E.team, vs = acts.filter((a) => a.team !== T1 && a !== me && a.bot);
  const clear = () => { for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; };
  E.respawn(); tick(); E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial(); E.bot.update = () => { E.intent.move.set(0, 0, 0); E.intent.fire = E._f; }; E._f = true; for (let i = 0; i < 0.4 * HZ; i++) tick();
  const Bub = __G.specials.world.find((w) => w.kind === 'bubble')?.constructor; E._f = false; for (let i = 0; i < 6; i++) tick(); if (E.specialActive) E.specialActive.done = true; for (let i = 0; i < 60; i++) tick(); clear();
  R('a real bubble class', !!Bub, { victims: vs.length, drift: SPECIALS.blower.drift, rMax: SPECIALS.blower.rMax }); if (!Bub) return out;
  // writers: per victim and frame, how far the bubble's update moved it, each collideBody, the soft push (after the frame), all else its own step
  const TR = new Map(); const ph = __G.physics, cb = ph.collideBody.bind(ph); let bubIn = null;
  ph.collideBody = (p, ...q) => { const v = vs.find((o) => o.pos === p); if (!v) return cb(p, ...q); const x = p.x, z = p.z, y = p.y, r = cb(p, ...q), T = TR.get(v) || TR.set(v, []).get(v), d = Math.hypot(p.x - x, p.z - z); if (d > 0.02) T.push(['solver', +(p.x - x).toFixed(2), +(p.z - z).toFixed(2), +(p.y - y).toFixed(2)]); return r; };
  const wrap = (w) => { const u = w.update.bind(w); w.update = (dt) => { const b = vs.map((v) => v.pos.clone()); const r = u(dt); vs.forEach((v, i) => { const d = Math.hypot(v.pos.x - b[i].x, v.pos.z - b[i].z); if (d > 0.005) (TR.get(v) || TR.set(v, []).get(v)).push(['bubble', +(v.pos.x - b[i].x).toFixed(2), +(v.pos.z - b[i].z).toFixed(2), +w.life.toFixed(2)]); }); return r; }; return w; };
  const mk = (x, y, z, r, an) => { const w = new Bub(__G.specials, E); w.r = r; w.pos.set(x, y, z); w.release(new V3(Math.cos(an), 0, Math.sin(an))); __G.specials.world.push(wrap(w)); return w; };
  const wetAt = (x, z, y) => W.inRegion(x, z) && lvl.groundHeight(x, z, y + 0.5) < y - 0.5;
  const isRider = (x, z) => !!Lv.riders.find((q) => { const p = q.r.pos || q.r; return Array.isArray(p) && Math.hypot(p[0] - x, p[1] - z) < 2.5; });
  // spots: a fine sample round every nav node, kept when dry at HIGH and lava (or a drop into it) lies within 0.9 m
  const near = (x, z, y) => { let b = null; for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8; for (const d of [0.15, 0.3, 0.5, 0.7, 0.9]) if (wetAt(x + Math.cos(a) * d, z + Math.sin(a) * d, y)) { if (!b || d < b.d) b = { d, a }; break; } } return b; };
  const pool = { causeway: [], coping: [], board: [], rider: [], doomed: [] };
  Lv.debugT(5); tick();
  for (const n of __G.nav.nodes) for (let k = 0; k < 12; k++) { const a = rnd() * 6.283, d = rnd() * 1.2, x = n.x + Math.cos(a) * d, z = n.z + Math.sin(a) * d, y = lvl.groundHeight(x, z, n.y + 0.4); if (Math.abs(y - n.y) > 0.3) continue;
    if (!__G.physics.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false)) continue;
    const e = near(x, z, y); if (!e) continue; const o = { x, y, z, lava: e.a, d: e.d };
    if (y < W.high + 0.15 && W.inRegion(x, z)) pool.doomed.push(o); else if (y > 3) continue; else if (Math.abs(x) < 8 && Math.abs(z) > 7 && Math.abs(z) < 25) pool.causeway.push(o); else pool.coping.push(o); }
  for (const b of lvl.blocks || []) if ((b.def?.tag || b.tag) === 'tide-board') { const bb = b.box || b.aabb; const c = (b.def?.center || b.center || (bb && [(bb.min.x + bb.max.x) / 2, 0, (bb.min.z + bb.max.z) / 2])); if (c) { const cx = c.x ?? c[0], cz = c.z ?? c[2]; pool.board.push({ x: cx, y: lvl.groundHeight(cx, cz, 9), z: cz, lava: 0, d: 0 }); } }
  if (!pool.board.length) for (const s of [1, -1]) { const x = -7.8 * s, z = -23.4 * s; pool.board.push({ x, z, y: lvl.groundHeight(x, z, 9), lava: 0, d: 0 }); }
  for (const Q of Lv.riders) if (!Q.r.sink) { const p = Q.r.pos || [Q.r.x, Q.r.z]; if (p && Number.isFinite(p[0])) for (let k = 0; k < 6; k++) { const a = rnd() * 6.283, d = 0.6 + rnd() * 1.6; pool.rider.push({ x: p[0] + Math.cos(a) * d, z: p[1] + Math.sin(a) * d, y: null, lava: a, d: 0.5, rider: Q.r.id }); } }
  R('spots', pool.causeway.length > 10 && pool.coping.length > 10, Object.fromEntries(Object.entries(pool).map(([k, v]) => [k, v.length])));
  const cap = (PLAYER.runSpeed + SPECIALS.blower.drift) * DT + 0.02;
  const place = (v, q) => { if (v.specialActive) v.specialActive = null; if (!v.alive) v.respawn(); const y = q.y ?? lvl.groundHeight(q.x, q.z, 9); v.superJumpState = null; v.pos.set(q.x, y + 0.01, q.z); v.vel.set(0, 0, 0); v.netTp = (v.netTp || 0) + 1; v.grounded = true; v.invuln = 0; v.hp = PLAYER.hp; v.form = 'kid'; v.climbing = false; v._mv = new V3(); v._sq = false; };
  const run = (cases, t0, bub) => {   // cases: one per victim, far apart
    clear(); Lv.debugT(t0); g.match.time = Math.max(20, 180 - t0); tick(); vs.forEach((v, i) => { if (cases[i]) place(v, cases[i]); else { const p = lvl.spawnPads[v.team]; v.pos.set(p.x, p.y + 0.1, p.z); v.invuln = 1e6; } });
    for (let i = 0; i < 3; i++) tick(); vs.forEach((v, i) => { const c = cases[i]; if (c) { place(v, { ...c, y: lvl.groundHeight(c.x, c.z, 9) > 5 && c.y !== null ? c.y : c.y }); c.o = v.pos.clone(); c.deaths0 = v.deaths ?? 0; } });
    if (bub) for (const c of cases) for (const b of c.bubs) b.w = mk(c.o.x + b.dx, c.o.y + b.h, c.o.z + b.dz, b.r, b.dir);
    const res = cases.map(() => ({ died: null, worst: 0, inside: 0, moved: 0, minY: 99 })), pp = vs.map((v) => v.pos.clone());
    const F = Math.round(9.6 / DT);
    for (let i = 0; i < F; i++) { vs.forEach((v, k) => { const c = cases[k]; if (!c) return; v._sq = c.mode === 'squid'; v._mv = c.mode === 'inland' && res[k].moved < 1.5 ? new V3(-Math.cos(c.lava), 0, -Math.sin(c.lava)) : new V3(); pp[k].copy(v.pos); }); const last = vs.map((v) => TR.get(v) || []); TR.clear(); tick();
      vs.forEach((v, k) => { const c = cases[k], q = res[k]; if (!c || q.died) return; if (!v.alive) { q.died = { t: r2(i * DT), at: pp[k].toArray().map(r2), L: r2(Lv.y) }; return; } const m = Math.hypot(v.pos.x - pp[k].x, v.pos.z - pp[k].z); if (m > q.worst) { q.worst = m; q.wAt = [r2(i * DT), ...pp[k].toArray().map(r2), ...v.pos.toArray().map(r2)]; q.wr = { now: (TR.get(v) || []).slice(0, 6), before: last[k].slice(-3), form: v.form, vel: [r2(v.vel.x), r2(v.vel.z)] }; } q.moved = Math.max(q.moved, Math.hypot(v.pos.x - c.o.x, v.pos.z - c.o.z));
        if (bub) for (const b of c.bubs) { const w = b.w; if (w && !w.dead) { const f = v.pos.y - w.pos.y; const dep = w.r - Math.hypot(Math.max(0, Math.hypot(v.pos.x - w.pos.x, v.pos.z - w.pos.z) - RAD), f > 0 ? f : Math.min(0, f + 0.8)); if (dep > 0.2) { q.inside += DT; break; } } } }); }
    if (bub) vs.forEach((v, k) => { const c = cases[k]; if (c) res[k].left = c.bubs.filter((b) => b.w && !b.w.dead).length; });
    // free again: walk each of 8 ways, a body held for good would not move
    if (bub) { const p1 = vs.map((v) => v.pos.clone()), best = vs.map(() => 0); clear(); tick(); for (let h = 0; h < 8; h++) { vs.forEach((v, k) => { if (!cases[k] || res[k].died) return; v.invuln = 1e6; v._sq = false; v.pos.copy(p1[k]); v.vel.set(0, 0, 0); v._mv = new V3(Math.cos(h * 0.785), 0, Math.sin(h * 0.785)); }); for (let i = 0; i < 0.3 / DT; i++) tick(); vs.forEach((v, k) => { best[k] = Math.max(best[k], Math.hypot(v.pos.x - p1[k].x, v.pos.z - p1[k].z)); }); } vs.forEach((v, k) => { if (cases[k]) res[k].free = r2(best[k]); }); }
    return res;
  };
  if (opt.rep) {
    const C = [
      { nm: 'death1', x: 11.34, y: 2.3, z: 13.06, t0: 34, mode: 'idle', bubs: [[-1.15, 2.15, -1.42, 2.1, 7.17]] },
      { nm: 'death2', x: -8.45, y: 2.3, z: -13.25, t0: 34, mode: 'idle', bubs: [[-1.83, 2.1, 1.33, 2.1, 11.94]] },
      { nm: 'big1', x: 23.96, y: 2.4, z: -5.58, t0: 34, mode: 'idle', bubs: [[0.26, 1.99, 0.32, 2.1, 4.03]] },
      { nm: 'big2', x: 5.64, y: 0, z: -12.26, t0: 5, mode: 'idle', bubs: [[1.73, 1.93, -1.21, 2.1, 8.81]] },
    ].map((c) => ({ ...c, lava: 0, bubs: c.bubs.map((b) => ({ dx: b[0], h: b[1], dz: b[2], r: b[3], dir: b[4] })) }));
    const near2 = (p) => { const ids = lvl.queryBlocks(p.x - 0.6, p.z - 0.6, p.x + 0.6, p.z + 0.6, []); return ids.map((id) => lvl.blocks[id]).filter((b) => b.solid && b.aabbMax.y > p.y - 0.6 && b.aabbMin.y < p.y + 1.6).map((b) => [b.id, b.tag || b.def?.tag || b.kind || '', b.aabbMin.toArray().map(r2), b.aabbMax.toArray().map(r2)]); };
    const one = (c, trace) => { clear(); for (const b of c.bubs) b.w = null; Lv.debugT(c.t0); g.match.time = 180 - c.t0; tick(); vs.forEach((v, i) => { if (i) { const p = lvl.spawnPads[v.team]; v.pos.set(p.x, p.y + 0.1, p.z); v.invuln = 1e6; } });
      const v = vs[0]; place(v, c); for (let i = 0; i < 3; i++) tick(); place(v, c); const y0 = v.pos.y; if (!c.nobub) for (const b of c.bubs) b.w = mk(c.x + b.dx, y0 + b.h, c.z + b.dz, b.r, b.dir);
      const log = []; let died = null, worst = 0; const pp = v.pos.clone();
      for (let i = 0; i < 9.4 / DT; i++) { TR.clear(); v._mv = new V3(); pp.copy(v.pos); const hh = v.hp; tick(); if (!v.alive) { died = { t: r2(i * DT), at: pp.toArray().map(r2), L: r2(Lv.y), cause: v.lastCause || null, pad: r2(Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z)) }; break; } const m = Math.hypot(v.pos.x - pp.x, v.pos.z - pp.z); worst = Math.max(worst, m);
        if (trace) { const w = c.bubs[0].w; log.push([r2(i * DT), ...v.pos.toArray().map(r2), v.grounded ? 'g' : 'a', r2(m), JSON.stringify(TR.get(v) || []), w ? [r2(w.pos.x), r2(w.pos.y), r2(w.pos.z)] : 0]); if (m > 0.14 && log.nb === undefined) { log.nb = near2(pp); log.at = i; } } }
      return { died, worst: r2(worst), log }; };
    for (const c of C) {
      const a = one(c, true), k = a.died ? a.log.length : a.log.at || 0;
      R(`replay ${c.nm}`, !a.died, { died: a.died, worst: a.worst, near: a.log.nb, tail: a.log.slice(Math.max(0, k - 26), k + 6) });
      const nb = one({ ...c, nobub: true, bubs: c.bubs.map((b) => ({ ...b })) }, false); R(`  ${c.nm} without the bubble`, !nb.died, { died: nb.died, worst: nb.worst });
      let n = 0, dd = 0, over = 0, mx = 0; for (let j = 0; j < 40; j++) { const jx = (rnd() - 0.5) * 0.6, jz = (rnd() - 0.5) * 0.6; if (lvl.groundHeight(c.x + jx, c.z + jz, c.y + 0.4) < c.y - 0.05) continue; const q = one({ ...c, x: c.x + jx, z: c.z + jz, bubs: c.bubs.map((b) => ({ ...b, dx: b.dx + (rnd() - 0.5) * 0.4, dz: b.dz + (rnd() - 0.5) * 0.4, dir: b.dir + (rnd() - 0.5) * 0.5 })) }, false); n++; if (q.died) dd++; if (q.worst > 0.3) over++; mx = Math.max(mx, q.worst); }
      R(`  ${c.nm} jittered by 0.3 m / 0.2 m / 0.25 rad`, !dd, { n, died: dd, over30cm: over, max: r2(mx) });
    }
    return out;
  }
  const KINDS = [['causeway', 5, 'LOW'], ['causeway', 34, 'rise'], ['causeway', 48, 'HIGH'], ['coping', 5, 'LOW'], ['coping', 34, 'rise'], ['board', 34, 'rise'], ['rider', 34, 'rise'], ['rider', 69, 'fall'], ['doomed', 5, 'LOW']].filter((k) => !opt.only || opt.only.split(',').includes(k[0]));
  for (const [kind, t0, nm] of KINDS) {
    const P = pool[kind], rows = []; let skipped = 0;
    for (let it = 0; it < Math.ceil(N / vs.length); it++) {
      const cs = []; for (let k = 0; k < vs.length; k++) { let q = null; for (let tr = 0; tr < 60; tr++) { const c = P[Math.floor(rnd() * P.length)]; if (cs.every((o) => Math.hypot(o.x - c.x, o.z - c.z) > 13)) { q = c; break; } } if (!q) continue;
        const nb = rnd() < 0.35 ? 2 : 1, bubs = []; for (let j = 0; j < nb; j++) { const small = rnd() < 0.3, a = rnd() < 0.5 ? q.lava + Math.PI + (rnd() - 0.5) : rnd() * 6.283, d = rnd() * 2.6, r = small ? 1.2 : 2.1; bubs.push({ dx: Math.cos(a) * d, dz: Math.sin(a) * d, h: r * 0.85 + rnd() * 0.5, r, dir: rnd() < 0.6 ? a + Math.PI : rnd() * 6.283 }); }
        cs.push({ ...q, mode: (opt.modes || 'idle,squid,inland').split(',')[Math.floor(rnd() * (opt.modes || 'a,b,c').split(',').length)], bubs }); }
      const ctl = run(cs.map((c) => ({ ...c })), t0, false), got = run(cs, t0, true);
      cs.forEach((c, k) => { if (ctl[k].died) { skipped++; return; } rows.push({ at: [r2(c.x), c.y === null ? 'rider' : r2(c.y), r2(c.z)], mode: c.mode, bubs: c.bubs.map((b) => [r2(b.dx), r2(b.h), r2(b.dz), b.r, r2(b.dir)]), cworst: r2(ctl[k].worst), ...got[k], worst: r2(got[k].worst), inside: r2(got[k].inside), moved: r2(got[k].moved) }); });
    }
    const died = rows.filter((q) => q.died), thrown = rows.filter((q) => q.worst > Math.max(cap, q.cworst + SPECIALS.blower.drift * DT + 0.02 + (q.mode === 'inland' ? 0.02 : 0)) + 0.005), stuck = rows.filter((q) => !q.died && q.free < 0.5);
    R(`${kind} at ${nm} ${HZ} Hz: nobody put in the lava`, rows.length && !died.length, { n: rows.length, controlDied: skipped, died });
    R(`${kind} at ${nm} ${HZ} Hz: nobody thrown (cap ${r2(cap)} m a frame, or the control's own longest)`, !thrown.length, { largest: r2(Math.max(0, ...rows.map((q) => q.worst))), over30cm: rows.filter((q) => q.worst > 0.3).length, thrown: thrown.sort((a, b) => b.worst - a.worst).slice(0, 5), n: thrown.length });
    R(`${kind} at ${nm} ${HZ} Hz: free once the bubbles are gone; longest inside`, !stuck.length, { inside: r2(Math.max(0, ...rows.map((q) => q.inside))), over1s: rows.filter((q) => q.inside > 1).length, stuck: stuck.slice(0, 3) });
  }
  return out;
})()
