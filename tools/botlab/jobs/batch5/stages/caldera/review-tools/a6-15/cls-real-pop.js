// verifier's variation: the enemy REALLY blows the bubble (special started, trigger held and let go), standing on real floor, aimed at the kid
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: JSON.parse(JSON.stringify(i ?? null)) });
  const { PLAYER } = await import('./src/config.js'), THREE = await import('three'), V3 = THREE.Vector3;
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), DT = 1 / HZ, N = +(opt.n || 40); let seed = +(opt.seed || 77); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, ph = __G.physics, RAD = PLAYER.radius;
  g.debug.freeze();
  const acts = g.match.actors, me = g.match.local, bots = acts.filter((a) => a.bot && a !== me);
  for (const b of acts) { if (!b.bot) { b.invuln = 1e6; continue; } b.bot.update = () => { b.intent.move.copy(b._mv || new V3()); b.intent.fire = !!b._f; b.intent.sub = b.intent.jump = b.intent.special = b.intent.squid = false; if (b._ay !== undefined) { b.aimYaw = b._ay; b.aimPitch = b._ap || 0; } }; b.invuln = 1e6; }
  const tick = () => { g._skipRender = true; try { g._frame(DT); } finally { g._skipRender = false; } };
  const E = bots.find((b) => b.team !== me.team), V = bots.find((b) => b.team !== E.team);
  for (const b of acts) if (b !== V && b !== E) { const p = lvl.spawnPads[b.team]; b.pos.set(p.x, p.y + 0.1, p.z); }
  const bubs = () => __G.specials.world.filter((w) => w.kind === 'bubble' && !w.dead && w.owner === E);
  const put = (a, x, y, z) => { if (!a.alive) a.respawn(); a.specialActive = null; a.superJumpState = null; a.pos.set(x, y + 0.01, z); a.vel.set(0, 0, 0); a.netTp = (a.netTp || 0) + 1; a.grounded = true; a.hp = PLAYER.hp; a.form = 'kid'; a.climbing = false; a._mv = new V3(); a._f = false; };
  const fits = (x, y, z) => ph.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false);
  let EZ=[],PZ=0; const _U=__G.specials.update; __G.specials.update=function(dt){ const x=V.pos.x,z=V.pos.z; _U.call(this,dt); EZ.push([V.pos.x-x,V.pos.z-z]); if(EZ.length>HZ) EZ.shift(); }; const PP=[]; const leave=(s1)=>{ const n=PP.length; if(n<2) return null; const k=Math.min(n-1,Math.round(HZ*0.5)); const tot=s1*(PP[n-1][1]-PP[n-1-k][1]); let e=0; for(const q of EZ.slice(-k)) e+=s1*q[1]; return {last05s_north:r2(tot),byBubble:r2(e),ownSteps:r2(tot-e)}; };
  const resc=()=>Lv?.stats?.rescues||0; const exitOf=(q,r0)=>{ PP.push([V.pos.x,V.pos.z]); if(PP.length>200) PP.shift(); if(q.exit) return; const s1=V.pos.z>0?-1:1, x=s1*V.pos.x+10, z=s1*V.pos.z+12.8; if(resc()>r0){q.exit='rescue';return;} if(Math.hypot(x,z)>6) return; for(const a of [150,210,270,330,30]) if(x*Math.cos(a*Math.PI/180)+z*Math.sin(a*Math.PI/180)>2.02){q.exit='crown';q.exitAt=V.pos.toArray().map(r2);return;} if(z>2.02){ q.exit='north'; q.leave=leave(s1); } };
  const exits=(rows)=>{ const e={}; for(const {q} of rows) if(q.exit||q.died){ const k=(q.exit||'none')+(q.died?'+died':''); e[k]=(e[k]||0)+1; } return e; };
  const one = (c, blow) => {
    for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; if (E.specialActive) E.specialActive.done = true;
    Lv.debugT(c.t0); g.match.time = 180 - c.t0; for (let i = 0; i < 3; i++) tick();
    const y = lvl.groundHeight(c.x, c.z, c.y + 0.6), ey = lvl.groundHeight(c.ex, c.ez, c.ey + 0.6); put(V, c.x, y, c.z); V.invuln = 0; put(E, c.ex, ey, c.ez); E.invuln = 1e6;
    E._ay = Math.atan2(c.x - c.ex, c.z - c.ez) + c.off; E._ap = c.pitch;
    if (blow) { E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial(); }
    PP.length=0; EZ.length=0; const r0=resc(), q = { died: null, worst: 0 }, pp = new V3(); let n = 0, blown = false, rel = -1;
    for (let i = 0; i < 11.5 / DT; i++) { const t = i * DT; E._f = blow && t > 0.1 && t < 0.1 + c.hold; if (E._f) E.invuln = 1e6;
      const w = bubs()[0]; if (w && !w.held && rel < 0) rel = t;
      const h = c.home; V._mv = c.mode === 'back' && Math.hypot(h[0] - V.pos.x, h[1] - V.pos.z) > 0.4 ? new V3(h[0] - V.pos.x, 0, h[1] - V.pos.z).normalize() : new V3();
      pp.copy(V.pos); tick(); if(V.alive) exitOf(q,r0); if(q.exit==='north'&&w&&!w.dead&&Math.hypot(V.pos.x-c.home[0],V.pos.z-c.home[1])>2.6) w.dead=true; if (w) blown = true;
      if (!V.alive) { q.died = { t: r2(t), at: pp.toArray().map(r2) }; break; }
      const m = Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z); if (m > q.worst) { q.worst = m; q.at = [r2(t), ...pp.toArray().map(r2), ...V.pos.toArray().map(r2)]; } if (blow && blown && rel >= 0 && !bubs().length && q.exit!=='north') break; }
    E._f = false; q.blown = blown; q.rel = r2(rel); q.worst = r2(q.worst); return q; };
  const L = { r: { pos: [-10, -12.8], r: 2.5 } }, B = { r: { pos: [-10, -9.14], r: 1.5 } };
  R('riders', !!L && !!B, { L: L?.r.pos, B: B?.r.pos, BTop: B?.r.top, Br: B?.r.r });
  const disc = (c, r) => { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * r; return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]; };
  if (!opt.only || opt.only === 'look') for (const from of ['L', 'B']) for (const [t0, nm] of [[5, 'LOW'], [31, 'rise'], [48, 'HIGH']]) for (const mode of ['idle', 'back']) {
    const rows = []; let ctl = 0, tries = 0;
    while (rows.length < N && tries++ < 4000) { Lv.debugT(t0); tick(); const [x, z] = disc(L.r.pos, 1.75), [ex, ez] = disc(from === 'L' ? L.r.pos : B.r.pos, from === 'L' ? 1.75 : B.r.r * 0.75), y = lvl.groundHeight(x, z, 9), ey = lvl.groundHeight(ex, ez, 9), d = Math.hypot(x - ex, z - ez);
      if (d < 0.9 || !fits(x, y, z) || !fits(ex, ey, ez)) continue;
      const c = { x, y, z, ex, ey, ez, t0, mode, home: L.r.pos, off: (rnd() - 0.5) * 0.5, pitch: Math.atan2(y - ey, d) * 0.8, hold: 0.5 + rnd() * 0.7 }, q = one(c, true); if (q.died) ctl += one(c, false).died ? 1 : 0; rows.push({ c, q }); }
    const D = rows.filter((r) => r.q.died); R(`real blower on organ ${from}, kid on L ${mode}, ${nm}`, !D.length, { mode, northDead: D.filter((r)=>r.q.exit==='north').map((r)=>r.q.leave), exits: exits(rows), n: rows.length, blown: rows.filter((r) => r.q.blown).length, died: D.length, diedWithoutBubble: ctl, over30cm: rows.filter((r) => r.q.worst > 0.3).length, max: Math.max(...rows.map((r) => r.q.worst)), deaths: D.slice(0, 8).map((r) => [r.q.died.t, r.q.rel, ...r.q.died.at, r.q.worst, 'E', r2(r.c.ex), r2(r.c.ez)]) }); }
  if (!opt.only || opt.only === 'walls') for (const [nm, x0, y0, z0] of [['casting floor corner (spot of big2)', 5.64, 0, -12.26], ['ladle road bend (spot of big1)', 23.96, 2.4, -5.58]]) for (const t0 of [5]) {
    const rows = []; let tries = 0; while (rows.length < N && tries++ < 4000) { Lv.debugT(t0); tick(); const [x, z] = disc([x0, z0], 0.4), a = rnd() * 6.283, d = 1.5 + rnd() * 2.5, ex = x + Math.cos(a) * d, ez = z + Math.sin(a) * d, y = lvl.groundHeight(x, z, y0 + 0.5), ey = lvl.groundHeight(ex, ez, y0 + 0.5);
      if (Math.abs(y - y0) > 0.3 || Math.abs(ey - y0) > 0.6 || !fits(x, y, z) || !fits(ex, ey, ez) || !ph.los(new V3(x, y + 1, z), new V3(ex, ey + 1, ez))) continue;
      const c = { x, y, z, ex, ey, ez, t0, mode: 'idle', home: [x, z], off: (rnd() - 0.5) * 0.5, pitch: 0, hold: 0.5 + rnd() * 0.7 }; rows.push({ c, q: one(c, true) }); }
    R(`real blower, idle kid at the ${nm}`, !rows.some((r) => r.q.died || r.q.worst > 0.3), { n: rows.length, blown: rows.filter((r) => r.q.blown).length, died: rows.filter((r) => r.q.died).length, over30cm: rows.filter((r) => r.q.worst > 0.3).length, max: Math.max(...rows.map((r) => r.q.worst)), top: rows.sort((a, b) => b.q.worst - a.q.worst).slice(0, 4).map((r) => r.q.at) }); }
  return out;
})()
