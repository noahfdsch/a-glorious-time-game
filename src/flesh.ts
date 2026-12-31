import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Matrix } from "@babylonjs/core/Maths/math.vector";
import { clay, type Clay, type P3 } from "./clay";

// Living figures as one continuous skin. Soft volumes melt into each other,
// the surface is extracted once and then bends with a skeleton.
type Distance = (x: number, y: number, z: number) => number;
type Part = { d: Distance; joint: number; low?: P3; high?: P3 };
type Volume = {
  parts: Part[];
  color: P3;
  k: number;
  low: P3;
  high: P3;
  hidden: boolean;
};
type Paint = (p: P3, n: P3, base: P3) => P3;
type Options = { k?: number; joint?: string };

const hexes = new Map<string, P3>();
export function tint(color: string): P3 {
  let c = hexes.get(color);
  if (!c) {
    const { r, g, b } = Color3.FromHexString("#" + color);
    hexes.set(color, (c = [r, g, b]));
  }
  return c;
}
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: P3, b: P3, t: number): P3 => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
export function step(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
const melt = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const minus = (a: P3, b: P3): P3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];
const plus = (a: P3, b: P3, t = 1): P3 => [
  a[0] + b[0] * t,
  a[1] + b[1] * t,
  a[2] + b[2] * t,
];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

export function flesh(cell: number, soft = cell * 3) {
  const joints: { name: string; parent: number; at: P3 }[] = [];
  const volumes: Volume[] = [];
  const dresses: { c: Clay; joint?: number; only?: number[] }[] = [];
  let paint: Paint = (_p, _n, base) => base;
  const find = (name: string) => {
    const i = joints.findIndex((j) => j.name === name);
    if (i < 0) throw Error("Unknown joint " + name);
    return i;
  };
  let current = "",
    color = "ffffff",
    melting = 0.05,
    hidden = false;
  // Volumes that only carry thin cloth. They guide casts and joints, but do
  // not appear themselves.
  function ghost(draw: () => void) {
    hidden = true;
    draw();
    hidden = false;
  }
  function joint(name: string, parent: string | undefined, at: P3) {
    joints.push({ name, parent: parent ? find(parent) : -1, at });
  }
  // Following volumes belong to this joint, with this colour and softness.
  function use(name: string, c = color, k = melting) {
    current = name;
    color = c;
    melting = k;
  }
  function add(parts: Part[], low: P3, high: P3, k = melting) {
    volumes.push({ parts, color: tint(color), k, low, high, hidden });
  }
  const own = (o: Options) => find(o.joint ?? current);

  function blob(
    [cx, cy, cz]: P3,
    [rx, ry, rz]: P3,
    {
      yaw = 0,
      pitch = 0,
      roll = 0,
      above = -Infinity,
      ...o
    }: Options & {
      yaw?: number;
      pitch?: number;
      roll?: number;
      above?: number;
    } = {},
  ) {
    const m = Matrix.RotationYawPitchRoll(yaw, pitch, roll).m;
    const r = Math.max(rx, ry, rz);
    const d: Distance = (px, py, pz) => {
      const a = px - cx,
        b = py - cy,
        c = pz - cz;
      const x = (a * m[0] + b * m[1] + c * m[2]) / rx,
        y = (a * m[4] + b * m[5] + c * m[6]) / ry,
        z = (a * m[8] + b * m[9] + c * m[10]) / rz;
      const k0 = Math.hypot(x, y, z),
        k1 = Math.hypot(x / rx, y / ry, z / rz);
      const e = k1 > 1e-6 ? (k0 * (k0 - 1)) / k1 : -Math.min(rx, ry, rz);
      return above > -1e9 ? Math.max(e, above - py) : e;
    };
    add(
      [{ d, joint: own(o) }],
      [cx - r, cy - r, cz - r],
      [cx + r, cy + r, cz + r],
      o.k,
    );
  }
  // A bent limb with changing thickness. Each stretch can follow its own joint.
  function tube(
    points: P3[],
    radii: number[],
    o: Options & { joints?: string[] } = {},
  ) {
    const parts: Part[] = [];
    const low: P3 = [Infinity, Infinity, Infinity],
      high: P3 = [-Infinity, -Infinity, -Infinity];
    points.forEach((p, i) => {
      for (let q = 0; q < 3; q++) {
        low[q] = Math.min(low[q], p[q] - radii[i]);
        high[q] = Math.max(high[q], p[q] + radii[i]);
      }
      if (!i) return;
      const a = points[i - 1],
        b = minus(p, a),
        l = dot(b, b) || 1e-9;
      const r0 = radii[i - 1],
        r1 = radii[i];
      parts.push({
        joint: find(o.joints?.[i - 1] ?? o.joint ?? current),
        low: [0, 1, 2].map((q) =>
          Math.min(a[q] - radii[i - 1], p[q] - radii[i]),
        ) as P3,
        high: [0, 1, 2].map((q) =>
          Math.max(a[q] + radii[i - 1], p[q] + radii[i]),
        ) as P3,
        d: (x, y, z) => {
          const u = x - a[0],
            v = y - a[1],
            w = z - a[2];
          const t = Math.min(
            1,
            Math.max(0, (u * b[0] + v * b[1] + w * b[2]) / l),
          );
          return (
            Math.hypot(u - b[0] * t, v - b[1] * t, w - b[2] * t) -
            (r0 + (r1 - r0) * t)
          );
        },
      });
    });
    add(parts, low, high, o.k);
  }
  // Falling cloth between a hem and a waist, with folds that open downwards.
  // The links say which joints carry it and how reluctantly at a point.
  function bell(
    {
      hem,
      top,
      shape,
      folds = () => 0,
      edge = () => 0,
    }: {
      hem: number;
      top: number;
      // Middle and half widths from the top (0) to the hem (1).
      shape: (t: number) => { x?: number; z?: number; w: number; d: number };
      folds?: (a: number, t: number) => number;
      edge?: (a: number) => number;
    },
    links: [joint: string, hold: (x: number, y: number) => number][],
    { k }: { k?: number } = {},
  ) {
    const surface: Distance = (x, y, z) => {
      const t = Math.min(1, Math.max(0, (top - y) / (top - hem)));
      const s = shape(t),
        u = x - (s.x ?? 0),
        v = z - (s.z ?? 0),
        a = Math.atan2(u, v);
      const q = Math.hypot(u / s.w, v / s.d) - 1 - folds(a, t);
      const wall = q * Math.min(s.w, s.d) * 0.92,
        low = hem + edge(a) - y;
      // Slightly rounded at the hem.
      const r = 0.012;
      const m = Math.max(wall + r, 0),
        n = Math.max(low + r, 0);
      return Math.max(
        Math.hypot(m, n) + Math.min(0, Math.max(wall, low) + r) - r,
        y - top,
      );
    };
    const ends = [0, 0.25, 0.5, 0.75, 1].map(shape);
    const wide = Math.max(...ends.map((s) => Math.abs(s.x ?? 0) + s.w)) * 1.15,
      deep = Math.max(...ends.map((s) => Math.abs(s.z ?? 0) + s.d)) * 1.15;
    add(
      links.map(([name, hold]) => ({
        joint: find(name),
        d: (x, y, z) => surface(x, y, z) + hold(x, y),
      })),
      [-wide, hem - 0.03, -deep],
      [wide, top, deep],
      k,
    );
  }
  // Smooth curve through a few points for tails, folds and horns.
  function curve(points: P3[], steps: number) {
    const n = points.length - 1;
    return Array.from({ length: steps + 1 }, (_, s): P3 => {
      const u = Math.min(n - 1e-6, (s / steps) * n),
        i = Math.floor(u),
        f = u - i;
      const [a, b, c, d] = [-1, 0, 1, 2].map(
        (o) => points[Math.min(n, Math.max(0, i + o))],
      );
      return [0, 1, 2].map(
        (q) =>
          0.5 *
          (2 * b[q] +
            (c[q] - a[q]) * f +
            (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f +
            (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3),
      ) as P3;
    });
  }
  // Thin, rounded sheet between three points for ears and feathers.
  function fin(a: P3, b: P3, c: P3, thick: number, o: Options = {}) {
    const ba = minus(b, a),
      cb = minus(c, b),
      ac = minus(a, c);
    const n: P3 = [
      ba[1] * ac[2] - ba[2] * ac[1],
      ba[2] * ac[0] - ba[0] * ac[2],
      ba[0] * ac[1] - ba[1] * ac[0],
    ];
    const edges = (
      [
        [ba, a],
        [cb, b],
        [ac, c],
      ] as [P3, P3][]
    ).map(([e, from]) => ({
      e,
      from,
      l: dot(e, e),
      side: [
        e[1] * n[2] - e[2] * n[1],
        e[2] * n[0] - e[0] * n[2],
        e[0] * n[1] - e[1] * n[0],
      ] as P3,
    }));
    const nn = dot(n, n);
    const d: Distance = (x, y, z) => {
      let inside = true,
        best = Infinity;
      for (const { e, from, l, side } of edges) {
        const p: P3 = [x - from[0], y - from[1], z - from[2]];
        if (dot(side, p) < 0) inside = false;
        const t = Math.min(1, Math.max(0, dot(e, p) / l));
        best = Math.min(
          best,
          Math.hypot(p[0] - e[0] * t, p[1] - e[1] * t, p[2] - e[2] * t),
        );
      }
      if (inside)
        best =
          Math.abs(n[0] * (x - a[0]) + n[1] * (y - a[1]) + n[2] * (z - a[2])) /
          Math.sqrt(nn);
      return best - thick;
    };
    const low = [0, 1, 2].map((q) => Math.min(a[q], b[q], c[q]) - thick) as P3,
      high = [0, 1, 2].map((q) => Math.max(a[q], b[q], c[q]) + thick) as P3;
    add([{ d, joint: own(o) }], low, high, o.k);
  }
  // Rounded block, for example a rucksack.
  function brick(at: P3, half: P3, round: number, o: Options = {}) {
    const d: Distance = (x, y, z) => {
      const a = Math.abs(x - at[0]) - half[0] + round,
        b = Math.abs(y - at[1]) - half[1] + round,
        c = Math.abs(z - at[2]) - half[2] + round;
      return (
        Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) +
        Math.min(Math.max(a, b, c), 0) -
        round
      );
    };
    add([{ d, joint: own(o) }], minus(at, half), plus(at, half), o.k);
  }

  const nearest = (v: Volume, x: number, y: number, z: number) => {
    let d = Infinity;
    for (const p of v.parts) d = Math.min(d, p.d(x, y, z));
    return d;
  };
  const away = (v: Volume, x: number, y: number, z: number) =>
    Math.max(
      v.low[0] - x,
      x - v.high[0],
      v.low[1] - y,
      y - v.high[1],
      v.low[2] - z,
      z - v.high[2],
    );
  function field(x: number, y: number, z: number, from = volumes) {
    let f = 1;
    for (const v of from) {
      // Volumes further away than they can melt do not matter.
      if (away(v, x, y, z) > Math.max(f + v.k, 0)) continue;
      f = melt(f, nearest(v, x, y, z), v.k);
    }
    return f;
  }
  // Only the parts that can shape the skin within a few cells of a point.
  function around([x, y, z]: P3) {
    const near: Volume[] = [];
    for (const v of volumes) {
      if (v.hidden) continue;
      const reach = v.k + 15 * cell;
      if (away(v, x, y, z) > reach) continue;
      const d = v.parts.map((p) => p.d(x, y, z)),
        best = Math.min(...d);
      if (best < reach)
        near.push({
          ...v,
          parts: v.parts.filter((_, i) => d[i] < best + 16 * cell),
        });
    }
    return near;
  }
  function slope(p: P3, e = cell * 0.5, from = volumes): P3 {
    const [x, y, z] = p;
    return unit([
      field(x + e, y, z, from) - field(x - e, y, z, from),
      field(x, y + e, z, from) - field(x, y - e, z, from),
      field(x, y, z + e, from) - field(x, y, z - e, from),
    ]);
  }
  // First point of the skin seen from outside, looking back along a direction.
  function cast(origin: P3, direction: P3, lift = 0, far = 1): P3 {
    const d = unit(direction);
    let t = far;
    for (let i = 0; i < 90 && t > 0; i++) {
      const f = field(...plus(origin, d, t));
      if (f < cell * 0.04) break;
      t -= Math.max(f * 0.8, cell * 0.04);
    }
    return plus(origin, d, Math.max(0, t) + lift);
  }
  // Collar, strap or halter that hugs the skin.
  function strap(
    c: Clay,
    path: (t: number) => [P3, P3],
    across: P3,
    wide: number,
    thick: number,
    colors: (t: number, u: number) => string,
    rings = 40,
    far = 1,
  ) {
    const profile = [
      [-1, -0.35],
      [-1, 0.6],
      [-0.72, 1],
      [0.72, 1],
      [1, 0.6],
      [1, -0.35],
    ];
    const centers: P3[] = [];
    const rows = Array.from({ length: rings + 1 }, (_, j) => {
      const [from, to] = path(j / rings);
      centers.push(from);
      return profile.map(([u, h]) =>
        cast(plus(from, across, u * wide), to, h * thick, far),
      );
    });
    c.sheet(
      rows,
      (i, j) => [colors(j / rings, profile[i][0]), 1],
      (p) => {
        let best = centers[0];
        for (const q of centers)
          if (Math.hypot(...minus(p, q)) < Math.hypot(...minus(p, best)))
            best = q;
        return minus(p, best);
      },
    );
  }
  // Eyes, claws, buckles. With one joint they are rigid, otherwise they bend
  // with the skin below or with the listed joints only.
  function dress(draw: (c: Clay) => void, name?: string | string[]) {
    const c = clay(true);
    draw(c);
    dresses.push({
      c,
      joint: typeof name === "string" ? find(name) : undefined,
      only: Array.isArray(name) ? name.map(find) : undefined,
    });
  }

  function weights(
    p: P3,
    indices: number[],
    values: number[],
    only?: number[],
    from = volumes,
  ) {
    const best = new Map<number, number>();
    for (const v of from)
      for (const part of v.parts) {
        if (only && !only.includes(part.joint)) continue;
        const d = part.d(...p);
        if (d < (best.get(part.joint) ?? Infinity)) best.set(part.joint, d);
      }
    const list = [...best].sort((a, b) => a[1] - b[1]).slice(0, 4);
    let sum = 0;
    const w = list.map(([, d]) => {
      const x = Math.exp(-(d - list[0][1]) / soft);
      sum += x;
      return x;
    });
    for (let i = 0; i < 4; i++) {
      indices.push(list[i]?.[0] ?? 0);
      values.push((w[i] ?? 0) / sum);
    }
  }
  function bake() {
    const low: P3 = [Infinity, Infinity, Infinity],
      high: P3 = [-Infinity, -Infinity, -Infinity];
    const solid = volumes.filter((v) => !v.hidden);
    for (const v of solid)
      for (let q = 0; q < 3; q++) {
        low[q] = Math.min(low[q], v.low[q] - cell * 3);
        high[q] = Math.max(high[q], v.high[q] + cell * 3);
      }
    const [nx, ny, nz] = [0, 1, 2].map((q) =>
      solid.length ? Math.ceil((high[q] - low[q]) / cell) + 1 : 0,
    );
    const grid = new Float32Array(nx * ny * nz).fill(1);
    // Every part only touches its own neighbourhood of the grid.
    const layer = new Float32Array(grid.length);
    for (const v of solid) {
      const reach = v.k + cell * 2.5;
      const box = (from: P3, to: P3, visit: (at: number, p: P3) => void) => {
        const a = [0, 1, 2].map((q) =>
            Math.max(0, Math.floor((from[q] - reach - low[q]) / cell)),
          ),
          b = [nx, ny, nz].map((n, q) =>
            Math.min(n - 1, Math.ceil((to[q] + reach - low[q]) / cell)),
          );
        const p: P3 = [0, 0, 0];
        for (let k = a[2]; k <= b[2]; k++)
          for (let j = a[1]; j <= b[1]; j++)
            for (let i = a[0]; i <= b[0]; i++) {
              p[0] = low[0] + i * cell;
              p[1] = low[1] + j * cell;
              p[2] = low[2] + k * cell;
              visit(i + nx * (j + ny * k), p);
            }
      };
      box(v.low, v.high, (at) => (layer[at] = 1));
      for (const part of v.parts)
        box(part.low ?? v.low, part.high ?? v.high, (at, p) => {
          layer[at] = Math.min(layer[at], part.d(p[0], p[1], p[2]));
        });
      box(v.low, v.high, (at) => (grid[at] = melt(grid[at], layer[at], v.k)));
    }
    // Surface nets. One vertex per crossed cell gives an even, soft mesh.
    const positions: number[] = [],
      normals: number[] = [],
      colors: number[] = [],
      indices: number[] = [],
      boneIndices: number[] = [],
      boneWeights: number[] = [];
    const ids = new Int32Array(nx * ny * nz).fill(-1);
    const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [
      c & 1,
      (c >> 1) & 1,
      c >> 2,
    ]);
    const offsets = corner.map(([a, b, c]) => a + nx * (b + ny * c));
    const edges: [number, number][] = [];
    for (let a = 0; a < 8; a++)
      for (const bit of [1, 2, 4]) if (!(a & bit)) edges.push([a, a | bit]);
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const first = i + nx * (j + ny * k);
          let inside = 0;
          for (const o of offsets) if (grid[first + o] < 0) inside++;
          if (!inside || inside === 8) continue;
          const value = offsets.map((o) => grid[first + o]);
          let p: P3 = [0, 0, 0],
            n = 0;
          for (const [a, b] of edges) {
            if (value[a] < 0 === value[b] < 0) continue;
            const t = value[a] / (value[a] - value[b]);
            for (let q = 0; q < 3; q++)
              p[q] += mix(corner[a][q], corner[b][q], t);
            n++;
          }
          p = [
            low[0] + (i + p[0] / n) * cell,
            low[1] + (j + p[1] / n) * cell,
            low[2] + (k + p[2] / n) * cell,
          ];
          // Settle on the true surface.
          const near = around(p);
          const move = field(...p, near);
          const normal = slope(p, cell * 0.8, near);
          if (Math.abs(move) < cell) p = plus(p, normal, -move);
          ids[i + nx * (j + ny * k)] = positions.length / 3;
          positions.push(...p);
          normals.push(...normal);
          let base: P3 = [0, 0, 0],
            total = 0;
          for (const v of near) {
            if (away(v, ...p) > cell * 6) continue;
            const w = Math.exp(-nearest(v, ...p) / (cell * 0.35));
            base = plus(base, v.color, w);
            total += w;
          }
          base = [base[0] / total, base[1] / total, base[2] / total];
          const c = paint(p, normal, base);
          // Creases and the underside lie in a little shade.
          let open = 0;
          for (const h of [3, 7])
            open += Math.min(
              1,
              field(...plus(p, normal, h * cell), near) / (h * cell),
            );
          const light = (0.74 + 0.13 * open) * (0.97 + 0.05 * normal[1]);
          colors.push(c[0] * light, c[1] * light, c[2] * light, 1);
          weights(p, boneIndices, boneWeights, undefined, near);
        }
    const strides = [1, nx, nx * ny];
    for (let k = 1; k < nz - 1; k++)
      for (let j = 1; j < ny - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const at = i + nx * (j + ny * k),
            here = grid[at] < 0;
          for (let q = 0; q < 3; q++) {
            if (here === grid[at + strides[q]] < 0) continue;
            const u = strides[(q + 1) % 3],
              v = strides[(q + 2) % 3];
            const [a, b, c, d] = [
              ids[at],
              ids[at - u],
              ids[at - u - v],
              ids[at - v],
            ];
            if (here) indices.push(a, b, c, a, c, d);
            else indices.push(a, c, b, a, d, c);
          }
        }
    for (const { c, joint: rigid, only } of dresses)
      for (const b of c.raw()) {
        const first = positions.length / 3;
        for (const i of b.indices) indices.push(first + i);
        for (const [to, from] of [
          [positions, b.pos],
          [normals, b.normals],
          [colors, b.colors],
        ])
          for (const v of from) to.push(v);
        for (let i = 0; i < b.pos.length; i += 3)
          if (rigid === undefined)
            weights(
              [b.pos[i], b.pos[i + 1], b.pos[i + 2]],
              boneIndices,
              boneWeights,
              only,
            );
          else {
            boneIndices.push(rigid, 0, 0, 0);
            boneWeights.push(1, 0, 0, 0);
          }
      }
    const baked: Baked = {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      colors: new Float32Array(colors),
      indices: new Uint32Array(indices),
      boneIndices: new Float32Array(boneIndices),
      boneWeights: new Float32Array(boneWeights),
      joints: joints.map(({ name, parent, at }) => ({ name, parent, at })),
    };
    return baked;
  }
  return {
    joint,
    use,
    ghost,
    blob,
    tube,
    bell,
    curve,
    fin,
    brick,
    cast,
    strap,
    dress,
    bake,
    paint: (p: Paint) => (paint = p),
  };
}
export type Flesh = ReturnType<typeof flesh>;

// A finished figure as plain data. It can come from another thread.
export type Baked = {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
  boneIndices: Float32Array;
  boneWeights: Float32Array;
  joints: { name: string; parent: number; at: P3 }[];
};
// Two-bone limb in the side view. Points are [height, forward].
// The returned angles turn both bones away from their direction at rest.
export function limb(
  rest: [P3, P3, P3],
  from: [number, number],
  to: [number, number],
  side: 1 | -1,
): [number, number] {
  const flat = (p: P3): [number, number] => [p[1], p[2]];
  const [a, b, c] = rest.map(flat);
  const upper = Math.hypot(b[0] - a[0], b[1] - a[1]),
    lower = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const angle = (p: number[], q: number[]) =>
    Math.atan2(q[1] - p[1], q[0] - p[0]);
  const reach = Math.min(
    (upper + lower) * 0.999,
    Math.max(
      Math.abs(upper - lower) * 1.05 + 1e-4,
      Math.hypot(to[0] - from[0], to[1] - from[1]),
    ),
  );
  const aim = angle(from, to);
  const open = Math.acos(
    Math.min(
      1,
      Math.max(
        -1,
        (upper ** 2 + reach ** 2 - lower ** 2) / (2 * upper * reach),
      ),
    ),
  );
  const first = aim + side * open;
  const knee = [
    from[0] + Math.cos(first) * upper,
    from[1] + Math.sin(first) * upper,
  ];
  const end = [
    from[0] + Math.cos(aim) * reach,
    from[1] + Math.sin(aim) * reach,
  ];
  const wrap = (t: number) => Math.atan2(Math.sin(t), Math.cos(t));
  return [wrap(first - angle(a, b)), wrap(angle(knee, end) - angle(b, c))];
}
// A point of the side view, turned around the x axis.
export const swing = (
  [y, z]: [number, number],
  angle: number,
): [number, number] => [
  y * Math.cos(angle) - z * Math.sin(angle),
  y * Math.sin(angle) + z * Math.cos(angle),
];

// Upper lid around the origin of its own joint. It turns about the x axis.
export const lidOpen = -2.4,
  lidShut = -0.95;
export function eyelid(c: Clay, color: string, r: number, lash = "") {
  const rows = 11,
    sides = 22;
  c.sheet(
    Array.from({ length: rows + 1 }, (_, j) => {
      const a = (j / rows) * 1.62;
      return Array.from({ length: sides + 1 }, (_, i): P3 => {
        const b = (i / sides) * Math.PI * 2;
        return [
          Math.sin(a) * Math.cos(b) * r,
          Math.sin(a) * Math.sin(b) * r,
          Math.cos(a) * r,
        ];
      });
    }),
    (_, j) => [lash && j >= rows - 1 ? lash : color, 1],
    (p) => p,
  );
}
