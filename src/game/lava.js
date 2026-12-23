// Highmark Foundry's lava — the Bellows' breath: the stage module for LAYOUT.lava (the contract:
// tools/botlab/jobs/batch5/stages/caldera/ENGINE.md; the design: DESIGN.md §3–4; the registry: docs/STAGE-MODS.md).
//
// The lava is a set piece like the movers and the pods: its level is a pure function of the shared stage clock (the
// host's match clock every follower tracks), so nothing goes over the wire in a match beyond the painter's stage time
// on splats near it. The lake under it is VOID (no bed): every "no floor here" check in the engine already treats it as
// deadly. One horizontal surface over the region (LAYOUT.lava.region, drawn 0.5 m inside every bank) moves between LOW
// and HIGH on the mode's timetable, with a warning before every move:
//   • feet below L + 0.15 inside the region splat you (cause 'lava', the sea's rule: R.kill), a fall into a `falls`
//     polygon past a Spillway lip says 'lava' too (R.fallCause)
//   • the floors it covers are gone: once the surface is 0.05 m over a flat floor its collider is off (b.solid = false,
//     b.absent: groundHeight, shots, devices, shoves, bots and the audits see no floor — nobody can stand there anyway,
//     the kill height is 0.2 m lower) and back when it falls away; nothing inks under the surface (paint.setClip) and
//     ink is burned off as the surface climbs over it (paint.clearCells + an atlas band); cells always under LOW are
//     never turf (paint.retireCells)
//   • riders: the Pumice Race's sink stones (bare pumice, top = L + 0.45 while up, solid exactly while the shelf beside
//     them is deadly) and the Organ Pipes (hexagonal basalt floats whose tops are linear in L) — dynamic level blocks
//     (Level.addDynamic / moveDynamic) placed at the first playing frame; their tops carry anyone on them (the actor's
//     ground stick)
//   • devices it reaches are destroyed (the owner's 4 Hz sweep: the module-private walk of G.subs.items until the subs
//     package's G.deploy.crushIn lands — then S.crushIn({ where }, 'lava')); no device is placed under rising lava
//     (R.noPlace → G.level.noPlace); shots, bombs and thrown subs that reach it fizzle (R.under + R.fizzle: S.sink)
//   • bots: the nav graph is built at both rider poses and merged (W.buildNav, with the layout's explicit `steps` links
//     over every rider seam); A* checks each node's time window at the bot's arrival time (R.navEdge / R.navNode);
//     goals skip floor the lava reaches within 8 s; a bot on drowning floor (or a sinking stone) walks the precomputed
//     way out (R.botAct); `R.wet` makes every edge / water guard refuse drowning floor
//   • the HUD gauge chip, callouts, the personal line, the minimap layer, the Surge Gauge needles and beacons, bell /
//     siren / whistle (src/audio/sfx-lava.js), embers rising vs steam falling (src/fx/lavaFx.js)
import * as THREE from 'three';
import { G, emit, on } from '../core/ctx.js';
import { PLAYER, ZONES } from '../config.js';
import { registerStageMod, registerCause } from './stageMods.js';
import { NavGraph } from './nav.js';
import { inMode } from '../world/variants.js';
import { BoxPaint } from './towerPaint.js';
import { LAVA, lavaSchedule, lavaAt, lavaY, lavaMax, crossTime, stoneRel, riderTop, expandLava, partPose, inRider, pointInPoly } from './lavaCore.js';
import { LavaLook, LavaHud, lavaLevelExt, patchStain, LAVA_ICON, drawLavaMap, proxMix } from '../fx/lavaFx.js';
import { MAIN_KITS } from './kits/registry.js';
import '../audio/sfx-lava.js';

export { LAVA, lavaSchedule, lavaAt, lavaMax, riderTop };
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _c = new THREE.Vector3(), _h = new THREE.Vector3(), _pp = {};
const UP = new THREE.Vector3(0, 1, 0);
const _pk = new THREE.Vector3(), _pf = [];   // [b5-caldera] fix round A6.3 (pushOk)
const RES = 0.25;   // m per texel of the region mask

registerCause('lava', { name: 'Burned in the lava', knocked: 'Knocked into the lava', icon: LAVA_ICON, flood: '#a3121a', clear: true, byColor: '#ff5a2a' });

// the audit switch: ?lava=low|high|rise|fall holds the lava there (PAGEQ='lava=high' on the botlab harnesses)
function heldFromQuery() {
  let v = null;
  try { if (typeof location !== 'undefined' && location.search) v = new URLSearchParams(location.search).get('lava'); } catch (e) { /* no page */ }
  return v === 'low' || v === 'high' || v === 'rise' || v === 'fall' ? v : null;
}

// a BoxPaint that only takes ink on the listed faces ('deck', '+x', '-x', '+z', '-z'); its sides take none below clipB
// (m above its base: the waterline) and clearBelow burns them off up to a line
class MaskPaint extends BoxPaint {
  constructor(frame, o, faces) { super(frame, o); this.mask = this.surf.map((s) => faces.includes(s.id)); this.clipB = -Infinity; }
  _paint(s, a, b, rr, team, seed) {
    const k = this.surf.indexOf(s);
    if (!this.mask[k]) return;
    super._paint(s, a, b, rr, team, seed);
    s.clr = -Infinity;   // (fresh ink on it: the next clear draws)
    if (k > 0 && this.clipB > s.b0) this._clearBelow(s, this.clipB);
  }
  clearBelow(bY) { this.surf.forEach((s, k) => { if (k > 0 && this.mask[k] && bY > s.b0) this._clearBelow(s, bY); }); }
  // a side's cells whose centres lie below bY (its b axis runs up from the base) and its canvas under that line
  _clearBelow(s, bY) {
    if ((s.clr ?? -Infinity) >= bY) return;   // (already bare up there: no texture upload)
    s.clr = bY;
    const rows = Math.min(s.nv, Math.ceil((bY - s.b0) / 0.1 - 0.5));   // (BoxPaint's 0.1 m cells)
    for (let j = 0; j < rows; j++) for (let i = 0; i < s.nu; i++) s.grid[j * s.nu + i] = 0;
    const [rx, ry, rw, rh] = s.rect, sy = rh / (s.b1 - s.b0), y = Math.max(ry, ry + rh - (Math.min(bY, s.b1) - s.b0) * sy);
    this.ctx.clearRect(rx, y, rw, ry + rh - y); this.dirty = true;
  }
}

// ================================================================================================== the world
export class LavaWorld {
  constructor(ctx) {
    const def = (this.def = ctx.data);
    this.mode = ctx.mode;
    this.low = def.low; this.high = def.high;
    const X = expandLava(def, (it) => inMode(it, ctx.mode));
    Object.assign(this, X);   // polys, falls, riders, steps, gauges, cascades, vents
    this.nParts = this.riders.reduce((s, r) => s + r.parts.length, 0);
    if (this.nParts > LAVA.maxParts) console.warn(`[lava] ${this.nParts} rider parts (cap ${LAVA.maxParts})`);
    this._buildMask();
    this.uniforms = {
      uLavaMap: { value: this.map }, uLavaBox: { value: new THREE.Vector4(this.box.x0, this.box.z0, 1 / (this.box.nx * RES), 1 / (this.box.nz * RES)) },
      uLavaS: { value: new THREE.Vector4(this.low, this.high, this.low, 0) },    // L, HIGH, LOW, time
      uLavaW: { value: new THREE.Vector4(0, 0, 0, 0) },                          // warn pulse (+rise / −fall), moving (−1 … 1), agitation, rest
      uLavaR: { value: 0 },   // [b5-caldera] the floors' least roughness (StageLava.update: at dusk, against the low sun's glints)
    };
    this.y = this.low;
    this.nav = null; this.navProblems = [];
    this.look = null; this.level = null; this.paint = null;
  }

  // ------------------------------------------------------------------------- the region: a mask raster (scanline fill)
  _buildMask() {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const P of this.polys) for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    x0 = Math.floor(x0 - 2); z0 = Math.floor(z0 - 2); x1 = Math.ceil(x1 + 2); z1 = Math.ceil(z1 + 2);
    const nx = Math.round((x1 - x0) / RES), nz = Math.round((z1 - z0) / RES), mask = new Uint8Array(nx * nz);
    for (const P of this.polys) {
      for (let j = 0; j < nz; j++) {
        const z = z0 + (j + 0.5) * RES, xs = [];
        for (let i = 0, k = P.length - 1; i < P.length; k = i++) {
          const [xa, za] = P[i], [xb, zb] = P[k];
          if ((za > z) !== (zb > z)) xs.push(xa + ((z - za) * (xb - xa)) / (zb - za));
        }
        xs.sort((a, b) => a - b);
        for (let q = 0; q + 1 < xs.length; q += 2) {
          const i0 = Math.max(0, Math.ceil((xs[q] - x0) / RES - 0.5)), i1 = Math.min(nx - 1, Math.floor((xs[q + 1] - x0) / RES - 0.5));
          for (let i = i0; i <= i1; i++) mask[j * nx + i] = 1;
        }
      }
    }
    this.box = { x0, z0, nx, nz, res: RES };
    this.mask = mask;
    const data = new Uint8Array(nx * nz * 4);
    for (let k = 0; k < nx * nz; k++) data[k * 4] = mask[k] * 255;
    this.map = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat);
    this.map.magFilter = THREE.LinearFilter; this.map.minFilter = THREE.LinearFilter; this.map.needsUpdate = true;
  }
  inRegion(x, z) {
    const B = this.box, i = Math.floor((x - B.x0) / RES), j = Math.floor((z - B.z0) / RES);
    return i >= 0 && j >= 0 && i < B.nx && j < B.nz && this.mask[j * B.nx + i] === 1;
  }
  fallsIn(x, z) { for (const P of this.falls) if (pointInPoly(P, x, z)) return true; return false; }

  // ------------------------------------------------------------------------- the level: the floors the lava drowns
  attachLevel(level) {
    this.level = level;
    this._fitMask(level);
    // every flat, drawn static floor whose whole top lies in the region below HIGH − gone: its collider goes off while
    // the surface is `gone` over it (R._floors)
    this.drown = [];
    for (const b of level.blocks) {
      if (b.dynamic || b.axes[1].y < 0.999 || b.grate || b.rail) continue;
      const top = b.center.y + b.half.y;
      if (top >= this.high - LAVA.gone || top < this.low) continue;
      const ex = Math.abs(b.axes[0].x) * b.half.x + Math.abs(b.axes[2].x) * b.half.z, ez = Math.abs(b.axes[0].z) * b.half.x + Math.abs(b.axes[2].z) * b.half.z;
      let all = true;
      for (const [sx, sz] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        // the top's own corners (an obox's), pulled in 5 cm
        const x = b.center.x + (b.axes[0].x * (b.half.x - 0.05) * sx + b.axes[2].x * (b.half.z - 0.05) * sz);
        const z = b.center.z + (b.axes[0].z * (b.half.x - 0.05) * sx + b.axes[2].z * (b.half.z - 0.05) * sz);
        if (!this.inRegion(x, z)) { all = false; break; }
      }
      void ex; void ez;
      if (all) { this.drown.push({ b, top }); b.lavaDrown = true; }
    }
    this.floorY = this.drown.length ? Math.min(...this.drown.map((d) => d.top)) : this.high;   // (the lowest drowning floor)
    this._buildProx(level);
  }
  // (fix round 2, ENGINE rule 45) the region fitted to the level it is drawn against: its outline grows outward by up
  // to 0.75 m into a bank (solid at the high mark, its top ≥ HIGH + 0.3) and up to 1.5 m over open void (no floor above
  // LOW − 0.5), never onto a floor and never past a lip (a falls polygon, within 0.7 m). The hand-drawn polygons met the
  // banks at 0.05–0.4 m under the Spillway Bridges and at the south Slump heads, and left void at the heads' corners
  // where the lake meets the bay (the lava's edge showed over it); grown here, every face that meets the lava lies wholly
  // inside the mask (the rind, the burn, the kill). Both halves alike: the stage is a 180° turn of itself
  _fitMask(level) {
    const B = this.box, nx = B.nx, nz = B.nz, M = this.mask, H = this.high, LO = this.low, qb = [], p = new THREE.Vector3(), tp = new THREE.Vector3();
    // (the layout's own blocks only — never the prop colliders after them, which hang on the dressing and its quality:
    // every screen in a room must fit the same region; net-lava's late joiner differed by 2,418 lava cells when they counted)
    const LY = level.layout, nLay = (LY?.single?.length || 0) + 2 * (LY?.half?.length || 0);
    const solidAt = (x, z) => { p.set(x, H + 0.05, z); for (const id of level.queryBlocks(x - 0.01, z - 0.01, x + 0.01, z + 0.01, qb)) { if (id >= nLay) continue; const b = level.blocks[id]; if (b.solid && !b.dynamic && level.pointInBlock(b, p, 0.001)) return true; } return false; };
    const topAt = (x, z, yMax) => {
      let best = -Infinity;
      for (const id of level.queryBlocks(x - 0.01, z - 0.01, x + 0.01, z + 0.01, qb)) {
        if (id >= nLay) continue;
        const b = level.blocks[id], n = b.axes[1];
        if (!b.solid || b.dynamic || n.y < 0.5) continue;
        tp.copy(b.center).addScaledVector(n, b.half.y);
        const y = tp.y - (n.x * (x - tp.x) + n.z * (z - tp.z)) / n.y;
        if (y <= yMax && y > best && level.pointInBlock(b, p.set(x, y - 0.01, z), 0.001)) best = y;
      }
      return best;
    };
    const nearFalls = (x, z) => this.fallsIn(x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some((q) => this.fallsIn(x + Math.cos(q * 0.785) * 0.7, z + Math.sin(q * 0.785) * 0.7));
    const kind = new Int8Array(nx * nz);   // 0 unknown, 1 bank, 2 open void, -1 neither (a floor, a lip)
    const kindAt = (k) => {
      if (kind[k]) return kind[k];
      const x = B.x0 + ((k % nx) + 0.5) * RES, z = B.z0 + (Math.floor(k / nx) + 0.5) * RES;
      let v = -1;
      if (nearFalls(x, z)) v = -1;
      else if (solidAt(x, z)) v = topAt(x, z, 60) >= H + 0.3 ? 1 : -1;
      else { const gh = topAt(x, z, H + 0.05); v = gh === -Infinity || gh < LO - 0.5 ? 2 : -1; }
      return (kind[k] = v);
    };
    // (void grows only from the drawn region or from void grown before — never through a bank: growing through the thin
    // back of the Slump cliff, it ran on over the void outside the arena)
    const via = new Uint8Array(nx * nz);   // 1 drawn, 2 grown into a bank, 3 grown over void
    // (fix round 3, rule 45) a bank texel's depth counts from the bank's face, not from the drawn outline: where the outline
    // first grew over void to reach a bank, the old 3-step cap left it 0.2 m into the Rim Ridge's face
    const bd = new Uint8Array(nx * nz);
    for (let k = 0; k < nx * nz; k++) if (M[k]) via[k] = 1;
    let added = 0;
    for (let step = 1; step <= 9; step++) {
      const grow = [];
      for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        if (M[k]) continue;
        const ns = [k - 1, k + 1, k - nx, k + nx], nb = ns.map((q) => via[q]);
        if (!nb.some(Boolean)) continue;
        const v = kindAt(k);
        if (v === 1) {
          // (depth 1 beside the region or grown void; else one more than the shallowest bank texel beside it)
          let d = 99; for (let q = 0; q < 4; q++) { const t = nb[q]; if (t === 1 || t === 3) d = 1; else if (t === 2) d = Math.min(d, bd[ns[q]] + 1); }
          if (d <= 3) grow.push([k, 2, d]);
        } else if (v === 2 && step <= 6 && nb.some((q) => q === 1 || q === 3)) grow.push([k, 3, 0]);
      }
      if (!grow.length) break;
      for (const [k, q, d] of grow) { M[k] = 1; via[k] = q; bd[k] = d; }
      added += grow.length;
    }
    // (fix round 3, rule 45) both halves share one fit: Bravo's half (z > 0; on z = 0, x > 0) turned 180° onto Alpha's.
    // The stage is a 180° turn of itself and the raster's box is centred on the origin, so texel (i, j)'s twin is
    // (nx − 1 − i, nz − 1 − j); fitted half by half, the outline stood 0.2 m from the Rim Ridge's face on Alpha's side
    // only (its twin passed)
    this.fitTwin = false;
    if (this.def.mirror && Math.abs(B.x0 + (nx * RES) / 2) < 1e-6 && Math.abs(B.z0 + (nz * RES) / 2) < 1e-6) {
      let changed = 0;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const x = B.x0 + (i + 0.5) * RES, z = B.z0 + (j + 0.5) * RES;
        if (z > 1e-6 || (Math.abs(z) <= 1e-6 && x > 0)) continue;   // (Bravo's: the fit kept)
        const k = j * nx + i, v = M[(nz - 1 - j) * nx + (nx - 1 - i)];
        if (M[k] !== v) { M[k] = v; changed++; }
      }
      this.fitTwin = true; this.fitTwinChanged = changed;
    } else if (this.def.mirror) console.warn('[lava] the region raster is not centred on the origin: the halves are fitted apart');
    const data = this.map.image.data;
    for (let k = 0; k < nx * nz; k++) data[k * 4] = M[k] * 255;
    this.map.needsUpdate = true;
    this.fitAdded = added;
  }
  // how near open lava each texel of the region is, at LOW (G) and at HIGH (B): 1 within 0.25 m of a texel where the
  // surface shows at that level, 0 from 1.25 m on. The level shader fades the lava's glow with it, so the glow lights the
  // faces that stand in or over the lava, not the dry 1.2 tier's bollards and houses on the island (which is inside the
  // region's filled outline) — the review: "dry mid glows red at HIGH". Open = no solid at the surface and no floor at
  // or above it (sampled on a 0.5 m lattice), then a chamfer distance in texels
  _buildProx(level) {
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const B = this.box, nx = B.nx, nz = B.nz, M = this.mask, data = this.map.image.data, qb = [], hp = new THREE.Vector3();
    const solidAt = (x, y, z) => { hp.set(x, y, z); for (const id of level.queryBlocks(x - 0.01, z - 0.01, x + 0.01, z + 0.01, qb)) { const b = level.blocks[id]; if (b.solid && !b.dynamic && level.pointInBlock(b, hp, 0.001)) return true; } return false; };
    for (const [ch, y] of [[1, this.low], [2, this.high]]) {
      const D = new Float32Array(nx * nz).fill(1e9);
      for (let j = 0; j < nz; j += 2) for (let i = 0; i < nx; i += 2) {
        if (!M[j * nx + i] && !(i + 1 < nx && M[j * nx + i + 1]) && !(j + 1 < nz && M[(j + 1) * nx + i])) continue;
        const x = B.x0 + (i + 1) * RES, z = B.z0 + (j + 1) * RES;
        if (!this.inRegion(x, z) || solidAt(x, y + 0.02, z) || level.groundHeight(x, z, y + 0.05) >= y - LAVA.gone) continue;
        for (let dj = 0; dj < 2; dj++) for (let di = 0; di < 2; di++) if (i + di < nx && j + dj < nz) D[(j + dj) * nx + i + di] = 0;
      }
      // two-pass chamfer (1, √2) in texels
      const S2 = Math.SQRT2;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; let d = D[k]; if (i > 0) d = Math.min(d, D[k - 1] + 1); if (j > 0) { d = Math.min(d, D[k - nx] + 1); if (i > 0) d = Math.min(d, D[k - nx - 1] + S2); if (i + 1 < nx) d = Math.min(d, D[k - nx + 1] + S2); } D[k] = d; }
      for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) { const k = j * nx + i; let d = D[k]; if (i + 1 < nx) d = Math.min(d, D[k + 1] + 1); if (j + 1 < nz) { d = Math.min(d, D[k + nx] + 1); if (i + 1 < nx) d = Math.min(d, D[k + nx + 1] + S2); if (i > 0) d = Math.min(d, D[k + nx - 1] + S2); } D[k] = d; }
      for (let k = 0; k < nx * nz; k++) data[k * 4 + ch] = Math.round(255 * Math.max(0, Math.min(1, 1 - (D[k] * RES - 0.25) / 1.0)));
    }
    this.map.needsUpdate = true;
    this.proxMs = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0);
  }
  // the glow's proximity at (x, z) for the level at height y (tests): the shader's mix of LOW's and HIGH's
  proxAt(x, z, y) {
    const B = this.box, i = Math.floor((x - B.x0) / RES), j = Math.floor((z - B.z0) / RES);
    if (i < 0 || j < 0 || i >= B.nx || j >= B.nz) return 0;
    const d = this.map.image.data, k = (j * B.nx + i) * 4, w = proxMix(y, this.floorY);
    return (d[k + 1] * (1 - w) + d[k + 2] * w) / 255;
  }

  // ------------------------------------------------------------------------- paint: the lava faces, the clip, the burn
  attachPaint(paint) {
    this.paint = paint;
    const retire = [], cells = [];
    const p = new THREE.Vector3();
    let nLava = 0;
    for (const f of paint.paintFaces) {
      // a lava face: any of its cell centres inside the region and below HIGH + 0.05
      let lava = false;
      for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) {
        p.copy(f.origin).addScaledVector(f.u, (i + 0.5) * f.cu).addScaledVector(f.v, (j + 0.5) * f.cv);
        if (p.y > this.high + 0.05 || !this.inRegion(p.x, p.z)) continue;
        lava = true;
        const k = f.grid + j * f.nu + i;
        if (p.y < this.low - 0.02) retire.push(k); else cells.push([k, p.y]);
      }
      f.lava = lava ? 1 : 0;
      if (lava) nLava++;
    }
    if (retire.length) paint.retireCells(retire);
    cells.sort((a, b) => a[1] - b[1]);
    this.cells = { ids: Uint32Array.from(cells.map((c) => c[0])), y: Float32Array.from(cells.map((c) => c[1])) };
    this.retired = retire.length; this.lavaFaces = nLava;
    paint.setClip({ map: this.map, box: this.uniforms.uLavaBox.value, faceOn: (f) => !!f.lava, inside: (x, z) => this.inRegion(x, z),
      clipAt: (et) => { const R = G.match?.lava; return R && R.W === this ? R.inkClip(et) : -1e9; } });
    this._burnMesh = null;
  }
  // the burn's atlas pass: one quad per lava face over its atlas rect, carrying world positions; the shader writes bare
  // texels inside the region below uY (NoBlending)
  // [b5-beta1] a match is about to be shown (StageWorld.warm, main.js _warmStage): the burn pass's mesh, built at the first
  // burn mid-match, built and compiled now, into the paint atlas it draws into
  warm() {
    const P = this.paint, r = G.renderer;
    if (!P || !r || !this._ensureBurn()) return;
    const rt0 = r.getRenderTarget();
    try { r.setRenderTarget(P.rt); r.compile(this._burnScene, P.cam); } finally { r.setRenderTarget(rt0); }
  }
  burnAtlas(y) {
    const P = this.paint;
    if (!P || !this._ensureBurn()) return;
    this._burnMesh.material.uniforms.uY.value = y;
    P.drawInto(this._burnScene);
  }
  _ensureBurn() {
    const P = this.paint;
    if (!P) return false;
    if (!this._burnMesh) {
      const pos = [], w = [], index = [], S = P.size;
      for (const f of P.paintFaces) {
        const a = f.atlas;
        if (!a || !f.lava) continue;
        const padM = (a.pad - 0.5) / a.ppm, base = pos.length / 3;
        for (const [u, v] of [[-padM, -padM], [f.su + padM, -padM], [f.su + padM, f.sv + padM], [-padM, f.sv + padM]]) {
          pos.push(((a.x + a.pad + u * a.ppm) / S) * 2 - 1, ((a.y + a.pad + v * a.ppm) / S) * 2 - 1, 0);
          w.push(f.origin.x + f.u.x * u + f.v.x * v, f.origin.y + f.u.y * u + f.v.y * v, f.origin.z + f.u.z * u + f.v.z * v);
        }
        index.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('aW', new THREE.Float32BufferAttribute(w, 3));
      geo.setIndex(index);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uY: { value: 0 }, uMap: this.uniforms.uLavaMap, uBox: this.uniforms.uLavaBox },
        vertexShader: 'attribute vec3 aW; varying vec3 vW; void main() { vW = aW; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'precision highp float; uniform float uY; uniform sampler2D uMap; uniform vec4 uBox; varying vec3 vW; void main() { if (vW.y >= uY || texture2D(uMap, (vW.xz - uBox.xy) * uBox.zw).r < 0.5) discard; gl_FragColor = vec4(0.0); }',
        depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending,
      });
      const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false;
      this._burnMesh = mesh; this._burnScene = new THREE.Scene(); this._burnScene.add(mesh);
    }
    return true;
  }

  // ------------------------------------------------------------------------- looks
  levelMaterial({ grate }) { return lavaLevelExt(this, grate); }
  afterMeshes(o) {
    this.scene = o.scene;
    this.look = new LavaLook(this, o);
    if (o.props?.mat) for (const k of ['paint', 'gloss', 'metal', 'wood', 'rubber']) if (o.props.mat[k]) patchStain(o.props.mat[k], this.uniforms);
  }
  // (the minimap's base raster keeps the drowned floors whenever it is rebuilt — a side flip at HIGH — the lava layer
  // covers them while they are under)
  attachMinimap(mm) { this.minimap = mm; const prev = mm.blockOk; mm.blockOk = (b) => (prev ? prev(b) : b.solid) || !!b.lavaDrown; }
  ready() { this.setY(this.low, null); }
  // push the height into the uniforms and the look (the menu backdrop, a match, the audits)
  setY(y, st) { this.y = y; this.uniforms.uLavaS.value.x = y; this.look?.setY(y, st); }

  // ------------------------------------------------------------------------- the riders' colliders
  // add every rider's parts as dynamic blocks at `topOf(r)` (null: left out); returns [[block, rider, part]…]
  _addParts(level, topOf) {
    const out = [];
    this.riders.forEach((r, ri) => {
      const top = topOf(r);
      if (top == null) return;
      for (const p of r.parts) {
        const b = level.addDynamic({ tag: 'lava:' + r.id + ':' + out.length, perch: r.kind === 'stone' && p.body, roof: !p.body && p.roof !== false });
        const q = partPose(r, p, top, _pp);
        level.moveDynamic(b, _v.set(q.cx, q.cy, q.cz), _v2.set(q.hx, q.hy, q.hz), q.yaw);
        b.lavaRider = ri;
        out.push([b, r, p]);
      }
    });
    return out;
  }
  // which rider's body top is under (x, z) at height y (±0.12), or −1
  _riderAt(x, z, y, tops) {
    for (let i = 0; i < this.riders.length; i++) {
      const r = this.riders[i], t = tops[i];
      if (t == null || Math.abs(y - t) > 0.12) continue;
      if (inRider(r, x, z, 0.02)) return i;
    }
    return -1;
  }

  // ------------------------------------------------------------------------- the nav graph: two poses merged (§4.3)
  // (fix round 5) the layout's `walks`: nav walk links between two static floors that the 1 m grid misses, [[x, y, z],
  // [x, y, z]] in Alpha's half, both ways (the twin turned 180° with `mirror`), served as stageMods' navEdges (level.extraEdges:
  // each end resolves to the node within 0.8 m of it). Highmark: round the gauge deck's corner at each deck stair, where the
  // deck stands 0.85 m from the lava's edge — a kid walks round it, but no grid cell's centre fell on the copings there, so
  // every route from the East Pool's coping to the deck stair's foot went over the deck (24 m for a 5 m walk), and
  // lava-audit rule 44 read a 3.5 m running jump across the pool's corner as saving 19.3 m
  navEdges() {
    const out = [], mir = !!this.def.mirror;
    for (const [a, b] of this.def.walks || []) for (const tw of mir ? [0, 1] : [0]) {
      const A = tw ? [-a[0], a[1], -a[2]] : a, B = tw ? [-b[0], b[1], -b[2]] : b, d = Math.hypot(B[0] - A[0], B[2] - A[2]);
      out.push({ a: A, b: B, cost: d, type: 'walk', walkLink: true }, { a: B, b: A, cost: d, type: 'walk', walkLink: true });
    }
    return out;
  }
  buildNav(level, physics) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const R = this.riders, H = this.high;
    // LOW pose: the floats at their LOW tops; the sink stones are not there
    const lowTop = R.map((r) => (r.sink ? null : r.top0));
    const highTop = R.map((r) => (r.sink ? H + r.sink.rel[1] : r.top1));
    level.clearDynamic();
    this._addParts(level, (r) => lowTop[R.indexOf(r)]);
    const nav = new NavGraph(level, physics);
    const meta = { rider: [], pose: [], top: [] };
    for (const n of nav.nodes) { const i = this._riderAt(n.x, n.z, n.y, lowTop); meta.rider[n.id] = i; meta.pose[n.id] = i >= 0 ? 0 : -1; meta.top[n.id] = i >= 0 ? lowTop[i] : 0; }
    this.navProblems = []; this.bodyCuts = 0;
    // [b5-caldera] fix round A5 (review 5, the Socket Collar's jump edge: a squad bot hopped 5.25-8.25 s from the collar at
    // (-7.9, 1.3, -11.2) at the node (-8.25, 2.3, -11.5)): a node the grid nudged onto a float's top (Organ L / R's base by its
    // pipes) where a pipe stands inside the body — nav.js tests the body as a ring of 8 points 0.46 m out, which a 0.26 m pipe
    // 0.2 m off the node passes between — is no floor: a kid there is pushed off the base's edge. Found here (LOW pose, the
    // floats in place); its edges cut before the prune
    const inBody = [];
    for (const n of nav.nodes) {
      if (!n.nudged || !(meta.rider[n.id] >= 0)) continue;
      let hit = false;
      for (const h of [0.4, 0.85, 1.4]) for (const rr of [0.1, 0.2, 0.3]) for (let k = 0; k < 16 && !hit; k++) { const a = (k / 16) * Math.PI * 2; if (level.pointInside(_v.set(n.x + Math.cos(a) * rr, n.y + h, n.z + Math.sin(a) * rr), 0)) hit = true; }
      if (hit) inBody.push(n.id);
    }
    this._cutGaps(nav, level, meta, (n) => this.inRegion(n.x, n.z));
    this._link(nav, meta, 0, lowTop);
    this._cutThroughBody(nav, level, meta, 0);   // [b5-caldera] fix round A5
    level.clearDynamic();
    // HIGH pose: every rider at its HIGH top (a sink stone surfaced: L + rel[1])
    this._addParts(level, (r) => highTop[R.indexOf(r)]);
    const fresh = [];
    R.forEach((r, ri) => {
      const top = highTop[ri], mine = [];
      let xa = Infinity, xb = -Infinity, za = Infinity, zb = -Infinity;
      for (const p of r.parts) { if (!p.body) continue; const q = partPose(r, p, top, _pp), e = Math.hypot(q.hx, q.hz); xa = Math.min(xa, q.cx - e); xb = Math.max(xb, q.cx + e); za = Math.min(za, q.cz - e); zb = Math.max(zb, q.cz + e); }
      const ix0 = Math.max(0, Math.floor((xa - nav.x0) / nav.step)), ix1 = Math.min(nav.nx - 1, Math.ceil((xb - nav.x0) / nav.step));
      const iz0 = Math.max(0, Math.floor((za - nav.z0) / nav.step)), iz1 = Math.min(nav.nz - 1, Math.ceil((zb - nav.z0) / nav.step));
      const tryAt = (x, z, ix, iz) => {
        if (!inRider(r, x, z, -0.12) || level.groundHeight(x, z, top + 0.05) < top - 0.05 || !nav._clear(x, top, z)) return null;
        const n = nav._addNode(x, top, z, ix, iz);
        nav.cells[iz * nav.nx + ix].push(n.id);
        meta.rider[n.id] = ri; meta.pose[n.id] = 1; meta.top[n.id] = top;
        n.wet = 0; n.overWater = false;
        mine.push(n); fresh.push(n);
        return n;
      };
      for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) tryAt(nav.x0 + ix * nav.step, nav.z0 + iz * nav.step, ix, iz);
      // a footprint the 1 m lattice misses: a node at its centre (and the grid cell it falls in)
      if (!mine.length) {
        const ix = Math.round((r.x - nav.x0) / nav.step), iz = Math.round((r.z - nav.z0) / nav.step);
        for (const [ox, oz] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) if (tryAt(r.x + ox, r.z + oz, ix, iz)) break;
      }
      // the rider's own walk edges (8 neighbours on its top)
      for (const n of mine) for (const m of mine) {
        if (m === n) continue;
        const d = Math.hypot(m.x - n.x, m.z - n.z);
        if (d > 1.5 || nav._blocked(n, m, top)) continue;
        n.nb.push({ to: m.id, cost: d, type: 'walk' });
      }
    });
    this._cutGaps(nav, level, meta, (n) => meta.pose[n.id] === 1);
    this._link(nav, meta, 1, highTop);
    this._cutThroughBody(nav, level, meta, 1);   // [b5-caldera] fix round A5
    level.clearDynamic();
    if (inBody.length) {   // [b5-caldera] fix round A5 (above)
      const gone = new Set(inBody);
      for (const n of nav.nodes) n.nb = gone.has(n.id) ? [] : n.nb.filter((e) => !gone.has(e.to));
      this.navInBody = inBody.map((id) => { const n = nav.nodes[id]; return [n.x, n.y, n.z]; });
    }
    nav._prune();
    // kinds, windows, the way out of every node the lava reaches
    const N = nav.nodes.length;
    const kind = new Uint8Array(N), rider = new Int16Array(N), pose = new Int8Array(N), ptop = new Float32Array(N), shutY = new Float32Array(N);
    for (const n of nav.nodes) {
      const ri = meta.rider[n.id] ?? -1;
      rider[n.id] = ri; pose[n.id] = meta.pose[n.id] ?? -1; ptop[n.id] = meta.top[n.id] || 0;
      if (ri >= 0) { kind[n.id] = 2; n.wet = 0; }
      // a floor the lava can reach: feet on it would splat at some level (y < HIGH + kill); navLead only times its window
      // (a 1.10 m gutter coping in the region stands 0.15 m over the highest kill line: dry floor, never "low ground")
      else if (this.inRegion(n.x, n.z) && n.y < H + LAVA.kill) { kind[n.id] = 1; shutY[n.id] = n.y - LAVA.navLead; }
    }
    for (const id of this._linkEnds || []) if (nav.nodes[id]) nav.nodes[id].wet = 0;
    const { exit, escD } = this._exits(nav, kind);
    // (fix round 2) the bots' escape target: the nearest node that is inland — dry, every walk neighbour dry, floor all
    // round it within 1.25 m — so an escape ends a step past the edge, not on it: bots ending their escapes on the same
    // edge node shoved each other (the match's soft push, no velocity) off the 1.2 m edge back into the lava
    const inland = new Uint8Array(N);
    for (const n of nav.nodes) {
      if (kind[n.id] || !nav.valid[n.id] || n.nb.some((e) => kind[e.to] && e.type !== 'climb')) continue;
      let ok = true;
      for (let k = 0; k < 8 && ok; k++) { const a = (k * Math.PI) / 4; if (level.groundHeight(n.x + Math.cos(a) * 1.25, n.z + Math.sin(a) * 1.25, n.y + 0.6) < n.y - 0.6) ok = false; }
      inland[n.id] = ok ? 1 : 0;
    }
    const { exit: safe, escD: safeD } = this._exits(nav, inland, true);
    const reach = new Uint8Array(N); for (let i = 0; i < N; i++) reach[i] = kind[i] ? 1 : 0;
    this.nav = nav;
    this.navMeta = { kind, rider, pose, top: ptop, shutY, exit, escD, safe, safeD, reach, lowTop, highTop, ms: Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0) };
    nav.lavaMeta = this.navMeta;
    return nav;
  }
  // remove every edge that crosses more than seamMax of nothing (no floor within 0.5 m below the walk) inside the region
  _cutGaps(nav, level, meta, which) {
    let cut = 0;
    for (const n of nav.nodes) {
      if (!which(n)) continue;
      n.nb = n.nb.filter((e) => {
        if (e.type === 'climb' || e.type === 'special' || e.type === 'pipe') return true;
        const m = nav.nodes[e.to], d = Math.hypot(m.x - n.x, m.z - n.z);
        if (d < 0.05) return true;
        const yTop = Math.max(n.y, m.y) + 0.4, yLow = Math.min(n.y, m.y) - 0.5, step = 0.05, k = Math.ceil(d / step);   // (a kerb or a rim within a step-up is floor)
        // (a coarse pass first: any gap wider than seamMax holds a 0.25 m sample; most edges cross plain floor)
        let open = false;
        for (let i = 1, kc = Math.ceil(d / 0.25); i < kc && !open; i++) if (level.groundHeight(n.x + ((m.x - n.x) * i) / kc, n.z + ((m.z - n.z) * i) / kc, yTop) < yLow) open = true;
        if (!open) return true;
        let run = 0, worst = 0;
        for (let i = 1; i < k; i++) {
          const x = n.x + ((m.x - n.x) * i) / k, z = n.z + ((m.z - n.z) * i) / k;
          if (level.groundHeight(x, z, yTop) < yLow) { run += d / k; worst = Math.max(worst, run); } else run = 0;
        }
        if (worst > LAVA.seamMax) { cut++; return false; }
        return true;
      });
    }
    this.gapCuts = (this.gapCuts || 0) + cut;
  }
  // [b5-caldera] fix round A5 (review 5, the Socket Collar's jump edge): an edge onto or off a float's top at this pose (0 LOW,
  // 1 HIGH) that a kid's body cannot pass — a solid within 0.3 m of its line at 0.4-1.4 m over the higher end. Organ L's / R's
  // pipes stand round their base 0.26 m thick with 0.51 m gaps, a fence a 0.76 m kid does not pass; the grid's edge test (a
  // line) went through the gaps, and its jumps from the Socket Collar onto the base were hopped at for 5-8 s (a squad bot in
  // Boss Battle). The ends' first and last 0.3 m are the nodes' own (their body test)
  _cutThroughBody(nav, level, meta, pose) {
    let cut = 0;
    const onPose = (id) => { const p = meta.pose[id] ?? -1; return p === -1 || p === pose; };
    for (const n of nav.nodes) {
      if (!onPose(n.id)) continue;
      n.nb = n.nb.filter((e) => {
        if (e.type === 'climb' || e.type === 'special' || e.type === 'pipe') return true;
        const m = nav.nodes[e.to];
        if (!m || !onPose(m.id) || !((meta.rider[n.id] ?? -1) >= 0 || (meta.rider[m.id] ?? -1) >= 0)) return true;
        const d = Math.hypot(m.x - n.x, m.z - n.z);
        if (d < 0.7) return true;
        const yTop = Math.max(n.y, m.y), k = Math.ceil(d / 0.1);
        for (let i = 0; i <= k; i++) {
          const t = i / k;
          if (t * d < 0.3 || (1 - t) * d < 0.3) continue;
          const x = n.x + (m.x - n.x) * t, z = n.z + (m.z - n.z) * t;
          for (const h of [0.4, 0.85, 1.4]) for (const rr of [0, 0.15, 0.3]) for (let q = 0; q < (rr ? 8 : 1); q++) {
            const a = (q / 8) * Math.PI * 2;
            if (level.pointInside(_v.set(x + Math.cos(a) * rr, yTop + h, z + Math.sin(a) * rr), 0)) { cut++; return false; }
          }
        }
        return true;
      });
    }
    this.bodyCuts = (this.bodyCuts || 0) + cut;
  }
  // the explicit step links at a pose (0 LOW, 1 HIGH): the closest pair of nodes across each listed seam, both ways
  _link(nav, meta, pose, tops) {
    const nodesOf = (end) => {
      if (end.pt) return nav.nodes.filter((n) => (meta.rider[n.id] ?? -1) < 0 && Math.hypot(n.x - end.pt[0], n.z - end.pt[1]) <= 1.6);
      if (end.rider < 0 || tops[end.rider] == null) return null;
      return nav.nodes.filter((n) => meta.rider[n.id] === end.rider && meta.pose[n.id] === pose);
    };
    this._linkEnds ||= [];
    this.links = this.links || [];
    for (const s of this.steps) {
      const A = nodesOf(s.a), B = nodesOf(s.b);
      if (A === null || B === null) continue;   // (a stone at LOW: not in play)
      const pairs = [];
      for (const a of A) for (const b of B) {
        const d = Math.hypot(a.x - b.x, a.z - b.z), dy = b.y - a.y;
        if (d > 2.6 || Math.abs(dy) > 1.25) continue;
        pairs.push([d + Math.abs(dy) * 0.1, a, b]);
      }
      pairs.sort((p, q) => p[0] - q[0]);
      const used = [];
      for (const [, a, b] of pairs) {
        if (used.length >= 2) break;
        if (used.some(([ua, ub]) => Math.hypot(ua.x - a.x, ua.z - a.z) < 0.8 || Math.hypot(ub.x - b.x, ub.z - b.z) < 0.8)) continue;
        const lo = a.y <= b.y ? a : b, hi = lo === a ? b : a;
        if (nav._blocked(lo, hi, hi.y)) continue;
        // (no edge across more than a seam of nothing)
        const d = Math.hypot(a.x - b.x, a.z - b.z), k = Math.ceil(d / 0.05);
        let run = 0, worst = 0;
        for (let i = 1; i < k; i++) { const x = a.x + ((b.x - a.x) * i) / k, z = a.z + ((b.z - a.z) * i) / k; if (this.level.groundHeight(x, z, hi.y + 0.4) < lo.y - 0.5) { run += d / k; worst = Math.max(worst, run); } else run = 0; }
        if (worst > LAVA.seamMax) continue;
        const add = (u, v) => {
          const dy = v.y - u.y, type = Math.abs(dy) <= 0.5 ? 'walk' : dy > 0 ? 'jump' : 'drop';
          const cost = d + (type === 'jump' ? 2.5 : type === 'drop' ? 0.8 : 0);
          const old = u.nb.find((e) => e.to === v.id);
          if (old) { old.link = true; return; }
          u.nb.push({ to: v.id, cost, type, link: true });
        };
        add(a, b); add(b, a);
        used.push([a, b]);
        this._linkEnds.push(a.id, b.id);
      }
      this.links.push({ pose, a: s.a.id || s.a.pt, b: s.b.id || s.b.pt, pairs: used.length, twin: s.twin });
      if (!used.length) { this.navProblems.push({ pose, a: s.a.id || s.a.pt, b: s.b.id || s.b.pt, A: A.length, B: B.length }); console.error('[lava] a step link yields no edge pair', pose ? 'HIGH' : 'LOW', s.a.id || s.a.pt, '→', s.b.id || s.b.pt, A.length, B.length); }
    }
  }
  // the nearest node every lava-reached node can walk to that the lava never reaches (multi-source Dijkstra, reversed);
  // sources = true: the nodes flagged in `kind` are the targets instead (the inland nodes)
  // (fix round 6: the distances in float64 — in a Float32Array a node's stored distance rounded below the float64 one it
  // was queued with, so the heap's stale-entry test skipped it and nothing behind it got an exit: two shelf nodes a half
  // read "no way out" in lava-audit rule 14 once the north head's corner moved, though they walk to the others in 1 m)
  _exits(nav, kind, sources = false) {
    const N = nav.nodes.length, dist = new Float64Array(N).fill(Infinity), exit = new Int32Array(N).fill(-1);
    const radj = Array.from({ length: N }, () => []);
    for (const n of nav.nodes) for (const e of n.nb) if (e.type !== 'climb') radj[e.to].push([n.id, e.cost]);
    const heap = [], push = (id, d) => { heap.push([d, id]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (let i = 0; i < N; i++) if ((sources ? kind[i] : !kind[i]) && nav.valid[i]) { dist[i] = 0; exit[i] = i; push(i, 0); }
    while (heap.length) {
      const [d, u] = pop();
      if (d > dist[u]) continue;
      for (const [p, c] of radj[u]) { const nd = d + c; if (nd < dist[p]) { dist[p] = nd; exit[p] = exit[u]; push(p, nd); } }
    }
    return { exit, escD: dist };
  }

  dispose() {
    this.look?.dispose(); this.look = null;
    this._burnMesh?.geometry.dispose(); this._burnMesh?.material.dispose(); this._burnMesh = null;
    this.map?.dispose();
    if (this.paint && this.paint.clip && this.paint === G.paint) { /* (the paint system goes with the world) */ }
  }
}

// ================================================================================================== the match
export class StageLava {
  static create(m, W, S) {
    if (!W) return null;
    const sched = lavaSchedule(W.def, m.mode, m.duration, { practice: !!m.practice, attract: !!m.attract });
    if (!sched) return null;
    return new StageLava(m, W, S, sched);
  }

  constructor(m, W, S, sched) {
    this.m = m; this.W = W; this.S = S; this.sched = sched;
    this.clock = S.clock;
    this.navTimed = true;
    this.otAt = Infinity; this.held = null;
    this.riders = W.riders.map((r) => ({ r, blocks: [], top: r.sink ? -50 : r.top0, rel: r.sink ? r.sink.rel[0] : 0, solid: !r.sink, parked: !!r.sink, paint: null }));
    this.placed = false;
    this.st = lavaAt(0, sched);
    this.y = this.st.y;
    this.prev = { phase: this.st.phase, warn: this.st.warn, at: this.st.next?.at ?? null };
    // the burn runs on the furthest stage time this screen has reached (tMax), never on the clock itself: a follower's
    // clock eases back onto the host's (StageClock.tick: up to ~0.05 s a frame when it ran 1.4 s ahead) and snaps back
    // by more than 1.5 s under load, and a level that went up because the clock went back is no rise — burning there
    // cleared ink its painter kept (net-lava on a loaded machine: 194 lava cells differed). burnY is L at tMax.
    this.tMax = this.clock.t;
    this.burnY = this.yAt(this.tMax);
    this.sweepT = 0; this.botT = 0; this.mapKey = null; this.tickN = -1;
    this.stats = { deaths: [], byTeam: [0, 0], warned: 0, crossings: 0, burned: 0, sweeps: 0, devices: 0, fizzles: 0, events: [], lookout: {} };
    const W2 = W.navMeta;
    this.win = W2 ? { kind: W2.kind, shut: (id, t) => this.shut(id, t), now: () => this.clock.t, sPerM: LAVA.sPerM, soft: LAVA.soft } : null;
    if (G.nav && W2 && G.nav === W.nav) G.nav.lava = this.win;
    this._floatPaints();
    const q = heldFromQuery();
    if (q) this.hold(q);
    // Boss Battle holds the lava LOW: the Organs stand in level.dyn before BossNav rasterises the boss's ground (H21)
    if (m.mode === 'boss' || this.held) this.placeRiders();
    this.chip = m.attract ? null : new LavaHud(this);
    this._unsubs = [
      on('lava:warn', (e) => { if (e.to === 'high') this._call('warnRise', e.inS, true); else this._call('warnFall', Math.round(this._stoneDeadlyIn(e)), true); }),
      on('lava:move', (e) => { if (e.dir > 0) this._call('rise'); }),
      // (Zone Control's last ebb lands on its FINAL 30 banner: the EBB callout waits 3.5 s rather than talk over it)
      on('lava:rest', (e) => { if (e.level === 'low' && this._finalNear()) this._deferC = this.clock.t + 3.5; else this._call(e.level === 'high' ? 'high' : 'low'); }),
      on('lava:hold', () => this._call('hold')),
      on('splatted', (e) => this._splatted(e)),
    ];
    W.setY(this.y, this.st);
  }

  // ----------------------------------------------------------------------- the clock
  now() { return this.clock.t; }
  yAt(t) { return lavaY(t, this.sched, this.otAt, this.held); }
  maxOver(t0, t1) { return lavaMax(t0, t1, this.sched, this.otAt, this.held); }
  hold(phase) {
    const lo = this.W.low, hi = this.W.high;
    const P = { low: { y: lo, e: 0, phase: 'low', dir: 0 }, high: { y: hi, e: 1, phase: 'high', dir: 0 },
      rise: { y: (lo + hi) / 2, e: 0.5, phase: 'rise', dir: 1 }, fall: { y: (lo + hi) / 2, e: 0.5, phase: 'fall', dir: -1 } }[phase];
    this.held = P ? { ...P, move: null } : null;
    this.seek(this.clock.t, 'debug');
  }
  // tests: jump the stage clock (everything re-derives at once, as on a follower's snap)
  debugT(t) {
    const m = this.m;
    if (!m.practice && Number.isFinite(m.duration) && m.duration > 0) m.time = Math.max(0.01, m.duration - t);   // (the clock follows the match's)
    this.clock.t = t; this.seek(t, 'debug');
  }

  update(dt, t) {
    const m = this.m;
    // [b5-caldera] (acceptance review 2: at dusk the low sun left a white glint on pale plate floors — capstan.0.1, gallery-lamp
    // .1.1) the level's up-facing faces no glossier than 0.8 under the sunset theme
    this.W.uniforms.uLavaR.value = G.env?.theme === 'sunset' ? 0.8 : 0;
    this._wb = null;   // (whose update `wet` reads for: set by botHold inside each bot's own update)
    this._frame = (this._frame || 0) + 1;   // (noPush's per-frame cache)
    if (!this.placed && (m.state === 'playing' || m.attract || m.practice)) this.placeRiders();
    // overtime: a move already running finishes, then the lava holds; a warning not yet at its move is cancelled
    if (this.otAt === Infinity && (m.zones?.overtime || m.tower?.overtime || m.karp?.overtime || m.bazookarp?.overtime)) {
      this.otAt = t;
      emit('lava:hold', { level: this.st.e > 0.5 ? 'high' : 'low', why: 'overtime' });
    }
    const st = (this.st = lavaAt(t, this.sched, this.otAt, this.held));
    this.y = st.y;
    this._events(st, t);
    this._riders(t, st, false);
    this._rideReturns();   // [b5-caldera] fix round A6.14
    this._floors();
    this._burn(t, false);
    // (any move: a rising surface reaches devices, and a falling one carries the Organs' riders under it or into their
    // sockets)
    if ((this.sweepT -= dt) <= 0) { this.sweepT = 0.25; if (st.dir !== 0 || this._riderChanged) { this.sweepDevices(); this._riderChanged = false; } }
    this._calls(t, st);
    if ((this.botT -= dt) <= 0) { this.botT = st.warn || st.dir ? 0.5 : 1.5; this._replanBots(t); }
    if (!m.attract && (this.lookT = (this.lookT ?? 0) - dt) <= 0) { this.lookT = 0.5; this._lookPlan(t); }
    this._lookout(dt);
    this.W.setY(this.y, st);
    this.W.look?.update(dt, t, st, this);
    this._heat();
  }

  // a jump of the stage clock (a follower's snap, a late joiner, a debug jump): re-derive everything at once
  seek(t, why) {
    const st = (this.st = lavaAt(t, this.sched, this.otAt, this.held));
    this.y = st.y;
    this.prev = { phase: st.phase, warn: st.warn, at: st.next?.at ?? null };
    if (this.placed) this._riders(t, st, true);
    this._floors();
    if (this.placed) this.sweepDevices();
    // a late joiner: its imported grid already has no ink under the lava. A test's jump starts a new timeline (everything
    // under the surface is cleared). A follower's snap burns what the surface passed in the time it skipped (forward),
    // nothing when its clock went back
    if (why === 'late') { this.tMax = t; this.burnY = this.y; for (const R of this.riders) if (R.sides) R.sideW = this._sideW(R, t); }
    else this._burn(t, why === 'debug');
    this.W.setY(this.y, st);
    this.W.look?.update(0, t, st, this);
    emit('lava:set', { y: +this.y.toFixed(3), phase: st.phase, why });
    // own squidkids whose floor is now under the lava: shoved to the nearest dry node (else they die as they would have)
    if (why === 'clock') this._escapeShove();
  }

  _events(st, t) {
    const P = this.prev, T = this.sched.T, au = this.m.attract ? null : G.audio;   // (the menu backdrop rises and falls in silence)
    if (st.warn && !(P.warn && P.at === st.next.at)) {
      const n = st.next;
      emit('lava:warn', { to: n.to, at: n.at, inS: Math.round(n.inS), dir: n.dir });
      this._log('warn', t, n.to);
      if (n.to === 'high') { au?.play('lava_bell'); this._rumble(0.9); }
      else au?.play('lava_whistle', { params: { kind: 'warn' } });
    }
    // the countdown's last 3 s
    if (st.warn) { const k = Math.ceil(st.next.inS); if (k <= 3 && k >= 1 && k !== this.tickN) { this.tickN = k; au?.play('lava_tick', { pitch: st.next.to === 'high' ? 1 : 0.8 }); } }
    else this.tickN = -1;
    if (st.phase !== P.phase) {
      if (st.phase === 'rise' || st.phase === 'fall') {
        const m = st.move;
        emit('lava:move', { dir: st.dir, from: st.dir > 0 ? this.W.low : this.W.high, to: st.dir > 0 ? this.W.high : this.W.low, dur: m ? m.dur : T.rise, at: m ? m.t0 : t });
        this._log('move', t, st.phase);
        if (st.dir > 0) { au?.play('lava_erupt'); au?.play('lava_siren_up'); emit('shake', { amount: 0.25, dur: 0.6 }); this._rumble(0.9); }
        else { au?.play('lava_hiss'); au?.play('lava_siren_down'); this._rumble(0.5); this._drain(true); }
      } else {
        emit('lava:rest', { level: st.phase, y: +st.y.toFixed(3) });
        this._log('rest', t, st.phase);
        if (st.phase === 'low') { if (this._finalNear()) this._deferW = t + 3.5; else au?.play('lava_whistle', { params: { kind: 'clear' } }); this._drain(false); }
        else au?.play('lava_lock');
        this._rumble(0.15);
      }
    }
    P.phase = st.phase; P.warn = st.warn; P.at = st.next?.at ?? null;
  }
  _log(k, t, v) { const E = this.stats.events; if (E.length < 400) E.push([k, +t.toFixed(2), v]); }
  _call(key, n, big = false) {
    const T = this.W.def.text || {}, row = T[key];
    if (!row || this.m.attract) return;
    const sub = row[1] ? row[1].replace('{n}', n != null ? String(n) : '') : '';
    this.S.callout(row[0], sub, big);
    // a counting sub-line ("Off the low ground: 10", "The stones sink in 16") keeps counting while it shows (_calls)
    const el = row[1] && row[1].includes('{n}') ? G.hud?.callouts?.lastElementChild?.querySelector?.('.iw-call__sub') : null;
    this._cd = el ? { el, key, tpl: row[1], txt: sub } : null;
  }
  // per frame: the counting callout's number; the EBB callout and all-clear held back off a mode's final banner
  _calls(t, st) {
    const C = this._cd;
    if (C) {
      if (!C.el.isConnected) this._cd = null;
      else {
        const nx = st.next;
        let n = null;
        if (C.key === 'warnRise' && st.warn && nx && nx.to === 'high') n = Math.max(1, Math.ceil(nx.inS));
        else if (C.key === 'warnFall' && nx && nx.to === 'low') n = Math.max(0, Math.round(this._stoneDeadlyIn({ at: nx.at, dur: nx.dur, inS: nx.inS })));
        const txt = n === null ? C.txt : C.tpl.replace('{n}', String(n));
        if (txt !== C.txt) { C.txt = txt; C.el.textContent = txt; }
      }
    }
    if (this._deferC != null && t >= this._deferC) { this._deferC = null; this._call('low'); }
    if (this._deferW != null && t >= this._deferW) { this._deferW = null; if (!this.m.attract) G.audio?.play('lava_whistle', { params: { kind: 'clear' } }); }
  }
  // Zone Control's FINAL 30 (centre only) lands within 2.5 s of now
  _finalNear() { return !!this.m.zones && Number.isFinite(this.m.duration) && this.m.time > 0 && Math.abs(this.m.time - (ZONES.finalCentre ?? 30)) < 2.5; }
  // s from a fall warning to the moment the stones turn deadly (the ledges dry)
  _stoneDeadlyIn(e) {
    const S = this.sched, k = this.W.riders.find((r) => r.sink)?.sink, at = k ? k.at : this.W.low + 0.45;
    const tc = crossTime({ t0: e.at, dir: -1, dur: e.dur || S.T.fall }, at, S);
    return tc === null ? e.inS : tc - this.clock.t;
  }

  // ----------------------------------------------------------------------- riders
  placeRiders() {
    if (this.placed || !G.level) return;
    this.placed = true;
    // a socketed float's rim (Organs A and B stand in a notch in the island): the static floor round its footprint, read
    // before the riders are in the level; a device riding its side below that is inside the island (sweepDevices)
    for (const R of this.riders) {
      const r = R.r;
      if (r.sink || r.inLake) continue;
      let rim = -Infinity;
      for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, d = (r.shape === 'hex' ? r.r : Math.hypot(r.parts[0].hx, r.parts[0].hz)) + 0.45; rim = Math.max(rim, G.level.groundHeight(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d, r.top1 + 0.5)); }
      R.rim = rim > -Infinity && rim > r.top0 - r.depth ? rim : null;
    }
    for (const R of this.riders) {
      R.blocks = R.r.parts.map((p, k) => {
        const b = G.level.addDynamic({ tag: 'lava:' + R.r.id + ':' + k, perch: R.r.kind === 'stone' && p.body, roof: !p.body && p.roof !== false });
        b.lavaRider = R;
        if (p.body && R.paint && R.paint[k]) b.inkPaint = R.paint[k];
        return b;
      });
    }
    this._riders(this.clock.t, this.st, true);
  }
  _riders(t, st, snap) {
    const S = this.sched, kill = LAVA.kill;
    for (const R of this.riders) {
      const r = R.r;
      let top, solid = true;
      if (r.sink) { R.rel = stoneRel(r, t, S, st); top = st.y + R.rel; solid = R.rel >= kill - 1e-9; }
      else top = riderTop(r, st.y, S);
      const parked = r.sink && R.rel <= r.sink.rel[0] + 1e-4;
      if (r.sink && solid !== R.solid) {
        emit('lava:rider', { id: r.id, up: solid });
        if (solid) G.audio?.play('lava_pop', { pos: _v.set(r.x, st.y, r.z), volume: 0.6 });
        this._riderChanged = true;
      }
      R.top = top; R.solid = solid; R.parked = parked;
      // a stone's boulder (Race 3's cover) heaves up out of the lava as its stone turns solid and sinks back as it stops
      // being solid, over its first / last 0.12 m of relative travel (~0.3 s): never a rock in the lava you can't stand
      // on (it stood 0.55 m proud of the surface, without a collider, for 1.6 s of every rise and fall). The collider
      // and the mesh (lavaFx: scaled from the stone's top) follow the same factor
      R.bk = r.sink ? (solid ? Math.min(1, Math.max(0, (R.rel - kill) / BOULDER_GROW)) : 0) : 1;
      if (!R.blocks.length) continue;
      r.parts.forEach((p, k) => {
        const b = R.blocks[k];
        if (parked || (!p.body && R.bk <= 0.001)) { G.level.moveDynamic(b, _v.set(r.x, -50, r.z), _v2.set(0.1, 0.1, 0.1), 0); b.solid = false; return; }
        const q = partPose(r, p, top, _pp);
        if (!p.body && R.bk < 1) { q.hy *= R.bk; q.cy = top + p.y0 + q.hy; }
        G.level.moveDynamic(b, _v.set(q.cx, q.cy, q.cz), _v2.set(q.hx, q.hy, q.hz), q.yaw);
        b.solid = solid;
        if (snap) b.dp?.set(0, 0, 0);
      });
      if (R.frame) R.frame.pos.set(r.x, top - r.depth, r.z);
    }
  }
  // the floats' ink: one deck paint per hex rider (its bounding square; the hexagon is what you see and stand on), the
  // lookout's six sides on its column boxes' short faces (ink: 'all'); each body block's inkPaint reads both
  _floatPaints() {
    for (const R of this.riders) {
      const r = R.r;
      if (r.kind === 'stone' || !r.ink) continue;
      const frame = (R.frame = { pos: new THREE.Vector3(r.x, r.top0 - r.depth, r.z), yaw: r.yaw });
      const hx = r.shape === 'hex' ? r.r : r.parts[0].hx, hz = r.shape === 'hex' ? (Math.sqrt(3) * r.r) / 2 : r.parts[0].hz;
      const deck = new MaskPaint(frame, { hx, hz, h: r.depth, rim: 0.12, ppm: 40 }, ['deck']);
      const sides = r.ink === 'all' ? r.parts.map((p) => (p.body ? new MaskPaint({ pos: frame.pos, get yaw() { return r.yaw + p.yaw; } }, { hx: p.hx, hz: p.hz, h: r.depth, ppm: 32 }, ['+z', '-z']) : null)) : null;
      R.deck = deck; R.sides = sides;
      R.paint = r.parts.map((p, k) => (p.body ? { groundTeam: (pos) => deck.groundTeam(pos), wallTeam: (pos, n) => (sides && sides[k] ? sides[k].wallTeam(pos, n) : 0), deck, side: sides && sides[k] } : null));
      R.paint.deck = R.paint[0];
    }
  }

  // ----------------------------------------------------------------------- floors, burn, devices
  _floors() {
    const y = this.y;
    for (const d of this.W.drown) { const gone = y > d.top + LAVA.gone; if (d.b.absent !== gone) { d.b.solid = !gone; d.b.absent = gone; } }
  }
  // the burn, on the furthest stage time reached (tMax: see the constructor). A step from tMax to a later t burns the
  // cells whose centres lie in (L(tMax), the highest L over the step]: everything below L(tMax) is already bare (nothing
  // inks under it: inkClip reads tMax too). A clock that went back burns nothing. force (a test's jump): a new timeline,
  // every lava cell under the surface cleared
  _burn(t, force) {
    const W = this.W, P = W.paint, C = W.cells;
    const t0 = this.tMax;
    if (!force && !(t > t0)) return;
    const top = force ? (t > t0 ? Math.max(this.maxOver(t0, t), this.y) : this.y) : this.maxOver(t0, t);
    this.tMax = force ? t : Math.max(t0, t);
    const now = this.yAt(this.tMax);
    this._burnSides(t0, force);
    if (!force && top <= this.burnY + 0.004) { if (now < this.burnY) this.burnY = now; return; }   // (a fall: the pointer follows the surface down)
    if (P && C) {
      // cells whose centres the surface passed: the sorted list's slice (burnY, top]
      const lo = force ? 0 : lowerBound(C.y, this.burnY), hi = lowerBound(C.y, top);
      if (hi > lo) {
        const sample = [];
        const n = P.clearCells(C.ids.subarray(lo, hi), sample, 24);
        this.stats.burned += n;
        if (n) this.W.look?.steam(sample, P);
        if (n && G.time - (this._sizT || -9) > 0.12) { this._sizT = G.time; G.audio?.play('lava_sizzle', { volume: 0.5 }); }
      }
      W.burnAtlas(top);
    }
    this.burnY = now;
  }
  // the lookout's inkable sides (ink: 'all'): the waterline on them, in the rider's own frame (m above its base), at
  // stage time t. A fall carries the column down 0.95 m against the lava, so the line climbs its sides (and drops on a
  // rise): side ink the surface passes is burned like the level's, and no splat inks under it (onSplat)
  _sideW(R, t) { const st = lavaAt(t, this.sched, this.otAt, this.held), top = riderTop(R.r, st.y, this.sched); return st.y - (top - R.r.depth); }
  _sideWMax(R, t0, t1) { let w = this._sideW(R, t1); if (t1 > t0) { const n = Math.min(240, Math.ceil((t1 - t0) / 0.25)); for (let i = 0; i < n; i++) w = Math.max(w, this._sideW(R, t0 + ((t1 - t0) * i) / n)); } return w; }
  _burnSides(t0, force) {
    for (const R of this.riders) {
      if (!R.sides) continue;
      const w = force ? this._sideW(R, this.tMax) : this._sideWMax(R, t0, this.tMax), was = R.sideW ?? -Infinity;
      if (force || w > was + 0.004) { for (const s of R.sides) s?.clearBelow(w); R.sideW = this._sideW(R, this.tMax); }
      else { const now = this._sideW(R, this.tMax); if (now < was) R.sideW = now; }
    }
  }
  // the owner's sweep: every device of this screen's that the lava has reached (or a sinking stone took) is destroyed
  // with a sizzle, no blast, no ink; its owner's end record ends the ghosts everywhere. (Module-private until the subs
  // package's G.deploy.crushIn lands: then S.crushIn({ where: (p) => this.under(p, -0.05) }, 'lava') replaces the walk.)
  sweepDevices() {
    this.stats.sweeps++;
    let n = this.S.crushIn({ where: (p) => this.under(p, -0.05) }, 'lava');
    const items = G.subs?.items;
    if (items) for (const it of items) {
      if (it.ghost || !DEVICE_STATES.has(it.state) || !it.pos) continue;
      // under the lava; or riding a socketed Organ (A, B: in the island's notch) down past its socket's rim — a device
      // stuck to its side would sink into the 0.15 m seam inside the island and live on there
      const Rr = it.ride?.lavaRider, how = this.under(it.pos, -0.05) ? 'lava' : Rr && Rr.rim != null && it.pos.y < Rr.rim - 0.03 ? 'crush' : null;
      if (!how) continue;
      this.fizzle(it.pos, 'device');
      G.subs._destroy(it);
      emit('device:down', { kind: it.kind, team: it.team, pos: it.pos.clone(), by: null, how });
      n++;
    }
    this.stats.devices += n;
    return n;
  }

  // ----------------------------------------------------------------------- queries (the subs read these names)
  surfaceAt(x, z) { return this.W.inRegion(x, z) ? this.y : -Infinity; }
  liquidY(x, z) { return this.surfaceAt(x, z); }
  under(p, depth = 0) { return p.y < this.y + LAVA.kill - depth && this.W.inRegion(p.x, p.z); }
  // feet on a floor at gy at (x, z) would splat now or within `ahead` s
  covers(x, z, gy, ahead = 0) { if (!this.W.inRegion(x, z)) return false; const y = ahead > 0 ? this.maxOver(this.clock.t, this.clock.t + ahead) : this.y; return gy < y + LAVA.kill; }
  // the bot brain's edge and water guards (bots.js _avoidWater / _edgeGuard / _wet, all inside one bot's update) read the
  // ground with that bot's eyes: one on dry ground never steps down onto floor the lava takes within 8 s (a fight's
  // strafe walked bots off the causeway onto the Casting Floor a second before it drowned); one escaping is never
  // stopped by its own drowning floor (the guards froze bots 2 m from the hop in the last 0.5 s) — only by lava there now
  wet(x, z, gy, ahead = 0) {
    const b = this._wb, a = b && b.a;
    if (a && ahead > 0 && a.alive && Math.abs(a.pos.x - x) < 3 && Math.abs(a.pos.z - z) < 3) {
      if (b._lavaEsc) ahead = 0;
      else if (!this.covers(a.pos.x, a.pos.z, a.pos.y - 0.05, LAVA.goalLook)) ahead = Math.max(ahead, LAVA.goalLook);
    }
    // (fix round 2) a Pumice stone's top sinks with the lava, so the level's reach misses it: it is wet when the stone
    // won't be up `ahead` s from now (a duelling bot on the island stepped onto Bravo's Race 7 1.3 s before it sank)
    if (ahead > 0) for (const R of this.riders) {
      const r = R.r;
      if (!r.sink || !R.solid || Math.abs(x - r.x) > 3.2 || Math.abs(z - r.z) > 3.2 || Math.abs(gy - R.top) > 0.2 || !inRider(r, x, z, 0.05)) continue;
      return !this._stoneUpAt(R, this.clock.t + ahead);
    }
    return this.covers(x, z, gy, ahead);
  }
  // (bots.js asks this first thing in every bot's update: the lava never holds a bot; it notes whose update this is)
  botHold(b) { this._wb = b; return false; }
  burns(a) { return !!a && a.alive && !a.superJumpState && this.under(a.pos); }
  // no device is placed where the lava will be within the next warning + move (the rising surface's reach)
  // (fix round 3) a spot with no floor under it — the base of a device that floats on the liquid (b5-int3's Chain Bobber
  // asks at max(floor, liquid): 1.0 m over the lava it rides a rise up, ENGINE §4.2) — is no no-place: every bobber over
  // the lake was refused, even at LOW with no rise coming. The sweep ends whatever the lava does reach
  noPlace(p, r = 0) {
    if (!this.W.inRegion(p.x, p.z)) return false;
    const L = G.level, gh = L ? L.groundHeight(p.x, p.z, p.y + 0.05) : p.y;
    if (!(gh > p.y - 0.3) && !(L && this._drownedUnder(L, p))) return false;
    const T = this.sched.T; return p.y < this.maxOver(this.clock.t, this.clock.t + T.warn + T.rise + 1) + LAVA.kill + 0.05;
  }
  // a drowned floor (its collider off while the lava covers it) under p within 0.3 m (noPlace: it is still a floor)
  _drownedUnder(L, p) {
    const ids = L.queryBlocks(p.x - 0.01, p.z - 0.01, p.x + 0.01, p.z + 0.01, (this._dq ||= []));
    for (const id of ids) { const b = L.blocks[id]; if (!b.lavaDrown) continue; const top = b.center.y + b.half.y; if (top > p.y - 0.3 && top <= p.y + 0.05 && L.pointInBlock(b, _v.set(p.x, top - 0.02, p.z), 0.001)) return true; }
    return false;
  }
  danger(pos, pad = 0.5) { return this.covers(pos.x, pos.z, pos.y - pad * 0.2, 10); }
  // the height below which ink may not land in the region, for a splat painted at stage time et
  // (now: the furthest stage time reached — the burn's tMax — so a clock easing back never lets ink under the line)
  inkClip(et) { const now = Math.max(this.clock.t, this.tMax); if (et === undefined || et === null) et = this.clock.t; return et < now ? this.maxOver(et, now) : this.yAt(et); }
  splatTime(c, radius) {
    const B = this.W.box, r3 = radius * 3;
    if (c.y - r3 > this.W.high + 0.1) return undefined;
    if (c.x + r3 < B.x0 || c.z + r3 < B.z0 || c.x - r3 > B.x0 + B.nx * RES || c.z - r3 > B.z0 + B.nz * RES) return undefined;
    return +this.clock.t.toFixed(2);
  }
  // a splat: the floats' own ink; a sizzle where it lands in the lava
  onSplat(c, r, team, opts) {
    for (const R of this.riders) {
      if (!R.deck || !R.blocks.length) continue;
      if (Math.abs(c.x - R.r.x) > R.r.r + r + 3 || Math.abs(c.z - R.r.z) > R.r.r + r + 3) continue;
      R.deck.splat(c, r, team, { seed: opts?.seed });
      if (R.sides) {
        // (no ink under the waterline on its sides: the highest the line stood from the painter's time to now, as inkClip)
        const now = Math.max(this.clock.t, this.tMax), et = opts?.et ?? this.clock.t, clip = this._sideWMax(R, Math.min(et, now), now);
        for (const s of R.sides) if (s) { s.clipB = clip; s.splat(c, r, team, { seed: opts?.seed }); s.clipB = -Infinity; }
      }
    }
    if (this.under(c, -0.2) && G.time - (this._splT || -9) > 0.2) { this._splT = G.time; this.fizzle(c, 'ink'); }
  }
  fizzle(p, what) {
    this.stats.fizzles++;
    this.W.look?.fizzle(p, what);
    if (G.time - (this._fzT || -9) > 0.08) { this._fzT = G.time; G.audio?.play('lava_sizzle', { pos: p.clone ? p.clone() : new THREE.Vector3(p.x, p.y, p.z), volume: 0.45 }); }
  }
  // Bazookarp: 1 = standable at that rest, per nav node (pure: from the nodes' kinds and poses)
  restMask(level) {
    const M = this.W.navMeta, nav = this.W.nav;
    if (!M || (level !== 'low' && level !== 'high')) return null;
    const key = '_rm_' + level;
    if (this[key]) return this[key];
    const N = M.kind.length, out = new Uint8Array(N), H = level === 'high';
    for (let i = 0; i < N; i++) {
      if (!nav.valid[i]) continue;
      const k = M.kind[i];
      if (k === 0) out[i] = 1;
      else if (k === 1) out[i] = H ? 0 : 1;
      else out[i] = M.pose[i] === (H ? 1 : 0) ? 1 : 0;
    }
    return (this[key] = out);
  }
  // Bazookarp (SPEC §5.5; fix round 3, b5-int3's karpField): the Carp Field's two lava states, LOW and HIGH, from
  // restMask — [{ key: 'low' | 'high', nodeOk(id) }]. The field is built with them at the mode's load and switches to
  // field.stateOf(to) at every lava:warn { to } (bazookarp.js), so from a warning on it reads the coming rest level
  karpStates() {
    const lo = this.restMask('low'), hi = this.restMask('high');
    if (!lo || !hi) return [];
    return [{ key: 'low', nodeOk: (id) => lo[id] === 1 }, { key: 'high', nodeOk: (id) => hi[id] === 1 }];
  }
  get reach() { return this.W.navMeta?.reach || null; }
  closedNow(id) { return this.shut(id, this.clock.t) > 0; }
  // the volumes the riders sweep over their whole travel (Bazookarp's rest flags)
  sweeps(out) {
    for (const R of this.riders) {
      const r = R.r, t0 = r.sink ? this.W.low + r.sink.rel[0] : r.top0, t1 = r.sink ? this.W.high + r.sink.rel[1] : r.top1;
      for (const p of r.parts) { const q = partPose(r, p, t1, {}); out.push({ x: q.cx, z: q.cz, hx: q.hx, hz: q.hz, yaw: q.yaw, y0: t0 - r.depth, y1: t1 + Math.max(0, p.y1) }); }
    }
    return out;
  }

  // ----------------------------------------------------------------------- actors (this screen's own)
  kill(a) {
    if (!this.burns(a)) return false;
    const by = a.lastDamage < 4 ? a.lastAttacker : null;
    this.W.look?.splash(a.pos, a.team);
    G.audio?.play('lava_sizzle', { pos: a.pos.clone(), volume: 1 });
    a.splat(by, 'lava');
    return true;
  }
  fallCause(a) { return this.W.fallsIn(a.pos.x, a.pos.z) ? 'lava' : null; }
  // (fix round 2) no soft push within ~1.25 m of open lava (the glow's proximity field at the current level): the
  // match's push between overlapping actors moves them with no velocity, so no guard sees it — two bots meeting at a
  // lava lip shoved one in (lava-bots.js trails: an escaper waiting on the edge node, a bot on the Horn Step's tip),
  // and a player could be body-shoved off a lip the same way. Cached per frame
  noPush(a) {
    const c = a._lavaNP;
    if (c && c.f === this._frame) return c.v;
    const v = !!a.alive && this.W.proxAt(a.pos.x, a.pos.z, this.y) > 0.02 && a.pos.y < this.y + 3;
    a._lavaNP = { f: this._frame, v };
    return v;
  }
  // [b5-caldera] fix round A5 (stageMods pushOk, asked by HULLBREAKER's body push, boss.js _pushActors): the pushed spot is
  // fine when there is floor within 0.5 m under the feet there and the lava is not on that floor now. Review 5's bosslava:
  // the push moved squad bots 2.25-2.45 m from the boss off the causeway's east edge into the lava (9 in one round). Feet in
  // the air are measured from the floor under them (a hop beside the body is still pushed along its own floor)
  pushOk(a, x, z, vx, vz) {
    const L = G.level;
    if (!L) return undefined;
    const squid = a.form === 'squid';
    let feet = a.grounded ? a.pos.y : Math.min(a.pos.y, L.groundHeight(a.pos.x, a.pos.z, a.pos.y + 0.05, squid));
    // ([b5-caldera] fix round A6.5: standing on a step's lip by the rim of its foot, its middle already over the dry floor below
    // (the Pour Floor's block, 0.6 m): it is measured from there, or every spot was refused, its own too)
    if (a.grounded) { const g = L.groundHeight(a.pos.x, a.pos.z, a.pos.y + PLAYER.stepUp + 0.05, squid); if (g < feet - 0.5 && g > feet - 1 && !this.covers(a.pos.x, a.pos.z, g, 0)) feet = g; }
    if (!Number.isFinite(feet)) return false;
    const top = feet + PLAYER.stepUp + 0.05, floor = (px, pz) => { const g = L.groundHeight(px, pz, top, squid); return g >= feet - 0.5 && !this.covers(px, pz, g, 0); };
    if (vx === undefined) return floor(x, z);
    // [b5-caldera] fix rounds A6.3, A6.5 (the boss's push asks with a velocity: the one the body keeps plus the rest of its way
    // out, boss.js _pushOne): there is floor under the ground the body covers next too, the foot's radius plus 0.25 s at that
    // velocity, every 0.15 m, each spot measured from the floor before it (a ramp or stairs are floor all the way down; a
    // wall on the way ends the look: the body stops at it). Whether the body fits there is the boss's own question on every
    // stage (boss.js _clear)
    // (one that stands on the very edge by the rim of its foot, its middle over nothing, may be brought back in: no floor is
    // asked for within 0.3 m of where it stands, as long as there is some by then)
    const v = Math.hypot(vx, vz), reach = PLAYER.footRadius + 0.25 * v, here = floor(x, z), rim = !here && a.grounded && v > 1e-3 && !floor(a.pos.x, a.pos.z);
    if (!here && !rim) return false;
    if (v < 1e-3) return true;
    let f = here ? L.groundHeight(x, z, top, squid) : feet, on = here;
    const n = Math.ceil(reach / 0.15), q = reach / n / v;
    for (let i = 1; i <= n; i++) {
      const px = x + vx * q * i, pz = z + vz * q * i, g = L.groundHeight(px, pz, f + PLAYER.stepUp + 0.05, squid);
      _pf[i] = f;
      if (g < f - 0.5 || this.covers(px, pz, g, 0)) {
        if (!on && Math.hypot(px - a.pos.x, pz - a.pos.z) < 0.3) continue;
        // (no floor here: does a wall stand before it?)
        for (let j = 1; j <= i; j++) if (L.pointInside(_pk.set(x + vx * q * j, _pf[j] + PLAYER.stepUp + 0.05, z + vz * q * j), 0)) return on;
        return false;
      }
      f = g; on = true;
    }
    return on;
  }
  // a super jump whose landing will be under the lava (or on a stone that won't be there) lands on the nearest node dry
  // at its arrival instead (≤ 12 m), else on the jumper's own pad.
  // [b5-caldera] fix round A6.14 (ruling 20): one that comes down on a rider (an Organ, a Pumice stone that will be up) lands
  // on its top as it will be at touchdown: an Organ's rises up to 0.6 m in the flight alone, 2.35 m in an Ink Jet's time
  superJumpLanding(a, s) {
    const t1 = this.clock.t + (s.dur || 1.5), to = s.to;
    if (!this._landLost(to, t1)) { const R = this._deckOf(to); if (R) this._onDeck(R, to, this._topAt(R, t1)); return; }
    const n = this._landNode(to, t1);
    if (n) to.set(n.x, n.y, n.z);
    else { const pad = G.level.spawnPads[a.team]; if (pad) to.copy(pad); }
    this.stats.redirects = (this.stats.redirects || 0) + 1;
  }
  // [b5-caldera] fix round A6.14 (ruling 20): the rider a landing spot belongs to, or null: the one whose footprint it is in
  // (whatever its top is now: it moves), unless a static floor stands there above that top; or, on a rider's very rim (a
  // body stands with its middle up to its foot's radius outside), that rider when nothing else is under the spot
  _deckOf(p) {
    if (!this.placed) return null;
    let best = null;
    for (const R of this.riders) {
      const r = R.r;
      if (Math.abs(p.x - r.x) > 4 || Math.abs(p.z - r.z) > 4 || !inRider(r, p.x, p.z, PLAYER.footRadius)) continue;
      const was = R.blocks.map((b) => b.solid);
      for (const b of R.blocks) b.solid = false;
      const g = G.level.groundHeight(p.x, p.z, p.y + 0.3);   // (the floor there without the rider)
      R.blocks.forEach((b, i) => { b.solid = was[i]; });
      if (inRider(r, p.x, p.z)) return g > R.top + 0.05 ? null : R;
      if (g < p.y - 2 && R.top < p.y + 0.6 && (!best || R.top > best.top)) best = R;
    }
    return best;
  }
  _topAt(R, t) { const st = lavaAt(t, this.sched, this.otAt, this.held); return riderTop(R.r, st.y, this.sched, R.r.sink ? stoneRel(R.r, t, this.sched, st) : 0); }
  // p onto R's deck at height top: a spot outside the footprint, or over a part that stands on the deck (the lookout's stub and
  // crown, a stone's boulder: roofs, a body slides off them), goes toward the middle until a body stands there
  _onDeck(R, p, top) {
    const r = R.r;
    const bad = () => !inRider(r, p.x, p.z) || r.parts.some((q) => {
      if (q.body) return false;
      const o = partPose(r, q, 0, _pp), dx = p.x - o.cx, dz = p.z - o.cz, c = Math.cos(o.yaw), s = Math.sin(o.yaw);
      return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - o.hx), Math.max(0, Math.abs(dx * s + dz * c) - o.hz)) < PLAYER.radius - 0.05;
    });
    for (let k = 0; k < 60 && bad(); k++) { const dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz); if (d < 0.05) break; p.x += (dx / d) * 0.05; p.z += (dz / d) * 0.05; }
    p.y = top + 0.02;
  }
  // [b5-caldera] fix round A6.14 (ruling 20): the place an Ink Jet / Zipline returns to rides with the top it is on while it
  // waits, and its marker with it, through the flight home too. Every screen moves them on its own columns (the level is a
  // function of the shared stage clock): nothing crosses the wire
  _rideReturns() {
    const ride = (p) => { const R = p && this._deckOf(p); if (R && R.solid) this._onDeck(R, p, R.top); };
    for (const w of G.specials?.world || []) if (w.kind === 'return' && !w.done) { ride(w.pos); w.group.position.copy(w.pos); }
    for (const a of this.m.actors) { const s = a.specialActive; if (s && s.jumpBack) { ride(s.origin); ride(s.home); } }
  }
  // ([b5-caldera] fix round A5: superJumpLanding's two rules as methods, shared with returnSpot) will a landing at p at
  // stage time t1 be lost — the spot under the lava (or on a stone that won't be there) then, or the floor it comes down on?
  // [b5-caldera] fix round A6.14 (ruling 20): on a rider, by the rider: an Organ's top is always over the lava, a stone counts
  // by whether it is up at touchdown and 3 s on (A6.17), whatever its top is now (it was judged only within 0.6 m of its top now: a
  // take-off spot left in the air by the sinking stone read dry). In the region, a spot with no floor within 2 m under it is lost
  _landLost(p, t1) {
    const D = this._deckOf(p);
    // [b5-caldera] fix round A6.17 (ruling 27): 3 s on, not 1.5 (a kid coming out of a flight needs the time to step off)
    if (D) return !!D.r.sink && !(this._stoneUpAt(D, t1) && this._stoneUpAt(D, t1 + 3));
    const lost = (x, z, y) => this.W.inRegion(x, z) && y < this.maxOver(this.clock.t, t1 + 1.5) + LAVA.kill + 0.05;
    // [b5-caldera] fix round A4 (lava-bots edges at hz=60: a Zipcaster's return — a super jump home to where it was set off —
    // aimed at a spot 2 m up in the air over the Casting Floor, where the bot had set it off mid-hop; the spot itself stood
    // over the lava's reach, the floor under it did not, and the body came down from it into the rise) judged by the floor
    // the landing comes down on, as well as the spot
    // ([b5-caldera] fix round A5.3: whatever the spot's height over it — lava-bots specials, a Jetpack set off 0.23 m up
    // mid-hop over Alpha's Slump shelf: the spot read dry, the shelf under it not, and the return came down on the shelf
    // 0.6 s before it turned deadly; the old rule judged the floor only from 0.3 m up)
    const gTo = G.level ? G.level.groundHeight(p.x, p.z, p.y + 0.3) : p.y;
    if (gTo < p.y - 2 && this.W.inRegion(p.x, p.z)) return true;   // [b5-caldera] fix round A6.14
    return lost(p.x, p.z, p.y) || (gTo > -Infinity && gTo < p.y && lost(p.x, p.z, gTo));
  }
  // the nearest nav node (≤ 12 m) dry at t1 and for 8 s on, or null
  _landNode(to, t1) {
    const nav = G.nav, M = this.W.navMeta;
    let best = -1, bd = Infinity;
    if (nav) for (const n of nav.nodes) {
      if (!nav.valid[n.id]) continue;
      const d = Math.hypot(n.x - to.x, n.z - to.z) + Math.abs(n.y - to.y) * 0.5;
      if (d > 12 || d >= bd) continue;
      if (M && M.kind[n.id] === 2) continue;
      if (M && M.kind[n.id] === 1 && this.maxOver(this.clock.t, t1 + 8) >= M.shutY[n.id]) continue;
      if (this._landLost(n, t1)) continue;
      bd = d; best = n.id;
    }
    return best >= 0 ? nav.nodes[best] : null;
  }
  // [b5-caldera] fix round A5 (LEAD-NOTES A4 §3, the lead's rule: "a special's return never lands anybody in the lava"):
  // stageMods returnSpot — where an Ink Jet / Zipline return (a super jump home, `left` s from now) may land. From a move's
  // warning on (not at a calm LOW or HIGH: nothing to tell yet), when the take-off spot will be under the lava or on a sunk
  // stone at touchdown: the spot superJumpLanding would pick at the launch (the nearest node dry then and 8 s on, ≤ 12 m),
  // else the pad. A moved spot is kept while it stays dry (no flicker); the take-off spot comes back once it is dry again
  // (a fall). null: leave it. The owner's screen asks (specials.js _homeWatch); the marker shows it on every screen
  // [b5-caldera] fix round A6.14 (ruling 20): never back onto a Pumice stone (its touchdown sits close to the stone's sinking:
  // the flight time, asked again each time, would send the marker to and fro); a spot already lost (set off in the air over
  // the lake) moves at a calm level too
  returnSpot(a, at, origin, left) {
    const st = this.st;
    if (!st || !origin) return null;
    const calm = !st.warn && (st.phase === 'low' || st.phase === 'high'), t1 = this.clock.t + (calm ? 0 : left);
    const moved = at.distanceTo(origin) > 0.05;
    if (!this._landLost(origin, t1)) return !moved || calm || this._deckOf(origin)?.r.sink ? null : origin.clone();
    if (moved && !this._landLost(at, t1)) return null;
    const n = this._landNode(origin, t1);
    this.stats.returnMoves = (this.stats.returnMoves || 0) + 1;
    if (n) return new THREE.Vector3(n.x, n.y, n.z);
    const pad = G.level?.spawnPads?.[a.team];
    return pad ? new THREE.Vector3(pad.x, pad.y, pad.z) : null;
  }
  // [b5-caldera] fix round A5 (LEAD-NOTES A4 §3 / A5.3): stageMods botSpecial — no bot sets off a special that moves or
  // parks its body (botSpecials.js bodySpecialOk) from a floor the coming move takes once its warning is on: a floor the
  // rise covers (foot kind 1) from a rise's warning to its end, a sinking stone (kind 2) from a fall's warning to its end
  botSpecial(b, id) {
    const a = b.a, st = this.st;
    if (!st || !a.alive || (!st.warn && (st.phase === 'low' || st.phase === 'high'))) return true;
    const k = this._foot(a).kind, fall = (st.warn && st.next?.to === 'low') || st.phase === 'fall';
    if ((k === 1 && this._rising()) || (k === 2 && fall)) { this.stats.spHeld = (this.stats.spHeld || 0) + 1; return false; }
    return true;
  }
  _stoneUpAt(R, t) { const st = lavaAt(t, this.sched, this.otAt, this.held); return stoneRel(R.r, t, this.sched, st) >= LAVA.kill; }
  // (review 8, the lead's rule for cover standing in drowned ground) a kid held on an off-limits top whose every way off
  // lands in the lava (actor._roofHeldStep: 0.6 s where it stands, so the player sees what happened) is RESCUED as the era
  // engine rescues a kid over water: placed on the nearest dry node — static floor that stands, that the lava does not
  // reach within 8 s, the body fitting — within RESCUE.r (6 m; none there: held on up to RESCUE.wait s for one, then the
  // nearest within 12 m, counted in stats.rescueFar), with a brief invulnerability (RESCUE.invuln), never splatted, never thrown. The owner's screen does it
  // (a teleport: netTp, every screen snaps); its HUD's personal line says NO FOOTING → rescued (_mine)
  rescue(a) {
    const nav = G.nav, M = this.W.navMeta, L = G.level, Ph = G.physics;
    if (!nav || !M || nav !== this.W.nav || !L || !a.alive) return false;
    const t = this.clock.t, p = a.pos, squid = a.form === 'squid';
    let best = -1, bd = RESCUE.far * RESCUE.far;
    for (const n of nav.nodes) {
      const d2 = (n.x - p.x) ** 2 + (n.z - p.z) ** 2;
      if (d2 >= bd || !nav.valid[n.id] || M.kind[n.id] === 2) continue;
      if (M.kind[n.id] === 1 && this.maxOver(t, t + 8) >= M.shutY[n.id]) continue;
      if (this.covers(n.x, n.z, n.y, 8)) continue;
      const g = L.groundHeight(n.x, n.z, n.y + 0.3);
      if (!(Math.abs(g - n.y) < 0.3) || g <= PLAYER.waterY + 0.3) continue;
      if (Ph && !Ph.bodyFits(_v.set(n.x, n.y + 0.02, n.z), PLAYER.radius, PLAYER.stepUp, PLAYER.height * 0.9, squid)) continue;
      bd = d2; best = n.id;
    }
    if (best < 0) return false;
    // (fix round 9, review 9: the 6 m measured from the kid's own move) none within 6 m: hold on for one, up to RESCUE.wait
    // s held in all (the actor asks again every 0.25 s) — in a fall the floor beside the Race dries within a second: from
    // race 3's boulder at the fall's 50 % the nearest dry node stood 6.00–6.04 m off, the shelf's 3.4 m once it was bare —
    // then the nearest within 12 m (the outer walls' middles at HIGH, which no kid reaches)
    if (bd > RESCUE.r * RESCUE.r && (a.roofHeldSum || 0) < RESCUE.wait) return false;
    const n = nav.nodes[best], from = p.clone(), d = Math.sqrt(bd);
    p.set(n.x, n.y + 0.05, n.z); a.vel.set(0, 0, 0); a.netTp = (a.netTp || 0) + 1;
    a.invuln = Math.max(a.invuln || 0, RESCUE.invuln);
    a.lavaRescueT = t;
    const S = this.stats;
    S.rescues = (S.rescues || 0) + 1;
    if (d > RESCUE.r) S.rescueFar = (S.rescueFar || 0) + 1;
    if ((S.rescueLog ||= []).length < 40) S.rescueLog.push({ t: +t.toFixed(2), bot: !!a.isBot, from: [+from.x.toFixed(2), +from.y.toFixed(2), +from.z.toFixed(2)], to: [+n.x.toFixed(2), +n.y.toFixed(2), +n.z.toFixed(2)], d: +d.toFixed(2), block: a.ground?.block ?? -1 });
    if (!this.m.attract) try {
      G.fx?.ring?.(_v.set(from.x, from.y + 0.08, from.z), UP, RESCUE.color, { radius: 1.2, life: 0.45 });
      G.fx?.ring?.(_v.set(n.x, n.y + 0.08, n.z), UP, RESCUE.color, { radius: 1.6, life: 0.5 });
    } catch (e) { /* optional */ }
    return true;
  }
  // a snap put someone's floor under the lava: shove them to the nearest node dry for 8 s
  _escapeShove() {
    const nav = G.nav, M = this.W.navMeta;
    if (!nav || !M) return;
    for (const a of this.m.actors) {
      if (!a.alive || a.remote || a.superJumpState || !this.covers(a.pos.x, a.pos.z, a.pos.y, 0.3)) continue;
      // (its floor's node from its feet — on a stone, the stone's — never a node a tier above or below it)
      const blk = a.ground?.block >= 0 ? G.level?.blocks[a.ground.block] : null, Rs = blk?.lavaRider;
      const s = Rs && Rs.r?.sink ? this._riderNode(this.riders.indexOf(Rs), a.pos) : this._nodeAt(a.pos, 0.6), e = s >= 0 ? M.exit[s] : -1;
      if (e < 0) continue;
      const n = nav.nodes[e];
      if (Math.hypot(n.x - a.pos.x, n.z - a.pos.z) > 12) continue;
      a.pos.set(n.x, n.y + 0.05, n.z); a.vel.set(0, 0, 0);
    }
  }
  _splatted(e) {
    if (e?.cause !== 'lava' || !e.victim) return;
    const v = e.victim, st = this.st;
    // a "warned" lava death: during a rise, its warning, or HIGH (the surge's own), i.e. any rise the HUD announced
    const warned = st.phase !== 'low' || st.warn;
    this.stats.byTeam[v.team] = (this.stats.byTeam[v.team] || 0) + 1;
    if (warned) this.stats.warned++;
    if (this.stats.deaths.length < 200) this.stats.deaths.push({ t: +this.clock.t.toFixed(1), team: v.team, bot: !!v.isBot, x: +v.pos.x.toFixed(1), z: +v.pos.z.toFixed(1), y: +v.pos.y.toFixed(2), phase: st.phase, warn: st.warn, by: !!e.attacker });
  }
  _lookout(dt) {
    // (stats for the bot targets: seconds anyone stands on an Organ at HIGH, per column; and per team on a lookout,
    // with the long-range kits' share)
    if (!this.placed || this.st.phase !== 'high') return;
    const S = this.stats;
    S.lookTeam ||= [0, 0]; S.lookLong ||= [0, 0];
    for (const a of this.m.actors) {
      if (!a.alive || !a.grounded || a.ground?.block === undefined) continue;
      const b = G.level.blocks[a.ground.block];
      if (!b || !b.lavaRider || b.lavaRider.r.kind === 'stone') continue;
      const k = b.lavaRider.r.base;
      S.lookout[k] = (S.lookout[k] || 0) + dt;
      if (b.lavaRider.r.look?.role === 'lookout' && (a.team === 0 || a.team === 1)) { S.lookTeam[a.team] += dt; if (LOOKOUT_KINDS.has(a.weapon?.kind)) S.lookLong[a.team] += dt; }
    }
  }

  // ----------------------------------------------------------------------- the lookout claim (bots)
  // The user asked for platforms "used as lookouts", and eight + three matches showed goal weights and a chance climb
  // barely sent a bot up. So at HIGH the lookout is a planned objective: each team's best long-range bot (charger 3,
  // splatling / spinner / bow 2.5, else a kit with ≥ 10 m of range by its reach) claims its OWN side's lookout from the
  // moment the column starts up (it walks to the foot of the climb and goes up as the HIGH pose opens) and holds the top
  // until the fall warning, fighting and painting from there. On this screen's bots only (the host's in a room); a
  // claimant that dies is replaced while ≥ 8 s of the window are left. Runs every 0.5 s.
  _lookPlan(t) {
    const M = this.W.navMeta, nav = G.nav;
    if (!M || !nav || nav !== this.W.nav || this.m.attract || !this.placed) return;
    const P = this._lp || (this._lp = this._lookSetup());
    if (!P) return;
    const st = this.st, nx = st.next;
    // (from the rise warning: the claimant walks to the climb's foot while the column is still low, and goes up as its
    // HIGH pose opens — claimed at the rise itself, chargers from their pads reached the top 18–23 s later)
    const active = (st.warn && nx && nx.to === 'high') || st.phase === 'rise' || (st.phase === 'high' && !(st.warn && nx && nx.to === 'low'));
    const left = st.phase === 'high' && nx && nx.to === 'low' ? nx.at - this.sched.T.warn - t : st.phase === 'rise' || st.warn ? 20 : Infinity;
    for (let team = 0; team < 2; team++) {
      const T = P[team];
      if (!T) continue;
      const cur = T.claim;
      // [b5-caldera] fix round A6.1 (LEAD-NOTES A4 §8): Tower Command — a claimant made a rider, or with the tower out of its
      // reach for 2 s, comes down (matches had the team's rider stand up there 23 s with the tower 30 m away)
      if (cur && cur._look === T.L && this.m.tower) {
        T.L.idle = this._lookUse(cur, T, 3) ? 0 : (T.L.idle || 0) + 0.5;
        if (cur.tRole === 'ride' || T.L.idle >= 2) {
          cur._lookBan = t + 8; this.stats.lookTowerOuts = (this.stats.lookTowerOuts || 0) + 1;
          if (T.L.log && !T.L.log.end) { T.L.log.end = cur.tRole === 'ride' ? 'rider' : 'tower'; T.L.log.at = +t.toFixed(1); T.L.log.held = +T.L.held.toFixed(1); }
          this._lookRelease(cur); T.claim = null; continue;
        }
      }
      if (!active) { if (cur) this._lookRelease(cur); T.claim = null; continue; }
      // (fix round 4: a mid-range claimant not yet up hands the claim to a long-range kit of its team that is free again — the
      // team's only charger / bow claimed first, was splatted on the way, respawned, and the claim had passed to a blaster
      // for good: lava-match's lookout check failed in 3 of 6 matches with one long-range kit)
      if (cur && cur.a.alive && cur._look === T.L && cur.a.bot === cur && !(!T.L.on && !LOOKOUT_KINDS.has(cur.a.weapon?.kind) && this.m.actors.some((a) => a.bot && !a.remote && a.alive && a.team === team && a.bot !== cur && LOOKOUT_KINDS.has(a.weapon?.kind) && !a.bot._lavaEsc && !(a.bot._lookBan > t) && a.bot.tRole !== 'ride' && !this._foot(a).kind))) continue;
      if (cur) this._lookRelease(cur);
      T.claim = null;
      if (left < 8) continue;
      let best = null, bs = 0;
      for (const a of this.m.actors) {
        const b = a.bot;
        if (!b || a.remote || !a.alive || a.team !== team || b._lavaEsc || b.tRole === 'ride' || b._lookBan > t) continue;   // (fix round 4: _lookBan, a claim it stalled on)
        if (!this._lookUse(b, T, 0)) continue;   // [b5-caldera] fix round A6.1
        if (this._foot(a).kind) continue;   // (not off a stone or a drowning ledge: from its feet)
        const k = a.weapon?.kind, rg = typeof b._range === 'function' ? b._range() : 0;
        let s = LOOKOUT_KINDS.has(k) ? (k === 'charger' ? 3 : 2.5) : rg >= 10 ? 1 + rg / 40 : 0;
        if (!s) continue;
        s -= Math.hypot(a.pos.x - T.x, a.pos.z - T.z) / 60;
        if (s > bs) { bs = s; best = b; }
      }
      if (best) {
        T.L = { ri: T.ri, ids: T.ids, foot: T.foot, path: null, goal: -1, pi: 0, reT: 0, held: 0, log: null };
        best._look = T.L; T.claim = best; this.stats.lookClaims = (this.stats.lookClaims || 0) + 1;
        const LG = (this.stats.lookLog ||= []);
        if (LG.length < 40) { T.L.log = { t: +t.toFixed(1), team, who: best.a.name, kit: best.a.weapon?.kind, up: null, held: 0, end: null }; LG.push(T.L.log); }
      }
    }
  }
  // [b5-caldera] fix round A6.1: is bot b of use on the lookout of plan T? In Tower Command: not the team's rider, and only with
  // the tower in its reach from up there (+ slack m), or a foe it is fighting; every other mode: always
  _lookUse(b, T, slack) {
    const tw = this.m.tower;
    if (!tw || !tw.pos) return true;
    if (b.tRole === 'ride') return false;
    return (slack > 0 && b.mode === 'fight') || Math.hypot(tw.pos.x - T.x, tw.pos.z - T.z) <= b._range() * 1.05 + slack;
  }
  _lookSetup() {
    const M = this.W.navMeta, nav = G.nav, pads = G.level?.spawnPads;
    if (!M || !pads) return null;
    const looks = this.W.riders.map((r, i) => [r, i]).filter(([r]) => !r.sink && r.look?.role === 'lookout');
    if (!looks.length) return null;
    const out = [null, null];
    for (let team = 0; team < 2; team++) {
      const pad = pads[team];
      if (!pad) continue;
      looks.sort((p, q) => Math.hypot(p[0].x - pad.x, p[0].z - pad.z) - Math.hypot(q[0].x - pad.x, q[0].z - pad.z));
      const [r, ri] = looks[0];
      const ids = this._lookNodes().filter((id) => M.rider[id] === ri);
      // the foot of its climb: the static end of the step link onto its cluster's first column
      let foot = -1;
      for (const s of this.W.steps) { const e = s.a.pt ? s.a : s.b.pt ? s.b : null, o = e === s.a ? s.b : s.a; if (!e || o.rider == null || o.rider < 0) continue; const q = this.W.riders[o.rider]; if (q && !q.sink && Math.hypot(q.x - r.x, q.z - r.z) < 12) { foot = nav.nearest({ x: e.pt[0], y: 1.2, z: e.pt[1] }, 1.2); break; } }
      if (ids.length) out[team] = { ri, ids, foot, x: r.x, z: r.z, claim: null, L: null };
    }
    return out;
  }
  _lookRelease(b) {
    const L = b._look;
    b._look = null;
    if (L?.log && !L.log.end) { L.log.end = !b.a.alive ? 'splatted' : b.mode === 'refill' ? 'refill' : 'released'; L.log.at = +this.clock.t.toFixed(1); L.log.held = +L.held.toFixed(1); }
    if (L && b.path && (b.path === L.path || L.on)) { b.path = null; b.goalTimer = 0; b.repath = 0; }
  }
  _onLookout(a, ri) { if (!a.grounded || a.ground?.block === undefined) return false; const b = G.level.blocks[a.ground.block]; return !!b && b.lavaRider === this.riders[ri]; }
  // the claimant's frame (from botAct): up there, it holds (stands to paint, its duel's footwork kept on the deck); on
  // the way, its route is kept against the brain's own goal picks and walked even in a fight (the aim and the trigger
  // stay the brain's); at the foot while the column is still rising it waits
  _lookAct(b, dt, it, move) {
    const a = b.a, L = b._look, nav = G.nav, t = this.clock.t, M = this.W.navMeta;
    const up = this._onLookout(a, L.ri);
    // (on a stone or a drowning ledge the escape and the brain have it: no claim route from there)
    if (!up && this._foot(a).kind) { L.path = null; return; }
    void M;
    // (fix round 6, review 6 issue 4: a claimant busy with its life once the top is climbable lets the claim go. Both of one
    // lava.js run's claimants reached the island's foot, then fought, retreated and refilled there until the fall warning —
    // never up, their route still at the top, so neither the foot's time-out nor the stall release fired. Over LOOK_BUSY s in
    // a fight, a retreat or a refill below the top after its HIGH-pose nodes open, the claim goes and it is passed over 8 s:
    // the plan hands it to the team's next kit)
    // (and only while it makes no headway: the first cut counted a claimant walking its route in a fight — the route is
    // walked in a fight, see above — and let the claim go halfway up the climb, 2 of 3 lava.js runs: a new best distance to
    // the top by 0.4 m, or a waypoint of its claim's route passed, within the last LOOK_PROG s is headway)
    const open = !up && L.ids.some((id) => this.shut(id, t) === 0);
    if (open) {
      const R = this.riders[L.ri];
      let dh = Infinity; for (const id of L.ids) { const n = nav.nodes[id]; dh = Math.min(dh, Math.hypot(n.x - a.pos.x, n.z - a.pos.z)); }
      const d = dh + Math.max(0, (R ? R.top : a.pos.y) - a.pos.y);
      const onRoute = !!L.path && b.path === L.path;
      if (onRoute && L.progPath !== L.path) { L.progPath = L.path; L.progPi = b.pi; }   // (a new route: its own count)
      if (L.progT == null || d < L.bestD - 0.4 || (onRoute && b.pi > L.progPi)) { L.progT = t; L.bestD = Math.min(d, L.bestD ?? Infinity); }
      if (onRoute) L.progPi = Math.max(L.progPi, b.pi);
    }
    if (open && (b.mode === 'fight' || b.mode === 'refill' || b.mode === 'retreat') && t - L.progT > LOOK_PROG) {
      L.busyT = (L.busyT || 0) + dt;
      if (L.busyT > LOOK_BUSY) {
        b._lookBan = t + 8; this.stats.lookBusyOuts = (this.stats.lookBusyOuts || 0) + 1;
        if (L.log && !L.log.end) { L.log.end = 'busy'; L.log.at = +t.toFixed(1); L.log.held = +L.held.toFixed(1); }
        this._lookRelease(b); for (const T of this._lp || []) if (T && T.claim === b) T.claim = null;
        return;
      }
    }
    if (b.mode === 'retreat' || (b.mode === 'refill' && !up)) { L.path = null; L.on = false; return; }   // (its life, its tank first)
    b.goalTimer = Math.max(b.goalTimer || 0, 0.6); b.repath = Math.max(b.repath || 0, 0.6);
    // dry on the top: it stays — the brain's refill paints a puddle where it stands and swims in it (the deck takes ink)
    // (fix round 4: and held on purpose — perchUntil — while it waits for its tank there: a shooter that ran dry up top
    // stood 13.5 s for the kid's slow refill and read as stuck, lava-match)
    if (up && b.mode === 'refill') { const here = nav.nearest(a.pos, 1.2, true); if (here >= 0) { b.path = [here]; b.pi = 0; b.goal = here; } L.on = true; L.held += dt; this.stats.lookHold = (this.stats.lookHold || 0) + dt; b.perchUntil = b.t + 0.3; return; }
    if (up) {
      L.on = true; L.held += dt; this.stats.lookHold = (this.stats.lookHold || 0) + dt;
      if (L.log && L.log.up === null) L.log.up = +t.toFixed(1);
      b.perchUntil = b.t + 0.3;   // (holding a spot on purpose: not stuck — the harnesses' stuck rule reads it)
      const here = nav.nearest(a.pos, 1.2, true);
      if (here >= 0) { b.path = [here]; b.pi = 0; b.goal = here; }
      // (its duel's footwork at a walk, and only where it and its momentum stay well inside the top: at a run the footwork
      // carried one off the lookout's lake side as the column rose)
      if (b.mode !== 'fight') move.set(0, 0, 0);
      else { move.multiplyScalar(0.5); if (!inRider(this.W.riders[L.ri], a.pos.x + move.x * 0.7 + a.vel.x * 0.35, a.pos.z + move.z * 0.7 + a.vel.z * 0.35, -0.9)) move.set(0, 0, 0); }
      // no hops or dodge rolls up there: a Twinfire roll (jump while firing) carried a claimant off the top into the lava
      // twice in one match (its edge check reads the island 3.45 m below as ground)
      it.squid = false; it.jump = false; b._needJump = false;
      return;
    }
    L.on = false;
    // (fix round 5, review 5 issue 4: the foot wait's own time-out. The stall release below skips a claimant whose goal is the
    // climb's foot, and in one lava.js run of two both claimants stood at their feet from the rise to the fall warning, never
    // up. From the moment its lookout is climbable — the top's HIGH-pose nodes open — a claimant whose goal is still the foot
    // has found no way up in each 0.8 s re-plan: after FOOT_WAIT s of that the claim goes, and it is passed over 15 s)
    if (L.goal === L.foot && L.foot >= 0 && L.ids.some((id) => this.shut(id, t) === 0)) {
      if (L.footT == null) L.footT = t;
      if (t - L.footT > FOOT_WAIT) {
        b._lookBan = t + 15; this.stats.lookFootOuts = (this.stats.lookFootOuts || 0) + 1;
        if (L.log && !L.log.end) { L.log.end = 'foot-timeout'; L.log.at = +t.toFixed(1); L.log.held = +L.held.toFixed(1); }
        this._lookRelease(b); for (const T of this._lp || []) if (T && T.claim === b) T.claim = null;
        return;
      }
    } else L.footT = null;
    // (fix round 4: a claimant that makes no 0.6 m in 5 s on its way up — not waiting at the climb's foot — lets the claim go
    // and is passed over for 15 s: a bow at Organ A~'s foot on enemy ink its shots never covered, its hop refused, stood
    // there 10.75 s in a Zone Control match; another claimant takes it)
    { const S = L.stall || (L.stall = { x: a.pos.x, z: a.pos.z, t, last: t });
      if (L.goal === L.foot || Math.hypot(a.pos.x - S.x, a.pos.z - S.z) > 0.6 || t - S.last > 0.5) { S.x = a.pos.x; S.z = a.pos.z; S.t = t; }
      S.last = t;
      if (t - S.t > 5) { b._lookBan = t + 15; this.stats.lookStalls = (this.stats.lookStalls || 0) + 1; if (L.log && !L.log.end) { L.log.end = 'stalled'; L.log.at = +t.toFixed(1); L.log.held = +L.held.toFixed(1); } this._lookRelease(b); for (const T of this._lp || []) if (T && T.claim === b) T.claim = null; return; } }
    // (the brain replaced or dropped it — a goal pick, a zone guard holding its ground: put it back; a route the lava
    // shuts is dropped by _replanBots, one the body can't follow by _steer's slip rule below)
    if (L.path && b.path !== L.path) { b.path = L.path; b.pi = L.pi; b.goal = L.goal; }
    // (fix round 4, review 4 issue 4: a route whose next waypoint stands > 0.9 m over its feet on a walk edge — it slipped
    // off, or its column hop fell back after the waypoint advance had passed the hop's node — is planned again from where
    // it stands: a bow stood 6 s at Organ A~'s foot after a failed hop, its route's next edge a walk along A~'s top, and
    // another under the Horn Step's lip; _steer's own slip rule waits for 1.2 m, and the claim put the route back each frame)
    const ry = (q) => (q && M.kind[q.id] === 2 && this.riders[M.rider[q.id]] ? this.riders[M.rider[q.id]].top : q ? q.y : 0);
    if (L.path && b.path === L.path && b.pi > 0 && b.pi < b.path.length && a.grounded) {
      const n = nav.nodes[b.path[b.pi]], et = nav.edgeType(b.path[b.pi - 1], b.path[b.pi]);
      if (ry(n) - a.pos.y > 0.9 && et !== 'jump' && et !== 'climb') { L.path = null; L.reT = 0; b.path = null; this.stats.lookReplans = (this.stats.lookReplans || 0) + 1; }
    }
    const atEnd = !L.path || !b.path || b.pi >= b.path.length;
    if ((atEnd || L.goal === L.foot) && (L.reT -= dt) <= 0) {
      L.reT = 0.8;
      // the nearest lookout node open by the time it gets there (A* reads the windows at arrival), else the climb's foot
      let best = -1, bd = Infinity;
      for (const id of L.ids) { const n = nav.nodes[id], d = Math.hypot(n.x - a.pos.x, n.z - a.pos.z); if (d < bd) { bd = d; best = id; } }
      let ok = false;
      if (best >= 0 && this.shut(best, t + bd * LAVA.sPerM) === 0) { const n = nav.nodes[best]; ok = b._pathTo(_v.set(n.x, n.y, n.z), 0.6) && L.ids.includes(b.goal); }
      if (!ok && L.foot >= 0 && L.goal !== L.foot) { const n = nav.nodes[L.foot]; ok = b._pathTo(_v.set(n.x, n.y, n.z), 0.4); }
      if (ok) { L.path = b.path; L.goal = b.goal; L.pi = b.pi; }
      else if (L.goal === L.foot && L.path) { b.path = L.path; b.pi = L.pi; b.goal = L.goal; }
    }
    if (L.path && b.path === L.path && b.pi < b.path.length) {
      const mv = b._steer(dt);
      if (mv !== move) move.copy(mv);
      if (!b.path) L.path = null;   // (the brain's slip rule dropped it: plan again)
      L.pi = b.pi;
      // up a column's hop: the trigger off, so the press is a jump (a Twinfire's jump while firing is a dodge roll, and a
      // claimant with them never got up)
      // (fix round 3: on enemy ink a jump reaches 0.73 m, short of the next column's 1.15 m: it inks the deck at its feet
      // first, as an escaper does at a step: aimed down behind it, 1.5 s per column at most)
      // (fix round 4: within 2.4 m of the column it steps up as an escaper does — straight at the node, the hop asked for at
      // once and every frame till it is made (bots.js judges each press by the flight steered at the node, hopCheck, and a
      // refused press costs no cool-down), pressed against the face straight across it; the guards off where its line is
      // floor. It asked only once its walk had stalled 0.3 s, and a bow drawing in a duel never stalls: 2 s per column)
      if (b.path && b.pi > 0 && b.pi < b.path.length && nav.edgeType(b.path[b.pi - 1], b.path[b.pi]) === 'jump') {
        const n = nav.nodes[b.path[b.pi]], ny = ry(n), dh = Math.hypot(n.x - a.pos.x, n.z - a.pos.z);
        // (from 3.5 m where the column top's floor runs to the seam: the edge guard stopped a bow 3.3 m off Organ B's node, 1 m
        // short of A's edge — the seam reads as lava — for 2 s)
        const lineOk = dh < 3.5 && this._lineFloor(a, n.x, n.z, dh, 1.1);
        if ((dh < 2.4 || lineOk) && ny - a.pos.y > 0.4) {
          it.fire = false;
          const r = this._stepUp(b, n, ny, dh, lineOk, dt, it, move, true);
          b.hopCheck = true;
          if (r) return r;
        }
      }
    } else if (L.goal === L.foot && L.foot >= 0) {
      // at the foot, the column still on its way up: wait there (a one-node route, so the brain doesn't pick a paint goal
      // every frame meanwhile)
      b.path = [L.foot]; b.pi = 0; b.goal = L.foot;
      b.perchUntil = b.t + 0.3;   // (waiting on purpose: not stuck)
      if (b.mode !== 'fight') move.set(0, 0, 0);
    }
  }

  // ----------------------------------------------------------------------- nav windows and bots
  // 0 open, 1 soft (shut at t or within 2 s: a floor under lava), 2 hard (a rider node whose rider isn't at its pose)
  shut(id, t) {
    const M = this.W.navMeta;
    if (!M) return 0;
    const k = M.kind[id];
    if (k === 0) return 0;
    if (k === 1) {   // (from the cached intervals of time the lava stands at or over this height: A* asks this per edge)
      const iv = this._floorIv(M.shutY[id]), t1 = t + LAVA.floorAhead;
      for (let i = 0; i < iv.length; i += 2) if (iv[i] <= t1 && iv[i + 1] >= t) return 1;
      return 0;
    }
    const R = this.riders[M.rider[id]];
    if (!R) return 2;
    const off = (tt) => {
      const st = lavaAt(tt, this.sched, this.otAt, this.held);
      let top;
      if (R.r.sink) { const rel = stoneRel(R.r, tt, this.sched, st); if (rel < LAVA.kill) return true; top = st.y + rel; }
      else top = riderTop(R.r, st.y, this.sched);
      return Math.abs(top - M.top[id]) > LAVA.poseTol;
    };
    if (off(t)) return 2;
    return off(t + 2) ? 1 : 0;
  }
  // the intervals of stage time over the next minute when L ≥ y (flat [a0, b0, a1, b1, …]), cached for this clock time
  _floorIv(y) {
    const now = this.clock.t;
    if (this._ivT !== now) { this._ivT = now; this._iv = new Map(); }
    let iv = this._iv.get(y);
    if (iv) return iv;
    iv = [];
    const S = this.sched, hz = now + 60;
    if (this.held || S.kind === 'fixed') { if (this.yAt(now) >= y) iv.push(-Infinity, Infinity); }
    else {
      // L is monotone between move boundaries: walk the boundaries, find the crossings
      const pts = [now]; for (let t = now; t < hz; ) { const st = lavaAt(t, S, this.otAt); if (!Number.isFinite(st.toGo)) break; t += Math.max(1e-3, st.toGo); pts.push(Math.min(t, hz)); }
      if (pts[pts.length - 1] < hz) pts.push(hz);
      let open = this.yAt(now) >= y ? -Infinity : null;
      for (let i = 0; i + 1 < pts.length; i++) {
        const a = pts[i], b = pts[i + 1], ya = this.yAt(a), yb = this.yAt(b + 1e-4 > b ? b : b);
        if (open === null && yb >= y) { let lo = a, hi = b; for (let k = 0; k < 24; k++) { const c = (lo + hi) / 2; if (this.yAt(c) >= y) hi = c; else lo = c; } open = hi; }
        else if (open !== null && yb < y && ya >= y) { let lo = a, hi = b; for (let k = 0; k < 24; k++) { const c = (lo + hi) / 2; if (this.yAt(c) >= y) lo = c; else hi = c; } iv.push(open, lo); open = null; }
      }
      if (open !== null) iv.push(open, Infinity);
    }
    this._iv.set(y, iv);
    return iv;
  }
  // (whose route is being planned: a lookout claimant's never crosses the Pumice Races or the low ground — the claim's
  // own route off a stone at HIGH walked one off Race 7 into the lava)
  beforePath(b) { this._pb = b; }
  navEdge(e, to, metres) {
    const M = this.W.navMeta;
    if (!M || !M.kind[to]) return 0;
    if (e && e.type === 'climb' && M.kind[to] === 2) return Infinity;   // (fix round 2: never a wall climb up a rider's side — the column moves under the climb)
    // (fix round 3) an escape never plans a wall climb: inking a wall and swimming up it takes seconds, longer still in enemy
    // ink — a roller escaping the Casting Floor took the climb onto a 1.5 m kerb and the lava had it at the wall. The way
    // out the exits were found by is climb-free (_exits), so one always exists
    if (this._escPlan && e && e.type === 'climb') return Infinity;
    if (this._escPlan && M.kind[to] === 2) { const R = this.riders[M.rider[to]]; if (R && R.r.sink) return R.solid && this._stoneUpAt(R, this.clock.t + metres * LAVA.sPerM + 0.5) ? 0 : Infinity; }   // (an escape: botAct)
    if (this._pb?._look && (M.kind[to] === 1 || (M.kind[to] === 2 && this.W.riders[M.rider[to]]?.sink))) return Infinity;   // (nor any floor the lava takes)
    const s = this.shut(to, this.clock.t + metres * LAVA.sPerM);
    // [b5-caldera] (fix round A3) in a rise's warning and the rise, a floor this rise covers is only a way out (the warning
    // starts an escape there, botAct): a route that ran down onto it walked into the escape it then needed
    if (!s && !this._escPlan && M.kind[to] === 1 && this._rising() && this.maxOver(this.clock.t, this.clock.t + this._riseSpan()) >= M.shutY[to]) return LAVA.soft;
    return s === 2 ? Infinity : s ? LAVA.soft : 0;
  }
  navNode(id, start) {
    const M = this.W.navMeta;
    if (!M || !M.kind[id]) return true;
    const t = this.clock.t;
    if (M.kind[id] === 2) { if (this.shut(id, t) === 2) return false; return start || this.shut(id, t + 4) === 0; }
    if (start) return true;
    return this.maxOver(t, t + (this._rising() ? Math.max(LAVA.goalLook, this._riseSpan()) : LAVA.goalLook)) < M.shutY[id];   // [b5-caldera] fix round A3
  }
  // paint goals: never floor the lava takes soon, nor a rider leaving its pose; the Organ lookouts while they stand at a
  // pose are worth going up (the lookout ×2.2, the steps ×1.4: the matches showed bots seldom went up on their own)
  goalWeight(id) {
    const M = this.W.navMeta;
    if (!M || !M.kind[id]) return 1;
    if (!this.navNode(id, false)) return 0.02;
    if (M.kind[id] === 2) { const r = this.W.riders[M.rider[id]]; if (r && !r.sink) return r.look?.role === 'lookout' ? 2.2 : 1.4; }
    return 1;
  }
  // every bot whose route runs onto a node shut at its arrival re-plans (the warning, the rise, a window closing)
  _replanBots(t) {
    const M = this.W.navMeta, nav = G.nav;
    if (!M || !nav || nav !== this.W.nav) return;
    let k = 0;
    for (const a of this.m.actors) {
      const b = a.bot;
      if (!b || !b.path || !a.alive) continue;
      let metres = 0, bad = false;
      for (let i = Math.max(1, b.pi || 0); i < b.path.length; i++) {
        const u = nav.nodes[b.path[i - 1]], v = nav.nodes[b.path[i]];
        if (!u || !v) break;
        metres += Math.hypot(v.x - u.x, v.z - u.z);
        if (M.kind[v.id] && this.shut(v.id, t + metres * LAVA.sPerM)) { bad = true; break; }
      }
      if (bad && !b._lavaEsc) { if (b._look) b._look.path = null; b.path = null; b.repath = 0.06 * (k++ % 6); b.goalTimer = 0; }   // (staggered: not every route in one frame)
    }
  }
  // [b5-caldera] (fix round A3) a rise is announced or running; the s from now that its warning and the rise still span (+1)
  _rising() { const st = this.st, nx = st && st.next; return !!st && ((st.warn && !!nx && nx.to === 'high') || st.phase === 'rise'); }
  _riseSpan() { const T = this.sched.T; return T.warn + T.rise + 1; }
  // bots.js: escape a drowning floor or a sinking stone (still shooting: the aim is the brain's), else null
  botAct(b, dt, it, move, vis) {
    const a = b.a, M = this.W.navMeta, nav = G.nav;
    if (!M || !nav || nav !== this.W.nav || !a.alive) return null;
    b._lavaT = (b._lavaT || 0) - dt;
    if (b._lavaT <= 0) {
      b._lavaT = 0.25;
      // (what it stands on, from its own feet: _foot — a bot on dry ground is never sent on an escape)
      const f = this._foot(a), s = f.node, k = f.kind, t = this.clock.t;
      let need = false;
      const esc = s >= 0 ? (M.escD[s] || 0) / LAVA.escape[0] + LAVA.escape[1] : LAVA.escape[1];
      // [b5-caldera] (fix round A3, acceptance review 3's lava-bots ledges trial 16: a blade bot routed in paint mode down onto
      // Bravo's Slump shelf in the rise warning stood 1.2 s at a climb up a 2.2 m face, let go of it and fell back into the
      // lava, its escape raised only in the air) the rise's warning — and the rise — start an escape for a bot on a floor
      // this rise covers, whatever its brain mode
      if (k === 1) { const left = this._timeTo(a.pos.y - LAVA.navLead, t, 24); need = left < esc || (this._rising() && left < this._riseSpan()); }
      else if (k === 2) need = !this._stoneUpAt(f.R, t + 4) || !this._stoneUpAt(f.R, t + esc) || (s >= 0 && (this.shut(s, t + 4) === 2 || this.shut(s, t + esc) === 2));
      // (fix round 3) a duel on a stone that holds the bot still for 0.75 s (its dodge hops are refused beside the lava, its
      // strafe by the stone's edges): it steps along the Race to the head instead — the escape's walk, while it shoots
      // (lava-match "stuck … at the Pumice Races": 2–2.5 s on a stone at HIGH and in the fall warning)
      if (k === 2 && !need && b._stoneStep && b._lavaEsc) need = true;   // (on its way: off the stones)
      else if (k === 2 && !need && b.mode === 'fight') {
        const H = b._stoneHold && Math.hypot(a.pos.x - b._stoneHold.x, a.pos.z - b._stoneHold.z) < 0.8 ? b._stoneHold : (b._stoneHold = { x: a.pos.x, z: a.pos.z, t: 0 });
        H.t += 0.25;
        if (H.t >= 0.75) { need = true; b._stoneStep = true; this.stats.stoneSteps = (this.stats.stoneSteps || 0) + 1; }
      }
      if (k !== 2) { b._stoneHold = null; b._stoneStep = false; }
      // (the target: the nearest inland node — a step past the edge — when it is at most 4 m further than the first dry one)
      const goal = s < 0 ? -1 : M.safe && M.safe[s] >= 0 && M.safeD[s] <= M.escD[s] + 4 ? M.safe[s] : M.exit[s];
      if (need && goal >= 0 && goal !== s) {
        if (!b._lavaEsc || b.goal !== goal || !b.path || b.pi >= b.path.length) {
          // (an escape is planned without a claimant's rules — its way out may cross the low ground it stands on — and
          // over any stone still up when it gets there, whatever its pose: a stone carries you until it turns deadly)
          this._pb = null; this._escPlan = true;
          const p = nav.path(s, goal, a.team);
          this._escPlan = false;
          if (p) { b.path = p; b.pi = Math.min(1, p.length - 1); b.goal = goal; b.bestD = Infinity; b.noProg = 0; b._lavaEsc = true; b._escT = t; b._escDry = 0; b.escN = (b.escN || 0) + 1; }
        }
      } else if (b._lavaEsc && (k === 0 || !need)) {
        // (on dry feet: it walks on to its inland node — off the edge's lip, where escapers ending on one node shoved each
        // other back in — unless that is done, more than 4 s or 6 m away)
        const gn = b.goal >= 0 ? nav.nodes[b.goal] : null, gd = gn ? Math.hypot(gn.x - a.pos.x, gn.z - a.pos.z) : 0;
        if (k !== 0 || !b.path || !gn || gd < 0.7 || gd > 6 || t - (b._escT ?? t) > 12 || b._escDry > 4) { b._lavaEsc = false; b._escDry = 0; }
        else b._escDry = (b._escDry || 0) + 0.25;
      }
      if (b._lavaEsc) { b.repath = Math.max(b.repath || 0, 0.6); b.goalTimer = Math.max(b.goalTimer || 0, 0.6); }
      // (bots.js runs this hook ahead of a threat's or a canopy's footwork while it says so: on floor the lava takes, on a
      // stone, or escaping — a bot dodging a Torpedo on a drowning ledge never got its escape)
      b.stageUrgent = k !== 0 || !!b._lavaEsc;
      // (fix round 6: and while it escapes the route is the module's — a Zone Control guard holding its ground in a fight
      // dropped the escape's route every frame, which the module planned again only each 0.05–0.25 s: a charger on Bravo's
      // drowning shelf backed away from its exit for 1 s of strafes and the rise had it, lava-match zones)
      b.stageRoute = !!b._lavaEsc;
    }
    // the Organ lookouts: each team's claimant (_lookPlan) goes up its own lookout and holds it until the fall warning
    if (!b._lavaEsc && b._look) { const r = this._lookAct(b, dt, it, move, vis); if (r) return r; }   // (fix round 3: its aim while it inks its feet)
    if (b._lavaEsc) {
      // (fix round 9, lava.js F8c: an escape drops a Sponge Mitts leap charge — the kit swallows the hop's press while it
      // charges, and the bot code lets the charge go as a pounce along its old aim: off a sinking stone into the lava)
      MAIN_KITS[a.weapon?.kind]?.dropCharge?.(a.weaponRunner);
      // up the hop out (a 1.2 m step onto the head, the causeway, the island): straight at it, asking for the jump (the
      // brain presses it, on its own cool-down). The brain's steering drops a route whose next node stands that far
      // above it within 1.2 m (its slip rule), so that last metre is steered here, never left to _steer
      const ex = b.goal >= 0 ? nav.nodes[b.goal] : null;
      let nx = b.path && b.pi < b.path.length ? nav.nodes[b.path[b.pi]] : (b._escNx || ex);
      // (fix round 4: a rider's node stands at its pose's height, its floor where the rider is now — a node on the stone
      // under its feet read as a 0.7 m step up in a rise, the bot ran and hopped at it, out along the stone's edge beside the
      // island's face, and slid off the end: lava-bots edges trial 18, probe-esc)
      const ry = (q) => (q && M.kind[q.id] === 2 && this.riders[M.rider[q.id]] ? this.riders[M.rider[q.id]].top : q ? q.y : 0);
      // (a next node beyond a hop's reach — the route's waypoint advance skipped the 1.1 m coping before the 1.5 m kerb: the
      // bot hopped at the kerb until the lava had it — steps back to the node on the way that a hop reaches)
      if (nx && ry(nx) - a.pos.y > 1.3 && b.path && b.pi > 0) for (let j = Math.min(b.pi, b.path.length) - 1; j >= Math.max(0, b.pi - 4); j--) { const q = nav.nodes[b.path[j]], dy = ry(q) - a.pos.y; if (dy > 0.4 && dy <= 1.3 && Math.hypot(q.x - a.pos.x, q.z - a.pos.z) < 2.5) { b.pi = j; nx = q; break; } }
      const dh = nx ? Math.hypot(nx.x - a.pos.x, nx.z - a.pos.z) : Infinity, ny = ry(nx);
      // (the straight run at it from 2–3 m out only where that line is floor all the way: across the lake corner's gap
      // between Race 5 and the north head a bot hopped in place until the stone sank; the route goes round by the link)
      const lineOk = !(nx && ny - a.pos.y > 0.4 && dh < 3.0) || this._lineFloor(a, nx.x, nx.z, dh);
      if (nx && ny - a.pos.y > 0.4 && dh < 3.0 && (dh < 2.0 || lineOk)) {
        b._escNx = nx;
        const r = this._stepUp(b, nx, ny, dh, lineOk, dt, it, move);
        if (r) return r;
      } else if (b.path) {
        b._escNx = null;
        const mv = b._steer(dt); if (mv !== move) move.copy(mv);
        if (b.noProg > 0.8) b._needJump = true;
      } else b._lavaT = Math.min(b._lavaT, 0.05);   // (the route was dropped: plan it again now)
      it.squid = false;
      // (a kit that walks slowly while it fires lets go: a charging charger crept off a sinking stone at 1.8 m/s)
      if (SLOW_FIRE.has(a.weapon?.kind) && !(a.groundTeam === 2 && b._escNx)) it.fire = false;
    } else b._escNx = null;
    return null;
  }
  // a bot's step up onto node nx (its floor ny, dh away; lineOk: floor under the straight line there): straight at it,
  // the hop asked for. Used by an escape (the hop out onto the head, the causeway, the island) and a lookout claimant's
  // column hop (fix round 4: the claimant asked only once its walk had stalled 0.3 s — never while a bow drew — and stood at
  // the column). → the aim to hold while it inks its feet, else null
  _stepUp(b, nx, ny, dh, lineOk, dt, it, move, cycle = false) {
    const a = b.a;
    if (dh > 0.05) move.set((nx.x - a.pos.x) / dh, 0, (nx.z - a.pos.z) / dh);
    // (standing in enemy ink a jump reaches 0.73 m, not the step's 1.2: a roller escaping off the Casting Floor hopped
    // at the causeway's foot until the lava had it — ink the floor at its feet first, then hop)
    // (aimed back down behind it: facing the step, the shots hit its face)
    // (for 1.5 s at most, and not with an empty tank: then it hops as it can)
    // (fix round 3: the 1.5 s counts per step, never reset while the ink under it flickers — a brush's swipes left its feet
    // in and out of enemy ink every few frames, the count restarted each time, and it stood there inking until the lava
    // had it: lava-bots ledges)
    // [b5-caldera] fix round A4: per STEP, not per node — a route stepping between two nodes on one step's top reset the count
    // each time (lava-bots faces: a roller inked 10 s at a 1.2 m face, its next node flipping between (25.5, 1.4, 1.5) and
    // (26.5, 1.4, 2.5))
    // [b5-caldera] fix round A5.3: and per visit — a budget spent at this step on an earlier visit (an earlier rise, another
    // trial: more than 3 s without a frame at a step, or the clock wound back) left none for this one
    const tS = this.clock.t, seen = b._inkSeen ?? -Infinity; b._inkSeen = tS;
    if (!b._inkFor || Math.hypot(b._inkFor.x - nx.x, b._inkFor.z - nx.z) > 1.6 || Math.abs(b._inkFor.y - nx.y) > 0.4 || tS - seen > 3 || tS < seen) { b._inkFor = nx; b._inkT = 0; }
    // [b5-caldera] fix round A4 (acceptance review 4, lava-bots ledges at hz=60: a blaster in enemy ink pressed against the
    // 1.5 m coping at the Casting Floor's SE corner, its node 2.1 m in from the face, never inked its feet — that rule and
    // the braking below read the distance to the NODE — and hopped 0.69 m at the face until the rise had it): both read
    // the distance to the step's face along the line (+0.6 m: where a node usually stands past it), when that is nearer
    const de = Math.min(dh, this._faceAt(a, nx, dh) + 0.6);
    // (cycle — a lookout claimant, no lava at its heels: 1.5 s of inking in every 2.5 s while its feet stay on enemy ink — the
    // second 1.5 s never came, and a bow whose shots missed its feet stood at a column's foot 10.75 s, Zone Control)
    if (a.grounded && a.groundTeam === 2 && ny - a.pos.y > 0.6 && de < 1.6 && (cycle ? (b._inkT = (b._inkT || 0) + dt) % 2.5 : (b._inkT = (b._inkT || 0) + dt)) < 1.5 && (a.ink ?? 100) > 8) {
      b._needJump = false; it.fire = inkTrigger(a); it.squid = false; move.set(0, 0, 0); b.guardOff = true; b.noProg = 0; b.perchUntil = b.t + 0.3;
      // [b5-caldera] fix round A4 (lava-bots faces: a roller in enemy ink at the foot of a 1.2 m face fired standing — one flick
      // behind it, then a roll that paints nothing while still — and never inked its feet): a kit that paints by moving (roller,
      // brush) rolls 0.6 s straight back from the step, then the ink under it is its own (the guards on: away from the step
      // may be toward the lava)
      // [b5-caldera] fix round A5.3: …backing away FACING the step — the drum paints 0.1–1.4 m ahead of the body, so a roll
      // faced away from the step left the take-off strip at its foot enemy ink (lava-bots faces with the enemy ink laid in
      // every trial: rollers at (12.5, 0, −8.5) and the pocket at (±25.5, 0.2, ±2.5) rolled back, ran in, hopped 0.7 m from
      // enemy ink at the face, again and again, until the rise had them); faced at it, the strip it backs over is its own
      if (ROLL_INK.has(a.weapon?.kind) && ((cycle ? b._inkT % 2.5 : b._inkT) < 0.6)) { const ux = a.pos.x - nx.x, uz = a.pos.z - nx.z, ul = Math.hypot(ux, uz) || 1; move.set(ux / ul, 0, uz / ul); b.guardOff = false; it.fire = true; return { yaw: Math.atan2(-ux, -uz), pitch: -0.6, dist: 1.2 }; }
      return { yaw: Math.atan2(a.pos.x - nx.x, a.pos.z - nx.z), pitch: -1.1, dist: 0.8 };
    }
    // (fix round 4: pressed against the step's face at a slant, actor.js keeps the run speed along the face — a charger
    // run into the island's face off Race 7 at ~40° slid along it at 5.7 m/s and off the stone's end into the lava,
    // lava-bots edges — so against that face its hop goes straight across it, to the top 1 m in (a route node can sit
    // on the face's very edge, where a flight steered at it rose along the face and came down beside it, probe-esc):
    // pushed straight into the face, it hops, and flies there; the ask names that spot, bots.js judges the hop by the
    // flight steered at it, and a refused press costs no cool-down)
    { const c = a.contacts, wb = c.wall && c.wallBlock >= 0 ? G.level.blocks[c.wallBlock] : null, n = c.wallNormal;
      // [b5-caldera] fix round A5.3 (lava-bots faces / ledges, 3 escape deaths in 5 full runs: a roller in the pocket at
      // (±25.42, 0.2, ±2.17), its node (±25.5, 1.4, ±1.5) on the 1.2 m coping to the south, touched the race-kerb's 1.3 m
      // face to its west 74–78° off its line — the old −0.2 let that face through — and hopped across the kerb, 0.7 m in
      // enemy ink, every 0.6 s for 8–15 s until the rise had it): only a face the route's line meets within 60° is the step
      if (wb && a.grounded && Math.abs(wb.aabbMax.y - ny) < 0.45 && n.x * move.x + n.z * move.z < -0.5) {
        const px = a.pos.x - n.x * 1.0, pz = a.pos.z - n.z * 1.0, gy = G.level.groundHeight(px, pz, ny + 0.5);
        if (Math.abs(gy - ny) < 0.4 && !this.wet(px, pz, gy, 2)) b._escHop = { x: px, y: gy, z: pz, t: this.clock.t, nx, esc: b.escN };   // [b5-caldera] esc
      } }
    // [b5-caldera] (acceptance review 2, lava.js F8c: a hop spot belongs to the escape that found it — never one from an
    // earlier escape or stamped later than now: the test rewinds the clock between cases, and a blade's spot left by a later
    // case, 2.4 m west of race1's head step, steered its run and its hop into the lava once the clock reached its stamp)
    const H = b._escHop && b._escHop.nx === nx && b._escHop.esc === b.escN && this.clock.t - b._escHop.t < 1.2 && this.clock.t >= b._escHop.t ? b._escHop : null;
    if (H) { const hx = H.x - a.pos.x, hz = H.z - a.pos.z, hl = Math.hypot(hx, hz); if (hl > 0.05) move.set(hx / hl, 0, hz / hl); }
    b._needJump = true; b.hopAt = H || (ny === nx.y ? nx : { x: nx.x, y: ny, z: nx.z });
    // [b5-caldera] (fix round A3, lava-bots shelf: the hop asked for while the brain's jump still cooled down 0.6 s, the body
    // ran on into the Horn Step's face at a slant and slid along it at 5.4 m/s off the Slump shelf's end into the lava) until
    // the hop can go, it stands at the step — braking — and hops from a stand
    if (a.grounded && (b.jumpCd || 0) > 0.02 && !b._jRef && de < 1.8) { move.set(0, 0, 0); b.noProg = 0; }   // [b5-caldera] fix round A4: de
    // (straight at a step up, nothing to fall off: bots.js's edge and water guards sit this frame out — the floor under
    // the step's coping reads as lava in the last seconds, a sunk stone's seam as void, and they stopped it at the foot —
    // when the straight line there is floor under its feet all the way, but for the step's own last 0.8 m)
    if (lineOk) b.guardOff = true;
    return null;
  }
  // floor under the straight line from a toward (x, z), dh away, but for its last `tail` m (samples every 0.3 m)
  // [b5-caldera] fix round A4: a solid at knee height there is the step itself (its body: the bot bumps its face, it does not
  // fall) — the 1.5 m coping at the Casting Floor's SE corner has no floor under it, its node 2.1 m in: the line read as a
  // gap, the run at the step was dropped for the route's steering, and the guards slid the bot along the face
  _lineFloor(a, x, z, dh, tail = 0.8) {
    for (let d = 0.3; d < dh - tail; d += 0.3) { const gx = a.pos.x + ((x - a.pos.x) * d) / dh, gz = a.pos.z + ((z - a.pos.z) * d) / dh; if (!(G.level.groundHeight(gx, gz, a.pos.y + 0.5) > a.pos.y - 0.5) && !G.level.pointInside(_v.set(gx, a.pos.y + 0.3, gz), 0)) return false; }
    return true;
  }
  // [b5-caldera] fix round A4: the distance along the line toward node n (dh away) to the step's face — the first point
  // with a top more than 0.4 m over the feet, or a solid at knee height (0.1 m samples, at most 3 m) — else dh
  _faceAt(a, n, dh) {
    const L = G.level, m = Math.min(dh, 3);
    for (let d = 0.1; d < m; d += 0.1) { const gx = a.pos.x + ((n.x - a.pos.x) * d) / dh, gz = a.pos.z + ((n.z - a.pos.z) * d) / dh; if (L.groundHeight(gx, gz, a.pos.y + 2.2) > a.pos.y + 0.4 || L.pointInside(_v.set(gx, a.pos.y + 0.3, gz), 0)) return d; }
    return dh;
  }
  // the lookouts' HIGH-pose nav nodes (the floats whose look says 'lookout')
  _lookNodes() {
    if (this._lookN) return this._lookN;
    const M = this.W.navMeta, out = [];
    if (M) for (let i = 0; i < M.kind.length; i++) if (M.kind[i] === 2 && M.pose[i] === 1) { const r = this.W.riders[M.rider[i]]; if (r && !r.sink && r.look?.role === 'lookout') out.push(i); }
    return (this._lookN = out);
  }
  // ----------------------------------------------------------------------- what an actor stands on (fix round 2)
  // Read from its own feet, never from the nearest nav node: nav.nearest() hands out the best node in the first grid
  // ring that has any, which on a dry edge can be the drowning floor 1.2 m below (a bot on the edge was sent on an
  // escape planned from the floor below, which steered it off the edge into the lava; a kid on dry ground 1.3 m up was
  // told to get off the low ground), and it hides a sinking stone's node once the stone is 0.3 m off its pose (the
  // stone's line went out 2.9 s before the stone killed, and a bot that stepped on late was never sent off).
  //   → { kind: 0 dry | 1 a floor the lava reaches | 2 a sinking stone, node: its nav node (the way out starts there;
  //       −1: none), R / ri: the stone }
  // Airborne (a hop out, a jump): what it last stood on, for up to 2 s.
  _foot(a) {
    const M = this.W.navMeta, t = this.clock.t;
    if (!M) return FOOT_DRY;
    const memo = a._lavaFoot;
    if (!a.grounded) return memo && memo.t > t - 2 && memo.t <= t ? memo.f : FOOT_DRY;   // (2 s: a bot hopping at a step lands for a frame)
    const blk = a.ground?.block !== undefined && a.ground.block >= 0 ? G.level?.blocks[a.ground.block] : null, R = blk?.lavaRider;
    let f = FOOT_DRY;
    if (R && R.r) {
      // (an Organ rides the lava and is never under it: dry; a stone: until it sinks)
      if (R.r.sink) { const ri = this.riders.indexOf(R); f = { kind: 2, R, ri, node: this._riderNode(ri, a.pos) }; }
    } else if (a.pos.y < this.W.high + LAVA.kill - 0.02 && this.W.inRegion(a.pos.x, a.pos.z)) {
      f = { kind: 1, node: this._nodeAt(a.pos, 0.5) };
    }
    a._lavaFoot = { f, t };
    return f;
  }
  // the nearest static node whose height is within `band` of the feet (rings of the nav grid, as nearest() walks them)
  _nodeAt(pos, band) {
    const nav = G.nav, M = this.W.navMeta;
    if (!nav || !M) return -1;
    const ix = Math.round((pos.x - nav.x0) / nav.step), iz = Math.round((pos.z - nav.z0) / nav.step);
    let best = -1, bd = Infinity;
    for (let r = 0; r <= 3; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const jx = ix + dx, jz = iz + dz;
        if (jx < 0 || jz < 0 || jx >= nav.nx || jz >= nav.nz) continue;
        for (const id of nav.cells[jz * nav.nx + jx]) {
          if ((!nav.valid[id] && !nav.exitable[id]) || M.kind[id] === 2) continue;
          const n = nav.nodes[id];
          if (Math.abs(n.y - pos.y) > band) continue;
          const d = (n.x - pos.x) ** 2 + (n.z - pos.z) ** 2;
          if (d < bd) { bd = d; best = id; }
        }
      }
      if (best >= 0) return best;
    }
    return best;
  }
  // a stone's HIGH-pose node nearest to p (the way out starts there whatever the stone's pose now)
  _riderNode(ri, p) {
    const M = this.W.navMeta, nav = G.nav;
    if (!M || !nav || ri < 0) return -1;
    const C = (this._rnC ||= []);
    if (!C[ri]) { C[ri] = []; for (let i = 0; i < M.kind.length; i++) if (M.kind[i] === 2 && M.rider[i] === ri && M.pose[i] === 1) C[ri].push(i); }
    let best = -1, bd = Infinity;
    for (const id of C[ri]) { const n = nav.nodes[id], d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2; if (d < bd) { bd = d; best = id; } }
    return best;
  }

  // s until L reaches y from t (looking `horizon` s ahead; Infinity if not)
  _timeTo(y, t, horizon) {
    if (this.yAt(t) >= y) return 0;
    if (this.maxOver(t, t + horizon) < y) return Infinity;
    let a = t, b = t + horizon;
    for (let k = 0; k < 24; k++) { const c = (a + b) / 2; if (this.maxOver(t, c) >= y) b = c; else a = c; }
    return b - t;
  }

  // ----------------------------------------------------------------------- looks, HUD, maps
  _rumble(level) { this._rumbleWant = level; if (!this.m.attract) this.W.look?.rumble(level); }
  _drain(on) { if (!this.m.attract) this.W.look?.drain(on); }
  _heat() {
    const sfx = G.game?.screenfx, cam = G.camera, q = G.settings?.quality;
    if (!sfx || !cam || this.m.attract) return;
    if (q === 'low' || q === 'medium') { sfx.heat = 0; return; }
    const ly = this.surfaceAt(cam.position.x, cam.position.z);
    const near = ly > -Infinity ? Math.max(0, 1 - (cam.position.y - ly) / 6) : 0;
    sfx.heat = Math.min(1, near * 0.35 * (this.st.dir ? 2 : 1));
  }
  drawMap(c, mm, tc, s, hex, t) { drawLavaMap(this, c, mm, tc, s, t); }
  // the HUD's object (and the gauge chip's own DOM), every frame for the local player
  hud(a) {
    const st = this.st, n = st.next;
    const mine = a && a.alive && a.isLocal ? this._mine(a) : null;
    const o = { e: +st.e.toFixed(3), dir: st.dir, phase: st.phase, inS: n ? Math.max(0, n.inS) : null, to: n ? n.to : null, warn: st.warn, mine, toGo: st.toGo };
    this.chip?.update(o, a);
    return o;
  }
  _mine(a) {
    const M = this.W.navMeta, nav = G.nav;
    if (!M || !nav || nav !== this.W.nav) return null;
    // (review 8) held on cover with no footing round it, then rescued: NO FOOTING → rescued, from the hold to 1.8 s after
    if (a.roofHeld > 0 || (a.lavaRescueT !== undefined && this.clock.t - a.lavaRescueT >= 0 && this.clock.t - a.lavaRescueT < RESCUE.line)) return { text: 'NO FOOTING', m: 0, to: null, left: null, rescue: true };
    // (from the feet: _foot — dry ground never gets the line; a stone keeps it until it sinks)
    const f = this._foot(a), s = f.node, ex = s >= 0 ? M.exit[s] : -1;
    if (!f.kind) return null;
    const t = this.clock.t;
    if (f.kind === 1) {
      const left = this._timeTo(a.pos.y - LAVA.navLead, t, 14);
      if (!Number.isFinite(left)) return null;
      return this._line('GET OFF THE LOW GROUND', a, ex, left);
    }
    const left = this._stoneLeft(f.R, t, 16.5);
    if (!Number.isFinite(left)) return null;
    return this._line('THE STONES ARE SINKING', a, ex, left);
  }
  _stoneLeft(R, t, h) { for (let dt = 0; dt <= h; dt += 0.25) if (!this._stoneUpAt(R, t + dt)) return dt; return Infinity; }
  _line(text, a, exitId, left) {
    const n = exitId >= 0 ? G.nav.nodes[exitId] : null;
    const d = n ? Math.hypot(n.x - a.pos.x, n.z - a.pos.z) : 0;
    return { text, m: Math.max(1, Math.round(d)), to: n ? [n.x, n.z] : null, left: Number.isFinite(left) ? +left.toFixed(1) : null };
  }

  state() {
    const st = this.st;
    return { t: +this.clock.t.toFixed(3), y: +st.y.toFixed(4), e: +st.e.toFixed(4), phase: st.phase, dir: st.dir, warn: st.warn, next: st.next ? { to: st.next.to, at: st.next.at, inS: +st.next.inS.toFixed(2) } : null,
      held: this.held ? this.held.phase : null, otAt: Number.isFinite(this.otAt) ? this.otAt : null, key: this.sched.key, placed: this.placed,
      riders: this.riders.map((R) => ({ id: R.r.id, top: +R.top.toFixed(3), solid: R.solid, parked: R.parked })),
      drowned: this.W.drown.filter((d) => d.b.absent).length, burnY: +this.burnY.toFixed(3), stats: this.stats };
  }

  dispose() {
    for (const u of this._unsubs || []) u();
    this._unsubs = null;
    this.chip?.dispose(); this.chip = null;
    for (const d of this.W.drown) { d.b.solid = true; d.b.absent = false; }
    for (const R of this.riders) { R.deck?.dispose(); if (R.sides) for (const s of R.sides) s?.dispose(); R.blocks = []; }
    if (this.placed) G.level?.clearDynamic?.();
    if (G.nav && G.nav.lava === this.win) G.nav.lava = null;
    this.W.look?.reset();
    this.W.setY(this.W.low, null);
    if (G.game?.screenfx) G.game.screenfx.heat = 0;
  }
}
// the weapons that take the Organ lookouts at HIGH (long range: height is worth the climb)
const LOOKOUT_KINDS = new Set(['charger', 'splatling', 'spinner', 'bow']);
const FOOT_WAIT = 6;   // s a lookout claimant may wait at its climb's foot once the top is climbable (fix round 5)
const LOOK_BUSY = 3;   // s a lookout claimant may spend fighting / retreating / refilling below the top once it is climbable (fix round 6)
const LOOK_PROG = 1;   // s without headway toward the top before a busy claimant's time counts (fix round 6)
// (fix round 3) the trigger while a bot inks the floor at its feet (an escaper at a step, a claimant at a column): a charge
// kit (charger, bow, spinner) lets go of a charge worth a shot, so the shot leaves while it is aimed down — held, it went
// off only once the aim had moved on, and the deck stayed the other team's
const ROLL_INK = new Set(['roller', 'brush']);   // [b5-caldera] fix round A4: the kits that ink by moving (_stepUp)
const inkTrigger = (a) => { const wr = a.weaponRunner; return !(wr && wr.charging && (wr.charge || 0) >= 0.35); };
const FOOT_DRY = Object.freeze({ kind: 0, node: -1 });
// (review 8) the rescue off cover standing in drowned ground: within r m (none: held on up to wait s in all for one, then up
// to far), invulnerable invuln s, the HUD's line shown line s from the hold's start to after the move
const RESCUE = { r: 6, far: 12, wait: 2.0, invuln: 1.0, line: 1.8, color: new THREE.Color('#f4f1ea') };
const SLOW_FIRE = new Set(['charger', 'splatling', 'spinner', 'bow', 'roller']);   // (an escaper of these lets go of the trigger)   // (StageLava._foot: dry ground, an Organ, airborne long enough)
const BOULDER_GROW = 0.12;   // m of a stone's travel relative to the lava over which its boulder heaves up / sinks back
// subs items the sweep ends (placed, stuck or running devices; not thrown subs in flight, clouds or mist)
const DEVICE_STATES = new Set(['spray', 'beacon', 'curtain', 'mine', 'stuck', 'run', 'prime']);

function lowerBound(arr, v) { let a = 0, b = arr.length; while (a < b) { const m = (a + b) >> 1; if (arr[m] <= v) a = m + 1; else b = m; } return a; }

// ================================================================================================== registration
registerStageMod({
  key: 'lava', order: 20, worldAs: 'lavaWorld', matchAs: 'lava', liquid: true,
  world: (ctx) => new LavaWorld(ctx),
  match: (m, W, S) => StageLava.create(m, W, S),
});
void PLAYER; void UP; void _c; void _h;
