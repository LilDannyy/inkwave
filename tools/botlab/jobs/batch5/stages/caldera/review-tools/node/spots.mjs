// the ground dashes that died with no push (cause B), asked again at their own spot and clock, the boss out of the way
import { match } from './match.mjs'; const { m, frame, G } = await match('caldera', { mode: 'boss' }), root = process.env.ROOT;
const { SUB_KITS } = await import(root + '/src/game/kits/registry.js'), K = SUB_KITS.dash, a = m.actors.find((x) => x.bot && !x.isLocal); for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const x of m.actors) if (x.bot) x.bot.update = () => {};
for (const [n, t, x, z, dx, dz] of [['119 Squiddo', 150.54, -10.53, 4.82, -0.89, 0.45], ['81091 Kelp', 115.1, -9.53, 7.65, -0.98, -0.2], ['71403 Tako (no boss there)', 109.78, -4.46, -18.03, 0.08, 1]]) {
  m.time = m.duration - t; a.pos.set(x, 1.2, z); a.vel.set(0, 0, 0); a.grounded = true; a.invuln = 9; frame(1 / 60); const ok = K.landing(a.bot, a, Math.atan2(dx, dz), 4.5), A = K.AIR_LAND; console.log(n, 'taken', ok, A.why, 'off', A.off, 'met', A.met, 'said', [A.x, A.y, A.z].map((v) => v.toFixed(2)).join(' '), A.t.toFixed(2)); }
process.exit(0);
