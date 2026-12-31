import type { Block, Point } from "./motion.ts";
import type { sites } from "./sites.ts";
import { boom } from "./motion.ts";
import { bank, home, homeBlend } from "./land.ts";
import { sizeOf } from "./crown.ts";

// The camera behind her. Walls and tables stop it like before. Everything else
// that is large enough to stand in the picture does so too: canopies, crowns,
// parasols, hedges, signs. Those are only obstacles for the camera, she walks
// underneath.
type Cover = {
  // Middle and half extent on x, y and z.
  at: [number, number, number];
  half: [number, number, number];
  round: boolean;
  // Posts, wires and small things never hide her. The camera only must not stand in them.
  thin: boolean;
};
const cell = 8;
const pad = 0.2;

export function covers(
  { pieces, houses, lush, gardenTrees }: ReturnType<typeof sites>,
  extra: Block[] = [],
) {
  const list: Cover[] = [];
  const add = (b: Block, { yaw = 0, round = false, base = b.base } = {}) => {
    const c = Math.abs(Math.cos(yaw)),
      s = Math.abs(Math.sin(yaw));
    const [w, d] = [b.w * c + b.d * s, b.w * s + b.d * c];
    list.push({
      at: [b.x, base + b.h / 2, b.z],
      half: [w / 2, b.h / 2, d / 2],
      round,
      thin: [b.w, b.h, b.d].sort((p, q) => p - q)[1] < 0.6,
    });
  };
  for (const p of pieces) {
    // The house at home opens up on its own.
    if (p.layer || p.tilt || p.turn) continue;
    if (p.base + p.h < bank(p.x, p.z) + 0.4) continue;
    if (Math.max(p.w, p.d, p.h) < 0.3) continue;
    // Clouds, hills and other distant shapes are out of reach anyway.
    if (Math.max(p.w, p.d) > 30) continue;
    const pointed = p.kind === "cone" || p.kind === "pyramid" ? 0.72 : 1;
    add(
      { ...p, w: p.w * pointed, d: p.d * pointed, h: p.h * pointed },
      { yaw: p.yaw, round: p.kind === "round" },
    );
  }
  // Shutters, flower boxes and ledges in front of the walls.
  for (const h of houses)
    if (!h.roofOnly)
      add({ ...h, w: h.w + 0.4, d: h.d + 0.4, base: bank(h.x, h.z) });
  for (const t of [...lush, ...gardenTrees]) {
    const { spread, high } = sizeOf(t, lush.includes(t as never));
    add(
      {
        x: t.x,
        z: t.z,
        w: spread * 2.3,
        d: spread * 2.3,
        h: spread * 1.8,
        base: bank(t.x, t.z) + high - spread * 0.55,
      },
      { round: true },
    );
  }
  for (const b of extra) add(b, { base: b.base + bank(b.x, b.z) });
  const cells = new Map<string, Cover[]>();
  for (const c of list)
    for (
      let i = Math.floor((c.at[0] - c.half[0] - pad) / cell);
      i <= Math.floor((c.at[0] + c.half[0] + pad) / cell);
      i++
    )
      for (
        let j = Math.floor((c.at[2] - c.half[2] - pad) / cell);
        j <= Math.floor((c.at[2] + c.half[2] + pad) / cell);
        j++
      ) {
        const key = i + "/" + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key)!.push(c);
      }
  // The walls at home open up for whoever is inside or in the doorway. From
  // the garden the house is as solid as any other.
  const own: Cover = {
    at: [
      (home.west + home.east) / 2,
      bank(home.door, home.south) + 2.2,
      (home.south + home.north) / 2,
    ],
    half: [
      (home.east - home.west) / 2 + 0.2,
      2.4,
      (home.north - home.south) / 2 + 0.2,
    ],
    round: false,
    thin: false,
  };
  return (p: Point) => {
    const near = new Set<Cover>(),
      [i, j] = [Math.floor(p.x / cell), Math.floor(p.z / cell)];
    for (let a = i - 1; a <= i + 1; a++)
      for (let b = j - 1; b <= j + 1; b++)
        for (const c of cells.get(a + "/" + b) ?? []) near.add(c);
    const doorstep = Math.abs(p.x - home.door) < 1.9 && p.z < home.south;
    if (!doorstep && homeBlend(p) === 0) near.add(own);
    return [...near];
  };
}

type V = [number, number, number];
// Stretch of the ray inside a padded shape, or nothing.
function inside(eye: V, dir: V, c: Cover, margin: number) {
  let from = -Infinity,
    to = Infinity;
  if (c.round) {
    // The ray meets a ball once the space is scaled by the half extents.
    let a = 0,
      b = 0,
      d = -1;
    for (let i = 0; i < 3; i++) {
      const r = c.half[i] + margin,
        o = (eye[i] - c.at[i]) / r,
        v = dir[i] / r;
      a += v * v;
      b += o * v;
      d += o * o;
    }
    const root = b * b - a * d;
    if (root <= 0) return;
    from = (-b - Math.sqrt(root)) / a;
    to = (-b + Math.sqrt(root)) / a;
  } else
    for (let i = 0; i < 3; i++) {
      const r = c.half[i] + margin,
        o = eye[i] - c.at[i];
      if (Math.abs(dir[i]) < 1e-7) {
        if (Math.abs(o) > r) return;
        continue;
      }
      const s = -o / dir[i],
        k = r / Math.abs(dir[i]);
      from = Math.max(from, s - k);
      to = Math.min(to, s + k);
    }
  return from < to && to > 0 ? ([from, to] as const) : undefined;
}
// How far the camera can move back from her eyes in this direction.
export function reach(
  eye: V,
  yaw: number,
  pitch: number,
  list: Cover[],
  max: number,
) {
  const dir: V = [
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  ];
  for (const c of list) {
    if (c.thin) continue;
    const hit = inside(eye, dir, c, pad);
    // She stands in the middle of a bush or right under a roof: no way out.
    if (hit && hit[0] > 0.2 && hit[0] < max) max = hit[0];
  }
  for (const c of list) {
    if (!c.thin) continue;
    const hit = inside(eye, dir, c, 0.12);
    if (hit && hit[0] > 0.5 && hit[0] < max && hit[1] > max) max = hit[0];
  }
  return max;
}

// Two more looks to either side make the camera move in before a corner cuts
// through the picture.
const feelers = [
  [0.12, 0.55],
  [0.26, 0.28],
] as const;
export function clear(
  p: Point,
  yaw: number,
  pitch: number,
  blocks: Block[],
  list: Cover[],
  max: number,
  floor: number,
  height = 1.24,
) {
  const eye: V = [p.x, floor + height, p.z];
  const free = (turn: number) =>
    reach(
      eye,
      yaw + turn,
      pitch,
      list,
      boom(p, yaw + turn, pitch, blocks, max, floor),
    );
  const straight = free(0);
  let wish = straight;
  for (const [turn, weight] of feelers)
    for (const s of [-1, 1])
      wish = Math.min(wish, max + (free(s * turn) - max) * weight);
  return { wall: boom(p, yaw, pitch, blocks, max, floor), wish };
}
// Quick but not abrupt towards her, slowly back again. Walls stop it at once.
export function glide(
  now: number,
  { wall, wish }: { wall: number; wish: number },
  dt: number,
) {
  const next =
    now + (wish - now) * (1 - Math.exp(-(wish < now ? 16 : 3.2) * dt));
  return Math.min(next, wall);
}
