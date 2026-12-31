import type { Scene } from "@babylonjs/core/scene";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { assemble } from "./assemble";
import { signPainter, words, type Brush } from "./cafe";
import type { Clay, P3 } from "./clay";
import { along } from "./food";
import { canopy, disc } from "./kitchen";
import { kitchens } from "./meal";

// Shawarma at the flea market in Düsseldorf, black and yellow. There are two
// bodies around the same counter: a market stand and a food truck. Seen from
// the guest: x to the right, y up from the ground, z away from her.
export type Body = "stand" | "truck";
const table = 0.84;
const black = "2b2f35",
  soft = "3b4048",
  yellow = "f9c931",
  gold = "e5ab1c",
  white = "f7f2e6",
  steel = "a9afb4",
  ink = "1b1a1c";
const display = 'Impact,"Arial Black","Helvetica Neue",Arial,sans-serif';
const { offers } = kitchens.find((k) => k.title === "Shawarma")!;
// Width of the slate with the names below the wraps.
const slate = 1.12;
const spits = [
  { x: 0.56, steak: false },
  { x: 1.02, steak: true },
];

// A man with a fez and a proud moustache in a yellow circle.
function face(g: Brush, x: number, y: number, r: number, round = true) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.lineJoin = g.lineCap = "round";
  if (round) {
    g.fillStyle = "#" + yellow;
    g.beginPath();
    g.arc(0, 0, 1, 0, Math.PI * 2);
    g.fill();
  }
  const shape = (draw: () => void, fill?: string, width = 0.045) => {
    g.beginPath();
    draw();
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (width) {
      g.strokeStyle = "#" + ink;
      g.lineWidth = width;
      g.stroke();
    }
  };
  const dark = "#" + ink,
    paper = "#" + yellow;
  // Neck, then jaw and ear.
  shape(
    () => {
      g.moveTo(-0.3, 0.5);
      g.quadraticCurveTo(-0.36, 0.68, -0.26, 0.74);
      g.quadraticCurveTo(0.12, 0.8, 0.34, 0.5);
      g.lineTo(0.36, 0.28);
      g.quadraticCurveTo(0, 0.62, -0.3, 0.5);
    },
    dark,
    0.02,
  );
  shape(() => {
    g.moveTo(-0.43, -0.2);
    g.bezierCurveTo(-0.47, 0.06, -0.47, 0.32, -0.36, 0.46);
    g.bezierCurveTo(-0.24, 0.6, 0.02, 0.56, 0.2, 0.38);
    g.bezierCurveTo(0.34, 0.24, 0.4, 0.06, 0.4, -0.14);
  }, paper);
  shape(() => {
    g.ellipse(0.43, 0.06, 0.09, 0.15, 0.25, 0, Math.PI * 2);
  }, paper);
  shape(() => g.arc(0.43, 0.07, 0.045, 0.6, 4.4), undefined, 0.03);
  // Side hair in front of the ear.
  shape(
    () => {
      g.moveTo(0.22, -0.16);
      g.lineTo(0.42, -0.16);
      g.lineTo(0.36, 0.1);
      g.quadraticCurveTo(0.27, 0.0, 0.22, -0.16);
    },
    dark,
    0.01,
  );
  // The hat, its right side lies in the shade.
  const hat = () => {
    g.moveTo(-0.5, -0.2);
    g.bezierCurveTo(-0.46, -0.45, -0.38, -0.62, -0.3, -0.7);
    g.bezierCurveTo(-0.1, -0.82, 0.3, -0.78, 0.45, -0.66);
    g.bezierCurveTo(0.52, -0.5, 0.52, -0.3, 0.47, -0.08);
    g.bezierCurveTo(0.2, -0.24, -0.2, -0.3, -0.5, -0.2);
  };
  shape(hat, paper, 0.05);
  shape(
    () => {
      g.moveTo(0.45, -0.66);
      g.bezierCurveTo(0.52, -0.5, 0.52, -0.3, 0.47, -0.08);
      g.lineTo(0.33, -0.15);
      g.bezierCurveTo(0.42, -0.34, 0.42, -0.5, 0.33, -0.66);
    },
    dark,
    0.02,
  );
  shape(
    () => {
      g.moveTo(-0.24, -0.66);
      g.quadraticCurveTo(-0.08, -0.74, 0.02, -0.68);
      g.quadraticCurveTo(-0.1, -0.66, -0.24, -0.62);
    },
    dark,
    0.01,
  );
  // Brows, eyes and nose.
  for (const [a, b] of [
    [-0.4, -0.19],
    [0.0, 0.24],
  ]) {
    shape(
      () => {
        g.moveTo(a, -0.06);
        g.quadraticCurveTo((a + b) / 2, -0.2, b, -0.08);
      },
      undefined,
      0.065,
    );
    shape(
      () => {
        g.moveTo(a + 0.04, 0.04);
        g.quadraticCurveTo((a + b) / 2, -0.03, b - 0.03, 0.04);
      },
      undefined,
      0.04,
    );
  }
  shape(
    () => {
      g.moveTo(-0.13, 0.02);
      g.quadraticCurveTo(-0.24, 0.16, -0.18, 0.2);
      g.lineTo(-0.04, 0.2);
    },
    undefined,
    0.035,
  );
  // Smile below the moustache.
  shape(
    () => {
      g.moveTo(-0.3, 0.32);
      g.quadraticCurveTo(-0.1, 0.5, 0.12, 0.32);
      g.quadraticCurveTo(-0.1, 0.38, -0.3, 0.32);
    },
    "#fffaf0",
    0.03,
  );
  shape(
    () => {
      g.moveTo(-0.11, 0.22);
      g.bezierCurveTo(-0.28, 0.16, -0.36, 0.34, -0.6, 0.2);
      g.bezierCurveTo(-0.5, 0.42, -0.26, 0.42, -0.11, 0.3);
      g.bezierCurveTo(0.04, 0.42, 0.26, 0.4, 0.36, 0.16);
      g.bezierCurveTo(0.14, 0.32, 0.06, 0.16, -0.11, 0.22);
    },
    dark,
    0.015,
  );
  g.restore();
}
function lettering(g: Brush, x: number, y: number, h: number) {
  g.fillStyle = "#" + yellow;
  words(
    g,
    "MR.",
    x - h * 1.72,
    y + h * 0.02,
    h * 1.5,
    h * 0.98,
    `italic 900 * ${display}`,
  );
  words(g, "ZWIRBEL", x + h * 0.86, y, h * 3.3, h, `900 * ${display}`);
}
function board(g: Brush, w: number, h: number) {
  g.fillStyle = "#" + black;
  g.fillRect(0, 0, w, h);
  lettering(g, w / 2, h * 0.42, h * 0.62);
  g.fillStyle = "#" + white;
  words(
    g,
    "STEAK & CHICKEN SHAWARMA",
    w / 2,
    h * 0.86,
    w * 0.8,
    h * 0.16,
    `900 * ${display}`,
  );
}
const badge = (g: Brush, w: number) => {
  g.clearRect(0, 0, w, w);
  face(g, w / 2, w / 2, w * 0.49);
};

// ----------------------------------------------------------------- Counter
function counter(c: Clay) {
  // Steel trays with everything that goes into the bread.
  const trays: [string[], number][] = [
    [["e23b2c", "f0604c"], -1.12],
    [["6fa83c", "93c95a", "4d8a2f"], -0.86],
    [["8d3564", "b4568a"], -0.6],
  ];
  for (const [colors, x] of trays) {
    c.box(steel, x, table + 0.045, 0.22, 0.24, 0.09, 0.36, { soft: 0.015 });
    c.box("6d7378", x, table + 0.092, 0.22, 0.21, 0.006, 0.33, { soft: 0 });
    for (let i = 0; i < 26; i++)
      c.ball(
        colors[i % colors.length],
        x - 0.08 + 0.16 * ((i * 0.7549) % 1),
        table + 0.1 + 0.012 * (i % 3),
        0.09 + 0.26 * ((i * 0.5698) % 1),
        0.055,
        0.03,
        0.04,
        { yaw: i, sides: 8, rings: 5 },
      );
  }
  // Sauces in squeeze bottles: garlic, sesame, hot.
  for (const [i, color] of [white, "e9cf98", "d8392b"].entries()) {
    const x = -0.3 + i * 0.1;
    c.lathe(
      color,
      x,
      table + 0.11,
      0.34,
      0.08,
      0.22,
      0.08,
      along([
        [0, -1],
        [1, -1],
        [1, 0.35],
        [0.62, 0.55],
        [0.2, 0.7],
        [0.12, 1],
        [0, 1],
      ]),
      { sides: 14, rings: 18, shade: 0.06 },
    );
  }
  // Stack of flatbread.
  for (let i = 0; i < 7; i++)
    c.lathe(
      i % 2 ? "ecca92" : "f1d6a4",
      0.12 + 0.008 * Math.sin(i * 3),
      table + 0.012 + i * 0.016,
      0.26 + 0.008 * Math.cos(i * 2),
      0.27,
      0.016,
      0.27,
      along(disc),
      {
        sides: 22,
        rings: 6,
        paint: (_, a) => [
          Math.sin(a * 7 + i * 2) > 0.7 ? "c98d47" : "f1d6a4",
          1,
        ],
      },
    );
  // Sloping holders for the wraps that are offered, the big ones among them.
  for (const { x } of offers) {
    c.box(steel, x, table + 0.055, -0.34, 0.22, 0.016, 0.31, {
      pitch: -0.42,
      soft: 0,
    });
    c.box(gold, x, table + 0.02, -0.485, 0.22, 0.04, 0.02, { soft: 0 });
    for (const s of [-1, 1])
      c.box(steel, x + s * 0.1, table + 0.05, -0.22, 0.016, 0.1, 0.02, {
        soft: 0,
      });
  }
  // Grills behind the spits, their coils glow.
  for (const { x } of spits) {
    c.box(steel, x, table + 0.02, 0.28, 0.4, 0.04, 0.46, { soft: 0.012 });
    c.box("7c8287", x, table + 0.5, 0.52, 0.4, 0.94, 0.06, { soft: 0.012 });
    for (const s of [-1, 1])
      c.box(steel, x + s * 0.2, table + 0.5, 0.45, 0.018, 0.94, 0.16, {
        soft: 0,
      });
    for (let i = 0; i < 6; i++)
      c.box(
        i % 2 ? "ffb448" : "bf6231",
        x,
        table + 0.16 + i * 0.13,
        0.483,
        0.32,
        0.035,
        0.012,
        { soft: 0 },
      );
    c.box(steel, x, table + 0.99, 0.4, 0.42, 0.03, 0.3, { soft: 0 });
  }
}
// The turning meat: layer upon layer, wide at the top, browned at the edges.
function spit(c: Clay, steak: boolean) {
  const tones = steak
    ? ["4d2716", "713d22", "8c5130", "5d311c"]
    : ["c27a33", "dda04f", "a8602a", "efbf77"];
  c.beam("d5dade", [0, 0, 0], [0, 0.95, 0], 0.022);
  c.lathe(steel, 0, 0.03, 0, 0.26, 0.02, 0.26, along(disc), {
    sides: 20,
    rings: 6,
  });
  for (let i = 0; i < 13; i++) {
    const t = i / 12,
      w = 0.17 + 0.13 * Math.sin(0.35 + t * 1.5);
    c.lathe(
      tones[i % 4],
      0.006 * Math.sin(i * 2.3),
      0.11 + i * 0.052,
      0.006 * Math.cos(i * 1.9),
      w,
      0.064,
      w,
      along([
        [0, -1],
        [0.9, -0.8],
        [1, 0],
        [0.94, 0.8],
        [0, 1],
      ]),
      {
        sides: 20,
        rings: 8,
        lump: 0.09,
        yaw: i,
        paint: (v, a) => [
          tones[Math.floor(1.99 + 1.99 * Math.sin(a * 4 + i * 1.7 + v * 2))] ??
            tones[1],
          1.04,
        ],
      },
    );
  }
  // Onion and tomato on top.
  c.ball(steak ? "d8392b" : "f3e7cf", 0, 0.8, 0, 0.13, 0.09, 0.13, {
    sides: 14,
    rings: 8,
  });
  c.ball(steak ? "f3e7cf" : "d8392b", 0, 0.87, 0, 0.09, 0.07, 0.09, {
    sides: 14,
    rings: 8,
  });
}

// ------------------------------------------------------------------ Vendor
const skin = "d79a68";
function vendor(c: Clay) {
  const y = 1.3;
  c.lathe(
    ink,
    0,
    0.72,
    0,
    0.56,
    0.62,
    0.42,
    along([
      [0.8, -1],
      [0.88, -0.5],
      [0.92, 0],
      [0.98, 0.5],
      [0.72, 0.86],
      [0.32, 1],
      [0, 1],
    ]),
    { sides: 24, rings: 18, shade: 0.1 },
  );
  // Yellow apron over the shirt.
  c.lathe(
    yellow,
    0,
    0.62,
    -0.012,
    0.57,
    0.46,
    0.44,
    along([
      [0.86, -1],
      [0.93, 0],
      [0.98, 1],
    ]),
    { sides: 24, rings: 8 },
  );
  for (const s of [-1, 1]) {
    c.beam(ink, [s * 0.12, 0, 0], [s * 0.12, 0.5, 0], 0.19);
    c.beam(gold, [s * 0.13, 0.82, -0.2], [s * 0.1, 1.0, -0.12], 0.03);
  }
  c.ball(skin, 0, 1.03, 0, 0.2, 0.2, 0.2, { sides: 14, rings: 8 });
  c.ball(skin, 0, y, 0, 0.5, 0.54, 0.48, { sides: 26, rings: 18, shade: 0.08 });
  c.ball(skin, 0, y - 0.15, -0.05, 0.36, 0.28, 0.36, {
    sides: 20,
    rings: 12,
    shade: 0.08,
  });
  for (const s of [-1, 1]) {
    c.ball(skin, s * 0.25, y - 0.01, 0.01, 0.06, 0.12, 0.09, {
      sides: 10,
      rings: 7,
    });
    // Dark hair at the sides, eyes, warm brows.
    c.ball(ink, s * 0.208, y + 0.07, 0.03, 0.1, 0.2, 0.32, {
      sides: 12,
      rings: 8,
    });
    c.ball("fff7ec", s * 0.095, y + 0.03, -0.222, 0.082, 0.08, 0.03, {
      sides: 14,
      rings: 8,
    });
    c.ball("33201a", s * 0.093, y + 0.028, -0.234, 0.052, 0.06, 0.026, {
      sides: 14,
      rings: 8,
    });
    c.ball("ffffff", s * 0.093 - 0.012, y + 0.043, -0.247, 0.015, 0.017, 0.01, {
      sides: 8,
      rings: 5,
    });
    c.sweep(
      (t) => [
        s * (0.045 + 0.105 * t),
        y + 0.098 + 0.02 * Math.sin(t * 2.4),
        -0.232 + 0.035 * t,
      ],
      (t) => [0.011 * Math.sin(0.5 + t * 2.4), 0.014],
      () => [ink, 1],
      { ref: [0, 0, 1], rings: 10, sides: 8 },
    );
    // Half of the moustache, curled up at its tip.
    c.sweep(
      (t) => [
        s * (0.004 + 0.175 * t),
        y - 0.088 - 0.04 * Math.sin(t * 2.7) + 0.062 * t ** 3,
        -0.262 + 0.075 * t * t,
      ],
      (t) => {
        const k = 0.03 * Math.sin(0.75 + t * 2.35) + 0.002;
        return [k, k];
      },
      () => [ink, 1.05],
      { ref: [0, 0, 1], rings: 16, sides: 10 },
    );
  }
  c.ball(skin, 0, y - 0.035, -0.25, 0.075, 0.07, 0.075, {
    sides: 14,
    rings: 9,
  });
  // A broad smile below it.
  c.sweep(
    (t) => [
      -0.075 + 0.15 * t,
      y - 0.165 - 0.02 * Math.sin(Math.PI * t),
      -0.222 - 0.018 * Math.sin(Math.PI * t),
    ],
    (t) => [
      0.012 * Math.sin(Math.PI * Math.min(0.98, Math.max(0.02, t))) + 0.001,
      0.014,
    ],
    () => ["fffaf0", 1],
    { ref: [0, 0, 1], rings: 12, sides: 8 },
  );
  // Yellow fez with a dark rim and tassel.
  c.lathe(
    yellow,
    0,
    y + 0.29,
    0.02,
    0.45,
    0.24,
    0.43,
    along([
      [1, -1],
      [0.97, -0.6],
      [0.84, 0.9],
      [0.78, 1],
      [0, 1.03],
    ]),
    {
      sides: 28,
      rings: 14,
      shade: 0.08,
      paint: (v) => [v < -0.66 ? ink : yellow, 1.03],
    },
  );
  c.beam(ink, [0, y + 0.41, 0.02], [0.17, y + 0.4, 0.02], 0.012);
  c.beam(ink, [0.17, y + 0.4, 0.02], [0.19, y + 0.27, 0.02], 0.022);
}
// Arm around its shoulder, black glove at the end. The right one has the knife.
function arm(c: Clay, knife: boolean) {
  const hand: P3 = [0, -0.17, -0.27];
  c.sweep(
    (t) => [0, -0.17 * Math.sin(t * 1.57), -0.27 * (1 - Math.cos(t * 1.57))],
    (t) => [0.062 - 0.016 * t, 0.062 - 0.016 * t],
    (t) => [t < 0.42 ? ink : skin, 1],
    { ref: [1, 0, 0], rings: 14, sides: 12 },
  );
  c.ball(ink, hand[0], hand[1], hand[2] - 0.02, 0.12, 0.11, 0.13, {
    sides: 14,
    rings: 9,
  });
  if (!knife) return;
  c.beam(
    "3a2a22",
    [0, hand[1], hand[2] - 0.05],
    [0, hand[1] + 0.03, hand[2] - 0.14],
    0.03,
  );
  c.beam(
    "dfe4e7",
    [0, hand[1] + 0.03, hand[2] - 0.14],
    [0, hand[1] + 0.16, hand[2] - 0.42],
    0.006,
    0.045,
  );
}

// ------------------------------------------------------------------ Bodies
function balloons(c: Clay, x: number, z: number, base: number) {
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      r = 0.27 * Math.sqrt((i + 0.4) / 13),
      y = base + 0.95 + 0.3 * ((i * 0.618) % 1) + 0.16 * (1 - r / 0.27);
    const p: P3 = [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    c.lathe(
      i % 3 === 1 ? "fbf6ea" : i % 3 ? yellow : gold,
      p[0],
      p[1],
      p[2],
      0.25,
      0.31,
      0.25,
      // Round on top, drawn together towards the knot.
      (t) => [
        Math.sin(Math.PI * t) * (0.86 + 0.16 * t),
        -Math.cos(Math.PI * t),
      ],
      { sides: 22, rings: 18, shade: 0.1 },
    );
    c.beam("e8e2d4", [p[0], p[1] - 0.15, p[2]], [x, base, z], 0.004);
  }
}
function bulbs(c: Clay, y: number, z: number, list: number[]) {
  for (const x of list)
    c.ball("ffcf76", x, y, z, 0.09, 0.1, 0.09, { sides: 10, rings: 7 });
}
function stand(c: Clay) {
  canopy(c, [ink, yellow], 2.24, 2.54);
  c.box(black, 0, 0.42, 0, 2.62, 0.76, 1.24);
  c.box(ink, 0, 0.06, 0, 2.5, 0.12, 1.14);
  c.box(soft, 0, 0.81, 0, 2.74, 0.06, 1.38, { soft: 0.02 });
  c.box(yellow, 0, 0.765, -0.66, 2.7, 0.03, 0.05, { soft: 0 });
  c.box(yellow, 0, 0.14, -0.625, 2.62, 0.03, 0.02, { soft: 0 });
  // Name board on the canopy.
  c.box(black, 0, 2.78, -0.62, 2.3, 0.6, 0.07, { soft: 0.02 });
  for (const x of [-0.85, 0.85])
    c.beam(black, [x, 2.3, -0.58], [x, 2.6, -0.6], 0.05);
  c.beam(ink, [-1.25, 2.12, -0.3], [1.25, 2.12, -0.3], 0.012);
  bulbs(c, 2.05, -0.3, [-0.95, -0.32, 0.32, 0.95]);
  // Fridge with drinks on the left, crates and balloons on the right.
  const fx = -1.8;
  c.box(black, fx, 0.86, 0.5, 0.66, 1.72, 0.6, { soft: 0.03 });
  c.box("c9dde0", fx, 0.9, 0.19, 0.54, 1.36, 0.02, { soft: 0 });
  c.box(yellow, fx, 1.655, 0.19, 0.6, 0.1, 0.03, { soft: 0 });
  c.beam(steel, [fx + 0.23, 0.7, 0.16], [fx + 0.23, 1.15, 0.16], 0.025);
  for (let j = 0; j < 4; j++) {
    c.box(steel, fx, 0.32 + j * 0.32, 0.17, 0.52, 0.015, 0.03, { soft: 0 });
    for (let i = 0; i < 5; i++)
      c.lathe(
        ["d8392b", "f39a3d", "4c9a56", "f7f2e6", "3f78c2"][(i + j * 2) % 5],
        fx - 0.2 + i * 0.1,
        0.42 + j * 0.32,
        0.165,
        0.07,
        0.18,
        0.03,
        along([
          [0.9, -1],
          [1, 0.2],
          [0.45, 0.65],
          [0.45, 1],
          [0, 1],
        ]),
        { sides: 10, rings: 12 },
      );
  }
  crates(c, 1.8, 0.45);
  balloons(c, 1.8, 0.45, 0.64);
}
function crates(c: Clay, x: number, z: number) {
  for (const [j, colors] of [
    ["6fa83c", "4d8a2f"],
    ["e23b2c", "f0604c"],
  ].entries()) {
    const y = j * 0.32;
    for (const s of [-1, 1]) {
      for (const h of [0.07, 0.17, 0.27]) {
        c.box("c59058", x, y + h, z + s * 0.2, 0.6, 0.07, 0.018, { soft: 0 });
        c.box("b57f49", x + s * 0.29, y + h, z, 0.018, 0.07, 0.4, { soft: 0 });
      }
    }
    c.box("8f6238", x, y + 0.12, z, 0.56, 0.2, 0.38, { soft: 0 });
    for (let i = 0; i < 15; i++)
      c.ball(
        colors[i % 2],
        x - 0.22 + (i % 5) * 0.11,
        y + 0.26,
        z - 0.13 + Math.floor(i / 5) * 0.13,
        0.11,
        0.1,
        0.11,
        { sides: 10, rings: 7 },
      );
  }
}
// Small vintage van. The side towards the lane opens over the counter.
const van = { left: -2.15, right: 2.15, back: 1.5, open: [-1.5, 1.32] };
function truck(c: Clay) {
  const { left, right, back } = van,
    [from, to] = van.open,
    front = -0.52,
    nose = 1.52;
  const wall = (
    a: number,
    b: number,
    low: number,
    high: number,
    color = black,
  ) =>
    c.box(
      color,
      (a + b) / 2,
      (low + high) / 2,
      front,
      b - a,
      high - low,
      0.07,
      { soft: 0.015 },
    );
  // Side with the hatch.
  wall(left, nose, 0.34, 0.8);
  wall(left, from, 0.8, 2.12);
  wall(to, nose, 0.8, 2.12);
  wall(left, nose, 2.12, 2.72);
  // Back, end wall, floor and roof.
  c.box(black, (left + nose) / 2, 1.53, back, nose - left, 2.38, 0.07, {
    soft: 0.02,
  });
  c.box(black, left, 1.53, (front + back) / 2, 0.07, 2.38, back - front, {
    soft: 0.02,
  });
  c.box(
    soft,
    (left + nose) / 2,
    0.36,
    (front + back) / 2,
    nose - left,
    0.08,
    back - front,
    { soft: 0 },
  );
  c.box(
    "e9e3d6",
    (left + nose) / 2,
    2.66,
    (front + back) / 2,
    nose - left - 0.1,
    0.05,
    back - front - 0.1,
    { soft: 0 },
  );
  c.box(
    yellow,
    (left + nose) / 2,
    2.75,
    (front + back) / 2,
    nose - left + 0.1,
    0.1,
    back - front + 0.14,
    { soft: 0.045 },
  );
  c.box(
    gold,
    (left + nose) / 2,
    2.83,
    (front + back) / 2,
    nose - left - 0.3,
    0.08,
    back - front - 0.3,
    { soft: 0.03 },
  );
  // Yellow stripe all around.
  c.box(
    yellow,
    (left + nose) / 2,
    0.38,
    front - 0.01,
    nose - left,
    0.06,
    0.07,
    { soft: 0 },
  );
  // Kitchen wall inside with tiles and a shelf.
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 12; i++)
      c.box(
        (i + j) % 2 ? "f3ecdc" : "ebe2cf",
        left + 0.22 + i * 0.29,
        1.05 + j * 0.2,
        back - 0.05,
        0.27,
        0.18,
        0.02,
        { soft: 0 },
      );
  c.box("b98a5a", -0.6, 1.92, back - 0.18, 1.9, 0.04, 0.24, { soft: 0 });
  for (let i = 0; i < 8; i++)
    c.lathe(
      ["d8392b", yellow, "4c9a56", "f39a3d"][i % 4],
      -1.4 + i * 0.23,
      2.03,
      back - 0.18,
      0.13,
      0.18,
      0.13,
      along(disc),
      { sides: 14, rings: 6 },
    );
  // Counter through the opening, on two brackets.
  c.box(soft, (from + to) / 2, 0.81, -0.03, to - from + 0.06, 0.06, 1.3, {
    soft: 0.02,
  });
  c.box(yellow, (from + to) / 2, 0.8, -0.685, to - from + 0.06, 0.045, 0.03, {
    soft: 0,
  });
  c.box(soft, (from + to) / 2, 0.6, 0.5, to - from, 0.4, 0.06, { soft: 0 });
  // Frame of the opening, and the flap that opens upwards as a roof.
  for (const x of [from, to])
    c.box(yellow, x, 1.46, front - 0.02, 0.05, 1.3, 0.08, { soft: 0 });
  const stripes = 12,
    wide = (to - from + 0.12) / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = from - 0.06 + (i + 0.5) * wide,
      color = i % 2 ? yellow : ink;
    c.box(color, x, 2.235, -0.79, wide, 0.04, 0.52, { pitch: 0.24, soft: 0 });
    c.lathe(
      color,
      x,
      2.235,
      -1.045,
      wide,
      0.15,
      0.03,
      along([
        [0, -1],
        [0.6, -0.86],
        [0.92, -0.4],
        [1, 0.1],
        [1, 1],
      ]),
      { sides: 12, rings: 8 },
    );
  }
  for (const x of [from + 0.03, to - 0.03])
    c.beam(steel, [x, 1.86, front - 0.03], [x, 2.27, -0.98], 0.022);
  // Name board along the edge of the roof.
  c.box(black, -0.3, 3.08, -0.44, 2.5, 0.64, 0.07, { soft: 0.02 });
  for (const x of [-1.2, 0.6])
    c.beam(black, [x, 2.78, -0.2], [x, 3.2, -0.42], 0.05);
  bulbs(c, 2.5, 0.2, [-1.1, -0.35, 0.4, 1.0]);
  // Cab: round nose, big windscreen, lamps.
  c.box(
    yellow,
    1.78,
    0.86,
    (front + back) / 2,
    0.66,
    0.96,
    back - front + 0.02,
    { soft: 0.1 },
  );
  c.box(black, 1.7, 1.72, (front + back) / 2, 0.5, 0.94, back - front - 0.06, {
    soft: 0.1,
  });
  c.box(
    "9cc4cf",
    1.945,
    1.72,
    (front + back) / 2,
    0.03,
    0.62,
    back - front - 0.4,
    { soft: 0 },
  );
  c.box(black, 1.955, 1.72, (front + back) / 2, 0.03, 0.62, 0.05, { soft: 0 });
  c.box("9cc4cf", 1.72, 1.72, front + 0.015, 0.3, 0.56, 0.03, { soft: 0 });
  c.box(yellow, 1.7, 2.24, (front + back) / 2, 0.58, 0.1, back - front + 0.04, {
    soft: 0.04,
  });
  for (const s of [-1, 1]) {
    const z = (front + back) / 2 + s * 0.68;
    c.ball(steel, right - 0.05, 0.98, z, 0.09, 0.27, 0.27, {
      sides: 18,
      rings: 10,
    });
    c.ball("ffcf76", right - 0.02, 0.98, z, 0.08, 0.21, 0.21, {
      sides: 18,
      rings: 10,
    });
  }
  for (let i = 0; i < 4; i++)
    c.box(
      ink,
      right - 0.035,
      0.68 + i * 0.07,
      (front + back) / 2,
      0.02,
      0.035,
      0.7,
      { soft: 0 },
    );
  c.box(
    steel,
    right - 0.02,
    0.36,
    (front + back) / 2,
    0.12,
    0.13,
    back - front + 0.06,
    { soft: 0.03 },
  );
  // Mirror and wheels.
  c.beam(ink, [1.86, 1.7, front - 0.02], [1.94, 1.74, front - 0.16], 0.02);
  c.box(ink, 1.95, 1.72, front - 0.18, 0.04, 0.24, 0.13, { soft: 0.015 });
  for (const x of [-1.35, 1.5])
    for (const z of [front - 0.0, back - 0.02]) {
      const s = z < 0.4 ? -1 : 1;
      c.lathe(
        ink,
        x,
        0.3,
        z,
        0.58,
        0.22,
        0.58,
        along([
          [0, -1],
          [0.86, -1],
          [1, -0.7],
          [1, 0.7],
          [0.86, 1],
          [0, 1],
        ]),
        {
          sides: 26,
          rings: 15,
          pitch: Math.PI / 2,
        },
      );
      c.lathe(white, x, 0.3, z + s * 0.115, 0.32, 0.02, 0.32, along(disc), {
        sides: 22,
        rings: 6,
        pitch: Math.PI / 2,
      });
      c.lathe(yellow, x, 0.3, z + s * 0.128, 0.15, 0.03, 0.15, along(disc), {
        sides: 18,
        rings: 6,
        pitch: Math.PI / 2,
      });
    }
  balloons(c, left + 0.1, -0.72, 0.62);
  c.beam(steel, [left + 0.1, 0, -0.72], [left + 0.1, 0.64, -0.72], 0.02);
  c.box(ink, left + 0.1, 0.02, -0.72, 0.2, 0.04, 0.2, { soft: 0 });
}

export function shawarmaPlace(
  scene: Scene,
  root: TransformNode,
  brighten: (r: TransformNode, k: number) => void,
) {
  const { paint, panel } = signPainter(scene);
  // One picture for the round signs and the paper around the wraps.
  const emblem = paint("Mr. Zwirbel", 0.9, 0.9, badge, 0.62);
  emblem.diffuseTexture!.hasAlpha = true;
  const shared = assemble(scene, "Theke Shawarma", counter, root);
  brighten(shared.root, 0.24);
  const lanterns = [...shared.lanterns];
  const turning = spits.map(({ x, steak }) => {
    const { root: node } = assemble(
      scene,
      "Spieß",
      (c) => spit(c, steak),
      root,
    );
    node.position.set(x, table + 0.03, 0.27);
    brighten(node, 0.34);
    return node;
  });
  const man = assemble(scene, "Mr. Zwirbel", vendor, root).root;
  man.position.set(0.08, 0.1, 0.98);
  man.rotation.y = 0.12;
  const arms = [1, -1].map((s) => {
    const { root: node } = assemble(scene, "Arm", (c) => arm(c, s > 0), man);
    node.position.set(s * 0.25, 0.9, -0.02);
    return node;
  });
  for (const node of [man, ...arms]) brighten(node, 0.26);
  const sign = (
    parent: TransformNode,
    at: P3,
    w: number,
    h: number,
    draw: ((g: Brush, w: number, h: number) => void) | StandardMaterial,
    turn: P3 = [0, 0, 0],
  ) => {
    const mesh = panel("Mr. Zwirbel", at, w, h, draw, turn, 0.62);
    mesh.unfreezeWorldMatrix();
    mesh.parent = parent;
    return mesh;
  };
  sign(man, [0, 0.72, -0.236], 0.2, 0.2, emblem, [0.06, 0, 0]);
  const bodies = Object.fromEntries(
    (
      [
        ["stand", stand],
        ["truck", truck],
      ] as const
    ).map(([kind, draw]) => {
      const made = assemble(scene, "Shawarma " + kind, draw, root);
      lanterns.push(...made.lanterns);
      brighten(made.root, 0.14);
      return [kind, made.root];
    }),
  ) as Record<Body, TransformNode>;
  sign(bodies.stand, [0, 2.78, -0.66], 2.2, 0.52, board);
  sign(bodies.stand, [0, 0.45, -0.632], 0.5, 0.5, emblem);
  sign(bodies.truck, [-0.3, 3.08, -0.482], 2.4, 0.57, board);
  sign(bodies.truck, [-0.09, 0.59, -0.562], 0.36, 0.36, emblem);
  // Round sign on the end of the van and one that sticks out.
  sign(bodies.truck, [van.left - 0.042, 1.55, 0.5], 1.1, 1.1, emblem, [
    0,
    Math.PI / 2,
    0,
  ]);
  // Prices on a slate next to the wraps.
  const card = (g: Brush, w: number, h: number) => {
    g.fillStyle = "#" + ink;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#" + yellow;
    g.lineWidth = h * 0.03;
    g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
    for (const { x, dish } of offers) {
      const big = dish.endsWith("Xxl"),
        at = w * (0.5 + x / slate),
        text = big ? "XXL" : dish.toUpperCase();
      g.fillStyle = "#" + (big ? white : yellow);
      words(g, text, at, h * 0.5, w * 0.2, h * 0.5, `900 * ${display}`);
    }
  };
  sign(root, [0, table + 0.03, -0.585], slate, 0.1, card, [0.75, 0, 0]);

  let kind: Body = "stand";
  const show = (next: Body) => {
    kind = next;
    for (const [name, node] of Object.entries(bodies))
      node.setEnabled(name === next);
    // Inside the van he stands on its floor.
    man.position.y = next === "truck" ? 0.28 : 0.1;
  };
  show(kind);
  let time = 0;
  return {
    lanterns,
    kind: () => kind,
    show,
    // The logo on the paper around the wraps.
    label(parent: TransformNode, xxl: boolean) {
      const w = xxl ? 0.098 : 0.074;
      for (const s of [-1, 1])
        sign(parent, [0, w * 0.7, s * (xxl ? 0.077 : 0.0595)], w, w, emblem, [
          0,
          s > 0 ? Math.PI : 0,
          0,
        ]);
    },
    update(dt: number, near: boolean) {
      if (!near) return;
      time += dt;
      turning.forEach((node, i) => (node.rotation.y = time * (i ? 0.5 : 0.62)));
      // He carves for a while, then looks up again.
      const busy = 0.5 + 0.5 * Math.sin(time * 0.55),
        cut = busy > 0.35 ? 1 : busy / 0.35;
      man.rotation.y = 0.12 - 0.62 * cut;
      man.position.x = 0.08 + 0.02 * Math.sin(time * 1.3);
      arms[0].rotation.set(
        -0.95 * cut - 0.1 + 0.17 * cut * Math.sin(time * 5.2),
        0.25 * cut,
        0,
      );
      arms[1].rotation.set(-0.35 * cut - 0.12, -0.3 * cut, 0);
    },
  };
}
