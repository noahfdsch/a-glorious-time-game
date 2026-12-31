import type { Scene } from "@babylonjs/core/scene";
import { assemble } from "./assemble";
import type { P3 } from "./clay";

const yellow = "ffca1f",
  deep = "eda90e",
  orange = "ec6a2c",
  rubber = "3c4348";
// Yellow rubber raft on the footprint of the former block. The floor stays at 0.52.
export function dinghy(scene: Scene) {
  return assemble(scene, "Boot", (c) => {
    const tube = 0.27;
    // Rounded stern, pointed bow that rises out of the water. t runs once around.
    const rim = (t: number): P3 => {
      const a = t * Math.PI * 2 - Math.PI / 2,
        cos = Math.cos(a),
        sin = Math.sin(a);
      const z = sin > 0 ? 0.3 + 2.25 * sin ** 0.86 : 0.3 - 2.2 * (-sin) ** 0.5;
      const x =
        Math.sign(cos) *
        1.0 *
        (sin > 0 ? Math.abs(cos) ** 0.62 : Math.abs(cos) ** 0.42);
      const rise = Math.max(0, (z - 1.15) / 1.4);
      return [x, 0.5 + 0.42 * rise ** 1.8, z];
    };
    // Even spacing along the rim keeps seams and ropes regular.
    const steps = 400,
      lengths = [0];
    for (let i = 1; i <= steps; i++) {
      const a = rim((i - 1) / steps),
        b = rim(i / steps);
      lengths.push(
        lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      );
    }
    const at = (t: number): P3 => {
      const goal = (((t % 1) + 1) % 1) * lengths[steps];
      let i = 1;
      while (i < steps && lengths[i] < goal) i++;
      const f = (goal - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
      const a = rim((i - 1) / steps),
        b = rim(i / steps);
      return [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * f) as P3;
    };
    c.sweep(
      at,
      (t) => {
        // The chambers bulge a little between the welded seams.
        const k = tube * (0.972 + 0.028 * Math.abs(Math.sin(t * Math.PI * 12)));
        return [k, k];
      },
      (t, a) => {
        const seam = Math.abs(((t * 12 + 0.5) % 1) - 0.5) < 0.05;
        return [seam ? deep : yellow, 1 + 0.04 * Math.cos(a)];
      },
      { ref: [0, 1, 0], rings: 96, sides: 18 },
    );
    const outward = (t: number): P3 => {
      const a = at(t - 0.01),
        b = at(t + 0.01),
        l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const p = at(t);
      let n: P3 = [(b[2] - a[2]) / l, 0, -(b[0] - a[0]) / l];
      if (n[0] * p[0] + n[2] * (p[2] - 0.2) < 0) n = [-n[0], 0, -n[2]];
      return n;
    };
    const beside = (t: number, out: number, up: number): P3 => {
      const p = at(t),
        n = outward(t);
      return [p[0] + n[0] * out, p[1] + up, p[2] + n[2] * out];
    };
    // Dark wear strip, safety line in loops and patches holding it.
    c.sweep(
      (t) => beside(t, tube + 0.004, -0.02),
      () => [0.045, 0.02],
      () => [rubber, 1],
      { ref: [0, 1, 0], rings: 96, sides: 8 },
    );
    const loops = 14;
    c.sweep(
      (t) =>
        beside(
          t,
          tube * 0.86 + 0.05,
          0.19 - 0.085 * Math.abs(Math.sin(t * Math.PI * loops)),
        ),
      () => [0.02, 0.02],
      (t) => [Math.floor(t * loops * 10) % 2 ? "f7f1e2" : "d9d0bb", 1],
      { ref: [0, 1, 0], rings: loops * 10, sides: 6 },
    );
    for (let i = 0; i < loops; i++) {
      const p = beside(i / loops, tube * 0.86, 0.17);
      c.ball(orange, ...p, 0.17, 0.12, 0.17);
      c.ball(
        rubber,
        ...beside(i / loops, tube * 0.86 + 0.05, 0.19),
        0.07,
        0.07,
        0.07,
      );
    }
    // Inflated floor with ribs between two seat tubes.
    c.box("4a5a61", 0, 0.4, 0.05, 1.5, 0.12, 3.6, { soft: 0.05 });
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.215,
        long = i === 0 || i === 6 ? 3.3 : 3.75;
      c.sweep(
        (t) => [x, 0.455, 0.1 + (t - 0.5) * long],
        (t) => {
          const k = Math.max(0.02, 1 - Math.abs(2 * t - 1) ** 14) ** 0.5;
          return [0.112 * k, 0.062 * k];
        },
        () => [i % 2 ? "61747c" : "6d828a", 1],
        { rings: 14, sides: 10 },
      );
    }
    for (const z of [-0.78, 1.42])
      c.sweep(
        (t) => [(t - 0.5) * 1.62, 0.67, z],
        (t) => {
          const k = 0.2 * Math.max(0.05, 1 - Math.abs(2 * t - 1) ** 10) ** 0.5;
          return [k, k];
        },
        (t) => [Math.abs(t - 0.5) < 0.09 ? orange : yellow, 1],
        { ref: [0, 1, 0], rings: 22, sides: 14 },
      );
    // Grab handles, valves, bow patch and ring.
    for (const s of [-1, 1]) {
      for (const z of [-0.75, 0.75])
        c.sweep(
          (t) => [
            s * 1.0,
            0.755 + 0.085 * Math.sin(Math.PI * t),
            z + (t - 0.5) * 0.36,
          ],
          () => [0.032, 0.022],
          () => [rubber, 1],
          { rings: 10, sides: 7 },
        );
      c.lathe(rubber, s * 0.92, 0.765, -1.35, 0.13, 0.05, 0.13, (t) => [
        1 - 0.25 * t,
        t * 2 - 1,
      ]);
      c.ball("f7f1e2", s * 0.92, 0.795, -1.35, 0.06, 0.03, 0.06);
    }
    c.ball(orange, 0, 1.06, 2.36, 0.4, 0.2, 0.46, { pitch: -0.3 });
    // Small storm lantern at the bow for the cave.
    c.beam(rubber, [0, 1.1, 2.34], [0, 1.24, 2.34], 0.05);
    c.lathe("ffb448", 0, 1.35, 2.34, 0.17, 0.2, 0.17, (t) => [
      0.75 + 0.25 * Math.sin(Math.PI * t),
      t * 2 - 1,
    ]);
    for (const y of [1.24, 1.47])
      c.lathe(rubber, 0, y, 2.34, 0.21, 0.05, 0.21, (t) => [
        1 - 0.3 * t,
        t * 2 - 1,
      ]);
    // Two paddles along the sides, an orange dry bag and a coil of rope.
    for (const s of [-1, 1]) {
      const from: P3 = [s * 0.99, 0.82, -1.5],
        to: P3 = [s * 1.0, 0.85, 0.5];
      c.beam("d8ab6d", from, to, 0.055);
      c.ball(orange, s * 1.0, 0.86, 0.74, 0.24, 0.05, 0.62);
      c.box(rubber, s * 0.99, 0.82, -1.52, 0.16, 0.05, 0.07);
    }
    c.lathe(
      "2f8f8a",
      -0.47,
      0.76,
      -1.42,
      0.44,
      0.5,
      0.44,
      (t) => [
        t > 0.86 ? 1 - (t - 0.86) * 5 : 0.93 + 0.07 * Math.sin(t * 9),
        t * 2 - 1,
      ],
      { sides: 16, rings: 12, soil: 0.5 },
    );
    c.box("f7f1e2", -0.47, 0.76, -1.645, 0.2, 0.16, 0.02, { soft: 0 });
    c.beam(rubber, [-0.57, 1.03, -1.42], [-0.37, 1.03, -1.42], 0.05);
    for (let i = 0; i < 26; i++) {
      const a = i * 0.72,
        r = 0.21 - (i % 9) * 0.01;
      const on = (b: number): P3 => [
        0.42 + Math.cos(b) * r,
        0.56 + Math.floor(i / 9) * 0.05,
        -1.5 + Math.sin(b) * r,
      ];
      c.beam(i % 2 ? "f7f1e2" : "d9d0bb", on(a), on(a + 0.74), 0.05);
    }
  });
}
