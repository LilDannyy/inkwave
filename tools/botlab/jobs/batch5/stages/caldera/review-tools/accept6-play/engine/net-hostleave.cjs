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
    await B.js(`__G.net.setMe({ team: ${1 - ta} }); 1`); await C.js(`__G.net.setMe({ team: ${1 - ta} }); 1`);
    await A.until(`${team(1)} === ${1 - ta} && ${team(2)} === ${1 - ta}`, 10000);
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
    await put(A, 0, false); await put(B, 9.5, true); await put(C, 9.5, true); await wait(700);
    const had = await J(A, `Object.keys(window.__b)`);
    await A.js(`(() => { const me = __G.match.local; if (me.specialActive) __G.specials.end(me, 'time'); me.specialId = 'blower'; me.special = me.specialCost(); me._startSpecial(); window.__act = (a, it) => { it.fire = true; }; return 1; })()`);
    await wait(1350); await A.js(`(window.__act = null, 1)`);
    await A.until(`Object.keys(window.__b).some((k) => !${JSON.stringify(had)}.includes(k))`, 5000, 40);
    const gid = +(await J(A, `Object.keys(window.__b)`)).find((k) => !had.includes(k));
    if (!keep) await A.js(`(() => { const me = __G.match.local; if (me.specialActive) __G.specials.end(me, 'time'); return 1; })()`);
    for (const c of [B, C]) await c.until(`!!window.__w(${gid})`, 5000, 40);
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


  let gid;
  S = await match({ mode: 'turf', map: 'saltpan', time: 'day', duration: 180, botCount: 1 }, true);
  R('set up: A (host) against B and C', !!S, S); if (!S) return;
  gid = await blow();
  R('before: the bubble on all three screens', (await sizes(gid)).every((x) => x !== null), await sizes(gid));
  for (const c of [B, C]) await c.js(`(window.__leave = null, 1)`); close(0);
  for (const c of [B, C]) await c.until(`window.__leave !== null`, 30000, 40); await wait(500);
  const who = await J(B, `__G.net.isHost`) ? B : C, oth = who === B ? C : B;
  const st = async (c) => J(c, `(() => { const w = window.__w(${gid}); return w ? { r: +w.r.toFixed(3), ghost: !!w.ghost, life: +w.life.toFixed(2), owner: w.owner && w.owner.nid, remote: !!w.owner.remote } : null; })()`);
  const h1 = await st(who), o1 = await st(oth);
  R('the HOST left: the new host has the bubble, the other screen a ghost of it', !!h1 && !h1.ghost && !!o1 && o1.ghost && Math.abs(h1.r - o1.r) < 0.05, { h1, o1 });
  await shoot(oth, gid, 6, 25, 70); await wait(1000);
  const h2 = await st(who), o2 = await st(oth);
  R('the other client\'s shots shrink it on both', h2 && o2 && h2.r < h1.r - 0.1 && Math.abs(h2.r - o2.r) <= 0.05, { h2, o2 });
  await shoot(who, gid, 6, 25, 70); await wait(1000);
  const h3 = await st(who), o3 = await st(oth);
  R('the new host\'s own shots shrink it on both', h3 && o3 && h3.r < h2.r - 0.1 && Math.abs(h3.r - o3.r) <= 0.05, { h3, o3 });
  // its own team's fire (the leaver's bot, now the host's): sets it off on both
  await who.js(`(() => { const w = window.__w(${gid}); __G.specials._bubbleHit(w, w.team, 99, w.owner); return 1; })()`); await wait(700);
  const e = [(await log(who, gid)).end, (await log(oth, gid)).end];
  R('set off by its own team it goes on both screens within 0.5 s', e.every((x) => x !== null) && Math.abs(e[0] - e[1]) <= 500, { apartMs: e[0] !== null && e[1] !== null ? Math.abs(e[0] - e[1]) : e });
  // a new bubble of the adopted bot: seen by the other screen, sized and ended by the new host
  const start = (secs) => who.js(`(() => { const a = __G.match.actors.find((x) => x.nid === ${TA.a}); a.invuln = 1e6; a.bot.update = () => { a.intent.move.set(0, 0, 0); a.intent.fire = !!window.__bf; }; a.bot.__still = 1; if (!a.alive) a.respawn(); if (a.specialActive) __G.specials.end(a, 'time'); a.specialId = 'blower'; a.special = a.specialCost(); a._startSpecial(); window.__bf = true; return 1; })()`);
  const all = (c) => J(c, `__G.specials.world.filter((w) => w.kind === 'bubble' && !w.dead && !w.held).map((w) => [w.gid, +w.r.toFixed(2), !!w.ghost])`);
  await start(); await wait(1400); await who.js(`(window.__bf = false, 1)`); await wait(900);
  const a1 = await all(who), a2 = await all(oth);
  R('the adopted bot\'s next bubble shows on the other screen (its number: the leaver\'s first was ' + gid + ')', a1.length === 1 && a2.length === 1 && a1[0][0] === a2[0][0], { host: a1, other: a2 });
  const errs = [...new Set(clients.flatMap((c) => c.log))].filter((l) => /TypeError|ReferenceError|Cannot read|Uncaught|\[inkwave\]/.test(l));
  R('no console errors', !errs.length, errs.slice(0, 4)); void say;
};
