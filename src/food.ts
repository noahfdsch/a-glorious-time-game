import type { Clay, P3 } from "./clay";

// Shapes of the dishes. Sizes in metres, a little larger than life so that
// they can be read next to the round figures.
type Outline = [number, number][];
export const along = (points: Outline) => (t: number): [number, number] => {
  const u = Math.min(points.length - 1.0001, Math.max(0, t * (points.length - 1))),
    i = Math.floor(u),
    f = u - i;
  const [a, b] = [points[i], points[i + 1]];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};
const noise = (a: number, b: number) =>
  0.5 + 0.5 * Math.sin(a * 12.9 + Math.sin(b * 7.3) * 2.1) * Math.sin(b * 9.7 + a * 3.1);

// ---------------------------------------------------------------- Bún chả
export const bowl = { r: 0.175, h: 0.135, broth: 0.094 };
// White porcelain with a blue band, open at the top.
export function crockery(c: Clay, x: number, y: number, z: number, k = 1) {
  c.lathe(
    "fbf7ee",
    x,
    y + (bowl.h * k) / 2,
    z,
    bowl.r * 2 * k,
    bowl.h * k,
    bowl.r * 2 * k,
    along([
      [0.44, -1],
      [0.46, -0.84],
      [0.7, -0.6],
      [0.88, -0.1],
      [0.96, 0.5],
      [1, 1],
      [0.955, 1.02],
      [0.91, 0.5],
      [0.8, -0.1],
      [0.5, -0.62],
      [0, -0.7],
    ]),
    {
      sides: 36,
      rings: 30,
      shade: 0.06,
      paint: (v, a) =>
        v > 0.62 && v < 0.9
          ? [Math.sin(a * 18) > 0 ? "2f62ad" : "7fa3d6", 1]
          : v < -0.75
            ? ["2f62ad", 1]
            : ["fbf7ee", 1],
    },
  );
}
export function broth(c: Clay) {
  c.lathe("d08a35", 0, 0, 0, 0.318, 0.004, 0.318, along([[1, 0], [0.55, 1], [0, 1]]), {
    sides: 32,
    rings: 8,
    shade: 0,
  });
  // Drops of fat, garlic and chilli float on the sweet and sour broth.
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 0.045 + 0.1 * ((i * 0.37) % 1);
    c.ball(
      ["f0c36a", "fff3d2", "d92f1f", "f0c36a"][i % 4],
      Math.cos(a) * r,
      0.004,
      Math.sin(a) * r,
      0.014,
      0.005,
      0.012,
    );
  }
}
const strand = (c: Clay, points: (t: number) => P3, color: string, r = 0.0052) =>
  c.sweep(
    points,
    () => [r, r],
    () => [color, 1.04],
    { ref: [0, 1, 0.01], rings: 22, sides: 5 },
  );
// A loose nest of round rice noodles.
export function nest(c: Clay, r: number, high: number, count = 26) {
  c.ball("efe7d6", 0, high * 0.32, 0, r * 1.7, high * 0.9, r * 1.7);
  for (let i = 0; i < count; i++) {
    const level = i / count,
      reach = r * (0.98 - 0.62 * level * level),
      from = i * 2.4,
      turn = 3.4 + (i % 4) * 0.5,
      cx = 0.18 * r * Math.sin(i * 1.7),
      cz = 0.18 * r * Math.cos(i * 2.9);
    strand(
      c,
      (t) => {
        const a = from + t * turn,
          k = reach * (1 - 0.16 * Math.sin(t * 5 + i));
        return [
          cx + Math.cos(a) * k,
          high * (0.2 + 0.78 * level) + 0.006 * Math.sin(t * 9 + i * 2),
          cz + Math.sin(a) * k,
        ];
      },
      i % 3 ? "fbf6ea" : "f1e9d8",
    );
  }
}
// Flat patty of minced pork, charred by the grill.
export function patty(c: Clay, r = 0.043) {
  c.lathe(
    "9a5429",
    0,
    0,
    0,
    r * 2,
    0.03,
    r * 1.86,
    along([
      [0, -1],
      [0.8, -0.95],
      [1, -0.2],
      [0.98, 0.3],
      [0.82, 0.9],
      [0.4, 1.02],
      [0, 1],
    ]),
    {
      sides: 18,
      rings: 12,
      lump: 0.1,
      paint: (v, a) => {
        const n = noise(a * 1.3, v * 2);
        return [n > 0.8 ? "6e3719" : n > 0.35 ? "a85f2e" : "c98142", 1.05];
      },
    },
  );
  for (const s of [-1, 0, 1])
    c.box("5a2b15", s * r * 0.55, 0.0135, 0, 0.0055, 0.004, r * (s ? 1 : 1.4), {
      yaw: 0.5,
      soft: 0,
    });
}
// Thin slice of pork belly with a rim of fat.
export function belly(c: Clay) {
  const rows: P3[][] = Array.from({ length: 9 }, (_, j) => {
    const u = j / 8 - 0.5;
    return Array.from({ length: 6 }, (_, i): P3 => {
      const v = i / 5 - 0.5;
      return [
        u * 0.105,
        0.016 * Math.cos(u * 7) + 0.007 * Math.sin(v * 5 + u * 9),
        v * 0.05 + 0.007 * Math.sin(u * 8),
      ];
    });
  });
  const paint = (i: number, j: number): [string, number] => [
    j === 0 || j === 8 || (i + j * 2) % 9 === 0
      ? "4a2412"
      : ["6b3318", "b5673a", "f0d2a6", "b5673a", "e9c493", "8a4522"][i],
    1.05,
  ];
  c.sheet(rows, paint, () => [0, 1, 0]);
  c.sheet(
    rows.map((row) => row.map(([x, y, z]): P3 => [x, y - 0.006, z])),
    paint,
    () => [0, -1, 0],
  );
}
// Pickled carrot and green papaya, cut like little flowers.
export function pickle(c: Clay, x: number, y: number, z: number, i: number) {
  const orange = i % 3 !== 1;
  c.lathe(
    orange ? "f28a2a" : "eef0c0",
    x,
    y,
    z,
    0.042,
    0.007,
    0.042,
    along([
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ]),
    {
      sides: 20,
      rings: 6,
      pitch: 0.35 * Math.sin(i * 2.1),
      roll: 0.35 * Math.cos(i * 1.7),
      paint: (_, a) => [
        orange
          ? Math.sin(a * 5) > 0.2
            ? "f9a040"
            : "e2701c"
          : Math.sin(a * 5) > 0.2
            ? "f6f7d6"
            : "d5dd9c",
        1.05,
      ],
    },
  );
}
export function leaf(
  c: Clay,
  [x, y, z]: P3,
  yaw: number,
  size: number,
  tone = 0,
  rise = 0.3,
) {
  const colors = [
    ["3d8a35", "6cb84a"],
    ["5aa83c", "93d05c"],
    ["2f7440", "56a05a"],
  ][tone];
  const rows: P3[][] = Array.from({ length: 8 }, (_, j) => {
    const t = j / 7,
      w = size * 0.32 * Math.sin(Math.PI * Math.min(0.98, 0.08 + t * 0.9)) ** 0.8;
    return Array.from({ length: 5 }, (_, i): P3 => {
      const s = i / 2 - 1,
        l = t * size;
      const up =
        rise * size * Math.sin(t * 2.2) +
        Math.abs(s) * w * 0.4 +
        (j % 2 ? 0.003 : 0) * Math.abs(s);
      return [
        x + Math.sin(yaw) * l + Math.cos(yaw) * s * w,
        y + up,
        z + Math.cos(yaw) * l - Math.sin(yaw) * s * w,
      ];
    });
  });
  c.sheet(rows, (i) => [colors[i === 2 ? 1 : 0], i === 2 ? 1.1 : 1], () => [0, 1, 0]);
}
export function herbs(c: Clay, r: number, count: number, seed = 0) {
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + seed,
      k = r * Math.sqrt(((i * 0.618) % 1) * 0.8);
    leaf(
      c,
      [Math.cos(a) * k, 0.006 + 0.022 * (i / count), Math.sin(a) * k],
      a * 1.9,
      0.05 + 0.022 * ((i * 0.37) % 1),
      i % 3,
      0.42,
    );
  }
}
export function chilli(c: Clay, x: number, y: number, z: number, i: number) {
  c.lathe("d92f1f", x, y, z, 0.02, 0.006, 0.02, along([[0.4, 1], [1, 1], [1, -1], [0.4, -1]]), {
    sides: 10,
    rings: 6,
    pitch: 0.5 * Math.sin(i * 3),
    roll: 0.5 * Math.cos(i * 2),
  });
}

// ------------------------------------------------------------- From Paris
export const snack = { h: 0.27 };
// Closed body with an open or bitten top edge, the filling shows on the cut.
function body(
  c: Clay,
  shape: (y: number, a: number) => [number, number],
  top: (a: number) => number,
  skin: (y: number, a: number) => string,
  filling: (x: number, z: number, k: number) => string,
  dent = 0.012,
  high = 18,
) {
  const sides = 48,
    ring = (j: number, rows: number) =>
      Array.from({ length: sides + 1 }, (_, i): P3 => {
        const a = (i / sides) * Math.PI * 2,
          y = (top(a) * j) / rows,
          [x, z] = shape(y, a);
        return [x, y, z];
      });
  const rows = Array.from({ length: high + 1 }, (_, j) => ring(j, high));
  c.sheet(
    rows,
    (i, j) => {
      const a = (i / sides) * Math.PI * 2;
      return [skin((top(a) * j) / high, a), 1.03];
    },
    (p) => [p[0], 0, p[2] * 4],
  );
  const rim = rows[high],
    middle = rim.reduce((s, p) => s + p[1], 0) / rim.length;
  const lid = Array.from({ length: 7 }, (_, j) => {
    const k = 1 - j / 6;
    return rim.map(
      ([x, y, z], i): P3 => [
        x * k,
        y * k + middle * (1 - k) - dent * Math.sin(Math.PI * (1 - k) * 0.8) + 0.003 * Math.sin(i * 2.3 + j * 3) * (j && j < 6 ? 1 : 0),
        z * k,
      ],
    );
  });
  c.sheet(
    lid,
    (i, j) => [filling(lid[j][i][0], lid[j][i][2], 1 - j / 6), 1.05],
    () => [0, 1, 0],
  );
}
// Two round bites next to each other leave a scalloped edge.
const bitten = (base: number, half: number) => (x: number) =>
  base - 0.03 * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - half * 0.48) / (half * 0.55)) ** 2));

// Paper sleeve in stripes, a little wider than what it holds.
function sleeve(
  c: Clay,
  shape: (y: number, a: number) => [number, number],
  high: number,
  stripe: string,
) {
  const sides = 48;
  const rows = Array.from({ length: 9 }, (_, j) =>
    Array.from({ length: sides + 1 }, (_, i): P3 => {
      const a = (i / sides) * Math.PI * 2,
        lip = high + 0.028 * Math.sin(a) + 0.004 * Math.sin(a * 7),
        y = (lip * j) / 8,
        [x, z] = shape(y, a);
      return [x * 1.05 + Math.cos(a) * 0.004, y - 0.004, z * 1.08 + Math.sin(a) * 0.006];
    }),
  );
  c.sheet(
    rows,
    (i) => [Math.floor(i / 3) % 2 ? stripe : "fffaf0", 1.05],
    (p) => [p[0], 0, p[2] * 4],
  );
}

// Rolled up loosely, soft and thin, with sweet condensed milk inside and on top.
export function crepe(c: Clay, left: number) {
  const full = snack.h,
    level = [0, 0.1, 0.142, 0.184, 0.226][left] ?? full,
    turns = 2.7;
  const outer = (y: number) => 0.05 + 0.017 * (y / full) ** 1.4;
  const wide = 1.2;
  const edge = bitten(level, outer(level) * wide);
  // One long sheet from the middle to the outside, its layers show on top.
  const roll = (u: number, t: number): P3 => {
    const a = 1.9 + u * turns * Math.PI * 2,
      wave = Math.sin(a * 3.3) + 0.6 * Math.sin(a * 5.1 + 1);
    const grow = 0.22 + 0.78 * u;
    const x0 = Math.cos(a) * outer(level) * grow * wide;
    const top =
      left > 4
        ? full - 0.022 * u + 0.0065 * wave
        : edge(x0) + 0.0025 * wave;
    const y = top * t,
      ruffle = 1 + 0.045 * wave * Math.max(0, (y / full - 0.35) / 0.65);
    const r = outer(y) * grow * ruffle;
    return [Math.cos(a) * r * wide, y, Math.sin(a) * r];
  };
  const across = 150,
    high = 44;
  const rows = Array.from({ length: high + 1 }, (_, j) =>
    Array.from({ length: across + 1 }, (_, i) => roll(i / across, j / high)),
  );
  c.sheet(
    rows,
    (i, j) => {
      const u = i / across,
        n = noise(u * 31, rows[j][i][1] * 41);
      // Lacy brown spots, a crisp rim and the overlapping end.
      if (j >= high - 1 || i >= across - 1) return ["b8752f", 1];
      return [n > 0.86 ? "c98a40" : n > 0.66 ? "e3b062" : "f4d084", 1.03];
    },
    (p) => [p[0], 0, p[2]],
  );
  const milk = "fffdf3",
    top = left > 4 ? full - 0.016 : level - 0.016;
  c.ball(milk, 0, top, 0, outer(level) * 1.35, 0.026, outer(level) * 1.05, {
    sides: 22,
    rings: 10,
    lump: 0.2,
  });
  // A thread of milk in loops over both sides, thick drops at its ends.
  const from = 0.098,
    to = top - 0.006;
  if (to > from + 0.02)
    for (const s of [-1, 1]) {
      const loops = (to - from) / 0.062;
      const at = (t: number): P3 => {
        const y = to + (from - to) * t,
          r = outer(y),
          x = 0.05 * Math.sin(t * loops * Math.PI * 2 + s);
        return [x, y, s * (Math.sqrt(Math.max(0, r * r - (x / wide) ** 2)) + 0.0035)];
      };
      c.sweep(
        at,
        (t) => {
          const k = 0.0046 * (1 + 0.25 * Math.sin(t * 40));
          return [k, k];
        },
        () => [milk, 1.08],
        { ref: [0, 0, 1], rings: Math.round(loops * 30), sides: 7 },
      );
      for (const [x, l] of [
        [-0.022, 0.03],
        [0.016, 0.044],
      ])
        c.ball(milk, x, to - l * 0.4, s * (outer(to) + 0.001), 0.017, l, 0.012);
    }
  sleeve(
    c,
    (y, a) => [
      Math.cos(a) * (outer(y) + 0.003) * wide,
      Math.sin(a) * (outer(y) + 0.003),
    ],
    0.086,
    "d8574c",
  );
}

// Pressed bread with grill marks around tomato, mozzarella and basil.
export function panini(c: Clay, left: number) {
  const half = 0.082,
    thick = 0.044,
    full = snack.h;
  const shape = (y: number, a: number): [number, number] => {
    const p = 0.42,
      cos = Math.cos(a),
      sin = Math.sin(a);
    // Rounded heels at the bottom and, as long as it is whole, at the top.
    const end = Math.min(1, (y + 0.012) / 0.04, left > 4 ? (full + 0.012 - y) / 0.04 : 1);
    const k = Math.sqrt(Math.max(0.08, 1 - (1 - end) ** 2));
    return [
      Math.sign(cos) * Math.abs(cos) ** p * half * (0.82 + 0.18 * k),
      Math.sign(sin) * Math.abs(sin) ** p * thick * k,
    ];
  };
  const level = [0, 0.1, 0.142, 0.184, 0.226][left] ?? full;
  const edge = bitten(level, half);
  const layers = (z: number) => {
    const u = z / thick;
    return u < -0.5 || u > 0.52
      ? "f6e2b8"
      : u < -0.2
        ? "4f9638"
        : u < 0.14
          ? "fffbef"
          : "de3b28";
  };
  body(
    c,
    shape,
    (a) => (left > 4 ? full : edge(shape(level, a)[0])),
    (y, a) => {
      const [x, z] = shape(y, a);
      if (Math.abs(z) < thick * 0.5) return layers(z);
      if (Math.abs(z) > thick * 0.72 && (y / 0.038) % 1 < 0.27) return "6b3a1a";
      return noise(x * 20, y * 12) > 0.7 ? "d6954a" : "e6ad5e";
    },
    (_, z, k) => (left > 4 || k > 0.93 ? "e2a552" : layers(z)),
    left > 4 ? 0 : 0.012,
    64,
  );
  // Filling peeks out along both sides.
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const y = 0.09 + i * 0.032;
      if (y > level - 0.025) continue;
      c.ball("fffbef", s * half * 0.985, y, -0.002, 0.02, 0.034, 0.018);
      c.ball("de3b28", s * half * 0.98, y + 0.014, 0.013, 0.022, 0.036, 0.011);
      leaf(c, [s * half * 0.9, y, -0.014], s * 1.57, 0.034, i % 3, 0.2);
    }
  sleeve(c, shape, 0.098, "3f6296");
}

// ------------------------------------------------------------- Shawarma
// Thin flatbread rolled around meat from the spit, crisp from the grill, with
// garlic sauce running over the edge. White paper around the lower half.
// Height that is left after each bite, the last one is the whole roll.
export const rolls = {
  normal: [0, 0.1, 0.142, 0.184, 0.226, snack.h],
  xxl: [0, 0.12, 0.162, 0.204, 0.246, 0.288, 0.33, 0.375],
};
export function shawarma(c: Clay, left: number, steak = false, xxl = false) {
  const levels = xxl ? rolls.xxl : rolls.normal,
    whole = left === levels.length - 1,
    full = levels[levels.length - 1],
    level = levels[left],
    thick = xxl ? 1.32 : 1;
  const radius = (y: number) => thick * (0.043 + 0.012 * (y / full));
  const shape = (y: number, a: number): [number, number] => {
    // The end of the bread lies over the roll and leaves a small step.
    const step = 0.0045 * Math.max(0, 1 - ((a + 0.4) % (Math.PI * 2)) / 2.2);
    const end = Math.sqrt(Math.min(1, (y + 0.02) / 0.045)),
      r = (radius(y) + step + 0.0018 * Math.sin(a * 5 + y * 40)) * end;
    return [Math.cos(a) * r * 1.12, Math.sin(a) * r];
  };
  const half = radius(level) * 1.12,
    edge = bitten(level, half);
  const meat = steak
    ? ["6e3a20", "8a4a28", "55301d", "9c5a33"]
    : ["d99a4e", "c57f36", "e8b56c", "b56e30"];
  const inside = (x: number, z: number, k: number) => {
    if (k > 0.9) return "e9c58c";
    const n = noise(x * 95, z * 120);
    if (n > 0.8) return "fffaf0";
    if (n < 0.12) return "d8392b";
    if (n < 0.24) return "79a83f";
    if (n < 0.32) return "a13a6b";
    return meat[Math.floor(noise(x * 60 + 3, z * 70) * 3.99)];
  };
  body(
    c,
    shape,
    (a) => (whole ? full - 0.012 : edge(shape(level, a)[0])),
    (y, a) => {
      const n = noise(a * 0.5 + 0.7, y * 6) * 0.65 + noise(a * 1.1 + y * 4, y * 17) * 0.35;
      return n > 0.72 ? "a5672d" : n > 0.6 ? "cf9145" : n > 0.42 ? "e6b871" : "f0cf94";
    },
    inside,
    whole ? -0.012 : 0.01,
    48,
  );
  // Pieces of meat stick out, the sauce runs down one side.
  const top = whole ? full - 0.004 : level - 0.012;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = half * 0.55 * Math.sqrt(((i * 0.618) % 1) + 0.1);
    c.ball(
      i % 4 === 3 ? ["d8392b", "79a83f"][i % 2] : meat[i % 4],
      Math.cos(a) * r,
      top,
      Math.sin(a) * r * 0.85,
      0.034 * thick,
      0.022 * thick,
      0.022 * thick,
      { yaw: a, lump: 0.2, sides: 9, rings: 6 },
    );
  }
  const y = Math.min(top, level - 0.005);
  c.ball("fffaf0", 0.012, y + 0.007, 0.02, 0.052 * thick, 0.02, 0.036 * thick, {
    lump: 0.15,
    sides: 12,
    rings: 7,
  });
  if (level > 0.12)
    for (const [a, l] of [
      [1.1, 0.05],
      [1.75, 0.032],
      [-1.3, 0.04],
    ]) {
      const [x, z] = shape(y, a);
      c.ball("fffaf0", x, y - l * 0.4, z, 0.017, l, 0.013, { sides: 9, rings: 7 });
    }
  sleeve(c, shape, xxl ? 0.128 : 0.096, "f4efe4");
}

// --------------------------------------------------------------- Ramen
// Broth, noodles and what lies on top, in the order of the menu.
export const soups = ["b5692c", "d08a3c", "e6bf6a", "c4502a", "efd9ab", "c79a3f"];
export function ramenBowl(c: Clay) {
  c.lathe(
    "2b2a2e",
    0,
    bowl.h / 2,
    0,
    bowl.r * 2,
    bowl.h,
    bowl.r * 2,
    along([
      [0.44, -1],
      [0.46, -0.84],
      [0.72, -0.58],
      [0.92, 0],
      [1, 1],
      [0.955, 1.02],
      [0.9, 0.4],
      [0.8, -0.1],
      [0.5, -0.62],
      [0, -0.7],
    ]),
    {
      sides: 36,
      rings: 30,
      shade: 0.08,
      paint: (v) => (v > 0.8 ? ["c9483a", 1.05] : v < -0.5 ? ["1f1e22", 1] : ["2f2e33", 1.05]),
    },
  );
}
export function ramenSoup(c: Clay, kind: number) {
  c.lathe(soups[kind], 0, 0, 0, 0.318, 0.004, 0.318, along([[1, 0], [0.55, 1], [0, 1]]), {
    sides: 32,
    rings: 8,
    shade: 0,
  });
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 0.05 + 0.095 * ((i * 0.37) % 1);
    c.ball(
      kind === 3 ? "e23a1c" : ["f6d58c", "ffe9b8"][i % 2],
      Math.cos(a) * r,
      0.004,
      Math.sin(a) * r,
      0.016,
      0.005,
      0.014,
    );
  }
}
// Each topping is one mesh, so that they disappear one after the other.
export function toppings(kind: number): [P3, (c: Clay) => void][] {
  const chicken = (c: Clay) => {
    for (let i = 0; i < 3; i++)
      c.box(i === 1 ? "e8c08a" : "deb074", 0.004 * i, 0.012 * i, -0.022 + i * 0.022, 0.085, 0.014, 0.05, {
        pitch: -0.35,
        soft: 0.004,
      });
    c.box("9a5a2c", 0, 0.03, 0.03, 0.086, 0.006, 0.05, { pitch: -0.35, soft: 0 });
  };
  const egg = (c: Clay) => {
    for (const s of [-1, 1]) {
      c.ball("fff8ea", s * 0.03, 0, 0, 0.056, 0.036, 0.072, { sides: 16, rings: 9 });
      c.ball("f59a26", s * 0.03, 0.0125, 0, 0.031, 0.016, 0.036, { sides: 14, rings: 7 });
    }
  };
  const nori = (c: Clay) => {
    for (const s of [0, 1])
      c.box("1f3a2c", 0.012 * s, 0.03, 0.03 * s, 0.1, 0.12, 0.004, { pitch: 0.35, yaw: 0.3 * s, soft: 0 });
  };
  const onions = (c: Clay) => {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = 0.035 * Math.sqrt(i / 16);
      c.lathe(i % 3 ? "7fbf4a" : "d5ecb0", Math.cos(a) * r, 0.004 + 0.002 * (i % 3), Math.sin(a) * r, 0.016, 0.008, 0.016, along([[0.5, 1], [1, 1], [1, -1], [0.5, -1]]), {
        sides: 9,
        rings: 6,
        pitch: 0.4 * Math.sin(i * 3),
      });
    }
  };
  const corn = (c: Clay) => {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4,
        r = 0.036 * Math.sqrt(i / 22);
      c.ball(i % 4 ? "f9cf3f" : "ffe27a", Math.cos(a) * r, 0.006 + 0.004 * (i % 2), Math.sin(a) * r, 0.014, 0.012, 0.012);
    }
  };
  const mince = (c: Clay) => {
    for (let i = 0; i < 20; i++) {
      const a = i * 2.4,
        r = 0.045 * Math.sqrt(i / 20);
      c.ball(["7a3d1e", "95502a", "633016"][i % 3], Math.cos(a) * r, 0.006 + 0.007 * (1 - r / 0.045), Math.sin(a) * r, 0.022, 0.017, 0.02);
    }
  };
  const tofu = (c: Clay) => {
    for (let i = 0; i < 4; i++)
      c.box("fbf0d8", -0.022 + 0.044 * (i % 2), 0.008, -0.022 + 0.044 * (i >> 1), 0.036, 0.034, 0.036, { yaw: i * 0.5, soft: 0.006 });
  };
  const greens = (c: Clay) => {
    for (let i = 0; i < 4; i++) leaf(c, [0, 0.004, 0], -0.7 + i * 0.45, 0.085, i % 2, 0.35);
    c.ball("eef4d8", 0, 0.006, -0.012, 0.04, 0.02, 0.05);
  };
  const mushrooms = (c: Clay) => {
    for (const s of [-1, 0, 1]) c.ball("8a5a3a", s * 0.032, 0.012, 0.012 * s * s, 0.044, 0.024, 0.04, { sides: 12, rings: 7 });
  };
  const lemon = (c: Clay) => {
    for (const s of [-1, 1])
      c.lathe("f6dc4e", s * 0.022, 0.01, 0, 0.06, 0.006, 0.06, along([[0, -1], [1, -1], [1, 1], [0, 1]]), {
        sides: 18,
        rings: 6,
        roll: s * 0.2,
        paint: (_, a) => [Math.sin(a * 8) > 0.6 ? "fff6c4" : "f6dc4e", 1.04],
      });
  };
  // The fish cake with its pink swirl.
  const swirl = (c: Clay) => {
    c.lathe("fff6f0", 0, 0.008, 0, 0.058, 0.01, 0.058, along([[0, -1], [1, -1], [1, 1], [0, 1]]), { sides: 20, rings: 6 });
    c.sweep(
      (t) => [Math.cos(t * 11) * 0.019 * t, 0.0145, Math.sin(t * 11) * 0.019 * t],
      () => [0.0026, 0.0026],
      () => ["f0708c", 1],
      { ref: [0, 1, 0], rings: 34, sides: 5 },
    );
  };
  const crisp = (c: Clay) => {
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4,
        r = 0.04 * Math.sqrt(i / 18);
      c.ball(i % 2 ? "b8742c" : "d99a48", Math.cos(a) * r, 0.007, Math.sin(a) * r, 0.022, 0.008, 0.008, { yaw: a });
    }
  };
  const list = [
    [chicken, onions, egg, nori, swirl],
    [chicken, corn, egg, greens, onions],
    [chicken, lemon, onions, nori, egg],
    [mince, greens, egg, onions, corn],
    [chicken, crisp, egg, nori, onions],
    [tofu, mushrooms, corn, greens, onions],
  ][kind];
  const spots: P3[] = [
    [-0.055, 0.112, 0.055],
    [0.062, 0.108, -0.005],
    [0.03, 0.112, 0.075],
    [-0.03, 0.108, 0.115],
    [-0.075, 0.106, -0.03],
  ];
  return list.map((draw, i) => [spots[i], draw]);
}
