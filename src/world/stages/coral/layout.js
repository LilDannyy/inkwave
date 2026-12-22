// Coral Arcade. Cross the shopping street on the footbridge, cut underneath
// it, or follow the outside arcade all the way to the opposite terrace.
import { SURF as park } from '../treehills/surfaces.js';
import { SURF } from './surfaces.js';
import { PATTERN as P } from '../../mapkit.js';
import { block as b, ramp, top, face, zone, drop, ends } from '../coastKit.js';
const sand = '#e5d4b2',
  slate = '#969b9c',
  coral = '#dd7455',
  mint = '#76ada7';
const plaza = (name, l, r, a, c, color = sand) => b(name, l, r, a, c, -1.7, 0, color, SURF.promenade);
const span = { notIn: 'boss' };
const approaches = ends(-20, -66, 10, 27, 20, 52, 4.35, { padY: 4.8, gateY: 2.4 });
// Both upper walks now meet the sides of the no-carry deck.
// The kit samples the unfiltered layout for post heights. Stay outside the
// parcel bins' footprint even though those bins disappear in the carrier build.
approaches.bazookarp.freeZones[0].signs = [
  [13.4, 61.4, 180],
  [26.6, 61.4, 180],
  [12.25, 63.5, -90],
  [27.75, 64, 90],
];
// In carry play, bring the outer galleries down to the stoop. Each drop
// into the Gate ring is one storey and every lane rejoins the same plaza.
const standard = { notIn: 'bazookarp' };
const carry = { onlyIn: 'bazookarp' };
approaches.bazookarp.gate.entrances = 5;
approaches.bazookarp.carrierField = {
  tolerate: [
    { name: 'parking lane across the café corner', from: { x: [30, 33], z: [-6, -3] }, to: { x: [21, 26], z: [-14, -4] }, maxLen: 13 },
    { name: 'market stall to bridge steps', from: { x: [4, 8], z: [-20, -12] }, to: { x: [2, 6], z: [-23, -14] }, maxLen: 10 },
    { name: 'pool lookout to orchard', from: { x: [-1, 1], z: [-60, -57] }, to: { x: [2, 5], z: [-48, -46] }, maxLen: 13 },
    { name: 'mezzanine to market stall', from: { x: [11, 13], z: [-12, -10] }, to: { x: [4, 6], z: [-20, -17] }, maxLen: 12 },
    { name: 'market stall to garden', from: { x: [4, 6], z: [-20, -16] }, to: { x: [9, 12], z: [-10, -8] }, maxLen: 13 },
  ],
};
export const LAYOUT = {
  id: 'coral',
  continuousFloors: [SURF.promenade],
  recoveryPoint: { x: 0, y: -0.75, z: 0 },
  bounds: { minX: -35, maxX: 35, minZ: -73, maxZ: 73 },
  ...approaches,
  intro: { from: [-7, 11, -17], lookFrom: [1, 3, 0], toBack: 3.4 },
  // Light reflected into the sunken arcade by the surrounding glass.
  env: { theme: {
    golden: { sunAz: 237, sunEl: 44, hemiIntensity: 0.72, envK: 0.58 },
    sunset: { sunAz: 238, sunEl: 27, hemiSky: '#c8cdff', hemiGround: '#ffd2a6', hemiIntensity: 1.08, envK: 0.55 },
  } },
  art: { from: [-18, 11.5, -4], look: [5, 7, 16], fov: 68 },
  single: [
    b('sunken-lawn', -13, 13, -10, 10, -1.7, -0.75, '#90ae62', park.lawn),
    b('coral-bridge', -3.6, 3.6, -10, 10, 3.8, 4.35, sand, SURF.promenade, { ...top(5), noPaint: [[-1, 0, 0], [1, 0, 0]], ...span }),
  ],
  half: [
    b('pad', -28, -12, -72, -61, -1.7, 4.8, mint, P.spawn, drop),
    b('backstop', -28, -12, -72, -71, 4.8, 9.2, coral, P.render, { roof: true, ...face(4, [0, 0, 1]) }),
    // Frame the stoop drop. Bazookarp places its no-carry signs here instead.
    b('parcel-bin', -25.7, -23.3, -62.4, -61.1, 4.8, 6.15, coral, SURF.glaze, { notIn: 'bazookarp' }),
    b('parcel-bin', -16.7, -14.3, -62.4, -61.1, 4.8, 6.15, mint, SURF.glaze, { notIn: 'bazookarp' }),
    b('west-exit', -33, -28, -67, -49, -1.7, 4.8, sand, SURF.glaze, { ...drop, ...standard }),
    b('pool-walk', -12, 1, -66, -60, 4.28, 4.8, sand, SURF.glaze, { ...drop, ...standard }),
    b('pool-turn', -5, 1, -60, -48, 4.28, 4.8, sand, SURF.glaze, { ...drop, ...standard }),
    // Two kiosks divide the drop onto the stoop from the two side exits.
    b('kiosk', -26, -23, -64, -61, 4.8, 7.2, coral, SURF.glaze, { ...carry, roof: true }),
    b('kiosk', -17, -14, -64, -61, 4.8, 7.2, mint, SURF.glaze, { ...carry, roof: true }),
    b('stoop', -25, -15, -61, -47, -1.7, 2.4, sand, SURF.promenade, face(10, [1, 0, 0])),
    b('parcel-lockers', -24, -22, -59, -56, 2.4, 4.05, mint, SURF.glaze, { roof: true }),
    b('parcel-lockers', -18, -16, -59, -56, 2.4, 4.05, coral, SURF.glaze, { roof: true }),
    b('arcade-landing', -33, -28, -49, -43, 0, 2.4, sand, SURF.promenade),
    b('pool-landing', -6, 1, -48, -45, 0, 2.4, sand, SURF.glaze),
    ramp('arcade-exit', [-30.5, 0, -37], [-30.5, 2.4, -43], 5, P.stonestep),
    ramp('pool-exit', [-12, 0, -46.5], [-6, 2.4, -46.5], 3, P.stonestep, standard),
    ramp('pool-exit', [-14, 0, -46.5], [-8, 2.4, -46.5], 3, P.stonestep, carry),
    b('pond-wing', 3.6, 6.6, -10, -7.8, 3.8, 4.35, sand, SURF.glaze, { onlyIn: 'bazookarp' }),
    b('pond-wing', 3.6, 6.6, -3.8, 10, 3.8, 4.35, sand, SURF.glaze, { onlyIn: 'bazookarp' }),
    ramp('stoop-stair', [-20, 0, -40], [-20, 2.4, -47], 8, P.stonestep, standard),
    plaza('foyer', -28, -8, -51, -37),
    plaza('right-landing', -33, -28, -49, -37),
    plaza('right-lane', -33, -26, -37, -29),
    { ...plaza('stoop-edge', -15, -8, -61, -51), ...standard },
    b('west-exit', -33, -28, -67, -49, -1.7, 2.4, sand, SURF.glaze, carry),
    b('pool-walk', -12, 1, -66, -61, -1.7, 2.4, sand, SURF.glaze, carry),
    b('pool-turn', -8, 1, -61, -48, -1.7, 2.4, sand, SURF.glaze, carry),
    b('stoop-edge', -15, -8, -61, -51, -1.7, 2.4, sand, SURF.promenade, carry),
    b('pool-step', -8, -6, -48, -45, 0, 2.4, sand, SURF.glaze, carry),
    ramp('stoop-stair', [-20, 0, -39], [-20, 2.4, -47], 8, P.stonestep, carry),
    b('side-display', -32.9, -31.5, -58, -53, 2.4, 4.9, coral, SURF.glaze, { ...carry, roof: true }),
    b('side-display', -1, 0.8, -57, -53, 2.4, 4.9, mint, SURF.glaze, { ...carry, roof: true }),
    b('stoop-wall', -28, -25, -61, -51, -1.7, 2.4, sand, SURF.promenade),
    plaza('orchard', -8, 6, -48, -37, '#ccc6bc'),
    plaza('square', -26, 17, -37, -26, '#c4bbb2'),
    plaza('cross-street', -26, 26, -26, -10, slate),
    plaza('arcade', -34, -26, -29, 5),
    b('parking', -26, -13, -10, 10, -1.7, 0, '#88878a', P.asphalt, top(8)),
    ramp('garden-slope', [-10, -0.75, 0], [-13, 0, 0], 8, P.stonestep),
    ramp('garden-entry', [7, -0.75, -7], [7, 0, -10], 5, SURF.promenade),
    b('landing', -4.5, 4.5, -14, -10, 0, 4.35, mint, SURF.glaze, face(6)),
    ramp('grand-stair', [0, 0, -25], [0, 4.35, -14], 7.2, P.stonestep),
    // Turn off the shopping mezzanine onto the side of the bridge. Suspend
    // the upper landing so the pool-to-lawn walk passes beneath it.
    b('terrace', 15.6, 19.6, -10, -3.8, 0, 1.65, sand, SURF.promenade, span),
    ramp('short-stair', [15.6, 1.65, -5.8], [8.6, 4.35, -5.8], 4, P.stonestep, span),
    b('side-landing', 3.6, 8.6, -7.8, -3.8, 3.8, 4.35, sand, SURF.glaze, span),
    b('parapet', 5, 8.5, -4.55, -3.8, 4.35, 5.6, mint, SURF.limestone, span),
    b('mezzanine', -24, -11, 10, 19, 0, 1.65, '#d6a576', P.planks, top(7)),
    ramp('bookshop', [-14, 0, 25], [-14, 1.65, 19], 5, P.stonestep),
    b('coffee', -22, -16, 14, 18, 1.65, 5.95, coral, P.brick, { roof: true, noPaint: [[-1, 0, 0], [1, 0, 0], [0, 0, -1]], ...face(6) }),
    b('record-shop', -25, -17, -35, -29, 0, 5.6, '#779da6', P.render, { roof: true, noPaint: [[-1, 0, 0], [1, 0, 0], [0, 0, 1]], ...face(6, [0, 0, 1]) }),
    b('boutique', -5, 3, -44, -39, 0, 4.1, coral, P.brick, { roof: true, noPaint: [[-1, 0, 0], [1, 0, 0], [0, 0, 1]], ...face(6, [0, 0, 1]) }),
    b('sidewalk', -33, -27, -19, -6, 0, 1.65, sand, SURF.glaze),
    ramp('arcade-stair', [-30, 0, -23], [-30, 1.65, -19], 5, P.stonestep),
    // Carry the high arcade back down into the car park in both directions.
    ramp('arcade-return', [-30, 0, -1], [-30, 1.65, -6], 5, P.stonestep),
    b('window-seat', -28.3, -27, -10, -7, 1.65, 2.9, coral, SURF.glaze),
    b('planter', -23, -21, -10, -3, 0, 1.1, sand, P.planter),
    b('window', -26, -22, -23, -19, 0, 2.5, coral, P.glasstile, { roof: true }),
    b('kiosk', 5, 9, -24, -18, 0, 3.4, mint, P.metalpanel, { roof: true, noPaint: [[-1, 0, 0], [1, 0, 0], [0, 0, 1]], ...face(6, [0, 0, 1]) }),
    b('tree-bed', -9, -6, -7, -4, -0.75, -0.38, '#739855', park.lawn),
    b('garden-block', -7, -4, 4, 6, -0.75, 0.65, sand, SURF.promenade),
    b('stair-wall', -4.3, -3.65, -20, -14, 0, 2.6, coral, SURF.limestone, { roof: true }),
    b('verge', -3, 1, -34, -31, 0, 1.3, '#e9d2a9', SURF.glaze),
    b('bus-shelter', -13, -9, -42, -40, 0, 2.5, mint, P.metalpanel, { roof: true, ...face(9, [0, 0, 1]) }),
    b('mall-wall', -34, -33, -29, 5, 0, 4.7, '#94b0b6', P.render, { roof: true, ...face(2, [1, 0, 0]) }),
    // A low parapet on alternating sides leaves a clear route around the pool.
    b('pool-rim', -11.5, -8, -61.1, -60, 4.8, 6.05, mint, SURF.glaze, standard),
    b('pool-rim', -3.5, 0.9, -65.9, -64.7, 4.8, 6.05, coral, SURF.glaze, standard),
    b('pool-rim', -0.2, 1, -57, -53, 4.8, 6.15, mint, SURF.glaze, standard),
    b('pool-display', -5, -3.9, -51.5, -48.5, 4.8, 6.15, coral, P.planter, standard),
    b('arcade-display', -33, -31.7, -60, -56, 4.8, 6.15, mint, P.planter, standard),
    b('arcade-display', -29.2, -28, -53, -50, 4.8, 6.1, coral, SURF.glaze, standard),
    b('stoop-rail', -16.3, -15, -51.5, -47.2, 2.4, 3.75, mint, SURF.limestone, standard),
    b('stoop-rail', -24.8, -23.5, -51, -47.2, 2.4, 3.75, coral, SURF.limestone, standard),
    b('flower-bed', -18, -15, -18, -16, 0, 1.25, mint, P.planter),
    b('market-screen', -11, -9, -24, -20, 0, 1.5, coral, SURF.glaze, { ...face(3) }),
    // Clear a diagonal from the weir to the outside of the record shop.
    b('shop-display', -18, -14, -25.5, -24, 0, 1.25, sand, P.brick, { notIn: 'bazookarp' }),
    b('stair-post', 3.25, 4.45, -14, -11, 4.35, 5.65, mint, SURF.glaze, span),
    b('bridge-cheek', -3.6, -3.33, -9, -5, 4.35, 5.45, coral, SURF.limestone, { notIn: ['boss', 'bazookarp'], ...face(0, [-1, 0, 0]) }),
  ],
  zones: { center: [zone(0, 0, 7, 18, 4.35)], side: zone(15, -14, 8, 7, 1.65) },
  tower: {
    path: [
      [0, 4.35, 0],
      [0, 27],
      [11, 27],
      [11, 37],
      [19, 37],
      [19, 45],
    ],
    checkpoints: [0.34, 0.69],
  },
};
