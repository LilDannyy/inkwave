// stuck.mjs <map>: SEED=n; match.cjs's "stuck" (within 1 m for 3 s, every 0.25 s, no hold on purpose) over a whole Boss Battle: every episode over 5 s, with
// how far the boss was and in how many frames its push touched the body
import { match } from '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/match.mjs';
const { m, frame, G } = await match(process.argv[2]), B = G.boss, r = (v) => +v.toFixed(1); for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) if (a.team === 0 || a.bot) a.setWeapon('mitts'); const hist = new Map(), open = new Map(), eps = [], touch = new Map(); let t = 0;
const pa = B._pushActors; B._pushActors = function (dt) { const P = m.actors.map((a) => [a.pos.x, a.pos.z]); pa.call(this, dt); m.actors.forEach((a, i) => { if (Math.hypot(a.pos.x - P[i][0], a.pos.z - P[i][1]) > 1e-4) touch.set(a, (touch.get(a) || 0) + 1); }); };
while (t < 180 && m.state === 'playing') {
  for (let k = 0; k < 15; k++) frame(1 / 60); t += 0.25;
  for (const a of m.actors) { if (!a.bot) continue; const h = hist.get(a) || []; hist.set(a, h); h.push([t, a.pos.x, a.pos.z]); while (t - h[0][0] > 3) h.shift();
    const wants = a.alive && !a.superJumpState && !a.weaponRunner?.charging && !a.bot.holdingOnPurpose() && !a.specialActive?.pin;
    if (wants && h.length >= 11 && Math.max(...h.map((p) => Math.hypot(p[1] - a.pos.x, p[2] - a.pos.z))) < 1) { let e = open.get(a); if (!e) { open.set(a, (e = { t, name: a.name, w: a.weaponId, mode: a.bot.mode, at: [r(a.pos.x), r(a.pos.y), r(a.pos.z)], dur: 0, bd: [99, 0], t0: touch.get(a) || 0 })); eps.push(e); } e.dur += 0.25; const d = Math.hypot(a.pos.x - B.pos.x, a.pos.z - B.pos.z); e.bd = [r(Math.min(e.bd[0], d)), r(Math.max(e.bd[1], d))]; e.push = (touch.get(a) || 0) - e.t0; } else open.delete(a); }
}
const L = eps.filter((e) => e.dur > 5); console.log('STUCK', process.argv[2], 'seed', process.env.SEED, 'over 5 s:', L.length, 'over 2 s:', eps.filter((e) => e.dur >= 2).length); for (const e of L) console.log('   ' + JSON.stringify(e)); process.exit(0);
