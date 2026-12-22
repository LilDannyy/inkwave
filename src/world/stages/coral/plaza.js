// Street furniture for the sunken shopping district. Local storefronts face +Z.
const teal = '#218785',
  ink = '#233246',
  cream = '#fff6db',
  orange = '#ff9046';
export function plazaProps(D) {
  D.coralWheel = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.aoBase = null;
      for (const z of [-1.8, 1.8]) {
        for (const x of [-10, 10])
          B.tube(
            'metal',
            cream,
            [
              [x, 0, z * 2],
              [0, 22, z],
            ],
            0.55
          );
        for (const r of [15, 16]) B.tor('paint', r === 15 ? orange : cream, r, 0.18, 0, 22, z, { ts: 64 });
        for (let i = 0; i < 20; i++) {
          const a = (i * Math.PI) / 10,
            x = Math.cos(a) * 16,
            y = 22 + Math.sin(a) * 16;
          B.tube(
            'metal',
            cream,
            [
              [0, 22, z],
              [x, y, z],
            ],
            0.075
          );
          if (z < 0) continue;
          const c = [orange, teal, '#df5363', '#fabd40'][i % 4];
          B.box('paint', c, 0.22, 1.25, 0.22, x, y - 0.6, 0);
          B.box('paint', c, 2.6, 2.6, 3, x, y - 2, 0, { r: 0.42 });
          B.box('gloss', ink, 2.68, 1.35, 3.07, x, y - 1.88, 0);
          B.box('glow', cream, 2.5, 0.12, 3.1, x, y - 2.68, 0);
        }
      }
      B.cyl('paint', teal, 2.8, 5, 0, 22, 0, { rx: Math.PI / 2, seg: 24 });
    },
  };
  D.coralCar = {
    variants: 1,
    mount: 'ground',
    build(B) {
      const paint = '#294456';
      for (const x of [-1, 1]) {
        B.box('paint', cream, 0.09, 0.012, 5.8, x * 1.55, 0.01, 0);
        for (const z of [-1, 1]) {
          B.cyl('rubber', ink, 0.38, 0.27, x * 0.91, 0.4, z * 1.49, { rz: Math.PI / 2, seg: 16 });
          B.cyl('metal', '#bcc2c6', 0.23, 0.29, x * 0.91, 0.4, z * 1.49, { rz: Math.PI / 2 });
          B.box('glow', z < 0 ? '#f1654c' : cream, 0.42, 0.19, 0.08, x * 0.66, 0.77, z * 2.21);
        }
      }
      B.box('gloss', paint, 2.02, 0.69, 4.46, 0, 0.79, 0, { r: 0.18 });
      B.box('gloss', '#162a38', 1.85, 0.72, 2.86, 0, 1.41, -0.37, { r: 0.21 });
      B.box('paint', paint, 1.82, 0.16, 2.64, 0, 1.78, -0.37, { r: 0.07 });
      for (const z of [-1.56, -0.42, 0.83]) B.box('paint', paint, 1.89, 0.74, 0.1, 0, 1.41, z);
      B.box('paint', cream, 0.54, 0.16, 0.08, 0, 0.54, 2.25);
      B.col(-1, 0, -2.2, 1, 1.82, 2.2);
    },
  };
  D.coralCounter = {
    variants: 1,
    mount: 'ground',
    build(B) {
      B.box('wood', '#ac754c', 5, 0.89, 0.64, 0, 0.445, 0);
      B.box('paint', cream, 5.12, 0.1, 0.84, 0, 0.94, 0);
      B.col(-2.5, 0, -0.32, 2.5, 1, 0.32);
      // A translucent blue bell and a ring of curled tentacles behind the bar.
      B.sph('gloss', '#63dad0', 0.52, -0.72, 1.51, -0.43, { sy: 0.91 });
      for (let i = -2; i <= 2; i++) {
        const x = -0.72 + i * 0.17;
        B.tube(
          'paint',
          '#4bbcb9',
          [
            [x, 1.4, -0.4],
            [x, 1.1, -0.2],
            [x + 0.07, 1.06, -0.06],
          ],
          0.065
        );
      }
      for (const x of [-0.9, -0.54]) B.sph('paint', ink, 0.06, x, 1.49, 0.06, { sy: 1.5 });
      for (let i = 0; i < 5; i++) {
        B.cyl('paint', i % 2 ? orange : cream, 0.115, 0.32, 0.7 + 0.34 * i, 1.15, 0);
        B.cyl('paint', teal, 0.123, 0.045, 0.7 + 0.34 * i, 1.31, 0);
      }
    },
  };
  D.coralWire = {
    variants: 1,
    mount: 'ground',
    build(B) {
      for (const y of [0.08, 0.32]) B.box('metal', ink, 8, 0.025, 0.025, 0, y, 0);
      for (let i = -4; i <= 4; i += 0.4) for (const s of [-1, 1]) B.box('metal', ink, 0.025, 0.23, 0.025, i, 0.32, 0, { rz: s * 0.65 });
    },
  };
}
