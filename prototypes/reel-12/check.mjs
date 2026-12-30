// Start serve.mjs first. Pass a local Chromium executable as the optional first argument.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const origin = "http://127.0.0.1:5512";
const browser = await chromium.launch({
  executablePath: process.argv[2],
  args: ["--disable-background-networking", "--no-proxy-server", "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"],
});

async function check(width, height) {
  const mobile = width === 360;
  const page = await browser.newPage({
    viewport: { width, height }, isMobile: mobile, hasTouch: mobile, serviceWorkers: "block",
  });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin && route.request().method() === "GET") return route.continue();
    errors.push(url.href);
    return route.abort();
  });

  const table = page.getByRole("table");
  const dialog = page.getByRole("dialog");
  const cards = page.getByRole("region", { name: "Fictional vehicles" }).getByRole("button");
  const status = page.getByRole("status");
  const activate = (item) => mobile ? item.tap() : item.click();
  const keys = async (...sequence) => {
    for (const key of sequence) await page.keyboard.press(key);
  };
  async function focused(item) {
    await item.waitFor();
    assert.ok(await item.evaluate((el) =>
      el === document.activeElement && el.matches(":focus-visible") && getComputedStyle(el).outlineStyle !== "none"
    ), "Expected visible keyboard focus on " + await item.innerText());
  }
  async function fits() {
    assert.equal(await page.evaluate(() => innerWidth), width);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const clipped = await page.locator("button:visible, th, td").evaluateAll((items) =>
      items.filter((item) => item.scrollWidth > item.clientWidth + 1).map((item) => item.innerText)
    );
    assert.deepEqual(clipped, []);
  }
  async function values(expected) {
    const actual = await table.getByRole("cell").allInnerTexts();
    assert.deepEqual(actual.slice(1).map((text) => text.replace(/\s+/g, " ")), expected);
  }

  await page.goto(origin);
  await cards.nth(2).waitFor();
  assert.equal(await cards.count(), 3);
  assert.equal(await table.count(), 0);
  await activate(cards.nth(0));
  await table.getByText("Choose another").waitFor();
  await activate(cards.nth(1));
  await values(["R 219 900", "R 348 500", "0 km", "32 400 km", "2026", "2023", "None", "Full"]);
  assert.equal(await page.getByRole("button", { pressed: true }).count(), 2);
  await fits();
  console.log(width, "PASS two selections and four rows");

  await activate(cards.nth(0));
  assert.match(await status.innerText(), /already selected/);
  assert.equal(await dialog.count(), 0);
  await values(["R 219 900", "R 348 500", "0 km", "32 400 km", "2026", "2023", "None", "Full"]);
  console.log(width, "PASS repeat choice keeps order and values");

  await activate(cards.nth(2));
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await table.getByText("32 400 km").waitFor();
  await activate(cards.nth(2));
  await activate(dialog.getByRole("button", { name: "Replace Kora X" }));
  await values(["R 219 900", "R 289 000", "0 km", "Unknown", "2026", "2024", "None", "Partial"]);
  await fits();
  console.log(width, "PASS cancel, replace second, zero vs missing mileage");

  await page.reload();
  await cards.first().waitFor();
  assert.equal(await table.count(), 0);
  // From the fresh page through clearing, keyboard events are the only user input.
  await keys("Tab");
  await focused(cards.nth(0));
  await keys("Enter", "Tab", "Space", "Tab", "Enter");
  await page.getByRole("dialog", { name: /Luma GT/ }).waitFor();
  await focused(dialog.getByRole("button", { name: "Replace Vela S" }));
  await keys("Escape");
  await focused(cards.nth(2));
  await keys("Space");
  await dialog.waitFor();
  await keys("Enter");
  await focused(cards.nth(2));
  await values(["R 289 000", "R 348 500", "Unknown", "32 400 km", "2024", "2023", "Partial", "Full"]);
  await keys("Tab", "Tab");
  await focused(page.getByRole("button", { name: "Remove Luma GT" }));
  await keys("Space");
  await focused(cards.nth(2));
  await table.getByText("Choose another").waitFor();
  await keys("Tab", "Shift+Tab", "Tab");
  await focused(page.getByRole("button", { name: "Clear all" }));
  await keys("Enter");
  await focused(cards.nth(0));
  assert.equal(await table.count(), 0);
  assert.match(await status.innerText(), /0 of 2/);
  console.log(width, "PASS keyboard only, focus, Escape, replace first, remove, clear and refresh");

  await page.goto(origin + "/?empty");
  await page.getByText("No vehicles to compare.").waitFor();
  assert.equal(await page.getByRole("button").count(), 0);
  assert.equal(await table.count(), 0);
  await fits();
  assert.deepEqual(errors, []);
  console.log(width, "PASS empty list, no overflow, no browser errors or external requests");
  await page.close();
}

try {
  await check(1280, 900);
  await check(360, 800);
} finally {
  await browser.close();
}
