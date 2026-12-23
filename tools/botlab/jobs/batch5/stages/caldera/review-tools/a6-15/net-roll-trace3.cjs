// [b5-caldera] fix round A6.6: a Bubble Blower bubble is a wall online too (src/game/bubbleHold.js). Two real clients on the
// local relay (netpage.cjs), online Practice, two teams: the guest (B: it receives everything 150 ms late with jitter) blows a
// full bubble and lets it go; the host (A) stands before its own copy (a ghost) of it and rolls at it with the Twinfire
// Pistols, two rolls chained, three times. The body's own client holds it: on A's screen it is never over 0.2 m past the rim and
// outside when the rolls end; B's screen, where the bubble is its owner's, shows A's body within 0.3 m of the rim.
//   CLIENTS=2 Q0=autopilot Q1=autopilot NET=tools/botlab/tests/net-bubble-roll.cjs WATCHDOG=900000 tools/botlab/run.sh tools/botlab/netpage.cjs
module.exports = async ({ clients, R, wait, say, open }) => {
  await open(0, 'autopilot'); await open(1, 'autopilot&netlag=150&netjitter=60');
  const [A, B] = clients, J = async (c, code) => JSON.parse(await c.js(`JSON.stringify(${code})`));
  const code = await A.js(`__G.net.create('Hosty')`);
  await A.js(`__G.net.setSettings({ mode: 'practice', map: 'saltpan', time: 'day', botCount: 0 }); 1`);
  await B.js(`__G.net.join(${JSON.stringify(code)}, 'Guesty').then(() => 1)`);
  await A.until(`__G.net.lobby.players.length === 2`, 15000);
  const teams = await J(A, `__G.net.lobby.players.map((p) => p.team)`);
  if (teams[0] === teams[1]) { await B.js(`__G.net.setMe({ team: ${1 - teams[0]} }); 1`); await A.until(`(() => { const p = __G.net.lobby.players; return p[0].team !== p[1].team; })()`, 8000); }
  await A.js(`__G.net.start()`);
  for (const c of [A, B]) await c.until(`__G.net.state === 'match' && __G.match && !__G.match.attract && __G.match.state === 'playing'`, 90000, 250);
  // the kids on their own screens' scripts (window.__act), a sampler every frame on both: A's body against the bubble
  R('AT START', true, await J(A, `(() => { const m = __G.match.local; return { t: __G.time, id: m.specialId, special: m.special, cost: m.specialCost(), active: m.specialActive && { id: m.specialActive.id, t: m.specialActive.t }, bot: !!m.bot, sq: m.intent.special }; })()`));
  const nidA = await A.js(`__G.match.local.nid`);
  for (const c of [A, B]) await c.js(`(async () => { const { PLAYER } = await import('./src/config.js'); const me = __G.match.local; window.__act = null; me.invuln = 1e6;
    if (me.bot) me.bot.update = () => { const it = me.intent; it.move.set(0, 0, 0); it.fire = it.squid = it.sub = it.special = it.jump = false; me.invuln = 1e6; window.__act?.(me, it); };
    window.__on = false; window.__s = []; const a = __G.match.actors.find((x) => x.nid === ${nidA}), g = window.__inkwave, f = g._frame.bind(g);
    window.__depth = () => { const w = __G.specials.world.find((x) => x.kind === 'bubble' && !x.dead && !x.held); return w ? w.r - Math.hypot(Math.max(0, Math.hypot(a.pos.x - w.pos.x, a.pos.z - w.pos.z) - PLAYER.radius), Math.min(0, a.pos.y + 0.8 - w.pos.y)) : null; };
    g._frame = (...q) => { const o = f(...q); if (window.__on) { const d = window.__depth(); if (d !== null) window.__s.push(+d.toFixed(3)); } return o; }; return 1; })()`);
  await A.js(`__G.match.local.setWeapon('twins'); 1`);
  R('STILLED', true, await J(A, `(() => { const m = __G.match.local; return { t: __G.time, id: m.specialId, special: m.special, active: m.specialActive && { id: m.specialActive.id, t: m.specialActive.t } }; })()`));
  const S = await J(A, `(() => { const L = __G.level; for (const n of [...__G.nav.nodes].sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))) for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, dx = Math.cos(an), dz = Math.sin(an); let ok = true;
    for (let l = -0.5; l <= 10 && ok; l += 0.7) for (let h = -2.4; h <= 2.4 && ok; h += 0.6) ok = Math.abs(L.groundHeight(n.x + dx * l - dz * h, n.z + dz * l + dx * h, n.y + 5) - n.y) < 0.08; if (ok) return { x: n.x, y: n.y, z: n.z, dx, dz }; } return null; })()`);
  R('a flat open lane', !!S, S); if (!S) return;
  const put = (c, l, yaw) => c.js(`(() => { const me = __G.match.local; me.pos.set(${S.x} + ${S.dx} * ${l}, ${S.y} + 0.02, ${S.z} + ${S.dz} * ${l}); me.vel.set(0, 0, 0); me.yaw = me.aimYaw = ${yaw}; me.aimPitch = 0; if (me.bot) { me.bot.aimYaw = ${yaw}; me.bot.aimPitch = 0; } me.netTp = (me.netTp || 0) + 1; return 1; })()`);
  await put(B, 0, Math.atan2(S.dx, S.dz)); await put(A, 9.5, Math.atan2(-S.dx, -S.dz)); await wait(1200);
  await B.js(`(() => { const me = __G.match.local; me.specialId = 'blower'; me.special = me.specialCost(); me._startSpecial(); window.__act = (a, it) => { it.fire = true; }; return 1; })()`);
  await wait(1350); await B.js(`(window.__act = null, 1)`); await wait(300);
  await B.js(`(() => { const me = __G.match.local; if (me.specialActive) __G.specials.end(me, 'time'); return 1; })()`);
  await A.until(`__G.specials.world.some((w) => w.kind === 'bubble' && w.ghost && !w.held && !w.dead)`, 5000).catch(() => null);
  await wait(1500);
  const wA = await J(A, `(() => { const w = __G.specials.world.find((x) => x.kind === 'bubble' && !x.dead); return w && { r: w.r, l: (w.pos.x - ${S.x}) * ${S.dx} + (w.pos.z - ${S.z}) * ${S.dz} }; })()`);
  R('B\'s bubble, a full one, floats on A\'s screen as a ghost', !!wA && wA.r > 1.9, wA); if (!wA) return;
  const runs = [];
  // (A's own shots shrink the bubble, on both screens since fix round A6.8: tests/net-bubble-size.cjs. For the three gated runs it
  // is kept full on B's screen, its owner's, before A's first shot; a fourth run lets it shrink, for information)
  await B.js(`(() => { const w = __G.specials.world.find((x) => x.kind === 'bubble' && !x.dead); window.__w = w; window.__r = w.r; window.__pin = true; Object.defineProperty(w, 'r', { get: () => (window.__pin ? 2.1 : window.__r), set: (v) => { if (!window.__pin) window.__r = v; } }); return 1; })()`);
  // (the first shots after a load build their effects: one long frame, which once swallowed both presses of the first run)
  await A.js(`(window.__act = (a, it) => { it.fire = true; }, 1)`); await wait(400); await A.js(`(window.__act = null, 1)`);
  const size = (c) => c.js(`(() => { const w = __G.specials.world.find((x) => x.kind === 'bubble' && !x.dead); if (w) w.life = 9; return w ? +w.r.toFixed(2) : null; })()`);
  for (let n = 0; n < 4; n++) {
    if (n === 3) await B.js(`(window.__pin = false, 1)`);
    await size(A); await size(B);
    const at = await J(A, `(() => { const w = __G.specials.world.find((x) => x.kind === 'bubble' && !x.dead); return w ? (w.pos.x - ${S.x}) * ${S.dx} + (w.pos.z - ${S.z}) * ${S.dz} : null; })()`);
    if (at === null) break;
    await put(A, at + wA.r + 0.38 + 0.5, Math.atan2(-S.dx, -S.dz)); await wait(n ? 250 : 500);
    for (const c of [A, B]) await c.js(`(window.__s = [], window.__on = true, 1)`);
    await A.js(`(() => { const me = __G.match.local; me.ink = 100; me.weaponRunner.rollLock = 0; me.weaponRunner.rollsUsed = 0; let t0 = null, was = 0, k = 0; window.__rolls = 0; window.__act = (a, it) => { if (t0 === null) t0 = __G.time; const t = __G.time - t0, r = a.weaponRunner; (window.__tr ||= []).push([+t.toFixed(4), +performance.now().toFixed(1), +r.dodgeT.toFixed(3), r.rollsUsed, +r.rollLock.toFixed(2), r.rollQueued ? 1 : 0, a.grounded ? 1 : 0, it.jump ? 1 : 0, a._prev?.jump ? 1 : 0, +a.jumpBuffer.toFixed(3), +a.ink.toFixed(0), a.form, +a.vel.y.toFixed(2), +a.pos.y.toFixed(3), window.__rolls, +(a.hp ?? 0), r.dashT || 0, a.special ? 1 : 0, a.weapon.kind, a._spWeapon ? 1 : 0, a.carry ? 1 : 0, +r.cooldown.toFixed(3), +Math.hypot(it.move.x, it.move.z).toFixed(2), it.fire ? 1 : 0, +r.sinceRoll.toFixed(2), a.specialActive?.id || 0]); if (!r.__w) { r.__w = 1; const td = r.tryDodge, up = r.update; r.tryDodge = function (i) { const p = [r.dodgeT, r.rollLock, r.rollsUsed, a.grounded, a.form, a.ink, a.weapon.kind, i?.fire, i?.move && Math.hypot(i.move.x, i.move.z)]; const o = td.call(this, i); (window.__td ||= []).push([+__G.time.toFixed(3), o, ...p]); return o; }; r.update = function (dt, inp) { (window.__up ||= []).push(inp.fire ? 1 : 0); return up.call(this, dt, inp); }; } if (r.dodgeT > was + 0.05) window.__rolls++; was = r.dodgeT; if (t > 0.9) return; it.move.set(${-S.dx}, 0, ${-S.dz}); it.fire = true; it.jump = t > 0.05 && window.__rolls < 2 && k++ % 4 < 2; }; return 1; })()`);
    await wait(950);
    const endA = await A.js(`window.__depth()`); await wait(400); const endB = await B.js(`window.__depth()`);
    const sA = await J(A, `(window.__on = false, window.__s)`), sB = await J(B, `(window.__on = false, window.__s)`);
    { const tr = await J(A, `(() => { const t = window.__tr; window.__tr = []; return t; })()`); R('DODGE ' + n, true, await J(A, `(() => { const t = [window.__td, window.__up]; window.__td = []; window.__up = []; return t; })()`)); R('TRACE ' + n + ' rolls ' + (await A.js('window.__rolls')), true, tr); }
    runs.push({ r: [await size(A), await size(B)], rolls: await A.js('window.__rolls'), A: { max: Math.max(...sA), end: +endA?.toFixed(3), n: sA.length }, B: { max: Math.max(...sB), end: +endB?.toFixed(3), n: sB.length } });
  }
  const free = runs.length === 4 ? runs.pop() : null;
  R('information: a fourth run with the bubble left to shrink under A\'s fire: its size on A\'s / B\'s screen', true, free);
  R('A rolled twice at it, three times', runs.length === 3 && runs.every((q) => q.rolls === 2 && q.A.n > 20 && q.B.n > 20), runs);
  R('on A\'s own screen the body is never over 0.2 m past the rim, and outside (≤ 0.03 m) when the rolls end', runs.length === 3 && runs.every((q) => q.A.max <= 0.2 && q.A.end <= 0.03 && q.A.end >= -0.3), runs.map((q) => q.A));
  R('on B\'s screen (150 ms late, the bubble its own) A\'s body is shown within 0.3 m of the rim, through the rolls and at their end', runs.length === 3 && runs.every((q) => q.B.max <= 0.3 && q.B.end <= 0.3 && q.B.end >= -0.3), runs.map((q) => ({ ...q.B, r: q.r })));
  const errs = [...new Set([...A.log, ...B.log])].filter((l) => /TypeError|Cannot read|Uncaught/.test(l));
  R('no console errors', !errs.length, errs.slice(0, 4)); void say;
};
