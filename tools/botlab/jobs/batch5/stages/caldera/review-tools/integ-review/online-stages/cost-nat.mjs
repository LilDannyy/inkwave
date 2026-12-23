// natural play, ms a frame of review 6's code together: the boss's push + the kits' dash botAct + the bubble hold. MAP MODE SEED SUB WEAPON SPECIAL, ROOT = tt-head / tt-before (bubbleHold.js wrapped by a timer)
const e = process.env, N = '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const { m, frame, G } = await match(e.MAP || 'caldera', { mode: e.MODE || 'boss' }); const { SUB_KITS } = await import(e.ROOT + '/src/game/kits/registry.js');
const T = { push: 0, dash: 0 }, B = G.boss; if (B) { const p = B._pushActors; B._pushActors = function (dt) { const t = performance.now(); p.call(this, dt); T.push += performance.now() - t; }; }
{ const k = SUB_KITS.dash, f = k.botAct; k.botAct = (...a) => { const t = performance.now(), r = f(...a); T.dash += performance.now() - t; return r; }; }
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) { if (e.SUB) a.setSub(e.SUB); if (e.WEAPON) a.setWeapon(e.WEAPON); if (e.SPECIAL) a.setSpecial(e.SPECIAL); }
const X = { sum: [], push: [], dash: [], bub: [], all: [] }, bub = globalThis.__bub;
for (let i = 0; i < 60 * 180 && m.state === 'playing'; i++) { T.push = T.dash = bub.ms = 0; const t = performance.now(); frame(1 / 60); const d = performance.now() - t; if (i < 600) continue; X.all.push(d); X.push.push(T.push); X.dash.push(T.dash); X.bub.push(bub.ms); X.sum.push(T.push + T.dash + bub.ms); }
const f = (v) => { const n = v.length, o1 = v.filter((x) => x > 1).length, o2 = v.filter((x) => x > 2).length; v.sort((a, b) => a - b); return `med ${v[n >> 1].toFixed(4)} p99 ${v[Math.floor(n * 0.99)].toFixed(3)} max ${v[n - 1].toFixed(2)} >1ms ${o1} >2ms ${o2}`; };
console.log('NAT', e.TAG, e.MAP || 'caldera', e.MODE || 'boss', 'seed' + e.SEED, e.SUB || '-', e.WEAPON || '-', e.SPECIAL || '-', X.sum.length, 'frames\n   sum', f(X.sum), '\n   push', f(X.push), '\n   dash', f(X.dash), '\n   bubble', f(X.bub), '\n   whole frame', f(X.all)); process.exit(0);
