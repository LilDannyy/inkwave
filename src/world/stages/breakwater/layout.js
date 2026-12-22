// The rig reflects across Z. Both forks feed the same pump basin to the west
// and the same distant cargo deck to the east. Only cargo stowage is asymmetric.
// The pump basin is the datum. Three fixed ramps climb to the rotary at 3.2 m.
// From there the lifts and cargo slopes climb another storey to the crane.
import { PATTERN as P } from '../../mapkit.js';
import { SURF } from './surfaces.js';
import { block as b, ramp, top, face, zone, drop } from '../coastKit.js';
const red = '#aa5140',
  steel = '#858993',
  gold = '#ffc24c',
  white = '#e8e2cc';
const freight = (x, z, w, d, color) => b('freight', x, x + w, z, z + d, 6.4, 9.05, color, P.container, { roof: true, ...face(3) });
const single = [
  b('pump-basin', -54, -33, -15, 15, -1, 0, '#b39a86', SURF.plate),
  b('pump-house', -51, -47, -4, 4, 0, 3.8, red, SURF.casing, { roof: true, ...face(6, [1, 0, 0]) }),
  // The central crossing flares at the top so both supply runs can join it.
  b('pipe-neck', -25, -12, -3, 3, -0.85, 3.2, steel, SURF.tread),
  b('service-bay', -25, -17, -5, -3, -0.85, 3.2, steel, SURF.tread),
  b('service-bay', -25, -17, 3, 5, -0.85, 3.2, steel, SURF.tread),
  b('pipe-cabinet', -38, -35, -1.5, 1.5, 0, 1.45, gold, SURF.casing, { ...face(3, [1, 0, 0]) }),
  ramp('pipe-slope', [-33, 0, 0], [-25, 3.2, 0], 6, P.gangdeck, { notIn: 'bazookarp' }),
  // In carrier matches the partition runs between two separate half ramps.
  ...[-1, 1].map(s => ramp('pipe-slope', [-33, 0, 1.675 * s], [-25, 3.2, 1.675 * s], 2.65, P.gangdeck, { onlyIn: 'bazookarp' })),
  ...[
    [-54, -51, 0],
    [-47, -38, 0],
    [-38, -35, 1.45],
    [-35, -25, 0],
    [-25, -12, 3.2],
  ].map(([l, r, y]) => b('pressure-wall', l, r, -0.35, 0.35, y, 8.6, red, SURF.casing, { onlyIn: 'bazookarp', roof: true, ...face(3) })),
  b('rotary', -12, 12, -14, 14, -1, 3.2, '#b6aca1', SURF.plate, top(5)),
  b('lifting-head', 18, 47, -20, 20, -1, 6.4, '#b5aa9c', SURF.plate, top(8)),
  b('prow', 47, 56, -14, 14, -1, 6.4, steel, SURF.tread),
  b('hoist-base', 38, 42, -2, 2, 6.4, 8.8, red, P.hazard, { roof: true }),
  freight(48, -5, 3, 10, '#4b667a'),
  freight(34, 7, 3, 7, red),
  freight(41, 11, 5, 3, '#3c8185'),
  freight(35, -13, 7, 3, '#3c8185'),
  freight(44, -9, 3, 5, red),
];
for (const s of [-1, 1]) {
  const add = (tag, x0, x1, z0, z1, y0, y1, c = steel, pattern = SURF.tread, opts) =>
    single.push(b(tag, x0, x1, s < 0 ? -z1 : z0, s < 0 ? -z0 : z1, y0, y1, c, pattern, opts));
  const high = (name, l, r, a, c, pattern = SURF.tread) => {
    add(name, l, r, a, c, 2.65, 6.4, steel, pattern, { ...drop, notIn: 'bazookarp' });
    add(name, l, r, a, c, 2.65, 6.4, steel, pattern, { onlyIn: 'bazookarp' });
  };
  // Trim the outside corner for the carrier. The Gate's 15 m ring must
  // not admit a separate entrance through the protected launch pad.
  add('pad', -54, -38, 47, 59, 2.65, 6.4, steel, P.spawn, { ...drop, notIn: 'bazookarp' });
  add('pad', -54, -42, 47, 59, 2.65, 6.4, steel, P.spawn, { onlyIn: 'bazookarp' });
  high('fork', -51, -36, 38, 47);
  high('gantry', -36, -15, 39, 46, P.gangdeck);
  high('pump-run', -50, -42, 32, 38);
  // The carrier can't wall-swim. In this mode load directly onto the
  // gantry from the level end of the crosswalk, clear of its west slope.
  const carry = { onlyIn: 'bazookarp' };
  // Adjacent lanes share a continuous landing, including the retreat line.
  // A bulkhead stops high pump-deck jumps straight into the scoring ring.
  single.push(ramp('loading-ramp', [-25.5, 3.2, 26 * s], [-25.5, 6.4, 39 * s], 15, P.gangdeck, carry));
  add('loading-shield', -34, -33, 26, 39, -0.85, 9.2, red, SURF.casing, { ...carry, roof: true, ...face(3) });
  add('supply-link', -17, -12, 7, 14, -0.85, 3.2, steel, P.gangdeck, carry);
  single.push(ramp('bay-ramp', [-46, 0, 18 * s], [-46, 3.2, 26 * s], 6, P.gangdeck, carry));
  add('pump-bypass', -58, -54, 27, 56, -0.85, 3.2, steel, SURF.tread, carry);
  add('pump-link', -54, -51, 27, 32, -0.85, 3.2, steel, SURF.tread, carry);
  add('tool-case', -36, -34, 44, 46, 6.4, 7.8, gold, P.container, carry);
  add('tool-case', -36, -34, 39, 41.5, 6.4, 7.8, red, P.container, carry);
  add('backstop', -54, -42, 58, 59, 6.4, 9.5, red, SURF.casing, { ...carry, roof: true, ...face(4, [0, 0, -s]) });
  add('backstop', -54, -38, 58, 59, 6.4, 9.5, red, SURF.casing, { notIn: 'bazookarp', roof: true, ...face(4, [0, 0, -s]) });
  add('fork-screen', -41, -38, 40, 44, 6.4, 9, white, SURF.casing, { roof: true, ...face(6, [-1, 0, 0]) });
  add('pump-step', -51, -40, 26, 32, -0.8, 3.2, red);
  add('pump-apron', -51, -41, 15, 26, -0.85, 0);
  add('valve-apron', -41, -33, 15, 18, -0.85, 0);
  // Shield the side of the incline from a carrier vault off the valve apron.
  add('valve-bulkhead', -40, -33, 17.25, 18, 0, 5.4, red, SURF.casing, { ...carry, roof: true, ...face(3, [0, 0, -s]) });
  add('east-step', -15, -6, 35, 46, -0.85, 3.2, red, SURF.tread, face(10, [0, 0, -s]));
  add('east-apron', -6, 10, 35, 44, -0.85, 3.2);
  add('junction', -12, 12, 14, 35, -0.85, 3.2, '#af9f93', SURF.plate);
  single.push(ramp('crosswalk-slope', [-41, 0, 22 * s], [-33, 3.2, 22 * s], 8, P.gangdeck));
  add('crosswalk', -33, -12, 18, 26, -0.85, 3.2);
  add('supply-run', -23, -17, 5, 18, -0.85, 3.2);
  // A third way off the gantry, with the same protected 3.2 m drops as the pump run.
  add('dispatch', -33, -27, 32, 39, 2.65, 6.4, steel, P.gangdeck, { ...drop, notIn: 'bazookarp' });
  // Fan out at the first drop. The inside line bypasses the crosswalk's choke.
  add('sorting-bay', -22, -12, 26, 32, -0.85, 3.2, steel, SURF.tread, { notIn: 'bazookarp' });
  add('sorter', -18, -15, 30, 32, 3.2, 4.55, gold, P.container, { notIn: 'bazookarp' });
  add('dispatch-step', -33, -22, 26, 32, -0.85, 3.2, red, SURF.plate, { notIn: 'bazookarp' });
  // Keep the tower centreline at |z| = 22 and the loading incline clear.
  add('dispatch-locker', -33, -31.6, 34, 36.5, 6.4, 7.75, gold, P.container, { notIn: 'bazookarp' });
  add('pipe-shield', -16.5, -14, 2.05, 3, 3.2, 4.55, red, P.hazard);
  add('pit-locker', -4.75, -3.35, 12, 15, 3.2, 4.65, steel, P.container);
  add('pump-guard', -49.6, -47.8, 34, 37, 6.4, 7.85, red, SURF.casing);
  add('launch-locker', -41, -39, 48.5, 51.5, 6.4, 7.8, gold, P.container, { notIn: 'bazookarp' });
  add('launch-locker', -43.4, -42, 48.5, 51.5, 6.4, 7.8, gold, P.container, carry);
  // Break the basin sightline while leaving the straight pipe approach open.
  add('pump-relay', -39, -36.5, 3.3, 4.8, 0, 1.45, steel, P.hazard);
  add('dock-bollard', 25.5, 28.5, 15, 16, 9, 10.2, gold, P.hazard);
  add('fork-bin', -50.8, -48.8, 45, 47, 6.4, 7.8, gold, P.container);
  add('valve-box', -46, -43, 16, 18, 0, 1.5, gold, P.container, { notIn: 'bazookarp' });
  add('manifold', -39, -36, 15.2, 17.2, 0, 2.3, red, SURF.casing, { roof: true, ...face(3, [0, 0, -s]) });
  add('pump-casing', -32, -29, 18, 19.9, 3.2, 4.75, white, P.hazard);
  add('pump-casing', -24, -21, 24, 25.9, 3.2, 4.75, red, P.hazard, { notIn: 'bazookarp' });
  add('supply-bin', -22.9, -21.5, 10, 13, 3.2, 4.6, gold, P.container);
  add('tool-crib', -14, -11, 18.1, 20, 3.2, 4.6, red, P.container, { notIn: 'bazookarp' });
  add('drill-guard', -7, -5.4, 24, 26, 3.2, 4.65, white, SURF.casing);
  add('hose-box', 5.4, 7, 17, 20, 3.2, 4.6, gold, P.container);
  add('valve-screen', -10, -8.5, 37, 40, 3.2, 4.7, white, P.hazard);
  add('supply-stack', 5, 8, 39, 41, 3.2, 4.7, red, P.container);
  add('pit-baffle', -10, -6, 6, 9, 3.2, 5.8, white, P.hazard, { roof: true, ...face(6, [1, 0, 0]) });
  add('pit-step', -6, -4, 6, 9, 3.2, 4.35, gold);
  add('pump-screen', -42, -38, 7, 9, 0, 2.5, red, SURF.casing, { roof: true, ...face(9, [0, 0, -s]) });
  add('locker', -11, -7, 28, 31, 3.2, 4.65, gold, P.container, face(9, [0, 0, -s]));
  add('drill-shed', 5, 10, 25, 31, 3.2, 6.8, white, SURF.casing, { roof: true, noPaint: [[0, 0, 1], [0, 0, -1], [1, 0, 0]], ...face(6, [-1, 0, 0]) });
  add('lift-screen', 6, 8, 9, 13, 3.2, 4.55, red, P.hazard);
  // Fixed inclines remain usable while the lifts are away.
  single.push(ramp('cargo-slope', [10, 3.2, s * 16.5], [18, 6.4, s * 16.5], 6, P.gangdeck));
  add('ferry-stop', 24, 30, 12, 16, 6.4, 9, red, P.hullpaint, face(9, [0, 0, -s]));
  single.push(ramp('ferry-loading', [18, 6.4, s * 14], [24, 9, s * 14], 4, P.gangdeck));
}
export const LAYOUT = {
  id: 'breakwater',
  continuousFloors: [SURF.plate, SURF.tread, P.gangdeck],
  water: 'marina',
  lateral: true,
  recoveryPoint: { x: 0, y: 3.2, z: 0 },
  bounds: { minX: -59, maxX: 57, minZ: -60, maxZ: 60 },
  spawnPads: [
    [-46, 6.4, -53],
    [-46, 6.4, 53],
  ],
  spawnBarrier: 4.2,
  decor: {
    lamps: [],
    palms: [],
    flags: [
      [-53, 6.4, -57],
      [-42.6, 6.4, -57],
    ],
  },
  boss: { floorY: 3.2 },
  intro: { from: [33, 20.2, -16], lookFrom: [-8, 5.2, 0], toBack: 3.4 },
  art: { from: [-14, 18.2, -29], look: [22, 9.8, 1], fov: 65 },
  single,
  half: [],
  rigLifts: {
    decks: [
      // Pair the two sides on each tier. The pumps start on the opposite
      // stroke to the cargo lifts, giving each side a low dock at kickoff.
      ...[-1, 1].map((s) => ({ from: [15, 3.2, 7 * s], to: [15, 6.4, 7 * s], width: 6, depth: 6, travel: 1.5, wait: 2, reversed: s > 0 })),
      ...[-1, 1].map((s) => ({ from: [-28, 0, 8 * s], to: [-28, 3.2, 8 * s], width: 10, depth: 6, travel: 1.5, wait: 2, reversed: s < 0 })),
      { from: [27, 9, -9], to: [27, 9, 9], width: 6, depth: 6, travel: 5, wait: 1.75, grate: true },
    ],
    // The inner edges clear the shuttle at x=24 and the zone at x=6.
    crane: {
      bays: [[21, 6.4, 0], [9, 3.2, 0]],
      width: 5.2, depth: 3, height: 2.8, railY: 20.4, clearance: 13.2,
      warn: 1.5, vertical: 3.5, rest: 5, traverse: 3.5,
    },
  },
  zones: { center: [zone(0, 0, 12, 11, 3.2)], side: zone(0, -21, 10, 10, 3.2) },
  tower: {
    lateral: true,
    path: [
      [0, 0],
      [0, 12],
      [3, 12],
      [3, 22],
      [-20, 22],
      [-44, 22],
    ],
    checkpoints: [0.34, 0.71],
  },
  bazookarp: {
    lateral: true,
    start: [0, 3.2, 0],
    weirs: [{ at: [-17, 3.2, 21], yaw: -90 }],
    gate: { at: [-30.5, 6.4, 44], yaw: 0, entrances: 3 },
    // D34. Each shortcut family is tested against the cumulative shortest
    // carrier distances. Neither end can bypass a checkpoint.
    carrierField: {
      tolerate: [
        { name: 'cargo lip to rotary', from: { x: [17, 24], y: [5.9, 8.2], z: [-13, 13] }, to: { x: [5, 12], y: [3.2, 4.7], z: [-12, 12] }, maxLen: 15 },
        { name: 'supply link corners', from: { x: [-26, -16], z: [-18, 18] }, to: { x: [-22, -7], z: [-18, 18] }, maxLen: 12 },
        { name: 'junction to loading incline', from: { x: [-12, -6], z: [-34, 34] }, to: { x: [-21, -18], z: [-35, 35] }, maxLen: 12 },
      ],
    },
    // A carried fish has to come back through mid instead of cutting directly
    // between the two bases along the back of the pump basin.
    carrierBlock: [{ ...zone(-34, 1.5, 42, 3), y0: -2, y1: 10 }],
    freeZones: [
      {
        ...zone(-48, 53, 12, 12),
        y0: 6.1,
        y1: 40,
        signs: [
          [-51, 48.5, 180],
          [-53.5, 48, 90],
          [-53.5, 55, 90],
          [-43, 47.5, 180],
        ],
      },
    ],
  },
};
