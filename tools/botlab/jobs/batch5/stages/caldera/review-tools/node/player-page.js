// the real player in the real page: P1's brain taken off, the game's own PlayerController and keys on it; 24 presses of fire + jump; every frame's state hashed (compare two trees)
(async () => {
  const g = window.__inkwave, G = window.__G, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i });
  const { PlayerController } = await import('./src/game/player.js'), { on } = await import('./src/core/ctx.js'), { MITTS } = await import('./src/game/kits/mitts.js');
  const m = g.match, dbg = g.debug, me = m.local; dbg.freeze();
  for (const a of m.actors) if (a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = a.intent.sub = a.intent.special = false; }
  me.bot = null; me.setWeapon('mitts'); m.lava?.debugT(12); dbg.step(1000 / 60);
  const ctrl = new PlayerController(me, g.rig, g.input), I = g.input, r = (v) => +v.toFixed(4); let s = 7; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const nodes = G.nav.nodes.filter((n) => G.nav.valid?.[n.id] !== 0 && Math.abs(G.level.groundHeight(n.x, n.z, n.y + 0.3) - n.y) < 0.1 && !m.stage.wet(n.x, n.z, n.y, 6));
  let h = 2166136261, cur = null, f = 0; const mix = (t) => { for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } };
  on('mitts:leap', (e) => { if (e.actor === me && cur) { cur.leap = f; cur.c = r(e.charge); cur.v = me.vel.toArray().map(r); } });
  on('mitts:land', (e) => { if (e.actor === me && cur && !cur.land) cur.land = [f, ...me.pos.toArray().map(r)]; });
  const rows = [], preview = { n: 0 };
  for (let q = 0; q < 24; q++) {
    const n = nodes[(rnd() * nodes.length) | 0], run = rnd() < 0.5, hold = 3 + ((rnd() * 70) | 0);
    if (!me.alive) me.respawn(); me.weaponRunner.reset(); me.pos.set(n.x, n.y + 0.02, n.z); me.vel.set(0, 0, 0); me.ink = 100; me.invuln = 9; g.rig.yaw = rnd() * 6.283; g.rig.pitch = -0.2 + rnd() * 0.6;
    cur = { q, run, hold }; f = -12;
    for (; f < hold + 75; f++) {
      dbg.key('KeyW', run && f < hold); dbg.key('Space', f >= 0 && f < hold); I.mouse.left = f >= -4 && f < hold + 20; I.mouse.dx = I.mouse.dy = 0;
      ctrl.enabled = true; ctrl.update(1 / 60); me.aimYaw = g.rig.yaw; me.aimPitch = g.rig.pitch; G.time += 1 / 60; me.update(1 / 60);
      const k = MITTS.K(me.weaponRunner); if (k.charging && cur.charge0 === undefined) cur.charge0 = f;
      mix([r(me.pos.x), r(me.pos.y), r(me.pos.z), r(me.vel.x), r(me.vel.y), r(me.vel.z), r(me.ink), +k.charging, r(k.charge), +k.leaping, +k.cling].join());
    }
    rows.push(cur); cur = null; dbg.key('KeyW', false); dbg.key('Space', false); I.mouse.left = false;
  }
  const L = rows.filter((x) => x.leap !== undefined);
  R('a player without a brain charges on fire + jump and leaps when jump is let go', !me.isBot && !me.bot && L.length >= 20 && L.every((x) => Math.abs(x.leap - x.hold) <= 1), { hash: (h >>> 0).toString(16), leaps: L.length, of: rows.length, rows });
  return out;
})()
