// roof.mjs (ruling 55 g): SCRIPT=./kinds.mjs KIND=mitts …: leaps the hand has had that come down on a roof (actor.js isRoofFor), and how many of those end in the lava, how long the slide off it takes. Run it from a folder whose lab.mjs is lab2.mjs (no "under -0.2 is dead"): roof.sh
import { B, me, m, G } from './lab.mjs';
const C = { leapsInHand: 0, onRoof: 0, thenLava: 0, thenFloor: 0, stillOnRoof: 0 }, by = []; let had = 0, was = false, roof = null, last = -1;
const close = (k) => { if (!roof) return; C[k]++; if (k === 'thenLava') by.push(roof); roof = null; };
const p1 = Object.getPrototypeOf(B)._pushOne; B._pushOne = function (a, ...o) { if (a === me && a.weaponRunner.kit?.leaping) had = 1; return p1.call(this, a, ...o); };
const src = B._pushActors; B._pushActors = function (d) { const k = me.weaponRunner.kit, lp = !!k?.leaping, onR = me.grounded && me.ground.hit && me.ground.block >= 0 && me.isRoofFor(G.level.blocks[me.ground.block]);
  if (!lp && was && had) { C.leapsInHand++; if (onR) { C.onRoof++; roof = [me.pos.x, me.pos.y, me.pos.z].map((v) => +v.toFixed(2)); } } if (roof && !lp && me.grounded && !onR) close('thenFloor'); if (!lp) had = 0; was = lp; src.call(this, d); };
const u0 = m.lava.under; m.lava.under = function (p, x) { const q = u0.call(this, p, x); if (q && p === me.pos) close('thenLava'); return q; }; const s0 = me.splat; me.splat = function (by, why) { if (why === 'lava') close('thenLava'); return s0.apply(this, arguments); };
const r0 = me.weaponRunner.reset; me.weaponRunner.reset = function (...o) { close('stillOnRoof'); had = 0; was = false; return r0.apply(this, o); };
process.on('exit', () => { close('stillOnRoof'); console.log('ROOF', JSON.stringify(C), JSON.stringify(by)); }); await import(process.env.SCRIPT);
