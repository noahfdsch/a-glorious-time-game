import test from "node:test";
import assert from "node:assert/strict";
import { companion, joy, paths, stall } from "../src/companion.ts";

const blocks = [
  { ...stall, w: 1.35, d: 2.7, base: 0 },
  { x: -2.7, z: 6, w: 2.1, d: 1.9, base: 0 },
];
for (const x of [1, 7]) blocks.push({ x, z: 13, w: 0.25, d: 6, base: 0 });
for (const x of [2, 6])
  for (const z of [10, 16]) blocks.push({ x, z, w: 2, d: 0.28, base: 0 });

function course(hz = 60) {
  const dog = companion(blocks);
  const map = paths(blocks);
  const player = { x: 0, z: 0 };
  const states = new Set();
  let last = { x: 4, z: 10.9 },
    facing = 0;
  function run(seconds, dx = 0, dz = 0) {
    let pose;
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      player.x += (dx * 4) / hz;
      player.z += (dz * 4) / hz;
      if (dx || dz) facing = Math.atan2(dx, dz);
      pose = dog.update(player, facing, !!(dx || dz), 1 / hz);
      states.add(pose.state);
      const { x, z } = pose.position;
      assert.ok(map.clear(last, pose.position));
      assert.ok(Math.hypot(x - last.x, z - last.z) <= 6.61 / hz);
      last = { x, z };
    }
    return pose;
  }
  return { run, states, dog, player };
}
test("Greeting ends beside the player and reset restarts it", () => {
  const { run, states, dog } = course();
  const pose = run(4);
  assert.ok(states.has("Niesen"));
  assert.equal(pose.state, "Warten");
  assert.ok(Math.abs(pose.position.x - 1.12) < 0.1);
  dog.reset();
  assert.equal(dog.update({ x: 0, z: 0 }, 0, false, 0.016).state, "Begrüßung");
});
test("Sniff once, return, then stay beside a stationary player", () => {
  const { run, states } = course();
  run(4);
  run(3, 0, 1);
  assert.equal(run(0.6).state, "Schnüffeln");
  assert.equal(run(3).state, "Warten");
  states.clear();
  run(5);
  assert.deepEqual([...states], ["Warten"]);
});
test("Joining George at the counter leaves room for both to explore", () => {
  for (const hz of [15, 30, 60]) {
    const { run, player } = course(hz);
    run(4);
    assert.equal(run(3, 0, 1).state, "Schnüffeln");
    run(0.5, -1);
    const beside = run(0.5);
    assert.equal(beside.state, "Schnüffeln");
    const { x, z } = beside.position;
    assert.ok(Math.hypot(x - player.x, z - player.z) > 0.8);
    assert.equal(run(3).state, "Warten");
  }
});
test("Ignoring the stall is possible even on immediate departure", () => {
  const { run, states } = course(30);
  let sniffFrames = 0;
  for (let frame = 0; frame < 5 * 30; frame++) {
    const pose = run(1 / 30, 0, 1);
    if (pose.state === "Schnüffeln") sniffFrames++;
    if (frame === 89) assert.equal(pose.state, "Schnüffeln");
  }
  assert.ok(sniffFrames >= 1.6 * 30 && sniffFrames <= 1.7 * 30);
  const { position } = run(2, 0, 1);
  assert.ok(Math.abs(position.z - 28) < 0.6);
  assert.ok(Math.abs(Math.abs(position.x) - 1.12) < 0.1);
  states.clear();
  run(4, 0, -1);
  assert.equal(run(0.8).state, "Schnüffeln");
});
test("Turning home mid-sniff leaves the return route open", () => {
  for (const hz of [15, 30, 60]) {
    const { run, player } = course(hz);
    run(4);
    assert.equal(run(3, 0, 1).state, "Schnüffeln");
    const home = run(3, 0, -1);
    assert.ok(Math.abs(player.z) < 0.01);
    assert.notEqual(home.state, "Schnüffeln");
    const settled = run(1.5);
    assert.equal(settled.state, "Warten");
    assert.ok(Math.hypot(settled.position.x, settled.position.z) < 1.4);
  }
});
test("Repeated doorway crossings in both directions", () => {
  for (const hz of [15, 60]) {
    const { run } = course(hz);
    run(4);
    run(1, 1);
    run(2, 0, 1);
    for (let i = 0; i < 5; i++) {
      run(3, 0, 1);
      assert.ok(run(0.8).position.z > 19);
      run(3, 0, -1);
      assert.ok(run(0.8).position.z < 9);
    }
  }
});
test("A blocked route bends around the rock", () => {
  const map = paths(blocks);
  let p = { x: -2.7, z: 3 };
  const goal = { x: -2.7, z: 9 };
  assert.ok(!map.clear(p, goal));
  for (let i = 0; i < 4 && p !== goal; i++) {
    const next = map.next(p, goal);
    assert.ok(map.clear(p, next));
    p = next;
  }
  assert.equal(p, goal);
});

test("George comes to the player, performs a command and stays until they walk", () => {
  for (const kind of ["paw", "down", "out"]) {
    const { run, dog, player } = course();
    assert.equal(
      dog.command(kind, player, 0),
      false,
      "no command before the greeting",
    );
    run(4);
    assert.equal(dog.command(kind, player, 0), true);
    let pose = run(2.5);
    assert.equal(pose.trick?.kind, kind);
    assert.ok(pose.trick.t > 0.4);
    const gap = Math.hypot(
      pose.position.x - player.x,
      pose.position.z - player.z,
    );
    assert.ok(gap > 0.9 && gap < 1.35, "distance " + gap);
    pose = run(0.2, 0, -1);
    assert.equal(pose.trick, undefined);
  }
});
test("Every command ends on its own", () => {
  for (const kind of ["paw", "down", "out"]) {
    const { run, dog, player } = course();
    run(4);
    dog.command(kind, player, 1);
    assert.equal(run(13).trick, undefined);
  }
});
test("Joy contains several barks and even more sneezes, never both at once", () => {
  let barks = 0,
    sneezes = 0,
    before = joy(0);
  for (let t = 0; t < 8; t += 0.01) {
    const now = joy(t);
    assert.ok(!(now.bark && now.sneeze), "at " + t);
    if (now.bark && !before.bark) barks++;
    if (now.sneeze && !before.sneeze) sneezes++;
    before = now;
  }
  assert.ok(barks >= 3 && sneezes >= barks);
});
