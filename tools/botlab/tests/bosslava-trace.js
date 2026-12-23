// [b5-caldera] fix round A6.3: a logging copy of review-tools/bosslava.js (Boss Battle on Highmark, stepped 180 s at 60 Hz).
//   MAP=caldera MODE=boss PAGE=tools/botlab/tests/bosslava-trace.js tools/botlab/run.sh tools/botlab/page.cjs
// Same match, same pass line (no squad death in the lava). On top of it, every frame, for each squad body within 6 m of the
// boss: the boss's position, yaw and move; the body's position at the frame's start, after its own update (physics), after the
// boss's push and at the frame's end; which push branch moved it (plain / slide k / refused / none) and pushOk's answers;
// its velocity, grounded, form, intent and the edge guard's move in and out. Two kinds of event dump the last 90 frames:
//   lava   a squad death in the lava;
//   drop   a body the boss's body moved in the last 0.5 s that leaves the boss's floor (0.5 m under its 1.2 m tier),
//          lava death or not (the same fault, seen more often);
//   inside a squad body whose middle (0.3 m over the feet) is inside a solid (the last 40 frames). [fix round A6.5] Told apart by
//          what the push did in the last 12 frames: `push` when one of its moves left the body reaching into a solid by more
//          than before it (+ 0.02 m; the collision's own capsule, physics.js bodyFits), or put its middle there with a move
//          over 0.02 m: a pinch, it FAILS on every stage (JOB-49: Juno 0 to 0.18 m in for 9 frames, P1 0.08 to 0.12, Kelp 0 to 0.07);
//          `own` when none did: the body's own move (JOB-49: Wasabi, Moxie, Marlo, Tako: 0 in all 12), listed. Every
//          push that leaves a body deeper in a solid by more than 0.02 m also FAILS by itself, event or not (`pressed`).
// And how far the push moves a body in one frame (fix round A6.4: measured over the whole of boss.js _pushActors, so it reads any
// version of it): every frame's move of a squad body against the bound (the distance a body circle touching it moved this
// frame along the body's move, + BOSS_PUSH_EASE x dt; + 0.02 m of slack: a line that FAILS), pairs of frames running that
// send a body opposite ways (both moves over 0.1 m, dot product under -0.5: a line that FAILS), the spot looked at again
// here, by the level itself, for EVERY move ([fix round A6.18, ruling 29] until then only those over 0.12 m; the last answer pushOk gave for that spot, with the velocity after the
// push; the floor under it and along the velocity the body really keeps for the foot's radius + 0.25 s, each spot measured from the
// floor before it; no solid at its middle), and every
// move over 0.5 m by how the body came to be that deep (the frames before it: `why`). How long bodies are inside the boss's
// push circles: a body more than 0.3 m deep for over 0.5 s after a way out opened FAILS (ruling 13). A way out by the test's
// own look, never by what boss.js says: 36 straight ways, floor and no solid, at most 3.9 m (what the easing goes in 0.5 s; a
// body in a corner whose only way is longer, right through the boss, cannot be out sooner, and one held for a while by the
// lava on every side has 0.5 s from when that ends). Every spell over 0.5 s is listed with its place, and how many of them had
// a frame the push did move it out in (`withAFrameNotRefused`: the ruling's letter).
// [fix round A6.18] Ruling 29: a held body's take-back (put back where it stood by itself the frame before) is no push onto a spot:
// listed apart, with how many of them end on a spot the stage refuses. Ruling 7 is about bodies on the floor: spells in the air (a
// super jump that lands in the boss, a hovering special the boss walks under) are listed apart as information. Ruling 30: the push is
// timed over the whole match: 0.15 ms a frame on average, 0.5 ms at the 99th percentile (the asks' log is in it).
// To and fro is counted on the push's moves and on the body's NET move a frame (its own + the collision's + the push): there
// AND back within 0.25 s, the push having a part of over 0.05 m in it. (A kid running at a boss that comes on at it turns round once, 0.1 m a frame each: counted, `turnedOnce`.)
// A stage with no lava and no pushOk (MAP=calamari MODE=boss) runs too: the push lines are what counts there.
(async () => {
  const g = window.__inkwave, m = g.match, dbg = g.debug, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const boss = __G.boss, Lv = m.lava, S = m.stage, L = __G.level;
  R('boss match + lava', m.mode === 'boss' && !!boss, { lava: !!Lv, y: Lv ? +Lv.y.toFixed(2) : null });
  if (!boss) return out;
  const { on } = await import('./src/core/ctx.js');
  const { movePhaseAt } = await import('./src/boss/bossHazards.js');
  dbg.freeze();
  const _pi = new (await import('three')).Vector3();
  const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const squad = m.actors.filter((a) => a.team === 0 || a.bot);
  const ring = new Map(squad.map((a) => [a, []]));
  let fi = 0;   // the frame
  let F = null;   // this frame's records: actor -> rec
  const rec = (a) => F && F.get(a);
  // the writers: the push (and its slide, and pushOk's answers), the edge guard
  const push0 = boss._pushActors.bind(boss);
  const { PLAYER, BOSS_PUSH_EASE } = await import('./src/config.js');
  const { FLOOR_BODY } = await import('./src/boss/bossNav.js');
  const EASE = BOSS_PUSH_EASE || 8;   // (a head before A6.4 has none: measured against today's)
  // the boss's push circles, and the depth in their union (the way to the nearest point of its outline; 0 outside)
  const circ = () => { const s = Math.sin(boss.yaw), c = Math.cos(boss.yaw); return FLOOR_BODY.map((b) => [boss.pos.x + s * b.z, boss.pos.z + c * b.z, b.r + 0.75]); };
  const inC = (C, x, z) => C.map((c) => c[2] - Math.hypot(x - c[0], z - c[1]));
  const depthU = (C, x, z) => {
    const D = inC(C, x, z); if (Math.max(...D) <= 0) return 0;
    let best = Infinity; const free = (qx, qz, i, j) => C.every((c, k) => k === i || k === j || Math.hypot(qx - c[0], qz - c[1]) >= c[2] - 1e-6);
    C.forEach((c, i) => {
      const dx = x - c[0], dz = z - c[1], d = Math.hypot(dx, dz) || 1e-9, qx = c[0] + (dx / d) * c[2], qz = c[1] + (dz / d) * c[2];
      if (free(qx, qz, i, i)) best = Math.min(best, Math.hypot(qx - x, qz - z));
      for (let j = i + 1; j < C.length; j++) { const e = C[j], ex = e[0] - c[0], ez = e[1] - c[1], l = Math.hypot(ex, ez); if (l >= c[2] + e[2]) continue; const t = (l * l + c[2] * c[2] - e[2] * e[2]) / (2 * l), h = Math.sqrt(Math.max(0, c[2] * c[2] - t * t)); for (const sg of [1, -1]) { const ix = c[0] + (ex * t - ez * h * sg) / l, iz = c[1] + (ez * t + ex * h * sg) / l; if (free(ix, iz, i, j)) best = Math.min(best, Math.hypot(ix - x, iz - z)); } }
    });
    return best;
  };
  let inPush = null, asks = null, Cprev = null;
  const M = { frames: 0, moved: 0, refused: 0, ease: EASE, over: { 0.15: 0, 0.25: 0, 0.5: 0, 1: 0 }, by: {}, tooFar: [], fro: [], net: [], turns: 0, pressed: [], bad: [], big: [], seams: 0, seamW: 0 };
  const hist = new Map(squad.map((a) => [a, []]));   // per body: its last push frames (depth before / after, moves, answers)
  const turned = new Map();   // the frame a body's net move last turned round
  const IN = { frames: 0, spells: [], cur: new Map() }, AIR = { frames: 0, spells: [], cur: new Map() };   // (AIR: off the ground)
  const BACK = { n: 0, refused: 0, longest: 0, longestRefused: 0 }, ms = [];
  // [fix round A6.5] how far the collision's capsule reaches into a solid at a spot (0: not at all)
  const PH = __G.physics, pen = (x, y, z, sq) => { const fit = (k) => PH.bodyFits(_pi.set(x, y, z), PLAYER.radius, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, k); if (fit(0.001)) return 0; let lo = 0, hi = PLAYER.radius; for (let i = 0; i < 9; i++) { const k = (lo + hi) / 2; if (fit(k)) hi = k; else lo = k; } return r3(hi); };
  // is there a straight way out of the circles C from the body's spot: floor all the way (where the lava is: dry, no drop over 0.5 m) and no solid
  const wayOpen = (a, C) => {
    const sq = a.form === 'squid', x0 = a.pos.x, z0 = a.pos.z, y0 = a.pos.y, p0 = pen(x0, y0, z0, sq) + 0.015;
    if (!a.grounded || (Lv && L.groundHeight(x0, z0, y0 + 0.05, sq) < y0 - 0.5)) return false;
    for (let k = 0; k < 36; k++) {
      const ux = Math.cos((k * Math.PI) / 18), uz = Math.sin((k * Math.PI) / 18); let f = y0, out = 0;
      for (let d = 0.1; d <= 5.2; d += 0.1) {
        const x = x0 + ux * d, z = z0 + uz * d, gh = L.groundHeight(x, z, f + PLAYER.stepUp + 0.05, sq);
        if (!Number.isFinite(gh) || (Lv && (gh < f - 0.5 || Lv.covers(x, z, gh, 0)))) break;
        if (gh > f - 0.5) f = gh; if (!out && pen(x, f, z, sq) > p0) break;
        if (!out && Math.max(...inC(C, x, z)) <= 0) out = d; if (!out && d > 3.9) break; if (out && d >= out + 0.35) return true;
      }
    }
    return false;
  };
  const solidAt = (x, y, z) => L.pointInside(_pi.set(x, y, z), 0);
  const second = (a, x0, z0, y0, x, z, q) => {   // the second look at the spot a move ends on → what is wrong with it, or null
    if (!Lv) return null;
    const sq = a.form === 'squid', g0 = L.groundHeight(x0, z0, y0 + 0.05, sq), lip = a.grounded && L.groundHeight(x0, z0, y0 + PLAYER.stepUp + 0.05, sq) < y0 - 0.5 && g0 < y0 - 0.5 && g0 > y0 - 1 && !Lv.covers(x0, z0, g0, 0);   // (on a step's lip by the rim of its foot, its middle already over the dry floor below: measured from there, as pushOk does)
    const feet = lip ? g0 : a.grounded ? y0 : Math.min(y0, g0), top = feet + PLAYER.stepUp + 0.05;
    const fl = (px, pz) => { const gh = L.groundHeight(px, pz, top, sq); return gh >= feet - 0.5 && !Lv.covers(px, pz, gh, 0); };
    if (!fl(x, z)) return !fl(x0, z0) && a.grounded ? null : 'no floor';   // (from the very edge, its middle over nothing, back in)
    if (pen(x, y0, z, sq) > pen(x0, y0, z0, sq) + 0.02) return 'solid';   // (at the height it is at: a body in the air over a block is in none)
    // (fix round A6.5: with the velocity the body keeps, not the one asked with; and the four "gaps 0.64-0.68 m wide" of JOB-49
    // were cracks 0.08-0.14 m wide between the Socket Collar and Organ B's wall, 0.6 m over the floor: the width was measured on
    // into the wall. A gap ends where a wall stands: no body falls into what is behind it)
    const V = [a.vel.x, a.vel.z], v = Math.hypot(V[0], V[1]), reach = PLAYER.footRadius + 0.25 * v;
    let f = L.groundHeight(x, z, top, sq);
    const at = (px, pz) => { const gh = L.groundHeight(px, pz, f + PLAYER.stepUp + 0.05, sq); return gh >= f - 0.54 && !Lv.covers(px, pz, gh, 0) ? gh : null; };   // (pushOk's 0.5 m, + 4 cm: it steps 0.15 m, this look 0.05, and on a ramp the top between its steps is up to 3.5 cm higher: seed 71109, a ramp's end 0.505 m over the dry floor)
    const stop = (px, pz) => at(px, pz) !== null || solidAt(px, f + PLAYER.stepUp + 0.05, pz);
    for (let s = 0.05; s <= reach && v > 0.05; s += 0.05) {   // (a body that stands goes nowhere)
      const px = x + (V[0] / v) * s, pz = z + (V[1] / v) * s; if (solidAt(px, f + PLAYER.stepUp + 0.05, pz)) break;
      const g = at(px, pz); if (g !== null) { f = g; continue; }
      // (a gap narrower than pushOk's own 0.15 m step falls between its samples, and no foot, 0.48 m wide, goes into it: counted apart)
      let w = 0; while (w < 0.6 && !stop(px + (V[0] / v) * w, pz + (V[1] / v) * w)) w += 0.02;
      let u = 0; while (u < 0.6 && !stop(px - (V[0] / v) * u, pz - (V[1] / v) * u)) u += 0.02;
      if (w + u - 0.02 <= 0.15) { M.seams++; M.seamW = Math.max(M.seamW, r2(w + u - 0.02)); s += w; continue; }
      return 'no floor ahead at ' + r2(s) + ', ' + r2(w + u - 0.02) + ' m wide';
    }
    return null;
  };
  const pok0 = S ? S.pushOk.bind(S) : null, ruled = !!(S && S.h?.pushOk?.length);
  // (the velocity goes through: without it the module answers by the rule before A6.3, and the run would not be this code's)
  if (S) S.pushOk = function (a, x, z, vx, vz) {
    const v = pok0(a, x, z, vx, vz);
    if (inPush) {
      let Q = asks.get(a); if (!Q) asks.set(a, (Q = [])); Q.push({ x, z, vx, vz, ok: !!v });
      const R0 = vx !== undefined && rec(a); if (R0) (R0.pok ||= []).push([r2(x), r2(z), v ? 1 : 0]);
    }
    return v;
  };
  boss._pushActors = function (dt) {
    const C = circ(), P0 = new Map(), id = boss.move ? boss.move.id + '/' + movePhaseAt(boss.move, boss.bt - boss.move.t0) : boss.anim ? 'anim' : 'walk';
    const dC = C.map((c, i) => { const p = Cprev && Cprev[i]; return p && Math.hypot(c[0] - p[0], c[1] - p[1]) < 0.5 ? [c[0] - p[0], c[1] - p[1]] : [0, 0]; });   // (0.5 m in a frame: put there, not walked)
    Cprev = C; asks = new Map();
    for (const a of squad) { if (a.remote || !a.alive) continue; P0.set(a, [a.pos.x, a.pos.y, a.pos.z]); const r = rec(a); if (r) { r.prePush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; r.preV = [r2(a.vel.x), r2(a.vel.z)]; } }
    inPush = true;
    const T0 = performance.now(), res = push0(dt); ms.push(performance.now() - T0);
    inPush = null;
    for (const [a, [x0, y0, z0]] of P0) {
      const r = rec(a); if (r) r.postPush = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)];
      const H = hist.get(a), x = a.pos.x, z = a.pos.z, mx = x - x0, mz = z - z0, len = Math.hypot(mx, mz), hi = y0 > boss.pos.y + 4.2;
      const D0 = inC(C, x0, z0), u0 = depthU(C, x0, z0), Q = asks.get(a) || [], last = H.at(-1), run = last && last.f === fi - 1;
      const h = { f: fi, u0: r3(u0), u1: r3(depthU(C, x, z)), c: D0.map((d) => (d > 0 ? r2(d) : 0)), m: [r3(mx), r3(mz)], own: run ? [r3(x0 - last.x), r3(y0 - last.y), r3(z0 - last.z)] : null, b: dC.map((d) => r3(Math.hypot(d[0], d[1]))), no: Q.filter((q) => !q.ok).length, yes: Q.filter((q) => q.ok).length, hi: hi ? 1 : 0, x, y: y0, z };
      h.f2 = (a.form === 'squid' ? 's' : 'k') + (a.grounded ? 'g' : 'a'); H.push(h); if (H.length > 90) H.shift();
      if (!hi && u0 > 0.3 && !a.grounded) { AIR.frames++; let c = AIR.cur.get(a); if (!c) AIR.cur.set(a, (c = { who: a.name, t: r2(simT), n: 0, max: 0, move: id, as: a.superJumpState ? 'superjump' : a.specialActive?.id || 'air', at: [r2(x0), r2(y0), r2(z0)] })); c.n++; c.max = Math.max(c.max, r2(u0)); }
      else { const c = AIR.cur.get(a); if (c) { AIR.spells.push(c); AIR.cur.delete(a); } }
      if (hi || u0 <= 0) { const c = IN.cur.get(a); if (c) { IN.spells.push(c); IN.cur.delete(a); } if (len < 1e-4) continue; }
      M.frames++;
      // pressed into a solid by this push?
      const sq0 = a.form === 'squid', pa = pen(x0, y0, z0, sq0), pb = len > 1e-4 ? pen(x, y0, z, sq0) : pa; h.p = [pa, pb];
      if (pb > pa + 0.02 || (len > 0.02 && !sq0 && solidAt(x, y0 + 0.3, z) && !solidAt(x0, y0 + 0.3, z0))) { h.pinch = 1; M.pressed.push({ t: r2(simT), who: a.name, move: id, len: r3(len), from: [r2(x0), r2(y0), r2(z0)], to: [r2(x), r2(z)], g: a.grounded ? 1 : 0, squid: sq0 ? 1 : 0, solid: [pa, pb] }); }
      if (r) r.pen = [pa, pb];
      // the body's net move this frame against the last one's
      if (run) { h.net = [x - last.x, z - last.z]; if (last.net) { const l0 = Math.hypot(...last.net), l1 = Math.hypot(...h.net); const o1 = -(h.m[0] * last.net[0] + h.m[1] * last.net[1]) / (l0 || 1), o0 = -(last.m[0] * h.net[0] + last.m[1] * h.net[1]) / (l1 || 1);   // (what the push of either frame did against the other's way)
        if (l0 > 0.1 && l1 > 0.1 && l0 < 1 && l1 < 1 && Math.max(o0, o1) > 0.05 && (last.net[0] * h.net[0] + last.net[1] * h.net[1]) / (l0 * l1) < -0.5) { const again = fi - (turned.get(a) ?? -99) < 15; turned.set(a, fi); if (again) M.net.push({ t: r2(simT), who: a.name, move: id, before: last.net.map(r3), now: h.net.map(r3), push: h.m, depth: r3(u0), at: [r2(x), r2(y0), r2(z)], tr: H.slice(-10).map((e) => [e.f - fi, 'depth', e.u0, 'own', e.own, 'push', e.m, e.f2, 'solid', e.p, r2(e.x), r2(e.y), r2(e.z)]) }); else M.turns++; } } }
      if (u0 > 0.3 && !(a.superJumpState && !a.grounded)) { IN.frames++;   // (a super jump coming down through the boss's height is on its own path until it lands)
        let c = IN.cur.get(a); if (!c) IN.cur.set(a, (c = { who: a.name, t: r2(simT), n: 0, max: 0, move: id, no: 0, took: 0, open: -1, since: 0, at: [r2(x0), r2(y0), r2(z0)], boss: [r2(boss.pos.x), r2(boss.pos.z), r2(boss.yaw)], ks: '' })); c.n++; c.max = Math.max(c.max, r2(u0)); if (len < 1e-4) c.no++;
        const k = a._bossEase?.k; if (k === undefined ? len >= 1e-4 : k === 1 || k === 2) c.took++;
        if (c.n % 3 === 1 && c.open < 0 && wayOpen(a, C)) c.open = c.n - 1; if (c.open >= 0) c.since++; c.ks += k ?? (len < 1e-4 ? '-' : '+'); (c.tr ||= []).push([r2(u0), h.u1, 'own', h.own, 'push', h.m, (sq0 ? 's' : 'k') + (a.grounded ? 'g' : 'a'), a.specialActive?.id || (a.superJumpState ? 'superjump' : '-'), r2(x), r2(y0), r2(z)]); }
      if (len < 1e-4) { if (u0 > 1e-3) M.refused++; continue; }
      M.moved++; for (const k of [0.15, 0.25, 0.5, 1]) if (len > k) M.over[k]++;
      const B = (M.by[id] ||= { n: 0, max: 0 }); B.n++; if (len > B.max) B.max = r3(len);
      let ap = 0; D0.forEach((d, i) => { if (d > 0) ap = Math.max(ap, (dC[i][0] * mx + dC[i][1] * mz) / len); });
      const bound = ap + EASE * dt, row = () => ({ t: r2(simT), who: a.name, kit: a.weapon?.kind, move: id, len: r3(len), bound: r3(bound), depth: r3(u0), after: h.u1, from: [r2(x0), r2(y0), r2(z0)], to: [r2(x), r2(z)], g: a.grounded ? 1 : 0, squid: a.form === 'squid' ? 1 : 0 });
      if (len > bound + 0.02) M.tooFar.push(row());
      if (run && len > 0.1) { const l1 = Math.hypot(last.m[0], last.m[1]); if (l1 > 0.1 && (last.m[0] * mx + last.m[1] * mz) / (l1 * len) < -0.5) M.fro.push({ ...row(), before: last.m, now: [r3(mx), r3(mz)] }); }
      if (ruled) {
        const back = run && Math.hypot(last.x - x, last.z - z) < 1e-6;   // (put back where it stood the frame before)
        if (back) { BACK.n++; BACK.longest = Math.max(BACK.longest, r3(len)); if (!pok0(a, x, z)) { BACK.refused++; BACK.longestRefused = Math.max(BACK.longestRefused, r3(len)); } }
        const q = back ? { ok: true } : Q.filter((e) => Math.abs(e.x - x) < 1e-6 && Math.abs(e.z - z) < 1e-6 && e.ok).pop();
        if (!q || !q.ok) M.bad.push({ ...row(), why: 'moved onto a spot not answered yes' });
        else if (!back) { M.asked = (M.asked || 0) + 1; const w = second(a, x0, z0, y0, x, z, q); if (w) M.bad.push({ ...row(), why: w }); }
      }
      if (len > 0.5) {
        // how it came to be that deep: the last frame running that it was out of the circles (or within 0.05 m), and since then
        let k = H.length - 1; while (k > 0 && H[k - 1].f === H[k].f - 1 && H[k - 1].u1 > 0.05 && H.length - k < 60) k--;
        const T = H.slice(k), prev = T.slice(0, -1), no = prev.filter((e) => e.no && Math.hypot(...e.m) < 1e-4).length, slid = prev.filter((e) => e.no && Math.hypot(...e.m) >= 1e-4).length, bigs = prev.filter((e) => Math.hypot(...e.m) > 0.5).length, F0 = T[0], before = H[k - 1];
        const own = F0.own ? Math.hypot(F0.own[0], F0.own[2]) : null, bossD = Math.max(...F0.b);
        const why = bigs ? 'thrown again (a throw in the same spell inside the body)' : prev.length === 0 ? (before && before.hi ? 'came down into it from over it' : !F0.own || own > 1.5 ? 'put there (respawn / jump / special)' : bossD > 0.3 ? 'the boss arrived in one frame' : 'one frame deep: circles hand it on') : no || slid ? 'refused / slid for ' + (no + slid) + ' frames, then the way was open' : before && before.hi ? 'came down into it from over it' : 'inside for ' + prev.length + ' frames, none refused';
        M.big.push({ ...row(), why, trail: T.slice(-14).map((e) => [e.f, 'in', e.u0, 'c', e.c, 'm', e.m, 'out', e.u1, 'own', e.own, 'b', Math.max(...e.b), 'no', e.no, 'yes', e.yes, 'y', e.y - boss.pos.y > 0 ? r2(e.y - boss.pos.y) : 0]) });
      }
    }
    asks = null;
    return res;
  };
  for (const a of squad) if (a.bot) {
    const b = a.bot, eg = b._edgeGuard.bind(b);
    b._edgeGuard = function (A, mv) { const i = [r2(mv.x), r2(mv.z)]; eg(A, mv); const R0 = rec(A); if (R0) R0.eg = [i, [r2(mv.x), r2(mv.z)]]; };
  }
  // after the actors' own update: wrap bossMode.update (it runs right after them)
  const bm = m.bossMode, bmu = bm.update.bind(bm);
  bm.update = function (dt) {
    for (const a of squad) { const r = rec(a); if (r) { r.phys = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; } }
    const bx = boss.pos.x, bz = boss.pos.z, by = boss.yaw;
    const res = bmu(dt);
    F.boss = [r3(boss.pos.x), r3(boss.pos.y), r3(boss.pos.z), r3(boss.yaw), r3(boss.pos.x - bx), r3(boss.pos.z - bz), r3(boss.yaw - by), boss.move?.id || '-', boss.movePhase || '-'];
    return res;
  };
  const events = [], deaths = [];
  const off = on('splatted', (e) => { if (squad.includes(e.victim)) deaths.push({ a: e.victim, cause: e.cause, t: r2(simT), at: [r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)] }); });
  const dump = (a) => ring.get(a).slice(-90).map((r) => r);
  let simT = 0;
  const lastPushT = new Map(), floorY = new Map();
  for (let i = 0; i < 180 * 60 && m.state !== 'finish' && !boss.dead; i++) {
    F = new Map(); fi = i;
    for (const a of squad) {
      if (!a.alive || a.remote) continue;
      if (Math.hypot(boss.pos.x - a.pos.x, boss.pos.z - a.pos.z) > 6) continue;
      F.set(a, { t: r3(simT + 1 / 60), p0: [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)] });
    }
    dbg.step(1000 / 60); simT += 1 / 60;
    for (const [a, r] of F) {
      r.p1 = [r3(a.pos.x), r3(a.pos.y), r3(a.pos.z)]; r.v = [r2(a.vel.x), r2(a.vel.y), r2(a.vel.z)]; r.g = a.grounded ? 1 : 0; r.f = a.form === 'squid' ? 's' : 'k';
      r.it = a.intent ? [r2(a.intent.move.x), r2(a.intent.move.z), a.intent.squid ? 1 : 0] : null; r.mode = a.bot ? a.bot.mode : 'me';
      r.boss = F.boss; r.bd = r2(Math.hypot(boss.pos.x - a.pos.x, boss.pos.z - a.pos.z));
      r.alive = a.alive ? 1 : 0;
      const T = ring.get(a); T.push(r); if (T.length > 180) T.shift();
      const moved = r.prePush && r.postPush && Math.hypot(r.postPush[0] - r.prePush[0], r.postPush[2] - r.prePush[2]) > 1e-4;
      if (moved) lastPushT.set(a, simT);
      if (a.grounded) floorY.set(a, a.pos.y);
      // a drop: pushed in the last 0.5 s, now under the boss's lowest floor (1.2 m) by 0.5 m, in the air; or inside a solid
      r.ins = L.pointInside(_pi.set(a.pos.x, a.pos.y + 0.3, a.pos.z), 0) ? 1 : 0;
      if (r.ins && !a._a63in) { a._a63in = 1; const by = hist.get(a).some((h) => h.pinch && h.f > i - 12) ? 'push' : 'own'; events.push({ kind: 'inside', by, who: a.name, kit: a.weapon?.kind, t: r2(simT), at: [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)], pushedAgo: r2(simT - (lastPushT.get(a) ?? -9)), trail: dump(a).slice(-40) }); }
      if (!r.ins) a._a63in = 0;
      if (!a.grounded && simT - (lastPushT.get(a) ?? -9) < 0.5 && floorY.has(a) && floorY.get(a) > 1.1 && a.pos.y < 0.7 && !a._a63drop) {
        a._a63drop = simT;
        events.push({ kind: 'drop', who: a.name, kit: a.weapon?.kind, t: r2(simT), at: [r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)], floor: r2(floorY.get(a)), trail: dump(a) });
      }
    }
    for (const a of squad) if (a._a63drop && a.grounded) a._a63drop = 0;
    // deaths this frame: dump the trail
    while (deaths.length) {
      const d = deaths.shift();
      if (d.cause === 'lava') events.push({ kind: 'lava', who: d.a.name, kit: d.a.weapon?.kind, t: d.t, at: d.at, trail: dump(d.a) });
      else events.push({ kind: 'death', who: d.a.name, cause: d.cause, t: d.t, at: d.at });
    }
  }
  off();
  const lava = events.filter((e) => e.kind === 'lava'), drops = events.filter((e) => e.kind === 'drop'), inside = events.filter((e) => e.kind === 'inside');
  R('no squad death in the lava (Boss Battle holds it LOW)', lava.length === 0, { lavaY: Lv ? r2(Lv.y) : null, simT: r2(simT), deaths: events.filter((e) => e.kind === 'death' || e.kind === 'lava').map((e) => e.cause || 'lava'), lava });
  const cutI = (l) => l.map((e) => ({ ...e, trail: e.trail.slice(-14) }));
  R("no squad body's middle inside a solid by the push within 6 m of the boss", inside.every((e) => e.by !== 'push'), { n: inside.filter((e) => e.by === 'push').length, own: inside.filter((e) => e.by !== 'push').length, inside: inside.filter((e) => e.by === 'push'), ownMoves: cutI(inside.filter((e) => e.by !== 'push')).slice(0, 6) });
  R('no push leaves a body reaching into a solid by more than before it (+ 0.02 m)', M.pressed.length === 0, { n: M.pressed.length, pressed: M.pressed.slice(0, 12) });
  for (const l of [M.big, M.tooFar, M.fro]) l.sort((a, b) => b.len - a.len);
  const cut = (l) => l.slice(0, 12);
  if (ruled) R('the push never moves a body onto a spot refused; every move, however small, stands on floor, floor ahead, no solid (the take-back of a held body apart: ruling 29)', M.bad.length === 0, { moves: M.asked || 0, n: M.bad.length, takeBack: BACK, bad: cut(M.bad), seams: M.seams, widestSeam: M.seamW });
  R('the push in one frame: no body moved farther than the boss itself came on at it + BOSS_PUSH_EASE x dt (+ 0.02 m)', M.tooFar.length === 0 && M.moved > 0, { ease: EASE, frames: M.frames, moved: M.moved, held: M.refused, over: M.over, by: M.by, n: M.tooFar.length, tooFar: cut(M.tooFar) });
  R('no body sent to and fro (two frames running, both over 0.1 m, opposite ways)', M.fro.length === 0, { n: M.fro.length, fro: cut(M.fro) });
  R('no body shaken: its net move to and fro (it turns round between two frames running, both over 0.1 m, twice within 0.25 s)', M.net.length === 0, { n: M.net.length, turnedOnce: M.turns, net: M.net.slice(0, 6) });
  const why = {}; for (const e of M.big) { const k = e.why.replace(/\d+/g, 'N'); why[k] = (why[k] || 0) + 1; }
  R('every one-frame move over 0.5 m by how the body came to be that deep, information', true, { n: M.big.length, why, big: M.big });
  for (const c of IN.cur.values()) IN.spells.push(c); IN.spells.sort((a, b) => b.n - a.n);
  const long = IN.spells.filter((c) => c.n > 30), open = long.filter((c) => c.since > 30);
  R('nobody on the floor stays in the boss (ruling 7; bodies in the air: the information line below): no body more than 0.3 m deep for over 0.5 s after a way out opened', open.length === 0, { over05s: long.length, withAFrameNotRefused: long.filter((c) => c.took).length, open: open.map((c) => ({ ...c, tr: c.tr.filter((_, i) => i < 5 || i % 8 === 0 || i > c.tr.length - 4) })), others: long.filter((c) => c.since <= 30).map((c) => ({ ...c, tr: undefined })) });
  R('inside the boss (over 0.3 m deep in its push circles), information', true, { bodyFrames: IN.frames, spells: IN.spells.length, over02s: IN.spells.filter((c) => c.n > 12).length, over05s: IN.spells.filter((c) => c.n > 30).length, longest: cut(IN.spells).map((c) => ({ ...c, tr: undefined })) });
  for (const c of AIR.cur.values()) AIR.spells.push(c); AIR.spells.sort((a, b) => b.n - a.n);
  R('inside the boss in the air (a super jump landing in it, a hovering special it walks under), information', true, { bodyFrames: AIR.frames, spells: AIR.spells.length, over05s: AIR.spells.filter((c) => c.n > 30).length, longest: AIR.spells.slice(0, 5) });
  ms.sort((a, b) => a - b); const avg = ms.reduce((p, q) => p + q, 0) / (ms.length || 1), p99 = ms[Math.floor(ms.length * 0.99)] || 0;
  R('the push costs at most 0.15 ms a frame on average and 0.5 ms at the 99th percentile over the match (ruling 30)', ms.length > 0 && avg <= 0.15 && p99 <= 0.5, { frames: ms.length, average: r3(avg), p99: r3(p99), max: r3(ms.at(-1) || 0) });
  R('drops (a body the boss moved in the last 0.5 s off its floor), information', true, { n: drops.length, drops });
  return out;
})();
