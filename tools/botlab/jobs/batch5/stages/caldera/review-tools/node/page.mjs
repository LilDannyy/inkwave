// page.mjs <PAGE.js> <map> [args]: a tools/botlab page test run in plain node (page.cjs's part): PASS / FAIL lines + RESULT
import fs from 'node:fs';
import { match } from './match.mjs';
const [page, map, args = ''] = process.argv.slice(2), root = process.env.ROOT;
const { m, frame, G } = await match(map);
const debug = { freeze() {}, unfreeze() {}, freezeBots() {}, step: (ms = 16.7) => { const n = Math.max(1, Math.round(ms / (1000 / 60))); for (let i = 0; i < n; i++) frame(1 / 60); } };
globalThis.__G = G; globalThis.__inkwave = { match: m, debug, mapDef: { id: map }, _frame: frame, api: {} }; globalThis.__pageArgs = args;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
const src = fs.readFileSync(page, 'utf8').replace(/import\('\.\/src\//g, `import('${root}/src/`);
const f = `${process.env.TMP_DIR || '.'}/.page-${process.pid}.mjs`;
fs.writeFileSync(f, 'export default await ' + src.replace(/^(\s*\/\/[^\n]*\n)*/, '').trimStart());
let out; try { out = (await import((f[0] === '/' ? '' : process.cwd() + '/') + f)).default; } finally { fs.unlinkSync(f); }
let p = 0; for (const r of out) { p += r.ok ? 1 : 0; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name + (r.info !== undefined ? '  ' + JSON.stringify(r.info) : '')); }
console.log(`RESULT ${p}/${out.length}`); process.exit(0);
