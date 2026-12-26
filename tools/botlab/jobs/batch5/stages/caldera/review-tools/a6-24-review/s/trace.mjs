// trace.mjs: SCRIPT=away.mjs|kinds.mjs ONLY=<id>: every step of _pushOne on a leaping body: the velocity it comes with, each question of _keeps with its answer, what it leaves, kit.slid / leapV
import { B, me, r } from './lab.mjs';
const P = Object.getPrototypeOf(B), v2 = () => r([me.vel.x, me.vel.z]); let n = 0;
B._keeps = function (a, S, x, z, rx, rz) { const q = P._keeps.call(this, a, S, x, z, rx, rz); if (a === me && a.weaponRunner.kit?.leaping) console.log('      _keeps asked at', r([x, z]), 'v', v2(), 'rest', r([rx, rz]), '->', q); return q; };
const KIT = (await import(process.env.ROOT + '/src/game/kits/registry.js')).MAIN_KITS.mitts, L0 = KIT.leapDry;
if (L0) KIT.leapDry = function (S, a, x, z, vx, vz) { const q = L0.call(this, S, a, x, z, vx, vz); if (a === me) console.log('      whole flight asked at', r([x, z]), 'v', r([vx, vz]), '->', q); return q; };
B._pushOne = function (a, S, ux, uz, near, ...o) { const k = a.weaponRunner.kit, on = a === me && k?.leaping; if (!on) return P._pushOne.call(this, a, S, ux, uz, near, ...o);
  const v0 = v2(), x = a.pos.x, z = a.pos.z, vn = a.vel.x * ux + a.vel.z * uz; console.log('  touch', ++n, 'at', r([x, a.pos.y, z]), 'deep', r(near), 'out', r([ux, uz]), 'v', v0, 'vy', r(a.vel.y), 'into', r(vn), 'leapV', r([k.leapV.x, k.leapV.z]), 'slid', k.slid, 'leapT', r(k.leapT, 3), 'line into', r(-(k.leapV.x * ux + k.leapV.z * uz) / k.leapH), 'atBoss', k.atBoss);
  const q = P._pushOne.call(this, a, S, ux, uz, near, ...o); console.log('      left with v', v2(), 'step', r([a.pos.x - x, a.pos.z - z], 3), 'k', a._bossEase.k, 'off leapV by', r(Math.hypot(a.vel.x - k.leapV.x, a.vel.z - k.leapV.z))); return q; };
console.log("");
await import(process.env.SCRIPT);
