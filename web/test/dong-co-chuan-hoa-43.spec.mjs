// Màn "Thông số động cơ" sau dong-co-chuan-hoa-43 (Khoa 14/12/2026): (1) model chỉ có HP hiện HP của bản chuẩn (lượt tải `power_hp`);
// (2) một mục công suất không đọc được → CHỈ mục đó hiện chữ nguồn nguyên văn, các số khác vẫn là bản chuẩn; (3) ô hai tốc độ là một
// giá trị "1500 / 1800 rpm", số đơn vẫn hiện. Dữ liệu thử (dạng như doc thật yangdong Y4100 / fdk-energy 6BT5.9-G2 / WP4D66E200).
// Ảnh nghiệm thu: SHOT_DIR=<thư mục> thì chụp máy tính 1366 + điện thoại 375, tỉ lệ điểm ảnh 2.
import { test, expect } from "./fixtures.mjs";

const doc = (key, model, make, fields) => ({ id: `engine:${key}`, key, hash: "h", model, make, fields });
const STD = { engine: [
  // Chỉ HP (yangdong "Rated power (HP) | 75/3000"): 75 HP @ 3000 rpm. Tốc độ: số đơn + ô hai tốc độ.
  doc("1104C44TAG2", "1104C-44TAG2", "Perkins", {
    power_hp: [{ value: { rating: null, rpm: 3000, hp: 75 }, unit: "hp", cond: { rpm: 3000 }, raw: "75/3000", suppliers: 1, ids: ["hosem-power"] }],
    speed: [{ value: 1500, unit: "rpm", suppliers: 2, ids: ["hosem-power", "kaichen-jiangsu"] }, { value: [1500, 1800], unit: "rpm", raw: "1500 RPM (50Hz) / 1800 RPM (60Hz)", suppliers: 1, ids: ["tecgen-fujian"] }] }),
  // Một mục không đọc được (ô khoảng chuỗi cũ "618-680"): chỉ mục đó nguyên văn, 106 kWm vẫn hiện.
  doc("4BT39G2", "4BT3.9G2", "Cummins", {
    power_kwm: [{ value: { rating: "standby", rpm: 1500, kwm: 106 }, unit: "kW", cond: { rating: "standby", rpm: 1500 }, raw: "106/1500", suppliers: 1, ids: ["hosem-power"] },
      { value: { rating: null, rpm: null, kwm: "618-680" }, unit: "kW", raw: "618-680", suppliers: 1, ids: ["kaichen-jiangsu"] }] }),
] };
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
const dd = (page, label) => page.locator("#catBody dt", { hasText: label }).first().locator("xpath=following-sibling::dd[1]");
const shot = async (page, name) => {
  if (!process.env.SHOT_DIR) return;
  const w = page.viewportSize().width;
  await page.setViewportSize({ width: w, height: w < 500 ? 1700 : 1250 });
  await page.evaluate(() => document.querySelectorAll(".mscroll").forEach((x) => { x.scrollTop = 0; }));
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png` });
};
test.use({ patch: { specstd: STD }, ...(process.env.SHOT_DIR ? { deviceScaleFactor: 2 } : {}) });

for (const [vp, tag] of [[null, "may-tinh"], [{ width: 375, height: 812 }, "dien-thoai"]]) {
  test.describe(tag, () => {
    if (vp) test.use({ viewport: vp });
    test("chỉ HP: 75 HP (3000 rpm) của bản chuẩn; tốc độ: 1500 rpm + một giá trị '1500 / 1800 rpm'", async ({ page }) => {
      test.setTimeout(120000);
      await openEng(page, "1104C44TAG2");
      const p = dd(page, "Công suất động cơ");
      await expect(page.locator("#catBody dt", { hasText: "Công suất động cơ" }).first()).toContainText("bản chuẩn");
      await expect(p).toContainText("75 HP");
      await expect(p).toContainText("3000 rpm");
      await expect(p).not.toContainText("75/3000");
      const s = dd(page, "Tốc độ quay");
      await expect(s).toContainText("1500 rpm");
      await expect(s).toContainText("1500 / 1800 rpm");
      await shot(page, `chi-hp-hai-toc-do-${tag}`);
    });
    test("một mục không đọc được: chỉ mục đó nguyên văn, số khác vẫn bản chuẩn", async ({ page }) => {
      test.setTimeout(120000);
      await openEng(page, "4BT39G2");
      const p = dd(page, "Công suất động cơ");
      await expect(page.locator("#catBody dt", { hasText: "Công suất động cơ" }).first()).toContainText("bản chuẩn");
      await expect(p).toContainText("106 kWm");
      await expect(p).toContainText("618-680 (nguồn ghi như vậy, chưa đọc được số)");
      await shot(page, `mot-o-nguyen-van-${tag}`);
    });
  });
}
