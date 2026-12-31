import { bounds, shoreDistance } from "./land.ts";
export type Block = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  base: number;
};
export type Point = { x: number; z: number };

export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
export const start = () => ({ x: 0, z: 0 });

export function blend(z: number) {
  const t = clamp((z - 16) / 10, 0, 1);
  return t * t * (3 - 2 * t);
}

export function walk(
  p: Point,
  side: number,
  forward: number,
  yaw: number,
  dt: number,
  blocks: Block[],
  speed = 4,
) {
  const distance = (speed * dt) / Math.max(1, Math.hypot(side, forward));
  const dx = (side * Math.cos(yaw) + forward * Math.sin(yaw)) * distance;
  const dz = (forward * Math.cos(yaw) - side * Math.sin(yaw)) * distance;
  const blocked = (x: number, z: number) =>
    shoreDistance(x, z) > 0 ||
    blocks.some(
      (b) =>
        b.base < 1.8 &&
        Math.abs(x - b.x) < b.w / 2 + 0.32 &&
        Math.abs(z - b.z) < b.d / 2 + 0.32,
    );
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
  for (let i = 0; i < steps; i++) {
    const x = clamp(p.x + dx / steps, bounds.west, bounds.east);
    const z = clamp(p.z + dz / steps, bounds.south, bounds.north);
    if (!blocked(x, p.z)) p.x = x;
    if (!blocked(p.x, z)) p.z = z;
  }
}

// Clip the camera boom to the nearest padded obstacle, including door lintels.
export function boom(
  p: Point,
  yaw: number,
  pitch: number,
  blocks: Block[],
  max: number,
  floor = 0,
) {
  const dx = -Math.sin(yaw) * Math.cos(pitch);
  const dz = -Math.cos(yaw) * Math.cos(pitch);
  const dy = Math.sin(pitch);
  for (const b of blocks) {
    let near = 0,
      far = max;
    for (const [origin, direction, low, high] of [
      [p.x, dx, b.x - b.w / 2, b.x + b.w / 2],
      [p.z, dz, b.z - b.d / 2, b.z + b.d / 2],
      [floor + 1.24, dy, b.base, b.base + b.h],
    ]) {
      if (Math.abs(direction) < 1e-7) {
        if (origin < low - 0.16 || origin > high + 0.16) {
          far = -1;
          break;
        }
        continue;
      }
      const a = (low - 0.16 - origin) / direction;
      const c = (high + 0.16 - origin) / direction;
      near = Math.max(near, Math.min(a, c));
      far = Math.min(far, Math.max(a, c));
    }
    if (near <= far) max = near;
  }
  return max;
}
