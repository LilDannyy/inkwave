// (acceptance review 6's probe, taught world-locked slots in fix round A6.7: a face whose slot the stage's surfaces.js
// WORLD_LOCK names is read in the world (x, z), so two such faces of one slot agree at every shared point; counted only when
// the level's built shader carries the lock, 'lava-wl' in its program key. ROWS: the gate's areas, at most 0.1 m per m2.)
//   MAP=caldera MODE=turf PAGE=<this file> tools/botlab/run.sh tools/botlab/page.cjs
// review 6: the floors' pattern seams. Each walkable level top sampled every 0.25 m; two neighbours on one level (within 3 cm)
// with the same pattern but on different faces whose face-local pattern coordinates disagree = a tear in the pattern there.
(async () => {
  const G = window.__G, L = G.level, S = 0.25; const cells = new Map(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  const FS = L.faces.filter((f) => f.n.y > 0.995 && !L.blocks[f.block].roof && L.blocks[f.block].solid && !L.blocks[f.block].hidden);
  const V = G.camera.position.constructor; const key = (i, j) => i + ',' + j;
  for (const f of FS) { const b = L.blocks[f.block]; if (b.lavaRider != null) continue;
    const cs = [[0, 0], [f.su, 0], [0, f.sv], [f.su, f.sv]].map(([a, c]) => f.origin.clone().addScaledVector(f.u, a).addScaledVector(f.v, c));
    const ax = Math.min(...cs.map((c) => c.x)), bx = Math.max(...cs.map((c) => c.x)), az = Math.min(...cs.map((c) => c.z)), bz = Math.max(...cs.map((c) => c.z));
    for (let i = Math.ceil(ax / S); i * S <= bx; i++) for (let j = Math.ceil(az / S); j * S <= bz; j++) { const dx = i * S - f.origin.x, dz = j * S - f.origin.z; const u = dx * f.u.x + dz * f.u.z, v = dx * f.v.x + dz * f.v.z;
      if (u < 0 || v < 0 || u > f.su || v > f.sv) continue; const y = f.origin.y, k = key(i, j), c = cells.get(k); if (!c || y > c.y + 0.0005) cells.set(k, { y, f, u, v, b }); } }
  const lock = L.layout.lava?.look?.worldLock, on = !!lock && /lava-wl/.test(window.__inkwave.levelMat.customProgramCacheKey());
  const locked = (c) => on && lock.tops.some((s) => s.slot === (c.b.pattern ?? c.f.pattern) && (s.y == null || Math.abs(c.y - s.y) < 0.06));
  const ROWS = { island: 1, 'casting-floor': 1, 'ladle-road': 1, lakefront: 1, yard: 1, terrace: 1, 'rim-head': 1 }, gate = L.layout.id === 'caldera';
  const T = {}, tot = { m2: 0, tear: 0 }; const P = {};
  for (const [k, c] of cells) { const [i, j] = k.split(',').map(Number); const t = c.b.tag || '(untagged)'; const pat = c.b.pattern ?? c.f.pattern; const r = T[t] || (T[t] = { m2: 0, tear: 0, faces: new Set(), pat }); r.m2 += S * S; tot.m2 += S * S; r.faces.add(c.f.id ?? c.f.block); P[pat] = (P[pat] || 0) + S * S;
    for (const [di, dj] of [[1, 0], [0, 1]]) { const d = cells.get(key(i + di, j + dj)); if (!d || d.f === c.f || Math.abs(d.y - c.y) > 0.03) continue; if ((d.b.pattern ?? d.f.pattern) !== pat) continue;
      const f = d.f, dx = i * S - f.origin.x, dz = j * S - f.origin.z; const u = dx * f.u.x + dz * f.u.z, v = dx * f.v.x + dz * f.v.z; if (locked(c) && locked(d)) continue; if (Math.abs(u - c.u) < 0.03 && Math.abs(v - c.v) < 0.03) continue; r.tear += S; tot.tear += S; } }
  const rows = Object.entries(T).filter(([, r]) => r.m2 > 8).sort((a, b) => b[1].m2 - a[1].m2).slice(0, 24).map(([t, r]) => ({ name: t, ok: !(gate && ROWS[t]) || r.tear / r.m2 <= 0.1, info: { m2: +r.m2.toFixed(0), faces: r.faces.size, tear_m: +r.tear.toFixed(0), tear_per_m2: +(r.tear / r.m2).toFixed(2), pat: r.pat } }));
  return [{ name: 'TOTAL', ok: !gate || on, info: { worldLock: on, m2: +tot.m2.toFixed(0), tear_m: +tot.tear.toFixed(0), tear_per_m2: +(tot.tear / tot.m2).toFixed(3), pats: Object.fromEntries(Object.entries(P).map(([k, v]) => [k, Math.round(v)])) } }, ...rows];
})()
