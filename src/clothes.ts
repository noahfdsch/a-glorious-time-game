import type { Clay, P3 } from "./clay";
import { blend, mix, step, tint, type Flesh } from "./flesh";
import { dogs, motifs, stamp } from "./print";
import {
  at,
  code,
  deepest,
  grain,
  lighter,
  line,
  mirror,
  ring,
  shadeOf,
  sides,
  skinTone,
  start,
} from "./sewing";
import type { Look } from "./wardrobe";

// The clothes of the figure, one function per layer. Pieces and colours are
// listed in src/wardrobe.ts.
const skin = tint(skinTone);
// Closed coats hide what is worn below.
export const covered = ({ over }: Look) =>
  over === "mantel" || over === "bademantel";
export const bareArms = (look: Look) =>
  !covered(look) && ["weste", "tanktop", "longtop", "kleid"].includes(look.top);

// Straight ahead on the front, straight back behind.
const front = (f: Flesh, x: number, y: number, lift = 0.002) =>
  f.cast([x, y, 0], [0, 0, 1], lift, 0.5);
const back = (f: Flesh, x: number, y: number, lift = 0.002) =>
  f.cast([x, y, 0], [0, 0, -1], lift, 0.5);
const facing = (a: number): P3 => [Math.sin(a), 0, Math.cos(a)];
const list = <T>(n: number, make: (t: number, i: number) => T) =>
  Array.from({ length: n + 1 }, (_, i) => make(i / n, i));

// Upper body that follows the figure closely.
function torso(f: Flesh, color: string, grow = 0, low = 0.55) {
  f.use("chest", color, 0.07);
  f.tube(
    [
      [0, 0.72, 0],
      [0, 0.94, 0],
    ],
    [0.176 + grow, 0.17 + grow],
    { joints: ["pelvis"] },
  );
  f.blob([0, 0.86, 0.008], [0.222 + grow, 0.175, 0.19 + grow]);
  for (const s of [-1, 1])
    f.blob(
      [s * 0.145, 0.972, -0.004],
      [0.095 + grow, 0.06 + grow * 0.5, 0.108 + grow],
      { k: 0.05 },
    );
  f.use("pelvis", color, 0.05);
  f.blob([0, 0.63, 0], [0.238 + grow, 0.14, 0.186 + grow], { above: low });
}
function sleeves(
  f: Flesh,
  color: string,
  radii: [number, number, number],
  end = 0.615,
) {
  for (const [n, s] of sides) {
    f.use("shoulder" + n, color, 0.05);
    f.tube(
      [mirror(at.shoulder, s), mirror(at.elbow, s), [s * 0.341, end, 0.012]],
      radii,
      { joints: ["shoulder" + n, "elbow" + n] },
    );
  }
}
const cuffs = (f: Flesh, color: string, r: number, high = 0.03, y = 0.612) => {
  for (const [n, s] of sides) {
    f.use("elbow" + n, color, 0.014);
    f.blob([s * 0.342, y, 0.012], [r, high, r]);
  }
};
// Middle of the arm from the shoulder (0) to the wrist (1).
const along = (s: number, t: number): P3 =>
  t < 0.52
    ? blend(mirror(at.shoulder, s), mirror(at.elbow, s), t / 0.52)
    : blend(mirror(at.elbow, s), [s * 0.341, 0.6, 0.012], (t - 0.52) / 0.48);
// Skirts and coats hang from both legs, long ones bend at the knees too.
const legs = (long = false): [string, (x: number, y: number) => number][] => [
  ["pelvis", (_x, y) => 0.7 * Math.max(0, 0.58 - y)],
  ...sides.flatMap(([n, s]): [string, (x: number, y: number) => number][] => [
    [
      "hip" + n,
      (x, y) =>
        0.55 * Math.max(0, -s * x) +
        0.6 * Math.max(0, y - 0.58) +
        (long ? 1.1 * Math.max(0, 0.33 - y) : 0),
    ],
    ...(long
      ? ([
          [
            "knee" + n,
            (x, y) => 0.55 * Math.max(0, -s * x) + 0.6 * Math.max(0, y - 0.33),
          ],
        ] as [string, (x: number, y: number) => number][])
      : []),
  ]),
];
const button = (c: Clay, p: P3, tone: string, d = 0.036) => {
  c.ball(tone, ...p, d, d, 0.018, { sides: 12, rings: 7 });
  c.ball(deepest(tone), p[0], p[1], p[2] + 0.007, d * 0.4, d * 0.4, 0.01);
};
const seam = (
  c: Clay,
  points: P3[],
  color: string,
  r = 0.0045,
  rings = points.length * 2,
) => line(c, points, r, color, { even: true, rings, sides: 5 });

// Neckline and armholes. Above them the skin shows, a hem covers the edge.
type Cut = {
  // Half width at the shoulders, depth in front and behind, how round it is.
  neck: [wide: number, front: number, back: number, round: number];
  arm: [inner: number, low: number];
};
const neckAt = ([w, low, , round]: Cut["neck"], x: number, high = 0.972) =>
  low + (high - low) * Math.min(1, Math.abs(x) / w) ** round;
const free = ({ neck, arm }: Cut, [x, y, z]: P3) => {
  const side = Math.abs(x);
  const base = z > 0 ? neck : ([neck[0], neck[2], 0, neck[3]] as Cut["neck"]);
  const n = Math.min(y - neckAt(base, side), neck[0] - side);
  const reach = mix(0.215, arm[0], step(arm[1], 0.975, y));
  const a = Math.min(side - reach, y - arm[1]);
  return 0.5 + Math.max(n, a) / 0.01;
};
const uncover = (cut: Cut, p: P3, c: P3, below: P3 = skin) =>
  blend(c, below, Math.min(1, Math.max(0, free(cut, p))));
function hems(c: Clay, f: Flesh, { neck, arm }: Cut, color: string, r = 0.009) {
  const [w, , low, round] = neck;
  const behind: Cut["neck"] = [w, low, 0, round];
  const over = (x: number, zs: number[]) =>
    zs.map((z) => f.cast([x, 0.93, z], [0, 1, 0], 0.001, 0.3));
  const zs = [0.075, 0.035, 0, -0.035, -0.075];
  const loop = [
    ...list(12, (t) => {
      const x = mix(-w, w, t);
      return front(f, x, neckAt(neck, x), 0.001);
    }),
    ...over(w, zs),
    ...list(12, (t) => {
      const x = mix(w, -w, t);
      return back(f, x, neckAt(behind, x), 0.001);
    }),
    ...over(-w, [...zs].reverse()),
  ];
  seam(c, [...loop, loop[0]], color, r, 64);
  for (const s of [-1, 1]) {
    const edge = (y: number) => s * mix(0.215, arm[0], step(arm[1], 0.975, y));
    const hole = [
      ...list(8, (t) => {
        const y = mix(arm[1], 0.972, t);
        return front(f, edge(y), y, 0.001);
      }),
      ...over(s * arm[0], zs),
      ...list(8, (t) => {
        const y = mix(0.972, arm[1], t);
        return back(f, edge(y), y, 0.001);
      }),
    ];
    seam(c, [...hole, hole[0]], color, r, 44);
  }
}

// Necklace on whatever is the outermost layer at the neck.
function necklace(f: Flesh, { jewelry, metal }: Look) {
  if (jewelry === "ohne") return;
  f.dress((c) => {
    // Chunky links with a flower, a fine chain with a small pendant or a
    // leather cord with a large oval ring.
    const chunky = jewelry === "blueten",
      cord = jewelry === "leder",
      n = chunky ? 23 : 34,
      low = chunky ? 0.13 : cord ? 0.165 : 0.105;
    // Hangs from the neck in an arch.
    const spot = (i: number, lift = 0.006) => {
      const a = (i / (n - 1) - 0.5) * Math.PI;
      const x = (cord ? 0.125 : 0.15) * Math.sin(a);
      return f.cast(
        [x, 1.045 - low * Math.cos(a) ** 1.3, -0.02],
        [x * 1.2, 0.1, 1],
        lift,
        0.5,
      );
    };
    const [x, y, z] = spot((n - 1) / 2, 0.012);
    if (cord) {
      line(
        c,
        list(n - 1, (_t, i) => spot(i)),
        0.0052,
        "221d1e",
        { even: true, rings: 40 },
      );
      c.sweep(
        (t) => {
          const a = t * Math.PI * 2;
          return [x + Math.sin(a) * 0.022, y - 0.046 + Math.cos(a) * 0.034, z];
        },
        (t) => {
          const r = 0.0085 + 0.0035 * Math.cos(t * Math.PI * 2 + 0.6);
          return [r, r * 0.8];
        },
        (t) => [t > 0.6 && t < 0.9 ? "fffaf0" : "e4dccd", 1],
        { ref: [0, 0, 1], rings: 24, sides: 8 },
      );
      c.ball(metal, x, y - 0.008, z, 0.016, 0.02, 0.016);
      return;
    }
    const link = (i: number) => {
      // Oval rings, by turns flat and on edge.
      const p = spot(i),
        q = spot(i + 0.5),
        way = q.map((v, k) => v - p[k]) as P3,
        l = Math.hypot(...way) || 1,
        a = (i / (n - 1) - 0.5) * Math.PI,
        out: P3 = facing(a),
        t = way.map((v) => v / l) as P3,
        across: P3 = [
          t[1] * out[2] - t[2] * out[1],
          t[2] * out[0] - t[0] * out[2],
          t[0] * out[1] - t[1] * out[0],
        ];
      const side = i % 2 ? out : across;
      c.sweep(
        (u) => {
          const w = u * Math.PI * 2;
          return p.map(
            (v, k) =>
              v + t[k] * Math.cos(w) * 0.0185 + side[k] * Math.sin(w) * 0.0105,
          ) as P3;
        },
        () => [0.0046, 0.0046],
        () => [i % 2 ? code(shadeOf(metal, -0.2)) : metal, 1],
        { ref: i % 2 ? across : out, rings: 12, sides: 5 },
      );
    };
    for (let i = 0; i < n; i++)
      if (chunky) link(i);
      else
        c.ball(metal, ...spot(i), 0.016, 0.0095, 0.008, {
          yaw: (i / (n - 1) - 0.5) * Math.PI,
        });
    const petal = chunky ? metal : "5c9a6c";
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      c.sweep(
        (t) => [
          x + Math.sin(a) * 0.029 * t,
          y - 0.026 + Math.cos(a) * 0.029 * t,
          z + 0.007 * Math.sin(Math.PI * t),
        ],
        (t) => {
          const w = Math.sin(Math.PI * Math.min(0.97, 0.12 + t * 0.86)) ** 0.7;
          return [0.0045 * w, 0.0125 * w];
        },
        (t) => [t < 0.35 ? code(shadeOf(petal, -0.35)) : petal, 1],
        { ref: [0, 0, 1], rings: 8, sides: 7 },
      );
    }
    c.ball(lighter(metal), x, y - 0.026, z + 0.007, 0.012, 0.012, 0.01);
  }, "chest");
}

// Pinstripes, ribs and other fine lines around the upper body.
function upright(
  c: Clay,
  f: Flesh,
  n: number,
  from: number,
  to: (a: number) => number,
  color: string,
  r: number,
  sides = 7,
) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    line(
      c,
      list(11, (t) =>
        f.cast([0, mix(from, to(a), t), 0], facing(a), 0.0005, 0.36),
      ),
      r,
      color,
      { even: true, rings: 14, sides },
    );
  }
}

type Tailoring = (f: Flesh, look: Look, color: string) => void;
const tops: Record<string, Tailoring> = {
  // Sleeveless, close to the body, with two points at the hem.
  weste(f, _look, color) {
    f.use("chest", color, 0.07);
    f.tube(
      [
        [0, 0.72, 0],
        [0, 0.95, 0],
      ],
      [0.19, 0.18],
      { joints: ["pelvis"] },
    );
    f.blob([0, 0.84, 0.004], [0.232, 0.2, 0.198]);
    for (const s of [-1, 1])
      f.blob([s * 0.145, 0.975, -0.004], [0.095, 0.062, 0.112], { k: 0.05 });
    f.use("pelvis", color, 0.05);
    f.blob([0, 0.635, 0], [0.238, 0.13, 0.194], { above: 0.545 });
    f.paint(([x, y, z], _n, base) => {
      const v = 0.012 + 0.1 * step(0.84, 1.0, y);
      return z > 0.05 && y > 0.85
        ? blend(base, skin, 1 - step(v - 0.006, v + 0.006, Math.abs(x)))
        : base;
    });
    f.dress(
      (c) => {
        const edge = code(shadeOf(color, -0.12));
        upright(
          c,
          f,
          26,
          0.56,
          (a) =>
            Math.cos(a) > 0.55
              ? 0.86 + 0.1 * Math.min(1, Math.abs(Math.sin(a)) * 1.7)
              : Math.abs(Math.sin(a)) > 0.86
                ? 0.88
                : 0.97,
          code(shadeOf(color, 0.42)),
          0.0026,
        );
        for (const s of [-1, 1]) {
          line(
            c,
            [
              ...list(10, (t) => {
                const y = 0.84 + t * 0.165;
                return front(f, s * (0.012 + 0.1 * step(0.84, 1.0, y)), y);
              }),
              // Around the neck and out of sight.
              ...[0.075, 0.03, -0.03].map((z) =>
                f.cast([s * 0.116, 0.95, z], [0, 1, 0], 0.002, 0.3),
              ),
            ],
            0.0115,
            edge,
            { even: true, rings: 24 },
          );
          // Small welt pockets.
          line(
            c,
            [
              front(f, s * 0.085, 0.665, 0.003),
              front(f, s * 0.15, 0.675, 0.003),
            ],
            0.0075,
            edge,
            { even: true, rings: 5 },
          );
        }
        seam(
          c,
          list(8, (t) => front(f, 0.012, 0.56 + t * 0.288, 0.001)),
          deepest(color),
          0.005,
        );
        for (const y of [0.82, 0.76, 0.7, 0.64])
          button(c, front(f, 0, y), "17161a", 0.03);
      },
      ["chest", "pelvis"],
    );
  },
  tanktop(f, _look, color) {
    torso(f, color, 0, 0.56);
    const cut: Cut = { neck: [0.082, 0.865, 0.885, 4], arm: [0.128, 0.875] };
    f.paint((p, _n, base) => uncover(cut, p, base));
    f.dress((c) => {
      hems(c, f, cut, code(shadeOf(color, 0.09)), 0.0115);
    });
  },
  // Long, loose and airy, over a black top.
  longtop(f, _look, color) {
    torso(f, color, 0.006, 0.58);
    f.use("pelvis", color, 0.06);
    f.bell(
      {
        hem: 0.325,
        top: 0.84,
        shape: (t) => ({ w: mix(0.215, 0.285, t), d: mix(0.182, 0.226, t) }),
        folds: (a, t) =>
          0.035 * t * t * Math.cos(a * 9 + 0.6 * Math.sin(a * 2)),
      },
      legs(),
    );
    const cut: Cut = { neck: [0.088, 0.8, 0.86, 1.5], arm: [0.13, 0.82] },
      below: Cut = { neck: [0.07, 0.885, 0.9, 4], arm: [0.12, 0.885] };
    const black = tint("26242a"),
      dark = shadeOf(color, -0.2);
    f.paint((p, n, base) => {
      const [x, y, z] = p;
      if (n[1] < -0.7 && y < 0.36) return shadeOf(color, -0.1);
      let c = uncover(cut, p, base, uncover(below, p, black));
      // Slits at the sides.
      if (Math.abs(z) < 0.03 && Math.abs(x) > 0.2 && y < 0.5)
        c = blend(c, dark, 1 - step(0.004, 0.013, Math.abs(z)));
      return c;
    });
    f.dress((c) => {
      const edge = code(shadeOf(color, -0.07));
      hems(c, f, cut, edge, 0.0115);
      hems(c, f, below, "1d1b20", 0.009);
      seam(
        c,
        list(60, (t) =>
          f.cast([0, 0.352, 0], facing(t * Math.PI * 2), 0.0005, 0.4),
        ),
        edge,
        0.0035,
        60,
      );
    });
  },
  // Ribbed, with a short zip and a small collar.
  zipper(f, _look, color) {
    const groove = code(shadeOf(color, -0.24)),
      raised = code(shadeOf(color, 0.05));
    torso(f, groove, 0.002, 0.545);
    f.dress((c) => {
      for (let i = 0; i < 38; i++) {
        const a = ((i + 0.5) / 38) * Math.PI * 2,
          open = Math.cos(a) > 0.86;
        line(
          c,
          list(15, (t) => {
            // Straight up, then over the shoulders to the neck.
            const lift = open ? 0 : 1.0 * step(0.66, 1.1, t);
            const y = open
              ? mix(
                  0.6,
                  0.86 + 0.13 * Math.min(1, Math.abs(Math.sin(a)) * 2),
                  t,
                )
              : mix(0.6, 0.93, Math.min(1, t / 0.8));
            return f.cast(
              [0, y, 0],
              [
                Math.sin(a) * Math.cos(lift),
                Math.sin(lift),
                Math.cos(a) * Math.cos(lift),
              ],
              0.0005,
              0.4,
            );
          }),
          0.0082,
          raised,
          { even: true, rings: 18, sides: 5 },
        );
      }
    });
    sleeves(f, groove, [0.086, 0.076, 0.067]);
    f.use("pelvis", raised, 0.02);
    f.tube(ring(0.202, 0.154, 0.57, 0.002), Array(29).fill(0.038));
    cuffs(f, raised, 0.071, 0.034);
    const open = (y: number) => 0.004 + 0.075 * step(0.9, 1.02, y);
    f.paint(([x, y, z], _n, base) =>
      z > 0.04 && y > 0.88
        ? blend(
            base,
            skin,
            1 - step(open(y) - 0.006, open(y) + 0.004, Math.abs(x)),
          )
        : base,
    );
    f.dress((c) => {
      for (const [, s] of sides)
        for (let i = 0; i < 11; i++) {
          const a = ((i + 0.5) / 11) * Math.PI * 2;
          // Nothing between the arm and the body.
          if (Math.sin(a) * s < -0.7) continue;
          line(
            c,
            list(11, (t) =>
              f.cast(
                along(s, 0.04 + t * 0.9),
                [Math.sin(a), 0.32 * Math.sin(a) * s, Math.cos(a)],
                0.0005,
                0.13,
              ),
            ),
            0.0078,
            raised,
            { even: true, rings: 15, sides: 5 },
          );
        }
      // The collar stands up and falls open in front.
      const rows = list(7, (v) =>
        list(26, (u) => {
          const a = mix(0.42, Math.PI * 2 - 0.42, u),
            wide = 0.128 + 0.03 * v * v,
            lift = 0.965 + 0.022 * (1 - Math.cos(a)) + 0.082 * v;
          return [
            Math.sin(a) * wide,
            lift - 0.03 * (1 - step(0.4, 1.1, Math.min(a, Math.PI * 2 - a))),
            -0.004 + Math.cos(a) * (0.118 + 0.028 * v * v),
          ] as P3;
        }),
      );
      c.sheet(
        rows,
        (i, j) => [j === 7 || i % 2 ? raised : groove, 1],
        (p) => [p[0], 0.1, p[2]],
      );
      seam(c, rows[7], raised, 0.008, 40);
      const teeth = "8f949c";
      for (const s of [-1, 1])
        seam(
          c,
          list(8, (t) => {
            const y = 0.885 + t * 0.11;
            return front(f, s * (open(y) + 0.004), y, 0.003);
          }),
          teeth,
          0.0085,
        );
      seam(
        c,
        list(6, (t) => front(f, 0, 0.77 + t * 0.12, 0.003)),
        teeth,
        0.007,
      );
      const [x, y, z] = front(f, 0, 0.888, 0.014);
      c.ball("b9bec7", x, y, z, 0.024, 0.03, 0.016);
      c.sweep(
        (t) => {
          const a = t * Math.PI * 2;
          return [x + Math.sin(a) * 0.012, y - 0.036 + Math.cos(a) * 0.017, z];
        },
        () => [0.0048, 0.0048],
        () => ["c9cdd4", 1],
        { ref: [0, 0, 1], rings: 16, sides: 6 },
      );
    });
  },
  // Coarse melange knit with a deep neckline.
  strick(f, _look, color) {
    torso(f, color, 0.014, 0.56);
    f.use("pelvis", color, 0.025);
    f.tube(ring(0.198, 0.158, 0.575, 0.003), Array(29).fill(0.046));
    f.dress((c) => {
      // Ribbed bands.
      const rib = code(shadeOf(color, -0.2));
      for (let i = 0; i < 34; i++) {
        const a = ((i + 0.5) / 34) * Math.PI * 2;
        seam(
          c,
          [0.545, 0.575, 0.605].map((y) =>
            f.cast([0, y, 0], facing(a), 0.0005, 0.3),
          ),
          rib,
          0.0042,
          4,
        );
      }
    });
    sleeves(f, color, [0.1, 0.09, 0.08], 0.625);
    cuffs(f, color, 0.084, 0.03, 0.625);
    const deep = shadeOf(color, -0.3),
      gold = shadeOf(color, 0.38);
    const open = (y: number) => 0.008 + 0.098 * step(0.83, 1.0, y);
    f.paint(([x, y, z], _n, base) => {
      const g = grain(x, y, z);
      const c = blend(base, g > 0.5 ? gold : deep, Math.abs(g - 0.5) * 0.75);
      return z > 0.04 && y > 0.822
        ? blend(
            c,
            skin,
            1 - step(open(y) - 0.006, open(y) + 0.005, Math.abs(x)),
          )
        : c;
    });
    f.dress((c) => {
      for (const s of [-1, 1])
        line(
          c,
          [
            ...list(11, (t) => {
              const y = 0.815 + t * 0.185;
              return front(f, s * open(y), y, 0.003);
            }),
            ...[0.075, 0.03, -0.03, -0.08].map((z) =>
              f.cast([s * 0.106, 0.95, z], [0, 1, 0], 0.003, 0.3),
            ),
          ],
          0.0145,
          code(shadeOf(color, 0.1)),
          { even: true, rings: 26 },
        );
    });
  },
  schlafanzug(f, _look, color) {
    torso(f, color, 0.016, 0.53);
    sleeves(f, color, [0.102, 0.092, 0.084]);
    f.use("pelvis", color, 0.03);
    f.blob([0, 0.59, 0.002], [0.246, 0.07, 0.206], { above: 0.535 });
    cuffs(f, color, 0.078, 0.03);
    f.use("chest", code(shadeOf(color, -0.1)), 0.012);
    f.tube(ring(0.135, 0.125, 1.005, -0.004, -0.028), Array(29).fill(0.03));
    f.paint(fleece(color));
    f.dress((c) => {
      dogs(
        c,
        f,
        (t) => [0, t, 0],
        [0.6, 0.735, 0.87],
        6,
        0.118,
        1,
        0.4,
        (p) =>
          // Not where the arms are.
          p[1] < 0.7 || Math.abs(p[0]) < 0.19,
      );
      for (const [, s] of sides)
        dogs(
          c,
          f,
          (t) => along(s, t),
          [0.14, 0.45, 0.76],
          3,
          0.1,
          s + 4,
          0.14,
          (_p, n) => n[0] * s > -0.35,
        );
    });
  },
  // Halter dress made of black satin.
  kleid(f, _look, color) {
    torso(f, color, 0, 0.6);
    // Falling folds below the neck.
    f.use("chest", color, 0.02);
    for (const [y, w, deep] of [
      [0.99, 0.07, 0.05],
      [0.97, 0.1, 0.085],
      [0.94, 0.135, 0.1],
    ])
      f.tube(
        list(10, (t) => {
          const u = t * 2 - 1;
          return front(f, u * w, y - deep * (1 - u * u), -0.004);
        }),
        Array(11).fill(0.015),
        { k: 0.022 },
      );
    f.use("pelvis", color, 0.03);
    f.bell(
      {
        hem: 0.352,
        top: 0.74,
        shape: (t) => ({ w: mix(0.186, 0.31, t), d: mix(0.158, 0.262, t) }),
        folds: (a, t) => 0.075 * t ** 1.4 * Math.cos(a * 8 + 0.5 * Math.sin(a)),
        edge: (a) => 0.013 * Math.cos(a * 8 + 0.5 * Math.sin(a) + 0.7),
      },
      legs(),
    );
    const w = (y: number) => 0.066 + (1.0 - y) * 1.02,
      behind = (x: number) =>
        0.8 + 0.075 * Math.min(1, Math.abs(x) / 0.21) ** 2;
    f.paint((p, n, base) => {
      const [x, y, z] = p,
        side = Math.abs(x);
      if (n[1] < -0.8 && y < 0.4) return shadeOf(color, -0.25);
      const out = z > 0 ? (y > 0.86 ? (side - w(y)) * 0.7 : -1) : y - behind(x);
      const bare = Math.min(1, Math.max(0, 0.5 + out / 0.01));
      if (bare) return blend(satin(color)(p, n, base), skin, bare);
      return satin(color)(p, n, base);
    });
    f.dress((c) => {
      const edge = code(shadeOf(color, 0.12));
      const side = (s: number) =>
        list(9, (t) => {
          const y = mix(1.0, 0.868, t);
          return front(f, s * Math.min(0.213, w(y)), y, 0.001);
        });
      const up = (s: number) =>
        [-0.03, 0, 0.035, 0.07].map((z) =>
          f.cast([s * 0.066, 0.93, z], [0, 1, 0], 0.001, 0.3),
        );
      // Band around the neck.
      c.sweep(
        (t) => {
          const a = t * Math.PI * 2;
          return [
            Math.sin(a) * 0.117,
            1.012 - 0.012 * Math.cos(a),
            -0.008 + Math.cos(a) * 0.112,
          ];
        },
        () => [0.012, 0.02],
        () => [color, 1],
        { ref: [0.02, 0, 1], rings: 32, sides: 8 },
      );
      seam(
        c,
        [
          ...up(1),
          ...side(1),
          ...list(14, (t) => {
            const a = mix(Math.PI / 2, Math.PI * 1.5, t);
            return f.cast(
              [0, behind(Math.sin(a) * 0.21), 0],
              facing(a),
              0.001,
              0.4,
            );
          }),
          ...side(-1).reverse(),
          ...up(-1).reverse(),
        ],
        edge,
        0.008,
        56,
      );
      seam(
        c,
        list(40, (t) =>
          f.cast([0, 0.722, 0], facing(t * Math.PI * 2), 0.0005, 0.4),
        ),
        edge,
        0.0045,
        44,
      );
    });
  },
};
// Soft pile: a little uneven, lighter where it catches the light.
const fleece = (color: string) => {
  const light = shadeOf(color, 0.2),
    dark = shadeOf(color, -0.16);
  return ([x, y, z]: P3, n: P3, base: P3): P3 =>
    blend(
      blend(base, light, 0.25 * Math.max(0, n[1])),
      grain(x, y, z) > 0.5 ? light : dark,
      0.16,
    );
};
// Painted shine for satin and leather, the engine has no highlights here.
const satin =
  (color: string, strong = 0.42) =>
  ([, y]: P3, [nx, ny, nz]: P3, base: P3): P3 => {
    const a = Math.atan2(nx, nz) + 0.15 * Math.sin(y * 21);
    const gleam =
      Math.max(0, Math.cos(a - 0.62)) ** 26 +
      0.6 * Math.max(0, Math.cos(a + 0.95)) ** 34 +
      0.5 * Math.max(0, Math.cos(a - 2.5)) ** 26 +
      0.5 * Math.max(0, Math.cos(a + 2.5)) ** 26;
    return blend(
      base,
      shadeOf(color, 0.75),
      strong * Math.min(1, gleam) * (1 - 0.7 * Math.abs(ny)),
    );
  };

export function upper(look: Look) {
  const f = start(0.0155);
  if (!covered(look)) {
    tops[look.top](f, look, look.topColor);
    // The zipped collar covers the neck.
    if (look.top !== "zipper" && look.top !== "schlafanzug") necklace(f, look);
  }
  return f.bake();
}

const layers: Record<string, Tailoring> = {
  // Long, heavy and generously cut, two rows of buttons.
  mantel(f, look, color) {
    f.use("chest", color, 0.08);
    f.tube(
      [
        [0, 0.7, 0],
        [0, 0.95, 0],
      ],
      [0.206, 0.19],
      { joints: ["pelvis"] },
    );
    f.blob([0, 0.84, 0.005], [0.258, 0.2, 0.216]);
    for (const s of [-1, 1])
      f.blob([s * 0.165, 0.962, -0.004], [0.105, 0.075, 0.122], { k: 0.05 });
    f.use("pelvis", color, 0.06);
    f.bell(
      {
        hem: 0.13,
        top: 0.84,
        shape: (t) => ({ w: mix(0.25, 0.322, t), d: mix(0.212, 0.272, t) }),
        folds: (a, t) => 0.022 * t * Math.cos(a * 7 + 1.2),
      },
      legs(true),
    );
    sleeves(f, color, [0.112, 0.106, 0.104], 0.63);
    cuffs(f, color, 0.112, 0.045, 0.635);
    const dark = shadeOf(color, -0.35),
      pale = shadeOf(color, 0.35),
      shirt = tint(look.topColor);
    const open = (y: number) => 0.09 * step(0.86, 1.03, y);
    f.paint(([x, y, z], n, base) => {
      if (n[1] < -0.7 && y < 0.17) return shadeOf(color, -0.55);
      const g = grain(x, y, z);
      const c = blend(base, g > 0.5 ? pale : dark, Math.abs(g - 0.5) * 0.36);
      return z > 0.05 && y > 0.86
        ? blend(
            c,
            shirt,
            1 - step(open(y) - 0.006, open(y) + 0.004, Math.abs(x)),
          )
        : c;
    });
    f.dress((c) => {
      const edge = code(shadeOf(color, -0.3)),
        cloth = code(shadeOf(color, 0.07)),
        horn = "24262b";
      // Lapels and collar as folded cloth.
      for (const s of [-1, 1]) {
        const flap = (inner: [number, number][], outer: [number, number][]) => {
          const n = 8;
          const pick = (l: [number, number][], t: number) => {
            const u = Math.min(0.9999, t) * (l.length - 1),
              i = Math.floor(u);
            return [
              mix(l[i][0], l[i + 1][0], u - i),
              mix(l[i][1], l[i + 1][1], u - i),
            ];
          };
          const rows = list(n, (t) => {
            const [ax, ay] = pick(inner, t),
              [bx, by] = pick(outer, t);
            return list(5, (u) =>
              front(
                f,
                s * mix(ax, bx, u),
                mix(ay, by, u),
                0.004 + 0.016 * Math.sin(Math.PI * Math.min(1, u * 0.8)),
              ),
            );
          });
          c.sheet(
            rows,
            () => [cloth, 1],
            () => [0, 0.2, 1],
          );
          const rim = [
            ...rows.map((r) => r[5]),
            ...[...rows[n]].reverse().slice(1),
          ];
          seam(c, rim, edge, 0.0055, 26);
          seam(c, [...rows[0]], edge, 0.0055, 8);
        };
        flap(
          [
            [0.085, 0.985],
            [0.045, 0.92],
            [0.0, 0.8],
          ],
          [
            [0.2, 0.93],
            [0.165, 0.87],
            [0.01, 0.785],
          ],
        );
        flap(
          [
            [0.1, 1.0],
            [0.085, 0.985],
          ],
          [
            [0.2, 0.98],
            [0.178, 0.945],
          ],
        );
      }
      // Collar around the neck.
      c.sweep(
        (t) => {
          const a = mix(0.75, Math.PI * 2 - 0.75, t);
          return [
            Math.sin(a) * 0.15,
            1.01 - 0.02 * Math.cos(a),
            -0.012 + Math.cos(a) * 0.135,
          ];
        },
        () => [0.024, 0.04],
        () => [cloth, 1],
        { ref: [0.02, 0, 1], rings: 30, sides: 10 },
      );
      // The front closes far to one side.
      seam(
        c,
        list(20, (t) => {
          const y = mix(0.79, 0.14, t);
          return front(f, 0.1 * step(0.79, 0.72, y) + 0.012, y, 0.001);
        }),
        edge,
        0.0055,
      );
      for (const y of [0.675, 0.545])
        for (const x of [-0.055, 0.075])
          button(c, front(f, x, y, 0.003), horn, 0.042);
      for (const s of [-1, 1]) {
        // Slanted pockets.
        const at = (t: number, off: number) => {
          const a = s * mix(0.95, 1.08, t) + s * off;
          return f.cast([0, mix(0.6, 0.46, t), 0], facing(a), 0.004, 0.45);
        };
        seam(
          c,
          list(6, (t) => at(t, 0)),
          edge,
          0.0055,
        );
        seam(
          c,
          list(6, (t) => at(t, 0.11)),
          edge,
          0.0055,
        );
        // Straps on the cuffs.
        const y = 0.655;
        const strap = list(12, (t) =>
          f.cast(
            [s * 0.335, y, 0.008],
            facing(s * mix(-0.35, 2.3, t)),
            0.004,
            0.16,
          ),
        );
        c.sheet(
          [-0.014, 0.014].map((d) => strap.map(([a, b, z]) => [a, b + d, z])),
          () => [cloth, 1],
          (p) => [p[0] - s * 0.335, 0, p[2]],
        );
        for (const d of [-0.014, 0.014])
          seam(
            c,
            strap.map(([a, b, z]) => [a, b + d, z]),
            edge,
            0.0035,
          );
        c.ball(horn, ...strap[2], 0.024, 0.024, 0.02);
      }
      // Vent behind.
      seam(
        c,
        list(12, (t) => back(f, 0, mix(0.5, 0.14, t), 0.001)),
        edge,
        0.0055,
      );
      seam(
        c,
        list(50, (t) =>
          f.cast([0, 0.165, 0], facing(t * Math.PI * 2), 0.0005, 0.5),
        ),
        edge,
        0.003,
        50,
      );
    });
  },
  // Thick towelling, tied at the waist.
  bademantel(f, look, color) {
    f.use("chest", color, 0.08);
    f.tube(
      [
        [0, 0.7, 0],
        [0, 0.95, 0],
      ],
      [0.21, 0.192],
      { joints: ["pelvis"] },
    );
    f.blob([0, 0.85, 0.005], [0.264, 0.19, 0.22]);
    for (const s of [-1, 1])
      f.blob([s * 0.165, 0.962, -0.004], [0.108, 0.078, 0.125], { k: 0.05 });
    f.use("pelvis", color, 0.05);
    f.bell(
      {
        hem: 0.19,
        top: 0.8,
        shape: (t) => {
          // Gathered by the belt.
          const waist = 0.022 * Math.exp(-(((t - 0.17) / 0.09) ** 2));
          return {
            w: mix(0.255, 0.33, t) - waist,
            d: mix(0.215, 0.285, t) - waist,
          };
        },
        folds: (a, t) => 0.026 * step(0.15, 1, t) * Math.cos(a * 9 + 0.8),
      },
      legs(true),
    );
    sleeves(f, color, [0.112, 0.106, 0.106], 0.645);
    cuffs(f, color, 0.124, 0.046, 0.65);
    const shade = shadeOf(color, -0.3),
      pale = shadeOf(color, 0.4);
    const open = (y: number) => 0.07 * step(0.8, 1.0, y);
    // Shawl collar, a little darker. The painted neckline keeps clear of it.
    const own = tint(color),
      collar = shadeOf(color, -0.09);
    f.use("chest", code(collar), 0.012);
    for (const s of [-1, 1])
      f.tube(
        f.curve(
          [
            [s * 0.03, 1.035, -0.15],
            [s * 0.13, 1.025, -0.07],
            [s * 0.145, 1.0, 0.075],
            ...[0.94, 0.86, 0.78, 0.71].map((y) =>
              front(f, s * (open(y) + 0.022), y, 0.002),
            ),
          ],
          18,
        ),
        list(18, (t) => 0.046 - 0.016 * t),
      );
    f.use("pelvis", code(shadeOf(color, -0.05)), 0.012);
    f.tube(
      list(28, (t) => {
        const p = f.cast([0, 0.695, 0], facing(t * Math.PI * 2), -0.004, 0.5);
        return p;
      }),
      Array(29).fill(0.026),
    );
    // Knot and hanging ends of the belt.
    const [kx, ky, kz] = front(f, 0.035, 0.695, 0.018);
    f.blob([kx, ky, kz], [0.05, 0.042, 0.036]);
    for (const [dx, low] of [
      [-0.035, 0.47],
      [0.045, 0.42],
    ])
      f.tube(
        list(6, (t) =>
          front(f, kx + dx * (0.3 + t * 0.7), mix(ky, low, t), 0.006),
        ),
        Array(7).fill(0.021),
      );
    // Patch pockets.
    f.use("pelvis", color, 0.01);
    for (const s of [-1, 1]) {
      const p = front(f, s * 0.185, 0.48, -0.004);
      f.brick(p, [0.062, 0.062, 0.024], 0.02, {
        joint: "hip" + (s > 0 ? "R" : "L"),
      });
    }
    f.paint(([x, y, z], n, base) => {
      if (n[1] < -0.7 && y < 0.23) return shadeOf(color, -0.45);
      const g = grain(x, y, z);
      const c = blend(base, g > 0.5 ? pale : shade, Math.abs(g - 0.5) * 0.42);
      const cloth = (base[0] - own[0]) / (collar[0] - own[0]);
      return z > 0.05 && y > 0.79 && y < 1.03 && Math.abs(x) < open(y) + 0.02
        ? blend(c, skin, 1 - step(0.4, 0.6, cloth))
        : c;
    });
    necklace(f, look);
  },
  // Lace shawl with sleeves, open in front, with a long fringe.
  kimono(f, _look, color) {
    f.ghost(() => {
      f.use("chest", color, 0.07);
      f.tube(
        [
          [0, 0.7, 0],
          [0, 0.94, 0],
        ],
        [0.21, 0.19],
        { joints: ["pelvis"] },
      );
      f.blob([0, 0.86, 0.004], [0.25, 0.18, 0.215]);
      for (const s of [-1, 1])
        f.blob([s * 0.15, 0.975, -0.004], [0.115, 0.074, 0.126], { k: 0.05 });
      f.use("pelvis", color, 0.06);
      f.bell(
        {
          hem: 0.2,
          top: 0.84,
          shape: (t) => ({ w: mix(0.248, 0.345, t), d: mix(0.212, 0.292, t) }),
          folds: (a, t) => 0.045 * t * Math.cos(a * 8 + 0.9),
        },
        legs(true),
      );
    });
    // Net colour where dark clothes shine through the lace.
    const net = code(blend(tint(color), tint("5a4c46"), 0.5)),
      thread = code(shadeOf(color, 0.35)),
      dim = code(shadeOf(color, -0.1));
    f.dress((c) => {
      const nu = 84,
        nv = 34,
        hem = 0.275;
      // Half opening in front at a height.
      const gap = (v: number) => 0.78 - 0.2 * step(0.15, 0.7, v);
      const place = (u: number, v: number): P3 => {
        const g = gap(v),
          a = mix(g, Math.PI * 2 - g, u);
        // From the neck over the shoulders, then straight down.
        const lift = (1 - step(0, 0.24, v)) * 1.1,
          // The back hangs lower than the front.
          low = hem + 0.03 * Math.cos(a);
        const y = v < 0.2 ? 0.9 : mix(0.9, low, (v - 0.2) / 0.8);
        return f.cast(
          [0, y, -0.004],
          [
            Math.sin(a) * Math.cos(lift),
            Math.sin(lift),
            Math.cos(a) * Math.cos(lift),
          ],
          0.004,
          0.46,
        );
      };
      const rows = list(nv, (v) => list(nu, (u) => place(u, v)));
      // Plain panels at the sides, lace in the middle and along the edges.
      const solid = (u: number, v: number) => {
        const half = Math.abs(u - 0.5) * 2;
        return (
          step(0.3, 0.36, half) *
          (1 - step(0.62, 0.68, half)) *
          (1 - step(0.72, 0.76, v)) *
          step(0.14, 0.2, v)
        );
      };
      c.sheet(
        rows,
        (i, j) => {
          const u = i / nu,
            v = j / nv;
          const border = i < 3 || i > nu - 3 || j > nv - 2 || i === nu / 2;
          return [
            border || solid(u, v) > 0.5
              ? (i + j) % 5
                ? color
                : dim
              : grain(i, j, 1) > 0.5
                ? net
                : code(blend(tint(net), tint(color), 0.16)),
            1,
          ];
        },
        (p) => [p[0], 0.25, p[2]],
      );
      for (const i of [0, nu])
        seam(
          c,
          rows.map((r) => r[i]),
          thread,
          0.0085,
          60,
        );
      for (const i of [3, nu / 2 - 1, nu / 2 + 1, nu - 3])
        seam(
          c,
          rows.slice(1).map((r) => r[i]),
          thread,
          0.0042,
          50,
        );
      seam(c, rows[nv], thread, 0.0075, 90);
      seam(c, rows[nv - 2], thread, 0.0042, 90);
      // Embroidered blossoms and leaves.
      for (let k = 0; k < 15; k++)
        for (const [m, h] of [0.075, 0.2, 0.79, 0.93].entries())
          for (const s of [-1, 1]) {
            const v = 0.1 + (k + (m % 2) * 0.5) * 0.061;
            if (v > 0.95 || (v < 0.3 && h > 0.15 && h < 0.7)) continue;
            const u = 0.5 + (s * h) / 2;
            const p = place(u, v),
              g = gap(v),
              a = mix(g, Math.PI * 2 - g, u);
            stamp(
              c,
              f,
              (k + m) % 3 ? motifs.leaves : motifs.blossom,
              p,
              facing(a),
              0.062,
              grain(k, m, s) * 6.3,
              s,
              0.0062,
            );
          }
      for (let i = 0; i < 26; i++) {
        const u = (i + 0.5) / 26,
          v = 0.86;
        const g = gap(v),
          a = mix(g, Math.PI * 2 - g, u);
        stamp(
          c,
          f,
          i % 2 ? motifs.leaves : motifs.blossom,
          place(u, v),
          facing(a),
          0.066,
          i % 2 ? 0 : i,
          1,
          0.0062,
        );
      }
      // Fringe.
      const strands = 96;
      for (let i = 0; i <= strands; i++) {
        const [x, y, z] = place(i / strands, 1),
          g = grain(i, 1, 2),
          long = 0.075 + 0.022 * g;
        c.sweep(
          (t) => [
            x * (1 + 0.05 * t) + (g - 0.5) * 0.02 * t,
            y - long * t,
            z * (1 + 0.05 * t),
          ],
          (t) => [0.0042 - 0.002 * t, 0.0042 - 0.002 * t],
          () => [i % 3 ? color : dim, 1],
          { ref: [0, 0.02, 1], rings: 3, sides: 4 },
        );
      }
    });
    f.ghost(() => sleeves(f, color, [0.1, 0.12, 0.1]));
    for (const [n, s] of sides)
      f.dress(
        (c) => {
          // Wide, open sleeves down to the elbow.
          const path = f.curve(
            [
              [s * 0.1, 0.945, -0.004],
              [s * 0.225, 0.938, -0.004],
              [s * 0.3, 0.83, -0.004],
              [s * 0.34, 0.7, -0.004],
            ],
            24,
          );
          const middle = (t: number): P3 => {
            const u = Math.min(23.999, Math.max(0, t) * 24),
              i = Math.floor(u);
            return t > 1
              ? blend(path[23], path[24], 1 + (t - 1) * 24)
              : blend(path[i], path[i + 1], u - i);
          };
          const wide = (t: number) => mix(0.088, 0.135, step(0.1, 1, t));
          c.sweep(
            middle,
            (t) => [wide(t), wide(t)],
            (t, a) => [
              t > 0.92
                ? color
                : grain(t, a, 1) > 0.5
                  ? net
                  : code(blend(tint(net), tint(color), 0.16)),
              1,
            ],
            { ref: [0.02, 0, 1], rings: 18, sides: 26 },
          );
          const spot = (t: number, a: number, out = 1): P3 => {
            const m = middle(t),
              r = wide(t) * out;
            // Across the sloping arm.
            const q = middle(t - 0.04),
              l = Math.hypot(m[0] - q[0], m[1] - q[1]),
              nx = (q[1] - m[1]) / l,
              ny = ((m[0] - q[0]) * s) / l;
            return [
              m[0] + Math.sin(a) * r * nx * s,
              m[1] + Math.sin(a) * r * ny,
              m[2] + Math.cos(a) * r,
            ];
          };
          for (const t of [1, 0.9])
            seam(
              c,
              list(26, (u) => spot(t, u * Math.PI * 2)),
              thread,
              t === 1 ? 0.0075 : 0.004,
              34,
            );
          // Crocheted flowers on the sleeves.
          for (let i = 0; i < 12; i++) {
            const t = [0.42, 0.6, 0.78][i % 3],
              a = (i / 12) * Math.PI * 2 + 0.2;
            const [x, y, z] = spot(t, a, 1.03);
            const d: P3 = [
              Math.sin(a) * 0.866 * s,
              Math.sin(a) * 0.5,
              Math.cos(a),
            ];
            for (let k = 0; k < 5; k++) {
              const w = (k / 5) * Math.PI * 2;
              c.ball(
                i % 2 ? thread : color,
                x + Math.sin(w) * 0.017 * d[2],
                y + Math.cos(w) * 0.017,
                z - Math.sin(w) * 0.017 * d[0],
                0.021,
                0.021,
                0.021,
              );
            }
            c.ball(
              "d9c4a0",
              x + d[0] * 0.008,
              y,
              z + d[2] * 0.008,
              0.013,
              0.013,
              0.013,
            );
          }
        },
        ["shoulder" + n, "elbow" + n, "chest"],
      );
  },
};
export function outer(look: Look) {
  const f = start(0.0165);
  layers[look.over]?.(f, look, look.overColor);
  return f.bake();
}

// Trousers. Without any, a dress or a long coat covers the legs.
export function lower(look: Look) {
  const { trousers, trousersColor: color, shoes } = look;
  const f = start(0.0185);
  if (trousers === "ohne") return f.bake();
  // A closed coat leaves less room.
  const slim = covered(look) ? 0.86 : 1;
  const dark = shadeOf(color, -0.32),
    light = shadeOf(color, 0.25);
  f.use("pelvis", color, 0.055);
  f.blob([0, 0.6, 0], [0.208, 0.108, 0.162]);
  if (trousers === "gerade") {
    for (const [n, s] of sides) {
      f.use("hip" + n, color, 0.05);
      const high = shoes === "stiefel" ? 0.25 : 0.13;
      f.tube(
        [
          mirror(at.hip, s),
          [s * 0.135, 0.33, shoes === "stiefel" ? -0.004 : 0.012],
          [s * 0.135, high, 0],
        ],
        shoes === "stiefel" ? [0.11, 0.082, 0.066] : [0.11, 0.102, 0.09],
        { joints: ["hip" + n, "knee" + n] },
      );
    }
    f.paint(([x, y, z], _n, base) => {
      const side = Math.abs(Math.abs(x) - 0.137);
      return z > 0.03 && y < 0.55
        ? blend(base, light, 0.3 * (1 - step(0.02, 0.09, side)))
        : base;
    });
    f.dress((c) => {
      const stitch = code(shadeOf(color, 0.3)),
        crease = code(dark);
      for (const [n, s] of sides) {
        // Pockets, side seams and folds at the knees.
        seam(
          c,
          [0.545, 0.53, 0.512, 0.492].map((y, i) =>
            f.cast([0, y, 0], facing(s * (0.62 + i * 0.16)), 0.001, 0.4),
          ),
          stitch,
          0.0036,
        );
        seam(
          c,
          list(9, (t) => {
            const y = mix(0.54, shoes === "stiefel" ? 0.4 : 0.15, t);
            return f.cast([s * 0.134, y, 0], [s, 0, 0], 0.0005, 0.2);
          }),
          crease,
          0.0042,
        );
        for (const [y, w] of shoes === "stiefel"
          ? []
          : [
              [0.352, 0.05],
              [0.325, 0.036],
            ])
          line(
            c,
            [-1, 0, 1].map((u) =>
              f.cast(
                [s * 0.135 + u * w, y + Math.abs(u) * 0.012, 0],
                [0, 0, 1],
                0,
                0.2,
              ),
            ),
            0.0055,
            crease,
          );
        // Patch pockets behind.
        const p = (u: number, v: number) =>
          f.cast(
            [s * (0.105 + u * 0.05), 0.5 + v * 0.045, 0],
            [0, 0, -1],
            0.001,
            0.4,
          );
        seam(
          c,
          [
            p(-1, 0.7),
            p(-1, -0.6),
            p(0, -1),
            p(1, -0.6),
            p(1, 0.7),
            p(-1, 0.7),
          ],
          stitch,
          0.0036,
          20,
        );
        if (shoes !== "stiefel")
          seam(
            c,
            list(20, (t) =>
              f.cast(
                [s * 0.135, 0.105, 0],
                facing(t * Math.PI * 2),
                0.0005,
                0.125,
              ),
            ),
            stitch,
            0.0036,
            22,
          );
        void n;
      }
      seam(
        c,
        list(4, (t) => front(f, 0.004, mix(0.55, 0.49, t), 0.001)),
        stitch,
      );
    });
    return f.bake();
  }
  // Wide legs down to the floor. The pyjama trousers are a little shorter.
  const flowing = trousers === "weit";
  for (const [n, s] of sides) {
    f.use("hip" + n, color, 0.035);
    f.bell(
      {
        hem: flowing ? 0.034 : 0.062,
        top: 0.62,
        shape: (t) =>
          flowing
            ? {
                x: s * mix(0.11, 0.155 * (slim < 1 ? 0.9 : 1), t),
                z: -0.012 * t,
                w: mix(0.108, 0.15 * slim, step(0.1, 1, t)),
                d: mix(0.142, 0.172 * slim, step(0.2, 1, t)),
              }
            : {
                x: s * mix(0.112, 0.146, step(0, 0.6, t)),
                w: mix(0.114, 0.128, t),
                d: mix(0.156, 0.142, t),
              },
        folds: (a, t) =>
          (flowing ? 0.075 : 0.026) *
          step(0.1, 1, t) *
          Math.cos(a * 7 * s + 0.5),
      },
      [
        ["hip" + n, (_x, y) => 0.5 * Math.max(0, 0.33 - y)],
        ["knee" + n, (_x, y) => 0.5 * Math.max(0, y - 0.33)],
      ],
    );
  }
  const soft = fleece(color);
  f.paint((p, n, base) => {
    const [x, y] = p;
    if (n[1] < -0.75 && y < 0.1) return shadeOf(color, -0.5);
    let c = flowing
      ? blend(base, light, 0.16 * Math.max(0, n[2]))
      : soft(p, n, base);
    // Shade between the legs.
    if (y < 0.52)
      c = blend(c, dark, 0.6 * (1 - step(0.004, 0.03, Math.abs(x))));
    return c;
  });
  f.dress((c) => {
    const edge = code(dark);
    for (const [, s] of sides) {
      if (flowing)
        // Pressed pleats from the waist.
        for (const u of [-0.05, 0.05])
          seam(
            c,
            list(9, (t) =>
              f.cast(
                [s * (0.115 + 0.03 * t) + u, mix(0.6, 0.3, t), 0],
                [0, 0, 1],
                -0.001,
                0.3,
              ),
            ),
            edge,
            0.0042,
          );
      else
        dogs(
          c,
          f,
          (t) => [s * 0.14, t, 0],
          [0.5, 0.385, 0.27, 0.15],
          5,
          0.112,
          s + 9,
          0.2,
          ([x], n) => n[0] * s > -0.75 && x * s > 0.05,
        );
    }
  });
  return f.bake();
}

// Ankle boots with a split toe, a round heel and small hooks at the back.
function tabis(color: string, bare: boolean) {
  // Fine enough for the gap between the toes.
  const f = start(0.0115);
  for (const [n, s] of sides) {
    const x = s * 0.137;
    // The shaft follows the shin.
    f.use("knee" + n, color, 0.03);
    f.tube(
      [
        [x, bare ? 0.205 : 0.12, 0.004],
        [x, bare ? 0.125 : 0.1, 0],
        [x, 0.085, 0],
      ],
      bare ? [0.087, 0.08, 0.074] : [0.07, 0.072, 0.074],
    );
    f.use("foot" + n, color, 0.03);
    f.blob([x, 0.066, 0.045], [0.077, 0.052, 0.1], { above: 0.016 });
    // The big toe on the inside, the others together.
    f.use("foot" + n, color, 0.008);
    for (const [u, r, tip] of [
      [-0.0435, 0.0345, 0.168],
      [0.035, 0.042, 0.158],
    ])
      f.tube(
        [
          [x + s * u * 0.9, 0.05, 0.075],
          [x + s * u, 0.045, 0.12],
          [x + s * u, 0.041, tip],
        ],
        [r * 1.02, r, r * 0.88],
      );
    f.use("foot" + n, color, 0.006);
    f.brick([x, 0.024, -0.036], [0.044, 0.024, 0.042], 0.022);
  }
  const shine = satin(color, 0.4),
    under = tint(code(shadeOf(color, -0.35)));
  // Heel and sole are a shade darker.
  f.paint((p, n, base) =>
    blend(
      shine(p, n, base),
      under,
      1 -
        step(
          ...((p[2] < 0.01 ? [0.036, 0.052] : [0.01, 0.024]) as [
            number,
            number,
          ]),
          p[1],
        ),
    ),
  );
  // Trousers cover the rest.
  if (!bare) return f.bake();
  for (const [n, s] of sides)
    f.dress((c) => {
      const x = s * 0.137;
      c.sweep(
        (t) => [
          x + Math.sin(t * Math.PI * 2) * 0.083,
          0.252,
          0.004 + Math.cos(t * Math.PI * 2) * 0.083,
        ],
        () => [0.012, 0.007],
        () => [code(shadeOf(color, 0.12)), 1],
        { ref: [0, 1, 0], rings: 26, sides: 8 },
      );
      // Hooks up the back.
      for (const y of [0.115, 0.145, 0.175]) {
        const [a, b, d] = f.cast([x, y, -0.01], [s * 0.45, 0, -1], 0.002, 0.16);
        c.ball("c9b27a", a, b, d, 0.01, 0.0075, 0.006);
      }
    }, "knee" + n);
  return f.bake();
}
export function footwear({ shoes, shoesColor: color, trousers }: Look) {
  if (shoes === "tabis") return tabis(color, trousers === "ohne");
  const f = start(0.0155);
  if (shoes === "stiefel") {
    for (const [n, s] of sides) {
      const x = s * 0.137;
      // Straight shaft up to the knee, pointed toe, small heel.
      f.use("knee" + n, color, 0.025);
      f.tube(
        [
          [x, 0.345, -0.004],
          [x, 0.2, -0.002],
          [x, 0.115, -0.002],
        ],
        [0.104, 0.098, 0.083],
        { joints: ["knee" + n, "knee" + n] },
      );
      f.use("foot" + n, color, 0.035);
      f.blob([x, 0.075, 0.03], [0.078, 0.062, 0.1], { above: 0.022 });
      f.blob([x + s * 0.003, 0.055, 0.105], [0.06, 0.042, 0.12], {
        above: 0.012,
      });
      f.blob([x + s * 0.006, 0.041, 0.185], [0.034, 0.028, 0.085], {
        above: 0.012,
      });
      f.use("foot" + n, "1c191c", 0.012);
      f.brick([x, 0.026, -0.05], [0.046, 0.026, 0.034], 0.012);
    }
    const shine = satin(color, 0.5),
      under = tint("1c191c");
    f.paint((p, n, base) =>
      p[1] < 0.026
        ? under
        : p[2] > 0.06 && p[1] < 0.1
          ? base
          : shine(p, n, base),
    );
    for (const [n, s] of sides)
      f.dress(
        (c) => {
          const x = s * 0.137,
            gleam = code(shadeOf(color, 0.42)),
            crease = code(shadeOf(color, -0.4));
          // Upper edge of the shaft.
          c.sweep(
            (t) => [
              x + Math.sin(t * Math.PI * 2) * 0.1,
              0.375,
              -0.004 + Math.cos(t * Math.PI * 2) * 0.1,
            ],
            () => [0.0085, 0.02],
            () => [code(shadeOf(color, 0.1)), 1],
            { ref: [0.02, 0, 1], rings: 26, sides: 8 },
          );
          // Leather folds around the ankle.
          for (const [y, from, to, tone] of [
            [0.185, -1.1, 0.8, gleam],
            [0.165, -0.7, 1.3, crease],
            [0.142, -1.2, 0.6, gleam],
            [0.122, -0.5, 1.2, crease],
          ] as const)
            line(
              c,
              list(6, (t) =>
                f.cast(
                  [x, y + 0.012 * Math.sin(t * 3), 0],
                  facing(mix(from, to, t)),
                  0,
                  0.2,
                ),
              ),
              0.006,
              tone,
            );
          // Long highlight on the shaft and a polished tip.
          line(
            c,
            list(6, (t) =>
              f.cast([x, mix(0.23, 0.33, t), 0], facing(0.5), 0, 0.2),
            ),
            0.0068,
            gleam,
          );
          line(
            c,
            [0.12, 0.155, 0.19].map((z) =>
              f.cast([x + 0.012, 0.03, z], [0.1, 1, 0], 0, 0.2),
            ),
            0.006,
            gleam,
          );
        },
        ["knee" + n, "foot" + n],
      );
    return f.bake();
  }
  if (shoes === "flipflops") {
    for (const [n, s] of sides) {
      const x = s * 0.138;
      f.use("foot" + n, code(shadeOf(color, 0.12)), 0.02);
      f.brick([x, 0.013, 0.005], [0.072, 0.013, 0.085], 0.012);
      f.brick([x, 0.013, 0.1], [0.082, 0.013, 0.1], 0.012);
      f.ghost(() => f.blob([x, 0.063, 0.04], [0.064, 0.046, 0.115]));
      f.dress((c) => {
        // Two soft straps meet between the toes and lie on the foot.
        const over = (k: number, t: number) =>
          f.cast(
            [x - s * 0.02 * (1 - t), 0.055, mix(0.138, 0.012, t)],
            [k * Math.sin(1.95 * t ** 1.1), Math.cos(1.95 * t ** 1.1), 0],
            0.003,
            0.13,
          );
        for (const k of [-1, 1]) {
          const points = list(12, (t) => over(k, t));
          c.sweep(
            (t) => {
              const u = Math.min(11.999, Math.max(0, t) * 12),
                i = Math.floor(u);
              return blend(points[i], points[i + 1], u - i);
            },
            (t) => [0.006, mix(0.007, 0.0135, t)],
            () => [color, 1],
            { ref: [0, 1, 0.3], rings: 18, sides: 8 },
          );
        }
        const [a, b, d] = over(1, 0);
        c.ball(color, a, b - 0.016, d + 0.004, 0.014, 0.04, 0.014);
      }, "foot" + n);
    }
    return f.bake();
  }
  // Low sneakers with a flat sole, a toe cap and laces.
  const pale = color === "f7f1e6";
  const sole = pale ? "e2d6c0" : "f7efe0",
    accent = pale ? "3a3a42" : "f7efe0";
  for (const [n, s] of sides) {
    const x = s * 0.139;
    f.use("foot" + n, color, 0.035);
    f.tube(
      [
        [x, 0.112, -0.02],
        [x, 0.085, -0.005],
      ],
      [0.07, 0.078],
      { k: 0.03 },
    );
    f.blob([x, 0.07, 0.02], [0.08, 0.068, 0.105], { above: 0.02 });
    f.blob([x, 0.058, 0.115], [0.078, 0.05, 0.09], { above: 0.02 });
    f.use("foot" + n, sole, 0.006);
    for (const [z, w] of [
      [-0.03, 0.074],
      [0.05, 0.08],
      [0.12, 0.084],
    ])
      f.blob([x, 0.02, z], [w, 0.024, 0.085], { k: 0.02 });
  }
  f.paint(([, y], _n, base) => (y < 0.034 ? tint(sole) : base));
  for (const [n, s] of sides)
    f.dress((c) => {
      const x = s * 0.139;
      const on = (u: number, z: number, lift = 0.001) =>
        f.cast([x + u, 0.03, z], [0, 1, 0.12], lift, 0.3);
      const rim = (y: number, from: number, to: number) =>
        list(24, (t) =>
          f.cast(
            [x, y, 0.045],
            facing(mix(from, to, t) * Math.PI * 2),
            0.003,
            // Not as far as the other shoe.
            mix(
              0.125,
              0.22,
              Math.abs(Math.cos(mix(from, to, t) * Math.PI * 2)),
            ),
          ),
        );
      seam(c, rim(0.042, 0, 1), accent, 0.0045, 40);
      // Toe cap.
      seam(
        c,
        list(8, (t) => {
          const u = t * 2 - 1;
          return on(u * 0.066, 0.158 - 0.03 * u * u);
        }),
        code(shadeOf(color, -0.16)),
        0.004,
      );
      for (const z of [0.082, 0.104, 0.126])
        line(
          c,
          [on(-0.03, z), on(0, z + 0.004, 0.005), on(0.03, z)],
          0.007,
          accent,
        );
      // Two slanted stripes on the outside.
      for (const z of [0.0, 0.028])
        seam(
          c,
          [0.05, 0.07, 0.09].map((y) =>
            f.cast([x, y, z - (y - 0.05) * 0.7], [s, 0, 0], 0.001, 0.2),
          ),
          accent,
          0.0055,
        );
    }, "foot" + n);
  return f.bake();
}

const wears = ({ extra }: Look, id: string) => extra.split("+").includes(id);
// How far the clothes stand out, for things that are worn on top.
const bulk = ({ over }: Look) =>
  over === "bademantel" ? 0.046 : over === "ohne" ? 0.012 : 0.038;
function guide(f: Flesh, look: Look) {
  const e = bulk(look);
  f.ghost(() => {
    torso(f, "ffffff", e);
    if (look.over !== "ohne" || ["longtop", "kleid"].includes(look.top))
      f.bell(
        {
          hem: 0.3,
          top: 0.84,
          shape: (t) => ({
            w: mix(0.212 + e, 0.282 + e, t),
            d: mix(0.178 + e, 0.235 + e, t),
          }),
        },
        legs(),
      );
    else {
      f.use("pelvis");
      f.blob([0, 0.5, 0], [0.225, 0.14, 0.17]);
    }
  });
  return e;
}

// Thick, fuzzy scarf with one long end.
export function scarf(look: Look) {
  const f = start(0.0165);
  if (!wears(look, "schal")) return f.bake();
  const color = "3c3e44";
  guide(f, look);
  // Two loose loops on the shoulders.
  f.use("chest", color, 0.02);
  f.tube(ring(0.176, 0.158, 0.985, 0.016, -0.05), Array(29).fill(0.06));
  f.tube(ring(0.142, 0.13, 1.035, 0.01, -0.03), Array(29).fill(0.05));
  const end = list(9, (t) =>
    front(f, 0.1 + 0.035 * t, mix(0.95, 0.46, t), 0.016),
  );
  for (const d of [-0.036, 0, 0.036])
    f.tube(
      end.map(([x, y, z]) => [x + d, y, z - Math.abs(d) * 0.25]),
      list(9, (t) => mix(0.036, 0.029, t)),
      {
        k: 0.022,
        joints: end.slice(1).map(([, y]) => (y > 0.7 ? "chest" : "pelvis")),
      },
    );
  const pale = tint("6a6e75"),
    dark = tint("212226");
  f.paint(([x, y, z], _n, base) => {
    const g = grain(x, y, z);
    return blend(base, g > 0.45 ? pale : dark, Math.abs(g - 0.45) * 0.75);
  });
  f.dress(
    (c) => {
      const [x, y, z] = end[9];
      for (let i = 0; i < 11; i++) {
        const u = i / 5 - 1,
          g = grain(i, 3, 1);
        c.sweep(
          (t) => [
            x + u * 0.056 + (g - 0.5) * 0.02 * t,
            y - 0.015 - (0.055 + 0.02 * g) * t,
            z + 0.006 * Math.sin(i * 2),
          ],
          (t) => [0.0055 - 0.003 * t, 0.0055 - 0.003 * t],
          () => [i % 2 ? "4a4d53" : color, 1],
          { ref: [0, 0.02, 1], rings: 3, sides: 5 },
        );
      }
    },
    ["pelvis"],
  );
  return f.bake();
}

// Soft black leather bag behind the right hip, the strap runs across the body.
export function bag(look: Look) {
  const f = start(0.0165);
  if (!wears(look, "tasche")) return f.bake();
  const color = "29262a",
    x = 0.12;
  guide(f, look);
  const z = back(f, x, 0.56)[2] - 0.05;
  f.use("pelvis", color, 0.045);
  f.blob([x, 0.525, z], [0.185, 0.115, 0.07]);
  f.blob([x - 0.005, 0.62, z + 0.008], [0.145, 0.105, 0.052]);
  // Gathered folds.
  f.use("pelvis", color, 0.02);
  for (const [u, lean] of [
    [-0.075, 0.05],
    [0.0, 0.02],
    [0.08, -0.05],
  ])
    f.tube(
      list(5, (t) => [
        x + u + lean * t,
        mix(0.69, 0.53, t),
        z - 0.045 - 0.022 * Math.sin(Math.PI * t * 0.7),
      ]),
      list(5, (t) => 0.02 - 0.008 * t),
    );
  f.paint(satin(color, 0.4));
  f.dress((c) => {
    const edge = code(shadeOf(color, 0.2)),
      silver = "b9bec7";
    seam(
      c,
      list(10, (t) => [
        x + mix(-0.125, 0.12, t),
        0.708 - 0.018 * Math.sin(Math.PI * t),
        z - 0.018,
      ]),
      edge,
      0.0075,
    );
    for (const s of [-1, 1]) {
      const px = x + s * 0.125;
      c.sweep(
        (t) => {
          const a = t * Math.PI * 2;
          return [
            px + Math.sin(a) * 0.017,
            0.7 + Math.cos(a) * 0.02,
            z + 0.012,
          ];
        },
        () => [0.0048, 0.0048],
        () => [silver, 1],
        { ref: [0, 0, 1], rings: 16, sides: 6 },
      );
    }
    c.ball(silver, x, 0.672, z - 0.066, 0.02, 0.026, 0.014);
  }, "pelvis");
  f.dress(
    (c) => {
      // From the bag up the back, over the left shoulder, down the front
      // and around the right hip.
      const path = (t: number): P3 => {
        const a = mix(-0.21, 0.62, t) * Math.PI * 2,
          u = 0.5 - 0.5 * Math.cos(a);
        const p = f.cast(
          [mix(-0.07, 0.07, u), mix(0.93, 0.72, u), 0],
          [Math.cos(a) * -0.62, Math.cos(a) * 0.62, Math.sin(a) * 1.05],
          0.009,
          0.45,
        );
        const start = 1 - step(0, 0.16, t),
          stop = step(0.86, 1, t);
        return blend(
          blend(p, [x - 0.125, 0.71, z + 0.012], start),
          [x + 0.125, 0.71, z + 0.012],
          stop,
        );
      };
      const rows = [-0.016, 0.016].map((d) =>
        list(48, (t) => {
          const p = path(t);
          return [p[0] + d * 0.7, p[1] + d * 0.7, p[2]] as P3;
        }),
      );
      c.sheet(
        rows,
        () => [color, 1],
        (p) => [p[0], 0.1, p[2]],
      );
      for (const r of rows) seam(c, r, code(shadeOf(color, 0.18)), 0.0045, 60);
    },
    ["chest", "pelvis"],
  );
  return f.bake();
}
