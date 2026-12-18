// [b5-bluestone] JOB-39c helper (Mac mini): patches a TEMP COPY of a match tool (match.cjs, tower-match.cjs, karp-match.cjs)
// so it also lists every lava death of the match. Usage: node lava-deaths-hook.cjs <copy>   (exit 1 if an anchor is missing)
// Page side: the tool's first splatted listener also records, for cause 'lava': [stage clock t, team, name, weapon, brain
// mode ('player' for the local player), E if _lavaEsc was set, the special running, [x, y, z], the lava's phase (+/warn)].
// Node side: before each CONSOLE line, "   LAVA deaths n by brain mode {...} | [...]". Everything else is unchanged.
const fs = require('fs');
const f = process.argv[2];
let s = fs.readFileSync(f, 'utf8');
const A1 = "on('splatted', (e) => {";
if (s.indexOf(A1) < 0) { console.error('lava-deaths-hook: no splatted listener in ' + f); process.exit(1); }
s = s.replace(A1, A1 + " if (e.cause === 'lava') { try { const v = e.victim, b = v && v.bot, Lv = window.__inkwave.match.lava, st = Lv && Lv.st; (window.__lavaD = window.__lavaD || []).push([Lv ? +Lv.clock.t.toFixed(1) : null, v.team, v.name, v.weaponId, b ? b.mode : 'player', b && b._lavaEsc ? 'E' : '', v.specialActive ? v.specialActive.id : '', [+v.pos.x.toFixed(1), +v.pos.y.toFixed(1), +v.pos.z.toFixed(1)], st ? st.phase + (st.warn ? '/warn' : '') : '?']); } catch (_) {} }");
const A2 = 'console.log(`CONSOLE ${uniq.length} unique warning/error line(s)`);';
if (s.indexOf(A2) < 0) { console.error('lava-deaths-hook: no CONSOLE line in ' + f); process.exit(1); }
s = s.split(A2).join("{ const __ld = JSON.parse(await js('JSON.stringify(window.__lavaD || [])')); const __bm = {}; for (const d of __ld) __bm[d[4]] = (__bm[d[4]] || 0) + 1; console.log('   LAVA deaths ' + __ld.length + ' by brain mode ' + JSON.stringify(__bm) + ' | [t, team, name, weapon, mode, E, special, at, lava] ' + JSON.stringify(__ld).slice(0, 4000)); } " + A2);
fs.writeFileSync(f, s);
console.log('lava-deaths-hook: patched ' + f);
