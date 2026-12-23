// how far a roll / a dash really carries a body from each of its frames (no boss, the stick let go) against boss.js lineLeft's reckoning (read out of the tree)
import fs from 'node:fs';
import { run, r } from './lib.mjs';
const src = fs.readFileSync(process.env.ROOT + '/src/boss/boss.js', 'utf8'), i = src.indexOf('const lineLeft = '), lineLeft = new Function(src.slice(i, src.indexOf('\n};', i) + 3) + ' return lineLeft;')();
for (const hz of [30, 60, 144]) for (const kind of ['roll', 'dualies', 'dash', 'airdash']) {
  const P = []; const drive = (it, t, a) => { const w = a.weaponRunner; P.push([a.pos.x, a.pos.z, w.dashT > 0 || w.dodgeT > 0 || w.dodge ? lineLeft(a) : null, a.grounded]); if (t < 0.15) it.move.set(0, 0, 1);
    if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else if (kind === 'airdash') { it.jump = t < 0.05; it.sub = t > 0.12 && t < 0.2; } else { it.fire = t < 0.12; it.jump = t > 0.05 && t < 0.1; } };
  run({ hz, T: 1.6, mode: 'off', boss: [0, -17, 0], bodies: [{ at: [0, 12.5], sub: 'dash', weapon: kind === 'roll' ? 'twins' : kind === 'dualies' ? 'dualies' : 'shooter', drive }] });
  const e = P.at(-1), D = P.map((p) => p[2] === null ? null : [p[2], Math.hypot(e[0] - p[0], e[1] - p[1])]).filter(Boolean), d = D.map(([a, b]) => a - b);
  console.log(hz + ' Hz', kind, 'frames', D.length, 'first: reckoned', r(D[0]?.[0]), 'flown', r(D[0]?.[1]), '| reckoned minus flown, least and most over its frames', r(Math.min(...d)), r(Math.max(...d)));
}
process.exit(0);
