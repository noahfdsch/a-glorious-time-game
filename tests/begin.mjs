// Shared by the browser tests. STIL=bisher runs them in the previous look.
// They read the plain bar with all texts. tests/ui.mjs covers the new interface.
export const look =
  "?ui=bisher" + (process.env.STIL ? "&stil=" + process.env.STIL : "");

// Wait for the world. The new look starts with the wardrobe.
export async function begin(page) {
  await page.locator("#message").waitFor({ state: "hidden" });
  if (process.env.STIL === "bisher") return;
  await page.locator("#editor-done").click();
  await page.locator("body:not(.editing)").waitFor();
}
export const place = (page, name) =>
  page.locator('#map nav button[data-place="' + name + '"]');
