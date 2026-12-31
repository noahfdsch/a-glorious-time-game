import type { Scene } from "@babylonjs/core/scene";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { assemble } from "./assemble";
import { closetPlace as at } from "./arrival";
import { bank } from "./land";

const walnut = "7a4830",
  dark = "4b2d23",
  oak = "b27a4b",
  inner = "93603f",
  teal = "2f7a71",
  brass = "e8b05d",
  mirror = "bcd9dc";

// Wardrobe on the west wall of the living room. Its front looks along local z.
export function closet(scene: Scene) {
  const { width: w, height: h, depth: d } = at;
  const root = new TransformNode("Kleiderschrank", scene);
  root.position.set(at.x, bank(7, 14) + 0.03, at.z);
  root.rotation.y = Math.PI / 2;
  assemble(
    scene,
    "Schrank",
    (c) => {
      const soft = { soft: 0.02 };
      c.box(dark, 0, 0.07, 0, w - 0.06, 0.14, d - 0.08, soft);
      c.box(inner, 0, h / 2, -d / 2 + 0.03, w - 0.04, h - 0.1, 0.05, soft);
      for (const s of [-1, 1])
        c.box(walnut, s * (w / 2 - 0.035), h / 2, 0, 0.07, h - 0.1, d, soft);
      c.box(oak, 0, 0.17, 0, w - 0.08, 0.06, d - 0.02, soft);
      c.box(walnut, 0, h - 0.06, 0.02, w + 0.14, 0.12, d + 0.12, {
        soft: 0.04,
      });
      c.box(oak, 0, h + 0.03, 0.02, w + 0.04, 0.07, d + 0.04, { soft: 0.03 });
      // The sun of the front door returns on the crown.
      c.ball(brass, 0, h + 0.13, d / 2 - 0.02, 0.26, 0.26, 0.06, {
        sides: 18,
        rings: 10,
      });
      // Shelf for folded knitwear above the rail.
      c.box(oak, 0, h - 0.42, -0.01, w - 0.12, 0.045, d - 0.1, soft);
      const wool = ["d6604a", "f1e3cb", "6f9a86", "efab40", "4a6f9c", "e59aa8"];
      for (let i = 0; i < 4; i++)
        for (let k = 0; k < 3; k++)
          c.box(
            wool[(i * 2 + k) % 6],
            -0.63 + i * 0.42,
            h - 0.355 + k * 0.07,
            0,
            0.33,
            0.066,
            0.34,
            { soft: 0.03 },
          );
      const rail = h - 0.54;
      c.beam(brass, [-w / 2 + 0.06, rail, 0], [w / 2 - 0.06, rail, 0], 0.03);
      const cloth = [
        ["f1e3cb", 0.78],
        ["efab40", 0.7],
        ["d6604a", 1.02],
        ["4a6f9c", 0.74],
        ["6f9a86", 1.08],
        ["e59aa8", 0.98],
        ["3a3a42", 0.8],
        ["b4562f", 0.7],
        ["d9c39a", 1.04],
      ] as const;
      cloth.forEach(([color, long], i) => {
        const x = -0.7 + i * 0.175,
          yaw = 0.95 + 0.12 * Math.sin(i * 2.1);
        c.beam(dark, [x, rail + 0.01, 0], [x, rail - 0.1, 0], 0.012);
        c.box(color, x, rail - 0.13, 0, 0.36, 0.08, 0.09, { soft: 0.04, yaw });
        c.box(color, x, rail - 0.13 - long / 2, 0, 0.32, long, 0.08, {
          soft: 0.04,
          yaw,
        });
      });
      // Shoes on the floor.
      ["f7f1e6", "8a4a2c", "c9566b", "3a3a42"].forEach((color, i) => {
        for (const s of [-1, 1])
          c.ball(
            color,
            -0.6 + i * 0.4 + s * 0.075,
            0.26,
            0.08,
            0.12,
            0.12,
            0.28,
            { sides: 12, rings: 8 },
          );
      });
    },
    root,
  );
  const wide = w / 2 - 0.012;
  const doors = ([-1, 1] as const).map((s) => {
    const door = assemble(
      scene,
      "Schranktür",
      (c) => {
        const x = -s * (wide / 2),
          tall = h - 0.28,
          y = 0.16 + tall / 2;
        c.box(walnut, x, y, 0.025, wide, tall, 0.05, { soft: 0.015 });
        for (const [low, high] of [
          [0.24, 1.0],
          [1.1, h - 0.2],
        ]) {
          const mid = (low + high) / 2;
          c.box(oak, x, mid, 0.052, wide - 0.14, high - low, 0.02, {
            soft: 0.015,
          });
          c.box(teal, x, mid, 0.064, wide - 0.24, high - low - 0.1, 0.02, {
            soft: 0.015,
          });
        }
        c.beam(
          brass,
          [-s * (wide - 0.07), 1.0, 0.1],
          [-s * (wide - 0.07), 1.26, 0.1],
          0.035,
        );
        // Mirror on the inside.
        c.box(oak, x, 1.14, -0.006, wide - 0.2, 1.56, 0.015, { soft: 0 });
        c.box(mirror, x, 1.14, -0.016, wide - 0.28, 1.48, 0.012, { soft: 0 });
      },
      root,
    ).root;
    door.position.set(s * (w / 2), 0, d / 2);
    return { door, s };
  });
  return {
    meshes: root.getChildMeshes(),
    block: { x: at.x, z: at.z, w: d, d: w, h, base: 0 },
    // 0 is closed, 1 is wide open.
    open(amount: number) {
      for (const { door, s } of doors) door.rotation.y = s * 1.95 * amount;
    },
  };
}
