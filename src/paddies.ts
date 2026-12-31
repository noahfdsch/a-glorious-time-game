import { dice, type Clay } from "./clay";
import { margin } from "./ground";
import { surface } from "./land";

// Draft only: a larger patchwork of rice beds between the lookout and Hội An.
// It is purely visual. Heights, walking and the region name still use paddy().
const islands = [
  [97, 129, 1.7],
  [103, 134, 1.7],
  [128, 135, 1.7],
  [138, 125, 1.7],
  [103, 112, 1.7],
  [133, 127, 3.2],
  [114, 114, 3.3],
  [155, 110, 6],
  [80, 110, 1.6],
  [78.8, 112.4, 2],
  [74.8, 112, 1.6],
  [77.3, 107, 1.8],
  [78, 120, 3.4],
];
const crops = ["young", "young", "ripe", "young", "green"] as const;
type Bed = { crop: (typeof crops)[number] | "dike"; edge: number };
// Rice right on both banks where the boat leaves the cave.
function shore(x: number, z: number): Bed | undefined {
  if (x < 141.6 || x > 157.6 || z > 161) return;
  const rim =
    z < 150
      ? Math.min(x - 141.6, 157.6 - x, 144.05 - z, margin(x, z) - 0.3)
      : Math.min(
          x - 142,
          151 - x,
          z - 155.95,
          160.8 - z,
          margin(x, z) - 0.3,
          Math.hypot(x - 145, z - 162) - 4.6,
        );
  if (rim < 0) return;
  const crop = Math.floor((x + z * 0.4) / 4.3) % 2 ? "ripe" : "green";
  return rim < 0.2 ? { crop: "dike", edge: -0.1 } : { crop, edge: rim };
}
export function field(x: number, z: number): Bed | undefined {
  if (z > 141.4) return shore(x, z);
  if (x < 60 || x > 161 || z < 93 || z > 138.4) return;
  // Rounded outline, clear of paths, trees, the hut and the houses of Hội An.
  const wave = 1.1 * Math.sin(x * 0.31) + 0.8 * Math.sin(z * 0.43);
  let rim =
    (1 -
      (Math.abs((x - 112) / 47.5) ** 3.4 + Math.abs((z - 116) / 23) ** 3.4) **
        (1 / 3.4)) *
      20 +
    wave * 0.5;
  rim = Math.min(rim, margin(x, z) - 0.7, 138.4 - z);
  for (const [a, b, r] of islands)
    rim = Math.min(rim, Math.hypot(x - a, z - b) - r);
  if (rim < 0) return;
  // The same curved contours as the terraces in the terrain.
  const row = (x - 0.64 * (z - 123) + 2.6 * Math.sin(0.21 * z)) / 5.8 + 0.17;
  const n = Math.floor(row),
    u = row - n;
  const col = (z + 0.35 * x + 1.2 * Math.sin(x * 0.2)) / 8.4 + n * 0.37,
    m = Math.floor(col),
    w = col - m;
  const edge = Math.min(
    rim - 0.55,
    Math.min(u, 1 - u) * 4.9 - 0.36,
    Math.min(w, 1 - w) * 7.6 - 0.3,
  );
  const k = Math.floor(dice(n * 3.1, m * 5.3, 4)() * crops.length);
  return { crop: edge < 0 ? "dike" : crops[k], edge };
}

export function plantRice(c: Clay) {
  const greens = ["7fb83a", "9ccb45", "68a63c"],
    young = ["a8d94e", "8fca46"],
    ripe = ["e3bf45", "d3ad3c", "efd364"];
  c.near(() => {
    for (let j = 0; j < 145; j++)
      for (let i = 0; i < 216; i++) {
        const rand = dice(i, j, 31);
        const x = 60 + i * 0.47 + (rand() - 0.5) * 0.12,
          z = 93 + j * 0.47 + (rand() - 0.5) * 0.12;
        const bed = field(x, z);
        if (!bed) continue;
        const y = surface(x, z);
        if (bed.crop === "dike") {
          if (rand() < 0.3)
            for (let k = 0; k < 4; k++)
              c.blade(
                k % 2 ? "86a845" : "6d9440",
                [x, y, z],
                k * 1.7 + rand(),
                0.16 + rand() * 0.16,
                0.14 + rand() * 0.22,
                0.03,
              );
          continue;
        }
        if (bed.edge < 0.12) continue;
        if (bed.crop === "young") {
          // Straight rows with open water in between.
          if (i % 2 || j % 2) continue;
          for (let k = 0; k < 4; k++)
            c.blade(
              young[k % 2],
              [x, y, z],
              k * 1.57 + rand(),
              0.13 + rand() * 0.1,
              0.36 + rand() * 0.16,
              0.035,
            );
        } else {
          const tones = bed.crop === "ripe" ? ripe : greens;
          for (let k = 0; k < 4; k++)
            c.blade(
              tones[Math.floor(rand() * 3)],
              [x, y, z],
              k * 1.57 + rand(),
              0.24 + rand() * 0.2,
              0.55 + rand() * 0.25,
              0.055,
            );
          if (bed.crop === "ripe" && rand() < 0.4)
            c.ball("f0cf5c", x + 0.15, y + 0.62, z, 0.09, 0.24, 0.09, {
              roll: 0.7,
              sides: 5,
              rings: 3,
            });
        }
      }
  });
  // Straw figures with conical hats.
  for (const [x, z] of [
    [109, 122],
    [143, 114],
    [153, 128],
    [94, 108],
  ]) {
    const y = surface(x, z);
    c.beam("8a5a38", [x, y, z], [x, y + 1.75, z], 0.09);
    c.beam("8a5a38", [x - 0.6, y + 1.2, z], [x + 0.6, y + 1.2, z], 0.07);
    c.lathe("c9543c", x, y + 1.05, z, 0.72, 0.72, 0.5, (t) => [
      1 - t * 0.45,
      t * 2 - 1,
    ]);
    c.ball("e9c98c", x, y + 1.6, z, 0.36, 0.38, 0.36);
    c.lathe(
      "e7c56f",
      x,
      y + 1.88,
      z,
      0.98,
      0.36,
      0.98,
      (t) => [1 - t, t * 2 - 1],
      { sides: 14, rings: 3 },
    );
  }
  // Lanterns on the dike along the river, visible from the boat at night.
  for (const [x, z] of [
    [143, 137.8],
    [146.5, 138],
    [150, 138],
    [153.5, 138],
    [157, 137.8],
    [147, 132.5],
    [152, 134],
    [156.5, 131],
    [150.5, 128],
    [144.5, 128.5],
  ]) {
    const y = surface(x, z);
    c.beam("573a2f", [x, y, z], [x, y + 1.7, z], 0.09);
    c.beam("573a2f", [x, y + 1.62, z], [x, y + 1.62, z + 0.5], 0.06);
    c.ball("ff2719", x, y + 1.32, z + 0.45, 0.36, 0.44, 0.36);
    c.box("ffb448", x, y + 1.08, z + 0.45, 0.15, 0.06, 0.15);
  }
}
