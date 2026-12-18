// [b5-bluestone] JOB-39b/c helper (Mac mini): sums up one lava-bots.js log. Usage: node lava-bots-sum.cjs <page.cjs log>
// Prints per scenario its lava deaths (escape / fight, and by the lead's ruling 1 when the temp copy of lava-bots-rule.cjs
// added it), the gate, every death (trial, who, weapon, brain mode, escape|fight, t, where, start, speed, where it left the
// ground; with the temp copy: the rise window, the covered floor it stood on, the special running, and the trail's last
// second), the swim check's fastest swim with the lava within 1 m and its trials over 8 m/s, the timing, any other FAIL
// line, and the 'shelfsp' lines (the specials repro).
const fs = require('fs');
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const res = L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || '(no RESULT)';
console.log(`   ${res.trim()}  ${L.filter((l) => /^FAIL /.test(l)).length} FAIL`);
const r2 = (v) => Math.round(v * 100) / 100;
const tot = { lava: 0, flag: 0, rule: 0, fight: 0 };
const death = (sc, d) => {
  const T = d.trail || [], last = T[T.length - 1];
  const top = T.reduce((m, r) => Math.max(m, +r[5] || 0), 0);
  let off = null; for (let k = T.length - 1; k > 0; k--) if (T[k][4] === 'a' && T[k - 1][4] === 'g') { off = T[k]; break; }
  const kind = ('rule2' in d ? (d.rule2 ? 'ESCAPE (corrected ruling 1)' : 'fight (corrected ruling 1)') + `, dry stand ${d.dryMax} s` : '') + ('rule2' in d ? ' | first reading: ' : '') + (d.esc ? 'escape (flag)' : d.rule ? 'escape by ruling 1 as first worded' : 'fight');
  console.log(`      death: ${sc} trial ${d.trial} | ${d.who} | ${d.kit} | mode ${d.mode} | ${kind} | t ${d.t} | at ${JSON.stringify(d.at)} | start ${JSON.stringify(d.start)}`
    + ` | speed at the end ${last ? last[5] : '?'} m/s, trail top ${r2(top)} m/s | left the ground ${off ? `t ${off[0]} at [${off[1]}, ${off[2]}, ${off[3]}]` : '(not in the trail)'}`);
  if ('win' in d) {
    const w = d.win || {};
    console.log(`         lava at the death: ${w.phase}${w.warn ? ' (warning on)' : ''}, y ${w.y} | rise window [warning, rise start, rise end] ${w.w ? JSON.stringify(w.w) + ' -> t inside it' : 'none: t is not between a rise\'s warning and its end'}`
      + ` | stood on a floor the rise covers: ${d.cov ? `t ${d.cov[0]} at [${d.cov[1]}, ${d.cov[2]}, ${d.cov[3]}] (${d.cov[4]})` : 'no'} | _lavaEsc ever set ${d.escEver} | special at the death ${d.sp || '-'}${d.spOn ? ' (set off: ' + d.spOn + ')' : ''}`);
    const one = T.filter((r) => r[0] >= d.t - 1.0001);
    console.log(`         trail, last second [t, x, y, z, g|a, |v|, JSF, mode, E, stage move, ground, sub/special]: ` + one.map((r) => JSON.stringify([r[0], r[1], r[2], r[3], r[4], r[5], r[8], r[9], r[11], r[15], r[16], r[17]])).join(' '));
  }
};
for (const l of L) {
  if (!/^(PASS|FAIL) /.test(l)) continue;
  const i = l.indexOf('  {'), nm = i < 0 ? l : l.slice(0, i);
  let j = {};
  try { j = i < 0 ? {} : JSON.parse(l.slice(i + 2)); } catch (e) { console.log(`   (unparsed) ${l.slice(0, 200)}`); continue; }
  const v = nm.slice(0, 4), sc = nm.slice(5).split(' ')[0];
  if (/no crew bot dies in the lava during an escape/.test(nm)) {
    const rule = j.ruleEscapeDeaths;
    console.log(`   ${v} ${sc}: lava deaths ${j.lavaDeaths} (escape ${j.escapeDeaths}, fight ${j.fightDeaths}${j.ruleEscapeDeaths2 != null ? `; escape by the corrected ruling 1: ${j.ruleEscapeDeaths2}, on the line (dry stand 0.3..0.7 s): ${j.onLine2}` : ''}${rule != null ? `; by ruling 1 as first worded: ${rule}` : ''}) of ${j.botTrials} bot-trials${j.escEver != null ? ` | bot-trials with _lavaEsc set: ${j.escEver}` : ''}`);
    tot.lava += j.lavaDeaths || 0; tot.flag += j.escapeDeaths || 0; tot.fight += j.fightDeaths || 0; tot.rule += rule || 0;
    for (const d of j.deaths || []) if (d.cause === 'lava') death(sc, d);
  } else if (/^shelfsp /.test(nm.slice(5))) {
    console.log(`   ${v} shelfsp ${j.sp}: ${j.trials} trials, ${j.botTrials} bot-trials | specials set off ${j.spStarted} | lava deaths ${j.lavaDeaths}, in a rise window ${j.inRiseWindow}${j.escapeDeathsByRule2 != null ? `, by the corrected ruling 1: escape ${j.escapeDeathsByRule2}, fight ${j.fightDeathsByRule2}, on the line ${j.onLine2}` : ''}, by ruling 1 as first worded ${j.escapeDeathsByRule} (flagged ${j.flagged})`
      + ` | bot-trials with _lavaEsc set ${j.escEver}, while the special ran ${j.escWhileSp} | alive per trial ${JSON.stringify(j.alive)} | other deaths ${JSON.stringify(j.other)}${j.errs && j.errs.length ? ' | ERRORS ' + JSON.stringify(j.errs) : ''} | ${j.wall} s`);
    if (j.list2 && j.list2.length) console.log(`      every death [trial, who, t, corrected ruling 1, dry stand s, special at the death, at]: ${JSON.stringify(j.list2)}`);
    for (const d of j.deaths || []) death('shelfsp ' + j.sp, d);
  } else if (/^the gate:/.test(nm.slice(5))) console.log(`   ${v} gate: escape ${j.esc} fight ${j.fight} of ${j.botTrials} bot-trials`);
  else if (/^swim: no swim faster/.test(nm.slice(5))) {
    const P = j.perTrial || [];
    console.log(`   ${v} swim cap: fastest within 1 m of the lava ${j.maxSwimNearLava} m/s | trials over 8 m/s: ${P.filter((s) => s > 8).length} of ${P.length} ${JSON.stringify(P.map((s, k) => [k + 1, s]).filter((x) => x[1] > 8))} | worst [t, x, y, z, mode, E, |move|] ${JSON.stringify(j.worst)}`);
  } else if (/^timing/.test(nm.slice(5))) console.log(`   timing total ${j.total} s ${JSON.stringify(j.times)}`);
  else if (v === 'FAIL') console.log(`   ${l.slice(0, 400)}`);
}
if (tot.lava) console.log(`   run total: lava deaths ${tot.lava}: escape (flag) ${tot.flag}, by ruling 1 as first worded ${tot.rule}, fight ${tot.fight}`);
