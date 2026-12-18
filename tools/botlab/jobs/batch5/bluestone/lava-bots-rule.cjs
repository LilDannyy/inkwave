// [b5-bluestone] JOB-39c helper (Mac mini): patches a TEMP COPY of tools/botlab/tests/lava-bots.js (the repo's file is
// untouched). Usage: node lava-bots-rule.cjs <copy of lava-bots.js>   (exit 1 if an anchor is missing)
// 1. Every lava death record also carries, for the lead's ruling 1 (2026-12-18, Highmark LEAD-NOTES third addendum):
//      win   the lava at the death: phase, warn, y, and w = [warning start, rise start, rise end] when the death falls
//            between a rise's warning and its end (null otherwise)
//      cov   the first moment in that window the bot stood (grounded) on a floor the rise covers: [t, x, floor y, z,
//            block tag, window start, rise end]; a covered floor = static, inside the lava region, its top under HIGH
//      rule  true when the death is inside a rise window and the bot stood on a covered floor in the same window
//      escEver (the bot's _lavaEsc was set at any time in the trial), sp (its special running at the death), spOn
//    and the R lines list up to 12 deaths per scenario (4 before). Pass / fail logic and the RESULT are unchanged.
// 2. A scenario 'shelfsp' (only on request, PAGE_ARGS only=shelfsp[;sp=a,b][;trials=n][;kit=blade]), the lead's ruling 2
//    repro: the shelf scenario's spots and times, every crew bot's special set to the one under test, its gauge full and
//    set off 0.1 s into the trial (inside the rise warning), via the actor's own _startSpecial(). One R line per special.
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const put = (anchor, text, where = 'after') => {
  const i = s.indexOf(anchor);
  if (i < 0 || s.indexOf(anchor, i + 1) >= 0) { console.error(`lava-bots-rule: anchor ${i < 0 ? 'missing' : 'not unique'}: ${anchor.slice(0, 80)}`); process.exit(1); }
  s = where === 'after' ? s.slice(0, i + anchor.length) + text + s.slice(i + anchor.length) : where === 'before' ? s.slice(0, i) + text + s.slice(i) : s.slice(0, i) + text + s.slice(i + anchor.length);
};
put("  const { on } = await import('./src/core/ctx.js');\n", "  const LC = await import('./src/game/lavaCore.js');   // [temp copy]\n");
put('  // (every lava death of a crew bot, with its trail:', `  // [temp copy, Mac mini] the lead's ruling 1: the rise window of time t ([warning start, rise start, rise end]) if any
  const winAt = (t) => { const S = Lv.sched, st = LC.lavaAt(t, S, Lv.otAt, Lv.held), wn = (S.T && S.T.warn) ?? 10; let w = null;
    if (st.phase === 'rise' && st.move) w = [st.move.t0 - wn, st.move.t0, st.move.t0 + st.move.dur];
    else if (st.warn && st.next && st.next.dir > 0) w = [st.next.at - wn, st.next.at, st.next.at + st.next.dur];
    return { phase: st.phase, warn: !!st.warn, y: r2(st.y), w: w && w.map(r2) }; };
  let SPHOOK = null;
`, 'before');
put('    const deaths = [], trail = crew.map(() => []), coarse = crew.map(() => []), escAt = crew.map(() => -9);\n',
  '    const cov = crew.map(() => null), escSp = crew.map(() => 0), spOn = crew.map(() => null);   // [temp copy]\n');
put('esc: Lv.clock.t - escAt[k] < 1.0, ', "...(() => { const W1 = winAt(Lv.clock.t); return { win: W1, cov: cov[k], rule: !!(W1.w && cov[k] && cov[k][5] === W1.w[0]), escEver: escAt[k] > -9, sp: e.victim.specialActive ? e.victim.specialActive.id : null, spOn: spOn[k] }; })(), ");
put('        if (bb._lavaEsc) escAt[k] = Lv.clock.t;\n', `        if (bb._lavaEsc && b.specialActive) escSp[k]++;   // [temp copy] ruling 1: a covered floor stood on inside a rise window
        if (!cov[k] && b.grounded) { const W0 = winAt(Lv.clock.t); if (W0.w) { const gb2 = b.ground?.block >= 0 ? lvl.blocks[b.ground.block] : null, gy = lvl.groundHeight(b.pos.x, b.pos.z, b.pos.y + 0.3);
          if (!(gb2 && gb2.dynamic) && W.inRegion(b.pos.x, b.pos.z) && gy > -Infinity && gy < Lv.sched.high - 0.02) cov[k] = [r2(Lv.clock.t), r2(b.pos.x), r2(gy), r2(b.pos.z), gb2 ? (gb2.tag || '#' + gb2.id) : null, W0.w[0], W0.w[2]]; } }
`);
put('      dbg.step(1000 / HZ);\n', '      if (SPHOOK && i === 3) SPHOOK(crew, spOn);   // [temp copy] shelfsp: the specials set off 0.1 s in\n');
put('alive: crew.filter((b) => b.alive).length, esc: crew.map((b) => b.bot.escN || 0), ', 'escEver: escAt.filter((x) => x > -9).length, escSp: escSp.filter((x) => x > 0).length, spOn: spOn.filter(Boolean).length, ');
put('{ lavaDeaths: all.length, escapeDeaths: esc.length, ', 'ruleEscapeDeaths: all.filter((d) => d.rule || d.esc).length, escEver: res.reduce((s, r) => s + (r.escEver || 0), 0), ');
put('deaths: all.slice(0, 4) });', 'deaths: all.slice(0, 12) });', 'replace');
put('  // ---------------------------------------------------------------- swim (fix round A3)', `  // [temp copy, Mac mini] the lead's ruling 2 repro: the shelf scenario with each crew bot's special full and set off 0.1 s in
  if (ONLY.includes('shelfsp')) {
    const { SPECIAL_ORDER } = await import('./src/config.js');
    const KIT = opt.kit || 'blade', base = [V(-19.5, 0.12, 21.6), V(-20.3, 0.12, 21.0), V(-21.45, 2.32, 15.8)];
    const SPS = opt.sp ? opt.sp.split(',') : ['kraken', ...SPECIAL_ORDER.filter((x) => x !== 'kraken')];
    for (const sp of SPS) {
      const t5 = performance.now(), res = [], errs = [];
      SPHOOK = (crew, spOn) => crew.forEach((b, k) => { try { __G.specials?.end?.(b, 'swap'); b.specialActive = null; b.setSpecial(sp); b.special = b.specialCost(); b._startSpecial(); spOn[k] = b.specialActive ? b.specialActive.id : null; } catch (err) { errs.push(String((err && err.message) || err).slice(0, 140)); } });
      for (let tr = 0; tr < TRIALS; tr++) {
        const spots = [];
        for (let i = 0; i < 3; i++) { spots.push([T0[(tr + i) % T0.length], base[i]]); spots.push([T1[(tr + i) % T1.length], twin(base[i])]); }
        const seen = new Set(), uniq = spots.filter(([b]) => (seen.has(b) ? false : (seen.add(b), true)));
        for (const [b] of uniq) if (b.weapon?.kind !== KIT) b.setWeapon(KIT);
        res.push(runTrial(uniq.map(([b, p]) => [b, jit(p, 0.5)]), tr % 2 ? 31.5 : 29.8, 12));
      }
      SPHOOK = null;
      for (const b of bots) { try { __G.specials?.end?.(b, 'swap'); } catch (e) {} b.specialActive = null; }
      const all = res.flatMap((r, i) => r.deaths.map((d) => ({ trial: i, ...d }))), inWin = all.filter((d) => d.win && d.win.w), rule = all.filter((d) => d.rule || d.esc);
      R(\`shelfsp \${sp}: \${res.length} trials × 6 bots on the shelf, every special set off 0.1 s in — no escape death by ruling 1\`, rule.length === 0,
        { sp, kit: KIT, trials: res.length, botTrials: res.length * 6, lavaDeaths: all.length, inRiseWindow: inWin.length, escapeDeathsByRule: rule.length, flagged: all.filter((d) => d.esc).length,
          spStarted: res.reduce((a, r) => a + r.spOn, 0), escEver: res.reduce((a, r) => a + r.escEver, 0), escWhileSp: res.reduce((a, r) => a + r.escSp, 0), alive: res.map((r) => r.alive),
          other: res.flatMap((r) => r.other).slice(0, 6), errs: [...new Set(errs)].slice(0, 3), deaths: (rule.length ? rule : all).slice(0, 2), wall: r2((performance.now() - t5) / 1000) });
    }
  }
`, 'before');
fs.writeFileSync(f, s);
console.log(`lava-bots-rule: patched ${f}`);
