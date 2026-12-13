const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  fs.mkdirSync("/tmp/shots", { recursive: true });
  const browser = await chromium.launch({
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const shot = async (path) => {
    for (let i = 0; i < 3; i++) {
      try {
        await page.screenshot({ path, timeout: 45000 });
        return;
      } catch (e) {
        console.log("retry screenshot", path, i + 1);
        await page.waitForTimeout(1500);
      }
    }
    console.log("FAILED SCREENSHOT", path);
  };
  const errors = [];
  page.on("pageerror", (e) => errors.push("PAGEERROR: " + e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push("CONSOLE: " + msg.text());
  });

  await page.goto("http://127.0.0.1:4173", { waitUntil: "networkidle" });
  await page.waitForTimeout(5000);
  await shot("/tmp/shots/01-hero.png");

  const positions = await page.evaluate(() => {
    const get = (id) => {
      const el = document.getElementById(id);
      return el ? { top: el.offsetTop, height: el.offsetHeight } : null;
    };
    return {
      scale: get("scale"),
      pour: get("pour"),
      noise: get("noise"),
      intelligence: get("intelligence"),
      explore: get("explore"),
      method: get("method"),
      doc: document.body.scrollHeight,
    };
  });
  console.log("POSITIONS", JSON.stringify(positions));

  await page.evaluate((y) => window.scrollTo(0, y), positions.scale.top + 100);
  await page.waitForTimeout(1400);
  await shot("/tmp/shots/02-scale.png");

  for (const [name, fraction] of [
    ["03-pour-collection", 0.03],
    ["04-pour-analysis", 0.28],
    ["05-pour-patterns", 0.52],
    ["06-pour-detection", 0.72],
    ["07-pour-intelligence", 0.94],
  ]) {
    const y = positions.pour.top + (positions.pour.height - 900) * fraction;
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(1100);
    await shot(`/tmp/shots/${name}.png`);
  }

  for (const [name, fraction] of [
    ["08-noise", 0.08],
    ["09-signal", 0.82],
  ]) {
    const y = positions.noise.top + (positions.noise.height - 900) * fraction;
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(1200);
    await shot(`/tmp/shots/${name}.png`);
  }

  for (const [name, id] of [
    ["10-intelligence", "intelligence"],
    ["11-dashboard", "explore"],
    ["12-method", "method"],
  ]) {
    await page.evaluate((yy) => window.scrollTo(0, yy), positions[id].top + 80);
    await page.waitForTimeout(1400);
    await shot(`/tmp/shots/${name}.png`);
  }

  // Explorer interaction checks
  await page.evaluate((yy) => window.scrollTo(0, yy), positions.explore.top + 1500);
  await page.waitForTimeout(1000);
  const search = page.getByPlaceholder("Source index, time or amount…");
  await search.fill("203868");
  await page.waitForTimeout(600);
  await shot("/tmp/shots/13-explorer-search.png");
  await search.fill("");
  await page.locator("select").selectOption("fraud");
  await page.waitForTimeout(600);
  await shot("/tmp/shots/14-explorer-fraud.png");
  const firstRow = page.locator("tbody tr").first();
  await firstRow.click();
  await page.waitForTimeout(500);
  await shot("/tmp/shots/15-explorer-detail.png");

  // Mobile pass
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
  await shot("/tmp/shots/16-mobile-hero.png");
  const mobilePour = await page.evaluate(() => {
    const el = document.getElementById("pour");
    return el.offsetTop + (el.offsetHeight - 844) * 0.52;
  });
  await page.evaluate((yy) => window.scrollTo(0, yy), mobilePour);
  await page.waitForTimeout(1200);
  await shot("/tmp/shots/17-mobile-pour.png");

  console.log("ERRORS", JSON.stringify(errors, null, 2));
  await browser.close();
})();