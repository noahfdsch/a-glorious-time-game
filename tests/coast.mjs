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
  page.setDefaultTimeout(18000);
  // Loading takes longer than any step afterwards.
  page.setDefaultNavigationTimeout(45000);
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
  await jump("Mooncove Coffee");
  await snap("mooncove");
  await page.keyboard.press("e");
  if (process.env.STIL === "bisher") {
    await page
      .getByText("Dein vietnamesischer Eiskaffee ist fertig!", { exact: true })
      .waitFor();
    await page.keyboard.press("e");
    await page.getByText("E · Eiskaffee genießen", { exact: true }).waitFor();
  } else {
    // The new look has a card with several drinks.
    await page
      .getByText("Đá Xay Trà Xanh · Iced Green Tea · E bestellen")
      .waitFor();
    await page.waitForTimeout(1500);
    await page.keyboard.press("d");
    await page
      .getByText("Đá Xay Dâu Tằm · Iced Mulberry · E bestellen")
      .waitFor();
    await snap("mooncove-card");
    await page.keyboard.press("e");
    await page.getByText("Lass es dir schmecken!").waitFor();
    // After two sips she takes the glass along.
    await page.locator("body:not(.browsing)").waitFor();
  }
  await jump("Đà Nẵng");
  assert.match(await output.textContent(), /Licht 84 %/);
  await snap("dawn");
  await page.keyboard.press("e");
  await page.getByText("E · Aufstehen", { exact: true }).waitFor();
  await page.waitForTimeout(500);
  assert.match(await output.textContent(), /George Sitzen · 114.55 \/ 14.00/);
  await snap("pair");
  await page.mouse.move(350, 350);
  await page.mouse.down();
  await page.mouse.move(575, 370, { steps: 6 });
  await page.mouse.up();
  await snap("rest");
  // George is only off the ground for a moment, so start watching first.
  const descent = page.waitForFunction(() =>
    document.querySelector("output").textContent.includes("George Absteigen"),
  );
  await page.keyboard.press("e");
  await descent;
  await page.getByText("E · Auf die Liege legen", { exact: true }).waitFor();
  await jump("Đà Nẵng");
  await page.keyboard.down("s");
  await page.keyboard.down("a");
  await page.waitForFunction(
    () =>
      Number(
        document
          .querySelector("output")
          .textContent.match(/Position [\d.]+ \/ ([\d.]+)/)[1],
      ) > 21.3,
  );
  await page.keyboard.up("s");
  await page.keyboard.up("a");
  await page.keyboard.press("e");
  await page.getByText("E · Aufstehen", { exact: true }).waitFor();
  await page.waitForTimeout(600);
  assert.match(await output.textContent(), /George Sitzen · 114.55 \/ 26.00/);
  await snap("flat");
  await jump("Aussichtspunkt");
  await snap("globe");
  // Looking at the choices changes nothing yet.
  await page.keyboard.press("e");
  await page.waitForTimeout(1400);
  assert.match(await output.textContent(), /Licht 0 %/);
  assert.equal(
    await page.locator('#moods [aria-pressed="true"]').textContent(),
    "6 · Automatisch",
  );
  await page.keyboard.press("5");
  await page.waitForTimeout(1400);
  await snap("globe-night");
  assert.match(await output.textContent(), /Licht 100 %/);
  await page.keyboard.press("4");
  await page.waitForTimeout(1400);
  await snap("same-view");
  assert.match(await output.textContent(), /Licht 84 %/);
  await page.locator("#moods button").nth(2).click();
  await page.waitForTimeout(1400);
  assert.match(await output.textContent(), /Licht 64 %/);
  await page.keyboard.press("k");
  await page.locator("#moods").waitFor({ state: "hidden" });
  await page.keyboard.press("Escape");
  await page.keyboard.down("s");
  await page.waitForFunction(
    () => document.querySelector("#place").textContent === "Grüne Mitte",
  );
  await page.keyboard.up("s");
  await page.waitForTimeout(1400);
  // Walking backwards after the panorama must still take us south.
  assert.match(await output.textContent(), /Position 85\.\d+ \/ 6[678]\.\d+/);
  // The chosen sky stays, on foot and after a jump, until she chooses again.
  assert.match(await output.textContent(), /Licht 64 %/);
  await jump("Hội An");
  assert.match(await output.textContent(), /Licht 64 %/);
  await jump("Aussichtspunkt");
  await page.keyboard.press("e");
  await page.keyboard.press("6");
  await page.waitForTimeout(1400);
  assert.match(await output.textContent(), /Licht 0 %/);
  await page.keyboard.press("Escape");
  await jump("Ninh Bình");
  assert.match(await output.textContent(), /Licht 64 %/);
  await jump("Hội An");
  assert.match(await output.textContent(), /Licht 100 %/);
  await snap("lanterns");
  await jump("Grüne Mitte");
  await snap("summit");
  await jump("Boot");
  await page.keyboard.press("e");
  const pass = async (x) =>
    page.waitForFunction(
      (x) =>
        Number(
          document
            .querySelector("output")
            .textContent.match(/Position ([\d.]+)/)[1],
        ) >= x,
      x,
    );
  await pass(57);
  await page.mouse.move(450, 360);
  await page.mouse.down();
  await page.mouse.move(700, 390, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await snap("orbit");
  await page.keyboard.down("ArrowLeft");
  await page.waitForTimeout(750);
  await page.keyboard.up("ArrowLeft");
  await pass(71);
  await snap("rock");
  await pass(119);
  assert.match(await output.textContent(), /Licht 64 %/);
  await snap("tunnel");
  await pass(141);
  assert.match(await output.textContent(), /Licht 64 %/);
  await pass(157);
  assert.match(await output.textContent(), /Licht 100 %/);
  await snap("arrival");
  await pass(186.9);
  await page.waitForFunction(
    () => !document.querySelector("#stall").textContent.endsWith(" s"),
  );
  assert.equal(await page.locator("#place").textContent(), "Hội An");
  assert.deepEqual(errors, []);
  console.log(
    "Beach, chairs, lookout, lanterns, rafting, cave exit and arrival OK",
  );
} finally {
  await browser.close();
  server.httpServer.close();
}
