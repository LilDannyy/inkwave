// F1 in whole matches: how often a bot has its escape flag on while it stands on dry floor, and what its dash check is asked then. SEED= ROOT=
const e = process.env, { match } = await import('/Users/danielosling/Desktop/1/st-b5-caldera-final/tools/botlab/jobs/batch5/stages/caldera/review-tools/node/match.mjs');
const { m, frame, G } = await match('caldera', { mode: 'turf' }), { SUB_KITS } = await import(e.ROOT + '/src/game/kits/registry.js'), { on } = await import(e.ROOT + '/src/core/ctx.js');
for (let i = 0; i < 1200 && m.state !== 'playing'; i++) frame(1 / 60); const bots = m.actors.filter((a) => a.bot); for (const a of bots) a.setSub('dash');
const Lv = m.lava, C = { escS: 0, escDryS: 0, dash: 0, dashEsc: 0, dashEscDry: 0, lava: 0 }; on('sub:dash', (q) => { C.dash++; if (q.actor.bot?._lavaEsc) { C.dashEsc++; if (Lv._foot(q.actor).kind === 0) C.dashEscDry++; } }); on('splatted', (q) => { if (q.cause === 'lava') C.lava++; });
for (let f = 0; f < 10800 && m.state !== 'finish'; f++) { frame(1 / 60); if (Lv.st.phase === 'rise' || Lv._rising()) for (const a of bots) if (a.alive && a.bot._lavaEsc) { C.escS += 1 / 60; if (a.grounded && Lv._foot(a).kind === 0) C.escDryS += 1 / 60; } }
console.log('END', e.SEED, JSON.stringify(C)); process.exit(0);
