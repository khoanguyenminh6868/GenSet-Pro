// Màn "Thông số động cơ": đơn vị công suất như nguồn ghi (man-dong-co-2 việc 2, Khoa 14/12/2026 "nguồn sao ghi vậy"): kW → "kW",
// kWm → "kWm", HP → "HP", PS → "PS"; cùng số khác đơn vị là hai dòng, mỗi dòng đúng số NCC. Ảnh: SHOT_DIR=<thư mục> (1366 + 375, tỉ lệ 2).
import { test, expect } from "./fixtures.mjs";

const STD = { engine: [{ id: "engine:6BTA59G2", key: "6BTA59G2", hash: "h", model: "6BTA5.9-G2", make: "Cummins", fields: {
  power_kwm: [{ value: { rating: "standby", rpm: 1500, kwm: 106 }, unit: "kW", cond: { rating: "standby", rpm: 1500 }, suppliers: 2, ids: ["hosem-power", "kaichen-jiangsu"] },
    { value: { rating: "standby", rpm: 1500, kwm: 106 }, unit: "kWm", cond: { rating: "standby", rpm: 1500 }, suppliers: 1, ids: ["tecgen-fujian"] }],
  power_hp: [{ value: { rating: null, rpm: null, hp: 142 }, unit: "hp", suppliers: 1, ids: ["hosem-power"] }, { value: { rating: null, rpm: null, hp: 144 }, unit: "PS", suppliers: 1, ids: ["kaichen-jiangsu"] }] } }] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
async function openEng(page, key) {
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head");
  const row = page.locator(`#catBody tr[data-catitem="${key}"]`);
  while (!(await row.count()) && (await page.locator("#catMore").count())) await page.locator("#catMore").click();
  await row.click();
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible();
}
test.use({ patch: { specstd: STD }, ...(process.env.SHOT_DIR ? { deviceScaleFactor: 2 } : {}) });
for (const [vp, tag] of [[null, "may-tinh"], [{ width: 375, height: 812 }, "dien-thoai"]]) {
  test.describe(tag, () => {
    if (vp) test.use({ viewport: vp });
    test("kW / kWm / HP / PS như nguồn; cùng số khác đơn vị là hai dòng", async ({ page }) => {
      test.setTimeout(120000);
      await openEng(page, "6BTA59G2");
      const p = page.locator("#catBody dt", { hasText: "Công suất động cơ" }).first().locator("xpath=following-sibling::dd[1]");
      // `:scope > div`: dòng điều kiện "•" là div lồng trong số (tach-dieu-kien, Khoa 15/12/2026 C1).
      await expect(p.locator(":scope > div").nth(0)).toContainText("106 kW (2 nhà cung cấp");
      await expect(p.locator(":scope > div").nth(1)).toContainText("106 kWm (1 nhà cung cấp");
      await expect(p).toContainText("142 HP");
      await expect(p).toContainText("144 PS");
      if (process.env.SHOT_DIR) {
        const w = page.viewportSize().width;
        await page.setViewportSize({ width: w, height: w < 500 ? 1500 : 1100 });
        await page.evaluate(() => document.querySelectorAll(".mscroll").forEach((x) => { x.scrollTop = 0; }));
        await page.waitForTimeout(200);
        await page.screenshot({ path: `${process.env.SHOT_DIR}/don-vi-nguon-${tag}.png` });
      }
    });
  });
}
