import assert from "node:assert/strict";
import test from "node:test";
import {
  chew,
  dine,
  dishes,
  eatingTime,
  kitchenOf,
  kitchens,
  lunch,
  ramens,
  swallow,
} from "../src/meal.ts";
import { boothOf } from "../src/browse.ts";
import { corner, sites, cooking, stalls } from "../src/sites.ts";
import { companion, paths } from "../src/companion.ts";

const stand = (title) => stalls.find((s) => s.title === title);
const run = (meal, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    meal.update(1 / 60, true);
    meal.portion()?.update(1 / 60);
  }
};
test("Every kitchen has a stand of its own", () => {
  assert.deepEqual(
    stalls.filter((s) => kitchenOf(s)).map((s) => s.title),
    cooking,
  );
  assert.deepEqual(
    kitchens.map((k) => k.title),
    cooking,
  );
  for (const title of cooking) assert.equal(boothOf(stand(title)), undefined);
});

test("Bún chả: sit down, eat the whole bowl, get up without another key", () => {
  const meal = dine(stand("Bún chả"));
  meal.act();
  assert.equal(meal.portion(), undefined, "nothing before she has arrived");
  run(meal, 1.5);
  assert.equal(meal.view().seated, true);
  assert.equal(meal.portion().view().left, dishes.buncha.bites);
  run(meal, 6);
  assert.equal(meal.portion().view().empty, true);
  run(meal, 2.5);
  assert.equal(meal.view().done, true);
  assert.equal(meal.view().seated, false);
});

test("Paris: buying starts the meal, which takes about five seconds", () => {
  for (const [i, dish] of ["crepe", "panini"].entries()) {
    const meal = dine(stand("Crêpes & Panini"));
    run(meal, 2);
    assert.equal(meal.portion(), undefined, "she chooses first");
    for (let k = 0; k < i; k++) meal.choose(1);
    meal.act();
    const food = meal.portion();
    assert.equal(food.dish, dish);
    let first, last;
    for (let t = 0, before = dishes[dish].bites; t < 7; t += 1 / 60) {
      run(meal, 1 / 60);
      const { left, bite } = food.view();
      if (bite && first === undefined) first = t;
      if (left < before) {
        assert.equal(left, before - 1, "bite by bite");
        before = left;
      }
      if (food.view().empty) last ??= t;
    }
    assert.equal(food.view().left, 0);
    assert.ok(first < 1 && Math.abs(last - first - eatingTime) < 0.1);
    run(meal, 2);
    assert.equal(meal.view().done, true);
  }
});

test("Mooncove Coffee: every drink can be ordered, two sips there and the rest on the way", () => {
  const { offers } = kitchenOf(stand("Mooncove Coffee"));
  for (const wanted of [
    "Iced Green Tea",
    "Iced Mulberry",
    "Egg Coffee",
    "Salt Coffee",
  ])
    assert.ok(
      offers.some((o) => o.english === wanted),
      wanted,
    );
  for (const [i, { dish, english }] of offers.entries()) {
    const meal = dine(stand("Mooncove Coffee"));
    run(meal, 2);
    for (let k = 0; k < i; k++) meal.choose(1);
    assert.ok(meal.label().name.endsWith(english));
    meal.act();
    const glass = meal.portion();
    assert.equal(glass.dish, dish);
    run(meal, 4.2);
    assert.equal(meal.view().leaving, false, "she tastes it first");
    run(meal, 3);
    assert.equal(meal.view().done, true, "and walks on by herself");
    const { bites } = dishes[dish];
    assert.equal(glass.view().left, bites - dishes[dish].sips);
    // Unhurried on the walk: still something left after half a minute.
    for (let t = 0; t < 22; t += 1 / 60) glass.update(1 / 60);
    assert.ok(glass.view().left > 0 && glass.view().left < bites - 2);
    for (let t = 0; t < 20; t += 1 / 60) glass.update(1 / 60);
    assert.deepEqual([glass.view().left, glass.view().empty], [0, true]);
  }
});

test("Walking on in the middle leaves the rest in her hand", () => {
  const meal = dine(stand("Crêpes & Panini"));
  run(meal, 2);
  meal.act();
  run(meal, 2.5);
  meal.leave();
  run(meal, 1);
  const { left, empty } = meal.portion().view();
  assert.equal(meal.view().done, true);
  assert.ok(left > 0 && left < dishes.crepe.bites && !empty);
});

test("In front of the kitchens there is room for her and George", () => {
  const { blocks } = sites([], true),
    map = paths(blocks);
  for (const title of cooking) {
    const spot = dine(stand(title)).spot();
    assert.ok(map.clear(spot, spot), title);
    const dog = companion(blocks);
    dog.reset({ x: spot.x + 2, z: spot.z });
    for (let i = 0; i < 240; i++) dog.update(spot, -Math.PI / 2, false, 1 / 60);
  }
});

test("Shawarma: chicken or steak, both also as XXL, eaten to the last bite", () => {
  const names = [
    "Chicken Shawarma",
    "Chicken Shawarma XXL",
    "Steak Shawarma",
    "Steak Shawarma XXL",
  ];
  for (const [i, name] of names.entries()) {
    const meal = dine(stand("Shawarma"));
    run(meal, 2);
    for (let k = 0; k < i; k++) meal.choose(1);
    assert.equal(meal.label().name, name);
    meal.act();
    // The big ones have more bites and take longer.
    const { bites, left } = meal.portion().view();
    assert.equal(bites, i % 2 ? 7 : 5);
    assert.equal(left, bites);
    run(meal, 6.2);
    assert.equal(meal.portion()?.view().empty ?? true, !(i % 2));
    run(meal, 3);
    assert.equal(meal.portion()?.view().empty ?? true, true);
  }
});

test("The mouth opens for the bite, closes on it and chews with closed lips", () => {
  for (const arrive of [0.3, 0.37]) {
    const at = (bite) => chew(bite, arrive);
    assert.equal(at(0).open, 0);
    assert.ok(at(arrive).open > 0.9, "wide open when the food arrives");
    let turns = 0,
      before = 0;
    for (let b = swallow + 0.07; b < 0.95; b += 0.005) {
      const { open, grind } = at(b);
      assert.ok(open < 0.35, `${b} ${open}`);
      if (Math.sign(grind) && Math.sign(grind) !== Math.sign(before)) turns++;
      before = grind || before;
    }
    assert.ok(turns >= 2, "the jaw goes back and forth");
    // One bite runs into the next one without a jump.
    for (let b = 0; b < 1; b += 0.01)
      assert.ok(Math.abs(at(b).open - at(Math.min(1, b + 0.01)).open) < 0.2);
    assert.ok(at(1).open < 0.05);
  }
});

test("Nokomi: read the menu, order, eat, order again, put it down", () => {
  const table = lunch(),
    wait = (seconds) => {
      for (let t = 0; t < seconds; t += 1 / 60) table.update(1 / 60);
    };
  table.choose(1);
  assert.equal(table.view().index, 0, "nothing to choose without the menu");
  assert.match(table.label().name, /Ramen am Fenster/);
  table.act();
  wait(1);
  assert.equal(table.view().card, 1);
  table.choose(-1);
  assert.equal(table.view().index, ramens.length - 1);
  table.choose(1);
  table.choose(1);
  assert.match(table.label().name, new RegExp(ramens[1].name));
  table.act();
  assert.equal(table.portion().dish, "ramen");
  assert.equal(table.label(), undefined);
  assert.equal(table.back(), false, "getting up works at any time");
  wait(20);
  assert.equal(table.portion(), undefined);
  assert.equal(table.view().eaten, 1);
  table.act();
  assert.equal(table.back(), true);
  assert.equal(table.back(), false);
  // Ramen without pork.
  for (const { text } of ramens) assert.doesNotMatch(text, /Schwein|Chashu/);
});

test("Nokomi: she sits at the left window and has it on her right", () => {
  const { seat, west, door, small } = corner,
    table = small.find((t) => t.x === seat.x);
  assert.ok(seat.x - west < 1);
  // She looks along -z, her right hand points to the west.
  assert.ok(table.z < seat.z && seat.z - table.z < 0.8);
  assert.ok(door);
  // The aisle between the window row and the next one is narrow.
  const next = Math.min(
    ...small.filter((t) => t.x > 4 && !t.alongX).map((t) => t.x - t.w / 2),
  );
  const aisle = next - (table.x + table.w / 2);
  assert.ok(aisle > 1.1 && aisle < 1.5, String(aisle));
});
