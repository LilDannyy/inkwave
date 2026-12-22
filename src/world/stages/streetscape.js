// Off-court city blocks. Keep the view through the streets open to the sea.
// Each frontage faces local +Z. Window strips and mullions share the prop batch.
const cream = '#f6ecd5',
  dark = '#273447',
  steel = '#535f71';
export function buildStreet(B, { floors = 4, width: w = 12, wall, trim, alley = false }) {
  B.aoBase = null;
  const panel = (c, x, y, z, l, h, d, mat = 'paint') => B.box(mat, c, l, h, d, x, y, z, { r: 0 });
  const h = 4 + floors * 3;
  panel(wall, 0, h / 2 - 2, -4, w, h + 4, 8);
  panel(dark, 0, 1.75, 0.04, w - 0.45, 3.5, 0.18);
  const bays = Math.round(w / 2.5);
  for (let i = 0; i < bays; i++) {
    const x = ((i + 0.5) / bays - 0.5) * w;
    panel(i % 3 ? '#597a87' : '#c78e59', x, 1.75, 0.15, w / bays - 0.16, 3.24, 0.08, 'gloss');
    panel(cream, x, 2.95, 0.22, w / bays - 0.26, 0.08, 0.09, 'glow');
    panel(steel, x, 0.33, 0.26, w / bays, 0.45, 0.18);
    if (alley && i % 2) for (let j = 0; j < 11; j++) panel('#8d929a', x, 0.68 + j * 0.21, 0.26, w / bays - 0.06, 0.18, 0.1);
  }
  panel(dark, 0, 3.7, 0.65, w + 0.18, 0.22, 1.6);
  panel(trim, 0, 3.95, 1.37, w, 0.51, 0.23);
  panel(cream, 0, 3.56, 1.32, w - 0.1, 0.065, 0.09, 'glow');
  for (let j = 0; j < floors; j++) {
    const y = 5.55 + 3 * j;
    panel(dark, 0, y, 0.03, w - 0.7, alley ? 1.9 : 2.55, 0.11);
    for (let i = 0; i < bays; i++) {
      const x = ((i + 0.5) / bays - 0.5) * (w - 0.7);
      const lit = B.r() < 0.14;
      panel(
        lit ? '#ffdc9e' : B.r() < 0.5 ? '#517082' : '#39566d',
        x,
        y,
        0.11,
        (w - 0.7) / bays - 0.11,
        alley ? 1.65 : 2.31,
        0.09,
        lit ? 'glow' : 'gloss'
      );
      if (alley) panel(wall, x, y, 0.19, 0.12, 1.9, 0.11);
    }
    panel(alley ? cream : steel, 0, y - 0.48, 0.18, w - 0.6, 0.095, 0.12);
    panel(alley ? wall : cream, 0, y - 1.24, 0.24, w + 0.12, 0.21, 0.66);
    if (alley && j % 2 === 0) {
      panel(steel, 0, y - 1.16, 0.55, w, 0.19, 1.2);
      panel(dark, 0, y - 0.35, 1.11, w, 0.1, 0.1);
      for (let i = 0; i <= 12; i++) panel(steel, (i / 12 - 0.5) * w, y - 0.76, 1.11, 0.055, 0.86, 0.06);
    }
  }
  panel(cream, 0, h, 0.12, w + 0.2, 0.28, 0.48);
  panel(steel, 1, h + 0.8, -3, 4, 1.6, 3);
  for (let j = 0; j < 4; j++) panel(dark, 1, h + 0.36 + 0.3 * j, -1.45, 3.7, 0.09, 0.05);
  if (alley) {
    for (const x of [-w * 0.47, w * 0.47]) B.cyl('metal', steel, 0.095, h, x, h / 2, 0.32);
    B.cyl('paint', trim, 1.5, 3, -3, h + 1.5, -4);
    for (const dy of [0.2, 2.8]) B.cyl('metal', dark, 1.55, 0.18, -3, h + dy, -4);
    B.blink('#ff5238', -3, h + 3.24, -4, { size: 0.14 });
  } else {
    for (const x of [-w * 0.48, w * 0.48]) panel(dark, x, h / 2, 0.36, 0.28, h, 0.72);
    panel(trim, 0, h - 0.36, 0.25, w, 0.35, 0.64);
  }
}

// Close off the far end of each block with a staggered row of rooflines.
// Leave a gap behind the pad for the match camera.
export function skyline(type, z, alley) {
  const colors = alley ? ['#b57a64', '#939da6', '#827068'] : ['#91b0bb', '#e3d2b9', '#c9b5a4'];
  return Array.from({ length: 6 }, (_, i) => ({
    type,
    pos: [(i - 2.5) * 15, 0, -z - ((i * 5) % 3) * 4],
    width: 15,
    floors: [6, 3, 5, 4, 7, 4][i],
    alley,
    wall: colors[i % 3],
    trim: alley ? '#e4814a' : '#80ae7e',
  }));
}
