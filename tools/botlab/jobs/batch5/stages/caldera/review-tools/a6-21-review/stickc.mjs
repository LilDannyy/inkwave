// own.mjs's scenes (one press within 60 degrees of the boss) for all three presses: KIND=roll,dual,dash (twins, dualies, Dash Pellet).
// STICK=1: the player is a real one, its PlayerController reading a gamepad (left stick, camera turned anywhere, RT, A, RB).
// Each death is run again with the boss's push off. SEED= N= HZ= NEAR=1 (lava within so many m) AFTER=boss|idle|inland MO=stand,walk
import { run, r, mb, dry, inC, C0, nav, cells, m, G } from '/Users/danielosling/Desktop/1/inkwave-upstream/.botlab/b5-scratch/caldera-a6-21-review/lib.mjs';
const E = process.env, rnd = mb(+(E.SEED || 1)), n = +(E.N || 400), hz = +(E.HZ || 60), after = E.AFTER || 'boss', near = +(E.NEAR || 1), stick = !!E.STICK;
const CL = cells.filter((c) => c[2] <= near), wpn = { roll: 'twins', dual: 'dualies', dash: 'shooter' };
const pad = { axes: [0, 0, 0, 0], b: {} }, C = m.controller, P = m.local; let presses = 0;
if (stick) {
  if (!C || P.bot) throw new Error('no controller');
  C.input = { pad, lastDevice: 'pad', mouse: { left: false, right: false, dx: 0, dy: 0 }, down: () => false, wasPressed: () => false, padButton: (i) => !!pad.b[i], padValue: (i) => pad.b[i] ? 1 : 0, padPressed: new Set(),
    padStick: (await import(E.ROOT + '/src/core/input.js')).Input.prototype.padStick };
  C.rig = { yaw: 0, pitch: -0.1 }; G.rig = { mapK: 0, gameCam: G.camera }; G.settings.aimAssist = 1; G.settings.sensitivity = 1;
}
const send = (it, x, z, fire, jump, sub, yaw) => {   // the wish as world direction + buttons: into the intent, or through the pad
  if (!stick) { it.move.set(x, 0, z); it.fire = fire; it.jump = jump; it.sub = sub; return; }
  const sy = Math.sin(C.rig.yaw), cy = Math.cos(C.rig.yaw); pad.axes[0] = -cy * x + sy * z; pad.axes[1] = -(sy * x + cy * z); pad.b = { 7: fire, 0: jump, 5: sub };
  const V = G.camera.position; V.set(P.pos.x - sy * 4, P.pos.y + 1.8, P.pos.z - cy * 4); G.camera.lookAt(P.pos.x + sy * 8, P.pos.y + 1, P.pos.z + cy * 8); G.camera.updateMatrixWorld(true);
  m.updateController(1 / hz);
};
let bad = 0;
for (const kind of (E.KIND || 'roll,dual,dash').split(',')) for (const mo of (E.MO || 'stand,walk').split(',')) {
  const T = { n: 0, went: 0, on: 0, off: 0, onlyBoss: 0, over: 0, solid: 0, fro: 0, longest: 0 }, J = []; let tries = 0;
  while (T.n < n && tries++ < 60000) {
    const c = CL[(rnd() * CL.length) | 0], x = c[0] + (rnd() - 0.5) * 0.45, z = c[1] + (rnd() - 0.5) * 0.45, a = rnd() * 6.283, dist = 2.3 + rnd() * 3.5, yr = rnd() * 6.283, off = (rnd() - 0.5) * 2.09, cam = rnd() * 6.283;
    if (dry(x, z) === null) continue;
    const bx = x - Math.sin(a) * dist, bz = z - Math.cos(a) * dist, yaw = mo === 'stand' ? yr : a + (yr / 6.283 - 0.5); if (!nav.poseOk(bx, bz, yaw)) continue;
    const d0 = inC(C0.map(([q, R]) => [bx + Math.sin(yaw) * q, bz + Math.cos(yaw) * q, R]), x, z); if (d0 > -0.1 || d0 < -3) continue;
    const to = Math.atan2(bx - x, bz - z) + off, dx = Math.sin(to), dz = Math.cos(to); let went = false; T.n++;
    const drive = (it, t, A) => {
      if (t === 0 && stick) C.rig.yaw = cam;
      let ux = dx, uz = dz; if (t >= 0.12) { if (after === 'idle') ux = uz = 0; else { const ex = bx - A.pos.x, ez = bz - A.pos.z, l = Math.hypot(ex, ez) || 1; ux = ex / l; uz = ez / l; } }
      const w = A.weaponRunner; if (w.dashT > 0 || w.dodgeT > 0 || w.dodge) went = true;
      const s = kind === 'dash'; send(it, ux, uz, !s && t < 0.3, !s && t > 0.05 && t < 0.1, s && t > 0.02 && t < 0.1);
    };
    const o = { hz, T: 1.2, boss: [bx, bz, yaw], mot: { v: mo === 'stand' ? 0 : mo === 'charge' ? 15 : 3.8, w: 0 }, bodies: [{ at: [x, z], sub: 'dash', weapon: wpn[kind], drive }] }, on = run(o)[0];
    if (went) T.went++; T.over += on.over; T.solid += on.solid; T.fro += on.fro; T.longest = Math.max(T.longest, r(on.maxRun)); if (!on.lava) continue; T.on++;
    const of = run({ ...o, mode: 'off' })[0]; if (of.lava) T.off++; else { T.onlyBoss++; bad++; J.push([r([x, z]), 'boss', r([bx, bz, yaw]), 'dir', r([dx, dz]), 'dead at', on.lava, on.end]); }
  }
  console.log('STICK', stick ? 'pad' : 'intent', kind, mo, 'after', after, hz + 'Hz', JSON.stringify(T)); for (const j of J.slice(0, 6)) console.log('   ', JSON.stringify(j));
}
console.log('ONLYBOSS', bad); process.exit(0);
