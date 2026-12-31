import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { assemble } from "./assemble";
import type { Clay, P3 } from "./clay";

// The motorbike taxi from Hội An to the beach. The driver sits in front,
// George in the middle and she holds on to both of them.
const green = "12a150",
  deep = "0b7a3c",
  white = "f6f3ea",
  body = "f1e6cf",
  trim = "c8bba2",
  dark = "2f2d33",
  metal = "b9bcc0",
  skin = "c98a5c",
  denim = "3b4a66";
// Places on the bike: feet of the figure and the ground George sits on.
export const pillion = { x: 0, y: 0.17, z: -0.92 };
export const middle = { x: 0, y: 0.645, z: -0.45 };
const wheel = 0.285,
  front = 0.86,
  back = -0.8;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
// A soft line through points.
function through(points: P3[]) {
  return (t: number): P3 => {
    const u = Math.min(0.9999, Math.max(0, t)) * (points.length - 1),
      i = Math.floor(u),
      f = u - i;
    const [a, b, c, d] = [-1, 0, 1, 2].map(
      (k) => points[Math.min(points.length - 1, Math.max(0, i + k))],
    );
    return [0, 1, 2].map(
      (k) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * f +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f),
    ) as P3;
  };
}
// A tube with closed, rounded ends.
function tube(
  c: Clay,
  color: string,
  points: P3[],
  size: [number, number][],
  { rings = 18, sides = 14, ref = [1, 0, 0] as P3, cap = 0.08 } = {},
) {
  c.sweep(
    through(points),
    (t) => {
      const u = Math.min(0.9999, Math.max(0, t)) * (size.length - 1),
        i = Math.floor(u),
        end = Math.min(1, Math.min(t, 1 - t) / cap),
        k = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2));
      return [0, 1].map((n) => mix(size[i][n], size[i + 1][n], u - i) * k) as [
        number,
        number,
      ];
    },
    (_, a) => [color, 1 + 0.05 * Math.sin(a)],
    { ref, rings, sides },
  );
}

// The word on helmets and jacket, one unit high, in plain round strokes.
const arc = (x: number, y: number, r: number, from: number, to: number) =>
  Array.from({ length: 11 }, (_, i): [number, number] => {
    const a = ((from + ((to - from) * i) / 10) * Math.PI) / 180;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
const word: [number, number][][] = [
  [
    [-1, 0.5],
    [-1.5, 0.5],
    [-1.5, -0.5],
  ],
  [
    [-1.5, 0.04],
    [-1.1, 0.04],
  ],
  [
    [-0.72, 0.62],
    [-0.72, -0.5],
  ],
  [
    [-0.4, 0.16],
    [-0.4, -0.5],
  ],
  [
    [-0.4, 0.46],
    [-0.4, 0.5],
  ],
  [
    [0, 0.45],
    [0, -0.5],
  ],
  [
    [-0.2, 0.16],
    [0.22, 0.16],
  ],
  [
    [0.44, 0.16],
    [0.9, 0.16],
    [0.44, -0.5],
    [0.92, -0.5],
  ],
  arc(1.4, -0.16, 0.33, 0, 360),
];
function lettering(
  c: Clay,
  place: (u: number, v: number) => P3,
  color: string,
  r: number,
) {
  for (const stroke of word) {
    const at = (t: number): P3 => {
      const u = Math.min(0.9999, Math.max(0, t)) * (stroke.length - 1),
        i = Math.floor(u),
        [a, b] = [stroke[i], stroke[i + 1]];
      return place(mix(a[0], b[0], u - i), mix(a[1], b[1], u - i));
    };
    c.sweep(
      at,
      () => [r, r],
      () => [color, 1],
      {
        ref: [0.31, 0.2, 0.93],
        rings: Math.max(6, stroke.length * 2),
        sides: 6,
      },
    );
  }
}

// Everything above this plane is inside the helmet, relative to its middle.
export const brim = {
  point: [0, 0.158, 0.353] as P3,
  normal: [0, 0.938, -0.347] as P3,
};
// An open helmet around the middle of the head, wide enough for thick hair.
export function helmet(c: Clay, [x, y, z]: P3, size = 1) {
  const [w, h, d] = [0.392 * size, 0.375 * size, 0.392 * size];
  // Angle 0 looks forward. The rim is high over the eyes and low at the neck.
  const rim = (a: number) => {
    const open = (1 + Math.cos(a)) / 2;
    return mix(1.86, 1.12, open ** 1.5);
  };
  const on = (a: number, down: number, lift = 0): P3 => [
    x + Math.sin(a) * Math.sin(down) * (w + lift),
    y + Math.cos(down) * (h + lift),
    z + Math.cos(a) * Math.sin(down) * (d + lift),
  ];
  const outside = (p: P3): P3 => [p[0] - x, p[1] - y, p[2] - z];
  const around = Array.from({ length: 41 }, (_, i) => (i / 40) * Math.PI * 2);
  const shell = (lift: number, color: (a: number, k: number) => string) =>
    c.sheet(
      Array.from({ length: 13 }, (_, j) =>
        around.map((a) => on(a, Math.max(0.002, (rim(a) * j) / 12), lift)),
      ),
      (i, j) => [color(around[i], j / 12), 1.06 - 0.12 * (j / 12)],
      outside,
    );
  shell(0, () => green);
  shell(-0.02, () => dark);
  c.sweep(
    (t) => on(t * Math.PI * 2, rim(t * Math.PI * 2), -0.008),
    () => [0.016, 0.016],
    () => [dark, 1],
    { ref: [0, 1, 0.01], rings: 56, sides: 8 },
  );
  // Short peak over the forehead.
  c.sheet(
    [0, 0.5, 1].map((k) =>
      Array.from({ length: 13 }, (_, i): P3 => {
        const a = (i / 12 - 0.5) * 1.9,
          p = on(a, rim(a) - 0.05, 0.002),
          out = 0.11 * k * Math.cos(a * 1.55) * size;
        return [
          p[0] + Math.sin(a) * out,
          p[1] - 0.012 * k,
          p[2] + Math.cos(a) * out,
        ];
      }),
    ),
    () => [deep, 1],
    () => [0, 1, 0],
  );
  // Strap under the chin.
  for (const s of [-1, 1])
    tube(
      c,
      dark,
      [
        on(s * 1.25, rim(1.25), -0.02),
        [x + s * 0.24, y - 0.2, z + 0.1],
        [x, y - 0.3, z + 0.13],
      ],
      [
        [0.009, 0.012],
        [0.009, 0.012],
      ],
      { sides: 6, rings: 12 },
    );
  for (const s of [-1, 1])
    lettering(
      c,
      (u, v) => on(s * 1.9 - u * 0.235, 1.13 - v * 0.26, 0.006),
      white,
      0.0125,
    );
}

function rider(c: Clay) {
  // Trousers, feet on the board.
  for (const s of [-1, 1]) {
    tube(
      c,
      denim,
      [
        [s * 0.1, 0.73, -0.02],
        [s * 0.23, 0.69, 0.22],
        [s * 0.23, 0.5, 0.33],
        [s * 0.2, 0.4, 0.31],
      ],
      [
        [0.105, 0.1],
        [0.092, 0.09],
        [0.075, 0.075],
        [0.066, 0.066],
      ],
    );
    c.ball(skin, s * 0.2, 0.385, 0.31, 0.1, 0.12, 0.1, { sides: 10, rings: 7 });
    c.ball(dark, s * 0.2, 0.335, 0.36, 0.125, 0.085, 0.25, {
      sides: 12,
      rings: 8,
    });
    c.box(white, s * 0.2, 0.305, 0.36, 0.115, 0.03, 0.23, { soft: 0 });
  }
  // Jacket with a reflecting stripe and collar.
  c.sweep(
    through([
      [0, 0.64, -0.04],
      [0, 0.86, -0.05],
      [0, 1.08, 0],
      [0, 1.21, 0.04],
    ]),
    (t) => {
      const w = [0.2, 0.225, 0.245, 0.225, 0.1],
        d = [0.165, 0.18, 0.175, 0.14, 0.09];
      const u = Math.min(0.9999, Math.max(0, t)) * 4,
        i = Math.floor(u);
      const end = Math.sqrt(1 - (1 - Math.min(1, t / 0.06)) ** 2);
      return [
        mix(w[i], w[i + 1], u - i) * end,
        mix(d[i], d[i + 1], u - i) * end,
      ];
    },
    (t) =>
      t < 0.13
        ? [deep, 1]
        : t > 0.42 && t < 0.52
          ? [white, 1]
          : [green, 0.96 + 0.08 * t],
    { ref: [1, 0, 0], rings: 40, sides: 26 },
  );
  c.sweep(
    (t) => {
      const a = t * Math.PI * 2;
      return [
        Math.sin(a) * 0.105,
        1.215 + 0.012 * Math.cos(a),
        0.04 + Math.cos(a) * 0.1,
      ];
    },
    () => [0.026, 0.035],
    () => [deep, 1],
    { ref: [0, 1, 0.01], rings: 26, sides: 8 },
  );
  lettering(
    c,
    (u, v) => [
      u * 0.1 - 0.02,
      1.045 + v * 0.1,
      -0.185 + 0.12 * (u * 0.1) ** 2 * 8,
    ],
    white,
    0.0085,
  );
}
// One arm around the shoulder, the hand reaches the grip.
function arm(c: Clay, s: number) {
  tube(
    c,
    green,
    [
      [0, 0, 0],
      [s * 0.09, -0.13, 0.12],
      [s * 0.085, -0.12, 0.33],
      [s * 0.08, -0.105, 0.42],
    ],
    [
      [0.088, 0.088],
      [0.078, 0.078],
      [0.066, 0.066],
      [0.062, 0.062],
    ],
  );
  c.ball(skin, s * 0.08, -0.095, 0.475, 0.115, 0.1, 0.12, {
    sides: 12,
    rings: 8,
  });
}
// The head turns around the neck. A mask against dust and sun, as usual there.
function face(c: Clay) {
  tube(
    c,
    skin,
    [
      [0, -0.06, 0],
      [0, 0.1, 0],
    ],
    [
      [0.085, 0.085],
      [0.09, 0.09],
    ],
  );
  const y = 0.3;
  c.ball(skin, 0, y, 0, 0.61, 0.6, 0.59, { sides: 28, rings: 20 });
  const on = (a: number, up: number, lift = 0): P3 => [
    Math.sin(a) * Math.cos(up) * (0.305 + lift),
    y + Math.sin(up) * (0.3 + lift),
    Math.cos(a) * Math.cos(up) * (0.295 + lift),
  ];
  // Mask with three folds.
  c.sheet(
    Array.from({ length: 11 }, (_, j) =>
      Array.from({ length: 21 }, (_, i) => {
        const v = j / 10,
          a = (i / 20 - 0.5) * 2.1;
        const nose = 0.03 * Math.exp(-((a / 0.3) ** 2)) * v;
        return on(a, mix(-0.95, -0.02 - 0.1 * Math.abs(a), v), 0.016 + nose);
      }),
    ),
    (_, j) => ["9fd4e6", j % 3 === 1 ? 0.88 : 1],
    (p) => [p[0], p[1] - y, p[2]],
  );
  for (const s of [-1, 1]) {
    const eye = on(s * 0.37, 0.13, -0.022);
    c.ball("fffaf0", ...eye, 0.108, 0.1, 0.062, {
      yaw: s * 0.37,
      sides: 14,
      rings: 10,
    });
    const pupil = on(s * 0.355, 0.13, 0.003);
    c.ball("33211c", ...pupil, 0.07, 0.082, 0.036, {
      yaw: s * 0.36,
      sides: 14,
      rings: 10,
    });
    c.ball("ffffff", ...on(s * 0.355 + 0.04, 0.18, 0.018), 0.02, 0.022, 0.012);
    tube(
      c,
      "2b1d19",
      [
        on(s * 0.2, 0.33, 0.004),
        on(s * 0.37, 0.38, 0.006),
        on(s * 0.54, 0.33, 0.004),
      ],
      [
        [0.011, 0.011],
        [0.015, 0.015],
        [0.009, 0.009],
      ],
      { sides: 8, rings: 12, cap: 0.2 },
    );
    c.ball(skin, s * 0.305, y - 0.04, 0, 0.05, 0.12, 0.08);
  }
  // Short dark hair at the neck.
  c.ball("2b1d19", 0, y - 0.06, -0.06, 0.6, 0.4, 0.54, {
    sides: 20,
    rings: 12,
  });
  helmet(c, [0, y + 0.015, 0], 0.93);
}

function tyre(c: Clay) {
  const circle =
    (r: number) =>
    (t: number): P3 => [
      0,
      Math.sin(t * Math.PI * 2) * r,
      Math.cos(t * Math.PI * 2) * r,
    ];
  const ring = (color: string, r: number, w: number, h: number) =>
    c.sweep(
      circle(r),
      () => [w, h],
      () => [color, 1],
      { ref: [1, 0, 0], rings: 36, sides: 10 },
    );
  ring("26242a", wheel - 0.052, 0.058, 0.052);
  ring(metal, wheel - 0.108, 0.036, 0.018);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    c.beam(
      metal,
      [0, Math.sin(a) * 0.03, Math.cos(a) * 0.03],
      [0, Math.sin(a) * (wheel - 0.11), Math.cos(a) * (wheel - 0.11)],
      0.034,
    );
  }
  c.ball("8d9095", 0, 0, 0, 0.13, 0.11, 0.11, { sides: 12, rings: 8 });
}

function frame(c: Clay) {
  const mud = (z: number, from: number, to: number, w: number, color: string) =>
    c.sweep(
      (t) => {
        const a = mix(from, to, t);
        return [
          0,
          wheel + Math.sin(a) * (wheel + 0.045),
          z + Math.cos(a) * (wheel + 0.045),
        ];
      },
      (t) => [w * Math.max(0.1, Math.sin(Math.PI * t)) ** 0.25, 0.018],
      () => [color, 1],
      { ref: [1, 0, 0], rings: 22, sides: 12 },
    );
  mud(front, 0.25, 2.75, 0.09, body);
  mud(back, 1.5, 3.3, 0.085, dark);
  // Fork, steering head and handlebar.
  for (const s of [-1, 1]) {
    c.beam(metal, [s * 0.085, wheel, front], [s * 0.075, 0.72, 0.71], 0.038);
    c.beam(
      dark,
      [s * 0.09, wheel + 0.05, back],
      [s * 0.1, 0.55, back + 0.02],
      0.045,
    );
  }
  tube(
    c,
    dark,
    [
      [-0.36, 1.035, 0.52],
      [-0.2, 1.045, 0.6],
      [0, 0.98, 0.64],
      [0.2, 1.045, 0.6],
      [0.36, 1.035, 0.52],
    ],
    [
      [0.026, 0.026],
      [0.018, 0.018],
      [0.026, 0.026],
    ],
    { ref: [0, 1, 0], rings: 30, cap: 0.03 },
  );
  for (const s of [-1, 1]) {
    c.beam(metal, [s * 0.35, 1.04, 0.6], [s * 0.19, 1.05, 0.655], 0.014);
    c.beam(dark, [s * 0.23, 1.05, 0.6], [s * 0.34, 1.24, 0.6], 0.016);
    c.ball(dark, s * 0.355, 1.285, 0.6, 0.17, 0.115, 0.05, {
      sides: 14,
      rings: 8,
    });
    c.ball("a9cdd6", s * 0.355, 1.285, 0.585, 0.145, 0.092, 0.036, {
      sides: 14,
      rings: 8,
    });
  }
  // Cowl with headlight and indicators.
  c.ball(body, 0, 0.97, 0.7, 0.36, 0.28, 0.3, { sides: 20, rings: 14 });
  c.ball(metal, 0, 0.965, 0.825, 0.2, 0.17, 0.08, { sides: 18, rings: 10 });
  c.ball("ffcf76", 0, 0.965, 0.845, 0.165, 0.138, 0.07, {
    sides: 18,
    rings: 10,
  });
  for (const s of [-1, 1])
    c.ball("e98a2e", s * 0.16, 0.93, 0.775, 0.075, 0.05, 0.07);
  // Phone with the way to the beach.
  c.box(dark, 0.02, 1.13, 0.575, 0.115, 0.19, 0.022, { pitch: 0.55, soft: 0 });
  c.box("7df3e1", 0.02, 1.1345, 0.5665, 0.094, 0.165, 0.014, {
    pitch: 0.55,
    soft: 0,
  });
  c.beam(dark, [0, 1, 0.63], [0.02, 1.09, 0.6], 0.022);
  // Leg shield, curved to the front, and the board for his feet.
  for (const [lift, color] of [
    [0, body],
    [-0.022, dark],
  ] as const)
    c.sheet(
      Array.from({ length: 9 }, (_, j) =>
        Array.from({ length: 13 }, (_, i): P3 => {
          const v = j / 8,
            u = i / 6 - 1;
          const w = mix(0.2, 0.235, Math.sin(Math.PI * Math.min(1, v * 1.25)));
          return [
            u * w * (1 - 0.35 * Math.max(0, v - 0.8) * 5 * 0.6),
            mix(0.3, 0.93, v),
            mix(0.53, 0.66, v) - 0.13 * u * u + lift + 0.03,
          ];
        }),
      ),
      (i, j) => [color, 1 - 0.05 * Math.abs(i / 6 - 1) + 0.004 * j],
      () => [0, 0.1, lift ? -1 : 1],
    );
  c.box(green, 0, 0.62, 0.647, 0.16, 0.05, 0.02, { pitch: -0.2, soft: 0 });
  c.box(dark, 0, 0.275, 0.33, 0.44, 0.055, 0.46, { soft: 0.02 });
  c.box(trim, 0, 0.235, 0.3, 0.38, 0.05, 0.5, { soft: 0.02 });
  // Body under the seat, tail and light.
  tube(
    c,
    body,
    [
      [0, 0.38, 0.12],
      [0, 0.45, -0.15],
      [0, 0.5, -0.6],
      [0, 0.6, -1.12],
    ],
    [
      [0.15, 0.15],
      [0.165, 0.165],
      [0.16, 0.13],
      [0.09, 0.05],
    ],
    { rings: 26, sides: 20, cap: 0.12 },
  );
  for (const s of [-1, 1])
    tube(
      c,
      green,
      [
        [s * 0.163, 0.45, -0.12],
        [s * 0.166, 0.5, -0.5],
        [s * 0.118, 0.585, -0.98],
      ],
      [
        [0.008, 0.03],
        [0.01, 0.034],
        [0.006, 0.014],
      ],
      { sides: 8, cap: 0.2 },
    );
  tube(
    c,
    "4a342c",
    [
      [0, 0.585, 0.2],
      [0, 0.605, -0.1],
      [0, 0.61, -0.6],
      [0, 0.66, -1.04],
    ],
    [
      [0.1, 0.045],
      [0.155, 0.055],
      [0.16, 0.055],
      [0.13, 0.05],
    ],
    { rings: 30, sides: 18 },
  );
  c.ball("d8322b", 0, 0.575, -1.135, 0.17, 0.085, 0.07, {
    sides: 14,
    rings: 8,
  });
  c.box(white, 0, 0.42, -1.1, 0.19, 0.13, 0.014, { pitch: 0.25, soft: 0 });
  c.beam(dark, [0, 0.52, -1.02], [0, 0.4, -1.09], 0.05);
  // Rail to hold on to.
  tube(
    c,
    metal,
    [
      [-0.15, 0.6, -0.92],
      [-0.13, 0.69, -1.13],
      [0, 0.72, -1.2],
      [0.13, 0.69, -1.13],
      [0.15, 0.6, -0.92],
    ],
    [
      [0.014, 0.014],
      [0.016, 0.016],
      [0.014, 0.014],
    ],
    { ref: [0, 1, 0], rings: 26, sides: 8, cap: 0.03 },
  );
  // Engine, exhaust and the pegs for her feet.
  c.ball("77797f", 0, 0.32, -0.36, 0.27, 0.27, 0.44, { sides: 14, rings: 10 });
  c.ball("8d9095", -0.13, wheel, -0.62, 0.11, 0.2, 0.36, {
    sides: 14,
    rings: 10,
  });
  tube(
    c,
    metal,
    [
      [0.08, 0.24, -0.2],
      [0.15, 0.22, -0.5],
      [0.17, 0.27, -0.75],
      [0.17, 0.32, -1.08],
    ],
    [
      [0.022, 0.022],
      [0.03, 0.03],
      [0.056, 0.056],
      [0.048, 0.048],
    ],
    { cap: 0.03 },
  );
  for (const s of [-1, 1]) {
    c.beam(dark, [s * 0.1, 0.27, -0.68], [s * 0.36, 0.265, -0.68], 0.04, 0.032);
    c.beam(metal, [s * 0.12, 0.27, -0.68], [s * 0.13, 0.45, -0.6], 0.028);
  }
}

export function flitzo(scene: Scene) {
  const { root, lanterns } = assemble(scene, "Flitzo", (c) => {
    frame(c);
    rider(c);
  });
  const part = (name: string, draw: (c: Clay) => void, at: P3) => {
    const { root: node } = assemble(scene, "Flitzo " + name, draw, root);
    node.position.set(...at);
    return node;
  };
  const wheels = [front, back].map((z) => part("wheel", tyre, [0, wheel, z]));
  const head = part("head", face, [0, 1.25, 0.05]);
  part("arm", (c) => arm(c, 1), [0.225, 1.13, 0.03]);
  const greeting = part("arm", (c) => arm(c, -1), [-0.225, 1.13, 0.03]);
  const shade = new StandardMaterial("Flitzo shadow", scene);
  shade.diffuseColor = Color3.FromHexString("#3b2a24");
  shade.specularColor = Color3.Black();
  shade.alpha = 0.26;
  const shadow = CreateCylinder(
    "Flitzo shadow",
    { height: 0.006, diameter: 1, tessellation: 28 },
    scene,
  );
  shadow.material = shade;
  shadow.parent = root;
  shadow.position.set(0, 0.014, 0.02);
  shadow.scaling.set(0.72, 1, 2.35);
  shadow.isPickable = false;

  let look = 0,
    nod = 0,
    raised = 0;
  return {
    root,
    lanterns,
    // rolled: metres since the last frame. eyes: where he looks. wave: 0…1.
    update(
      dt: number,
      {
        rolled = 0,
        eyes = 0,
        wave = 0,
      }: { rolled?: number; eyes?: number; wave?: number },
    ) {
      for (const w of wheels) w.rotation.x += rolled / wheel;
      const time = performance.now() / 1000,
        ease = 1 - Math.exp(-5 * dt);
      look += (Math.max(-1.15, Math.min(1.15, eyes)) - look) * ease;
      nod += (wave * 0.08 - nod) * ease;
      raised += (wave - raised) * ease;
      head.rotation.set(
        nod + 0.02 * Math.sin(time * 1.3),
        look + 0.04 * Math.sin(time * 0.7),
        0.03 * Math.sin(time * 0.9),
      );
      greeting.rotation.set(
        -1.55 * raised,
        0,
        raised * (0.25 + 0.28 * Math.sin(time * 9)),
      );
    },
  };
}
