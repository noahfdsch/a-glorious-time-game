import type { Clay, P3 } from "./clay";
import type { Flesh } from "./flesh";
import { grain } from "./sewing";

// Flat pictures on cloth: the little pug of the pyjamas, blossoms and
// leaves of the lace. Every point is laid on the cloth, so nothing floats.
type Shape = {
  color: string;
  at: [number, number];
  size: [number, number];
  turn?: number;
  // Large shapes need a middle ring to follow the curve of the body.
  large?: true;
};
const black = "2a2527",
  fawn = "f3dfbd",
  mask = "4a3a36",
  pink = "e79a9a",
  biscuit = "d99a4e";
const oval = (
  color: string,
  x: number,
  y: number,
  w: number,
  h: number,
  turn = 0,
): Shape => ({
  color,
  at: [x, y],
  size: [w, h],
  turn,
  large: Math.max(w, h) > 0.17 ? true : undefined,
});
// Everything light gets a dark outline from a slightly larger shape below.
const outlined = (shapes: Shape[], rim = 0.026): Shape[] => [
  ...shapes.map((s) => ({
    ...s,
    color: black,
    size: [s.size[0] + rim, s.size[1] + rim] as [number, number],
  })),
  ...shapes,
];
// George from the front: folded ears, dark mask, tongue out.
const head = (x: number, y: number): Shape[] => [
  ...outlined([oval(fawn, x, y, 0.25, 0.22)]),
  oval(mask, x - 0.2, y + 0.13, 0.075, 0.105, 0.5),
  oval(mask, x + 0.2, y + 0.13, 0.075, 0.105, -0.5),
  oval(mask, x, y - 0.07, 0.135, 0.105),
  oval(black, x - 0.115, y + 0.025, 0.045, 0.052),
  oval(black, x + 0.115, y + 0.025, 0.045, 0.052),
  oval(fawn, x - 0.1, y + 0.045, 0.013, 0.015),
  oval(fawn, x + 0.13, y + 0.045, 0.013, 0.015),
  oval(black, x, y - 0.035, 0.042, 0.027),
  oval(pink, x, y - 0.15, 0.036, 0.05),
];
const sitting: Shape[] = [
  ...outlined([
    oval(fawn, 0.21, -0.22, 0.07, 0.07),
    oval(fawn, 0, -0.24, 0.19, 0.2),
    oval(fawn, -0.12, -0.44, 0.085, 0.05),
    oval(fawn, 0.12, -0.44, 0.085, 0.05),
  ]),
  oval(biscuit, 0, -0.1, 0.17, 0.03),
  ...head(0, 0.17),
];
const begging: Shape[] = [
  ...outlined([
    oval(fawn, -0.1, -0.45, 0.1, 0.05),
    oval(fawn, 0.1, -0.45, 0.1, 0.05),
    oval(fawn, 0, -0.23, 0.155, 0.21),
  ]),
  // A biscuit between his paws.
  ...outlined([oval(biscuit, 0, -0.22, 0.095, 0.085)]),
  ...outlined([
    oval(fawn, -0.12, -0.23, 0.06, 0.045, 0.4),
    oval(fawn, 0.12, -0.23, 0.06, 0.045, -0.4),
  ]),
  ...head(0, 0.17),
];
const blossom: Shape[] = [
  ...[0, 1, 2, 3, 4].map((i) => {
    const a = (i / 5) * Math.PI * 2;
    return oval(
      "fdf4e2",
      Math.sin(a) * 0.27,
      Math.cos(a) * 0.27,
      0.16,
      0.22,
      -a,
    );
  }),
  oval("d9c4a0", 0, 0, 0.1, 0.1),
];
const leaves: Shape[] = [
  oval("f6ead3", -0.2, 0.05, 0.12, 0.3, 0.6),
  oval("fdf4e2", 0.2, 0.05, 0.12, 0.3, -0.6),
  oval("f6ead3", 0, -0.28, 0.05, 0.24),
];
export const motifs = { sitting, begging, blossom, leaves };

export function stamp(
  c: Clay,
  f: Flesh,
  shapes: Shape[],
  // A place on the cloth and the direction it faces.
  [x, y, z]: P3,
  n: P3,
  size: number,
  turn = 0,
  flip = 1,
  lift = 0.0016,
) {
  const l = Math.hypot(n[0], n[2]) || 1;
  const u: P3 = [n[2] / l, 0, -n[0] / l],
    v: P3 = [
      n[1] * u[2] - n[2] * u[1],
      n[2] * u[0] - n[0] * u[2],
      n[0] * u[1] - n[1] * u[0],
    ];
  const up = v[1] < 0 ? -1 : 1;
  const cos = Math.cos(turn),
    sin = Math.sin(turn);
  shapes.forEach((s, layer) => {
    const lean = s.turn ?? 0;
    const spot = (r: number, a: number): P3 => {
      const px = Math.cos(a) * s.size[0] * r,
        py = Math.sin(a) * s.size[1] * r;
      const sx =
          (s.at[0] + px * Math.cos(lean) - py * Math.sin(lean)) * flip * size,
        sy = (s.at[1] + px * Math.sin(lean) + py * Math.cos(lean)) * size;
      const a1 = sx * cos - sy * sin,
        b1 = (sx * sin + sy * cos) * up;
      return f.cast(
        [
          x + u[0] * a1 + v[0] * b1 - n[0] * 0.05,
          y + u[1] * a1 + v[1] * b1 - n[1] * 0.05,
          z + u[2] * a1 + v[2] * b1 - n[2] * 0.05,
        ],
        n,
        lift + layer * 0.00034,
        0.085,
      );
    };
    const large = s.large && size > 0.08,
      sides = large ? 14 : 9;
    const around = (r: number) =>
      Array.from({ length: sides + 1 }, (_, i) =>
        spot(r, (i / sides) * Math.PI * 2),
      );
    if (!large) c.face(s.color, around(1).slice(0, sides), n);
    else {
      // One even light on the whole picture.
      const middle = spot(0, 0),
        inner = around(0.55),
        rim = around(1);
      for (let i = 0; i < sides; i++) {
        c.face(s.color, [middle, inner[i], inner[i + 1]], n);
        c.face(s.color, [inner[i], rim[i], rim[i + 1], inner[i + 1]], n);
      }
    }
  });
}
// Dogs scattered over a round piece of cloth.
export function dogs(
  c: Clay,
  f: Flesh,
  // Axis of the cloth and heights along it.
  axis: (t: number) => P3,
  rows: number[],
  around: number,
  size: number,
  salt: number,
  reach = 0.4,
  free: (p: P3, n: P3) => boolean = () => true,
) {
  rows.forEach((t, row) => {
    for (let i = 0; i < around; i++) {
      const g = grain(row + salt, i, salt),
        h = grain(i, salt, row + 0.5);
      const a =
        ((i + (row % 2) * 0.5 + (g - 0.5) * 0.14) / around) * Math.PI * 2;
      const n: P3 = [Math.sin(a), 0, Math.cos(a)];
      const p = f.cast(axis(t + (h - 0.5) * 0.02), n, 0, reach);
      if (!free(p, n)) continue;
      stamp(
        c,
        f,
        (i + row + salt) % 2 ? sitting : begging,
        p,
        n,
        size,
        (g - 0.5) * 2.4 + (h > 0.75 ? 1.5 : 0),
        h > 0.45 ? 1 : -1,
      );
    }
  });
}
