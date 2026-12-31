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
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  page.setDefaultTimeout(30000);
  await page.goto(server.resolvedUrls.local[0] + look);
  await begin(page);
  async function jump(name) {
    await page.keyboard.press("k");
    await place(page, name).click();
    await page.waitForTimeout(1400);
  }
  async function snap(name) {
    if (process.env.TECH_CAPTURE)
      await page.screenshot({ path: ".cache/" + name + ".png" });
  }
  const output = page.locator("output");
  const press = (key) => page.keyboard.press(key);
  const prompt = (text) =>
    page.locator("#stall").filter({ hasText: text }).waitFor();
  await prompt("Geschirr");
  await snap("harness");
  await press("e");
  await prompt("You wanna go out?");
  await page.waitForFunction(() =>
    document.querySelector("output").textContent.includes("George Warten"),
  );
  await snap("welcome");
  await press("t");
  await press("t");
  assert.equal(await page.locator("#tempo").innerText(), "3,25 m/s");
  await press("t");
  await jump("Reisfelder");
  await snap("rice");
  await jump("Hội An");
  await snap("oldtown");
  await page.keyboard.down("ArrowRight");
  await page.waitForTimeout(770);
  await page.keyboard.up("ArrowRight");
  await snap("canal");
  await jump("Nokomi");
  await press("e");
  await prompt("Ramen am Fenster");
  await snap("noodles");
  await press("Escape");
  await jump("Ninh Bình");
  await snap("ducks");
  await press("e");
  await prompt("picken");
  await snap("feeding");
  await jump("Parkblick");
  assert.equal(await page.locator("#paris").innerText(), "Paris C");
  await snap("montmartreC");
  await press("p");
  await page.waitForTimeout(300);
  assert.equal(await page.locator("#paris").innerText(), "Paris B");
  await snap("montmartreB");
  await press("p");
  await jump("Boulderwand");
  await press("e");
  await prompt("Wand · 6 s");
  await snap("climbstart");
  await prompt("Wand · 4 s");
  await snap("ascent");
  await prompt("Wand · 1 s");
  await snap("lip");
  await page.waitForTimeout(1400);
  await snap("top");
  await jump("Jeepney");
  await snap("jeep-parked");
  await press("e");
  await prompt("Jeepney · 9 s");
  await snap("jeep-launch");
  await prompt("Jeepney · 5 s");
  await snap("jeep-rear");
  await prompt("Jeepney · 2 s");
  await snap("jeep");
  await page.waitForTimeout(2450);
  await snap("arrivalCafe");
  assert.equal(await page.locator("#place").textContent(), "Düsseldorf");
  await jump("Boot");
  await press("e");
  for (const second of [5, 12, 15, 18, 21]) {
    await prompt("Boot · " + (23 - second) + " s");
    await snap("boat" + second);
  }
  await page.waitForFunction(
    () => !document.querySelector("#stall").textContent.endsWith(" s"),
  );
  await snap("dock");
  assert.equal(await page.locator("#place").textContent(), "Hội An");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
