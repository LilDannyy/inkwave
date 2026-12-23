// a6-18-review's, with LETGO=1: the stick let go the moment the roll or the dash is over (a death that is gone then was a walk-off)
// my own trials: one press of a roll / dualies roll / dash, up to MAXOFF degrees off the boss, own fine lip cells, seven motions, stick after: boss | free | along (the lip) | press (kept)
import { run, r, mb, dry, inC, C0, nav, B, L, m } from './lib.mjs';
const E = process.env, seed = +(E.SEED || 1), rnd = mb(seed), n = +(E.N || 30), HZ = (E.HZ || '30,60,144').split(',').map(Number), MAXOFF = +(E.OFF || 90) * Math.PI / 180;
const wet = (x, z, g) => { const h = L.groundHeight(x, z, g + 0.6); return h < g - 0.5 || m.lava.covers(x, z, h, 0); };
const cs = []; const seen = new Set();
for (const i of nav.planIds) { const [cx, cz] = nav.xz(i); for (let ax = -5; ax <= 5; ax += 0.25) for (let az = -5; az <= 5; az += 0.25) { const x = Math.round((cx + ax) * 4) / 4 + 0.07, z = Math.round((cz + az) * 4) / 4 + 0.11, k = x + ',' + z; if (seen.has(k)) continue; seen.add(k); const g = dry(x, z); if (g === null) continue; let e = 0, ex = 0, ez = 0;
  for (const q of [0.3, 0.6, 0.9]) { for (let j = 0; j < 16; j++) { const c = Math.cos(j * Math.PI / 8), s = Math.sin(j * Math.PI / 8); if (wet(x + c * q, z + s * q, g)) { e ||= q; ex += c; ez += s; } } } if (e) { const l = Math.hypot(ex, ez) || 1; cs.push([x, z, e, ex / l, ez / l]); } } }
console.log('cells', cs.length, 'lava', r(m.lava.y), 'sched', JSON.stringify(m.lava.sched || m.lava.S || null)?.slice(0, 200));
const mots = (E.MO || 'stand,walk,charge,turn,turn-,sweep,sweep-').split(','), afters = (E.AFTER || 'boss,free,along,press').split(','), wpn = { roll: 'twins', dual: 'dualies', dash: 'shooter' };
const IDS = E.ONLY ? new Set(E.ONLY.split(',').map(Number)) : null; let id = 0;
const G0 = { n: 0, went: 0, push: 0, on: 0, only: 0, own: 0, line: 0, bent: 0, over: 0, solid: 0, fro: 0, deep: 0, maxRun: 0 }, tot = { ...G0 }, by = {}, bad = [];
for (const hz of HZ) for (const kind of (E.KIND || 'roll,dual,dash').split(',')) for (const mo of mots) { const T = { ...G0 }; let tries = 0;
  while (T.n < n && tries++ < 40000) {
    const c = cs[(rnd() * cs.length) | 0], x = c[0] + (rnd() - 0.5) * 0.24, z = c[1] + (rnd() - 0.5) * 0.24; if (dry(x, z) === null) continue;
    const a = rnd() * 6.283, far = mo === 'charge', dist = far ? 3 + rnd() * 5 : 2.2 + rnd() * 3.2, bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'walk' || far ? a + (rnd() - 0.5) * 0.9 : rnd() * 6.283; if (!nav.poseOk(bx, bz, yaw)) continue;
    const d0 = inC(C0.map(([q, R]) => [bx + Math.sin(yaw) * q, bz + Math.cos(yaw) * q, R]), x, z); if (d0 > -0.05 || (!far && d0 < -2.6)) continue;
    const to = Math.atan2(bx - x, bz - z) + (rnd() * 2 - 1) * MAXOFF, dx = Math.sin(to), dz = Math.cos(to), after = afters[(rnd() * afters.length) | 0], wait = far || mo === 'walk' ? rnd() * 0.3 : rnd() * 0.05, sg = rnd() < 0.5 ? 1 : -1; let went = false; T.n++;
    const drive = (it, t, A) => { const w = A.weaponRunner; if (w.dashT > 0 || w.dodgeT > 0 || w.dodge) went = true; if (process.env.LETGO && went && !(w.dashT > 0 || w.dodgeT > 0 || w.dodge)) return; t -= wait; if (t < 0 || (t > 0.42 && after !== 'boss')) return;
      if (t < 0.12) it.move.set(dx, 0, dz); else if (after === 'boss') { const ex = B.pos.x - A.pos.x, ez = B.pos.z - A.pos.z, l = Math.hypot(ex, ez) || 1; it.move.set(ex / l, 0, ez / l); } else if (after === 'along') it.move.set(-c[4] * sg, 0, c[3] * sg); else if (after === 'press') it.move.set(dx, 0, dz);
      if (kind === 'dash') it.sub = t > 0.02 && t < 0.1; else { it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } };
    const mt = { stand: [0, 0], walk: [3.8, 0], charge: [13 + rnd() * 4, 0], turn: [0, 1.75], 'turn-': [0, -1.75], sweep: [0, 3.5], 'sweep-': [0, -3.5] }[mo], o = { hz, T: 1.1, boss: [bx, bz, yaw], mot: { v: mt[0], w: mt[1] }, bodies: [{ at: [x, z], sub: 'dash', weapon: wpn[kind], drive }] };
    id++; if (IDS && !IDS.has(id)) continue; const on = run(o)[0]; if (went) T.went++; if (on.pushed) T.push++; for (const k of ['over', 'solid', 'fro']) if (on[k]) T[k]++; T.maxRun = Math.max(T.maxRun, on.maxRun); if (on.maxRun > 0.5) T.deep++;
    let only = false, late = null, pr = null; if (on.lava) { T.on++; const off = run({ ...o, mode: 'off' })[0]; if (!off.lava) { only = true; T.only++;
      // the kid's own walking after the roll? (the push switched off once the press's motion is over: + 0.4 s)
      late = run({ ...o, offAfter: Math.round((wait + 0.45) * hz) })[0].lava; if (late && on.lava > wait + 0.5) T.own++;
      // the push off from the press's first frame on: still dead = the kid's own line from where it stood
      pr = run({ ...o, offAfter: Math.max(0, Math.round((wait + (kind === 'dash' ? 0.02 : 0.05)) * hz)) })[0].lava; if (pr) T.line++; else T.bent++; } }
    if (only || on.over || on.solid || on.fro || on.maxRun > 0.5) { bad.push({ id, hz, kind, mo, after, wait: r(wait), at: r([x, z], 3), boss: r([bx, bz, yaw], 3), dir: r([dx, dz], 3), only, lava: on.lava, lateOff: late, offFromPress: pr, over: on.over, solid: on.solid, fro: on.fro, run: r(on.maxRun), end: on.end }); if (E.TRAIL) bad.at(-1).tr = run({ ...o, trail: 1 })[0].tr.slice(0, 75); }
  }
  by[[hz, kind, mo]] = T; for (const k in tot) tot[k] = k === 'maxRun' ? Math.max(tot[k], T[k]) : tot[k] + T[k]; if (T.only || T.fro || T.deep || T.over || T.solid) console.log(hz, kind, mo, JSON.stringify(T)); }
console.log('TOTAL', JSON.stringify(tot)); for (const b of bad) { const { tr, ...q } = b; console.log('BAD', JSON.stringify(q)); if (tr) for (const l of tr) console.log('     ', l); } process.exit(0);
