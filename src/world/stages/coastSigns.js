// All signs are drawn at load time, under the ink. These regions are reused
// by the pad fascia, the court, the tenant signs and the approaches respectively.
export function identity({ title, tenant, ink, paper, accent, mark, field }) {
  return (g, R, kit) => {
    const out = [];
    const panel = (id, x, y, w, h, m, paint) => {
      out.push({ id, x: R.x + x, y: R.y + y, w, h, m, fx: [0.65, 0.48] });
      g.save();
      g.translate(R.x + x, R.y + y);
      g.beginPath();
      g.rect(2, 2, w - 4, h - 4);
      g.clip();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      paint(w, h);
      g.restore();
    };
    const rect = (c, ...a) => {
      g.fillStyle = c;
      g.fillRect(...a);
    };
    const ring = (c, x, y, r, t) => {
      g.strokeStyle = c;
      g.lineWidth = t;
      g.beginPath();
      g.arc(x, y, r, 0, 2 * Math.PI);
      g.stroke();
    };
    const word = (c, s, x, y, size, width) => {
      g.fillStyle = c;
      g.font = kit.fontB(size);
      g.fillText(s, x, y, width);
    };
    panel(4, 0, 0, 1500, 280, [16, 3.05], (w, h) => {
      rect(ink, 0, 0, w, h);
      for (let i = 0; i < 2; i++) {
        g.save();
        g.translate(i ? w : 0, h / 2);
        g.scale(i ? -1 : 1, 1);
        g.transform(1, 0, -0.32, 1, 0, 0);
        for (let j = -1; j < 4; j++) rect(j === 3 ? paper : accent, j * 64, -h / 2, 40, h);
        g.restore();
      }
      word(paper, title, w / 2, h * 0.53, 166, 950);
    });
    panel(5, 0, 288, 960, 710, field, (w, h) => {
      g.save();
      g.translate(w / 2, h / 2);
      if (mark === 'lift') {
        g.setLineDash([42, 16]);
        ring(accent, 0, 0, 282, 12);
        g.setLineDash([]);
        ring(paper, 0, 0, 254, 6);
        rect(paper, -150, -18, 300, 36);
        for (const x of [-145, 108]) rect(paper, x, -138, 37, 276);
        for (const s of [-1, 1])
          for (const t of [-1, 1]) {
            rect(accent, s * 418 - 5, t * 262 - 48, 10, 96);
            rect(accent, s * 370 - 48, t * 310 - 5, 96, 10);
          }
      } else if (mark === 'wave') {
        for (let i = -2; i <= 2; i++) {
          g.beginPath();
          g.moveTo(-500, 90 * i);
          for (let j = -500; j < 500; j += 200) g.bezierCurveTo(j + 60, 90 * i - 98, j + 140, 90 * i + 98, j + 200, 90 * i);
          g.lineWidth = 18;
          g.strokeStyle = i === 0 ? accent : paper;
          g.stroke();
        }
      } else {
        ring(paper, 0, 0, 153, 6);
        ring(accent, 0, 0, 138, 4);
        for (const s of [-1, 1]) {
          g.save();
          g.scale(s, 1);
          rect(paper, 329, -188, 6, 376);
          rect(paper, 330, -188, 151, 6);
          rect(paper, 330, 182, 151, 6);
          ring(paper, 332, 0, 80, 5);
          g.restore();
        }
        rect(paper, -3, -350, 6, 700);
        rect(accent, -465, -330, 930, 7);
        rect(accent, -465, 323, 930, 7);
      }
      g.restore();
    });
    panel(6, 970, 288, 1070, 468, [6, 2.7], (w, h) => {
      rect(ink, 0, 0, w, h);
      g.save();
      g.transform(1, 0, -0.42, 1, 0, 0);
      for (let i = 0; i < 11; i++) rect(i % 2 ? paper : accent, i * 118, 0, 46, h);
      g.restore();
      rect(ink, 25, 45, w - 50, h - 90);
      ring(accent, 204, 232, 132, 18);
      kit.squid(g, 204, 232, 1.75, paper, ink);
      word(paper, tenant, 666, 220, 153, 620);
      word(accent, mark === 'lift' ? 'OFFSHORE   •   08' : mark === 'wave' ? 'STATION   •   02' : 'TRANSIT   •   04', 660, 332, 46, 510);
    });
    panel(7, 970, 765, 1070, 232, [5, 5], (w, h) => {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(40, i * 74);
        g.lineTo(w / 2, 52 + i * 74);
        g.lineTo(w - 40, i * 74);
        g.lineWidth = 18;
        g.strokeStyle = i === 2 ? accent : paper;
        g.stroke();
      }
    });
    // Spare top-right atlas corner. The bay paint weathers and disappears
    // under player ink with the floor. Nothing floats above the paint pass.
    const rig = mark === 'lift',
      coral = mark === 'wave';
    const size = rig ? [29, 40] : coral ? [13, 20] : [27, 19];
    panel(8, 1508, 0, 316, 276, size, (w, h) => {
      g.lineJoin = 'round';
      g.lineWidth = 2;
      g.strokeStyle = paper;
      if (coral) {
        // Short-stay parking beside the garden.
        for (let i = 0; i < 5; i++) {
          const y = 38 + i * 50;
          rect(paper, 83, y, 136, 2);
          rect(paper, 215, y, 3, 10);
        }
        for (let i = 0; i < 4; i++) word(paper, '0' + (i + 1), 110, 64 + i * 50, 13, 29);
        rect(accent, 283, 6, 3, h - 12);
        return;
      }
      g.setLineDash([11, 5]);
      for (const x of [18, w - 18]) {
        g.beginPath();
        g.moveTo(x, 8);
        g.lineTo(x, h - 8);
        g.stroke();
      }
      g.setLineDash([]);
      if (rig) {
        // Lashing positions and the crane travel box.
        for (const x of [48, 166])
          for (const y of [32, 184]) {
            g.strokeRect(x, y, 97, 55);
            for (const dx of [0, 88]) for (const dy of [0, 53]) rect(accent, x + dx, y + dy - 1, 10, 4);
          }
        g.strokeStyle = accent;
        g.strokeRect(44, 96, 220, 78);
        for (let i = 0; i < 13; i++) rect(paper, 50 + i * 17, 134, 10, 2);
        word(paper, '08', 228, 114, 18, 26);
      } else {
        // Bicycle marking on the alley approach.
        for (const x of [48, 268]) {
          for (const y of [88, 184]) {
            ring(paper, x - 9, y, 6, 1.8);
            ring(paper, x + 9, y, 6, 1.8);
            g.beginPath();
            for (const [dx, dy] of [
              [-9, 0],
              [-3, -10],
              [3, 0],
              [-9, 0],
              [-3, -10],
              [6, -10],
              [9, 0],
            ])
              g.lineTo(x + dx, y + dy);
            g.stroke();
          }
          for (let i = 0; i < 4; i++) rect(accent, x - 15, 121 + i * 7, 30, 3);
        }
      }
    });
    panel(9, 1832, 0, 210, 128, rig ? [3, 1.45] : coral ? [4, 2.4] : [5, 2.45], (w, h) => {
      const color = rig ? accent : paper;
      rect(ink, 8, 12, w - 16, h - 24);
      rect(color, 8, 12, w - 16, 7);
      rect(color, 8, h - 19, w - 16, 7);
      word(color, rig ? 'CAUTION' : coral ? 'PARKING' : 'EAST LINE', w / 2, 54, 32, w - 38);
      word(paper, rig ? 'HIGH PRESSURE' : coral ? 'LIMIT  2 HR' : 'BICYCLES', w / 2, 88, 17, w - 36);
    });
    panel(10, 1832, 138, 210, 140, rig ? [6, 3.2] : coral ? [6, 2.4] : [6, 2.35], (w, h) => {
      rect(ink, 8, 11, w - 16, h - 22);
      for (let j = 0; j < 4; j++) rect(j % 2 ? paper : accent, 16 + j * 10, 20, 6, h - 40);
      word(paper, rig ? '08' : coral ? '02' : '04', 129, 57, 68, 105);
      word(accent, rig ? 'PUMP BAY' : coral ? 'GALLERIA' : 'EAST YARD', 129, 105, 17, 118);
    });
    return out;
  };
}
