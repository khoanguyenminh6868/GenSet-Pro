// Thử tay bản Safari với muasamcong THẬT, khổ iPhone (Chromium giả lập, không phải Safari): node test/live-safari.mjs "<link gói>" [ảnh.png]
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT || "playwright-core");
const b = await chromium.launch({ headless: false, channel: "msedge" });
const { defaultBrowserType, ...phone } = devices["iPhone 14 Pro Max"];
const page = await (await b.newContext(phone)).newPage();
const down = [];
page.on("download", async (d) => { down.push(d); console.log("TẢI:", d.suggestedFilename(), fs.statSync(await d.path()).size); });
page.on("dialog", (d) => { console.log("hộp thoại:", d.message()); d.accept(); });
page.on("pageerror", (e) => console.log("lỗi trang:", e.message.slice(0, 150)));
await page.addInitScript({ path: new URL("../../web/vnegp.user.js", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1").replace(/%20/g, " ") });
try {
  await page.goto(process.argv[2], { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.getByRole("button", { name: "Tệp của gói" }).click();
  await page.locator("#vnegp-safari .row .n").first().waitFor({ timeout: 45000 });
  console.log("danh sách:", await page.locator("#vnegp-safari .row .n").allInnerTexts());
  if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
  const url = page.url();
  console.log("== Tải trong bảng"); await page.locator("#vnegp-safari .row button", { hasText: /^Tải$/ }).nth(1).click(); await page.waitForTimeout(6000);
  await page.getByRole("button", { name: "Đóng" }).click();
  console.log("== hai nút của trang liền nhau"); await page.evaluate(() => [...document.querySelectorAll(".file-download-all")].slice(0, 2).forEach((e) => e.click())); await page.waitForTimeout(6000);
  console.log("chờ tải:", await page.locator("#vnegp-safari a.b").count(), "| trang đứng yên:", page.url() === url);
  await page.locator("#vnegp-safari a.b").first().click(); await page.waitForTimeout(4000);
  console.log("== Tải TBMT"); await page.evaluate(() => { document.querySelector('a[href="#info-general"]')?.click(); [...document.querySelectorAll("span.tags-fileAttach")].find((e) => /Tải TBMT/.test(e.textContent))?.click(); }); await page.waitForTimeout(10000);
  console.log("tổng tệp tải:", down.length);
} finally { await b.close(); }
