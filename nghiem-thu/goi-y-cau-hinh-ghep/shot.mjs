// Chụp tab Gợi ý cấu hình (server thử của nhánh, kết quả đặt vào gói mẫu bằng __gbPatch), mở mọi thẻ, ảnh từng thẻ + đầu danh sách.
// node shot.mjs <url> <runs.json> <outDir>
import fs from "node:fs"; import path from "node:path";
const [url, file, outDir] = process.argv.slice(2);
const { chromium } = await import("/home/user/wt-pr4/web/test/node_modules/playwright-core/index.mjs");
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const RICH = "IB2600586587";
fs.mkdirSync(outDir, { recursive: true });
for (const x of JSON.parse(fs.readFileSync(file, "utf8"))) {
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 });
  await page.route((u) => !/^http:\/\/127\.0\.0\.1:\d+\//.test(u.href), (route) => route.fulfill({ status: 200, body: "" }));
  await page.addInitScript((p) => { window.__gbPatch = p; }, { colls: { configmatch: { [RICH]: { at: "2026-12-08T00:00:00Z", result: x.r } } } });
  await page.goto(`${url}#goi/${RICH}`);
  await page.locator('#dtabs [data-dt="config"]').click();
  await page.waitForSelector("#dbody .cfgcard");
  await page.locator("#dbody details.cfgcard").evaluateAll((ds) => ds.forEach((d) => { d.open = true; }));
  // Bảng check thu gọn để ảnh gọn: giữ dòng không đạt.
  await page.waitForTimeout(300);
  const name = `${x.key.replace(/^IB2600/, "")}${x.size ? `-${x.size}` : ""}`.replace(/[^\w.-]+/g, "_");
  const list = page.locator("#dbody .cfglist");
  const box = await page.locator("#dbody").boundingBox();
  const lb = await list.boundingBox();
  await page.screenshot({ path: path.join(outDir, `${name}-dau.png`), clip: { x: box.x, y: box.y, width: box.width, height: Math.min(lb.y - box.y + 60, 700) } });
  const cards = page.locator("#dbody .cfgcard");
  for (const i of x.cards || []) {
    const c = cards.nth(i);
    await c.scrollIntoViewIfNeeded();
    // Chỉ phần đầu thẻ (tiêu đề + bộ phận + Lệch HSMT), không cả bảng check.
    const cb = await c.boundingBox(), grid = await c.locator("table").first().boundingBox().catch(() => null);
    const h = grid ? Math.max(80, grid.y - cb.y + 40) : Math.min(cb.height, 500);
    await page.screenshot({ path: path.join(outDir, `${name}-the${i + 1}.png`), clip: { x: cb.x, y: cb.y, width: cb.width, height: Math.min(h, 600) }, fullPage: true });
  }
  console.log(name, await cards.count(), "thẻ");
  await page.close();
}
await browser.close();
