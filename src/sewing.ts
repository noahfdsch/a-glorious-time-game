import type { Clay, P3 } from "./clay";
import { blend, flesh, tint, type Flesh } from "./flesh";

// Measurements and small tools shared by the figure and its clothes.
export const skinTone = "e6a574";
// Joints at rest. The figure looks towards +z, its right side is +x.
export const at = {
  pelvis: [0, 0.6, 0],
  chest: [0, 0.8, 0],
  head: [0, 1.08, 0],
  hip: [0.13, 0.57, 0],
  knee: [0.135, 0.33, 0.012],
  foot: [0.135, 0.12, -0.005],
  shoulder: [0.225, 0.955, 0],
  elbow: [0.315, 0.76, -0.01],
  hand: [0.345, 0.59, 0.015],
  tail: [0, 1.58, -0.3],
  jaw: [0, 1.2, 0.05],
  plait: [0.29, 1.2, 0.02],
} satisfies Record<string, P3>;
// Where the lips meet.
export const mouthLine = 1.169;
export const mirror = ([x, y, z]: P3, s: number): P3 => [x * s, y, z];
export const sides = [
  ["R", 1],
  ["L", -1],
] as const;

// Body, hair and clothes are separate skins on the same joints.
function joints(f: Flesh) {
  f.joint("pelvis", undefined, at.pelvis);
  f.joint("chest", "pelvis", at.chest);
  f.joint("head", "chest", at.head);
  f.joint("eyes", "head", [0, 1.3, 0.28]);
  f.joint("tail", "head", at.tail);
  // The jaw turns below the ears. The opening grows down from the upper lip.
  f.joint("jaw", "head", at.jaw);
  f.joint("maw", "head", [0, mouthLine, 0.28]);
  f.joint("cheek", "head", [-0.17, 1.19, 0.2]);
  for (const [n, s] of sides) {
    f.joint("plait" + n, "head", mirror(at.plait, s));
    f.joint("hip" + n, "pelvis", mirror(at.hip, s));
    f.joint("knee" + n, "hip" + n, mirror(at.knee, s));
    f.joint("foot" + n, "knee" + n, mirror(at.foot, s));
    f.joint("shoulder" + n, "chest", mirror(at.shoulder, s));
    f.joint("elbow" + n, "shoulder" + n, mirror(at.elbow, s));
    f.joint("hand" + n, "elbow" + n, mirror(at.hand, s));
  }
}
export const start = (cell = 0.0175) => {
  const f = flesh(cell, 0.05);
  joints(f);
  return f;
};
export const ring = (r: number, deep: number, y: number, z: number, lift = 0) =>
  Array.from({ length: 29 }, (_, i): P3 => {
    const a = (i / 28) * Math.PI * 2;
    return [Math.sin(a) * r, y + lift * Math.cos(a), z + Math.cos(a) * deep];
  });
export const shadeOf = (color: string, t: number) =>
  blend(tint(color), t < 0 ? [0.12, 0.08, 0.1] : [1, 0.96, 0.88], Math.abs(t));
export const code = (c: P3) =>
  c
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, v)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
// A thin round line through points, for example a smile or a seam.
export function line(
  c: Clay,
  points: P3[],
  r: number,
  color: string,
  { even = false, rings = 16, sides = 7 } = {},
) {
  c.sweep(
    (t) => {
      const u = Math.min(0.9999, Math.max(0, t)) * (points.length - 1),
        i = Math.floor(u);
      return blend(points[i], points[i + 1], u - i);
    },
    (t) => {
      const k = even ? r : r * Math.max(0.05, Math.sin(Math.PI * t)) ** 0.5;
      return [k, k];
    },
    () => [color, 1],
    { ref: [0.02, 0.05, 1], rings, sides },
  );
}

export const deepest = (color: string) => code(shadeOf(color, -0.28)),
  lighter = (color: string) => code(shadeOf(color, 0.3));
// Repeatable grain for wool, towelling and lace, between 0 and 1.
export function grain(x: number, y: number, z: number) {
  const v = Math.sin(x * 412.7 + y * 731.3 + z * 291.1) * 43758.5453;
  return v - Math.floor(v);
}
