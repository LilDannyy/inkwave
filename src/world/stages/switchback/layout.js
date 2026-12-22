// Early alley plan. Low open courts either side of the crooked elevated spine.
// The two banks have independent ways up, including a grated overlook to the outer lane.
import { PATTERN as P, O, OCT } from '../../mapkit.js';
import { SURF } from './surfaces.js';
import { block as b, ramp, top, face, zone, base, ends } from '../coastKit.js';
const blue = '#385c61',
  ochre = '#e7b04f',
  grey = '#b8b6ad',
  red = '#966653';
const yard = (name, l, r, a, c, color = grey) => b(name, l, r, a, c, -1.7, 0, color, SURF.court);
const bridge = { notIn: 'boss' };
// A walking carrier needs the full width of both banks to split at the ramps.
const bankCover = { notIn: ['boss', 'bazookarp'] };
const approaches = ends(0, -76, -1, 29.5, 0, 58, 4.15);
approaches.bazookarp.gate.entrances = 5;
approaches.bazookarp.carrierField = {
  // Jumping across the channel alongside the studio is an intentional
  // alternative to rounding the cycle lockers. D34 tests both directions.
  tolerate: [
    {
      name: 'studio to front lot',
      from: { x: [-20, -16], z: [-37, -34] },
      to: { x: [-20, -15], z: [-27, -24] },
      maxLen: 12,
    },
  ],
};
export const LAYOUT = {
  id: 'switchback',
  continuousFloors: [SURF.court, SURF.walkway],
  bounds: { minX: -29, maxX: 29, minZ: -83, maxZ: 83 },
  ...approaches,
  intro: { from: [12, 10, -16], lookFrom: [-2, 2, 3], toBack: 3.4 },
  // Let low sunlight down the long street between the apartment blocks.
  env: { theme: {
    day: { sunAz: 253, sunEl: 48, hemiIntensity: 0.78, envK: 0.54 },
    sunset: { sunAz: 254, sunEl: 24, hemiSky: '#bdcaff', hemiGround: '#f2b589', hemiIntensity: 1.12, envK: 0.55 },
  } },
  art: { from: [15, 12.6, -19], look: [0, 8, 5], fov: 66 },
  // Use the shared ink-responsive pod rules for the expandable sponges.
  pods: {
    mirror: true,
    planter: true,
    bulbY: 0.28,
    list: [
      { id: 'roof', pos: [11.5, 0, -39], size: [3, 2.35, 3] },
      { id: 'grate', pos: [-8.5, 0, -32.5], size: [3, 2.35, 3] },
    ].map((d) => ({ ...d, kind: 'wall', col: [1.3, 0.28, 1.3], pod: { type: 'eelSponge' }, hedge: { type: 'eelSponge' } })),
  },
  single: [
    b('street', -22, 22, -14, 14, -1.8, 0, '#9a998f', SURF.court, top(5)),
    O(0, 0, 5.6, 16.1, 3.55, 4.15, 26.565, { ...bridge, tag: 'switchback', color: '#f3d694', pattern: SURF.walkway, ...top(7) }),
  ],
  half: [
    ...base(0, -76, blue, P.treads),
    { ...yard('end-yard', -14, 13, -63, -44), ...top(8) },
    yard('launch-lane', -9, 9, -71, -63),
    yard('bike-lane', -20, -14, -53, -34, '#ba9a87'),
    // A hook around the fence joins the vending lane without crossing a ramp mouth.
    yard('cycle-turn', -28, -20, -39, -34, red),
    yard('cycle-run', -28, -22, -34, -9, red),
    b('tool-bin', -28, -26.6, -37, -34, 0, 1.3, ochre, SURF.cladding),
    b('cycle-locker', -23.4, -22, -30, -27, 0, 1.4, blue, SURF.cladding),
    b('tool-bin', -28, -26.6, -21, -18, 0, 1.3, blue, SURF.cladding),
    b('cycle-locker', -23.4, -22, -13, -11, 0, 1.4, red, SURF.cladding),
    yard('back-lot', -14, 20, -44, -27),
    yard('front-lot', -22, 22, -27, -14, '#c6bcb0'),
    yard('side-court', 20, 25, -39, -27, red),
    yard('wing', -28, -22, -9, 9, red),
    // The inner landings extend beneath the skew span by 12 cm vertically to hide its diagonal seams.
    b('flyover', -6.5, -0.5, -14, -5, 3.36, 4.03, '#ded9be', SURF.walkway, bridge),
    // The first trailer had three ramps at each end. Keep the two side
    // approaches independent and leave a through passage under the landing.
    b('bank', -8, 0, -19, -14, 3.36, 4.03, blue, SURF.cladding, { notIn: ['boss', 'bazookarp'] }),
    b('bank', -8, 0, -18.5, -14, 3.36, 4.03, blue, SURF.cladding, { onlyIn: 'bazookarp' }),
    ramp('west-approach', [-18, 0, -16.5], [-8, 4.03, -16.5], 4.9, P.treads, bridge),
    ramp('west-return', [-16.5, 0, -9], [-6.5, 4.03, -9], 4, P.treads, bridge),
    // Leave three metres around the carrier checkpoint, keeping all six ramps.
    ramp('bank-stair', [-4, 0, -29], [-4, 4.03, -19], 7, P.treads, { notIn: ['boss', 'bazookarp'] }),
    ramp('bank-stair', [-4, 0, -27.8], [-4, 4.03, -18.5], 7, P.treads, { onlyIn: 'bazookarp' }),
    // A service box on the exposed edge leaves the stair centreline open.
    b('bank-case', -1.75, -0.45, -18.4, -16.25, 4.03, 5.45, ochre, SURF.cladding, { onlyIn: 'bazookarp' }),
    // Alternate the cover on the banks and landings. All six ramp mouths
    // and the street below stay open, including the vending machine bypass.
    // The low parapets follow the diagonal. Leave the full sweep clear for the tower.
    O(-3.43, -1.86, 0.72, 2.7, 4.15, 5.42, 26.565, {
      tag: 'span-guard',
      color: blue,
      pattern: SURF.cladding,
      onlyIn: ['turf', 'zones'],
    }),
    b('roof-vent', 17.7, 18.95, -40.7, -38.3, 4.45, 5.65, blue, SURF.cladding, { notIn: 'bazookarp' }),
    b('bank-screen', -7.9, -6.5, -18.9, -16.4, 4.03, 5.45, red, SURF.cladding, bankCover),
    b('crossing-screen', -1.9, -0.55, -13, -10, 4.03, 5.4, blue, SURF.cladding, { ...bankCover, ...face(3) }),
    b('landing-case', -6.45, -5.7, -7.1, -5.1, 4.03, 5.3, ochre, P.hazard, bankCover),
    b('yard-stack', 4.5, 7.5, -46.5, -45, 0, 1.45, red, P.container),
    b('deck-case', -14.5, -12, -53.6, -52, 2.35, 3.75, blue, SURF.cladding, { notIn: 'bazookarp' }),
    b('deck-case', -14.5, -12, -53.6, -52, 2.35, 3.75, blue, SURF.cladding, { onlyIn: 'bazookarp', roof: true }),
    b('grate-screen', -11.3, -10, -46, -43, 2.35, 3.7, red, SURF.cladding, { notIn: 'bazookarp' }),
    b('grate-screen', -11.3, -10, -46, -43, 2.35, 3.7, red, SURF.cladding, { onlyIn: 'bazookarp', roof: true }),
    b('pier', -6, -5, -8, -7, 0, 3.36, blue, P.hazard, bridge),
    b('pillar', -2, -1, -16, -15, 0, 3.36, blue, P.hazard, bridge),
    b('east-gallery', 11, 21, -26, -15, 0, 2.35, red, P.brick, { mural: [...top(7).mural, ...face(10, [1, 0, 0]).mural] }),
    ramp('gallery-stair', [15, 0, -32], [15, 2.35, -26], 6, P.stonestep),
    b('shop', 16, 21, -23, -19, 2.35, 5.6, blue, SURF.cladding, { roof: true, ...face(6, [0, 0, 1]) }),
    b('divider', -22, -10, -0.3, 0.3, 0, 2.55, '#523f3e', SURF.cladding, { roof: true, ...face(0) }),
    ...OCT(-16, -4, 2.52, 0, 1.15, { tag: 'octagon', color: '#af9776', pattern: SURF.walkway }),
    O(-9, 4, 2.15, 2.15, 0, 1.2, 45, { tag: 'crate', color: blue, pattern: SURF.cladding }),
    b('bench-wall', 4, 5, -27, -19, 0, 1.35, blue, P.brick),
    b('studio', -16, -10, -39, -31, 0, 2.35, blue, P.render, { ...face(6, [1, 0, 0]) }),
    b('grate', -16, -10, -50, -39, 1.97, 2.35, '#72797c', P.grate, { grate: true }),
    b('graffiti-deck', -16, -5, -54, -50, 0, 2.35, red, P.brick),
    ramp('back-stair', [-7, 0, -44], [-7, 2.35, -50], 4, P.treads),
    b('house', 13, 20, -43, -33, 0, 2.35, blue, SURF.cladding, { mural: [...top(7).mural, ...face(9, [0, 0, -1]).mural] }),
    b('roof-step', 14, 17, -43, -41, 2.35, 3.4, ochre, P.treads, { notIn: 'bazookarp' }),
    b('attic', 14, 19, -41, -36, 2.35, 4.45, '#835842', P.planks, { notIn: 'bazookarp' }),
    b('attic', 14, 19, -41, -36, 2.35, 4.45, '#835842', P.planks, { onlyIn: 'bazookarp', roof: true, noPaint: [[0, 0, 1], [0, 0, -1]] }),
    ramp('rooftop', [16, 0, -49], [16, 2.35, -43], 5, P.treads),
    yard('house-yard', 13, 20, -51, -44),
    b('service-walk', 20, 23, -49, -39, -1.7, 0, '#45494c', P.metal, { paint: false }),
    b('fence-panel', -28, -27, -9, 9, 0, 5.3, '#a0a2a4', SURF.cladding, { roof: true, ...face(0, [1, 0, 0]) }),
    b('store-bin', -5, -1, -41, -39, 0, 1.35, blue, P.metal),
    b('seating', 6, 11, -52, -50, 0, 1.25, blue, P.tiles),
  ],
  zones: { center: [zone(-13, 5, 10, 7), zone(13, -5, 10, 7)], side: zone(0, -32, 10, 8) },
  tower: {
    path: [
      [0, 4.15, 0],
      // Square turns stay within the skew span, including the platform corners.
      [0, 2],
      [2, 2],
      [2, 6],
      [4, 6],
      [4, 28],
      [0, 28],
      [0, 31],
      [-5, 31],
      [-5, 37],
      [7, 37],
      [7, 48],
      [1, 48],
      [1, 55],
    ],
    checkpoints: [0.34, 0.68],
  },
};
