import { registerTrim, fittings } from '../coastTrim.js';
import { LAYOUT } from './layout.js';
import { arch, arcade } from './arcade.js';
import { plazaProps } from './plaza.js';
import { prop as p } from '../coastKit.js';
import { identity } from '../coastSigns.js';
import { buildStreet, skyline } from '../streetscape.js';
const brown = '#3b3337',
  jade = '#007477',
  citrus = '#f3a738',
  white = '#fff2d9';
export const drawMurals = identity({
  title: 'CORAL ARCADE',
  tenant: 'CORAL',
  ink: jade,
  paper: white,
  accent: citrus,
  mark: 'wave',
  field: [7.2, 20],
});

export function register(D, H) {
  registerTrim(D, LAYOUT.id, H);
  plazaProps(D);
  arcade(D);
  D.coralArcade = { variants: 1, mount: 'ground', build: buildStreet };
  D.coralLine = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.aoBase = null;
      const panel = (c, x, y, z, w, h, d, mat = 'paint', r = 0.04) => B.box(mat, c, w, h, d, x, y, z, { r });
      // Suspended monorail, continuous box beam and the service rail above it.
      panel('#777975', 0, 17, 0, 153, 1.9, 2.5);
      for (const s of [-1, 1]) {
        panel('#a9ca42', 0, 17.3, s * 1.27, 153, 0.24, 0.06);
        panel(brown, 0, 18.84, s * 1.18, 153, 0.085, 0.085);
        for (let i = -75; i <= 75; i += 3) panel(brown, i, 18.38, s * 1.18, 0.06, 0.97, 0.06);
        for (const x of [s * 37, s * 61]) {
          B.cyl('paint', '#a79e90', 1.45, 21, x, 6.5, 2.7);
          panel('#a79e90', x, 16.9, 1.8, 3, 1.9, 6.5);
          for (const y of [8, 14]) B.cyl('paint', jade, 1.48, 0.39, x, y, 2.7);
        }
      }
      for (const x of [-9, 3, 15]) {
        panel(white, x, 14, 0, 11.7, 3.15, 3.08, 'paint', 0.34);
        panel(brown, x, 14.35, 0, 11.78, 1.84, 3.14);
        for (const dx of [-4.3, 4.3]) panel('#393941', x + dx, 15.8, 0, 1.7, 0.8, 1);
        for (const s of [-1, 1]) {
          panel(jade, x, 13.11, s * 1.55, 11.31, 0.38, 0.07);
          panel('#bed848', x, 13.39, s * 1.56, 11.35, 0.09, 0.06);
          for (let j = -3; j <= 3; j++) {
            const door = Math.abs(j) === 2;
            if (door) panel('#d4c7ac', x + j * 1.55, 13.92, s * 1.61, 1.49, 2.74, 0.06);
            panel(door ? '#263849' : '#476179', x + j * 1.55, 14.44, s * 1.66, 1.37, 1.35, 0.08, 'gloss');
            if (door) panel(brown, x + j * 1.55, 13.92, s * 1.72, 0.06, 2.68, 0.05);
          }
          panel('#f9cd71', x + s * 5.85, 13.35, 0, 0.1, 0.14, 2.4, 'glow');
        }
      }
    },
  };
  D.coralVinyl = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      // Double-sided 45 above the record shop, seen end-on from the street.
      for (const x of [-0.64, 0.64]) {
        B.box('metal', brown, 0.13, 2.65, 0.14, x, 1.31, 0);
        B.box('metal', brown, 0.43, 0.13, 1.25, x, 0.07, 0);
      }
      B.cyl('paint', brown, 1.69, 0.29, 0, 2.41, 0, { rx: Q, seg: 40 });
      B.tor('glow', '#ffc872', 1.64, 0.08, 0, 2.41, 0, { ts: 40, glow: 1.64 });
      for (const s of [-1, 1]) {
        for (const r of [0.78, 0.96, 1.27, 1.42]) B.tor('gloss', '#596077', r, 0.024, 0, 2.41, 0.158 * s, { ts: 36, rs: 4 });
        B.cyl('paint', jade, 0.64, 0.07, 0, 2.41, 0.169 * s, { rx: Q, seg: 32 });
        B.cyl('glow', white, 0.13, 0.08, 0, 2.41, 0.2 * s, { rx: Q });
        B.box('metal', citrus, 0.084, 1.26, 0.1, s * 0.99, 3.16, s * 0.235, { rz: -s * 0.41 });
        B.box('paint', '#f58764', 0.25, 0.4, 0.11, s * 0.74, 2.58, s * 0.245, { rz: -s * 0.41 });
      }
    },
  };
  // Recessed shopfront on the plaza side of the record shop.
  D.coralRecords = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.aoBase = null;
      B.box('gloss', '#183746', 7.5, 2.9, 0.06, 0, 1.75, 0);
      for (const x of [-3.7, -0.86, 0.86, 3.7]) B.box('metal', brown, 0.12, 3.2, 0.12, x, 1.61, 0.06);
      for (const s of [-1, 1]) {
        B.box('metal', citrus, 0.055, 0.6, 0.08, 0.12 * s, 1.4, 0.08);
        for (const y of [0.65, 1.68]) {
          B.box('wood', '#cb935a', 2.75, 0.08, 0.19, s * 2.28, y, 0.06);
          for (let i = 0; i < 3; i++) {
            const x = s * (1.44 + i * 0.84);
            const sleeve = [jade, '#ff875a', citrus, '#98caab'][i + +(y > 1)];
            B.box('paint', sleeve, 0.74, 0.74, 0.03, x, y + 0.41, 0.06);
            B.cyl('gloss', '#23212b', 0.32, 0.04, x, y + 0.41, 0.09, { rx: Math.PI / 2 });
            B.cyl('paint', white, 0.095, 0.04, x, y + 0.41, 0.12, { rx: Math.PI / 2 });
          }
        }
      }
      // Listening booth doors, a flyer rail and price cards.
      for (const s of [-1, 1]) {
        B.box('gloss', '#426779', 0.68, 1.68, 0.036, s * 0.43, 1.74, 0.055);
        B.box('paint', brown, 0.07, 2.94, 0.081, s * 0.046, 1.58, 0.055);
        B.decal('pst' + (s > 0 ? 5 : 10), 0.44, 0.72, s * 0.45, 2, 0.091, { rz: s * 0.038 });
        for (let j = 0; j < 3; j++)
          for (const y of [0.72, 1.75]) {
            const x = s * (1.43 + 0.84 * j);
            B.box('paint', white, 0.24, 0.108, 0.075, x, y, 0.159);
            B.box('paint', brown, 0.19, 0.025, 0.012, x, y, 0.201);
          }
      }
      B.box('glow', white, 7.4, 0.08, 0.14, 0, 3.14, 0.04);
    },
  };
  D.coralTrim = {
    variants: 1,
    mount: 'ground',
    build(B, { width: w }) {
      B.aoBase = null;
      arch(B, w);
    },
  };
  D.coralCafe = {
    variants: 1,
    mount: 'ground',
    build(B, { w, d, color }) {
      B.aoBase = null;
      B.box('paint', brown, w + 0.36, 0.28, d + 0.36, 0, 0.13, 0);
      for (let i = 0; i < 14; i++) B.box('wood', i % 2 ? '#cb935a' : '#a97046', w + 0.3, 0.1, d / 14 - 0.04, 0, 0.3, ((i - 6.5) * d) / 14);
      for (const s of [-1, 1]) {
        B.box('paint', color, w + 0.4, 0.28, 0.15, 0, -0.22, (s * d) / 2);
        for (const t of [-1, 1]) B.box('paint', brown, 0.19, 3.4, 0.19, (t * w) / 2, -1.6, (s * d) / 2);
        B.box('gloss', '#305362', 0.13, 2.22, d - 0.33, (s * w) / 2, -1.53, 0);
        for (const y of [-0.56, -2.36]) B.box('paint', brown, 0.19, 0.09, d, (s * w) / 2, y, 0);
        B.push((s * w) / 2, 0, 0, s * Q);
        B.box('glow', '#ffdf99', d - 0.3, 0.067, 0.09, 0, -0.64, 0.15);
        if (w === 6) {
          // Enamel menu on a timber wainscot below the coffee tins.
          B.box('wood', brown, 3.86, 0.98, 0.085, 0, -3.63, 0.025);
          for (let i = -8; i <= 8; i++) B.box('wood', '#986341', 0.186, 0.91, 0.055, i * 0.22, -3.62, 0.076);
          B.box('paint', jade, 2.07, 1.28, 0.12, 0, -3.26, 0.14);
          B.decal('chalk2', 1.94, 1, 0, -3.28, 0.207);
          for (const x of [-1.46, 1.46]) B.decal('menu', 0.68, 0.62, x, -3.27, 0.135);
        }
        B.pop();
        // Illuminated product bays, with a display shelf behind the mullions.
        for (const y of [-1.52, -2.29]) {
          B.box('wood', '#c99a68', 0.35, 0.065, d - 0.38, s * (w / 2 + 0.1), y, 0);
          for (let i = 0; i < Math.floor(d * 1.6); i++) {
            const z = -d / 2 + 0.5 + i * 0.56;
            B.box('gloss', [white, color, '#ec7a42'][i % 3], 0.2, 0.34 + 0.12 * (i % 2), 0.31, s * (w / 2 + 0.14), y + 0.2, z);
            B.box('paint', brown, 0.21, 0.065, 0.32, s * (w / 2 + 0.14), y + 0.26, z);
          }
        }
        for (const z of [-1, 1]) B.box('paint', brown, 0.18, 2.4, 0.12, (s * w) / 2, -1.53, z);
      }
    },
  };
}
const Q = Math.PI / 2;
export const PLACEMENTS = [
  ...skyline('coralArcade', 82, false),
  p('neon', -21, 2, -35, Math.PI, { variant: 1, scale: 1.55 }),
  p('poster', -17, 1.6, -32, Q, { count: 4, variant: 6 }),
  p('coralArcade', -22, 0, 108, Math.PI, { width: 20, floors: 13, trim: citrus, wall: '#c4b99e' }),
  p('coralArcade', 48, 0, -30, -Q, { width: 21, floors: 12, trim: '#d87566', wall: '#8ca6af' }),
  p('coralArcade', 51, 0, -9, -Q, { width: 19, floors: 9, trim: jade, wall: '#cec9ba' }),
  p('coralWheel', -10, 0, 91, -0.23, { mirror: false }),
  p('coralCar', -17, 0, -3, 0.06),
  p('coralCounter', -19, 1.65, 13.55, Math.PI),
  p('tree', -7.5, -0.38, -5.5, 0, { height: 5.4 }),
  p('fence', -32.6, 0, -20, Q, { length: 8, height: 2.45 }),
  p('coralWire', -32.6, 2.45, -24, Q),
  p('poster', -32.97, 2, -2, Q, { variant: 5, count: 7 }),
  p('coralGarden', -19, 6.3, 17.5, Math.PI, { width: 5.64 }),
  p('coralGarden', -1, 4.45, -39.45, 0, { width: 7.6 }),
  p('coralGarden', -33.55, 4.7, -23, Q, { width: 9 }),
  p('coralGarden', -33.55, 4.7, -4, Q, { width: 7.8 }),
  p('stringlights', -32.95, 0, -24, -Q, { height: 4.54, length: 14, sag: 0.58, count: 19 }),
  p('stringlights', -24.6, 0, -28.52, 0, { length: 7.2, height: 3.84, sag: 0.48, count: 16 }),
  p('coralClock', -4.5, 0, -12, -Q),
  p('coralClock', 4.5, 0, -12, Q),
  p('coralWindow', -19, 1.65, 14, Math.PI, { width: 5.8, color: citrus, cafe: true }),
  p('coralWindow', -1, 0, -39, 0, { width: 7.8, color: '#df6652' }),
  p('coralGarden', -21, 5.95, -29.5, 0, { width: 7.7 }),
  p('coralGarden', -16.5, 1.25, -16.43, 0, { width: 2.77 }),
  p('coralGarden', 7, 3.75, -23.48, Math.PI, { width: 3.6 }),
  p('vending', -26, 4.8, -70.52),
  p('bike', -24, 4.8, -70.3),
  p('skateboard', -14, 4.8, -70.4, 0, { variant: 1 }),
  p('planter', -30.6, 4.8, -66, 0, { notIn: 'bazookarp', variant: 1, length: 3 }),
  p('banner', -4, 4.8, -52, 0, { notIn: 'bazookarp' }),
  p('lightpole', -32, 4.8, -51, 0, { notIn: 'bazookarp' }),
  p('planter', -33.5, 4.7, -11, Q, { length: 5 }),
  p('tree', -35, 0, -6),
  p('tree', -35, 0, -20),
  p('tree', -35, 0, -31),
  p('acunit', -25, 3.5, -32, -Q),
  p('awning', -21, 3.7, -35, Math.PI, { width: 6, color: citrus }),
  p('coralLine', 0, 0, -7, 0, { mirror: false, bucketTag: 'overhead' }),
  p('banner', -2, 2.4, -55, 0, { onlyIn: 'bazookarp' }),
  p('lightpole', -32, 2.4, -51, 0, { onlyIn: 'bazookarp' }),
  p('sign', -10, 2.4, -58, -Q, { onlyIn: 'bazookarp', width: 3, variant: 3 }),
  p('coralVinyl', -21, 5.94, -32.5, Q),
  p('coralRecords', -21, 0, -28.99),
  p('planter', -27.64, 2.9, -8.5, Q, { length: 2.7, variant: 1 }),
  p('planter', -32.35, 6.15, -58, Q, { notIn: 'bazookarp', length: 3.6, variant: 2 }),
  p('planter', -4.45, 6.15, -50, Q, { notIn: 'bazookarp', length: 2.8 }),
  p('coralTrim', 0, 4.35, 0, Q, { mirror: false, notIn: 'boss', width: 20 }),
  p('coralCafe', -19, 5.95, 16, 0, { w: 6, d: 4, color: citrus }),
  p('neon', -19, 6.35, 14, Math.PI, { variant: 1, scale: 1.6 }),
  p('coralCafe', -21, 5.6, -32, 0, { w: 8, d: 6, color: jade }),
  p('sign', -21, 5.96, -30, 0, { width: 5, height: 2, variant: 2 }),
  p('coralCafe', -1, 4.1, -41.5, 0, { w: 8, d: 5, color: '#ed7963' }),
  p('vent', -2, 4.46, -42, 0, { variant: 1 }),
  p('bike', -2, 0, -38),
  p('vending', 2, 0, -38.5),
  p('awning', -21, 4, -29, 0, { width: 7, color: jade }),
  p('aboard', -18, 0, -28, 0.3),
  p('coralCafe', 7, 3.4, -21, 0, { w: 4, d: 6, color: '#e8775d' }),
  p('neon', 7, 3.8, -18, 0, { variant: 3 }),
  p('tree', -22, 1.1, -7, 0, { height: 5.6 }),
  p('planter', -22, 1.1, -4.3, Q, { variant: 1, length: 2.4 }),
  p('bench', -20.5, 0, -6, Q),
  p('vending', -21.4, 0, -21, Q),
  p('tree', -23, 0, -24),

  p('tree', -14, 0, -46, 0, { notIn: 'bazookarp' }),
  p('banner', -27, 0, -38),
  p('tree', -30, 1.65, -12),
  p('bench', -31, 1.65, -9, Q),
  p('bikerack', -31.6, 0, 3.5, Q),
  p('planter', -29, 0, 3, Q, { variant: 2, length: 3.4 }),
  p('cart', -30, 0, -26, Q),
  p('streetsign', -25, 0, -16, Q, { variant: 4 }),
  p('vending', -32.4, 1.65, -17, Q, { variant: 1 }),
  p('neon', -33, 3, -12, Q, { variant: 2 }),
  p('stall', 14, 0, -33, 0, { variant: 1 }),
  p('tree', 15, 0, -31),
  p('scooter', 7, 0, -34),
  p('tree', -14, 1.65, 16),
  p('bench', -12, 1.65, 17, Math.PI),

  p('banner', -4, 4.35, -10.5),
  p('planter', -5.5, 0.65, 5, 0, { length: 2.4 }),
  p('newsbox', -12, 0, -14),
  p('hydrant', -19, 0, -12),
  p('banner', -20, 0, -9),
  p('vending', -15, 0, -28, Math.PI),
  p('cart', -7, 0, -32, -0.5),
  p('tree', -16, 0, -36),

  p('planter', -12, 0, -54, Q, { notIn: 'bazookarp', length: 4, height: 1, variant: 1 }),
  p('bike', -28, 0, -44, Q, { notIn: 'bazookarp' }),
  p('sign', -11, 0, -59, -Q, { notIn: 'bazookarp', width: 4, variant: 3 }),

  p('tree', 6, 0, -30),
  p('planter', 9, 0, -15, 0, { length: 3, variant: 1, height: 1 }),
  p('picnic', 10, 0, -22),
  p('bike', 4, 0, -17),
  p('tree', 23, 0, -19),
  p('banner', -8, 0, -34),
];
for (let i = 0; i < 10; i++) {
  const z = -62 + 13 * i,
    x = z < -37 ? -36 : z < -27 ? -37 : z < 7 ? -39 : -30;
  PLACEMENTS.push(
    p('coralArcade', x, 0, z, Q, {
      width: 12.94,
      floors: 2 + ((i * 7) % 5),
      wall: ['#cfb39d', '#a9baba', '#e0d4bc'][i % 3],
      trim: [jade, citrus, '#e36a5a'][i % 3],
    })
  );
  if (i % 2) PLACEMENTS.push(p('sign', x + 0.5, 8, z, Q, { wall: true, width: 6, height: 2.65, variant: i % 4 }));
}

PLACEMENTS.push(
  ...fittings(LAYOUT, {
    tile: [
      'parcel-bin',
      'parcel-lockers',
      'side-display',
      'window-seat',
      'window',
      'parapet',
      'stair-wall',
      'stair-post',
      'verge',
      'bus-shelter',
      'pool-rim',
      'stoop-rail',
      'market-screen',
      'shop-display',
      'garden-block',
      'flower-bed',
      'pool-display',
      'arcade-display',
      'bridge-cheek',
      'planter',
    ],
    slope: ['arcade-exit', 'pool-exit', 'grand-stair', 'bookshop', 'short-stair', 'arcade-stair', 'arcade-return', 'stoop-stair'],
  })
);
