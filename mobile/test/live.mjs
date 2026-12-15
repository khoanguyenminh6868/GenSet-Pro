// Thử tay với muasamcong THẬT (không chạy trong CI): mở một gói ở khổ điện thoại, bấm nút tải của trang, tải tệp, in kết quả.
// node test/live.mjs "<link gói thầu>"   (cần playwright-core; PLAYWRIGHT = đường dẫn gói, GENBID_CHROME = chrome.exe tuỳ chọn)
import { createRequire } from "node:module";
import { BRIDGE, listScript, getScript } from "../src/injected.js";
import { SHARE, nameFromHeader } from "../src/names.js";
const require = createRequire(import.meta.url);
const { chromium, devices } = require(process.env.PLAYWRIGHT || "playwright-core");
const b = await chromium.launch({ headless: false, ...(process.env.GENBID_CHROME ? { executablePath: process.env.GENBID_CHROME } : { channel: "msedge" }) });
const { defaultBrowserType, ...phone } = devices["Pixel 7"];
const ctx = await b.newContext(phone);
const page = await ctx.newPage();
const got = [], bad = [];
await page.exposeFunction("__post", (s) => { const m = JSON.parse(s); got.push(m); console.log("->", m.type, m.name || m.notifyNo || m.path || "", (m.url || m.error || m.message || (m.files && m.files.length + " tệp") || "").slice(0, 130)); });
await page.addInitScript("window.ReactNativeWebView={postMessage:(s)=>window.__post(s)};" + BRIDGE);
page.on("request", (r) => { if (/localhost:1234/.test(r.url())) bad.push(r.url()); });
page.on("pageerror", (e) => console.log("lỗi trang:", e.message.slice(0, 150)));
try {
  await page.goto(process.argv[2], { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.evaluate(LIST);
  for (let i = 0; i < 60 && !got.some((m) => m.type === "list"); i++) await page.waitForTimeout(500);
  const list = got.find((m) => m.type === "list");
  for (const f of list?.files || []) console.log("   ", f.id, f.name);
  console.log("== bấm nút tải của trang");
  const n = got.length;
  const btn = page.locator(".file-download-all").first();
  console.log("nút:", (await btn.evaluate((e) => e.outerHTML).catch(() => "không có")).slice(0, 300));
  await btn.evaluate((e) => e.click()).catch(() => {});
  await page.waitForTimeout(8000);
  console.log("tin mới:", got.length - n, "| hộp lỗi:", await page.locator(".ant-modal-confirm-error, .swal2-popup").allInnerTexts());
  if (list?.files?.[0]) {
    console.log("== tải từ danh sách của app");
    await page.evaluate(getScript(list.files[0]));
    await page.waitForTimeout(4000);
  }
  console.log("== nút Tải TBMT");
  await page.evaluate(() => document.querySelector('a[href="#info-general"]')?.click());
  await page.evaluate(() => [...document.querySelectorAll("span.tags-fileAttach")].find((e) => /Tải TBMT/.test(e.textContent))?.click());
  await page.waitForTimeout(12000);
  for (const m of got.filter((x) => x.type === "file")) {
    const r = await fetch(m.url); const len = (await r.arrayBuffer()).byteLength;
    console.log(SHARE.test(m.url) ? "link đúng dạng" : "LINK LẠ", r.status, len, nameFromHeader(Object.fromEntries(r.headers)));
  }
  console.log("gọi lọt tới localhost:1234:", bad.length);
} finally { await b.close(); }
