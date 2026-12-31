import test from "node:test";
import assert from "node:assert/strict";
import {
  filmBlocks,
  filmExit,
  filmSeat,
  journey,
  lawn,
  nearFilm,
  pace,
  show,
} from "../src/cinema.ts";
import { sites } from "../src/sites.ts";
import { walk } from "../src/motion.ts";
import { region } from "../src/land.ts";

const blocks = [...sites().blocks, ...filmBlocks];
const free = (p) =>
  blocks.every(
    (b) =>
      b.base >= 1.8 ||
      Math.abs(p.x - b.x) >= b.w / 2 + 0.3 ||
      Math.abs(p.z - b.z) >= b.d / 2 + 0.3,
  );

test("The projector waits for all three journeys in any order", () => {
  const trip = journey();
  for (const place of ["Zuhause", "Paris", "Paris", "Đà Nẵng", "Hội An"])
    trip.visit(place);
  assert.equal(trip.complete(), false);
  assert.equal(trip.visit("Düsseldorf"), true);
  assert.equal(trip.visit("Düsseldorf"), false);
  assert.equal(trip.complete(), true);
  // The game may be closed in between, broken notes do no harm.
  assert.equal(journey(trip.seen()).complete(), true);
  assert.equal(journey([0, 7, 9, "x"]).complete(), false);
});

test("The set stands on the free lawn and leaves the way to the door open", () => {
  assert.equal(region(lawn.x, lawn.z), "Zuhause");
  for (const a of filmBlocks)
    for (const b of sites().blocks)
      assert.ok(
        b.base >= 3 ||
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 ||
          Math.abs(a.z - b.z) >= (a.d + b.d) / 2,
        JSON.stringify([a, b]),
      );
  for (let z = 1; z < 9.4; z += 0.2) assert.ok(free({ x: 4, z }));
});

test("She reaches the sofa from the path and stands free after the film", () => {
  const p = { x: 4, z: 4.6 };
  for (let i = 0; i < 300 && !nearFilm(p); i++)
    walk(p, 1, 0, 0, 1 / 60, blocks, 4);
  assert.ok(nearFilm(p));
  assert.ok(nearFilm(filmSeat));
  assert.ok(free(filmExit.her));
  assert.ok(free(filmExit.dog));
});

test("All slides run once and the message stays", () => {
  const film = show(4),
    seen = [];
  for (let i = 0; i < 60 * 60; i++) {
    film.update(1 / 60);
    const v = film.view();
    assert.ok(v.blend >= 0 && v.blend <= 1);
    if (seen.at(-1) !== v.index) seen.push(v.index);
  }
  assert.deepEqual(seen, [0, 1, 2, 3]);
  assert.equal(film.view().done, true);
  assert.match(film.text(), /Aufstehen/);
});

test("Leafing stays within the slides and waits for the lamp", () => {
  const film = show(3);
  film.skip(1);
  assert.equal(film.view().index, 0);
  film.update(pace.dark + pace.lamp + 0.1);
  film.skip(-1);
  assert.equal(film.view().index, 0);
  for (let i = 0; i < 5; i++) film.skip(1);
  assert.equal(film.view().index, 2);
  film.skip(-1);
  assert.equal(film.view().index, 1);
});
