// The old park viaduct is now a shopping street. The masonry and the
// station clocks sit on the two existing landings, clear of the lawn.
const stone = '#ead5ac',
  caramel = '#ba8861',
  pine = '#105458',
  ink = '#243542',
  brass = '#e3a640',
  peach = '#eb704e',
  milk = '#fff2cf';
const sides = [-1, 1],
  half = Math.PI / 2;

export function arch(B, width) {
  // Local X runs along the span. Depth stays inside the deck footprint.
  // Masonry fills the spandrels above a continuous course of voussoirs.
  const rise = (x) => 1.54 * ((2 * x) / width) ** 2;
  const n = 31,
    dx = width / n;
  for (const s of sides) {
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * dx,
        h = rise(x),
        key = i === 15;
      const angle = Math.atan((rise(x - dx / 2) - rise(x + dx / 2)) / dx);
      B.box('paint', i % 2 ? '#b8845f' : '#c99770', dx, h + 0.22, 0.43, x, -0.57 - h / 2, 3.3 * s, { r: 0.012 });
      B.box('paint', key ? brass : i % 3 ? stone : '#dcc49e', dx / Math.cos(angle) - 0.012, key ? 0.72 : 0.45, 0.61, x, -0.78 - h, s * 3.32, {
        rz: angle,
        r: 0.022,
      });
    }
    B.box('paint', pine, width, 0.26, 0.15, 0, -0.29, 3.62 * s);
    for (const y of [-0.11, -0.47]) B.box('paint', stone, width, 0.14, 0.24, 0, y, s * 3.62);
    for (let i = -19; i <= 19; i++) B.box('paint', i % 2 ? brass : '#72b9b1', 0.15, 0.15, 0.042, i / 2, -0.29, 3.7 * s, { rz: 0.785, r: 0 });
    for (let i = -3; i <= 3; i++) {
      const x = 2.7 * i;
      B.box('metal', pine, 0.36, 0.11, 0.4, x, -1.03 - rise(x), s * 3.19);
      B.box('glow', '#ffda88', 0.26, 0.07, 0.29, x, -1.11 - rise(x), s * 3.19, { glow: 1.6 });
    }
  }
  for (let i = -4; i <= 4; i++) B.box('paint', caramel, 0.28, 0.14, 6.4, 2.2 * i, -0.61, 0);
}

function branches(B, x, y, z, length) {
  B.box('paint', pine, length, 0.31, 0.52, x, y, z);
  B.box('paint', stone, length + 0.07, 0.07, 0.55, x, y + 0.145, z);
  for (let k = 0; k < length * 5; k++) {
    const px = x - length / 2 + 0.12 + k * 0.195;
    B.sph('paint', ['#6c9c43', '#3f814a', '#90b549'][k % 3], B.r(0.17, 0.29), px, y + 0.24, z, { ws: 6, hs: 4, sy: B.r(0.7, 1.55) });
    if (k % 3 === 0) B.sph('paint', k % 2 ? peach : milk, 0.088, px, y + 0.34, z + 0.17, { ws: 5, hs: 3 });
    if (k % 5 === 1)
      for (let j = 0; j < 3; j++)
        B.sph('paint', j % 2 ? '#6ca243' : '#348358', 0.14 - j * 0.025, px + 0.045 * (j % 2), y + 0.15 - j * 0.18, z + 0.25, {
          ws: 6,
          hs: 4,
          sy: 1.55,
        });
  }
}

export function arcade(D) {
  D.coralClock = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      // Frame a smaller clock high on the pier. Leave the stone below it
      // and both outside edges open for climbing and visible paint.
      B.push(0, 1.69, 0, 0, 0, 0, 0.60);
      for (const x of [-1.77, 1.77]) {
        for (let i = 0; i < 9; i++) B.box('paint', i % 2 ? stone : '#d5b993', i % 2 ? 0.39 : 0.52, 0.465, 0.24, x, 0.24 + i * 0.48, 0);
        for (const y of [0.24, 3.86]) B.box('paint', caramel, 0.59, 0.17, 0.36, x, y, 0);
      }
      B.box('paint', pine, 3.15, 0.9, 0.15, 0, 0.49, 0);
      for (let i = 0; i < 9; i++) B.box('paint', '#518f86', 0.28, 0.64, 0.07, (i - 4) * 0.335, 0.49, 0.084);
      B.box('paint', stone, 3.28, 0.15, 0.32, 0, 1, 0);
      for (const [r, c, z] of [
        [1.19, pine, 0.03],
        [1.08, brass, 0.1],
        [0.98, ink, 0.16],
        [0.91, milk, 0.21],
      ])
        B.cyl(c === milk ? 'glow' : 'paint', c, r, 0.09, 0, 2.49, z, { rx: half, seg: 36 });
      for (let i = 0; i < 12; i++) {
        B.push(0, 2.49, 0.27, 0, 0, (i * Math.PI) / 6);
        B.box('paint', pine, i % 3 ? 0.045 : 0.088, i % 3 ? 0.12 : 0.21, 0.022, 0, 0.766, 0, { r: 0 });
        B.pop();
      }
      for (const [a, l] of [
        [1.04, 0.45],
        [-1.04, 0.68],
      ]) {
        B.push(0, 2.49, 0.3, 0, 0, a);
        B.box('paint', ink, 0.084, l, 0.04, 0, l / 2, 0);
        B.pop();
      }
      B.cyl('paint', peach, 0.12, 0.08, 0, 2.49, 0.33, { rx: half });
      branches(B, 0, 3.97, 0.095, 3.12);
      B.pop();
    },
  };
  D.coralWindow = {
    variants: 1,
    mount: 'wall',
    build(B, { width: w, color, cafe }) {
      B.aoBase = null;
      for (const s of sides) {
        const x = s * (w / 4 + 0.46),
          l = w / 2 - 1.14;
        B.box('paint', pine, l, 2.51, 0.11, x, 1.58, 0);
        B.box('gloss', '#335365', l - 0.13, 2.28, 0.07, x, 1.58, 0.05);
        B.box('glow', '#f1bf78', l - 0.23, 0.48, 0.02, x, 2.39, 0.1);
        B.box('wood', caramel, l + 0.08, 0.13, 0.26, x, 0.4, 0.05);
        B.box('metal', ink, 0.07, 2.38, 0.11, x, 1.58, 0.13);
        B.decal(cafe ? (s < 0 ? 'menu' : 'chalk') : s < 0 ? 'pst6' : 'pst3', l * 0.72, 1.22, x, 1.36, 0.2);
      }
      for (const x of [-0.45, 0.45]) {
        B.box('paint', pine, 0.886, 2.82, 0.14, x, 1.41, 0);
        B.box('gloss', '#547686', 0.72, 1.9, 0.06, x, 1.71, 0.08);
        B.box('metal', brass, 0.056, 0.52, 0.08, x * 0.32, 1.21, 0.15);
      }
      for (let i = 0; i < 18; i++) {
        const x = ((i - 8.5) * w) / 18,
          c = i % 2 ? milk : color;
        B.box('paint', c, w / 18, 0.09, 0.78, x, 2.98, 0.27, { rx: 0.33, r: 0 });
        B.box('paint', c, w / 18, 0.19, 0.08, x, 2.78, 0.62, { r: 0.018 });
      }
      B.box('glow', milk, w - 0.4, 0.055, 0.08, 0, 2.79, 0.39);
      branches(B, 0, 3.49, 0.13, w - 0.24);
    },
  };
  D.coralGarden = {
    variants: 1,
    mount: 'ground',
    build(B, { width }) {
      B.aoBase = null;
      branches(B, 0, 0.16, 0, width);
    },
  };
}
