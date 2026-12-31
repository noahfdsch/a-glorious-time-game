import test from "node:test";
import assert from "node:assert/strict";
import {
  categories,
  checked,
  chosen,
  clicked,
  nothing,
  standard,
  surprise,
  wears,
} from "../src/wardrobe.ts";

test("The standard look is a valid choice", () => {
  assert.deepEqual(checked(standard), standard);
});
test("Unknown or broken values fall back", () => {
  for (const input of [null, 7, "x", {}, { hair: "hut", topColor: "<b>" }])
    assert.deepEqual(checked(input), standard);
  // Looks saved before jewellery existed keep their other choices.
  const { jewelry, metal, ...older } = { ...standard, hair: "locken" };
  assert.deepEqual(checked(older), { ...older, jewelry, metal });
  assert.equal(checked({ hair: "lockendutt" }).hair, "lockendutt");
});
test("Hair and glasses come in one colour, older choices fall back", () => {
  for (const id of ["hair", "sight"])
    assert.equal(categories.find((c) => c.id === id).colors, undefined);
  const look = checked({ hair: "zopf", sight: "katze", hairColor: "d9a659" });
  assert.deepEqual(look, standard);
});
test("Eyeliner is always worn, other make-up is added one by one", () => {
  const makeup = categories.find((c) => c.id === "makeup");
  let look = chosen(standard, makeup, "glitzer");
  look = chosen(look, makeup, "rosig");
  assert.equal(look.makeup, "rosig+glitzer");
  assert.deepEqual(checked(look), look);
  assert.ok(wears(look, makeup, "rosig") && !wears(look, makeup, ""));
  assert.equal(chosen(look, makeup, "rosig").makeup, "glitzer");
  assert.deepEqual(chosen(look, makeup, ""), standard);
  // Earlier versions had one choice, the eyeliner was one of them.
  for (const [before, now] of [
    ["lidstrich", ""],
    ["natur", ""],
    ["rosig", "rosig"],
  ])
    assert.equal(checked({ makeup: before }).makeup, now);
});
test("Every piece starts in its own colour and keeps a chosen one", () => {
  const top = categories.find((c) => c.id === "top");
  const pyjama = chosen(standard, top, "schlafanzug");
  assert.equal(pyjama.topColor, "9c817a");
  const berry = { ...pyjama, topColor: "6e3446" };
  assert.deepEqual(chosen(berry, top, "schlafanzug"), berry);
});
test("Bare legs only go with something long", () => {
  const by = (id) => categories.find((c) => c.id === id);
  const dress = chosen(standard, by("top"), "kleid");
  assert.equal(dress.trousers, "ohne");
  assert.equal(chosen(dress, by("top"), "tanktop").trousers, "gerade");
  assert.equal(chosen(standard, by("trousers"), "ohne").top, "kleid");
  assert.equal(checked({ ...standard, trousers: "ohne" }).trousers, "gerade");
  // The bathrobe is long enough, without it the trousers come back.
  const robe = { ...standard, over: "bademantel", trousers: "ohne" };
  assert.deepEqual(checked(robe), robe);
  assert.equal(chosen(robe, by("over"), "ohne").trousers, "gerade");
});
test("A second click takes off only what is worn on top", () => {
  const by = (id) => categories.find((c) => c.id === id);
  const coat = clicked(standard, by("over"), "mantel");
  assert.equal(coat.over, "mantel");
  assert.equal(clicked(coat, by("over"), "mantel").over, "ohne");
  assert.equal(clicked(coat, by("over"), "ohne").over, "ohne");
  assert.equal(clicked(coat, by("top"), "weste").top, "weste");
  assert.ok(nothing(by("over"), "ohne") && !nothing(by("over"), "mantel"));
  assert.ok(!nothing(by("trousers"), "ohne"));
});
test("Outfits are made of single pieces and leave hair and make-up alone", () => {
  const outfits = categories.find((c) => c.id === "outfit");
  const own = { ...standard, hair: "locken", lipColor: "c22f3a" };
  for (const [id] of outfits.choices) {
    const look = chosen(own, outfits, id);
    assert.deepEqual(checked(look), look, id);
    assert.ok(wears(look, outfits, id), id);
    assert.equal(
      outfits.choices.filter(([o]) => wears(look, outfits, o)).length,
      1,
    );
    assert.equal(look.hair, "locken");
    assert.equal(look.lipColor, "c22f3a");
  }
  assert.ok(wears(standard, outfits, "weste"));
});
test("Looks with clothes from earlier versions still open", () => {
  const look = checked({ ...standard, top: "hoodie", topColor: "efab40" });
  assert.deepEqual(look, standard);
});
test("Surprise always gives a valid look and there is no headwear", () => {
  for (let i = 0; i < 40; i++) {
    const look = surprise();
    assert.deepEqual(checked(look), look);
  }
  assert.ok(!categories.some((c) => /Mütze|Hut|Kopf/.test(c.label)));
});
