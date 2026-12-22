// Tidal apron below the painted rim. A fender, its backing plate, through
// rods, saddles and a long low return pipe are visible from the lower run.
const steel = '#33485c',
  iron = '#252836',
  red = '#bd4c36',
  amber = '#f9b53e',
  white = '#e6e3cd';
const Q = Math.PI / 2;
export function decks(D) {
  D.rigService = {
    variants: 1,
    mount: 'wall',
    build(B, { w, h }) {
      B.aoBase = null;
      const bays = Math.max(1, Math.round(w / 3.6));
      for (const dy of [0.32, 0.69]) {
        B.cyl('paint', dy < 0.5 ? red : steel, 0.134, w, 0, dy, 0.123, { rz: Q, seg: 8 });
      }
      for (let i = 0; i < bays; i++) {
        const x = w * ((i + 0.5) / bays - 0.5);
        B.box('paint', steel, 0.58, h, 0.19, x, h / 2, 0);
        for (const j of [-1, 1]) {
          B.box('metal', iron, 0.07, h, 0.12, x + j * 0.24, h / 2, 0.126);
          for (const y of [0.32, 0.69]) B.cyl('metal', white, 0.16, 0.082, x + j * 0.41, y, 0.126, { rz: Q, seg: 8 });
          for (const y of [1.07, h - 0.35]) B.cyl('metal', white, 0.045, 0.065, x + j * 0.24, y, 0.19, { rx: Q, seg: 6 });
        }
        B.box('rubber', iron, 0.32, h - 1.1, 0.28, x, h / 2 + 0.39, 0.2);
        for (const y of [1.17, h - 0.43]) B.box('paint', amber, 0.34, 0.13, 0.29, x, y, 0.206);
        B.box('glow', white, 0.22, 0.085, 0.075, x, h - 0.2, 0.32);
        if (i % 3 === 1) B.decal('gauge', 0.39, 1.34, x - 0.84, 1.66, 0.028);
      }
    },
  };
  D.rigHatch = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      B.box('paint', steel, 2.16, 2.86, 0.072, 0, 1.43, 0.01);
      B.box('paint', '#72a6aa', 1.85, 2.62, 0.075, 0, 1.39, 0.066);
      for (const [r, c, z] of [
        [0.47, steel, 0.125],
        [0.4, white, 0.16],
        [0.33, '#254557', 0.19],
      ])
        B.cyl('paint', c, r, 0.07, 0, 1.91, z, { rx: Q, seg: 20 });
      for (let i = 0; i < 10; i++)
        B.cyl('metal', iron, 0.032, 0.056, 0.369 * Math.cos((i * Math.PI) / 5), 1.91 + 0.369 * Math.sin((i * Math.PI) / 5), 0.2, { rx: Q, seg: 6 });
      for (const y of [0.48, 1.4, 2.32]) B.box('metal', white, 0.28, 0.13, 0.088, -0.88, y, 0.119);
      B.box('paint', amber, 0.39, 0.081, 0.127, 0.64, 1.17, 0.146);
      B.decal('stencil', 0.7, 0.35, -0.18, 0.82, 0.117);
      for (let i = 0; i < 4; i++) B.box('metal', steel, 1.22, 0.049, 0.059, 0, 0.24 + i * 0.072, 0.12);
      B.box('metal', iron, 2.4, 0.18, 0.56, 0, 2.84, 0.19);
      B.box('glow', '#ffe19c', 1.4, 0.07, 0.14, 0, 2.74, 0.315);
    },
  };
  // Alternating web plates and diaphragms along the exposed cargo sill.
  D.rigWeb = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      const count = Math.round(w / 2.1),
        pitch = w / count;
      for (const y of [-0.2, -2.06]) B.box('paint', steel, w, 0.19, 0.15, 0, y, 0.065);
      for (let j = 0; j < count; j++) {
        const x = w * ((j + 0.5) / count - 0.5);
        B.box('paint', red, 0.19, 1.89, 0.135, x - pitch / 2 + 0.1, -1.1, 0.06);
        B.box('paint', red, Math.hypot(pitch - 0.2, 1.76), 0.15, 0.145, x + 0.08, -1.1, 0.059, {
          rz: (j % 2 ? 1 : -1) * Math.atan2(1.76, pitch - 0.2),
        });
        for (const y of [-0.34, -1.9]) {
          B.box('metal', steel, 0.38, 0.31, 0.08, x - pitch / 2 + 0.14, y, 0.14);
          for (const dx of [0.05, 0.24]) B.cyl('metal', white, 0.04, 0.03, x - pitch / 2 + dx, y, 0.19, { rx: Q, seg: 6 });
        }
        if (j % 2) B.box('glow', '#ffd687', 0.45, 0.083, 0.12, x, -0.24, 0.145);
      }
    },
  };
  D.rigApron = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      const bays = Math.ceil(w / 2.75);
      B.box('metal', steel, w, 0.18, 0.11, 0, -0.11, 0);
      B.box('paint', red, w, 0.17, 0.16, 0, -0.71, 0);
      B.cyl('metal', '#878787', 0.1, w, 0, -0.43, 0.05, { seg: 8, rz: Q });
      for (let i = 0; i < bays; i++) {
        const x = ((i + 0.5) / bays - 0.5) * w;
        B.box('metal', iron, 0.24, 0.81, 0.23, x, -0.44, 0.07);
        B.box('paint', amber, 0.27, 0.21, 0.24, x, -0.16, 0.08);
        B.box('glow', white, 0.16, 0.067, 0.034, x, -0.17, 0.208);
        for (const s of [-1, 1]) {
          B.cyl('metal', amber, 0.135, 0.095, x + s * 0.31, -0.43, 0.062, { rz: Q, seg: 8 });
          B.box('metal', steel, 0.11, 0.78, 0.12, x + s * 0.33, -0.47, 0.02, { rz: s * 0.86 });
        }
      }
    },
  };
  D.rigOps = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      // Dispatch canopy behind the pad. Shielded lamps light each bay.
      B.box('paint', iron, w, 0.28, 0.92, 0, 3.14, 0.19);
      B.box('paint', red, w, 0.13, 0.95, 0, 3.33, 0.19);
      for (const s of [-1, 1]) {
        const x = s * (w / 2 - 0.23);
        B.box('metal', steel, 0.37, 3.14, 0.37, x, 1.57, 0);
        for (let j = 0; j < 7; j++) B.box('paint', j % 2 ? iron : amber, 0.39, 0.17, 0.39, x, 0.29 + j * 0.17, 0);
        B.box('glow', white, 0.53, 0.27, 0.23, x, 2.65, 0.22);
        B.box('metal', steel, 0.64, 0.075, 0.29, x, 2.82, 0.22);
      }
      for (let i = 0; i < 5; i++) {
        const x = ((i - 2) * (w - 1.1)) / 5;
        B.box('metal', steel, 0.26, 0.49, 0.58, x, 2.92, 0.21, { rx: -0.6 });
        B.box('glow', '#ffdc96', 0.72, 0.09, 0.12, x, 2.97, 0.53);
      }
      railTop(B, w);
    },
  };
}

function railTop(B, w) {
  for (const y of [3.9, 4.39]) B.box('paint', amber, w, 0.069, 0.073, 0, y, 0, { r: 0 });
  for (let j = 0; j <= 10; j++) B.box('metal', steel, 0.072, 1.03, 0.07, w * (j / 10 - 0.5), 3.9, 0, { r: 0 });
}
