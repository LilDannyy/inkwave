// [b5-bluestone] JOB-39c helper (Mac mini): the lead's corrected ruling 1 (Highmark lead notes, Fix round A4 item 4) on
// lava-bots logs. An escape death: a lava death between a rise's warning and its end, of a bot that was on a floor this
// rise covers at or after the warning and has NOT since stood 0.5 s on a floor the rise does not cover; any other lava
// death is a fight death. Usage: node lava-dry-spell.cjs <log>...   (HIGH 0.8: a floor is covered below HIGH - 0.02)
// From each death's per-frame trail (its last 2 s) and its coarse trail (every 0.5 s, no ground flag): the last frame on
// a covered floor, every grounded spell on dry floor after it (start, end, length, floor), and the verdict; a death whose
// longest dry spell is under 0.5 s but over 0.3 s, or whose dry spell runs to the trail's start, is flagged 'on the line'.
const fs = require('fs');
const HIGH = 0.8, COV = HIGH - 0.02, WIN = [[25, 35, 45]];   // the stage's first rise: warning 25, rise 35..45 (period 70 s → +70)
const winOf = (t) => { for (let k = 0; k < 4; k++) { const w = WIN[0].map((x) => x + 70 * k); if (t >= w[0] && t <= w[2]) return w; } return null; };
for (const f of process.argv.slice(2)) for (const l of fs.readFileSync(f, 'utf8').split('\n')) {
  if (!/^(PASS|FAIL) /.test(l) || !/no crew bot dies in the lava during an escape|^(PASS|FAIL) shelfsp /.test(l)) continue;
  const j = JSON.parse(l.slice(l.indexOf('  {') + 2)), sc = l.slice(5).split(' ')[0];
  for (const d of j.deaths || []) {
    if (d.cause && d.cause !== 'lava') continue;
    const w = (d.win && d.win.w) || winOf(d.t), T = d.trail || [];
    const dry = (r) => r[4] === 'g' && r[2] >= COV && !String(r[16] || '').includes('/dyn'), wet = (r) => r[4] === 'g' && r[2] < COV && !String(r[16] || '').includes('/dyn');
    let lastWet = -1; T.forEach((r, i) => { if (wet(r) && (!w || r[0] >= w[0])) lastWet = i; });
    const spells = []; let s = null;
    for (let i = lastWet + 1; i < T.length; i++) { const r = T[i]; if (dry(r)) { if (!s) s = { a: r[0], b: r[0], on: new Set(), fromStart: i === 0 }; s.b = r[0]; s.on.add(String(r[16])); } else if (s) { spells.push(s); s = null; } }
    if (s) spells.push(s);
    const sp = spells.map((x) => ({ from: x.a, to: x.b, s: +(x.b - x.a).toFixed(2), on: [...x.on].join('+'), fromTrailStart: x.fromStart }));
    const longest = sp.reduce((m, x) => Math.max(m, x.s), 0);
    const wetBefore = lastWet < 0 ? (d.coarse || []).filter((r) => w && r[0] >= w[0] && r[0] < (T[0] ? T[0][0] : d.t) && r[2] < COV).map((r) => r[0]) : [];
    const C = d.coarse || [], t0 = C.length ? C[0][0] : (T[0] ? T[0][0] : d.t);
    const startWet = !!(w && d.start && d.start[1] < COV && t0 >= w[0]);   // the trial began, inside the window, on a covered spot
    const covered = !!w && (lastWet >= 0 || wetBefore.length > 0 || startWet || !!(d.cov && d.cov[5] === w[0]));
    // a dry spell that runs from the trail's start is a lower bound: extend it back through the coarse samples at its floor's height
    for (const x of sp) if (x.fromTrailStart && lastWet < 0) { const y0 = T[0][2]; let a = x.from; for (let i = C.length - 1; i >= 0; i--) { if (C[i][0] >= x.from) continue; if (Math.abs(C[i][2] - y0) <= 0.05) a = C[i][0]; else break; } x.coarseFrom = a; x.est = +(x.to - a).toFixed(2); }
    const longest2 = sp.reduce((m, x) => Math.max(m, x.est ?? x.s), 0);
    const esc = !!w && covered && longest < 0.5;
    const line = !!w && covered && longest2 >= 0.3 && longest2 < 0.7;
    console.log(`${f.split('/').slice(-1)[0]} ${sc} trial ${d.trial ?? '?'} | ${d.who} ${d.kit} ${d.mode} t ${d.t} | window ${w ? JSON.stringify(w) : 'none'} | last covered floor in the trail ${lastWet >= 0 ? `t ${T[lastWet][0]} (${T[lastWet][16]}, y ${T[lastWet][2]})` : wetBefore.length ? `none in the last 2 s; coarse samples below HIGH at ${JSON.stringify(wetBefore.slice(-3))}` : 'none'}`
      + `${startWet ? ` | began the trial (t ${t0}) on a covered spot ${JSON.stringify(d.start)}` : ""} | dry spells since: ${sp.length ? sp.map((x) => `${x.from}..${x.to} = ${x.s} s on ${x.on}${x.fromTrailStart ? ` (runs from the trail start; coarse samples at the same height from t ${x.coarseFrom ?? '?'}: about ${x.est ?? '?'} s)` : ''}`).join('; ') : 'none'} | => ${!w ? 'FIGHT (outside a rise window)' : esc ? 'ESCAPE' : 'FIGHT'}${line ? ' | ON THE LINE' : ''} | flag ${d.esc ? 'escape' : 'fight'}`);
  }
}
