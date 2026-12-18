// DECISIONS #33: playable but unfinished stages and Bazookarp stay visible and carry the PUBLIC BETA badge;
// a stage that passed its acceptance review carries none.
// MAP=bluestone PAGE=tools/botlab/tests/beta-content.js tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const g = window.__inkwave, M = g.menus, out = [];
  const R = (name, ok, info) => out.push({ name, ok: !!ok, info });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (fn, ms = 8000) => { const t = performance.now(); while (performance.now() - t < ms) { if (fn()) return true; await wait(50); } return !!fn(); };
  const C = await import('./src/config.js');
  const { MAPS, WIP_MODES, SHOW_WIP, mapListed, listedMaps } = C;
  const beta = MAPS.filter((m) => m.beta);
  const betaIds = beta.map((m) => m.id);
  const oldSetup = M._setup, lastStage = g.settings.lastStage;
  const netCtx = await import('./src/core/ctx.js');
  const { MockNet } = await import('./src/net/mock.js');
  const net0 = netCtx.G.net;
  try {
    // the finished batch-5 stages carry no badge (Gulper Aquarium, and Bluestone Junction since its acceptance review 3 PASS,
    // 2026-12-18); whatever is still `beta: true` in config (Highmark Foundry until its own pass) keeps it
    const FINISHED = ['aquarium', 'bluestone'], B5 = ['bluestone', 'aquarium', 'caldera'];
    R('config: Gulper Aquarium and Bluestone Junction are finished (listed, no badge); every batch-5 stage is listed; Bazookarp is no longer WIP',
      FINISHED.every((id) => !betaIds.includes(id)) && B5.every((id) => mapListed(id) && listedMaps().some((m) => m.id === id)) && !WIP_MODES.includes('bazookarp'),
      { beta: betaIds, wipModes: WIP_MODES });
    const saltpan = MAPS.find((m) => m.id === 'saltpan'); saltpan.wip = true;
    const wipWorks = mapListed('saltpan') === SHOW_WIP; delete saltpan.wip;
    R('wip still hides an unplayable stage unless ?wipstages is enabled', wipWorks, { SHOW_WIP, listed: mapListed('saltpan') });

    await g.quitToMenu('main'); await until(() => M.current === 'main');
    M.show('mode'); await until(() => M.current === 'mode' && document.querySelector('.iw-mode--bazookarp'));
    const modeCard = document.querySelector('.iw-mode--bazookarp');
    R('Bazookarp mode card is listed with PUBLIC BETA badge', !!modeCard?.querySelector('.iw-mode__beta') && modeCard.querySelector('.iw-mode__beta').textContent.trim() === 'PUBLIC BETA', { found: !!modeCard });

    M.show(null); M._setup = { mode: 'turf', times: {} }; M.show('setup');
    await until(() => document.querySelectorAll('.iw-ticket').length > 0);
    const tiles = [...document.querySelectorAll('.iw-ticket')];
    const tileBadges = Object.fromEntries(tiles.map((e) => [e._mid, e.querySelector('.iw-ticket__beta')?.textContent.trim() || '']));
    R('offline stage picker shows each beta stage with its badge, and no badge on a finished stage', betaIds.every((id) => tileBadges[id] === 'PUBLIC BETA') && FINISHED.every((id) => tileBadges[id] === ''), tileBadges);

    M.show('main'); await until(() => M.current === 'main');
    const mock = new MockNet(); mock._auto = false; mock._lat = 0; mock._fill = 0; netCtx.G.net = mock;
    await mock.create('Tester');
    const lobbyBadge = async (id) => {
      const name = MAPS.find((m) => m.id === id).name;
      mock.setSettings({ mode: 'turf', map: id }); if (M.current !== 'lobby') M.show('lobby');
      await until(() => M.current === 'lobby' && document.querySelector('.iw-lstage:not(.iw-swap__stage) .iw-lstage__name')?.textContent.includes(name.split(' ')[0]));
      await wait(150);
      const b = document.querySelector('.iw-lstage:not(.iw-swap__stage)')?.querySelector('.iw-lstage__beta');
      return !!b && !b.hidden && b.textContent.trim() === 'PUBLIC BETA';
    };
    const lobbyFin = await lobbyBadge('bluestone');
    R('online lobby: a finished stage (Bluestone Junction) shows no beta badge', lobbyFin === false);
    const lobbyBeta = betaIds.length ? await lobbyBadge(betaIds[0]) : null;
    R('online lobby stage name shows the beta badge on a beta stage', betaIds.length ? lobbyBeta === true : true, betaIds.length ? betaIds[0] : 'no beta stage left');
    mock.setSettings({ mode: 'bazookarp' }); await wait(250);
    R('online lobby mode shows the Bazookarp beta badge', document.querySelector('.iw-lobby.is-betamode .iw-lob__beta')?.textContent.trim() === 'PUBLIC BETA');

    const resultsBadge = async (id) => {
      M.show(null);
      M.showResults({ win: true, percents: [52, 38], colors: ['#ff8a14', '#2f5bff'], mapName: MAPS.find((m) => m.id === id).name, mode: 'turf', players: [], xp: { gained: 0 } });
      M.show('results'); await wait(350);
      return [...document.querySelectorAll('.iw-results .iw-beta')].some((e) => !e.hidden && e.textContent.trim() === 'PUBLIC BETA');
    };
    const resFin = await resultsBadge('bluestone');
    R('results: a finished stage (Bluestone Junction) in Turf War shows no PUBLIC BETA', resFin === false);
    const resBeta = betaIds.length ? await resultsBadge(betaIds[0]) : null;
    R('results identify a beta stage with PUBLIC BETA', betaIds.length ? resBeta === true : true, betaIds.length ? betaIds[0] : 'no beta stage left');
  } catch (e) { R('no exception', false, String(e?.stack || e)); }
  finally {
    try { netCtx.G.net?.leave?.(); } catch {}
    netCtx.G.net = net0; M._setup = oldSetup; g.api.setSettings({ lastStage });
    M.show('main');
  }
  return out;
})()
