import sys
s=open(sys.argv[1]).read()
def r(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
# deeper probe: floors farther than 0.8 below, and no floor at all, count too
r("const h0 = () => { const sq = V.form === 'squid', q = ph.groundProbe(V.pos.x, V.pos.y, V.pos.z, 0.05, 0.8,","const h0 = () => { const sq = V.form === 'squid', q = ph.groundProbe(V.pos.x, V.pos.y, V.pos.z, 0.05, 3,")
r("V.pos.y - 0.8, V.pos.y + 0.05); return q.hit ? V.pos.y - q.y : 0;","V.pos.y - 0.8, V.pos.y + 0.05); return q.hit ? V.pos.y - q.y : 9;")
# new moves
r("else if (c.how === 'walk') {","else if (c.how === 'slide' || c.how === 'away') { const w = ws.filter((w) => !w.dead).sort((a, b) => a.pos.distanceTo(V.pos) - b.pos.distanceTo(V.pos))[0]; if (w) { const l = Math.hypot(w.pos.x - V.pos.x, w.pos.z - V.pos.z) || 1, ux = (w.pos.x - V.pos.x) / l, uz = (w.pos.z - V.pos.z) / l, k = c.wa > 3.14 ? 1 : -1; if (c.how === 'away') { mx = -ux; mz = -uz; } else { mx = -uz * k * 0.8 + ux * 0.6; mz = ux * k * 0.8 + uz * 0.6; } } } else if (c.how === 'mix') { V._sq = Math.floor(t / 0.45 + c.wa) % 2 === 1; } else if (c.how === 'walk') {")
r("t = e - 1 - rnd() * 4;","t = e - 0.4 - rnd() * 5.5;")
r("if (away === null) continue;","if (away === null) { if (rnd() > 0.1) continue; away = rnd() * 6.283; }")
r("if (midIn()) q.ins++;","if (midIn()) q.ins++; { const sq = V.form === 'squid'; if (V.grounded && !ph.bodyFits(new V3(V.pos.x, V.pos.y, V.pos.z), RAD, sq ? PLAYER.squidBodyLift : PLAYER.stepUp, sq ? PLAYER.squidHeight : PLAYER.height, sq, 0.03)) { q.nf = (q.nf || 0) + 1; q.nfm = Math.max(q.nfm || 0, q.nf); } else q.nf = 0; }")
r("q.over, Q.r.id, r2(t), r2(x), r2(z), nbs(c)]);","q.over, Q.r.id, r2(t), r2(x), r2(z), nbs(c)]); EX.push([r2((q.nfm || 0) * DT), q.at || 0, q.off || 0, q.thruAt || 0, q.died || 0, r2(q.drop)]);")
r("}, ROWS = [];","}, ROWS = [], EX = [];")
r("R('ROWS ' + JSON.stringify(ROWS), true);","R('ROWS ' + JSON.stringify(ROWS), true); R('EXTRA ' + JSON.stringify(EX), true);")
open('rev-sink.js','w').write(s)
