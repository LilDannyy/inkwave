import { estate, platform } from './estate.js';
import { court } from './court.js';
import { lanes } from './laneway.js';
import { registerTrim, fittings } from '../coastTrim.js';
import { LAYOUT } from './layout.js';
import { prop as p } from '../coastKit.js';
import { identity } from '../coastSigns.js';
import { buildStreet, skyline } from '../streetscape.js';

const slate = '#2d2942',
  peach = '#ff7759',
  gold = '#ffcf38',
  ivory = '#f7e9cd',
  blue = '#3993a2';
export const drawMurals = identity({
  title: 'SWITCHBACK ALLEY',
  tenant: 'EAST YARD',
  ink: slate,
  paper: ivory,
  accent: peach,
  mark: 'yard',
  field: [43, 27],
});

export function register(D, H) {
  registerTrim(D, LAYOUT.id, H);
  lanes(D);
  court(D);
  platform(D);
  D.eelBlock = {
    variants: 1,
    mount: 'ground',
    build(B, o) {
      buildStreet(B, o);
      if (o.alley && o.width < 13) estate(B, o);
    },
  };
  D.eelFlyover = {
    variants: 1,
    mount: 'ground',
    build(B, { w, d }) {
      B.aoBase = null;
      for (const s of [-1, 1]) {
        B.box('paint', slate, 0.12, 0.16, d - 0.8, s * (w / 2 + 0.037), -0.225, 0);
        B.box('paint', gold, 0.15, 0.08, d - 0.8, s * (w / 2 - 0.04), -0.075, 0);
        for (let j = 1; j < d; j += 2) B.box('glow', ivory, 0.03, 0.08, 0.82, s * (w / 2 + 0.02), -0.33, j - d / 2);
        B.box('metal', slate, 0.32, 0.21, d - 1.9, s * w * 0.3, -0.82, 0);
      }
      for (let z = 1; z < d; z += 2) B.box('metal', '#777b8c', w - 0.8, 0.2, 0.15, 0, -0.82, z - d / 2);
    },
  };
  D.eelPole = {
    variants: 1,
    mount: 'ground',
    build(B, { h }) {
      B.cyl('paint', '#71717b', 0.19, h, 0, h / 2, 0);
      B.col(-0.2, 0, -0.2, 0.2, h, 0.2, { roof: true });
      for (const y of [1, 1.42, h - 1, h - 0.2]) B.cyl('paint', gold, 0.21, 0.17, 0, y, 0);
      for (const y of [h - 1, h - 0.2]) {
        B.box('metal', slate, 0.15, 0.18, 3.2, 0, y, 0);
        for (const z of [-1.35, -0.6, 0.6, 1.35]) B.cyl('paint', ivory, 0.11, 0.42, 0, y + 0.28, z);
      }
      for (const z of [-1.35, -0.6, 0.6, 1.35])
        for (const y of [h - 1, h - 0.2]) {
          for (let i = 0; i < 3; i++) B.cyl('metal', slate, 0.13, 0.039, 0, y + 0.13 + i * 0.091, z, { seg: 8 });
        }
      B.tube(
        'metal',
        slate,
        [
          [0, h - 1.9, 0],
          [0.34, h - 1.42, 0],
          [1.31, h - 1.42, 0],
          [1.71, h - 2, 0],
        ],
        0.056,
        { radial: 6 }
      );
      for (let i = 0; i < 3; i++) {
        B.tube(
          'rubber',
          slate,
          [
            [0, h - 1.04, 0.61],
            [0.36, h - 1.42, 0.61],
            [0.36, 4.2, 0.61],
            [0.21, 3.38, 0.53],
          ],
          0.026,
          { z: i * 0.083, radial: 5 }
        );
      }
      B.box('metal', slate, 0.48, 0.112, 0.48, 0, 0.062, 0);
      B.box('metal', slate, 1.7, 0.13, 0.12, 0.85, h - 2, 0);
      B.box('paint', peach, 1.3, 0.3, 0.52, 1.7, h - 2, 0);
      B.box('glow', ivory, 1.16, 0.09, 0.44, 1.7, h - 2.17, 0, { glow: 2.2 });
      B.cyl('paint', slate, 0.4, 1.1, 0, 4, 0.5);
      for (const y of [3.5, 4.5]) B.cyl('paint', blue, 0.41, 0.1, 0, y, 0.5);
    },
  };
  D.eelSponge = {
    variants: 1,
    mount: 'ground',
    build(B, { part, col, size, tint }) {
      if (part === 'planter') {
        B.box('metal', slate, ...col, 0, col[1] / 2, 0);
        B.box('paint', gold, col[0] + 0.03, 0.08, col[2] + 0.03, 0, 0.15, 0);
        return;
      }
      const [w, h, d] = size || [1.15, 0.84, 1.15],
        color = tint || '#f6ce61';
      B.box('gloss', color, w, h, d, 0, h / 2, 0, { r: 0.1, round: true });
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++) {
            const x = (i - 1.5) * w * 0.22,
              y = h * (0.18 + 0.31 * j),
              r = w * (0.019 + 0.024 * B.r());
            B.sph('paint', '#674827', r, x, y, (s * d) / 2, { sz: 0.12 });
            B.sph('paint', '#674827', r, (s * w) / 2, y, x, { sx: 0.12 });
          }
    },
  };
  D.eelRoof = {
    variants: 1,
    mount: 'ground',
    build(B, { w, d }) {
      B.aoBase = null;
      B.box('paint', '#684534', w + 0.2, 0.13, d + 0.2, 0, -0.14, 0);
      for (let i = 0; i < w * 5; i++) B.box('metal', i % 2 ? '#ad7962' : '#905746', 0.19, 0.062, d + 0.2, i / 5 - w / 2 + 0.1, -0.05, 0);
      const lights = w > 6 ? 2 : 1;
      for (let i = -lights; i <= lights; i++) {
        B.box('gloss', '#75929b', 0.8, 1, 0.08, i * 0.91, -1.15, -d / 2);
        B.box('wood', slate, 0.04, 1.08, 0.08, i * 0.91, -1.15, -d / 2 - 0.035);
      }
    },
  };
  D.eelBoard = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.box('paint', ivory, 3.15, 1.18, 0.09, 0, 0, 0);
      B.box('paint', '#215853', 3.06, 1.09, 0.1, 0, 0, 0);
      for (const s of [-1, 1]) B.box('paint', ivory, 0.52, 0.08, 0.12, -0.96 + s * 0.17, 0.19, 0, { rz: -s * 0.74 });
      B.box('paint', ivory, 0.08, 0.64, 0.12, -0.96, 0, 0);
      for (let i = 0; i < 7; i++) B.box('paint', ivory, 0.14, i % 2 ? 0.31 : 0.45, 0.12, -0.44 + i * 0.27, 0.07, 0, { rz: i % 3 ? 0.25 : -0.22 });
      B.box('paint', ivory, 1.77, 0.065, 0.12, 0.37, -0.32, 0);
    },
  };
  D.eelScreen = {
    variants: 1,
    mount: 'ground',
    build(B, { w }) {
      B.aoBase = null;
      for (let i = 0; i < w; i += 2) {
        B.box('paint', i % 6 ? '#478b88' : '#d2cbb6', 1.99, 8, 0.18, i - w / 2 + 1, 3, 0);
        B.box('metal', slate, 0.11, 8.4, 0.24, i - w / 2, 3.2, 0.06);
      }
      B.box('metal', slate, w, 0.12, 0.32, 0, 7, 0.04);
      B.tube(
        'paint',
        '#b14b42',
        [
          [-w / 2, 6.4, 0.2],
          [0, 5.5, 0.2],
          [w / 2, 6.4, 0.2],
        ],
        0.057
      );
    },
  };
  D.eelHoarding = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      B.top.scale({ x: 1, y: 1, z: 0.15 });  // Shallow relief against the wall collider.
      // Joint strips, looped safety cable and a pair of interlocking tags.
      for (let i = -9; i <= 9; i += 1.5) B.box('metal', slate, 0.07, 5.36, 0.09, i, 2.65, 0.05);
      for (let i = -9; i < 9; i += 6)
        B.tube(
          'paint',
          '#eb4946',
          [
            [i, 5.35, 0.19],
            [i + 3, 4.88, 0.24],
            [i + 6, 5.35, 0.19],
          ],
          0.055
        );
      for (const r of [0.3, 0.22]) {
        B.tube(
          'paint',
          r > 0.25 ? slate : '#ed6373',
          [
            [-8, 1.5, 0.11],
            [-6, 3.6, 0.12],
            [-5, 1.4, 0.12],
            [-7, 2.7, 0.12],
            [-3, 3.5, 0.12],
            [-4, 1.7, 0.12],
            [-1.5, 3.6, 0.12],
          ],
          r,
          { z: r > 0.25 ? 0 : 0.12 }
        );
        B.tube(
          'paint',
          r > 0.25 ? slate : '#45d1bc',
          [
            [1, 3.7, 0.12],
            [3, 2.9, 0.12],
            [1, 2.4, 0.12],
            [4, 1.7, 0.12],
            [6, 3.8, 0.12],
            [5, 1.35, 0.12],
            [8, 3.4, 0.12],
          ],
          r,
          { z: r > 0.25 ? 0 : 0.12 }
        );
      }
    },
  };
  D.eelMesa = {
    variants: 1,
    mount: 'ground',
    build(B, { height: h }) {
      B.aoBase = null;
      B.box('paint', '#cb9868', 54, 5, 27, 0, 1, 0, { ry: 0.07 });
      for (const [k, r, c] of [
        [0.48, 14, '#bb7557'],
        [0.78, 11, '#cb8a61'],
        [0.94, 9, '#e49e6c'],
        [1, 8.7, '#fbc37c'],
      ])
        B.cyl('paint', c, r, h * k, 0, (h * k) / 2, 0, { seg: 8, r2: r + 3 });
    },
  };
}
const Q = Math.PI / 2;
export const PLACEMENTS = [
  ...skyline('eelBlock', 92, true),
  p('coralLine', -34, 1, 0, Q, { mirror: false, bucketTag: 'overhead' }),
  p('eelFlyover', 0, 4.15, 0, Math.atan(0.5), { mirror: false, w: 5.6, d: 16.1, notIn: 'boss' }),
  p('eelFlyover', -3.5, 4.03, -9.5, 0, { w: 6, d: 9, notIn: 'boss' }),
  p('eelFlyover', -4, 4.03, -16.5, 0, { w: 8, d: 5, notIn: 'boss' }),

  p('eelSash', 13, 0, -40.51, -Q, { w: 4.83 }),
  p('eelSash', 13, 0, -34.32, -Q, { w: 2.42 }),
  p('eelSash', 14, 2.35, -38.5, -Q, { w: 1.08 }),
  p('eelSash', 19, 2.35, -38.5, Q, { w: 1.08 }),
  p('eelSash', 20, 0, -37.6, Q, { w: 9.1 }),
  p('eelSash', 21, 2.35, -21, Q, { w: 2.03 }),
  p('eelSash', 18.5, 2.35, -23, Math.PI, { w: 2.22 }),
  p('cable', -27, 0, 8.7, Q, { length: 17.4, height: 4.38, variant: 1 }),
  p('cable', -10.45, 0, -0.43, Math.PI, { length: 11.1, height: 2.18, variant: 1 }),
  p('eelCanopy', 0, 2.4, -81.5),
  p('eelSignal', -27, 0, 0, Q, { w: 18 }),
  p('eelSignal', -16, 0, -0.301, Math.PI, { w: 11.9 }),
  p('eelSignal', 4, 0, -23, -Q, { w: 7.95 }),

  p('eelBay', 11, 0, -20.5, -Q, { w: 11 }),
  p('eelBay', 16, 0, -15, 0, { w: 9.95 }),
  p('eelBay', -10.5, 0, -54, Math.PI, { w: 10.9 }),
  p('eelBay', -16, 0, -35, -Q, { w: 7.95 }),
  p('eelBay', -8, 0, -76.5, -Q, { w: 10.9 }),
  p('eelBay', 8, 0, -76.5, Q, { w: 10.9 }),
  p('eelCurb', -16, 0, 0),
  p('eelTransit', -3.5, 4.03, -5, 0, { w: 5.97, notIn: 'boss' }),
  p('eelTransit', -0.5, 4.03, -9.5, Q, { w: 8.9, notIn: 'boss' }),
  p('eelTransit', 0, 4.03, -16.25, Q, { w: 4.45, notIn: 'boss' }),
  p('eelSupply', 0, 0, 0, 0, { mirror: false, notIn: 'boss', bucketTag: 'overhead' }),
  p('eelShopfront', 16.5, 0, -33, 0, { w: 6.65, style: 'noodles' }),
  p('eelShopfront', 16.5, 2.35, -36, 0, { w: 3.2, style: 'loft' }),
  p('eelShopfront', -13, 0, -31, 0, { w: 5.8, style: 'studio' }),
  p('eelShopfront', 18.5, 2.35, -19, 0, { w: 4.84, style: 'noodles' }),
  p('eelLanterns', 18.5, 5.6, -19.29, 0, { w: 4.68 }),
  p('eelLanterns', -27.12, 5.31, 0, Q, { w: 8 }),
  p('cable', -15.8, 0, -31, 0, { variant: 1, length: 5.62, height: 2.2 }),
  p('cable', 20, 0, -33, Q, { variant: 1, length: 9.8, height: 2.15 }),
  p('eelPole', -5.55, 4.03, -7.5, 0, { h: 7, notIn: 'boss' }),
  p('eelBoard', -2.25, 3.08, -0.9, -1.1, { notIn: 'boss' }),
  p('eelBoard', -0.48, 3.08, 2.4, -1.1, { notIn: 'boss' }),
  p('barrier', -2.25, 0, -0.1, 0.18, { length: 1.8, color: '#d94139' }),
  p('barrier', -4, 0, 0.06, 0, { length: 1.8, color: ivory }),
  p('eelHoarding', -27, 0, 0, Q),
  p('fence', -27.5, 5.3, 9, Q, { length: 18, height: 2.1 }),
  p('poster', -26.97, 1.6, 4, Q, { count: 6, variant: 12 }),
  p('vending', -23.5, 0, -5, Q, { variant: 1, color: '#21499d' }),
  p('vending', -23.5, 0, -6.1, Q, { color: '#21499d' }),
  p('stickers', -19, 1, 0.32, 0, { count: 12 }),
  p('lightpole', -24, 0, 7, Q),
  p('skaterail', -19, 0, 3, 0, { length: 4 }),
  p('banner', -21, 0, -12),
  p('lightpole', -27.5, 0, -31, Q),
  p('bike', -27.5, 0, -23, Q),
  p('banner', -27.6, 0, -14, Q),
  p('stickers', -26.58, 0.74, -19.5, Q),
  p('stickers', -23.42, 0.74, -28.5, -Q),
  p('bike', -20, 0, -21, Q),
  p('poster', -13, 1.55, -0.39, Math.PI, { variant: 5, count: 5 }),
  p('fence', -21.75, 0, -16, Q, { length: 10, height: 3.4 }),
  p('vending', -19, 0, -23, Q, { color: '#b62d32' }),
  p('inflatable', -11, 0, 11),
  p('vent', 20, 5.6, -22, 0, { variant: 1 }),
  p('poster', 15.98, 4, -21, -Q, { variant: 12 }),
  p('bench', 14, 2.35, -17),
  p('banner', 12, 2.35, -24),
  p('cabinet', 10.4, 0, -22, -Q),
  p('eelRoof', 16.5, 2.35, -38, 0, { w: 7, d: 10 }),
  p('eelRoof', 16.5, 4.45, -38.5, 0, { w: 5, d: 5 }),
  p('poster', 12.98, 1.1, -37, -Q, { count: 5, variant: 5 }),
  p('barrier', 19, 0, -31, 0, { length: 3 }),
  p('lightpole', 24, 0, -28, -Q),
  p('crates', 9, 0, -34),
  p('vent', -12, 2.35, -33, 0, { variant: 1, scale: 1.4 }),
  p('sign', -15, 2.35, -37, Q, { width: 4.2, variant: 3 }),
  p('hydrant', -15, 0, -48),
  p('inflatable', 6.6, 0, -44),
  p('bike', 8, 0, -51),
  p('vending', -11, 0, -55, Math.PI, { color: '#c9322c' }),
  p('planter', -10, 0, -60, Q, { length: 4, height: 1, variant: 2 }),
  p('lightpole', -8.6, 0, -67, 0, { variant: 1 }),
  p('sign', 11, 0, -60, -Q, { width: 4, height: 2, variant: 2 }),
  p('crates', 10, 0, -57),
  p('fence', -13.8, 0, -54, Q, { length: 8, height: 3.3 }),
  p('barrier', -4, 0, -59, -0.32, { length: 3.6, variant: 1 }),
  p('bench', 8, 0, -56, Q),
  p('banner', -7, 0, -63),
  p('planter', 7.4, 2.4, -74, Q, { length: 3 }),
];
for (let i = 0; i < 13; i++) {
  const z = -72 + i * 12;
  PLACEMENTS.push(
    p('eelBlock', 33, 0, z, -Q, {
      mirror: false,
      alley: true,
      width: 11.97,
      floors: 5 + ((i * 3) % 5),
      wall: ['#7b6961', '#555767', '#8a8482'][i % 3],
      trim: blue,
    })
  );
  if (z === -24 || z === -36) PLACEMENTS.push(p('eelStation', -28.91, 0, z, Q, { mirror: false, w: 12 }));
  if (z === 24 || z === 36) PLACEMENTS.push(p('eelStation', 29.91, 0, z, -Q, { mirror: false, w: 12 }));
  if (Math.abs(z) > 9) {
    PLACEMENTS.push(p('eelScreen', -29, 0, z, Q, { mirror: false, w: 12 }));
    PLACEMENTS.push(p('eelScreen', 30, -1, z, -Q, { mirror: false, w: 12 }));
    if (i % 3 === 0) PLACEMENTS.push(p('sign', -28.8, 3.1, z, Q, { mirror: false, wall: true, width: 6, height: 2.65, variant: i % 4 }));
  }
  if (i % 2 === 0) PLACEMENTS.push(p('eelMesa', -72 - (i % 3) * 12, -4, z, 0, { height: 14 + (i % 5) * 4, mirror: false }));
}

PLACEMENTS.push(
  ...fittings(LAYOUT, {
    lock: ['tool-bin', 'cycle-locker', 'bank-case', 'yard-stack', 'deck-case', 'landing-case', 'crate', 'roof-vent', 'store-bin'],
    plant: ['span-guard', 'bank-screen', 'crossing-screen', 'grate-screen', 'pier', 'pillar', 'exit-splitter', 'bench-wall', 'seating'],
    slope: ['exit', 'bank-stair', 'gallery-stair', 'west-approach', 'west-return', 'back-stair', 'rooftop'],
  })
);
