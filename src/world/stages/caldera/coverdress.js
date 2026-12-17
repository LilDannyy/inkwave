// Highmark Foundry — the eye-level cover objects re-cast as the things they are (acceptance review 1, blocker 3).
// One prop type, caldera_coverdress, dresses EVERY block of each tag below, in both halves (layout.js's blocks: the
// half list and its turn), in the block's own frame (origin at its foot's centre, local x along its width, z its depth):
//   gallery-lamp: a cast-iron electrical feeder pillar (louvres, a hinged door with a padlock, its number) with the
//     gallery's lamp on a column bolted to its back, the lantern clear over the rail
//   ladle-stand / ladle-cradle: riveted cradle bases — flanged corner posts, trunnion saddles, rivet rows, a hanging
//     chain, a spout guard
//   cable-drum: a timber cable reel (flanges proud of the barrel, cable turns)   drum-stack: stacked oil drums
//   slag-pot: a cast slag skip (trunnions, lifting lugs, a rolled rim with slag run down it)
//   vent-hood: a louvred fume hood with a flanged stub   drain-grates: a pallet of cast grate frames
//   chain-bollard / mooring-bollard / race-bollard: cast mooring posts (rounded arrises, flared head, skirt, rope or chain)
//   mould-stack: stacked moulding flasks   slump-hornito: a spatter chimney of lava rock   lamp-post-rack: a stillage of
//   lamp standards   sand-bin: a timber bin with iron straps and a shovel
// The rules (STAGE-RULES / LEAD-NOTES): no collider; every part within 8.5 cm of its block's faces (the lamp's lantern
// more than 2 m over the floor); nothing on a walkable top (lips stop 5 mm under the top's edge); nothing coplanar with a
// paintable face (relief stands ≥ 6 mm proud); horizontal bands sit between probe-cover2's 0.3 m sample rows, so a band
// hides the ink only where it really lies, and each face stays two thirds or more open to ink (the paint:false mould
// stack excepted). o.boss: Boss Battle's copy, which skips the blocks layout.js does not build there (noBoss).
import { LAYOUT } from './layout.js';
import { makeKit } from '../bluestone/kit.js';

export function registerCoverDress(D, H) {
  const KIT = makeKit(D, H);
  const { pbox, cyl, sphG, torG, rod, letters, THREE } = KIT;
  const { PI, HP } = H;
  const K = {
    iron: '#2b2e33', ironDk: '#1c1e21', ironLt: '#5a6068', rust: '#7a4630', rustDk: '#5a3222', brass: '#c49a45',
    cream: '#e6dcc4', stencil: '#ece6d6', yellow: '#e0ac32', black: '#1a1a1c', red: '#a8342a', green: '#2d5442',
    greenDk: '#1e382c', wood: '#7c5f42', woodDk: '#58422e', rope: '#b49a6a', sand: '#b9a68a', slag: '#2a201c',
    crust: '#4a3026', sulfur: '#d6b838', glow: '#ff6a1e', lamp: '#ffd9a0', scoria: '#5a3a30', rock: '#47403c',
  };
  // ------------------------------------------------------------------ helpers (local frame: origin at the foot's centre)
  // a face: [cx, cz, nx, nz, len] (its centre at the foot, its outward normal, its length)
  const facesOf = (w, d) => [[0, d / 2, 0, 1, w], [0, -d / 2, 0, -1, w], [w / 2, 0, 1, 0, d], [-w / 2, 0, -1, 0, d]];
  // OPEN: which of the four faces (+z, −z, +x, −x) stand free — a face against another block (a terrace face, a stair's
  // cheek) gets no relief: it would lie in that block's paintable face (set per block by the build below)
  let OPEN = [true, true, true, true];
  const fIdx = (f) => (f[2] === 0 && f[3] === 1 ? 0 : f[2] === 0 && f[3] === -1 ? 1 : f[2] === 1 && f[3] === 0 ? 2 : f[2] === -1 && f[3] === 0 ? 3 : -1);
  const on = (B, f, y, fn) => { const i = fIdx(f); if (i >= 0 && !OPEN[i]) return; B.push(f[0], y, f[1], Math.atan2(f[2], f[3])); fn(f[4]); B.pop(); };
  // the heights between probe-cover2's sample rows on a face h high (its rows sit at (j + ½)·h / n, n = round(h / 0.3))
  const gaps = (h) => { const n = Math.max(1, Math.round(h / 0.3)), out = []; for (let j = 1; j < n; j++) out.push((j * h) / n); return out; };
  // the positions between its sample columns along a face len long
  const colGaps = (len) => { const n = Math.max(1, Math.round(len / 0.3)), out = []; for (let i = 1; i < n; i++) out.push(-len / 2 + (i * len) / n); return out; };
  // a band round the block at height y (bh tall), t proud of its faces
  const band = (B, mat, c, w, d, y, bh, t) => {
    const ex = t > 0.055 ? 0.035 : t;   // (a deep band's corners stop short: its corner stays within 8.5 cm of the block)
    if (OPEN[0]) pbox(B, mat, c, w + 2 * ex, bh, t, 0, y, d / 2 + t / 2); if (OPEN[1]) pbox(B, mat, c, w + 2 * ex, bh, t, 0, y, -d / 2 - t / 2);
    if (OPEN[2]) pbox(B, mat, c, t, bh, d, w / 2 + t / 2, y, 0); if (OPEN[3]) pbox(B, mat, c, t, bh, d, -w / 2 - t / 2, y, 0);
  };
  // flanged angle irons on the four vertical arrises (two plates each, t proud), with a rivet row
  const angles = (B, c, w, d, y0, y1, a = 0.1, t = 0.03, rivetC = K.ironLt) => {
    const hh = y1 - y0, ym = (y0 + y1) / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const zO = OPEN[sz > 0 ? 0 : 1], xO = OPEN[sx > 0 ? 2 : 3];
      if (zO) pbox(B, 'metal', c, a, hh, t, sx * (w / 2 - a / 2 + 0.005), ym, sz * (d / 2 + t / 2));
      if (xO) pbox(B, 'metal', c, t, hh, a, sx * (w / 2 + t / 2), ym, sz * (d / 2 - a / 2 + 0.005));
      for (let y = y0 + 0.12; y < y1 - 0.08; y += 0.16) {
        if (zO) B.add('metal', sphG(0.017, 6, 4), rivetC, sx * (w / 2 - a / 2), y, sz * (d / 2 + t + 0.004), {});
        if (xO) B.add('metal', sphG(0.017, 6, 4), rivetC, sx * (w / 2 + t + 0.004), y, sz * (d / 2 - a / 2), {});
      }
    }
  };
  const plate = (B, c, pw, ph, y, x = 0, t = 0.012, mat = 'paint') => pbox(B, mat, c, pw, ph, t, x, y, t / 2 + 0.006);
  const stencil = (B, str, y, hh, c = K.stencil, x = 0) => letters(B, str, { h: hh, x, y, z: 0.007, c, flat: true, wt: 0.2, track: 0.14, mat: 'paint' });
  const raised = (B, str, y, hh, c, x = 0) => letters(B, str, { h: hh, x, y, z: 0.006, c, wt: 0.2, dep: 0.012, track: 0.12, mat: 'metal' });
  // a chain of n links hanging down a face from (x, y): links alternate in the face's plane and square to it
  const chain = (B, x, y, n, c = K.ironLt, r = 0.05) => {
    for (let i = 0; i < n; i++) B.add('metal', torG(r, 0.012, 4, 10), c, x, y - i * r * 1.55, i & 1 ? 0.04 : 0.02, { ry: i & 1 ? HP : 0, sy: 1.35, sx: i & 1 ? 0.5 : 1 });
  };
  const louvres = (B, lw, lh, y, n, c = K.iron, frameC = K.ironDk) => {
    for (const sy of [-1, 1]) pbox(B, 'metal', frameC, lw + 0.06, 0.03, 0.03, 0, y + sy * (lh / 2 + 0.015), 0.015 + 0.006);
    for (const sx of [-1, 1]) pbox(B, 'metal', frameC, 0.03, lh, 0.03, sx * (lw / 2 + 0.015), y, 0.015 + 0.006);
    for (let i = 0; i < n; i++) pbox(B, 'metal', c, lw, 0.018, 0.045, 0, y - lh / 2 + (i + 0.5) * (lh / n), 0.03, { rx: 0.65 });
  };

  // ------------------------------------------------------------------ the kits: (B, w, d, h, blk) in the block's frame
  const KITS = {
    // a cast-iron electrical feeder pillar, the gallery's lamp on a column bolted to the face toward the rail (+z)
    'gallery-lamp'(B, w, d, h) {
      band(B, 'paint', '#3a3d42', w, d, 0.07, 0.1, 0.035);                        // the plinth course
      band(B, 'metal', K.greenDk, w, d, h - 0.045, 0.08, 0.05);                   // the cap's moulded lip
      band(B, 'metal', K.greenDk, w, d, h - 0.13, 0.03, 0.025);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add('metal', KIT.cylGeo(0.026, 0.026, h - 0.2, 8), K.greenDk, sx * w / 2, h / 2 - 0.02, sz * d / 2, {});
      const F = facesOf(w, d);
      on(B, F[1], 0, (len) => {   // the door (toward the hall): frame, hinges, hasp and padlock, the pillar's number
        const dw = len * 0.62, dh = h * 0.66, y0 = 0.16;
        for (const sy of [0, 1]) pbox(B, 'metal', K.ironDk, dw + 0.05, 0.025, 0.02, 0, y0 + sy * dh, 0.016);
        for (const sx of [-1, 1]) pbox(B, 'metal', K.ironDk, 0.025, dh, 0.02, sx * dw / 2, y0 + dh / 2, 0.016);
        for (const yy of [y0 + 0.15, y0 + dh - 0.15]) B.add('metal', KIT.cylGeo(0.018, 0.018, 0.1, 8), K.ironLt, -dw / 2, yy, 0.03, {});
        pbox(B, 'metal', K.ironDk, 0.05, 0.12, 0.02, dw / 2 - 0.06, y0 + dh * 0.55, 0.02);
        B.add('metal', torG(0.022, 0.006, 4, 10), K.brass, dw / 2 - 0.06, y0 + dh * 0.55 - 0.08, 0.035, { ry: HP });
        pbox(B, 'metal', K.brass, 0.05, 0.055, 0.025, dw / 2 - 0.06, y0 + dh * 0.55 - 0.13, 0.035);
        plate(B, K.cream, 0.3, 0.13, y0 + dh * 0.72);
        stencil(B, 'NO 4', y0 + dh * 0.72 - 0.04, 0.08, K.black);
        plate(B, K.yellow, 0.12, 0.1, y0 + dh * 0.3); stencil(B, '415V', y0 + dh * 0.3 - 0.015, 0.03, K.black);
      });
      for (const f of [F[2], F[3]]) on(B, f, 0, (len) => louvres(B, len * 0.55, 0.32, h * 0.62, 5));
      on(B, F[0], 0, () => {   // the lamp column: clamped to the face, rising 1.15 m over the cap, a swan neck and a lantern
        const top = h + 1.15;
        B.add('metal', KIT.cylGeo(0.035, 0.042, top - 0.2, 10), K.greenDk, 0, 0.2 + (top - 0.2) / 2, 0.04, {});
        for (const yy of [0.35, h - 0.3]) pbox(B, 'metal', K.ironDk, 0.14, 0.05, 0.03, 0, yy, 0.015 + 0.006);
        B.add('metal', torG(0.034, 0.01, 4, 12), K.brass, 0, h - 0.2, 0.04, { rx: HP });
        rod(B, 'metal', K.greenDk, [0, top - 0.05, 0.04], [0, top + 0.08, 0.2], 0.025);
        rod(B, 'metal', K.greenDk, [0, top + 0.08, 0.2], [0, top + 0.05, 0.48], 0.025);
        B.lathe('metal', K.greenDk, [[0, 0.16], [0.05, 0.16], [0.2, 0.02], [0.22, 0], [0, 0]], 0, top - 0.12, 0.48, { seg: 12 });
        B.add('glow', sphG(0.07, 10, 8), K.lamp, 0, top - 0.14, 0.48, { glow: 0.8 });
      });
    },
    // riveted ladle cradle base
    'ladle-stand'(B, w, d, h) {
      band(B, 'metal', K.ironDk, w, d, 0.07, 0.1, 0.05);
      band(B, 'metal', K.ironDk, w, d, h - 0.05, 0.09, 0.05);
      angles(B, K.iron, w, d, 0.1, h - 0.1, 0.14, 0.035, K.brass);
      const F = facesOf(w, d), long = w >= d;
      const sides = long ? [F[0], F[1]] : [F[2], F[3]], ends = long ? [F[2], F[3]] : [F[0], F[1]];
      for (const f of ends) on(B, f, 0, (len) => {   // the trunnion saddles: a half-round seat, its cap and the pin
        const y = h - 0.3;
        B.add('metal', KIT.cylGeo(0.24, 0.24, 0.055, 16, false, -HP, PI), K.iron, 0, y, 0.035, { rx: HP });
        B.add('metal', KIT.cylGeo(0.11, 0.11, 0.08, 14), K.brass, 0, y + 0.04, 0.04, { rx: HP });
        pbox(B, 'metal', K.ironDk, 0.34, 0.06, 0.05, 0, y + 0.17, 0.031);
        for (const sx of [-1, 1]) B.add('metal', KIT.cylGeo(0.022, 0.022, 0.06, 6), K.ironLt, sx * 0.14, y + 0.17, 0.05, { rx: HP });
        for (const sx of [-1, 1]) pbox(B, 'metal', K.ironDk, 0.05, h - 0.55, 0.04, sx * 0.22, (h - 0.55) / 2 + 0.1, 0.026);
      });
      on(B, sides[0], 0, (len) => {   // the spout guard over the face, hazard-striped, and the hanging chain
        pbox(B, 'metal', K.iron, Math.min(0.7, len * 0.5), 0.04, 0.06, 0, h - 0.16, 0.034, { rx: -0.35 });
        for (let i = 0; i < 5; i++) pbox(B, 'paint', i & 1 ? K.black : K.yellow, 0.1, 0.04, 0.012, -0.2 + i * 0.1, h - 0.24, 0.012);
        B.add('metal', torG(0.06, 0.016, 4, 12), K.ironLt, len * 0.3, h - 0.3, 0.025, {});
        chain(B, len * 0.3, h - 0.4, Math.max(3, Math.floor((h - 0.7) / 0.08)));
      });
      on(B, sides[1], 0, (len) => {
        plate(B, K.cream, 0.5, 0.16, h * 0.55); stencil(B, 'SWL 20 T', h * 0.55 - 0.035, 0.07, K.black);
        for (const x of colGaps(len).filter((q) => Math.abs(q) > 0.35)) pbox(B, 'metal', K.ironDk, 0.05, h - 0.3, 0.035, x, h / 2, 0.024);
      });
    },
    // a timber cable reel: wooden flanges proud of the barrel, cable turns, a maker's stencil (o.oct: R)
    'cable-drum'(B, w, d, h, blk) {
      const R = blk.R, A = R * Math.cos(PI / 8), ro = A + 0.07;
      for (const [y0, t] of [[0.02, 0.07], [h - 0.17, 0.07]])   // (the top flange under the octagon's corner slabs, 0.1 m lower than its arms) B.lathe('wood', K.wood, [[A - 0.15, 0], [ro, 0], [ro, t], [A - 0.15, t]], 0, y0, 0, { seg: 24, closed: true });
      for (let k = 0; k < 10; k++) { const a = (k / 10) * 2 * PI; for (const y of [0.055, h - 0.135]) B.add('metal', sphG(0.02, 6, 4), K.ironDk, Math.cos(a) * (ro - 0.03), y, Math.sin(a) * (ro - 0.03), { sy: 0.6 }); }
      for (const y of [...gaps(h).filter((q) => q < h - 0.3), 0.14, h - 0.26]) B.add('rubber', torG(A + 0.035, 0.024, 6, 24), K.black, 0, y, 0, { rx: HP });
      const f = [0, A, 0, 1, 2 * R * Math.sin(PI / 8)];
      on(B, f, 0, () => { stencil(B, 'HIGHMARK', h * 0.62, 0.08); stencil(B, 'CABLE 3C', h * 0.62 - 0.12, 0.06); });
    },
    // stacked oil drums: rolled chimes, rolling hoops, bungs and stencils on the barrel
    'drum-stack'(B, w, d, h, blk) {
      const R = blk.R, A = R * Math.cos(PI / 8);
      const ring = (y, t, c) => B.lathe('metal', c, [[A - 0.05, 0], [A + 0.075, 0], [A + 0.075, t], [A - 0.05, t]], 0, y, 0, { seg: 24, closed: true });
      ring(0.02, 0.05, K.ironDk); ring(h - 0.16, 0.05, K.ironDk);
      ring(h / 2 - 0.03, 0.06, K.ironDk);   // the two drums' meeting chimes
      for (const y of [h * 0.25, h * 0.75]) B.add('metal', torG(A + 0.045, 0.018, 5, 24), K.ironLt, 0, y, 0, { rx: HP });
      for (const [k, txt] of [[0, 'LUBE OIL'], [3, 'NO SMOKING'], [5, 'LUBE OIL']]) {
        const a = (k / 8) * 2 * PI + PI / 8 * 0, f = [Math.sin(a) * A, Math.cos(a) * A, Math.sin(a), Math.cos(a), 2 * R * Math.sin(PI / 8)];
        on(B, f, 0, () => { stencil(B, txt, h * 0.62, 0.055); stencil(B, txt, h * 0.12, 0.055); });
      }
      for (const a of [0.6, 3.3]) { B.add('metal', KIT.cylGeo(0.045, 0.045, 0.03, 8), K.brass, Math.sin(a) * (A + 0.012), h - 0.13, Math.cos(a) * (A + 0.012), { rx: HP, ry: a }); }
    },
    // a cast slag skip: a rolled rim with slag run down it, stiffeners, trunnions on the ends, lifting lugs
    'slag-pot'(B, w, d, h) {
      band(B, 'metal', K.ironDk, w, d, h - 0.05, 0.1, 0.06);
      band(B, 'paint', K.slag, w, d, h - 0.115, 0.03, 0.03);
      band(B, 'metal', K.ironDk, w, d, 0.07, 0.1, 0.04);
      const F = facesOf(w, d), long = w >= d, ends = long ? [F[2], F[3]] : [F[0], F[1]], sides = long ? [F[0], F[1]] : [F[2], F[3]];
      for (const f of ends) on(B, f, 0, () => {
        B.add('metal', KIT.cylGeo(0.13, 0.13, 0.07, 14), K.iron, 0, h * 0.6, 0.035, { rx: HP });
        B.add('metal', KIT.cylGeo(0.07, 0.07, 0.075, 10), K.ironLt, 0, h * 0.6, 0.038, { rx: HP });
        pbox(B, 'metal', K.iron, 0.36, 0.42, 0.03, 0, h * 0.6 - 0.12, 0.021);
      });
      for (const f of sides) on(B, f, 0, (len) => {
        for (const x of colGaps(len)) pbox(B, 'metal', K.iron, 0.05, h - 0.3, 0.04, x, h / 2 - 0.02, 0.026);
        for (const [x, l] of [[-len * 0.28, 0.32], [len * 0.05, 0.5], [len * 0.33, 0.22]]) {   // slag run down from the rim
          B.add('gloss', sphG(0.05, 8, 6), K.slag, x, h - 0.13 - l / 2, 0.012, { sx: 0.7, sy: l / 0.1, sz: 0.35 });
          B.add('gloss', sphG(0.04, 8, 6), K.slag, x, h - 0.13 - l, 0.018, { sz: 0.6 });
        }
        stencil(B, 'SLAG 4', h * 0.42, 0.08, K.yellow);
      });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // the lifting lugs on the arrises
        B.push(sx * w / 2, h - 0.25, sz * d / 2, Math.atan2(sx, sz));
        pbox(B, 'metal', K.iron, 0.03, 0.2, 0.06, 0, 0, 0.02); B.add('metal', torG(0.04, 0.012, 4, 10), K.ironLt, 0, 0.02, 0.02, { ry: HP, sz: 0.8 });
        B.pop();
      }
    },
    // a louvred fume hood with a flanged duct stub
    'vent-hood'(B, w, d, h) {
      band(B, 'metal', K.ironDk, w, d, 0.07, 0.1, 0.045);
      band(B, 'metal', K.ironDk, w, d, h - 0.05, 0.09, 0.06);
      angles(B, K.ironLt, w, d, 0.1, h - 0.1, 0.1, 0.03, K.ironDk);
      const F = facesOf(w, d);
      for (const f of [F[0], F[1]]) on(B, f, 0, (len) => louvres(B, len * 0.6, h * 0.45, h * 0.55, 7, K.ironLt, K.ironDk));
      on(B, F[2], 0, () => {
        B.add('metal', KIT.cylGeo(0.2, 0.2, 0.05, 16), K.iron, 0, h * 0.55, 0.025, { rx: HP });
        B.add('metal', KIT.cylGeo(0.24, 0.24, 0.025, 16), K.ironDk, 0, h * 0.55, 0.05, { rx: HP });
        for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; B.add('metal', sphG(0.016, 6, 4), K.ironLt, Math.cos(a) * 0.21, h * 0.55 + Math.sin(a) * 0.21, 0.064, {}); }
      });
      on(B, F[3], 0, () => { plate(B, K.yellow, 0.56, 0.2, h * 0.55); stencil(B, 'FUME HOOD 2', h * 0.55 - 0.03, 0.06, K.black); });
    },
    // a pallet of cast grate frames: each frame's flange, a grille face, a flanged stub
    'drain-grates'(B, w, d, h, blk) {
      if (blk.y0 < 3.7) band(B, 'wood', K.woodDk, w, d, 0.07, 0.1, 0.04);
      for (const y of gaps(h)) band(B, 'metal', K.ironDk, w, d, y, 0.04, 0.05);
      band(B, 'metal', K.ironDk, w, d, h - 0.03, 0.05, 0.05);
      angles(B, K.iron, w, d, 0.02, h - 0.02, 0.08, 0.03);
      const F = facesOf(w, d);
      for (const f of [F[0], F[1]]) on(B, f, 0, (len) => {
        if (h < 0.8) return;
        const gw = len * 0.5, gh = h * 0.45, y = h * 0.5;
        louvres(B, gw, gh, y, 0, K.iron, K.ironLt);
        for (const x of colGaps(gw + 0.3).filter((q) => Math.abs(q) < gw / 2)) pbox(B, 'metal', K.ironLt, 0.025, gh, 0.03, x, y, 0.021);
      });
      if (h > 0.8) on(B, F[2], 0, () => { B.add('metal', KIT.cylGeo(0.12, 0.12, 0.07, 12), K.iron, 0, h * 0.5, 0.035, { rx: HP }); B.add('metal', KIT.cylGeo(0.17, 0.17, 0.02, 12), K.ironDk, 0, h * 0.5, 0.07, { rx: HP }); });
    },
    // a cast mooring post: rounded arrises, a skirt, a flared head, a rope or a chain round its neck, the foundry's mark
    'chain-bollard'(B, w, d, h, blk) { KITS._bollard(B, w, d, h, 'chain'); },
    'mooring-bollard'(B, w, d, h) { KITS._bollard(B, w, d, h, 'rope'); },
    'race-bollard'(B, w, d, h) { KITS._bollard(B, w, d, h, 'rope'); },
    _bollard(B, w, d, h, kind) {
      const c = '#30353b';
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add('metal', KIT.cylGeo(0.07, 0.07, h - 0.04, 10), c, sx * w / 2, 0.02 + (h - 0.04) / 2, sz * d / 2, {});
      band(B, 'metal', c, w, d, 0.07, 0.1, 0.06);
      band(B, 'metal', c, w, d, 0.145, 0.05, 0.035);
      band(B, 'metal', c, w, d, h - 0.04, 0.07, 0.075);
      for (const f of facesOf(w, d)) on(B, f, 0, (len) => {   // the flared head: a sloped apron under the cap
        pbox(B, 'metal', c, len, 0.24, 0.02, 0, h - 0.19, 0.035, { rx: -0.28 });
      });
      const neck = gaps(h).filter((y) => y > h * 0.45 && y < h - 0.2)[0] ?? h * 0.6;
      if (kind === 'rope') {
        for (const f of facesOf(w, d)) on(B, f, 0, (len) => { rod(B, 'rubber', K.rope, [-len / 2, neck, 0.04], [len / 2, neck, 0.04], 0.032, { seg: 8 }); rod(B, 'rubber', K.rope, [-len / 2, neck - 0.065, 0.036], [len / 2, neck - 0.065, 0.036], 0.028, { seg: 8 }); });
      } else {
        for (const f of facesOf(w, d)) on(B, f, 0, (len) => { for (let x = -len / 2 + 0.06; x < len / 2; x += 0.13) B.add('metal', torG(0.05, 0.013, 4, 10), K.ironLt, x, neck, (Math.round(x * 100) & 1) ? 0.022 : 0.02, { rx: (Math.round(x * 100) & 1) ? HP : 0, sx: 1.3, sy: (Math.round(x * 100) & 1) ? 0.6 : 1 }); });
      }
      on(B, facesOf(w, d)[0], 0, () => { raised(B, 'HMF', h * 0.32, 0.11, '#3e444b'); raised(B, '1931', h * 0.32 - 0.15, 0.08, '#3e444b'); });
      on(B, facesOf(w, d)[1], 0, () => { B.add('paint', sphG(0.09, 8, 6), K.rust, 0, neck - 0.35, 0.006, { sx: 1.1, sy: 3.2, sz: 0.08 }); });
    },
    // stacked moulding flasks (paint:false): each flask in its colour, parting sand, handles, guide pins, clamps
    'mould-stack'(B, w, d, h) {
      const n = 4, sh = h / n;
      for (let i = 0; i < n; i++) {
        const y = i * sh, c = i & 1 ? K.rust : '#3a3f45';
        band(B, 'metal', c, w, d, y + sh / 2, sh - 0.05, 0.03);
        band(B, 'metal', K.ironDk, w, d, y + sh - 0.035, 0.04, 0.05);
        band(B, 'paint', K.sand, w, d, y + sh - 0.008, 0.016, 0.034);
        for (const f of facesOf(w, d)) on(B, f, y + sh / 2, (len) => {
          for (const sx of [-1, 1]) { B.add('metal', KIT.cylGeo(0.045, 0.045, 0.07, 8), K.ironLt, sx * len * 0.3, 0, 0.045, { rx: HP }); }
        });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add('metal', KIT.cylGeo(0.022, 0.022, sh + 0.05, 6), K.ironLt, sx * (w / 2 + 0.03), y + sh / 2, sz * (d / 2 + 0.03), {});
      }
      on(B, facesOf(w, d)[0], 0, () => { plate(B, K.cream, 0.44, 0.12, sh * 1.5); stencil(B, 'PATT 117', sh * 1.5 - 0.03, 0.06, K.black); });
      for (const f of facesOf(w, d).slice(2)) on(B, f, 0, () => { for (const y of [sh, 3 * sh]) { pbox(B, 'metal', K.iron, 0.06, 0.34, 0.04, 0, y, 0.05); for (const sy of [-1, 1]) pbox(B, 'metal', K.iron, 0.06, 0.04, 0.075, 0, y + sy * 0.17, 0.045); } });
    },
    // a hornito: a spatter chimney of lava rock — lumps of spatter on its faces and rim, a glowing vent crack, sulphur
    'slump-hornito'(B, w, d, h) {
      let seed = 1931; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const lump = (x, y, z, r, c) => B.add('rubber', tplIco(), c, x, y, 0.008 + Math.min(0.036, r * 0.36), { sx: r, sy: r * 0.8, sz: Math.min(0.036, r * 0.36) });
      for (const f of facesOf(w, d)) on(B, f, 0, (len) => {
        for (let i = 0; i < 4; i++) lump(-len / 2 + 0.1 + rnd() * (len - 0.2), h - 0.08 - rnd() * 0.1, 0.035, 0.12 + rnd() * 0.06, i & 1 ? K.scoria : K.rock);
        for (let i = 0; i < 3; i++) lump(-len / 2 + 0.1 + rnd() * (len - 0.2), 0.08 + rnd() * 0.1, 0.035, 0.1 + rnd() * 0.06, K.rock);
        for (let i = 0; i < 2; i++) lump(-len / 2 + 0.15 + rnd() * (len - 0.3), 0.4 + rnd() * (h - 0.7), 0.03, 0.08 + rnd() * 0.05, K.scoria);
        B.add('paint', sphG(0.1, 8, 6), K.sulfur, -len * 0.25 + rnd() * len * 0.5, h - 0.22, 0.006, { sx: 1.6, sy: 0.7, sz: 0.06 });
      });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add('rubber', tplIco(), K.rock, sx * w / 2, h * (0.3 + rnd() * 0.5), sz * d / 2, { s: 0.075 });
      on(B, facesOf(w, d)[0], 0, () => {   // the vent: a jagged crack with the glow in it
        const pts = [[0, 0.15], [0.06, 0.32], [-0.03, 0.5], [0.05, 0.68], [-0.02, 0.85]];
        for (let i = 0; i + 1 < pts.length; i++) {
          rod(B, 'glow', K.glow, [pts[i][0], pts[i][1] * h, 0.012], [pts[i + 1][0], pts[i + 1][1] * h, 0.012], 0.022, { seg: 4, glow: 1.2 });
          rod(B, 'rubber', K.black, [pts[i][0] - 0.04, pts[i][1] * h, 0.008], [pts[i + 1][0] - 0.04, pts[i + 1][1] * h, 0.008], 0.03, { seg: 4 });
        }
      });
    },
    // a stillage of lamp standards: angle-iron frame, the standards laid along its long faces, their lanterns at one end
    'lamp-post-rack'(B, w, d, h) {
      band(B, 'metal', K.ironDk, w, d, 0.08, 0.12, 0.04);
      band(B, 'metal', K.ironDk, w, d, h - 0.04, 0.08, 0.04);
      angles(B, K.black, w, d, 0.12, h - 0.08, 0.1, 0.035, K.ironLt);
      const F = facesOf(w, d), long = w >= d, sides = long ? [F[0], F[1]] : [F[2], F[3]];
      for (const f of sides) on(B, f, 0, (len) => {
        const rows = gaps(h).filter((y) => y > 0.3 && y < h - 0.25);
        for (const y of rows) {
          B.add('metal', KIT.cylGeo(0.035, 0.042, len - 0.24, 10), K.greenDk, 0, y, 0.042, { rz: HP });
          B.add('metal', KIT.cylGeo(0.05, 0.05, 0.06, 10), K.greenDk, len / 2 - 0.13, y, 0.032, { rz: HP, sz: 0.9 });
          B.lathe('metal', K.brass, [[0, 0.1], [0.03, 0.1], [0.042, 0.02], [0, 0]], -len / 2 + 0.08, y, 0.042, { seg: 8, rz: HP });
        }
        for (const x of [-len / 2 + 0.3, len / 2 - 0.3]) pbox(B, 'metal', K.iron, 0.06, h - 0.3, 0.03, x, h / 2, 0.021);
      });
      on(B, long ? F[2] : F[0], 0, () => { plate(B, K.cream, 0.4, 0.14, h * 0.62); stencil(B, 'LAMP STDS', h * 0.62 - 0.03, 0.06, K.black); });
    },
    // a timber sand bin: iron corner straps, a stencil and a shovel hung on it
    'sand-bin'(B, w, d, h) {
      angles(B, K.iron, w, d, 0.02, h - 0.02, 0.08, 0.025);
      band(B, 'metal', K.iron, w, d, h - 0.03, 0.05, 0.03);
      const F = facesOf(w, d), long = w >= d;
      on(B, long ? F[0] : F[2], 0, (len) => {
        stencil(B, 'SAND', h * 0.55, 0.14, K.stencil);
        if (len > 1.2) { rod(B, 'wood', K.wood, [len * 0.32, 0.25, 0.03], [len * 0.32, h - 0.12, 0.03], 0.018, { seg: 6 }); pbox(B, 'metal', K.ironLt, 0.2, 0.26, 0.012, len * 0.32, 0.2, 0.03); }
      });
    },
  };
  KITS['ladle-cradle'] = KITS['ladle-stand'];
  const ICO = new Map();
  const tplIco = () => { let g = ICO.get(1); if (!g) { g = new THREE.IcosahedronGeometry(1, 0); ICO.set(1, g); } return g; };

  D.caldera_coverdress = {
    desc: "every eye-level cover object of the tags above, re-cast as what it is (o.boss: Boss Battle's copy)",
    build(B, o = {}) {
      const turn = (b) => (b.min ? { ...b, min: [-b.max[0], b.min[1], -b.max[2]], max: [-b.min[0], b.max[1], -b.min[2]], turned: true }
        : b.center ? { ...b, center: [-b.center[0], b.center[1], -b.center[2]], rotY: (b.rotY || 0) + 180, turned: true } : b);
      const all = [...(LAYOUT.single || []), ...(LAYOUT.half || []), ...(LAYOUT.half || []).map(turn)].filter((q) => !q.onlyIn && !(o.boss && [].concat(q.notIn || []).includes('boss')) && !(!o.boss && q.onlyIn));
      const inBlock = (q, x, y, z) => {
        if (q.min) return x > q.min[0] && x < q.max[0] && y > q.min[1] && y < q.max[1] && z > q.min[2] && z < q.max[2];
        if (q.kind === 'ramp' && q.low && q.high) {   // a stair or ramp: over its footprint and under its slope
          const ax = q.high[0] - q.low[0], az = q.high[2] - q.low[2], L2 = ax * ax + az * az || 1, t = ((x - q.low[0]) * ax + (z - q.low[2]) * az) / L2;
          const lat = Math.abs((x - q.low[0]) * az - (z - q.low[2]) * ax) / Math.sqrt(L2);
          return t > -0.02 && t < 1.02 && lat < (q.width || 1) / 2 && y < q.low[1] + (q.high[1] - q.low[1]) * Math.min(1, Math.max(0, t)) + 0.02;
        }
        if (!q.center || !q.size) return false;
        const a = ((q.rotY || 0) * PI) / 180, dx = x - q.center[0], dz = z - q.center[2];
        const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
        return Math.abs(lx) < q.size[0] / 2 && Math.abs(lz) < q.size[2] / 2 && Math.abs(y - q.center[1]) < q.size[1] / 2;
      };
      const octs = new Set();
      for (const b of all) {
        const kit = KITS[b.tag]; if (!kit || b.tag[0] === '_') continue;
        if (o.boss && [].concat(b.notIn || []).includes('boss')) continue;
        if (b.onlyIn) continue;
        let cx, y0, cz, w, d, h, ry = 0, blk = {};
        if (b.oct) {   // an octagon (mapkit OCT: three boxes and four corner slabs): dressed once, from its centre
          cx = b.turned ? -b.oct[0] : b.oct[0]; cz = b.turned ? -b.oct[1] : b.oct[1];
          y0 = b.min ? b.min[1] : b.center[1] - b.size[1] / 2;
          const okey = `${cx.toFixed(2)},${cz.toFixed(2)},${y0.toFixed(2)}`;
          if (octs.has(okey)) continue; octs.add(okey);
          h = b.min ? b.max[1] - b.min[1] : b.size[1] + 0.1; w = d = 2 * b.oct[2]; blk = { R: b.oct[2] };
        } else if (b.center) {
          cx = b.center[0]; cz = b.center[2]; y0 = b.center[1] - b.size[1] / 2; w = b.size[0]; h = b.size[1]; d = b.size[2]; ry = ((b.rotY || 0) * PI) / 180;
        } else if (b.min) {
          cx = (b.min[0] + b.max[0]) / 2; cz = (b.min[2] + b.max[2]) / 2; y0 = b.min[1]; w = b.max[0] - b.min[0]; h = b.max[1] - b.min[1]; d = b.max[2] - b.min[2]; ry = b.turned ? PI : 0;
        } else continue;
        blk.y0 = y0;
        // which faces stand free: a point 5 cm out from each face, low and high, inside another block = that face abuts it
        OPEN = [[0, 1, d], [0, -1, d], [1, 0, w], [-1, 0, w]].map(([nx, nz]) => {
          if (b.oct) return true;
          if (b.tag === 'ladle-cradle' && nx !== 0) return false;   // (its ends stand against the terrace parapet's end)
          const lx = nx * (w / 2 + 0.05), lz = nz * (d / 2 + 0.05), c0 = Math.cos(ry), s0 = Math.sin(ry);
          const px = cx + lx * c0 + lz * s0, pz = cz - lx * s0 + lz * c0;
          return ![y0 + 0.25, y0 + h / 2, y0 + h - 0.15, y0 + h - 0.04].some((py) => [0.05, 0.1].some((e) => { const qx = cx + (lx + nx * (e - 0.05)) * c0 + (lz + nz * (e - 0.05)) * s0, qz = cz - (lx + nx * (e - 0.05)) * s0 + (lz + nz * (e - 0.05)) * c0; return all.some((o) => o !== b && o.tag !== b.tag && inBlock(o, qx, py, qz)); })); void px; void pz;
        });
        B.push(cx, y0, cz, ry);
        kit(B, w, d, h, blk);
        B.pop();
      }
    },
  };
}
