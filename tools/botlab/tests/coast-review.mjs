// node --import ./tools/botlab/jobs/batch5/bluestone/three-hook.mjs tools/botlab/tests/coast-review.mjs
// Static half of the stage review. Uses the Foundry probe-cover2 sampling grid
// and limits, with the actual per-mode dressing and a 3 m index for the parts.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ShaderLib, Vector3 } from 'three';
import { MAP_LAYOUTS } from '../../../src/world/maps.js';
import { layoutFor, variantKey, inMode } from '../../../src/world/variants.js';
import { Level } from '../../../src/world/level.js';
import { createLevelMaterial } from '../../../src/world/levelMaterial.js';
import { PropKit } from '../../../src/world/props.js';
import { dressingFor } from '../../../src/world/dressing.js';
import { podColliders } from '../../../src/game/pods.js';
import { StageWorld } from '../../../src/game/stageMods.js';
import '../../../src/game/continuousFloors.js';

function floorShader(layout) {
  const ext = StageWorld.plan(layout)?.materialExt(false);
  const mat = createLevelMaterial(null, 4096, null, { ext });
  const shader = { ...ShaderLib.physical, uniforms: {} };
  mat.onBeforeCompile(shader);
  mat.dispose();
  const src = shader.fragmentShader;
  const at = src.indexOf('tuv = vWPos.xz * tl.y;');
  if (layout.id === 'halyard') return assert.equal(at, -1);
  assert.ok(at > src.indexOf('vec2 tuv = fu * tl.y;') && at < src.indexOf('TexlibSample ts = texlibSample('));
  for (const slot of layout.continuousFloors) assert.ok(src.slice(0, at).includes('pid == ' + slot));
  assert.ok(src.includes('tD = vec2(across.z, along.z);'));
  assert.ok(shader.vertexShader.includes('vPaintUv = paintUv;'));
}

function indexProps(kit) {
  const bins = new Map(), temp = new Vector3();
  const cell = v => Math.floor(v / 3);
  const key = (i, j) => i * 10000 + j;
  for (const bucket of kit._buckets.values()) for (const { g, m } of bucket) {
    if (!g.boundingBox) g.computeBoundingBox();
    const world = g.boundingBox.clone().applyMatrix4(m);
    const part = { world, box: g.boundingBox, inverse: m.clone().invert() };
    for (let x = cell(world.min.x); x <= cell(world.max.x); x++)
      for (let z = cell(world.min.z); z <= cell(world.max.z); z++) {
        const k = key(x, z);
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push(part);
      }
  }
  return p => bins.get(key(cell(p.x), cell(p.z)))?.some(q =>
    q.world.containsPoint(p) && q.box.containsPoint(temp.copy(p).applyMatrix4(q.inverse)));
}

function coverage(level, inside, sideZ) {
  const totals = { floor: 0, wall: 0, floorFight: 0, wallFight: 0 };
  const tags = new Map(), cells = [], p = new Vector3(), q = new Vector3();
  for (const face of level.faces) {
    if (!face.paintable) continue;
    const { n, origin, u, v, su, sv, block } = face;
    // Check the centre band from both sides, as in the two independent sweeps.
    if (sideZ * (origin.z + (u.z * su + v.z * sv) / 2) > 0.3) continue;
    const tag = level.blocks[block].tag;
    const row = tags.get(tag) || { area: 0, hidden: 0 };
    tags.set(tag, row);
    const side = n.y > 0.7 ? 'floor' : 'wall';
    const nx = Math.max(1, Math.round(su / 0.3)), ny = Math.max(1, Math.round(sv / 0.3));
    const area = su * sv / (nx * ny);
    row.area += su * sv;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      p.copy(origin).addScaledVector(u, (i + 0.5) * su / nx).addScaledVector(v, (j + 0.5) * sv / ny);
      const over = inside(q.copy(p).addScaledVector(n, 0.008));
      if (over) {
        // Ink cannot be applied to a face inside a different solid.
        q.copy(p).addScaledVector(n, 0.05);
        if (level.queryBlocks(q.x, q.z, q.x, q.z, cells).some(id => id !== block &&
          level.blocks[id].solid && level.pointInBlock(level.blocks[id], q))) continue;
      } else if (!inside(q.copy(p).addScaledVector(n, -0.008))) continue;
      row.hidden += area;
      totals[over ? side : side + 'Fight'] += area;
    }
  }
  const fail = [];
  for (const [tag, t] of tags)
    if (t.hidden >= 0.5 && t.hidden / t.area > 0.34) fail.push([tag, t.hidden / t.area]);
  for (const k of ['floorFight', 'wallFight']) if (totals[k] >= 0.05) fail.push([k, totals[k]]);
  return { totals, fail };
}

floorShader(MAP_LAYOUTS.halyard);
for (const id of ['breakwater', 'coral', 'switchback']) {
  const base = MAP_LAYOUTS[id], props = dressingFor(id);
  floorShader(base);
  for (const mode of ['turf', 'zones', 'tower', 'bazookarp', 'boss']) {
    const layout = layoutFor(base, mode), kit = new PropKit(null, { headless: true });
    const colliders = [];
    for (const it of props) if (inMode(it, mode)) colliders.push(...(kit.add(it.type, it)?.colliders || []));
    const level = new Level(layout, [...colliders, ...podColliders(layout)]);
    const key = variantKey(id, base, props, mode);
    const bake = JSON.parse(readFileSync(new URL('../../../assets/lightmaps/' + key + '.json', import.meta.url)));
    assert.ok(level.layoutLightmap(8, 2048));
    assert.equal(level.layoutHash, bake.hash, key);
    const inside = indexProps(kit);
    for (const side of [1, -1]) {
      const { totals, fail } = coverage(level, inside, side);
      console.log(id, mode, side === 1 ? 'A' : 'B', key, bake.hash, JSON.stringify(totals, (_, v) => typeof v === 'number' ? +v.toFixed(2) : v));
      assert.deepEqual(fail, [], id + ' ' + mode + ' ' + side);
    }
  }
}
