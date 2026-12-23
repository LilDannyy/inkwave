// [b5-caldera] fix round A6.6, information only: in one stepped Turf War (180 s, all bots) with two Bubble Blowers a team, how
// often a bot's own fast move (a Twinfire roll, a Dash Pellet dash, a Mitts leap) ends on the rim of an enemy bubble: held by it
// during the move (a._bub.held counts) and within 0.15 m of the rim when it ends. No rule, no gate; it also lists the most any
// bot was ever over a rim after its own frame (not one found inside).
//   MAP=halyard MODE=turf PAGE=tools/botlab/jobs/batch5/stages/caldera/review-tools/bubble-bots.js PAGE_ARGS='charge=3' WATCHDOG=1800000 tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, out = [], R = (n, ok, i) => out.push({ name: n, ok: !!ok, info: i }), r2 = (v) => Math.round(v * 100) / 100;
  const { PLAYER } = await import('./src/config.js');
  const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  g.debug.freeze(); PLAYER.specialChargeRate *= +(opt.charge || 1);
  const m = g.match, kit = ['twins', 'mitts', 'twins', 'shooter'];
  for (const t of [0, 1]) m.actors.filter((a) => a.team === t).forEach((a, i) => { a.setWeapon(kit[i % 4]); a.setSub('dash'); a.setSpecial(i < 2 ? 'blower' : 'slam'); });
  const depth = (w, p) => { const f = p.y - w.pos.y; return w.r - Math.hypot(Math.max(0, Math.hypot(p.x - w.pos.x, p.z - w.pos.z) - PLAYER.radius), f > 0 ? f : Math.min(0, f + 0.8)); };
  const N = { roll: { n: 0, near: 0, held: 0, rim: 0 }, dash: { n: 0, near: 0, held: 0, rim: 0 }, leap: { n: 0, near: 0, held: 0, rim: 0 } }, st = new Map(), seen = new Set();
  let field = 0, frames = 0, two = 0, uses = 0, worst = -9, heldFrames = 0;
  const { on } = await import('./src/core/ctx.js'); on('special:use', (e) => { if (e.id === 'blower') uses++; });
  for (let i = 0; i < 180 * 60 && m.state === 'playing'; i++) {
    g._skipRender = true; try { g._frame(1 / 60); } finally { g._skipRender = false; }
    frames++;
    const W = __G.specials.world.filter((w) => w.kind === 'bubble' && !w.dead && !w.held); for (const w of W) seen.add(w); if (W.length) field++; if (W.length > 1) two++;
    for (const a of m.actors) {
      const s = st.get(a) || { kind: null, held: 0 }; st.set(a, s); const wr = a.weaponRunner, h = a._bub?.held || 0;
      if (h > (s.h || 0)) heldFrames++; s.h = h;
      const kind = !a.alive ? null : wr.dashT > 0 ? 'dash' : wr.dodgeT > 0 ? 'roll' : wr.kit?.mitts && wr.kit.leaping ? 'leap' : null;
      const E = W.filter((w) => w.team !== a.team); let d = -9; for (const w of E) if (!w.over?.has(a)) d = Math.max(d, depth(w, a.pos)); if (a.alive && !a.superJumpState) worst = Math.max(worst, d);
      if (s.kind && kind !== s.kind) { const c = N[s.kind]; c.n++; if (s.near) c.near++; if (h > s.h0) c.held++; if (h > s.h0 && d > -0.15) c.rim++; s.kind = null; }
      if (kind && !s.kind) { s.kind = kind; s.h0 = h; s.near = false; }
      if (kind && d > -3) s.near = true;
    }
  }
  R('information: how often a bot\'s roll / dash / leap is held by an enemy bubble and ends on its rim', true, { simS: r2(frames / 60), blowerUses: uses, bubbles: seen.size, secsWithABubble: r2(field / 60), secsWithTwo: r2(two / 60), moves: N, bodyFramesHeldInAll: heldFrames, mostOverARim: r2(worst) });
  R('at least two Bubble Blowers used, bubbles on the field', uses >= 2 && seen.size >= 2, { uses, bubbles: seen.size });
  return out;
})();
