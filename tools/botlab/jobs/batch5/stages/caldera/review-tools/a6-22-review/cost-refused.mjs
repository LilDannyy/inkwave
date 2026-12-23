// the dearest case of A6.22's ring search: four enemy bodies whose mark stands over a sinking stone in a kerb's corner, the nearest spot that fits 0.3 m away: every search runs to its end and finds none
import { match } from '/Users/danielosling/Desktop/1/st-b5-caldera-crown/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/match.mjs';
const { m, frame, G, THREE } = await match('caldera', { mode: 'turf' }), root = process.env.ROOT, B = await import(root + '/src/game/bubbleHold.js'), V3 = THREE.Vector3;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const Lv = m.lava, T = +(process.env.T || 73.4); Lv.debugT(T); m.time = 180 - T; frame(1 / 60);
const S = [1, -1, 1, -1].map((s, i) => [s * 20.093, 1.134, s * 13.523, s * -1.4, s * -2.1]), vs = m.actors.filter((a) => a.team === 1).slice(0, 4);
const ws = S.slice(0, 2).map(([x, y, z, dx, dz]) => ({ kind: 'bubble', dead: false, held: false, team: 0, r: 2.1, pos: new V3(x + dx, y + 0.6, z + dz), vel: new V3(), over: new Set() })); G.specials.world = ws; globalThis.__asd = {}; let nPO = 0; { const st = m.stage; st.pushOk = (a, x, z) => { nPO++; return S.some(([p, , q]) => Math.hypot(x - p, z - q) < 1e-6); }; }
const t = []; let moved = 0; for (let k = 0; k < 2300; k++) { let mn = 1e9; for (let rep = 0; rep < 5; rep++) {
  vs.forEach((a, i) => { const [x, y, z] = S[i]; a.alive = true; a.form = 'kid'; a.grounded = true; a.superJumpState = null; a.pos.set(x, y, z); a.vel.set(0, 0, 0); if (a._bub) a._bub.placed = 0; });
  const t0 = performance.now(); vs.forEach((a, i) => { B.holdMark(a); a.pos.x += S[i][3] * 0.02; a.pos.z += S[i][4] * 0.02; B.holdOut(a); B.holdOut(a, true); }); for (const w of ws) for (const a of vs) B.easeOut(w, a, 1 / 60); mn = Math.min(mn, performance.now() - t0);
  if (!k && !rep) moved = vs.map((a, i) => +Math.hypot(a.pos.x - S[i][0], a.pos.z - S[i][2]).toFixed(3) + '/' + (S[i][1] - a.pos.y).toFixed(3)); } t.push(mn); }
const q = t.slice(300).sort((a, b) => a - b); console.log('COST refused, pushOk/frame', (nPO / 11500).toFixed(1), 't', T, 'bodies', vs.length, 'median', q[1000].toFixed(4), 'p99', q[1980].toFixed(4), 'worst', q[1999].toFixed(3), 'ms | aside/down', moved, JSON.stringify(globalThis.__asd)); process.exit(0);
