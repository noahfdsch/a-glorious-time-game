import { dice, type Clay, type P3 } from "./clay";
import { pondLevel, surface } from "./land";

export type Kind = "mother" | "drake" | "chick";
// x, z, size and heading. The family keeps its places in front of the pier.
export const ducks: [number, number, number, number, Kind][] = [
  [37.66, 157.9, 1.15, 0.35, "mother"],
  [42.6, 162.6, 1.1, -0.9, "drake"],
  [36.6, 159, 0.56, 0.7, "chick"],
  [40.33, 158.1, 0.58, -0.3, "chick"],
  [41.18, 159.1, 0.54, -0.8, "chick"],
  [39.7, 159.5, 0.52, 0.2, "chick"],
];
const petals = ["f4a9c0", "f9c9d6", "e985a8"];

export function dressPond(c: Clay) {
  const rand = dice(39, 161);
  const stones = ["b8a994", "a59a8a", "cdb79c", "9c948c", "c7a488"];
  const rim = (a: number, r: number): [number, number] => [
    39 + Math.cos(a) * 6.6 * r,
    161 + Math.sin(a) * 6.1 * r,
  ];
  const onPier = (x: number, z: number) => Math.abs(x - 39) < 1.55 && z < 161;
  // Rounded stones along the shore, some of them mossy.
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * Math.PI * 2 + rand() * 0.05;
    const [x, z] = rim(a, 0.97 + rand() * 0.07);
    if (onPier(x, z)) continue;
    const w = 0.42 + rand() * 0.55,
      stone = stones[Math.floor(rand() * 5)],
      moss = rand() < 0.35;
    c.ball(
      stone,
      x,
      surface(x, z) + 0.06,
      z,
      w,
      w * 0.62,
      w * (0.75 + rand() * 0.3),
      {
        yaw: rand() * 3,
        lump: 0.12,
        sides: 11,
        rings: 7,
        paint: (v) => [moss && v > 0.45 ? "88a950" : stone, 1],
      },
    );
  }
  // Reeds and cattails at the back and sides, irises in between.
  c.near(() => {
    for (let i = 0; i < 26; i++) {
      const a = -0.55 + rand() * 4.25;
      const [x, z] = rim(a, 0.9 + rand() * 0.16);
      if (onPier(x, z) || z < 157) continue;
      const y = surface(x, z);
      for (let k = 0; k < 11; k++)
        c.blade(
          ["5f9440", "7fae4a", "4d8240", "97bd58"][k % 4],
          [x + (rand() - 0.5) * 0.35, y, z + (rand() - 0.5) * 0.35],
          rand() * 6.3,
          0.2 + rand() * 0.4,
          0.8 + rand() * 0.75,
          0.04,
        );
      if (i % 3 === 0)
        for (let k = 0; k < 3; k++) {
          const u = x + (rand() - 0.5) * 0.5,
            v = z + (rand() - 0.5) * 0.5,
            h = 1.25 + rand() * 0.5;
          c.beam("7a9a48", [u, y, v], [u, y + h, v], 0.03);
          c.ball("7b4a2c", u, y + h, v, 0.12, 0.36, 0.12);
        }
      else if (i % 3 === 1)
        for (let k = 0; k < 3; k++) {
          const u = x + (rand() - 0.5) * 0.6,
            v = z + (rand() - 0.5) * 0.6,
            h = 0.6 + rand() * 0.3;
          c.beam("6d9440", [u, y, v], [u, y + h, v], 0.025);
          for (let q = 0; q < 6; q++)
            c.blade(
              q % 2 ? "8a6fd0" : "b39ae6",
              [u, y + h, v],
              q * 1.05,
              0.15,
              q % 2 ? 0.02 : 0.14,
              0.055,
            );
          c.ball("f6c445", u, y + h + 0.03, v, 0.06, 0.06, 0.06);
        }
    }
  });
  // Notched lily pads in small groups, a few with an open blossom.
  for (const [cx, cz, blossoms] of [
    [35.6, 160.2, 1],
    [36.4, 163.2, 2],
    [43.4, 160.4, 1],
    [40.2, 164.6, 2],
    [38.6, 162.4, 1],
  ])
    for (let k = 0; k < 6; k++) {
      const a = k * 1.13 + rand(),
        d = k ? 0.55 + rand() * 0.5 : 0;
      const x = cx + Math.cos(a) * d,
        z = cz + Math.sin(a) * d,
        r = 0.24 + rand() * 0.2,
        y = pondLevel + 0.035 + k * 0.004;
      const cut = rand() * 6.3,
        tone = ["4f9a54", "6bb05a", "3f8650"][k % 3];
      const disc = (s: number, h: number) =>
        Array.from({ length: 15 }, (_, i): P3 => {
          const b = cut + 0.25 + (i / 14) * 5.78;
          return [x + Math.cos(b) * r * s, y + h, z + Math.sin(b) * r * s];
        });
      c.sheet(
        [disc(0.03, 0), disc(0.8, 0.004), disc(1, 0.03)],
        (i, j) => [j === 2 ? "9ccb6c" : tone, i % 2 ? 1.06 : 0.9],
        () => [0, 1, 0],
      );
      if (k >= blossoms) continue;
      for (const [count, len, h, w, tint] of [
        [8, 0.27, 0.09, 0.07, 0],
        [7, 0.2, 0.17, 0.06, 1],
        [5, 0.11, 0.2, 0.045, 2],
      ])
        for (let q = 0; q < count; q++)
          c.blade(
            petals[tint],
            [x, y + 0.03, z],
            (q / count) * 6.283 + tint,
            len,
            h,
            w,
          );
      c.ball("f8c948", x, y + 0.13, z, 0.1, 0.1, 0.1);
    }
  // Rope rail between the posts of the pier.
  for (const x of [37.9, 40.1]) {
    const post = (z: number) => surface(39, 153) + (z > 154 ? 0.6 : 0.58);
    for (let i = 0; i < 8; i++) {
      const at = (k: number): P3 => {
        const t = k / 8;
        return [x, post(153) - 0.16 * Math.sin(Math.PI * t), 153 + 2.8 * t];
      };
      c.beam("e2c793", at(i), at(i + 1.05), 0.055);
    }
  }
}
