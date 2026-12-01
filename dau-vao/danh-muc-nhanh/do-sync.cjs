// node do-sync.cjs <playwright dir> <port> <cn dir> [ms] : màn Thông số, 436 NCC (serve-full.mjs), không bản lưu;
// bản NCC mới (depco-power đổi) về sau ms (fake-shim patch.catchUp, như catchUp của shim.js). Đo bấm → hiện danh sách,
// số worker tạo / dừng, CPU tiến trình trình duyệt (tổng các tiến trình con của Edge qua CDP Performance không có: đo wall).
const fs = require("fs"), path = require("path");
const { chromium } = require(path.join(process.argv[2], "playwright"));
const BASE = `http://127.0.0.1:${process.argv[3]}`, ms = +(process.argv[5] || 15000);
const depco = JSON.parse(fs.readFileSync(path.join(process.argv[4], "depco-power.json"), "utf8"));
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript(([d, ms]) => {
    window.__gbPatch = { catchUp: { ms, colls: { supplier: { "depco-power": { ...d, testMark: 1 } } } } };
    const n = (window.__w = { made: 0, stopped: 0 }), W = window.Worker;
    window.Worker = class extends W { constructor(u, o) { super(u, o); n.made++; } terminate() { n.stopped++; return super.terminate(); } };
  }, [depco, ms]);
  await page.goto(BASE + "/");
  await page.waitForSelector('button[data-catopen="engine"]');
  const c0 = await page.evaluate(() => performance.now());
  await page.click('button[data-catopen="engine"]');
  await page.locator("#catBody [data-catitem]").first().waitFor({ timeout: 600000 });
  // Danh sách đầu có thể là bản cũ (dựng xong trước khi bản mới về): chờ tới khi không còn worker nào chạy dở.
  await page.waitForTimeout(1000);
  const c1 = await page.evaluate(() => performance.now()), w = await page.evaluate(() => window.__w);
  console.log(`bấm → hiện danh sách ${((c1 - c0) / 1000 - 1).toFixed(1)} s; worker tạo ${w.made}, dừng ${w.stopped} (bản mới về lúc +${ms / 1000} s sau khi trang chạy)`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
