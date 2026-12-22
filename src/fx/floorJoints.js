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

export const FILL = { sink: 0.01, lap: 0.02, out: 0.1, step: 0.025, hair: 0.02, hairOut: 0.045 };

// level.buildGeometry's rounding of a block (bev) and which of its edges keep it
function bevelOf(level, b) {
  const h = [b.half.x, b.half.y, b.half.z], minH = Math.min(...h);
  return Math.min(b.bevel ?? Math.max(0.04, Math.min(0.13, minH * 0.14)), minH * 0.45);
}
function rounded(level, b, s) {   // the top edge on side s (0: ±x, 2: ±z of the block)
  const [k, sg] = s, h = [b.half.x, b.half.y, b.half.z], k3 = 2 - k, E = new THREE.Vector3();
  if (b.faces[k * 2 + (sg > 0 ? 0 : 1)] < 0 || b.faces[2] < 0) return false;
  for (let t = -1; t <= 1; t += 0.25) {
    E.copy(b.center).addScaledVector(b.axes[k], sg * (h[k] + 0.04)).addScaledVector(b.axes[1], h[1] + 0.04).addScaledVector(b.axes[k3], t * h[k3] * 0.98);
    if (level.pointInside(E, 0, b.id, level._need(b))) return false;
  }
  return true;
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
    B.faceUv.push(u, v); B.faceData.push(f.pattern, f.atlas ? 1 : 0, f.su, f.sv); B.faceFlags.push(0, 0, f.mural); B.faceTan.push(f.u.x, f.u.y, f.u.z);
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
        const t0 = -hl + (i / n) * 2 * hl, t1 = -hl + (j / n) * 2 * hl;
        if (j > i) {
          // (neighbours that both round towards each other lay one strip each: their depths differ by a millimetre or more)
          const sink = FILL.sink + (b.id % 4) * 0.0012, dn = N.clone().multiplyScalar(-sink), rows = [];
          for (const t of [t0, t1]) {
            const inn = at(t, -bev - FILL.lap).add(dn), edge = at(t, 0), low = y - sink;
            const mid = edge.clone().setY(low), far = edge.clone().addScaledVector(flat, reach).setY(low);
            // (the groove's mouth at the strip's two ends, a centimetre in: the corner between the rounding and the strip)
            const c = Math.abs(t1 - t0) > 0.05 ? (t === t0 ? 0.01 : -0.01) : 0;
            rows.push([vert(f, inn, N), vert(f, mid, N), vert(f, far, N), [at(t + c, -bev).add(dn), at(t + c, 0).setY(low), at(t + c, 0).addScaledVector(N, -bev)]]);
          }
          const [a, d] = rows;
          for (let c = 0; c < 2; c++) { tri(a[c], d[c], d[c + 1], N); tri(a[c], d[c + 1], a[c + 1], N); }
          for (const [r, dir] of [[a, -1], [d, 1]]) { const nn = T.clone().multiplyScalar(dir), v = r[3].map((p) => vert(f, p, N));   // (lit as the floor: the top face's frame has no sense on an upright face)
            tri(v[0], v[1], v[2], nn); }
          strips.push({ block: b.id, tag: b.tag, len: t1 - t0, a: at(t0, 0).toArray(), b: at(t1, 0).toArray() });
        }
        i = j;
      }
    }
  }
  if (!idx.length) return { geometry: null, strips };
  const g = new THREE.BufferGeometry(), SZ = { paintUv: 2, lightUv: 2, faceUv: 2, faceData: 4 };
  for (const [k, a] of Object.entries(B)) g.setAttribute(k, new THREE.Float32BufferAttribute(a, SZ[k] || 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return { geometry: g, strips };
}
