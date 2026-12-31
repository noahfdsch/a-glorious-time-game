import type { Point } from "./motion.ts";

// The game begins inside the house. The figure walks to the wardrobe on its
// own, opens it and turns round. Only then the player chooses the look.
export const closetPlace = {
  x: 1.46,
  z: 14,
  width: 1.9,
  height: 2.3,
  depth: 0.62,
};
export const closetSpot: Point = { x: 2.78, z: closetPlace.z };
const from: Point = { x: 7.3, z: 14 };
const pause = 0.8,
  pace = 1.9,
  ramp = 0.45;
const length = Math.hypot(closetSpot.x - from.x, closetSpot.z - from.z);
const walking = length / pace + ramp;
// Seconds until the figure stands in front of the wardrobe and until the end.
export const standing = pause + walking;
export const arrived = standing + 1.75;
const smooth = (t: number) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

export function arrival(t: number) {
  const s = Math.min(walking, Math.max(0, t - pause));
  // Constant pace with a short start and stop.
  const way =
    s < ramp
      ? (pace * s * s) / (2 * ramp)
      : s > walking - ramp
        ? length - (pace * (walking - s) ** 2) / (2 * ramp)
        : pace * (s - ramp / 2);
  const u = way / length;
  const speed = pace * Math.min(1, s / ramp, Math.max(0, (walking - s) / ramp));
  return {
    position: {
      x: from.x + (closetSpot.x - from.x) * u,
      z: from.z + (closetSpot.z - from.z) * u,
    },
    heading: Math.atan2(closetSpot.x - from.x, closetSpot.z - from.z),
    way,
    speed,
    // Both hands reach for the handles while the doors swing open.
    reach:
      smooth((t - standing + 0.3) / 0.35) * smooth((standing + 0.85 - t) / 0.4),
    doors: smooth((t - standing - 0.1) / 0.85),
    turned: smooth((t - standing - 0.8) / 0.75),
  };
}
