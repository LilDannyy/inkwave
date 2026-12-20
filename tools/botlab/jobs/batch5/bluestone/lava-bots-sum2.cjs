// [b5-bluestone] JOB-43..46 helper (Mac mini): sums up one lava-bots.js log from b5-caldera-art 7a271ff2 (the test counts
// ruling 1 itself now). Usage: node lava-bots-sum2.cjs <page.cjs log>
// Prints the RESULT line; per scenario its lava deaths (escape / fight, bot-trials); the gate (escape, fight, allowed);
// every death the gate lists; each death the scenario lines carry with its 'why' and the trail's last second; the swim
// check; mitts (leaps taken / refused by the kit's own counters, overlapping, "thrown" with each one); specials (per special:
// deaths, set off, Ink Jet / Zipline landings: dry, max distance, markers moved / off); zips; spown; the timing; any other
// FAIL line.
const fs = require('fs');
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const res = L.find((l) => /^RESULT|^WATCHDOG|HARNESS ERR/.test(l)) || '(no RESULT)';
console.log(`   ${res.trim()}  ${L.filter((l) => /^FAIL /.test(l)).length} FAIL`);
const r2 = (v) => Math.round(v * 100) / 100;
const shown = new Set();
const death = (sc, d) => {
  const key = [d.who, d.t, JSON.stringify(d.at)].join('|'); if (shown.has(key)) return; shown.add(key);
  const T = d.trail || [], last = T[T.length - 1];
  const top = T.reduce((m, r) => Math.max(m, +r[5] || 0), 0);
  let off = null; for (let k = T.length - 1; k > 0; k--) if (T[k][4] === 'a' && T[k - 1][4] === 'g') { off = T[k]; break; }
  console.log(`      death: ${sc} trial ${d.trial} | ${d.who} | ${d.kit} | mode ${d.mode} | ${d.esc ? 'ESCAPE' : 'fight'} | special ${d.sp || '-'} | flag ${d.flag ? 1 : 0} | t ${d.t} | at ${JSON.stringify(d.at)} | start ${JSON.stringify(d.start)}`
    + ` | speed at the end ${last ? last[5] : '?'} m/s, trail top ${r2(top)} m/s | left the ground ${off ? `t ${off[0]} at [${off[1]}, ${off[2]}, ${off[3]}]` : '(not in the trail)'}`);
  console.log(`         why: ${d.why}`);
  const one = T.filter((r) => r[0] >= d.t - 1.0001);
  console.log(`         trail, last second [t, x, y, z, g|a, |v|, JSF, mode, foot, E, near, stage move, ground, sub/special]: ` + one.map((r) => JSON.stringify([r[0], r[1], r[2], r[3], r[4], r[5], r[8], r[9], r[10], r[11], r[13], r[15], r[16], r[17]])).join(' '));
  const C = (d.coarse || []).slice(-8);
  if (C.length) console.log(`         coarse, last 4 s [t, x, y, z, mode, foot, E, goal]: ${C.map((r) => JSON.stringify(r)).join(' ')}`);
};
const tot = { lava: 0, esc: 0, fight: 0 };
for (const l of L) {
  if (!/^(PASS|FAIL) /.test(l)) continue;
  const iO = l.indexOf('  {'), iA = l.indexOf('  ['), i = iO < 0 ? iA : iA < 0 ? iO : Math.min(iO, iA), nm = i < 0 ? l : l.slice(0, i);
  let j = {};
  try { j = i < 0 ? {} : JSON.parse(l.slice(i + 2)); } catch (e) { console.log(`   (unparsed) ${l.slice(0, 300)}`); continue; }
  const v = nm.slice(0, 4), body = nm.slice(5), sc = body.split(' ')[0].replace(/:$/, '');
  if (/no crew bot dies in the lava during an escape/.test(body)) {
    console.log(`   ${v} ${sc}: lava deaths ${j.lavaDeaths} (escape ${j.escapeDeaths}, fight ${j.fightDeaths}) of ${j.botTrials} bot-trials | escapes ${j.escapes} | other deaths ${(j.other || []).length}`);
    tot.lava += j.lavaDeaths || 0; tot.esc += j.escapeDeaths || 0; tot.fight += j.fightDeaths || 0;
    for (const d of j.deaths || []) if (d.cause === 'lava') death(sc, d);
  } else if (/^the gate:/.test(body)) {
    const allowed = Math.ceil((j.botTrials || 0) / 360);
    console.log(`   ${v} GATE: escape ${j.esc}, fight ${j.fight} (allowed ${allowed}) of ${j.botTrials} bot-trials`);
    if ((j.list || []).length) console.log(`      every death [scenario, trial, who, kit, mode, special, escape|fight, t, at, why]:\n        ${j.list.map((x) => JSON.stringify(x)).join('\n        ')}`);
  } else if (/^swim: no swim faster/.test(body)) {
    const P = j.perTrial || [];
    console.log(`   ${v} swim cap: fastest within 1 m of the lava ${j.maxSwimNearLava} m/s | trials over 8 m/s ${P.filter((s) => s > 8).length} of ${P.length} | worst ${JSON.stringify(j.worst)}`);
  } else if (/^mitts: 0 lava deaths/.test(body)) {
    console.log(`   ${v} mitts lava deaths ${j.lavaDeaths}`);
    for (const d of j.deaths || []) death('mitts', d);
  } else if (/^mitts: leaps taken and refused/.test(body)) {
    const D = j.decisions || {}, ref = ['refUnder', 'refLand', 'refRun', 'refSlide', 'refNone', 'relRef'].reduce((s, k) => s + (D[k] || 0), 0);
    console.log(`   ${v} mitts leaps taken ${j.taken} (away ${j.takenAway}, by the lava ${j.takenByLava}) | refused ${ref} of ${D.checked} checked ${JSON.stringify(D)} | fight min away ${j.fightMinAway} / by lava ${j.fightMinByLava}; leaps per fight-min away ${j.perFightMinAway} / by lava ${j.perFightMinByLava} | byMode ${JSON.stringify(j.byMode)} kinds ${JSON.stringify(j.kinds)} | respaced ${j.respaced}`);
  } else if (/^mitts: bodies overlapping/.test(body)) {
    console.log(`   mitts bodies overlapping >= 0.5 s: ${j.n}${j.n ? ' (first 4) ' + JSON.stringify((j.list || []).slice(0, 4)) : ''}`);
  } else if (/^mitts: a body thrown/.test(body)) {
    console.log(`   mitts THROWN (one frame beyond speed/HZ + 0.25 m): ${j.n}`);
    for (const x of j.list || []) console.log(`      thrown: t ${x.t} ${x.who} ${x.m} m in a frame at v ${x.v} | ${JSON.stringify(x.from)} -> ${JSON.stringify(x.to)} | grounded ${x.g} | near ${JSON.stringify(x.near)} | noPush ${x.noPush} | kit ${x.kit || '-'} | sp ${x.sp || '-'}`);
    if (j.n > (j.list || []).length) console.log(`      (${j.n - j.list.length} more not listed by the test: it lists 12)`);
  } else if (/^mitts:/.test(body) && v === 'FAIL') console.log(`   ${l.slice(0, 600)}`);
  else if (/^specials-[^:]+: 0 lava deaths/.test(body)) {
    console.log(`   ${v} ${sc}: lava deaths ${j.lavaDeaths}, set off ${j.started}${(j.errs || []).length ? ' | ERRORS ' + JSON.stringify(j.errs) : ''} | ${j.wall} s`);
    for (const d of j.deaths || []) death(sc, d);
  } else if (/^specials-[^:]+: every return lands/.test(body)) {
    console.log(`   ${v} ${sc} landings: ${j.n}, wet or > 12 m ${(j.wet || []).length}, max distance from the launch ${j.maxD} m, markers moved ${j.moved}, marker >= 3 m off the landing ${(j.markerOff || []).length}${(j.wet || []).length ? ' WET ' + JSON.stringify(j.wet.slice(0, 4)) : ''}${(j.markerOff || []).length ? ' OFF ' + JSON.stringify(j.markerOff) : ''}`);
  } else if (/^specials: the summary/.test(body)) {
    console.log(`   ${v} specials summary [special, lava deaths, set off]: ${JSON.stringify(j)}`);
  } else if (/^zips: the anchors/.test(body)) { if (v === 'FAIL') console.log(`   ${l.slice(0, 400)}`); }
  else if (/^zips: 0 lava deaths/.test(body)) {
    console.log(`   ${v} zips lava deaths ${j.lavaDeaths}`);
    for (const d of j.deaths || []) death('zips', d);
  } else if (/^zips: zips taken/.test(body)) {
    console.log(`   ${v} zips taken ${j.taken}, refused at the tether ${j.refusedAtTheTether}, let-gos held ${j.hangsHeldFromALetGo} | _zipDry asked ${j.zipDryAsked}, said no ${j.zipDryNo} | Zipline starts ${j.ziplineStarts}, held by the lava ${j.startsHeldByTheLava}`);
  } else if (/^spown:/.test(body)) {
    console.log(`   ${v} spown: set off on floor the rise covers ${(j.startedOnDoomedFloor || []).length}${(j.startedOnDoomedFloor || []).length ? ' ' + JSON.stringify(j.startedOnDoomedFloor) : ''}, on dry floor ${j.startedOnDryFloor}, in the air ${j.startedInTheAir}, refusal frames ${j.refusedFrames}, lava deaths ${j.lavaDeaths}`);
    for (const d of j.deaths || []) death('spown', d);
  } else if (/^timing/.test(body)) console.log(`   timing total ${j.total} s ${JSON.stringify(j.times)} (trials ${j.trials}, hz ${j.hz})`);
  else if (v === 'FAIL') console.log(`   ${l.slice(0, 600)}`);
}
console.log(`   run total (scenario lines): lava deaths ${tot.lava}: escape ${tot.esc}, fight ${tot.fight}`);
