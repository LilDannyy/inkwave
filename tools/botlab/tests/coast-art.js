// MAP=breakwater PAGE=tools/botlab/tests/coast-art.js tools/botlab/run.sh tools/botlab/page.cjs
// Exercise the actual prop builders, with the renderer's stage-specific atlas.
(async () => {
  const { dressingFor } = await import('./src/world/dressing.js');
  const { inMode } = await import('./src/world/variants.js');
  const { PropKit } = await import('./src/world/props.js');
  const g = window.__inkwave,
    results = [];
  const features = {
    breakwater: ['rigApron', 'rigShed', 'rigWeb', 'rigLiftBay', 'rigOps', 'rigHatch', 'rigService', 'rigAnnex', 'rigBoardBack'],
    coral: ['coralWindow', 'coralClock', 'coralGarden', 'coralTrim', 'coralVinyl'],
    switchback: ['eelBay', 'eelCanopy', 'eelSupply', 'eelShopfront', 'eelSash', 'eelStation', 'eelLanterns', 'eelTransit', 'eelSignal'],
  };
  for (const [mapId, props] of Object.entries(features)) {
    const check = (name, ok, info) => results.push({ name: mapId + ' ' + name, ok: !!ok, info });
    if (g.mapDef?.id !== mapId || g.match?.mode !== 'turf') await g.api.startMatch({ mapId, mode: 'turf', time: 'day', duration: 180 });
    const atlas = g.levelMat.userData.uniforms.uMural.value.userData;
    check(
      'all three new markings bound and placed',
      atlas.stage === mapId && [8, 9, 10].every((i) => atlas.murals[i] && __G.level.faces.some((f) => f.mural === i && f.paintable))
    );
    const kit = new PropKit(null, { headless: true });
    const items = dressingFor(mapId);
    for (const mode of ['turf', 'zones', 'tower', 'bazookarp', 'boss']) {
      const active = items.filter((it) => inMode(it, mode));
      const expected = [...props, mapId + '_case', mapId + '_slope'].filter(
        (key) => mode !== 'boss' || !['coralTrim', 'eelSupply', 'eelTransit'].includes(key)
      );
      const missing = expected.filter((key) => !active.some((it) => it.type === key));
      const faults = [];
      for (const it of active.filter((it) => expected.includes(it.type))) {
        const { colliders } = kit.add(it.type, it);
        if (colliders.length || !(kit.lastTris > 0) || kit._B.stack.length !== 1) faults.push(it.type);
      }
      check(mode + ' fittings built without solid obstacles', !missing.length && !faults.length, { missing, faults });
      if (mode === 'boss' && mapId !== 'breakwater')
        check('no suspended trim over the boss arena', !active.some((it) => ['coralTrim', 'eelSupply', 'eelTransit'].includes(it.type)));
    }
  }
  return results;
})();
