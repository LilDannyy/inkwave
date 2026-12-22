// [b5-caldera] fix round A6.8: a Bubble Blower bubble is one size, and there or gone, on every screen (specials.js Bubble
// netEvent / update, netGhost, adoptBubbles, dropBubbles). Three real clients on the local relay: A (the host) and C on one
// team, B on the other. B blows, A shoots and rolls (Twinfire), C is the bystander and the forger.
//   a  A's shots at its own copy: every screen has the owner's size (each step, and once the shots stop); 10 records a second at most
//   d  a record about it from C (under B's name and under its own) changes nothing; the owner's own are clamped, never grow it
//   b  shot down to the smallest (it never goes by enemy fire): A rolls through the old rim and is held at the new one
//   c  its ends, every screen within the limit, then A rolls across the place: blown up by its own team; time up; time up with
//      the owner's clock behind, and ahead (a machine under 24 fps runs its clock slow); after its owner was splatted; its
//      owner gone in Practice (it goes too); its owner gone in a Turf War (the host has it: it shrinks and ends for both)
//   e  its owner gone in the moment one of their bubbles blew and another was let go and shrunk (a Turf War; those records
//      still queued on the host's screen): the blast hurts each kid beside it once, and the other bubble is on both screens
// Every time is Date.now() of one machine. Limits: plain 0.25 s a step, 0.5 s the rest; with NET_ARGS=lag=1 (every client
// receives 150 ms late + up to 60 ms, in order) 0.8 s for both: 0.1 the record's spacing + 0.05 the tick + 0.21 the wire + at
// most 0.3 the playback buffer, and two frames.
//   CLIENTS=3 Q0=autopilot Q1=autopilot Q2=autopilot NET=tools/botlab/tests/net-bubble-size.cjs [NET_ARGS=lag=1;only=e] WATCHDOG=900000 tools/botlab/run.sh tools/botlab/netpage.cjs
module.exports = async ({ clients, R, wait, say, open, close, args }) => {
  const opt = Object.fromEntries((args || '').split(';').filter(Boolean).map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]));
  const LAG = opt.lag === '1', STEP = LAG ? 800 : 250, LIM = LAG ? 800 : 500;
  const Q = LAG ? 'autopilot&netlag=150&netjitter=60' : 'autopilot';
  for (let i = 0; i < 3; i++) await open(i, Q);
  const [A, B, C] = clients, J = async (c, code) => JSON.parse(await c.js(`JSON.stringify(${code})`));
  const code = await A.js(`__G.net.create('Hosty')`);
  const TA = {};
  const match = async (settings, ready) => {
    await A.js(`__G.net.setSettings(${JSON.stringify(settings)}); 1`);
    for (const [c, nm] of [[B, 'Guesty'], [C, 'Thirdy']]) if (!(await c.js(`!!__G.net.lobby && __G.net.lobby.players.length > 0 && __G.net.state !== 'offline'`).catch(() => false))) await c.js(`__G.net.join(${JSON.stringify(code)}, '${nm}').then(() => 1)`);
    await A.until(`__G.net.lobby.players.length === 3`, 20000);
    const ids = []; for (const c of [A, B, C]) ids.push(await c.js(`__G.net.myId`));
    const team = (i) => `__G.net.lobby.players.find((p) => p.id === ${JSON.stringify(ids[i])}).team`;
    const ta = await A.js(team(0));
    await B.js(`__G.net.setMe({ team: ${1 - ta} }); 1`); await C.js(`__G.net.setMe({ team: ${ta} }); 1`);
    await A.until(`${team(1)} === ${1 - ta} && ${team(2)} === ${ta}`, 10000);
    if (ready) { for (const c of [B, C]) await c.js(`__G.net.setMe({ ready: true }); 1`); await A.until(`__G.net.canStart()`, 10000); }
    await A.js(`__G.net.start()`);
    for (const c of [A, B, C]) await c.until(`__G.net.state === 'match' && __G.match && !__G.match.attract && __G.match.state === 'playing'`, 120000, 250);
    for (const c of [A, B, C]) await c.js(ARM);
    TA.a = await A.js(`__G.match.local.nid`); TA.b = await B.js(`__G.match.local.nid`); TA.c = await C.js(`__G.match.local.nid`);
    await A.js(`__G.match.local.setWeapon('twins'); 1`);
    // a flat lane 10.5 m long and 4.8 m wide
    return J(A, `(() => { const L = __G.level; for (const n of [...__G.nav.nodes].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))) for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, dx = Math.cos(an), dz = Math.sin(an); let ok = true;
      for (let l = -0.5; l <= 10 && ok; l += 0.7) for (let h = -2.4; h <= 2.4 && ok; h += 0.6) ok = Math.abs(L.groundHeight(n.x + dx * l - dz * h, n.z + dz * l + dx * h, n.y + 5) - n.y) < 0.08; if (ok) return { x: n.x, y: n.y, z: n.z, dx, dz }; } return null; })()`);
  };
  // on every page: the kid runs window.__act (bots stand still), and each frame notes every bubble's size and when it goes
  const ARM = `(async () => { const { PLAYER } = await import('./src/config.js'); window.__act = null;
    const still = () => { for (const a of __G.match ? __G.match.actors : []) if (a.bot && !a.bot.__still) { a.bot.__still = 1; const me = a === __G.match.local; a.bot.update = () => { const it = a.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.special = it.jump = false; if (me && a.alive) { a.invuln = window.__mortal ? 0 : 1e6; window.__act?.(a, it); } }; } };
    const nm = __G.netm; window.__sent = []; const rk = nm.recKit.bind(nm); nm.recKit = (a, k, d) => { if (k === 'sp' && d[0] === 3 && d[2] === 'r') window.__sent.push([Date.now(), d[1], d[3]]); return rk(a, k, d); };
    still(); if (window.__b) { window.__b = {}; return 1; }   // (a new match: a reopened page counts its bubbles from 1 again)
    window.__b = {}; window.__leave = null; __G.net.on('leave', () => { window.__leave = Date.now(); });
    window.__w = (gid) => __G.specials.world.find((x) => x.kind === 'bubble' && x.gid === gid && !x.dead && !x.held) || null;
    const g = window.__inkwave, f = g._frame.bind(g);
    g._frame = (...q) => { still(); const o = f(...q), t = Date.now(), live = new Set();
      for (const w of __G.specials.world) if (w.kind === 'bubble' && !w.dead && !w.held) { live.add(String(w.gid)); const e = window.__b[w.gid] || (window.__b[w.gid] = { on: t, log: [], end: null }); if (!e.log.length || e.log[e.log.length - 1][1] !== w.r) e.log.push([t, w.r]); }
      for (const k in window.__b) if (!live.has(k) && window.__b[k].end === null) window.__b[k].end = t;
      window.__tick?.(PLAYER); return o; };
    return 1; })()`;
  let S = null;
  const put = (c, l, back) => c.js(`(() => { const me = __G.match.local, y = Math.atan2(${back ? '-' : ''}${'(' + S.dx + ')'}, ${back ? '-' : ''}${'(' + S.dz + ')'}); me.pos.set(${S.x} + ${S.dx} * ${l}, ${S.y} + 0.02, ${S.z} + ${S.dz} * ${l}); me.vel.set(0, 0, 0); me.yaw = me.aimYaw = y; me.aimPitch = 0; if (me.bot) { me.bot.aimYaw = y; me.bot.aimPitch = 0; } me.netTp = (me.netTp || 0) + 1; return 1; })()`);
  const others = () => [A, C].filter((c) => !c.closed);
  // B lets one bubble go (keep: the special runs on) → its gid, once every screen has it
  const blow = async (keep) => {
    await put(B, 0, false); await put(A, 9.5, true); await put(C, 9.5, true); await wait(700);
    const had = await J(B, `Object.keys(window.__b)`);
    await B.js(`(() => { const me = __G.match.local; if (me.specialActive) __G.specials.end(me, 'time'); me.specialId = 'blower'; me.special = me.specialCost(); me._startSpecial(); window.__act = (a, it) => { it.fire = true; }; return 1; })()`);
    await wait(1350); await B.js(`(window.__act = null, 1)`);
    await B.until(`Object.keys(window.__b).some((k) => !${JSON.stringify(had)}.includes(k))`, 5000, 40);
    const gid = +(await J(B, `Object.keys(window.__b)`)).find((k) => !had.includes(k));
    if (!keep) await B.js(`(() => { const me = __G.match.local; if (me.specialActive) __G.specials.end(me, 'time'); return 1; })()`);
    for (const c of others()) await c.until(`!!window.__w(${gid})`, 5000, 40);
    await wait(900);
    return gid;
  };
  // n shots of c's kid at its own copy, straight at the middle
  const shoot = (c, gid, n, dmg, gap) => c.js(`new Promise((ok) => { let k = 0; const id = setInterval(() => { const w = window.__w(${gid}), me = __G.match.local; if (!w || k++ >= ${n}) { clearInterval(id); ok(1); return; }
    const from = me.pos.clone(); from.y += 1; __G.projectiles.fireCustom(me, from, w.pos.clone().sub(from).normalize(), { speed: 40, damage: ${dmg}, range: 30, grav: 0, drag: 0, straight: 99, radius: 0.3 }); }, ${gap}); })`);
  const size = (c, gid) => J(c, `(() => { const w = window.__w(${gid}); return w ? +w.r.toFixed(3) : null; })()`);
  const sizes = async (gid) => { const o = []; for (const c of [A, B, C]) o.push(c.closed ? 'left' : await size(c, gid)); return o; };
  const log = (c, gid) => J(c, `window.__b[${gid}] || null`);
  const lane = (gid) => J(A, `(() => { const w = window.__w(${gid}); return w ? (w.pos.x - ${S.x}) * ${S.dx} + (w.pos.z - ${S.z}) * ${S.dz} : null; })()`);
  // A: two chained Twinfire rolls down the lane from l; every frame of it: its place along the lane. → { rolls, min }
  const roll = async (l) => {
    await put(A, l, true); await wait(LAG ? 500 : 300);
    await A.js(`(() => { const me = __G.match.local; me.ink = 100; me.weaponRunner.rollLock = 0; me.weaponRunner.rollsUsed = 0; let t0 = null, was = 0, k = 0; window.__rolls = 0; window.__min = 99;
      window.__act = (a, it) => { if (t0 === null) t0 = __G.time; const t = __G.time - t0, r = a.weaponRunner; if (r.dodgeT > was + 0.05) window.__rolls++; was = r.dodgeT; window.__min = Math.min(window.__min, (a.pos.x - ${S.x}) * ${S.dx} + (a.pos.z - ${S.z}) * ${S.dz}); if (t > 0.9) return; it.move.set(${-S.dx}, 0, ${-S.dz}); it.fire = true; it.jump = t > 0.05 && window.__rolls < 2 && k++ % 4 < 2; }; return 1; })()`);
    await wait(1050);
    return J(A, `{ rolls: window.__rolls, min: +window.__min.toFixed(2) }`);
  };
  // gone on every screen: how far apart (ms), and A then rolls across where it stood
  const ended = async (name, gid, at, from = null) => {
    for (const c of [A, B, C]) if (!c.closed) await c.until(`window.__b[${gid}].end !== null`, 14000, 50).catch(() => null);
    const e = []; for (const c of [A, B, C]) e.push(c.closed ? null : (await log(c, gid)).end);
    const t = e.filter((x, i) => ![A, B, C][i].closed), all = t.every((x) => x !== null), apart = all ? Math.max(...t) - Math.min(...t) : null;
    const late = from && all ? Math.max(...[A, C].map((c, i) => e[i ? 2 : 0] - from[i])) : null;
    const q = all ? await roll(at + 3) : null;
    R(`c ${name}: gone from every screen within ${LIM} ms, and A rolls across the place`, all && apart <= LIM && (!from || late <= LIM) && q.rolls >= 1 && q.min < at - 0.5, { apartMs: apart, ...(from ? { afterLeaveMs: late } : {}), roll: q, at: +at.toFixed(2) });
  };
  const life = (c, gid, v) => c.js(`(() => { const w = window.__w(${gid}); if (w) w.life = ${v}; return 1; })()`);

  S = await match({ mode: 'practice', map: 'saltpan', time: 'day', botCount: 0 }, false);
  R('three players, A and C against B, a flat open lane', !!S, S); if (!S) return;
  await A.js(`(window.__act = (a, it) => { it.fire = true; }, 1)`); await wait(400); await A.js(`(window.__act = null, 1)`);   // (the first shots build their effects: a long frame)

  let gid, at;
  full: { if (opt.only === 'e') break full;   // (NET_ARGS=only=e: the last case alone)
  // ---- a: the size
  gid = await blow(); at = await lane(gid);
  await shoot(A, gid, 14, 11, 60); await wait(LAG ? 1500 : 1100);
  const own = await log(B, gid), fin = own.log[own.log.length - 1], steps = {};
  let ok = own.log.length > 5, worst = 0, worstEnd = 0;
  for (const [n, c] of [['A', A], ['C', C]]) {
    const L = (await log(c, gid)).log, until = (v, tol) => (L.find((q) => q[1] <= v + tol) || [Infinity])[0];
    const d = own.log.slice(1).map(([t, v]) => until(v, 0.05) - t), dE = until(fin[1], 0.05) - fin[0];
    steps[n] = { stepMs: Number.isFinite(Math.max(...d)) ? Math.max(...d) : 'never', settledMs: Number.isFinite(dE) ? dE : 'never' };
    worst = Math.max(worst, ...d); worstEnd = Math.max(worstEnd, dE);
  }
  const sz = await sizes(gid), sent = (await J(B, `window.__sent`)).filter((q) => q[1] === gid), gaps = sent.slice(1).map((q, i) => q[0] - sent[i][0]);
  R(`a after 14 enemy shots every screen has the owner's size to 0.05 m within ${LIM} ms of its last change`, ok && worstEnd <= LIM && sz.every((x) => x !== null && Math.abs(x - sz[1]) <= 0.05) && sz[1] < 1.8, { sizes: sz, ...steps });
  R(`a each step of it reached every screen (to 0.05 m) within ${STEP} ms`, ok && worst <= STEP, { ownerSteps: own.log.length - 1, ...steps });
  await wait(600);
  const later = (await J(B, `window.__sent`)).filter((q) => q[1] === gid).length;
  R('a its size is sent only when it changes, 10 times a second at most', sent.length >= 3 && sent.length < own.log.length && Math.min(...gaps) >= 80 && later === sent.length, { records: sent.length, ownerSteps: own.log.length - 1, minGapMs: Math.min(...gaps), whileStill: later - sent.length });
  // ---- d: somebody else's word, and the owner's own out of bounds
  for (const c of [A, B, C]) await life(c, gid, 9);
  const before = await sizes(gid);
  await C.js(`(() => { const r = (n, d) => __G.netm._rec(['k', n, 'sp', d]); for (const n of [${TA.b}, ${TA.c}]) { r(n, [3, ${gid}, 'r', 0.7]); r(n, [3, ${gid}, 't']); r(n, [3, ${gid}, 'x']); } r(${TA.b}, [2, 'bu', ${TA.b} * 100000 + 99999, ${S.x}, ${S.y} + 2, ${S.z}, 2, 1, 0, 0]); return 1; })()`);
  await wait(LAG ? 1500 : 900);
  const after = await sizes(gid), fake = await J(A, `!!window.__b[${TA.b} * 100000 + 99999]`);
  R('d a third client\'s records about it (a size, an end, a blast, a new bubble, under the owner\'s name and its own) change nothing on A\'s and B\'s screens', before[0] !== null && after[0] === before[0] && after[1] === before[1] && !fake, { before, after, madeOne: fake });
  const own2 = async (v) => { await B.js(`(__G.netm._rec(['k', ${TA.b}, 'sp', [3, ${gid}, 'r', ${v}]]), 1)`); await wait(LAG ? 900 : 500); return size(A, gid); };
  const c0 = [before[0], await own2(5), await own2(1.2), await own2(1.4), await own2(0.1), await own2(2.1)];
  R('d the owner\'s own records: 5 m does nothing, 1.2 holds against a later 1.4, 0.1 is the smallest size (0.675), 2.1 does not grow it back', c0[1] === c0[0] && c0[2] === 1.2 && c0[3] === 1.2 && c0[4] === 0.675 && c0[5] === 0.675, c0);
  // an older client's launch record (it does not end in 1): the bubble is there, and ends on this screen's own clock
  const og = TA.b * 100000 + 99998;
  await B.js(`(__G.netm._rec(['k', ${TA.b}, 'sp', [2, 'bu', ${og}, ${S.x}, ${S.y} + 2, ${S.z}, 2, 1, 0, 0]]), 1)`); await wait(LAG ? 900 : 500);
  const o1 = await size(A, og); await life(A, og, 0.2); await life(C, og, 0.2); await wait(500);
  R('d an older client\'s bubble (no word of its end will come) is shown and ends on this screen\'s own clock', o1 === 2 && (await size(A, og)) === null, { size: o1 });
  // ---- b: the smallest size, and A held at that rim
  await B.js(`(window.__w(${gid}).life = 0.05, 1)`); await wait(LAG ? 1200 : 700); for (const c of [A, C]) await life(c, gid, 0.05); await wait(300);
  gid = await blow();
  await shoot(A, gid, 16, 40, 70); await wait(LAG ? 1500 : 900);
  const small = await sizes(gid);
  R('b shot down with 640 damage it stands on every screen at the smallest size (0.675 m; the record is rounded to 0.01): enemy fire never ends one', small.every((x) => x !== null && Math.abs(x - 0.675) <= 0.0051), small);
  // (the test puts it at the body's height at one spot on every screen: shrunk, it floats over a kid's head)
  at = await lane(gid);
  const pin = `(() => { const w = window.__w(${gid}); if (!w) return 0; w.pos.set(${S.x} + ${S.dx} * ${at}, ${S.y} + 0.8, ${S.z} + ${S.dz} * ${at}); w.vel.set(0, 0, 0); w.life = 9; return 1; })()`;
  for (const c of [A, B, C]) await c.js(pin);
  const watch = `(() => { window.__d = []; window.__tick = (P) => { const w = window.__w(${gid}), a = __G.match.actors.find((x) => x.nid === ${TA.a}); if (!w || !a) return; w.vel.set(0, 0, 0); w.pos.y = ${S.y} + 0.8; window.__d.push(+(0.675 - Math.hypot(Math.max(0, Math.hypot(a.pos.x - w.pos.x, a.pos.z - w.pos.z) - P.radius), Math.min(0, a.pos.y + 0.8 - w.pos.y))).toFixed(3)); }; return 1; })()`;
  await put(A, at + 2.1 + 0.38 + 0.5, true); await wait(LAG ? 700 : 400);
  for (const c of [A, B]) await c.js(watch);
  const q = await roll(at + 2.1 + 0.38 + 0.5); await wait(LAG ? 700 : 400);
  const dep = []; for (const c of [A, B]) { const d = await J(c, `(window.__tick = null, window.__d)`); dep.push({ max: Math.max(...d), end: d[d.length - 1], n: d.length }); }
  R('b A rolls through the old rim (2.48 m from the middle) and is held at the new one (1.06 m) on its own screen: ≤ 0.2 m past it, ends within 0.3 m outside it', q.rolls === 2 && q.min < at + 1.98 && dep[0].max <= 0.2 && dep[0].end <= 0.03 && dep[0].end >= -0.3, { roll: q, at: +at.toFixed(2), A: dep[0] });
  R('b …and the owner\'s screen shows A within 0.3 m of that rim', dep[1].n > 10 && dep[1].max <= 0.3 && dep[1].end >= -0.3, dep[1]);
  // ---- c: the ends
  await B.js(`(window.__w(${gid}).life = 0.05, 1)`); await wait(LAG ? 1200 : 700); for (const c of [A, C]) await life(c, gid, 0.05); await wait(300);
  gid = await blow(); at = await lane(gid);
  await shoot(B, gid, 2, 40, 120);
  await ended('blown up by its own team', gid, at);
  gid = await blow(); at = await lane(gid);
  await ended('its 9 s are up', gid, at);
  gid = await blow(); at = await lane(gid);
  for (const c of [A, C]) await life(c, gid, 1); await life(B, gid, 2.5);
  await ended('its time is up, the owner\'s clock 1.5 s behind', gid, at);
  gid = await blow(); at = await lane(gid);
  for (const c of [A, C]) await life(c, gid, 3); await life(B, gid, 1);
  await ended('its time is up, the owner\'s clock 2 s ahead', gid, at);
  // the owner splatted with one out and one being blown
  gid = await blow(true); at = await lane(gid);
  const had = await J(B, `Object.keys(window.__b)`);
  await B.js(`(window.__act = (a, it) => { it.fire = true; }, 1)`); await wait(700);
  await B.js(`(window.__act = null, window.__mortal = true, __G.match.local.invuln = 0, __G.match.local.splat(null, 'water'), 1)`);
  await wait(LAG ? 900 : 500);
  const g2 = +(await J(B, `Object.keys(window.__b)`)).find((k) => !had.includes(k)) || 0, dead = await B.js(`!__G.match.local.alive`), two = [await sizes(gid), await sizes(g2)];
  await B.js(`(window.__mortal = false, 1)`);
  R('c its owner splatted: the bubble stands on every screen, and the one being blown is let go on every screen', dead && !!g2 && two.every((s) => s.every((x) => x !== null && Math.abs(x - s[1]) <= 0.05)), { dead, out: two[0], letGo: two[1] });
  await life(B, g2, 0.3); await life(B, gid, 0.8);
  await A.until(`window.__b[${g2}] && window.__b[${g2}].end !== null`, 9000, 50).catch(() => null);
  await ended('its owner splatted, then its time is up (the owner\'s clock ahead)', gid, at);
  await B.until(`__G.match.local.alive`, 15000).catch(() => null); await wait(500);
  // the owner gone, Practice: their kid goes, and the bubble with them
  gid = await blow(); at = await lane(gid);
  const left = async () => { for (const c of [A, C]) await c.js(`(window.__leave = null, 1)`); close(1); for (const c of [A, C]) await c.until(`window.__leave !== null`, 30000, 40); return [await A.js(`window.__leave`), await C.js(`window.__leave`)]; };
  await ended('its owner gone from a Practice', gid, at, await left());
  // the owner gone, a Turf War: their kid plays on as the host's bot, and the bubble is the host's
  await A.js(`__inkwave.api.practiceEnd(); 1`);
  for (const c of [A, C]) await c.until(`__G.net.state === 'lobby' && __G.mode === 'menu'`, 40000, 500);
  await open(1, Q);
  S = await match({ mode: 'turf', map: 'saltpan', time: 'day', duration: 180, botCount: 1 }, true);
  gid = await blow(); at = await lane(gid);
  await left(); await wait(400);
  const mine = await J(A, `(() => { const w = window.__w(${gid}); return w && !w.ghost; })()`);
  await shoot(C, gid, 8, 25, 70); await wait(LAG ? 1500 : 900);
  const s3 = await sizes(gid);
  R('c its owner gone from a Turf War: the bubble is the host\'s now, C\'s shots shrink it on both screens alike', mine === true && s3[0] !== null && s3[0] < 1.8 && Math.abs(s3[0] - s3[2]) <= 0.05, { hostHasIt: mine, sizes: s3 });
  await life(A, gid, 0.3); await life(C, gid, 3);
  await ended('its owner gone from a Turf War, then its time is up (the host\'s clock ahead)', gid, at);
  }
  // ---- e: the owner leaves with the records still queued
  // (set off, let go, shrunk, sent and hung up in one go: a window closed at that moment. 3.7 m from the middle: 78 damage)
  await A.js(`(__G.netm.sendEnd(), window.__inkwave.netMatchEnd(), 1)`);
  for (const c of [A, C]) await c.until(`__G.net.state === 'lobby' && __G.mode === 'menu'`, 40000, 500);
  close(1); await open(1, Q);
  S = await match({ mode: 'turf', map: 'saltpan', time: 'day', duration: 180, botCount: 1 }, true);
  gid = await blow(true);
  const mid = `${S.x} + ${S.dx} * 4, ${S.y} + 1.9, ${S.z} + ${S.dz} * 4`;
  for (const [c, side] of [[A, 1], [C, -1]]) await c.js(`(() => { const w = window.__w(${gid}), me = __G.match.local; w.pos.set(${mid}); w.vel.set(0, 0, 0); w.life = 9;
    me.pos.set(${S.x} + ${S.dx} * 7.39 - ${S.dz} * ${side}, ${S.y} + 0.02, ${S.z} + ${S.dz} * 7.39 + ${S.dx} * ${side}); me.vel.set(0, 0, 0); me.netTp = (me.netTp || 0) + 1;
    window.__mortal = true; me.invuln = 0; me.hp = 100; window.__hits = []; const d = me.damage.bind(me); me.damage = (x, by, src) => { if (src === 'blower') window.__hits.push(+x.toFixed(1)); return d(x, by, src); };
    const nm = __G.netm, ad = nm._adopt.bind(nm); window.__q = null; nm._adopt = (a, q) => { window.__q = (q || []).filter((e) => e[1] === 'k' && e[3] === 'sp').map((e) => e[4].slice(0, 3)); return ad(a, q); };
    const on = nm.onMessage.bind(nm), ol = nm.onLeave.bind(nm); window.__in = []; nm.onMessage = (f, m) => { if (m.k === 't' && m.e && m.e.some((e) => e[1] === 'k' && e[3] === 'sp' && e[4][1] === ${gid})) window.__in.push(['its last tick', +performance.now().toFixed(1)]); return on(f, m); };
    nm.onLeave = (...q) => { window.__in.push(['the leave notice', +performance.now().toFixed(1)]); return ol(...q); };
    window.__leave = null; return 1; })()`);
  await B.js(`(() => { const w = window.__w(${gid}); w.pos.set(${mid}); w.vel.set(0, 0, 0); window.__act = (a, it) => { it.fire = true; }; return 1; })()`); await wait(LAG ? 900 : 700);
  const bye = await J(B, `(() => { const me = __G.match.local, SP = __G.specials, w = window.__w(${gid}), h = me.specialActive.cur; w.pos.set(${mid});
    SP._bubbleHit(w, w.team, 99, me); SP.end(me, 'time'); SP._bubbleHit(h, 1 - h.team, 100, null); h.update(1 / 60); __G.netm._sendTick(); __G.net.tr.close(); return { blew: w.dead, g2: h.gid, r: +h.r.toFixed(3) }; })()`);
  close(1); for (const c of [A, C]) await c.until(`window.__leave !== null`, 30000, 40);
  await wait(LAG ? 1500 : 900);
  const queued = await J(A, `window.__q`) || [], isQ = (k, g) => queued.some((d) => (k === 'bu' ? d[1] === 'bu' && d[2] === g : d[1] === g && d[2] === k));
  const hurt = []; for (const c of [A, C]) hurt.push(await J(c, `({ blasts: window.__hits, alive: __G.match.local.alive })`));
  R('e its owner gone as it blew (the blast still queued on the host\'s screen): each of the two enemies beside it is hurt once, and lives', bye.blew && isQ('x', gid) && hurt.every((h) => h.blasts.length === 1 && h.blasts[0] > 50 && h.blasts[0] < 99 && h.alive), { queued, A: hurt[0], C: hurt[1] });
  const e1 = []; for (const c of [A, C]) { const t = (await log(c, gid)).end; e1.push(t === null ? null : t - await c.js(`window.__leave`)); }
  R(`e …and it is gone from both screens within ${LIM} ms of the leave notice`, (await sizes(gid)).every((x) => x === null || x === 'left') && e1.every((t) => t !== null && t <= LIM), { afterLeaveMs: e1, arrivedAtA: await J(A, `window.__in`), atC: await J(C, `window.__in`) });
  const s4 = await sizes(bye.g2), has = await J(A, `(() => { const w = window.__w(${bye.g2}); return !!w && !w.ghost; })()`);
  R('e the one let go and shrunk in that moment (its launch still queued) stands on both screens at that size, the host\'s now', isQ('bu', bye.g2) && has && [s4[0], s4[2]].every((x) => x !== null && Math.abs(x - bye.r) <= 0.05), { owner: bye.r, sizes: s4, hostHasIt: has });
  for (const c of [A, C]) await c.js(`(window.__mortal = false, 1)`);
  at = await lane(bye.g2) ?? 3; await life(A, bye.g2, 0.3); await life(C, bye.g2, 3);
  if (s4[0] !== null && s4[2] !== null) await ended('the one let go as its owner left, then its time is up (the host\'s clock ahead)', bye.g2, at);
  else R('c the one let go as its owner left, then its time is up (the host\'s clock ahead): not on both screens to begin with', false, s4);
  const errs = [...new Set(clients.flatMap((c) => c.log))].filter((l) => /TypeError|ReferenceError|Cannot read|Uncaught|\[inkwave\]/.test(l));
  R('no console errors', !errs.length, errs.slice(0, 4)); void say;
};
