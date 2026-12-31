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
  async function snap(name) {
    if (process.env.TECH_CAPTURE)
      await page.screenshot({ path: ".cache/" + name + ".png" });
  }
  const press = (key) => page.keyboard.press(key);
  const prompt = (text) =>
    page.locator("#stall").filter({ hasText: text }).waitFor();

  const { keyboard, mouse } = page;
  const wait = (ms) => page.waitForTimeout(ms);
  async function turn(dx) {
    await mouse.move(530, 330);
    await mouse.down();
    await mouse.move(530 + dx, 330, { steps: 10 });
    await mouse.up();
    await wait(380);
  }
  async function move(key, axis, goal, sign = 1) {
    await keyboard.down(key);
    try {
      await page.waitForFunction(
        ([axis, goal, sign]) => {
          const position = document
            .querySelector("output")
            .textContent.match(/Position ([-.0-9]+) . ([-.0-9]+)/);
          return position && sign * Number(position[axis]) >= sign * goal;
        },
        [axis, goal, sign],
        { timeout: 6000 },
      );
    } finally {
      await keyboard.up(key);
    }
    await wait(420);
  }
  await prompt("Geschirr");
  await wait(500);
  await snap("home-entry");
  await move("w", 1, 6.5);
  await snap("home-harness");
  await move("s", 1, 4.15, -1);
  await press("e");
  await wait(2700);
  await snap("home-west");
  await move("w", 1, 9.3);
  await snap("home-east");
  for (let i = 0; i < 4; i++) {
    await turn(262);
    await snap("home-rotate" + i);
    assert.equal(await page.locator("#place").textContent(), "Wiesenhaus");
  }
  await move("s", 1, 4.24, -1);
  // A window closes the back of the house. The front door is the only way out.
  await turn(-262);
  await keyboard.down("w");
  await wait(2500);
  await keyboard.up("w");
  const [, z] = (await page.locator("output").textContent()).match(
    /Position [-.0-9]+ . ([-.0-9]+)/,
  );
  assert.ok(Number(z) > 14.5 && Number(z) < 17.9, z);
  await snap("home-north");
  await move("s", 2, 14, -1);
  await snap("home-return");
  await move("s", 2, 4, -1);
  await snap("home-out");
  assert.equal(await page.locator("#place").textContent(), "Zuhause");
  await press("k");
  await place(page, "Zuhause").click();
  await wait(600);
  await snap("garden-start");
  await move("w", 2, 21);
  await move("a", 1, -11, -1);
  await snap("garden-crossing");
  assert.equal(await page.locator("#place").textContent(), "Zuhause");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.httpServer.close();
}
