// leapcost.mjs: SCRIPT=./kinds.mjs KIND=mitts …: ms of one ask (kits/mitts.js leapDry), asks a frame and a leap, and ms of the whole push in a frame with a leaping body in hand (on a tree without the ask: only that)
import { B, me } from './lab.mjs';
const KIT = (await import(process.env.ROOT + '/src/game/kits/registry.js')).MAIN_KITS.mitts, L0 = KIT.leapDry, ask = [], push = [], perF = [], perL = []; let n = 0, leapN = 0, last = 0;
if (L0) KIT.leapDry = function (...o) { const t = performance.now(), q = L0.apply(this, o); ask.push(performance.now() - t); n++; return q; };
const P = Object.getPrototypeOf(B), p1 = P._pushOne; let hand = false; B._pushOne = function (a, ...o) { if (a === me && a.weaponRunner.kit?.leaping) hand = true; return p1.call(this, a, ...o); };
const p0 = P._pushActors; const outer = B._pushActors; P._pushActors = function (d) { hand = false; n = 0; const t = performance.now(); p0.call(this, d); const e = performance.now() - t; if (hand) { push.push(e); perF.push(n); const k = me.weaponRunner.kit; if (k.leapT < last) { perL.push(leapN); leapN = 0; } last = k.leapT; leapN += n; } };
// (lab.mjs took the prototype's _pushActors before this: its wrapper is set anew over the timed one)
if (!outer.__timed) { const src = outer; B._pushActors = function (d) { const t = performance.now(); hand = false; n = 0; src.call(this, d); const e = performance.now() - t; if (hand) { push.push(e); perF.push(n); const k = me.weaponRunner.kit; if (k.leapT < last) { perL.push(leapN); leapN = 0; } last = k.leapT; leapN += n; } }; }
P._pushActors = p0;
process.on('exit', () => { const s = (v) => { v.sort((a, b) => a - b); return v.length ? { n: v.length, mean: +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(3), p50: +v[v.length >> 1].toFixed(3), p99: +v[(v.length * 0.99) | 0].toFixed(3), max: +v.at(-1).toFixed(3) } : null; }; console.log('COST', JSON.stringify({ ask: s(ask), pushFrameWithALeapInHand: s(push), asksAFrame: s(perF), asksALeap: s(perL) })); });
await import(process.env.SCRIPT);
