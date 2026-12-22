// Pressed panels along the skate court, small roller doors under the
// gallery and a bolted steel frame beneath each section of the catwalk.
const black = '#292939',
  steel = '#5a717f',
  enamel = '#e7d9bf',
  red = '#d76c4f';
const Q = Math.PI / 2;

export function court(D) {
  D.eelBay = {
    mount: 'wall',
    variants: 1,
    build(B, { w }) {
      B.aoBase = null;
      B.top.scale({ x: 1, y: 1, z: 0.4 });  // Shallow relief against the wall collider.
      const bays = Math.round(w / 2.9),
        pitch = w / bays;
      for (let i = 0; i < bays; i++) {
        const x = pitch * (i + 0.5) - w / 2;
        // Raised shutters leave a full-width climbing strip on the masonry.
        if (i % 3 !== 1) {
          B.box('metal', black, pitch, 0.22, 0.22, x, 2.18, 0.08);
          B.box('paint', enamel, pitch - 0.22, 0.055, 0.07, x, 2.11, 0.2);
          B.box('metal', steel, 0.09, 2.08, 0.12, x - pitch / 2 + 0.06, 1.04, 0.035);
          continue;
        }
        B.box('metal', black, pitch - 0.09, 2.17, 0.079, x, 1.13, 0.025);
        for (let j = 0; j < 14; j++)
          B.box('metal', i % 2 ? '#498186' : steel, pitch - 0.3, 0.133, 0.07, x, 0.18 + j * 0.143, 0.08, { rx: 0.18, r: 0 });
        B.box('paint', black, pitch - 0.36, 0.14, 0.09, x, 0.18, 0.104);
        B.box('metal', enamel, 0.48, 0.065, 0.12, x, 0.34, 0.13);
        B.box('metal', black, pitch, 0.16, 0.25, x, 2.21, 0.08);
        B.decal('lb' + ((i + 2) % 16), 0.68, 0.17, x, 1.79, 0.129);
        if (i % 2 === 0) B.decal('tag', 1.36, 0.58, x - 0.1, 0.94, 0.137, { rz: 0.11, tint: enamel });
        else B.decal('pst' + (i % 12), 0.57, 0.89, x + 0.47, 1.01, 0.14, { rz: -0.15 });
        for (const s of [-1, 1]) {
          const u = x + s * (pitch / 2 - 0.105);
          B.box('metal', black, 0.135, 2.21, 0.18, u, 1.12, 0.077);
          for (const y of [0.25, 0.62, 1.75, 2.03]) B.box('paint', y < 1 ? red : enamel, 0.142, 0.106, 0.18, u, y, 0.091, { r: 0 });
        }
        B.box('glow', enamel, 0.81, 0.067, 0.12, x, 2.12, 0.13);
      }
    },
  };
  D.eelCurb = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      for (const s of [-1, 1]) {
        B.push(0, 0, s * 0.301, s > 0 ? 0 : Math.PI);
        for (let k = -5; k <= 5; k++) {
          B.box('metal', steel, 0.069, 2.41, 0.044, k, 1.26, 0.02, { r: 0 });
          for (const y of [0.21, 1.28, 2.33]) B.cyl('metal', enamel, 0.029, 0.021, k, y, 0.05, { rx: Q, seg: 6 });
        }
        for (const y of [0.11, 2.45]) B.box('metal', black, 12, 0.107, 0.102, 0, y, 0.026);
        for (let i = 0; i < 6; i++) {
          const x = (i - 2.5) * 2;
          B.box('paint', i % 2 ? red : enamel, 1.97, 0.073, 0.04, x, 2.39, 0.038, { r: 0 });
          if (i % 3 === 1) B.decal('torn', 0.46, 0.65, x + 0.36, 0.6, 0.052, { rz: -0.12 });
        }
        B.pop();
      }
    },
  };
  D.eelTransit = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      for (const dy of [-0.28, -0.47]) B.cyl('metal', dy > -0.4 ? red : steel, 0.071, w, 0, dy, 0.079, { rz: Q, seg: 7 });
      for (let i = 0; i < Math.floor(w); i++) {
        const x = -w / 2 + i + 0.5;
        B.box('metal', black, 0.11, 0.76, 0.24, x, -0.38, 0.079);
        for (const dy of [-0.09, -0.67]) B.cyl('metal', enamel, 0.03, 0.022, x, dy, 0.201, { rx: Q, seg: 6 });
        if (i % 3 === 0) {
          B.box('paint', steel, 0.44, 0.42, 0.25, x, -0.36, 0.103);
          B.decal('dia2', 0.25, 0.25, x, -0.36, 0.234);
        }
      }
    },
  };
}
