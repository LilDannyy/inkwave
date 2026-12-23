# mkring.py <out.js>: from tests/sub-dash.js a node page: the 'boss' ring at NP= poses (SEED2=, or POSES=[[x,z,yaw]]; MV= m/s, TW= rad/s), a DASH line a dash with what _keepLine did; run with node/page.mjs <out.js> caldera boss, add up with sumr.py
import sys
s=open('/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/tests/sub-dash.js').read()
a=s.index("      const BS = G.boss, B = mates[0], hold"); b=s.index("    if (run('bots')) {\n      home();")
body = r'''
      const BS = G.boss, B = mates[0], nav = BS.nav; let mv = 0, tw = 0;
      BS.brain.update = (dt) => { BS.bt += dt; BS.vel.set(0, 0, 0); BS.turn = 0; if (mv || tw) { const ny = BS.yaw + tw * dt, nx = BS.pos.x + Math.sin(ny) * mv * dt, nz = BS.pos.z + Math.cos(ny) * mv * dt; if (nav.poseOk(nx, nz, ny)) { BS.vel.set((nx - BS.pos.x) / dt, 0, (nz - BS.pos.z) / dt); BS.turn = tw; BS.pos.x = nx; BS.pos.z = nz; BS.yaw = ny; } } }; BS.move = null; BS.hz.moves.length = 0;
      m.actors.forEach((o) => { if (o !== B) { W.delete(o); o.invuln = 99; } });
      const kl0 = BS._keepLine, po0 = BS._pushOne; let PO = ''; BS._pushOne = function (a, ...x) { po0.call(this, a, ...x); if (a === B && a.weaponRunner.dashT > 0) PO += a._bossEase.k; }; let KL = [], ck = 0, ckc = 0;
      BS._keepLine = function (a, s, D, ...x) { const px = D.x, pz = D.z; kl0.call(this, a, s, D, ...x); const l0 = Math.hypot(px, pz), l1 = Math.hypot(D.x, D.z); const ch = D.x !== px || D.z !== pz; if (a === B) { const t = l0 > 1e-6 && l1 > 1e-6 ? Math.atan2(px * D.z - pz * D.x, px * D.x + pz * D.z) * 57.29578 : 0; if (ch) KL.push([Math.round(t * 10) / 10, r2(l0), r2(l1)]); else KL.n = (KL.n || 0) + 1; } else if (!a.weaponRunner.reset) { ck++; if (ch) ckc++; } };
      B.setSub('dash'); B.setWeapon('shooter'); W.set(B, {});
      const rnd = ((s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(+(process.env.SEED2 || 1));
      const poses = process.env.POSES ? JSON.parse(process.env.POSES) : []; while (!process.env.POSES && poses.length < +(process.env.NP || 30)) { const i = nav.planIds[(rnd() * nav.planIds.length) | 0], [x, z] = nav.xz(i), yaw = rnd() * 6.283; if (nav.poseOk(x, z, yaw)) poses.push([x, z, yaw]); }
      for (const [px, pz, py] of poses) { mv = +(process.env.MV || 0); tw = +(process.env.TW || 0); const by = nav.floorAt(px, pz), S = { a: 0, t: 0, c: 0 };
        for (let k = 0; k < 12; k++) for (let j = 0; j < 24; j++) { const w = k * Math.PI / 6, x = px + Math.sin(w) * 3, z = pz + Math.cos(w) * 3, dx = Math.sin(j * Math.PI / 12), dz = Math.cos(j * Math.PI / 12);
          const y = L.groundHeight(x, z, by + 0.6); if (!(y > by - 0.3) || m.stage?.wet?.(x, z, y, 3)) continue;
          m.time = Math.max(m.time, 100); if (!B.alive) B.respawn(); const place = () => { BS.pos.set(px, by, pz); BS.yaw = py; }; place(); put(B, x, y, z, 0); B.ink = 100; B.hp = 100; B.invuln = 9; B.weaponRunner.reset(); B._bossEase = null; const sm = mv, st = tw; mv = tw = 0; BS._bodyPrev && (BS._bodyPrev.forEach((q) => { q.bt = -9; })); step(2); mv = sm; tw = st; W.set(B, {}); if (sm || st) { step(2); }
          K.AIR_LAND.met = false; ck = ckc = 0; const d = askDash(B, dx, dz), at = { ...K.AIR_LAND }; S.a++; if (!d) continue; S.t++;
          B.bot.dashDir = d; B.weaponRunner.subLatch = false; W.set(B, { sub: true }); const n = Math.max(1, Math.round(at.t * 60)); let e = null, came = null; KL = []; PO = ''; const at0 = [B.pos.x, B.pos.z].map(r2);
          for (let i = 0; i < 60 && B.alive; i++) { step(1); W.set(B, {}); if (i === n - 1) { e = r2(Math.hypot(B.pos.x - at.x, B.pos.z - at.z)); came = [B.pos.x, B.pos.z].map(r2); } }
          const wet = !B.alive || (m.stage?.wet?.(B.pos.x, B.pos.z, B.pos.y, 0)); if (KL.length) S.c++;
          console.log('DASH', JSON.stringify({ pose: [px, pz, py].map(r2), kj: [k, j], e, at: at0, d: [d.x, d.z].map(r2), met: at.met, off: at.off, said: [at.x, at.z].map(r2), came, wet: !!wet, hand: KL.length + (KL.n || 0), changed: KL.slice(0, 6), ck, ckc, k: PO })); }
        console.log('POSE', JSON.stringify([r2(px), r2(pz), r2(py), S])); }
    }
'''
s=s[:a]+body+s[b:]
open(sys.argv[1],'w').write(s)
