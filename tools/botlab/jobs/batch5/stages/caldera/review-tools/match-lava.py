#!/usr/bin/env python3
# match-lava.py <match.cjs>: patches a COPY of tools/botlab/match.cjs (a job's archive, never the repo's file) so that a Boss match says of a death
# in the lava or the sea who, when, where, by whom, and the body's last 100 frames: in 'splats by cause' (the count alone told nothing: JOB-59 caldera-3)
import sys
p = sys.argv[1]; s = open(p).read()
a = "const c = String(e.cause || '?'); C[c] = (C[c] || 0) + 1; }),"
b = "let c = String(e.cause || '?'); if (/lava|water|sea/.test(c)) c = 'DEATH ' + c + ' ' + JSON.stringify(window.__lavaTrail(e)); C[c] = (C[c] || 0) + 1; }),"
assert s.count(a) == 1
s = s.replace(a, b)
a = "      g.debug.freeze();\n"
b = a + """      { const r2 = (v) => +v.toFixed(2), B = __G.boss, H = new Map(), P = new Map(), eg = new Map(); let f = 0;
        for (const x of m.actors) if (x.bot) { const q = x.bot._edgeGuard; x.bot._edgeGuard = function (A, mv) { const i = [r2(mv.x), r2(mv.z)]; q.call(this, A, mv); eg.set(A, [f, ...i, r2(mv.x), r2(mv.z)]); }; }
        if (B) { const pa = B._pushActors; B._pushActors = function (dt) { f++; for (const x of m.actors) P.set(x, [x.pos.x, x.pos.z]); pa.call(this, dt);
          for (const x of m.actors) { const l = H.get(x) || (H.set(x, []), H.get(x)), q = P.get(x), g0 = eg.get(x); l.push([f, x.form[0] + (x.grounded ? 'g' : 'a'), r2(x.pos.x), r2(x.pos.y), r2(x.pos.z), 'v', r2(x.vel.x), r2(x.vel.y), r2(x.vel.z), 'it', r2(x.intent.move.x), r2(x.intent.move.z), x.intent.jump ? 'J' : '', 'eg', g0 && g0[0] === f - 1 ? g0.slice(1).join() : '-', 'push', r2(x.pos.x - q[0]), r2(x.pos.z - q[1]), 'k', x._bossEase ? x._bossEase.k : '-', x.bot ? x.bot.mode : 'me', x.specialActive ? x.specialActive.id : '-', x.superJumpState ? 'SJ' : '', x.weaponRunner.dodgeT > 0 ? 'dodge' : '', x.weaponRunner.dashT > 0 ? 'dash' : '', x.weaponRunner.kit && x.weaponRunner.kit.leaping ? 'leap' : '', 'bd', r2(Math.hypot(x.pos.x - B.pos.x, x.pos.z - B.pos.z)), B.move ? B.move.id : '-'].join(' ')); if (l.length > 100) l.shift(); } }; }
        window.__lavaTrail = (e) => { const v = e.victim; return { who: v.name, weapon: v.weaponId, team: v.team, frame: f, at: [r2(v.pos.x), r2(v.pos.y), r2(v.pos.z)], by: e.attacker ? e.attacker.name || 'boss' : null, trail: H.get(v) }; }; }
"""
assert s.count(a) == 1
s = s.replace(a, b); open(p, 'w').write(s)
