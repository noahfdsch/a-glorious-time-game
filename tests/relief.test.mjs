import test from "node:test";
import assert from "node:assert/strict";
import { relief, steady } from "../src/relief.ts";

// Plays for a while on a computer whose speed depends on the sharpness.
function play(fps, seconds = 90) {
  const levels = [],
    net = steady((l) => levels.push(l));
  for (let t = 0; t < seconds;) {
    const dt = 1 / fps(net.level());
    net.update(dt);
    t += dt;
  }
  return { levels, level: net.level() };
}

test("A fast computer keeps the sharp picture", () => {
  assert.deepEqual(play(() => 60).levels, []);
});
test("A slow graphics card gets a coarser picture until it runs well", () => {
  const { level } = play((l) => 25 * l * l);
  assert.equal(level, 1.25);
  assert.ok(play((l) => 8 * l * l).level <= relief.most);
});
test("Where coarser does not help the picture gets sharp again", () => {
  assert.equal(play(() => 20).level, 1);
});
test("A pause in the background does not count", () => {
  const net = steady(() => assert.fail("no change"));
  for (let i = 0; i < 3000; i++) net.update(i % 100 ? 1 / 60 : 30);
});
