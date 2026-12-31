import test from "node:test";
import assert from "node:assert/strict";
import { companion } from "../src/companion.ts";
import { airOf } from "../src/air.ts";

const greet = (blocks = []) => {
  const player = { x: 30, z: 40 },
    dog = companion(blocks);
  dog.reset({ x: 31, z: 40 });
  const step = (facing = 0) => dog.update(player, facing, false, 1 / 30);
  for (let i = 0; i < 30; i++) step();
  return { player, dog, step };
};

test("Petting comes to an end and walking on ends it earlier", () => {
  const { player, dog, step } = greet();
  assert.ok(dog.command("pet", player, 0));
  let pose,
    petted = 0;
  for (let i = 0; i < 30 * 10; i++) {
    pose = step();
    if (pose.trick?.kind === "pet") petted++;
  }
  assert.ok(petted > 30 * 5);
  assert.equal(pose.trick, undefined);
  assert.ok(dog.command("pet", player, 0));
  assert.equal(step().trick?.kind, "pet");
  assert.equal(dog.update(player, 0, true, 1 / 30).trick, undefined);
});
test("What floats through the air fits the place", () => {
  assert.equal(airOf("Düsseldorf", 0), "petals");
  assert.equal(airOf("Düsseldorf", 1), "fireflies");
  assert.equal(airOf("Phong Nha", 1), undefined);
  assert.equal(airOf("Wiesenhaus", 0), undefined);
});
