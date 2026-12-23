// MAP= MODE= SEED= [SUB=] [WEAPON=] [SPECIAL=] OUTB=<bin> ROOT=<repo> TAG= node --import hook.mjs mh.mjs : a bot match; every frame's positions of all actors, in a file; what of review 6's code ran
import fs from 'node:fs'; const e = process.env, N = '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const { m, frame, G } = await match(e.MAP, { mode: e.MODE || 'turf' });
const { on } = await import(e.ROOT + '/src/core/ctx.js'), { SUB_KITS } = await import(e.ROOT + '/src/game/kits/registry.js'), DK = await import(e.ROOT + '/src/game/kits/dash.js');
const HZ = +(process.env.HZ || 60); const B = G.boss; let keep = 0, push = 0; if (B?._keepLine) { const k = B._keepLine; B._keepLine = function (...a) { keep++; return k.apply(this, a); }; } if (B?._pushOne) { const k = B._pushOne; B._pushOne = function (...a) { push++; return k.apply(this, a); }; }
const kit = () => { for (const a of m.actors) { if (e.SUB) a.setSub(e.SUB); if (e.WEAPON) a.setWeapon(e.WEAPON); if (e.SPECIAL) a.setSpecial(e.SPECIAL); } };
const ev = [], n = m.actors.length, rows = []; let i = 0, nan = 0, frames = 0, bubF = 0, asideF = 0, lastH = 0; const D = {};
on('splatted', (q) => { D[q.cause] = (D[q.cause] || 0) + 1; ev.push([i, 'DOWN', q.victim?.name, q.cause]); });
const A = SUB_KITS.dash?.AIR_LAND; let pa = A ? JSON.stringify(A) : ''; let asks = 0; const why = {};
for (; i < HZ * 130 && m.state !== 'ended' && m.state !== 'over'; i++) {
  frame(1 / HZ); if (m.state === 'playing' && !frames) kit(); if (m.state === 'playing') frames++;
  const row = new Float32Array(m.actors.length * 4); m.actors.forEach((a, k) => { row.set([a.pos.x, a.pos.y, a.pos.z, a.alive ? a.hp : -1], k * 4); if (!Number.isFinite(a.pos.x + a.pos.y + a.pos.z + a.vel.x + a.vel.y + a.vel.z)) nan++; if (a._bub?.aside > 0) { asideF++; ev.push([i, 'ASIDE', a.name]); } });
  let h = 0; for (const a of m.actors) h += a._bub?.held || 0; if (h > lastH) { bubF++; ev.push([i, 'BUB', m.actors.filter((a) => (a._h0 || 0) !== (a._bub?.held || 0)).map((a) => a.name).join('+')]); } for (const a of m.actors) a._h0 = a._bub?.held || 0; lastH = h;
  if (A) { const s = JSON.stringify(A); if (s !== pa) { pa = s; asks++; why[A.why || 'ok'] = (why[A.why || 'ok'] || 0) + 1; ev.push([i, 'AIR', A.why || 'ok', A.off, A.met]); } }
  if (m.actors.length === n) rows.push(row); }
fs.writeFileSync(e.OUTB, Buffer.concat(rows.map((r) => Buffer.from(r.buffer)))); fs.writeFileSync(e.OUTB + '.json', JSON.stringify({ n, names: m.actors.map((a) => a.name), ev }));
const ds = DK.DASH_STATS; console.log([e.TAG, e.MAP, e.MODE, 'seed' + e.SEED, e.SUB || '-', e.WEAPON || '-', e.SPECIAL || '-'].join(' '), '|', rows.length, 'frames', m.state, 'nan', nan, '| keepLine', keep, 'pushOne', push, '| flights', asks, JSON.stringify(why), '| dash bot', ds.bot, 'ground', ds.ground, 'air', ds.air, 'sea', ds.seaAfter, '| bubble-held', bubF, 'aside', asideF, '| downs', JSON.stringify(D), B ? 'bossHP ' + Math.round(B.hp) : ''); process.exit(0);
