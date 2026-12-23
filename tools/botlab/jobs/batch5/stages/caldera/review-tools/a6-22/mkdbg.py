import shutil,os,sys
D='/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-22/'
src='/Users/danielosling/Desktop/1/st-b5-caldera-crown/src/game/bubbleHold.js'
def mk(n,ed):
    if not os.path.exists(D+n): shutil.copytree(D+'old',D+n,symlinks=True)
    s=open(src).read()
    for a,b in ed:
        assert s.count(a)==1,a; s=s.replace(a,b)
    open(D+n+'/src/game/bubbleHold.js','w').write(s)
C="const cnt = (k, v = 1) => { const D = globalThis.__asd ??= {}; D[k] = (D[k] || 0) + v; }, mxx = (k, v) => { const D = globalThis.__asd ??= {}; D[k] = Math.max(D[k] || 0, v); }; let nf = 0, ns = 0;\n"
dbg=[
("const RSTEP = 0.02,",C+"const RSTEP = 0.02,"),
("  if (lip && (up || g.center)) { if (up)","  if (lip) cnt(up ? 'lipUp' : g.center ? 'lipCentre' : 'lip'); if (lip && !up && g.center) mxx('centreRise', g.y - m.p.y);\n  if (lip && (up || g.center)) { if (up)"),
(".hit && g.y > m.p.y + EPS) return;",".hit && g.y > m.p.y + EPS) { cnt('guard'); mxx('guardRise', g.y - m.p.y); return; }"),
("if (s <= left && settle(a, m, g, sq, _as.x, y, _as.z, s) || m.none) return;","const my = m.p.y; if (s <= left && settle(a, m, g, sq, _as.x, y, _as.z, s)) { cnt('wall'); m.asum = (m.asum || 0) + s; m.why = ['wall', +s.toFixed(3)]; return; } if (m.none) return;\n  cnt('search'); nf = ns = 0;"),
("  let way = 0;","  nf = n ? 16 : 0; let way = 0;"),
("if ((i === n || fits(a, x, y, z)) && settle(a, m, g, sq, x, y, z, d)) return;","if (i < n) nf++; if ((i === n || fits(a, x, y, z)) && (ns++, settle(a, m, g, sq, x, y, z, d))) { cnt('found'); cnt('foundS' + Math.round(d * 100)); mxx('maxFits', nf); mxx('maxSettle', ns); m.asum = (m.asum || 0) + d; m.why = ['ring', +d.toFixed(2)]; return; }"),
("  m.none = true;","  if (ns) cnt('noneRefused'); { let miss = 0; for (let i = 1; i <= n && !miss; i++) for (let k = 0; k < 16; k++) { const d = i * RSTEP, x = x0 + ux(k) * d, z = z0 + uz(k) * d; if (fits(a, x, y, z) && settle(a, { p: m.p, aside: 0 }, g, sq, x, y, z, d)) { miss = i; m.p.set(x0, my, z0); break; } } if (miss) cnt('missedByBound'); }\n  cnt('none'); mxx('maxFits', nf); mxx('maxSettle', ns); m.why = ['none', +s.toFixed(3), +m.aside.toFixed(3)];\n  m.none = true;"),
]
mk('dbg',dbg)
s=open(D+'dbg/src/game/bubbleHold.js').read()
z="th = Math.atan2(z0 - w.pos.z, x0 - w.pos.x);"
for n,b in (('dbgx','th = 0;'),('dbgw','th = Math.atan2(_as.z - z0, _as.x - x0);')):
    if not os.path.exists(D+n): shutil.copytree(D+'old',D+n,symlinks=True)
    assert s.count(z)==1; open(D+n+'/src/game/bubbleHold.js','w').write(s.replace(z,b))
