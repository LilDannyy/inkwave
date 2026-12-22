// MAP=halyard PAGE=tools/botlab/tests/coast-print.js tools/botlab/run.sh tools/botlab/page.cjs
(async () => {
  const { PRINTS } = await import('./src/world/stagePrints.js');
  const { loadFlyers, loadWallArt } = await import('./src/world/printArt.js');
  const { MAP_LAYOUTS } = await import('./src/world/maps.js');
  const { Level } = await import('./src/world/level.js');
  const { layoutFor } = await import('./src/world/variants.js');
  const { createMuralTexture } = await import('./src/world/murals.js');
  const results = [];
  const check = (name, ok, info) => results.push({ name, ok: !!ok, info });
  const flyers = await loadFlyers();
  const [marks, coast] = await loadWallArt();
  check('all three sheets decode at production size',
    marks?.width === 1402 && marks.height === 1122 && coast?.width === 1060 && coast.height === 1484 &&
    flyers?.width === 864 && flyers.height === 864);
  if (!flyers || !marks || !coast) return results;

  const atlas = window.__inkwave.props.atlas.image.getContext('2d');
  const tile = document.createElement('canvas');
  tile.width = 256; tile.height = 384;
  const ctx = tile.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  for (const [i, slot] of [1, 4, 6, 5, 8, 11].entries()) {
    ctx.drawImage(flyers, i % 3 * 288 + 2, Math.floor(i / 3) * 432 + 2, 284, 428, 0, 0, 256, 384);
    const a = atlas.getImageData(slot % 8 * 256 + 32, 1056 + Math.floor(slot / 8) * 384, 192, 320).data;
    const b = ctx.getImageData(32, 32, 192, 320).data;
    let error = 0;
    for (let j = 0; j < a.length; j += 4) error += Math.abs(a[j] - b[j]);
    check('poster ' + slot + ' uses the right illustration', error / (192 * 320) < 2);
  }
  const texture = await createMuralTexture('coral');
  // Atlas creation returns before the deferred upload, even with decoded sheets.
  await new Promise(requestAnimationFrame);
  // Read back a copy. Repeated getImageData on the live atlas makes Chromium
  // switch it from GPU to CPU rasterisation mid-test, changing glyph antialiasing.
  const copy = document.createElement('canvas');
  copy.width = 2048;
  copy.height = 256;
  const probe = copy.getContext('2d', { willReadFrequently: true });
  const meta = texture.userData;
  const strip = (slot) => {
    probe.clearRect(0, 0, 2048, 256);
    probe.drawImage(texture.image, 0, -slot * 256);
    return probe.getImageData(0, 0, 2048, 256).data;
  };
  const shop = strip(2);
  meta.setStage('switchback');
  const arrows = strip(1);
  const unique = new Set();
  for (const [id, prints] of Object.entries(PRINTS)) {
    meta.setStage(id);
    const occupied = prints.every(({ slot, title, place }) => {
      const data = strip(slot);
      const w = title ? 560 : 256;
      let filled = 0;
      for (let y = 0; y < 256; y += 4) for (let x = 0; x < w; x += 4) {
        if (data[4 * (y * 2048 + x) + 3] < 128) continue;
        if (x === 0 || y === 0 || x === w - 4 || y === 252) return false;
        filled++;
      }
      return filled > 600 && meta.murals[slot].place.every((v, k) => v === place[k]);
    });
    unique.add(prints[0].mark);
    check(id + ' artwork drawn with transparent gutter', occupied);
    const counts = [];
    const valid = ['turf', 'zones', 'tower', 'bazookarp', 'boss'].every((mode) => {
      const layout = layoutFor(MAP_LAYOUTS[id], mode);
      const level = new Level(layout);
      const faces = level.faces.filter(f => prints.some(p => p.slot === f.mural));
      counts.push(faces.length);
      return prints.every(({ slot, tag, place: [x, w, y, h] }) => {
        const expected = layout.half.some(b => b.mural?.some(m => m.id === slot)) ? 2 : 1;
        const matches = faces.filter(f => f.mural === slot);
        return matches.length === expected && matches.every(f =>
          f.paintable && f.wall && level.blocks[f.block].tag === tag &&
          x >= 0 && y >= 0 && x + w <= f.su + 0.001 && y + h <= f.sv + 0.001);
      });
    });
    check(id + ' uses only reserved faces in all five layouts', valid, counts);
  }
  check('19 distinct stage emblems', unique.size === 19);
  meta.setStage('coral');
  const restoredShop = strip(2);
  meta.setStage('switchback');
  const restoredArrows = strip(1);
  const compare = (name, a, b) => {
    let changed = 0, max = 0;
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) {
      changed++;
      max = Math.max(max, Math.abs(a[i] - b[i]));
    }
    check(name, a.some(v => v) && changed === 0, {changed, max});
  };
  compare('Coral Arcade shop strip restored', shop, restoredShop);
  compare('Switchback Alley direction strip restored', arrows, restoredArrows);
  texture.dispose();
  return results;
})()
