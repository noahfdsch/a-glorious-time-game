import assert from "node:assert/strict";
import test from "node:test";
import { clear, covers, glide, reach } from "../src/camera.ts";
import { ground } from "../src/land.ts";
import { sites } from "../src/sites.ts";

const world = sites([], true);
const cover = covers(world, world.overhead);
const pitch = 0.29,
  max = 4.1;
const far = (p, yaw) =>
  clear(p, yaw, pitch, world.cameraBlocks, cover(p), max, ground(p.x, p.z));

test("Nothing around: the camera keeps its distance", () => {
  const { wall, wish } = clear({ x: 0, z: 0 }, 0, pitch, [], [], max, 0);
  assert.equal(wall, max);
  assert.equal(wish, max);
});

test("A canopy behind her pulls the camera in front of it", () => {
  // In the lane with the shawarma right behind her, then the other way round.
  const p = { x: 1.6, z: 95 };
  assert.ok(far(p, -Math.PI / 2).wish < 2.2);
  assert.ok(far(p, Math.PI / 2).wish > 3);
});

test("A pole does not pull the camera in unless it would stand inside", () => {
  const pole = (z) => ({
    at: [0, 1.5, z],
    half: [0.06, 1.5, 0.06],
    round: false,
    thin: true,
  });
  assert.equal(reach([0, 1.24, 0], 0, 0, [pole(-2)], max), max);
  assert.ok(reach([0, 1.24, 0], 0, 0, [pole(-max)], max) < max);
});

test("In quickly, out slowly, and never through a wall", () => {
  let d = max;
  d = glide(d, { wall: max, wish: 2 }, 1 / 60);
  assert.ok(d < max && d > 3, "no jump");
  for (let i = 0; i < 20; i++) d = glide(d, { wall: max, wish: 2 }, 1 / 60);
  assert.ok(d < 2.1);
  const back = glide(d, { wall: max, wish: max }, 1 / 60);
  assert.ok(back > d && back - d < 0.15);
  assert.equal(glide(max, { wall: 1.3, wish: 1.1 }, 1 / 60), 1.3);
});

test("Turning on the spot at the market moves the camera without jerks", () => {
  for (const p of [
    { x: -1.5, z: 95 },
    { x: 1.6, z: 97 },
    { x: 3.65, z: 86 },
  ]) {
    let d = far(p, 0).wish,
      yaw = 0;
    for (let i = 0; i < 600; i++) {
      yaw += (Math.PI * 2) / 600;
      const goal = far(p, yaw),
        next = glide(d, goal, 1 / 60);
      if (next < goal.wall - 1e-6)
        assert.ok(Math.abs(next - d) < 0.7, `${yaw} ${d} ${next}`);
      d = next;
    }
  }
});
