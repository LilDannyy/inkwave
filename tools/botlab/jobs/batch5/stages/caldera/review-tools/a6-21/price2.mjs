// price.mjs's presses of one log looked at again: LOG= (the after tree's), LOG0= (the before tree's). (1) a death only with the push: the same with the push off from the
// press on; (2) dry on both trees yet shorter: what the before-flight's way passed or came near: the nearest refused spot ahead of its end, lava or a dry drop
import fs from 'node:fs'; import { run, r, L, m } from './lib.mjs';
const rd = (f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('P ')).map((l) => JSON.parse(l.slice(2))), A = rd(process.env.LOG), Z = rd(process.env.LOG0), wpn = { roll: 'twins', dual: 'dualies', dash: 'shooter' };
const V = (q, y) => ({ stand: { v: 0, w: 0 }, walk: { v: 3.8, w: 0 }, turn: { v: 0, w: y } }[q.mo]); const C = {};
A.forEach((q, i) => { const p = Z[i]; if (q.lava && q.off === 0) {
    const drive = (it, t) => { if (t < 0.12) it.move.set(q.dir[0], 0, q.dir[1]); if (q.kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
    const res = []; for (const v of q.mo === 'charge' ? [13, 14, 15, 16, 17].map((v) => ({ v, w: 0 })) : q.mo === 'turn' ? [V(q, 1.75), V(q, -1.75)] : [V(q)]) { const o = { hz: q.hz, T: 1.1, boss: q.boss, mot: v, bodies: [{ at: q.at, sub: 'dash', weapon: wpn[q.kind], drive }] }; res.push([v.v || v.w, 'on', run(o)[0].lava, 'off from the press', run({ ...o, offAfter: Math.round((q.kind === 'dash' ? 0.02 : 0.05) * q.hz) })[0].lava, 'off', run({ ...o, mode: 'off' })[0].lava]); }
    console.log('ONLY', JSON.stringify(q), JSON.stringify(res)); return; }
  if (q.lava || p.lava || (q.way === p.way && q.end.join() === p.end.join())) return;
  // from where the before-flight ended: how near, and which, is the missing floor
  const g0 = L.groundHeight(p.end[0], p.end[2], p.end[1] + 0.5); let near = 9, what = 'none within 3 m'; for (let j = 0; j < 32; j++) { let fl = g0; for (let d = 0.1; d < Math.min(3, near); d += 0.1) { const X = p.end[0] + Math.cos(j * Math.PI / 16) * d, Zz = p.end[2] + Math.sin(j * Math.PI / 16) * d, g = L.groundHeight(X, Zz, fl + 0.5), cov = m.lava.covers(X, Zz, g, 0); if (g < fl - 0.5 || cov) { near = d; what = cov || !(g > 0.6) ? 'lava' : 'dry drop'; break; } fl = g; } }
  const fell = p.at && L.groundHeight(p.at[0], p.at[1], 2.5) - p.end[1] > 0.5, k = fell ? 'went down a dry step of over 0.5 m' : near <= 0.75 ? 'ended within 0.75 m of ' + what : near <= 1.5 ? 'ended within 1.5 m of ' + what : near < 3 ? 'ended within 3 m of ' + what : what; (C[k] ||= []).push([q.kind, q.mo, q.hz, q.k, 'way', p.way, q.way, 'near', r(near), 'at', q.at, 'dir', q.dir, 'end', p.end, q.end]); });
for (const k in C) { console.log('DRY', k, C[k].length); for (const l of C[k].slice(0, 4)) console.log('    ', JSON.stringify(l)); } process.exit(0);
