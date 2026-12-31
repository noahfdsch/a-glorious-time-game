import type { Clay, P3 } from "./clay";
import { bank } from "./land";
import { gate } from "./sites";

// The way into the flea market: a wooden arch between two flower tubs. Every
// letter hangs on a board of its own, as if collected from different stalls.
type Stroke = [number, number][];
const round = (
  x: number,
  y: number,
  w: number,
  h: number,
  from: number,
  to: number,
): Stroke =>
  Array.from({ length: 13 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 12) * Math.PI) / 180;
    return [x + Math.cos(a) * w, y + Math.sin(a) * h];
  });
// Strokes in a field of one by one, origin in the middle.
const letters: Record<string, Stroke[]> = {
  F: [
    [
      [-0.3, -0.5],
      [-0.3, 0.5],
      [0.34, 0.5],
    ],
    [
      [-0.3, 0.04],
      [0.2, 0.04],
    ],
  ],
  L: [
    [
      [-0.28, 0.5],
      [-0.28, -0.5],
      [0.34, -0.5],
    ],
  ],
  O: [round(0, 0, 0.42, 0.5, 90, 450)],
  H: [
    [
      [-0.34, -0.5],
      [-0.34, 0.5],
    ],
    [
      [0.34, -0.5],
      [0.34, 0.5],
    ],
    [
      [-0.34, 0.02],
      [0.34, 0.02],
    ],
  ],
  M: [
    [
      [-0.42, -0.5],
      [-0.36, 0.5],
      [0, -0.12],
      [0.36, 0.5],
      [0.42, -0.5],
    ],
  ],
  A: [
    [
      [-0.4, -0.5],
      [0, 0.5],
      [0.4, -0.5],
    ],
    [
      [-0.24, -0.14],
      [0.24, -0.14],
    ],
  ],
  R: [
    [
      [-0.32, -0.5],
      [-0.32, 0.5],
      [0.06, 0.5],
      ...round(0.06, 0.24, 0.27, 0.26, 80, -80),
      [0.06, -0.02],
      [-0.32, -0.02],
    ],
    [
      [0.02, -0.02],
      [0.36, -0.5],
    ],
  ],
  K: [
    [
      [-0.32, -0.5],
      [-0.32, 0.5],
    ],
    [
      [0.34, 0.5],
      [-0.28, -0.02],
      [0.38, -0.5],
    ],
  ],
  T: [
    [
      [-0.38, 0.5],
      [0.38, 0.5],
    ],
    [
      [0, 0.5],
      [0, -0.5],
    ],
  ],
};
const word = "FLOHMARKT";
// Board, letter, small tilt.
const boards: [string, string, number][] = [
  ["7a3f63", "fff0c8", 0.05],
  ["e9b04a", "573a2f", -0.04],
  ["2f7f7a", "fff0c8", 0.03],
  ["f3e2bd", "a5432f", -0.06],
  ["c4562f", "fff0c8", 0.02],
  ["3f6f9c", "fff0c8", 0.05],
  ["f3e2bd", "2f6f6a", -0.03],
  ["9d5778", "fff0c8", 0.04],
  ["e9b04a", "573a2f", -0.05],
];
const wood = "8a5636",
  dark = "643d29";

export function marketGate(c: Clay) {
  const { x, z, half } = gate,
    foot = bank(x, z);
  // From post to post, highest in the middle.
  const arch = (t: number): P3 => [
    x + (t * 2 - 1) * half,
    foot + 3.15 + 0.85 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))),
    z,
  ];
  c.sweep(
    arch,
    () => [0.075, 0.095],
    (t) => [wood, 0.94 + 0.08 * Math.sin(t * 60)],
    { ref: [0, 0, 1], rings: 30, sides: 10 },
  );
  for (const s of [-1, 1]) tub(c, x + s * half, z, foot, s);
  // Little warm bulbs sit on top of the arch.
  for (let i = 1; i < 20; i++) {
    const p = arch(i / 20);
    c.box(dark, p[0], p[1] + 0.1, z, 0.05, 0.05, 0.05);
    c.ball("ffb448", p[0], p[1] + 0.17, z, 0.1, 0.12, 0.1);
  }
  const step = 0.7,
    w = 0.64,
    h = 0.8;
  boards.forEach(([board, ink, tilt], i) => {
    const off = (i - (word.length - 1) / 2) * step,
      top = arch(0.5 + off / half / 2)[1] - 0.2,
      mx = x + off,
      my = top - h / 2;
    const at = (u: number, v: number, depth: number): P3 => [
      mx + u * Math.cos(tilt) - v * Math.sin(tilt),
      my + u * Math.sin(tilt) + v * Math.cos(tilt),
      z + depth,
    ];
    c.box(dark, mx, my, z, w, h, 0.05, { roll: tilt });
    c.box(board, mx, my, z, w - 0.05, h - 0.05, 0.085, { roll: tilt });
    for (const s of [-1, 1]) {
      const p = at(s * w * 0.32, h / 2 - 0.02, 0);
      c.beam("d9c08f", p, [p[0], top + 0.2, z], 0.022);
      // Readable from both sides, so the back spells the word the other way.
      const letter = word[s < 0 ? i : word.length - 1 - i];
      for (const stroke of letters[letter])
        line(
          c,
          stroke.map(([u, v]) => at(-s * u * 0.41, v * 0.5, s * 0.05)),
          ink,
        );
    }
  });
}

// A wooden letter stroke with round ends.
function line(c: Clay, points: P3[], ink: string) {
  const far = [0];
  for (let i = 1; i < points.length; i++)
    far.push(
      far[i - 1] + Math.hypot(...points[i].map((n, k) => n - points[i - 1][k])),
    );
  const length = far[far.length - 1],
    r = 0.042;
  const at = (t: number): P3 => {
    const d = t * length;
    let i = 1;
    while (i < far.length - 1 && far[i] < d) i++;
    const k = (d - far[i - 1]) / (far[i] - far[i - 1]),
      a = points[i - 1],
      b = points[i];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2]];
  };
  c.sweep(
    at,
    (t) => {
      const end = Math.min(t, 1 - t) * length;
      const k = end < r ? Math.sqrt(1 - (1 - end / r) ** 2) : 1;
      return [0.022 * Math.max(k, 0.3), r * Math.max(k, 0.3)];
    },
    () => [ink, 1],
    {
      ref: [0, 0, 1],
      rings: Math.max(12, Math.round(length / 0.022)),
      sides: 8,
    },
  );
}

function tub(c: Clay, x: number, z: number, y: number, side: number) {
  c.lathe(
    wood,
    x,
    y + 0.24,
    z,
    0.72,
    0.48,
    0.72,
    (t) =>
      t < 0.85
        ? [0.82 + 0.18 * Math.sin((Math.PI * t) / 0.85), (t / 0.85) * 2 - 1]
        : [0.82 * (1 - (t - 0.85) / 0.15), 0.8],
    {
      sides: 20,
      rings: 14,
      paint: (v, a) =>
        Math.abs(Math.abs(v) - 0.6) < 0.1
          ? ["5a5550", 1]
          : [wood, Math.sin(a * 10) > 0.7 ? 0.8 : 1],
    },
  );
  c.lathe(
    wood,
    x,
    y + 1.7,
    z,
    0.19,
    3.2,
    0.19,
    (t) => [
      [0.18, 0.5, 0.82].some((k) => Math.abs(t - k) < 0.02) ? 1.35 : 1,
      t * 2 - 1,
    ],
    { sides: 12, rings: 50 },
  );
  c.ball("e9b04a", x, y + 3.38, z, 0.27, 0.27, 0.27, { sides: 12, rings: 8 });
  // Flowers in the colours of the boards spill over the rim.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + side,
      r = 0.14 + 0.13 * ((i * 7) % 3) * 0.5;
    const p: P3 = [
      x + Math.cos(a) * r,
      y + 0.5 + 0.05 * (i % 3),
      z + Math.sin(a) * r,
    ];
    c.ball(i % 2 ? "459352" : "5c9c46", p[0], p[1], p[2], 0.26, 0.22, 0.26);
    for (let j = 0; j < 3; j++) {
      const b = a + (j - 1) * 0.7;
      c.ball(
        ["f2a7b8", "fff0c8", "f0b63f", "c94f6d"][(i + j) % 4],
        p[0] + Math.cos(b) * 0.09,
        p[1] + 0.09 - j * 0.03,
        p[2] + Math.sin(b) * 0.09,
        0.085,
        0.07,
        0.085,
      );
    }
  }
}
