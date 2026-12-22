// [b5-caldera] fix round A6.9: the floor's joints filled (a stage asks for it: LAVA.look.floorJoints; Highmark Foundry does).
//
// level.js rounds a block's top edge when its side face is drawn and nothing stands over the edge. Where the side is drawn
// only because ONE part of it is open (a causeway's end wider than the bank it meets, a floor column beside a pit), the whole
// edge is rounded, also along the neighbours that stand flush with it; and those neighbours' own sides, covered whole, are
// not drawn. The eye passes over the rounding, through the missing side and out of the floor: a slit of sky (acceptance
// review 6's recheck: 221.8 m of it on Highmark, on both causeways and the yard).
// jointFill finds each such stretch and lays the block's own top on across the rounding: one strip FILL.sink under the
// floor, from FILL.lap inside the rounding to FILL.out under the neighbour. It carries the top face's own attributes and
// is drawn with the level's material, so its stone, its light and the INK on it run on. No collider, one-sided (nothing to
// see from below), and it never reaches past the two blocks it joins.
// Two flush floors that a layout's rounded numbers left up to 2 cm apart (the Rim Ridge's narrow columns: 1 cm) are joined
// by the same strip: red lines of the lava showed in them.
// Pure (no page): tools/botlab/jobs/batch5/stages/caldera/review-tools/slit-cpu.mjs measures the level with it in Node.
import * as THREE from 'three';

export const FILL = { sink: 0.01, lap: 0.02, out: 0.1, step: 0.025, hair: 0.02, hairOut: 0.045, bend: 0.1, foot: [0.07, 0.16, 0.03] };

// A6.11: a gap between two copings and a floor that no arris runs along (Highmark's North Head, its outer corner: 2 to 6 cm wide,
// the lava below): a small top laid across it, 1 cm under the floor, its lake end down with the floor's rounded edge. Rows of
// [x, z, y] from the coping's stone into the floor's; wear: on the floor whose stone it wears. Also at the twin place (-x, -z).
// Laid only where all its corners lie in drawn stone, so on a stage (or a changed layout) without those blocks nothing comes
const PLUGS = [{ wear: [-21.6, 0.1], rows: [[[-21.8, 0.21, 1.19], [-21.66, 0.21, 1.19]], [[-21.77, 0.05, 1.19], [-21.66, 0.05, 1.19]], [[-21.8, 0.012, 1.16], [-21.66, 0.012, 1.16]]] }];

// level.buildGeometry's rounding of a block (bev) and which of its edges keep it
function bevelOf(level, b) {
  const h = [b.half.x, b.half.y, b.half.z], minH = Math.min(...h);
  return Math.min(b.bevel ?? Math.max(0.04, Math.min(0.13, minH * 0.14)), minH * 0.45);
}
function rounded(level, b, s, t = [1, 1]) {   // the edge between the sides s and t ([axis 0: x, 1: y, 2: z, ±1]); the top edge on side s
  const [k, sg] = s, [k2, s2] = t, h = [b.half.x, b.half.y, b.half.z], k3 = 3 - k - k2, E = new THREE.Vector3();
  if (b.faces[k * 2 + (sg > 0 ? 0 : 1)] < 0 || b.faces[k2 * 2 + (s2 > 0 ? 0 : 1)] < 0) return false;
  for (let t = -1; t <= 1; t += 0.25) {
    E.copy(b.center).addScaledVector(b.axes[k], sg * (h[k] + 0.04)).addScaledVector(b.axes[k2], s2 * (h[k2] + 0.04)).addScaledVector(b.axes[k3], t * h[k3] * 0.98);
    if (level.pointInside(E, 0, b.id, level._need(b))) return false;
  }
  return true;
}
// A6.11: the stone as it is DRAWN, its rounded edges taken off (LEAD-NOTES ruling 15: no part of a strip stands above or outside
// it). under(p, self): p lies in the drawn stone of a block other than self, a few mm deep (the arcs are drawn as chords)
function drawnStone(level) {
  const cache = new Map(), q = [], c = new THREE.Vector3();
  const edge = (o, k1, s1, k2, s2) => {
    let m = cache.get(o.id); if (!m) cache.set(o.id, m = new Map());
    const key = k1 * 27 + s1 * 9 + k2 * 3 + s2; if (!m.has(key)) m.set(key, rounded(level, o, [k1, s1], [k2, s2])); return m.get(key);
  };
  // how far p stands outside o as drawn (negative: inside; 9: off its box). m1: a point on a side's plane counts as m1 deep: a floor's strip runs to the neighbour's very corner
  const g = [0, 0, 0], r = [0, 0, 0], bevs = new Map();
  const bevel = (o) => { let v = bevs.get(o.id); if (v === undefined) bevs.set(o.id, v = bevelOf(level, o)); return v; };
  const out = (o, p, m1) => {
    c.copy(p).sub(o.center);
    for (let k = 0; k < 3; k++) { const d = c.dot(o.axes[k]); g[k] = d > 0 ? 1 : -1; r[k] = Math.abs(d) - (k === 0 ? o.half.x : k === 1 ? o.half.y : o.half.z); if (r[k] > 0.0005) return 9; }
    let m = Math.max(r[1], r[0] - m1 - 0.0005, r[2] - m1 - 0.0005), all = 0; const bev = bevel(o); if (bev < 0.01) return m;
    for (let i = 0; i < 2; i++) for (let j = i + 1; j < 3; j++) if (r[i] > -bev && r[j] > -bev && edge(o, i, g[i], j, g[j])) { all++; m = Math.max(m, Math.hypot(r[i] + bev, r[j] + bev) - bev); }
    return all === 3 ? Math.max(m, Math.hypot(r[0] + bev, r[1] + bev, r[2] + bev) - bev) : m;
  };
  const near = (p, self, f) => {
    for (const id of level.queryBlocks(p.x - 0.01, p.z - 0.01, p.x + 0.01, p.z + 0.01, q)) { const o = level.blocks[id]; if (id !== self && Math.abs(p.y - o.center.y) < o.half.length() + 0.01 && o.solid && !o.hidden && !o.grate && !o.dynamic && f(o)) return true; }
    return false;
  };
  let slack = 1, side = true; const deep = (o, p) => { const m = slack * (0.0025 + 0.019 * bevel(o)); return out(o, p, side ? m : -0.0005) <= -m; };
  return { deep, sides: (v) => { side = v; }, thin: (f) => { slack = 0.1; const v = f(); slack = 1; return v; }, under: (p, self) => near(p, self, (o) => deep(o, p)), rim: (p, self) => near(p, self, (o) => level.pointInBlock(o, p, -0.0005)) };   // (rim: p lies in the box of another block, so where that is not its stone, at its rounded edge: no crack)
}

// → { geometry (null: none), strips: [{ block, tag, len, a, b }] }; size: the paint atlas' (main.js afterMeshes)
export function jointFill(level, size = 4096) {
  const B = { position: [], normal: [], color: [], paintUv: [], lightUv: [], faceUv: [], faceData: [], faceFlags: [], faceTan: [] }, idx = [], strips = [];
  const LS = level.lightSize || 1, lin = new THREE.Color(), Q = new THREE.Vector3(), P = new THREE.Vector3(), q = [];
  // (one top face's attributes at p, as buildGeometry's vert)
  const vert = (f, p, n) => {
    const i = B.position.length / 3; Q.copy(p).sub(f.origin); const u = Q.dot(f.u), v = Q.dot(f.v);
    B.position.push(p.x, p.y, p.z); B.normal.push(n.x, n.y, n.z); lin.copy(f.color); B.color.push(lin.r, lin.g, lin.b);
    if (f.atlas) B.paintUv.push((f.atlas.x + f.atlas.pad + u * f.atlas.ppm) / size, (f.atlas.y + f.atlas.pad + v * f.atlas.ppm) / size); else B.paintUv.push(0, 0);
    if (f.light) B.lightUv.push((f.light.x + f.light.pad + Math.min(f.su, Math.max(0, u)) * f.light.ppm) / LS, (f.light.y + f.light.pad + Math.min(f.sv, Math.max(0, v)) * f.light.ppm) / LS); else B.lightUv.push(-1, -1);
    B.faceUv.push(u, v); B.faceData.push(f.pattern, f.atlas ? 1 : 0, f.su, f.sv); B.faceFlags.push(f.wall ? 1 : 0, f.groundedBottom ? 1 : 0, f.mural); B.faceTan.push(f.u.x, f.u.y, f.u.z);
    return i;
  };
  const tri = (a, b, c, n) => {   // (wound to face n)
    const p = B.position, e = (i, j, k) => p[i * 3 + k] - p[j * 3 + k];
    const x = [0, 1, 2].map((k) => e(b, a, k)), y = [0, 1, 2].map((k) => e(c, a, k));
    const d = (x[1] * y[2] - x[2] * y[1]) * n.x + (x[2] * y[0] - x[0] * y[2]) * n.y + (x[0] * y[1] - x[1] * y[0]) * n.z;
    if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  // the level floor drawn flush with height y at (x, z), from `down` under it to 4.5 cm over it, whose side toward the joint
  // (against dir) is not drawn: with that side drawn there is no hole, only a joint of two rounded edges, and it stays
  let hit = -1;
  const flush = (x, z, y, down, self, dir) => {
    let best = null; hit = -1;
    for (const id of level.queryBlocks(x - 0.01, z - 0.01, x + 0.01, z + 0.01, q)) {
      const o = level.blocks[id]; if (id === self || !o.solid || o.hidden || o.grate || o.dynamic || o.faces[2] < 0) continue;
      if (o.axes[1].y < 0.9999) continue;
      const top = o.center.y + o.half.y;
      if (top < y - down || top > y + 0.045 || (best != null && top <= best)) continue;
      if (!level.pointInBlock(o, P.set(x, top - 0.02, z), 0.001)) continue;
      const dx = dir ? o.axes[0].dot(dir) : 0, dz = dir ? o.axes[2].dot(dir) : 0, side = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 1 : 0) : (dz > 0 ? 5 : 4);
      if (!dir || o.faces[side] < 0) { best = top; hit = id; }
    }
    return best;
  };
  // A6.11: p of block b, d past its side in direction dir, lowered until the stone drawn at the joint covers it (at most 16 cm;
  // null: none there; sg 1: lifted): the stone p lies in, or, in b's own rounding or in a crack, the stone that begins straight across
  const stone = drawnStone(level), W = new THREE.Vector3();
  const covered = (p, b, dir, d) => {
    if (stone.under(p, b.id) || (d < 0 && stone.deep(b, p))) return true;
    if (d < -bevelOf(level, b) || (d > 0.001 && stone.rim(p, b.id))) return false;
    for (const x of [0.006, 0.014, 0.022, 0.03]) if (stone.under(W.copy(p).addScaledVector(dir, Math.max(0, -d) + x), b.id)) return true;
    return false;
  };
  const tuck = (p, b, dir, d, sg = -1, max = 0.16) => { const y = p.y; for (let k = 0; k <= max / 0.0025; k++) { p.y = y + sg * k * 0.0025; if (covered(p, b, dir, d)) return p; } p.y = y; return null; };
  for (const b of level.blocks) {
    if (!b.solid || b.hidden || b.grate || b.dynamic || b.axes[1].y < 0.7 || b.faces[2] < 0) continue;
    const bev0 = bevelOf(level, b);
    const f = level.faces[b.faces[2]], N = b.axes[1], h = [b.half.x, b.half.y, b.half.z];
    for (const s of [[0, 1], [0, -1], [2, 1], [2, -1]]) {
      // (hair: a sharp edge, looked at for an open crack beside it)
      const hair = bev0 < 0.01 || !rounded(level, b, s), bev = hair ? 0 : bev0, reach = hair ? FILL.hairOut : FILL.out;
      if (hair && N.y < 0.9999) continue;
      const [k, sg] = s, out = b.axes[k].clone().multiplyScalar(sg), T = b.axes[2 - k], hl = h[2 - k];
      if (Math.abs(T.y) > 1e-4) continue;   // (a ramp's flanks)
      const flat = new THREE.Vector3(out.x, 0, out.z).normalize();   // (a ramp's end: the neighbour lies level)
      const at = (t, d) => b.center.clone().addScaledVector(N, h[1]).addScaledVector(out, h[k] + d).addScaledVector(T, t);
      const n = Math.max(2, Math.ceil((2 * hl) / FILL.step)), ys = [];
      for (let i = 0; i <= n; i++) {
        const e = at(Math.max(-hl + 0.004, Math.min(hl - 0.004, -hl + (i / n) * 2 * hl)), 0);
        let near;
        if (hair) {
          near = level.pointInside(Q.set(e.x + flat.x * 0.006, e.y - 0.03, e.z + flat.z * 0.006), 0, b.id) ? null : flush(e.x + flat.x * FILL.hair, e.z + flat.z * FILL.hair, e.y, 0.004, b.id, null);
          if (hit < b.id) near = null;   // (one strip a crack: the first block's)
        } else near = flush(e.x + flat.x * 0.015, e.z + flat.z * 0.015, e.y, bev, b.id, flat);
        const far = near == null ? null : flush(e.x + flat.x * reach, e.z + flat.z * reach, e.y, hair ? 0.004 : bev, b.id, hair ? null : flat);
        ys.push(near == null || far == null ? null : Math.min(e.y, near));
      }
      for (let i = 0; i <= n; i++) {
        if (ys[i] == null) continue;
        const y = ys[i]; let j = i;
        while (j < n && (ys[j + 1] != null || (j + 2 <= n && ys[j + 2] != null)) && Math.abs((ys[j + 1] ?? ys[j + 2]) - ys[i]) < 0.004) j++;
        let t0 = -hl + (i / n) * 2 * hl, t1 = -hl + (j / n) * 2 * hl;
        // (does the run end at a corner of the block that is rounded too?)
        const inset = bev - Math.sqrt(2 * bev * FILL.sink), long = !hair && t1 - t0 > 2 * inset + 0.05;
        const round0 = long && i === 0 && rounded(level, b, [2 - k, -1]), round1 = long && j === n && rounded(level, b, [2 - k, 1]);
        if (round0) t0 += inset; if (round1) t1 -= inset;
        if (j > i) {
          // (neighbours that both round towards each other lay one strip each: their depths differ by a millimetre or more)
          const i0 = idx.length, sink = FILL.sink + (b.id % 4) * 0.0012, dn = N.clone().multiplyScalar(-sink), rows = [];
          // (A6.11: where the neighbour's own edge is rounded at the run's end, the strip goes down with it, under the stone as drawn)
          const lay = (t) => {
            const inn = at(t, -bev - FILL.lap).add(dn), mid = at(t, 0).setY(y - sink), far = at(t, 0).addScaledVector(flat, reach).setY(y - sink);
            tuck(inn, b, flat, -bev - FILL.lap, -1, 0.05); const sure = tuck(mid, b, flat, 0, -1, 0.08) && tuck(far, b, flat, reach, -1, 0.08); return [inn, mid, far, sure];   // (8 cm: no further, a lower floor begins there)
          };
          for (let k = 0; k < 8 && !lay(t0)[3]; k++) t0 += 0.01;   // (at the very end of the block there is no stone under its rounded corner)
          for (let k = 0; k < 8 && !lay(t1)[3]; k++) t1 -= 0.01;
          const drops = (t) => { const [, m, w] = lay(t); return Math.min(m.y, w.y) < y - sink - 0.001; }, ts = [t0, t1];
          for (const [t, dir] of [[t0, 1], [t1, -1]]) if (drops(t)) { let x = 0.0125; while (x < 0.15 && drops(t + dir * x)) x += 0.0125; if (x < (t1 - t0) / 2) ts.push(t + dir * x * 0.45, t + dir * x); }
          ts.sort((u, v) => u - v);
          for (const t of ts) {
            const [inn, mid, far] = lay(t);
            // (the groove's mouth at the strip's two ends, a centimetre in: the corner between the rounding and the strip)
            const c = Math.abs(t1 - t0) > 0.05 ? (t === t0 ? 0.01 : -0.01) : 0;
            rows.push([vert(f, inn, N), vert(f, mid, N), vert(f, far, N), [at(t + c, -bev).add(dn), lay(t + c)[1], at(t + c, 0).addScaledVector(N, -bev)]]);
          }
          const a = rows[0], d = rows[rows.length - 1];
          // (at a rounded corner of the block the strip goes down with the rounding, a little inside it)
          for (const [t, dir] of [[t0, -1], [t1, 1]]) if (dir < 0 ? round0 : round1) {
            const nn = N.clone().add(T.clone().multiplyScalar(dir)).normalize();
            const top = [at(t, -bev * 0.45), at(t, 0), at(t, 0).addScaledVector(flat, reach)].map((p, c) => { p.setY(y - sink); tuck(p, b, flat, [-bev * 0.45, 0, reach][c]); return p; });
            const low = top.map((p) => p.clone().addScaledVector(T, dir * (inset - 0.012)).setY(y - bev * 0.72)); low.forEach((p, c) => tuck(p, b, flat, [-bev * 0.45, 0, reach][c]));
            const u = top.map((p) => vert(f, p, nn)), w = low.map((p) => vert(f, p, nn));
            for (let c = 0; c < 2; c++) { tri(u[c], w[c], w[c + 1], nn); tri(u[c], w[c + 1], u[c + 1], nn); }
          }
          for (let k = 1; k < rows.length; k++) { const a = rows[k - 1], d = rows[k]; for (let c = 0; c < 2; c++) { tri(a[c], d[c], d[c + 1], N); tri(a[c], d[c + 1], a[c + 1], N); } }
          for (const [r, dir] of [[a, -1], [d, 1]]) { if (hair || (dir < 0 ? round0 : round1)) continue; const nn = T.clone().multiplyScalar(dir), v = r[3].map((p) => vert(f, p, N));   // (lit as the floor: the top face's frame has no sense on an upright face)
            tri(v[0], v[1], v[2], nn); }
          strips.push({ block: b.id, tag: b.tag, len: t1 - t0, tris: (idx.length - i0) / 3, a: at(t0, 0).toArray(), b: at(t1, 0).toArray() });
        }
        i = j;
      }
    }
  }
  // the same hole stood upright: a drawn block's upright arris, rounded, against a neighbour whose side there is not drawn
  // (the lake's copings, in a row round a curve: a sky-blue line down the joint from the causeway's head)
  stone.sides(false);
  let shut = false, nb = null;   // (into's: a block over p has its side against dir drawn: it closes the joint; the neighbour)
  const V = new THREE.Vector3(), into = (p, self, dir) => {   // the drawn block p lies in, its side against dir not drawn
    let yes = false; shut = false;
    for (const id of level.queryBlocks(p.x - 0.01, p.z - 0.01, p.x + 0.01, p.z + 0.01, q)) {
      const o = level.blocks[id]; if (id === self || Math.abs(p.y - o.center.y) > o.half.y + 0.01 || !o.solid || o.hidden || o.grate || o.dynamic || o.axes[1].y < 0.9999 || !level.pointInBlock(o, p, 0)) continue;
      const dx = o.axes[0].dot(dir), dz = o.axes[2].dot(dir);   // (a neighbour at an angle: either side that looks back at the arris)
      if ((Math.abs(dx) > 0.5 && o.faces[dx > 0 ? 1 : 0] < 0) || (Math.abs(dz) > 0.5 && o.faces[dz > 0 ? 5 : 4] < 0)) { if (!yes) nb = o; yes = true; } else shut = true;
    }
    return yes;
  };
  const drawn = (p, self) => level.queryBlocks(p.x - 0.01, p.z - 0.01, p.x + 0.01, p.z + 0.01, q).some((id) => { const o = level.blocks[id]; return id !== self && o.solid && !o.hidden && !o.grate && !o.dynamic && level.pointInBlock(o, p, 0); });
  for (const b of level.blocks) {
    if (!b.solid || b.hidden || b.grate || b.dynamic || b.axes[1].y < 0.9999) continue;
    const bev = bevelOf(level, b); if (bev < 0.01) continue;
    const h = [b.half.x, b.half.y, b.half.z], up = b.axes[1];
    for (const [ka, sa] of [[0, 1], [0, -1], [2, 1], [2, -1]]) for (const sb of [1, -1]) {
      const kb = 2 - ka, fa = b.faces[ka * 2 + (sa > 0 ? 0 : 1)]; if (fa < 0 || b.faces[kb * 2 + (sb > 0 ? 0 : 1)] < 0) continue;
      const nA = b.axes[ka].clone().multiplyScalar(sa), nB = b.axes[kb].clone().multiplyScalar(sb), f = level.faces[fa];
      const at = (y, a, d) => b.center.clone().addScaledVector(up, y).addScaledVector(nA, h[ka] + a).addScaledVector(nB, h[kb] + d);
      let sharp = false;
      for (let t = -1; t <= 1; t += 0.25) if (level.pointInside(at(t * h[1] * 0.98, 0.04, 0.04), 0, b.id, level._need(b))) { sharp = true; break; }
      if (sharp) continue;
      // (how deep under face A the neighbour begins, past the arris: ds; es: and 5 cm on, where a neighbour that stands at an
      // angle, its face turning away from face A, begins deeper: the strip bends with it, up to FILL.bend)
      const n = Math.max(2, Math.ceil((2 * h[1]) / FILL.step)), ds = [], es = [], nbs = [], nts = [];
      for (let i = 0; i <= n; i++) {
        const y = -h[1] + 0.004 + (i / n) * (2 * h[1] - 0.008); let d = null;
        for (let a = 0; a < bev; a += 0.005) if (into(V.copy(at(y, -a - 0.005, 0.015)), b.id, nB) || (a < 0.01 && into(V.copy(at(y, -a - 0.005, 0.022)), b.id, nB))) { d = a; nts[i] = nb; break; }   // (0.022: a neighbour up to 2 cm off, as the floor's hair)
        let e = d; while (e != null && !into(V.copy(at(y, -e - FILL.sink - 0.012, 0.05)), b.id, nB)) { e += 0.005; if (e > d + FILL.bend) e = null; }
        if (e > d && shut) e = null;   // (three blocks in a ring, a drum's: the third one's drawn side stands behind the arris)
        if (e > d) nbs[i] = nb;
        ds.push(e != null ? d : null); es.push(e);
      }
      for (let i = 0; i <= n; i++) {
        if (ds[i] == null) continue;
        let j = i, d = ds[i], e = es[i]; while (j < n && ds[j + 1] != null && Math.abs(ds[j + 1] - ds[i]) < 0.012 && Math.abs(es[j + 1] - es[i]) < 0.012) { j++; d = Math.max(d, ds[j]); e = Math.max(e, es[j]); }
        if (j > i + 1) {
          const i0 = idx.length, y0 = -h[1] + (i / n) * 2 * h[1], y1 = Math.min(-h[1] + (j / n) * 2 * h[1], h[1] - bev * 0.5), k = d + FILL.sink;
          // (past the arris a bent strip wears the neighbour's own face: its stone, its light, its ink; tip: a centimetre under that face, measured square to it)
          let g = null, gn = 0.2; const o = e > d ? nbs[i] : null;
          if (o) for (const [ax, sd, id] of [[0, 1, 0], [0, -1, 1], [2, 1, 4], [2, -1, 5]]) { const dt = o.axes[ax].dot(nA) * sd; if (o.faces[id] >= 0 && dt > gn) { gn = dt; g = level.faces[o.faces[id]]; } }
          let tip = e + FILL.sink + (g ? 0.007 + FILL.sink / gn : 0.006);
          if (!g && !stone.under(at((y0 + y1) / 2, -tip, 0.05), b.id)) tip = e + FILL.sink + 0.012;   // (as deep as the neighbour was found)
          // (A6.11: the strip's top goes down with the neighbour's rounded edge, a few mm under the stone as drawn; ends: the neighbour stops at y1)
          const ends = j < n && !(tuck(V.copy(at(y1 + 0.035, -k, 0)), b, nB, 0) && V.y > at(y1 + 0.03, 0, 0).y);
          const fit = (y, a, d, sg) => tuck(at(y, a, d), b, nB, d, sg) || stone.thin(() => tuck(at(y, a, d), b, nB, d, sg));
          const top = (a, d) => { const p = fit(y1 + (ends ? 0.03 : 0), a, d); return p ? Math.min(y1, p.y - b.center.y - (ends ? 0.004 : 0)) : null; };
          const yk = top(-k, 0) ?? y1, yt = top(-tip, 0.05) ?? yk, rim = [Math.min(yk, top(-FILL.sink, -bev - FILL.lap) ?? yk), yk, yt], low = (a, d) => { const p = fit(y0, a, d, 1); return p ? p.y - b.center.y : y0; }, foot = [low(-FILL.sink, -bev - FILL.lap), low(-k, 0), low(-tip, 0.05)];
          const r = [foot, rim].map((y) => [vert(f, at(y[0], -FILL.sink, -bev - FILL.lap), nA), vert(f, at(y[1], -k, 0), nA), vert(f, at(y[2], -tip, 0.05), nA)]);
          const r2 = g ? [foot, rim].map((y) => [vert(g, at(y[1], -k, 0), g.n), vert(g, at(y[2], -tip, 0.05), g.n)]) : r.map((v) => v.slice(1));
          for (const q2 of [r, r2]) { tri(q2[0][0], q2[1][0], q2[1][1], nA); tri(q2[0][0], q2[1][1], q2[0][1], nA); }
          // (the neighbour ends lower than the block: from above one looks into the groove behind the strip; a lid, a centimetre under the
          // neighbour's top; A6.11: it follows the neighbour's rounded edge down to the strip's top and wears the neighbour's top face)
          if (ends) {
            const o = nts[j], ft = o && o.faces[2] >= 0 ? level.faces[o.faces[2]] : f, rows = [];
            for (const a of [k, k + (bev - k) * 0.2, k + (bev - k) * 0.55, bev + 0.03]) {
              const c = Math.max(0, bev - a), own = bev - Math.sqrt(bev * bev - c * c) + 0.012, yi = a === k ? yk : top(-a, 0); if (yi == null) continue;
              let dn = 0, yo = yi; for (const x of [0.03, 0.018, 0.009]) { const y = top(-a, x); if (y != null) { dn = x; yo = y; break; } }   // (a neighbour at an angle may begin deeper there)
              const nn = up.clone().multiplyScalar(Math.sqrt(bev * bev - c * c)).addScaledVector(nA, c).normalize();
              rows.push([vert(ft, at(yi, -a, -own), nn), vert(ft, at(yo, -a, dn), nn)]);
            }
            for (let c = 1; c < rows.length; c++) { const [p, w] = [rows[c - 1], rows[c]]; tri(p[0], w[0], w[1], up); tri(p[0], w[1], p[1], up); }
          }
          // (and where the block stands on a floor whose edge stops a few cm short of the arris, the lava shows at the strip's foot: a flap, a centimetre under that floor)
          if (g && i === 0 && [0.05, 0.08].some((a) => drawn(V.copy(at(y0 - 0.02, a, 0)), b.id)) && !drawn(V.copy(at(y0 + 0.02, 0.05, 0)), b.id)) {
            const l = [[-FILL.sink - 0.03, -0.06], [0.05, -0.06], [0.05, 0.06], [-tip - 0.02, 0.06]].map(([a, c]) => vert(f, at(y0 - FILL.sink, a, c), up)); tri(l[0], l[1], l[2], up); tri(l[0], l[2], l[3], up);
          }
          strips.push({ block: b.id, tag: b.tag, len: y1 - y0, upright: true, bend: e > d, tris: (idx.length - i0) / 3, a: at(y0, 0, 0).toArray(), b: at(y1, 0, 0).toArray() });
          // (the neighbour ends above the block's foot and a third block's wall stands in the corner before face A, both
          // arrises round, a few cm apart: under the neighbour one looks out between them. One strip from the arris into
          // that wall, down to the foot: the causeway's corner on the lake, under the Lakefront)
          const [fA, fB, fUp] = FILL.foot, yf = -h[1];
          if (i > 0 && y0 - yf > 0.1 && [0.1, 0.5, 0.9].every((t) => { const y = yf + t * (y0 - yf); return drawn(V.copy(at(y, fA, fB)), b.id) && !drawn(V.copy(at(y, -k, 0.05)), b.id); })) {
            const i1 = idx.length, r = [yf, y0 + fUp].map((y) => [vert(f, at(y, -FILL.sink, -bev - FILL.lap), nA), vert(f, at(y, -k, 0), nA), vert(f, at(y, fA, fB), nA)]);
            for (let c = 0; c < 2; c++) { tri(r[0][c], r[1][c], r[1][c + 1], nA); tri(r[0][c], r[1][c + 1], r[0][c + 1], nA); }
            strips.push({ block: b.id, tag: b.tag, len: y0 - yf, upright: true, foot: true, tris: (idx.length - i1) / 3, a: at(yf, 0, 0).toArray(), b: at(y0, 0, 0).toArray() });
          }
        }
        i = j;
      }
    }
  }
  for (const pl of PLUGS) for (const s of [1, -1]) {
    const pt = ([x, z, y]) => new THREE.Vector3(s * x, y, s * z), pts = pl.rows.map((w) => w.map(pt)), y = pl.rows[0][0][2], up = new THREE.Vector3(0, 1, 0);
    const w = pt([...pl.wear, y]), id = level.queryBlocks(w.x - 0.01, w.z - 0.01, w.x + 0.01, w.z + 0.01, q).find((i) => { const o = level.blocks[i]; return o.solid && o.faces[2] >= 0 && Math.abs(o.center.y + o.half.y - y - 0.01) < 0.004 && level.pointInBlock(o, w, 0); });
    if (id == null || !pts.flat().every((p) => stone.under(p, -1))) continue;
    const b = level.blocks[id], i0 = idx.length, r = pts.map((w) => w.map((p) => vert(level.faces[b.faces[2]], p, up)));
    for (let c = 1; c < r.length; c++) { tri(r[c - 1][0], r[c][0], r[c][1], up); tri(r[c - 1][0], r[c][1], r[c - 1][1], up); }
    strips.push({ block: id, tag: b.tag, len: pts[0][0].distanceTo(pts[pts.length - 1][0]), plug: true, tris: (idx.length - i0) / 3, a: pts[0][0].toArray(), b: pts[pts.length - 1][0].toArray() });
  }
  if (!idx.length) return { geometry: null, strips };
  const g = new THREE.BufferGeometry(), SZ = { paintUv: 2, lightUv: 2, faceUv: 2, faceData: 4 };
  for (const [k, a] of Object.entries(B)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, SZ[k] || 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return { geometry: g, strips };
}
