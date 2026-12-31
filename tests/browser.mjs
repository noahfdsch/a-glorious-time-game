import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { place } from "./begin.mjs";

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
  page.setDefaultTimeout(15000);
  await page.goto(
    server.resolvedUrls.local[0] +
      "?probe" +
      (process.env.STIL ? "&stil=" + process.env.STIL : ""),
  );
  await page.locator("#message").waitFor({ state: "hidden" });
  await page.waitForFunction(() =>
    document.querySelector("output").textContent.includes("WebGL 2"),
  );
  const waitForDog = (state) =>
    page.waitForFunction(
      (s) =>
        document.querySelector("output").textContent.includes("George " + s),
      state,
    );
  const tip = page.locator("#george-tip");
  assert.ok(await tip.isHidden());
  await waitForDog("Warten");
  await tip.waitFor({ state: "visible" });
  if (process.env.TECH_CAPTURE)
    await page.screenshot({ path: ".cache/start.png" });
  await page.keyboard.press("m");
  const output = page.locator("output");
  const position = async () =>
    (await output.textContent())
      .match(/Position (-?[\d.]+) \/ (-?[\d.]+)/)
      .slice(1)
      .map(Number);
  async function go(key, axis, goal, sign) {
    await page.keyboard.down(key);
    const timeout = Date.now() + 20000;
    while ((await position())[axis] * sign < goal * sign) {
      assert.ok(Date.now() < timeout, await output.textContent());
      await page.waitForTimeout(50);
    }
    await page.keyboard.up(key);
  }
  await go("d", 0, 3.65, 1);
  await go("w", 1, 12, 1);
  assert.equal(await page.locator("#place").textContent(), "Wiesenhaus");
  // The back of the house is closed, so the way north leads past it.
  await go("s", 1, 4, -1);
  await go("a", 0, 0, -1);
  await go("w", 1, 26, 1);
  assert.ok(await tip.isHidden());
  await waitForDog("Warten");
  assert.ok(Number((await output.textContent()).split(" / ").at(-1)) >= 24);
  assert.equal(await page.locator("#place").textContent(), "Zuhause");
  if (process.env.TECH_CAPTURE)
    await page.screenshot({ path: ".cache/end.png" });
  await go("s", 1, 7, -1);
  assert.equal(await page.locator("#place").textContent(), "Zuhause");
  for (let i = 0; i < 4; i++) {
    await go("w", 1, 19, 1);
    await go("s", 1, 8, -1);
  }
  await page.keyboard.press("r");
  await page.waitForFunction(() =>
    document
      .querySelector("output")
      .textContent.includes("Position 0.00 / 0.00"),
  );
  await go("w", 1, 11.6, 1);
  await waitForDog("Schnüffeln");
  assert.ok(await tip.isVisible());
  await page.keyboard.press("e");
  await page.getByText("Die Äpfel duften süß und frisch.").waitFor();
  assert.ok(await tip.isHidden());
  await go("a", 0, -1.65, -1);
  await page.waitForFunction(() => {
    const text = document.querySelector("output").textContent;
    const match = text.match(/George Schnüffeln · [-\d.]+ \/ ([\d.]+)/);
    return match && Math.abs(Number(match[1]) - 12) > 0.8;
  });
  if (process.env.TECH_CAPTURE)
    await page.screenshot({ path: ".cache/stand.png" });
  await waitForDog("Warten");
  await page.keyboard.press("r");
  await page.mouse.move(400, 310);
  await page.mouse.down();
  await page.mouse.move(600, 310, { steps: 10 });
  await page.mouse.up();
  await go("w", 0, 1, 1);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.locator("#sky").uncheck();
  await page.locator("#record").click();
  await page.waitForFunction(() =>
    document.querySelector("#record").textContent.includes("Stopp"),
  );
  await page.locator("#record").click();
  const download = page.waitForEvent("download");
  await page.locator("#save").click();
  const file = await download;
  assert.equal(file.suggestedFilename(), "tech-01.json");
  await page.keyboard.press("m");
  await page.keyboard.press("t");
  assert.equal(await page.locator("#tempo").textContent(), "2,5 m/s");
  for (const [i, [stop, name]] of [
    ["Zuhause", "Zuhause"],
    ["Jeepney", "Zuhause"],
    ["Düsseldorf", "Düsseldorf"],
    ["Boulderwand", "Düsseldorf"],
    ["Paris", "Paris"],
    ["Boot", "Paris"],
    ["Ninh Bình", "Ninh Bình"],
    ["Phong Nha", "Wildwasser"],
    ["Hội An", "Hội An"],
    ["Đà Nẵng", "Đà Nẵng"],
    ["Grüne Mitte", "Grüne Mitte"],
  ].entries()) {
    await page.keyboard.press("k");
    await place(page, stop).click();
    await page.waitForFunction(
      (n) => document.querySelector("#place").textContent === n,
      name,
    );
    await page.waitForTimeout(300);
    if (process.env.TECH_CAPTURE)
      await page.screenshot({ path: ".cache/zone" + i + ".png" });
    if ([1, 3, 5].includes(i)) {
      await page.keyboard.press("e");
      await page.waitForFunction(() =>
        document.querySelector("#stall").textContent.endsWith(" s"),
      );
      await page.waitForTimeout(1000);
      if (process.env.TECH_CAPTURE)
        await page.screenshot({ path: ".cache/ride" + i + ".png" });
      if (i === 5) {
        await page.waitForTimeout(14500);
        if (process.env.TECH_CAPTURE)
          await page.screenshot({ path: ".cache/cave.png" });
      }
      await page.waitForFunction(
        () => !document.querySelector("#stall").textContent.endsWith(" s"),
        null,
        { timeout: 60000 },
      );
      assert.equal(
        await page.locator("#place").textContent(),
        i === 1 ? "Düsseldorf" : i === 3 ? "Paris" : "Hội An",
      );
      await page.keyboard.press("r");
    }
  }
  assert.deepEqual(errors, []);
  console.log("WebGL 2, GLB, door, light, return, controls, export OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
