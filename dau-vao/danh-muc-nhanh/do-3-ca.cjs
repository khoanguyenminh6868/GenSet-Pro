// node do-3-ca.cjs <playwright dir> <port> : màn Thông số trên Edge, 436 NCC (serve-full.mjs), ba ca:
// (1) lần mở đầu, không bản lưu: bấm "Thông số" → hiện danh sách;
// (2) F5 có bản lưu: bấm → hiện danh sách;
// (3) có bản lưu, một NCC (depco-power) đổi lúc trang đang mở: từ lúc ghi NCC tới lúc worker trả danh mục mới.
const { chromium } = require(require("path").join(process.argv[2], "playwright"));
const BASE = `http://127.0.0.1:${process.argv[3] || 4391}`;
const probe = () => {
  window.__cats = 0;
  const W = window.Worker;
  window.Worker = class extends W { constructor(u, o) { super(u, o); this.addEventListener("message", (m) => { if (m.data?.cat) { window.__cats++; window.__catAt = performance.now(); } }); } };
};
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript(probe);
  const open = async (label) => {
    await page.goto(BASE + "/");
    await page.waitForSelector('button[data-catopen="engine"]');
    await page.waitForFunction(() => document.readyState === "complete");
    await page.waitForTimeout(3000);
    const c0 = await page.evaluate(() => performance.now());
    await page.click('button[data-catopen="engine"]');
    await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 600000 });
    const c1 = await page.evaluate(() => performance.now());
    console.log(`${label}: ${((c1 - c0) / 1000).toFixed(1)} s`);
  };
  await open("(1) lần mở đầu, không bản lưu");
  await page.waitForTimeout(20000); // worker lưu
  await open("(2) F5, có bản lưu");
  await page.waitForTimeout(3000);
  const n = await page.evaluate(() => window.__cats);
  const t0 = await page.evaluate(async () => { const a = performance.now(); const db = await window.claude.use("db"); await db.doc("supplier/depco-power").update({ testMark: 1 }); return a; });
  await page.waitForFunction((n) => window.__cats > n, n, { timeout: 600000, polling: 200 });
  const t1 = await page.evaluate(() => window.__catAt);
  console.log(`(3) 1 NCC đổi (depco-power), có bản lưu: ${((t1 - t0) / 1000).toFixed(1)} s`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
