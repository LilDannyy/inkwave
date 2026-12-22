import { decks } from './decks.js';
import { registerTrim, fittings } from '../coastTrim.js';
import { LAYOUT } from './layout.js';
import { craneWorks, equipment, wheel } from './machinery.js';
import { prop as p } from '../coastKit.js';
import { identity } from '../coastSigns.js';

const navy = '#29374b',
  red = '#c7442b',
  yellow = '#ffbd28',
  cream = '#f8ebcf';
export const drawMurals = identity({
  title: 'BREAKWATER RIG',
  tenant: 'RIG 08',
  ink: navy,
  paper: cream,
  accent: yellow,
  mark: 'lift',
  field: [24, 24],
});

export function register(D, H) {
  registerTrim(D, LAYOUT.id, H);
  decks(D);
  equipment(D);
  // Floating tubular derricks behind the crew decks, each with its own ring
  // maintenance galleries, light crown, ladder and risers.
  D.saltStack = {
    variants: 1,
    mount: 'ground',
    build(B, { height: h }) {
      B.aoBase = null;
      const pipe = (c, r, length, x, y, z) => B.cyl('paint', c, r, length, x, y, z, { seg: 20 });
      pipe(navy, 2.35, h, 0, h / 2, 0);
      for (const x of [-1, 1]) pipe(red, 0.32, h, x * 1.25, h / 2, 2.15);
      for (const y of [4, h * 0.52, h - 2]) {
        pipe(red, 2.39, 0.85, 0, y - 0.65, 0);
        pipe('#868990', 3.6, 0.32, 0, y, 0);
        for (const dy of [0.6, 1.2]) B.tor('metal', yellow, 3.5, 0.055, 0, y + dy, 0, { rx: Math.PI / 2, ts: 24 });
        for (let j = 0; j < 12; j++) pipe(cream, 0.055, 1.2, 3.5 * Math.sin((j * Math.PI) / 6), y + 0.6, 3.5 * Math.cos((j * Math.PI) / 6));
      }
      for (const x of [-0.35, 0.35]) pipe(yellow, 0.05, h, x, h / 2, 2.5);
      for (let i = 0; i < h; i += 0.55) B.box('metal', cream, 0.78, 0.05, 0.07, 0, i, 2.5, { r: 0 });
      pipe(cream, 2.4, 0.65, 0, h, 0);
      B.blink(red, 0, h + 0.5, 0, { size: 0.24 });
    },
  };
  D.saltHoist = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.aoBase = null;
      const bar = (c, w, h, d, x, y, z, rz = 0) => B.box('paint', c, w, h, d, x, y, z, { rz, r: 0.02 });
      craneWorks(B);
      // The viewer approaches the round tower from the loading lifts.
      for (let j = 0; j < 2; j++) {
        B.push(-1.87, 0, 0, -Math.PI / 2);
        const x = j === 0 ? -0.36 : 0.36;
        B.cyl('metal', cream, 0.049, 6.23, x, 3.1, 0.08, { seg: 8 });
        if (!j) for (let i = 0; i < 15; i++) B.box('metal', yellow, 0.79, 0.063, 0.063, 0, 0.28 + i * 0.4, 0.11, { r: 0 });
        B.pop();
      }
      // Truss crane, pivot, glazed cab, counterweight and a four-point suspended load.
      B.cyl('metal', navy, 1.8, 7, 0, 3.5, 0);
      B.col(-1.4, 0, -1.4, 1.4, 7, 1.4, { roof: true });
      for (let k = 0; k < 4; k++) B.cyl('paint', k % 2 ? navy : yellow, 1.84, 0.36, 0, 1 + 0.36 * k, 0);
      bar(red, 8, 2.5, 4, 1.4, 7.5, 0);
      bar(cream, 3, 2.5, 3.6, -1, 9.8, 0);
      bar('#274758', 3.08, 1.5, 3.69, -1, 10, 0);
      for (const z of [-1, 1]) {
        for (const y of [12, 13.6]) bar(yellow, 42, 0.32, 0.3, -14, y, z);
        for (let i = 0; i < 21; i++) bar(yellow, 2.52, 0.17, 0.17, -34 + i * 2, 12.8, z, (i % 2 ? 1 : -1) * 0.68);
        bar(red, 0.42, 7, 0.42, 2, 15, z, -0.28);
        B.tube(
          'metal',
          navy,
          [
            [-34, 13.7, z],
            [3, 18.5, z],
            [6.5, 13.6, z],
          ],
          0.08
        );
      }
      B.blink(red, 3, 18.7, 0, { size: 0.21 });
      B.flag(3, 18.6, 0, { color: yellow, s: 2 });
    },
  };
  D.saltRim = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      for (const y of [-0.16, -0.7]) B.box('paint', navy, w, 0.21, 0.09, 0, y, 0);
      for (let i = 0; i < w; i += 0.5) B.box('paint', yellow, 0.26, 0.34, 0.05, i + 0.22 - w / 2, -0.43, 0.05, { rz: -0.42, r: 0 });
      for (let i = 1; i < w; i += 3) {
        B.box('metal', navy, 0.24, 0.8, 0.15, i - w / 2, -0.43, 0.08);
        B.box('glow', cream, 0.12, 0.12, 0.07, i - w / 2, -0.24, 0.18);
      }
    },
  };
  D.saltTruss = {
    variants: 1,
    mount: 'ground',
    build(B, { length }) {
      B.aoBase = null;
      for (const x of [-length / 2, length / 2]) {
        B.cyl('paint', navy, 0.5, 9, x, -4.5, 0);
        B.cyl('paint', yellow, 0.55, 0.42, x, -1.45, 0);
      }
      for (const y of [-0.2, -2.9]) B.box('paint', red, length, 0.32, 0.36, 0, y, 0);
      for (const s of [-1, 1])
        B.box('paint', red, Math.hypot(length / 2, 2.7), 0.28, 0.28, (s * length) / 4, -1.55, 0, { rz: s * Math.atan2(2.7, length / 2) });
    },
  };
  D.rigBoardBack = {
    variants: 1,
    mount: 'wall',
    build(B, { w, h }) {
      B.aoBase = null;
      B.push(0, 1.9 + h / 2, 0, Math.PI);
      B.decal('stencil', w * 0.41, h * 0.48, 0, 0, 0.079, { tint: cream });
      for (const s of [-1, 1]) {
        B.box('metal', navy, w, 0.16, 0.13, 0, s * (h / 2 - 0.16), 0.12);
        B.box('paint', yellow, w, 0.057, 0.061, 0, s * (h / 2 - 0.158), 0.189);
        B.box('metal', navy, 0.115, h, 0.16, s * w * 0.45, 0, 0.103);
        B.decal('dia2', 0.47, 0.47, s * w * 0.38, 0.15, 0.092);
        for (const i of [-1, 1]) B.box('metal', '#8a94a1', 0.28, 0.19, 0.097, s * w * 0.3, i * (h / 2 - 0.34), 0.18);
      }
      B.pop();
    },
  };
  D.saltManifold = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.aoBase = null;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          if (!i) {
            wheel(B, side * 2.92, 1.61);
            B.decal('gauge', 0.32, 1.24, side * 2.37, 1.57, 0.021);
          }
          const x = side * (2.92 + i * 0.66);
          B.cyl('metal', i ? navy : yellow, 0.2, 3.78, x, 1.9, 0);
          for (const y of [0.28, 1.12, 2.8, 3.6]) B.cyl('metal', cream, 0.25, 0.11, x, y, 0);
        }
        B.box('paint', navy, 1.5, 0.44, 0.3, side * 3.23, 2.26, 0.09);
        for (let i = 0; i < 4; i++) B.box('glow', yellow, 0.18, 0.37, 0.05, side * (2.72 + i * 0.34), 2.26, 0.26, { rz: -0.35 });
      }
      B.box('metal', navy, 5, 0.26, 0.48, 0, 3.6, 0.01);
      B.box('glow', cream, 4.7, 0.07, 0.22, 0, 3.44, 0.1);
    },
  };
  D.saltStation = {
    variants: 1,
    mount: 'ground',
    build(B, { width }) {
      B.aoBase = null;
      const end = width / 2 - 0.28;
      for (const z of [-3.19, 3.19]) {
        for (const x of [-end, end]) {
          B.box('metal', navy, 0.28, 9.2, 0.28, x, -0.5, z);
          for (let i = 0; i < 6; i++) B.box('paint', i % 2 ? yellow : red, 0.3, 0.2, 0.3, x, 3 + i * 0.2, z);
          B.box('glow', cream, 0.34, 0.18, 0.34, x, 4.23, z);
        }
        B.box('metal', red, width - 0.4, 0.35, 0.3, 0, -0.75, z);
      }
    },
  };
  D.saltLift = {
    variants: 1,
    mount: 'ground',
    build(B, { width: w, depth: d, grate }) {
      B.aoBase = null;
      if (!grate) {
        // Telescoping piston rods slide into the collars below the waterline.
        for (const x of [1 - w / 2, w / 2 - 1])
          for (const z of [-2, 2]) {
            B.cyl('metal', '#d8d9d8', 0.27, 9, x, -4.6, z);
            B.cyl('paint', navy, 0.5, 0.31, x, -0.32, z);
            B.cyl('paint', yellow, 0.46, 0.13, x, -0.54, z);
          }
      }
      if (grate) {
        for (let i = -2.7; i <= 2.71; i += 0.3) {
          B.box('metal', cream, w, 0.08, 0.075, 0, 0.135, i);
          B.box('metal', navy, 0.08, 0.16, d, i, 0.04, 0);
        }
      } else {
        B.box('paint', red, w, 0.34, d, 0, 0, 0);
        const panels = Math.round(w / 1.2);
        for (let i = 0; i < panels; i++) B.box('metal', '#b4afa0', w / panels - 0.03, 0.02, d - 0.5, w * ((i + 0.5) / panels - 0.5), 0.17, 0);
      }
      for (const s of [-1, 1]) {
        B.box('paint', yellow, w, 0.36, 0.22, 0, 0, s * (d / 2 - 0.11));
        B.box('paint', yellow, 0.22, 0.36, d, s * (w / 2 - 0.11), 0, 0);
        for (let i = 0.5 - w / 2; i < w / 2; i += 0.5)
          B.box('paint', navy, 0.26, 0.38, 0.25, i, 0, s * (d / 2 - 0.11), { rz: -0.38 });
        for (let i = 0.5 - d / 2; i < d / 2; i += 0.5)
          B.box('paint', navy, 0.25, 0.38, 0.26, s * (w / 2 - 0.11), 0, i, { rx: 0.38 });
        for (const k of [-1, 1]) B.box('glow', cream, 0.32, 0.42, 0.32, s * (w / 2 - 0.19), 0, k * (d / 2 - 0.19));
      }
    },
  };
}
const Q = Math.PI / 2;
export const PLACEMENTS = [
  p('rigWeb', 18, 5.55, 0, -Q, { w: 7.44, mirror: false }),
  p('rigService', 56, 0, 0, Q, { mirror: false, w: 28, h: 6.4 }),
  p('rigService', -51, 0, 0, -Q, { mirror: false, w: 8, h: 3.75 }),
  p('saltManifold', -47, 0, 0, Q, { mirror: false }),
  p('saltHoist', 40, 8.8, 0, 0, { mirror: false }),
  p('saltRim', 18, 6.4, 0, -Q, { w: 40, mirror: false }),
  p('saltRim', 12, 3.2, 0, Q, { w: 28, mirror: false }),
  p('saltRim', -54, 0, 0, -Q, { w: 30, mirror: false }),
  p('vent', -49, 3.8, 0, 0, { mirror: false, scale: 2, variant: 1 }),
];
for (const { from: [x, y, z], width, grate } of LAYOUT.rigLifts.decks) {
  if (grate) continue;
  PLACEMENTS.push(p('saltStation', x, y, z, 0, { width, mirror: false }), p('rigLiftBay', x + width / 2, y, z, -Q, { mirror: false }));
}
for (const s of [-1, 1]) {
  const one = (type, x, y, z, opts = {}, angle = 0) => PLACEMENTS.push(p(type, x, y, z * s, angle, { mirror: false, ...opts }));
  for (const [x, z, height] of [
    [-63, 25, 30],
    [-71, 32, 36],
    [39, 31, 25],
    [46, 38, 32],
    [9, 57, 21],
    [64, 15, 26],
  ])
    one('saltStack', x, -4, z, { height });
  for (const [x, y, z, length] of [
    [-22, -0.85, 31, 19],
    [-25, 2.65, 44, 19],
    [-22, 2.35, 21, 19],
    [-18, 2.35, 2.65, 11],
    [-20, -0.85, 9, 5],
    [-20, -0.85, 16, 5],
    [-46, 2.65, 36, 7],
    [1, -0.85, 37, 14],
    [32, 5.55, 18.4, 24],
  ])
    one('saltTruss', x, y, z, { length });
  // Keep the yellow gantry rim clear of the dispatch bridge and the wider carrier ramp.
  one('saltRim', -21, 6.4, 39, { w: 12, notIn: 'bazookarp' }, s > 0 ? Math.PI : 0);
  one('saltRim', -16.5, 6.4, 39, { w: 3, onlyIn: 'bazookarp' }, s > 0 ? Math.PI : 0);
  for (const [x, y, z, w] of [
    [-34.5, 6.4, 39, 3],
    [-28, 3.2, 18, 10],
    [-14.5, 3.2, 18, 5],
    [32.5, 6.4, 20, 29],
    [-14.5, 3.2, 3, 5],
  ])
    one('saltRim', x, y, z, { w }, s * (z < 10 || z === 20 ? 1 : -1) > 0 ? 0 : Math.PI);
  one('sign', -30, 6.4, 45.5, { width: 7, height: 3, variant: 2 }, s > 0 ? Math.PI : 0);
  one('sign', -52, 0, 11, { width: 6, height: 2.8 }, Q);
  one('sign', 7.5, 6.8, 28, { width: 5, height: 2.6, variant: 3 }, -Q);
  one('sign', 32, 6.4, 19, { width: 7, height: 3, variant: 2 }, s > 0 ? Math.PI : 0);
  if (s > 0) one('rigAnnex', 69, -4, 0, {}, -Q);
  one('rigAnnex', 30, -5, 51, {}, s < 0 ? -0.3 : Math.PI + 0.3);
  one('rigShed', 7.5, 3.2, 28);
  one('rigService', -45.5, 0, 26, { w: 11, h: 3.2, notIn: 'bazookarp' }, s < 0 ? 0 : Math.PI);
  one('rigService', -14.5, 0, 3, { w: 5, h: 2.35 }, s > 0 ? 0 : Math.PI);
  one('rigService', -25.5, 2.65, 39, { w: 21, h: 2.9, notIn: 'bazookarp' }, s < 0 ? 0 : Math.PI);
  one('rigService', 32.5, 0, 20, { w: 29, h: 5.55 }, s > 0 ? 0 : Math.PI);
  one('rigHatch', -49, 0, 4, {}, s > 0 ? 0 : Math.PI);
  one('rigHatch', 10, 3.2, 28, {}, Q);
  one('rigHatch', -39.5, 6.4, 58, { notIn: 'bazookarp' }, s < 0 ? 0 : Math.PI);
  one('cable', 5, 3.2, s > 0 ? 25 : 31, { length: 6, height: 2.94, variant: 1 }, -Q);
  one('rigWeb', 18, 5.55, 17.9, { w: 3.9 }, -Q);
  one('rigWeb', -15, 5.48, 42.5, { w: 7 }, Q);
  one('rigWeb', -46, 5.48, 32, { w: 8 }, s > 0 ? Math.PI : 0);
  one('rigWeb', -33, 5.48, 35.5, { w: 7, notIn: 'bazookarp' }, -Q);
  one('rigWeb', -25.5, 5.48, 46, { w: 20.8 }, s > 0 ? 0 : Math.PI);
  one('rigWeb', -42, 5.48, 35, { w: 6 }, Q);

  for (const [x, y, z, w, dir] of [
    [-46, 6.4, 32, 8, -1],
    [-25.5, 6.4, 46, 21, 1],
    [-10.5, 3.2, 46, 9, 1],
    [2, 3.2, 44, 16, 1],
    [51.5, 6.4, 14, 9, 1],
  ])
    one('rigApron', x, y, z, { w }, s * dir > 0 ? 0 : Math.PI);
  for (const [x, y, z, w, dir] of [
    [-51, 6.4, 42.5, 9, -1],
    [-50, 6.4, 35, 6, -1],
    [-42, 6.4, 35, 6, 1],
    [-51, 0, 20.5, 11, -1],
    [12, 3.2, 27, 16, 1],
    [10, 3.2, 39.5, 9, 1],
    [-23, 3.2, 11.5, 13, -1],
    [-17, 3.2, 11.5, 13, 1],
  ])
    one('rigApron', x, y, z, { w }, dir * Q);
  one('rigOps', -46, 6.4, 58, { w: 16, notIn: 'bazookarp' }, s > 0 ? Math.PI : 0);
  one('rigOps', -48, 6.4, 58, { w: 12, onlyIn: 'bazookarp' }, s > 0 ? Math.PI : 0);

  one('lightpole', -52, 6.4, 49);
  one('lightpole', 11, 3.2, 33);
  one('lightpole', 54, 6.4, 13);
  one('pallet', -50, 6.4, 42);
  one('crates', -23, 6.4, 40);
  one('barrel', -18, 6.4, 45);
  one('barrel', -50, 3.2, 29);
  one('inflatable', -35, 0, 12);
  one('inflatable', -18, 3.2, 10);
  one('inflatable', -2, 3.2, 33);
  one('barrier', -17, 3.2, 25.6, { length: 3 });
  one('pipes', 5, 3.2, s > 0 ? 28.6 : 30.8, { length: 2.2, height: 2.25 }, -Q);
  one('vent', 8, 6.8, 28, { variant: 1, scale: 2 });
  one('hosereel', 9, 3.2, 24);
  one('gascage', -9, 3.2, 12);
  one('barrier', 4, 3.2, 4, { length: 2 }, Q);
  one('lifering', 12, 3.2, 2, {}, Q);
  one('cone', 11, 3.2, 11);
  one('crates', 46, 6.4, 12);
  one('barrel', 52, 6.4, 7);
  one('inflatable', 31, 6.4, 5);
  one('palletjack', 40, 6.4, 6);
  one('barrier', 22, 6.4, 4.5, { length: 3 }, Q);
  one('pipes', 17.77, 3.2, 2, { height: 2.8, length: 1.85, color: 'mustard' }, -s * Q);
  one('poster', 37.98, 7.6, 1, { count: 2, variant: 6 }, -Q);
  one('stickers', 37.98, 7.4, 1.5, { count: 6 }, -Q);
}

PLACEMENTS.push(
  ...fittings(LAYOUT, {
    lock: [
      'dispatch-locker',
      'pump-guard',
      'launch-locker',
      'tool-case',
      'fork-bin',
      'sorter',
      'pit-locker',
      'valve-box',
      'supply-bin',
      'tool-crib',
      'hose-box',
      'locker',
      'dock-bollard',
    ],
    plant: [
      'pipe-cabinet',
      'pipe-shield',
      'pump-relay',
      'manifold',
      'pump-casing',
      'drill-guard',
      'valve-screen',
      'supply-stack',
      'pit-baffle',
      'pit-step',
      'pump-screen',
      'lift-screen',
      'ferry-stop',
      'fork-screen',
      'hoist-base',
    ],
    freight: ['freight'],
    slope: ['cargo-slope', 'ferry-loading', 'loading-ramp', 'bay-ramp', 'pipe-slope', 'crosswalk-slope'],
  })
);

// Players approach the gantry boards from both sides.
for (const it of PLACEMENTS.filter((item) => item.type === 'sign'))
  PLACEMENTS.push(p('rigBoardBack', ...it.pos, it.rotY, { w: it.width, h: it.height, mirror: false }));
