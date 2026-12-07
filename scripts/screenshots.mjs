import { mkdirSync } from "node:fs";
import puppeteer from "puppeteer-core";

const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const BASE = "http://localhost:3000";
const OUT = "screenshots";

mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"],
});

const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(`console: ${message.text()}`);
});

await page.setViewport({ width: 1440, height: 1040, deviceScaleFactor: 1 });
await page.goto(BASE, { waitUntil: "networkidle0" });
await new Promise((resolve) => setTimeout(resolve, 800));
await page.screenshot({ path: `${OUT}/01-landing-hero.png` });
await page.screenshot({ path: `${OUT}/01-landing-full.png`, fullPage: true });

const clicked = await page.evaluate(() => {
  const button = Array.from(document.querySelectorAll("button")).find((element) =>
    element.textContent?.includes("Explore the live demo"),
  );
  if (!button) return false;
  button.click();
  return true;
});
console.log("demo click:", clicked);
await page.waitForFunction(() => window.location.pathname === "/dashboard", {
  timeout: 60000,
});
await page.waitForNetworkIdle({ idleTime: 600, timeout: 30000 }).catch(() => {});
await new Promise((resolve) => setTimeout(resolve, 600));
await page.screenshot({ path: `${OUT}/03-dashboard.png`, fullPage: true });

for (const [name, path] of [
  ["04-people", "/people"],
  ["05-person", "/people/paras-chopra-wingify"],
  ["06-compose", "/people/paras-chopra-wingify/compose"],
  ["07-profile", "/profile"],
  ["08-outreach", "/outreach"],
  ["09-data-health", "/data-health"],
  ["10-settings", "/settings"],
]) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle0" });
  await new Promise((resolve) => setTimeout(resolve, 500));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log("shot", name);
}

const mobile = await browser.newPage();
await mobile.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
await mobile.goto(BASE, { waitUntil: "networkidle0" });
await new Promise((resolve) => setTimeout(resolve, 700));
await mobile.screenshot({ path: `${OUT}/11-landing-mobile.png`, fullPage: true });
await mobile.goto(`${BASE}/dashboard`, { waitUntil: "networkidle0" });
await new Promise((resolve) => setTimeout(resolve, 500));
await mobile.screenshot({ path: `${OUT}/12-dashboard-mobile.png`, fullPage: true });
await mobile.goto(`${BASE}/people`, { waitUntil: "networkidle0" });
await new Promise((resolve) => setTimeout(resolve, 500));
await mobile.screenshot({ path: `${OUT}/13-people-mobile.png`, fullPage: true });

console.log("errors:", errors.length ? errors.slice(0, 20) : "none");
await browser.close();
