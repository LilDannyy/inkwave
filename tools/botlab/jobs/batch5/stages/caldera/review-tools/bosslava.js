// reviewer 5 (play): Boss Battle on caldera — every squad death in the lava, with its trail (the last 1.5 s: pos, vel,
// grounded, move, bot mode, the boss's move and distance, last damage), over a stepped 180 s match at 60 Hz.
//   MAP=caldera MODE=boss PAGE=.../bosslava.js
(async () => {
  const g = window.__inkwave, m = g.match, dbg = g.debug, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const boss = __G.boss, Lv = m.lava;
  R('boss match + lava', m.mode === 'boss' && !!boss, { lava: !!Lv, y: Lv ? +Lv.y.toFixed(2) : null });
  if (!boss) return out;
  const { on } = await import('./src/core/ctx.js');
  dbg.freeze();
  const r2 = (v) => Math.round(v * 100) / 100;
  const squad = m.actors.filter((a) => a.team === 0 || a.bot);
  const tr = new Map(squad.map((a) => [a, []]));
  const deaths = [];
  const off = on('splatted', (e) => { const T = tr.get(e.victim); deaths.push({ who: e.victim.name, bot: !!e.victim.bot, kit: e.victim.weapon?.kind, cause: e.cause, t: r2(m.clock ?? 0), at: [r2(e.victim.pos.x), r2(e.victim.pos.y), r2(e.victim.pos.z)], attacker: e.attacker ? (e.attacker.name || 'boss?') : null, trail: T ? T.slice(-45) : null }); });
  let simT = 0;
  for (let i = 0; i < 180 * 60 && m.state !== 'finish' && !boss.dead; i++) {
    dbg.step(1000 / 60); simT += 1 / 60;
    if (i % 3 === 0) for (const a of squad) { const T = tr.get(a); if (!a.alive) continue; T.push([r2(simT), r2(a.pos.x), r2(a.pos.y), r2(a.pos.z), a.grounded ? 'g' : 'a', r2(Math.hypot(a.vel.x, a.vel.z)), r2(a.vel.y), a.bot ? a.bot.mode : 'me', a.intent ? [r2(a.intent.move.x), r2(a.intent.move.z)] : null, boss.move?.id || '-', r2(Math.hypot(boss.pos.x - a.pos.x, boss.pos.z - a.pos.z)), r2(a.lastDamage ?? -1), a.form]); if (T.length > 120) T.shift(); }
  }
  off();
  const lava = deaths.filter((d) => d.cause === 'lava');
  R('no squad death in the lava (Boss Battle holds it LOW)', lava.length === 0, { lavaY: Lv ? r2(Lv.y) : null, simT: r2(simT), deaths: deaths.length, causes: deaths.map((d) => d.cause), lava });
  return out;
})();
