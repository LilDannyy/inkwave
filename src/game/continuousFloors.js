// A deck can have many collision blocks. Sample the same pattern at a shared
// edge, including its normal map, without changing face UVs for paint and signs.
import { registerStageMod } from './stageMods.js';

registerStageMod({
  key: 'continuousFloors',
  world({ data: slots }) {
    // pid is the resolved top material after the texture library's remaps.
    const condition = slots.map(slot => 'pid == ' + slot).join(' || ');
    return {
      levelMaterial({ grate }) {
        if (grate) return null;
        return {
          key: 'floor-xz-' + slots.join('-'),
          fragTuv: /* glsl */`
    if (vWNorm.y > 0.9999 && (${condition})) {
      vec3 across = normalize(vFaceTan);
      vec3 along = cross(vWNorm, across);
      tuv = vWPos.xz * tl.y;
      tA = vec2(across.x, along.x);
      tD = vec2(across.z, along.z);
    }`,
        };
      },
    };
  },
});
