import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";

// Eating in Hội An and Paris, and stepping off the boat at the jetty.
const browser = await chromium.launch({
  channel: existsSync(
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  )
    ? "msedge"
    : undefined,
});
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const errors = [];
async function visit(spot, play) {
  const page = await browser.newPage({
    viewport: { width: 1080, height: 675 },
  });
  page.setDefaultTimeout(45000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 300));
  });
  await page.goto(server.resolvedUrls.local[0] + "#ort=" + spot);
  await page.locator("#message").waitFor({ state: "hidden" });
  const says = (text) =>
    page.waitForFunction(
      (t) => {
        const hint = document.querySelector("#stall");
        return !hint.hidden && hint.textContent.includes(t);
      },
      text,
    );
  await play(page, says);
  await page.close();
}
try {
  await Promise.all([
    visit("179.5,125,-1.57,0.2", async (page, says) => {
      await says("Eine Schüssel Bún chả essen");
      await page.keyboard.press("e");
      await says("Guten Appetit!");
      await says("Das war lecker!");
      await page.locator("body:not(.browsing)").waitFor();
      await says("Eine Schüssel Bún chả essen");
    }),
    (async () => {
      await visit("-3,132,-1.57,0.2", async (page, says) => {
        await says("Crêpe oder Panini aussuchen");
        await page.keyboard.press("e");
        await says("Crêpe mit Condensed Milk · E kaufen");
        await page.waitForTimeout(1500);
        await page.keyboard.press("e");
        await says("Guten Appetit!");
        await says("Das war lecker!");
        await page.locator("body:not(.browsing)").waitFor();
        await page.waitForTimeout(1200);
        await page.keyboard.press("e");
        await says("Crêpe mit Condensed Milk · E kaufen");
        await page.waitForTimeout(1500);
        // The bar chooses and buys with the mouse as well.
        const bar = page.locator("#ui-goods");
        await bar.locator('[data-key="KeyD"]').click();
        await says("Panini Caprese · E kaufen");
        await bar.locator("b", { hasText: "Panini Caprese" }).waitFor();
        await bar.locator('[data-key="KeyE"]').click();
        await says("Guten Appetit!");
        // Walking on ends the closer look, the rest comes along.
        await page.waitForTimeout(1500);
        await page.keyboard.press("s");
        await page.locator("body:not(.browsing)").waitFor();
      });
      await visit("48,150,1.57,0.2", async (page, says) => {
        await says("Durch die Höhle fahren");
        await page.keyboard.press("e");
        await says("Boot · ");
        const output = page.locator("output");
        await page.waitForFunction(() =>
          document
            .querySelector("output")
            .textContent.includes("Position 187.00 / 143.30"),
        );
        // She can walk on from the jetty into town.
        await page.waitForTimeout(400);
        await page.keyboard.down("d");
        await page.waitForTimeout(1500);
        await page.keyboard.up("d");
        const [, x] = (await output.textContent()).match(/Position ([\d.]+)/);
        assert.ok(Number(x) < 185, "walked west, now at " + x);
        assert.equal(await page.locator("#place").textContent(), "Hội An");
      });
    })(),
  ]);
  assert.deepEqual(errors, []);
  console.log("Bún chả, crêpe, panini and jetty OK");
} finally {
  await browser.close();
  server.httpServer.close();
}
