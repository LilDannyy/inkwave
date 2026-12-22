// [b5-coast] Original screen prints. Cache decoded sheets across stage switches.
// No downloaded texture is bound to a material. The existing two canvases own the pixels.
import { PRINTS } from './stagePrints.js';

const sheets = new Map();
function load(name) {
  if (!sheets.has(name)) {
    const image = new Image();
    image.src = new URL('../../assets/art/' + name + '.webp', import.meta.url).href;
    sheets.set(name, image.decode().then(() => image, () => null));
  }
  return sheets.get(name);
}

export const loadWallArt = () => Promise.all([load('local-marks'), load('coast')]);
export const loadFlyers = () => load('flyers');

// Retain the original procedural art as the offline fallback. Leave the notices,
// safety information, venue directions and lost pet tear-offs alone.
export function drawFlyers(g, regions, sheet) {
  if (!sheet) return;
  g.save();
  g.imageSmoothingQuality = 'high';
  [1, 4, 6, 5, 8, 11].forEach((poster, i) => {
    const [x, y, w, h] = regions['pst' + poster];
    g.drawImage(sheet, 288 * (i % 3) + 2, 432 * Math.floor(i / 3) + 2, 284, 428, x, y, w, h);
  });
  g.restore();
}

// The lower two rows of die cuts interlock slightly. Follow the transparent
// gutters around the wing tips and the crab's wrench to keep neighbours out.
function stamp(g, sheet, i, x, y, size) {
  const col = i % 5, row = Math.floor(i / 5);
  const top = [0, 279, 559, 836, 1122][row];
  const bottom = [277, 557, 835, 1122][row];
  const edges = [
    [0, 280, 563, 838, 1117, 1402], [0, 280, 554, 835, 1107, 1402],
    [0, 280, 550, 839, 1110, 1402], [0, 285, 550, 835, 1104, 1402],
  ][row];
  const cuts = {
    13: [[848, 620], [840, 680], [840, 740], [824, 780], [826, 810]],
    14: [[1116, 648], [1104, 684], [1116, 710], [1106, 760]],
    16: [[285, 940], [290, 980], [273, 1028], [276, 1050], [292, 1080]],
    18: [[828, 930], [839, 986], [844, 1050], [844, 1100]],
    19: [[1113, 988], [1100, 1040], [1104, 1098]],
  };
  g.save();
  g.translate(x, y);
  g.scale(size / 280, size / 280);
  g.translate(-280 * col, -280 * row);
  g.beginPath();
  g.moveTo(edges[col], top);
  for (const [u, v] of cuts[i] || []) g.lineTo(u, v);
  g.lineTo(edges[col], bottom);
  g.lineTo(edges[col + 1], bottom);
  for (const [u, v] of (cuts[i + 1] || []).slice().reverse()) g.lineTo(u, v);
  g.lineTo(edges[col + 1], top);
  g.clip();
  g.drawImage(sheet, 0, 0);
  g.restore();
}

function travelPrint(g, { scene, title, mark, color }, marks, coast) {
  if (!coast) return;
  // Enamel destination plaque, with type set locally at the atlas resolution.
  g.fillStyle = '#172331';
  g.beginPath(); g.roundRect(16, 14, 528, 228, 12); g.fill();
  g.fillStyle = '#f9edcf';
  g.beginPath(); g.roundRect(18, 16, 524, 222, 10); g.fill();
  g.fillStyle = color;
  g.fillRect(25, 23, 510, 208);
  g.drawImage(coast, (scene % 2) * 530 + 4, Math.floor(scene / 2) * 212 + 12, 522, 180, 25, 23, 510, 166);
  g.fillStyle = '#fff5d8';
  g.textBaseline = 'middle';
  g.font = '800 30px Rubik, sans-serif';
  g.fillText(title, 119, 212, 352);
  g.font = '800 19px Rubik, sans-serif';
  g.fillText('Nº ' + String(scene + 1).padStart(2, '0'), 474, 211, 54);
  if (marks) stamp(g, marks, mark, 30, 141, 84);
}

// A stage can use an otherwise idle strip for its own artwork. The outer
// transparent gutter matters because the shader clamps UVs beyond the print.
export function drawWallArt(g, id, art, rows, rect) {
  for (const print of PRINTS[id] || []) {
    const { slot, place, title, mark } = print;
    const w = title ? 560 : 256, y = slot * 256;
    g.clearRect(0, y, 2048, 256);
    rows[slot] = { rect: rect({x: 0, y, w, h: 256}), place, fx: title ? [0.24, 0.1] : [0.65, 0.4] };
    if (!art) continue;
    const [marks, coast] = art;
    g.save();
    g.translate(0, y);
    g.imageSmoothingQuality = 'high';
    if (title) travelPrint(g, print, marks, coast);
    else if (marks) stamp(g, marks, mark, 15, 15, 226);
    g.restore();
  }
}
