// Bind small fittings to the dimensions and mode filters of the actual cover.
// The tops remain entirely bare for ink, and no trim is added to collision.
import { prop } from './coastKit.js';
const half = Math.PI / 2,
  sides = [-1, 1];
const ink = '#283447',
  milk = '#ece6cd',
  grey = '#97a5ad',
  copper = '#bc754b';
const styles = {
  breakwater: ['#26374b', '#f5ae2a'],
  coral: ['#126665', '#f4bf69'],
  switchback: ['#352e41', '#fa774a'],
};

export function fittings(layout, groups) {
  const parts = [];
  for (const [list, mirror] of [
    [layout.single, false],
    [layout.half, true],
  ]) {
    for (const b of list) {
      const { tag, onlyIn, notIn } = b;
      const style = Object.keys(groups).find((k) => groups[k].includes(tag));
      if (!style) continue;
      const opts = { mirror, onlyIn, notIn, tag, style, stage: layout.id };
      if (b.kind === 'ramp') {
        const [x, y, z] = b.low,
          [u, v, t] = b.high;
        parts.push(
          prop(layout.id + '_slope', x, y, z, Math.atan2(u - x, t - z), {
            ...opts,
            w: b.width,
            run: Math.hypot(u - x, t - z),
            rise: v - y,
          })
        );
      } else {
        const [w, h, d] = b.size || b.max.map((v, i) => v - b.min[i]);
        const [x, y, z] = b.center || b.min.map((v, i) => (b.max[i] + v) / 2);
        parts.push(prop(layout.id + '_case', x, y - h / 2, z, ((b.rotY || 0) * Math.PI) / 180, { ...opts, w, h, d }));
      }
    }
  }
  return parts;
}

function bolt(B, x, y, z, metal) {
  B.cyl(metal, grey, 0.035, 0.021, x, y, z, { rx: half, seg: 6, open: false });
}

// Steel lockers have inset latches, a flush ID pocket and a ventilation bank.
// Long faces of the freight modules get container bars and hinge straps.
function steel(B, w, h, edge, accent, style, { metal, paint }) {
  const freight = style === 'freight';
  for (const s of sides) {
    const x = s * (w / 2 - 0.045);
    B.box(metal, edge, 0.088, h - 0.025, 0.068, x, h / 2, 0.013, { r: 0.01 });
    for (const y of [0.19, h - 0.19]) {
      B.box(metal, grey, 0.109, 0.14, 0.066, x, y, 0.026);
      bolt(B, x, y, 0.063, metal);
    }
    if (freight && w <= 3.3) {
      const px = s * w * 0.29;
      B.cyl(metal, grey, 0.045, h - 0.18, px, h / 2, 0.065, { seg: 8 });
      for (const y of [0.2, 0.85, h - 0.2]) B.box(metal, ink, 0.2, 0.11, 0.15, px, y, 0.048);
      B.box(paint, milk, 0.46, 0.068, 0.065, px - s * 0.14, 0.85, 0.138);
    }
  }
  B.box(metal, edge, w, 0.077, 0.075, 0, h - 0.053, 0);
  B.box(paint, accent, w - 0.26, 0.028, 0.035, 0, h - 0.103, 0.009, { r: 0 });
  B.box(metal, edge, w, 0.08, 0.065, 0, 0.052, 0);
  if (w < 1.14) return;
  if (freight) {
    B.decal('dia1', 0.49, 0.49, 0, 0.52, 0.018);
    if (w > 4) B.decal('stencil', 1.55, 0.78, -w * 0.25, 1.65, 0.018);
    return;
  }
  const px = w / 2 - 0.42;
  if (style === 'lock' || w < 1.7) {
    B.box(metal, edge, 0.30, 0.18, 0.041, 0, h - 0.39, 0.022);
    B.box(metal, grey, 0.26, 0.057, 0.066, 0, h - 0.36, 0.054);
    if (w > 1.8) {
      for (const x of [-px, px]) {
        B.box(metal, grey, 0.1, 0.27, 0.079, x, h - 0.205, 0.024);
        B.box(paint, ink, 0.136, 0.126, 0.059, x, h - 0.25, 0.063);
      }
      B.decal('lb4', 0.49, 0.122, px, 0.35, 0.016);
    }
  } else {
    B.box(metal, edge, 0.57, 0.48, 0.046, -px, h - 0.56, 0.012);
    for (let j = 0; j < 6; j++) B.box(metal, grey, 0.49, 0.044, 0.048, -px, h - 0.405 - j * 0.062, 0.042, { rx: 0.39, r: 0 });
    B.decal('dia0', 0.39, 0.39, px, h - 0.53, 0.016);
    B.decal('lb9', 0.51, 0.128, px, h - 0.84, 0.017);
  }
}

// Glazed borders set into the plaza walls. Keep brick and tile visible inside
// each band. The long units have a low timber kickboard.
function ceramic(B, w, h, edge, accent, { paint }) {
  B.box(paint, milk, w + 0.035, 0.052, 0.085, 0, h - 0.039, 0.002);
  B.box(paint, edge, w + 0.018, 0.073, 0.04, 0, h - 0.095, 0);
  const n = Math.max(1, Math.floor(w / 0.265));
  for (let i = 0; i < n; i++)
    B.box('gloss', i % 3 === 1 ? accent : '#65b6a9', 0.05, 0.05, 0.024, ((i + 0.5) / n - 0.5) * w, h - 0.093, 0.023, { rz: Math.PI / 4, r: 0 });
  for (const x of [-w / 2 + 0.052, w / 2 - 0.052]) {
    for (let i = 0; i < Math.floor((h - 0.22) / 0.29); i++)
      B.box(paint, i % 2 ? milk : '#d7bd96', i % 2 ? 0.084 : 0.121, 0.274, 0.05, x, h - 0.41 - i * 0.29, 0, { r: 0.012 });
  }
  B.box(paint, edge, w + 0.02, 0.082, 0.066, 0, 0.055, 0);
  if (w >= 1.5 && h > 2.5)
    for (let i = 0; i < 3; i++) B.box('wood', i % 2 ? copper : '#cc9664', w - 0.34, 0.07, 0.038, 0, 0.143 + 0.078 * i, 0.009, { r: 0.008 });
}

function casework(B, { stage, w, d, h, style, tag }, mats) {
  B.aoBase = null;
  for (const s of sides)
    for (const axis of [0, 1]) {
      // The low step shares its west face with the rotary baffle.
      if (axis && s < 0 && ['pit-step', 'ferry-stop', 'pier'].includes(tag)) continue;
      B.push(axis ? (s * w) / 2 : 0, 0, axis ? 0 : (s * d) / 2, axis ? s * half : s < 0 ? Math.PI : 0);
      const length = axis ? d : w;
      const [edge, accent] = styles[stage];
      if (style === 'tile') ceramic(B, length, h, edge, accent, mats);
      else steel(B, length, h, edge, accent, style, mats);
      B.pop();
    }
}

function stringers(B, { stage, w, run, rise }, { metal, paint }) {
  B.aoBase = null;
  const [edge, accent] = styles[stage],
    l = Math.hypot(run, rise);
  const stone = stage === 'coral';
  for (const s of sides) {
    B.push(s * (w / 2 - 0.042), 0, 0, 0, -Math.atan2(rise, run));
    B.box(paint, stone ? '#d7b88e' : edge, 0.152, 0.43, l - 0.24, 0, -0.26, l / 2 + 0.12);
    B.box(paint, stone ? milk : accent, 0.16, 0.074, l - 0.24, 0, -0.066, l / 2 + 0.12);
    const n = Math.ceil(l / (stone ? 0.82 : 1.38));
    for (let i = 0; i < n; i++) {
      const z = (l * (i + 0.5)) / n;
      if (stone) {
        B.box(paint, i % 2 ? milk : '#e6ceae', 0.056, 0.34, l / n - 0.02, s * 0.079, -0.28, z);
        if (i % 3 === 1) B.box('glow', '#ffd280', 0.05, 0.076, 0.32, s * 0.105, -0.26, z);
      } else {
        B.box(metal, grey, 0.04, 0.32, 0.19, s * 0.08, -0.27, z);
        for (const dy of [-0.18, -0.35]) B.cyl(metal, ink, 0.04, 0.04, s * 0.092, dy, z, { rz: half, seg: 6 });
        if (i % 2) B.box('glow', milk, 0.06, 0.06, 0.43, s * 0.082, -0.24, z - 0.42);
      }
    }
    B.pop();
  }
}

export function registerTrim(D, id, H) {
  // The underlying walls and ramps already cast the full shadow.
  const mats = { metal: H.noShadow('metal'), paint: H.noShadow('paint') };
  D[id + '_case'] = { variants: 1, mount: 'wall', build: (B, it) => casework(B, it, mats) };
  D[id + '_slope'] = { variants: 1, mount: 'wall', build: (B, it) => stringers(B, it, mats) };
}
