// what bubbleHold does for four enemy bodies held at once, ms a frame: marks, two holds a body, the bubbles' own push
import { match } from '../node/match.mjs';
const { m, frame, G, THREE } = await match('caldera', { mode: 'turf' }), root = process.env.ROOT, B = await import(root + '/src/game/bubbleHold.js'), V3 = THREE.Vector3, L = G.level;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const Lv = m.lava, med = (a, q) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))]; Lv.debugT(5); m.time = 175; frame(1 / 60);
const vs = m.actors.filter((a) => a.team === 1), r = 2.1;
for (const [nm, cx, cz, R0, nb, up = 0] of [['the open Pour Floor, one bubble', 0, -1.7, 1.9, 1], ['the crown in the rise, one bubble', -10, -12.8, 1.75, 1, 0.004], ['pressed at the lookout\'s crown, one bubble', -10, -12.8, 1.75, 1], ['at the crown, three bubbles', -10, -12.8, 1.75, 3]]) {
  const y0 = L.groundHeight(cx, cz, 3), ws = []; for (let i = 0; i < nb; i++) ws.push({ kind: 'bubble', dead: false, held: false, team: 0, r, pos: new V3(cx + i * 0.4, y0 + r * 0.85, cz + i * 0.2), vel: new V3(1, 0, 0.5) });
  const GB = vs.map((a, i) => { const h = L.queryBlocks(cx - .1, cz - .1, cx + .1, cz + .1, []).map((id) => L.blocks[id]).filter((b) => b.solid && Math.abs(b.aabbMax.y - y0) < 0.05)[0]; return h ? h.id : -1; }); console.log('ground block dynamic:', !!L.blocks[GB[0]]?.dynamic);
  const w0 = G.specials.world; G.specials.world = ws; for (const w of ws) w.over = new Set();
  const t = []; for (let k = 0; k < 2300; k++) { let mn = 1e9; for (let rep = 0; rep < 5; rep++) {   // (each frame five times over, the quickest kept: this Mac is busy)
    vs.forEach((a, i) => { const th = i * 1.571 + k * 0.013, d = R0 + 0.3 * Math.sin(k * 0.05); a.alive = true; a.form = 'kid'; a.grounded = true; a.superJumpState = null; a.pos.set(cx + Math.cos(th) * d, y0 - up, cz + Math.sin(th) * d); a.vel.set(-Math.cos(th) * 6, 0, -Math.sin(th) * 6); if (a._bub) a._bub.placed = 0; a.ground.block = GB[i]; });
    const t0 = performance.now();
    for (const a of vs) { B.holdMark(a); a.pos.x += a.vel.x / 60; a.pos.z += a.vel.z / 60; a.pos.y = y0; B.holdOut(a); B.holdOut(a, true); }
    for (const w of ws) for (const a of vs) B.easeOut(w, a, 1 / 60);
    mn = Math.min(mn, performance.now() - t0); } t.push(mn); }
  if (process.env.PROF) { const F=G.physics.bodyFits, K=m.stage.pushOk; for (const [n,f] of [['fits',()=>F.call(G.physics,new V3(cx+1.7,y0,cz),0.38,0.35,1.45)],['pushOk',()=>K.call(m.stage,vs[0],cx+1.7,cz)]]) { for(let i=0;i<3000;i++) f(); const t0=performance.now(); for(let i=0;i<3000;i++) f(); console.log('PROF',n,((performance.now()-t0)/3000*1000).toFixed(2),'us'); } }
  G.specials.world = w0; const q = t.slice(300); const wm = Math.max(...q); console.log('COST', nm, '| four bodies, 2000 frames: median', med(q, 0.5).toFixed(4), 'p99', med(q, 0.99).toFixed(4), 'worst', wm.toFixed(3), 'ms'); }
process.exit(0);
