// reviewer (acceptance review 4): a seeded 180 s Turf War on caldera stepped at 60 Hz — paint totals, travel, swim travel,
// and (head only) the frames a swimming bot has the lava cap on. PAGE_ARGS 'seed=N'
(async () => {
  const g = window.__inkwave, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info: info === undefined ? undefined : JSON.parse(JSON.stringify(info)) });
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  let s = (+(opt.seed || 1) * 2654435761) >>> 0;
  Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  await g.api.startMatch({ mapId: opt.map || 'caldera', mode: 'turf', duration: 180 });
  for (let i = 0; i < 400 && g.match?.state !== 'playing'; i++) await new Promise((r) => setTimeout(r, 100));
  const dbg = g.debug; dbg.freeze();
  const m = g.match, P = new Map();
  for (const a of m.actors) P.set(a, { x: a.pos.x, z: a.pos.z, d: 0, sw: 0, swF: 0, capF: 0, w: a.weapon?.kind });
  let simT = 0, deaths = {};
  const { on } = await import('./src/core/ctx.js');
  const off = on('splatted', (e) => { const c = String(e.cause || '?'); deaths[c] = (deaths[c] || 0) + 1; });
  while (simT < 181 && (m.state === 'playing' || simT < 2)) {
    dbg.step(1000 / 60); simT += 1 / 60;
    for (const a of m.actors) { const q = P.get(a); const dd = Math.hypot(a.pos.x - q.x, a.pos.z - q.z); if (a.alive && dd < 2) { q.d += dd; if (a.form === 'squid' && a.submerged) { q.sw += dd; q.swF++; if (a.bot?._swC?.near && a.intent.squid) q.capF++; } } q.x = a.pos.x; q.z = a.pos.z; }
  }
  off();
  const cov = __G.paint.coverage().map((c) => +(c * 100).toFixed(2));
  const rows = [...P.values()].map((q) => [q.w, Math.round(q.d), Math.round(q.sw), q.swF, q.capF]);
  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  R('turf', true, { seed: opt.seed, cov, travel: sum(1), swim: sum(2), swimFrames: sum(3), capFrames: sum(4), deaths, rows, simT: +simT.toFixed(1) });
  return out;
})();
