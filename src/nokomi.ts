import type { Scene } from "@babylonjs/core/scene";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { dice, type Clay, type P3 } from "./clay";
import { grotesk, signPainter, words, type Brush } from "./cafe";
import { parlour } from "./parlour";
import { corner } from "./sites";
import { bank } from "./land";

// Ramen restaurant on a street corner in Düsseldorf. The entrance cuts the
// corner, rough stone blocks below, pale brick and a slate roof above.
const { west, east, south, north, cut, door } = corner;
const floor = bank(6, 87);
const stone = ["bdb5a4", "b3ab9b", "c7bfae", "b8b1a3", "aca595"],
  plain = "b5ad9d",
  pale = "d6cfbf",
  plinth = ["8d97a5", "98a1ae", "838d9b"],
  brick = "dcbba6",
  joint = "c7a08c",
  cream = "f6f1e6",
  lining = "b9b7b2",
  blue = "24548b",
  deep = "1d4377",
  orange = "f39a3d",
  pine = ["d98d4b", "e39c5a", "cf8242"],
  green = "24604a",
  slate = ["3f5f7f", "4a6c8c", "375573", "56789a"],
  wood = ["b27c52", "c08a5c", "a87249", "c5915c"],
  dark = "4b2d23";
// Storeys.
const shop = 3.9,
  first = 4.34,
  eaves = 7.1;

export type Hole = { from: number; to: number; low: number; high: number };
export type Edge = { a: [number, number]; dir: [number, number]; long: number };
const edge = (a: [number, number], b: [number, number]): Edge => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return { a, dir: [(b[0] - a[0]) / long, (b[1] - a[1]) / long], long };
};
// Seen from outside, u runs to the right along each wall and v towards you.
const S = edge([west + cut, south], [east, south]),
  D = edge([west, south + cut], [west + cut, south]),
  W = edge([west, north], [west, south + cut]),
  E = edge([east, south], [east, north]),
  N = edge([east, north], [west, north]);
const walls = [W, D, S, E, N];
const out = (e: Edge): [number, number] => [e.dir[1], -e.dir[0]];
const yawOf = (e: Edge) => Math.atan2(-e.dir[1], e.dir[0]);
const at = (e: Edge, u: number, y: number, v: number): P3 => {
  const n = out(e);
  return [
    e.a[0] + e.dir[0] * u + n[0] * v,
    floor + y,
    e.a[1] + e.dir[1] * u + n[1] * v,
  ];
};
const middle = D.long / 2;
const front: Hole = { from: 1.1, to: 3.7, low: 0.78, high: 2.95 };
const house: Hole = { from: 4.4, to: 5.15, low: 0, high: 2.7 };
const sideWindows: Hole[] = [
  { from: 0.5, to: 1.7, low: 1.0, high: 2.95 },
  { from: 2.5, to: 4.6, low: 1.0, high: 2.95 },
];
const arch: Hole = {
  from: middle - door / 2,
  to: middle + door / 2,
  low: 0,
  high: 2.6,
};
const spring = 2.02;
const eastWindows: Hole[] = [
  { from: 1.3, to: 3.1, low: 1.2, high: 2.95 },
  { from: 4.9, to: 6.7, low: 1.2, high: 2.95 },
];
const northWindows: Hole[] = [
  { from: 1.2, to: 2.7, low: 1.1, high: 2.8 },
  { from: 5.3, to: 6.8, low: 1.1, high: 2.8 },
];
const holes = new Map<Edge, Hole[]>([
  [S, [front, house]],
  [D, [arch]],
  [W, sideWindows],
  [E, eastWindows],
  [N, northWindows],
]);
// The corner points, moved outwards by d.
function ring(d: number, y: number): P3[] {
  return walls.map((e, i) => {
    const n = out(walls[(i + walls.length - 1) % walls.length]),
      m = out(e),
      k = d / (1 + n[0] * m[0] + n[1] * m[1]);
    return [e.a[0] + (n[0] + m[0]) * k, floor + y, e.a[1] + (n[1] + m[1]) * k];
  });
}
// Left end of a row inside the room, clear of the cut corner.
const start = (z: number, gap = 0.14) =>
  Math.max(west + gap, west + cut + south + gap * 1.5 - z);

export function nokomi(c: Clay) {
  const put = (
    e: Edge,
    color: string,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    d: number,
    options: Parameters<Clay["box"]>[7] = {},
  ) => {
    const [x, h0, z] = at(e, u, y, v);
    c.box(color, x, h0, z, w, h, d, { soft: 0.025, ...options, yaw: yawOf(e) });
  };
  const line = (
    color: string,
    y: number,
    h: number,
    v: number,
    d: number,
    soft = 0.025,
  ) => {
    for (const e of walls) {
      // Neighbouring pieces meet beyond the corner.
      const more = (v + d / 2) * (e === D ? 0.41 : 1);
      const less = e === W || e === S ? (v + d / 2) * 0.41 : more;
      const a = e === S ? less : more,
        b = e === W ? less : more;
      put(e, color, (e.long + b - a) / 2, y, v, e.long + a + b, h, d, { soft });
    }
  };
  shell();
  masonry();
  cornices();
  entrance();
  windows();
  upstairs();
  attic();
  hanging();
  terrace();
  c.near(() => {
    inside();
    counter();
    for (const [e, u, y] of [
      [D, middle, 3.7],
      [S, (front.from + front.to) / 2, 3.42],
      [S, (house.from + house.to) / 2, 3.42],
      [W, 1.1, 3.42],
      [W, 3.55, 3.42],
      [E, 2.2, 3.42],
      [E, 5.8, 3.42],
    ] as const)
      face(e, u, y);
  });

  // Bare walls with real openings. Warm plaster on the inside.
  function shell() {
    for (const e of walls) {
      const open = [...holes.get(e)!].sort((a, b) => a.from - b.from);
      for (const [color, v, solid] of [
        [plain, 0.06, false],
        [lining, -0.06, true],
      ] as const) {
        const top = solid ? 3.3 : shop;
        let u = 0;
        const gaps = open.filter((h) => !solid || (h !== house && e !== N));
        for (const h of gaps) {
          if (h.from > u)
            put(e, color, (u + h.from) / 2, top / 2, v, h.from - u, top, 0.12, {
              soft: 0,
            });
          const mid = (h.from + h.to) / 2,
            w = h.to - h.from;
          if (h.low)
            put(e, color, mid, h.low / 2, v, w, h.low, 0.12, { soft: 0 });
          put(e, color, mid, (h.high + top) / 2, v, w, top - h.high, 0.12, {
            soft: 0,
          });
          u = h.to;
        }
        put(e, color, (u + e.long) / 2, top / 2, v, e.long - u, top, 0.12, {
          soft: 0,
        });
      }
    }
  }

  // Rough blocks in a running bond over a bluish plinth.
  function masonry() {
    const rand = dice(6, 87, 4);
    const course = 0.42,
      block = 0.88,
      gap = 0.035;
    for (const e of walls)
      for (let row = -1; row < 8; row++) {
        const base = row < 0,
          low = base ? 0 : 0.54 + row * course,
          high = base ? 0.54 : low + course,
          y = (low + high) / 2;
        const solid: [number, number][] = [];
        let u = 0;
        for (const h of [...holes.get(e)!].sort((a, b) => a.from - b.from))
          if (h.low < high - 0.1 && h.high > low + 0.1) {
            solid.push([u, h.from]);
            u = h.to;
          }
        solid.push([u, e.long]);
        for (const [a, b] of solid) {
          if (b - a < 0.05) continue;
          const cuts = [a];
          for (
            let g = ((((row % 2) + 2) % 2) * block) / 2;
            g < b;
            g += base ? block * 1.4 : block
          )
            if (g > a + 0.24 && g < b - 0.24) cuts.push(g);
          cuts.push(b);
          for (let i = 1; i < cuts.length; i++) {
            const w = cuts[i] - cuts[i - 1];
            const set = base ? plinth : stone;
            put(
              e,
              set[Math.floor(rand() * set.length)],
              (cuts[i] + cuts[i - 1]) / 2,
              y,
              base ? 0.18 : 0.15 + rand() * 0.018,
              w - gap,
              high - low - gap,
              base ? 0.14 : 0.11,
              { soft: base ? 0.03 : 0.05 },
            );
          }
        }
      }
    // Rounded stones where the walls meet.
    for (const p of ring(0.1, 0)) {
      c.box(plinth[0], p[0], floor + 0.27, p[2], 0.2, 0.53, 0.2);
      for (let i = 0; i < 8; i++)
        c.box(
          stone[i % 5],
          p[0],
          floor + 0.75 + i * 0.42,
          p[2],
          0.19,
          0.39,
          0.19,
          { soft: 0.05 },
        );
    }
  }

  function cornices() {
    line(pale, shop + 0.03, 0.12, 0.14, 0.26);
    line(plain, shop + 0.15, 0.13, 0.12, 0.24);
    line(pale, shop + 0.28, 0.13, 0.22, 0.46);
    line(cream, shop + 0.39, 0.09, 0.26, 0.56);
    line(pale, eaves + 0.02, 0.14, 0.12, 0.26);
    line(plain, eaves + 0.16, 0.16, 0.12, 0.24);
    line(cream, eaves + 0.3, 0.14, 0.26, 0.56);
    c.near(() => {
      for (const e of walls)
        for (const [y, step, w, d] of [
          [shop + 0.16, 0.2, 0.1, 0.12],
          [eaves + 0.15, 0.42, 0.14, 0.26],
        ])
          for (let u = step / 2; u < e.long; u += step)
            put(e, pale, u, y, 0.24 + d / 2, w, 0.12, d, { soft: 0 });
    });
  }

  function entrance() {
    const half = door / 2;
    // Rounded head of the doorway, built up from narrow pieces.
    const curve = (u: number) =>
      spring +
      (arch.high - spring) * Math.sqrt(Math.max(0, 1 - (u / half) ** 2));
    const n = 48;
    for (let i = 0; i < n; i++) {
      const u = -half + ((i + 0.5) * door) / n,
        low = curve(u);
      put(
        D,
        plain,
        middle + u,
        (low + arch.high + 0.04) / 2,
        0,
        door / n + 0.004,
        arch.high + 0.04 - low,
        0.24,
        { soft: 0 },
      );
    }
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI,
        rx = half + 0.1,
        ry = arch.high - spring + 0.12;
      put(
        D,
        i === 5 ? cream : stone[i % 5],
        middle - Math.cos(a) * rx,
        spring + Math.sin(a) * ry,
        i === 5 ? 0.24 : 0.2,
        0.3,
        i === 5 ? 0.34 : 0.27,
        i === 5 ? 0.24 : 0.18,
        {
          soft: 0.045,
          roll: Math.PI / 2 - Math.atan2(Math.sin(a) * rx, Math.cos(a) * ry),
        },
      );
    }
    // Two worn steps, kept so low that nobody sinks into them.
    put(D, "9a9da0", middle, 0.017, 0.5, door + 0.75, 0.035, 0.76, { soft: 0 });
    put(D, "adb0b1", middle, 0.03, 0.3, door + 0.4, 0.06, 0.5, { soft: 0 });
    // The white door stands open, folded back into the room.
    const hinge = at(D, arch.from + 0.05, 0, -0.14),
      n0 = out(D);
    const leaf = (
      color: string,
      k: number,
      y: number,
      w: number,
      h: number,
      d = 0.05,
    ) =>
      c.box(
        color,
        hinge[0] - n0[0] * k,
        floor + y,
        hinge[2] - n0[1] * k,
        w,
        h,
        d,
        { yaw: yawOf(D) + Math.PI / 2, soft: 0.015 },
      );
    leaf(cream, 0.42, 0.42, 0.8, 0.74);
    leaf(cream, 0.42, 1.98, 0.8, 0.1);
    for (const k of [0.06, 0.78]) leaf(cream, k, 1.4, 0.1, 1.26);
    leaf("6e3925", 0.7, 1.05, 0.05, 0.5, 0.13);
    // Glass case with the menu, right beside the door.
    const u = arch.to + 0.45;
    put(D, "2f3d4c", u, 1.45, 0.27, 0.64, 0.98, 0.16, { soft: 0.03 });
    put(D, "3f5266", u, 1.98, 0.3, 0.74, 0.1, 0.26, { soft: 0.03 });
    // Board for the name.
    put(D, deep, middle, 3.17, 0.27, 3.3, 0.68, 0.12, { soft: 0.03 });
  }

  function windows() {
    const frame = (e: Edge, h: Hole, bars: number[], transom?: number) => {
      const mid = (h.from + h.to) / 2,
        w = h.to - h.from,
        tall = h.high - h.low;
      for (const u of [h.from + 0.045, h.to - 0.045, ...bars])
        put(e, cream, u, (h.low + h.high) / 2, 0.05, 0.09, tall, 0.12);
      for (const y of [
        h.low + 0.045,
        h.high - 0.045,
        ...(transom ? [transom] : []),
      ])
        put(e, cream, mid, y, 0.05, w, 0.09, 0.12);
      put(e, plinth[1], mid, h.low - 0.04, 0.2, w + 0.16, 0.1, 0.24);
      put(e, pale, mid, h.high + 0.12, 0.19, w + 0.2, 0.2, 0.16);
      if (e !== N) put(e, "ae7244", mid, h.low + 0.01, -0.12, w, 0.05, 0.2);
    };
    frame(S, front, [], 2.36);
    frame(W, sideWindows[0], [], 2.36);
    frame(W, sideWindows[1], [], 2.36);
    for (const h of eastWindows) frame(E, h, [(h.from + h.to) / 2], 2.36);
    // Towards the market the panes are half covered with blue cloth.
    for (const h of northWindows) {
      const mid = (h.from + h.to) / 2,
        w = h.to - h.from;
      put(N, "35505c", mid, (h.low + h.high) / 2, 0, w, h.high - h.low, 0.06, {
        soft: 0,
      });
      for (let i = 0; i < 4; i++)
        put(
          N,
          i % 2 ? cream : blue,
          h.from + ((i + 0.5) * w) / 4,
          h.high - 0.42,
          0.045,
          w / 4 - 0.02,
          0.7,
          0.03,
          { soft: 0 },
        );
      frame(N, h, [mid]);
    }
    // Dark house door in the recess next to the shop window.
    const mid = (house.from + house.to) / 2;
    put(S, "3a2c2a", mid, 1.35, 0.01, house.to - house.from, 2.7, 0.06, {
      soft: 0,
    });
    for (const y of [0.62, 1.55])
      put(S, "55413b", mid, y, 0.05, 0.5, 0.72, 0.04);
    put(S, "7e97a0", mid, 2.36, 0.05, 0.56, 0.42, 0.03, { soft: 0 });
    put(S, "e8b05d", house.from + 0.13, 1.1, 0.09, 0.05, 0.16, 0.06);
  }

  // Pale brick, tall windows with hoods and the stone balustrade.
  function upstairs() {
    const tall = eaves - first;
    for (const e of walls)
      put(e, brick, e.long / 2, first + tall / 2, 0, e.long, tall, 0.24, {
        soft: 0,
      });
    for (const p of ring(0.03, 0))
      for (let i = 0; i < 7; i++)
        c.box(
          i % 2 ? pale : stone[2],
          p[0],
          floor + first + 0.2 + i * 0.395,
          p[2],
          0.42,
          0.37,
          0.42,
          { soft: 0.04 },
        );
    c.near(() => {
      const rand = dice(3, 84, 8);
      for (const e of walls) {
        for (let y = first + 0.22; y < eaves; y += 0.2)
          put(e, joint, e.long / 2, y, 0.121, e.long, 0.018, 0.02, { soft: 0 });
        for (let i = 0; i < e.long * 7; i++)
          put(
            e,
            ["d3ac96", "e6c9b6", "cfa58f"][Math.floor(rand() * 3)],
            0.2 + rand() * (e.long - 0.4),
            first + 0.32 + 0.2 * Math.floor(rand() * 12),
            0.124,
            0.3,
            0.17,
            0.02,
            { soft: 0 },
          );
      }
    });
    const rows = new Map<Edge, number[]>([
      [S, [1.15, 2.75, 4.35]],
      [D, [middle]],
      [W, [1.05, 2.65, 4.25]],
      [E, [1.4, 4, 6.6]],
      [N, [1.4, 4, 6.6]],
    ]);
    for (const [e, list] of rows)
      list.forEach((u, i) => {
        const w = 0.92,
          low = first + 0.42,
          high = 6.42,
          y = (low + high) / 2,
          h = high - low;
        put(e, pale, u, y + 0.02, 0.14, w + 0.34, h + 0.26, 0.12, {
          soft: 0.03,
        });
        put(
          e,
          (i + list.length) % 3 ? "4f8f97" : "ffcf76",
          u,
          y,
          0.19,
          w,
          h,
          0.05,
          {
            soft: 0,
          },
        );
        for (const s of [-1, 0, 1])
          put(e, cream, u + (s * (w - 0.06)) / 2, y, 0.23, 0.07, h, 0.06);
        for (const k of [low + 0.03, high - 0.5, high - 0.03])
          put(e, cream, u, k, 0.23, w, 0.07, 0.06);
        put(e, cream, u, high + 0.22, 0.25, w + 0.5, 0.11, 0.3);
        for (const s of [-1, 1]) {
          put(e, pale, u + s * 0.5, high + 0.08, 0.22, 0.13, 0.2, 0.2);
          // Low gable above the window.
          put(e, cream, u + s * 0.31, high + 0.37, 0.22, 0.72, 0.08, 0.2, {
            roll: -s * 0.33,
          });
        }
        put(e, pale, u, high + 0.33, 0.18, 0.7, 0.14, 0.12);
      });
    for (const e of [W, D, S]) {
      const n = Math.round(e.long / 0.9);
      for (let i = 0; i <= n; i++)
        put(e, pale, (i * e.long) / n, first + 0.33, 0.36, 0.2, 0.62, 0.2);
      put(e, cream, e.long / 2, first + 0.64, 0.36, e.long + 0.28, 0.1, 0.25);
      c.near(() => {
        for (let i = 0; i < n; i++)
          for (let k = 1; k < 5; k++) {
            const [x, y, z] = at(
              e,
              ((i + k / 5) * e.long) / n,
              first + 0.32,
              0.36,
            );
            c.ball(cream, x, y - 0.12, z, 0.13, 0.3, 0.13, {
              sides: 6,
              rings: 4,
            });
            c.ball(cream, x, y + 0.14, z, 0.09, 0.32, 0.09, {
              sides: 6,
              rings: 4,
            });
          }
      });
    }
  }

  // Steep slate slopes with dormers and a flat cap.
  function attic() {
    const low = ring(0.5, eaves + 0.36),
      high = ring(-1.05, eaves + 2.1),
      top = ring(-3.1, eaves + 2.75);
    walls.forEach((_, i) => {
      const j = (i + 1) % walls.length;
      c.tiles(slate, low[i], low[j], high[i], high[j], {
        length: 0.36,
        width: 0.34,
        lift: 0.06,
      });
      c.tiles(slate, high[i], high[j], top[i], top[j], {
        length: 0.5,
        width: 0.42,
        lift: 0.06,
      });
      c.beam("5d7b96", low[i], high[i], 0.17, 0.12);
      c.beam("8ba3b5", high[i], high[j], 0.17, 0.15);
      c.beam("5d7b96", high[i], top[i], 0.14, 0.1);
    });
    c.face(
      slate[0],
      top.map(([x, y, z]): P3 => [x, y + 0.03, z]),
      [0, 1, 0],
    );
    for (const [e, u] of [
      [D, middle],
      [S, 1.5],
      [S, 3.9],
      [W, 1.5],
      [W, 3.9],
      [E, 2.4],
      [E, 5.6],
      [N, 2.4],
      [N, 5.6],
    ] as const) {
      const y = eaves + 1.12;
      put(e, pale, u, y, -0.32, 1.02, 1.22, 0.9, { soft: 0.03 });
      put(e, "4f8f97", u, y - 0.02, 0.14, 0.66, 0.86, 0.05, { soft: 0 });
      put(e, cream, u, y - 0.02, 0.17, 0.06, 0.86, 0.05);
      put(e, cream, u, y + 0.12, 0.17, 0.66, 0.06, 0.05);
      for (const s of [-1, 1])
        put(e, slate[1], u + s * 0.31, y + 0.74, -0.28, 0.78, 0.1, 1.12, {
          roll: -s * 0.42,
        });
      put(e, cream, u, y + 0.62, 0.15, 1.0, 0.09, 0.1);
    }
    for (const [x, z] of [
      [8.3, 88.6],
      [4.6, 89.2],
    ]) {
      c.box("b9674a", x, floor + eaves + 2.75, z, 0.6, 1.5, 0.9);
      c.box(pale, x, floor + eaves + 3.52, z, 0.76, 0.12, 1.06);
      for (const s of [-1, 1])
        c.box(
          "c97b58",
          x,
          floor + eaves + 3.68,
          z + s * 0.22,
          0.24,
          0.26,
          0.24,
        );
    }
  }

  // Small stone heads that watch over door and windows.
  function face(e: Edge, u: number, y: number) {
    const dab = (
      color: string,
      du: number,
      dy: number,
      v: number,
      w: number,
      h: number,
      d: number,
    ) => {
      const [x, h0, z] = at(e, u + du, y + dy, v);
      c.ball(color, x, h0, z, w, h, d, { yaw: yawOf(e), sides: 8, rings: 5 });
    };
    put(e, pale, u, y - 0.02, 0.2, 0.36, 0.5, 0.14, { soft: 0.04 });
    dab(cream, 0, 0, 0.32, 0.27, 0.35, 0.24);
    dab(cream, 0, -0.03, 0.44, 0.055, 0.1, 0.07);
    for (const s of [-1, 1]) {
      dab("9a9384", s * 0.06, 0.03, 0.428, 0.055, 0.03, 0.03);
      dab(pale, s * 0.06, 0.065, 0.425, 0.08, 0.025, 0.04);
      for (let i = 0; i < 3; i++)
        dab(
          pale,
          s * (0.13 + i * 0.012),
          0.08 - i * 0.09,
          0.3,
          0.11,
          0.11,
          0.14,
        );
    }
    dab("a89f8e", 0, -0.105, 0.42, 0.085, 0.025, 0.04);
    for (let i = -2; i <= 2; i++)
      dab(pale, i * 0.055, 0.16 - Math.abs(i) * 0.018, 0.34, 0.1, 0.1, 0.14);
  }

  // Projecting signs. Their painted faces follow in nokomiSigns().
  function hanging() {
    for (const { e, u, y, v, size } of plates) {
      const p = at(e, u, y, v),
        n = out(e),
        r = size / 2 / Math.cos(Math.PI / 8);
      for (let i = 0; i < 8; i++) {
        const [a, b] = [i, i + 1].map((k): P3 => {
          const t = ((k + 0.5) * Math.PI) / 4;
          return [
            p[0] + n[0] * Math.cos(t) * r,
            p[1] + Math.sin(t) * r,
            p[2] + n[1] * Math.cos(t) * r,
          ];
        });
        c.beam(cream, a, b, 0.17, 0.05);
      }
      for (const s of [-0.18, 0.18])
        c.beam(
          "2f3338",
          at(e, u, y + s, 0.1),
          at(e, u, y + s, v - size / 2),
          0.05,
        );
    }
    // Backing of the street sign.
    put(S, cream, street.u, street.y, 0.235, 1.02, 0.29, 0.03, { soft: 0 });
    put(S, cream, street.u, street.y - 0.26, 0.235, 0.42, 0.18, 0.03, {
      soft: 0,
    });
  }

  // Beer tables on the pavement and a dark parasol on the long side.
  function terrace() {
    const slab = (
      x: number,
      z: number,
      long: number,
      wide: number,
      h: number,
      alongX: boolean,
    ) => {
      const n = wide > 0.4 ? 4 : 2;
      for (let i = 0; i < n; i++) {
        const o = ((i + 0.5) / n - 0.5) * wide;
        c.box(
          pine[i % 3],
          x + (alongX ? 0 : o),
          floor + h - 0.02,
          z + (alongX ? o : 0),
          alongX ? long : wide / n - 0.012,
          0.04,
          alongX ? wide / n - 0.012 : long,
          { soft: 0 },
        );
      }
      for (const s of [-1, 1]) {
        const k = s * (long / 2 - 0.2);
        const foot = (t: number, y: number, lean = 0): P3 =>
          alongX
            ? [x + k + lean, floor + y, z + t]
            : [x + t, floor + y, z + k + lean];
        const w = wide / 2 - 0.05;
        for (const t of [-w, w])
          c.beam(green, foot(t, 0), foot(t, h - 0.03), 0.04);
        c.beam(green, foot(-w, 0.16), foot(w, 0.16), 0.035);
        c.beam(green, foot(0, 0.17), foot(0, h - 0.04, -s * 0.24), 0.03);
      }
    };
    for (const { x, z, long, alongX, benches } of corner.tables) {
      slab(x, z, long, alongX ? 0.56 : 0.5, 0.76, alongX);
      for (const o of benches)
        slab(
          x + (alongX ? 0 : o),
          z + (alongX ? o : 0),
          long,
          0.26,
          0.46,
          alongX,
        );
    }
    c.near(() => {
      // Leftovers of a good lunch.
      for (const [x, z, kind] of [
        [5.65, 81.7, 0],
        [6.35, 81.86, 1],
        [7.6, 81.7, 1],
        [1.36, 87.7, 0],
      ]) {
        bowl(x, floor + 0.76, z, 0.3, kind ? blue : "c9483a");
        c.beam(
          "8a5a35",
          [x + 0.2, floor + 0.775, z - 0.12],
          [x + 0.24, floor + 0.775, z + 0.14],
          0.014,
        );
      }
      for (const [x, z] of [
        [6.05, 81.62],
        [8.05, 81.84],
        [1.3, 88.5],
      ])
        c.lathe("8fc3a4", x, floor + 0.85, z, 0.075, 0.17, 0.075, (t) => [
          t < 0.05 || t > 0.97 ? 0 : 1,
          t * 2 - 1,
        ]);
    });
    const { x, z, half, low, high } = parasol;
    c.beam("b98a5a", [x, floor, z], [x, floor + high + 0.05, z], 0.055);
    c.box("6b6f72", x, floor + 0.05, z, 0.42, 0.1, 0.42);
    const tip: P3 = [x, floor + high, z];
    const p = (s: number, t: number, y = low): P3 => [
      x + s * half,
      floor + y,
      z + t * half,
    ];
    for (const [a, b, n] of [
      [p(-1, -1), p(1, -1), [0, 1, -0.4]],
      [p(1, -1), p(1, 1), [0.4, 1, 0]],
      [p(1, 1), p(-1, 1), [0, 1, 0.4]],
      [p(-1, 1), p(-1, -1), [-0.4, 1, 0]],
    ] as [P3, P3, P3][]) {
      c.face("3b3748", [a, b, tip], n);
      c.face("2c2937", [a, tip, b], [0, -1, 0]);
      c.beam("4a4559", a, tip, 0.035);
    }
    for (const s of [-1, 1]) {
      c.box(
        "3b3748",
        x + s * half,
        floor + low - 0.09,
        z,
        0.025,
        0.2,
        half * 2,
        {
          soft: 0,
        },
      );
      c.box(
        "3b3748",
        x,
        floor + low - 0.09,
        z + s * half,
        half * 2,
        0.2,
        0.025,
        {
          soft: 0,
        },
      );
    }
    c.ball("3b3748", x, floor + high + 0.05, z, 0.1, 0.12, 0.1, {
      sides: 8,
      rings: 5,
    });
  }

  function bowl(x: number, y: number, z: number, w: number, color: string) {
    c.lathe(
      color,
      x,
      y + w * 0.24,
      z,
      w,
      w * 0.48,
      w,
      (t) => [
        t < 0.1 ? 0.45 * (t / 0.1) : t > 0.94 ? 0.86 : 0.45 + 0.55 * t ** 0.6,
        t * 2 - 1,
      ],
      { sides: 16, rings: 7 },
    );
    c.ball("f2c46a", x, y + w * 0.44, z, w * 0.86, w * 0.1, w * 0.86, {
      sides: 14,
    });
    c.ball(
      "fff4dc",
      x + w * 0.16,
      y + w * 0.5,
      z,
      w * 0.24,
      w * 0.1,
      w * 0.24,
      { sides: 8, rings: 5 },
    );
    c.ball(
      "ff9c35",
      x + w * 0.16,
      y + w * 0.54,
      z,
      w * 0.12,
      w * 0.07,
      w * 0.12,
      { sides: 8, rings: 5 },
    );
    c.ball(
      "4f8c3f",
      x - w * 0.16,
      y + w * 0.5,
      z + w * 0.12,
      w * 0.26,
      w * 0.1,
      w * 0.16,
      { sides: 8, rings: 5 },
    );
    c.ball(
      "b5694a",
      x - w * 0.1,
      y + w * 0.5,
      z - w * 0.15,
      w * 0.34,
      w * 0.09,
      w * 0.2,
      { sides: 8, rings: 5 },
    );
  }

  function inside() {
    // Large dark floor slabs and an anthracite ceiling follow the cut corner.
    const slabs = ["4a4d52", "505359", "45484d", "4d5055"];
    for (let z = south + 0.2; z < north - 0.1; z += 0.39) {
      const to = east - 0.12,
        low = Math.max(start(z + 0.19, 0), start(z - 0.19, 0)),
        i = Math.round((z - south) / 0.39);
      const n = 9;
      for (let k = 0; k < n; k++)
        c.box(
          slabs[(k * 3 + i * 2 + ((k * i) % 3)) % 4],
          low + ((k + 0.5) * (to - low)) / n,
          floor + 0.045,
          z,
          (to - low) / n - 0.008,
          0.04,
          0.382,
          { soft: 0 },
        );
      // Dark joints, and thin strips so that the ceiling ends inside the wall.
      for (const dz of [-0.13, 0, 0.13]) {
        const edge = start(z + dz, 0);
        c.box(
          "33363b",
          (edge + to) / 2,
          floor + 0.03,
          z + dz,
          to - edge,
          0.04,
          0.131,
          { soft: 0 },
        );
        const from = start(z + dz + 0.065, 0.07);
        c.box(
          "34373d",
          (from + to) / 2,
          floor + 3.33,
          z + dz,
          to - from,
          0.06,
          0.131,
          {
            soft: 0,
          },
        );
      }
    }
    // Metal strip where the slabs end in the doorway.
    put(D, "3a3d42", middle, 0.035, -0.04, door, 0.07, 0.16, { soft: 0 });
    // Small spotlights and a square vent in the ceiling.
    for (const x of [3.4, 5.6, 7.8, 9.4])
      for (const z of [84.6, 86.4, 88.2, 90]) {
        if (x < start(z, 0.4)) continue;
        c.lathe(
          "1f2125",
          x,
          floor + 3.27,
          z,
          0.13,
          0.07,
          0.13,
          (t) => [t < 0.02 ? 0 : 1, t * 2 - 1],
          { sides: 12, rings: 3 },
        );
        c.ball("ffcf76", x, floor + 3.232, z, 0.09, 0.015, 0.09, {
          sides: 12,
          rings: 4,
        });
      }
    c.box("eeece6", 4.5, floor + 3.28, 87.4, 0.72, 0.05, 0.72, { soft: 0 });
    for (const k of [0.52, 0.32, 0.12])
      c.box("c9c7c1", 4.5, floor + 3.25, 87.4, k, 0.02, k, { soft: 0 });
    // Light ledge on top of the tiles.
    for (const e of [E, N])
      put(e, "d9d6cf", e.long / 2, 1.945, -0.145, e.long - 0.2, 0.035, 0.05, {
        soft: 0,
      });
    // Slatted radiator below the large window, dark ledge above it.
    const u = (sideWindows[1].from + sideWindows[1].to) / 2;
    put(W, "eceae4", u, 0.48, -0.21, 1.8, 0.6, 0.1, { soft: 0.02 });
    for (let i = 0; i < 24; i++)
      put(W, "d6d3cb", u - 0.86 + i * 0.075, 0.48, -0.265, 0.03, 0.52, 0.015, {
        soft: 0,
      });
    for (let i = 0; i < 18; i++)
      put(W, "f7f5ef", u - 0.85 + i * 0.1, 0.795, -0.21, 0.06, 0.03, 0.12, {
        soft: 0,
      });
    for (const h of sideWindows)
      put(
        W,
        "44474d",
        (h.from + h.to) / 2,
        0.985,
        -0.19,
        h.to - h.from + 0.14,
        0.045,
        0.2,
        { soft: 0.01 },
      );

    const top = floor + corner.top;
    for (const { x, z, w, d, chairs, alongX } of corner.small) {
      // Dark grey-brown wooden top on one black foot.
      const n = 5;
      for (let i = 0; i < n; i++)
        c.box(
          ["554941", "4d423b", "5b4f46"][i % 3],
          x + (alongX ? 0 : -w / 2 + ((i + 0.5) * w) / n),
          top - 0.022,
          z + (alongX ? -d / 2 + ((i + 0.5) * d) / n : 0),
          alongX ? w : w / n - 0.004,
          0.045,
          alongX ? d / n - 0.004 : d,
          { soft: 0 },
        );
      c.beam("202227", [x, floor + 0.06, z], [x, top - 0.04, z], 0.07);
      c.box("202227", x, floor + 0.075, z, 0.44, 0.025, 0.44, { soft: 0 });
      for (const o of chairs)
        chair(
          x + (alongX ? o : 0),
          z + (alongX ? 0 : o),
          alongX ? (o < 0 ? Math.PI / 2 : -Math.PI / 2) : o < 0 ? 0 : Math.PI,
        );
      // Soy sauce with a yellow label, chopsticks and a card with the code.
      const at = (a: number, b: number): [number, number] =>
        alongX ? [x + b, z + a] : [x + a, z + b];
      const edge = (alongX ? d : w) / 2 - 0.1;
      const [bx, bz] = at(-edge, 0.05);
      soy(bx, top + 0.002, bz);
      const [sx, sz] = at(-edge, -0.07);
      c.lathe(
        "2b2523",
        sx,
        top + 0.055,
        sz,
        0.075,
        0.11,
        0.075,
        (t) => [t < 0.02 ? 0 : t > 0.96 ? 0.86 : 1, t * 2 - 1],
        { sides: 12, rings: 6 },
      );
      for (let i = 0; i < 5; i++)
        c.beam(
          i % 2 ? "c9995e" : "b5503a",
          [
            sx + 0.012 * Math.cos(i * 2),
            top + 0.06,
            sz + 0.012 * Math.sin(i * 2),
          ],
          [
            sx + 0.03 * Math.cos(i * 2),
            top + 0.22,
            sz + 0.03 * Math.sin(i * 2),
          ],
          0.008,
        );
      const [cx, cz] = at(-edge, 0.17);
      c.box(
        "24548b",
        cx,
        top + 0.06,
        cz,
        alongX ? 0.09 : 0.012,
        0.12,
        alongX ? 0.012 : 0.09,
        { soft: 0 },
      );
      c.box(
        "fbf6ea",
        cx + (alongX ? 0 : 0.007),
        top + 0.065,
        cz + (alongX ? 0.007 : 0),
        alongX ? 0.07 : 0.004,
        0.07,
        alongX ? 0.004 : 0.07,
        { soft: 0 },
      );
    }
    // Wall between the rows, its tiles are in src/parlour.ts.
    {
      const { x, z, w, d, h } = corner.divider;
      c.box(lining, x, floor + h / 2, z, w - 0.02, h, d - 0.02, { soft: 0 });
      c.box("d9d6cf", x, floor + 1.945, z, w + 0.05, 0.035, d + 0.05, {
        soft: 0,
      });
    }
    lamps(2.95, 87.3, false);
    lamps(5.85, 87, false);
    lamps(9.2, 86.9, false);
    // Lit box with the greeting, sticking out between the windows.
    const sign = at(W, greeting.u, greeting.y, 0);
    c.box(
      "2a2b2f",
      sign[0] + 0.32,
      sign[1],
      sign[2],
      0.46,
      greeting.h + 0.06,
      0.13,
      { soft: 0.015 },
    );
    for (const s of [-1, 1])
      c.beam(
        "2a2b2f",
        [sign[0] + 0.1, sign[1] + s * 0.4, sign[2]],
        [sign[0] + 0.2, sign[1] + s * 0.4, sign[2]],
        0.035,
      );
    // White door with a small brass plate, next to it the extinguisher.
    const back = { u: 0.86 };
    put(N, "f1efe9", back.u, 1.05, -0.15, 0.86, 2.1, 0.06, { soft: 0.01 });
    for (const y of [0.55, 1.45])
      put(N, "e2dfd7", back.u, y, -0.185, 0.6, y < 1 ? 0.7 : 0.8, 0.015, {
        soft: 0,
      });
    for (const s of [-1, 1])
      put(N, "d9d6cf", back.u + s * 0.47, 1.07, -0.16, 0.08, 2.16, 0.08, {
        soft: 0,
      });
    put(N, "d9d6cf", back.u, 2.17, -0.16, 1.02, 0.08, 0.08, { soft: 0 });
    put(N, "cf9f45", back.u, 1.72, -0.2, 0.16, 0.09, 0.01, { soft: 0 });
    put(N, "b9bdc0", back.u + 0.34, 1.04, -0.215, 0.12, 0.03, 0.03, {
      soft: 0,
    });
    const [ex, , ez] = at(E, 4.05, 0, -0.24);
    c.lathe(
      "cf2f27",
      ex,
      floor + 0.62,
      ez,
      0.17,
      0.5,
      0.17,
      (t) => [
        t < 0.02 ? 0 : t < 0.8 ? 1 : Math.max(0.3, 1 - (t - 0.8) * 4),
        t * 2 - 1,
      ],
      { sides: 16, rings: 16 },
    );
    c.box("1f2024", ex, floor + 0.91, ez, 0.07, 0.07, 0.1, { soft: 0 });
    c.beam(
      "1f2024",
      [ex, floor + 0.9, ez + 0.05],
      [ex - 0.02, floor + 0.55, ez + 0.11],
      0.022,
    );
    c.box("fbf6ea", ex - 0.087, floor + 0.62, ez, 0.006, 0.16, 0.1, {
      soft: 0,
    });
    // Bare bulb on a wooden bracket.
    for (const [e, u, y] of [
      [N, 6.1, 2.95],
      [E, 0.7, 2.6],
    ] as const) {
      put(e, "9a6b3f", u, y, -0.15, 0.09, 0.26, 0.04, { soft: 0.01 });
      const p = at(e, u, y + 0.06, -0.15),
        q = at(e, u, y + 0.1, -0.36);
      c.beam("9a6b3f", p, q, 0.035);
      c.ball("ffcf76", q[0], q[1] - 0.09, q[2], 0.09, 0.12, 0.09, {
        sides: 12,
        rings: 8,
      });
    }
  }

  // Bent plywood on long, thin black legs. It looks along its heading.
  function chair(x: number, z: number, heading: number) {
    const sin = Math.sin(heading),
      cos = Math.cos(heading);
    const p = (side: number, y: number, ahead: number): P3 => [
      x + side * cos + ahead * sin,
      // Seat and back are as high as the tables ask for.
      floor + (y > 0.4 ? y + corner.top - 0.76 : y),
      z - side * sin + ahead * cos,
    ];
    const oak = "d3a468",
      edge = "b98548";
    // Rounded seat, slightly hollow.
    const seat = Array.from({ length: 7 }, (_, j) =>
      Array.from({ length: 9 }, (_, i): P3 => {
        const a = i / 4 - 1,
          b = j / 3 - 1,
          round = 1 - 0.13 * a * a * b * b;
        return p(
          a * 0.2 * round,
          0.49 - 0.012 * (1 - a * a) + (b > 0 ? -0.012 * b * b : 0.01 * b * b),
          b * 0.19 * round,
        );
      }),
    );
    c.sheet(
      seat,
      (i) => [i % 3 ? oak : "cb9a5c", 1.04],
      () => [0, 1, 0],
    );
    c.sheet(
      seat.map((row) => row.map(([a, b, d]): P3 => [a, b - 0.018, d])),
      () => [edge, 0.9],
      () => [0, -1, 0],
    );
    // The back wraps around her.
    for (const [lift, side] of [
      [0, 1],
      [0.016, -1],
    ]) {
      const rows = Array.from({ length: 6 }, (_, j) =>
        Array.from({ length: 11 }, (_, i): P3 => {
          const a = i / 5 - 1,
            b = j / 5,
            narrow = 0.205 * (1 - 0.16 * (2 * b - 1) ** 4);
          return p(
            a * narrow,
            0.7 + b * 0.2,
            -0.215 + 0.055 * a * a - 0.03 * b - lift,
          );
        }),
      );
      c.sheet(
        rows,
        (i) => [side > 0 ? (i % 4 ? oak : "cb9a5c") : edge, 1.02],
        () => [side * sin, 0, side * cos],
      );
    }
    const leg = "1d1f23";
    for (const s of [-1, 1]) {
      c.beam(leg, p(s * 0.17, 0.47, 0.14), p(s * 0.2, 0.05, 0.19), 0.02);
      c.beam(leg, p(s * 0.17, 0.47, -0.13), p(s * 0.2, 0.05, -0.2), 0.02);
      c.beam(leg, p(s * 0.17, 0.47, -0.13), p(s * 0.155, 0.68, -0.232), 0.018);
      c.beam(leg, p(s * 0.155, 0.68, -0.232), p(s * 0.15, 0.86, -0.258), 0.018);
      c.beam(leg, p(s * 0.17, 0.465, 0.14), p(s * 0.17, 0.465, -0.13), 0.018);
      // Rest for the feet all around.
      c.beam(leg, p(s * 0.187, 0.27, 0.167), p(s * 0.187, 0.27, -0.168), 0.016);
      c.beam(leg, p(-0.187, 0.27, s * 0.167), p(0.187, 0.27, s * 0.167), 0.016);
    }
  }
  function soy(x: number, y: number, z: number) {
    c.lathe(
      "2a1714",
      x,
      y + 0.075,
      z,
      0.062,
      0.15,
      0.062,
      (t) => [
        t < 0.03 ? 0.9 : t < 0.55 ? 1 : t < 0.78 ? 1 - (t - 0.55) * 2.6 : 0.4,
        t * 2 - 1,
      ],
      { sides: 14, rings: 16 },
    );
    c.lathe(
      "f2c230",
      x,
      y + 0.05,
      z,
      0.065,
      0.055,
      0.065,
      (t) => [1, t * 2 - 1],
      { sides: 14, rings: 2 },
    );
    c.lathe(
      "f2c230",
      x,
      y + 0.158,
      z,
      0.032,
      0.03,
      0.032,
      (t) => [t > 0.95 ? 0 : 1, t * 2 - 1],
      { sides: 10, rings: 4 },
    );
  }
  // Black bar with three lamps: wicker above, a wire cage below.
  function lamps(x: number, z: number, alongX: boolean) {
    const p = (k: number, y: number): P3 => [
      x + (alongX ? k : 0),
      floor + y,
      z + (alongX ? 0 : k),
    ];
    const black = "1d1f23";
    c.beam(black, p(-0.62, 2.86), p(0.62, 2.86), 0.03);
    for (const k of [-0.5, 0.5]) c.beam(black, p(k, 2.86), p(k, 3.31), 0.012);
    for (const k of [-0.5, 0, 0.5]) {
      const [lx, , lz] = p(k, 0),
        y = floor + 2.52;
      c.beam(black, [lx, y + 0.13, lz], [lx, y + 0.34, lz], 0.012);
      c.lathe(
        "c99a58",
        lx,
        y + 0.06,
        lz,
        0.25,
        0.15,
        0.25,
        (t) => [t > 0.98 ? 0.12 : Math.cos(t * 1.38), t * 2 - 1],
        {
          sides: 20,
          rings: 12,
          paint: (v, a) => [
            Math.sin(a * 10) * Math.sin(v * 14) > 0 ? "d8ac68" : "a87839",
            1,
          ],
        },
      );
      c.ball("ffcf76", lx, y - 0.03, lz, 0.09, 0.12, 0.09, {
        sides: 12,
        rings: 8,
      });
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          q = (r: number, h: number): P3 => [
            lx + Math.cos(a) * r,
            y + h,
            lz + Math.sin(a) * r,
          ];
        c.beam(black, q(0.123, -0.01), q(0.1, -0.1), 0.007);
        c.beam(black, q(0.1, -0.1), q(0.04, -0.15), 0.007);
      }
      for (const [r, h] of [
        [0.123, -0.012],
        [0.1, -0.1],
        [0.04, -0.15],
      ])
        c.sweep(
          (t) => [
            lx + Math.cos(t * 6.2832) * r,
            y + h,
            lz + Math.sin(t * 6.2832) * r,
          ],
          () => [0.0045, 0.0045],
          () => [black, 1],
          { ref: [0, 1, 0], rings: 20, sides: 5 },
        );
    }
  }

  function counter() {
    const { x, z, w, d, h } = corner.counter;
    for (let i = 0; i < 12; i++)
      c.box(
        wood[(i * 3) % 4],
        x - w / 2 + ((i + 0.5) * w) / 12,
        floor + h / 2 - 0.03,
        z,
        w / 12 - 0.012,
        h - 0.06,
        d - 0.1,
        { soft: 0 },
      );
    c.box("d99b5e", x, floor + h, z, w + 0.1, 0.08, d + 0.08);
    // Short curtains above the counter, as they used to hang outside.
    c.beam(
      dark,
      [x - w / 2, floor + 3.02, z - 0.2],
      [x + w / 2, floor + 3.02, z - 0.2],
      0.05,
    );
    for (let i = 0; i < 8; i++)
      c.box(
        i % 2 ? "285683" : "fff0c8",
        x - w / 2 + ((i + 0.5) * w) / 8,
        floor + 2.86,
        z - 0.2,
        w / 8 - 0.02,
        0.32,
        0.03,
        { soft: 0 },
      );
    c.box("b55236", x, floor + 1.95, north - 0.15, 1.2, 1.5, 0.05, {
      soft: 0.02,
    });
    for (const y of [1.55, 2.6]) {
      c.box("ae7244", x, floor + y, north - 0.34, w, 0.07, 0.36);
      for (let i = 0; i < 10; i++)
        c.ball(
          ["fff2cd", "2f5d86", "da6337", "7cae7a"][(i * 3 + Math.round(y)) % 4],
          x + (w - 0.3) * (i / 9 - 0.5),
          floor + y + 0.15,
          north - 0.34,
          0.24,
          i % 2 ? 0.22 : 0.34,
          0.24,
          { sides: 8, rings: 5 },
        );
    }
    // Pots with steam lids and the waving cat.
    for (const k of [-1.35, -0.75]) {
      c.lathe(
        "aeb4b6",
        x + k,
        floor + h + 0.2,
        z + 0.02,
        0.44,
        0.32,
        0.44,
        (t) => [t < 0.03 || t > 0.98 ? 0 : 1, t * 2 - 1],
        { sides: 14 },
      );
      c.ball("c9ced0", x + k, floor + h + 0.37, z + 0.02, 0.42, 0.12, 0.42, {
        sides: 8,
        rings: 5,
      });
      c.ball(dark, x + k, floor + h + 0.45, z + 0.02, 0.07, 0.07, 0.07, {
        sides: 8,
        rings: 5,
      });
    }
    bowl(x + 0.1, floor + h + 0.04, z - 0.05, 0.3, blue);
    const cat = (
      color: string,
      dx: number,
      y: number,
      dz: number,
      a: number,
      b: number,
      e: number,
    ) =>
      c.ball(color, x + 1.35 + dx, floor + h + 0.04 + y, z + dz, a, b, e, {
        sides: 8,
        rings: 5,
      });
    cat(cream, 0, 0.13, 0, 0.24, 0.28, 0.2);
    cat(cream, 0, 0.34, -0.01, 0.23, 0.2, 0.2);
    for (const s of [-1, 1]) {
      cat(cream, s * 0.075, 0.44, 0, 0.07, 0.09, 0.05);
      cat("2b2b2f", s * 0.045, 0.35, -0.105, 0.022, 0.03, 0.015);
    }
    cat("c9483a", 0, 0.245, -0.01, 0.19, 0.04, 0.17);
    cat("e8b05d", 0, 0.215, -0.1, 0.05, 0.05, 0.04);
    cat(cream, -0.13, 0.36, -0.02, 0.07, 0.2, 0.07);
  }
}

// Vertical sign between the two windows on the left.
export const greeting = { u: 2.1, y: 2.2, h: 1.36 };
const street = { u: 0.55, y: 3.12 };
const plates = [
  { e: S, u: 4.05, y: 2.98, v: 0.78, size: 0.96, art: name },
  { e: W, u: 5.0, y: 2.98, v: 0.78, size: 0.92, art: ramen },
];
const parasol = { x: 1.35, z: 88.1, half: 0.98, low: 2.42, high: 2.86 };

// A steaming bowl in a few strokes, the sign of the house.
function bowlSign(g: Brush, x: number, y: number, size: number) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  g.lineWidth = 0.1;
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const line of [
    [-0.44, 0, 0.44, 0],
    [-0.4, 0, -0.32, 0.24, -0.16, 0.4, 0.16, 0.4, 0.32, 0.24, 0.4, 0],
    [-0.2, -0.14, -0.14, -0.23, -0.2, -0.32, -0.14, -0.42],
    [0, -0.14, 0.06, -0.23, 0, -0.32, 0.06, -0.42],
    [0.2, -0.14, 0.26, -0.23, 0.2, -0.32, 0.26, -0.42],
  ]) {
    g.beginPath();
    for (let i = 0; i < line.length; i += 2) g.lineTo(line[i], line[i + 1]);
    g.stroke();
  }
  g.restore();
}
function octagon(g: Brush, x: number, y: number, r: number) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4,
      k = r / Math.cos(Math.PI / 8);
    g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  g.closePath();
}
function plate(g: Brush, w: number) {
  g.clearRect(0, 0, w, w);
  g.fillStyle = "#" + blue;
  octagon(g, w / 2, w / 2, w * 0.495);
  g.fill();
  g.strokeStyle = "#fff0c8";
  g.lineWidth = w * 0.018;
  octagon(g, w / 2, w / 2, w * 0.43);
  g.stroke();
}
function name(g: Brush, w: number) {
  plate(g, w);
  g.strokeStyle = g.fillStyle = "#fff0c8";
  bowlSign(g, w / 2, w * 0.41, w * 0.4);
  words(g, "NOKOMI", w / 2, w * 0.75, w * 0.5, w * 0.15, `800 * ${grotesk}`);
}
function soup(g: Brush, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI);
  g.fill();
  g.fillRect(x - r * 0.4, y + r * 0.86, r * 0.8, r * 0.2);
  g.strokeStyle = color;
  g.lineWidth = r * 0.13;
  g.lineCap = "round";
  for (const k of [-0.45, 0, 0.45]) {
    g.beginPath();
    g.moveTo(x + k * r, y - r * 0.2);
    g.quadraticCurveTo(
      x + (k + 0.25) * r,
      y - r * 0.45,
      x + k * r,
      y - r * 0.68,
    );
    g.quadraticCurveTo(
      x + (k - 0.2) * r,
      y - r * 0.88,
      x + k * r,
      y - r * 1.08,
    );
    g.stroke();
  }
}
function ramen(g: Brush, w: number) {
  plate(g, w);
  g.fillStyle = "#fff0c8";
  words(g, "CHICKEN", w / 2, w * 0.23, w * 0.46, w * 0.12, `800 * ${grotesk}`);
  words(g, "VEGGIE", w / 2, w * 0.8, w * 0.42, w * 0.12, `800 * ${grotesk}`);
  soup(g, w / 2, w * 0.53, w * 0.175, "#" + orange);
}
// Colourful cards with one bowl each.
function card(g: Brush, x: number, y: number, w: number, h: number, i: number) {
  g.fillStyle = ["#fbf6ea", "#dcebf2", "#fbe9c8"][i % 3];
  g.fillRect(x, y, w, h);
  const r = Math.min(w, h) * 0.33;
  const dot = (color: string, dx: number, dy: number, k: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x + w / 2 + dx * r, y + h * 0.44 + dy * r, k * r, 0, Math.PI * 2);
    g.fill();
  };
  dot(["#24548b", "#c9483a", "#2f3338"][(i * 2) % 3], 0, 0, 1);
  dot(["#f0b95b", "#e88b45", "#f3d9a0"][i % 3], 0, 0, 0.8);
  dot("#fff6e2", 0.35, -0.2, 0.32);
  dot("#ff9c35", 0.35, -0.2, 0.17);
  dot("#4f8c3f", -0.35, -0.25, 0.25);
  dot("#a55c3d", -0.15, 0.4, 0.3);
  g.fillStyle = "#24548b";
  g.fillRect(x + w * 0.14, y + h * 0.86, w * 0.72, h * 0.06);
}

export function nokomiSigns(scene: Scene) {
  const { paint, panel } = signPainter(scene);
  const on = (
    title: string,
    e: Edge,
    u: number,
    y: number,
    v: number,
    w: number,
    h: number,
    draw: (g: Brush, w: number, h: number) => void,
    glow?: number,
  ) => panel(title, at(e, u, y, v), w, h, draw, [0, yawOf(e), 0], glow);
  parlour(scene, { D, S, W, E, N }, { at, yawOf }, holes, house);
  const clear = (mat: StandardMaterial, blend = false) => {
    mat.diffuseTexture!.hasAlpha = true;
    mat.useAlphaFromDiffuseTexture = blend;
    if (blend) mat.backFaceCulling = false;
  };
  // Name above the entrance, in the blue of the first sign.
  on("Nokomi name", D, middle, 3.17, 0.34, 3.2, 0.6, (g, w, h) => {
    g.fillStyle = "#" + blue;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#fff0c8";
    g.lineWidth = h * 0.03;
    g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86);
    words(g, "NOKOMI", w / 2, h * 0.4, w * 0.6, h * 0.5, `800 * ${grotesk}`);
    words(
      g,
      "HANDMADE  ·  JAPANESE RAMEN",
      w / 2,
      h * 0.78,
      w * 0.6,
      h * 0.17,
      `700 * ${grotesk}`,
    );
    for (const s of [-1, 1])
      bowlSign(g, w / 2 + s * w * 0.4, h * 0.5, h * 0.58);
  });
  on("Nokomi menu", D, arch.to + 0.45, 1.44, 0.355, 0.54, 0.86, (g, w, h) => {
    g.fillStyle = "#1c2733";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 3; i++)
        card(
          g,
          w * (0.06 + i * 0.3),
          h * (0.04 + j * 0.19),
          w * 0.27,
          h * 0.17,
          i + j * 2,
        );
  });
  for (const { e, u, y, v, size, art } of plates)
    for (const s of [-1, 1]) {
      const p = at(e, u, y, v),
        yaw = yawOf(e) + (s * Math.PI) / 2,
        k = 0.07;
      // Each face looks against its own viewing direction.
      p[0] -= Math.sin(yaw) * k;
      p[2] -= Math.cos(yaw) * k;
      const mesh = panel("Nokomi plate", p, size, size, art, [0, yaw, 0]);
      clear(mesh.material as StandardMaterial);
    }
  on("Laternenstraße", S, street.u, street.y, 0.255, 0.98, 0.25, (g, w, h) => {
    g.fillStyle = "#1f3f86";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    words(
      g,
      "Laternenstraße",
      w / 2,
      h * 0.53,
      w * 0.9,
      h * 0.62,
      `600 * ${grotesk}`,
    );
  });
  on(
    "Hausnummern",
    S,
    street.u,
    street.y - 0.26,
    0.255,
    0.38,
    0.14,
    (g, w, h) => {
      g.fillStyle = "#1f3f86";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#ffffff";
      words(g, "2 – 24", w / 2, h * 0.54, w * 0.8, h * 0.7, `600 * ${grotesk}`);
    },
  );
  // Clear panes with a frosted band, so the room stays visible behind them.
  const glass = (title: string, e: Edge, hole: Hole, big: boolean) => {
    const w = hole.to - hole.from - 0.16,
      h = 2.32 - hole.low - 0.09;
    const mesh = on(
      title,
      e,
      (hole.from + hole.to) / 2,
      hole.low + 0.09 + h / 2,
      0.03,
      w,
      h,
      (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = "#dceef222";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#ffffff30";
        for (const [a, b] of [
          [0.42, 0.1],
          [0.58, 0.03],
        ]) {
          g.beginPath();
          g.moveTo(w * a, 0);
          g.lineTo(w * (a + b), 0);
          g.lineTo(w * (a + b) - h * 0.5, h);
          g.lineTo(w * a - h * 0.5, h);
          g.fill();
        }
        const band = big ? 0.56 : 0.72;
        g.fillStyle = "#cfd8d2c8";
        g.fillRect(0, h * band, w, h * (1 - band));
        const n = Math.round(w / h / 0.19);
        for (let i = 0; i < n; i++)
          card(
            g,
            (w * (i + 0.12)) / n,
            h * (band - (big ? 0.2 : 0.22)),
            (w * 0.76) / n,
            h * 0.19,
            i,
          );
        g.fillStyle = g.strokeStyle = "#27323a";
        if (!big) {
          words(
            g,
            "RAMEN",
            w / 2,
            h * 0.86,
            w * 0.7,
            h * 0.16,
            `800 * ${grotesk}`,
          );
          return;
        }
        words(
          g,
          "JAPANESE RAMEN KITCHEN",
          w / 2,
          h * 0.645,
          w * 0.6,
          h * 0.1,
          `800 * ${grotesk}`,
        );
        g.lineWidth = h * 0.012;
        octagon(g, w / 2, h * 0.845, h * 0.125);
        g.stroke();
        bowlSign(g, w / 2, h * 0.845, h * 0.15);
        words(
          g,
          "AUTHENTIC RAMEN",
          w * 0.2,
          h * 0.85,
          w * 0.2,
          h * 0.05,
          `700 * ${grotesk}`,
        );
        words(
          g,
          "LATERNENSTRASSE",
          w * 0.8,
          h * 0.85,
          w * 0.2,
          h * 0.05,
          `700 * ${grotesk}`,
        );
      },
      0.45,
    );
    clear(mesh.material as StandardMaterial, true);
  };
  glass("Nokomi window", S, front, true);
  glass("Nokomi side window", W, sideWindows[1], true);
  glass("Nokomi small window", W, sideWindows[0], false);
  // Name on the edge of the parasol.
  const cloth = paint("Nokomi parasol", 1.9, 0.18, (g, w, h) => {
    g.fillStyle = "#3b3748";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fbf6ea";
    words(
      g,
      "– NOKOMI –",
      w / 2,
      h * 0.54,
      w * 0.5,
      h * 0.74,
      `700 * ${grotesk}`,
    );
  });
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2,
      d = parasol.half + 0.016;
    panel(
      "Nokomi parasol",
      [
        parasol.x - Math.sin(yaw) * d,
        floor + parasol.low - 0.09,
        parasol.z - Math.cos(yaw) * d,
      ],
      1.9,
      0.18,
      cloth,
      [0, yaw, 0],
    );
  }
}
