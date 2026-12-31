import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

const former = process.env.STIL === "bisher";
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
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  page.setDefaultTimeout(60000);
  // Beside the driver in the lantern street, with the regular controls.
  await page.goto(
    server.resolvedUrls.local[0] +
      (former ? "?stil=bisher" : "") +
      "#ort=179.6,115.4,-1.57,0.25",
  );
  await page.locator("#message").waitFor({ state: "hidden" });
  const output = page.locator("output"),
    stall = page.locator("#stall");
  const where = async () =>
    (await output.textContent())
      .match(/Position ([-\d.]+) \/ ([-\d.]+)/)
      .slice(1)
      .map(Number);
  await page.waitForTimeout(1500);
  const offer = "E · Mit dem Flitzo zum Strand";
  if (former) {
    // The former style keeps its parked scooter without a driver.
    assert.notEqual(await stall.textContent(), offer);
  } else {
    const prompt = page.locator("#ui-prompt");
    await prompt.filter({ hasText: "Mit dem Flitzo zum Strand" }).waitFor();
    await prompt.click();
    await page.waitForFunction(() =>
      /^Flitzo · \d+ s$/.test(document.querySelector("#stall").textContent),
    );
    assert.match(await output.textContent(), /George Flitzo/);
    await page.waitForFunction(
      () =>
        !document.querySelector("#stall").textContent.startsWith("Flitzo ·"),
      undefined,
      { timeout: 240000 },
    );
    // The readout follows a moment later.
    await output
      .filter({ hasText: /Position 114\.30 \/ 18\.50[^]*George (?!Flitzo)/ })
      .waitFor({ state: "attached" });
    const [x, z] = await where();
    assert.equal(await page.locator("#ui-place").textContent(), "Đà Nẵng");
    // She can walk on right away.
    await page.keyboard.down("w");
    await page.waitForFunction(
      ([x, z]) => {
        const [, a, b] = document
          .querySelector("output")
          .textContent.match(/Position ([-\d.]+) \/ ([-\d.]+)/);
        return Math.hypot(a - x, b - z) > 1;
      },
      [x, z],
    );
    await page.keyboard.up("w");
  }
  assert.deepEqual(errors, []);
  console.log("Flitzo from Hội An to the beach OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
