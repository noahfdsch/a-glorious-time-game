import type { Clay, P3 } from "./clay";
import { bag, bareArms, footwear, lower, outer, scarf, upper } from "./clothes";
import { blend, mix, step, tint, type Baked, type Flesh } from "./flesh";
import { hairdo, hairTone } from "./hair";
import {
  at,
  code,
  line,
  mirror,
  mouthLine,
  shadeOf,
  sides,
  skinTone,
  start,
} from "./sewing";
import { tattoo } from "./tattoo";
import type { Look } from "./wardrobe";

export { at, sides };

// Only the skin that the clothes leave free.
function limbs(look: Look) {
  const { trousers, shoes, over } = look;
  const f = start(0.0165);
  const arms = bareArms(look),
    feet = shoes === "flipflops";
  // Ankle boots hide the foot.
  const shin = (s: number) =>
    mirror(shoes === "tabis" ? [0.137, 0.2, 0.002] : at.foot, s);
  for (const [n, s] of sides) {
    f.use("shoulder" + n, skinTone, 0.05);
    if (arms)
      f.tube(
        [mirror(at.shoulder, s), mirror(at.elbow, s), [s * 0.342, 0.61, 0.012]],
        [0.074, 0.062, 0.052],
        { joints: ["shoulder" + n, "elbow" + n] },
      );
    else
      f.tube(
        [
          [s * 0.336, 0.66, 0.006],
          [s * 0.342, 0.61, 0.012],
        ],
        [0.055, 0.052],
        { joint: "elbow" + n },
      );
    f.use("hand" + n, skinTone, 0.03);
    f.blob([s * 0.35, 0.55, 0.02], [0.056, 0.08, 0.068]);
    f.tube(
      [
        [s * 0.33, 0.58, 0.06],
        [s * 0.308, 0.545, 0.098],
      ],
      [0.028, 0.024],
    );
    if (trousers === "ohne") {
      f.use("knee" + n, skinTone, 0.05);
      f.tube(
        [[s * 0.125, 0.53, 0], mirror(at.knee, s), shin(s)],
        [0.1, 0.082, 0.062],
        { joints: ["hip" + n, "knee" + n] },
      );
    } else if (feet) {
      f.use("knee" + n, skinTone, 0.05);
      f.tube([[s * 0.135, 0.17, 0], mirror(at.foot, s)], [0.062, 0.062]);
    }
    if (feet) {
      const high = 0.018;
      f.use("foot" + n, skinTone, 0.04);
      f.blob([s * 0.138, 0.045 + high, 0.04], [0.064, 0.045, 0.115]);
      // Toes, the big one on the inside.
      f.use("foot" + n, skinTone, 0.012);
      for (const [u, z, r] of [
        [-0.042, 0.16, 0.021],
        [-0.012, 0.166, 0.016],
        [0.012, 0.16, 0.015],
        [0.033, 0.149, 0.0145],
        [0.051, 0.134, 0.0135],
      ])
        f.blob([s * (0.138 + u), 0.022 + high, z], [r, r, r * 1.35]);
    }
  }
  if (arms && over === "ohne") f.dress((c) => tattoo(c, f), ["shoulderR"]);
  return f.bake();
}

// The bare head, without colours.
function skull() {
  const f = start(0.0155);
  // A round head with full cheeks that narrows to a small soft chin.
  f.use("head", skinTone, 0.07);
  f.tube(
    [
      [0, 0.95, -0.01],
      [0, 1.12, -0.01],
    ],
    [0.098, 0.105],
  );
  f.blob([0, 1.375, -0.005], [0.311, 0.305, 0.3]);
  f.blob([0, 1.19, 0.075], [0.19, 0.155, 0.195], { k: 0.12 });
  for (const s of [-1, 1])
    f.blob([s * 0.127, 1.238, 0.13], [0.128, 0.11, 0.14], { k: 0.08 });
  f.blob([0, 1.095, 0.2], [0.07, 0.045, 0.06], { k: 0.08 });
  // A soft, slightly broad nose.
  f.blob([0, 1.262, 0.3], [0.036, 0.029, 0.034], { k: 0.03 });
  for (const s of [-1, 1])
    f.blob([s * 0.03, 1.253, 0.29], [0.02, 0.018, 0.02], { k: 0.02 });
  for (const s of [-1, 1]) {
    f.blob([s * 0.322, 1.3, -0.005], [0.03, 0.062, 0.044], {
      k: 0.025,
      yaw: s * 0.35,
    });
    f.blob([s * 0.318, 1.24, 0.008], [0.022, 0.026, 0.024], { k: 0.02 });
  }
  return f;
}
// Points on the face, from the middle of the head outwards.
const onto =
  (f: Flesh) =>
  (x: number, y: number, lift = 0): P3 =>
    f.cast([x * 0.6, y, 0], [x * 0.5, 0, 0.3], lift, 0.8);

function face(look: Look) {
  const f = skull();
  const { makeup } = look;
  // Eyeliner and warm cheeks are her look, everything else comes on top.
  const extra = (name: string) => makeup.split("+").includes(name);
  const rosy = extra("rosig"),
    lids = extra("lidschatten"),
    glitter = extra("glitzer");
  f.paint((p, n, base) => {
    let c = base;
    const [x, y, z] = p,
      side = Math.abs(x);
    if (z > 0.1 && y > 1) {
      // Warm terracotta blush, high on the cheeks.
      const blush = Math.hypot(
        (side - 0.215) / 0.085,
        (y - 1.225 - (side - 0.2) * 0.35) / 0.05,
      );
      c = blend(
        c,
        tint(rosy ? "e0566a" : "db6a4c"),
        (rosy ? 0.85 : 0.5) * (1 - step(0.2, 1.15, blush)),
      );
      if (y < 1.29 && side < 0.06)
        c = blend(c, tint("cf7c50"), 0.3 * step(0.31, 0.335, z));
      // Light on the forehead and below, so that the chin stays warm.
      c = blend(c, tint("ffcf9f"), 0.8 * (1 - step(1.08, 1.3, y)));
      const u = (side - 0.142) / 0.075,
        v = (y - 1.335) / 0.055;
      const lid = (1 - step(0.5, 1.05, Math.hypot(u, v))) * step(-0.6, 0.1, v);
      c = blend(c, tint(lids ? "9a6a9c" : "b87049"), (lids ? 0.8 : 0.4) * lid);
    }
    return n[1] < -0.9 && y < 0.05 ? blend(c, tint("7a4a36"), 0.4) : c;
  });

  // Eyes, brows and lips lie on the face.
  const on = onto(f);
  const iris = "4a2c20";
  f.dress((c) => {
    for (const s of [-1, 1]) {
      const [x, y, z] = on(s * 0.138, 1.296, -0.006);
      const o = { yaw: s * 0.42, sides: 22, rings: 13, shade: 0 };
      // Almond eyes with a large dark iris and a calm upper lid.
      c.ball("f3e6dc", x, y, z, 0.112, 0.092, 0.03, o);
      c.ball(
        "241a1e",
        x - s * 0.002,
        y + 0.002,
        z + 0.009,
        0.082,
        0.094,
        0.03,
        o,
      );
      c.ball(
        iris,
        x - s * 0.002,
        y - 0.004,
        z + 0.0135,
        0.067,
        0.078,
        0.028,
        o,
      );
      c.ball("150f14", x - s * 0.002, y, z + 0.0185, 0.037, 0.046, 0.025, o);
      c.ball("ffffff", x - 0.014, y + 0.017, z + 0.028, 0.022, 0.026, 0.014, o);
      c.ball("e6d4d0", x + 0.013, y - 0.021, z + 0.026, 0.011, 0.012, 0.01, o);
      const e = (u: number, v: number, lift = 0.008) =>
        on(s * (0.138 + u), 1.296 + v, lift);
      const lid = code(shadeOf(lids ? "b77f9c" : "c98458", -0.06));
      line(
        c,
        f.curve(
          [
            e(-0.056, 0.004),
            e(-0.034, 0.038, 0.012),
            e(0, 0.05, 0.014),
            e(0.034, 0.042, 0.012),
            e(0.058, 0.016),
          ],
          16,
        ),
        0.0135,
        lid,
      );
      // The eyeliner ends in a wing that points to the temple.
      line(
        c,
        f.curve(
          [
            e(-0.058, -0.006, 0.01),
            e(-0.034, 0.024, 0.018),
            e(0, 0.036, 0.021),
            e(0.034, 0.03, 0.018),
            e(0.058, 0.022, 0.01),
            e(0.09, 0.042, 0.006),
          ],
          20,
        ),
        0.0098,
        "17121a",
        { rings: 22 },
      );
    }
  }, "eyes");
  f.dress((c) => {
    lips(c, look.lipColor, on, true);
    for (const s of [-1, 1]) {
      // Soft, rather straight brows, fuller near the nose.
      const brow = f.curve(
        [
          on(s * 0.082, 1.414, -0.003),
          on(s * 0.125, 1.421, -0.002),
          on(s * 0.172, 1.424, -0.002),
          on(s * 0.222, 1.406, -0.003),
        ],
        16,
      );
      c.sweep(
        (t) => {
          const u = Math.min(0.9999, Math.max(0, t)) * 16,
            i = Math.floor(u);
          return blend(brow[i], brow[i + 1], u - i);
        },
        (t) => {
          const k = Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.1)) ** 0.6;
          return [0.006 * k, 0.0118 * k * (1.12 - 0.5 * t)];
        },
        () => [code(blend(tint(hairTone), tint("7a4a38"), 0.32)), 1],
        { ref: [0.02, 0.05, 1], rings: 18, sides: 8 },
      );
    }
    // Beauty mark on the left cheek, above the corner of the mouth.
    c.ball(
      "4a2a24",
      ...on(-0.1, look.sight === "ohne" ? 1.2 : 1.178, 0),
      0.0155,
      0.0155,
      0.008,
      {
        shade: 0,
        sides: 10,
        rings: 6,
      },
    );
    if (glitter)
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const p = on(
            s * (0.15 + 0.085 * ((i * 0.618) % 1)),
            1.235 + 0.02 * ((i * 0.37) % 1) - 0.014 * (i % 2),
            0.003,
          );
          c.ball(i % 3 ? "ffe08a" : "ffffff", ...p, 0.013, 0.013, 0.01, {
            shade: 0,
          });
          // Finer sparkle above the eyes.
          if (i < 7)
            c.ball(
              i % 2 ? "ffe08a" : "ffffff",
              ...on(
                s * (0.095 + 0.015 * i),
                1.362 + 0.011 * Math.sin(i * 0.5) + 0.011 * (i % 2),
                0.002,
              ),
              0.009,
              0.009,
              0.008,
              { shade: 0 },
            );
        }
    if (look.sight !== "ohne") glasses(c, look, on);
    earrings(c, look);
  }, "head");
  f.dress((c) => lips(c, look.lipColor, on, false), "jaw");
  f.dress((c) => maw(c, on), "maw");
  return mouthed(f.bake());
}
// The chin follows the jaw, the corners of the mouth stay where they are. One
// cheek can bulge while she chews.
function mouthed(baked: Baked) {
  const { positions: p, boneIndices: bone, boneWeights: weight } = baked;
  const id = (name: string) => baked.joints.findIndex((j) => j.name === name);
  const [head, jaw, cheek] = ["head", "jaw", "cheek"].map(id);
  for (let i = 0; i < p.length / 3; i++) {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]],
      lead = bone[i * 4];
    const set = (joint: number, w: number) => {
      bone.set([joint, head, 0, 0], i * 4);
      weight.set([w, 1 - w, 0, 0], i * 4);
    };
    if (lead === jaw)
      set(jaw, 1 - 0.9 * Math.min(1, Math.abs(x) / 0.064) ** 2.4);
    else if (lead === head && z > 0.12 && y > 1.02 && y < 1.3) {
      const low =
        (1 - step(1.146, 1.17, y)) *
        step(1.03, 1.075, y) *
        (1 - step(0.035, 0.15, Math.abs(x))) *
        step(0.12, 0.2, z);
      const full =
        0.9 *
        (1 - step(0.2, 1, Math.hypot((x + 0.17) / 0.12, (y - 1.19) / 0.09)));
      if (low > 0.01 && low >= full) set(jaw, low);
      else if (full > 0.01) set(cheek, full);
    }
  }
  return baked;
}
// Garlic sauce all around the lips, smeared outwards by the bites. much says
// how far, 1 is a proper mess with dabs on chin, cheek and nose. Cream from a
// glass only leaves a moustache on the upper lip.
export type Smear = "garlic" | "cream" | "egg";
export function sauce(much: number, kind: Smear = "garlic") {
  const above = kind !== "garlic",
    [light, bright] =
      kind === "egg" ? ["f3c65c", "fad77c"] : ["fff8ea", "fffdf6"];
  const on = onto(skull()),
    f = start();
  const sides = 72,
    rows = 8;
  const wave = (a: number) =>
    0.5 +
    0.24 * Math.sin(a * 3 + 0.8) +
    0.17 * Math.sin(a * 5 + 2.1) +
    0.13 * Math.sin(a * 11 + 0.4);
  f.dress((c) => {
    c.sheet(
      Array.from({ length: rows + 1 }, (_, j) => {
        const t = j / rows;
        return Array.from({ length: sides + 1 }, (_, i): P3 => {
          const a = ((i % sides) / sides) * Math.PI * 2;
          const lip = above
            ? Math.min(1, Math.max(0, Math.sin(a) * 1.9 - 0.1))
            : 1;
          const far = lip * (0.006 + much * (0.019 + 0.024 * wave(a)));
          // A thick soft rim that thins out towards the skin.
          const high =
            (0.0045 + 0.0055 * much) *
            Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)) ** 0.6 *
            (0.8 + 0.2 * Math.sin(a * 9 + t * 5));
          return on(
            Math.cos(a) * (0.062 + far * t * 1.15),
            1.161 + Math.sin(a) * (0.027 + far * t),
            lip * high - 0.0015 - 0.004 * (1 - lip),
          );
        });
      }),
      (i, j) => [(i * 5 + j * 3) % 7 < 2 ? light : bright, 1.34],
      () => [0, 0, 1],
    );
    if (above || much < 0.7) return;
    for (const [x, y, r] of [
      [0.03, 1.088, 0.021],
      [-0.128, 1.196, 0.016],
      ...(much < 1
        ? []
        : [
            [0.012, 1.268, 0.017],
            [0.135, 1.158, 0.013],
            [-0.05, 1.082, 0.012],
          ]),
    ]) {
      const [a, b, d] = on(x, y, 0.001);
      c.lathe(
        "fffdf6",
        a,
        b,
        d,
        r * 2,
        r * 1.6,
        0.014,
        (t) => [Math.sin(t * Math.PI), -Math.cos(t * Math.PI)],
        {
          yaw: x * 3,
          lump: 0.18,
          sides: 14,
          rings: 9,
          shade: 0,
          paint: () => ["fffdf6", 1.34],
        },
      );
    }
  }, "head");
  return mouthed(f.bake());
}
// Dark opening with the upper teeth and the tongue. Closed it is a thin line
// between the lips.
function maw(c: Clay, on: (x: number, y: number, lift?: number) => P3) {
  const deep = 0.062,
    wide = 0.05;
  const rows = Array.from({ length: 9 }, (_, j) => {
    const t = j / 8,
      w = wide * Math.sqrt(Math.max(0.02, 1 - (1.02 * t) ** 2.6));
    return Array.from({ length: 13 }, (_, i): P3 => {
      const [x, , z] = on((i / 6 - 1) * w, mouthLine, 0.0035);
      return [x, mouthLine - t * deep, z];
    });
  });
  const inner = (i: number, j: number) => {
    const u = Math.abs(i / 6 - 1);
    if (j < 4) return u < 0.8 ? "fff6ea" : "5a1f22";
    return j > 5 && u < 0.62 ? "d8656a" : "4a171c";
  };
  c.sheet(
    rows,
    (i, j) => [inner(i, j), 1],
    () => [0, 0, 1],
  );
}

// Full lips with a clear cupid's bow. Darker liner frames a lighter centre.
function lips(
  c: Clay,
  color: string,
  on: (x: number, y: number, lift?: number) => P3,
  top: boolean,
) {
  const natural = color === "b9604f";
  const lip = (
    y: (u: number) => number,
    r: number,
    tone: string,
    lift: number,
    wide = 0.056,
  ) =>
    line(
      c,
      Array.from({ length: 25 }, (_, i) => {
        const u = i / 12 - 1;
        return on(u * wide, y(u), lift);
      }),
      r,
      tone,
      { rings: 24 },
    );
  const upper = (u: number) =>
    1.18 -
    0.009 * u * u +
    0.0062 * Math.exp(-(((Math.abs(u) - 0.24) / 0.2) ** 2)) -
    0.0045 * Math.exp(-((u / 0.11) ** 2));
  const lower = (u: number) => 1.1515 + 0.0185 * u * u;
  const edge = code(shadeOf(color, natural ? -0.2 : -0.42));
  if (top) {
    lip(upper, 0.0145, edge, -0.003, 0.067);
    lip(upper, 0.0115, code(shadeOf(color, -0.1)), 0.001, 0.061);
    lip(
      (u) => 1.172 - 0.002 * u * u,
      0.0085,
      code(shadeOf(color, -0.14)),
      0.003,
      0.05,
    );
    // The line between the lips.
    lip(
      (u) => 1.1662 + 0.0055 * u * u,
      0.0034,
      code(shadeOf(color, -0.66)),
      0.011,
      0.062,
    );
    return;
  }
  lip(lower, 0.0175, edge, -0.004, 0.06);
  lip(lower, 0.0145, color, 0.001, 0.053);
  // Satin shine on the lower lip.
  lip(
    (u) => lower(u * 0.45) + 0.003,
    0.0044,
    code(shadeOf(color, 0.26)),
    0.0125,
    0.024,
  );
}

// Rounds the corners of a closed outline.
function rounded(points: [number, number][], times = 3) {
  let list = points;
  for (let n = 0; n < times; n++)
    list = list.flatMap(([x, y], i): [number, number][] => {
      const [a, b] = list[(i + 1) % list.length];
      return [
        [mix(x, a, 0.25), mix(y, b, 0.25)],
        [mix(x, a, 0.75), mix(y, b, 0.75)],
      ];
    });
  return [...list, list[0]];
}
const shapes: Record<string, [number, number][]> = {
  // Large and angular: straight top bar, corners swept up, narrow below.
  kantig: [
    [-0.99, 0.78],
    [-0.4, 0.86],
    [0.5, 0.9],
    [1.14, 1.04],
    [1.19, 0.7],
    [0.98, -0.1],
    [0.86, -0.86],
    [0.6, -1.02],
    [-0.42, -1.02],
    [-0.68, -0.84],
    [-0.94, 0.1],
  ],
  sonne: [
    [-0.7, 0.66],
    [0.7, 0.66],
    [1.1, 0.4],
    [1.1, -0.4],
    [0.7, -0.66],
    [-0.7, -0.66],
    [-1.1, -0.4],
    [-1.1, 0.4],
  ],
  // Large pilot shape, straight on top and full below.
  pilot: [
    [-0.86, 0.8],
    [0.1, 0.92],
    [0.86, 0.86],
    [1.16, 0.5],
    [1.14, -0.16],
    [0.84, -0.8],
    [0.24, -1.1],
    [-0.42, -0.94],
    [-0.84, -0.3],
    [-1.02, 0.36],
  ],
  // Very large and round, a little flatter at the nose.
  rund: [
    [-0.62, 0.94],
    [0.2, 1.08],
    [0.86, 0.9],
    [1.18, 0.36],
    [1.16, -0.4],
    [0.78, -0.98],
    [0.0, -1.14],
    [-0.68, -0.9],
    [-1.0, -0.3],
    [-0.98, 0.42],
  ],
};
type Frame = {
  // Distance from the middle, half width, half height, gap to the face.
  size: [middle: number, w: number, h: number, lift: number];
  color: string;
  thick: number;
  // Colour of the frame from bottom (0) to top (1).
  shade?: (v: number, u: number) => string;
  // Lens colours at the top and at the bottom.
  lens?: [string, string];
  // Bridge and temples.
  bridge: [x: number, y: number, r: number];
  arm: [u: number, v: number, high: number];
};
const frames: Record<string, Frame> = {
  kantig: {
    size: [0.15, 0.12, 0.095, 0.044],
    color: "2b2628",
    thick: 0.017,
    bridge: [0.04, 1.345, 0.0165],
    arm: [1.08, 0.72, 0.027],
  },
  sonne: {
    size: [0.14, 0.105, 0.09, 0.045],
    color: "b9bdc4",
    thick: 0.012,
    lens: ["5e3d40", "8d6a66"],
    bridge: [0.045, 1.305, 0.0105],
    arm: [1.08, 0.3, 0.0095],
  },
  // Marbled in lilac and grey with amber glass.
  pilot: {
    size: [0.146, 0.126, 0.104, 0.046],
    color: "6d6278",
    thick: 0.0185,
    shade: (v, u) =>
      code(
        blend(
          tint("574b64"),
          tint("a9a3b4"),
          0.5 + 0.5 * Math.sin(u * 7 + v * 9) * (0.6 + 0.4 * v),
        ),
      ),
    lens: ["6b4526", "b07a35"],
    bridge: [0.05, 1.372, 0.0175],
    arm: [1.1, 0.42, 0.025],
  },
  // Dark brown on top, almost clear below, red glass that fades.
  rund: {
    size: [0.15, 0.13, 0.122, 0.046],
    color: "40282a",
    thick: 0.0165,
    shade: (v) =>
      code(blend(tint("d9bfa0"), tint("40282a"), step(0.3, 0.72, v))),
    lens: ["4d2a3a", "d0644a"],
    bridge: [0.036, 1.33, 0.0155],
    arm: [1.1, 0.3, 0.022],
  },
};
function glasses(
  c: Clay,
  { sight }: Look,
  face: (x: number, y: number, lift?: number) => P3,
) {
  const {
    size,
    color,
    thick: r,
    shade,
    lens,
    bridge,
    arm: temple,
  } = frames[sight];
  const bold = sight === "kantig",
    slim = sight === "sonne";
  const [middle, w, h, gap] = size;
  const outline = rounded(shapes[sight]);
  for (const s of [-1, 1]) {
    const [mx, my, mz] = face(s * middle, 1.297, gap);
    const place = (u: number, v: number, lift = 0): P3 => [
      mx + u * w * s,
      my + v * h,
      mz -
        u * w * 0.3 -
        Math.max(0, u) ** 2 * 0.012 -
        Math.abs(v) * 0.004 +
        lift,
    ];
    const at = (t: number): [number, number] => {
      // The seam lies in the middle of the list, so both ends meet smoothly.
      const n = outline.length - 1,
        q = (((t % 1) + 1) % 1) * n,
        i = Math.floor(q);
      const [a, b] = outline[i],
        [d, e] = outline[Math.min(n, i + 1)];
      return [mix(a, d, q - i), mix(b, e, q - i)];
    };
    const thick = (t: number): [number, number] => {
      if (slim) return [r, r * 0.875];
      const [u, v] = at(t);
      if (!bold) return [r, r * (0.66 + 0.22 * step(0, 0.9, v))];
      return [
        r,
        0.0125 +
          0.0075 * step(0.2, 0.9, v) +
          0.007 * step(0.5, 1.1, u) * step(0, 0.8, v),
      ];
    };
    c.sweep(
      (t) => place(...at(t)),
      thick,
      (t) => {
        const [u, v] = at(t);
        return [shade ? shade(v / 2 + 0.5, u) : color, 1];
      },
      {
        ref: [0.02, 0.05, 1],
        rings: 64,
        sides: 8,
      },
    );
    if (bold)
      // Polished upper edge.
      line(
        c,
        Array.from({ length: 9 }, (_, i) => {
          const u = -0.5 + i * 0.16;
          return place(u, 0.93 + 0.05 * step(0.2, 1, u), 0.0155);
        }),
        0.0038,
        code(shadeOf(color, 0.3)),
      );
    if (lens)
      // Tinted lenses.
      c.sheet(
        [0, 0.5, 1].map((q) =>
          outline.map(([u, v]) => place(u * q, v * q, 0.004 * (1 - q))),
        ),
        (i, j) => {
          const v = outline[i][1] * j * 0.5;
          return [
            code(blend(tint(lens[0]), tint(lens[1]), step(0.5, -0.7, v))),
            1,
          ];
        },
        () => [0, 0, 1],
      );
    // Reflections in the glass.
    for (const [u, q] of bold
      ? [
          [0.62, 0.003],
          [0.77, 0.0018],
        ]
      : slim
        ? [[0.4, 0.0045]]
        : [
            [0.36, 0.0065],
            [0.6, 0.003],
          ])
      line(
        c,
        [place(u - s * 0.12, -0.34, 0.006), place(u + s * 0.12, 0.42, 0.006)],
        q,
        "ffffff",
      );
    const arm: P3[] = [
      place(temple[0], temple[1], -0.004),
      [s * 0.322, my + (bold ? 0.066 : 0.035), 0.12],
      [s * 0.35, my + (bold ? 0.05 : 0.03), -0.02],
    ];
    c.sweep(
      (t) => {
        const u = Math.min(0.9999, Math.max(0, t)) * 2,
          i = Math.floor(u);
        return blend(arm[i], arm[i + 1], u - i);
      },
      () => (slim ? [0.0095, 0.0095] : [temple[2], 0.0105]),
      (t) => [
        sight === "pilot" ? (t < 0.3 ? shade!(0.6, t * 3) : "2a2430") : color,
        1,
      ],
      { ref: [0, 1, 0], rings: 12, sides: 8 },
    );
    if (!slim)
      // Small silver plate on the wide temple.
      c.ball(
        "d5d8dd",
        s * 0.336,
        my + (bold ? 0.064 : 0.034),
        0.09,
        0.012,
        sight === "pilot" ? 0.03 : 0.026,
        sight === "pilot" ? 0.016 : 0.034,
        {
          yaw: s * 0.2,
          sides: 4,
          rings: 4,
        },
      );
  }
  const [x, y, z] = face(bridge[0], bridge[1], gap - (slim ? -0.002 : 0.001));
  line(
    c,
    Array.from({ length: 9 }, (_, i): P3 => {
      const u = i / 4 - 1;
      return [u * x, y + 0.009 * (1 - u * u), z + 0.012 * (1 - u * u)];
    }),
    bridge[2],
    shade ? shade(0.95, 0) : color,
    { even: true },
  );
}

function earrings(c: Clay, { jewelry, metal }: Look) {
  if (jewelry === "ohne") return;
  const dark = code(shadeOf(metal, -0.35)),
    light = code(shadeOf(metal, 0.5));
  for (const s of [-1, 1]) {
    const [x, y, z] = [s * 0.343, 1.2, 0.025];
    if (jewelry !== "blueten") {
      c.sweep(
        (t) => {
          const a = t * Math.PI * 2;
          return [
            x + s * Math.sin(a) * 0.012,
            y - 0.02 + Math.cos(a) * 0.043,
            z + Math.sin(a) * 0.04,
          ];
        },
        (t) => {
          const r = 0.011 + 0.008 * (0.5 - 0.5 * Math.cos(t * Math.PI * 2));
          return [r, r];
        },
        (t) => [t > 0.2 && t < 0.45 ? light : metal, 1],
        { ref: [1, 0, 0.2], rings: 22, sides: 9 },
      );
      continue;
    }
    // Sculpted petals, folded around a small centre.
    c.ball(metal, x, y + 0.045, z, 0.018, 0.022, 0.018);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.35;
      const petal = (r: number, lift: number): P3 => [
        x + s * lift,
        y - 0.004 + Math.cos(a) * r * 1.2,
        z + Math.sin(a) * r,
      ];
      c.sweep(
        (t) => petal(0.004 + 0.036 * t, 0.006 + 0.014 * Math.sin(Math.PI * t)),
        (t) => {
          const k = Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.86)) ** 0.7;
          return [0.006 * k, 0.0185 * k];
        },
        (t, q) => [t < 0.3 ? dark : Math.sin(q) > 0.3 ? light : metal, 1],
        { ref: [1, 0, 0], rings: 9, sides: 8 },
      );
    }
    c.ball(light, x + s * 0.02, y - 0.004, z, 0.014, 0.016, 0.016);
  }
}

export const parts = {
  // The face comes first. The other parts take over its joints.
  face: [face, ["sight", "makeup", "lipColor", "jewelry", "metal"]],
  limbs: [limbs, ["top", "over", "trousers", "shoes"]],
  hair: [({ hair }) => hairdo(start(0.022), hair), ["hair"]],
  top: [upper, ["top", "topColor", "over", "jewelry", "metal"]],
  over: [outer, ["over", "overColor", "topColor", "jewelry", "metal"]],
  trousers: [lower, ["trousers", "trousersColor", "over", "shoes"]],
  shoes: [footwear, ["shoes", "shoesColor", "trousers"]],
  scarf: [scarf, ["extra", "over"]],
  bag: [bag, ["extra", "over"]],
} satisfies Record<string, [(look: Look) => Baked, (keyof Look)[]]>;
export type Part = keyof typeof parts;
export const names = Object.keys(parts) as Part[];
// Clothes, hair and face as plain geometry, see src/figure.ts for the rest.
export const sew = (part: Part, look: Look) => parts[part][0](look);
