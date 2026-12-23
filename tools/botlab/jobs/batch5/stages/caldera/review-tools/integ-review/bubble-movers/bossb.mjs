// bossb.mjs: Boss Battle, the whole squad on the Bubble Blower: is any bubble ever an enemy's to any body? does the hold ever act? is the boss moved?
const N = '/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/';
const { match } = await import(N + 'match.mjs'); const { m, frame, G } = await match('caldera', { mode: 'boss' });
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) a.setSpecial('blower'); const C = { frames: 0, bubbles: 0, foreign: 0, held: 0, teams: [...new Set(G.actors.map((a) => a.team))], pushed: 0, boxed: 0 }, seen = new Set(); let t = 0;
const pa = G.boss._pushActors; G.boss._pushActors = function (dt) { const p = m.actors.map((a) => [a.pos.x, a.pos.z]); pa.call(this, dt); m.actors.forEach((a, i) => { if (Math.hypot(a.pos.x - p[i][0], a.pos.z - p[i][1]) > 1e-4) { C.pushed++; if (G.specials.world.some((w) => w.kind === 'bubble' && !w.dead && w.pos.distanceTo(a.pos) < w.r)) C.boxed++; } }); };
for (; t < 120 && m.state === 'playing' && !G.boss.dead; t += 1 / 60) { if (Math.round(t * 60) % 360 === 0) for (const a of m.actors) if (a.alive && !a.specialActive) a.special = a.specialCost(); frame(1 / 60); C.frames++; for (const w of G.specials.world) if (w.kind === 'bubble') { if (!seen.has(w)) { seen.add(w); C.bubbles++; } if (G.actors.some((a) => a.team !== w.team)) C.foreign++; } }
C.held = m.actors.reduce((s, a) => s + (a._bub?.held || 0), 0); console.log('END', JSON.stringify(C)); process.exit(0);
