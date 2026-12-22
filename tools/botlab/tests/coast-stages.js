// MAP=breakwater PAGE=tools/botlab/tests/coast-stages.js tools/botlab/run.sh tools/botlab/page.cjs
// PAGE_ARGS=coral to focus on one stage. Test the live builds, including the separate boss and carrier geometry.
(async () => {
  const G = window.__G,
    game = window.__inkwave,
    results = [];
  const { navCanLeave } = await import('./src/game/bots.js');
  const { roomStages } = await import('./src/net/session.js');
  const { PLAYER, listedMaps } = await import('./src/config.js');
  const ids = window.__pageArgs ? window.__pageArgs.split(',') : ['breakwater', 'coral', 'switchback'];
  const destinations = {
    breakwater: ['Breakwater Rig', 'halyard'],
    coral: ['Coral Arcade', 'crossmarket'],
    switchback: ['Switchback Alley', 'bluestone'],
  };
  for (const id of ids) {
    const check = (name, ok, info) => results.push({ name: id + ' ' + name, ok: !!ok, info });
    check(
      'offline listing',
      listedMaps().some((s) => s.id === id && !s.noBots && !s.onlineOnly)
    );
    const [name, neighbour] = destinations[id];
    for (const [source, list] of Object.entries({ picker: game.menus._pickMaps(), lobby: roomStages('turf') })) {
      const index = list.findIndex(s => s.id === id);
      check(source + ' listing for ' + name, list[index]?.name === name && list[index - 1]?.id === neighbour &&
        list.filter(s => s.id === id).length === 1);
    }
    for (const mode of ['turf', 'zones', 'tower', 'bazookarp', 'boss']) {
      if (game.mapDef.id !== id || game.match?.mode !== mode) {
        await game.api.startMatch({ mapId: id, mode, duration: 180, time: mode === 'zones' ? 'dusk' : 'day' });
      }
      const m = game.match,
        L = G.level,
        nav = G.nav;
      check(
        mode + ' loaded and available to hosts',
        m.mode === mode && L.layout.id === id && roomStages(mode).some((s) => s.id === id) && m.actors.some((a) => a.isBot)
      );
      // layoutLightmap alone also allocates an atlas. Verify the image actually
      // bound by the renderer before any sizing check touches that state.
      const ownBake = mode === 'bazookarp' || (mode === 'boss' && id !== 'breakwater') || (mode === 'tower' && id === 'switchback');
      const expectedKey = ownBake ? id + '.' + mode : id;
      const uniforms = game.levelMat.userData.uniforms;
      const image = uniforms.uLight.value?.image;
      check(
        mode + ' rendered lightmap matches the active geometry',
        game.worldKey === expectedKey && L.lightSize === 2048 && uniforms.uAO.value > 0 &&
          image?.width === L.lightSize && image.height === L.lightSize &&
          image.src.includes('/' + expectedKey + '.png?h=' + L.layoutHash),
        { key: game.worldKey, hash: L.layoutHash, width: image?.width, rows: L.lightUsed }
      );
      if (id === 'breakwater' && ['turf', 'bazookarp'].includes(mode)) {
        const walls = L.faces.filter((f) => L.blocks[f.block].tag === 'pump-run' && Math.abs(f.n.y) < 0.1);
        check(mode + ' starting path walls', walls.length > 0 && walls.every((f) => !!f.paintable === (mode === 'bazookarp')));
      }
      const midY = id === 'breakwater' ? 3.2 : 0;
      if (id === 'breakwater') {
        // Sample beside the tower to avoid measuring its moving platform.
        const heights = [-44, 4, 30].map((x) => L.groundHeight(x, 0, 7));
        check(mode + ' pump, rotary and cargo tiers', heights.every((y, i) => Math.abs(y - i * 3.2) < 0.01), heights);
        if (mode === 'tower') check('tower starts on the rotary', Math.abs(m.tower.path.at(0).y - midY) < 0.05, m.tower.path.at(0).y);
        if (mode === 'bazookarp') check('pond on the rotary', Math.abs(m.karp.R.pond.y - midY) < 0.05, m.karp.R.pond.y);
        if (mode === 'zones') check('zone bands bound to the middle deck',
          [...L.layout.zones.center, L.layout.zones.side].every(z => z.y0 < midY && z.y1 > midY));
      }
      if (mode === 'boss') {
        const boss = m.boss,
          area = boss.nav.area;
        if (id === 'breakwater') {
          const rig = m.rigLifts, crane = rig.crane;
          for (const t of [0, 6, 17, 23, 33]) {
            rig.seek(t);
            crane.update(t);
            check('boss crane stowed at ' + t + ' s',
              !crane.block && !crane.closed && !crane.signal.visible && !crane.noPlace(crane.bays[1], 0.25) &&
              crane.load.position.x === crane.bays[0].x && crane.load.position.y - crane.half.y >= crane.data.clearance - 0.001,
              crane.load.position.toArray());
          }
        }
        check('boss can move', area > 50 && Number.isFinite(boss.pos.y), { area, spawn: boss.pos.toArray() });
        continue;
      }
      // A path out of spawn alone cannot catch the stranded watch jumping
      // bots home when a one-way ledge prevents the reverse trip.
      const safe = navCanLeave(nav);
      const publicNodes = nav.nodes.filter((n) => nav.valid[n.id] && n.zone < 0);
      const exits = publicNodes.filter((n) => safe[n.id]).length;
      check(mode + ' public floor escapes recovery', exits === publicNodes.length && exits > 0, { exits, total: publicNodes.length });
      if (mode === 'turf') {
        const fits = L.layoutLightmap(8, 2048);
        check('room for 8 ppm bake', fits, { rows: L.lightUsed });
        const { nodes } = nav;
        const secs = L.spawnPads.map((pad, t) => {
          const start = nav.nearest(pad, 0.8, true);
          const goal = nav.nearest({ x: 0, y: midY + 0.2, z: 0 }, 0.8, true);
          const route = nav.path(start, goal, t);
          if (!route) return null;
          let metres = 0;
          for (let i = 1; i < route.length; i++) {
            const a = nodes[route[i - 1]],
              b = nodes[route[i]];
            metres += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
          }
          return +(metres / PLAYER.swimSpeed).toFixed(2);
        });
        check('both pads reach the central objective', secs.every((s) => s > 5 && s < 8) && Math.abs(secs[0] - secs[1]) < 0.5, { secs });
        // The centre can be reached while an upper deck or an outside spur is marooned.
        // Probe each distinct route at its own height, from both spawn pads.
        const routes = {
          breakwater: [
            [-44, 0, 0],
            [-46, 0, -22],
            [-46, 0, 22],
            [30, 6.4, 0],
            [27, 6.4, 18],
            [27, 6.4, -18],
          ],
          coral: [
            [0, 4.35, 0],
            [-29, 1.65, -15],
            [29, 1.65, 15],
            [13, 1.65, -13],
            [0, -0.75, 0],
          ],
          switchback: [
            [0, 4.15, 0],
            [-25, 0, -32],
            [25, 0, 32],
            [-24, 0, 1],
            [24, 0, -1],
            [-13, 2.35, -45],
          ],
        };
        for (const [x, y, z] of routes[id]) {
          const end = nav.nearest({ x, y, z }, 0.5);
          const n = nodes[end];
          check(
            'bots can reach ' + [x, y, z],
            n &&
              Math.hypot(n.x - x, n.z - z) < 2 &&
              Math.abs(n.y - y) < 0.35 &&
              L.spawnPads.every((pad, t) => nav.path(nav.nearest(pad, 0.8, true), end, t)),
            n && [n.x, n.y, n.z]
          );
        }
        // Constrain each search to the new route. A path around the other side
        // of the stage does not prove the stair or the bypass is usable.
        for (const sign of [-1, 1]) {
          const corridor = (label, from, to, inside, drop = false) => {
            const sx = id === 'breakwater' ? 1 : sign;
            const at = ([x, y, z]) => nav.nearest({ x: sx * x, y, z: sign * z }, 0.4, true);
            const start = at(from), end = at(to);
            const seen = new Set();
            if (start >= 0) seen.add(start);
            for (const i of seen) {
              if (i === end) break;
              for (const e of nodes[i].nb) {
                const n = nodes[e.to];
                if ((e.type === 'walk' || (drop && e.type === 'drop')) && nav.valid[e.to] && inside(n.x * sx, n.y, n.z * sign))
                  seen.add(e.to);
              }
            }
            check(label + ' ' + sign, seen.has(end) && start !== end, { start, end });
          };
          if (id === 'breakwater') {
            corridor('sorting bay drop', [-30, 6.4, -34], [-14, 3.2, -28], (x, y, z) => z <= -26 && z >= -35, true);
            corridor('pump apron to crosswalk', [-43, 0, -22], [-29, 3.2, -22], (x, y, z) => z <= -20 && z >= -24);
            corridor('pipe to rotary', [-34, 0, -1], [-21, 3.2, -1], (x, y, z) => Math.abs(z) < 3);
            corridor('cargo incline', [9, 3.2, -16], [19, 6.4, -16], (x, y, z) => z < -13 && z > -20);
          }
          if (id === 'coral')
            corridor('arcade return stair', [-30, 0, 0], [-30, 1.65, -9], (x, y, z) => x < -28 && z > -11);
          if (id === 'switchback')
            corridor('outside vending approach', [-18, 0, -36], [-25, 0, -3], (x, y, z) => (z < -34 || x < -22) && y < 0.1 && z < 0);
        }
        if (id !== 'breakwater') check('monorail can be hidden on TAB', game.props.overhead.length > 0);
        if (id !== 'breakwater') {
          const ys = [0.25, 6].map((y) => L.groundHeight(0, 0, y));
          check('clear lower and upper crossings', Math.abs(ys[0] - (id === 'coral' ? -0.75 : 0)) < 0.1 && ys[1] >= 4, { ys });
        }

        if (id !== 'switchback') {
          const mid = nav.nearest({ x: 0, y: midY, z: 0 }, 1, true);
          check(
            'one-way exits from both bases',
            L.spawnPads.every((pad, t) => !nav.path(mid, nav.nearest(pad, 0.8, true), t))
          );
        }
        if (id === 'breakwater') {
          for (const s of [-1, 1]) {
            const pad = nav.nearest(L.spawnPads[s < 0 ? 0 : 1], 0.8, true);
            const dispatch = nav.nearest({ x: -30, y: 6.4, z: 33 * s });
            const street = nav.nearest({ x: -30, y: 3.2, z: 23 * s });
            check('dispatch drop at ' + s, !!nav.path(pad, dispatch, s < 0 ? 0 : 1) && !!nav.path(dispatch, street, s < 0 ? 0 : 1)
              && !nav.path(street, dispatch, s < 0 ? 0 : 1));
          }
          const lifts = m.rigLifts,
            a = m.actors.find((a) => a.isBot),
            dt = 1 / 60;
          m.state = 'playing';
          lifts.update(dt, 0);
          const ride = (d, t, frames, squid = false) => {
            lifts.seek(t);
            a.spawnAt(d.look.position.clone().setY(d.look.position.y + d.half.y), 0);
            a.intent.move.set(0, 0, 0);
            a.intent.squid = squid;
            a.intent.jump = a.intent.fire = a.intent.sub = a.intent.special = false;
            for (let i = 1; i <= frames; i++) {
              lifts.update(dt, t + i * dt);
              a.update(dt);
            }
            return a.pos.toArray();
          };
          const elevators = lifts.decks.filter((d) => !d.grate);
          check('two opposed pairs and a shuttle', elevators.length === 4 && lifts.decks.length === 5);
          for (const floor of [0, 3.2]) {
            const pair = elevators.filter(d => d.from.y === floor);
            const opposed = [0, 0.7, 2, 3.5, 4.1, 6, 7, 34.9].every(t => {
              lifts.seek(t);
              const [u, v] = pair.map(d => d.block.center.y + d.half.y);
              return pair.length === 2 && Math.abs(u + v - (2 * floor + 3.2)) < 1e-5 &&
                (t !== 0 || Math.abs(u - v) > 3.19);
            });
            check('opposite strokes from ' + floor, opposed);
          }
          for (const d of elevators) {
            const half = d.travel + d.wait, offset = d.reversed ? half : 0;
            const label = ' lift ' + d.from.x + ',' + d.from.z;
            const low = ride(d, offset + half + d.travel, 90);
            check('low dock dwell' + label, Math.abs(low[1] - d.from.y) < 0.05 && lifts.prompt(a)?.includes('up in 1s'), low);
            const high = ride(d, offset + d.travel, 90);
            check('high dock dwell' + label, Math.abs(high[1] - d.to.y) < 0.05 && lifts.prompt(a)?.includes('down in 1s'), high);
            const bank = (side) => d.from.clone().set(d.from.x + side * (d.half.x + 1), side > 0 ? d.to.y : d.from.y, d.from.z);
            check('both banks flush with' + label, [-1, 1].every(side => {
              const p = bank(side);
              return Math.abs(L.groundHeight(p.x, p.z, 10) - p.y) < 0.05;
            }));
            const steer = (t, side) => {
              lifts.seek(t + offset);
              a.spawnAt(bank(side), 0);
              a.grounded = true;
              const brain = { a, goal: nav.nearest(bank(-side)) };
              const move = a.pos.clone().setScalar(0);
              lifts.botAct(brain, dt, a.intent, move);
              return brain.guardOff ? move.x : 0;
            };
            check('bot boards at low dock' + label, steer(5.1, -1) === 1);
            check('bot boards at high dock' + label, steer(1.6, 1) === -1);
            check('bot avoids departing or absent' + label, steer(6.8, -1) === 0 && steer(1.6, -1) === 0);
            const p = ride(d, offset, 100);
            check('rider up' + label, Math.abs(p[1] - d.to.y) < 0.05 && a.grounded, p);
            const q = ride(d, offset + half, 100);
            check('rider down' + label, Math.abs(q[1] - d.from.y) < 0.05 && a.grounded, q);
          }
          // A rider can be several metres from every static nav node.
          // Losing a target at that point must not cause a rescue jump.
          const pump = elevators.find(d => d.from.y === 0 && !d.reversed);
          ride(pump, 5.1, 3);
          const brain = a.bot;
          brain._strandChk = 0;
          brain._stranded = true;
          brain.strandAcc = 1.49;
          brain.rigDeck = pump.block.id;
          brain.rigSide = 1;
          brain.update(dt);
          check('bot waits on moving floor without a rescue jump', a.grounded && !a.superJumpState &&
            !brain._stranded && brain.strandAcc === 0);
          const crossing = { a, goal: -1, rigDeck: pump.block.id, rigSide: 1 };
          const direction = a.pos.clone().setScalar(0);
          for (let frame = 1; frame <= 235; frame++) {
            lifts.update(dt, 6.9 + frame * dt);
            lifts.botAct(crossing, dt, a.intent, direction.setScalar(0));
            a.intent.move.copy(direction);
            a.intent.fire = a.intent.sub = a.intent.special = false;
            a.update(dt);
            if (a.pos.x > -22.5) break;
          }
          check('rider without a target reaches the supply path', a.pos.x > -22.5 && Math.abs(a.pos.y - 3.2) < 0.05, a.pos.toArray());
          const shuttle = lifts.decks.find((d) => d.grate);
          const dock = ride(shuttle, shuttle.travel * 2 + shuttle.wait, 80);
          check('return dock holds and warns', Math.abs(dock[2] + 9) < 0.05 && lifts.prompt(a)?.includes('kid form'), dock);
          const p = ride(shuttle, 0, 300),
            q = ride(shuttle, 2.5, 52, true);
          check('grated shuttle carries kids', Math.abs(p[2] - 9) < 0.05 && Math.abs(p[1] - 9) < 0.05, p);
          check('squids fall to the cargo deck', Math.abs(q[1] - 6.4) < 0.05, q);
          const crane = lifts.crane;
          check('crane has a physical load and four rendered parts', crane.block.roof &&
            [crane.load, crane.cables, crane.signal, crane.trolley].every(g => g.children.length > 0));
          for (const [index, bay] of crane.bays.entries()) {
            const t = index * 17;
            const shot = () => G.physics.raycast(bay.clone().set(bay.x, bay.y + 1, -3), bay.clone().set(0, 0, 1), 6);
            const node = nav.nearest(bay, 0.8, true);
            lifts.seek(t);
            a.spawnAt(bay, 0);
            check('landing warning and bot detour at ' + bay.x, lifts.prompt(a)?.includes('Crane') &&
              crane.signal.visible && nav.blocked[node] && !shot().hit && L.noPlace(bay, 0.25));
            for (let i = 1; i <= 300; i++) lifts.update(dt, t + i * dt);
            const load = crane.block;
            check('container grounds and blocks shots at ' + bay.x, Math.abs(load.aabbMin.y - bay.y) < 0.001 &&
              load.center.x === bay.x && shot().block === load.id && !crane.signal.visible && nav.blocked[node]);
            check('kid pushed onto safe deck at ' + bay.x, Math.abs(a.pos.z) > crane.half.z + PLAYER.radius &&
              Math.abs(L.groundHeight(a.pos.x, a.pos.z, bay.y + 0.2) - bay.y) < 0.01, a.pos.toArray());
            // Sweep both edges in particular. A straight shove at the lip of
            // the rotary used to wedge the player against the liferings.
            let fits = 0;
            for (let ix = -14; ix <= 14; ix++) for (let iz = -9; iz <= 9; iz++) {
              a.pos.set(bay.x + ix * 0.2, bay.y, bay.z + iz * 0.2);
              crane.update(t + 6);
              if (G.physics.bodyFits(a.pos, PLAYER.radius, PLAYER.stepUp, PLAYER.height, false) &&
                  Math.abs(L.groundHeight(a.pos.x, a.pos.z, bay.y + 0.1) - bay.y) < 0.01) fits++;
            }
            check('landing footprint clears at ' + bay.x, fits === 551, fits);
            lifts.seek(t + 9.9);
            check('five second cargo stop at ' + bay.x, shot().block === load.id && load.dp.length() === 0);
            lifts.seek(t + 15.25);
            check('crossing clear at ' + bay.x, !shot().hit && !nav.blocked[node] && load.aabbMin.y > 12 &&
              Math.abs(load.center.x - 15) < 0.01 && load.center.equals(crane.load.position) &&
              Math.abs(crane.cables.position.y + crane.cables.scale.y - crane.trolley.position.y) < 0.001);
          }
        }
        if (id === 'coral') {
          // Replay a knocked-down bot still trying to walk down the grand
          // stair above the lawn. A valid path along the lawn must survive.
          const actor = m.actors.find((a) => a.bot);
          const brain = actor.bot;
          actor.pos.set(-2.1, -0.75, 9.6);
          actor.grounded = true;
          for (const [y, z, stale] of [[3.76, 15.5, true], [-0.75, 6.5, false]]) {
            const dest = nav.nearest({ x: -3.5, y, z }, 0.5);
            const prev = nodes[dest].nb.find((e) => e.type === 'walk' && nav.edgeType(e.to, dest) === 'walk').to;
            brain.path = [prev, dest];
            brain.pi = 1;
            brain._steer(1 / 60);
            check(stale ? 'replan after falling below bridge' : 'keep a valid lawn route', (brain.path === null) === stale);
          }
          for (const s of [-1, 1]) {
            const walk = (a, b, y, limit) => {
              const start = nav.nearest({ x: s * a[0], y: a[1], z: s * a[2] });
              const end = nav.nearest({ x: s * b[0], y: b[1], z: s * b[2] });
              if (start < 0 || end < 0) return false;
              const seen = new Set([start]);
              for (const i of seen) {
                if (i === end) return true;
                for (const e of nodes[i].nb) {
                  const n = nodes[e.to];
                  if (e.type === 'walk' && n.y <= y && limit(n)) seen.add(e.to);
                }
              }
              return false;
            };
            check('side stairs onto bridge ' + s, walk([17, 1.65, -6], [2, 4.35, -6], 4.4, n => Math.abs(n.z + s * 6) < 3));
            check('garden entrance below side stairs ' + s, walk([6, 0, -12], [6, -0.75, -6], 0.1, n => Math.abs(n.x - 6 * s) < 3));
          }
          check(
            'inkable turf in the underpass',
            L.faces.some((f) => L.blocks[f.block].tag === 'sunken-lawn' && f.n.y > 0.99 && f.paintable)
          );
        }
        if (id === 'switchback') {
          for (const s of [-1, 1]) {
            for (const [x, z] of [
              [-4, -24],
              [-13, -16.5],
              [-11.5, -9],
            ]) {
              const n = nodes[nav.nearest({ x: x * s, y: 2, z: z * s }, 1)];
              check(
                'ramp at ' + [x * s, z * s],
                n && Math.abs(n.y - 2) < 0.4 && Math.hypot(n.x - x * s, n.z - z * s) < 1.1,
                n && [n.x, n.y, n.z]
              );
            }
          }
        }
      }
      if (id === 'switchback' && ['turf', 'tower', 'zones', 'bazookarp'].includes(mode)) {
        const P = m.pods;
        m.state = 'playing';
        check(mode + ' all sponges enabled', P.pods.length === 4 && P.pods.every(p => !p.off));
        for (const p of P.pods) P.grow(p, 0, P.t - 1);
        P.update(1 / 60);
        const heights = P.pods.map((p) => L.groundHeight(p.def.x, p.def.z, 3));
        check(mode + ' four sponges expand to roof height', heights.length === 4 && heights.every((h) => Math.abs(h - 2.35) < 0.05), heights);
      }
      if (mode === 'zones') {
        const sizes = m.zones.zones.map((z) => z.cells.length);
        check('paintable objectives', !m.zones.placeholder && sizes.length === (id === 'switchback' ? 4 : 3) && sizes.every((n) => n > 100), {
          sizes,
        });
      }
      if (mode === 'tower') {
        const points = L.layout.tower.path.map((p) => [p[0], p[p.length - 1]]);
        check('orthogonal tower track', points.slice(1).every(([x, z], i) => (x === points[i][0]) !== (z === points[i][1])));
        const t = m.tower,
          len = t.path.len;
        if (id === 'breakwater') {
          const a = t.path.at(len[0]),
            b = t.path.at(-len[1]);
          check('lateral tower goals', a.x === b.x && a.x < 0 && Math.abs(a.z + b.z) < 0.01, [a.toArray(), b.toArray()]);
        }
        check('two checkpoints each way', !t.placeholder && t.cps.length === 4 && len[0] > 60 && Math.abs(len[0] - len[1]) < 0.2, { len });
      }
      if (mode === 'bazookarp') {
        const k = m.karp;
        if (id === 'breakwater')
          check(
            'lateral gates and weirs',
            k.gates[0].pos.x === k.gates[1].pos.x && k.weirs[0][0].pos.x === k.weirs[1][0].pos.x && k.gates[0].pos.z === -k.gates[1].pos.z
          );
        check(
          'weir score band',
          k.weirs.every((ws) => ws.every((w) => w.count >= 45 && w.count <= 60)),
          k.weirs.map((ws) => ws.map((w) => w.count))
        );
        check(
          'symmetric carrier distance',
          !k.placeholder && k.L.every((l) => l >= 55.2 && l <= 86.4) && Math.abs(k.L[0] - k.L[1]) < 1 && k.weirs.every((ws) => ws.length),
          { length: k.L }
        );
      }
    }
  }
  return results;
})();
