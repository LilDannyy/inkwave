// [b5-coast] Each wall is identified by its block tag, world centre and outward
// normal. "place" is the lower left corner and size in face metres. The same
// placement mirrors with a half-layout block. Slots 1 and 2 are shared with
// chevrons and shop signs, so only use strips left free by the stage in all modes.
export const PRINTS = {
  aquarium: [
    { slot: 1, mark: 0, tag: 'upper-rock', center: [-4.057, 0.2, -54.472], n: [0.866, 0, 0.5], place: [2.59, 2.02, 2.148, 0.923], scene: 0, title: 'GULPER AQUARIUM', color: '#12505b' },
  ],
  bluestone: [
    { slot: 1, mark: 1, tag: 'customs-house', center: [-29.5, 1.15, -7], n: [1, 0, 0], place: [3.84, 2.32, 1.335, 1.061], scene: 1, title: 'BLUESTONE JUNCTION', color: '#72341f' },
  ],
  calamari: [
    { slot: 1, mark: 2, tag: 'hill-wall', center: [-33, 1.1, -14.5], n: [1, 0, 0], place: [1.725, 2.55, 3.447, 1.166], scene: 2, title: 'CALAMARI COUNTY', color: '#8e2b33' },
  ],
  caldera: [
    { slot: 1, mark: 3, tag: 'cupola-house', center: [-3.2, 6.5, -64.25], n: [-1, 0, 0], place: [1.525, 2.45, 2.24, 1.12], scene: 3, title: 'HIGHMARK FOUNDRY', color: '#742f24' },
  ],
  cargo: [
    { slot: 1, mark: 4, tag: 'box:20:1:0', center: [-3.8513, 1.3, -12.1601], n: [-0.8192, 0, 0.5736], place: [1.28, 3.5, 0.33, 1.6], scene: 4, title: 'CARGO TERMINAL', color: '#18415f' },
    { slot: 2, mark: 4, tag: 'boxx:20:0:0', center: [9.4232, 1.3, -9.2595], n: [0.5736, 0, 0.8192], place: [2.255, 1.55, 0.355, 1.55] },
  ],
  craters: [
    { slot: 1, mark: 5, tag: 'crater-crest', center: [-11.7, 0.2, 0], n: [-1, 0, 0], place: [0.873, 2.75, 1.521, 1.257], scene: 5, title: 'THE CAPE', color: '#4b5733' },
  ],
  crossmarket: [
    { slot: 1, mark: 6, tag: 'W2', center: [-21.7, 1.3, -38.5], n: [0, 0, 1], place: [0.825, 2.95, 0.606, 1.349], scene: 6, title: 'CROSSROADS MARKET', color: '#923621' },
  ],
  switchback: [
    { slot: 2, mark: 7, tag: 'divider', center: [-16, 1.275, 0], n: [0, 0, 1], place: [6.045, 1.01, 0.625, 1.01] },
  ],
  halyard: [
    { slot: 1, mark: 8, tag: 'beacon', center: [-22.6, 1.2, 0], n: [0, 0, 1], place: [0.4, 1.6, 0.33, 1.6] },
  ],
  kelpline: [
    { slot: 1, mark: 9, tag: 'box:40:0:0', center: [-2.4729, 1.3, -29.4043], n: [0.8192, 0, -0.5736], place: [4.32, 3.55, 0.319, 1.623], scene: 7, title: 'KELPLINE TERMINAL', color: '#21485a' },
    { slot: 2, mark: 9, tag: 'box:20:0:0', center: [-8.3922, 3.9, -29.0013], n: [0.5736, 0, 0.8192], place: [0.36, 1.72, 0.27, 1.72] },
  ],
  lockgate: [
    { slot: 1, mark: 10, tag: 'boundary-chamfer', center: [-23.7234, 2.225, -54.7037], n: [0.7071, 0, 0.7071], place: [3.65, 3.2, 0.549, 1.463], scene: 8, title: 'LOCKGATE CANALS', color: '#244d43' },
    { slot: 2, mark: 10, tag: 'cottage', center: [-17.75, 2.6, -28.75], n: [-1, 0, 0], place: [2.55, 1.4, 1.29, 1.4] },
  ],
  nantai: [
    { slot: 1, mark: 11, tag: 'rolloff-hut', center: [6.8, 2.6, -30], n: [1, 0, 0], place: [0.2, 2.8, 0.49, 1.28], scene: 9, title: 'MOUNT NANTAI', color: '#282750' },
    { slot: 2, mark: 11, tag: 'rolloff-hut', center: [6.8, 2.6, -30], n: [0, 0, 1], place: [2.24, 0.96, 0.43, 0.96] },
  ],
  coral: [
    { slot: 1, mark: 12, tag: 'stair-wall', center: [-3.975, 1.3, -17], n: [-1, 0, 0], place: [2.17, 1.66, 0.46, 1.66] },
  ],
  saltpan: [
    { slot: 1, mark: 13, tag: 'pump-house', center: [-20, 1.4, -42], n: [0, 0, 1], place: [1.38, 3.24, 0.389, 1.481], scene: 10, title: 'SALTPAN BASIN', color: '#17605b' },
    { slot: 2, mark: 13, tag: 'shed', center: [-20.5, 1.6, -21.5], n: [1, 0, 0], place: [2.685, 1.63, 0.315, 1.63] },
  ],
  breakwater: [
    { slot: 1, mark: 14, tag: 'pit-baffle', center: [-8, 4.5, -7.5], n: [0, 0, 1], place: [1.175, 1.65, 0.305, 1.65] },
  ],
  spirhalite: [
    { slot: 1, mark: 15, tag: 'causeway', center: [-29, -0.55, -18.1], n: [0, 0, 1], place: [0.805, 2.59, 2.458, 1.184], scene: 11, title: 'SPIRHALITE ISLANDS', color: '#1a4a60' },
    { slot: 2, mark: 15, tag: 'arch-block', center: [-8.4, 0.9, 3.4], n: [-0.5736, 0, -0.8192], place: [0.285, 1.43, 0.14, 1.43] },
  ],
  terraces: [
    { slot: 1, mark: 16, tag: 'case-sul-mare-upper', center: [9.6307, 4.1, -14.899], n: [-0.8746, 0, -0.4848], place: [0.215, 2.57, 0.543, 1.175], scene: 12, title: 'TERRACE HEIGHTS', color: '#783625' },
  ],
  tidewater: [
    { slot: 1, mark: 17, tag: 'colonnade-end', center: [15.9, 1.3, -56.55], n: [-1, 0, 0], place: [0.24, 1.42, 1.26, 1.42] },
  ],
  treehills: [
    { slot: 1, mark: 18, tag: 'plaza', center: [-7.0167, 0.65, 0], n: [-1, 0, 0], place: [0.665, 2.55, 0.067, 1.166], scene: 13, title: 'ECO-FOREST TREEHILLS', color: '#174436' },
    { slot: 2, mark: 18, tag: 'upper', center: [23, 0.1, 5], n: [0, 0, 1], place: [2.95, 1.1, 3.8, 1.1] },
  ],
};

export function withPrints(id, layout) {
  const prints = PRINTS[id];
  if (!prints) return layout;
  const attach = (block) => {
    const found = prints.filter(({ tag, center }) => {
      if (block.tag !== tag || (block.kind !== 'box' && block.kind !== 'obox')) return false;
      return center.every((v, i) => Math.abs(v - (block.center?.[i] ?? (block.min[i] + block.max[i]) / 2)) < 0.001);
    });
    if (!found.length) return block;
    const mural = [...(block.mural || []), ...found.map(({ slot, n }) => ({ id: slot, n }))];
    return { ...block, mural };
  };
  return { ...layout, single: layout.single.map(attach), half: layout.half.map(attach) };
}
