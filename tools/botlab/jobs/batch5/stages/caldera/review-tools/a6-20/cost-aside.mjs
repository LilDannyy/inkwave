// what bubbleHold does for four enemy bodies held at once at the shore side of four sinking stones, each put aside by the wall in EVERY frame (the dearest case), ms a frame
import { match } from '../node/match.mjs';
const { m, frame, G, THREE } = await match('caldera', { mode: 'turf' }), root = process.env.ROOT, B = await import(root + '/src/game/bubbleHold.js'), V3 = THREE.Vector3, L = G.level;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const Lv = m.lava, T = +(process.env.T || 73.6); Lv.debugT(T); m.time = 180 - T; frame(1 / 60);
const S = [[16.373, 0.937, -1.709, 1.864, -1.636], [-20.076, 0.871, -13.005, 1.256, 2.139], [-21.119, 0.938, 2.347, 1.135, -0.593], [-23.172, 0.846, -0.85, 0.613, -2.402]], vs = m.actors.filter((a) => a.team === 1);
const ws = S.map(([x, y, z, dx, dz], i) => ({ kind: 'bubble', dead: false, held: false, team: 0, r: i === 2 ? 0.9 : 2.1, pos: new V3(x + dx, y + 0.6, z + dz), vel: new V3(), over: new Set() })); G.specials.world = ws; globalThis.__asd = {};
// the body's own frame, as the game's walls and feet leave it: put aside and down on the stone (done once, before the clock runs)
const { GroundHit } = await import(root + '/src/game/physics.js'), GH = new GroundHit(), C = { groundNormal: new V3(), wallNormal: new V3() };
const RAW = S.map(([x, y, z]) => { const f = G.physics.groundProbe(x, y, z, 0.02, 0.45, 0.24, GH, false).y, p = new V3(x, f, z); G.physics.collideBody(p, 0.38, 0.35, 1.45, C, true, false, 3, y); p.y = f; return p; });
const t = []; let moved = 0; for (let k = 0; k < 2300; k++) { let mn = 1e9; for (let rep = 0; rep < 5; rep++) {
  vs.forEach((a, i) => { const [x, y, z] = S[i]; a.alive = true; a.form = 'kid'; a.grounded = true; a.superJumpState = null; a.pos.set(x, y, z); a.vel.set(0, 0, 0); if (a._bub) a._bub.placed = 0; });
  const t0 = performance.now(); for (const a of vs) { B.holdMark(a); a.pos.copy(RAW[vs.indexOf(a)]); B.holdOut(a); B.holdOut(a, true); } for (const w of ws) for (const a of vs) B.easeOut(w, a, 1 / 60); mn = Math.min(mn, performance.now() - t0);
  if (!k && !rep) moved = vs.map((a, i) => +Math.hypot(a.pos.x - S[i][0], a.pos.z - S[i][2]).toFixed(3) + '/' + (S[i][1] - a.pos.y).toFixed(3)); } t.push(mn); }
const q = t.slice(300).sort((a, b) => a - b); console.log('COST aside, t', T, 'median', q[1000].toFixed(4), 'p99', q[1980].toFixed(4), 'worst', q[1999].toFixed(3), 'ms | aside/down', moved, JSON.stringify(globalThis.__asd)); process.exit(0);
