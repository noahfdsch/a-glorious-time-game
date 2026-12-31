import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { begin, look, place } from "./begin.mjs";

const browser = await chromium.launch({
  channel: existsSync(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  )
    ? "msedge"
    : undefined,
});
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
try {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 675 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 300));
  });
  page.setDefaultTimeout(9000);
  // Loading takes longer than any step afterwards.
  page.setDefaultNavigationTimeout(45000);
  await page.goto(server.resolvedUrls.local[0] + look);
  await begin(page);
  async function jump(name) {
    await page.keyboard.press("k");
    await place(page, name).click();
    await page.waitForTimeout(1150);
  }
  async function snap(name) {
    if (process.env.TECH_CAPTURE)
      await page.screenshot({ path: ".cache/" + name + ".png" });
  }
  async function go(z) {
    await page.keyboard.down("w");
    await page.waitForFunction(
      (target) =>
        Number(
          document
            .querySelector("output")
            .textContent.match(/Position [-\d.]+ \/ ([-\d.]+)/)[1],
        ) >= target,
      z,
    );
    await page.keyboard.up("w");
    await page.waitForTimeout(200);
  }
  async function strafe(key, x) {
    await page.keyboard.down(key);
    await page.waitForFunction(
      ([side, target]) =>
        side *
          (Number(
            document
              .querySelector("output")
              .textContent.match(/Position ([-.0-9]+)/)[1],
          ) -
            target) >=
        0,
      [key === "a" ? -1 : 1, x],
    );
    await page.keyboard.up(key);
    await page.waitForTimeout(200);
  }
  await jump("Düsseldorf");
  await snap("cafe");
  await go(70.7);
  await page.getByText("E · Latte macchiato holen").waitFor();
  await page.keyboard.press("e");
  await page.getByText("Latte macchiato · E zum Aufstehen").waitFor();
  await snap("coffee");
  await page.keyboard.press("e");
  await jump("Düsseldorf");
  await page.keyboard.down("d");
  await page.waitForFunction(
    () =>
      Number(
        document
          .querySelector("output")
          .textContent.match(/Position ([-.0-9]+)/)[1],
      ) >= 4.75,
  );
  await page.keyboard.up("d");
  await go(80.65);
  await snap("turn");
  await page.keyboard.down("a");
  await page.waitForFunction(
    () =>
      Number(
        document
          .querySelector("output")
          .textContent.match(/Position ([-.0-9]+)/)[1],
      ) <= 0.29,
  );
  await page.keyboard.up("a");
  await snap("nokomi");
  await go(89);
  await snap("market");
  // Two rows, the lane in between is open.
  for (const [z, text, key, x] of [
    [94.5, "Comic", "a", -3.9],
    [98.6, "Weste", "d", 0],
    [102.6, "Schmuck", "a", -3.9],
  ]) {
    await strafe(key, x);
    await go(z);
    assert.ok((await page.locator("#stall").textContent()).includes(text));
    await page.keyboard.press("e");
    await page.waitForFunction(
      () => !document.querySelector("#stall").textContent.startsWith("E ·"),
    );
    // A closer look leads her to the table, the next strafe back to the lane.
    if (await page.locator("body.browsing").count()) {
      await page.keyboard.press("Escape");
      await page.locator("body:not(.browsing)").waitFor();
    }
  }
  await jump("Paris");
  await snap("rose");
  await jump("Boulderwand");
  await page.mouse.move(260, 340);
  await page.mouse.down();
  await page.mouse.move(784, 340, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  assert.match(await page.locator("output").textContent(), /Kamera 1\.\d+ m/);
  await snap("cliff-return");
  await jump("Grüne Mitte");
  await snap("park");
  assert.deepEqual(errors, []);
  console.log("Coffee, Nokomi, market, Paris and central park OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
