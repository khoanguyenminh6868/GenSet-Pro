// node do-trang.cjs <repoDir> <port> : đo màn Thông số trên Edge (Playwright), 436 NCC, lần mở đầu (không bản lưu) rồi F5 + mở lại.
const path = require("path");
const { chromium } = require(path.join(process.argv[2], "web", "test", "node_modules", "playwright"));
const BASE = `http://127.0.0.1:${process.argv[3] || 4391}`;
const probe = () => {
  const T = (window.__t = []), t0 = performance.now(), at = () => +((performance.now() - t0) / 1000).toFixed(2);
  const log = (e, x) => T.push([at(), e, x]);
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(u, o) {
      log("worker tạo", String(u));
      super(u, o);
      this.addEventListener("message", (m) => log("worker trả", m.data.cat ? "cat" : JSON.stringify(m.data).slice(0, 80)));
      this.addEventListener("error", () => log("worker lỗi"));
    }
    postMessage(m) { const a = performance.now(); super.postMessage(m); log("gửi worker", (m.suppliers ? "suppliers " + m.suppliers.length : Object.keys(m).join()) + " (" + ((performance.now() - a) / 1000).toFixed(2) + " s đồng bộ)"); }
    terminate() { log("worker dừng"); super.terminate(); }
  };
  // Khoảng luồng trang bị chặn (long task) để biết phần nào ăn luồng trang.
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.duration > 300) log("luồng trang bận", (e.duration / 1000).toFixed(2) + " s"); }).observe({ type: "longtask", buffered: true }); } catch {}
};
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.addInitScript(probe);
  const open = async (label) => {
    await page.goto(BASE + "/");
    // Chờ trang nạp NCC (nút Thông số có), rồi bấm như người dùng.
    await page.waitForSelector('button[data-catopen="engine"]');
    await page.waitForFunction(() => document.readyState === "complete");
    await page.waitForTimeout(3000);
    const c0 = await page.evaluate(() => performance.now());
    await page.click('button[data-catopen="engine"]');
    // Ca "NCC đổi giữa lúc dựng" (như catchUp / realtime / bot ghi): sửa một hồ sơ sau DOI giây.
    if (process.env.DOI && label.startsWith("lần mở đầu")) {
      await page.waitForTimeout(+process.env.DOI * 1000);
      await page.evaluate(async () => { const db = await window.claude.use("db"); await db.doc("supplier/depco-power").update({ testMark: 1 }); });
      console.log("  (đã sửa supplier/depco-power lúc +" + process.env.DOI + " s sau khi bấm)");
    }
    await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 600000 });
    const c1 = await page.evaluate(() => performance.now());
    const t = await page.evaluate(() => window.__t);
    console.log(`\n== ${label}: bấm → hiện danh sách ${((c1 - c0) / 1000).toFixed(1)} s (bấm lúc ${(c0 / 1000).toFixed(1)} s sau khi tải trang)`);
    for (const r of t) console.log("  " + r.join(" | "));
  };
  await open("lần mở đầu (chưa có bản lưu)");
  // Chờ worker kịp lưu bản dựng.
  await page.waitForTimeout(15000);
  await open("F5 rồi mở lại (có bản lưu)");
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
