(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: JSON.parse(JSON.stringify(i ?? null)) });
  const { PLAYER, SPECIALS } = await import('./src/config.js'), THREE = await import('three'), V3 = THREE.Vector3;
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const { GroundHit } = await import('./src/game/physics.js'), GH = new GroundHit(); const HZ = +(opt.hz || 60), DT = 1 / HZ, N = +(opt.n || 8); let seed = +(opt.seed || 77); const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, ph = __G.physics, RAD = PLAYER.radius, want = (k) => !opt.only || opt.only.split(',').includes(k);
  g.debug.freeze();
  const acts = g.match.actors, me = g.match.local, bots = acts.filter((a) => a.bot && a !== me);
  for (const b of acts) { if (!b.bot) { b.invuln = 1e6; continue; } b.bot.update = () => { const it = b.intent; it.move.copy(b._mv || new V3()); it.fire = !!b._f; it.squid = !!b._sq; it.jump = !!b._j; it.sub = it.special = false; if (b._ay !== undefined) { b.aimYaw = b._ay; b.aimPitch = b._ap || 0; } }; b.invuln = 1e6; }
  const tick = () => { g._skipRender = true; try { g._frame(DT); } finally { g._skipRender = false; } };
  const E = bots.find((b) => b.team !== me.team), V = bots.find((b) => b.team !== E.team);
  for (const b of acts) if (b !== V && b !== E) { const p = lvl.spawnPads[b.team]; b.pos.set(p.x, p.y + 0.1, p.z); }
  const clear = () => { for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; if (E.specialActive) E.specialActive.done = true; };
  E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial(); E._f = true; for (let i = 0; i < 0.4 * HZ; i++) tick();
  const Bub = __G.specials.world.find((w) => w.kind === 'bubble')?.constructor; E._f = false; for (let i = 0; i < 6; i++) tick(); clear(); for (let i = 0; i < HZ; i++) tick(); clear(); tick();
  const mk = (x, y, z, r, an) => { const w = new Bub(__G.specials, E); w.r = r; w.pos.set(x, y, z); w.release(new V3(Math.cos(an), 0, Math.sin(an))); __G.specials.world.push(w); return w; };
  const put = (a, x, y, z) => { if (!a.alive) a.respawn(); a.specialActive = null; a.superJumpState = null; a.pos.set(x, y + 0.01, z); a.vel.set(0, 0, 0); a.netTp = (a.netTp || 0) + 1; a.grounded = true; a.hp = PLAYER.hp; a.ink = 100; a.form = 'kid'; a.climbing = false; a._mv = new V3(); a._sq = a._j = a._f = false; };
  const fits = (x, y, z) => ph.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false);
  const midIn = () => { const sq = V.form === 'squid'; return lvl.pointInside(new V3(V.pos.x, V.pos.y + (sq ? PLAYER.squidBodyLift : PLAYER.stepUp) + RAD, V.pos.z), 0); };
  const F = [150, 210, 270, 330, 30].map((d) => [Math.cos(d * Math.PI / 180), Math.sin(d * Math.PI / 180)]);
  const deckY = (s) => lvl.groundHeight(-s * 10, -s * 12.8, 9);
  const side = (s) => { const x = s * V.pos.x + 10, z = s * V.pos.z + 12.8; if (Math.hypot(x, z) > 6) return 'away'; if (F.some(([a, b], i) => x * a + z * b > (i === 2 && V.pos.y - deckY(s) > 0.6 ? 2.35 : 2.02))) return V.pos.y - deckY(s) > 0.9 ? 'over' : 'crown'; return z > 2.17 ? 'north' : null; };
  // one trial: c {s,x,z,t0,form,how,bs:[...] | blow:{ex,ey,ez,...}}; moves: replay of the recorded moves with no bubble
  const one = (c, rep) => {
    clear(); Lv.debugT(c.t0); g.match.time = 180 - c.t0; for (let i = 0; i < 3; i++) tick();
    const y = lvl.groundHeight(c.x, c.z, 9); put(V, c.x, y, c.z); V.invuln = 0; V._sq = c.form === 'squid'; tick(); tick(); const y0 = V.pos.y;
    const ws = []; let q = { worst: 0, over: 0, under: 0, ins: 0, exit: null, died: null, rec: [] }, bore = 0, blownAt = -1, g0 = true; const res0 = Lv.stats?.rescues || 0;
    if (!rep && c.bs) for (const b of c.bs) ws.push(mk(c.x + b.dx, y0 + b.h, c.z + b.dz, b.r, b.dir));
    if (!rep && c.blow) { const b = c.blow, ey = lvl.groundHeight(b.ex, b.ez, b.ey + 0.6); put(E, b.ex, ey, b.ez); E.invuln = 1e6; E._ay = b.ay; E._ap = b.ap; E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial(); }
    const pp = new V3(), run = c.form === 'squid' ? Math.max(PLAYER.runSpeed, PLAYER.swimSpeed || 0) : PLAYER.runSpeed;
    const T = c.blow ? 11.5 : 9.4;
    for (let i = 0; i < T / DT; i++) { bore = i * DT; if (!rep && c.blow) { E._f = bore > 0.1 && bore < 0.1 + c.blow.hold; for (const w of __G.specials.world) if (w.kind === 'bubble' && !w.dead && w.owner === E && !ws.includes(w)) { ws.push(w); blownAt = bore; } }
      let mx = 0, mz = 0, j = false;
      if (rep) { const m = rep[i] || [0, 0, 0]; mx = m[0]; mz = m[1]; j = !!m[2]; if (q.exit) { mx = mz = 0; j = false; } }
      else if (!q.exit) { const live = ws.filter((w) => !w.dead), hx = -c.s * 10 - V.pos.x, hz = -c.s * 12.8 - V.pos.z, hl = Math.hypot(hx, hz); let tx = 0, tz = 0;
        if (c.how === 'back' || (c.how === 'jump' && c.jd === 0)) { if (hl > 0.4) { tx = hx / hl; tz = hz / hl; } }
        else if ((c.how === 'into' || (c.how === 'jump' && c.jd === 1)) && live.length) { const w = live.sort((a, b) => a.pos.distanceTo(V.pos) - b.pos.distanceTo(V.pos))[0], dx = w.pos.x - V.pos.x, dz = w.pos.z - V.pos.z, l = Math.hypot(dx, dz); if (l > 0.1) { tx = dx / l; tz = dz / l; } }
        mx = tx; mz = tz; j = c.how === 'jump' && bore % 0.8 < 0.06; q.rec.push([mx, mz, j ? 1 : 0]); }
      const dk0 = deckY(c.s); V._mv = new V3(mx, 0, mz); V._j = j; V.ink = 100; pp.copy(V.pos); const f0 = V.form; tick();
      if (!V.alive) { q.died = [r2(bore), ...pp.toArray().map(r2)]; break; }
      if ((Lv.stats?.rescues || 0) > res0) { q.rescue = 1; break; }
      if (V.grounded && !q.exit) { const gg = ph.groundProbe(V.pos.x, V.pos.y, V.pos.z, 0.05, 0.6, PLAYER.footRadius, GH, V.form === 'squid'); const h = gg.hit ? V.pos.y - gg.y : 0; if (h > 0.05) { q.airF = (q.airF || 0) + 1; if (h > (q.air || 0)) { q.air = h; q.airAt = [r2(bore), ...V.pos.toArray().map((v) => +v.toFixed(3)), 'floor', +gg.y.toFixed(3), 'deck', +deckY(c.s).toFixed(3)]; } } if (g0) q.drop = Math.max(q.drop || 0, pp.y - V.pos.y); } g0 = V.grounded;
      (q.tr = q.tr || []).push([r2(bore), ...V.pos.toArray().map((v) => +v.toFixed(3)), 'deck', +deckY(c.s).toFixed(3), 'floor', +lvl.groundHeight(V.pos.x, V.pos.z, V.pos.y + 0.3).toFixed(3), V.grounded ? 'g' : 'a']); const m = Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z), cap = (PLAYER.runSpeed + SPECIALS.blower.drift) * DT + 0.02 + (c.how === 'stand' ? 0 : run * DT);
      if (!q.exit) { if (m > cap) { q.over++; if (!q.keep && !(pp.y - dk0 > 0.6)) q.keep = q.tr.slice(-14); q.overAt = q.overAt || [r2(bore), r2(m), ...pp.toArray().map(r2), V.grounded, r2(V.pos.y), 'stub', r2(pp.y - deckY(c.s))]; } q.worst = Math.max(q.worst, m); if (midIn()) q.ins++; q.under = Math.max(q.under, deckY(c.s) - V.pos.y); q.exit = side(c.s); if (q.exit) q.exitAt = [r2(bore), ...V.pos.toArray().map(r2), r2(deckY(c.s))]; }
      if (ws.length && ws.every((w) => w.dead) && bore > (blownAt < 0 ? 0 : blownAt + 0.5)) break; }
    E._f = false; q.blown = ws.length; clear(); return q; };
  const disc = (s, r, oz = 12.8) => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; return [-s * 10 + Math.cos(a) * d, -s * oz + Math.sin(a) * d]; };
  const tally = (nm, rows) => { const t = { n: rows.length, blown: rows.filter((r) => r.q.blown).length, died: 0, crown: 0, over_crown: 0, north: 0, rescue: 0, solid: 0, overBound: 0, under: 0, worst: 0, inAir: 0, airMax: 0, airSec: 0, drop: 0, airs: [], ctlDied: 0, ctlCrown: 0, ctlOverB: 0, bad: [] };
    for (const { c, q } of rows) { const ctl = (q.died || q.exit === 'crown' || q.exit === 'over' || q.over || q.ins) ? one(c, q.rec) : null; if (q.died) { t.died++; if (ctl?.died) t.ctlDied++; } if (q.exit === 'crown') { t.crown++; if (ctl?.exit === 'crown') t.ctlCrown++; } if (q.exit === 'over') t.over_crown++; if (q.exit === 'north') t.north++; if (q.rescue) t.rescue++; if (q.ins) t.solid++; if (q.over) { t.overBound++; if (ctl?.over) t.ctlOverB++; }
      if (q.air) { t.inAir++; t.airMax = Math.max(t.airMax, r2(q.air)); t.airSec = Math.max(t.airSec, r2(q.airF * DT)); if (t.airs.length < 6) t.airs.push([c.form, c.how, 's' + c.s, r2(c.x), r2(c.z), r2(q.air), r2(q.airF * DT), q.airAt]); } t.drop = Math.max(t.drop, r2(q.drop || 0));
      t.under = Math.max(t.under, r2(q.under)); t.worst = Math.max(t.worst, r2(q.worst));
      if (q.died || q.exit === 'crown' || q.ins || q.over) t.bad.push([c.form, c.how, 's' + c.s, r2(c.x), r2(c.z), 'died', q.died, 'exit', q.exit, q.exitAt, 'ins', q.ins, 'over', q.overAt, 'ctl', ctl && [ctl.died, ctl.exit, ctl.over], 'b', c.bs?.map((b) => [r2(b.dx), r2(b.h), r2(b.dz), b.r, r2(b.dir)])]); }
    const bad = t.bad; t.bad = undefined; for (const r of rows) { if (r.q.keep) R('KEEP ' + JSON.stringify([r.c.form, r.c.how, r.q.keep]), true); r.q.tr = null; } R(nm, !t.died && !t.crown && !t.solid && !t.overBound, t); for (const b of bad.slice(0, 12)) R('   ' + JSON.stringify(b), true); };
  const PH = [[5, 'LOW'], [34, 'rise'], [48, 'HIGH'], [+(opt.fall || 70), 'fall']].filter((p) => !opt.ph || opt.ph.split(',').includes(p[1]));
  { const o = {}; for (const t of [5, 28, 31, 34, 38, 41, 48, 60, 66, 70, 74, 78, 84]) { Lv.debugT(t); g.match.time = 180 - t; tick(); o[t] = r2(deckY(1)); } R('deck by time', true, o); }
  if (want('placed')) for (const [t0, pn] of PH) for (const how of ['stand', 'back', 'into', 'jump']) for (const nb of [1, 2]) {
    const rows = []; let k = 0; while (rows.length < N && k++ < N * 60) { const s = rnd() < 0.5 ? 1 : -1; Lv.debugT(t0); tick(); const [x, z] = disc(s, 1.8), y = lvl.groundHeight(x, z, 9); if (!fits(x, y, z) || (how === 'jump' && y - deckY(s) > 0.5)) continue;
      const a0 = rnd() * 6.283, bs = []; for (let i = 0; i < nb; i++) { const a = a0 + i * Math.PI + (rnd() - 0.5) * 0.8, r = rnd() < 0.5 ? SPECIALS.blower.rMin : SPECIALS.blower.rMax, d = nb === 2 ? 0.6 + rnd() * 2.4 : rnd() * (r + 0.8); bs.push({ dx: Math.cos(a) * d, dz: Math.sin(a) * d, r, h: [0.8 - 0.7, 0.8, 0.8 + 0.75, r * 0.85][Math.floor(rnd() * 4)] + (rnd() - 0.5) * 0.1, dir: a + Math.PI + (rnd() - 0.5) * 1.0 }); }
      const c = { s, x, z, t0, form: rows.length % 3 === 2 ? 'squid' : 'kid', how, jd: rnd() < 0.5 ? 1 : 0, bs }; rows.push({ c, q: one(c) }); }
    tally(`placed ${HZ} Hz ${pn} ${how} ${nb} bubble(s)`, rows); }
  if (want('blown')) { Lv.debugT(5); g.match.time = 175; tick();
    const cand = __G.nav.nodes.filter((n) => { const x = n.x + 10, z = n.z + 12.8, d = Math.hypot(x, z); return d > 2.9 && d < 6.5 && Math.hypot(x, z - 3.66) > 1.8 && n.y < 6 && Math.abs(lvl.groundHeight(n.x, n.z, n.y + 0.4) - n.y) < 0.15; }); const p1 = cand.sort((a, b) => Math.hypot(a.x + 10, a.z + 12.8) - Math.hypot(b.x + 10, b.z + 12.8))[0], p2 = cand.find((n) => p1 && Math.hypot(n.x - p1.x, n.z - p1.z) > 3) || cand[1];
    R('places off L', true, [p1 && [r2(p1.x), r2(p1.y), r2(p1.z)], p2 && [r2(p2.x), r2(p2.y), r2(p2.z)], cand.length]);
    for (const from of ['B', 'L', 'P1', 'P2']) for (const [t0, pn] of PH.map(([t, n]) => [n === 'rise' ? 31 : n === 'fall' ? t - 3 : t, n])) {
      const rows = []; let k = 0; while (rows.length < N * 2 && k++ < N * 200) { const s = rnd() < 0.5 ? 1 : -1; Lv.debugT(t0); tick(); const [x, z] = disc(s, 1.8), y = lvl.groundHeight(x, z, 9); if (!fits(x, y, z)) continue;
        let ex, ez, ey; if (from === 'B') { [ex, ez] = disc(s, 1.12, 9.14); ey = lvl.groundHeight(ex, ez, 9); } else if (from === 'L') { [ex, ez] = disc(s, 1.8); ey = lvl.groundHeight(ex, ez, 9); } else { const p = from === 'P1' ? p1 : p2; if (!p) break; ex = s * (p.x + (rnd() - 0.5) * 0.5); ez = s * (p.z + (rnd() - 0.5) * 0.5); ey = lvl.groundHeight(ex, ez, p.y + 0.5); if (Lv.y > ey - 0.05) { } }
        if (!Number.isFinite(ey) || !fits(ex, ey, ez) || Math.hypot(x - ex, z - ez) < 0.8) continue;
        const how = ['stand', 'back', 'into', 'jump'][rows.length % 4]; if (how === 'jump' && y - deckY(s) > 0.5) continue; const c = { s, x, z, t0, form: rnd() < 0.3 ? 'squid' : 'kid', how, jd: rnd() < 0.5 ? 1 : 0, blow: { ex, ey, ez, ay: Math.atan2(x - ex, z - ez) + (rnd() - 0.5) * 0.4, ap: Math.atan2(y - ey, Math.hypot(x - ex, z - ez)) * 0.8, hold: 0.15 + rnd() * 1.1 } };
        rows.push({ c, q: one(c) }); }
      tally(`blown ${HZ} Hz from ${from} ${pn}`, rows); } }
  return out;
})()
