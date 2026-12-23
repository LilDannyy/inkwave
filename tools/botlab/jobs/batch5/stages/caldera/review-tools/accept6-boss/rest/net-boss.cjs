// two clients, Boss Battle on caldera, local relay. Each screen measures, after its own push, every squad body as it shows it.
module.exports = async ({ clients, R, wait, say, args }) => {
  const [A, B] = clients, J = async (c, code) => JSON.parse(await c.js(`JSON.stringify(${code})`));
  const MAP = (/map=(\w+)/.exec(args || '') || [])[1] || 'caldera', SECS = +((/secs=(\d+)/.exec(args || '') || [])[1] || 120);
  const code = await A.js(`__G.net.create('Hosty')`);
  await A.js(`__G.net.setSettings({ mode: 'boss', map: '${MAP}', time: 'day', duration: 240, botCount: 6 }); 1`);
  await B.js(`__G.net.join(${JSON.stringify(code)}, 'Guesty').then(() => 1)`);
  await A.until(`__G.net.lobby.players.length === 2`, 15000);
  await B.js(`__G.net.setMe({ ready: true }); 1`); await A.until(`__G.net.canStart()`, 8000); await A.js(`__G.net.start()`);
  for (const c of [A, B]) await c.until(`__G.net.state === 'match' && __G.match && __G.match.state === 'playing' && !!__G.boss`, 200000, 250);
  const inst = `(async () => { const { FLOOR_BODY } = await import('./src/boss/bossNav.js'), { on } = await import('./src/core/ctx.js'); const B = __G.boss, m = __G.match;
    const O = window.__O = { frames: 0, dt: 0, dtMax: 0, sp: [], deaths: [], own: { moved: 0, max: 0, over03: 0, fro: 0 }, rem: { max: 0, stepOver1: 0 }, cur: {}, last: {}, vl: {}, samp: [] };
    const dep = (x, z) => { const s = Math.sin(B.yaw), c = Math.cos(B.yaw), Q = FLOOR_BODY.map((b) => [B.pos.x + s * b.z, B.pos.z + c * b.z, b.r + 0.75]); if (Q.every((q) => Math.hypot(x - q[0], z - q[1]) >= q[2])) return 0; let best = 9;
      for (const q of Q) for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36, px = q[0] + Math.cos(a) * q[2], pz = q[1] + Math.sin(a) * q[2]; if (Q.every((w) => w === q || Math.hypot(px - w[0], pz - w[1]) >= w[2])) best = Math.min(best, Math.hypot(px - x, pz - z)); } return best; };
    window.__dep = dep; const T = () => performance.now() / 1000, t0 = T();
    on('splatted', (e) => O.deaths.push({ t: +(T() - t0).toFixed(1), who: e.victim.name, bot: !!e.victim.isBot, team: e.victim.team, remote: !!e.victim.remote, cause: e.cause, at: [e.victim.pos.x, e.victim.pos.y, e.victim.pos.z].map((v) => +v.toFixed(2)) }));
    const pa = B._pushActors; let lt = T(); B._pushActors = function (dt) { const now = T(); O.frames++; O.dt += now - lt; O.dtMax = Math.max(O.dtMax, now - lt); lt = now; const P = m.actors.map((a) => [a.pos.x, a.pos.z]); pa.call(this, dt);
      m.actors.forEach((a, i) => { if (a.team !== 0) return; const px = a.pos.x - P[i][0], pz = a.pos.z - P[i][1], d = Math.hypot(px, pz), K = a.nid, me = !a.remote, L = O.last[K];
        if (me && d > 1e-4) { O.own.moved++; O.own.max = Math.max(O.own.max, d); if (d > 0.3) O.own.over03++; const v = O.vl[K]; if (v && now - v[2] < 0.25 && d > 0.1 && v[0] * px + v[1] * pz < -0.5 * d * Math.hypot(v[0], v[1])) O.own.fro++; if (d > 0.1) O.vl[K] = [px, pz, now]; }
        if (!me && L && a.alive && L[3]) { const s = Math.hypot(a.pos.x - L[0], a.pos.z - L[1]); O.rem.max = Math.max(O.rem.max, s); if (s > 1 && !a.superJumpState) O.rem.stepOver1++; } O.last[K] = [a.pos.x, a.pos.z, now, a.alive];
        const dd = a.alive && !a.superJumpState && a.pos.y < B.pos.y + 4.2 ? dep(a.pos.x, a.pos.z) : 0, c = O.cur[K]; if (dd > 0.3) { if (!c) O.cur[K] = { who: a.name, remote: !me, bot: !!a.isBot, t: +(now - t0).toFixed(1), s: now, max: dd, mv: B.move && B.move.id, at: [a.pos.x, a.pos.y, a.pos.z].map((v) => +v.toFixed(2)) }; else c.max = Math.max(c.max, dd); } else if (c) { delete O.cur[K]; c.d = +(now - c.s).toFixed(3); c.max = +c.max.toFixed(2); O.sp.push(c); } }); };
    return 1; })()`;
  await A.js(inst); await B.js(inst); const t0 = Date.now(), pos = [];
  while (Date.now() - t0 < SECS * 1000) { await wait(1500); const q = `({ s: __G.match.state, b: [__G.boss.pos.x, __G.boss.pos.z, __G.boss.yaw, __G.boss.hp / __G.boss.maxHp, __G.boss.bt], me: [__G.local.pos.x, __G.local.pos.z], al: __G.local.alive, mv: __G.boss.move && __G.boss.move.id })`; const [a, b] = await Promise.all([J(A, q), J(B, q)]); pos.push([a, b]); if (a.s !== 'playing') break; }
  const sum = (o) => { const s = o.sp; return { fps: +(o.frames / o.dt).toFixed(0), dtMax: +o.dtMax.toFixed(2), own: { ...o.own, max: +o.own.max.toFixed(3), spells: s.filter((e) => !e.remote).length, longest: Math.max(0, ...s.filter((e) => !e.remote).map((e) => e.d)) }, remote: { ...o.rem, spells: s.filter((e) => e.remote).length, longest: Math.max(0, ...s.filter((e) => e.remote).map((e) => e.d)) }, over065: s.filter((e) => e.d > 0.65), deaths: o.deaths.filter((d) => d.team === 0).reduce((m, d) => (m[d.cause] = (m[d.cause] || 0) + 1, m), {}), lava: o.deaths.filter((d) => d.cause === 'lava') }; };
  const oa = await J(A, `__O`), ob = await J(B, `__O`), sa = sum(oa), sb = sum(ob);
  const gap = pos.map(([a, b]) => Math.hypot(a.b[0] - b.b[0], a.b[1] - b.b[1])); R('the two screens show the same boss (gap at the same wall time, m)', Math.max(...gap) < 8, { n: gap.length, mean: +(gap.reduce((x, y) => x + y, 0) / gap.length).toFixed(2), max: +Math.max(...gap).toFixed(2), bt: pos.slice(-1)[0].map((p) => +p.b[4].toFixed(2)), hp: pos.slice(-1)[0].map((p) => +p.b[3].toFixed(3)) });
  R('host: 0 lava deaths', !sa.lava.length, sa); R('guest: 0 lava deaths', !sb.lava.length, sb);
  R('host: no body over 0.3 m in the boss for over 0.65 s', !sa.over065.length, sa.over065); R('guest: the same', !sb.over065.length, sb.over065);
  // second part: the guest's kid, its brain off, nothing pressed, put 1 m deep into the boss as the GUEST sees it, on floor; and just in front of it
  if ((await J(A, `__G.match.state`)) === 'playing' && !/part=1/.test(args || '')) {
    const n0 = ob.sp.length; const res = await B.js(`(async () => { const me = __G.local, B = __G.boss, L = __G.level, out = []; const bot = me.bot; me.bot = null; const W = (ms) => new Promise((r) => setTimeout(r, ms));
      for (let i = 0; i < 24 && __G.match.state === 'playing' && !B.dead; i++) { while (!me.alive || me.superJumpState) await W(100); me.intent.move.set(0, 0, 0); me.intent.jump = me.intent.fire = me.intent.squid = false; me.invuln = 9; let x, z, y, k = 0;
        do { const a = i * 1.9 + k, r = i % 2 ? 1.2 : 2.6; x = B.pos.x + Math.sin(a) * r; z = B.pos.z + Math.cos(a) * r; y = L.groundHeight(x, z, B.pos.y + 1); } while (Math.abs(y - B.pos.y) > 0.4 && ++k < 20);
        me.pos.set(x, y + 0.02, z); me.vel.set(0, 0, 0); const d0 = window.__dep(x, z); const t0 = performance.now(); let tOut = null, maxAfter = 0, ymin = 9; while (performance.now() - t0 < 1500) { await W(15); const d = window.__dep(me.pos.x, me.pos.z); ymin = Math.min(ymin, me.pos.y); if (d < 0.05 && tOut === null) tOut = performance.now() - t0; if (tOut !== null) maxAfter = Math.max(maxAfter, d); }
        out.push({ d0: +d0.toFixed(2), out: tOut && Math.round(tOut), after: +maxAfter.toFixed(2), y: +ymin.toFixed(2), alive: me.alive, mv: B.move && B.move.id, from: [+x.toFixed(1), +z.toFixed(1)], to: [+me.pos.x.toFixed(1), +me.pos.z.toFixed(1)] }); }
      me.bot = bot; return JSON.stringify(out); })()`); const P = JSON.parse(res), ob2 = await J(B, `__O`), oa2 = await J(A, `__O`);
    R('guest idle, put in the boss: alive, on its floor, out within 0.65 s', P.length > 10 && P.every((p) => p.alive && p.y > 0.6 && p.out !== null && p.out < 650), P);
    R('...and on the host\'s screen that kid is over 0.3 m in for at most', true, { host: oa2.sp.filter((e) => e.who === 'Guesty').slice(-24).map((e) => [e.d, e.max]), guest: ob2.sp.slice(n0).filter((e) => e.who === 'Guesty').map((e) => [e.d, e.max]) });
  }
  R('console clean', !A.log.length && !B.log.length, { a: A.log.slice(0, 5), b: B.log.slice(0, 5) });
};
