// [b5-bluestone] JOB-39b helper (Mac mini): sums up one lava-bots.js log. Usage: node lava-bots-sum.cjs <page.cjs log>
// Prints per scenario its lava deaths (escape / fight), the gate, every death (trial, who, weapon, brain mode, escape|fight,
// t, where, start, speed at the end of its trail and the trail's top speed, where it left the ground), the swim check's
// fastest swim with the lava within 1 m and its trials over 8 m/s, the timing, and any other FAIL line.
const fs = require('fs');
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const res = L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || '(no RESULT)';
console.log(`   ${res.trim()}  ${L.filter((l) => /^FAIL /.test(l)).length} FAIL`);
const r2 = (v) => Math.round(v * 100) / 100;
for (const l of L) {
  if (!/^(PASS|FAIL) /.test(l)) continue;
  const i = l.indexOf('  {'), nm = i < 0 ? l : l.slice(0, i);
  let j = {};
  try { j = i < 0 ? {} : JSON.parse(l.slice(i + 2)); } catch (e) { console.log(`   (unparsed) ${l.slice(0, 200)}`); continue; }
  const v = nm.slice(0, 4), sc = nm.slice(5).split(' ')[0];
  if (/no crew bot dies in the lava during an escape/.test(nm)) {
    console.log(`   ${v} ${sc}: lava deaths ${j.lavaDeaths} (escape ${j.escapeDeaths}, fight ${j.fightDeaths}) of ${j.botTrials} bot-trials`);
    for (const d of j.deaths || []) {
      if (d.cause !== 'lava') continue;
      const T = d.trail || [], last = T[T.length - 1];
      const top = T.reduce((m, r) => Math.max(m, +r[5] || 0), 0);
      let off = null; for (let k = T.length - 1; k > 0; k--) if (T[k][4] === 'a' && T[k - 1][4] === 'g') { off = T[k]; break; }
      console.log(`      death: ${sc} trial ${d.trial} | ${d.who} | ${d.kit} | mode ${d.mode} | ${d.esc ? 'escape' : 'fight'} | t ${d.t} | at ${JSON.stringify(d.at)} | start ${JSON.stringify(d.start)}`
        + ` | speed at the end ${last ? last[5] : '?'} m/s, trail top ${r2(top)} m/s | left the ground ${off ? `t ${off[0]} at [${off[1]}, ${off[2]}, ${off[3]}]` : '(not in the trail)'}`);
    }
  } else if (/^the gate:/.test(nm.slice(5))) console.log(`   ${v} gate: escape ${j.esc} fight ${j.fight} of ${j.botTrials} bot-trials`);
  else if (/^swim: no swim faster/.test(nm.slice(5))) {
    const P = j.perTrial || [];
    console.log(`   ${v} swim cap: fastest within 1 m of the lava ${j.maxSwimNearLava} m/s | trials over 8 m/s: ${P.filter((s) => s > 8).length} of ${P.length} ${JSON.stringify(P.filter((s) => s > 8))}`);
  } else if (/^timing/.test(nm.slice(5))) console.log(`   timing total ${j.total} s ${JSON.stringify(j.times)}`);
  else if (v === 'FAIL') console.log(`   ${l.slice(0, 400)}`);
}
