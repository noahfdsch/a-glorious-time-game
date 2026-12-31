import test from "node:test";
import assert from "node:assert/strict";
import { blend, walk, start, boom } from "../src/motion.ts";

test("five seconds at 30 and 60 Hz, including diagonals", () => {
  for (const hz of [30, 60])
    for (const x of [0, 1]) {
      const p = start();
      for (let i = 0; i < hz * 5; i++) walk(p, x, 1, -Math.atan(x), 1 / hz, []);
      assert.ok(Math.abs(Math.hypot(p.x, p.z) - 20) < 0.001);
    }
});
test("wall blocks player and boom, open doorway permits passage", () => {
  const p = start();
  const wall = { x: 0, z: 2, w: 3, d: 0.2, h: 3, base: 0 };
  assert.ok(boom(p, Math.PI, 0.2, [wall], 6) < 2);
  walk(p, 0, 1, 0, 1, [wall]);
  assert.ok(p.z < 1.6);
  walk(p, 0, 1, 0, 1, [{ ...wall, base: 2.5 }]);
  assert.ok(p.z > 4);
});
test("light is reversible and bounded", () => {
  assert.deepEqual(
    [0, 16, 21, 26, 34, 21, 0].map(blend),
    [0, 0, 0.5, 1, 1, 0.5, 0],
  );
});
