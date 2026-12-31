import type { Clay, P3 } from "./clay";
import type { Flesh } from "./flesh";

// Fine-line bouquet on the right upper arm. The drawing lies in a plane of
// 660 by 780 units, x runs from the back to the front of the arm.
type Dot = [number, number];
const ink = "7d726a";
const leaf = (from: Dot, to: Dot, wide: number, lean = 0): Dot[] => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  return Array.from({ length: 17 }, (_, i) => {
    const t = i / 16,
      along = t < 0.5 ? t * 2 : 2 - t * 2,
      side = Math.sin(Math.PI * along ** 0.85) * (t < 0.5 ? 1 : -1) * wide,
      bend = Math.sin(Math.PI * along) * lean;
    const l = Math.hypot(dx, dy),
      off = side + bend;
    return [
      from[0] + dx * along - (dy / l) * off,
      from[1] + dy * along + (dx / l) * off,
    ];
  });
};
const bloom = (at: Dot, rx: number, ry: number, waves: number): Dot[] =>
  Array.from({ length: 33 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2,
      r = 1 + 0.05 * Math.cos(a * waves);
    return [at[0] + Math.cos(a) * rx * r, at[1] + Math.sin(a) * ry * r];
  });
const rays = (at: Dot, rx: number, ry: number, n: number): Dot[][] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [0.3, 0.55, 0.82].map(
      (r): Dot => [
        at[0] + Math.cos(a + r * 0.3) * rx * r,
        at[1] + Math.sin(a + r * 0.3) * ry * r,
      ],
    );
  });
const drawing: Dot[][] = [
  // Stems.
  [
    [448, 852],
    [408, 780],
    [384, 690],
    [382, 610],
    [400, 550],
    [416, 505],
    [482, 462],
    [560, 410],
    [692, 368],
  ],
  [
    [416, 505],
    [406, 440],
    [420, 370],
    [470, 320],
  ],
  [
    [416, 505],
    [388, 466],
    [330, 446],
    [278, 438],
  ],
  [
    [408, 780],
    [440, 690],
    [520, 590],
    [600, 535],
    [690, 505],
  ],
  [
    [380, 660],
    [330, 658],
    [290, 690],
  ],
  [
    [428, 712],
    [450, 640],
    [486, 572],
  ],
  // Large pointed leaves above.
  leaf([360, 440], [232, 194], 34, -14),
  leaf([350, 330], [294, 102], 32, 8),
  leaf([362, 440], [396, 160], 30, -10),
  leaf([366, 440], [602, 146], 34, 34),
  leaf([436, 356], [544, 254], 12),
  leaf([440, 356], [556, 328], 11, 6),
  leaf([490, 462], [678, 268], 32, 6),
  leaf([500, 460], [718, 402], 20),
  // Small leaves.
  leaf([290, 690], [220, 880], 20, -22),
  leaf([276, 440], [226, 500], 13),
  leaf([276, 436], [250, 396], 9),
  leaf([280, 434], [282, 374], 9),
  leaf([436, 530], [486, 490], 9),
  leaf([396, 658], [420, 616], 8),
  leaf([474, 668], [530, 620], 9),
  [
    [290, 465],
    [250, 520],
    [218, 574],
  ],
  // Seed heads.
  bloom([334, 570], 58, 76, 11),
  ...rays([334, 570], 58, 76, 11),
  bloom([740, 358], 48, 37, 13),
  ...rays([740, 358], 48, 37, 10),
  // Blossoms with four petals.
  leaf([748, 494], [610, 478], 36),
  leaf([748, 494], [706, 574], 34),
  leaf([752, 494], [838, 566], 22),
  leaf([750, 490], [826, 466], 28),
  leaf([500, 548], [438, 576], 17),
  leaf([502, 546], [518, 500], 15),
  leaf([504, 548], [568, 526], 15),
  leaf([502, 550], [512, 588], 14),
];
const stars: [number, number, number][] = [
  [676, 202, 17],
  [406, 72, 7],
  [352, 130, 6],
  [755, 268, 6],
];
export function tattoo(c: Clay, f: Flesh) {
  const on = ([x, y]: Dot): P3 => {
    const h = 0.915 - (y - 100) * 0.000205,
      a = 1.2 - (x - 530) * 0.0029,
      k = (0.955 - h) / 0.195;
    return f.cast(
      [0.225 + 0.09 * k, h, -0.01 * k],
      [Math.sin(a), 0, Math.cos(a)],
      0.0004,
      0.2,
    );
  };
  const draw = (points: Dot[], r: number) => {
    const path = f.curve(points.map(on), Math.min(18, points.length * 2)),
      n = path.length - 1;
    const middle = path[n >> 1];
    c.sweep(
      (t) => {
        const u = Math.min(0.9999, Math.max(0, t)) * n,
          i = Math.floor(u);
        return [0, 1, 2].map(
          (q) => path[i][q] + (path[i + 1][q] - path[i][q]) * (u - i),
        ) as P3;
      },
      () => [r * 0.6, r],
      () => [ink, 1],
      { ref: [middle[0] - 0.27, 0.05, middle[2]], rings: n, sides: 4 },
    );
  };
  for (const points of drawing)
    draw(points, points.length < 4 ? 0.0007 : 0.001);
  for (const [x, y, r] of stars) {
    draw(
      [
        [x - r, y],
        [x, y],
        [x + r, y],
      ],
      0.001,
    );
    draw(
      [
        [x, y - r],
        [x, y],
        [x, y + r],
      ],
      0.001,
    );
  }
}
