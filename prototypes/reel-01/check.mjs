// node prototypes/reel-01/check.mjs [path-to-local-chromium] [--live]
// --live targets the repository's Live Server on loopback instead of opening the file.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const args = process.argv.slice(2);
const live = args.includes("--live");
const preview = live
  ? new URL("http://127.0.0.1:5500/prototypes/reel-01/index.html")
  : new URL("index.html", import.meta.url);
const browser = await chromium.launch({
  executablePath: args.find((arg) => arg !== "--live"),
  args: ["--disable-background-networking", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
});

try {
  console.log(preview.href);
  for (const width of [1280, 390]) {
    const page = await browser.newPage({
      viewport: { width, height: 800 },
      offline: !live,
      serviceWorkers: "block",
    });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (live ? url.origin === preview.origin : url.protocol === "file:") return route.continue();
      errors.push(url.href);
      return route.abort();
    });
    page.on("response", (response) => {
      if (!response.ok()) errors.push([response.status(), response.url()]);
    });
    await page.goto(preview.href);
    const layout = await page.evaluate(async () => {
      await document.fonts.ready;
      const card = document.querySelector("article").getBoundingClientRect();
      const form = document.querySelector("form").getBoundingClientRect();
      return {
        loadedImages: Array.from(document.images).filter((img) => img.naturalWidth > 0).length,
        iconWidth: document.querySelector("header svg").clientWidth,
        columns: getComputedStyle(document.querySelector("main")).gridTemplateColumns,
        stacked: form.top >= card.bottom,
        fonts: Array.from(document.fonts, (font) => font.status),
      };
    });
    assert.equal(layout.loadedImages, 2, "Both the wordmark and vehicle must load");
    assert.equal(layout.iconWidth, 20);
    assert.notEqual(layout.columns, "none");
    assert.equal(layout.stacked, width <= 900);
    assert.deepEqual(layout.fonts, ["loaded", "loaded"]);
    console.log(`${width}px PASS images, icon, layout and fonts`);
    const records = () => page.evaluate(() => enquiries);
    const message = page.getByRole("textbox", { name: "Message" });
    const save = page.getByRole("button", { name: "Save enquiry locally" });
    const reference = await page.getByRole("article").getByText("MMS-001").innerText();
    await page.getByRole("form").getByText(`Vehicle reference ${reference}`).waitFor();

    for (const blank of ["", "   "]) {
      await message.fill(blank);
      await save.click();
      await page.getByRole("alert").waitFor();
      assert.equal(await message.getAttribute("aria-invalid"), "true");
      assert.deepEqual(await records(), []);
    }
    console.log(`${width}px PASS empty and whitespace messages — 0 records`);

    await page.getByRole("button", { name: "Test drive" }).click();
    const expected = [{ vehicleRef: reference, message: "Could I book a test drive for Saturday morning?" }];
    await save.click();
    await page.getByRole("status").getByText(new RegExp(reference)).waitFor();
    assert.deepEqual(await records(), expected);
    console.log(`${width}px PASS valid message — 1 record for ${reference}`);

    const saved = page.getByRole("button", { name: "Enquiry saved" });
    assert.ok(await saved.isDisabled());
    await saved.click({ force: true });
    // Exercise the submit handler independently of the disabled button.
    await page.getByRole("form").evaluate((form) => form.requestSubmit());
    assert.deepEqual(await records(), expected);
    await page.getByText("1 local enquiry").waitFor();
    console.log(`${width}px PASS repeat click and direct resubmit — still 1 record`);

    await page.reload();
    assert.deepEqual(await records(), []);
    assert.equal(await message.inputValue(), "");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.ok(await page.evaluate(() => Array.from(document.images).every((img) => img.naturalWidth)));
    assert.deepEqual(errors, []);
    console.log(`${width}px PASS refresh — 0 records, local assets only, no overflow`);
    await page.close();
  }
} finally {
  await browser.close();
}
