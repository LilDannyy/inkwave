// Highmark Foundry — the stage's own far scenery (layout.env.backdrop; see src/world/environment.js).
// Gets the environment's SCENERY_KIT (+ THREE, bounds, runs, rnd, U, sceneryMaterial).
//
// DESIGN.md §5.5 & §5.6:
// - Near ring: caldera wall of organ-pipe basalt columns with strata bands, scree fans, fumaroles, power pylons along crest;
//   1977 collapse scar above each Slump (paler rock, rockfall fan).
// - North and south: company town on rim behind each Casting Hall (water tower, radio mast whose lamp blinks at dusk).
// - South-east (through Alpha's Spillway): outer mountain slope carrying glowing ribbon of lavafall down into canyon;
//   active cinder cone BELLOWS VENT at (230, 0, 150), scoria cone, glowing summit, drifting plume.
// - North-west (through Bravo's Spillway): outer slope falling to sea, ocean entry with white steam plume, black sand
//   cove, Cinder Isle ferry pier with ferry, distant Inkopolis skyline.
// - RULE 42: No view out of the arena shows void (bridge, horn steps, pads and outer ring).
import { G } from '../../../core/ctx.js';

const D_ = Math.PI / 180;
const DEG = D_;

// [b5-caldera] fix round A6.2: the lava running out through the Spillway gorges, drawn as the lake's (src/fx/lavaFx.js
// SURF_FS: the same crust, the same crimson-scarlet-white cracks between drifting plates, the weaker channels lifted the
// same way so it never out-shouts the ink; no orange band, so no team ink meets its own colour), the plates drawn out along
// the flow and borne down it, the crust thickening to its banks. aFlow = (m across from the middle, m out, half width)
function flowMaterial(THREE, uTime) {
  const lin = (h) => ({ value: new THREE.Color(h) });
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime, uCrA: lin('#3b1f1a'), uCrB: lin('#4a2219'), uS0: lin('#a3121a'), uS1: lin('#e0301e'), uS3: lin('#fff0c8') },
    fog: true,
    vertexShader: /* glsl */`attribute vec3 aFlow; varying vec3 vF;
#include <common>
#include <fog_pars_vertex>
void main() { vF = aFlow; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: /* glsl */`uniform float uTime; uniform vec3 uCrA, uCrB, uS0, uS1, uS3; varying vec3 vF;
#include <common>
#include <fog_pars_fragment>
float lh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 lh2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
float lvn(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(lh(i), lh(i + vec2(1.0, 0.0)), u.x), mix(lh(i + vec2(0.0, 1.0)), lh(i + vec2(1.0, 1.0)), u.x), u.y); }
vec2 plates(vec2 x) { vec2 n = floor(x), f = fract(x); float F1 = 8.0, F2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + 0.5 + 0.4 * sin(6.2831 * lh2(n + g)) - f; float d = dot(r, r); if (d < F1) { F2 = F1; F1 = d; } else if (d < F2) F2 = d; }
  return vec2(sqrt(F1), sqrt(F2)); }
void main() {
  float mid = 1.0 - smoothstep(0.35, 1.0, abs(vF.x) / vF.z);              // 1 down the middle, 0 at the banks
  vec2 p = vec2(vF.x, vF.y * 0.55 - uTime * 0.12);                        // (the plates stretched and borne along the flow)
  vec2 warp = vec2(lvn(p * 0.21), lvn(p * 0.21 - 5.3)) * 2.4 + vec2(lvn(p * 0.7 + 3.1), lvn(p * 0.7 - 1.7)) * 0.5;
  vec2 c1 = plates(p * 0.43 + warp * 0.8), c2 = plates(p * 1.2 + warp * 1.6);
  float e = c1.y - c1.x, e2 = c2.y - c2.x, px = fwidth(vF.y) + fwidth(vF.x), far = smoothstep(0.35, 1.6, px);
  float sw = 0.24 + 0.2 * mid;
  float seam = (1.0 - smoothstep(0.0, sw + px * 0.5, e)) * (0.75 + 0.25 * lvn(p * 0.9));
  seam = max(seam, (1.0 - smoothstep(0.0, sw * 0.35 + px * 0.6, e2)) * 0.45);
  seam = mix(seam, 0.3 + 0.25 * mid, far * 0.7);                          // (cracks finer than a pixel: their mean)
  float core = (1.0 - smoothstep(0.0, sw * 0.16 + px * 0.25, e)) * (1.0 - 0.6 * far);
  vec3 crust = mix(uCrA, uCrB, lvn(p * 1.3)) * (0.82 + 0.36 * lvn(p * 4.7)) * (0.7 + 0.3 * mid);
  vec3 hot = mix(uS0 * 0.55, uS1 * 0.9, smoothstep(0.35, 1.0, seam));
  hot = mix(hot, uS3 * 2.3, core * core * (0.22 + 0.26 * mid));
  float sm = smoothstep(0.05, 0.75, seam);
  vec3 col = mix(crust, hot * 0.95, sm);
  float mx = max(col.r, max(col.g, col.b)); col.g = mix(col.g, mx, 0.26 * sm); col.b = mix(col.b, mx, 0.13 * sm);
  gl_FragColor = vec4(col, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
}

export function buildBackdrop(kit, data = {}) {
  const { THREE, prep, box, cyl, sph, fbm, mulberry, sceneryMaterial, U } = kit;
  const rnd = mulberry(1931);
  const out = { static: [], plain: [], terrain: [], instances: [], objects: [] };
  const flowTime = { value: 0 };   // [b5-caldera] fix round A6.2 (the gorge flow's clock: out.animate)

  const C = (hex) => new THREE.Color(hex);
  // [b5-caldera] fix round A5 (acceptance review 5: the notch-edge sector's "sawtooth top" deep in the Spillway A gorge)
  // a sheet seen from both sides was indexed with both windings over the same vertices, so computeVertexNormals summed
  // each face with its own reverse and left every normal a near-zero remainder pointing anywhere (a ray from
  // caldera-wall.0.2: (0.14, −0.98, 0.15) beside (−0.12, 0.97, −0.22) on one face of the gorge sheet; the apron's long
  // slivers in the notch the same), and the shading broke up along their edges. Now one winding carries smooth normals and
  // a reversed copy carries them negated
  const twoSided = (geo) => {
    geo.computeVertexNormals();
    const back = geo.clone(), ix = Array.from(back.index.array);
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    back.setIndex(ix);
    const n = back.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] = -n[i];
    return [geo, back];
  };
  // the rim steps out to 96 m behind each hall's flank (−145…−115°, 35…65°). (acceptance review 1: as a hard step over one
  // sector its strata ribs ran radially across the step and read as a slab with a pale hopper hung under it) eased in and
  // out over 8° either side
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const BULGE = (a) => Math.max(sm(-153, -145, a) * (1 - sm(-115, -107, a)), sm(27, 35, a) * (1 - sm(65, 73, a)));

  // Colors (DESIGN §5.3):
  const K = {
    basaltBase: C('#26282e'),
    basaltDk: C('#383b42'),
    basalt: C('#50545c'),
    basaltLt: C('#6e737c'),
    tuffStrata: C('#968a78'),      // Warm amber-grey tuff stratum
    tuffLt: C('#b0a592'),
    scoriaStrata: C('#7a3026'),    // Rich iron-red oxidized scoria stratum
    scoriaRed: C('#8a2c20'),
    rimLit: C('#ffda8a'),          // Golden sunlit rim crest edge highlight
    rimWarm: C('#e8b66e'),
    scar1977: C('#8e867a'),
    scree: C('#464a52'),
    screeWarm: C('#584e44'),
    white: C('#f4f2ea'),
    verd: C('#7fb5a3'),
    iron: '#34383e',
    ironGreen: '#2f5a48',
    brick: C('#b88e68'),
    orange: C('#ff8a24'),
    gold: C('#ffd048'),
    lavaGlow: C('#ffaa30'),
    canyonLit: C('#df9e68'),
    sea: C('#1c2e38'),
    steam: C('#fff8ed'),
    steamWarm: C('#ffe6b8'),
    sand: C('#222428'),
    sulfur: C('#d8b840'),
  };

  // Helper: append geometry with vertex color
  function addGeo(bucket, geo, col) {
    if (!geo) return;
    const g = geo.isBufferGeometry ? geo : prep(geo);
    if (col && !g.attributes.color) {
      const c = col.isColor ? col : new THREE.Color(col);
      const pos = g.attributes.position;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    }
    bucket.push(g.index ? g : prep(g));
  }

  // =========================================================================================================
  // 1. THE GREAT CRATER RIM (Inner Caldera Wall with Strata Bands & Lit Edge)
  // Encircles the arena at R ~ 82 to 110 m. Crest heights 12.0 to 15.5 m so the open sky dome fills 35-45%
  // of the upper frame from eye level and hero cameras.
  // Breaks open at the two Spillway breaches: SE (around -45° to -75°) and NW (around 105° to 135°).
  // =========================================================================================================
  {
    const sectors = 96;
    // Radial distances for rim wall
    const getRimR = (aDeg, rad) => {
      const rx = 82.0, rz = 108.0;
      let r = 1.0 / Math.sqrt((Math.cos(rad) / rx) ** 2 + (Math.sin(rad) / rz) ** 2);
      r += BULGE(aDeg) * Math.max(0, 96.0 - r);
      return r + (rnd() - 0.5) * 3.0;
    };

    // Strata levels from deep base up to crest
    // [yRel, col, rOffset]
    const rimPos = [], rimCols = [], rimIdx = [];
    const wallThick = 6.0;

    for (let si = 0; si < sectors; si++) {
      const aDeg = (si / sectors) * 360 - 180;
      const rad = aDeg * D_;
      const inSpillAlpha = aDeg > -76 && aDeg < -40;
      const inSpillBravo = aDeg > 104 && aDeg < 140;
      const isScar = (aDeg > -175 && aDeg < -145) || (aDeg > 5 && aDeg < 35);

      // Craggy faceted rockwork displacement: columnar jointing & radial noise
      const rockNoise = fbm(Math.cos(rad) * 3.2, Math.sin(rad) * 3.2, 3) * 4.2;
      const facetNoise = Math.sin(si * 12) * 1.5;
      const rIn = getRimR(aDeg, rad) + rockNoise + facetNoise;
      const rOut = rIn + wallThick;

      // Crest height: lowered to keep sky open, higher at north/south heads
      let crestY = 12.5 + 2.5 * Math.cos(aDeg * 2 * D_) + (rnd() - 0.5) * 1.0;
      if (inSpillAlpha || inSpillBravo) {
        crestY = 4.8 + (rnd() - 0.5) * 1.2; // Spillway drop
      } else {
        // [b5-caldera] (fix round A3, review 3: the rim's cut end into the Spillway gorge was square) the crest rounds down into
        // the gorge over the 12° either side of the notch (a smoothstep shoulder), so the rim ends in a rolled spur
        const dA = Math.min(Math.abs(aDeg + 76), Math.abs(aDeg + 40), Math.abs(aDeg - 104), Math.abs(aDeg - 140));
        if (dA < 12) { const t = dA / 12, k = t * t * (3 - 2 * t); crestY = 4.8 + (crestY - 4.8) * (0.35 + 0.65 * k); }
      }

      // 7 strata height tiers with rich distinct rockwork coloring
      const tiers = [
        { y: -32.0, col: K.basaltBase },                        // Sub-crater base (seals Rule 42)
        // [b5-caldera] fix round A4 (acceptance review 4: through the Spillway's notch, under the strata, the wall's deep foot
        // read as a flat navy band of facets — one base colour from −32 to −7) three deep beds under the two of round A3
        { y: -25.0, col: isScar ? K.tuffLt : K.tuffStrata },
        { y: -19.0, col: K.basalt },
        { y: -13.0, col: isScar ? K.scoriaStrata : K.scoriaRed },
        // [b5-caldera] (fix round A3, review 3: the smooth dark band under the strata, terrace-parapet.1.0 — its ray meets this
        // wall 76 m out at y −9 … +1, all one basalt-base colour) two more beds down to the lava: a tuff bed and a basalt bed
        { y: -7.0,  col: isScar ? K.tuffLt : K.tuffStrata },
        { y: -4.5,  col: K.basalt },
        { y: -2.0,  col: isScar ? K.scar1977 : K.basaltDk },    // Foot above scree
        // [b5-caldera] (acceptance review 2: under the strata the wall was a wide smooth band) two more beds down the foot
        { y: crestY * 0.1, col: isScar ? K.tuffLt : K.tuffStrata },
        { y: crestY * 0.18, col: isScar ? K.scar1977 : K.basaltDk },
        { y: crestY * 0.28, col: isScar ? K.tuffLt : K.tuffStrata }, // Tuff strata band
        { y: crestY * 0.48, col: K.basalt },                    // Dark basalt band
        { y: crestY * 0.72, col: isScar ? K.scoriaStrata : K.scoriaRed }, // Scoria strata band
        { y: crestY * 0.90, col: K.basaltLt },                  // Upper basalt
        { y: crestY,        col: K.rimLit },                    // Lit rim crest edge!
      ];

      // Inner face vertices ((acceptance polish 4) strata in relief: the hard basalt bands stand out as ledges, the soft
      // tuff and scoria recede, each band's edge wanders — the inner wall was a smooth stack of colour bands)
      // (acceptance polish 4b: at eye level that relief was a gentle bulge on a 90 m wall; every band now ends in a rib — the
      // band's face rises to just under it, the rib juts LEDGE m (its underside a dark shade line), and its top is the bed's own
      // shelf (lit by the sun alone) stepping back to the next band — so each stratum reads as a hard bed with a shadow under it. The band faces
      // themselves stay near vertical: an overhanging face read as grey slabs hung on the wall in the day card)
      const STRATA_OFF = [0, 0.4, -0.3, 0.5, 0.5, -0.3, -0.4, 0.6, -0.5, 1.1, -1.0, 0.8, -0.8, 0];   // [b5-caldera] fix round A4: 14 tiers
      const LEDGE = [0, 0.8, 0.7, 0.9, 0.8, 0.7, 0.7, 0.9, 0.8, 1.2, 0.9, 1.1, 0.7, 0];
      const cos = Math.cos(rad), sin = Math.sin(rad);
      for (let ti = 0; ti < tiers.length; ti++) {
        const { y, col } = tiers[ti];
        const rr = rIn + STRATA_OFF[ti] * (1.0 + 0.6 * (fbm(si * 0.21, ti * 1.7, 2) - 0.5)) + (ti > 0 && ti < tiers.length - 1 ? (rnd() - 0.5) * 0.7 : 0);
        const yy = ti > 1 && ti < tiers.length - 1 ? y + (fbm(si * 0.17, ti * 3.1, 2) - 0.5) * 1.2 : y;
        if (ti > 0 && ti < tiers.length - 1) {
          const lip = LEDGE[ti] * (0.75 + 0.5 * fbm(si * 0.29, ti * 2.3, 2)), prev = tiers[ti - 1].col;
          rimPos.push(rr * cos, yy - 0.3, rr * sin);                         // the band below, up to under the rib
          rimCols.push(prev.r, prev.g, prev.b);
          rimPos.push((rr - lip) * cos, yy, (rr - lip) * sin);                // the rib's edge (its underside: the shade line)
          rimCols.push(prev.r * 0.62, prev.g * 0.62, prev.b * 0.62);
          rimPos.push(rr * cos, yy + 0.3 + 0.2 * fbm(si * 0.41, ti, 2), rr * sin);   // its top: a lit, dusty shelf
          rimCols.push(Math.min(1, prev.r * 1.08), Math.min(1, prev.g * 1.08), Math.min(1, prev.b * 1.06));   // (the bed's own rock: a differently coloured shelf read as a loose slab)
        } else {
          rimPos.push(rr * cos, yy, rr * sin);
          rimCols.push(col.r, col.g, col.b);
        }
      }
      // Outer face / crest top vertices
      for (let ti = 0; ti < tiers.length; ti++) {
        const { y, col } = tiers[ti];
        rimPos.push(rOut * cos, y, rOut * sin);
        const outCol = ti === tiers.length - 1 ? K.rimWarm : col;
        rimCols.push(outCol.r, outCol.g, outCol.b);
      }
    }

    const nTiers = 14, nIn = 3 * nTiers - 4;   // [b5-caldera] fix round A4: 14 (three deep beds)   // [b5-caldera] (9: two more beds; fix round A3: 11, two more down to the lava)   // (inner: base, under-rib / rib edge / shelf per band, crest; outer: one per tier)
    const vPerSec = nIn + nTiers;
    for (let si = 0; si < sectors; si++) {
      const nextS = (si + 1) % sectors;
      const s0 = si * vPerSec;
      const s1 = nextS * vPerSec;

      // Inner cliff face quads
      for (let ti = 0; ti + 1 < nIn; ti++) {
        const i00 = s0 + ti, i01 = s0 + ti + 1;
        const i10 = s1 + ti, i11 = s1 + ti + 1;
        rimIdx.push(i00, i10, i01, i10, i11, i01);
      }
      // Top crest surface quad
      const topIn0 = s0 + nIn - 1, topOut0 = s0 + vPerSec - 1;
      const topIn1 = s1 + nIn - 1, topOut1 = s1 + vPerSec - 1;
      rimIdx.push(topIn0, topOut0, topIn1, topOut0, topOut1, topIn1);
    }

    const rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
    rimGeo.setAttribute('color', new THREE.Float32BufferAttribute(rimCols, 3));
    rimGeo.setIndex(rimIdx);
    const rimFlat = rimGeo.toNonIndexed();
    rimFlat.computeVertexNormals();
    out.static.push(rimFlat);

    // =========================================================================================================
    // Scree fans along the foot of the crater rim
    // =========================================================================================================
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 360 - 180;
      const inSpillAlpha = a > -76 && a < -40;
      const inSpillBravo = a > 104 && a < 140;
      if (inSpillAlpha || inSpillBravo) continue;

      const rad = a * D_;
      const r = getRimR(a, rad) - 1.2;
      const cx = r * Math.cos(rad);
      const cz = r * Math.sin(rad);

      const screeR = 5.0 + rnd() * 4.5;
      const screeH = 4.0 + rnd() * 3.5;
      const warm = rnd() > 0.5;
      // (acceptance review 1: the scree were flat grey 7-sided pyramids standing free of the wall) a fan of talus seated
      // against the wall's foot: its apex up the face, its toe spread round into the crater floor, the slope concave, the
      // surface broken by noise, its colour graded (fresh pale rock high, dark weathered toe, scattered blocks)
      const NA = 12, NR = 6, pos = [], cols = [], idx = [];
      const inX = -Math.cos(rad), inZ = -Math.sin(rad), tX = -inZ, tZ = inX;   // inward (to the arena) and along the wall
      const ax = r * Math.cos(rad) - inX * 1.5, az = r * Math.sin(rad) - inZ * 1.5, ay = -1.5 + screeH;
      const base = warm ? K.screeWarm : K.scree, pale = K.basaltLt, dark = K.basaltBase;
      for (let j = 0; j <= NR; j++) {
        const t = j / NR;
        for (let k = 0; k <= NA; k++) {
          const ph = (k / NA - 0.5) * Math.PI * 0.95, rr = screeR * t;
          const n = fbm(cx * 0.3 + k * 0.7, cz * 0.3 + j * 0.9, 2) - 0.5;
          const x = ax + (inX * Math.cos(ph) + tX * Math.sin(ph)) * rr * (1 + 0.15 * n);
          const z = az + (inZ * Math.cos(ph) + tZ * Math.sin(ph)) * rr * (1 + 0.15 * n);
          const y = -1.5 + screeH * Math.pow(1 - t, 1.6) + n * 0.5 * t * (1 - t) * 4 - (Math.abs(ph) > 1.2 ? 0.4 : 0);
          pos.push(x, y, z);
          const blot = fbm(x * 0.9, z * 0.9, 2), c = base.clone().lerp(pale, Math.max(0, 0.45 - t) * 0.9).lerp(dark, Math.max(0, t - 0.6) * 0.8);
          if (blot > 0.62) c.lerp(pale, 0.35); else if (blot < 0.36) c.lerp(dark, 0.35);
          cols.push(c.r, c.g, c.b);
        }
      }
      for (let j = 0; j < NR; j++) for (let k = 0; k < NA; k++) { const a0 = j * (NA + 1) + k, a1 = a0 + 1, b0 = a0 + NA + 1, b1 = b0 + 1; idx.push(a0, b0, a1, a1, b0, b1); }
      const scG = new THREE.BufferGeometry();
      scG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      scG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      scG.setIndex(idx);
      const flat = scG.toNonIndexed(); flat.computeVertexNormals();
      out.plain.push(flat);
      for (let b = 0; b < 3; b++) {   // a few fallen blocks at the toe
        const ph = (rnd() - 0.5) * 2.2, rr = screeR * (0.75 + rnd() * 0.3), s = 0.5 + rnd() * 0.7;
        const bg = new THREE.DodecahedronGeometry(s, 0); bg.scale(1, 0.7, 1);
        bg.translate(ax + (inX * Math.cos(ph) + tX * Math.sin(ph)) * rr, -1.5 + s * 0.5, az + (inZ * Math.cos(ph) + tZ * Math.sin(ph)) * rr);
        addGeo(out.plain, bg, rnd() > 0.5 ? K.basaltDk : K.screeWarm);
      }
    }
  }

  // =========================================================================================================
  // 2. THE OUTER APRON & SPILLWAY GORGES (Seals Rule 42 without blocking sky)
  // Slopes gently DOWNWARD from the rim crest (y = 12-14 m) down to y = -15 m at r = 250 m and y = -35 m at r = 500 m.
  // =========================================================================================================
  {
    // [b5-caldera] fix round A6.2: the gorge's shape, one half's frame (see the sheet below). The Spillway's lip runs from
    // lat −8.4 to +16.7 at d ≈ 0-4: the flow leaves it as wide as the lip, narrows between the banks and bends
    const FLOW = {
      c: (d) => 4.1 - 7.5 * sm(2, 20, d) - 4.5 * sm(18, 40, d) + 9.0 * sm(42, 75, d),
      w: (d) => 12.6 - 4.6 * sm(1, 18, d) + 1.6 * Math.sin(d * 0.31) * sm(6, 14, d) + 3.0 * sm(40, 70, d),
      y: (d) => lerpAt([-4, 1, 3.5, 6, 14, 25, 45, 75, 120, 180], [-1.15, -1.25, -1.5, -2.6, -6.2, -10.4, -15.0, -21.0, -34.0, -52.0], d),
    };
    const lerpAt = (xs, ys, x) => { let i = 0; while (i < xs.length - 2 && x > xs[i + 1]) i++; const k = Math.min(1, Math.max(0, (x - xs[i]) / (xs[i + 1] - xs[i]))); return ys[i] + (ys[i + 1] - ys[i]) * k; };
    // the rock stands in beds, each a steep riser and a tread, drawn out along the flow: a section across the gorge at d on
    // one side (sd = ±1) is a row of points [b, h, bed]: b = m past the flow's ragged edge (< 0 in the flow), h = m over the
    // flow there. The mesh's columns run ALONG the beds' edges (a plain grid cut every edge into teeth). bed: the riser's
    // number, −1 a tread
    const RISE = [1.3, 1.9, 1.0, 1.9, 1.2, 1.5];
    const edgeAt = (sd, d) => FLOW.w(d) + (fbm(d * 0.42 + 11, sd * 5.3 + 7, 2) - 0.5) * 3.6 * sm(3, 9, d);
    // [b5-caldera] fix round A6.7 (acceptance review 6: from yard.0.0 and caldera-wall.0.2 by day single risers read as patches)
    // the flow's edge is ragged, and every bed carried its raggedness on up the bank, with widths of its own that changed
    // every few metres: a bed showed as short square-ended pieces between its neighbours' bulges. The beds now wander
    // slowly, over tens of metres, and shed the edge's raggedness within 5 m of it, so each runs on through the view
    const shed = (sd, d, b) => (FLOW.w(d) - 1.6 * Math.sin(d * 0.31) * sm(6, 14, d) - edgeAt(sd, d)) * sm(0.4, 5.5, b);
    const section = (sd, d, room) => {
      const out0 = sm(5, 26, d), k0 = Math.min(1, room / 21), rows = [[-9, -1.3, -1], [-2, -1.1, -1], [-0.05, -0.35, -1], [0.12, 0.3, 0]];
      let b = 0.9 + 0.9 * fbm(d * 0.35, sd * 3 + 1, 2), h = 0.4;
      for (let k = 0; k < RISE.length; k++) {
        const run = 0.35 + 0.5 * fbm(d * 0.09 + k * 7, sd + 2, 2), tread = 0.9 + 3.0 * fbm(d * 0.05 + k * 5.7, sd * 2 + 4, 2);
        const rise = 0.85 * RISE[k] * (0.7 + 0.6 * fbm(d * 0.07 + k * 9.1, sd * 4 + 3, 2)) * out0;
        rows.push([b, h, -1]); b += run; h += rise; rows.push([b, h, k + 1]);
        rows.push([b + tread * 0.5, h + (0.1 + 0.3 * (fbm(d * 0.2 + k * 3.3, sd + 9, 2) - 0.4)) * out0, -1]);
        b += tread; h += 0.12 * out0;
      }
      for (let k = 0; k < 5; k++) { const e = k / 4; rows.push([b + (Math.max(b + 1, 21) - b) * 0.35 * e + 40 * e * e, h + 2.4 * (fbm(d * 0.13 + 5, sd * 6 + k * 1.7, 3) - 0.45) * out0, -1]); }
      return rows.map(([bb, hh, bed]) => {
        const b1 = bb > 0 ? Math.min(room, bb * k0 + shed(sd, d, bb * k0)) : bb, y0 = FLOW.y(d);
        // (at the mouth the rock stays under the arena's foot, as the old sheet did: 0.2 at the inner edge to −1.2 at 4 m)
        return [b1, y0 + hh + (bb > 0 ? (1 - out0) * sm(0, 3, bb) * (d < 0 ? 1.0 : 0.8 * (1 - d / 27)) : 0), bed];
      });
    };
    // the colour of a face of the gorge's rock: its bed's (their edges wandering), and by the flow, lit by it
    const RUST = C('#6b3425'), TUFF = K.basalt.clone().lerp(K.tuffStrata, 0.6), EMBER = C('#54241a');
    const BED = 1.9, BEDS = [K.basaltBase, K.basaltDk, TUFF, K.basalt, RUST, K.basaltDk, K.basalt, TUFF];
    const RISERS = [K.basaltDk, K.basaltDk, TUFF, K.basaltDk, RUST, TUFF, K.basalt], SCREE = K.basaltDk.clone().lerp(K.scree, 0.5);
    const bedCol = (u, v, h) => {   // (h: over the bottom bed's foot)
      const k = (h + 0.5 * (fbm(u * 0.12 + 7, v * 0.12, 2) - 0.5)) / BED + 0.12, i = Math.max(0, Math.floor(k));
      return BEDS[i % BEDS.length].clone().multiplyScalar(0.66 + 0.24 * fbm(u * 0.7, v * 0.7 + 4, 2));
    };
    // (a flat-shaded, unindexed copy of an indexed sheet, coloured face by face: colOf(its three indices, its mean y, its number) = its corners' colours)
    const faceted = (pos, ix, colOf) => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
      const n = g.toNonIndexed(); n.computeVertexNormals();
      const P = n.attributes.position.array, col = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 9) {
        const cs = colOf(ix.slice(i / 3, i / 3 + 3), (P[i + 1] + P[i + 4] + P[i + 7]) / 3, i / 9);
        for (let k = 0; k < 3; k++) { col[i + k * 3] = cs[k].r; col[i + k * 3 + 1] = cs[k].g; col[i + k * 3 + 2] = cs[k].b; }
      }
      n.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return n;
    };
    const flowPos = [], flowUv = [], flowIdx = [];
    for (const s of [1, -1]) {
      const p0 = [s * -14.0, s * -44.0], p1 = [s * 30.0, s * -22.0];
      const dx = p1[0] - p0[0], dz = p1[1] - p0[1], len = Math.hypot(dx, dz);
      // [b5-caldera] fix round A5 (acceptance review 5: "a flat sky-blue apron plane" into the Spillway A gorge from
      // caldera-wall.0.2 and ladle-road.0.1 — at the sweep's own 70° horizontal field of view the light blue meets no mesh
      // at all: it is the sky dome through a void beyond this sheet's edge) the normal was the same vector for both
      // gorges, (−0.447, 0.894): outward for Spillway B's sheet but INWARD for A's, which ran from the gorge's mouth down
      // under the arena and left the gorge itself open to the sky. Each sheet now runs outward, A the mirror of B
      const nx = dz / len, nz = -dx / len;   // (was (dz / len) * −s, (−dx / len) * −s: the same vector for both)
      // [b5-caldera] fix round A6.2 (the lead: from caldera-wall.0.2 the closed gorge was "one flat orange gradient" — 10
      // columns of vertex colour, gold through orange to basalt, over a plane) the gorge in two pieces: its rock, a
      // facetted sheet on each side of the flow, in beds that step up from its edge, dipping under it, and the flow
      // itself (flowGeo, the lava's own crust and lit cracks). lat = metres along the mouth line from its middle, d = metres
      // out from it; the noise is read in (lat, d), so the two gorges stay each other's turn
      const mx = (p0[0] + p1[0]) / 2, mz = (p0[1] + p1[1]) / 2, tx = dx / len, tz = dz / len;
      const at = (lat, d) => [mx + tx * lat + nx * d, mz + tz * lat + nz * d];
      const DS = [-4, -1.5, 1, 2.5, 4, 5.2, 6.4, 7.6, 8.8, 10, 11.3, 12.6, 14, 15.4, 16.8, 18.3, 19.8, 21.4, 23, 24.8, 26.6, 28.6, 30.6, 33, 35.5, 38, 41, 44, 48, 52, 57, 63, 70, 78, 90, 120, 180];
      for (const sd of [1, -1]) {
        const gPos = [], gB = [], gBed = [], gIdx = [];
        for (const d of DS) {
          const e0 = edgeAt(sd, d), room = (len / 2) * (1 + Math.max(0, d) * 0.018) - e0 - sd * FLOW.c(d);
          for (const [b, y, bed] of section(sd, d, room)) { const [x, z] = at(FLOW.c(d) + sd * (e0 + b), d); gPos.push(x, y, z); gB.push(b); gBed.push(bed); }
        }
        const NC = gB.length / DS.length;
        for (let di = 0; di + 1 < DS.length; di++) for (let u = 0; u + 1 < NC; u++) {
          const i00 = di * NC + u, i01 = i00 + 1, i10 = i00 + NC, i11 = i10 + 1;
          if (sd > 0) gIdx.push(i00, i01, i10, i01, i11, i10); else gIdx.push(i00, i10, i01, i01, i10, i11);
        }
        out.plain.push(faceted(gPos, gIdx, (ix, y, f) => {
          const q = f >> 1, u = q % (NC - 1), di = Math.floor(q / (NC - 1)), bed = gBed[u + 1];   // (the quad's: its outer column's)
          const c = (bed >= 0 ? RISERS[bed] : u > NC - 6 ? BEDS[Math.max(0, Math.floor((y - FLOW.y(DS[di]) + fbm(di * 0.3, u, 2)) / 1.1)) % BEDS.length] : SCREE).clone().multiplyScalar(bed >= 0 ? 0.8 + 0.18 * fbm(di * 0.25 + u * 3.1, sd * 2 + u * 1.7, 2) : 0.62 + 0.34 * fbm(di * 0.9 + u * 3.1, sd * 2 + u * 1.7, 2));
          return ix.map((i) => c.clone().lerp(EMBER, 0.85 * (1 - sm(0, 2.6, Math.max(0, gB[i])))));
        }));
      }
      // the flow: a strip down the middle, its edges under the rock of the banks
      const fPos = [], fUv = [], fIdx = [], NF = 13, base = flowPos.length / 3;
      for (const d of DS) { if (d > 90) break; for (let i = 0; i < NF; i++) {
        const v = (i / (NF - 1)) * 2 - 1, lat = FLOW.c(d) + v * (FLOW.w(d) + 2.5), [x, z] = at(lat, d);
        fPos.push(x, FLOW.y(d) + 0.12 * (1 - v * v), z); fUv.push(lat - FLOW.c(d), d, FLOW.w(d));
      } }
      const nD = fPos.length / 3 / NF;
      for (let di = 0; di + 1 < nD; di++) for (let u = 0; u + 1 < NF; u++) { const i00 = base + di * NF + u; fIdx.push(i00, i00 + 1, i00 + NF, i00 + 1, i00 + NF + 1, i00 + NF); }
      flowPos.push(...fPos); flowUv.push(...fUv); flowIdx.push(...fIdx);
    }
    {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(flowPos, 3));
      g.setAttribute('aFlow', new THREE.Float32BufferAttribute(flowUv, 3));
      g.setIndex(flowIdx);
      g.computeVertexNormals();   // (the shader reads none; the ambient occlusion's depth / normal pass does: without them the lake over it went dark)
      const m = new THREE.Mesh(g, flowMaterial(THREE, flowTime)); m.name = 'CalderaGorgeFlow';
      out.objects.push(m);
    }

    // [b5-caldera] (acceptance review 2: past each Spillway's cut the far view was an empty, flat horizon) a second ridge across
    // each gorge's far view, 270–340 m out: a broken basalt skyline 15–45 m up, lower in its middle where the gorge runs out
    // (behind the rim everywhere but through the Spillway's notch: from the arena the crest stands higher in the sky)
    for (const c of [-58, 122]) {
      const N = 48, pos = [], cols = [], idx = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, a = (c - 42 + 84 * u) * D_, r = 270 + 70 * fbm(u * 4.1 + c * 0.01, 2.3, 2);
        const notch = 1 - 0.35 * Math.exp(-(((u - 0.5) / 0.15) ** 2));
        const top = (20 + 22 * fbm(u * 6.7 + c * 0.013, 1.7, 3) + 4 * Math.sin(u * 53 + c)) * notch;
        const x = r * Math.cos(a), z = r * Math.sin(a), sh = fbm(u * 11, 0.7, 2);
        pos.push(x, -45, z, x, top * 0.55, z, x * 1.01, top, z * 1.01);
        const lo = K.basaltBase, mid = K.basaltDk, hi = K.basalt;
        cols.push(lo.r, lo.g, lo.b, mid.r * (0.9 + 0.2 * sh), mid.g * (0.9 + 0.2 * sh), mid.b * (0.9 + 0.2 * sh), hi.r, hi.g, hi.b);
      }
      for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) {
        const a0 = i * 3 + k, a1 = a0 + 1, b0 = a0 + 3, b1 = b0 + 1;
        idx.push(a0, b0, a1, a1, b0, b1, a0, a1, b0, a1, b1, b0);   // (both sides: seen from the arena, whichever way it winds)
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      rg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      rg.setIndex(idx);
      const rf = rg.toNonIndexed(); rf.computeVertexNormals();
      out.plain.push(rf);
    }

    // Outer apron: strictly descends outward to keep the sky dome wide open!
    const ringFactors = [-0.12, 0, 0.15, 0.35, 0.65, 1.2, 2.2, 3.8, 6.0];   // (the skirt steep: it stays behind the rim's face)
    const maxRf = ringFactors[ringFactors.length - 1];
    const sectors = 48;
    const pos = [], cols = [], idx = [];

    const getR0 = (aDeg, rad) => {
      const inSpillA = aDeg > -76 && aDeg < -40;
      const inSpillB = aDeg > 104 && aDeg < 140;
      // [b5-caldera] fix round A4 (acceptance review 4: "the rim's rounded end at each Spillway gorge reads as a plain dark
      // spike from the bridge" — a ray at it meets THIS apron, not the rim: its first ring stood at r 36 in the notch's
      // sectors and at the rim's back, ~130 m, in the next sector, and the quad between them was a 95 m sliver standing up
      // from the gorge's mouth to the crest's height, in front of the rim) a notch sector at the notch's edge (within 8°)
      // starts where its rim neighbour does: the sliver now lies behind the rim wall, and the gorge's mouth opens one
      // sector in
      const dE = Math.min(Math.abs(aDeg + 76), Math.abs(aDeg + 40), Math.abs(aDeg - 104), Math.abs(aDeg - 140));
      if ((inSpillA || inSpillB) && dE >= 8) return 36.0;
      const rx = 82.0, rz = 108.0;
      let rRim = 1.0 / Math.sqrt((Math.cos(rad) / rx) ** 2 + (Math.sin(rad) / rz) ** 2);
      rRim += BULGE(aDeg) * Math.max(0, 96.0 - rRim);
      // (acceptance review 1, the "hopper": the rim's inner face wanders up to ~7 m out of rRim (rock and facet noise) and its
      // wall is 6 m thick, so an apron starting 6 m out stood inside the wall and its skirt — sloping up from under the arena
      // to the crest — came through the inner face under the lip as a pale inverted wedge) it starts past the wall's back
      return rRim + 14.0;
    };

    const getHeight = (r, aDeg, r0) => {
      if (r < r0) {
        return -28.0; // Floor skirt sealing any downward dip
      }
      const inSpillA = aDeg > -80 && aDeg < -35;
      const inSpillB = aDeg > 100 && aDeg < 145;
      if (inSpillA || inSpillB) {
        const under = r0 === 36.0 ? 10.0 : 0;   // [b5-caldera] fix round A6.2: the open notch's spokes lie under the gorge's own sheet (4 m let the long edge to the next spoke cut up through the flow as a blade)
        if (r <= 48) return -2.0 - (r - 36) * 0.45 - under;
        return Math.max(-48.0, -8.0 - (r - 48) * 0.22 - under);
      }
      // Outer volcano slope: slopes gently downward from crest (12-14 m) down to -25 m on horizon
      const crestH = 12.0 + 2.5 * Math.cos(aDeg * 2 * D_);
      const distFromRim = r - r0;
      const falloff = Math.min(1.0, distFromRim / 240.0);
      // Gentle slope downward, never rises above crest!
      return Math.max(-32.0, crestH * (1.0 - falloff) - falloff * 24.0 + fbm(r * 0.012, aDeg * 0.025, 2) * 4.0);
    };

    const getColor = (r, aDeg, y) => {
      const inSpillA = aDeg > -78 && aDeg < -38;
      const inSpillB = aDeg > 102 && aDeg < 142;
      if (inSpillA || inSpillB) {
        // [b5-caldera] fix round A6.2 (the lead: the apron's trough in the notch was flat gold — a gold patch in the day card's
        // corner, the gold wedge at ladle-road.0.1's left edge) it is the gorge's rock now: the lava runs in the sheet above it
        return K.basaltDk;
      }
      // (acceptance review 1: the slopes either side of the notches read as smooth maroon planes) strata by height, each
      // bed's edge wandering, a tone that varies along it
      const n = fbm(r * 0.045, aDeg * 0.09, 2), yy = y + (n - 0.5) * 3.0;
      const c = (yy > 10.5 ? K.basaltLt : yy > 7.5 ? K.scoriaStrata : yy > 4.5 ? K.basalt : yy > 1.5 ? K.tuffStrata : yy > -3 ? K.basaltDk : K.basaltBase).clone();
      return c.multiplyScalar(0.86 + 0.28 * fbm(r * 0.11 + 3.1, aDeg * 0.23, 2));
    };

    for (let ri = 0; ri < ringFactors.length; ri++) {
      const rf = ringFactors[ri];
      for (let si = 0; si < sectors; si++) {
        const aDeg = (si / sectors) * 360 - 180;
        const rad = aDeg * D_;
        const r0 = getR0(aDeg, rad);
        let r;
        if (rf < 0) {
          r = Math.max(25.0, r0 * (1.0 + rf));
        } else {
          r = r0 + (rf / maxRf) * (520 - r0);
        }
        let y = getHeight(r, aDeg, r0);
        if (rf >= 0 && rf <= 1.2) y += (fbm(r * 0.08 + 7.3, aDeg * 0.15, 2) - 0.5) * 3.2;   // (review 1) broken rock, not planes
        const x = r * Math.cos(rad);
        const z = r * Math.sin(rad);
        pos.push(x, y, z);
        const c = getColor(r, aDeg, y);
        cols.push(c.r, c.g, c.b);
      }
    }

    const openSpoke = (si) => getR0((si / sectors) * 360 - 180, 0) === 36.0, s0 = (si) => (si < sectors / 2 ? 1 : -1);
    for (let ri = 0; ri + 1 < ringFactors.length; ri++) {
      for (let si = 0; si < sectors; si++) {
        const nextS = (si + 1) % sectors;
        const i00 = ri * sectors + si;
        const i01 = ri * sectors + nextS;
        const i10 = (ri + 1) * sectors + si;
        const i11 = (ri + 1) * sectors + nextS;
        // [b5-caldera] fix round A6.2: the notch's own quads (a spoke at r 36 either side) are up to 70 m wide, one flat tone
        // each (gold until now); they are the gorge's rock, so they get its beds: split fine, coloured face by face
        if (ri < 4 && (openSpoke(si) || openSpoke(nextS))) {
          const Q = [i00, i01, i10, i11].map((i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])), NU = 20, NV = ri === 0 ? 20 : 8, pp = [], ix = [];
          for (let v = 0; v <= NV; v++) for (let u = 0; u <= NU; u++) {
            const q = Q[0].clone().lerp(Q[1], u / NU).lerp(Q[2].clone().lerp(Q[3], u / NU), v / NV);
            const e = Math.min(u, NU - u, v, NV - v) > 0 ? 1.6 * (fbm(q.x * s0(si) * 0.2 + 5, q.z * s0(si) * 0.2 + q.y * 0.3, 3) - 0.5) : 0;   // (broken, but for its edges)
            pp.push(q.x + e * s0(si), q.y + e, q.z + e * s0(si));
          }
          for (let v = 0; v < NV; v++) for (let u = 0; u < NU; u++) { const a0 = v * (NU + 1) + u, b0 = a0 + NU + 1; ix.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0, a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }   // (both sides)
          out.plain.push(faceted(pp, ix, (f, y) => { const c = bedCol(pp[f[0] * 3] * s0(si), pp[f[0] * 3 + 2] * s0(si), y + 30); return [c, c, c]; }));
          continue;
        }
        idx.push(i00, i01, i10, i01, i11, i10);   // (the reverse: twoSided, above)
      }
    }

    const apronG = new THREE.BufferGeometry();
    apronG.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    apronG.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    apronG.setIndex(idx);
    out.plain.push(...twoSided(apronG));
  }

  // =========================================================================================================
  // 3. THE BELLOWS VENT (Active Cinder Cone at 230, 0, 150) & VOLCANIC SMOKE PLUMES
  // =========================================================================================================
  {
    const vx = 230, vz = 150, vy = -25, vh = 130;
    // (acceptance polish 4) the cone was a smooth 32-sided funnel: now 64 sectors × 22 rings, deep erosion flutes (gullies
    // between sharp ribs, 22 of them, wandering), stepped strata ledges and per-vertex rock noise, flat-shaded facets
    const nRings = 22, nSec = 64;
    const ventPos = [], ventCols = [], ventIdx = [];
    const ph = Array.from({ length: 22 }, () => rnd() * 6.28);

    // Outer flanks: from y = vy (r ~ 92 m) up to summit rim (r ~ 18 m at y = vy + vh)
    for (let ri = 0; ri <= nRings; ri++) {
      const u = ri / nRings;
      const y = vy + u * vh + (ri > 0 && ri < nRings ? (rnd() - 0.5) * 2.0 : 0);
      const baseR = 92.0 * (1.0 - u * 0.81) * (1.0 + 0.035 * Math.sin(u * 37.0));   // strata ledges

      let c;
      if (u < 0.2) c = K.basaltBase.clone().lerp(K.basaltDk, u * 5);
      else if (u < 0.45) c = K.basaltDk.clone().lerp(K.scoriaStrata, (u - 0.2) / 0.25);
      else if (u < 0.75) c = K.scoriaStrata.clone().lerp(K.scoriaRed, (u - 0.45) / 0.3);
      else if (u < 0.92) c = K.scoriaRed.clone().lerp(K.screeWarm, (u - 0.75) / 0.17);
      else c = K.sulfur.clone().lerp(K.rimLit, (u - 0.92) / 0.08);

      for (let si = 0; si < nSec; si++) {
        const a = (si / nSec) * Math.PI * 2;
        const wob = a + 0.12 * Math.sin(u * 9.0 + ph[si % 22]);
        const rib = Math.abs(Math.sin(wob * 11.0));                      // 22 ribs round the cone
        const gully = Math.pow(1.0 - rib, 3.0);                          // narrow, deep gullies between them
        const fl = (0.05 * Math.pow(rib, 0.4) - 0.09 * gully) * (1.0 - u * 0.5);
        const rough = (fbm(Math.cos(a) * 4.0 + u * 6.0, Math.sin(a) * 4.0 - u * 3.0, 3) - 0.5) * 0.06;
        const r = Math.max(12.0, baseR * (1.0 + fl + rough));
        const px = vx + r * Math.cos(a);
        const pz = vz + r * Math.sin(a);
        ventPos.push(px, y, pz);

        const noiseCol = (rnd() - 0.5) * 0.06 - gully * 0.07 + rib * 0.03;
        ventCols.push(
          Math.min(1, Math.max(0, c.r + noiseCol)),
          Math.min(1, Math.max(0, c.g + noiseCol)),
          Math.min(1, Math.max(0, c.b + noiseCol))
        );
      }
    }

    for (let ri = 0; ri < nRings; ri++) {
      for (let si = 0; si < nSec; si++) {
        const nextS = (si + 1) % nSec;
        const i00 = ri * nSec + si, i01 = ri * nSec + nextS;
        const i10 = (ri + 1) * nSec + si, i11 = (ri + 1) * nSec + nextS;
        ventIdx.push(i00, i01, i10, i01, i11, i10);
      }
    }

    // Inner crater bowl: descending from summit lip into glowing molten throat
    const throatRings = 4;
    const topOffset = (nRings + 1) * nSec;
    const rimY = vy + vh;
    for (let tri = 0; tri <= throatRings; tri++) {
      const tu = tri / throatRings;
      const ty = rimY - tu * 14.0;
      const tr = 17.5 * (1.0 - tu * 0.55);
      let tc;
      if (tu < 0.3) tc = K.scoriaStrata.clone().lerp(K.basaltDk, tu / 0.3);
      else if (tu < 0.7) tc = K.basaltDk.clone().lerp(K.orange, (tu - 0.3) / 0.4);
      else tc = K.orange.clone().lerp(K.gold, (tu - 0.7) / 0.3);

      for (let si = 0; si < nSec; si++) {
        const a = (si / nSec) * Math.PI * 2;
        const px = vx + tr * Math.cos(a);
        const pz = vz + tr * Math.sin(a);
        ventPos.push(px, ty, pz);
        ventCols.push(tc.r, tc.g, tc.b);
      }
    }

    for (let tri = 0; tri < throatRings; tri++) {
      for (let si = 0; si < nSec; si++) {
        const nextS = (si + 1) % nSec;
        const i00 = topOffset + tri * nSec + si, i01 = topOffset + tri * nSec + nextS;
        const i10 = topOffset + (tri + 1) * nSec + si, i11 = topOffset + (tri + 1) * nSec + nextS;
        ventIdx.push(i00, i10, i01, i01, i10, i11);
      }
    }

    const ventGeo = new THREE.BufferGeometry();
    ventGeo.setAttribute('position', new THREE.Float32BufferAttribute(ventPos, 3));
    ventGeo.setAttribute('color', new THREE.Float32BufferAttribute(ventCols, 3));
    ventGeo.setIndex(ventIdx);
    // Non-indexed flat normals ensure each faceted scoria strata step and fluting rib catches sunlight crisply
    const ventFlat = ventGeo.toNonIndexed();
    ventFlat.computeVertexNormals();
    out.plain.push(ventFlat);

    // Glowing incandescent throat bottom disc
    const coreG = new THREE.CylinderGeometry(8.0, 5.0, 3.0, 16);
    coreG.translate(vx, rimY - 14.0, vz);
    addGeo(out.static, coreG, K.gold);

    // (acceptance polish 4) the plume was opaque white low-poly balls: now layered translucent smoke — soft billboards
    // (one shared sprite material, a noisy radial puff drawn once on a canvas), warm-lit near the throat, steam-white in
    // the column, ash-grey where it shears off downwind, every layer seen through the next; the rim fumaroles the same
    if (typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128;
      const g2 = cv.getContext('2d'), img = g2.createImageData(128, 128);
      for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) {
        const x = (i - 63.5) / 63.5, y = (j - 63.5) / 63.5, d = Math.hypot(x, y);
        const n = fbm(i / 18, j / 18, 4), a2 = Math.max(0, 1 - d * (1.05 + 0.5 * (n - 0.5))) ** 1.6;
        const k = (j * 128 + i) * 4, v = 205 + 50 * n;
        img.data[k] = v; img.data[k + 1] = v; img.data[k + 2] = v; img.data[k + 3] = Math.round(255 * Math.min(1, a2 * (0.75 + 0.5 * n)));
      }
      g2.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      const smoke = new THREE.Group(); smoke.name = 'CalderaSmoke';
      const mats = new Map();
      const puff = (x, y, z, s, col, op) => {
        const key = col.getHexString() + '|' + op.toFixed(2);
        let m = mats.get(key);
        if (!m) { m = new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, opacity: op, depthWrite: false, fog: true }); mats.set(key, m); }
        const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s * (0.8 + rnd() * 0.3), 1); sp.material.rotation = rnd() * 6.28;
        // [b5-caldera] fix round A6.2: kept out of the ambient-occlusion depth / normal pass (as src/fx/lavaFx.js's surface is):
        // a billboard drawn there as a solid square left a dark square in the sky round each puff (b-point.1 by day and at
        // dusk). The geometry is every sprite's own shared one: put back at once
        sp.onBeforeRender = (r, s1, c1, gg) => { if (s1.overrideMaterial) gg.drawRange.count = 0; };
        sp.onAfterRender = (r, s1, c1, gg) => { gg.drawRange.count = Infinity; };
        smoke.add(sp);
      };
      for (let p = 0; p < 44; p++) {
        const u = p / 44;
        const px = vx - u * 135.0 + (rnd() - 0.5) * 22.0 * (0.4 + u);
        const py = vy + vh + 4.0 + u * 78.0 + (rnd() - 0.5) * 10.0;
        const pz = vz - u * 52.0 + (rnd() - 0.5) * 22.0 * (0.4 + u);
        const ps = 22.0 + u * 70.0 + rnd() * 14.0;
        let pCol;
        if (u < 0.1) pCol = K.orange.clone().lerp(K.steamWarm, u / 0.1);
        else if (u < 0.4) pCol = K.steamWarm.clone().lerp(K.steam, (u - 0.1) / 0.3);
        else if (u < 0.72) pCol = K.steam.clone().lerp(K.tuffLt, (u - 0.4) / 0.32);
        else pCol = K.tuffLt.clone().lerp(K.scree, (u - 0.72) / 0.28);
        puff(px, py, pz, ps, pCol, Math.round((0.62 - 0.32 * u) * 20) / 20);
      }
      for (const [fx, fz] of [[-65, -85], [75, 60], [-80, 45], [55, -95]]) {
        for (let s2 = 0; s2 < 6; s2++) {
          const u = s2 / 6;
          puff(fx + (rnd() - 0.5) * 6 + u * 6, 13.0 + u * 18.0, fz + (rnd() - 0.5) * 6, 7.0 + u * 14.0, K.steam, Math.round((0.5 - 0.35 * u) * 20) / 20);
        }
      }
      out.objects.push(smoke);
    }
  }

  // =========================================================================================================
  // 4. THE OCEAN & COAST (NW breach)
  // =========================================================================================================
  {
    const seaG = new THREE.PlaneGeometry(500, 500, 4, 4);
    seaG.rotateX(-Math.PI / 2);
    seaG.translate(-260, -48, 220);
    addGeo(out.plain, seaG, K.sea);

    // (acceptance review 1: the ocean entry's steam — six flat white balls far below — showed through the NW notch as a
    // pale "hopper" hung under the gorge's edge in the day card; it is gone)

    // Ferry pier and ferry
    const pierG = new THREE.BoxGeometry(12, 4, 60);
    pierG.translate(-190, -46, 175);
    addGeo(out.static, pierG, K.basalt);

    const ferryG = new THREE.BoxGeometry(10, 6, 28);
    ferryG.translate(-198, -44, 185);
    addGeo(out.static, ferryG, K.white);
    const ferryCabin = new THREE.BoxGeometry(7, 5, 14);
    ferryCabin.translate(-198, -39, 185);
    addGeo(out.static, ferryCabin, K.white);

    // Distant Inkopolis skyline silhouette
    for (let b = 0; b < 14; b++) {
      const bw = 14 + rnd() * 16, bh = 28 + rnd() * 50, bd = 14 + rnd() * 16;
      const bx = -340 - b * 18 + (rnd() - 0.5) * 20;
      const bz = 320 + b * 22;
      const towerG = new THREE.BoxGeometry(bw, bh, bd);
      towerG.translate(bx, -48 + bh / 2, bz);
      addGeo(out.static, towerG, C('#2e3644'));
    }
  }

  // =========================================================================================================
  // 5. THE WORKS ON THE RIM (behind the North and South Casting Halls)
  // (acceptance review 1, blockers 2 and the backdrop major) the sawtooth sheds, smelting stacks and the water tank that hung
  // 4.5–5.2 m up over the Spillway arm and the Slump (arch.js) are seated here, on the rim crest behind each hall, on a brick
  // undercroft that runs down into the crater wall (its foot far under the crest, so no floor of the arena sees under it):
  // brick bodies with windows and a sawtooth roof, brick stacks with iron bands, the tank on a trestle over a brick pad, the
  // radio mast. (The plain grey box that stood there — a foundation slab with a tank and a mast — is gone.)
  // =========================================================================================================
  {
    const BRK = C('#8b4a34'), BRKD = C('#5e3022'), STONE = C('#8c867c'), ROOF = C('#3d5a50'), ROOFD = C('#2a3e37');
    const WIN = C('#2a2622'), LIT = C('#ffcf8a'), IRONC = C(K.iron), TANK = C('#6a5038');
    const put = (g, x, y, z, ry, col, glow = 0) => { const q = prep(g, '#' + col.getHexString(), glow); q.rotateY(ry); q.translate(x, y, z); out.static.push(q); };
    for (const sz of [-1, 1]) {
      const zc = sz * 113.0, crest = 10.0;   // (the rim's crest at ±90°: 12.5 + 2.5·cos 180° = 10 ± 0.5)
      const ry = sz > 0 ? Math.PI : 0;       // the works face the arena
      const fz = (dz) => zc - sz * dz;       // dz > 0: toward the arena
      // the undercroft: a brick retaining wall with a stone coping, from deep in the rim up to the works' floor (crest + 1.2)
      put(new THREE.BoxGeometry(56, 22, 14), 0, crest + 1.2 - 11, zc, ry, BRKD);
      put(new THREE.BoxGeometry(56.6, 0.6, 14.6), 0, crest + 1.2, zc, ry, STONE);
      for (let i = -6; i <= 6; i++) put(new THREE.BoxGeometry(1.0, 9, 0.8), i * 4.5, crest + 1.2 - 4.8, fz(7.2), ry, BRK);   // buttresses
      // three sawtooth sheds
      for (const [x, w, hh] of [[-18, 13, 6.5], [-2, 14, 7.5], [14, 12, 6.0]]) {
        const y0 = crest + 1.5, d = 10;
        put(new THREE.BoxGeometry(w, hh, d), x, y0 + hh / 2, zc, ry, BRK);
        put(new THREE.BoxGeometry(w + 0.4, 0.5, d + 0.4), x, y0 + 0.25, zc, ry, STONE);          // plinth course
        put(new THREE.BoxGeometry(w + 0.5, 0.35, d + 0.5), x, y0 + hh - 0.1, zc, ry, STONE);     // cornice
        for (let k = -2; k <= 2; k++) put(new THREE.BoxGeometry(0.5, hh - 0.6, 0.3), x + k * w / 5, y0 + hh / 2, fz(d / 2 + 0.1), ry, BRKD);   // pilasters
        for (let k = -2; k < 2; k++) for (const wy of [hh * 0.35, hh * 0.7]) {
          const lit = (k + Math.round(wy)) % 3 === 0;
          put(new THREE.BoxGeometry(w / 5 - 1.2, 1.3, 0.2), x + (k + 0.5) * w / 5, y0 + wy, fz(d / 2 + 0.05), ry, lit ? LIT : WIN, lit ? 0.6 : 0);
          put(new THREE.BoxGeometry(w / 5 - 0.9, 0.18, 0.4), x + (k + 0.5) * w / 5, y0 + wy - 0.75, fz(d / 2 + 0.1), ry, STONE);   // sills
        }
        // the sawtooth roof: teeth running across the shed, each a steep glazed face and a long pitched slope
        const nT = 4, tw = d / nT;
        for (let t = 0; t < nT; t++) {
          const zt = zc + sz * (-d / 2 + (t + 0.5) * tw);
          const tooth = new THREE.CylinderGeometry(0.01, tw * 0.75, w, 3, 1);   // a triangular prism along x
          tooth.rotateZ(Math.PI / 2); tooth.rotateX(Math.PI / 6);
          put(tooth, x, y0 + hh + 0.75, zt, ry, t & 1 ? ROOF : ROOFD);
        }
      }
      // the stacks: brick, iron bands, a cap
      for (const x of [-10, 6, 21]) {
        put(new THREE.CylinderGeometry(0.9, 1.25, 17, 12), x, crest + 1.5 + 8.5, fz(-2), ry, BRK);
        for (const yy of [5, 9, 13, 16.3]) put(new THREE.CylinderGeometry(1.25 - yy * 0.02 + 0.06, 1.25 - yy * 0.02 + 0.06, 0.35, 12), x, crest + 1.5 + yy, fz(-2), ry, IRONC);
        put(new THREE.CylinderGeometry(1.15, 0.95, 0.8, 12), x, crest + 1.5 + 17.2, fz(-2), ry, IRONC);
      }
      // the water tank on its trestle, on a brick pad
      { const x = -25, y0 = crest + 1.5;
        put(new THREE.BoxGeometry(5.2, 1.2, 5.2), x, y0 + 0.6, zc, ry, BRK);
        for (const lx of [-1.8, 1.8]) for (const lz of [-1.8, 1.8]) put(new THREE.CylinderGeometry(0.16, 0.2, 5.5, 6), x + lx, y0 + 1.2 + 2.75, zc + lz, ry, IRONC);
        for (const lz of [-1.8, 1.8]) { const br = new THREE.BoxGeometry(5.0, 0.14, 0.14); br.rotateZ(0.8); put(br, x, y0 + 3.9, zc + lz, ry, IRONC); }
        put(new THREE.CylinderGeometry(2.6, 2.6, 0.3, 16), x, y0 + 6.85, zc, ry, IRONC);
        put(new THREE.CylinderGeometry(2.3, 2.3, 4.0, 16), x, y0 + 9.0, zc, ry, TANK);
        for (const yy of [7.6, 8.8, 10.0]) put(new THREE.CylinderGeometry(2.36, 2.36, 0.16, 16), x, y0 + yy, zc, ry, IRONC);
        put(new THREE.ConeGeometry(2.6, 1.6, 16), x, y0 + 11.8, zc, ry, ROOF); }
      // the radio mast: a tapering lattice of four legs
      { const x = 26, y0 = crest + 1.5, H = 22;
        for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const leg = new THREE.CylinderGeometry(0.08, 0.14, H, 5); leg.translate(0, H / 2, 0); leg.rotateZ(-lx * 0.035); leg.rotateX(lz * 0.035); put(leg, x + lx * 0.9, y0, zc + lz * 0.9, 0, IRONC); }
        for (let yy = 2; yy < H; yy += 2.5) { const sc = 1 - yy / H * 0.7; put(new THREE.BoxGeometry(1.9 * sc, 0.1, 1.9 * sc), x, y0 + yy, zc, 0, IRONC); }
        put(new THREE.SphereGeometry(0.3, 8, 6), x, y0 + H + 0.2, zc, 0, C('#ff4030'), 0.8); }
    }
  }

  // =========================================================================================================
  // 6. POWER PYLONS ALONG THE CREST
  // =========================================================================================================
  {
    const pylonAngles = [-150, -110, -30, 10, 50, 90, 160];
    const rx = 82.0, rz = 108.0;
    for (const a of pylonAngles) {
      const rad = a * D_;
      let pr = (1.0 / Math.sqrt((Math.cos(rad) / rx) ** 2 + (Math.sin(rad) / rz) ** 2)) + 3.0;
      if ((a > -145 && a < -115) || (a > 35 && a < 65)) pr = Math.max(pr, 98.0);
      const px = pr * Math.cos(rad);
      const pz = pr * Math.sin(rad);
      const crestH = 12.5 + 2.5 * Math.cos(a * 2 * D_);
      const pylonG = new THREE.BoxGeometry(1.4, 14.0, 1.4);
      pylonG.translate(px, crestH + 7.0, pz);
      addGeo(out.static, pylonG, C(K.iron));
      const crossG = new THREE.BoxGeometry(5.5, 0.5, 0.6);
      crossG.translate(px, crestH + 12.0, pz);
      addGeo(out.static, crossG, C(K.iron));
    }
  }

  // =========================================================================================================
  // 7. ANIMATION: Radio mast blinker, ash puff on surge
  // =========================================================================================================
  out.animate = (t) => {
    flowTime.value = t;
    const lava = G.match?.lava;
    const isRise = lava && lava.state && (lava.state() === 'rise' || lava.state() === 'warn-rise');
  };

  return out;
}
