import test from "node:test";
import assert from "node:assert/strict";
import {
  ground,
  homeLayers,
  homeBlend,
  bank,
  climbPose,
  paddy,
  shoreDistance,
  cave,
  lookout,
  nearLounger,
  nearGlobe,
  skyGlobe,
  mooncove,
  loungerAhead,
  loungers,
  sunrise,
  surface,
  roads,
  stops,
  beachStop,
  farewellPose,
  farewellTime,
  rides,
  ridePose,
  jetty,
  raftFloor,
  region,
  lightAt,
  skyChange,
} from "../src/land.ts";
import { gate, sites, slots, stalls } from "../src/sites.ts";
import { companion, paths } from "../src/companion.ts";
import { walk, boom } from "../src/motion.ts";

const { blocks } = sites();
const map = paths(blocks);
test("George steps off each neighboring lounger and rejoins the player", () => {
  const dog = companion(blocks);
  for (const chair of loungers) {
    const player = { x: chair.x, z: chair.z + 1.25 };
    dog.reset(player);
    dog.leaveChair(chair);
    let prev = { x: chair.x + 0.55, z: chair.otherZ };
    for (let i = 0; i < 180; i++) {
      const pose = dog.update(player, 0, false, 1 / 60);
      const q = pose.position;
      assert.ok(Math.hypot(q.x - prev.x, q.z - prev.z) < 0.13);
      if (i >= 21) assert.ok(map.clear(q, q));
      prev = { ...q };
    }
    assert.ok(Math.hypot(prev.x - player.x, prev.z - player.z) < 1.6);
  }
});
test("Camera stays in front of the climbing holds when facing the market", () => {
  const { cameraBlocks } = sites();
  for (const x of [-10, 0, 10]) {
    const arm = boom(
      { x, z: 108 },
      Math.PI,
      0.29,
      cameraBlocks,
      4.1,
      ground(x, 108),
    );
    assert.ok(arm > 1 && arm < 1.6, String(arm));
  }
});
test("George can take local and wide detours without crossing obstacles", () => {
  for (const [x, z, end] of [
    [0, 105, 120],
    [114, 13, 27],
    [0, 120, 105],
    [114, 27, 13],
  ]) {
    let p = { x, z };
    const goal = { x, z: end };
    for (let i = 0; i < 30 && p !== goal; i++) {
      const step = map.next(p, goal);
      assert.ok(map.clear(p, step));
      p = step;
    }
    assert.equal(p, goal);
  }
});
const stop = (name) => stops.find((s) => s.name === name);
test("The map counts along the journey and keeps every area together", () => {
  const areas = stops.map((s) => s.area);
  const order = areas.filter((a, i) => a !== areas[i - 1]);
  assert.deepEqual(order, [
    "Zuhause",
    "Düsseldorf",
    "Paris",
    "Vietnam",
    "Grüne Mitte",
  ]);
  assert.equal(new Set(stops.map((s) => s.name)).size, 17);
});
test("Crossing the bridge to Ninh Bình keeps the pre-cave sky", () => {
  for (let z = 140; z <= 175; z++) assert.equal(lightAt(92, z), 0.64);
  assert.equal(lightAt(144, 161), 1);
});
test("Only the sky globe opens the panorama and every chair has a matching neighbor", () => {
  assert.ok(nearGlobe(stop("Aussichtspunkt")));
  assert.equal(nearGlobe({ x: lookout.x + 4, z: lookout.z }), false);
  assert.ok(!map.clear(skyGlobe, skyGlobe));
  assert.ok(
    map.clear(stop("Mooncove Coffee"), {
      x: mooncove.x + 1.5,
      z: mooncove.z,
    }),
  );
  for (const a of loungers) {
    const b = loungers.find((c) => c.x === a.x && c.z === a.otherZ);
    assert.equal(b.otherZ, a.z);
    assert.notEqual(a.angle, b.angle);
  }
});

test("Each lounger has a reachable spot to lie down without walking through it", () => {
  for (const chair of loungers) {
    const p = { x: chair.x, z: chair.z + 1.25 };
    assert.ok(map.clear(p, p));
    assert.equal(nearLounger(p), chair);
    walk(p, 0, -1, 0, 0.32, blocks);
    assert.ok(p.z > chair.z + 0.8);
  }
});
test("Loungers offer themselves from some steps away, but only when in view", () => {
  const p = { x: 105.5, z: 18.5 };
  assert.equal(nearLounger(p), undefined);
  const chair = loungerAhead(p, Math.PI / 2);
  assert.ok(loungers.includes(chair));
  assert.equal(loungerAhead(p, -Math.PI / 2), undefined);
  // Mooncove Coffee keeps its own offer.
  const cafe = stop("Mooncove Coffee");
  for (let a = 0; a < 6.28; a += 0.2)
    assert.equal(loungerAhead(cafe, a), undefined);
  // Walking straight there ends beside the chair, from every open side.
  for (const c of loungers)
    for (let a = 0; a < 6.28; a += 0.3) {
      const q = { x: c.x + 7 * Math.cos(a), z: c.z + 7 * Math.sin(a) };
      if (!map.clear(q, q)) continue;
      const yaw = Math.atan2(c.x - q.x, c.z - q.z);
      if (loungerAhead(q, yaw) !== c) continue;
      for (let i = 0; i < 120; i++)
        walk(q, 0, 1, Math.atan2(c.x - q.x, c.z - q.z), 1 / 60, blocks);
      assert.equal(nearLounger(q), c);
    }
});
test("Raft swings past the rock, stays in the channel and settles before the cave", () => {
  const run = Array.from({ length: 1801 }, (_, i) =>
    ridePose(rides[2], i / 60),
  );
  const rough = run.filter((p) => p.x > 54 && p.x < 108);
  assert.ok(rough.some((p) => p.z < 148.5) && rough.some((p) => p.z > 151));
  assert.ok(rough.some((p) => p.yaw > 2.45 && Math.abs(p.roll) > 0.1));
  assert.ok(rough.filter((p) => Math.abs(p.x - 72) < 1).length > 50);
  for (const { z, yaw } of rough)
    assert.ok(
      Math.abs(z - 150) +
        2 * Math.abs(Math.cos(yaw)) +
        1.25 * Math.abs(Math.sin(yaw)) <
        4,
    );
  for (const p of run.filter((p) => p.x >= cave.entry))
    assert.equal(Math.abs(p.roll) + Math.abs(p.bob), 0);
});

test("Boat clears the cave before dusk and sunrise starts on the coastal approach", () => {
  for (let x = cave.entry; x < cave.exit + 4; x += 0.5)
    assert.equal(lightAt(x, 150), 0.64);
  assert.equal(lightAt(cave.exit + 4, 150), 1);
  assert.equal(lightAt(180, 123), 1);
  assert.equal(region(170, 70), "Küstenstraße");
  assert.equal(lightAt(170, 70), sunrise);
  assert.equal(lightAt(114, 19), sunrise);
  assert.ok(ground(lookout.x, lookout.z) > 15);
});

test("Paris sky completes after a crossing even when the player stops", () => {
  const sweep = skyChange();
  const paris = lightAt(0, 114);
  assert.notEqual(paris, lightAt(0, 113));
  assert.equal(paris, lightAt(18, 165));
  for (const mood of [lightAt(0, 72), paris, lightAt(180, 120), paris, 0]) {
    let frame = sweep(mood, 0.1);
    assert.ok(frame.progress < 1);
    for (let i = 0; i < 8; i++) frame = sweep(mood, 0.1);
    assert.equal(frame.progress, 1);
    assert.equal(frame.from, frame.to);
    assert.equal(frame.t, mood);
  }
});

test("George points out a turn, looks back, and accepts a different route", () => {
  const dog = companion(blocks);
  const p = { x: 58, z: 80 };
  dog.reset(p);
  const first = dog.update(p, Math.PI / 2, true, 1 / 60);
  assert.equal(first.state, "Vorauslaufen");
  let pose = first;
  for (let i = 0; i < 90; i++) pose = dog.update(p, Math.PI / 2, false, 1 / 60);
  assert.equal(pose.state, "Zurückblicken");
  const projection =
    (p.x - pose.position.x) * Math.sin(pose.yaw) +
    (p.z - pose.position.z) * Math.cos(pose.yaw);
  assert.ok(projection > 3);
  for (let i = 0; i < 150; i++) {
    p.x -= 4 / 60;
    pose = dog.update(p, -Math.PI / 2, true, 1 / 60);
    assert.notEqual(pose.state, "Vorauslaufen");
  }
  assert.ok(Math.hypot(pose.position.x - p.x, pose.position.z - p.z) < 1.6);
});

test("Each jump point allows a player and George to stand and move", () => {
  const dog = companion(blocks);
  for (const point of stops) {
    assert.ok(map.clear(point, point), point.name);
    dog.reset(point);
    let pose;
    for (let frame = 0; frame < 60; frame++)
      pose = dog.update(point, 0, false, 1 / 60);
    assert.ok(map.clear(pose.position, pose.position), point.name);
  }
});

test("Every marked segment has a clear centerline both ways", () => {
  for (const { points } of roads) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1];
      const [a, b] = points[i];
      for (const sign of [-1, 1]) {
        const pos = sign === 1 ? { x, z } : { x: a, z: b };
        walk(
          pos,
          0,
          sign,
          Math.atan2(a - x, b - z),
          Math.hypot(a - x, b - z) / 4,
          blocks,
        );
        assert.ok(
          Math.hypot(
            pos.x - (sign === 1 ? a : x),
            pos.z - (sign === 1 ? b : z),
          ) < 0.01,
          JSON.stringify(points[i]),
        );
      }
    }
  }
});

test("The 40 m reference lane takes 10 or 16 seconds", () => {
  for (const speed of [4, 2.5]) {
    const pos = { x: 0, z: 22 };
    walk(pos, 0, 1, 0, 40 / speed, blocks, speed);
    assert.ok(Math.abs(pos.z - 62) < 0.001);
  }
});

test("Bridge, boat, boarding points and ride endpoints", () => {
  assert.equal(ground(92, 150) - surface(92, 150), 4);
  for (const [i, ride] of rides.entries()) {
    const start = ridePose(ride, 0);
    const end = ridePose(ride, ride.duration);
    // The scooter itself stands at its start, she gets on from the road.
    const beside =
      ride.name === "Flitzo" ? { x: start.x + 1.4, z: start.z } : start;
    assert.ok(map.clear(beside, beside), ride.name);
    assert.ok(Math.hypot(beside.x - start.x, beside.z - start.z) < 3);
    // The boat stays in the river, she steps off onto the jetty next to it.
    const stop = ride.name === "Boot" ? jetty : end;
    assert.ok(map.clear(stop, stop), ride.name);
    if (ride.name === "Boot") {
      assert.ok(Math.abs(end.z - 150) + 1.3 < 6, "hull in the water");
      assert.ok(Math.hypot(end.x - jetty.x, end.z - jetty.z) < 4);
    }
    assert.equal(
      region(end.x, end.z),
      ["Düsseldorf", "Paris", "Hội An", "Đà Nẵng"][i],
    );
    for (let frame = 0; frame <= ride.duration * 60; frame++) {
      const p = ridePose(ride, frame / 60);
      assert.ok(Number.isFinite(surface(p.x, p.z)));
    }
  }
});

test("Flitzo: smooth ride to the beach, clear of everything on the way", () => {
  const ride = rides.find((r) => r.name === "Flitzo");
  const { blocks } = sites([], true);
  let last = ridePose(ride, 0);
  for (let frame = 1; frame <= ride.duration * 60; frame++) {
    const p = ridePose(ride, frame / 60);
    assert.ok(Math.hypot(p.x - last.x, p.z - last.z) * 60 < 9);
    const turn = Math.atan2(
      Math.sin(p.yaw - last.yaw),
      Math.cos(p.yaw - last.yaw),
    );
    assert.ok(Math.abs(turn) < 0.05 && Math.abs(p.roll) <= 0.3);
    // Leaning to the inside of the bend.
    if (Math.abs(turn) > 0.004) assert.ok(turn * p.roll <= 0);
    if (Math.hypot(p.x - 177.4, p.z - 115) > 3)
      for (const b of blocks)
        assert.ok(
          b.base > 2.2 ||
            Math.abs(p.x - b.x) > b.w / 2 + 0.6 ||
            Math.abs(p.z - b.z) > b.d / 2 + 0.6,
          JSON.stringify([p, b]),
        );
    last = p;
  }
  const route = paths(blocks);
  assert.ok(route.clear(beachStop, beachStop));
  assert.ok(route.clear(beachStop.dog, beachStop.dog));
  assert.equal(region(beachStop.x, beachStop.z), "Đà Nẵng");
  // The ride ends between the first two pairs of loungers.
  const [a, b] = [...new Set(loungers.map((c) => (c.z + c.otherZ) / 2))].sort(
    (x, y) => Math.abs(x - last.z) - Math.abs(y - last.z),
  );
  for (const spot of [last, beachStop])
    assert.ok(
      Math.min(a, b) + 1.9 < spot.z && spot.z < Math.max(a, b) - 1.9,
      JSON.stringify([a, b, spot]),
    );
  // The driver starts where the ride ended and is far away before he returns.
  const from = farewellPose(0),
    gone = farewellPose(farewellTime);
  assert.ok(Math.hypot(from.x - last.x, from.z - last.z) < 0.01);
  assert.ok(Math.hypot(gone.x - last.x, gone.z - last.z) > 55);
});

test("V4.1: rendered river triangles stay below the deck, including turns and roll", () => {
  function height(x, z) {
    const i = Math.floor(x),
      j = Math.floor(z),
      u = x - i,
      v = z - j;
    // The terrain splits each cell on the descending diagonal.
    if (u + v <= 1)
      return (
        (1 - u - v) * surface(i, j) +
        u * surface(i + 1, j) +
        v * surface(i, j + 1)
      );
    return (
      (u + v - 1) * surface(i + 1, j + 1) +
      (1 - u) * surface(i, j + 1) +
      (1 - v) * surface(i + 1, j)
    );
  }
  let clearance = Infinity;
  for (let frame = 0; frame <= 1800; frame++) {
    const p = ridePose(rides[2], frame / 60),
      { yaw, roll, bob } = p;
    const floor = raftFloor(p, yaw, roll, bob);
    for (let i = -3; i <= 3; i++)
      for (let j = -5; j <= 5; j++) {
        const side = i * 0.4,
          along = j * 0.4;
        const dx = side * Math.cos(roll) - 0.52 * Math.sin(roll);
        const x = p.x + dx * Math.cos(yaw) + along * Math.sin(yaw);
        const z = p.z - dx * Math.sin(yaw) + along * Math.cos(yaw);
        const top = floor + 0.52 * Math.cos(roll) + side * Math.sin(roll);
        clearance = Math.min(clearance, top - height(x, z));
      }
  }
  assert.ok(clearance > 0.03, String(clearance));
});
test("V4.1: replace home trim and comics stand without losing their spatial contracts", () => {
  const base = sites(),
    next = sites(["home.front", "market.comics"]);
  for (const id of Object.keys(slots)) {
    assert.ok(base.pieces.some((p) => p.slot === id));
    assert.ok(!next.pieces.some((p) => p.slot === id));
    assert.ok(slots[id].ANCHOR_UI_PROMPT[1] > 0);
  }
  assert.deepEqual(next.blocks, base.blocks);
  assert.deepEqual(next.cameraBlocks, base.cameraBlocks);
  assert.equal(
    stalls.find((s) => s.title === "Comics").x,
    slots["market.comics"].x,
  );
  const routes = paths(next.blocks);
  assert.ok(routes.clear({ x: 4, z: 9 }, { x: 4, z: 12 }));
  assert.ok(routes.clear({ x: 0, z: 93 }, { x: -1.5, z: 95 }));
});
test("V4.1: walk an uninterrupted circuit both ways at all three speeds", () => {
  const route = [
    [4, 14],
    [4, 0],
    [0, 0],
    ...roads[1].points,
    ...roads[0].points.slice(2, -1),
    ...roads[3].points,
    [0, 150],
    [39, 150],
    [39, 155],
    [39, 150],
    ...roads[6].points.slice(0, -1),
    ...roads[10].points.slice(1, -1),
    [4, 0],
    [4, 14],
  ];
  for (const speed of [2.5, 3.25, 4])
    for (const hz of [15, 30, 60])
      for (const dir of [route, route.slice().reverse()]) {
        const p = { x: dir[0][0], z: dir[0][1] };
        let seconds = 0;
        for (const [x, z] of dir.slice(1)) {
          const yaw = Math.atan2(x - p.x, z - p.z);
          let left = Math.hypot(x - p.x, z - p.z) / speed;
          while (left > 1e-8) {
            const dt = Math.min(1 / hz, left);
            walk(p, 0, 1, yaw, dt, blocks, speed);
            left -= dt;
            seconds += dt;
          }
          assert.ok(
            Math.hypot(p.x - x, p.z - z) < 0.001,
            JSON.stringify({ p, x, z }),
          );
        }
        assert.ok(seconds > 200 && seconds < 500);
      }
});

test("Zuhause: mango trees share footprints with George and keep the lane open", () => {
  const { gardenTrees, pieces, cameraBlocks } = sites();
  assert.equal(gardenTrees.length, 14);
  for (const { x, z, fruit } of gardenTrees) {
    assert.equal(region(x, z), "Zuhause");
    assert.ok(fruit);
    assert.ok(!map.clear({ x, z }, { x, z }));
    assert.ok(cameraBlocks.some((b) => b.x === x && b.z === z));
    assert.ok(
      !pieces.some((p) => p.x === x && p.z === z && p.color === "795234"),
    );
  }
  assert.ok(map.clear({ x: -7, z: 4 }, { x: -7, z: 28 }));
  assert.ok(pieces.some((p) => p.z === 35 && p.color === "795234"));
});
test("Zuhause: former bridge and stream are dry, level and open in both directions", () => {
  for (let z = 18; z <= 24; z += 0.25) {
    for (let x = -16; x <= -1; x += 0.25) {
      assert.equal(surface(x, z), bank(x, z));
      assert.equal(ground(x, z), surface(x, z));
    }
  }
  for (const z of [18.5, 21, 23.5])
    assert.ok(map.clear({ x: -12.25, z }, { x: -1, z }));
  for (const x of [-10.35, -7, -3.95])
    assert.ok(map.clear({ x, z: 17 }, { x, z: 24 }));
});
test("V4.1: arches and pier keep feet clear of sunken water", () => {
  for (const [x, z] of [
    [187, 115],
    [187, 125],
    [39, 161],
  ]) {
    assert.ok(surface(x, z) < bank(x, z) - 1);
    assert.ok(!map.clear({ x, z }, { x, z }));
  }
  for (const z of [120, 130]) {
    assert.ok(ground(187, z) - surface(187, z) > 2);
    assert.ok(map.clear({ x: 182, z }, { x: 192, z }));
    assert.equal(ground(183, z), bank(183, z));
  }

  assert.ok(ground(39, 155) > surface(39, 155));
});
test("V4.1: continuous ascent, solid landing and unobstructed return", () => {
  let prev = climbPose(0, 8);
  const scene = sites();
  const cap = scene.pieces.find((piece) => piece.x === 0 && piece.z === 111.97);
  assert.ok(cap && cap.z + cap.d / 2 >= 114 && cap.z - cap.d / 2 <= 109.8);
  assert.equal(cap.base + cap.h, ground(0, 114));
  for (let frame = 1; frame <= 480; frame++) {
    const pose = climbPose(frame / 60, 8);
    assert.ok(
      Math.hypot(pose.x - prev.x, pose.y - prev.y, pose.z - prev.z) < 0.12,
    );
    if (pose.z >= 109.78) assert.ok(pose.y >= ground(0, 114));
    assert.ok(Math.abs(pose.camera - prev.camera) < 0.03);
    prev = pose;
  }
  assert.equal(prev.z, 116);
  assert.equal(prev.y, ground(0, 116));
  assert.equal(prev.blend, 0);
});
test("V4.1: rice terraces are south of the cave and the new beach cuts the corner", () => {
  assert.ok(paddy(stop("Reisfelder").x, stop("Reisfelder").z));
  assert.equal(paddy(92, 161), undefined);
  assert.ok(shoreDistance(190, 25) > 0);
  for (const chair of loungers) assert.ok(shoreDistance(chair.x, chair.z) < -3);
  assert.ok(Math.hypot(mooncove.x, mooncove.z) < 110);
});

test("Only home cuts away its shell, keeping windows solid and the harness visible", () => {
  const player = { x: 1.45, z: 14 };
  assert.deepEqual([...homeLayers(player, { x: 5, z: 14 })], ["roof"]);
  assert.ok(homeLayers(player, { x: -1, z: 14 }).has("west"));
  assert.equal(homeBlend({ x: 4, z: 7 }), 0);
  assert.equal(homeBlend({ x: 4, z: 12 }), 1);
  const inside = { x: 4, z: 14 },
    eye = { x: 4, z: 8 },
    porch = { x: 4, z: 8.9 },
    path = { x: 4, z: 5 };
  assert.equal(homeLayers(porch, path).size, 0);
  const lookingOut = homeLayers(path, porch);
  assert.ok(lookingOut.has("roof") && lookingOut.has("south"));
  const hidden = homeLayers(inside, eye);
  assert.ok(hidden.has("roof") && hidden.has("south"));
  assert.ok(map.clear(inside, eye));
  assert.ok(!map.clear({ x: 5.7, z: 14 }, { x: 5.7, z: 8 }));
  assert.ok(map.clear({ x: 3, z: 14 }, { x: 12, z: 14 }));
  assert.equal(homeLayers({ x: 5, z: 85 }, { x: 5, z: 81 }).size, 0);
  assert.ok(!homeLayers({ x: 4, z: 4 }, { x: 4, z: 0 }).has("roof"));
});

test("The house has one exit, right by the jeepney", () => {
  for (const { x, z } of [
    { x: 4, z: 22 },
    { x: 2.5, z: 22 },
    { x: -3, z: 14 },
    { x: 17, z: 14 },
  ])
    assert.ok(!map.clear({ x: 4, z: 14 }, { x, z }));
  assert.equal(homeBlend({ x: 4, z: 19.5 }), 0);
  // From the doorstep she can walk straight to the ride.
  assert.ok(map.clear({ x: 4, z: 14 }, { x: 4, z: 4 }));
  const [x, z] = rides.find((r) => r.name === "Jeepney").points[0];
  assert.ok(map.clear({ x: 4, z: 4 }, { x: x + 2, z }));
});

test("Entwurf ändert Hindernisse und Kamerakollision nur am Nokomi und am Shawarma", () => {
  const now = sites(),
    draft = sites([], true);
  const elsewhere = (list) =>
    list.filter(
      (b) =>
        !(b.x > 0 && b.x < 11 && b.z > 81 && b.z < 91.5) &&
        !(Math.abs(b.x - 3.6) < 0.6 && Math.abs(b.z - 95) < 0.1),
    );
  assert.deepEqual(elsewhere(draft.blocks), elsewhere(now.blocks));
  assert.deepEqual(elsewhere(draft.cameraBlocks), elsewhere(now.cameraBlocks));
  assert.ok(now.blocks.length - elsewhere(now.blocks).length === 13);
  assert.deepEqual(draft.gardenTrees, now.gardenTrees);
  assert.equal(now.houses.length + now.lush.length, 0);
  assert.ok(draft.houses.length > 50 && draft.lush.length > 90);
});
test("Flohmarkt: durch das Tor ist der Weg frei", () => {
  for (const draft of [false, true]) {
    const { clear } = paths(sites([], draft).blocks);
    const inside = gate.x - 1;
    assert.ok(clear({ x: inside, z: 90 }, { x: inside, z: 93 }));
    // The lane behind the gate stays open over its whole width.
    assert.ok(clear({ x: gate.x, z: 90 }, { x: gate.x, z: 105 }));
    // The straight way from the café leads through the gate.
    assert.ok(clear({ x: 0, z: 90 }, { x: 0, z: 93 }));
    const post = gate.x + gate.half;
    assert.ok(post > 0);
    assert.ok(!clear({ x: post, z: 90 }, { x: post, z: 93 }));
  }
});
test("George waits when a saved spot lies inside an obstacle", () => {
  const { blocks } = sites([], true);
  const inside = { x: 9, z: 90.95 };
  assert.ok(!paths(blocks).clear(inside, inside));
  const dog = companion(blocks);
  dog.reset({ ...inside });
  for (let i = 0; i < 30; i++) dog.update(inside, 0, false, 1 / 60);
});
test("Nokomi: der Eckeingang im Entwurf ist frei, die Wege daneben auch", () => {
  const { blocks } = sites([], true);
  const routes = paths(blocks);
  // Schräg durch die Tür bis zum Kartenziel, durch den Gang zur Theke und
  // auf der anderen Seite der Trennwand wieder zurück.
  assert.ok(routes.clear({ x: 2, z: 83 }, { x: 3.65, z: 84.9 }));
  assert.ok(routes.clear({ x: 3.65, z: 84.9 }, { x: 3.65, z: 89.1 }));
  assert.ok(routes.clear({ x: 3.65, z: 84.9 }, { x: 4, z: 84.4 }));
  assert.ok(routes.clear({ x: 4, z: 84.4 }, { x: 7.7, z: 84.4 }));
  assert.ok(routes.clear({ x: 7.7, z: 84.4 }, { x: 7.7, z: 89.1 }));
  // Der Eingangsbereich ist frei, die Trennwand dahinter geht bis hinten durch.
  for (const z of [84.4, 84.7, 85.1])
    assert.ok(routes.clear({ x: 3.65, z }, { x: 7.8, z }), String(z));
  for (let z = 85.6; z < 90.6; z += 0.2)
    assert.ok(!routes.clear({ x: 3.65, z }, { x: 7.8, z }), String(z));
  // Hier war früher die Tür, jetzt steht dort die Wand.
  assert.ok(!routes.clear({ x: 5, z: 81 }, { x: 5, z: 85 }));
  // Hauptweg vom Café zum Flohmarkt.
  assert.ok(routes.clear({ x: 4.35, z: 77 }, { x: 4.35, z: 80.5 }));
  assert.ok(routes.clear({ x: 0, z: 81 }, { x: 0, z: 92 }));
  // Auch zu Fuß gelangt man hinein.
  const p = { x: 1.4, z: 82.4 };
  for (let i = 0; i < 65; i++) walk(p, 0, 1, Math.PI / 4, 1 / 60, blocks);
  assert.ok(p.x > 3.5 && p.z > 84.5, `${p.x} ${p.z}`);
  // Wer schräg weiterläuft, gleitet an den Tischen vorbei bis zur Theke.
  for (let i = 0; i < 120; i++) walk(p, 0, 1, Math.PI / 4, 1 / 60, blocks);
  assert.ok(p.z > 88.9, `${p.x} ${p.z}`);
});

test("The small park in Paris is solid and leaves every way open", () => {
  for (const draft of [false, true]) {
    const { blocks, parkBlocks } = sites([], draft);
    assert.equal(parkBlocks.length, 16);
    const before = paths(blocks),
      after = paths([...blocks, ...parkBlocks]);
    for (const b of parkBlocks) assert.ok(!after.clear(b, b));
    for (const s of stops)
      assert.ok(after.clear(s, s) || !before.clear(s, s), s.name);
    // Along the middle of the promenade and through a gap between the hedges.
    assert.ok(after.clear({ x: -24, z: 150.5 }, { x: 0, z: 150.5 }));
    for (const z of [144.6, 156.4])
      assert.ok(after.clear({ x: -11.74, z: 150.5 }, { x: -11.74, z }), `${z}`);
    for (const { points } of roads)
      points.slice(1).forEach(([x, z], i) => {
        const [a, b] = points[i];
        for (let t = 0; t <= 1; t += 0.05) {
          const p = { x: a + (x - a) * t, z: b + (z - b) * t };
          assert.ok(after.clear(p, p) || !before.clear(p, p));
        }
      });
  }
});
