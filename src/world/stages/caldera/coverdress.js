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
import { LAYOUT, SKIRTS } from './layout.js';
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
    // [b5-caldera] (fix round A3, review 3: "a plain pale concrete block on the gauge deck at mid") the gauge deck's cast
    // concrete as poured work: a riveted steel kerb angle along its top edge (under the edge: nothing on the walkable top),
    // the formwork's board seams and panel joints with their tie-holes, and cast-iron scuppers with their rust streaks —
    // the bands between probe-cover2's sample rows, the joints 2 cm wide (each face stays open to ink)
    'gauge-deck'(B, w, d, h) {
      const kc = '#4e555d';
      band(B, 'metal', kc, w, d, h - 0.055, 0.08, 0.03);                              // the kerb angle's face
      band(B, 'metal', '#3a4047', w, d, h - 0.1, 0.012, 0.04);                         // its toe
      // (the −z face carries the CASTING FLOOR sign, decal 06: kerb only there — no seams, joints or scuppers across the sign)
      const F = facesOf(w, d);
      for (const f of [F[0], F[2], F[3]]) on(B, f, 0, (len) => { for (const y of gaps(h)) pbox(B, 'paint', '#8d8f92', len, 0.012, 0.007, 0, y, 0.0035); });   // board seams
      for (const f of [F[0], F[2], F[3]]) on(B, f, 0, (len) => {
        for (let x = -len / 2 + 0.25; x < len / 2 - 0.1; x += 0.5) B.add('metal', sphG(0.014, 6, 4), K.ironLt, x, h - 0.055, 0.033, {});   // the kerb's rivets
        const nP = Math.max(1, Math.round(len / 1.2));
        for (let i = 1; i < nP; i++) pbox(B, 'paint', '#7e8084', 0.02, h - 0.16, 0.007, -len / 2 + (i * len) / nP, (h - 0.12) / 2, 0.0035);   // panel joints
        for (let i = 0; i < nP; i++) for (const y of [h * 0.3, h * 0.62]) B.add('paint', KIT.cylGeo(0.022, 0.022, 0.008, 8), '#5c5e62', -len / 2 + ((i + 0.25) * len) / nP, y, 0.004, { rx: HP });   // tie-holes
        for (const x of [-len * 0.3, len * 0.3]) {   // a scupper: a cast spout under the kerb, its rust streak down the face
          pbox(B, 'metal', K.iron, 0.16, 0.07, 0.07, x, h - 0.2, 0.035);
          pbox(B, 'metal', K.ironDk, 0.1, 0.02, 0.075, x, h - 0.225, 0.037);
          pbox(B, 'paint', '#7a5a46', 0.07, h * 0.45, 0.007, x, h - 0.24 - h * 0.225, 0.0035);
        }
      });
    },
    // [b5-caldera] (fix round A6.1) the gauge post's buttress (layout.js: the caldera wall carried to the post's outer corner):
    // coursed stone like the post's parapets, dressed on its two free faces only — the front face from the post's corner to
    // the horn's point (block −z: the floor all along it) and the face over the post's roof (block −x: the roof between the
    // parapets, then down to the floor where it crosses the rim-side strip, 2.78-4.75 m along it, then the wall): a plinth
    // course on the floor parts, a string course just over the parapets' tops, a weathered cap, and the iron pattress plates
    // of the ties that hold the post to the wall. Its other two faces stand in the wall. Nothing on a walkable top (the
    // post's roof gets no band: the string course is 1.06 m over it)
    'gauge-post-buttress'(B, w, d, h) {
      const z0 = -d / 2 + 2.78, z1 = -d / 2 + 4.75, str = 2.26, stone = '#6c655c', capC = '#5d5750';
      // a run along a face (its own frame: a along it, y up, t proud of it, 6 mm off it)
      const run = (a0, a1, y0, y1, t, c, mat = 'paint') => pbox(B, mat, c, a1 - a0, y1 - y0, t, (a0 + a1) / 2, (y0 + y1) / 2, t / 2 + 0.006);
      const tie = (a, y) => { pbox(B, 'metal', K.iron, 0.2, 0.2, 0.014, a, y, 0.013); B.add('metal', KIT.cylGeo(0.035, 0.035, 0.04, 8), K.ironDk, a, y, 0.03, { rx: HP }); for (const [u, v] of [[-0.07, -0.07], [0.07, -0.07], [-0.07, 0.07], [0.07, 0.07]]) B.add('metal', sphG(0.014, 6, 4), K.ironLt, a + u, y + v, 0.022, {}); };
      // the front face (local −z; a = −x)
      B.push(0, 0, -d / 2, PI);
      run(-w / 2, w / 2, 0, 0.3, 0.03, capC);
      run(-w / 2, w / 2 + 0.04, str, str + 0.09, 0.03, stone);
      run(-w / 2, w / 2 + 0.045, h - 0.15, h - 0.02, 0.045, capC);
      tie(-0.35, 1.0); tie(-0.35, 2.75); tie(0.14, 1.75);   // (A6.2: the middle one 0.21 m in, clear of the quoins)
      B.pop();
      // the face over the post's roof (local −x; a = z)
      B.push(-w / 2, 0, 0, -HP);
      run(z0, z1, 0, 0.3, 0.03, capC);
      run(-d / 2, z1, str, str + 0.09, 0.03, stone);
      run(-d / 2, z1, h - 0.15, h - 0.02, 0.045, capC);
      tie(-0.9, 2.75); tie((z0 + z1) / 2, 2.75);
      // [b5-caldera] fix round A6.2 (the lead: from the Ladle Road strip this face "is a plain dark brick wall that ends the
      // strip") a blind arch where the strip ends on it: impost blocks and a ring of voussoirs in the pale dressed stone,
      // the opening bricked up in the works' own red firebrick round a cast plate, a bulkhead lamp over the keystone
      { const ac = (z0 + z1) / 2, R = 0.46, sp = 1.2, foot = 0.3, W = 0.19, pale = '#a89d8b', paleDk = '#978c7b', red = ['#8a4a36', '#94523c', '#7c4232', '#9a5a42'];
        const slab = (a, y, sw, sh, t, c, mat = 'paint', o = {}) => pbox(B, mat, c, sw, sh, t, a, y, t / 2 + 0.006, o);
        // the infill's bed (mortar) and its bricks, running bond, cut to the arch (their ends under its stones)
        for (let y = foot; y < sp + R - 0.02; y += 0.115) {
          const yt = Math.min(y + 0.115, sp + R), ym = (y + yt) / 2, hw = yt <= sp ? R : Math.sqrt(Math.max(0, (R + 0.11) ** 2 - (yt - sp) ** 2)), row = Math.round((y - foot) / 0.115);
          if (hw < 0.05) continue;
          slab(ac, ym, 2 * hw + 0.04, yt - y + 0.001, 0.008, '#4c4038');
          for (let a = -R - 0.26 - (row & 1 ? 0.13 : 0); a < hw; a += 0.26) { const l = Math.max(a + 0.007, -hw), r = Math.min(a + 0.253, hw); if (r - l > 0.03) slab(ac + (l + r) / 2, ym, r - l, 0.1, 0.018, red[(row * 5 + Math.round((a + 1) * 7)) & 3]); }
        }
        // the jambs (quoined), the imposts, the voussoirs, the keystone, the sill
        for (const sx of [-1, 1]) {
          for (let k = 0; k < 4; k++) { const jw = k & 1 ? W : W + 0.07; slab(ac + sx * (R + jw / 2), foot + 0.1 + k * 0.205, jw, 0.195, 0.045, k & 1 ? paleDk : pale); }
          slab(ac + sx * (R + W / 2 + 0.01), sp - 0.045, W + 0.1, 0.075, 0.065, pale);
        }
        // (a voussoir: a block narrowing to the arch's centre)
        const wedge = new THREE.BoxGeometry(1, 1, 1); { const p = wedge.attributes.position, m = R + W / 2; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (p.getX(i) > 0 ? (R + W) / m : R / m)); }
        const nV = 11; for (let k = 0; k < nV; k++) { if (k === 5) continue; const th = PI * (k + 0.5) / nV, rr = R + W / 2; B.add('paint', wedge, k & 1 ? paleDk : pale, ac + Math.cos(th) * rr, sp + Math.sin(th) * rr, 0.0285, { rz: th, sx: W, sy: (PI * rr) / nV - 0.01, sz: 0.045 }); }
        slab(ac, sp + R + W / 2 + 0.02, 0.17, W + 0.07, 0.07, pale);
        slab(ac, foot + 0.03, 2 * R + 0.02, 0.06, 0.055, paleDk);
        // the cast plate: iron, a raised brass-lettered face, four bolts
        slab(ac, 1.13, 0.62, 0.4, 0.03, K.ironDk, 'metal'); slab(ac, 1.13, 0.56, 0.34, 0.036, K.greenDk, 'metal');
        B.push(ac, 0, 0.036, 0);
        raised(B, 'HIGHMARK', 1.18, 0.07, K.brass); raised(B, 'TIE NO 7', 1.07, 0.06, K.cream); raised(B, '1931', 0.985, 0.05, K.brass);
        B.pop();
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) B.add('metal', sphG(0.013, 6, 4), K.ironLt, ac + sx * 0.265, 1.13 + sy * 0.155, 0.045, {});
        // the bulkhead lamp under the string course: a cast back, a flat round lens, its guard and the conduit up to the course
        B.add('metal', KIT.cylGeo(0.115, 0.125, 0.03, 16), K.greenDk, ac, 2.07, 0.021, { rx: HP });
        B.add('glow', sphG(0.09, 14, 8), K.lamp, ac, 2.07, 0.034, { glow: 0.9, sz: 0.45 });
        for (const o of [0, HP]) B.add('metal', KIT.cylGeo(0.007, 0.007, 0.2, 5), K.iron, ac, 2.07, 0.076, { rz: o });
        B.add('metal', torG(0.095, 0.01, 5, 16), K.iron, ac, 2.07, 0.05, {});
        B.add('metal', KIT.cylGeo(0.014, 0.014, 0.12, 6), K.greenDk, ac, 2.21, 0.02, {});
      }
      B.pop();
      // [b5-caldera] fix round A6.2 (the lead: "a faint vertical seam with the brick courses out of step where the buttress meets
      // the gauge post": the coursing starts at each face's own foot, 2.4 m here and 3.6 m on the parapet) the joint is a
      // corner of dressed quoins, long and short, turning onto the parapet's end (whose face stands 21 deg off this one) and,
      // over it, onto the buttress's own arris; under the post's roof an iron angle strap covers the post's side of it
      { const pale = '#91887b', paleDk = '#857c70', t = 0.034, QH = 0.225;
        // (a dressed stone: its drafted margin, the face a shade lighter and 8 mm prouder)
        const stoneB = (c, a, sh, x, y) => { pbox(B, 'paint', c, a + 0.009, sh - 0.014, t, x, y, t / 2 + 0.006); if (a > 0.1) pbox(B, 'paint', k1(c), a - 0.05, sh - 0.07, 0.008, x, y, t + 0.009); };
        const k1 = (c) => (c === pale ? '#9b9285' : '#8f867a');
        const quoin = (k, y, sh, len2, turn, L = 0.3, S = 0.18) => { const c = k & 1 ? paleDk : pale, a = k & 1 ? S : L, b = Math.min(len2, k & 1 ? L : S);
          B.push(0, 0, -d / 2, PI); stoneB(c, a, sh, w / 2 - a / 2 + 0.0045, y + sh / 2);
          B.push(w / 2, 0, 0, turn); if (b > 0) stoneB(c, b, sh, b / 2 - 0.0045, y + sh / 2); B.pop(); B.pop(); };
        const T21 = Math.atan2(0.5, 1.3);   // (the post's lake side against this face: HALF's arm frame, s 10.3 -> 11.6, t 6.9 -> 7.4)
        for (let k = 0; k < 4; k++) quoin(k, 0.3 + k * QH, QH, 0, T21);                          // beside the post's iron side
        for (let k = 4; k < 8; k++) quoin(k, 1.2 + (k - 4) * 0.19, 0.19, 0.27, T21);              // onto the parapet's end (3.6-4.36: up to its cap)
        for (let k = 8; k < 12; k++) quoin(k, str + 0.1 + (k - 8) * 0.235, 0.235, 0.36, HP);           // the buttress's own arris, string course to cap
        B.push(0, 0, -d / 2, PI); B.push(w / 2, 0, 0, T21);
        pbox(B, 'metal', K.iron, 0.13, 0.86, 0.02, 0.062, 0.67, 0.016);
        for (let y = 0.32; y < 1.06; y += 0.14) B.add('metal', sphG(0.014, 6, 4), K.ironLt, 0.065, y, 0.028, {});
        B.pop(); B.pop();
      }
    },
    // [b5-caldera] (fix round A3) the stilling drum: a riveted steel well — hoops, rivet rows, a flanged inlet, its stencil
    'stilling-drum'(B, w, d, h, blk) {
      const R = blk.R, A = R * Math.cos(PI / 8);
      const ring = (y, t, c) => B.lathe('metal', c, [[A - 0.05, 0], [A + 0.05, 0], [A + 0.05, t], [A - 0.05, t]], 0, y, 0, { seg: 24, closed: true });
      ring(0.02, 0.06, K.ironDk); ring(h - 0.12, 0.06, K.ironDk);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * 2 * PI, f = [Math.sin(a) * A, Math.cos(a) * A, Math.sin(a), Math.cos(a), 2 * R * Math.sin(PI / 8)];
        on(B, f, 0, (len) => {
          for (let y = 0.2; y < h - 0.2; y += 0.14) for (const x of [-len / 2 + 0.06, len / 2 - 0.06]) B.add('metal', sphG(0.015, 6, 4), K.ironLt, x, y, 0.004, {});
          if (k === 2) { B.add('metal', KIT.cylGeo(0.11, 0.11, 0.06, 12), K.iron, 0, h * 0.42, 0.03, { rx: HP }); B.add('metal', KIT.cylGeo(0.16, 0.16, 0.02, 12), K.ironDk, 0, h * 0.42, 0.06, { rx: HP }); }
          if (k === 0 || k === 4) stencil(B, 'STILLING WELL', h * 0.62, 0.06, K.yellow);
        });
      }
    },
    // a slag buggy: the cast skip (a rolled rim with slag run down it, trunnions on its ends, lifting lugs) on a wheeled
    // chassis — four spoked wheels on the long faces, axle boxes, a dark undercarriage between them, a towing eye
    'slag-pot'(B, w, d, h) {
      band(B, 'metal', K.ironDk, w, d, h - 0.05, 0.1, 0.06);
      band(B, 'paint', K.slag, w, d, h - 0.115, 0.03, 0.03);
      // [b5-caldera] (fix round A3, review 3: the slag pot 46 % covered) no chassis shade band over the faces' foot: the wheels and frame read without it
      band(B, 'metal', K.ironDk, w, d, 0.36, 0.06, 0.04);                         // the skip's foot ring on the frame
      const F = facesOf(w, d), long = w >= d, ends = long ? [F[2], F[3]] : [F[0], F[1]], sides = long ? [F[0], F[1]] : [F[2], F[3]];
      for (const f of ends) on(B, f, 0, () => {
        B.add('metal', KIT.cylGeo(0.13, 0.13, 0.07, 14), K.iron, 0, h * 0.62, 0.035, { rx: HP });
        B.add('metal', KIT.cylGeo(0.07, 0.07, 0.075, 10), K.ironLt, 0, h * 0.62, 0.038, { rx: HP });
        pbox(B, 'metal', K.iron, 0.3, 0.16, 0.03, 0, h * 0.62 - 0.13, 0.021);   // ([b5-caldera] fix round A3: clear of probe-cover2's row under it — the faces ≤ a third covered)
        pbox(B, 'metal', K.ironDk, 0.22, 0.08, 0.05, 0, 0.2, 0.026);             // the towing eye's block and its ring
        B.add('metal', torG(0.055, 0.014, 4, 12), K.ironLt, 0, 0.13, 0.04, {});
      });
      for (const f of sides) on(B, f, 0, (len) => {
        const R = 0.25;
        for (const sx of [-1, 1]) {   // a spoked wheel: tyre, rim, six spokes, the hub and its axle box
          const x = sx * (len / 2 - R - 0.05), y = R + 0.005;
          B.add('metal', torG(R - 0.025, 0.025, 6, 22), K.ironDk, x, y, 0.045, {});
          B.add('metal', KIT.cylGeo(R - 0.05, R - 0.05, 0.012, 20), '#2a2522', x, y, 0.012, { rx: HP });
          for (let k = 0; k < 6; k++) pbox(B, 'metal', K.iron, 0.03, R * 1.8, 0.025, x, y, 0.03, { rz: (k * PI) / 6 });
          B.add('metal', KIT.cylGeo(0.07, 0.08, 0.07, 10), K.iron, x, y, 0.04, { rx: HP });
          B.add('metal', KIT.cylGeo(0.03, 0.03, 0.08, 8), K.ironLt, x, y, 0.045, { rx: HP });
          pbox(B, 'metal', K.ironDk, 0.2, 0.1, 0.03, x, y + 0.2, 0.02);
        }
        pbox(B, 'metal', K.ironDk, len - 0.1, 0.07, 0.03, 0, 0.47, 0.02);           // the frame's side member
        for (const x of colGaps(len).filter((q) => Math.abs(q) < len / 2 - 0.15)) pbox(B, 'metal', K.iron, 0.05, h - 0.75, 0.04, x, (h + 0.55) / 2 - 0.05, 0.026);
        for (const [x, l] of [[-len * 0.28, 0.32], [len * 0.05, 0.42], [len * 0.33, 0.22]]) {   // slag run down from the rim
          B.add('gloss', sphG(0.05, 8, 6), K.slag, x, h - 0.13 - l / 2, 0.019, { sx: 0.7, sy: l / 0.1, sz: 0.35 });
          B.add('gloss', sphG(0.04, 8, 6), K.slag, x, h - 0.13 - l, 0.026, { sz: 0.6 });
        }
        stencil(B, 'SLAG 4', h * 0.66, 0.08, K.yellow);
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
    // a squared timber mooring post (tarred baulk: the box wears timber, layout.js): an iron cap with a flared apron, iron
    // straps and a shoe, the rope's turns round its neck (or the chain's, with a mooring ring on a staple), the yard's mark
    'chain-bollard'(B, w, d, h, blk) { KITS._bollard(B, w, d, h, 'chain'); },
    'mooring-bollard'(B, w, d, h) { KITS._bollard(B, w, d, h, 'rope'); },
    'race-bollard'(B, w, d, h) { KITS._bollard(B, w, d, h, 'rope'); },
    _bollard(B, w, d, h, kind) {
      const c = '#2c3136';
      band(B, 'metal', c, w, d, 0.06, 0.12, 0.02);                                  // the iron shoe (2 cm: a Moorings face stands 3 cm off one)
      band(B, 'metal', c, w, d, h - 0.04, 0.07, 0.075);                             // the cap plate
      for (const f of facesOf(w, d)) on(B, f, 0, (len) => {   // the cap's flared apron, its bolts; the shoe's bolts
        pbox(B, 'metal', c, len, 0.2, 0.02, 0, h - 0.17, 0.034, { rx: -0.3 });
        for (const x of [-len * 0.3, 0, len * 0.3]) { B.add('metal', sphG(0.02, 6, 4), K.ironLt, x, h - 0.12, 0.052, {}); }
      });
      // [b5-caldera] (acceptance review 2: "a crate with rope") a cast head: the cap's rolled mushroom lip and a lathe-turned
      // collar under the apron, rounded (rods along each face, their ends met at the arrises), within 8.5 cm of the post
      // (each clear of probe-cover2's sample rows on the face)
      const nR = Math.max(1, Math.round(h / 0.3)), clear = (y, r) => { for (let j = 0; j < nR; j++) if (Math.abs(((j + 0.5) * h) / nR - y) < r + 0.005) return false; return true; };
      for (const f of facesOf(w, d)) on(B, f, 0, (len) => {
        for (const [y, r, z, e, col] of [[h - 0.06, 0.035, 0.04, 0.03, c], [h - 0.34, 0.03, 0.03, 0.02, '#3a4046'], [h - 0.3, 0.03, 0.03, 0.02, '#3a4046']]) {
          if (y === h - 0.3 && clear(h - 0.34, 0.03)) continue;   // (the collar once: at h − 0.34, else at h − 0.3)
          if (clear(y, r)) rod(B, 'metal', col, [-len / 2 - e, y, z], [len / 2 + e, y, z], r, { seg: 10 });
        }
      });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // the arrises' iron corner guards (wear plates)
        B.push(sx * w / 2, 0, sz * d / 2, Math.atan2(sx, sz));
        pbox(B, 'metal', c, 0.1, 0.42, 0.02, 0, 0.33, 0.004, { ry: PI / 4 });
        B.pop();
      }
      const ys = gaps(h).filter((y) => y > h * 0.4 && y < h - 0.3), neck = ys[0] ?? h * 0.58;
      if (kind === 'rope') {   // three turns, each a little proud of the last, and a figure-of-eight crossing the front
        for (const f of facesOf(w, d)) on(B, f, 0, (len) => {
          for (const [dy, z, r] of [[0.07, 0.036, 0.03], [0, 0.044, 0.034], [-0.07, 0.036, 0.03]]) rod(B, 'rubber', K.rope, [-len / 2 - 0.02, neck + dy, z], [len / 2 + 0.02, neck + dy, z], r, { seg: 8 });
        });
        on(B, facesOf(w, d)[0], 0, (len) => {
          rod(B, 'rubber', K.rope, [-len * 0.35, neck - 0.12, 0.046], [len * 0.35, neck + 0.12, 0.046], 0.028, { seg: 8 });
          rod(B, 'rubber', K.rope, [len * 0.35, neck - 0.1, 0.046], [len * 0.05, 0.28, 0.048], 0.026, { seg: 8 });   // the tail hanging
        });
      } else {
        for (const f of facesOf(w, d)) on(B, f, 0, (len) => { for (let x = -len / 2 + 0.06, i = 0; x < len / 2; x += 0.12, i++) B.add('metal', torG(0.05, 0.014, 4, 10), K.ironLt, x, neck, i & 1 ? 0.034 : 0.024, { ry: i & 1 ? HP : 0, sx: i & 1 ? 0.55 : 1.3, sy: i & 1 ? 0.6 : 1, sz: 0.5 }); });
        on(B, facesOf(w, d)[1], 0, () => {   // the mooring ring on its staple
          pbox(B, 'metal', c, 0.16, 0.1, 0.03, 0, h * 0.42, 0.017);
          B.add('metal', torG(0.15, 0.025, 6, 18), K.ironLt, 0, h * 0.42 - 0.15, 0.04, { sz: 0.6 });
        });
      }
      on(B, facesOf(w, d)[0], 0, () => { stencil(B, 'HMF', h * 0.3, 0.1, '#e8dcb8'); stencil(B, 'BERTH 3', h * 0.3 - 0.12, 0.06, '#e8dcb8'); });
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
    // a hornito: a spatter chimney of lava rock — clots of spatter welded over its faces, its arrises and round its mouth
    // (the crown under the top's edge: nothing on the walkable top), two glowing vent cracks, sulphur crust round the mouth
    'slump-hornito'(B, w, d, h) {
      let seed = 1931; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const lump = (x, y, r, c, sy = 0.8, rot = true) => B.add('rubber', tplIco(), c, x, y, 0.004 + Math.min(0.04, r * 0.36), { sx: r, sy: r * sy, sz: Math.min(0.04, r * 0.36), rz: rot ? rnd() * 3 : 0 });
      for (const f of facesOf(w, d)) on(B, f, 0, (len) => {
        for (let x = -len / 2 + 0.08; x < len / 2 - 0.05; x += 0.17 + rnd() * 0.08) lump(x, h - 0.1 - rnd() * 0.05, 0.09 + rnd() * 0.06, rnd() < 0.5 ? '#7a5a4c' : '#6e6058', 0.6, false);   // the crown
        for (let x = -len / 2 + 0.1; x < len / 2 - 0.05; x += 0.22 + rnd() * 0.1) lump(x, 0.06 + rnd() * 0.08, 0.1 + rnd() * 0.06, '#6e6058', 0.55);                          // the foot's apron
        for (let i = 0; i < 4; i++) lump(-len / 2 + 0.15 + rnd() * (len - 0.3), 0.3 + rnd() * (h - 0.6), 0.07 + rnd() * 0.06, rnd() < 0.5 ? K.scoria : '#3a2a26');
        rnd(); rnd();   // (two sulphur dabs under the crown read as a pair of eyes: a crust streak along the crown instead)
        B.add('paint', sphG(0.1, 8, 6), '#b89a3a', -len * 0.1 + rnd() * len * 0.2, h - 0.2, 0.005, { sx: len * 3.2, sy: 0.22, sz: 0.05 });
        for (let i = 0; i < 3; i++) B.add('paint', sphG(0.1, 8, 6), '#2a1c18', -len * 0.4 + rnd() * len * 0.8, 0.35 + rnd() * (h - 0.7), 0.005, { sx: 1.2 + rnd(), sy: 0.25 + rnd() * 0.3, sz: 0.05 });   // dribbles of glassy spatter
      });
      // the arrises broken — [b5-caldera] fix round A5 (acceptance review 5: "still the box's outline"): no longer knobs
      // centred on the arris (they squared it off), a slim bead set 2.5 cm in on the diagonal, flattened along it, so the
      // corner reads as a rounded weld between the faces
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = 0.15; y < h - 0.1; y += 0.22 + rnd() * 0.12) { const r = 0.05 + rnd() * 0.012, c = rnd() < 0.5 ? '#6e6058' : '#7a5a4c'; rnd(); B.add('rubber', tplIco(), c, sx * (w / 2 - 0.018), y, sz * (d / 2 - 0.018), { sx: r, sy: r * 1.3, sz: r * 0.62, ry: Math.atan2(sx, sz) }); }
      const crack = (fi, pts) => on(B, facesOf(w, d)[fi], 0, () => {
        for (let i = 0; i + 1 < pts.length; i++) {
          rod(B, 'glow', K.glow, [pts[i][0], pts[i][1] * h, 0.027], [pts[i + 1][0], pts[i + 1][1] * h, 0.027], 0.024, { seg: 4, glow: 1.2 });
          rod(B, 'rubber', K.black, [pts[i][0] - 0.045, pts[i][1] * h, 0.029], [pts[i + 1][0] - 0.045, pts[i + 1][1] * h, 0.029], 0.027, { seg: 4 });
          rod(B, 'rubber', K.black, [pts[i][0] + 0.045, pts[i][1] * h, 0.025], [pts[i + 1][0] + 0.045, pts[i + 1][1] * h, 0.025], 0.023, { seg: 4 });
        }
      });
      // [b5-caldera] (fix round A3, review 3: "a cube of lava rock") the spatter crown on its off-limits top (a roof: rule 47
      // slides a kid off it) — welded clots round the rim and a ragged ring round a glowing mouth, all within 8.5 cm of the top,
      // so the silhouette breaks into a chimney's lumpy crown
      {
        const top = (x, z, r, c, sy) => B.add('rubber', tplIco(), c, x, h + 0.008, z, { sx: r, sy: Math.min(0.068, r * sy * 0.5), sz: r, ry: rnd() * 3 });
        for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * PI + rnd() * 0.3, rr = 0.42 + rnd() * 0.12; top(Math.cos(a) * rr * w / 1.4, Math.sin(a) * rr * d / 1.4, 0.1 + rnd() * 0.08, rnd() < 0.5 ? '#6e6058' : '#7a5a4c', 0.9); }
        for (let k = 0; k < 9; k++) { const a = (k / 9) * 2 * PI + rnd() * 0.4, rr = 0.2 + rnd() * 0.05; top(Math.cos(a) * rr, Math.sin(a) * rr, 0.07 + rnd() * 0.04, rnd() < 0.5 ? K.scoria : '#3a2a26', 0.8); }
        B.add('glow', KIT.cylGeo(0.13, 0.15, 0.012, 10), K.glow, 0, h + 0.007, 0, { glow: 1.1 });
        B.add('paint', KIT.cylGeo(0.2, 0.22, 0.01, 12), '#2a1c18', 0, h + 0.005, 0, {});
      }
      // [b5-caldera] fix round A4 (acceptance review 4: still "a box of rock" at eye level; the crown on the top does not show
      // from 1.7 m) the body itself, on its faces within 8.5 cm: a chimney built up of spatter — three ragged courses whose
      // ledges step in as they rise (7.5, 5.5, 3.5 cm proud: a taper read from any side), each a row of welded clots
      // wrapping the arrises with drips hanging from it, between probe-cover2's sample rows so the faces stay open to ink;
      // clots welded over the arrises up the upper third, standing over the top's edge (a roof: within 8.5 cm of it); and a
      // glowing crack that branches round the north-east arris
      {
        const G3 = gaps(h);   // (h 1.3: 0.325, 0.65, 0.975)
        G3.forEach((y, i) => {
          const pr = [0.075, 0.055, 0.035][i] ?? 0.03;
          for (const f of facesOf(w, d)) on(B, f, 0, (len) => {
            // [b5-caldera] fix round A5 (acceptance review 5, the lead: "step each course in at the corners so the arrises
            // read as rounded") a course stands its full depth only along the face's middle; near an arris it
            // steps in twice (55 % within 0.36 m, then 25 % within 0.16 m) and stops 6 cm short of the arris, so seen from any side each
            // ledge turns the corner on a curve instead of a square
            for (let x0 = -len / 2 + 0.04; x0 < len / 2 - 0.04; x0 += 0.13 + rnd() * 0.07) {
              const r = 0.06 + rnd() * 0.035, dc = len / 2 - Math.abs(x0), st = dc < 0.16 ? 0.25 : dc < 0.36 ? 0.55 : 1, p = pr * st;
              const rx = Math.min(r * 1.25, Math.max(0.03, dc - 0.06) / 1.1), x = x0;   // (no clot reaches over the arris)
              B.add('rubber', tplIco(), rnd() < 0.5 ? '#a07a62' : '#8e6a56', x, y + (rnd() - 0.5) * 0.05, p * 0.45, { sx: rx, sy: Math.min(0.065, r * 0.85) * (0.55 + 0.45 * st), sz: p * 0.55, rz: rnd() * 0.6 - 0.3 });   // (pale, weathered spatter: the courses read against the dark body)
              if (rnd() < 0.45) B.add('rubber', tplIco(), '#24181a', x + (rnd() - 0.5) * 0.06, y - 0.08 - rnd() * 0.06, Math.max(0.012, p * 0.3), { sx: 0.04, sy: 0.08 + rnd() * 0.06, sz: Math.max(0.012, p * 0.35) });   // a drip under the ledge
            }
          });
        });
        // clots over the arrises in the upper third, the top ones standing up to 6 cm over the top's edge
        // ([b5-caldera] fix round A5: set in on the diagonal and flattened along it like the bead below them, so the crown
        // rounds the corner instead of knobbing it)
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let y = h * 0.66; y < h + 0.02; y += 0.12 + rnd() * 0.06) {
          const r = 0.07 + rnd() * 0.012;
          B.add('rubber', tplIco(), rnd() < 0.5 ? '#6e6058' : '#7a5a4c', sx * (w / 2 - 0.03), Math.min(y, h + 0.06 - r * 0.8), sz * (d / 2 - 0.03), { sx: r, sy: r * 0.8, sz: r * 0.6, ry: Math.atan2(sx, sz) + (rnd() - 0.5) * 0.2 });
        }
        // the crack round the arris at (+w/2, +d/2): up face +z to its corner, on round face +x (its local x = −d/2 there)
        crack(0, [[w * 0.2, 0.18], [w * 0.32, 0.36], [w / 2 - 0.02, 0.48]]);
        crack(2, [[-d / 2 + 0.02, 0.48], [-d * 0.32, 0.6], [-d * 0.22, 0.74], [-d * 0.3, 0.9]]);
        crack(2, [[-d * 0.32, 0.6], [-d * 0.12, 0.56]]);   // (a branch)
      }
      crack(0, [[0, 0.12], [0.06, 0.32], [-0.03, 0.5], [0.05, 0.68], [-0.02, 0.86]]);
      crack(2, [[0.1, 0.2], [0.02, 0.38], [0.09, 0.55], [0.0, 0.8]]);
      crack(1, [[-0.15, 0.1], [-0.05, 0.3], [-0.12, 0.47], [-0.02, 0.62]]);
      crack(3, [[0.2, 0.35], [0.1, 0.52], [0.18, 0.7], [0.08, 0.88]]);
    },
    // a crated set of lamp standards on the moulding floor: a timber shipping crate (the box wears crate timber, layout.js)
    // with battened arrises, skids, a braced and iron-strapped side, the shipper's stencils and a packing note
    'lamp-post-rack'(B, w, d, h) {
      const wd = '#6e5338', wl = '#8d6c49';
      band(B, 'wood', wd, w, d, 0.07, 0.12, 0.045);                                  // the skids' rail
      band(B, 'wood', wd, w, d, h - 0.055, 0.1, 0.04);                               // the lid's rail (under the top's edge)
      for (const y of gaps(h).filter((q) => q > 0.4 && q < h - 0.4).filter((_, i, A) => i === Math.floor(A.length / 2))) band(B, 'wood', wd, w, d, y, 0.1, 0.035);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {   // battened arrises: two boards each
        if (OPEN[sz > 0 ? 0 : 1]) pbox(B, 'wood', wl, 0.12, h - 0.02, 0.03, sx * (w / 2 - 0.06), h / 2, sz * (d / 2 + 0.015));
        if (OPEN[sx > 0 ? 2 : 3]) pbox(B, 'wood', wl, 0.03, h - 0.02, 0.12, sx * (w / 2 + 0.015), h / 2, sz * (d / 2 - 0.06));
      }
      const F = facesOf(w, d), long = w >= d, sides = long ? [F[0], F[1]] : [F[2], F[3]], ends = long ? [F[2], F[3]] : [F[0], F[1]];
      for (const f of [...sides, ...ends]) on(B, f, 0, (len) => {   // a diagonal brace in each panel, its nails; two iron straps
        const mid = h / 2, x0 = -len / 2 + 0.14, x1 = len / 2 - 0.14;
        rod(B, 'wood', wl, [x0, 0.16, 0.035], [x1, mid - 0.08, 0.035], 0.028, { seg: 4 });
        rod(B, 'wood', wl, [x0, mid + 0.08, 0.035], [x1, h - 0.14, 0.035], 0.028, { seg: 4 });
        for (const x of [-len * 0.22, len * 0.22]) pbox(B, 'metal', K.ironDk, 0.035, h - 0.04, 0.01, x, h / 2, 0.007);
      });
      for (const f of sides) on(B, f, 0, (len) => {
        stencil(B, 'HIGHMARK FOUNDRY', h * 0.82, 0.085, '#2a2018');
        stencil(B, 'LAMP STANDARDS', h * 0.38, 0.1, '#2a2018');
        stencil(B, '12 OFF  CAST IRON', h * 0.38 - 0.15, 0.06, '#2a2018');
        for (const sx of [-1, 1]) {   // "this way up" arrows
          const x = sx * len * 0.36, y = h * 0.62;
          pbox(B, 'paint', '#2a2018', 0.03, 0.2, 0.01, x, y, 0.006);
          pbox(B, 'paint', '#2a2018', 0.03, 0.1, 0.01, x - 0.03, y + 0.07, 0.006, { rz: -0.7 }); pbox(B, 'paint', '#2a2018', 0.03, 0.1, 0.01, x + 0.03, y + 0.07, 0.006, { rz: 0.7 });
        }
      });
      on(B, ends[0], 0, () => { plate(B, K.cream, 0.36, 0.24, h * 0.62); stencil(B, 'PACKING', h * 0.62 + 0.05, 0.05, K.black); stencil(B, 'NOTE 117', h * 0.62 - 0.05, 0.05, K.black); });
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
        // (a block whose foot stands sunk in another — the lamp stillage in the moulding floor's dais — is dressed from where it
        // comes out: its four faces' points 5 cm out read "abutting" all the way up the sunk part, and it got no dressing at all)
        if (!b.oct && b.tag === 'lamp-post-rack') {   // (the only one: a sand bin read as sunk where the crest stair's cheek meets it)
          const c0 = Math.cos(ry), s0 = Math.sin(ry);
          const sunk = (yy) => [[0, 1], [0, -1], [1, 0], [-1, 0]].every(([nx, nz]) => { const lx = nx * (w / 2 + 0.05), lz = nz * (d / 2 + 0.05); return all.some((o) => o !== b && o.tag !== b.tag && inBlock(o, cx + lx * c0 + lz * s0, yy, cz - lx * s0 + lz * c0)); });
          let up = 0; while (up < h / 2 && sunk(y0 + up + 0.02)) up += 0.05;
          if (up > 0) { y0 += up; h -= up; }
        }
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
      // [b5-caldera] fix round A6.7: the hummock's slabs that hang over the Ladle Road (2.4), closed to the floor by a skirt of
      // the Ridge's rock (layout.js SKIRTS): its foot on the Road, its top on the slab's underside, 4 cm inside its sides
      for (const s of [1, -1]) for (const [x, z, ux, uz, wd, y, k] of SKIRTS) {
        const g = new THREE.BoxGeometry(1, 1, 1), P = g.attributes.position, L = 1.3;
        for (let i = 0; i < P.count; i++) {
          const a = P.getX(i) * (wd - 0.08), t = 0.03 + (P.getZ(i) + 0.5) * L, up = P.getY(i) > 0;
          P.setXYZ(i, s * (x + ux * t - uz * a), up ? y + k * t + 0.02 : 2.39, s * (z + uz * t + ux * a));
        }
        const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; }   // (the frame above is left-handed)
        g.computeVertexNormals(); B.add('paint', g, '#5a5d63', 0, 0, 0, {});
      }
    },
  };
}
