import assert from "node:assert/strict";
import test from "node:test";
import { booths, boothOf, browse } from "../src/browse.ts";
import { stalls } from "../src/sites.ts";

const stand = (title) => stalls.find((s) => s.title === title);
const run = (visit, seconds) => {
  for (let t = 0; t < seconds; t += 1 / 60) visit.update(1 / 60, true);
};

test("Only comics and jewelry offer a closer look", () => {
  assert.deepEqual(
    stalls.filter((s) => boothOf(s)).map((s) => s.title),
    booths.map((b) => b.title),
  );
  assert.equal(stand("Düfte"), undefined);
});

for (const { title, goods } of booths)
  test(title + ": every piece can be taken and put back", () => {
    const visit = browse(stand(title));
    visit.act();
    assert.equal(visit.view().held, false, "nothing before she has arrived");
    run(visit, 2);
    for (let i = 0; i < goods.length; i++) visit.choose(-1);
    for (const [i, good] of goods.entries()) {
      assert.equal(visit.view().index, i);
      assert.ok(visit.text().startsWith(good.name));
      const { x, z } = visit.spot(),
        s = stand(title);
      // In front of the table and within its width.
      assert.ok((x - s.x) * s.side > 0.67 + 0.32);
      assert.ok(Math.abs(z - s.z) < 1);
      visit.act();
      run(visit, 1);
      assert.equal(visit.view().lift, 1);
      visit.act();
      run(visit, 1);
      assert.equal(visit.view().lift, 0);
      visit.choose(1);
    }
    assert.equal(visit.view().index, goods.length - 1);
  });

test("Choosing with a piece in hand swaps it", () => {
  const visit = browse(stand("Comics"));
  run(visit, 2);
  visit.pick(3);
  run(visit, 1);
  visit.choose(1);
  assert.equal(visit.view().index, 3, "the old one goes back first");
  run(visit, 2);
  const { index, held, lift } = visit.view();
  assert.deepEqual([index, held, lift], [4, true, 1]);
});

test("Walking on puts everything back and ends the visit", () => {
  const visit = browse(stand("Schmuck"));
  run(visit, 2);
  visit.act();
  run(visit, 1);
  visit.leave();
  visit.act();
  visit.choose(1);
  assert.equal(visit.view().done, false);
  run(visit, 2);
  assert.equal(visit.view().done, true);
});

test("An obstacle on the way does not trap her", () => {
  const visit = browse(stand("Comics"));
  for (let i = 0; i < 200; i++) visit.update(1 / 60, false);
  assert.equal(visit.late(), true);
});
