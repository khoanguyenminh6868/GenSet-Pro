// Vai NCC `other` ("Khác", vai-other-bruno, Khoa 13/12/2026): bruno-generators bán tháp đèn. Màn Nhà cung cấp: bộ lọc Vai trò có
// lựa chọn "Khác", lọc ra đúng NCC vai này, cột Vai trò ghi "Khác", hồ sơ NCC ghi "Khác"; ở 360 px không tràn ngang.
// Hồ sơ thật bruno-generators trộn vào dữ liệu mẫu.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, SEED, openApp, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SID = "bruno-generators";
const S = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "suppliers", "cn", SID + ".json"), "utf8"));

test.use({ patch: { colls: { supplier: { [SID]: S } } } });

for (const width of [1280, 360]) {
  test(`màn Nhà cung cấp: vai "Khác" ở bộ lọc, danh sách và hồ sơ (${width} px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openApp(page);
    await page.locator("#supBtn").click();
    const rows = page.locator("#supBody tr[data-supopen]");
    await expect(rows).toHaveCount(Object.keys(SEED.colls.supplier).length + 1);
    await expect(page.locator("#supRole option[value=other]")).toHaveText("Khác");
    await openFilter(page);
    await page.locator("#supRole").selectOption("other");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toHaveAttribute("data-supopen", SID);
    await expect(rows.first().locator('td[data-l="Vai trò"]')).toContainText("Khác");
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    await rows.first().locator(".hlname").click();
    await expect(page.locator("dt", { hasText: /^Vai trò$/ }).locator("xpath=following-sibling::dd[1]")).toHaveText("Khác");
  });
}
