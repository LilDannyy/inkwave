// Found below the east rail line. Lantern stalls close with roll-down
// shutters. The cables stay between the existing cross arms above the court.
const steel = '#344154',
  soot = '#282535',
  persimmon = '#ee6744',
  paper = '#ffe5b7',
  jade = '#298682';
const sides = [-1, 1];

function lantern(B, x, y, z, c) {
  B.cyl('glow', c, 0.195, 0.48, x, y, z, { r2: 0.18, seg: 10 });
  for (const s of sides) {
    B.cyl('paint', soot, 0.15, 0.065, x, y + s * 0.27, z, { seg: 10 });
    B.cyl('paint', persimmon, 0.2, 0.03, x, y + s * 0.18, z, { seg: 10 });
  }
  B.box('paint', soot, 0.115, 0.115, 0.022, x, y, z + 0.19, { rz: 0.785, r: 0 });
  B.cyl('metal', soot, 0.019, 0.22, x, y + 0.39, z, { seg: 5 });
}

export function lanes(D) {
  D.eelShopfront = {
    variants: 1,
    mount: 'wall',
    build(B, { w, style }) {
      B.aoBase = null;
      B.top.scale({ x: 1, y: 1, z: 0.15 });  // Shallow relief against the wall collider.
      const cloth = style === 'noodles' ? persimmon : jade;
      B.box('paint', soot, w, 1.95, 0.07, 0, 1, 0);
      for (const s of sides) {
        const x = s * (w / 2 - 0.13);
        B.box('wood', '#965e42', 0.175, 2.14, 0.17, x, 1.08, 0.04);
        B.box('metal', steel, 0.24, 0.33, 0.22, x, 0.19, 0.055);
      }
      B.box('metal', steel, w + 0.16, 0.15, 0.43, 0, 2.05, 0.16);
      for (let i = 0; i < 21; i++)
        B.box('metal', i % 3 ? '#69858a' : '#678084', w - 0.48, 0.074, 0.052, 0, 0.135 + i * 0.087, 0.047, { rx: 0.21, r: 0 });
      if (style === 'studio') {
        B.decal('pw0', 2.05, 1.04, 0, 1.07, 0.091, { rz: 0.028 });
        for (const s of sides) B.decal(s > 0 ? 'pst3' : 'pst9', 0.68, 0.99, s * 1.67, 0.87, 0.095, { rz: s * 0.07 });
      } else {
        for (let i = -2; i <= 2; i++) {
          const x = i * 0.61;
          B.box('paint', cloth, 0.58, 0.63, 0.042, x, 1.61, 0.205, { rx: -0.08 });
          B.decal('stk' + (i + 7), 0.34, 0.34, x, 1.65, 0.244);
          B.box('paint', paper, 0.58, 0.034, 0.01, x, 1.38, 0.232, { r: 0 });
        }
        B.decal('menu', 0.81, 0.62, 0.2, 0.78, 0.096);
        for (const s of sides) lantern(B, s * 1.86, 1.51, 0.29, style === 'noodles' ? paper : '#ff9746');
      }
    },
  };
  D.eelSupply = {
    variants: 1,
    mount: 'wall',
    build(B) {
      B.aoBase = null;
      for (const dz of [-1.35, -0.6, 0.6, 1.35]) {
        const pts = [];
        for (let j = 0; j <= 24; j++) {
          const t = j / 24;
          pts.push([-5.55 + 11.1 * t, 11.1 - (1.05 + 0.11 * dz) * 4 * t * (1 - t), -7.5 + 15 * t + dz]);
        }
        B.tube('rubber', soot, pts, 0.026, { radial: 5 });
      }
    },
  };
  D.eelLanterns = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      for (const side of sides) {
        const x = (side * w) / 2;
        B.cyl('metal', steel, 0.061, 1.55, x, 0.72, 0);
        B.box('metal', steel, 0.22, 0.12, 0.25, x, 0.03, 0);
      }
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const x = (i / 12 - 0.5) * w,
          y = 1.4 - 0.35 * (1 - ((2 * x) / w) ** 2);
        pts.push([x, y, 0]);
        if (i % 2) lantern(B, x, y - 0.49, 0, i % 4 === 1 ? paper : '#ff8942');
      }
      B.tube('metal', soot, pts, 0.025, { radial: 5 });
    },
  };
  D.eelStation = {
    variants: 1,
    mount: 'wall',
    build(B, { w }) {
      B.aoBase = null;
      // A row of cycle repair bays and pasted concert bills set into the
      // construction screens. Multi-panel strips run along local X.
      B.box('paint', steel, w, 0.15, 0.42, 0, 3.51, 0.19);
      for (let s = -1; s <= 1; s++) {
        const x = (s * w) / 3;
        B.box('paint', soot, 3.86, 3.26, 0.16, x, 1.77, 0.11);
        if (s === 0) {
          B.box('gloss', '#517583', 3.58, 2.11, 0.072, x, 1.48, 0.21);
          B.decal('stall2', 3.49, 0.76, x, 2.94, 0.218, { glow: 1.2 });
          for (const dx of [-1.13, 0, 1.13]) B.box('metal', steel, 0.079, 2.16, 0.09, x + dx, 1.46, 0.29);
          for (const dx of [-1.5, 1.5]) B.decal('pst8', 0.42, 0.62, x + dx, 1.4, 0.28);
        } else {
          for (let i = 0; i < 23; i++) B.box('metal', i % 2 ? '#62727d' : '#737f89', 3.71, 0.116, 0.07, x, 0.3 + i * 0.13, 0.206, { r: 0 });
          for (let j = 0; j < 3; j++)
            B.decal('pst' + Math.floor(B.r(0, 12)), 0.67, 0.99, x + j * 0.72 - 0.77, 1.72 + B.r(-0.13, 0.13), 0.26 + j * 0.01, {
              rz: B.r(-0.12, 0.12),
            });
        }
        for (let i = 0; i < 13; i++) B.box('paint', i % 3 === 0 ? soot : jade, 0.29, 0.081, 0.71, x + (i - 6) * 0.29, 3.54, 0.39, { rx: 0.27, r: 0 });
        B.box('glow', paper, 2.27, 0.065, 0.071, x, 3.36, 0.45);
      }
    },
  };
}
