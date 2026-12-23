// H1: what each caller is told (wet, _landLost, danger) at stage time t for t+ahead against the TRUTH there (clock put to t+ahead: floor under the spot, feet over the kill height)
(async () => {
  const g = window.__inkwave, out = [], Lv = g.match.lava, W = Lv.W, L = __G.level, me = g.match.local, { inRider } = await import('./src/game/lavaCore.js'), THREE = await import('three');
  const V = new THREE.Vector3(), r2 = (v) => +v.toFixed(2); me.bot = null; for (const a of g.match.actors) if (a.bot) a.bot.update = () => {};
  const pts = []; const seen = new Set();
  const add = (x, z, kind, R) => { const k = x.toFixed(2) + ',' + z.toFixed(2); if (seen.has(k)) return; seen.add(k); pts.push({ x, z, kind, R }); };
  for (const R of Lv.riders) for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = R.r.x + i * 0.35, z = R.r.z + j * 0.35; if (inRider(R.r, x, z)) add(x, z, R.r.sink ? 'stone' : 'organ', R); else if (inRider(R.r, x, z, 0.3)) add(x, z, R.r.sink ? 'stoneRim' : 'organRim', R); }
  for (const n of __G.nav.nodes) if (__G.nav.valid[n.id] && W.navMeta.kind[n.id] === 1) add(n.x, n.z, 'floor', null);
  for (const n of __G.nav.nodes) if (__G.nav.valid[n.id] && W.navMeta.kind[n.id] === 0 && W.proxAt(n.x, n.z, 0.8) > 0.02 && n.y < 2.6) add(n.x, n.z, 'shore', null);
  const T0 = 20, T1 = 92, dt = 0.25, N = Math.round((T1 - T0) / dt), snap = [];
  // the floor a body with its foot there stands on (physics.groundProbe's foot, from 5 m down: the riders' tops and the low floors), and its feet over the lava
  for (let q = 0; q <= N; q++) { Lv.debugT(T0 + q * dt); const row = pts.map((p) => { let gy = -Infinity; if (p.R) { if (p.R.solid) gy = p.R.top; } else gy = L.groundHeight(p.x, p.z, 2.7); return [gy, gy > -Infinity && !Lv.covers(p.x, p.z, gy, 0)]; }); snap.push({ row, st: Lv.st.phase + (Lv.st.warn ? '-warn' : ''), solid: pts.map((p) => (p.R ? p.R.solid : true)) }); }
  const K = {}, bad = []; const cnt = (c, p, st, told, truth) => { const k = K[c + ' ' + p.kind] ||= { n: 0, dryButWet: 0, wetButDry: 0 }; k.n++; if (told && !truth) { k.dryButWet++; const s = (k.at ||= {}); s[st] = (s[st] || 0) + 1; } if (!told && truth) { k.wetButDry++; } };
  for (let q = 0; q < N; q += 2) { const t = T0 + q * dt; Lv.debugT(t); Lv._wb = null; const S = snap[q];
    pts.forEach((p, i) => { const [gy, ok] = S.row[i]; if (!ok) return;
      for (const ah of [0.5, 1.75, 2, 2.5]) { const j = q + ah / dt; if (j > N) continue; let truth = true; for (let k = q; k <= j; k++) if (!snap[k].row[i][1]) truth = false; const told = !Lv.wet(p.x, p.z, gy, ah); cnt('wet+' + ah, p, S.st, told, truth); if (told && !truth && bad.length < 14) bad.push([p.kind, p.R?.r.id, r2(p.x), r2(p.z), 't', t, 'ahead', ah, 'gy', r2(gy), 'rel', p.R ? r2(p.R.rel) : null]); }
      for (const fl of [1.25, 1.75, 6]) { const j = q + fl / dt, e = j + 6; if (e > N) continue; let truth = true; for (let k = j; k <= e; k++) if (!snap[k].row[i][1]) truth = false; cnt('landLost+' + fl, p, S.st, !Lv._landLost(V.set(p.x, gy, p.z), t + fl), truth); }
    }); }
  for (const k in K) out.push({ name: k, ok: !K[k].dryButWet, info: K[k] }); out.push({ name: 'samples', ok: true, info: bad }); out.push({ name: 'pts', ok: true, info: pts.reduce((o, p) => (o[p.kind] = (o[p.kind] || 0) + 1, o), {}) }); return out;
})()
