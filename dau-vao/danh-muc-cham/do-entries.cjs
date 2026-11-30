// Mỗi lần "/catalog-worker.js" hiện trong performance resource của trang ứng với việc gì (băm của catStore hay tạo Worker).
const path = require("path");
const { chromium } = require(path.join(process.argv[2], "web", "test", "node_modules", "playwright"));
(async () => {
  const b = await chromium.launch({ channel: "msedge", headless: true });
  const page = await (await b.newContext()).newPage();
  await page.addInitScript(() => {
    const W = window.Worker; window.__w = [];
    window.Worker = class extends W { constructor(u, o) { window.__w.push(+(performance.now() / 1000).toFixed(2)); super(u, o); } };
  });
  await page.goto(`http://127.0.0.1:${process.argv[3]}/`);
  await page.waitForSelector('button[data-catopen="engine"]');
  await page.waitForTimeout(3000);
  await page.click('button[data-catopen="engine"]');
  await page.waitForTimeout(8000);
  console.log(JSON.stringify(await page.evaluate(() => ({
    workerTao: window.__w,
    resource: performance.getEntriesByType("resource").filter((e) => /catalog/.test(e.name)).map((e) => [e.name.replace(location.origin, ""), e.initiatorType, +(e.startTime / 1000).toFixed(2)]),
  })), null, 1));
  await b.close();
})();
