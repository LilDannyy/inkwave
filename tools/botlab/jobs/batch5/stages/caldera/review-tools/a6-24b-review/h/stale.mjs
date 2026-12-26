// what the hand remembers: for each _lateCut: frames since E.uncut was set, the same leap?, did it cut; EQ of the eq tree; flights by step
import { B, me, G } from './lab.mjs';
let f = 0, leapNo = 0, last = 9; const set = new Map(), C = { late: 0, gap: {}, otherLeap: 0, velChanged: 0, lostUncut: 0, wetLost: 0 }, ex = [];
const l0 = B._lateCut; B._lateCut = function (a, S, k, dt) { const q = set.get(a), v0 = [a.vel.x, a.vel.z]; C.late++; const g = f - q.f; C.gap[g] = (C.gap[g] || 0) + 1; if (q.n !== leapNo) C.otherLeap++; l0.call(this, a, S, k, dt); if (a.vel.x !== v0[0] || a.vel.z !== v0[1]) C.velChanged++; if (g > 1 && ex.length < 6) ex.push([g, q.y, a.pos.y, v0, [a.vel.x, a.vel.z]]); };
const p1 = B._pushOne; B._pushOne = function (a, S, ...o) { const had = a.weaponRunner.kit?.leaping && set.get(a)?.f === f - 1; const r = p1.call(this, a, S, ...o); if (a === me && a._bossEase.uncut) set.set(a, { f, n: leapNo, y: a.pos.y }); else if (a === me && had && S && !a.grounded && !S.pushOk(a, a.pos.x, a.pos.z)) C.lostUncut++; return r; };
const src = B._pushActors; B._pushActors = function (d) { f++; const k = me.weaponRunner.kit; if (k?.leaping && k.leapT < last) leapNo++; last = k?.leaping ? k.leapT : 9; src.call(this, d); };
process.on('exit', () => { console.log('STALE', JSON.stringify(C), JSON.stringify(ex)); if (globalThis.__EQ) console.log('EQ', JSON.stringify(globalThis.__EQ)); });
await import(process.env.SCRIPT);
