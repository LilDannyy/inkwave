// [b5-bluestone] JOB-37's reading of eras-jump.js 'only=frames' logs: per run the worst frame of the real-schedule jump
// (fields [ms, J+s, phase, programs, era update ms, heap MB]) and of the two side jumps, Bravo 2>3 and the sunset 3>1
// (fields [ms, J+s, era update, render, rest, programs, textures, geometries]), then every frame of 100 ms or more.
//   node eras-frames.cjs <log> [<log> …]
const fs = require('fs');
const info = (txt, re) => { const l = txt.split('\n').find((x) => re.test(x)); if (!l) return null; const i = l.indexOf('  {'); try { return JSON.parse(l.slice(i + 2)); } catch (e) { return null; } };
let n = 0, hit = 0; const hits = [];
for (const f of process.argv.slice(2)) {
  const t = fs.readFileSync(f, 'utf8'), name = f.split('/').pop().replace(/\.log$/, '');
  const res = (t.match(/^RESULT .*/m) || ['no RESULT'])[0] + (/^WATCHDOG/m.test(t) ? ' WATCHDOG' : '') + (/HARNESS ERR/.test(t) ? ' HARNESS ERROR' : '');
  const main = info(t, /^(PASS|FAIL) step 8: no frame over 50 ms during a jump/), side = info(t, /^(PASS|FAIL) step 8 \(review fix 1, timing\)/);
  const mw = main?.worst || [], sw = Object.fromEntries((side?.worst || []).map(([k, v]) => [k, v]));
  const big = [...mw.filter((r) => r[0] >= 100).map((r) => ['main', r]), ...Object.entries(sw).flatMap(([k, v]) => v.filter((r) => r[0] >= 100).map((r) => [k, r]))];
  n++; if (big.length) { hit++; hits.push(name); }
  console.log(`${name}: ${res} | main ${JSON.stringify(mw[0] || null)} | bravo ${JSON.stringify((sw.bravo || [])[0] || null)} | sunset ${JSON.stringify((sw.theme || [])[0] || null)}`);
  for (const [k, r] of big) console.log(`   >=100 ms ${k} ${JSON.stringify(r)}`);
}
console.log(`runs with a frame of 100 ms or more: ${hit} of ${n}${hits.length ? ' (' + hits.join(', ') + ')' : ''}`);
