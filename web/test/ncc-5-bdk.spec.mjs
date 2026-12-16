// Gợi ý cấu hình hiện tới 5 nhà cung cấp một cấu hình (ncc-5-bdk, Khoa 16/12/2026; trước 3): thẻ cấu hình liệt kê đủ 5 NCC theo thứ
// tự code xếp, không ô nào bị cắt chữ / tràn ngang (kể cả các ô cũ cùng thẻ: tên bộ phận, chip, nút Hồ sơ), máy tính 1280 và điện
// thoại 360.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const cm = SEED.colls.configmatch[RICH];
const c0 = cm.result.configs[0];
const LONG = "Chào đúng động cơ, đầu phát và bộ điều khiển của cấu hình; dòng bảng ghi đúng bộ điều khiển";
const extra = [
  { supplierId: "kaichen-jiangsu", n: 5001, line: "SRCQ_| KC200 | 1106A-70TAG4 | HGM6120N |", why: LONG, hasAlternator: true, hasController: true },
  { supplierId: "abz-power", n: 101, line: "SRCQ_| ABZ-200 | 1106A-70TAG4 |", why: "Chào đúng động cơ, chưa ghi đầu phát", hasAlternator: false, hasController: false, unverified: true },
];
const suppliers = [...c0.suppliers.slice(0, 3).map((s) => ({ ...s, why: LONG })), ...extra];
const doc = { ...cm, result: { ...cm.result, configs: [{ ...c0, suppliers }, ...cm.result.configs.slice(1)] } };
const ids = suppliers.map((s) => s.supplierId);

for (const [name, view] of [["máy tính 1280", { viewport: { width: 1280, height: 900 } }], ["điện thoại 360", { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true }]]) {
  test.describe(name, () => {
    test.use({ patch: { colls: { configmatch: { [RICH]: doc } } }, ...view });
    test("5 NCC đúng thứ tự, không ô nào bị cắt chữ", async ({ page }) => {
      await openApp(page, "#goi/" + RICH);
      await openTab(page, "config");
      const card = page.locator("#dbody .cfgcard").first();
      await expect(card).toBeVisible();
      // Danh sách "Nhà cung cấp đề xuất" (danh sách đầu; câu hỏi gửi NCC phía dưới cũng dùng lớp suplist).
      const items = card.locator("ol.suplist").first().locator(":scope > li");
      await expect(items).toHaveCount(5);
      // Mỗi dòng: nút Hồ sơ của đúng NCC (tên NCC có trong mẫu dữ liệu cũng mang data-supopen).
      for (const [i, id] of ids.entries()) await expect(items.nth(i).locator(`button.btn[data-supopen="${id}"]`)).toHaveCount(1);
      await expect(items.nth(4)).toContainText("chưa khớp nguồn");
      expect(await clipReport(page, "#dbody .cfgcard")).toEqual([]);
      const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      expect(sw).toBeLessThanOrEqual(vw);
    });
  });
}
