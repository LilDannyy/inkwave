// reviewer's trial: bodies set down on and against every Organ at LOW, in the rise, at HIGH, in the fall: hung in the air / pressed?
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i === undefined ? undefined : JSON.parse(JSON.stringify(i)) });
  const THREE = await import('three');
  let s0 = 5; const rnd = () => { s0 = (s0 + 0x6d2b79f5) >>> 0; let t = s0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const r2 = (v) => Math.round(v * 100) / 100, lvl = __G.level, Lv = g.match.lava, dbg = g.debug, V = (x, y, z) => new THREE.Vector3(x, y, z);
  dbg.freeze();
  const frame = () => { g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; } };
  const me = g.match.local, bots = g.match.actors.filter((a) => a.bot && a !== me);
  for (const b of bots) { b.bot.update = () => {}; b.isBot = false; }
  const org = Lv.riders.filter((q) => !q.r.sink), hung = [], pinned = [], per = {}; let n = 0, died = 0;
  const w0 = performance.now();
  for (let k = 0; k < 220 && performance.now() - w0 < 420000; k++) for (const t0 of [12, 34.8, 50, 69.8]) {
    Lv.debugT(t0 + rnd() * 6); frame();
    const L = [];
    bots.forEach((a, i) => { const q = org[(k * bots.length + i) % org.length], an = rnd() * 6.283, d = Math.sqrt(rnd()) * (q.r.r + 0.7); if (!a.alive) a.respawn(); a.weaponRunner?.reset?.(); a.specialActive = null; a.invuln = 1e6; a.pos.set(q.r.x + Math.cos(an) * d, q.top + 0.1 + rnd() * 2, q.r.z + Math.sin(an) * d); if (lvl.pointInside(a.pos.clone().setY(a.pos.y + 0.6), 0.3)) { a.pos.y += 1.6; } const v = rnd() < 0.5 ? 0 : 6, h = rnd() * 6.283; a.vel.set(Math.cos(h) * v, 0, Math.sin(h) * v); a.grounded = false; a.intent.move.set(0, 0, 0); a.intent.jump = a.intent.squid = a.intent.fire = false; if (L.some((l) => l.a.pos.distanceTo(a.pos) < 1.2)) { const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.1, p.z); return; } L.push({ a, id: q.r.id, air: 0, worst: 0, last: a.pos.clone(), p0: a.pos.clone() }); });
    for (let i = 0; i < 150; i++) { frame(); for (const l of L) { if (!l.a.alive) continue; const still = Math.hypot(l.a.pos.x - l.last.x, l.a.pos.z - l.last.z) < 0.01; if (!l.a.grounded && still && Math.abs(l.a.vel.y) < 30 && i > 60) { l.air++; if (l.air > l.worst) { l.worst = l.air; l.at = l.a.pos.toArray().map(r2); } } else l.air = 0; l.last.copy(l.a.pos); } }
    // then walk one way out for 1 s
    const at = L.map((l) => l.a.pos.clone()); for (const l of L) { const q = org.find((z) => z.r.id === l.id), dx = l.a.pos.x - q.r.x, dz = l.a.pos.z - q.r.z, d = Math.hypot(dx, dz) || 1; l.mx = [dx / d, dz / d]; }
    for (let i = 0; i < 60; i++) { for (const l of L) l.a.intent.move.set(l.mx[0], 0, l.mx[1]); frame(); }
    L.forEach((l, i) => { n++; const P = (per[l.id] ||= { n: 0, hung: 0, died: 0 }); P.n++; if (!l.a.alive) { died++; P.died++; return; } const out1 = r2(Math.hypot(l.a.pos.x - at[i].x, l.a.pos.z - at[i].z)); if (l.worst > 30) { P.hung++; hung.push([l.id, t0, r2(l.worst / 60), l.at, 'walks out ' + out1]); if (out1 < 0.5) { l.a.intent.move.set(-l.mx[0], 0, -l.mx[1]); pinned.push([l.id, t0, l.at, out1]); } } });
  }
  R('no body hangs in the air unmoved over 0.5 s on or by an Organ', hung.length === 0, { n, died, hung: hung.length, eg: hung.slice(0, 20), per });
  R('… and none that hangs is held there against a 1 s walk outward', pinned.length === 0, { n: pinned.length, eg: pinned.slice(0, 12) });
  return out;
})()
