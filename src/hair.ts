import type { Clay, P3 } from "./clay";
import { blend, mix, step, tint, type Flesh } from "./flesh";

// Nearly black hair in sculpted strands. A soft mass gives the volume, the
// strands on top give the flow, the waves and the curls.
export const hairTone = "2a2024";
type Kind = "glatt" | "wellig" | "lockig";
type Style = {
  kind: Kind;
  long?: boolean;
  fringe?: boolean;
  bun?: boolean;
  clips?: boolean;
};
const styles: Record<string, Style> = {
  spangen: { kind: "glatt", clips: true },
  bob: { kind: "glatt" },
  wellen: { kind: "wellig", long: true },
  wellenpony: { kind: "wellig", long: true, fringe: true },
  locken: { kind: "lockig", long: true },
  lockenpony: { kind: "lockig", long: true, fringe: true },
  lockendutt: { kind: "lockig", bun: true },
  lockenduttpony: { kind: "lockig", bun: true, fringe: true },
};
const hex = (c: P3) =>
  c
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
// The same hair every time.
const chance = (n: number) => {
  const v = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};
const base = tint("37292d"),
  deep = tint("120c10"),
  shine = tint("9a868c"),
  tips = tint("543833");

export function hairdo(f: Flesh, name: string) {
  const { kind, long, fringe, bun, clips } = styles[name] ?? styles.spangen;
  const curly = kind === "lockig",
    straight = kind === "glatt";
  // Curls are parted a little to the side.
  const part = curly && !fringe ? -0.075 : 0;
  const full = curly ? 0.022 : straight ? 0 : 0.01;

  f.use("head", hairTone, 0.05);
  f.blob([0, 1.4, -0.105], [0.352 + full, 0.312 + full, 0.3 + full]);
  f.blob([0, 1.53, -0.1], [0.33 + full, 0.172 + full, 0.262]);
  const lock = (points: P3[], radii: number[], k: number, names?: string[]) => {
    const steps = 10,
      path = f.curve(points, steps);
    f.tube(
      path,
      path.map((_, i) => {
        const u = (i / steps) * (radii.length - 1),
          j = Math.min(radii.length - 2, Math.floor(u));
        return mix(radii[j], radii[j + 1], u - j);
      }),
      {
        k,
        joints: names && path.slice(1).map((p) => names[p[1] > 1.08 ? 0 : 1]),
      },
    );
  };
  // Swept back from the forehead to behind the ears.
  for (const s of [-1, 1])
    for (const [z, high, out, low] of [
      [0.195, 1.58, 0.298, 1.44],
      [0.12, 1.605, 0.322, 1.42],
      [0.03, 1.615, 0.332, 1.42],
    ])
      lock(
        [
          [part + s * 0.012, 1.672 - z * 0.12, z - 0.01],
          [part * 0.7 + s * 0.085, 1.664 - z * 0.12 + full, z + 0.005],
          [part * 0.3 + s * 0.205, high + full, z - 0.035],
          [s * (out + full), 1.5, z - 0.1],
          [s * (0.338 + full), low, z - 0.165],
          [s * (0.338 + full), 1.33, z * 0.4 - 0.185],
        ],
        [0.022, 0.034, 0.04, 0.042, 0.042, 0.038],
        0.016,
      );

  // The way of one strand below the ear. "turn" is 0 at the ear and 1 at the
  // back, "k" runs down to the tips.
  const end = long ? (curly ? 0.74 : 0.7) : 1.035;
  const fall = (s: number, turn: number, k: number, out: number): P3 => {
    const a = mix(1.5, Math.PI, turn),
      y = mix(1.34, end, k);
    const down = step(0, long ? 0.7 : 1, k);
    // In front of the shoulders or down the back.
    const front = long ? 1 - step(0.2, 0.36, turn) : 0;
    const wide =
        mix(0.35, long ? mix(0.285, 0.205, front) : 0.315, down) + full + out,
      far = mix(0.3, long ? 0.2 : 0.245, down) + full + out,
      middle = mix(-0.105, long ? -0.085 : -0.08, down);
    return [
      s * Math.sin(a) * wide,
      y,
      middle + Math.cos(a) * far + front * (0.285 + out) * step(0.05, 0.62, k),
    ];
  };
  if (!bun) {
    // Volume below the strands.
    f.blob([0, 1.24, -0.135], [0.315 + full, 0.17, 0.19 + full]);
    const n = long ? 5 : 6;
    for (const s of [-1, 1])
      for (let i = 0; i <= n; i++) {
        const turn = long ? [0.02, 0.13, 0.5, 0.74, 0.98][i] : i / n;
        if (turn === undefined) continue;
        lock(
          [0, 0.25, 0.5, 0.75, 0.94].map((k) => fall(s, turn, k, -0.042)),
          long
            ? i < 2
              ? [0.05, 0.05, 0.04, 0.03, 0.01]
              : [0.055, 0.064, 0.056, 0.046, 0.016]
            : [0.05, 0.058, 0.056, 0.05, 0.022],
          0.035,
          long ? ["head", "chest"] : undefined,
        );
      }
    f.use("head", hairTone, 0.05);
  } else f.blob([0, 1.27, -0.13], [0.25, 0.13, 0.165]);

  // The parting shines through between the strands.
  f.paint(([x, y, z], _n, own) => {
    const skin =
      0.75 *
      (fringe ? 0.4 : 1) *
      (1 - step(0.004, 0.014, Math.abs(x - part))) *
      (y > 1.55 && z > -0.12 ? 1 : 0);
    return blend(blend(own, deep, 0.45), tint("8a5a44"), skin);
  });

  const strand = (
    c: Clay,
    points: P3[],
    r: number,
    seed: number,
    {
      ref = [0, 0.2, 1] as P3,
      wave = 0,
      turns = 2,
      from = 0.3,
      gloss = 0.22,
      rings = 16,
      thin = 0.12,
      sway = undefined as P3 | undefined,
      loop = false,
      sheen = 1,
    } = {},
  ) => {
    const path = f.curve(points, 24),
      phase = curly ? chance(seed) * 6.28 : 0.6 + chance(seed) * 1.5,
      lift = chance(seed + 0.5),
      tone = blend(
        base,
        lift > 0.5 ? shine : deep,
        0.32 * Math.abs(lift - 0.5) * 2,
      );
    const side = Math.hypot(ref[0], ref[2]) || 1,
      across: P3 = sway ?? [ref[2] / side, 0, -ref[0] / side];
    c.sweep(
      (t) => {
        const u = Math.min(0.9999, Math.max(0, t)) * 24,
          i = Math.floor(u),
          p = blend(path[i], path[i + 1], u - i);
        const k = wave * step(from, from + 0.3, t),
          a = phase + t * turns * Math.PI * 2,
          q = curly ? 0.75 : 0.25;
        return [
          p[0] +
            across[0] * Math.sin(a) * k +
            (ref[0] / side) * Math.cos(a) * k * q,
          p[1],
          p[2] +
            across[2] * Math.sin(a) * k +
            (ref[2] / side) * Math.cos(a) * k * q,
        ];
      },
      (t) => {
        const w = r * step(-0.07, 0.14, t) * mix(1, thin, step(0.62, 1, t));
        return loop ? [w * 1.1, w * 0.85] : [w * 0.72, w * 1.2];
      },
      (t, q) => {
        // A band of light, darker roots and slightly warmer tips.
        const light =
          0.62 * Math.exp(-(((t - gloss - 0.05 * lift) / 0.075) ** 2)) +
          (long && !straight
            ? 0.3 *
              Math.max(0, Math.sin(phase + t * turns * 6.28)) ** 3 *
              step(0.4, 0.6, t)
            : 0.16 * Math.exp(-(((t - 0.72) / 0.1) ** 2)));
        // In a loop the outside faces the light.
        const top = Math.max(0, loop ? -Math.sin(q) : Math.cos(q)) ** 0.8;
        return [
          hex(
            blend(
              blend(
                blend(tone, deep, 0.85 * (1 - top)),
                tips,
                0.55 * step(0.72, 1, t),
              ),
              shine,
              sheen * light * (0.35 + 0.65 * top),
            ),
          ),
          1,
        ];
      },
      { ref, rings, sides: loop ? 8 : 6 },
    );
  };
  // From the parting over the head, then falling or gathered in the bun.
  const scalp = (s: number, t: number, lift: number): P3[] => {
    const lean = mix(0.62, -1.15, t),
      a = mix(1.42, 3.02, t);
    return [0, 0.2, 0.42, 0.64, 0.84, 1].map((u) => {
      const w = u ** 1.15;
      const d: P3 = [
        mix(part * 1.6 + s * 0.045, s * Math.sin(a), w),
        mix(Math.cos(lean), -0.02, w),
        mix(Math.sin(lean), Math.cos(a), w),
      ];
      return f.cast([0, 1.36, -0.06], d, lift, 0.75);
    });
  };
  const knot: P3 = [0, 1.735, -0.285];
  const crown: P3 = [0, 0.82, -0.57];
  const onHead = (d: P3, lift: number) =>
    f.cast([0, 1.36, -0.06], d, lift, 0.75);
  f.dress(
    (c) => {
      if (bun)
        // Swept up to the knot: from the parting, from above the ears and from
        // the neck.
        for (const s of [-1, 1])
          for (let i = 0; i < 21; i++) {
            const seed = i * 2 + (s > 0 ? 1 : 0) + 7;
            const top = i < 9,
              t = top ? i / 8 : (i - 9) / 11;
            const from: P3 = top
                ? [s * mix(0.05, 0.96, t), mix(0.8, 0.16, t), mix(0.7, 0.32, t)]
                : [
                    s * Math.cos(t * 1.5),
                    mix(-0.02, -0.72, t),
                    mix(0.24, -0.75, t ** 0.7),
                  ],
              over: P3 = blend(from, crown, 0.36);
            const lift = 0.004 + 0.008 * chance(seed + 3);
            strand(
              c,
              [
                onHead(from, lift - 0.006),
                onHead(blend(from, crown, 0.18), lift),
                onHead(over, lift),
                onHead(blend(over, crown, 0.45), lift + 0.004),
                onHead(blend(over, crown, 0.85), lift + 0.012),
              ],
              0.034,
              seed,
              {
                ref: top
                  ? [s * mix(0.05, 0.8, t), 0.7, 0.6]
                  : [s * 0.6, 0.45, mix(0.3, -0.7, t)],
                gloss: 0.42,
                thin: 0.6,
                wave: 0.012,
                turns: 3,
              },
            );
          }
      const rows = bun ? 0 : straight ? 17 : curly ? 15 : 16;
      for (const s of [-1, 1])
        for (let i = 0; i < rows; i++) {
          const t = i / (rows - 1),
            seed = i * 2 + (s > 0 ? 1 : 0) + 7;
          const a = mix(1.3, 3.02, t),
            ref: P3 = [s * Math.sin(a) * 0.6, 0.62, Math.cos(a) || 0.01];
          const over = scalp(s, t, 0.002 + full * chance(seed + 3) * 0.7);
          const turn = Math.max(0, (t - 0.12) / 0.88);
          const out = 0.012 + (curly ? 0.034 : 0.016) * chance(seed + 1);
          const reach = 1 - (long ? 0.16 : 0.05) * chance(seed + 2);
          const down = [0.16, 0.36, 0.58, 0.8, 1].map((k) =>
            fall(s, turn, k * reach, out),
          );
          strand(
            c,
            [...over.slice(0, -1), ...down],
            curly ? 0.029 : 0.033,
            seed,
            {
              ref,
              wave: curly ? 0.034 : straight ? 0.002 : 0.036,
              turns: long ? (curly ? 4.4 : 2.7) : 1.4,
              from: curly ? 0.22 : 0.34,
              // Waves in front of the shoulders swing sideways.
              sway: long && turn < 0.25 ? [0.92, 0, 0.38 * s] : undefined,
              gloss: long ? 0.17 : 0.24,
              rings: long ? (curly ? 34 : 24) : 18,
              thin: straight ? 0.3 : curly ? 0.32 : 0.14,
            },
          );
        }
      if (!bun) {
        if (long)
          // The part in front of the shoulders, seen from all sides.
          for (const s of [-1, 1])
            for (let i = 0; i < 11; i++) {
              const seed = 300 + i * 2 + (s > 0 ? 1 : 0),
                a = (i / 11) * Math.PI * 2,
                reach = 1 - 0.2 * chance(seed + 2);
              const ref: P3 = [Math.sin(a), 0.05, Math.cos(a)];
              strand(
                c,
                [0.02, 0.2, 0.4, 0.6, 0.8, 1].map((k): P3 => {
                  const [x, y, z] = fall(s, 0.07, k * reach, -0.03),
                    w = 0.052 * step(0, 0.3, k) * mix(1, 0.55, k);
                  return [x + ref[0] * w * 1.25, y, z + ref[2] * w];
                }),
                curly ? 0.026 : 0.029,
                seed,
                {
                  ref,
                  wave: curly ? 0.03 : 0.03,
                  turns: curly ? 3.6 : 1.9,
                  from: 0,
                  gloss: 0.62,
                  sheen: 0.25,
                  sway: [0.92, 0, 0.38 * s],
                  rings: curly ? 28 : 20,
                  thin: curly ? 0.3 : 0.14,
                },
              );
            }
        // A second layer from the ears down closes the gaps.
        const more = curly ? 14 : 12;
        for (const s of [-1, 1])
          for (let i = 0; i < more; i++) {
            const seed = 200 + i * 2 + (s > 0 ? 1 : 0),
              turn = (i + 0.5) / more,
              a = mix(1.62, Math.PI, turn);
            const out =
              (curly ? 0.012 : 0) + (curly ? 0.045 : 0.018) * chance(seed);
            const reach = 0.98 - (long ? 0.3 : 0.06) * chance(seed + 2);
            strand(
              c,
              [0, 0.2, 0.42, 0.64, 0.84, 1].map((k) =>
                fall(
                  s,
                  turn,
                  mix(curly ? -0.3 * chance(seed + 6) : 0.02, reach, k),
                  out * step(0, 0.25, k),
                ),
              ),
              curly ? 0.026 : 0.031,
              seed,
              {
                ref: [s * Math.sin(a), 0.1, Math.cos(a)],
                wave: curly ? 0.036 : straight ? 0.002 : 0.036,
                turns: long ? (curly ? 3.6 : 2.1) : 1,
                from: 0,
                gloss: -1,
                rings: long ? (curly ? 28 : 20) : 12,
                thin: straight ? 0.3 : curly ? 0.32 : 0.14,
              },
            );
          }
      }
    },
    long ? ["head", "chest"] : "head",
  );

  f.dress((c) => {
    if (fringe) {
      // A light, uneven fringe down to the brows. Towards the temples it gets
      // longer and joins the hair at the sides.
      const n = 23;
      for (let i = 0; i < n; i++) {
        const seed = 400 + i * 3,
          upper = i % 2;
        const u = (i / (n - 1)) * 2 - 1 + 0.05 * (chance(seed) - 0.5),
          side = Math.min(1, Math.abs(u));
        const x = u * 0.285 + 0.02 * (chance(seed + 1) - 0.5),
          y =
            1.425 -
            0.12 * side ** 4 +
            (upper ? 0.045 : 0.01) * chance(seed + 9);
        const depth = (px: number, more: number) =>
          Math.sqrt(Math.max(0, 1 - (px / 0.345) ** 2)) * 0.315 + more;
        const more = upper ? 0.017 : 0.006;
        strand(
          c,
          [
            [u * 0.05, 1.7, 0.09],
            [u * 0.12, 1.69 - 0.03 * side, 0.175 - 0.05 * side],
            [u * 0.2, 1.625 - 0.03 * side, depth(u * 0.2, more) - 0.045],
            [x * 0.93, mix(1.61, y, 0.52), depth(x * 0.93, more)],
            [
              x + 0.012 * Math.sign(u) * chance(seed + 4),
              y,
              depth(x, more - 0.002),
            ],
          ],
          upper ? 0.017 : 0.023,
          seed,
          {
            ref: [u * 0.7, 0.3, 1],
            wave: curly ? 0.013 : 0.004,
            turns: curly ? 1.8 : 0.8,
            from: 0.4,
            gloss: 0.42,
            thin: 0.06,
          },
        );
      }
    }
    if (bun || fringe)
      // Loose strands in front of the ears.
      for (const s of [-1, 1])
        for (const [z, low, x, r] of bun
          ? [
              [0.17, 1.09, 0.3, 0.015],
              [0.13, 1.17, 0.335, 0.012],
              [0.2, 1.27, 0.285, 0.009],
            ]
          : [
              [0.15, 1.16, 0.33, 0.02],
              [0.1, 1.08, 0.355, 0.022],
            ])
          strand(
            c,
            [
              [s * 0.2, 1.615, z + 0.005],
              [s * 0.285, 1.52, z + 0.01],
              [s * (x + 0.02), 1.4, z],
              [s * (x + 0.024), 1.27, z - 0.005],
              [s * x, low, z + 0.02],
            ],
            r,
            500 + s * 3 + low * 10,
            {
              ref: [s, 0.2, 0.5],
              wave: curly ? 0.022 : 0.012,
              turns: curly ? 3 : 1.3,
              from: 0.3,
              gloss: 0.2,
              rings: curly ? 26 : 16,
            },
          );
    if (bun)
      // And a few at the neck.
      for (const [x, low] of [
        [-0.13, 1.05],
        [-0.05, 1.09],
        [0.07, 1.04],
        [0.15, 1.08],
      ])
        strand(
          c,
          [
            [x, 1.26, -0.27],
            [x * 1.1, 1.17, -0.265],
            [x * 1.2, low, -0.21],
          ],
          0.014,
          540 + x * 50,
          {
            ref: [x, 0, -1],
            wave: 0.016,
            turns: 2,
            from: 0,
            gloss: -1,
          },
        );
    if (clips) jewels(c, f);
  }, "head");

  if (bun) {
    f.use("tail", hairTone, 0.03);
    f.blob(knot, [0.12, 0.11, 0.115]);
    f.dress((c) => {
      // Loops wound loosely around each other, some ends stick out.
      const loops = 24;
      for (let i = 0; i < loops; i++) {
        const seed = 600 + i * 3,
          tilt = chance(seed) * Math.PI,
          turn = i * 2.4,
          size = 0.112 + 0.045 * chance(seed + 1),
          arc = 1.15 * Math.PI * (0.75 + 0.4 * chance(seed + 2));
        // Two directions at right angles to a random axis.
        const u: P3 = [Math.cos(turn), 0, Math.sin(turn)],
          v: P3 = [
            -Math.sin(turn) * Math.cos(tilt),
            Math.sin(tilt),
            Math.cos(turn) * Math.cos(tilt),
          ];
        const loose = chance(seed + 5) > 0.6 ? 0.45 : 0;
        const points = Array.from({ length: 8 }, (_, j): P3 => {
          const a = (j / 7) * arc,
            r =
              size *
              (1 + loose * step(0.72, 1, j / 7) + 0.05 * Math.sin(j * 1.9 + i));
          return [0, 1, 2].map(
            (q) => knot[q] + (u[q] * Math.cos(a) + v[q] * Math.sin(a)) * r,
          ) as P3;
        });
        strand(c, points, 0.026, seed, {
          ref: [
            Math.sin(turn) * Math.sin(tilt),
            Math.cos(tilt) + 0.01,
            -Math.cos(turn) * Math.sin(tilt),
          ],
          wave: 0.019,
          turns: 4,
          from: 0,
          gloss: 0.4,
          rings: 26,
          thin: loose ? 0.1 : 0.45,
          loop: true,
        });
      }
    }, "tail");
  }
  return f.bake();
}

// Two flat silver clips on each side, on the hair next to the forehead.
function jewels(c: Clay, f: Flesh) {
  const on = (x: number, y: number, z: number): P3 =>
    f.cast([0, 1.36, -0.06], [x, y - 1.36, z + 0.06], 0.034, 0.75);
  for (const s of [-1, 1])
    for (const [x, y, z] of [
      [0.19, 1.578, 0.165],
      [0.256, 1.518, 0.135],
    ]) {
      const from = on(s * (x - 0.056), y + 0.016, z + 0.035),
        to = on(s * (x + 0.056), y - 0.016, z - 0.035);
      c.sweep(
        (t) => blend(from, to, t),
        (t) => {
          // Rounded, closed ends.
          const k = Math.sqrt(
            Math.max(
              0.0004,
              1 - Math.abs(2 * Math.min(1, Math.max(0, t)) - 1) ** 8,
            ),
          );
          return [0.008 * k, 0.0165 * k];
        },
        (_t, a) => [Math.cos(a) > 0.3 ? "cdd3df" : "a3a9b6", 1],
        { ref: [s * 0.6, 0.5, 0.6], rings: 14, sides: 8 },
      );
    }
}
