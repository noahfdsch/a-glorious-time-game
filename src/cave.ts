import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { build } from "./mesh";
import { clay, dice, type P3 } from "./clay";
import { cave, riverLevel } from "./land";

const x0 = cave.entry - 0.6,
  x1 = cave.exit + 0.6;
// Lamps hidden behind the rocks: position, height, side, colour, strength.
const lamps = [
  [111, 1, -1, [1, 0.62, 0.3], 0.8],
  [116, 1.2, 1, [0.22, 0.66, 0.66], 0.95],
  [121, 0.8, -1, [1, 0.56, 0.24], 1.15],
  [124, 5, 1, [1, 0.88, 0.62], 0.7],
  [128, 1, 1, [0.78, 0.36, 0.82], 0.95],
  [133, 1.2, -1, [0.2, 0.6, 0.7], 0.95],
  [137, 1, 1, [1, 0.6, 0.3], 0.85],
] as const;
const clampByte = (n: number) =>
  Math.max(0, Math.min(255, Math.round(n * 32) * 8));
// Rock colour under the lamps, brighter towards both openings.
function lit(base: string, x: number, h: number, z: number) {
  const c = Color3.FromHexString("#" + base);
  const day = Math.max(
    0,
    1 - Math.min(Math.abs(x - x0), Math.abs(x1 - x)) / 6.5,
  );
  const sum = [0, 0, 0].map((_, i) => [0.3, 0.29, 0.36][i] + 0.62 * day);
  for (const [lx, lh, side, tint, power] of lamps) {
    const d =
      (x - lx) ** 2 + (h - lh) ** 2 * 0.8 + (z - 150 - side * 3.6) ** 2 * 0.7;
    const k = (power * 0.86) / (1 + d * 0.16);
    tint.forEach((t, i) => (sum[i] += t * k));
  }
  // The water throws a little turquoise on everything near it.
  const near = Math.max(0, 1 - h / 1.8) * 0.3 * (1 - day);
  return [c.r * sum[0], c.g * (sum[1] + near), c.b * (sum[2] + near)]
    .map((n) => clampByte(n).toString(16).padStart(2, "0"))
    .join("");
}
// Vault above the water. a runs from the south bank over the top to the north.
function vault(x: number, a: number): P3 {
  const cos = Math.cos(a),
    sin = Math.sin(a);
  const wide =
    4.78 -
    0.16 * Math.sin(x * 0.9 + 3 * a) -
    0.12 * Math.sin(x * 2.1 - 5 * a) * sin;
  const high =
    6.5 +
    0.45 * Math.sin(x * 0.55) +
    0.3 * Math.sin(x * 1.3 + 4 * a) +
    0.16 * Math.sin(x * 2.9 - 7 * a);
  // The foot stays in front of the rising river bank.
  const h = (high + 0.7) * sin ** 0.75 - 0.7;
  return [
    x + 0.12 * Math.sin(a * 6 + x),
    riverLevel(x) + h,
    150 -
      Math.sign(cos) *
        Math.min(
          wide * Math.abs(cos) ** 0.45,
          4.02 + 0.4 * Math.max(0, h) + 0.08 * Math.sin(x * 1.9),
        ),
  ];
}

export function grotto(scene: Scene) {
  const c = clay();
  const rand = dice(124, 150);
  const strata = ["b9a78f", "c8b595", "a4957f", "d3c09b", "9b8c7e"];
  const steps = 76,
    arc = 40;
  const angle = (i: number) => 0.02 + (i / arc) * (Math.PI - 0.04);
  c.sheet(
    Array.from({ length: steps + 1 }, (_, j) =>
      Array.from({ length: arc + 1 }, (_, i) =>
        vault(x0 + (j / steps) * (x1 - x0), angle(i)),
      ),
    ),
    (i, j) => {
      const x = x0 + (j / steps) * (x1 - x0),
        [, y, z] = vault(x, angle(i)),
        h = y - riverLevel(x);
      // Tilted layers, darker drip lines down the walls and a wet foot.
      const band = Math.floor(
        h * 1.5 + 0.8 * Math.sin(x * 0.4) + 0.4 * Math.sin(x * 1.7),
      );
      const drip = Math.sin(x * 5.3 + Math.sin(h) * 0.7) > 0.72 ? 0.78 : 1;
      return [
        lit(strata[((band % 5) + 5) % 5], x, h, z),
        drip * (h < 0.45 ? 0.6 : 1),
      ];
    },
    (p) => [0, riverLevel(p[0]) + 2 - p[1], 150 - p[2]],
  );
  const stoneTones = ["cdbb98", "b8a588", "dccaa4", "a9987f"];
  const tone = () => stoneTones[Math.floor(rand() * 4)];
  // Tapering dripstone with a wavy outline. down = hanging from the roof.
  function drip(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    down: boolean,
  ) {
    const t0 = tone(),
      water = riverLevel(x);
    c.lathe(
      t0,
      x,
      y + (down ? -h / 2 : h / 2),
      z,
      w,
      h,
      w,
      (t) => {
        const u = down ? 1 - t : t; // 0 at the root
        return [
          (1 - u) ** 0.8 * (1 + 0.16 * Math.sin(u * 17)) + 0.04 * (1 - u),
          t * 2 - 1,
        ];
      },
      {
        sides: 9,
        rings: 11,
        lump: 0.2,
        shade: 0,
        paint: (v) => {
          const at = y + (down ? -h : 0) + ((v + 1) / 2) * h - water;
          const root = down ? (v + 1) / 2 : (1 - v) / 2;
          return [lit(t0, x, at, z), 1.12 - 0.3 * root];
        },
      },
    );
  }
  const roofAt = (x: number, dz: number) => {
    // Height of the vault at a distance from the middle.
    const cos = Math.min(0.985, (Math.abs(dz) / 4.8) ** (1 / 0.45));
    return vault(x, Math.acos(-Math.sign(dz) * cos || 0))[1];
  };
  for (let k = 0; k < 58; k++) {
    const x = x0 + 1.2 + ((k + rand()) / 58) * (x1 - x0 - 2.4);
    const dz = (rand() * 2 - 1) * 4.35,
      wall = Math.abs(dz) / 4.35;
    const long = 0.7 + wall * wall * 2.1 + rand() * 0.75;
    for (let n = 0; n < 4; n++) {
      const u = x + (rand() - 0.5) * 1.1,
        v = Math.max(-4.4, Math.min(4.4, dz + (rand() - 0.5) * 0.9)),
        s = n ? 0.35 + rand() * 0.4 : 1;
      drip(
        u,
        roofAt(u, v) + 0.2,
        150 + v,
        (0.34 + rand() * 0.2) * (0.5 + s * 0.6),
        long * s + 0.2,
        true,
      );
    }
  }
  // Dripstones and boulders along both banks, clear of the boat.
  for (let k = 0; k < 50; k++) {
    const x = x0 + 0.8 + ((k + rand()) / 50) * (x1 - x0 - 1.6),
      side = k % 2 ? 1 : -1,
      y = riverLevel(x) - 0.35;
    const t0 = tone(),
      w = 0.9 + rand() * 0.8,
      z = 150 + side * (4.3 + rand() * 0.2);
    c.ball(t0, x, y + 0.2, z, w * 1.3, 0.9 + rand() * 0.6, w * 0.95, {
      lump: 0.22,
      sides: 12,
      rings: 8,
      shade: 0,
      paint: (v) => [lit(t0, x, 0.3 + v * 0.4, z), 0.8 + 0.3 * v],
    });
    if (k % 3 !== 1)
      for (let n = 0; n < 3; n++)
        drip(
          x + (n - 1) * 0.45 + rand() * 0.2,
          y + 0.2,
          150 + side * (4 + rand() * 0.25),
          0.36 + rand() * 0.2,
          (n === 1 ? 1.3 : 0.7) + rand() * 0.9,
          false,
        );
    // Every now and then both grow together into a column.
    if (k % 9 === 4) {
      const base = riverLevel(x),
        top = roofAt(x, side * 4.4) + 0.3 - base;
      c.lathe(
        t0,
        x + 0.6,
        base + top / 2 - 0.2,
        150 + side * 4.3,
        1,
        top + 0.4,
        0.9,
        (t) => [
          0.36 + 0.6 * Math.abs(2 * t - 1) ** 2.4 + 0.05 * Math.sin(t * 40),
          t * 2 - 1,
        ],
        {
          sides: 12,
          rings: 20,
          lump: 0.16,
          shade: 0,
          paint: (v, a) => [
            lit(t0, x, ((v + 1) / 2) * top, z),
            0.95 + 0.13 * Math.sin(a * 5),
          ],
        },
      );
    }
  }
  // Glow-worms in loose constellations on the roof.
  for (let k = 0; k < 130; k++) {
    const x = 112 + rand() * 24,
      p = vault(x, 0.75 + rand() * 1.65);
    c.ball("7df3e1", p[0], p[1] - 0.09, p[2], 0.07, 0.07, 0.07, {
      sides: 4,
      rings: 3,
    });
  }
  const inside = build(c, scene);
  // Stone and lamps are baked into the vertices, daylight only adds a little.
  for (const { mesh, kind } of inside) {
    mesh.addLODLevel(95, null);
    if (kind === "matt") {
      const mat = mesh.material as StandardMaterial;
      mat.diffuseColor = new Color3(0.42, 0.42, 0.42);
      mat.emissiveColor = new Color3(0.62, 0.62, 0.62);
    }
  }

  // Boulders, moss and creepers frame both openings.
  const o = clay();
  for (const [x, out] of [
    [x0, -1],
    [x1, 1],
  ])
    for (let i = 0; i <= 17; i++) {
      const a = (i / 17) * Math.PI;
      const p = vault(x, 0.02 + a * 0.987);
      const up = Math.sin(a),
        z = p[2] - Math.cos(a) * 0.95,
        y = p[1] + up * 0.95;
      const s = 1.9 + rand() * 0.8;
      const rock = ["a59a8a", "8f8a80", "b8a994"][i % 3];
      o.ball(rock, x + out * (0.1 + rand() * 0.5), y, z, s * 1.1, s, s, {
        lump: 0.2,
        sides: 14,
        rings: 9,
        shade: 0.24,
        paint: (v) => [v > 0.55 && up > 0.25 ? "7fa653" : rock, 1],
      });
      if (up < 0.3 || rand() < 0.25) continue;
      const n = 3 + Math.floor(rand() * 4 + up * 2);
      for (let k = 0; k < n; k++) {
        const r = 0.44 - k * 0.035;
        o.ball(
          ["459352", "6aae47", "5c9c46"][k % 3],
          x + out * 0.95 + Math.sin(k + i) * 0.1,
          p[1] + 0.5 - k * 0.3,
          p[2] - Math.cos(a) * 0.5 + Math.sin(k * 1.7) * 0.07,
          r,
          r * 0.9,
          r,
        );
      }
    }
  build(o, scene);

  // One shaft of daylight through a crack in the roof.
  const beam = new Mesh("cave light", scene),
    data = new VertexData();
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const low = riverLevel(124);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI,
      dx = Math.cos(a),
      dz = Math.sin(a),
      n = pos.length / 3;
    for (const [h, r] of [
      [6.6, 0.4],
      [0.1, 1.5],
    ])
      for (const s of [-1, 0, 1]) {
        pos.push(
          124 + (6.6 - h) * 0.18 + dx * r * s,
          low + h,
          151.4 - (6.6 - h) * 0.17 + dz * r * s,
        );
        colors.push(1, 0.92, 0.72, s ? 0 : h > 1 ? 0.2 : 0.05);
      }
    for (const q of [0, 1])
      indices.push(n + q, n + q + 1, n + q + 4, n + q, n + q + 4, n + q + 3);
  }
  data.positions = pos;
  data.colors = colors;
  data.indices = indices;
  data.applyToMesh(beam);
  beam.hasVertexAlpha = true;
  const ray = new StandardMaterial("cave light", scene);
  ray.disableLighting = true;
  ray.emissiveColor = Color3.White();
  ray.backFaceCulling = false;
  ray.disableDepthWrite = true;
  beam.material = ray;
  beam.isPickable = false;
  beam.freezeWorldMatrix();
}
