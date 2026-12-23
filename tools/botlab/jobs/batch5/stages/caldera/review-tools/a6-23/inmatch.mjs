// seeded Boss matches with the whole squad on the Dash Pellet: how often the flight check asked the boss's _keepLine, how often that changed the line and the check's answer; and, of every ground dash the
// boss had in hand, how far from the check's landing it was at the landing's time. SEEDS=a,b,.. N= [WEAPON=] ROOT= node --import ../node/hook.mjs inmatch.mjs  (one process a seed: SEED=)
const { match } = await import('../node/match.mjs'); const env = process.env, { m, frame, G } = await match('caldera'), B = G.boss, { on } = await import(env.ROOT + '/src/core/ctx.js'), { SUB_KITS } = await import(env.ROOT + '/src/game/kits/registry.js'), K = SUB_KITS.dash;
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60);
for (const a of m.actors) if (a.bot && a.team === 0) { if (env.WEAPON) a.setWeapon(env.WEAPON); a.setSub('dash'); }
const C = { flights: 0, asked: 0, changed: 0, dashes: 0, inHand: 0, kept: 0, met: 0 }, E = { kept: [], other: [] }, live = new Map(), kl = B._keepLine, po = B._pushOne; let f = 0, lava = 0;
B._keepLine = function (a, S, D, ...x) { const px = D.x, pz = D.z; kl.call(this, a, S, D, ...x); const ch = D.x !== px || D.z !== pz; if (!a.weaponRunner.reset) { C.asked++; if (ch) C.changed++; } else if (ch && live.has(a)) live.get(a).kept = 1; };
B._pushOne = function (a, ...x) { const L = live.get(a); if (L && a.weaponRunner.dashT > 0) L.hand = 1; po.call(this, a, ...x); if (L && a._bossEase.k !== 1) L.way = 1; };
const ba = K.botAct; K.botAct = function (b, ...x) { K.AIR_LAND.t = -1; const v = ba.call(this, b, ...x); if (K.AIR_LAND.t !== -1) { C.flights++; b.__at = { ...K.AIR_LAND, f }; } return v; };
on('sub:dash', (e) => { const b = e.actor.bot; C.dashes++; if (b?.__at && f - b.__at.f < 4) live.set(e.actor, { at: b.__at, f0: f }); }); on('splatted', (e) => { if (e.cause === 'lava' && e.victim.team === 0) lava++; });
for (; f < 180 * 60 && m.state !== 'finish' && !B.dead; f++) { frame(1 / 60); for (const [a, L] of live) { if (!a.alive) { live.delete(a); continue; } if (f - L.f0 < Math.round(L.at.t * 60) - 1) continue; live.delete(a); if (!L.hand) continue; C.inHand++; const e = Math.hypot(a.pos.x - L.at.x, a.pos.z - L.at.z); if (L.kept) C.kept++; (L.kept ? E.kept : E.other).push(+e.toFixed(2) + (L.way ? 'w' : '')); } }
console.log('INM', JSON.stringify({ seed: +env.SEED, lava, ...C, E })); process.exit(0);
