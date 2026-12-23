s=open('../M2/tools/botlab/tests/lava-bots.js').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b)
# rise only when rise=1; long trail; near-miss log
rep("b2 = runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), 60, 22);","b2 = opt.rise ? { deaths: [], other: [], alive: 9, esc: [] } : runTrial(uniq.map(([b, p]) => [b, jit(p, 0.3)]), 60, 22);")
rep("if (T.length > 2 * HZ) T.shift();","if (T.length > (+opt.trail || 2) * HZ) T.shift(); { const tt = Lv.clock.t; if (tt > 37.8 && tt < 39.5 && b.grounded && !b.specialActive && !b.superJumpState && Lv._foot(b).kind === 1 && !(b._nm > tt - 3 && b._nm <= tt)) { b._nm = tt; console.log('NEAR', JSON.stringify([r2(tt), b.name, b.weapon?.kind, bb.mode, bb._lavaEsc ? 'E' : '', r2(b.pos.x), r2(b.pos.y), r2(b.pos.z)])); } }")
i=s.index("const off = on('splatted'"); 
rep("const off = on('splatted', (e) => {","const off = on('splatted', (e) => { if (crew.includes(e.victim) && e.cause === 'lava') { const k0 = crew.indexOf(e.victim); console.log('DEATH', JSON.stringify([r2(Lv.clock.t), e.victim.name, e.victim.weapon?.kind, r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)])); for (const q of trail[k0]) console.log('TR', JSON.stringify(q)); }")
open('lb.js','w').write(s)
# the pocket scenario: rollers in enemy ink in the pocket (12.5, 0, -8.5) and its twin, an enemy on dry floor in sight
i=s.index("  // ---------------------------------------------------------------- faces")
pk=r'''
  if (ONLY.includes('pk')) {
    const res = [], K = opt.kit || 'roller', EN = opt.enemy !== '0';
    const enemyInk = (p, team) => { for (const r of [0, 0.9, 1.8, 2.5, 3.2]) for (let i = 0; i < (r ? 12 : 1); i++) { const an = (i / 12) * Math.PI * 2, x = p.x + Math.cos(an) * r, z = p.z + Math.sin(an) * r, gy = lvl.groundHeight(x, z, p.y + 0.4); if (Math.abs(gy - p.y) < 0.4) __G.paint.splat(V(x, gy, z), 0.8, 1 - team); } };
    const pn = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 1 && Math.hypot(n.x - 12.5, n.z + 8.5) < 2.3 && Math.abs(n.y) < 0.2);
    const en = nav.nodes.filter((n) => nav.valid[n.id] && M.kind[n.id] === 0 && n.y > 1 && n.y < 2.6 && Math.hypot(n.x - 12.5, n.z + 8.5) > 4 && Math.hypot(n.x - 12.5, n.z + 8.5) < 10 && __G.physics.los(V(n.x, n.y + 1.1, n.z), V(12.5, 1.1, -8.5)));
    console.log('PK nodes', pn.length, 'enemy spots', en.length);
    const R0 = (a) => a[Math.floor(Math.random() * a.length)];
    for (let tr = 0; tr < TRIALS; tr++) {
      __G.paint.clear();
      const a = R0(pn), b = R0(pn), c = R0(en), d = R0(en), t0k = opt.t0 ? +opt.t0 : (+opt.ta || 25) + Math.random() * ((+opt.tb || 35) - (+opt.ta || 25));
      const uniq = [[T0[tr % T0.length], V(a.x, a.y + 0.02, a.z)], [T1[tr % T1.length], twin(V(b.x, b.y + 0.02, b.z))]];
      if (EN) uniq.push([T1[(tr + 1) % T1.length], V(c.x, c.y + 0.02, c.z)], [T0[(tr + 1) % T0.length], twin(V(d.x, d.y + 0.02, d.z))]);
      uniq.forEach(([q], i) => { const k = i < 2 ? K : 'shooter'; if (q.weapon?.kind !== k) q.setWeapon(k); });
      console.log('TRIAL', tr, r2(t0k));
      res.push(runTrial(uniq.map(([q, p]) => [q, p]), t0k, 41 - t0k, () => { if (opt.ink !== '0') { enemyInk(V(12.5, 0, -8.5), 0); enemyInk(V(-12.5, 0, 8.5), 1); } }));
    }
    report('pk', res, 2);
  }
'''
s=s[:i]+pk+s[i:]
open('lb.js','w').write(s)
