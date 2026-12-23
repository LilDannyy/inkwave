// lip.mjs <map> x y z [y1] : what the floor and pushOk say round a spot (a 0.1 m grid of heights; pushOk every 15 degrees at 0.05-1 m)
import { scenes } from './scene.mjs';
const [map, x, y, z] = process.argv.slice(2).map((v, i) => i ? +v : v); const s = await scenes(map), { me, L, m, G } = s; const S = m.stage;
me.pos.set(x, y, z); me.vel.set(0, 0, 0); me.grounded = true;
for (let dz = -0.8; dz <= 0.81; dz += 0.1) console.log((z + dz).toFixed(2), [...Array(21)].map((_, i) => { const X = x - 1 + i * 0.1, g = L.groundHeight(X, z + dz, y + 0.4); return (m.lava?.covers(X, z + dz, g, 0) ? 'L' : ' ') + g.toFixed(1); }).join(' '));
console.log('own', S?.pushOk(me, x, z)); for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; console.log(k * 15, [0.05, 0.1, 0.2, 0.3, 0.5, 0.7, 1].map((d) => (S?.pushOk(me, x + Math.cos(a) * d, z + Math.sin(a) * d) ? 'y' : '-') + (S?.pushOk(me, x + Math.cos(a) * 0.055, z + Math.sin(a) * 0.055, Math.cos(a) * d * 4, Math.sin(a) * d * 4) ? 'Y' : '.')).join(' ')); }
process.exit(0);
