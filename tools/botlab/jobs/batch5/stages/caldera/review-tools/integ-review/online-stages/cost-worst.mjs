// the dearest plausible frames of review 6's code together. SCENE=boss: the boss by the lava, IN bodies in its hand mid dash / roll at the lip, ASK bots each asking a dodge (3 ways when refused), all in one frame.
// SCENE=turf: four bodies held by enemy bubbles over sinking stones (a6-22/cost-search.mjs's: the ring search to its end) while the other four bots ask a dodge
const e = process.env, N = '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/', SC = e.SCENE || 'boss', IN = +(e.IN ?? 2), ASK = +(e.ASK ?? 2);
const { match } = await import(N + 'match.mjs'); const { m, frame, G, THREE } = await match('caldera', { mode: SC }); const { SUB_KITS } = await import(e.ROOT + '/src/game/kits/registry.js'), H = await import(e.ROOT + '/src/game/bubbleHold.js'), V3 = THREE.Vector3;
const B = G.boss, L = G.level; for (let i = 0; i < 2000 && (m.state !== 'playing' || B && (!B.visible || B.anim)); i++) frame(1 / 60);
const K = SUB_KITS.dash, landing = K.landing || null, bots = m.actors.filter((a) => a.bot); for (const a of bots) a.setSub('dash');
let pr = Math.max; { let s = +(e.SEED || 1) * 77 + 5; pr = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; }
// a dodge asked as botAct asks it: a special's danger (b.sp.esc) or a telegraph (bossTh): one flight, two more ways when it is refused; through the kit's own botAct on both trees
const ask = (a, yaw) => { const b = a.bot; b._dash = null; b.thr = null; b.sp = b.sp || {}; const s0 = b.sp.esc; b.sp.esc = null; a.ink = 100; a.specialActive = null; a.superJumpState = null; a.climbing = false; a.weaponRunner.dashT = 0; a.weaponRunner.dodgeT = 0; a.weaponRunner.dodge = null; a.weaponRunner.airDashUsed = false; b.dashDir = null; K.botAct(b, 1 / 60, a.intent, a.intent.move, true, { level: 1, beam: false, ax: Math.sin(yaw), az: Math.cos(yaw) }); b.sp.esc = s0; const ok = !!b.dashDir; b.dashDir = null; b._bombAim = false; return ok; };
const out = [], parts = { a: [], b: [] }; let took = 0, asked = 0, n = 0;
if (SC === 'boss') { const nav = B.nav, S = m.stage, dry = (x, z) => { const g = L.groundHeight(x, z, 2.5); return g > 0.6 && !m.lava.covers(x, z, g, 0) ? g : null; };
  // poses with the lava within 4 m of the middle
  const P = nav.planIds.map((i) => nav.xz(i)).filter(([x, z]) => { let w = 0; for (let k = 0; k < 16; k++) if (dry(x + Math.cos(k * Math.PI / 8) * 3.6, z + Math.sin(k * Math.PI / 8) * 3.6) === null) w++; return w >= 4; });
  console.log('actors', m.actors.length, 'lip poses', P.length); B.move = null;
  for (let q = 0; q < +(e.N || 400); q++) { const [x, z] = P[Math.floor(pr() * P.length)], yaw = pr() * 6.283; if (!nav.turnOk(x, z, yaw)) { q--; if (++n > 20000) break; continue; }
    const v = pr() * 3, set = () => { B.pos.set(x, nav.floorAt(x, z), z); B.yaw = yaw; B.turn = 0.4; B.vel.set(Math.sin(yaw) * v, 0, Math.cos(yaw) * v); };
    const spots = []; for (let k = 0; k < 400 && spots.length < IN + ASK; k++) { const w = pr() * 6.283, d = 2 + pr() * 1.6, px = x + Math.sin(w) * d, pz = z + Math.cos(w) * d, g = dry(px, pz); if (g === null || spots.some((s) => Math.hypot(s[0] - px, s[2] - pz) < 0.7)) continue; if (spots.length < IN && !B._wayOut.call(Object.assign(B, { }), px, pz, Math.sin(yaw), Math.cos(yaw), [0, 0, 0])) { set(); if (!B._wayOut(px, pz, Math.sin(yaw), Math.cos(yaw), [0, 0, 0])) continue; } spots.push([px, g, pz, pr() * 6.283, pr() < 0.5]); }
    if (spots.length < IN + ASK) continue; const A = m.actors.slice(); let mn = 1e9, ma = 0, mb = 0;
    for (let rep = 0; rep < 4; rep++) { set(); B.bt += 1 / 60; B._bodyPrev = B._bodyPrev || null; let ok = 0;
      A.forEach((a, i) => { const s = spots[i]; if (!s) { a.alive = false; return; } a.alive = true; a.form = 'kid'; a.grounded = true; a.superJumpState = null; a.pos.set(s[0], s[1], s[2]); a.vel.set(0, 0, 0); });
      const HND = A.filter((a, i) => i < IN), ASKS = A.slice(IN, IN + ASK).filter((a) => a.bot);
      HND.forEach((a, i) => { const s = spots[i], r = a.weaponRunner; r.dodge = null; r.dodgeT = 0; r.startDash(Math.sin(s[3]), Math.cos(s[3]), 4.5, 0.22, 7, false); a.vel.set(Math.sin(s[3]) * 29, 0, Math.cos(s[3]) * 29); a._bossEase = null; });
      const t0 = performance.now(); for (let i = 0; i < ASKS.length; i++) ok += ask(ASKS[i], spots[IN + i][3]) ? 1 : 0; const t1 = performance.now();
      // (the asks come first in a frame: bots think, then the bodies move, then the push)
      B._pushActors(1 / 60); const t2 = performance.now(); if (t2 - t0 < mn) { mn = t2 - t0; ma = t1 - t0; mb = t2 - t1; } if (!rep) { took += ok; asked += ASKS.length; } }
    out.push(mn); parts.a.push(ma); parts.b.push(mb); } }
else { const T = +(e.T || 73.4); m.lava.debugT(T); m.time = 180 - T; frame(1 / 60);
  const S = [1, -1, 1, -1].map((s) => [s * 20.093, 1.134, s * 13.523, s * -1.4, s * -2.1]), vs = m.actors.filter((a) => a.team === 1).slice(0, 4), as = m.actors.filter((a) => a.team === 0 && a.bot);
  const ws = S.slice(0, 2).map(([x, y, z, dx, dz]) => ({ kind: 'bubble', dead: false, held: false, team: 0, r: 2.1, pos: new V3(x + dx, y + 0.6, z + dz), vel: new V3(), over: new Set() })); G.specials.world = ws;
  const nodes = G.nav.nodes.filter((p) => !m.lava.covers(p.x, p.z, p.y, 2));
  for (let q = 0; q < +(e.N || 400); q++) { const sp = as.map(() => { const p = nodes[Math.floor(pr() * nodes.length)]; return [p.x, p.y, p.z, pr() * 6.283]; }), air = e.AIR ? 1 : 0; let mn = 1e9, ma = 0, mb = 0;
    for (let rep = 0; rep < 4; rep++) { let ok = 0; vs.forEach((a, i) => { const [x, y, z] = S[i]; a.alive = true; a.form = 'kid'; a.grounded = true; a.superJumpState = null; a.pos.set(x, y, z); a.vel.set(0, 0, 0); if (a._bub) a._bub.placed = 0; });
      as.forEach((a, i) => { a.alive = true; a.form = 'kid'; a.grounded = !air; a.pos.set(sp[i][0], sp[i][1] + air * 1.2, sp[i][2]); a.vel.set(0, 0, 0); });
      const t0 = performance.now(); as.forEach((a, i) => { ok += ask(a, sp[i][3]) ? 1 : 0; }); const t1 = performance.now();
      vs.forEach((a, i) => { H.holdMark(a); a.pos.x += S[i][3] * 0.02; a.pos.z += S[i][4] * 0.02; H.holdOut(a); H.holdOut(a, true); }); for (const w of ws) for (const a of vs) H.easeOut(w, a, 1 / 60); const t2 = performance.now(); if (t2 - t0 < mn) { mn = t2 - t0; ma = t1 - t0; mb = t2 - t1; } if (!rep) { took += ok; asked += as.length; } }
    out.push(mn); parts.a.push(ma); parts.b.push(mb); } }
const f = (v) => { v = v.slice(Math.min(60, v.length >> 2)).sort((a, b) => a - b); const c = v.length; return `med ${v[c >> 1].toFixed(3)} p99 ${v[Math.floor(c * 0.99)].toFixed(3)} max ${v[c - 1].toFixed(3)}`; };
console.log('WORST', e.TAG, SC, 'in hand', IN, 'asking', ASK, 'frames', out.length, 'dodges taken', took + '/' + asked, '| SUM', f(out), '| asks', f(parts.a), '| push or bubbles', f(parts.b)); process.exit(0);
