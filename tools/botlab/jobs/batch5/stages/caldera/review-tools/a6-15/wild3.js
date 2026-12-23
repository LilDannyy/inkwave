// reviewer's trial 2, any stage: an enemy bubble let go beside a kid who stands by a wall (and, on Highmark, on Organ L's lookout)
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const { PLAYER, SPECIALS } = await import('./src/config.js'), THREE = await import('three'), V3 = THREE.Vector3;
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const HZ = +(opt.hz || 60), DT = 1 / HZ, N = +(opt.n || 150); let seed = +(opt.seed || 3); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, S = g.match.stage, ph = __G.physics, RAD = PLAYER.radius;
  g.debug.freeze();
  const acts = g.match.actors, me = g.match.local, bots = acts.filter((a) => a.bot && a !== me);
  if (me.bot) me.bot.update = () => { me.intent.move.set(0, 0, 0); me.intent.fire = me.intent.squid = me.intent.sub = me.intent.jump = me.intent.special = false; }; me.invuln = 1e6;
  for (const b of bots) { b.bot.update = () => { b.intent.move.copy(b._mv || new V3()); b.intent.fire = !!b._f; b.intent.sub = b.intent.jump = b.intent.special = false; b.intent.squid = !!b._sq; }; b.invuln = 1e6; }
  const tick = () => { g._skipRender = true; try { g._frame(DT); } finally { g._skipRender = false; } };
  const E = bots.find((b) => b.team !== me.team), V = bots.find((b) => b.team !== E.team);
  for (const b of [me, ...bots]) if (b !== V) { const p = lvl.spawnPads[b.team]; b.pos.set(p.x, p.y + 0.1, p.z); }
  const clear = () => { for (const w of __G.specials.world) if (w.kind === 'bubble') w.dead = true; };
  E.specialId = 'blower'; E.special = E.specialCost(); E._startSpecial(); E._f = true; for (let i = 0; i < 0.4 * HZ; i++) tick();
  const Bub = __G.specials.world.find((w) => w.kind === 'bubble')?.constructor; E._f = false; for (let i = 0; i < 6; i++) tick(); if (E.specialActive) E.specialActive.done = true; for (let i = 0; i < HZ; i++) tick(); clear(); tick();
  R('a real bubble class', !!Bub, { map: g.mapDef.id, hz: HZ }); if (!Bub) return out;
  const mk = (x, y, z, r, an) => { const w = new Bub(__G.specials, E); w.r = r; w.pos.set(x, y, z); w.release(new V3(Math.cos(an), 0, Math.sin(an))); __G.specials.world.push(w); return w; };
  const place = (x, y, z) => { if (!V.alive) V.respawn(); V.specialActive = null; V.superJumpState = null; V.pos.set(x, y + 0.01, z); V.vel.set(0, 0, 0); V.netTp = (V.netTp || 0) + 1; V.grounded = true; V.invuln = 0; V.hp = PLAYER.hp; V.form = 'kid'; V.climbing = false; V._mv = new V3(); V._sq = false; };
  const midIn = () => lvl.pointInside(new V3(V.pos.x, V.pos.y + PLAYER.stepUp + RAD, V.pos.z), 0);
  const resc=()=>Lv?.stats?.rescues||0; const exitOf=(q,r0)=>{ if(q.exit) return; const s1=V.pos.z>0?-1:1, x=s1*V.pos.x+10, z=s1*V.pos.z+12.8; if(resc()>r0){q.exit='rescue';return;} if(Math.hypot(x,z)>6) return; for(const a of [150,210,270,330,30]) if(x*Math.cos(a*Math.PI/180)+z*Math.sin(a*Math.PI/180)>2.02){q.exit='crown';q.exitAt=V.pos.toArray().map(r2);return;} if(z>2.02) q.exit='north'; };
  const exits=(rows)=>{ const e={}; for(const {q} of rows) if(q.exit||q.died){ const k=(q.exit||'none')+(q.died?'+died':''); e[k]=(e[k]||0)+1; } return e; };
  const one = (c, bub = true) => {
    clear(); if (Lv) Lv.debugT(c.t0); g.match.time = Lv ? 180 - c.t0 : 170; tick(); place(c.x, c.y, c.z); for (let i = 0; i < 4; i++) tick();
    const y0 = lvl.groundHeight(c.x, c.z, c.y + 0.5); place(c.x, y0, c.z); let w = null; if (bub) w = mk(c.x + c.dx, y0 + c.h, c.z + c.dz, c.r, c.dir);
    const r0=resc(), pp = new V3(), o = V.pos.clone(), q = { worst: 0, inS: 0, died: null };
    for (let i = 0; i < 9.3 / DT; i++) { pp.copy(V.pos); const away = new V3(V.pos.x - (w ? w.pos.x : c.x), 0, V.pos.z - (w ? w.pos.z : c.z)); if (away.lengthSq() > 1e-4) away.normalize();
      V._sq = c.mode === 'squid'; V._mv = c.home ? (c.mode === 'centre' && Math.hypot(c.home[0] - V.pos.x, c.home[1] - V.pos.z) > 0.4 ? new V3(c.home[0] - V.pos.x, 0, c.home[1] - V.pos.z).normalize() : new V3()) : c.mode === 'resist' && w && !w.dead ? away.multiplyScalar(-1) : c.mode === 'aside' && w && !w.dead && i * DT < 1.2 ? new V3(-away.z, 0, away.x) : new V3();
      tick(); if(V.alive&&c.home) exitOf(q,r0); if (!V.alive) { q.died = { t: r2(i * DT), at: pp.toArray().map(r2), L: Lv ? r2(Lv.y) : null }; break; }
      const m = Math.hypot(V.pos.x - pp.x, V.pos.z - pp.z); if (m > 0.3 && !q.first) { const gy = lvl.groundHeight(pp.x, pp.z, pp.y + 1.2); q.first = { t: r2(i * DT), m: r2(m), feetUnderTop: r2(gy - pp.y), over: !!(w && w.over && w.over.has(V)), grounded: V.grounded, held: V._bub?.held }; } if (m > q.worst) { q.worst = m; q.at = [r2(i * DT), ...pp.toArray().map(r2), ...V.pos.toArray().map(r2)]; } if (midIn()) q.inS += DT; if (w && w.dead && i * DT > 9.1) break; }
    q.crossed = !q.died && !ph.los(new V3(o.x, o.y + 1, o.z), new V3(V.pos.x, V.pos.y + 1, V.pos.z)); q.end = V.pos.toArray().map(r2); q.moved = r2(Math.hypot(V.pos.x - o.x, V.pos.z - o.z)); q.worst = r2(q.worst); q.inS = r2(q.inS); return q; };
  const report = (nm, rows) => { const by = {}; for (const { c, q } of rows) { const b = by[c.mode] || (by[c.mode] = { n: 0, died: 0, over20cm: 0, over30cm: 0, over50cm: 0, insideSolid: 0, longestInSolid: 0, max: 0 }); b.n++; if (q.died) b.died++; if (q.worst > 0.2) b.over20cm++; if (q.worst > 0.3) b.over30cm++; if (q.worst > 0.5) b.over50cm++; if (q.inS > 0) b.insideSolid++; b.longestInSolid = Math.max(b.longestInSolid, q.inS); b.max = Math.max(b.max, q.worst); }
    const top = rows.filter((r) => r.q.died).concat(rows.filter((r) => !r.q.died).sort((a, b) => b.q.worst - a.q.worst)).slice(0, 5).map(({ c, q }) => ({ at: [r2(c.x), r2(c.y), r2(c.z)], mode: c.mode, b: [r2(c.dx), r2(c.h), r2(c.dz), c.r, r2(c.dir)], ...q }));
    R(nm, !rows.some((r) => r.q.died || r.q.worst > 0.3), { ...by, top }); };
  const modes = (opt.modes || 'idle,squid,resist,aside').split(','), want = (k) => !opt.only || opt.only.split(',').includes(k);
  const bubble = (toward, wide) => { const a = toward + Math.PI + (rnd() - 0.5) * wide, d = rnd() * 2.6, r = rnd() < 0.3 ? 1.2 : 2.1; return { dx: Math.cos(a) * d, dz: Math.sin(a) * d, r, h: r * 0.85 + rnd() * 0.4, dir: toward + (rnd() - 0.5) * wide }; };
  if (want('organ') && Lv) for (const [t0, nm] of [[5, 'LOW'], [34, 'the rise'], [48, 'HIGH']]) {
    const rows = [], ctl = []; for (let i = 0; i < N; i++) { const s = rnd() < 0.5 ? 1 : -1, a = rnd() * 6.283, d = Math.sqrt(rnd()) * 1.75; Lv.debugT(t0); tick(); const x = s * (-10 + Math.cos(a) * d), z = s * (-12.8 + Math.sin(a) * d), y = lvl.groundHeight(x, z, 9); if (!ph.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false)) { i--; continue; }
      const c = { x, y, z, t0, mode: modes[i % modes.length], ...bubble(rnd() * 6.283, 1.2) }; rows.push({ c, q: one(c) }); }
    report(`Organ L's lookout, a kid anywhere on it, a bubble from any side, let go at ${nm}`, rows);
  }
  if (want('lookout') && Lv) for (const [t0, nm] of [[5, 'LOW'], [34, 'the rise'], [48, 'HIGH']]) for (const mode of ['idle', 'centre']) {
    const rows = []; let ctl = 0; for (let i = 0; i < N; i++) { const s = rnd() < 0.5 ? 1 : -1, a = rnd() * 6.283, d = Math.sqrt(rnd()) * 1.75; Lv.debugT(t0); tick(); const x = s * (-10 + Math.cos(a) * d), z = s * (-12.8 + Math.sin(a) * d), y = lvl.groundHeight(x, z, 9); if (!ph.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false)) { i--; continue; }
      const c = { x, y, z, t0, mode, home: [s * -10, s * -12.8], ...bubble(rnd() * 6.283, 1.2) }, q = one(c); if (q.died) { const n = one(c, false); if (n.died) ctl++; q.noBubble = n.died || 'lives'; } rows.push({ c, q }); }
    const D = rows.filter((r) => r.q.died); R(`lookout L, ${mode === 'idle' ? 'a kid standing still' : 'a kid walking back to the middle of the top whenever pushed off it'}, ${nm}: nobody in the lava`, !D.length, { exits: exits(rows), n: rows.length, died: D.length, sameWithoutBubble: ctl, over30cm: rows.filter((r) => r.q.worst > 0.3).length, firsts: rows.filter((r) => r.q.first).slice(0, 14).map((r) => [r.q.died ? 'DEAD' : 'lives', r.q.first.t, r.q.first.m, r.q.first.feetUnderTop, r.q.first.over ? 'over' : '-', r.q.first.held]), sites: D.slice(0, 12).map((r) => [r.q.died.t, ...r.q.died.at, r.q.worst]) }); }
  if (want('organctl') && Lv) { const rows = []; for (let i = 0; i < 48; i++) { const a = i * Math.PI / 24, c = { x: -10, y: 2.3, z: -12.8, t0: 5, mode: 'idle' }; clear(); Lv.debugT(5); tick(); const y = lvl.groundHeight(-10.9, -12.8, 9); place(-10 + Math.cos(a) * 0.9, y, -12.8 + Math.sin(a) * 0.9); const o = V.pos.clone(); let died = false; for (let k = 0; k < 2.5 / DT; k++) { V._mv = new V3(Math.cos(a), 0, Math.sin(a)); tick(); if (!V.alive) { died = true; break; } } const off = Math.hypot(V.pos.x + 10, V.pos.z + 12.8) > 2.6 || V.pos.y < y - 0.5; rows.push([Math.round(a * 57.3), died ? 'dead' : off ? 'off' : 'on']); }
    R('control: a kid runs at the crown for 2.5 s, 48 headings: which leave the top', true, rows.filter((q) => q[1] !== 'on')); }
  if (want('wild') && Lv) for (const [t0, nm] of [[5, 'LOW'], [34, 'the rise'], [48, 'HIGH'], [69, 'the fall']]) {
    const F=(sd)=>{let q=sd;return()=>{q=(q*1664525+1013904223)>>>0;return q/4294967296;};}, res={}; V.setSub('dash');
    const cases=[]; for (let i=0;i<N;i++){ const s=rnd()<0.5?1:-1,a=rnd()*6.283,d=Math.sqrt(rnd())*1.75; cases.push({s,x:s*(-10+Math.cos(a)*d),z:s*(-12.8+Math.sin(a)*d),t0,b:[bubble(rnd()*6.283,1.2),bubble(rnd()*6.283,1.2)],nb:1+(rnd()<0.5?1:0),sd:Math.floor(rnd()*1e9)}); }
    for (const bub of [true,false]) { const r={n:0,died:0,dN:0,crown:0,north:0,rescue:0,inS:0,over:0,max:0,sites:[]};
      for (const c of cases) { clear(); Lv.debugT(t0); g.match.time=180-t0; tick(); const y=lvl.groundHeight(c.x,c.z,9); if(!ph.bodyFits(new V3(c.x,y+0.03,c.z),RAD,PLAYER.stepUp,PLAYER.height,false)) continue; r.n++; place(c.x,y,c.z); V.ink=100; tick(); 
        if(bub) for(let k=0;k<c.nb;k++){const b=c.b[k]; mk(c.x+b.dx,y+b.h,c.z+b.dz,b.r,b.dir);} const R2=F(c.sd), q={}, r0=resc(); let mv=new V3(), sq=false, jp=false, ds=false, ins=0, own=0; const pp=new V3(); const it=V.intent; const up=V.bot.update;
        V.bot.update=()=>{ it.move.copy(mv); it.squid=sq; it.jump=jp; it.sub=ds; it.fire=it.special=false; };
        for(let i=0;i<9.3/DT;i++){ if(i%Math.round(0.3*HZ)===0){ const a=R2()*6.283, home=R2()<0.35; mv=home?new V3(c.s*-10-V.pos.x,0,c.s*-12.8-V.pos.z).normalize():R2()<0.2?new V3():new V3(Math.cos(a),0,Math.sin(a)); sq=R2()<0.35; jp=R2()<0.2; ds=R2()<0.25; V.ink=100; } pp.copy(V.pos); tick();
          if(!V.alive){r.died++; if(q.exit==='north')r.dN++; if(q.exit==='crown') r.dC=(r.dC||0)+1;  break;} if(!q.exit) q.topAt=lvl.groundHeight(c.s*-10,c.s*-12.8,9); exitOf(q,r0); if(q.exit==='rescue') break; if(!q.exit){ if(midIn()) ins=1; q.hang=(!V.grounded&&!V.climbing&&V.pos.distanceTo(pp)<1e-3)?(q.hang||0)+DT:0; r.hang=Math.max(r.hang||0,r2(q.hang)); const m=Math.hypot(V.pos.x-pp.x,V.pos.z-pp.z); r.max=Math.max(r.max,r2(m)); } else if(q.exit==='north'&&i*DT>0) break; }
        V.bot.update=up; it.jump=it.sub=it.squid=false; if(q.exit) r[q.exit]++; if(q.exit==='crown'){ const h=q.exitAt[1]-q.topAt; const k=h<0.8?'low':h<1.25?'stub':'jump'; r[k]=(r[k]||0)+1; if(k!=='jump') r.sites.push([k,r2(h),...q.exitAt]); } r.inS+=ins; }
      r.sites=r.sites.slice(0,8); res[bub?'bubbles':'none']=r; }
    R(`wild on the lookout, ${nm}`, !res.bubbles.crown && !res.bubbles.died, res);
  }
  if (want('walls')) {
    const spots = []; if (Lv) { Lv.debugT(5); tick(); }
    for (const n of __G.nav.nodes) for (let k = 0; k < 4; k++) { const x = n.x + (rnd() - 0.5) * 1.2, z = n.z + (rnd() - 0.5) * 1.2, y = lvl.groundHeight(x, z, n.y + 0.4); if (Math.abs(y - n.y) > 0.25 || !ph.bodyFits(new V3(x, y + 0.03, z), RAD, PLAYER.stepUp, PLAYER.height, false)) continue; if (lvl.spawnPads.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue; if (Lv && y < 0.95) continue;
      let wa = null; for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; if (!ph.los(new V3(x, y + 1, z), new V3(x + Math.cos(a) * 0.8, y + 1, z + Math.sin(a) * 0.8))) { wa = a; break; } } if (wa === null) continue; spots.push({ x, y, z, wa }); }
    const rows = []; for (let i = 0; i < N * 2; i++) { const s = spots[Math.floor(rnd() * spots.length)], c = { ...s, t0: 5, mode: modes[i % modes.length], ...bubble(s.wa, 1.4) }; rows.push({ c, q: one(c) }); }
    report(`a kid within 0.8 m of a wall, a bubble let go at them from the open side (${spots.length} spots)`, rows);
    const cr = rows.filter((r) => r.q.crossed); R('…through a wall: start and end cannot see each other at 1 m (a corner counts too)', true, { n: cr.length, top: cr.slice(0, 6).map(({ c, q }) => ({ at: [r2(c.x), r2(c.y), r2(c.z)], mode: c.mode, ...q })) });
  }
  return out;
})()
