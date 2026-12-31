import { Color3 } from "@babylonjs/core/Maths/math.color";

export type P3 = [number, number, number];
type Buffer = {
  pos: number[];
  normals: number[];
  colors: number[];
  indices: number[];
};
// These colours light up in the current world and keep doing so in the draft.
export const glowing: Record<string, number> = {
  ff2719: 1,
  ffb448: 1,
  "246788": 0.23,
  ffcf76: 0.53,
  bf6231: 0.53,
  a03e2a: 0.53,
  "7df3e1": 1,
};
export const lanternColors = ["ff2719", "ffb448"];
const chunk = 48;
const white = Color3.White();
const sub3 = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const palette = new Map<string, Color3>();
export function hex(c: string) {
  let color = palette.get(c);
  if (!color) palette.set(c, (color = Color3.FromHexString("#" + c)));
  return color;
}
// Repeatable random numbers for a place in the world.
export function dice(x: number, z: number, salt = 0) {
  let s =
    (Math.imul(Math.round(x * 97), 73856093) ^
      Math.imul(Math.round(z * 89), 19349663) ^
      Math.imul(salt + 1, 83492791)) >>>
    0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Soft-edged, vertex-coloured geometry. Everything static nearby shares a draw call.
// whole = one movable object instead of a landscape split into fields.
export function clay(whole = false) {
  const batches = new Map<string, Buffer>();
  let group = "",
    fine = false,
    soil = 0,
    buffer!: Buffer,
    tone!: Color3,
    // Rotation of the current shape, row by row.
    m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  function begin(color: string, x: number, z: number, y0: number) {
    const key = [
      group,
      color in glowing ? color : "matt",
      whole ? 0 : Math.floor(x / chunk),
      whole ? 0 : Math.floor(z / chunk),
      fine ? "fine" : "",
    ].join("/");
    let b = batches.get(key);
    if (!b)
      batches.set(key, (b = { pos: [], normals: [], colors: [], indices: [] }));
    buffer = b;
    // Glowing parts take their colour from the material, vertices only shade it.
    tone = color in glowing ? white : hex(color);
    soil = y0;
  }
  // Same order as Babylon's Euler rotation. Roll, pitch, then yaw.
  function turn(yaw: number, pitch: number, roll: number) {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch),
      cr = Math.cos(roll),
      sr = Math.sin(roll);
    m = [
      cr * cy + sr * sp * sy,
      sr * cp,
      sr * sp * cy - cr * sy,
      cr * sp * sy - sr * cy,
      cr * cp,
      sr * sy + cr * sp * cy,
      cp * sy,
      -sp,
      cp * cy,
    ];
  }
  const rotate = (x: number, y: number, z: number): P3 => [
    x * m[0] + y * m[3] + z * m[6],
    x * m[1] + y * m[4] + z * m[7],
    x * m[2] + y * m[5] + z * m[8],
  ];
  function vertex(p: P3, n: P3, k = 1, c = tone) {
    const len = Math.hypot(n[0], n[1], n[2]) || 1;
    // The foot of everything sits in a little warm shade.
    const light =
      k * (0.72 + 0.28 * Math.min(1, Math.max(0, p[1] - soil) * 1.5));
    buffer.pos.push(p[0], p[1], p[2]);
    buffer.normals.push(n[0] / len, n[1] / len, n[2] / len);
    buffer.colors.push(c.r * light, c.g * light, c.b * light, 1);
    return buffer.pos.length / 3 - 1;
  }
  function quad(a: number, b: number, c: number, d: number) {
    buffer.indices.push(a, b, c, a, c, d);
  }
  function box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    { yaw = 0, pitch = 0, roll = 0, soil = -1e3, soft = 0.07 } = {},
  ) {
    begin(color, x, z, soil);
    turn(yaw, pitch, roll);
    const size = [w / 2, h / 2, d / 2];
    const small = Math.min(w, h, d);
    const r = small < 0.11 || soft === 0 ? 0 : Math.min(soft, small * 0.27);
    // Inset face corners per axis. Bevels connect the neighbouring faces.
    const at: number[][] = [];
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        const n: P3 = [0, 0, 0];
        n[a] = s;
        const normal = rotate(...n);
        const corners: number[] = [];
        for (const [t, u] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const v: P3 = [0, 0, 0];
          v[a] = s * size[a];
          v[(a + 1) % 3] = t * (size[(a + 1) % 3] - r);
          v[(a + 2) % 3] = u * (size[(a + 2) % 3] - r);
          const q = rotate(...v);
          corners.push(
            vertex(
              [x + q[0], y + q[1], z + q[2]],
              normal,
              0.95 + (0.08 * v[1]) / size[1],
            ),
          );
        }
        quad(corners[0], corners[1], corners[2], corners[3]);
        at.push(corners);
      }
    if (!r) return;
    const pick = (a: number, signs: number[]) => {
      const t = signs[(a + 1) % 3],
        u = signs[(a + 2) % 3];
      return at[a * 2 + (signs[a] > 0 ? 1 : 0)][
        u < 0 ? (t < 0 ? 0 : 1) : t < 0 ? 3 : 2
      ];
    };
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3,
        c = (a + 2) % 3;
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          const lo = [0, 0, 0],
            hi = [0, 0, 0];
          lo[a] = hi[a] = s;
          lo[b] = hi[b] = t;
          lo[c] = -1;
          hi[c] = 1;
          quad(pick(a, lo), pick(b, lo), pick(b, hi), pick(a, hi));
        }
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        for (const u of [-1, 1])
          buffer.indices.push(
            pick(0, [s, t, u]),
            pick(1, [s, t, u]),
            pick(2, [s, t, u]),
          );
  }
  function beam(color: string, a: P3, b: P3, w: number, h = w, soil = -1e3) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      len = Math.hypot(dx, dy, dz);
    box(
      color,
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      w,
      h,
      len,
      {
        yaw: Math.atan2(dx, dz),
        pitch: -Math.asin(dy / len),
        soil,
        soft: 0.04,
      },
    );
  }
  // A surface of revolution with optional lumps. profile maps 0…1 to radius and height.
  function lathe(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    profile: (t: number) => [number, number],
    {
      yaw = 0,
      pitch = 0,
      roll = 0,
      soil = -1e3,
      sides = 8,
      rings = 5,
      lump = 0,
      shade = 0.16,
      paint = undefined as
        | undefined
        | ((height: number, a: number) => [string, number]),
    } = {},
  ) {
    begin(color, x, z, soil);
    turn(yaw, pitch, roll);
    const phase = dice(x, z, Math.round(y * 10))() * 6.28;
    const row: number[][] = [];
    for (let j = 0; j <= rings; j++) {
      const t = j / rings,
        [r, v] = profile(t);
      const [r0, v0] = profile(Math.max(0, t - 0.04)),
        [r1, v1] = profile(Math.min(1, t + 0.04));
      row.push([]);
      for (let i = 0; i <= sides; i++) {
        const a = ((i % sides) / sides) * 2 * Math.PI;
        // Lumps only cut inwards, so silhouettes stay inside the agreed size.
        const k =
          1 -
          lump *
            (0.5 +
              0.3 * Math.sin(3 * a + phase + v * 4) +
              0.2 * Math.sin(5 * a - phase * 2 + v * 9));
        const p = rotate(
          Math.cos(a) * r * k * w * 0.5,
          v * h * 0.5,
          Math.sin(a) * r * k * d * 0.5,
        );
        const n = rotate(
          ((v1 - v0) * Math.cos(a)) / w,
          (r0 - r1) / h,
          ((v1 - v0) * Math.sin(a)) / d,
        );
        const [c, light] = paint ? paint(v, a) : [color, 1];
        row[j].push(
          vertex(
            [x + p[0], y + p[1], z + p[2]],
            n,
            light * (1 + shade * (v - 0.12) - (lump ? (1 - k) * 0.65 : 0)),
            c === color ? tone : hex(c),
          ),
        );
      }
      if (j)
        for (let i = 0; i < sides; i++)
          quad(row[j - 1][i], row[j - 1][i + 1], row[j][i + 1], row[j][i]);
    }
  }
  const globe = (t: number): [number, number] => [
    Math.sin(Math.PI * t),
    -Math.cos(Math.PI * t),
  ];
  type Options = Parameters<typeof lathe>[8];
  function ball(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    options: Options = {},
  ) {
    const size = Math.max(w, h, d);
    lathe(color, x, y, z, w, h, d, globe, {
      sides: size < 0.35 ? 6 : size < 1.5 ? 11 : size < 4 ? 14 : 20,
      rings: size < 0.35 ? 4 : size < 1.5 ? 7 : size < 4 ? 9 : 13,
      ...options,
    });
  }
  // Overlapping, gently arched tiles between an eave and a ridge.
  function tiles(
    colors: string[],
    left: P3,
    right: P3,
    topLeft: P3,
    topRight: P3,
    { length = 0.52, width = 0.5, lift = 0.1 } = {},
  ) {
    const mix = (a: P3, b: P3, t: number): P3 => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const up = sub(mix(topLeft, topRight, 0.5), mix(left, right, 0.5)),
      along = sub(right, left);
    let n: P3 = [
      up[1] * along[2] - up[2] * along[1],
      up[2] * along[0] - up[0] * along[2],
      up[0] * along[1] - up[1] * along[0],
    ];
    const size = Math.hypot(...n) * (n[1] < 0 ? -1 : 1);
    n = [n[0] / size, n[1] / size, n[2] / size];
    const rows = Math.max(2, Math.round(Math.hypot(...up) / length));
    const rand = dice(left[0] + right[0], left[2] + topLeft[2], 5);
    const span = Math.hypot(...along);
    const side: P3 = [along[0] / span, along[1] / span, along[2] / span];
    const move = (p: P3, k: number): P3 => [
      p[0] + n[0] * k,
      p[1] + n[1] * k,
      p[2] + n[2] * k,
    ];
    for (let j = 0; j < rows; j++) {
      const low = [
          mix(left, topLeft, j / rows),
          mix(right, topRight, j / rows),
        ],
        t = Math.min(1, (j + 1.18) / rows),
        high = [mix(left, topLeft, t), mix(right, topRight, t)];
      const cols = Math.max(
        1,
        Math.round(Math.hypot(...sub(low[1], low[0])) / width),
      );
      for (let i = 0; i < cols; i++) {
        const color = colors[Math.floor(rand() * colors.length)];
        begin(color, left[0], left[2], -1e3);
        const raise = lift * (0.85 + rand() * 0.35);
        const front: number[] = [],
          back: number[] = [],
          lip: number[] = [];
        for (let k = 0; k <= 2; k++) {
          const u = (i + k / 2) / cols,
            bulge = k === 1 ? 0.055 : 0;
          const s = (k - 1) * 0.55;
          const normal: P3 = [
            n[0] + side[0] * s,
            n[1] + side[1] * s,
            n[2] + side[2] * s,
          ];
          const a = mix(low[0], low[1], u),
            b = mix(high[0], high[1], u);
          const light = k === 1 ? 1.07 : 0.9;
          front.push(vertex(move(a, raise + bulge), normal, light));
          back.push(vertex(move(b, bulge), normal, light * 0.9));
          lip.push(vertex(move(a, -0.03), [-up[0], 0, -up[2]], 0.58));
        }
        for (let k = 0; k < 2; k++) {
          quad(front[k], front[k + 1], back[k + 1], back[k]);
          quad(lip[k], lip[k + 1], front[k + 1], front[k]);
        }
      }
    }
    // Boards on the underside.
    begin("6e3925", left[0], left[2], -1e3);
    const down: P3 = [-n[0], -n[1], -n[2]];
    quad(
      vertex(move(left, -0.06), down),
      vertex(move(right, -0.06), down),
      vertex(move(topRight, -0.06), down),
      vertex(move(topLeft, -0.06), down),
    );
  }
  function face(color: string, points: P3[], normal: P3) {
    begin(color, points[0][0], points[0][2], -1e3);
    const ids = points.map((p) => vertex(p, normal));
    for (let i = 2; i < ids.length; i++)
      buffer.indices.push(ids[0], ids[i - 1], ids[i]);
  }
  // A bent surface through rows of points, with soft shading or flat facets.
  function sheet(
    rows: P3[][],
    paint: (i: number, j: number) => [string, number],
    // Rough direction of the visible side, so both halves of a shape are lit alike.
    side: (p: P3, i: number) => P3,
    flat = false,
  ) {
    begin("ffffff", rows[0][0][0], rows[0][0][2], -1e3);
    const cross = (a: P3, b: P3, c: P3): P3 => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      return [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ];
    };
    const seen = (n: P3, p: P3, i: number): P3 => {
      const d = side(p, i);
      // Points that meet in a tip have no slope of their own.
      if (Math.hypot(...n) < 1e-9) return d;
      return n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0
        ? [-n[0], -n[1], -n[2]]
        : n;
    };
    const last = rows.length - 1,
      end = rows[0].length - 1;
    if (flat) {
      for (let j = 0; j < last; j++)
        for (let i = 0; i < end; i++) {
          const [color, light] = paint(i, j);
          const q = [
            rows[j][i],
            rows[j][i + 1],
            rows[j + 1][i + 1],
            rows[j + 1][i],
          ];
          for (const t of (i + j) % 2
            ? [
                [0, 1, 2],
                [0, 2, 3],
              ]
            : [
                [0, 1, 3],
                [1, 2, 3],
              ]) {
            const n = seen(cross(q[t[0]], q[t[1]], q[t[2]]), q[t[0]], i);
            buffer.indices.push(
              ...t.map((k) => vertex(q[k], n, light, hex(color))),
            );
          }
        }
      return;
    }
    const ids = rows.map((row, j) =>
      row.map((p, i) => {
        const n = cross(
          [0, 0, 0],
          sub3(row[Math.min(end, i + 1)], row[Math.max(0, i - 1)]),
          sub3(rows[Math.min(last, j + 1)][i], rows[Math.max(0, j - 1)][i]),
        );
        const [color, light] = paint(i, j);
        return vertex(p, seen(n, p, i), light, hex(color));
      }),
    );
    for (let j = 0; j < last; j++)
      for (let i = 0; i < end; i++)
        quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  }
  // A soft tube along a curve. ref roughly points along the first radius.
  function sweep(
    curve: (t: number) => P3,
    size: (t: number) => [number, number],
    paint: (t: number, a: number) => [string, number],
    { ref = [1, 0, 0] as P3, rings = 14, sides = 14 } = {},
  ) {
    const centers: P3[] = [];
    const rows = Array.from({ length: rings + 1 }, (_, j) => {
      const t = j / rings,
        p = curve(t),
        d = sub3(curve(t + 0.01), curve(t - 0.01)),
        len = Math.hypot(...d);
      const n: P3 = [d[0] / len, d[1] / len, d[2] / len];
      const k = ref[0] * n[0] + ref[1] * n[1] + ref[2] * n[2];
      let u: P3 = [ref[0] - k * n[0], ref[1] - k * n[1], ref[2] - k * n[2]];
      const l = Math.hypot(...u);
      u = [u[0] / l, u[1] / l, u[2] / l];
      const v: P3 = [
        n[1] * u[2] - n[2] * u[1],
        n[2] * u[0] - n[0] * u[2],
        n[0] * u[1] - n[1] * u[0],
      ];
      const [w, h] = size(t);
      centers.push(p);
      return Array.from({ length: sides + 1 }, (_, i): P3 => {
        const a = (i / sides) * 2 * Math.PI - Math.PI / 2,
          x = Math.cos(a) * w,
          y = Math.sin(a) * h;
        return [
          p[0] + u[0] * x + v[0] * y,
          p[1] + u[1] * x + v[1] * y,
          p[2] + u[2] * x + v[2] * y,
        ];
      });
    });
    sheet(
      rows,
      (i, j) => paint(j / rings, (i / sides) * 2 * Math.PI - Math.PI / 2),
      (p) => {
        let best = centers[0],
          near = Infinity;
        for (const q of centers) {
          const d = Math.hypot(...sub3(p, q));
          if (d < near) [near, best] = [d, q];
        }
        // A closed tip looks along the curve.
        return near > 1e-6
          ? sub3(p, best)
          : best === centers[0]
            ? sub3(best, centers[1])
            : sub3(best, centers[rings - 1]);
      },
    );
  }
  // A folded, drooping blade for grass, rice and petals.
  function blade(
    color: string,
    p: P3,
    a: number,
    length: number,
    height: number,
    width: number,
  ) {
    begin(color, p[0], p[2], -1e3);
    const dx = Math.sin(a),
      dz = Math.cos(a);
    const v = (l: number, h: number, s: number, k: number) =>
      vertex(
        [
          p[0] + dx * length * l + s * dz * width,
          p[1] + height * h,
          p[2] + dz * length * l - s * dx * width,
        ],
        [0, 1, 0],
        k,
      );
    quad(
      v(0, 0, 0, 0.72),
      v(0.55, 0.68, -1, 0.98),
      v(1, 1, 0, 1.14),
      v(0.55, 0.68, 1, 0.98),
    );
  }
  return {
    box,
    beam,
    ball,
    lathe,
    tiles,
    face,
    sheet,
    sweep,
    blade,
    // One buffer for each later mesh.
    batches,
    // Plain geometry, for parts that become the skin of a figure.
    raw: () => [...batches.values()],
    in: (name: string) => (group = name),
    // Small details that are only drawn nearby.
    near(draw: () => void) {
      const before = fine;
      fine = true;
      draw();
      fine = before;
    },
  };
}
export type Clay = ReturnType<typeof clay>;
