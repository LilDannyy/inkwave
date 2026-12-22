// CLIENTS=2 NET=tools/botlab/tests/net-coast-migration.cjs tools/botlab/run.sh tools/botlab/netpage.cjs
// Late join the rig, then migrate the practice host while the timetable runs.
module.exports = async ({ clients, R, wait, open, close }) => {
  const [host, guest] = clients;
  const code = await host.js("__G.net.create('Rig')");
  await host.js("__G.net.setSettings({mode:'practice',map:'breakwater',time:'day',botCount:0}); 1");
  const join = (c, name) => c.js(`__G.net.join(${JSON.stringify(code)}, '${name}').then(()=>1)`);
  const live = (c) => c.until("__G.net.state==='match' && __G.match?.state==='playing' && __G.match?.rigLifts?.decks.every(d=>d.block)",90000,250);
  await join(guest, 'Deck');
  await host.until('__G.net.lobby.players.length===2',15000);
  await host.js('__G.net.start()');
  await Promise.all(clients.map(live));
  await wait(3500);
  const late = await open(2, '');
  await join(late, 'Cargo');
  await live(late);
  const sample = (c) => c.js(`(()=>{
    const m=__G.match;
    return {t:m.stage.t,host:__G.net.isHost,load:m.rigLifts.crane.block.center.toArray(), positions:m.rigLifts.decks.map(d=>[d.block.center.y,d.block.center.z])};
  })()`);
  const together = ([a,b]) => Math.abs(a.t-b.t)<0.65 && a.positions.length===5 && b.positions.length===5 &&
    Math.abs(a.load[0]-b.load[0]) <= 5.15*Math.abs(a.t-b.t)+0.01 &&
    Math.abs(a.load[1]-b.load[1]) <= 4.29*Math.abs(a.t-b.t)+0.01 &&
    a.positions.every(([y,z],i)=>Math.abs(y-b.positions[i][0])<2.1 && Math.abs(z-b.positions[i][1])<3.6);
  await wait(2000);
  const before = await Promise.all([host,late].map(sample));
  R('late join follows both lift pairs, shuttle and crane',together(before),before);
  await close(0);
  const pair=[guest,late];
  for(let i=0;i<120;i++) {
    if ((await Promise.all(pair.map(c=>c.js('!!__G.net.isHost')))).some(Boolean)) break;
    await wait(250);
  }
  await wait(2400);
  const after=await Promise.all(pair.map(sample));
  R('replacement host keeps the timetable', together(after) && after.filter(s=>s.host).length===1 &&
    after.every(s=>s.t>before[0].t),after);
  const leader=pair[after.findIndex(s=>s.host)];
  R('replacement host can switch to Switchback Alley', await leader.js("__inkwave.api.practiceSwapStage('switchback','day')"));
  await Promise.all(pair.map(c=>c.until("__inkwave.mapDef.id==='switchback' && __G.match?.state==='playing' && !!__G.match.pods",90000,250)));
  await leader.js('const pods=__G.match.pods; for(const p of pods.pods) pods.grow(p,1,pods.clock.t); 1');
  await Promise.all(pair.map(c=>c.until("__G.match.pods.pods.every(p=>p.state==='stand')",10000)));
  const results=await Promise.all(pair.map(c=>c.js('__G.match.pods.pods.map(p=>[p.owner,__G.level.groundHeight(p.def.x,p.def.z,3)])')));
  R('replacement host grows all four sponges',results.every(list=>list.length===4&&list.every(([t,h])=>t===1&&Math.abs(h-2.35)<0.05)),results);
};
