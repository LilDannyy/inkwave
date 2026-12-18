// [b5-bluestone] JOB-37 / JOB-38's reading of eras-jump.js 'only=frames' logs. Per run: the RESULT line; the main jump's
// own front frame (J + 1.4–1.55, its own line at a 60 ms bar since acceptance review 2: 'front', the worst of that window)
// and the other frames' check (50 ms); the worst frame of the real-schedule jump (fields [ms, J+s, phase, programs,
// era update ms, heap MB(, render ms, slowest GL call)]) and of the two side jumps, Bravo 2>3 and the sunset 3>1 (fields
// [ms, J+s, era update, render, rest, programs, textures, geometries]); then every frame of 100 ms or more the log
// carries (the main check keeps its worst 4, each side jump its worst 3). Logs from before the front line (JOB-37) read too.
//   node eras-frames.cjs <log> [<log> …]
const fs = require('fs');
const line = (txt, re) => txt.split('\n').find((x) => re.test(x)) || null;
const info = (l) => { if (!l) return null; const i = l.indexOf('  {'); try { return JSON.parse(l.slice(i + 2)); } catch (e) { return null; } };
const pf = (l) => (l ? l.slice(0, 4) : '—');
let n = 0, hit = 0; const hits = [];
for (const f of process.argv.slice(2)) {
  const t = fs.readFileSync(f, 'utf8'), name = f.split('/').pop().replace(/\.log$/, '');
  const res = (t.match(/^RESULT .*/m) || ['no RESULT'])[0] + (/^WATCHDOG/m.test(t) ? ' WATCHDOG' : '') + (/HARNESS ERR/.test(t) ? ' HARNESS ERROR' : '');
  const lMain = line(t, /^(PASS|FAIL) step 8: no (other )?frame over 50 ms during a jump/), lFront = line(t, /^(PASS|FAIL) step 8: the main jump's own front frame/);
  const lSide = line(t, /^(PASS|FAIL) step 8 \(review fix 1, timing\)/);
  const main = info(lMain), front = info(lFront), side = info(lSide);
  const mw = main?.worst || [], fw = front?.front || [], sw = Object.fromEntries((side?.worst || []).map(([k, v]) => [k, v]));
  const big = [...mw.filter((r) => r[0] >= 100).map((r) => ['main', r]), ...Object.entries(sw).flatMap(([k, v]) => v.filter((r) => r[0] >= 100).map((r) => [k, r]))];
  n++; if (big.length) { hit++; hits.push(name); }
  console.log(`${name}: ${res} | front ${pf(lFront)} ${fw[0] ? fw[0][0] + ' ms @J+' + fw[0][1] : 'n/a'} | other ${pf(lMain)} main ${JSON.stringify(mw[0] || null)} | side ${pf(lSide)} bravo ${JSON.stringify((sw.bravo || [])[0] || null)} sunset ${JSON.stringify((sw.theme || [])[0] || null)}`);
  for (const [k, r] of big) console.log(`   >=100 ms ${k} ${r[0]} ms @J+${r[1]}  ${JSON.stringify(r)}`);
}
console.log(`runs with a frame of 100 ms or more: ${hit} of ${n}${hits.length ? ' (' + hits.join(', ') + ')' : ''}`);
