// Air conditioning, sun shades and illuminated shop blades make the
// apartment side legible from the court, even above the construction screens.
const slate = '#333546',
  mint = '#69bdb2',
  ivory = '#e2d9c5',
  orange = '#f2754d';
const half = Math.PI / 2;
export function estate(B, { width: w, floors, wall }) {
  const accent = wall === '#555767' ? orange : mint;
  for (let j = 1; j < floors; j += 2) {
    const y = 5.55 + j * 3;
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 1.58);
      B.box('metal', slate, 1.6, 0.14, 0.81, x, y - 0.91, 0.49);
      B.box('paint', ivory, 1.33, 0.78, 0.57, x, y - 0.46, 0.45);
      B.decal('grille', 0.65, 0.65, x - 0.18, y - 0.46, 0.752, { tint: slate });
      B.decal('badge', 0.34, 0.13, x + 0.36, y - 0.38, 0.75);
      B.tube(
        'metal',
        ivory,
        [
          [x + 0.6 * side, y - 0.43, 0.55],
          [x + 1.04 * side, y - 0.43, 0.55],
          [x + 1.04 * side, y + 1.46, 0.53],
        ],
        0.046,
        { radial: 5 }
      );
    }
    for (let k = -3; k <= 3; k++) B.box('paint', k % 2 ? accent : ivory, 0.52, 0.074, 0.96, k * 0.52, y + 0.94, 0.62, { rx: 0.28, r: 0 });
  }
  const x = w / 2 - 0.32;
  B.box('metal', slate, 0.18, 4.57, 1.3, x, 10.2, 0.8);
  for (let i = 0; i < 4; i++) {
    const y = 8.61 + 1.05 * i;
    B.box('paint', i % 2 ? accent : ivory, 0.26, 1, 0.97, x, y, 0.9);
    for (const side of [-1, 1]) B.decal('stk' + (3 * i + 1), 0.85, 0.85, x + side * 0.143, y, 0.91, { ry: half * side, glow: 1.1 });
  }
}

export function platform(D) {
  D.eelCanopy = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      // Steel canopy along the back of each launch roof. Its supports sit
      // against the backstop and the two reflecting stripes mark the exits.
      for (const x of [-7.75, -5, 5, 7.75]) {
        B.box('metal', slate, 0.2, 3.24, 0.17, x, 1.62, 0.04);
        B.box('metal', slate, 0.15, 1.19, 0.15, x, 2.75, 0.46, { rx: 0.83 });
        for (let i = 0; i < 5; i++) B.box('paint', i % 2 ? ivory : orange, 0.22, 0.125, 0.18, x, 0.44 + i * 0.125, 0.061);
      }
      B.box('metal', slate, 16.14, 0.19, 1.41, 0, 3.17, 0.41);
      for (let j = -31; j <= 31; j++) B.box('metal', j % 2 ? mint : '#37727b', 0.246, 0.072, 1.41, j * 0.25, 3.31, 0.41, { r: 0 });
      for (const x of [-6, -2, 2, 6]) B.box('glow', '#ffe4a3', 2.81, 0.07, 0.085, x, 3.06, 0.95);
      for (const s of [-1, 1]) {
        const x = s * 6.6;
        B.box('paint', slate, 1.63, 1.23, 0.092, x, 1.89, 0.1);
        for (let i = 0; i < 3; i++) B.decal('pst' + (s > 0 ? 4 + i : 9 + i), 0.48, 0.84, x + (i - 1) * 0.51, 1.95, 0.153);
      }
    },
  };
  // A bank of wired glass with narrow timber lights under the eaves.
  D.eelSash = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      B.top.scale({ x: 1, y: 1, z: 0.39 });  // Shallow relief against the wall collider.
      const n = Math.ceil(w / 1.15),
        l = (w - 0.22) / n;
      B.box('wood', slate, w, 1.44, 0.102, 0, 1.11, 0);
      B.box('metal', '#75685e', w, 0.12, 0.26, 0, 0.38, 0.046);
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * l;
        B.box('gloss', i % 3 === 0 ? '#cf9a5a' : '#497384', l - 0.08, 1.29, 0.066, x, 1.11, 0.048);
        B.box('wood', slate, 0.045, 1.36, 0.061, x, 1.11, 0.074, { r: 0 });
        for (const y of [0.71, 1.49]) B.box('wood', slate, l, 0.044, 0.045, x, y, 0.089, { r: 0 });
        if (i % 3 === 1) B.decal('pst' + (i % 12), 0.34, 0.55, x + 0.21, 1.09, 0.121, { rz: 0.07 });
      }
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.06);
        B.cyl('metal', slate, 0.08, 1.92, x, 0.98, 0.116);
        for (const y of [0.24, 1.13, 1.79]) B.cyl('paint', ivory, 0.091, 0.06, x, y, 0.117);
      }
    },
  };
  D.eelSignal = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      B.top.scale({ x: 1, y: 1, z: 0.38 });  // Shallow relief against the wall collider.
      B.box('metal', slate, w, 0.12, 0.14, 0, 0.16, 0.07);
      B.box('paint', orange, w, 0.08, 0.12, 0, 0.36, 0.07);
      for (let j = 0; j < Math.round(w / 2); j++) {
        const x = ((j + 0.5) * w) / Math.round(w / 2) - w / 2;
        for (const dx of [-0.67, 0.67]) {
          B.box('metal', slate, 0.075, 0.38, 0.18, x + dx, 0.25, 0.071);
          B.box('glow', ivory, 0.09, 0.04, 0.04, x + dx, 0.27, 0.164);
        }
        B.box('metal', slate, 0.92, 0.31, 0.16, x, 0.26, 0.09);
        B.decal('lb' + (j % 16), 0.79, 0.22, x, 0.26, 0.177);
      }
    },
  };
}
