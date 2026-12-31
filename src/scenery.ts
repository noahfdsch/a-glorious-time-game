import type { Scene } from "@babylonjs/core/scene";
import type { Mesh } from "@babylonjs/core/Meshes/mesh";
import { build } from "./mesh";
import { clay, dice, lanternColors, type Clay, type P3 } from "./clay";
import { cottage, roof } from "./facades";
import { marketGate } from "./gate";
import { nokomi } from "./nokomi";
import { cafeFront } from "./cafe";
import { boulderWall } from "./bouldering";
import { dressPond } from "./pond";
import { plantRice } from "./paddies";
import { growGroves } from "./trees";
import type { sites, Piece } from "./sites";
import { bank, lookout, tower } from "./land";

type Sites = ReturnType<typeof sites>;
const greens = new Set(
  "428445 427b60 44774c 699554 397d66 649747 407c70 4a9755 73a348 94bf44 74a848 498646 497364 426b58".split(
    " ",
  ),
);
const rocks = new Set("936054 495569 537571 385764 9d7966 68817c".split(" "));
// Timber instead of near-black, sandstone instead of plain pink.
const warmer: Record<string, string> = {
  "503e44": "573a2f",
  db9eb3: "dcbfae",
  "385764": "8f8a80",
};
const foliage = ["307654", "459352", "6aae47", "92c247", "5c9c46"];
const stone = ["a59a8a", "8f8a80", "b8a994", "7f8580"];

// The draft replaces only what is drawn. Positions, sizes and collisions come from sites().
export function dressWorld(
  scene: Scene,
  { pieces, houses, lush }: Sites,
  keep: (p: Piece) => boolean,
) {
  const c = clay();
  for (const p of pieces) {
    if (keep(p) || p.slot === "cafe") continue;
    c.in(p.slot ?? "");
    piece(c, p);
  }
  c.in("");
  for (const house of houses) cottage(c, house);
  cafeFront(c);
  latticeTower(c);
  nokomi(c);
  marketGate(c);
  pavilion(c);
  boulderWall(c);
  dressPond(c);
  plantRice(c);
  const parts = build(c, scene);
  // Low crowns between the lookout and the rice fields keep the view open.
  const groves = growGroves(
    scene,
    lush.map((t) =>
      t.x > 92 && t.x < 124 && t.z > 80 && t.z < 90
        ? { ...t, size: t.size * 0.55 }
        : t,
    ),
  );
  const optional = (name: string) =>
    [...parts, ...groves].filter((p) => p.group === name).map((p) => p.mesh);
  return {
    lanterns: parts
      .filter((p) => lanternColors.includes(p.kind))
      .map((p) => p.mesh) as Mesh[],
    optional,
  };
}

function piece(c: Clay, p: Piece) {
  const { x, z, w, h, d, kind } = p;
  const color = warmer[p.color] ?? p.color;
  const y = p.base + h / 2,
    soil = bank(x, z);
  const turned = { yaw: p.yaw, pitch: p.turn, roll: p.tilt };
  const rand = dice(x, z, Math.round(p.base * 7));
  if (kind === "box") {
    c.box(color, x, y, z, w, h, d, { ...turned, soil });
    if (p.color === "385764") c.near(() => caveRock(c, p, rand));
  } else if (kind === "pond") {
    const water = color === "43b9ce";
    c.lathe(
      color,
      x,
      y,
      z,
      w,
      h,
      d,
      (t) => [Math.min(1, 2 - t * 2), t < 0.5 ? -1 : 1],
      {
        sides: 40,
        rings: 12,
        shade: 0,
        paint: (_, a) => [
          water ? (Math.sin(a * 9) > 0.5 ? "7fd6da" : "4fc0cf") : color,
          1,
        ],
      },
    );
  } else if (kind === "round") {
    const big = Math.min(w, d, h) > 2.6;
    if ((color === "497364" || color === "426b58") && big) {
      // The cave walls stay behind the vault that lines the inside.
      const out = color === "497364" ? Math.sign(z - 150) * 1.35 : 0;
      boulder(c, x, y, z + out, w, h, d, rand, false);
    } else if (greens.has(color) && big) knoll(c, p, soil);
    else if (greens.has(color) && w > 0.9 && h > 0.45)
      shrub(c, x, p.base, z, w, h, d, rand);
    else if (rocks.has(color))
      boulder(
        c,
        x,
        y,
        z,
        w,
        h,
        d,
        rand,
        color === "936054" || color === "9d7966",
      );
    else if (color === "ff2719" && h > 0.5) {
      // Silk lantern with ribs, cap and tassel.
      c.lathe(
        color,
        x,
        y,
        z,
        w,
        h,
        d,
        (t) => [Math.sin(Math.PI * (0.13 + 0.74 * t)), t * 2 - 1],
        {
          sides: 12,
          rings: 6,
          shade: 0.1,
          paint: (_, a) => [color, Math.sin(a * 6) > 0 ? 1.12 : 0.8],
        },
      );
      for (const s of [-1, 1])
        c.box("f0a83c", x, y + s * h * 0.5, z, w * 0.45, 0.06, d * 0.45);
      c.box("d9442c", x, y - h * 0.72, z, 0.05, h * 0.42, 0.05);
    } else c.ball(color, x, y, z, w, h, d, { ...turned, soil: -1e3 });
  } else if (color === "407c70") karst(c, x, p.base, z, w, h, rand);
  else if (color === "9fb83d" || color === "aacf3c") {
    for (let i = 0; i < 5; i++)
      c.blade(
        i % 2 ? "8fbf3f" : "b9d64e",
        [x, p.base, z],
        i * 1.26 + rand(),
        0.2 + rand() * 0.22,
        0.6 + rand() * 0.35,
        0.05,
      );
  } else {
    const flat = kind === "pyramid" ? 4 : w > 3 ? 16 : 9;
    // Scalloped cloth for parasols, plain cones for the rest.
    const cloth = w > 3;
    c.lathe(color, x, y, z, w, h, d, (t) => [1 - t, t * 2 - 1], {
      ...turned,
      sides: flat,
      rings: cloth ? 5 : 2,
      shade: 0.12,
      paint: cloth
        ? (_, a) => [
            Math.floor((a / Math.PI) * 8 + 0.01) % 2 ? color : "fff0c8",
            1,
          ]
        : undefined,
    });
  }
}

function shrub(
  c: Clay,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rand: () => number,
) {
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + rand(),
      r = i ? 0.24 : 0;
    const s = i ? 0.55 + rand() * 0.15 : 0.8;
    c.ball(
      foliage[1 + Math.floor(rand() * 4)],
      x + Math.cos(a) * r * w,
      y + h * (i ? 0.38 : 0.52),
      z + Math.sin(a) * r * d,
      w * s,
      h * s * 1.1,
      d * s,
      { lump: 0.15, shade: 0.24, sides: 9, rings: 6 },
    );
  }
}
// Clusters of rounded crowns instead of one faceted dome.
function knoll(c: Clay, { x, z, w, h, d, base }: Piece, soil: number) {
  const rand = dice(x, z, Math.round(base));
  const y = base + h / 2;
  c.ball(foliage[0], x, y, z, w * 0.88, h * 0.88, d * 0.88, {
    lump: 0.16,
    shade: 0.28,
    soil,
  });
  const n = Math.min(30, 11 + Math.round((w * h) / 12));
  for (let i = 0; i < n; i++) {
    const v = -0.45 + (1.38 * (i + 0.5)) / n,
      a = i * 2.4 + rand() * 0.6;
    const ring = Math.sqrt(1 - v * v) * 0.31;
    const s = Math.min((w + d) * 0.24, h * 0.5) * (0.82 + rand() * 0.34);
    c.ball(
      foliage[
        Math.min(4, Math.max(0, Math.floor(1.3 + v * 1.7 + rand() * 1.4)))
      ],
      x + Math.cos(a) * ring * w,
      y + v * h * 0.36,
      z + Math.sin(a) * ring * d,
      s,
      s * 0.86,
      s,
      { lump: 0.12, shade: 0.24, sides: 10, rings: 6, soil },
    );
  }
}
function boulder(
  c: Clay,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rand: () => number,
  warm: boolean,
) {
  const tones = warm ? ["b9836a", "c99a78", "a87360"] : stone;
  const tone = tones[Math.floor(rand() * tones.length)];
  const moss = warm ? "a9b25c" : "7fa653";
  c.ball(tone, x, y, z, w * 0.96, h * 0.96, d * 0.96, {
    lump: 0.2,
    sides: h > 6 ? 36 : 16,
    rings: h > 6 ? 26 : 11,
    shade: 0.2,
    paint: (v, a) => {
      if (v > 0.72 + 0.14 * Math.sin(a * 3)) return [moss, 1.05];
      return [Math.sin(v * 13 + Math.sin(a * 2)) > 0.35 ? tones[1] : tone, 1];
    },
  });
}
// Weathered stone over the plain cave walls. The inside has its own vault.
function caveRock(c: Clay, p: Piece, rand: () => number) {
  if (p.d > 10) return;
  const rough = { lump: 0.2, sides: 11, rings: 7 };
  // Weathered blocks and hanging green on the side facing the footpath.
  const back = p.z + (p.z < 150 ? -1 : 1) * (p.d / 2);
  for (let i = 0; i < 24; i++) {
    const x = p.x - p.w / 2 + ((i % 4) + 0.2 + rand() * 0.6) * (p.w / 4),
      y = p.base + 3.2 + Math.floor(i / 4) * 1.75 + rand();
    c.ball(
      stone[Math.floor(rand() * 4)],
      x,
      y,
      back,
      2.5 + rand(),
      1.8 + rand(),
      0.9 + rand() * 0.6,
      rough,
    );
    if (i % 3 === 0)
      for (let j = 0; j < 5; j++) {
        const s = 0.62 - j * 0.07;
        for (const side of [-1, 1])
          c.ball(
            foliage[1 + Math.floor(rand() * 4)],
            x + 0.8 + side * s * 0.4 + 0.2 * Math.sin(j * 2 + i),
            y + 0.7 - j * 0.3 + side * 0.09,
            back + Math.sign(back - p.z) * 0.45,
            s,
            s * 0.8,
            s * 0.6,
          );
      }
  }
}
// Limestone tower with weathered bands under a soft green cap.
function karst(
  c: Clay,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  rand: () => number,
) {
  const phase = rand() * 6;
  c.lathe(
    "b8ab95",
    x,
    y + h / 2,
    z,
    w * 0.98,
    h,
    w * 0.98,
    (t) => [
      Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.62) *
        (1 - 0.07 * Math.sin(t * 17)),
      t * 2 - 1,
    ],
    {
      sides: 40,
      rings: 28,
      lump: 0.17,
      shade: 0.14,
      paint: (v, a) => {
        const edge =
          0.25 + 0.3 * Math.sin(a * 2 + phase) + 0.15 * Math.sin(a * 5);
        if (v > edge) return [v > edge + 0.35 ? "6aae47" : "4b8f4e", 1];
        if (v < -0.75) return ["6f9a52", 0.95];
        return [Math.sin(a * 7 + v * 2) > 0.2 ? "c9bca4" : "9c9485", 1];
      },
    },
  );
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4 + phase,
      t = 0.55 + (i / 13) * 0.42;
    const r = Math.pow(1 - Math.pow(t, 2.3), 0.62) * w * 0.4;
    const s = 1.7 + rand() * 1.3;
    c.ball(
      foliage[1 + Math.floor(rand() * 4)],
      x + Math.cos(a) * r,
      y + t * h,
      z + Math.sin(a) * r,
      s,
      s * 0.8,
      s,
      { lump: 0.13, shade: 0.24, sides: 9, rings: 6 },
    );
  }
}

function latticeTower(c: Clay) {
  const ground = bank(tower.x, tower.z);
  // Matches the outline that the evening lights follow.
  const half = (y: number) =>
    y < 14 ? 5.35 - 0.23 * y : Math.max(0.22, 1.98 - 0.106 * (y - 14));
  const levels = [1.6, 4.6, 8, 11, 14, 17, 20, 22.6, 24.8, 27, 29, 31];
  const iron = "9a6a58",
    light = "c08a68";
  const corner = (y: number, k: number): P3 => {
    const a = half(y);
    return [
      tower.x + (k === 0 || k === 3 ? -a : a),
      ground + y,
      tower.z + (k < 2 ? -a : a),
    ];
  };
  const mix = (a: P3, b: P3, t: number): P3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
  for (let i = 1; i < levels.length; i++) {
    const lo = levels[i - 1],
      hi = levels[i],
      t = lo < 8 ? 0.62 : lo < 14 ? 0.44 : 0.26;
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      const a = corner(lo, k),
        b = corner(lo, n),
        e = corner(hi, k),
        f = corner(hi, n);
      c.beam(iron, a, e, t);
      c.beam(iron, e, f, t * 0.6);
      if (lo >= 8) {
        c.beam(light, a, f, t * 0.42);
        c.beam(light, b, e, t * 0.42);
      } else {
        // Openwork legs leave the walkway below the arches clear.
        for (const [p, q, r, s] of [
          [a, b, e, f],
          [b, a, f, e],
        ]) {
          c.beam(light, mix(p, q, 0.17), r, 0.2);
          c.beam(light, p, mix(r, s, 0.2), 0.2);
          c.beam(iron, mix(p, q, 0.17), mix(r, s, 0.2), 0.3);
        }
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const y = 7.6;
    const a = corner(y, k),
      b = corner(y, (k + 1) % 4);
    let last: P3 | undefined;
    for (let i = 0; i <= 12; i++) {
      const t = i / 12,
        p = mix(a, b, 0.12 + 0.76 * t);
      p[1] = ground + 4.4 + 2.9 * Math.sin(Math.PI * t);
      if (last) c.beam(light, last, p, 0.26);
      if (i % 2) c.beam(iron, p, [p[0], ground + y, p[2]], 0.12);
      last = p;
    }
  }
  for (const [y, w] of [
    [8.8, 9.9],
    [14.8, 5.9],
    [24.8, 2.9],
  ])
    for (const s of [-1, 1]) {
      c.box(
        "e0ad84",
        tower.x + (s * w) / 2,
        ground + y + 0.3,
        tower.z,
        0.1,
        0.12,
        w,
      );
      c.box(
        "e0ad84",
        tower.x,
        ground + y + 0.3,
        tower.z + (s * w) / 2,
        w,
        0.12,
        0.1,
      );
    }
}

function pavilion(c: Clay) {
  const y = bank(lookout.x, lookout.z);
  roof(c, lookout.x, lookout.z, 7, 7, y + 4.28, {
    hip: true,
    pitch: 0.62,
    over: 0.75,
  });
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      const x = lookout.x + s * 3,
        z = lookout.z + t * 3;
      c.beam("6e3925", [x, y + 3.1, z], [x - s * 0.95, y + 3.98, z], 0.16);
      c.beam("6e3925", [x, y + 3.1, z], [x, y + 3.98, z - t * 0.95], 0.16);
      c.box("d39a6c", x, y + 0.2, z, 0.56, 0.6, 0.56);
    }
}

// The cottage keeps its walls, cutaway groups and door as they are.
export const inHouse = (p: Piece) => !!p.layer || p.slot === "home.front";
