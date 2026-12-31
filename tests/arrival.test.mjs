import test from "node:test";
import assert from "node:assert/strict";
import {
  arrival,
  arrived,
  closetPlace,
  closetSpot,
  standing,
} from "../src/arrival.ts";
import { bicyclePost, sites } from "../src/sites.ts";
import { home } from "../src/land.ts";

const { blocks } = sites();
const closet = {
  x: closetPlace.x,
  z: closetPlace.z,
  w: closetPlace.depth,
  d: closetPlace.width,
  base: 0,
};
const free = (p, list) =>
  list.every(
    (b) =>
      b.base >= 1.8 ||
      Math.abs(p.x - b.x) >= b.w / 2 + 0.32 ||
      Math.abs(p.z - b.z) >= b.d / 2 + 0.32,
  );

test("The figure walks to the wardrobe on a free path inside the house", () => {
  let last = arrival(0).position;
  for (let t = 0; t <= arrived; t += 0.02) {
    const { position: p, speed } = arrival(t);
    assert.ok(free(p, [...blocks, closet]), `blocked at ${p.x}, ${p.z}`);
    assert.ok(p.x > home.west && p.x < home.east);
    assert.ok(p.z > home.south && p.z < home.north);
    // No jump and never back.
    assert.ok(p.x <= last.x + 1e-9 && last.x - p.x < 0.05);
    assert.ok(speed >= 0);
    last = p;
  }
  assert.ok(Math.hypot(last.x - closetSpot.x, last.z - closetSpot.z) < 1e-6);
});
test("The doors open only at the wardrobe, then the figure turns", () => {
  assert.equal(arrival(standing - 0.31).doors, 0);
  assert.equal(arrival(standing - 0.31).reach, 0);
  assert.equal(arrival(standing).speed, 0);
  assert.equal(arrival(standing).turned, 0);
  assert.equal(arrival(arrived).doors, 1);
  assert.equal(arrival(arrived).turned, 1);
});
test("The wardrobe keeps clear of the furniture", () => {
  for (const b of blocks)
    if (b.w > 0.3 && b.d > 0.3)
      assert.ok(
        Math.abs(closet.x - b.x) > (closet.w + b.w) / 2 ||
          Math.abs(closet.z - b.z) > (closet.d + b.d) / 2,
      );
});
test("The bicycle obstacle stands at its post", () => {
  assert.ok(
    blocks.some(
      (b) =>
        Math.abs(b.x - bicyclePost.x) < 0.1 &&
        Math.abs(b.z - bicyclePost.z) < 0.2 &&
        b.w > 1.5,
    ),
  );
});
