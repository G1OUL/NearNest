import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = process.env.PAGES_URL
  ? null
  : await preview({
      base: "/NearNest/",
      preview: { port: 4178, strictPort: true },
    });
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "chrome",
});
const page = await browser.newPage();
page.setDefaultTimeout(6500);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
const click = async (t) => page.getByText(t, { exact: true }).first().click();
const close = () => page.keyboard.press("Escape");
try {
  await page.goto(process.env.PAGES_URL || "http://localhost:4178/NearNest/");
  await page.waitForSelector("article");
  assert((await page.locator("article").count()) > 2);
  await click("Car wash needed");
  await click("Apply");
  await page.fill("[name=note]", "Available today");
  await click("Send request");
  await page
    .getByText(/Pending .*150/)
    .first()
    .waitFor();
  await close();
  await click("Switch account");
  await click("Priya Mehta");
  await page.locator(".hero").getByText(/Priya/).first().waitFor();
  await click("Car wash needed");
  await click("Select helper");
  await click("Start task");
  await click("Confirm completion");
  await click("Leave review");
  await close();
  await click("Switch account");
  await click("Aarav Shah");
  await page.locator(".hero").getByText(/Aarav/).first().waitFor();
  await page.reload();
  await page.click(".walletLink");
  assert.match(await page.innerText(".wallet"), /135/);
  assert.match(await page.innerText(".wallet .line"), /Minimum withdrawal\s*₹50/);
  await close();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(350);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert(
    await page.evaluate(() =>
      [...document.images].every((i) => i.naturalWidth > 0),
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed marketplace load, application, selection, completion, wallet persistence, mobile layout and images.",
  );
} catch (e) {
  console.error(errors, (await page.innerText("body")).slice(-800));
  throw e;
} finally {
  await browser.close();
  await server?.close();
}
