(async () => {
  // a REMOTE body (another client's kid) as review 6's code sees it on this screen: netmatch.applyRemote puts it on its owner's path each frame. Nothing here may write its line, its hold or its position for good
  const G = __G, m = G.match, out = [], B = G.boss, rng = ((s) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; })(9);
  const V = G.scene.position.constructor, a = m.actors.find((x) => x.bot && x.team === (B ? 0 : 1)); let base = new V(), dir = [0, 0];
  const step = window.__inkwave.debug.step; a.remote = true; a.bot = null; a._bub = undefined; a._bossEase = undefined;
  G.netm = new Proxy({ applyRemote(x) { x.pos.copy(base); x.vel.set(dir[0] * 20, 0, dir[1] * 20); x.weaponRunner.dashT = B ? 0.15 : 0; x.weaponRunner.dashDir.set(dir[0], 0, dir[1]); x.weaponRunner.dodgeT = 0.15; x.weaponRunner.dodgeDir.set(dir[0], 0, dir[1]); x.grounded = true; x.alive = true; x.hp = 100; x._finishFrame(1 / 60); }, shouldApplyHit: () => 'drop', isHost: true }, { get: (t, k) => k in t ? t[k] : (typeof k === 'string' ? () => undefined : undefined) });
  let calls = 0, mv = 0, mx = 0; let line = 0, moved = 0, far = 0, n = 0, bub = 0, ease = 0;
  for (let q = 0; q < 400; q++) {
    const w = rng() * 6.283; dir = [Math.sin(w), Math.cos(w)];
    if (B) { const u = rng() * 6.283, d = rng() * 3; base.set(B.pos.x + Math.sin(u) * d, B.pos.y, B.pos.z + Math.cos(u) * d); }
    else { const p = G.nav.nodes[Math.floor(rng() * G.nav.nodes.length)]; base.set(p.x, p.y, p.z); G.specials.world = G.specials.world.filter((x) => x.kind !== 'bubble'); const W = { kind: 'bubble', dead: false, held: false, team: 0, r: 2, pos: new V(p.x + rng(), p.y + 1, p.z + rng()), vel: new V(), over: new Set([a]), owner: m.actors.find((x) => x.team === 0), update: () => true, dispose() {}, mesh: { position: new V(), material: { uniforms: { uHit: { value: 0 } } } }, life: 9, t: 0, charge: 0, explode() {}, _pop() {} }; G.specials.world.push(W); const { easeOut } = await import('./src/game/bubbleHold.js'); W.update = function (dt) { calls++; const x0 = a.pos.x, z0 = a.pos.z; easeOut(this, a, dt || 1 / 60); const s = Math.hypot(a.pos.x - x0, a.pos.z - z0); if (s > 1e-6) mv++; mx = Math.max(mx, s); return true; }; }
    for (let f = 0; f < 3; f++) { step(16.7); n++; const R = a.weaponRunner; if (Math.abs(R.dashDir.x - dir[0]) + Math.abs(R.dashDir.z - dir[1]) + Math.abs(R.dodgeDir.x - dir[0]) + Math.abs(R.dodgeDir.z - dir[1]) > 1e-9) line++; const d = Math.hypot(a.pos.x - base.x, a.pos.z - base.z); if (d > 1e-6) { moved++; far = Math.max(far, d); } if (a._bub) bub++; if (a._bossEase) ease++; }
  }
  G.netm = null; out.push({ name: 'a remote body: its roll / dash line is never written here', ok: line === 0, info: { frames: n, line } });
  out.push({ name: 'no hold mark and no boss ease is kept for it', ok: !bub && !ease, info: { bub, ease } });
  out.push({ name: 'moved here for one frame only, no more than a run plus the drift', ok: far < 0.14, info: { calls, mv, mx: +mx.toFixed(3), state: m.state, moved, far: +far.toFixed(4) } });
  return out;
})()
