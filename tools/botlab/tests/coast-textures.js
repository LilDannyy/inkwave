// MAP=breakwater PAGE=tools/botlab/tests/coast-textures.js tools/botlab/run.sh tools/botlab/page.cjs
// Check the renderer's actual array layers. A GLSL failure can leave a valid
// registry entry and a completely blank render target.
(async () => {
  const { STAGE_SURFACES } = await import('./src/world/stages/surfaces.js');
  const { MAP_LAYOUTS } = await import('./src/world/maps.js');
  const { layoutFor } = await import('./src/world/variants.js');
  const { Level } = await import('./src/world/level.js');
  const g = window.__inkwave,
    lib = g.texlib,
    checks = [];
  const check = (name, ok, info) => checks.push({ name, ok: !!ok, info });
  check('texture library available', lib && g.levelMat.defines.USE_TEXLIB);
  if (!lib) return checks;
  const uniforms = g.levelMat.userData.uniforms;
  const slots = STAGE_SURFACES.map((s) => s.slot);
  check('surface slots unique', slots.length === new Set(slots).size);
  const gl = __G.renderer.getContext();
  const old = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  const fb = gl.createFramebuffer();
  const pixels = new Uint8Array(lib.size * lib.size * 4);
  // Bind only the read target, leaving the renderer's drawing state alone.
  function range(texture, layer, component) {
    const handle = __G.renderer.properties.get(texture).__webglTexture;
    gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, handle, 0, layer);
    if (gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) return -1;
    gl.readPixels(0, 0, lib.size, lib.size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    let lo = 255,
      hi = 0;
    for (let i = component; i < pixels.length; i += 4) {
      lo = Math.min(lo, pixels[i]);
      hi = Math.max(hi, pixels[i]);
    }
    return hi - lo;
  }
  try {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
    for (const stage of ['breakwater', 'coral', 'switchback']) {
      const pack = STAGE_SURFACES.filter((s) => s.stage === stage);
      check(stage + ' has three dedicated materials', pack.length === 3);
      for (const { slot, name, onWall, onTop } of pack) {
        const layer = lib.layers[name],
          remap = uniforms.uTLt.value[slot];
        check(
          name + ' bound to correct faces',
          layer != null && uniforms.uTL.value[slot].x === layer && remap.x === 2 && remap.z === (onWall ?? slot) && remap.w === (onTop ?? slot)
        );
        if (layer == null) continue;
        const tint = range(lib.albedo, layer, 3),
          normal = range(lib.normal, layer, 0),
          rough = range(lib.orm, layer, 1);
        check(name + ' tint, normal and roughness have detail', Math.min(tint, normal, rough) > 5, { tint, normal, rough });
      }
      for (const mode of ['turf', 'zones', 'tower', 'bazookarp', 'boss']) {
        const level = new Level(layoutFor(MAP_LAYOUTS[stage], mode), []);
        const counts = pack.map(
          ({ slot }) =>
            level.faces.filter((face) => {
              if (!face.paintable) return false;
              const map = uniforms.uTLt.value[face.pattern];
              return (face.wall ? map.z : map.w) === slot;
            }).length
        );
        check(stage + ' ' + mode + ' uses all three on inkable surfaces', counts.length === 3 && counts.every(Boolean), counts);
      }
    }
  } finally {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, old);
    gl.deleteFramebuffer(fb);
  }
  return checks;
})();
