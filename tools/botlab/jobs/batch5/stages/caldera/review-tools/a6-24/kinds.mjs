// kinds.mjs: SEED= N= (trials a kind and motion) KIND= MO= ONLY=id TRAIL=1   → a line per kind x motion; DEATH lines: dead with the push, dry without it
import { run, r, mb, dry, inBoss, nav, B, L, m, lips } from './lab.mjs';
const E = process.env, rnd = mb(+(E.SEED || 1)), N = +(E.N || 100), BL = lips(+(E.DMAX || 1.05)), ONLY = E.ONLY ? E.ONLY.split(',') : null, T0 = Date.now();
const LAG = { roll: 0.05, dual: 0.05, dash: 0.02, air: 0.02, hopdash: 0 };   // (the press's frame after `wait`)
const press = (it, d) => it.move.set(d[0], 0, d[1]);
const K = {
  roll: (d, w, q) => ({ weapon: 'twins', drive: (it, t) => { t -= w; if (t < 0) return; if (t < 0.12) press(it, d); it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } }),
  dual: (d, w, q) => ({ weapon: 'dualies', drive: (it, t) => { t -= w; if (t < 0) return; if (t < 0.12) press(it, d); it.fire = t < 0.3; it.jump = t > 0.05 && t < 0.1; } }),
  dash: (d, w, q) => ({ sub: 'dash', drive: (it, t) => { t -= w; if (t < 0) return; if (t < 0.12) press(it, d); it.sub = t > 0.02 && t < 0.1; } }),
  air: (d, w, q) => ({ sub: 'dash', up: 0.6 + q, drive: (it, t) => { t -= w; if (t < 0) return; if (t < 0.12) press(it, d); it.sub = t > 0.02 && t < 0.1; } }),
  hopdash: (d, w, q) => ({ sub: 'dash', drive: (it, t) => { t -= w; if (t < 0) return; it.jump = t < 0.05; if (t < 0.35) press(it, d); it.sub = t > 0.12 + 0.15 * q && t < 0.3 + 0.15 * q; } }),
  hop: (d, w, q) => ({ vel: [d[0] * 6, 0, d[1] * 6], drive: (it, t) => { if (t < w + 0.75) press(it, d); it.jump = t > w && t < w + 0.05; } }),
  walk: (d, w, q) => ({ drive: () => {} }),
  blade: (d, w, q) => ({ weapon: 'blade', prep: { T: 1.2, f: (it) => { it.fire = true; } }, check: (a) => a.weaponRunner.kit?.charge >= 1, drive: (it, t) => { it.fire = t < w; } }),
  mitts: (d, w, q) => ({ weapon: 'mitts', pitch: (q - 0.4) * 0.8, prep: { T: 0.1 + q * 0.5, f: (it, t) => { it.fire = t > 0.03; it.jump = t > 0.06; } }, check: (a) => a.weaponRunner.kit?.charging, drive: (it, t) => { it.fire = it.jump = t < w; }, T: 2.4 }),
  kraken: (d, w, q) => ({ special: 'kraken', vel: [d[0] * 5, 0, d[1] * 5], prep: { T: 0.4, f: () => {} }, check: (a) => a.specialActive?.id === 'kraken', drive: (it, t) => { if (t < w + 0.3) press(it, d); it.fire = t > w && t < w + 0.1; }, T: 1.8 }),
  stamp: (d, w, q) => ({ special: 'stamp', prep: { T: 0.4, f: () => {} }, check: (a) => a.specialActive?.id === 'stamp', drive: (it, t) => { it.fire = t > w && t < w + 0.1; }, T: 1.6 }),
  slam: (d, w, q) => ({ drive: (it, t, a, z) => { if (t >= w && !z.s) { z.s = 1; a.specialId = 'slam'; a._startSpecial(); } }, T: 2.4 }),
  sj: (d, w, q) => ({ sj: 1, T: 3.2, stay: true }),
  jet: (d, w, q) => ({ T: 3.6, drive: (it, t, a, z) => { if (!z.s) { z.s = 1; a.specialId = 'jetpack'; a._startSpecial(); } if (t < 0.7) press(it, d); if (t > 0.8 + q * 0.4 && a.specialActive && !z.e) { z.e = 1; G_end(a); } } }),
};
import { G, V } from './lab.mjs'; const G_end = (a) => G.specials.end(a, 'time');
const MO = (E.MO || 'stand,walk,charge,turn').split(','), kinds = (E.KIND || Object.keys(K).join(',')).split(','), sum = [];
for (const kind of kinds) for (const mo of MO) { let n = 0, tr = 0; const s = { kind, mo, n: 0, hand: 0, went: 0, ram: 0, lava: 0, only: 0, saved: 0, both: 0, deep05: 0, air: 0, nan: 0, stop: 0 }; const wayOn = [], wayOff = [];
  while (n < N && tr++ < 60000) { const bk = BL[(rnd() * BL.length) | 0], c = bk[(rnd() * bk.length) | 0], x = c[0] + (rnd() - 0.5) * 0.29, z = c[1] + (rnd() - 0.5) * 0.29, a = rnd() * 6.283, mv = mo === 'walk' || mo === 'charge', far = mo === 'charge' && rnd() < 0.7, dist = far ? 3.5 + rnd() * 5 : 1.8 + rnd() * 3.4, yr = rnd(), sg = rnd() < 0.5 ? 1 : -1, q1 = rnd(), q2 = rnd(), q3 = rnd(), q4 = rnd();
    const g = dry(x, z); if (g === null) continue; const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mv ? a + (yr - 0.5) * 0.8 : yr * 6.283; if (!nav.poseOk(bx, bz, yaw)) continue; const ib = inBoss(x, z, [bx, bz, yaw]); if (ib > 0.35 || (!far && ib < -1.6)) continue;
    if (mo === 'charge' && nav.cast(bx, bz, yaw, 34).dist < dist - 1.5) continue;
    n++; const id = kind + '-' + mo + '-' + n; if (ONLY && !ONLY.includes(id)) continue; const dir = q1 * 6.283, d = [Math.sin(dir), Math.cos(dir)], wait = q2 < 0.4 ? 0.02 : q2 * (far ? 0.6 : 0.35), k = K[kind](d, wait, q4);
    const o = { hz: E.HZ ? +E.HZ : 60, boss: [bx, bz, yaw], at: [x, z], yaw: dir, mot: { v: mo === 'walk' ? 3.8 : 0, w: mo === 'turn' ? 1.75 * sg : 0 }, ...k }; if (k.up) o.y = g + k.up; if (mo === 'charge') o.ch = far ? 0.15 + q3 * 0.2 : 0.35 + q3 * 0.2; if (E.NORAM) o.noRam = 1;
    if (k.sj) { o.begin = (A) => { A.superJump(new V(x, g, z), { instant: true }); if (!A.superJumpState) throw new Error('no sj'); }; }
    const on = run({ ...o, push: 'on', trail: E.TRAIL }), off = on && run({ ...o, push: 'off', trail: E.TRAIL }); if (!on || !off) { s.bad = (s.bad || 0) + 1; continue; }
    s.n++; if (on.hand) s.hand++; if (on.went) s.went++; if (on.ram) s.ram++; if (on.nan) s.nan++; if (on.maxStuck > 0.5) s.deep05++; if (on.maxAir > 1.6 && off.maxAir < 1.4) s.air++;
    if (on.lava) s.lava++; if (on.lava && !off.lava) { s.only++; const own = run({ ...o, push: 'on', offAt: wait + (LAG[kind] ?? 0) }).lava, nr = run({ ...o, push: 'on', noRam: 1 }).lava, idle = run({ ...o, push: 'on', drive: (it, t, A, z) => { o.drive?.(it, t, A, z); if (t > wait + 0.2) it.move.set(0, 0, 0); } }).lava; const steer = run({ ...o, push: 'on', drive: (it, t, A, z) => { o.drive?.(it, t, A, z); if (A.weaponRunner.kit?.slid || (z.hand && !A.grounded)) z.ts ??= t; if (z.ts !== undefined && t > z.ts + 0.25) { const ex = z.x0 - A.pos.x, ez = z.z0 - A.pos.z, l = Math.hypot(ex, ez) || 1; it.move.set(ex / l, 0, ez / l); } } }).lava; if (!own) { if (steer) s.hand1steer = (s.hand1steer || 0) + 1; s.hand1 = (s.hand1 || 0) + 1; if (idle) s.hand1idle = (s.hand1idle || 0) + 1; } console.log('DEATH', id, own ? 'SHOVED-BEFORE' : 'BY-THE-HAND', JSON.stringify({ noRam: nr, idle, steer,  at: r([x, z]), boss: r([bx, bz, yaw]), dir: r(dir), wait: r(wait), ram: on.ram, hand: on.hand, t: on.lava, end: on.end, off: off.end })); } if (!on.lava && off.lava) s.saved++; if (on.lava && off.lava) s.both++;
    if (!on.lava && !off.lava && on.hand && off.far > 2) { wayOn.push(on.far); wayOff.push(off.far); if (on.far < off.far * 0.35) s.stop++; }
    if (E.TRAIL) { console.log(id, JSON.stringify({ ...on, trail: 0 })); for (const l of on.trail) console.log('  ', l); }
  }
  const med = (v) => v.length ? r(v.sort((p, q) => p - q)[v.length >> 1]) : '-'; s.dryPairs = wayOn.length; s.wayOn = med(wayOn); s.wayOff = med(wayOff); console.log("SUM", JSON.stringify({...s, picked: n, tries: tr})); }
console.log('END', process.env.ROOT.split('/').pop(), 's', ((Date.now() - T0) / 1000) | 0); process.exit(0);
