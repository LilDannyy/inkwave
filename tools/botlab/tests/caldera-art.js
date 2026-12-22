// Highmark Foundry art verification page test
(async () => {
  const out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info });
  const g = window.__inkwave, G = window.__G, L = G.level;
  const THREE = await import('three');
  const { PropKit } = await import('./src/world/props.js');
  const { dressingFor } = await import('./src/world/dressing.js');
  const { LAYOUT } = await import('./src/world/stages/caldera/layout.js');
  const { SURF } = await import('./src/world/stages/caldera/surfaces.js');
  const { LAVA } = await import('./src/world/stages/caldera/lava.js');
  const { inMode } = await import('./src/world/variants.js');
  // (acceptance review 1, blocker 1: the ghost checks ran on turf's placements whatever the level was) the placements of the
  // mode this level was built in — run it with MODE=turf, zones, tower, bazookarp and boss
  const MODE = (g.match && g.match.mode) || 'turf';

  // 1. Headless PropKit build - no colliders
  const kit = new PropKit(null, { headless: true });
  let cols = 0, n = 0, types = new Set();
  const placements = dressingFor('caldera');
  for (const it of placements) {
    const r = kit.add(it.type, it);
    cols += r.colliders.length;
    n++;
    types.add(it.type);
  }
  R('dressing adds no colliders (visual only)', n > 0 && cols === 0, { placements: n, types: types.size, colliders: cols });

  // 2. Mid Pour Floor clearance: nothing visual below 7.0 m in the open center
  // open center: |x| < 3.6 and |z| < 1.15
  let midBelow7 = 0;
  const midCulprits = new Map();
  const sampleMid = [];
  const v3 = new THREE.Vector3();
  for (const it of placements) {
    const k2 = new PropKit(null, { headless: true });
    k2.add(it.type, it);
    for (const parts of k2._buckets.values()) {
      for (const p of parts) {
        const P = p.g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          v3.fromBufferAttribute(P, i).applyMatrix4(p.m);
          if (Math.abs(v3.x) < 3.6 && Math.abs(v3.z) < 1.15 && v3.y > 1.2 && v3.y < 7.0) {
            midBelow7++;
            midCulprits.set(it.type, (midCulprits.get(it.type) || 0) + 1);
            if (sampleMid.length < 5) sampleMid.push([it.type, +v3.x.toFixed(2), +v3.y.toFixed(2), +v3.z.toFixed(2)]);
          }
        }
      }
    }
  }
  R('open Pour Floor center is clear below 7.0 m (Tower Pond unblocked)', midBelow7 === 0, { verticesBelow7m: midBelow7, culprits: Object.fromEntries(midCulprits), sampleMid });

  // 3. Walkable tops ghost probe:
  // Walkable blocks: solid blocks that are not roofs, rails, or hidden
  const walkableBlocks = L.blocks.filter(b => b.solid && !b.roof && !b.rail && !b.hidden);
  const solidBlocks = L.blocks.filter(b => b.solid);

  const _d = new THREE.Vector3();
  const distToBlock = (b, x, y, z) => {
    _d.set(x - b.center.x, y - b.center.y, z - b.center.z);
    const u0 = _d.dot(b.axes[0]);
    const u1 = _d.dot(b.axes[1]);
    const u2 = _d.dot(b.axes[2]);
    const e0 = Math.max(0, Math.abs(u0) - b.half.x);
    const e1 = Math.max(0, Math.abs(u1) - b.half.y);
    const e2 = Math.max(0, Math.abs(u2) - b.half.z);
    return Math.hypot(e0, e1, e2);
  };

  const walkableTopUnder = (x, z, y) => {
    let best = -Infinity;
    for (const b of walkableBlocks) {
      _d.set(x - b.center.x, 0, z - b.center.z);
      const u0 = _d.dot(b.axes[0]);
      const u2 = _d.dot(b.axes[2]);
      if (Math.abs(u0) <= b.half.x + 0.05 && Math.abs(u2) <= b.half.z + 0.05) {
        const top = b.center.y + b.half.y;
        if (top <= y + 0.05 && top > best) {
          best = top;
        }
      }
    }
    return best;
  };

  let ghosts = 0, farthest = 0, atFarthest = null;
  const ghostCulprits = new Map();
  const lavaCulprits = new Map();
  const samplesByCulprit = new Map();
  const HIGH_MARK = LAVA.high;
  let lavaGhosts = 0;

  const { REGION_ALL, inPoly } = await import('./src/world/stages/caldera/geo.js');

  for (const it of placements) {
    if (!inMode(it, MODE)) continue;
    const k2 = new PropKit(null, { headless: true });
    k2.add(it.type, it);
    for (const [mat, parts] of k2._buckets.entries()) {
      for (const p of parts) {
        const P = p.g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          v3.fromBufferAttribute(P, i).applyMatrix4(p.m);
          // Check if inside lava region below HIGH + 0.3 off a block
          if (v3.y < HIGH_MARK + 0.3 && REGION_ALL.some(poly => inPoly(poly, v3.x, v3.z))) {
            let nearSolid = false;
            for (const b of solidBlocks) {
              if (distToBlock(b, v3.x, v3.y, v3.z) <= 0.085) {
                nearSolid = true;
                break;
              }
            }
            if (!nearSolid) {
              lavaGhosts++;
              lavaCulprits.set(it.type, (lavaCulprits.get(it.type) || 0) + 1);
            }
          }

          // Check if in player body space over walkable ground
          const gh = walkableTopUnder(v3.x, v3.z, v3.y);
          if (gh > -Infinity && v3.y > gh + 0.08 && v3.y < gh + 1.8) {
            let minDist = Infinity;
            let nearestTag = null;
            for (const b of solidBlocks) {
              const d = distToBlock(b, v3.x, v3.y, v3.z);
              if (d < minDist) {
                minDist = d;
                nearestTag = b.tag;
              }
              if (minDist <= 0.085) break;
            }
            if (minDist > 0.085) {
              ghosts++;
              ghostCulprits.set(it.type, (ghostCulprits.get(it.type) || 0) + 1);
              let arr = samplesByCulprit.get(it.type);
              if (!arr) { arr = []; samplesByCulprit.set(it.type, arr); }
              if (arr.length < 3) arr.push([+v3.x.toFixed(2), +v3.y.toFixed(2), +v3.z.toFixed(2), +minDist.toFixed(3), nearestTag]);
              if (minDist > farthest) {
                farthest = minDist;
                atFarthest = [+v3.x.toFixed(2), +v3.y.toFixed(2), +v3.z.toFixed(2), mat, it.type];
              }
            }
          }
        }
      }
    }
  }

  R('dressing vertices on walkable tops within 8.5 cm of solid faces', ghosts === 0, { ghosts, farthest: +farthest.toFixed(3), atFarthest, culprits: Object.fromEntries(ghostCulprits), samples: Object.fromEntries(samplesByCulprit) });
  R('no dressing vertices in lava below HIGH + 0.3 off solid blocks', lavaGhosts === 0, { lavaGhosts, culprits: Object.fromEntries(lavaCulprits) });
  // 3b. [b5-caldera] (fix round A3, review 3: the Organ step plates, grab handles and lookout lamp stood 17–21 cm proud with no
  // collider) the riders' look meshes (the Organs' columns, their foot-holds, handles and lamp) within 8.5 cm of a solid face,
  // at LOW and at HIGH (the meshes ride with their colliders)
  {
    const LvR = window.__inkwave.match?.lava, root = __G.lavaWorld?.look?.root, res = {};
    for (const lv of ['low', 'high']) {
      if (!LvR || !root) break;
      LvR.hold(lv); for (let i = 0; i < 3; i++) window.__inkwave.debug.step(1000 / 60);
      const rb = L.blocks.filter((b) => b && b.solid);
      let n = 0, bad = 0, far = 0, at = null; const by = {};
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (!o.isMesh || !/^lava:rider:/.test(o.parent?.name || '')) return;
        const P = o.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) {
          v3.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); n++;
          let md = Infinity; for (const b of rb) { const d = distToBlock(b, v3.x, v3.y, v3.z); if (d < md) md = d; if (md <= 0.085) break; }
          if (md > 0.085) { bad++; by[o.parent.name] = (by[o.parent.name] || 0) + 1; if (md > far) { far = md; at = [+v3.x.toFixed(2), +v3.y.toFixed(2), +v3.z.toFixed(2), o.parent.name]; } }
        }
      });
      res[lv] = { vertices: n, over85: bad, farthest: +far.toFixed(3), at, by };
    }
    LvR?.hold?.(null);
    R('the riders\' look meshes (Organ columns, foot-holds, handles, the lookout lamp) within 8.5 cm of a solid face, LOW and HIGH', !!res.low && !!res.high && res.low.vertices > 0 && !res.low.over85 && !res.high.over85, res);
  }

  // 4. Decor lamps: exactly 4 plinth lamps, none in lava or on roofs
  const lamps = LAYOUT.decor?.lamps || [];
  const badLamps = lamps.filter(([x, z]) => {
    // Check if on plinth: [-3, -14.5], [3, -14.5], [-3, -19.5], [3, -19.5]
    const onPlinth = (Math.abs(x) === 3.0 && (Math.abs(z + 14.5) < 0.1 || Math.abs(z + 19.5) < 0.1));
    return !onPlinth;
  });
  // (acceptance review 2: and in the level's own mode each built lamp stands on a lamp plinth's top — Boss Battle builds
  // none, so it builds no lamp)
  const built = (L.layout?.decor?.lamps || []).flatMap(([x, z]) => [[x, z], [-x, -z]]), bare = [];
  for (const [x, z] of built) { const gy = L.groundHeight(x, z, 50), on = L.blocks.find((b) => b.tag === 'lamp-plinth' && Math.abs(b.center.x - x) < 0.5 && Math.abs(b.center.z - z) < 0.5 && Math.abs(b.center.y + b.half.y - gy) < 0.02); if (!on) bare.push([x, z, +gy.toFixed(2)]); }
  const wantN = inMode({ notIn: 'boss' }, MODE) ? 8 : 0;
  R('decor lamps stand only on the 4 plinths (and their twins), in this mode on a plinth\'s top: ' + MODE, lamps.length === 4 && badLamps.length === 0 && built.length === wantN && !bare.length, { total: lamps.length, badLamps, mode: MODE, built: built.length, wantN, bare });

  // 5. Stage surfaces applied on blocks
  const usedPatterns = new Set(L.blocks.map(b => b.pattern));
  R('stage surfaces (tuff 70, basalt 71, glaze 72) carry the stage', [SURF.tuff, SURF.basalt, SURF.glaze].every(s => usedPatterns.has(s)), { SURF, used: Array.from(usedPatterns) });

  // 5b. [b5-caldera] (fix round A3, the lead's grants) paint:false on a drawn level piece only where granted: the nine blocks of
  // the acceptance phase (stone-crate, chain-bin, pattern-crates, two flask-stack blocks, mould-stack, ingot-stack,
  // ingot-pile, ingot-rack) and, by ruling 3, the two Tide Boards; the blockout's own cliffs (caldera-wall) as at 8082e99a;
  // a single non-inkable face (noPaint) only on the gauge machine house's two ends (ruling 3)
  {
    const GRANTED = new Set(['stone-crate', 'chain-bin', 'pattern-crates', 'flask-stack', 'mould-stack', 'ingot-stack', 'ingot-pile', 'ingot-rack', 'tide-board']);
    // [b5-caldera] (fix round A6.1) and the gauge post's buttress, the caldera wall carried to the post's corner: paint:false as
    // the wall it joins (inked, a squid would climb to its 5.7 m roof and step down onto the wall's tops)
    const BLOCKOUT = new Set(['caldera-wall', 'gauge-post-buttress']);
    const np = L.blocks.filter((b) => b && b.solid && !b.paint && !b.hidden && !b.grate && !b.rail && !b.dynamic && b.lavaRider == null);
    const byTag = {}; for (const b of np) byTag[b.tag || '#' + b.id] = (byTag[b.tag || '#' + b.id] || 0) + 1;
    const odd = Object.keys(byTag).filter((t) => !GRANTED.has(t) && !BLOCKOUT.has(t) && !/^karp-/.test(t));   // (karp-*: Bazookarp's own weir, gateposts and signs, its engine's pieces)
    const nf = L.blocks.filter((b) => b && b.noPaint && b.noPaint.length).map((b) => [b.tag || '#' + b.id, b.noPaint.length]);
    const nfOdd = nf.filter(([t, k]) => t !== 'gauge-machine-house' || k !== 2);
    const granted = np.filter((b) => GRANTED.has(b.tag)).length, wantG = MODE === 'boss' ? null : 11;
    R('paint:false only on the granted pieces (nine + the two Tide Boards) and the blockout\'s cliffs; noPaint only on the gauge machine house\'s two ends', !odd.length && !nfOdd.length, { byTag, odd, noPaintFaces: nf, granted, mode: MODE });
  }
  // 5c. [b5-caldera] (fix round A4, acceptance review 4: a stray line comment in layout.js swallowed the capstan's TAG_LOOK
  // entry, and it fell back to stack()'s cracked basalt) every object of the acceptance phase's looks wears its own surface:
  // each of these tags, where this mode builds it, is never the stage's rock (basalt / tuff) — the list is the test's own, so
  // an entry lost from the table fails here
  {
    const LOOKS = ['ladle-stand', 'ladle-cradle', 'valve-chest', 'vent-hood', 'slag-pot', 'mooring-bollard', 'chain-bollard', 'race-bollard', 'capstan',
      'drain-grates', 'drum-stack', 'cable-drum', 'stilling-drum', 'lamp-post-rack', 'gallery-lamp', 'gauge-post', 'ferry-castings', 'slump-hornito',
      'gauge-pier', 'socket-collar', 'tide-board', 'lamp-plinth', 'cairn', 'outcrop', 'terrace-parapet', 'ladle-parapet', 'gauge-post-parapet', 'gauge-post-buttress', 'urn',
      'sand-bin', 'casting-bed', 'moulding-floor', 'pattern-bay', 'surge-office', 'winch-house', 'gauge-machine-house', 'flask-stack', 'pattern-crates',
      'chain-bin', 'mould-stack'];
    const ROCK = new Set([SURF.basalt, SURF.tuff]), bad = {}, seen = {};
    for (const b of L.blocks) { if (!b || !LOOKS.includes(b.tag)) continue; seen[b.tag] = (seen[b.tag] || 0) + 1; if (ROCK.has(b.pattern)) bad[b.tag] = (bad[b.tag] || 0) + 1; }
    const capstan = L.blocks.filter((b) => b && b.tag === 'capstan').map((b) => [b.pattern, b.color]);
    R('every looked object wears its own surface, not the stage rock (the capstan among them: iron plate)', !Object.keys(bad).length && (MODE === 'boss' || capstan.length > 0), { bad, tags: Object.keys(seen).length, capstan, mode: MODE });
  }
  // 6. Coplanar lids and covered paintable faces (Review 2 probe)
  const coverParts = [];
  for (const it of dressingFor('caldera')) {
    if (!inMode(it, MODE)) continue;
    const k = new PropKit(null, { headless: true }); k.add(it.type, it);
    for (const ps of k._buckets.values()) for (const p of ps) {
      p.g.computeBoundingBox(); const inv = p.m.clone().invert(); const bb = p.g.boundingBox.clone();
      const wb = bb.clone().applyMatrix4(p.m); coverParts.push({ type: it.type, inv, bb, wb });
    }
  }
  const cv = new THREE.Vector3(), cw = new THREE.Vector3();
  const cInside = (pt) => {
    for (const q of coverParts) {
      if (!q.wb.containsPoint(pt)) continue;
      cw.copy(pt).applyMatrix4(q.inv);
      if (q.bb.containsPoint(cw)) return q.type;
    }
    return null;
  };
  const cS = 0.3; const cTot = { floorA: 0, floorCov: 0, floorFight: 0, wallA: 0, wallCov: 0, wallFight: 0 };
  const cByTag = {};
  for (const f of L.faces) {
    if (!f.paintable) continue; const b = L.blocks[f.block]; if (b.lavaRider != null) continue;
    const c = f.origin.clone().addScaledVector(f.u, f.su / 2).addScaledVector(f.v, f.sv / 2); if (c.z > 0.3) continue;
    const nu = Math.max(1, Math.round(f.su / cS)), nv = Math.max(1, Math.round(f.sv / cS)); const a = (f.su * f.sv) / (nu * nv);
    const floor = f.n.y > 0.7; const t = b.tag || '(untagged)';
    const r = cByTag[t] || (cByTag[t] = { floorCov: 0, floorFight: 0, wallCov: 0, wallFight: 0 });
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      cv.copy(f.origin).addScaledVector(f.u, (i + 0.5) * f.su / nu).addScaledVector(f.v, (j + 0.5) * f.sv / nv);
      const po = cv.clone().addScaledVector(f.n, 0.008), pi = cv.clone().addScaledVector(f.n, -0.008);
      const k = floor ? 'floor' : 'wall'; cTot[k + 'A'] += a;
      const o = cInside(po); if (o) { r[k + 'Cov'] += a; cTot[k + 'Cov'] += a; continue; }
      const ii = cInside(pi); if (ii) { r[k + 'Fight'] += a; cTot[k + 'Fight'] += a; }
    }
  }
  const rd = (x) => +x.toFixed(1);
  R('0 m² paintable floor coplanar with dressing (no z-fighting lids)', cTot.floorFight < 0.5, { floorFight: rd(cTot.floorFight), floorCov: rd(cTot.floorCov) });
  R('0 m² paintable wall coplanar with dressing (no z-fighting)', cTot.wallFight < 0.5 && cTot.wallCov < 600, { wallFight: rd(cTot.wallFight), wallCov: rd(cTot.wallCov) });

  // 7. [b5-caldera] (fix round A6.7, acceptance review 6: the smoke's billboards, then the lavafalls, were drawn by the
  // ambient-occlusion pass as solid shapes: dark squares in the sky, a dark band on the lava) every transparent or
  // non-depth-writing mesh or sprite that shows sits out that pass (its onBeforeRender draws nothing under
  // scene.overrideMaterial), but for the engine's own, by name, which every stage has. Points and lines the pass hides itself
  {
    const scene = G.scene || g.R.scene, fake = {};
    const ENGINE = /^(Environment\/SkyDome|FX\/FX_|decor\/(Group\/)?(spawnPad:barrier|lamps:glass)|squidkid:|lava\/lava:rider:)/;
    const scan = () => {
      const bad = []; let n = 0; const real = scene.overrideMaterial;
      scene.traverse((o) => {
        if (!(o.isMesh || o.isSprite)) return;
        const ms = [].concat(o.material); if (!ms.some((m) => m && (m.transparent || m.depthWrite === false))) return;
        const path = []; for (let q = o; q && q !== scene; q = q.parent) { if (!q.visible) return; path.unshift(q.name || q.type); }
        const at = path.join('/'); if (ENGINE.test(at)) return; n++;
        const dr = o.geometry.drawRange, c0 = dr.count; let drawn = true;
        scene.overrideMaterial = fake; try { o.onBeforeRender(g.R.renderer || G.renderer, scene, G.camera, o.geometry, ms[0], null); drawn = dr.count !== 0; } finally { scene.overrideMaterial = real; dr.count = c0; }
        if (drawn) bad.push(at);
      });
      return { n, bad };
    };
    const r = scan(), falls = []; scene.traverse((o) => { if (/^lava:fall\d/.test(o.name)) falls.push(o); });
    // (the check can fail: with a lavafall's guard taken off it names that lavafall)
    let trial = null; if (falls.length) { const f = falls[0], h = f.onBeforeRender; f.onBeforeRender = () => {}; trial = scan().bad; f.onBeforeRender = h; }
    R('no transparent mesh of the stage is drawn by the ambient-occlusion pass (dark squares); the lavafalls among them', r.n > 0 && !r.bad.length && falls.length === 2 && !!trial && trial.length === 1, { checked: r.n, drawn: r.bad.slice(0, 12), falls: falls.length, withoutItsGuard: trial });
  }

  return out;
})();
