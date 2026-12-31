import type { Scene } from "@babylonjs/core/scene";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { clay, dice, type Clay, type P3 } from "./clay";
import type { Brush } from "./cafe";

// Silver jewelry. s takes everything that shines, c the velvet and enamel.
const any = "ffffff",
  velvet = "2a3358",
  velvetLight = "35406d",
  velvetDark = "1c2340",
  green = "3f9d6b";
type Smith = { s: Clay; c: Clay };

// Shiny metal without a costly environment: the picture is looked up by the
// direction in which a surface faces the camera.
export function silverMaterial(scene: Scene) {
  const map = new DynamicTexture("silver", 256, scene, true);
  const g = map.getContext() as unknown as Brush;
  const sky = g.createLinearGradient(0, 0, 0, 256);
  for (const [at, color] of [
    [0, "#dfe8f0"],
    [0.16, "#f7fafc"],
    [0.3, "#a9b5c1"],
    [0.43, "#6d7986"],
    [0.5, "#2f3740"],
    [0.56, "#4a525c"],
    [0.68, "#98a0a8"],
    [0.8, "#dcdcda"],
    [0.9, "#8e8c8c"],
    [1, "#4f4f55"],
  ] as const)
    sky.addColorStop(at, color);
  g.fillStyle = sky;
  g.fillRect(0, 0, 256, 256);
  for (const [x, y, r] of [
    [84, 66, 46],
    [186, 92, 22],
  ]) {
    const light = g.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, "#ffffff");
    light.addColorStop(1, "#ffffff00");
    g.fillStyle = light;
    g.fillRect(0, 0, 256, 256);
  }
  map.update();
  map.coordinatesMode = Texture.SPHERICAL_MODE;
  const mat = new StandardMaterial("silver", scene);
  mat.diffuseColor = new Color3(0.05, 0.055, 0.065);
  mat.reflectionTexture = map;
  mat.specularColor = new Color3(0.55, 0.55, 0.53);
  mat.specularPower = 70;
  mat.backFaceCulling = false;
  return mat;
}
// Colours stay behind, only the shape is needed.
export function cast(s: Clay, scene: Scene, mat: StandardMaterial) {
  const data = new VertexData(),
    pos: number[] = [],
    normals: number[] = [],
    indices: number[] = [];
  for (const b of s.raw()) {
    const base = pos.length / 3;
    for (const v of b.pos) pos.push(v);
    for (const v of b.normals) normals.push(v);
    for (const i of b.indices) indices.push(base + i);
  }
  data.positions = pos;
  data.normals = normals;
  data.indices = indices;
  const mesh = new Mesh("silver", scene);
  data.applyToMesh(mesh);
  mesh.material = mat;
  mesh.isPickable = false;
  return mesh;
}

// A closed band around an axis. thick may change along the way.
function hoop(
  s: Clay,
  at: P3,
  radius: number,
  thick: number | ((t: number) => number),
  axis: "x" | "y" | "z" = "y",
  { rings = 16, sides = 6, flat = 1, stretch = 1, turn = 0 } = {},
) {
  const r = typeof thick === "number" ? () => thick : thick;
  const ref: P3 = [+(axis === "x"), +(axis === "y"), +(axis === "z")];
  s.sweep(
    (t) => {
      const a = t * Math.PI * 2,
        u = Math.cos(a) * radius * stretch,
        v = Math.sin(a) * radius;
      const cu = u * Math.cos(turn) - v * Math.sin(turn),
        cv = u * Math.sin(turn) + v * Math.cos(turn);
      return axis === "y"
        ? [at[0] + cu, at[1], at[2] + cv]
        : axis === "z"
          ? [at[0] + cu, at[1] + cv, at[2]]
          : [at[0], at[1] + cv, at[2] + cu];
    },
    (t) => [r(t) * flat, r(t)],
    () => [any, 1],
    { ref, rings, sides },
  );
}
// Links along a curve, every other one turned by a quarter.
function chain(
  s: Clay,
  curve: (t: number) => P3,
  count: number,
  size: number,
  thick: number,
  fine = false,
) {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count,
      p = curve(t),
      a = curve(t - 0.4 / count),
      b = curve(t + 0.4 / count);
    const d: P3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      len = Math.hypot(...d) || 1;
    const n: P3 = [d[0] / len, d[1] / len, d[2] / len];
    // Two directions across the chain, one of them roughly upwards.
    const up: P3 = Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
    const k = up[0] * n[0] + up[1] * n[1] + up[2] * n[2];
    let u: P3 = [up[0] - k * n[0], up[1] - k * n[1], up[2] - k * n[2]];
    const l = Math.hypot(...u);
    u = [u[0] / l, u[1] / l, u[2] / l];
    const v: P3 = [
      n[1] * u[2] - n[2] * u[1],
      n[2] * u[0] - n[0] * u[2],
      n[0] * u[1] - n[1] * u[0],
    ];
    const c = i % 2 ? 0.94 : 0.34,
      q = Math.sqrt(1 - c * c);
    const w: P3 = [
      u[0] * c + v[0] * q,
      u[1] * c + v[1] * q,
      u[2] * c + v[2] * q,
    ];
    const ref: P3 = [
      n[1] * w[2] - n[2] * w[1],
      n[2] * w[0] - n[0] * w[2],
      n[0] * w[1] - n[1] * w[0],
    ];
    s.sweep(
      (t) => {
        const g = t * Math.PI * 2,
          x = Math.cos(g) * size,
          y = Math.sin(g) * size * 0.68;
        return [
          p[0] + n[0] * x + w[0] * y,
          p[1] + n[1] * x + w[1] * y,
          p[2] + n[2] * x + w[2] * y,
        ];
      },
      () => [thick, thick],
      () => [any, 1],
      { ref, rings: fine ? 14 : 8, sides: fine ? 6 : 4 },
    );
  }
}
const ring = (x: number, y: number, z: number, r: number, tilt = 0) => {
  return (t: number): P3 => {
    const a = t * Math.PI * 2;
    return [
      x + Math.cos(a) * r,
      y + Math.sin(a) * r * Math.sin(tilt),
      z + Math.sin(a) * r * Math.cos(tilt),
    ];
  };
};
// Blossom facing the viewer.
function blossom(
  put: Clay,
  color: string,
  heart: Clay,
  [x, y, z]: P3,
  r: number,
  petals = 5,
  fine = true,
) {
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 + Math.PI / 2;
    put.ball(
      color,
      x + Math.cos(a) * r * 0.58,
      y + Math.sin(a) * r * 0.58,
      z,
      r * 0.92,
      r * 0.7,
      r * 0.34,
      { roll: a, sides: fine ? 12 : 7, rings: fine ? 8 : 4 },
    );
  }
  heart.ball(any, x, y, z - r * 0.18, r * 0.44, r * 0.44, r * 0.3, {
    sides: fine ? 12 : 7,
    rings: fine ? 8 : 4,
  });
}

// Pieces to take in the hand, drawn around their middle and facing -z.
// They are lying on the table until then.
export const pieces: ((o: Smith) => void)[] = [
  // Blossom earrings.
  ({ s }) => {
    for (const x of [-0.055, 0.055]) {
      blossom(s, any, s, [x, -0.012, 0], 0.047);
      s.sweep(
        (t) => {
          const a = -0.4 + t * 4.1;
          return [x, 0.052 + Math.sin(a) * 0.018, 0.004 + Math.cos(a) * 0.014];
        },
        () => [0.0028, 0.0028],
        () => [any, 1],
        { rings: 12, sides: 6 },
      );
    }
  },
  // Chunky chain.
  ({ s }) => {
    chain(
      s,
      (t) => {
        const a = t * Math.PI * 2 + Math.PI / 2;
        return [
          Math.cos(a) * 0.1,
          Math.sin(a) * (Math.sin(a) < 0 ? 0.115 : 0.09),
          0,
        ];
      },
      20,
      0.0225,
      0.0052,
      true,
    );
    hoop(s, [0, 0.093, -0.004], 0.013, 0.004, "z");
  },
  // Signet ring with a paw.
  ({ s, c }) => {
    hoop(
      s,
      [0, -0.02, 0.03],
      0.062,
      (t) => 0.009 + 0.007 * Math.cos((t - 0.25) * Math.PI * 2) ** 2,
      "x",
      { rings: 32, sides: 10, flat: 1.7 },
    );
    s.lathe(
      any,
      0,
      0.012,
      -0.034,
      0.105,
      0.03,
      0.095,
      (t) => [t < 0.75 ? 1 : 1 - (t - 0.75) * 0.7, t * 2 - 1],
      { pitch: -Math.PI / 2, sides: 26, rings: 6 },
    );
    const print = "2b3038";
    c.ball(print, 0, 0.0, -0.05, 0.038, 0.03, 0.006, { sides: 14, rings: 6 });
    for (const [x, y] of [
      [-0.026, 0.016],
      [-0.0095, 0.03],
      [0.0095, 0.03],
      [0.026, 0.016],
    ])
      c.ball(print, x, y, -0.05, 0.014, 0.018, 0.006, { sides: 10, rings: 5 });
  },
  // Two twisted strands with round ends.
  ({ s }) => {
    for (const side of [0, Math.PI])
      s.sweep(
        (t) => {
          const a = -1.25 + t * 5.64,
            twist = t * 46 + side;
          const r = 0.088 + Math.cos(twist) * 0.0075;
          return [
            Math.sin(a) * r,
            Math.cos(a + Math.PI) * -r * 0.92,
            Math.sin(twist) * 0.0075,
          ];
        },
        () => [0.0085, 0.0085],
        () => [any, 1],
        { ref: [0, 0, 1], rings: 110, sides: 7 },
      );
    for (const a of [-1.25, 4.39])
      s.ball(
        any,
        Math.sin(a) * 0.088,
        Math.cos(a) * 0.081,
        0,
        0.036,
        0.036,
        0.036,
        { sides: 16, rings: 10 },
      );
  },
  // Thick hoops.
  ({ s }) => {
    for (const x of [-0.06, 0.06]) {
      hoop(
        s,
        [x, -0.008, 0],
        0.042,
        (t) => 0.0065 + 0.0065 * (0.5 - 0.5 * Math.sin(t * Math.PI * 2)),
        "z",
        { rings: 32, sides: 12 },
      );
      s.beam(any, [x, 0.034, 0], [x, 0.05, 0.018], 0.004);
    }
  },
  // Fine chain with a green blossom.
  ({ s, c }) => {
    chain(
      s,
      (t) => {
        const a = t * Math.PI * 2 + Math.PI / 2;
        return [Math.cos(a) * 0.082, 0.03 + Math.sin(a) * 0.082, 0];
      },
      46,
      0.0085,
      0.0021,
    );
    hoop(s, [0, -0.057, -0.002], 0.009, 0.0028, "x");
    blossom(c, green, s, [0, -0.095, -0.004], 0.042, 4);
    s.lathe(any, 0, -0.095, 0.006, 0.064, 0.01, 0.064, (t) => [1, t * 2 - 1], {
      pitch: Math.PI / 2,
      sides: 20,
      rings: 2,
    });
  },
];

// Everything else that covers the table. y = 0 is the table top.
export function jeweller({ s, c }: Smith) {
  const rand = dice(-3, 102, 4),
    soft = { soft: 0.015 };
  // Velvet over the whole table with folds at the front.
  c.box(velvet, 0, 0.012, 0, 2.78, 0.024, 1.42, soft);
  c.box(velvet, 0, -0.2, -0.7, 2.78, 0.44, 0.03, soft);
  for (let i = 0; i < 21; i++)
    c.ball(
      i % 2 ? velvetLight : velvet,
      -1.32 + i * 0.132,
      -0.21,
      -0.705,
      0.12,
      0.46,
      0.06,
      { sides: 8, rings: 5 },
    );
  for (const x of [-1.39, 1.39])
    c.box(velvetDark, x, -0.2, 0, 0.03, 0.44, 1.4, soft);
  c.box("cfd6dc", 0, -0.405, -0.722, 2.74, 0.022, 0.02, { soft: 0 });
  // Two steps at the back.
  c.box(velvetLight, 0, 0.09, 0.27, 2.62, 0.16, 0.3, soft);
  c.box(velvet, 0, 0.17, 0.53, 2.62, 0.32, 0.26, soft);

  // Busts with necklaces.
  for (const [x, look] of [
    [-0.92, 0],
    [0, 1],
    [0.92, 2],
  ]) {
    const y = 0.33,
      z = 0.53;
    c.lathe(
      "1b2036",
      x,
      y + 0.03,
      z,
      0.17,
      0.06,
      0.15,
      (t) => [1 - 0.35 * t, t * 2 - 1],
      { sides: 14 },
    );
    c.lathe(
      "232b4a",
      x,
      y + 0.21,
      z,
      0.28,
      0.32,
      0.17,
      (t) => [
        t < 0.55
          ? 0.62 + 0.38 * Math.sin((t / 0.55) * Math.PI * 0.5)
          : 0.34 +
            0.66 *
              Math.cos(((t - 0.55) / 0.33) * Math.PI * 0.5) ** 0.8 *
              +(t < 0.88),
        t * 2 - 1,
      ],
      { sides: 18, rings: 16 },
    );
    const drape =
      (r: number, drop: number) =>
      (t: number): P3 => {
        const a = (t - 0.5) * 2.9;
        return [
          x + Math.sin(a) * r,
          y + 0.33 - drop * Math.cos(a / 1.9) ** 2,
          z - 0.02 - 0.072 * Math.cos(a) - 0.012,
        ];
      };
    if (look !== 1) chain(s, drape(0.085, 0.1), 15, 0.014, 0.0036);
    chain(
      s,
      drape(0.11, look === 1 ? 0.14 : 0.17),
      look === 1 ? 13 : 26,
      look === 1 ? 0.021 : 0.0095,
      look === 1 ? 0.0055 : 0.0026,
    );
    if (look === 0)
      blossom(s, any, s, [x, y + 0.135, z - 0.108], 0.035, 5, false);
    if (look === 1)
      s.ball(any, x, y + 0.165, z - 0.112, 0.05, 0.06, 0.02, {
        sides: 12,
        rings: 8,
      });
    if (look === 2)
      for (let i = -2; i <= 2; i++)
        s.ball(
          any,
          x + i * 0.028,
          y + 0.14 + i * i * 0.006,
          z - 0.105,
          0.022,
          0.034,
          0.014,
        );
  }
  // Rolls full of bangles.
  for (const x of [-0.47, 0.47]) {
    const y = 0.47,
      z = 0.5;
    c.beam("6b7480", [x, 0.32, z], [x, y, z], 0.026);
    c.lathe("6b7480", x, 0.337, z, 0.15, 0.016, 0.15, (t) => [1, t * 2 - 1], {
      sides: 16,
      rings: 2,
    });
    c.lathe(
      velvetDark,
      x,
      y,
      z,
      0.075,
      0.56,
      0.075,
      (t) => [t < 0.03 || t > 0.97 ? 0.5 : 1, t * 2 - 1],
      { roll: Math.PI / 2, sides: 12, rings: 8 },
    );
    for (let i = 0; i < 13; i++) {
      const bold = i % 4 === 1;
      hoop(
        s,
        [x - 0.24 + i * 0.04, y - 0.022, z],
        0.062,
        bold ? 0.0105 : 0.0055,
        "x",
        { rings: 18, sides: bold ? 7 : 5 },
      );
    }
  }
  // Cushions with rows of rings on the lower step.
  for (const x of [-0.98, -0.33, 0.33, 0.98])
    for (const [k, z] of [
      [0, 0.2],
      [1, 0.31],
    ]) {
      const y = 0.17 + k * 0.035;
      c.lathe(
        velvetDark,
        x,
        y + 0.02,
        z,
        0.075,
        0.56,
        0.075,
        (t) => [t < 0.03 || t > 0.97 ? 0.6 : 1, t * 2 - 1],
        { roll: Math.PI / 2, sides: 10, rings: 6 },
      );
      for (let i = 0; i < 9; i++) {
        const u = x - 0.24 + i * 0.06,
          kind = Math.floor(rand() * 4);
        hoop(s, [u, y + 0.036, z - 0.004], 0.03, 0.0052, "x", {
          rings: 12,
          sides: 5,
          flat: 1.4,
        });
        if (kind === 0)
          s.ball(any, u, y + 0.071, z - 0.008, 0.026, 0.018, 0.026);
        if (kind === 1)
          for (let j = 0; j < 4; j++)
            s.ball(
              any,
              u + Math.cos(j * 1.571) * 0.01,
              y + 0.07,
              z - 0.006 + Math.sin(j * 1.571) * 0.01,
              0.016,
              0.012,
              0.016,
            );
        if (kind === 2)
          c.ball(
            ["4fa9c9", "c8536f", "54a37b", "e8e4f4"][i % 4],
            u,
            y + 0.072,
            z - 0.008,
            0.02,
            0.018,
            0.02,
          );
      }
    }
  // Bowls heaped with chains, beads and rings.
  for (const [x, z] of [
    [-1.2, 0.02],
    [-0.4, 0.03],
    [0.42, 0.02],
    [1.2, 0.03],
  ]) {
    s.lathe(
      any,
      x,
      0.052,
      z,
      0.25,
      0.055,
      0.2,
      (t) => [
        t < 0.6 ? 0.55 + 0.45 * Math.sqrt(t / 0.6) : 1 - (t - 0.6) * 0.1,
        t * 2 - 1,
      ],
      { sides: 20, rings: 8 },
    );
    c.ball(velvetDark, x, 0.062, z, 0.225, 0.05, 0.175, {
      sides: 16,
      rings: 6,
    });
    for (let i = 0; i < 3; i++) {
      const r = 0.075 - i * 0.02;
      chain(
        s,
        ring(x + (rand() - 0.5) * 0.02, 0.093 + i * 0.011, z, r, 0.12),
        Math.round(r * 330),
        0.0125,
        0.0031,
      );
    }
    for (let i = 0; i < 6; i++)
      s.ball(
        any,
        x + (rand() - 0.5) * 0.12,
        0.115 + rand() * 0.012,
        z + (rand() - 0.5) * 0.09,
        0.024,
        0.024,
        0.024,
      );
    // Something always hangs over the rim.
    chain(
      s,
      (t) => [
        x + 0.07 + t * 0.1,
        0.1 - 0.074 * Math.sin((t * Math.PI) / 2) ** 2,
        z - 0.05 - t * 0.085,
      ],
      11,
      0.0115,
      0.003,
    );
  }
  // Little cones stacked with rings between the pads.
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.4;
    for (const [dx, z, tall] of [
      [0, -0.12, 0.17],
      [0.0, -0.34, 0.12],
    ]) {
      c.lathe(
        velvetLight,
        x + dx,
        0.024 + tall / 2,
        z,
        0.07,
        tall,
        0.07,
        (t) => [1 - 0.72 * t, t * 2 - 1],
        { sides: 12, rings: 4 },
      );
      for (let j = 0; j < tall / 0.022 - 1; j++) {
        const t = (j * 0.022 + 0.012) / tall;
        hoop(
          s,
          [x + dx, 0.034 + j * 0.022, z],
          0.036 * (1 - 0.72 * t) + 0.006,
          j % 3 ? 0.0052 : 0.0078,
          "y",
          { rings: 14, sides: 5 },
        );
      }
    }
  }
  // Cards with pairs of earrings and trails of bangles between the bowls.
  for (const x of [-0.8, 0.8]) {
    c.box("e9e4da", x, 0.09, 0.07, 0.3, 0.12, 0.008, { pitch: 0.3, soft: 0 });
    for (let i = 0; i < 4; i++)
      for (const d of [-0.014, 0.014]) {
        const at: P3 = [x - 0.108 + i * 0.072 + d * 1.25, 0.094, 0.058];
        if (i % 2) hoop(s, at, 0.016, 0.0044, "z", { rings: 12, sides: 5 });
        else blossom(s, any, s, at, 0.018, 4, false);
      }
  }
  // Pads for the pieces in front and loose silver between them.
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.4;
    c.lathe(
      velvetDark,
      x,
      0.034,
      -0.25,
      0.32,
      0.026,
      0.3,
      (t) => [t > 0.6 ? 1 - (t - 0.6) * 0.18 : 1, t * 2 - 1],
      { sides: 26, rings: 4 },
    );
    hoop(s, [x, 0.044, -0.25], 0.153, 0.003, "y", {
      rings: 30,
      sides: 4,
      stretch: 1,
    });
  }
  for (let i = 0; i < 44; i++) {
    const x = -1.3 + (i / 43) * 2.6,
      z = -0.53 - rand() * 0.1 + 0.04 * (i % 2);
    if (i % 3 === 0)
      hoop(s, [x, 0.031, z], 0.028 + rand() * 0.012, 0.0052, "y", {
        rings: 14,
        sides: 5,
      });
    else if (i % 3 === 1) blossom(s, any, s, [x, 0.052, z], 0.026, 5, false);
    else
      hoop(s, [x, 0.03, z], 0.021, 0.005, "y", {
        rings: 12,
        sides: 5,
        stretch: 1.3,
        turn: rand() * 3,
      });
  }
  for (const [x, w] of [
    [-1.02, 0.6],
    [-0.35, 0.6],
    [0.35, 0.6],
    [1.02, 0.6],
  ])
    chain(
      s,
      (t) => [x + (t - 0.5) * w, 0.033, -0.475 + 0.022 * Math.sin(t * 11 + x)],
      Math.round(w * 46),
      0.013,
      0.0034,
    );
}

// Little stars that flash up here and there.
export function twinkles(scene: Scene, parent: TransformNode, places: P3[]) {
  const map = new DynamicTexture("twinkle", 128, scene, true);
  const g = map.getContext() as unknown as Brush;
  g.clearRect(0, 0, 128, 128);
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 26);
  glow.addColorStop(0, "#ffffffff");
  glow.addColorStop(1, "#ffffff00");
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = "#ffffff";
  for (const [a, b] of [
    [62, 5],
    [5, 62],
  ]) {
    g.beginPath();
    g.moveTo(64 - a, 64);
    g.quadraticCurveTo(64, 64, 64, 64 - b);
    g.quadraticCurveTo(64, 64, 64 + a, 64);
    g.quadraticCurveTo(64, 64, 64, 64 + b);
    g.quadraticCurveTo(64, 64, 64 - a, 64);
    g.fill();
  }
  map.hasAlpha = true;
  map.update();
  const mat = new StandardMaterial("twinkle", scene);
  mat.disableLighting = true;
  mat.emissiveColor = Color3.White();
  mat.opacityTexture = map;
  mat.disableDepthWrite = true;
  mat.fogEnabled = false;
  const stars = places.map((at, i) => {
    const mesh = new Mesh("twinkle", scene),
      data = new VertexData();
    data.positions = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];
    data.uvs = [0, 0, 1, 0, 1, 1, 0, 1];
    data.normals = [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1];
    data.indices = [0, 1, 2, 0, 2, 3];
    data.applyToMesh(mesh);
    mesh.material = mat;
    mesh.parent = parent;
    mesh.position.set(...at);
    mesh.billboardMode = TransformNode.BILLBOARDMODE_ALL;
    mesh.isPickable = false;
    return { mesh, rate: 0.9 + ((i * 0.618) % 1) * 0.9, phase: i * 2.4 };
  });
  return (time: number, size: number) => {
    for (const { mesh, rate, phase } of stars) {
      const flash = Math.max(0, Math.sin(time * rate + phase)) ** 14;
      mesh.setEnabled(size > 0 && flash > 0.02);
      mesh.scaling.setAll(Math.max(0.001, size * flash));
    }
  };
}
export const forge = (): Smith => ({ s: clay(true), c: clay(true) });
