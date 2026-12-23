// A6.17 item 3 (from a6-14-cross.js; both crosses, the distance, a pitch per case, a fixed random and clock): a kid charging a leap at the lake (or Halyard's sea): the preview's state, and pictures (data URLs in the info)
(async () => {
  const g = window.__inkwave, out = [], THREE = await import('three'); const opt = Object.fromEntries(String(window.__pageArgs || '').split(/[;&]/).filter(Boolean).map((kv) => kv.split('=')));
  const me = g.match.local, Lv = g.match.lava, lvl = __G.level; g.debug.freeze(); me.bot = null;
  for (const a of g.match.actors) if (a !== me && a.bot) { a.bot.update = () => {}; a.intent.move.set(0, 0, 0); a.intent.fire = a.intent.squid = a.intent.jump = false; const p = lvl.spawnPads[a.team]; a.pos.set(p.x, p.y + 0.1, p.z); }
  me.setWeapon('mitts'); const r2 = (v) => +v.toFixed(3);
  const I = me.intent, stop = () => { I.move.set(0, 0, 0); I.fire = I.squid = I.jump = I.sub = false; };
  const cases = Lv ? [['low', 20, [7.5, 1.25, 7.5], [13.5, 4]], ['high', 55, [7.5, 1.25, 7.5], [13.5, 4]], ['bank-low', 20, [-19.5, 1.45, -15.5], [-13, -17.5]], ['bank-high', 55, [-19.5, 1.45, -15.5], [-13, -17.5]], ['floor-low', 20, [7.5, 1.25, 7.5], [2, 14]], ['floor-high', 55, [7.5, 1.25, 7.5], [2, 14]], ['causeway-high', 55, [0, 1.25, 0], [0.4, 5]], ['far-organ', 55, [10.64, 4.7, 13], [20, 8]], ['far-organ-b', 55, [10.64, 4.7, 13], [20, 20]], ['far-organ-c', 55, [10.64, 4.7, 13], [12, 24]]] : null;
  const nav = __G.nav; let list = cases;
  if (!Lv) { list = []; // the sea: edge nodes whose outward leap meets the sea
    for (const n of nav.nodes) { if (list.length >= 3) break; if (!nav.valid[n.id]) continue; for (let k = 0; k < 8; k++) { const x = n.x + Math.sin(k * Math.PI / 4) * 4, z = n.z + Math.cos(k * Math.PI / 4) * 4; if ([1, 4, 6, 8, 11].every((d) => lvl.groundHeight(n.x + Math.sin(k * Math.PI / 4) * d, n.z + Math.cos(k * Math.PI / 4) * d) === -Infinity || d === 1)) { if (list.every((l) => Math.hypot(l[2][0] - n.x, l[2][2] - n.z) > 15)) list.push(['sea' + list.length, 0, [n.x, n.y + 0.05, n.z], [x, z]]); break; } } }
  }
  for (const [name, t, p, to, pit = -0.35] of list) {
    if (opt.keep && !opt.keep.split(',').includes(name)) continue;
    if (opt.fix) { let sd = 7; Math.random = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; __G.time = 100; __G.fx?.clear?.(); }
    stop(); me.weaponRunner.reset(); me.superJumpState = null; if (Lv) Lv.debugT(t); if (!me.alive) me.respawn();
    const gy = lvl.groundHeight(p[0], p[2], p[1] + 1);
    me.pos.set(p[0], gy + 0.03, p[2]); me.vel.set(0, 0, 0); me.grounded = false; me.invuln = 1e6; me.ink = 100;
    const yaw = Math.atan2(to[0] - p[0], to[1] - p[2]);
    const fr = (n, render) => { for (let i = 0; i < n; i++) { me.aimYaw = yaw; me.aimPitch = pit; me.yaw = yaw; if (__G.rig && !opt.nopic) { __G.rig.yaw = yaw; __G.rig.pitch = pit; } g._skipRender = !render; try { g._frame(1 / 60); } finally { g._skipRender = false; } } };
    fr(40); I.fire = true; fr(1); I.jump = true; fr(25); fr(30, true);
    let url; if (!opt.nopic) { const src = __G.renderer.domElement, c = document.createElement('canvas'); c.width = +(opt.w || 1080); c.height = Math.round(720 * src.height / src.width); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); url = c.toDataURL(opt.png ? 'image/png' : 'image/jpeg', 0.7); }
    if (opt.keep && !opt.keep.split(',').includes(name)) continue;
    // iso=1: the same scene drawn once more from a fixed camera with the sea's clock stopped and everything that moves hidden (kids, effects), so two trees can be compared pixel by pixel; '-mark': only the preview
    if (opt.iso) {
      const R = __G.renderer, sc = __G.scene, cam = __G.camera.clone(), w = 1080, h = 450; cam.aspect = w / h; cam.fov = 60; cam.updateProjectionMatrix();
      const dx = Math.sin(yaw), dz = Math.cos(yaw); cam.position.set(p[0] - dx * 4, gy + 2.6, p[2] - dz * 4); cam.lookAt(p[0] + dx * 9, gy - 0.6, p[2] + dz * 9); cam.updateMatrixWorld(true);
      const T = new THREE.WebGLRenderTarget(w, h), prev = (o) => o.isLine && o.material.isLineDashedMaterial && o.renderOrder === 10 || o.renderOrder >= 10 && o.parent === sc && o.material?.type === 'MeshBasicMaterial' || o.isGroup && o.children[0]?.renderOrder === 10 && o.userData.mats;
      const vis = sc.children.map((c) => [c, c.visible]), bg = sc.background, fog = sc.fog; const U = __G.env.U; if (U?.uTime) U.uTime.value = 100;
      const shot = async (tag) => { R.setRenderTarget(T); R.setClearColor(0x203040, 1); R.clear(); R.render(sc, cam); const buf = new Uint8Array(w * h * 4); R.readRenderTargetPixels(T, 0, 0, w, h, buf); R.setRenderTarget(null);
        const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w * 4; i++) im.data[j * w * 4 + i] = i % 4 === 3 ? 255 : buf[(h - 1 - j) * w * 4 + i]; x.putImageData(im, 0, 0);
        out.push({ name: name + tag, ok: true, info: { shown: sc.children.filter((q) => q.visible).map((q) => q.name || q.type).join().slice(0, 200), url: c.toDataURL('image/png') } }); };
      const groups = new Set(g.match.actors.map((a) => { let o = a.character.root || a.character.group; while (o && o.parent && o.parent !== sc) o = o.parent; return o; }));
      for (const c of sc.children) if (groups.has(c) || c.isPoints || c.isInstancedMesh || c === __G.fx?.group || c === __G.fx?.root) c.visible = false;
      await shot('-scene');
      for (const c of sc.children) if (!prev(c)) c.visible = false; sc.background = null; sc.fog = null; await shot('-mark');
      for (const [c, v] of vis) c.visible = v; sc.background = bg; sc.fog = fog;
    }
    let ring = null, X = null, XL = null; __G.scene.traverse((o) => { if (o.geometry?.type === 'RingGeometry' && o.geometry.parameters.innerRadius === 0.86 && o.geometry.parameters.outerRadius === 1.12) ring = o.parent; if (o.material?.color?.getHex?.() === 0xff5a4a && o.renderOrder === 10) X = o; if (o.renderOrder === 11 && o.material?.vertexColors && o.material.depthTest === false) XL = o; });
    out.push({ name, ok: true, info: { at: [r2(me.pos.x), r2(me.pos.y), r2(me.pos.z)], charging: !!me.weaponRunner.kit?.charging, charge: r2(me.weaponRunner.charge || 0), lava: Lv ? r2(Lv.y) : null, ring: ring && ring.visible ? ring.position.toArray().map(r2) : null, dist: r2(__G.camera.position.distanceTo((XL && XL.visible ? XL : X).position)), kid: r2(me.pos.distanceTo((XL && XL.visible ? XL : X).position)), XL: XL && XL.visible ? [...XL.position.toArray(), XL.scale.x].map(r2) : null, cross: X && X.visible ? X.position.toArray().map(r2) : null, url: opt.nopic ? undefined : url } });
  }
  stop(); return out;
})()
