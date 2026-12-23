// what one flight check (dash.js airLanding) costs beside the boss: MAP= ROOT= node --import ../node/hook.mjs askcost.mjs. The rings of sub-dash.js 'boss' (12 spots, 24 ways) at two poses,
// every ask timed REP times (the least of them counts: the machine's other work left out), in ms; how often the check asked the boss's _keepLine
const { match } = await import('/Users/danielosling/Desktop/1/st-b5-caldera-dash/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/match.mjs'); const env = process.env, { m, frame, G } = await match(env.MAP || 'caldera'), B = G.boss, L = G.level;
const { SUB_KITS } = await import(env.ROOT + '/src/game/kits/registry.js'), K = SUB_KITS.dash, REP = +(env.REP || 15);
for (let i = 0; i < 2000 && (m.state !== 'playing' || !B.visible || B.anim); i++) frame(1 / 60);
const a = m.actors.find((x) => x.bot && x.team === 0), kl = B._keepLine; a.setSub('dash'); let asked = 0; B._keepLine = function (...x) { asked++; return kl.apply(this, x); };
B.move = null; B.vel.set(0, 0, 0); B.turn = 0; const nav = B.nav, poses = [1] ? [[4.1,17.5,0.1],[-3.9,1.1,0.9],[2.1,-16.4,1.9]] : [0.3, 0.7].map((q) => [...nav.xz(nav.planIds[(nav.planIds.length * q) | 0]), 0.4]);
for (const [px, pz, yaw] of poses) {
  B.pos.set(px, nav.floorAt(px, pz), pz); B.yaw = yaw; const T = { met: [], clear: [] }; let n = 0; asked = 0;
  for (let k = 0; k < 12; k++) for (let j = 0; j < 24; j++) { const w = k * Math.PI / 6, x = px + Math.sin(w) * 3, z = pz + Math.cos(w) * 3, y = L.groundHeight(x, z, B.pos.y + 0.6); if (!(y > B.pos.y - 0.3)) continue;
    a.pos.set(x, y, z); a.vel.set(0, 0, 0); a.grounded = true; let best = 1e9; const h = j * Math.PI / 12; for (let q = 0; q < REP; q++) { const t = performance.now(); K.airLanding(a.bot, a, Math.sin(h), Math.cos(h), a.sub.dashDist); best = Math.min(best, performance.now() - t); } n++; T[K.AIR_LAND.met ? 'met' : 'clear'].push(best); }
  const f = (v) => { v.sort((p, q) => p - q); const at = (q) => v[Math.min(v.length - 1, Math.floor(v.length * q))]?.toFixed(3); return v.length + ' asks: mean ' + (v.reduce((s, x) => s + x, 0) / v.length).toFixed(3) + ' median ' + at(0.5) + ' p95 ' + at(0.95) + ' max ' + at(1); };
  console.log('COST', env.MAP || 'caldera', [px, pz, yaw].map((v) => +v.toFixed(2)).join(), 'beside the boss:', f(T.met), '| clear of it:', f(T.clear), '| _keepLine asked', asked / REP); }
process.exit(0);
