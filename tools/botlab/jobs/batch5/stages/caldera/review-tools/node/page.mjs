// MODE=turf (default boss)  page.mjs <PAGE.js> <map> [args]: a tools/botlab page test run in plain node (page.cjs's part): PASS / FAIL lines + RESULT
import fs from 'node:fs';
import { match } from './match.mjs';
const [page, map, args = ''] = process.argv.slice(2), root = process.env.ROOT;
const { m, frame, G } = await match(map, { mode: process.env.MODE || 'boss' });
const debug = { freeze() {}, unfreeze() {}, freezeBots() {}, step: (ms = 16.7) => { const n = Math.max(1, Math.round(ms / (1000 / 60))); for (let i = 0; i < n; i++) frame(1 / 60); } };
globalThis.__G = G; globalThis.__inkwave = { match: m, debug, mapDef: { id: map }, _frame: frame, api: {} }; globalThis.__pageArgs = args;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
// WEAPON=<id> / SUB=<id>: the squad's (the kits that move the body: mitts, blade, brolly; dash)
for (const a of m.actors) if (a.team === 0 || a.bot) { if (process.env.WEAPON) a.setWeapon(process.env.WEAPON); if (process.env.SUB) a.setSub(process.env.SUB); }
if (process.env.WATCH) { const [nm, t0, t1] = process.env.WATCH.split(':'), B = G.boss, pa = B._pushActors, last = {}; let t = 0, start = null; const f3 = (v) => +v.toFixed(3);
  B._pushActors = function (dt) { if (start === null) start = B.bt; t = B.bt - start + 0.0167; const a = m.actors.find((x) => x.name === nm), x = a.pos.x, z = a.pos.z, y = a.pos.y, v = [a.vel.x, a.vel.y, a.vel.z].map((q) => +q.toFixed(1)); pa.call(this, dt); if (t >= +t0 && t <= +t1) console.log('W', t.toFixed(3), 'k' + a._bossEase?.k, a.form[0] + (a.grounded ? 'g' : 'a'), 'own', f3(x - (last.x ?? x)), f3(y - (last.y ?? y)), f3(z - (last.z ?? z)), 'push', f3(a.pos.x - x), f3(a.pos.z - z), 'at', f3(a.pos.x), f3(a.pos.y), f3(a.pos.z), 'v', v.join(), '>', a.vel.x.toFixed(1), a.vel.z.toFixed(1), 'sp', a.specialActive?.id || '-', a.superJumpState ? 'SJ' + (a.superJumpState.phase ?? '') : '', 'dash', a.weaponRunner.dashT > 0, 'dodge', a.weaponRunner.dodgeT > 0, 'boss', f3(B.pos.x), f3(B.pos.z), f3(B.yaw)); last.x = a.pos.x; last.z = a.pos.z; last.y = a.pos.y; }; }
const src = fs.readFileSync(page, 'utf8').replace(/import\('\.\/src\//g, `import('${root}/src/`);
const f = `${process.env.TMP_DIR || '.'}/.page-${process.pid}.mjs`;
fs.writeFileSync(f, 'export default await ' + src.replace(/^(\s*\/\/[^\n]*\n)*/, '').trimStart());
let out; try { out = (await import((f[0] === '/' ? '' : process.cwd() + '/') + f)).default; } finally { fs.unlinkSync(f); }
let p = 0; for (const r of out) { p += r.ok ? 1 : 0; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.info !== undefined ? '  ' + JSON.stringify(r.info) : '')); }
console.log(`RESULT ${p}/${out.length}`); process.exit(0);
