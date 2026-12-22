// Shared stage dimensions. Distances in metres. Alpha is at negative Z.
import { B, R, PATTERN as P } from '../mapkit.js';

export const face = (id, n = [0, 0, -1]) => ({ mural: [{ id, n }] });
export const top = (id) => face(id, [0, 1, 0]);
export const zone = (x, z, w, d, y = 0) => ({
  poly: [
    [x - w / 2, z - d / 2],
    [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2],
    [x - w / 2, z + d / 2],
  ],
  y0: y - 0.25,
  y1: y + 0.25,
});
export const prop = (type, x, y, z, rotY = 0, opts = {}) => ({ type, pos: [x, y, z], rotY, ...opts });
export const block = (tag, x0, x1, z0, z1, y0, y1, color, pattern, extras) => B(x0, x1, y0, y1, z0, z1, { tag, color, pattern, ...extras });
export const ramp = (tag, low, high, width, pattern = P.treads, extras) => R(low, high, width, { tag, pattern, color: '#ccc5b9', ...extras });

// The pad, its two side drops and 8 m exit stair. The goal sits on the apron below, never in the barrier.
export function base(x, z, color, stair) {
  return [
    block('launch', x - 8, x + 8, z - 6, z + 5, 0, 2.25, color, P.metalpanel),
    block('pad', x - 8, x + 8, z - 6, z + 5, 2.25, 2.4, '#e9e6d9', P.spawn),
    block('backstop', x - 8, x + 8, z - 6, z - 5.5, 2.4, 5.45, color, P.render, { roof: true, ...face(4, [0, 0, 1]) }),
    ...[-1, 1].map((s) =>
      block('exit-splitter', x + s * 4.25 - 0.75, x + s * 4.25 + 0.75, z + 4.5, z + 12, 0, 4.1, color, P.metalpanel, {
        roof: true,
        ...face(1, [0, 0, 1]),
      })
    ),
    ramp('exit', [x, 0, z + 13], [x, 2.4, z + 5], 7, stair),
  ];
}
export function ends(x, z, wx, wz, gx, gz, pond, { padY = 2.4, gateY = 0 } = {}) {
  return {
    spawnPads: [
      [x, padY, z],
      [-x, padY, -z],
    ],
    spawnBarrier: 4.2,
    decor: {
      lamps: [],
      palms: [],
      flags: [
        [x - 7, padY, z - 4.6],
        [x + 7, padY, z - 4.6],
      ],
    },
    boss: { floorY: 0 },
    bazookarp: {
      start: [0, pond, 0],
      weirs: [{ at: [wx, 0, wz], yaw: 0 }],
      gate: { at: [gx, gateY, gz], yaw: 0 },
      freeZones: [
        {
          ...zone(-x, -z + 0.5, 16, 11),
          y0: padY - 0.3,
          y1: 40,
          signs: [
            [-x - 5.6, -z - 4.6, 180],
            [-x + 5.6, -z - 4.6, 180],
          ],
        },
      ],
    },
  };
}

// One-way drops. Keep the top paintable without giving swimmers a way back up the fascia.
export const drop = {
  noPaint: [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ],
};
