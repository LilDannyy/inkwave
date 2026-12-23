// spot check of H1: bots.js _flight lands with physics.groundProbe's 0.24 m foot; is a landing on a sinking stone's RIM called dry by wet() (pad 0.05), and what becomes of a bot in the air there with its own brain on?
(async () => {
  const g = window.__inkwave, out = [], opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('='))), HZ = +(opt.hz || 60), N = +(opt.n || 300);
  const Lv = g.match.lava, THREE = await import('three'), { inRider } = await import('./src/game/lavaCore.js'), { on } = await import('./src/core/ctx.js'), r2 = (v) => +v.toFixed(2);
  let seed = +(opt.seed || 5); const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const own = new Map(); for (const a of g.match.actors) { if (a.bot) { own.set(a, a.bot.update); a.bot.update = () => {}; } a.invuln = 1e6; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = false; }
  const a = g.match.actors.find((x) => x.bot && !x.isLocal), b = a.bot; a.setWeapon('shooter');
  const st = Lv.riders.filter((R) => R.r.sink), ts = new Map(); for (const R of st) for (let t = 70; t < 92; t += 0.05) if (!Lv._stoneUpAt(R, t)) { ts.set(R, t); break; }
  const W0=Lv.wet.bind(Lv), W1=(x,z,gy,ah=0)=>{ if(ah>0) for(const R of Lv.riders){const r=R.r; if(!r.sink||!R.solid||Math.abs(gy-R.top)>0.2||!inRider(r,x,z,0.24)||inRider(r,x,z,0.05)) continue; return !Lv._stoneUpAt(R,Lv.clock.t+ah);} return W0(x,z,gy,ah); }; const C = { rimLand: 0, rimDry: 0, inLand: 0, inDry: 0 }, P = { rimDry: [0, 0], inWet: [0, 0] }, bad = []; let tries = 0;
  while ((P.rimDry[0] < N || P.inWet[0] < (opt.only?0:N)) && tries++ < 60000) {
    const R = st[(rnd() * st.length) | 0], T = ts.get(R); if (!T) continue; const t0 = T - +(opt.lo||0) - rnd() * (2-+(opt.lo||0)); Lv.debugT(t0); if (!R.solid) continue;
    const an = rnd() * 6.2832, d = rnd() * 5, x = R.r.x + Math.sin(an) * d, z = R.r.z + Math.cos(an) * d, y = R.top + 0.3 + rnd() * 1.4; if (!__G.physics.bodyFits(new THREE.Vector3(x, y, z), 0.38, 0.45, 1.5, false)) continue;
    if (!a.alive) a.respawn(); a.superJumpState = null; a.specialActive = null; a.climbing = false; a.form = 'kid'; a.hp = 100; a.pos.set(x, y, z); const h = rnd() * 6.2832, v = rnd() * 6; a.vel.set(Math.sin(h) * v, rnd() * 6 - 2, Math.cos(h) * v); a.grounded = false; a.netTp = (a.netTp || 0) + 1; b._lavaEsc = false; Lv._wb = b;
    const f = b._flight(a, a.vel.x, a.vel.y, a.vel.z, null, 1.5); if (!(f.gy > -Infinity) || Math.abs(f.gy - R.top) > 0.15 || !inRider(R.r, f.x, f.z, 0.3)) continue;
    const ah = b._landAhead(f.t), rim = !inRider(R.r, f.x, f.z, 0.05), wet = Lv.wet(f.x, f.z, f.gy, ah), truth = Lv._stoneUpAt(R, t0 + ah); if (truth) continue;
    if (rim) { C.rimLand++; if (!wet) C.rimDry++; } else { C.inLand++; if (!wet) C.inDry++; }
    const k = rim && !wet ? 'rimDry' : !rim && wet ? 'inWet' : null; if (!k || P[k][0] >= N || (opt.only && k!==opt.only)) continue; const F = { x: r2(f.x), z: r2(f.z), t: r2(f.t) }, from = [r2(x), r2(y), r2(z)];
    a.invuln = 0; b.path = null; b._lavaT = 0; b._airFix = null; b._lastFoot = null; let died = null, t = 0; const un = on('splatted', (e) => { if (e.victim === a && !died) died = [e.cause, r2(t), r2(a.pos.x), r2(a.pos.y), r2(a.pos.z)]; }); delete b.update; if (opt.fix) Lv.wet = W1;
    while (t < 4 && !died) { g._frame(1 / HZ); t += 1 / HZ; } un(); Lv.wet = W0; b.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; a.invuln = 1e6;
    P[k][0]++; if (died && died[0] === 'lava') { P[k][1]++; if (bad.length < 10) bad.push({ k, R: R.r.id, sinkIn: r2(T - t0), from, F, died }); }
  }
  out.push({ name: 'model landings on a stone that will not be up: what wet() says', ok: !C.rimDry, info: C }, { name: 'flown with the brain on: [n, lava deaths]', ok: true, info: { ...P, tries } }, { name: 'bad', ok: true, info: bad }); return out;
})()
