// Decorative steelwork. Local +Z looks out from a facade. None of these
// fittings adds collision to the route or participates in the lift simulation.
const iron = '#263649',
  rust = '#bb4931',
  amber = '#ffb620',
  enamel = '#e6e4d7',
  sea = '#2d777e';
const sides = [-1, 1];
const half = Math.PI / 2;

function rail(B, x, y, z, w) {
  for (const dy of [0.47, 0.98]) B.box('paint', amber, w, 0.064, 0.07, x, y + dy, z, { r: 0 });
  const bays = Math.ceil(w / 1.5);
  for (let i = 0; i <= bays; i++) B.box('metal', iron, 0.07, 1, 0.07, x + w * (i / bays - 0.5), y + 0.5, z, { r: 0 });
}

export function craneWorks(B) {
  // Catwalk, windscreen seals, counterweight fins and cable drums.
  for (const s of sides) {
    B.push(1.4, 0, s * 2.42, s < 0 ? Math.PI : 0);
    B.box('metal', iron, 8.4, 0.2, 1, 0, 8.74, 0);
    rail(B, 0, 8.8, 0.4, 8.3);
    for (let i = -3; i <= 3; i++) {
      B.box('metal', iron, 0.11, 1, 1.17, i, 8.32, -0.01, { rx: -0.71, r: 0 });
      if (i % 2) B.box('glow', enamel, 0.6, 0.12, 0.12, i, 8.73, 0.52);
    }
    B.decal('hazard', 6.8, 0.42, 0, 6.64, -0.403);
    B.pop();
    for (const x of [-2.5, -1, 0.5]) B.box('metal', iron, 0.12, 1.64, 0.14, x, 10, s * 1.84);
    if (s > 0) for (let i = 0; i < 5; i++) B.box('paint', rust, 0.48, 1.85, 3.86, 2.2 + i * 0.61, 9.78, 0, { r: 0.04 });
    for (const x of [-32, -18, 3]) {
      B.cyl('metal', iron, 0.64, 0.36, x, 12.85, s, { rx: half });
      B.cyl('paint', rust, 0.47, 0.39, x, 12.85, s, { rx: half });
      B.cyl('metal', enamel, 0.19, 0.48, x, 12.85, s, { rx: half });
    }
    for (const y of [11.76, 13.88]) B.box('metal', iron, 42.1, 0.11, 0.17, -14, y, s, { r: 0 });
    for (let k = 0; k < 3; k++) B.box('paint', enamel, 0.48, 0.35, 0.4, -34.66 + 0.88 * k, 13.61, s);
    B.box('metal', iron, 0.25, 1.44, 0.25, -34.85, 12.75, s);
    B.box('glow', '#ffdb91', 0.76, 0.36, 0.49, -34.7, 11.68, s, { rx: s * 0.3 });
  }
  B.box('paint', iron, 3.55, 0.24, 4.08, -1, 11.11, 0);
  for (const x of [-2, 0, 2, 4]) B.box('metal', iron, 0.22, 1.42, 2.3, x, 11.36, 0);
  for (let i = 0; i < 6; i++) B.cyl('metal', iron, 1.88, 0.09, 0, 3 + i * 0.62, 0);
  B.cyl('paint', amber, 2.1, 0.29, 0, 6.16, 0);
}

export function wheel(B, x, y) {
  B.cyl('metal', iron, 0.34, 0.3, x, y, 0.15, { rx: half });
  B.cyl('paint', enamel, 0.25, 0.06, x, y, 0.31, { rx: half });
  B.tor('paint', rust, 0.39, 0.062, x, y, 0.41);
  for (let i = 0; i < 3; i++) B.box('paint', rust, 0.76, 0.055, 0.07, x, y, 0.41, { rz: (i * Math.PI) / 3 });
  B.cyl('metal', iron, 0.095, 0.19, x, y, 0.42, { rx: half, seg: 6 });
}

// Separate prop parts let the drum travel along the jib and the four ropes
// pay out without scaling the box, its markings or the spreader.
function travellingGear(D) {
  D.saltTrolley = {
    mount: 'ground', variants: 1,
    build(B, { width }) {
      B.aoBase = null;
      B.box('paint', iron, width, 0.38, 2.7, 0, 0.16, 0);
      for (const s of sides) {
        B.box('paint', amber, width - 0.2, 0.44, 0.18, 0, 0.17, s * 1.36);
        for (const x of [-2, 2]) {
          B.cyl('metal', iron, 0.35, 0.37, x, 0.5, 1.22 * s, { rx: half });
          B.cyl('paint', rust, 0.2, 0.41, x, 0.5, 1.22 * s, { rx: half });
        }
      }
    },
  };
  D.saltCables = {
    mount: 'ground', variants: 1,
    build(B, { width }) {
      B.aoBase = null;
      for (const s of sides) for (const end of sides)
        B.cyl('metal', iron, 0.055, 1, end * (width / 2 - 0.55), 0.5, s, { seg: 8 });
    },
  };
  D.saltLoad = {
    mount: 'ground', variants: 1,
    build(B, { width: w, depth: d, height: h }) {
      B.aoBase = null;
      B.box('paint', '#258b92', w - 0.1, h - 0.2, d - 0.18, 0, 0, 0);
      for (const s of sides) {
        B.box('metal', iron, w, 0.16, d, 0, (h / 2 - 0.08) * s, 0);
        B.box('paint', amber, 0.35, 0.18, d - 0.1, s * (w / 2 - 0.55), h / 2 + 0.08, 0);
        B.push(0, 0, s * d / 2, s < 0 ? Math.PI : 0);
        for (let i = -5; i <= 5; i++) B.box('paint', '#59babb', 0.14, h - 0.32, 0.1, i * 0.4, 0, -0.06);
        B.box('paint', iron, 3.14, 1.21, 0.083, 0, 0, 0.03);
        B.decal('stencil', 2.83, 1.09, 0, 0, 0.08, { tint: enamel });
        for (const end of sides) {
          B.box('metal', iron, 0.18, h - 0.31, 0.11, (w / 2 - 0.17) * end, 0, -0.03);
          for (const y of sides) B.box('paint', amber, 0.43, 0.19, 0.15, (w / 2 - 0.29) * end, y * 1.11, 0);
        }
        B.pop();
        B.push(s * w / 2, 0, 0, s * half);
        for (const x of [-1, -0.32, 0.32, 1]) B.cyl('metal', enamel, 0.036, h - 0.4, x, 0, -0.01);
        for (const y of [-0.88, 0.88]) B.decal('hazard', d - 0.2, 0.24, 0, y, 0.04);
        B.pop();
      }
    },
  };
  D.saltWarning = {
    mount: 'ground', variants: 1,
    build(B, { width: w, depth: d }) {
      B.aoBase = null;
      for (const s of sides) {
        B.box('glow', '#ffb014', 0.14, 0.022, d, s * w / 2, 0.035, 0, { r: 0 });
        for (let i = -6; i <= 6; i++)
          B.box('glow', '#ffb014', 0.25, 0.022, 0.43, i * 0.4, 0.035, s * d / 2, { ry: 0.48, r: 0 });
      }
    },
  };
}

export function equipment(D) {
  travellingGear(D);
  D.rigShed = {
    mount: 'wall',
    variants: 1,
    build(B) {
      B.aoBase = null;
      for (const s of sides) {
        B.push(0, 0, 3 * s, s < 0 ? Math.PI : 0);
        B.box('metal', iron, 5.25, 0.25, 0.34, 0, 3.5, 0.06);
        B.box('glow', '#ffedaf', 2.6, 0.075, 0.12, 0, 3.34, 0.14);
        B.box('paint', sea, 2.32, 2.91, 0.11, 0.28, 1.46, 0.04);
        for (let j = 0; j < 13; j++) B.box('metal', '#7995a1', 2.23, 0.138, 0.052, 0.28, 0.36 + j * 0.192, 0.105, { r: 0 });
        B.decal('hazard', 2.25, 0.21, 0.28, 0.14, 0.118);
        for (const x of [-2.46, -1.51, 2.4]) {
          B.cyl('paint', x > 0 ? rust : amber, 0.145, 3.38, x, 1.69, 0.04);
          for (const y of [0.25, 1.9, 3.05]) B.cyl('metal', iron, 0.2, 0.13, x, y, 0.04);
        }
        wheel(B, -1.51, 1.23);
        B.decal('gauge', 0.32, 1.32, 1.89, 1.7, 0.027);
        B.decal('dia2', 0.54, 0.54, -2, 2.53, 0.024);
        B.pop();
      }
      B.box('metal', iron, 5.32, 0.17, 6.32, 0, 3.66, 0);
      rail(B, 0, 3.75, -3.02, 4.96);
    },
  };
  D.rigLiftBay = {
    mount: 'wall',
    variants: 1,
    build(B) {
      B.aoBase = null;
      B.box('metal', iron, 5.8, 2.09, 0.08, 0, 1.01, 0);
      for (let i = -4; i <= 4; i++) B.box('paint', sea, 0.56, 1.94, 0.08, i * 0.59, 1, 0.06, { r: 0 });
      for (const s of sides) {
        B.box('metal', '#969ea0', 0.21, 2.28, 0.08, s * 2.71, 1.14, 0.08);
        B.decal('hazard', 1.9, 0.29, s * 2.27, 1.02, 0.12, { rz: half });
        for (let i = 0; i < 2; i++) B.box('glow', '#ffd868', 0.89, 0.17, 0.03, s * 0.35, 0.55 + i * 0.57, 0.11, { rz: -s * 0.58 });
      }
    },
  };
  D.rigAnnex = {
    mount: 'ground',
    variants: 1,
    build(B) {
      B.aoBase = null;
      // Outboard compressor platform, braced down to the waterline.
      for (const s of sides) {
        for (const x of [-10, 0, 10]) {
          B.cyl('metal', iron, 0.78, 11, x, 4.5, s * 4);
          for (const y of [3, 8.3]) B.cyl('paint', amber, 0.82, 0.46, x, y, s * 4);
          if (x) B.box('paint', rust, 12.25, 0.48, 0.4, x / 2, 5.82, s * 4, { rz: -Math.sign(x) * 0.61 });
        }

        rail(B, 0, 10.42, s * 5, 22.7);
        for (const j of [0, 1, 2]) {
          const x = s * (7 + 1.42 * j),
            h = 12 + 3 * j;
          B.cyl('metal', iron, 0.56, h, x, 10 + h / 2, 0);
          for (let k = 0; k < 4; k++) B.cyl('paint', k % 2 ? rust : enamel, 0.58, 1.2, x, 10 + h - 0.6 - k * 1.2, 0);
          B.blink('#ff4618', x, 10.12 + h, 0);
        }
      }
      B.box('paint', rust, 23, 0.83, 10.3, 0, 10, 0);
      for (let j = 0; j < 3; j++) {
        const y = 11.92 + 3 * j;
        B.box('paint', j === 1 ? rust : enamel, 11, 3, 7, 0, y, 0);
        B.box('paint', iron, 11.3, 0.24, 7.4, 0, y + 1.42, 0);
        for (let k = -4; k <= 4; k++) B.box('gloss', k === j ? '#ecac5b' : '#326177', 1.02, 1.32, 0.1, k * 1.14, y + 0.14, 3.51);
      }
      B.cyl('metal', iron, 0.12, 8, 1, 23, 0);
      for (let i = 0; i < 4; i++) B.box('metal', enamel, 3 - i * 0.5, 0.11, 0.18, 1, 24 + i * 0.83, 0);
      B.flag(1, 26.8, 0, { color: rust });
    },
  };
}
