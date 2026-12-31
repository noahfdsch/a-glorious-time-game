// The new interface: everything can be done with the mouse.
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
  const page = await browser.newPage({
    viewport: { width: 1080, height: 675 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 350));
  });
  page.setDefaultTimeout(18000);
  // Loading takes longer than any step afterwards.
  page.setDefaultNavigationTimeout(45000);
  const prompt = page.locator("#ui-prompt"),
    goods = page.locator("#ui-goods");
  async function start(spot) {
    await page.goto("about:blank");
    await page.goto(server.resolvedUrls.local[0] + "#ort=" + spot);
    await page.locator("#message").waitFor({ state: "hidden" });
  }
  // Clicks near the left end. A button must stay where the mouse finds it.
  async function click(button) {
    await button.waitFor();
    await page.waitForTimeout(900);
    const box = await button.boundingBox();
    const x = box.x + 14,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.waitForTimeout(400);
    const now = await button.boundingBox();
    assert.ok(Math.hypot(now.x - box.x, now.y - box.y) < 6, "button jumped");
    await page.mouse.click(x, y);
  }

  // The lounger offers itself from a distance. She walks there on her own.
  await start("105.5,20,1.57,0.1");
  assert.match(await prompt.innerText(), /Auf die Liege legen/);
  await click(prompt);
  await prompt.filter({ hasText: "Aufstehen" }).waitFor();
  await click(prompt);
  await prompt.filter({ hasText: "Auf die Liege legen" }).waitFor();

  // The map brings no switch between the old drafts with it.
  await page.keyboard.press("k");
  await page.locator("#ui-map").waitFor();
  assert.equal(await page.locator("#ui-switch").count(), 0);
  await page.keyboard.press("k");
  await page.locator("#ui-map").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#ui-switch").count(), 0);

  // Browsing at the comic stand.
  await start("-4,94.6,-1.2,0.1");
  assert.match(await prompt.innerText(), /Comics genauer ansehen/);
  await click(prompt);
  await goods.waitFor();
  const title = await goods.locator("b").innerText();
  await click(goods.locator('[data-key="KeyD"]'));
  await page.waitForFunction(
    (old) => document.querySelector("#ui-goods b").textContent !== old,
    title,
  );
  await click(goods.locator('[data-key="KeyE"]'));
  await goods.getByText("zurücklegen").waitFor();
  await click(goods.locator('[data-key="Escape"]'));
  await goods.waitFor({ state: "hidden" });
  await prompt.filter({ hasText: "Comics genauer ansehen" }).waitFor();

  await page.locator('#ui-tools [data-tool="map"]').click();
  // The pin itself has no size, only its number.
  await page.locator('#ui-map .pin:has-text("Aussichtspunkt") > b').click();
  await prompt.filter({ hasText: "Himmel wählen" }).waitFor();

  // Every sky can be clicked, the button to close covers none of them.
  await click(prompt);
  await prompt.filter({ hasText: "Auswahl schließen" }).waitFor();
  const skies = page.locator("#moods button");
  for (let i = 0; i < (await skies.count()); i++) {
    await skies.nth(i).click();
    assert.equal(await skies.nth(i).getAttribute("aria-pressed"), "true");
  }
  assert.deepEqual(errors, []);
  console.log("Loungers, browsing, map and skies by mouse OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
