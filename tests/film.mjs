// The evening at home: appears after the three journeys, plays and ends.
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const browser = await chromium.launch({
  channel: existsSync(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  )
    ? "msedge"
    : undefined,
});
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  page.setDefaultTimeout(30000);
  // On the lawn. Nothing is there yet and she walks right across it.
  await page.goto(server.resolvedUrls.local[0] + "#ort=9.3,2.6,0,0.1");
  await page.locator("#message").waitFor({ state: "hidden" });
  const prompt = page.locator("#ui-prompt"),
    stall = page.locator("#stall"),
    place = page.locator("#ui-place");
  const where = async () =>
    (await page.locator("output").textContent())
      .match(/Position ([-\d.]+) \/ ([-\d.]+)/)
      .slice(1)
      .map(Number);
  await page.waitForTimeout(800);
  assert.doesNotMatch(await stall.textContent(), /Filmabend/);
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      +document
        .querySelector("output")
        .textContent.match(/Position [-\d.]+ \/ ([-\d.]+)/)[1] > 5,
  );
  await page.keyboard.up("w");

  const travel = async (stop, name) => {
    await page.keyboard.press("k");
    await page.locator("#ui-map").waitFor();
    await page.locator(`#ui-map [data-stop="${stop}"] > b`).click();
    await place.filter({ hasText: name }).waitFor({ state: "attached" });
    await page.waitForTimeout(300);
  };
  await travel(6, "Paris");
  await travel(12, "Hội An");
  const light = page.locator('#ui-tools [data-tool="map"].awaited');
  assert.equal(await light.count(), 0);
  await travel(3, "Düsseldorf");
  // A warm light on the map calls her home, also after closing the game.
  await light.waitFor();
  await page.goto("about:blank");
  await page.goto(server.resolvedUrls.local[0] + "#ort=9.3,2.6,0,0.1");
  await page.locator("#message").waitFor({ state: "hidden" });
  // The name of the place shows that the world is running.
  await place.filter({ hasText: "Zuhause" }).waitFor({ state: "attached" });
  await page.keyboard.press("k");
  await page.locator('#ui-map .pin.awaited[data-stop="0"]').waitFor({
    state: "attached",
  });
  assert.equal(await page.locator("#ui-map .pin.awaited").count(), 1);
  await page.keyboard.press("Escape");
  await travel(0, "Zuhause");
  // Now the set stands on the lawn. She walks over to the sofa.
  let [x, z] = await where();
  const until = async (key, done) => {
    await page.keyboard.down(key);
    for (let i = 0; i < 400; i++) {
      [x, z] = await where();
      if (done()) break;
      await page.waitForTimeout(50);
    }
    await page.keyboard.up(key);
  };
  await until("w", () => z > 4);
  await until("d", () => x > 7.2);
  await prompt.filter({ hasText: "Filmabend starten" }).waitFor();
  await page.keyboard.press("e");
  await stall
    .filter({ hasText: "Filmabend · E zum Aufstehen" })
    .waitFor({ state: "attached" });
  assert.match(await page.locator("output").textContent(), /George Sitzen/);
  // Through all pictures by hand to the last one, then up again.
  await page.waitForFunction(
    () => document.querySelector("#stall").hidden === true,
    undefined,
    { timeout: 90000 },
  );
  for (let i = 0; i < 12; i++) await page.keyboard.press("d");
  await page.waitForFunction(
    () =>
      !document.querySelector("#stall").hidden &&
      document.querySelector("#stall").textContent === "E zum Aufstehen",
    undefined,
    { timeout: 90000 },
  );
  await page.keyboard.press("e");
  await prompt.filter({ hasText: "Filmabend starten" }).waitFor();
  assert.equal(
    await page.evaluate(() => document.body.classList.contains("cinema")),
    false,
  );
  [x, z] = await where();
  const from = x;
  await until("a", () => x < from - 1);
  assert.ok(x < from - 0.9, "she can walk on");
  await page.keyboard.press("k");
  await page.locator("#ui-map").waitFor();
  assert.equal(await page.locator("#ui-map .pin.awaited").count(), 0);
  assert.deepEqual(errors, []);
  console.log("Projector after three journeys, slides and leaving OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
