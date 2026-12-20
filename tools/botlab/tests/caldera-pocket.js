// [b5-caldera] Highmark Foundry, fix round A6.1 (LEAD-NOTES "A6.1"): the pocket by the gauge post, both halves. Between the
// caldera wall's segments by the horn's point (blocks 976 / 975 and their twins) and the gauge post's outer corner (1684 /
// 858) the floor ran on into a slot narrower than the body; bots walked in and stood pressed, twice one pressed there was
// moved ~1 m in a frame and went into the lava. layout.js closes it (the post's buttress). This test:
//   1. the geometry: no wedge slot round either pocket — floor a body cannot stand on, open over the feet, where a line
//      through the point meets two faces within 60 deg of parallel (n1 . n2 < -0.5) less than the body's width (2r) apart
//      in all (an inside corner of 90 deg is not a slot; the old pocket's faces stood 33 deg apart)
//   2. bodies driven at the pocket: 4 starts round each pocket (the horn's point by the coping, the horn floor on the lake
//      side of the post, the rim-side strip by the post, the Ladle Road past the post's far end) x 24 headings x kid and
//      squid x LOW, the rise and HIGH, stepped at 60 Hz, 1.5 s each (2304 drives): never pressed unmoved for over 0.5 s
//      into a wedge or into geometry it does not fit (an unmoved spell is "pressed" when the body does not fit where it
//      stands, or two faces within 60 deg of parallel touch it, within 2.5 m of the pocket), never moved more than its speed
//      carries it + 0.25 m in a frame. Unmoved spells against one face or an ordinary inside corner (the stick held into a
//      wall), and spells 2.5 m or more from the pocket (a heading held into another wall), are counted apart, for information. Lava deaths (a heading straight off the coping) are listed, not failed.
//   MAP=caldera MODE=turf PAGE=tools/botlab/tests/caldera-pocket.js WATCHDOG=900000 tools/botlab/run.sh tools/botlab/page.cjs
//   PAGE_ARGS: hz=30 (sample every 2 frames; default 60), n=<headings> (default 24)
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three'); const { PLAYER } = await import('./src/config.js'); const { Hit } = await import('./src/game/physics.js');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), NH = +(opt.n || 24);
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, ph = __G.physics, P = PLAYER;
  const V = new THREE.Vector3(), D = new THREE.Vector3(), H = new Hit(), NR = new THREE.Vector3();
  if (!Lv || !lvl.layout || lvl.layout.id !== 'caldera') { R('caldera with its lava', false, { map: lvl.layout?.id }); return out; }
  // the arm frame of layout.js (s along the Spillway arm, t across): the post at (8.9, 8.2), its outer corner (10.3, 9.5)
  const { A } = await import('./src/world/stages/caldera/geo.js');
  const post = lvl.blocks.filter((b) => b && b.tag === 'gauge-post');
  const pockets = [A(10.45, 9.3), A(10.45, 9.3).map((v) => -v)];   // Bravo's (the half list) and Alpha's (its turn)
  R('the two gauge posts', post.length === 2, post.map((b) => [b.id, r2(b.center.x), r2(b.center.z)]));
  // ---------------------------------------------------------------- 1. the geometry
  const free = (x, y, z, dx, dz) => { let m = 1; NR.set(0, 0, 0); for (const h of [0.3, 0.8, 1.3]) { V.set(x, y + h, z); D.set(dx, 0, dz); const hit = ph.raycast(V, D, 1, H); if (hit && H.hit && H.dist < m) { m = H.dist; NR.copy(H.normal); } } return m; };
  const wedgeAt = (x, y, z, lim) => {   // the narrowest wedge span through (x, z) (two faces within 60 deg of parallel), or null
    let span = null;
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 12, dx = Math.cos(a), dz = Math.sin(a);
      const f1 = free(x, y, z, dx, dz), n1 = NR.clone(), f2 = free(x, y, z, -dx, -dz), n2 = NR.clone();
      if (f1 >= 1 || f2 >= 1 || n1.x * n2.x + n1.z * n2.z > -0.5) continue;
      if (f1 + f2 < lim && (span === null || f1 + f2 < span)) span = f1 + f2;
    }
    return span;
  };
  const slots = [];
  for (const [cx, cz] of pockets) for (let x = cx - 2.5; x <= cx + 2.5; x += 0.125) for (let z = cz - 2.5; z <= cz + 2.5; z += 0.125) {
    for (const ytop of [3.0, 4.2]) {
      const gy = lvl.groundHeight(x, z, ytop);
      if (!(gy > 2.0) || gy > ytop - 0.05) continue;
      if (lvl.pointInside(V.set(x, gy + 0.6, z), 0) || lvl.pointInside(V.set(x, gy + 1.2, z), 0)) continue;
      if (ph.bodyFits(V.set(x, gy + 0.02, z), P.radius, P.stepUp, P.height * 0.9)) continue;
      const s = wedgeAt(x, gy, z, 2 * P.radius);
      if (s !== null) slots.push([r2(x), r2(gy), r2(z), r2(s)]);
    }
  }
  R('1. no wedge slot (floor, open over the feet, two faces within 60 deg of parallel less than 2r apart) within 2.5 m of either pocket', slots.length === 0, { n: slots.length, slots: slots.slice(0, 30) });
  // ---------------------------------------------------------------- 2. bodies driven at the pocket
  dbg.freeze();
  // one 60 Hz frame without a render (debug.step renders its last frame: 200,000 renders would take this machine an hour)
  const frame = (n = 1) => { g._skipRender = true; try { for (let i = 0; i < n; i++) g._frame(1 / 60); } finally { g._skipRender = false; } };
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  for (const b of bots) { b.bot.update = () => {}; b.intent.move.set(0, 0, 0); const pad = lvl.spawnPads[b.team]; b.pos.set(pad.x, pad.y + 0.1, pad.z); b.invuln = 1e6; }
  me.pos.set(0, 30, 0); me.invuln = 1e6;
  const STARTS = [['the point, by the coping', [10.0, 6.3]], ['the horn floor, lake side of the post', [9.0, 6.0]], ['the rim-side strip by the post', [8.2, 10.6]], ['the Ladle Road past the post', [7.0, 10.5]]];
  const starts = [];
  for (const sg of [1, -1]) for (const [nm, st] of STARTS) {
    const [x, z] = A(...st).map((v) => v * sg), gy = lvl.groundHeight(x, z, 3.2);
    starts.push({ half: sg > 0 ? 'Bravo' : 'Alpha', nm, x, z, gy, fits: ph.bodyFits(V.set(x, gy + 0.02, z), P.radius, P.stepUp, P.height * 0.9) });
  }
  R('the 8 starts stand on the floor (2.4-2.6) and the body fits there', starts.every((s) => s.gy > 2.3 && s.gy < 2.7 && s.fits), starts.map((s) => [s.half, s.nm, r2(s.x), r2(s.gy), r2(s.z), s.fits]));
  const A0 = bots[0];
  const pressed = [], against = [], elsewhere = [], throws = [], deaths = [];
  let drives = 0, frames = 0;
  const T0 = [['LOW', 12], ['rise', 34], ['HIGH', 50]];
  for (const S of starts) for (let h = 0; h < NH; h++) for (const form of ['kid', 'squid']) for (const [lvN, t0] of T0) {
    Lv.debugT(t0); dbg.step(1000 / 60);
    if (!A0.alive) A0.respawn();
    A0.weaponRunner?.reset?.(); A0.specialActive = null; A0.invuln = 1e6;
    A0.pos.set(S.x, S.gy + 0.02, S.z); A0.vel.set(0, 0, 0); A0.grounded = false; drives++;
    const yaw = h / NH * Math.PI * 2, mx = Math.sin(yaw), mz = Math.cos(yaw);
    let still = 0, last = A0.pos.clone(), worst = null;
    for (let i = 0; i < 1.5 * HZ; i++) {
      A0.intent.move.set(mx, 0, mz); A0.intent.squid = form === 'squid'; A0.intent.fire = false; A0.intent.jump = false;
      const p = A0.pos.clone(), v0 = Math.hypot(A0.vel.x, A0.vel.z);
      frame(60 / HZ); frames++;
      if (!A0.alive) { deaths.push([S.half, S.nm, r2(mx), r2(mz), form, lvN, [r2(p.x), r2(p.y), r2(p.z)]]); break; }
      const m = Math.hypot(A0.pos.x - p.x, A0.pos.z - p.z), v1 = Math.hypot(A0.vel.x, A0.vel.z);
      if (m > Math.max(v0, v1) / HZ + 0.25 * (60 / HZ)) throws.push({ half: S.half, start: S.nm, move: [r2(mx), r2(mz)], form, lv: lvN, t: r2(Lv.clock.t), from: [r2(p.x), r2(p.y), r2(p.z)], to: [r2(A0.pos.x), r2(A0.pos.y), r2(A0.pos.z)], m: r2(m), v0: r2(v0), v1: r2(v1) });
      if (A0.grounded && Math.hypot(A0.pos.x - last.x, A0.pos.z - last.z) < 0.02 / (HZ / 60)) still += 1 / HZ; else still = 0;
      last.copy(A0.pos);
      if (still > 0.5 && !worst) {
        const fits = ph.bodyFits(V.set(A0.pos.x, A0.pos.y + 0.02, A0.pos.z), P.radius, P.stepUp, P.height * 0.9, form === 'squid');
        const wedge = wedgeAt(A0.pos.x, A0.pos.y, A0.pos.z, 2 * P.radius + 0.06);
        worst = { half: S.half, start: S.nm, move: [r2(mx), r2(mz)], form, lv: lvN, at: [r2(A0.pos.x), r2(A0.pos.y), r2(A0.pos.z)], fits, wedge: wedge === null ? null : r2(wedge) };
      }
    }
    if (worst) {
      worst.pocketM = r2(Math.min(...pockets.map(([px, pz]) => Math.hypot(worst.at[0] - px, worst.at[2] - pz))));
      // the gate is the pocket: a body held 2.5 m or more from it is at another wall (listed below, not the gate's)
      (worst.pocketM >= 2.5 ? elsewhere : worst.fits && worst.wedge === null ? against : pressed).push(worst);
    }
  }
  R('2. never pressed unmoved over 0.5 s into a wedge or into geometry the body does not fit (both pockets; 4 starts x ' + NH + ' headings x kid / squid x LOW / rise / HIGH)', pressed.length === 0, { drives, frames, n: pressed.length, list: pressed.slice(0, 30) });
  R('2. never moved more than its speed carries it + 0.25 m in a frame', throws.length === 0, { n: throws.length, list: throws.slice(0, 30) });
  R('information: unmoved over 0.5 s against one face or an ordinary inside corner (the stick held into a wall)', true, { n: against.length, byStart: against.reduce((o, a) => ((o[a.half + ' ' + a.start] = (o[a.half + ' ' + a.start] || 0) + 1), o), {}), eg: against.slice(0, 6) });
  R('information: unmoved over 0.5 s 2.5 m or more from either pocket (a heading held into another wall; fits: false = overlapping it by over 1 cm)', true, { n: elsewhere.length, list: elsewhere.slice(0, 12) });
  R('information: lava deaths (a heading off the coping into the lava)', true, { n: deaths.length, eg: deaths.slice(0, 8) });
  return out;
})();
