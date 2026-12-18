// [b5-bluestone] JOB-39 A: instrument a TEMP COPY of net-karp-steps.cjs (never the repo's file) for part=lag's step 1
// ("B's shots move the host's meter"). Prints, from the test's own run:
//   DIAG pre      both screens' karp state just before B fires (phase, phaseT, shell state, meter, hp, clock, follower)
//                 and B's weaponId on B's screen and on the host's
//   DIAG A|B samples   every 100 ms from the moment B starts firing: [t s, phase, shell, meter, hp, that screen's own ink]
//   DIAG A|B events    every karp:burst / karp:hit / karp:phase on that screen: [t s, kind, team, by nid, meter, phase, prev]
// t is from each screen's own start mark, set just before B fires (the two marks are one js round trip apart).
//   node karp-lag-diag.cjs <path to the copy of net-karp-steps.cjs>   (exits 1 if an anchor is missing)
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const A1 = "    // ---- 1. B's shots on the shell move the host's meter under lag\n    await put(B, 0, 0, 6);\n    await wait(500);\n";
const A2 = "    const l1a = await info(A), l1b = await info(B);\n";
if (s.split(A1).length !== 2 || s.split(A2).length !== 2) { console.error('karp-lag-diag: anchor not found once'); process.exit(1); }
const PRE = "(() => { const K = __G.match.karp, s = K.state(); return { phase: s.phase, phaseT: +(+s.phaseT).toFixed(2), shell: s.shell, meter: +(+s.meter).toFixed(1), hp: s.hp, clock: typeof K.clock === 'number' ? +K.clock.toFixed(2) : null, follower: !!K.follower }; })()";
const ARM = "(() => { window.__dg0 = performance.now(); window.__dg = { s: [], ev: [] }; window.__dgStop = 0; const K = __G.match.karp;"
  + " const tt = () => +((performance.now() - window.__dg0) / 1000).toFixed(2);"
  + " window.__dgI = setInterval(() => { const s = K.state(); window.__dg.s.push([tt(), s.phase, s.shell, +(+s.meter).toFixed(1), s.hp, +(+(__G.match.local.ink ?? -1)).toFixed(1)]); }, 100);"
  + " import('./src/core/ctx.js').then((m) => { for (const k of ['karp:burst', 'karp:hit', 'karp:phase']) m.on(k, (e) => { if (window.__dgStop) return;"
  + " window.__dg.ev.push([tt(), k, e.team ?? null, e.by ? (e.by.nid ?? null) : null, typeof e.meter === 'number' ? +e.meter.toFixed(1) : null, e.phase ?? null, e.prev ?? null]); }); });"
  + " return 1; })()";
const ins1 = A1
  + "    console.log('DIAG pre ' + JSON.stringify({ A: await J(A, " + JSON.stringify(PRE) + "), B: await J(B, " + JSON.stringify(PRE) + "),"
  + " BweaponOnB: await J(B, '__G.match.local.weaponId'), BweaponOnHost: await J(A, '(__G.match.actors.find((o) => o.nid === ' + bNid + ') || {}).weaponId ?? null') }));\n"
  + "    for (const c of [A, B]) await c.js(" + JSON.stringify(ARM) + ");\n"
  + "    await wait(150);\n";
const ins2 = A2
  + "    for (const [n, c] of [['A', A], ['B', B]]) { const d = await J(c, '(() => { clearInterval(window.__dgI); window.__dgStop = 1; return window.__dg; })()');"
  + " console.log('DIAG ' + n + ' samples ' + JSON.stringify(d.s)); console.log('DIAG ' + n + ' events ' + JSON.stringify(d.ev)); }\n";
s = s.replace(A1, () => ins1).replace(A2, () => ins2);
fs.writeFileSync(f, s);
console.log('karp-lag-diag: instrumented ' + f);
