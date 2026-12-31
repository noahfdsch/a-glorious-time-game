import { dice, type Clay, type P3 } from "./clay";
import { bank } from "./land";

const wood = ["e6c48f", "dfba82", "ebcd9d"],
  paints = ["2f8f8a", "e2a13a", "cf6146", "f1e3c6", "3d6c8f"];
// Route colours. The first two alternate along the line that the player climbs.
const routes = ["ffd23f", "18a7a0", "ff5d73", "f7f3ea", "7c5cd6", "57b84a"];
const front = 109.72;
type Hold = "jug" | "sloper" | "pinch" | "crimp" | "pocket";

export function boulderWall(c: Clay) {
  const low = bank(0, 110) - 0.1,
    high = bank(0, 114) - 0.05,
    size = high - low;
  const rand = dice(0, 110, 3);
  const cols = 14,
    rows = 7;
  // Bent plywood. Flat behind the climbing line and at walking height.
  const nodes = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i): P3 => {
      const x = -13.45 + (i / cols) * 26.9,
        t = j / rows;
      const free = Math.min(1, Math.max(0, (Math.abs(x) - 1.7) / 1.6));
      const out =
        free *
        (j === rows ? 0.12 : j < 2 ? rand() * 0.14 : 0.1 + rand() * 0.72);
      const shift = i && i < cols && j && j < rows ? (rand() - 0.5) * 0.7 : 0;
      return [x + shift * free, low + t * size, front - out];
    }),
  );
  const tones = Array.from({ length: rows * cols }, (_, k) => {
    const j = Math.floor(k / cols),
      i = k % cols;
    // Painted fields drift diagonally across the birch boards.
    const field = Math.sin(i * 0.83 + j * 1.1) + Math.sin(i * 0.41 - j * 0.9);
    if (field > 0.95) return paints[0];
    if (field < -1.05) return paints[2];
    if (Math.abs(field) < 0.16) return paints[1];
    return wood[Math.floor(rand() * 3)];
  });
  c.sheet(
    nodes,
    (i, j) => [tones[j * cols + i], 1.16],
    () => [0, 0, -1],
    true,
  );
  // Depth of the bent wall at a point, following the same two triangles.
  function face(x: number, y: number) {
    const v = Math.min(rows - 0.001, Math.max(0, ((y - low) / size) * rows)),
      j = Math.floor(v),
      t = v - j;
    const edge = (i: number) =>
      nodes[j][i][0] * (1 - t) + nodes[j + 1][i][0] * t;
    let i = 0;
    while (i < cols - 1 && edge(i + 1) < x) i++;
    const s = Math.min(1, Math.max(0, (x - edge(i)) / (edge(i + 1) - edge(i))));
    const a = nodes[j][i][2],
      b = nodes[j][i + 1][2],
      d = nodes[j + 1][i][2],
      e = nodes[j + 1][i + 1][2];
    if ((i + j) % 2)
      return s > t
        ? a + (b - a) * s + (e - b) * t
        : a + (d - a) * t + (e - d) * s;
    return s + t < 1
      ? a + (b - a) * s + (d - a) * t
      : e + (d - e) * (1 - s) + (b - e) * (1 - t);
  }
  // Seams, screw holes and chalk are only visible up close.
  c.near(() => {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i <= cols; i++) {
        const lift = (p: P3): P3 => [p[0], p[1], p[2] - 0.008];
        c.beam("8a6644", lift(nodes[j][i]), lift(nodes[j + 1][i]), 0.035, 0.02);
        if (i < cols && j)
          c.beam(
            "8a6644",
            lift(nodes[j][i]),
            lift(nodes[j][i + 1]),
            0.02,
            0.035,
          );
      }
    for (let y = low + 0.35; y < high - 0.2; y += 0.42)
      for (let x = -13.1; x < 13.2; x += 0.42) {
        const z = face(x, y) - 0.012,
          r = 0.022;
        c.face(
          "4a3527",
          [
            [x - r, y, z],
            [x, y - r, z],
            [x + r, y, z],
            [x, y + r, z],
          ],
          [0, 0, -1],
        );
      }
  });
  // Large bolted volumes: pyramids and wedges.
  const volumes: [number, number, number, number, string][] = [
    [-11.2, 3.2, 1.5, 0.75, paints[1]],
    [-8.4, 6.6, 1.9, 0.95, paints[3]],
    [-5.3, 4.1, 1.35, 0.7, paints[4]],
    [-3.7, 8.9, 1.45, 0.85, paints[1]],
    [3.6, 5.2, 1.4, 0.75, paints[2]],
    [5.9, 8.3, 1.9, 0.95, paints[4]],
    [8.6, 4.1, 1.7, 0.85, paints[3]],
    [11.3, 7.2, 1.5, 0.8, paints[1]],
    [-11.4, 9.4, 1.3, 0.7, paints[0]],
    [10.6, 10, 1.3, 0.7, paints[2]],
    [-6.6, 10.4, 1.1, 0.6, paints[2]],
  ];
  const bumps: { x: number; y: number; r: number; out: number }[] = [];
  volumes.forEach(([x, h, r, out, color], k) => {
    const y = low + h,
      sides = 3 + (k % 3),
      turn = rand() * 6.3;
    const ring = Array.from({ length: sides }, (_, i): P3 => {
      const a = turn + (i / sides) * Math.PI * 2;
      const u = x + Math.cos(a) * r,
        v = Math.min(high - 0.1, y + Math.sin(a) * r);
      return [u, v, face(u, v)];
    });
    // An even base in front of the bent boards, with sides back to the wall.
    const base = Math.min(face(x, y), ...ring.map((p) => p[2])) - 0.03;
    for (const p of ring) p[2] = base;
    const top: P3 = [
      x + (rand() - 0.5) * 0.4 * r,
      y - 0.2 * r,
      base - out * 0.8,
    ];
    bumps.push({ x, y, r, out });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % sides];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        w = [top[0] - a[0], top[1] - a[1], top[2] - a[2]];
      let n: P3 = [
        u[1] * w[2] - u[2] * w[1],
        u[2] * w[0] - u[0] * w[2],
        u[0] * w[1] - u[1] * w[0],
      ];
      if (n[2] > 0) n = [-n[0], -n[1], -n[2]];
      c.face(color, [a, b, top], n);
      c.face(
        color,
        [a, b, [b[0], b[1], front], [a[0], a[1], front]],
        [b[1] - a[1], a[0] - b[0], 0],
      );
    });
  });
  const depth = (x: number, y: number) => {
    let z = face(x, y);
    for (const b of bumps) {
      const d = Math.hypot(x - b.x, y - b.y) / (b.r * 0.62);
      if (d < 1) z = Math.min(z, face(b.x, b.y) - b.out * (1 - d) * 0.95);
    }
    return z;
  };
  function hold(color: string, x: number, y: number, type: Hold, s = 1) {
    const z = depth(x, y);
    const roll = (rand() - 0.5) * 0.7;
    if (type === "jug") {
      // Incut bucket: a full lip with a dark pocket above it.
      c.ball(color, x, y, z - 0.07, 0.56 * s, 0.34 * s, 0.4 * s, {
        roll,
        lump: 0.1,
        sides: 14,
        rings: 9,
      });
      c.ball("4a3527", x, y + 0.12 * s, z - 0.12, 0.34 * s, 0.1 * s, 0.24 * s);
      c.ball(color, x, y - 0.04 * s, z - 0.2, 0.44 * s, 0.17 * s, 0.17 * s, {
        roll,
      });
    } else if (type === "sloper")
      c.ball(color, x, y, z, 0.78 * s, 0.66 * s, 0.52 * s, {
        roll,
        sides: 18,
        rings: 11,
      });
    else if (type === "pinch")
      for (const k of [-1, 1])
        c.ball(
          color,
          x + k * 0.05,
          y + k * 0.13 * s,
          z - 0.05,
          0.24 * s,
          0.4 * s,
          0.34 * s,
          {
            roll: roll + 0.3,
            sides: 12,
          },
        );
    else if (type === "crimp")
      c.box(color, x, y, z - 0.06, 0.52 * s, 0.13 * s, 0.2, { roll });
    else {
      c.ball(color, x, y, z, 0.5 * s, 0.5 * s, 0.36 * s, { sides: 14 });
      c.ball("4a3527", x, y + 0.02, z - 0.13 * s, 0.2 * s, 0.17 * s, 0.14 * s);
    }
    c.near(() => {
      c.ball("5a5450", x + 0.02, y - 0.02, z - 0.28 * s, 0.05, 0.05, 0.03);
      // A breath of chalk around the grip.
      for (let k = 0; k < 3; k++) {
        const u = x + (rand() - 0.5) * 0.6,
          v = y + 0.14 + rand() * 0.24,
          r = 0.05 + rand() * 0.07;
        c.face(
          "f6eedd",
          Array.from({ length: 7 }, (_, i): P3 => {
            const a = (i / 7) * 6.283;
            const p = u + Math.cos(a) * r,
              q = v + Math.sin(a) * r * 0.6;
            return [p, q, face(p, q) - 0.015];
          }),
          [0, 0, -1],
        );
      }
    });
  }
  // The line under the player's hands keeps its spacing.
  for (let i = 0; i < 11; i++)
    hold(
      routes[i % 2],
      i % 2 ? 0.42 : -0.42,
      bank(0, 110) + 1.12 + i * 1.02,
      i % 3 ? "jug" : "sloper",
      0.92,
    );
  // Further problems wander up the wall, one colour each.
  const types: Hold[] = ["jug", "sloper", "pinch", "crimp", "pocket"];
  [-12.2, -9.8, -7.4, -4.9, -2.6, 2.7, 4.8, 7.3, 9.7, 12.1].forEach((x, k) => {
    const color = routes[(k * 5 + 2) % 6];
    let u = x;
    for (let y = low + 0.75; y < high - 0.5; y += 0.68 + rand() * 0.42) {
      u += (rand() - 0.5) * 1.5;
      u = Math.max(x - 1.3, Math.min(x + 1.3, u));
      if (Math.abs(u) < 1.35) u = Math.sign(x) * 1.5;
      u = Math.max(-13, Math.min(13, u));
      hold(color, u, y, types[Math.floor(rand() * 5)], 0.8 + rand() * 0.45);
    }
    // Start tag in the colour of the route.
    c.box(
      "fff6dd",
      x + 0.55,
      low + 1.05,
      face(x + 0.55, low + 1.05) - 0.02,
      0.32,
      0.4,
      0.03,
    );
    c.box(
      color,
      x + 0.55,
      low + 1.1,
      face(x + 0.55, low + 1.05) - 0.04,
      0.22,
      0.2,
      0.03,
    );
  });
  // Timber frame, a light rail on top and crash mats below.
  for (const s of [-1, 1])
    c.box("6d3f29", s * 13.55, low + size / 2, 109.62, 0.3, size + 0.4, 0.5);
  c.box("6d3f29", 0, high + 0.02, 109.72, 27.4, 0.26, 0.34);
  for (let i = 0; i < 9; i++) {
    const x = -12 + i * 3;
    const y = bank(x, 108.7);
    c.box(i % 2 ? "2f7f86" : "3b98a0", x, y + 0.04, 108.72, 2.95, 0.12, 1.9, {
      soft: 0.04,
    });
    c.box("f1e3c6", x, y + 0.105, 107.92, 2.6, 0.015, 0.09, { soft: 0 });
    c.box("e2a13a", x, y + 0.105, 108.02, 2.6, 0.015, 0.05, { soft: 0 });
  }
  // Ivy only at both ends, so the wall stays readable.
  for (let i = 0; i < 20; i++) {
    const x = (i % 2 ? 1 : -1) * (12.2 + rand() * 1.4),
      n = 3 + Math.floor(rand() * 7);
    for (let j = 0; j < n; j++) {
      const s = 0.5 - j * 0.035;
      c.ball(
        ["459352", "6aae47", "5c9c46"][Math.floor(rand() * 3)],
        x + Math.sin(j + i) * 0.12,
        high + 0.15 - j * 0.33,
        109.45,
        s,
        s,
        s * 0.7,
      );
    }
  }
}
