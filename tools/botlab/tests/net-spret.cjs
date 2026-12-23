// [b5-caldera] fix round A5.3 (LEAD-NOTES A4 §3 / A5.3): a special's return online — the return marker moved to dry floor
// and the landing, the same on both screens. Two clients on the local relay (netpage.cjs; nothing else is reached):
//   WIPSTAGES=1 CLIENTS=2 NET=tools/botlab/tests/net-spret.cjs tools/botlab/run.sh tools/botlab/netpage.cjs
// A Turf War 1:30 on Highmark Foundry (the rise's warning from 20, the shelf deadly at 33.8). In the warning, at 25.5:
//   B (the guest) sets off an Ink Jet on Alpha's Slump shelf (-25.2, 0.02, -8.19) and hovers there (nothing pressed);
//   A (the host) sets off a Zipline on Bravo's (25.2, 0.02, 8.19) and is moved by the test 1 s in onto the dry floor
//   beside it (standing in for a zip up there: a kid left on the shelf burns before the return).
// Both returns would come down on the drowned shelf. Checked on both screens every 0.25 s: each owner's marker moves off its
// take-off spot (the owner's screen decides, specials.js _homeWatch; the other screen hears it as the special's own
// record [4, 'rh', x, y, z]); the two screens' markers for each kid agree within 0.3 m once moved; each kid flies home to
// it and lands on dry floor, alive, and both screens see it land at the same spot within 0.3 m.
// Fix round A6.14 (ruling 20): then, in the same rise (30 to 40), each kid is put on a lookout as soon as it has landed and
// sets off again: B an Ink Jet on Organ L, A a Zipline on its twin (moved by the test onto the island 1 s in). While they wait
// the tops rise (up to 1.4 m): on both screens the marker stands on that screen's top (0.1 m) and the two agree within 0.3 m;
// each kid lands on the risen top, alive, at the same spot on both screens within 0.3 m.
const off0 = (id) => (id === 'organL' ? [-9.4, -12.3] : [9.4, 12.3]);
module.exports = async ({ clients, R, wait, say, args }) => {
  const [A, B] = clients;
  // NET_ARGS 'shots=<dir>': pictures of each screen once both markers have moved, and after both landed
  const SHOTS = (/(?:^|;)shots=([^;]+)/.exec(args || '') || [])[1] || null, shots = [];
  const J = async (c, code) => JSON.parse(await c.js(`JSON.stringify(${code})`));
  const code = await A.js(`__G.net.create('Hosty')`);
  await A.js(`__G.net.setSettings({ mode: 'turf', map: 'caldera', time: 'day', duration: 90, botCount: 2 }); 1`);
  await B.js(`__G.net.join(${JSON.stringify(code)}, 'Guesty').then(() => 1)`);
  await A.until(`__G.net.lobby.players.length === 2`, 15000);
  await B.js(`__G.net.setMe({ ready: true }); 1`);
  await A.until(`__G.net.canStart()`, 8000);
  await A.js(`__G.net.start()`);
  for (const c of [A, B]) await c.until(`__G.net.state === 'match' && __G.match && __G.match.state === 'playing' && !!__G.match.lava`, 150000, 250);
  const ids = await J(A, `(() => ({ a: __G.local.nid, b: __G.match.actors.find((x) => !x.isBot && x !== __G.local).nid }))()`);
  for (const c of [A, B]) await c.js(`(__G.local.invuln = 1e6, 1)`);
  // where each kid stands until 25.5: its own pad (out of the fights)
  await B.until(`__G.match.lava.clock.t > 25.5`, 60000, 100);
  const setOff = (c, sp, x, z) => J(c, `(() => { const me = __G.local; me.invuln = 1e6; me.pos.set(${x}, 0.05, ${z}); me.vel.set(0, 0, 0); me.grounded = false;
    me.setSpecial('${sp}'); me.special = me.specialCost(); me._startSpecial(); const s = me.specialActive;
    return { t: +__G.match.lava.clock.t.toFixed(2), sp: s && s.id, at: [+me.pos.x.toFixed(2), +me.pos.y.toFixed(2), +me.pos.z.toFixed(2)], warn: !!__G.match.lava.st.warn }; })()`);
  const bOff = await setOff(B, 'jetpack', -25.2, -8.19);
  const aOff = await setOff(A, 'zipcaster', 25.2, 8.19);
  R('in the rise warning, B sets off an Ink Jet on Alpha\'s shelf and A a Zipline on Bravo\'s', bOff.sp === 'jetpack' && aOff.sp === 'zipcaster' && bOff.warn && aOff.warn, { bOff, aOff });
  // A's dry floor beside the shelf (the nearest dry nav node 3-8 m off, standable at HIGH)
  const dry = await J(A, `(() => { const N = __G.nav.nodes, M = __G.lavaWorld.navMeta; let best = null, bd = 9; for (const n of N) { if (!__G.nav.valid[n.id] || M.kind[n.id] !== 0 || n.y < 1.0) continue; const d = Math.hypot(n.x - 25.2, n.z - 8.19); if (d > 3 && d < bd) { bd = d; best = [n.x, n.y, n.z]; } } return best; })()`);
  await wait(1000);
  if (dry) await A.js(`(__G.local.pos.set(${dry[0]}, ${dry[1] + 0.05}, ${dry[2]}), __G.local.vel.set(0, 0, 0), 1)`);
  // sample: each screen's return markers (by owner nid), each kid's state on each screen
  const look = (c) => J(c, `(() => { const L = __G.match.lava, o = { t: +L.clock.t.toFixed(2), mk: {}, kid: {} };
    for (const w of __G.specials.world) if (w.kind === 'return' && !w.done && w.owner) o.mk[w.owner.nid] = [+w.pos.x.toFixed(2), +w.pos.y.toFixed(2), +w.pos.z.toFixed(2)];
    for (const a of __G.match.actors) if (a.nid === ${ids.a} || a.nid === ${ids.b}) o.kid[a.nid] = { p: [+a.pos.x.toFixed(2), +a.pos.y.toFixed(2), +a.pos.z.toFixed(2)], alive: a.alive, sp: a.specialActive ? a.specialActive.id : null, sj: a.superJumpState ? a.superJumpState.phase : null, g: !!a.grounded,
      foot: a.alive && !a.remote ? L._foot(a).kind : null };
    return o; })()`);
  const S = [];
  const first = { [ids.a]: {}, [ids.b]: {} }, landed = {};
  for (let i = 0; i < 70; i++) {
    const [la, lb] = [await look(A), await look(B)];
    S.push([la, lb]);
    for (const [nid, off, own, other, ownS, otherS] of [[ids.b, bOff, lb, la, 'B', 'A'], [ids.a, aOff, la, lb, 'A', 'B']]) {
      for (const [scr, L] of [[ownS, own], [otherS, other]]) { const m = L.mk[nid]; if (m && !first[nid][scr] && Math.hypot(m[0] - off.at[0], m[2] - off.at[2]) > 0.5) first[nid][scr] = { t: L.t, to: m }; }
      const k = own.kid[nid];
      if (!landed[nid] && k && k.alive && !k.sp && !k.sj && k.g && own.t > off.t + 3) landed[nid] = { t: own.t, own: k.p, foot: k.foot, i };
    }
    if (SHOTS && !shots.length && la.t > aOff.t + 2) {   // (2 s after the set-off, each screen turned toward its own kid's marker: where it was set off, or where it moved)
      for (const c of [A, B]) await c.js(`(() => { const me = __G.local, w = __G.specials.world.find((x) => x.kind === 'return' && x.owner === me && !x.done); if (w) { me.aimYaw = Math.atan2(w.pos.x - me.pos.x, w.pos.z - me.pos.z) + 0.25; me.aimPitch = -0.3; } return 1; })()`);
      await wait(400);
      shots.push(await A.shot(SHOTS + '/a5-3-net-moved-A.jpg'), await B.shot(SHOTS + '/a5-3-net-moved-B.jpg')); shots.push({ t: la.t }); }
    if (SHOTS && shots.length === 3 && landed[ids.a] && landed[ids.b]) { shots.push(await A.shot(SHOTS + '/a5-3-net-landed-A.jpg'), await B.shot(SHOTS + '/a5-3-net-landed-B.jpg')); }
    if (landed[ids.a] && landed[ids.b] && i > (Math.max(landed[ids.a].i, landed[ids.b].i) + 4)) break;
    await wait(250);
  }
  const last = S[S.length - 1];
  for (const [nid, who, sp, off, ownI, othI] of [[ids.b, 'B', 'Ink Jet', bOff, 1, 0], [ids.a, 'A', 'Zipline', aOff, 0, 1]]) {
    const f = first[nid], L = landed[nid];
    // the markers on both screens, sampled at the same moment, once both had moved (the last sample both had a marker)
    let agree = null;
    for (const s of S) { const mo = s[ownI].mk[nid], mt = s[othI].mk[nid]; if (mo && mt && Math.hypot(mo[0] - off.at[0], mo[2] - off.at[2]) > 0.5 && Math.hypot(mt[0] - off.at[0], mt[2] - off.at[2]) > 0.5) agree = { t: s[ownI].t, own: mo, other: mt, d: +Math.hypot(mo[0] - mt[0], mo[1] - mt[1], mo[2] - mt[2]).toFixed(3) }; }
    R(`${who}'s ${sp} set off on the shelf at ${off.t}: its return marker moves to dry floor on both screens (owner ${f[who] ? f[who].t : '-'}, other ${f[who === 'A' ? 'B' : 'A'] ? f[who === 'A' ? 'B' : 'A'].t : '-'}) and the two agree within 0.3 m`,
      !!f.A && !!f.B && !!agree && agree.d <= 0.3, { setOffAt: off.at, firstMoved: f, agree });
    const oth = L ? S[Math.min(S.length - 1, L.i + 4)][othI].kid[nid] : null, own2 = L ? S[Math.min(S.length - 1, L.i + 4)][ownI].kid[nid] : null;
    const dL = oth && own2 ? +Math.hypot(oth.p[0] - own2.p[0], oth.p[1] - own2.p[1], oth.p[2] - own2.p[2]).toFixed(3) : null;
    const mk = agree ? agree.own : null;
    R(`${who} lands on dry floor where its marker stood, alive; both screens see it land at the same spot within 0.3 m`,
      !!L && L.foot === 0 && !!own2 && own2.alive && dL !== null && dL <= 0.3 && !!mk && Math.hypot(mk[0] - L.own[0], mk[2] - L.own[2]) < 1.0, { landed: L, ownAfter1s: own2, otherAfter1s: oth, dLanding: dL, marker: mk });
  }
  // ---- [b5-caldera] A6.14: a top that rises under the marker
  {
    const lookO = (c) => J(c, `(() => { const L = __G.match.lava, o = { t: +L.clock.t.toFixed(2), top: {}, mk: {}, kid: {} }, r = (v) => +v.toFixed(3);
      for (const R of L.riders) if (R.r.base === 'organL') o.top[R.r.id] = r(R.top);
      for (const w of __G.specials.world) if (w.kind === 'return' && !w.done && w.owner) o.mk[w.owner.nid] = [r(w.pos.x), r(w.pos.y), r(w.pos.z)];
      for (const a of __G.match.actors) if (a.nid === ${ids.a} || a.nid === ${ids.b}) o.kid[a.nid] = { p: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], alive: a.alive, sp: !!a.specialActive, sj: !!a.superJumpState, g: !!a.grounded };
      return o; })()`);
    // (put there, then half a second for the other screen's copy to follow the test's jump: its marker starts where the copy stands)
    const put = (c, id, x, z) => c.js(`(() => { const me = __G.local, R = __G.match.lava.riders.find((q) => q.r.id === '${id}'); me.pos.set(${x}, R.top + 0.03, ${z}); me.vel.set(0, 0, 0); me.grounded = true; return 1; })()`);
    const go = (c, sp, id) => J(c, `(() => { const me = __G.local, L = __G.match.lava, R = L.riders.find((q) => q.r.id === '${id}');
      me.setSpecial('${sp}'); me.special = me.specialCost(); me._startSpecial(); const s = me.specialActive; return { t: +L.clock.t.toFixed(2), sp: s && s.id, top: +R.top.toFixed(2), y: +me.pos.y.toFixed(2), phase: L.st.phase }; })()`);
    await Promise.all([put(B, 'organL', -9.4, -12.3), put(A, 'organL~', 9.4, 12.3)]);
    await wait(500);
    const O = { b: await go(B, 'jetpack', 'organL'), a: await go(A, 'zipcaster', 'organL~') };
    await wait(1000);
    await A.js(`(__G.local.pos.set(7.5, 1.25, 7.5), __G.local.vel.set(0, 0, 0), 1)`);
    const T = [], done = {};
    for (let i = 0; i < 90; i++) {
      const [la, lb] = await Promise.all([lookO(A), lookO(B)]);
      T.push([la, lb]);
      for (const [nid, own, off] of [[ids.b, lb, O.b], [ids.a, la, O.a]]) { const k = own.kid[nid]; if (!done[nid] && own.t > off.t + 3 && k && !k.sp && !k.sj && k.g) done[nid] = i; }
      if (done[ids.a] && done[ids.b] && i > Math.max(done[ids.a], done[ids.b]) + 6) break;
      await wait(200);
    }
    for (const [nid, who, sp, id, off, own] of [[ids.b, 'B', 'jetpack', 'organL', O.b, 1], [ids.a, 'A', 'zipcaster', 'organL~', O.a, 0]]) {
      let n = 0, apart = 0, offTop = 0, lo = 99, hi = -99, worst = null;
      for (const s of T) { const m = s[own].mk[nid], o = s[1 - own].mk[nid]; if (!m || !o) continue; n++; lo = Math.min(lo, m[1]); hi = Math.max(hi, m[1]);
        apart = Math.max(apart, Math.hypot(m[0] - o[0], m[1] - o[1], m[2] - o[2])); offTop = Math.max(offTop, Math.abs(m[1] - s[own].top[id]), Math.abs(o[1] - s[1 - own].top[id])); if (!worst && (apart > 0.3 || offTop > 0.1)) worst = { t: s[own].t, own: m, other: o, top: s[own].top[id] }; }
      R(`${who}'s ${sp} set off on ${id} at ${off.t} in the rise: on both screens the marker rides on the top (${lo} to ${hi}), the two within 0.3 m`, off.sp === sp && off.phase === 'rise' && n >= 10 && hi - lo > 0.2 && apart <= 0.3 && offTop <= 0.1,
        { off, samples: n, apart: +apart.toFixed(3), offTop: +offTop.toFixed(3), worst });
      const E = T[T.length - 1], k = E[own].kid[nid], o = E[1 - own].kid[nid], d = Math.hypot(k.p[0] - o.p[0], k.p[1] - o.p[1], k.p[2] - o.p[2]);
      R(`${who} lands on the risen top of ${id}, alive, at the same spot on both screens within 0.3 m`, !!done[nid] && k.alive && Math.abs(k.p[1] - E[own].top[id]) < 0.1 && Math.hypot(k.p[0] - off0(id)[0], k.p[2] - off0(id)[1]) < 1 && d <= 0.3, { landedAt: done[nid] ? T[done[nid]][own].t : null, own: k, other: o, top: E[own].top[id], d: +d.toFixed(3) });
    }
  }
  R('the last sample', true, last);
  if (SHOTS) R('pictures', shots.length >= 3, shots);
};
