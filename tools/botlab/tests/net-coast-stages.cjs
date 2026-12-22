// CLIENTS=2 Q0=autopilot Q1=autopilot NET=tools/botlab/tests/net-coast-stages.cjs tools/botlab/run.sh tools/botlab/netpage.cjs
// One continuous practice room. Compare the host and guest after each real world rebuild.
module.exports = async ({ clients, R, wait }) => {
  const [host, guest] = clients;
  const code = await host.js("__G.net.create('Host')");
  await host.js("__G.net.setSettings({mode:'practice',map:'breakwater',time:'day',botCount:2}); 1");
  await guest.js(`__G.net.join(${JSON.stringify(code)},'Guest').then(()=>1)`);
  await guest.until("__G.net.lobby.players.length===2 && __G.net.lobby.map==='breakwater'", 15000);
  await host.js('__G.net.start()');
  for (const [gen, id, time] of [
    [0, 'breakwater', 'day'],
    [1, 'coral', 'sunset'],
    [2, 'switchback', 'day'],
  ]) {
    if (gen) R(id + ' swap accepted', await host.js(`__inkwave.api.practiceSwapStage('${id}','${time}')`));
    for (const c of clients)
      await c.until(
        `__G.net.state==='match' && __G.netm?.gen===${gen} && __G.match?.practice &&
      __G.match.state==='playing' && __inkwave.mapDef.id==='${id}'`,
        90000,
        250
      );
    await wait(1800);
    const snapshots = await Promise.all(
      clients.map((c) =>
        c.js(`JSON.stringify({
      map:__G.level.layout.id, look:__inkwave.theme, blocks:__G.level.blocks.length, cells:__G.paint.grid.length,
      actors:__G.match.actors.map(a=>[a.nid,a.team,a.isBot])
    })`)
      )
    );
    const state = JSON.parse(snapshots[0]);
    R(
      id + ' same geometry, lighting and roster',
      snapshots[0] === snapshots[1] &&
        state.map === id &&
        state.look === time &&
        state.actors.length === 4 &&
        state.actors.filter((a) => a[2]).length === 2,
      state
    );
    if (id === 'breakwater') {
      const samples = await Promise.all(
        clients.map((c) =>
          c.js(`(()=>{const m=__G.match;
        return {t:m.stage.t, decks:m.rigLifts.decks.map(d=>[d.block.tag,d.block.aabbMax.y,d.block.center.z]),
          load:m.rigLifts.crane.block.center.toArray()};
      })()`)
        )
      );
      const [a, b] = samples;
      R(
        'practice clock, both opposed lift pairs and shuttle on both screens',
        Math.abs(a.t - b.t) < 0.65 &&
          samples.every(({ decks }) => decks.length === 5 && decks[4][0] === 'shuttle' &&
            Math.abs(decks[0][1] + decks[1][1] - 9.6) < 0.001 &&
            Math.abs(decks[2][1] + decks[3][1] - 3.2) < 0.001) &&
          a.decks.every((d, i) => Math.abs(d[1] - b.decks[i][1]) < 2.1 && Math.abs(d[2] - b.decks[i][2]) < 3.6),
        samples
      );
      const skew = Math.abs(a.t - b.t);
      R('hoist matches within the distance travelled during clock skew',
        skew < 0.65 && Math.abs(a.load[0] - b.load[0]) <= 5.15 * skew + 0.01 &&
          Math.abs(a.load[1] - b.load[1]) <= 4.29 * skew + 0.01, samples);
    }
    if (id === 'switchback') {
      // A guest can reach 'stand' first. Compare settled colliders, then
      // separately check the host-issued start times on both stage clocks.
      await host.js('for (const p of __G.match.pods.pods) __G.match.pods.grow(p,0,__G.match.pods.t); 1');
      await Promise.all(clients.map((c) => c.until("__G.match.pods.pods.every(p=>p.state==='stand')", 10000)));
      const samples = await Promise.all(clients.map((c) => c.js(`__G.match.pods.pods.map(p=>({
        start:p.t0,owner:p.owner,x:p.def.x,z:p.def.z,h:__G.level.groundHeight(p.def.x,p.def.z,3)
      }))`)));
      R(
        'host-grown sponges support both players',
        samples.every((list) => list.length === 4 && list.every((p) => Math.abs(p.h - 2.35) < 0.05)),
        samples.map((list) => list.map((p) => p.h))
      );
      R(
        'same four sponge starts and owners',
        samples[0].every((p, i) => {
          const q = samples[1][i];
          return q && q.x === p.x && q.z === p.z && p.owner === 0 && q.owner === p.owner && Math.abs(q.start - p.start) < 0.001;
        }),
        samples.map((list) => list.map((p) => p.start))
      );
    }
  }
};
