import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { CreatePlane } from "@babylonjs/core/Meshes/Builders/planeBuilder";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { dice, type Clay, type P3 } from "./clay";
import { bank } from "./land";
import { bicyclePost } from "./sites";

// Corner café in Düsseldorf. The south side holds the shop window with the
// wall bench and the entrance, the west side the awning with the window bar.
const south = 72.8,
  west = -7.9,
  wing = 71.8;
const floor = bank(-4.4, 75);
const ink = "25262b",
  steel = "8d9296",
  pine = "dba566",
  pineLight = "e9bb7f",
  pineDark = "b97f45",
  chalk = "f4efe4",
  joint = "e2cfb4";
// Shop window and entrance along x, window bar along z.
const pane = { from: -7.3, to: -3.06, low: 0.66, mid: 2.06, top: 2.86 };
const entry = { from: -2.72, to: -1.24, top: 2.86 };
// The second stool can be used.
export const barSeat = {
  x: -8.75,
  z: 74.43,
  yaw: Math.PI / 2,
  dog: { x: -9.55, z: 73.75 },
  label: "An die Bar setzen",
  // Benches are 0.48 m high, the stool 0.79 m.
  raise: 0.31,
};
const bar = { from: 73.02, to: 76.98, low: 0.94, top: 2.62 };
const awning = { high: 3.02, low: 2.3, out: 1.62, from: 72.78, to: 77.2 };

export function cafeFront(c: Clay) {
  // u runs along the wall, v stands out from it.
  const front = (
    color: string,
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    soft = 0.03,
  ) => c.box(color, u, floor + y, south - v, w, h, d, { soft });
  const side = (
    color: string,
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    soft = 0.03,
  ) => c.box(color, west - v, floor + y, u, d, h, w, { soft });
  const rand = dice(-4, 75, 3);

  // Plaster with wide horizontal joints and a dark plinth.
  for (let y = 0.44; y < 2.8; y += 0.38) {
    for (const [a, b] of [
      [-7.86, pane.from - 0.1],
      [pane.to + 0.1, entry.from - 0.1],
      [entry.to + 0.1, -0.95],
    ])
      front(joint, (a + b) / 2, 0.004, y, b - a, 0.02, 0.026, 0);
    if (y < 0.9) side(joint, 75, 0.004, y, 4.4, 0.02, 0.026, 0);
  }
  c.near(() => {
    for (let i = 0; i < 38; i++)
      for (let j = 0; j < 2; j++)
        front(
          ["8d8378", "9f9486", "7b736b"][Math.floor(rand() * 3)],
          -7.8 + i * 0.13,
          0.02,
          0.07 + j * 0.13,
          0.12,
          0.05,
          0.12,
          0,
        );
    for (let i = 0; i < 33; i++)
      side(
        ["8d8378", "9f9486", "7b736b"][Math.floor(rand() * 3)],
        72.88 + i * 0.13,
        0.02,
        0.13,
        0.12,
        0.05,
        0.24,
        0,
      );
  });

  const frame = (
    put: typeof front,
    {
      from,
      to,
      low,
      top,
    }: { from: number; to: number; low: number; top: number },
    t = 0.1,
  ) => {
    const mid = (from + to) / 2;
    for (const u of [from, to])
      put(ink, u, 0.06, (low + top) / 2, t, 0.16, top - low + t);
    for (const y of [low, top]) put(ink, mid, 0.06, y, to - from + t, 0.16, t);
  };
  frame(front, pane, 0.12);
  front(ink, (pane.from + pane.to) / 2, 0.07, pane.mid + 0.03, 4.2, 0.15, 0.1);
  front(ink, (pane.from + pane.to) / 2, 0.1, pane.top + 0.1, 4.5, 0.26, 0.07);

  // One long board on the wall, held up by open wooden crates.
  const seat = 0.48,
    deep = 0.56;
  front(pine, -5.2, deep / 2, seat - 0.035, 4.62, deep, 0.07, 0.02);
  front(
    pineLight,
    -5.2,
    deep / 2 - 0.02,
    seat + 0.002,
    4.56,
    deep - 0.06,
    0.012,
    0,
  );
  front(pineDark, -5.2, 0.05, seat - 0.13, 4.5, 0.09, 0.12, 0.02);
  const crate = (u: number, y: number, w: number, h: number, d: number) => {
    for (const s of [-1, 1])
      front(
        pine,
        u + (s * (w - 0.05)) / 2,
        d / 2 + 0.02,
        y + h / 2,
        0.05,
        d,
        h,
        0.012,
      );
    for (const t of [0.028, h - 0.028])
      front(pineLight, u, d / 2 + 0.02, y + t, w - 0.02, d, 0.05, 0.012);
    front(pineDark, u, 0.04, y + h / 2, w - 0.08, 0.02, h - 0.08, 0);
  };
  for (const u of [-7.1, -5.2, -3.28]) crate(u, 0, 0.46, seat - 0.07, 0.48);
  crate(-3.1, seat, 0.38, 0.36, 0.34);
  crate(-7.33, seat, 0.34, 0.3, 0.32);
  // Cups, a folded blanket and cushions wait on the bench.
  c.near(() => {
    for (const [u, color] of [
      [-4.35, "c4553d"],
      [-3.86, "3f6f7c"],
    ] as const)
      c.ball(color, u, floor + seat + 0.17, south - 0.14, 0.42, 0.34, 0.16, {
        sides: 14,
        rings: 9,
        pitch: -0.25,
      });
    c.lathe(
      chalk,
      -3.1,
      floor + seat + 0.42,
      south - 0.2,
      0.13,
      0.11,
      0.13,
      (t) => [0.7 + 0.3 * t, t * 2 - 1],
      { sides: 14, rings: 3 },
    );
    front(pine, -3.1, 0.2, seat + 0.365, 0.2, 0.2, 0.012, 0);
  });

  // Entrance with two steps, a glazed door and the folded grille.
  const middle = (entry.from + entry.to) / 2,
    wide = entry.to - entry.from;
  front("5b5753", middle, 0.01, entry.top / 2, wide, 0.03, entry.top, 0);
  frame(front, { ...entry, low: 0.1, top: entry.top }, 0.11);
  front(ink, middle, 0.06, 2.26, wide, 0.14, 0.09);
  front("a9a29a", middle, 0.36, 0.06, wide + 0.3, 0.72, 0.12);
  front("bdb6ad", middle, 0.2, 0.17, wide + 0.1, 0.4, 0.12);
  const door = -1.62;
  for (const s of [-1, 1])
    front(chalk, door + s * 0.27, 0.06, 1.22, 0.09, 0.07, 1.98, 0.015);
  front(chalk, door, 0.06, 2.17, 0.6, 0.07, 0.1, 0.015);
  front(chalk, door, 0.06, 0.46, 0.6, 0.07, 0.46, 0.015);
  front("e2ddd3", door, 0.1, 0.46, 0.38, 0.03, 0.28, 0.01);
  front(steel, door - 0.2, 0.13, 1.2, 0.035, 0.05, 0.3, 0.01);
  c.near(() => {
    const line = (
      a: [number, number],
      b: [number, number],
      t: number,
      v = 0.13,
    ) =>
      c.beam(
        steel,
        [a[0], floor + a[1], south - v],
        [b[0], floor + b[1], south - v],
        t,
      );
    // Diamond mesh above the door.
    for (let i = -3; i < 9; i++) {
      const u = entry.from + 0.08 + i * 0.17;
      for (const s of [1, -1]) {
        const cut = (t: number): [number, number] => [
          u + (s > 0 ? t : 0.5 - t),
          2.32 + t,
        ];
        const inside = [...Array(11)]
          .map((_, k) => k * 0.05)
          .filter((t) => {
            const [x] = cut(t);
            return x > entry.from + 0.05 && x < entry.to - 0.05;
          });
        if (inside.length > 1)
          line(cut(inside[0]), cut(inside[inside.length - 1]), 0.018, 0.08);
      }
    }
    // Scissor grille, pushed aside.
    for (let i = 0; i < 6; i++)
      for (const s of [0, 1])
        line(
          [entry.from + 0.08 + s * 0.17, 0.34 + i * 0.31],
          [entry.from + 0.25 - s * 0.17, 0.65 + i * 0.31],
          0.02,
        );
    for (const u of [0.07, 0.26])
      line([entry.from + u, 0.26], [entry.from + u, 2.2], 0.028);
  });

  // Window bar on the west side with high stools.
  frame(side, bar, 0.11);
  side(ink, 75, 0.05, 0.62, 4.02, 0.06, 0.6);
  side(pine, 75, 0.27, 1.03, 4.1, 0.5, 0.07, 0.02);
  side(pineLight, 75, 0.27, 1.068, 4.04, 0.46, 0.012, 0);
  for (const z of [73.2, 75, 76.8])
    c.beam(
      ink,
      [west - 0.02, floor + 0.62, z],
      [west - 0.42, floor + 1, z],
      0.05,
    );
  for (const z of [73.45, barSeat.z, 75.41, 76.4]) {
    const x = -8.72,
      high = 0.74;
    c.ball(pineLight, x, floor + high, z, 0.44, 0.1, 0.44, {
      sides: 18,
      rings: 8,
    });
    for (const [a, b] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ])
      c.beam(
        ink,
        [x + a * 0.21, floor + 0.01, z + b * 0.21],
        [x + a * 0.13, floor + high - 0.02, z + b * 0.13],
        0.04,
      );
    for (const s of [-1, 1]) {
      c.box(ink, x + s * 0.185, floor + 0.27, z, 0.03, 0.03, 0.38, { soft: 0 });
      c.box(ink, x, floor + 0.27, z + s * 0.185, 0.38, 0.03, 0.03, { soft: 0 });
    }
  }
  c.near(() => {
    for (const [z, color] of [
      [73.6, chalk],
      [74.6, "c4553d"],
      [76.1, chalk],
    ] as const) {
      c.lathe(
        chalk,
        west - 0.3,
        floor + 1.08,
        z,
        0.2,
        0.02,
        0.2,
        (t) => [t ? 1 : 0.6, t * 2 - 1],
        { sides: 16, rings: 2 },
      );
      c.lathe(
        color,
        west - 0.3,
        floor + 1.14,
        z,
        0.13,
        0.11,
        0.13,
        (t) => [0.68 + 0.32 * t, t * 2 - 1],
        { sides: 14, rings: 3 },
      );
    }
    // Pavement below the stools.
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 12; j++) {
        const x = -8.12 - i * 0.44,
          z = 72.3 + j * 0.44 + (i % 2) * 0.2;
        c.box(
          ["d8c3ac", "cdb69e", "e0cdb8"][Math.floor(rand() * 3)],
          x,
          bank(x, z) + 0.012,
          z,
          0.41,
          0.05,
          0.41,
          { soft: 0 },
        );
      }
  });
  // Folding arms and the box of the awning.
  side(
    ink,
    (awning.from + awning.to) / 2,
    0.1,
    awning.high + 0.05,
    4.5,
    0.22,
    0.16,
  );
  for (const z of [awning.from + 0.08, awning.to - 0.08])
    c.beam(
      ink,
      [west - 0.04, floor + 1.95, z],
      [west - awning.out, floor + awning.low, z],
      0.045,
    );

  // The smaller wing keeps two windows with bread on display.
  for (const x of [0, 1.7]) {
    const put = (
      color: string,
      u: number,
      v: number,
      y: number,
      w: number,
      d: number,
      h: number,
    ) => c.box(color, u, floor + y, wing - v, w, h, d, { soft: 0.03 });
    for (const s of [-1, 1])
      put(ink, x + s * 0.68, 0.05, 1.6, 0.09, 0.14, 1.75);
    for (const y of [0.74, 2.46]) put(ink, x, 0.05, y, 1.45, 0.14, 0.09);
    put(pine, x, 0.14, 0.7, 1.5, 0.26, 0.05);
  }
  planter(c);
  blackboard(c);
  bicycle(c);
}

function planter(c: Clay) {
  const rand = dice(1, 71, 2),
    x = 1.3,
    z = 71.4,
    y = bank(x, z);
  for (let i = 0; i < 3; i++)
    c.box(pine, x, y + 0.09 + i * 0.165, z, 2.1, 0.15, 0.42, { soft: 0.02 });
  for (const s of [-1, 1])
    c.box(pineDark, x + s * 0.98, y + 0.25, z, 0.1, 0.52, 0.46, { soft: 0.02 });
  for (let i = 0; i < 15; i++) {
    const u = -0.9 + i * 0.13,
      r = 0.24 + rand() * 0.14;
    c.ball(
      ["459352", "6aae47", "307654", "92c247"][Math.floor(rand() * 4)],
      x + u,
      y + 0.56 + rand() * 0.12,
      z + (rand() - 0.5) * 0.2,
      r,
      r * 1.1,
      r,
      { lump: 0.14 },
    );
    if (i % 2)
      c.ball(
        ["fff2ba", "ff704b", "f7a8b8"][i % 3],
        x + u,
        y + 0.74 + rand() * 0.1,
        z - 0.1,
        0.1,
        0.1,
        0.1,
      );
  }
}

const board = { x: -8.15, z: 71.55, yaw: 0.16, lean: 0.2 };
function blackboard(c: Clay) {
  const y = bank(board.x, board.z);
  for (const s of [-1, 1]) {
    const o = { yaw: board.yaw, pitch: s * board.lean, soft: 0.015 };
    const dx = Math.sin(board.yaw) * s * -0.11,
      dz = Math.cos(board.yaw) * s * -0.11;
    c.box(pine, board.x + dx, y + 0.5, board.z + dz, 0.66, 1.02, 0.035, o);
    c.box(
      ink,
      board.x + dx * 1.16,
      y + 0.52,
      board.z + dz * 1.16,
      0.55,
      0.86,
      0.035,
      o,
    );
  }
}

function bicycle(c: Clay) {
  // The post stands in the middle of the bicycle, which leans on it from the
  // side of the café.
  const { x: px, z: pz } = bicyclePost,
    y = bank(px, pz);
  const at = (u: number, h: number, v = 0): P3 => [
    px - (u - 0.05),
    y + h,
    pz + 0.18 - 0.12 * h - v,
  ];
  const wheel = (u: number) => {
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 1) / n) * Math.PI * 2;
      c.beam(
        "2b2b2f",
        at(u + Math.cos(a) * 0.36, 0.38 + Math.sin(a) * 0.36),
        at(u + Math.cos(b) * 0.36, 0.38 + Math.sin(b) * 0.36),
        0.045,
      );
    }
    c.near(() => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI;
        c.beam(
          "b9bdc0",
          at(u + Math.cos(a) * 0.34, 0.38 + Math.sin(a) * 0.34),
          at(u - Math.cos(a) * 0.34, 0.38 - Math.sin(a) * 0.34),
          0.01,
        );
      }
    });
    c.ball("8d9296", ...at(u, 0.38), 0.09, 0.09, 0.12);
  };
  wheel(-0.56);
  wheel(0.56);
  const tube = "2f3338";
  for (const [a, b, t] of [
    [at(-0.56, 0.38), at(-0.08, 0.36), 0.035],
    [at(-0.56, 0.38), at(-0.2, 0.86), 0.032],
    [at(-0.08, 0.36), at(-0.22, 0.95), 0.045],
    [at(-0.08, 0.36), at(0.4, 0.78), 0.05],
    [at(-0.18, 0.84), at(0.38, 0.86), 0.045],
    [at(0.56, 0.38), at(0.36, 0.98), 0.045],
    [at(0.36, 0.98, -0.24), at(0.36, 0.98, 0.24), 0.035],
  ] as [P3, P3, number][])
    c.beam(tube, a, b, t);
  for (const s of [-1, 1])
    c.beam(pineDark, at(0.36, 0.98, s * 0.2), at(0.27, 0.97, s * 0.3), 0.045);
  c.ball(chalk, ...at(-0.24, 0.99), 0.3, 0.09, 0.17, { sides: 12, rings: 7 });
  c.beam("8d9296", at(-0.08, 0.36, -0.07), at(0.02, 0.22, -0.07), 0.03);
  c.beam("8d9296", at(-0.08, 0.36, 0.07), at(-0.18, 0.5, 0.07), 0.03);
  // The plate of the stop sign follows in cafeSigns().
  c.beam(steel, [px, y, pz], [px, y + 2.62, pz], 0.075);
}

export type Brush = CanvasRenderingContext2D;
const script =
  '"Snell Roundhand","Brush Script MT","Segoe Script","Bradley Hand",Georgia,serif';
export const grotesk = '"Helvetica Neue",Helvetica,Arial,sans-serif';

// Lettering that always fits the given width.
export function words(
  g: Brush,
  text: string,
  x: number,
  y: number,
  width: number,
  height: number,
  font: string,
) {
  g.font = font.replace("*", height + "px");
  const k = Math.min(1, width / g.measureText(text).width);
  g.font = font.replace("*", height * k + "px");
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, x, y);
}
function logo(g: Brush, x: number, y: number, width: number) {
  g.fillStyle = "#ffffff";
  words(g, "BØHNLI", x, y, width, width * 0.4, `700 * ${grotesk}`);
  words(
    g,
    "Am Marktplatz",
    x + width * 0.02,
    y + width * 0.215,
    width * 0.56,
    width * 0.13,
    "italic 500 * Georgia,serif",
  );
}
// Warm room behind dark glass, painted with the same soft shapes as the world.
function room(g: Brush, w: number, h: number, seed: number) {
  const rand = dice(seed, 7);
  // The machine stands clear of the lettering.
  const machine = seed === 1 ? 0.04 : 0.74;
  const back = g.createLinearGradient(0, 0, 0, h);
  back.addColorStop(0, "#1d2226");
  back.addColorStop(0.55, "#3a2b25");
  back.addColorStop(1, "#21191a");
  g.fillStyle = back;
  g.fillRect(0, 0, w, h);
  const dab = (color: string, x: number, y: number, a: number, b: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
    g.fill();
  };
  for (const y of [0.36, 0.54]) {
    g.fillStyle = "#7a5233";
    g.fillRect(w * 0.06, h * y, w * 0.88, h * 0.022);
    for (let x = w * 0.08; x < w * 0.92; x += h * 0.085) {
      const tall = h * (0.05 + rand() * 0.08);
      g.fillStyle = ["#e9dcc4", "#b8553c", "#4d7b7d", "#d7a24e", "#8c6a4c"][
        Math.floor(rand() * 5)
      ];
      g.globalAlpha = 0.72;
      g.beginPath();
      g.roundRect(x, h * y - tall, h * 0.055, tall, h * 0.012);
      g.fill();
      g.globalAlpha = 1;
    }
  }
  // Counter with the espresso machine.
  g.fillStyle = "#5b3a26";
  g.fillRect(0, h * 0.78, w, h * 0.22);
  g.fillStyle = "#c98f55";
  g.fillRect(0, h * 0.765, w, h * 0.03);
  g.fillStyle = "#aeb4b6";
  g.beginPath();
  g.roundRect(w * machine, h * 0.61, h * 0.42, h * 0.155, h * 0.02);
  g.fill();
  g.fillStyle = "#4b5054";
  g.fillRect(w * machine + h * 0.04, h * 0.68, h * 0.34, h * 0.04);
  for (let i = 0; i < 5; i++) {
    const x = w * (0.12 + i * 0.19),
      y = h * (0.13 + 0.03 * (i % 2));
    g.strokeStyle = "#17191c";
    g.lineWidth = h * 0.008;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, y);
    g.stroke();
    const glow = g.createRadialGradient(x, y, 0, x, y, h * 0.34);
    glow.addColorStop(0, "#ffd489e0");
    glow.addColorStop(0.25, "#ffb65770");
    glow.addColorStop(1, "#ffb65700");
    g.fillStyle = glow;
    g.fillRect(x - h * 0.34, y - h * 0.34, h * 0.68, h * 0.68);
    dab("#fff0c4", x, y, h * 0.035, h * 0.045);
  }
  // Soft reflections of the street.
  for (const [a, b] of [
    [0.1, 0.09],
    [0.24, 0.03],
    [0.72, 0.13],
  ]) {
    g.fillStyle = "#cfe6ec1c";
    g.beginPath();
    g.moveTo(w * a, 0);
    g.lineTo(w * (a + b), 0);
    g.lineTo(w * (a + b) - h * 0.45, h);
    g.lineTo(w * a - h * 0.45, h);
    g.fill();
  }
}

// Painted panels for shopfronts.
export function signPainter(scene: Scene) {
  function paint(
    name: string,
    width: number,
    height: number,
    draw: (g: Brush, w: number, h: number) => void,
    glow = 0.6,
  ) {
    const w = Math.min(2048, Math.round(width * 380)),
      h = Math.round((w * height) / width);
    const map = new DynamicTexture(name, { width: w, height: h }, scene, true);
    draw(map.getContext() as unknown as Brush, w, h);
    map.update();
    map.anisotropicFilteringLevel = 8;
    const mat = new StandardMaterial(name, scene);
    mat.diffuseTexture = map;
    mat.specularColor = Color3.Black();
    mat.emissiveColor = new Color3(glow, glow, glow);
    return mat;
  }
  function panel(
    name: string,
    at: P3,
    width: number,
    height: number,
    draw: ((g: Brush, w: number, h: number) => void) | StandardMaterial,
    turn: P3 = [0, 0, 0],
    glow?: number,
  ) {
    const mesh = CreatePlane(name, { width, height }, scene);
    mesh.position.set(...at);
    mesh.rotation.set(...turn);
    mesh.material =
      draw instanceof StandardMaterial
        ? draw
        : paint(name, width, height, draw, glow);
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    return mesh;
  }
  return { paint, panel };
}

export function cafeSigns(scene: Scene) {
  const { paint, panel } = signPainter(scene);
  const between = (a: number, b: number) => (a + b) / 2;
  const x = between(pane.from, pane.to),
    wide = pane.to - pane.from;
  panel(
    "café window",
    [x, floor + between(pane.low, pane.mid), south - 0.03],
    wide,
    pane.mid - pane.low,
    (g, w, h) => {
      room(g, w, h, 1);
      logo(g, w * 0.67, h * 0.4, w * 0.42);
    },
  );
  panel(
    "café transom",
    [x, floor + between(pane.mid + 0.06, pane.top), south - 0.03],
    wide,
    pane.top - pane.mid - 0.06,
    (g, w, h) => {
      // Quiet glass above the shop window, without lettering.
      const glass = g.createLinearGradient(0, 0, 0, h);
      glass.addColorStop(0, "#14181b");
      glass.addColorStop(1, "#22282c");
      g.fillStyle = glass;
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#cfe6ec1a";
      for (const [a, b] of [
        [0.16, 0.09],
        [0.3, 0.03],
        [0.78, 0.13],
      ]) {
        g.beginPath();
        g.moveTo(w * a, 0);
        g.lineTo(w * (a + b), 0);
        g.lineTo(w * (a + b) - h * 0.45, h);
        g.lineTo(w * a - h * 0.45, h);
        g.fill();
      }
    },
  );
  panel(
    "café bar window",
    [west - 0.03, floor + between(bar.low, bar.top), between(bar.from, bar.to)],
    bar.to - bar.from,
    bar.top - bar.low,
    (g, w, h) => {
      room(g, w, h, 5);
      logo(g, w * 0.5, h * 0.42, w * 0.4);
      logo(g, w * 0.13, h * 0.4, w * 0.1);
    },
    [0, Math.PI / 2, 0],
  );
  stopSign();
  // Octagonal plate on the bicycle post. It faces the square, the back is bare.
  function stopSign() {
    const half = 0.37,
      thick = 0.024,
      { x, z } = bicyclePost;
    const positions: number[] = [],
      normals: number[] = [],
      uvs: number[] = [],
      indices: number[] = [];
    const corner = (i: number) => {
      const a = ((i + 0.5) * Math.PI) / 4,
        r = half / Math.cos(Math.PI / 8);
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const put = (u: number, v: number, w: number, n: P3, face: boolean) => {
      positions.push(u, v, w);
      normals.push(...n);
      // The corners of the picture outside the octagon hold the bare metal.
      uvs.push(
        ...(face ? [0.5 + u / half / 2, 0.5 + v / half / 2] : [0.03, 0.03]),
      );
      return positions.length / 3 - 1;
    };
    for (const s of [-1, 1]) {
      const first = positions.length / 3;
      for (let i = 0; i < 8; i++) {
        const [u, v] = corner(i);
        put(u, v, (s * thick) / 2, [0, 0, s], s < 0);
      }
      for (let i = 1; i < 7; i++) indices.push(first, first + i, first + i + 1);
    }
    for (let i = 0; i < 8; i++) {
      const [a, b] = corner(i),
        [c, d] = corner(i + 1),
        m = ((i + 1) * Math.PI) / 4,
        n: P3 = [Math.cos(m), Math.sin(m), 0];
      const k = put(a, b, -thick / 2, n, false);
      put(a, b, thick / 2, n, false);
      put(c, d, -thick / 2, n, false);
      put(c, d, thick / 2, n, false);
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    const data = new VertexData();
    Object.assign(data, { positions, normals, uvs, indices });
    const mesh = new Mesh("stop sign", scene);
    data.applyToMesh(mesh);
    mesh.position.set(x, bank(x, z) + 2.4, z - 0.095);
    mesh.isPickable = false;
    mesh.freezeWorldMatrix();
    const mat = paint(
      "stop sign",
      1.35,
      1.35,
      (g, w) => {
        g.fillStyle = "#" + steel;
        g.fillRect(0, 0, w, w);
        const octagon = (color: string, size: number) => {
          g.fillStyle = color;
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const [u, v] = corner(i);
            g.lineTo(
              w / 2 + (u / half / 2) * w * size,
              w / 2 + (v / half / 2) * w * size,
            );
          }
          g.fill();
        };
        octagon("#fbf6ec", 1);
        octagon("#c9342b", 0.9);
        g.fillStyle = "#fffaf0";
        words(
          g,
          "STOP",
          w / 2,
          w * 0.515,
          w * 0.74,
          w * 0.36,
          `800 * ${grotesk}`,
        );
      },
      0.5,
    );
    mat.backFaceCulling = false;
    mesh.material = mat;
  }
  // Hand lettering next to the door.
  panel(
    "café lettering",
    [-2.24, floor + 1.28, south - 0.06],
    0.56,
    1.86,
    (g, w, h) => {
      g.fillStyle = "#f2ede2";
      g.fillRect(0, 0, w, h);
      g.fillStyle = g.strokeStyle = "#25262b";
      const m = w / 2;
      words(
        g,
        "coffee",
        m,
        h * 0.09,
        w * 0.84,
        h * 0.13,
        `italic 700 * ${script}`,
      );
      words(g, "AND", m, h * 0.18, w * 0.3, h * 0.045, `700 * ${grotesk}`);
      words(
        g,
        "yogurt",
        m,
        h * 0.265,
        w * 0.84,
        h * 0.13,
        `italic 700 * ${script}`,
      );
      g.lineWidth = w * 0.018;
      g.beginPath();
      g.roundRect(w * 0.2, h * 0.4, w * 0.4, h * 0.09, [
        0,
        0,
        w * 0.16,
        w * 0.16,
      ]);
      g.moveTo(w * 0.6, h * 0.42);
      g.arc(w * 0.63, h * 0.44, w * 0.09, -1.5, 1.5);
      g.moveTo(w * 0.12, h * 0.51);
      g.lineTo(w * 0.72, h * 0.51);
      for (const u of [0.3, 0.42, 0.54]) {
        g.moveTo(w * u, h * 0.385);
        g.quadraticCurveTo(w * (u + 0.06), h * 0.365, w * u, h * 0.345);
      }
      for (const v of [0.58, 0.83]) {
        g.moveTo(w * 0.12, h * v);
        g.lineTo(w * 0.88, h * v);
      }
      g.stroke();
      words(g, "FRESH", m, h * 0.62, w * 0.5, h * 0.055, `600 * ${grotesk}`);
      words(g, "HANDMADE", m, h * 0.69, w * 0.78, h * 0.06, `600 * ${grotesk}`);
      words(
        g,
        "goods",
        m,
        h * 0.77,
        w * 0.6,
        h * 0.1,
        `italic 700 * ${script}`,
      );
    },
  );
  panel(
    "café door",
    [-1.62, floor + 1.42, south - 0.055],
    0.46,
    1.44,
    (g, w, h) => {
      room(g, w, h, 9);
      g.fillStyle = "#f4efe4";
      words(g, "BØHNLI", w / 2, h * 0.5, w * 0.7, h * 0.09, `700 * ${grotesk}`);
      words(
        g,
        "geöffnet",
        w / 2,
        h * 0.58,
        w * 0.6,
        h * 0.06,
        "italic 500 * Georgia,serif",
      );
    },
  );
  for (const u of [0, 1.7])
    panel(
      "café bread " + u,
      [u, floor + 1.6, wing - 0.03],
      1.28,
      1.64,
      (g, w, h) => {
        room(g, w, h, 11 + u);
        for (const y of [0.62, 0.86]) {
          g.fillStyle = "#c98f55";
          g.fillRect(0, h * y, w, h * 0.03);
          for (let i = 0; i < 5; i++) {
            g.fillStyle = ["#e0a052", "#c67c3a", "#eab96c"][
              (i + Math.round(y * 9)) % 3
            ];
            g.beginPath();
            g.ellipse(
              w * (0.12 + i * 0.19),
              h * (y - 0.04),
              w * 0.085,
              h * 0.045,
              -0.15,
              0,
              7,
            );
            g.fill();
            g.strokeStyle = "#8d5122";
            g.lineWidth = w * 0.008;
            for (const s of [-1, 0, 1]) {
              g.beginPath();
              g.moveTo(w * (0.12 + i * 0.19 + s * 0.035), h * (y - 0.07));
              g.lineTo(w * (0.13 + i * 0.19 + s * 0.035), h * (y - 0.02));
              g.stroke();
            }
          }
        }
      },
    );
  // Chalk on both sides of the blackboard.
  for (const s of [1, -1]) {
    const n: P3 = [-Math.sin(board.yaw) * s, 0, -Math.cos(board.yaw) * s];
    panel(
      "café board " + s,
      [
        board.x + n[0] * 0.151,
        bank(board.x, board.z) + 0.524,
        board.z + n[2] * 0.151,
      ],
      0.5,
      0.8,
      (g, w, h) => {
        g.fillStyle = "#2a2d30";
        g.fillRect(0, 0, w, h);
        g.fillStyle = g.strokeStyle = "#f6f1e6";
        words(
          g,
          "Bøhnli",
          w / 2,
          h * 0.15,
          w * 0.8,
          h * 0.22,
          `italic 700 * ${script}`,
        );
        words(
          g,
          "FILTER",
          w / 2,
          h * 0.36,
          w * 0.7,
          h * 0.13,
          `800 * ${grotesk}`,
        );
        words(
          g,
          "KAFFEE",
          w / 2,
          h * 0.49,
          w * 0.7,
          h * 0.13,
          `800 * ${grotesk}`,
        );
        g.lineWidth = w * 0.012;
        g.strokeRect(w * 0.08, h * 0.6, w * 0.84, h * 0.15);
        words(
          g,
          "HAPPY HOUR",
          w / 2,
          h * 0.68,
          w * 0.74,
          h * 0.1,
          `700 * ${grotesk}`,
        );
        words(
          g,
          "für dich & George",
          w / 2,
          h * 0.86,
          w * 0.8,
          h * 0.09,
          `italic 600 * ${script}`,
        );
      },
      [s * board.lean, board.yaw + (s < 0 ? Math.PI : 0), 0].map((v, i) =>
        i ? v : board.lean,
      ) as P3,
    );
  }
  cloth(scene, paint);
}

// Black awning with soft folds, a hanging edge and the white emblem.
function cloth(
  scene: Scene,
  paint: (
    name: string,
    w: number,
    h: number,
    draw: (g: Brush, w: number, h: number) => void,
    glow?: number,
  ) => StandardMaterial,
) {
  const { high, low, out, from, to } = awning;
  const slope = Math.hypot(high - low, out),
    drop = 0.2,
    total = slope + drop;
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [],
    normals: number[] = [];
  const cols = 36,
    rows = 10;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        t = (j / rows) * total;
      const on = Math.min(1, t / slope),
        hang = Math.max(0, t - slope);
      const fold =
        0.018 * Math.sin(u * 31) * on -
        0.07 * Math.sin(Math.PI * on) * (0.6 + 0.4 * Math.sin(u * 9));
      positions.push(
        west - 0.05 - out * on - 0.012 * Math.sin(u * 40) * (hang ? 1 : 0),
        floor + high + (low - high) * on + fold - hang,
        // From the street the northern end is on the left.
        to + (from - to) * u,
      );
      uvs.push(u, 1 - t / total);
      if (i < cols && j < rows) {
        const a = i + j * (cols + 1);
        indices.push(a, a + 1, a + cols + 2, a, a + cols + 2, a + cols + 1);
      }
    }
  VertexData.ComputeNormals(positions, indices, normals);
  // Lit from above on both sides.
  for (let i = 0; i < normals.length; i += 3)
    if (normals[i + 1] < 0) for (let k = 0; k < 3; k++) normals[i + k] *= -1;
  const data = new VertexData();
  Object.assign(data, { positions, uvs, indices, normals });
  const mesh = new Mesh("café awning", scene);
  data.applyToMesh(mesh);
  mesh.isPickable = false;
  mesh.freezeWorldMatrix();
  const mat = paint(
    "café awning",
    to - from,
    total,
    (g, w, h) => {
      g.fillStyle = "#2b2b2d";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = i % 2 ? "#35353790" : "#22222490";
        g.fillRect((w * i) / 9, 0, w / 9, h);
      }
      // Emblem: a curled leaf with an open heart, cut by the edge.
      g.save();
      g.translate(w * 0.8, h * 0.4);
      g.scale(h * 0.011, h * 0.011);
      g.fillStyle = "#fbf8f0";
      g.beginPath();
      g.moveTo(56, -30);
      g.bezierCurveTo(20, -40, -34, -34, -40, -4);
      g.bezierCurveTo(-43, 14, -28, 20, -16, 22);
      g.bezierCurveTo(-34, 26, -46, 32, -54, 38);
      g.bezierCurveTo(-24, 42, -8, 30, 8, 27);
      g.bezierCurveTo(26, 24, 40, 34, 60, 31);
      g.lineTo(60, 13);
      g.bezierCurveTo(46, 19, 34, 17, 26, 12);
      g.bezierCurveTo(44, 9, 54, 2, 60, -8);
      g.closePath();
      g.fill();
      g.fillStyle = "#2b2b2d";
      g.beginPath();
      g.moveTo(52, -20);
      g.bezierCurveTo(22, -26, -14, -20, -17, 0);
      g.bezierCurveTo(-8, 14, 14, 10, 27, 1);
      g.bezierCurveTo(16, -6, 34, -14, 52, -20);
      g.fill();
      g.restore();
      g.fillStyle = "#00000040";
      g.fillRect(0, h * (slope / total), w, h);
    },
    0.3,
  );
  mat.backFaceCulling = false;
  mesh.material = mat;
}
