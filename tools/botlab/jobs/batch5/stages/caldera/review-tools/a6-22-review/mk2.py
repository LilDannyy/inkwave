s=open('rev-sink.js').read()
def r(a,b):
    global s
    assert s.count(a)==1,a; s=s.replace(a,b)
r("if (away === null) {","if (opt.tgt) { const pr = (f) => { ph.groundProbe(x, y, z, PLAYER.stepUp, 0.02, f, GH, false); return GH.hit && GH.y > y + 0.1; }; const lip = !pr(PLAYER.footRadius) && pr(PLAYER.footRadius + 0.12); let cor = false; if (!lip && !ph.bodyFits(new V3(x, y - 0.3, z), RAD, PLAYER.stepUp, PLAYER.height, false)) { const p = new V3(x, y - 0.3, z); ph.collideBody(p, RAD, PLAYER.stepUp, PLAYER.height, { groundNormal: new V3(), wallNormal: new V3() }, true, false, 3, y); cor = Math.hypot(p.x - x, p.z - z) > 0.1 || !ph.bodyFits(new V3(p.x, y - 0.3, p.z), RAD, PLAYER.stepUp, PLAYER.height, false); } if (!lip && !cor) continue; } if (away === null) {")
r("t = e - 0.4 - rnd() * 5.5;","t = e - (opt.tgt ? 2 : 0.4) - rnd() * (opt.tgt ? 3.2 : 5.5);")
r("M * 400","M * 4000")
open('rev-sink.js.new','w').write(s)
