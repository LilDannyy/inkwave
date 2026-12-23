// every place on Highmark where a kid can stand on a step's lip by the rim of its foot with its middle over a lower floor (0.3-1.2 m): pushOk old vs new in 16 ways
const ND = '/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/accept6-boss-rest/head/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(ND + 'match.mjs'); const { m, frame, G, L, THREE } = await match('caldera', { mode: process.argv[2] || 'turf' }); const { PLAYER } = await import(process.env.ROOT + '/src/config.js');
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const S = m.stage, Lv = m.lava, a = m.local; a.form = 'kid'; const up = PLAYER.stepUp + 0.05;
const oldOk = (x, z) => { const feet = a.pos.y; const g = L.groundHeight(x, z, feet + up, false); return g >= feet - 0.5 && !Lv.covers(x, z, g, 0); };
const lv = (y) => Object.defineProperty(Lv, 'y', { value: y, configurable: true, writable: true });
const seen = []; const B = L.bounds || { minX: -45, maxX: 45, minZ: -55, maxZ: 55 };
const lips = []; for (let x = -42; x <= 42; x += 0.1) for (let z = -52; z <= 52; z += 0.1) { const g = L.groundHeight(x, z, 40, false); if (!Number.isFinite(g) || g < -0.5 || g > 7) continue; // stand on a higher neighbour within footRadius
  let hi = -1; for (let k = 0; k < 8; k++) { const h = L.groundHeight(x + Math.cos(k * Math.PI / 4) * 0.2, z + Math.sin(k * Math.PI / 4) * 0.2, 40, false); if (h - g > 0.3 && h - g < 1.2 && h > hi) hi = h; } if (hi > 0) lips.push([x, hi, z, g]); }
const V = new THREE.Vector3(); console.log('lip spots', lips.length); const cell = new Map(); for (const l of lips) { const k = Math.round(l[0]) + ',' + Math.round(l[2]) + ',' + l[1].toFixed(1); if (!cell.has(k)) cell.set(k, l); }
for (const y of (process.argv[3] || '-0.6,0.6,1.2,1.8,2.4').split(',').map(Number)) { lv(y); const c = { n: 0, lowered: 0, oldNone: 0, newNone: 0, gained: 0, lost: 0, ownOld: 0, ownNew: 0, lostAll: 0, wetYes: 0 }; const ex = [];
  for (const [x, h, z, g] of lips) { if (Lv.covers(x, z, h, 0)) continue; a.pos.set(x, h, z); a.grounded = true; c.n++; if (g < h - 0.5 && g > h - 1 && !Lv.covers(x, z, g, 0)) c.lowered++; let o = 0, n = 0; if (oldOk(x, z)) c.ownOld++; if (S.pushOk(a, x, z)) c.ownNew++;
    for (let k = 0; k < 16; k++) for (const d of [0.05, 0.12]) { const px = x + Math.cos(k * Math.PI / 8) * d, pz = z + Math.sin(k * Math.PI / 8) * d, O = oldOk(px, pz), N = S.pushOk(a, px, pz); o += O; n += N; if (N && !O) c.gained++; if (O && !N) c.lost++; if (N) { const gg = L.groundHeight(px, pz, h + up, false); if (Lv.covers(px, pz, gg, 0)) c.wetYes++; } }
    if (!o) c.oldNone++; if (!n) { c.newNone++; if (ex.length < 6) ex.push([x, h, z, g].map((v) => +v.toFixed(2))); } if (o && !n) c.lostAll++; }
  console.log('lava', y, JSON.stringify(c), 'refused all, e.g.', JSON.stringify(ex)); }
console.log('step kinds', JSON.stringify([...lips.reduce((M, l) => { const k = l[1].toFixed(1) + '>' + l[3].toFixed(1); return M.set(k, (M.get(k) || 0) + 1); }, new Map())].sort((p, q) => q[1] - p[1]).slice(0, 25))); process.exit(0);
