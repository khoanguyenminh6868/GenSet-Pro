// "N model" ở danh sách Nhà cung cấp = số model hồ sơ NCC hiện (Khoa 19/12/2026: "có NCC báo có model nhưng vào xem thì không
// thấy"). Trước: số dòng của bảng gốc (specTables), nên NCC có bảng mà danh mục không ra model nào (stamford-avk-china: 1.587 dòng,
// tờ hãng đọc đường khác) báo "1587 model" mà hồ sơ trống. Hồ sơ thật trộn vào dữ liệu mẫu.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openApp } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const real = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "suppliers", "cn", id + ".json"), "utf8"));
const EMPTY = "stamford-avk-china", FULL = "superwatt-swt";

test.use({ patch: { colls: { supplier: { [EMPTY]: real(EMPTY), [FULL]: real(FULL) } } } });

const cell = (page, id) => page.locator(`#supBody tr[data-supopen="${id}"] td[data-l="Vai trò"]`);

test("số model ở danh sách khớp hồ sơ: NCC có bảng gốc mà không có model nào thì không báo model", async ({ page }) => {
  await openApp(page);
  await page.locator("#supBtn").click();
  // Danh mục dựng xong thì danh sách vẽ lại với số model của hồ sơ.
  await expect(cell(page, FULL)).toContainText(/\d+ model/, { timeout: 60000 });
  await expect(cell(page, EMPTY)).not.toContainText("model");
  const n = Number((await cell(page, FULL).innerText()).match(/(\d+) model/)[1]);

  // Lọc "Có model": NCC trống ẩn; "Không có model": NCC trống hiện.
  await page.locator("#supModel").selectOption("yes");
  await expect(page.locator(`#supBody tr[data-supopen="${EMPTY}"]`)).toHaveCount(0);
  await expect(page.locator(`#supBody tr[data-supopen="${FULL}"]`)).toHaveCount(1);
  await page.locator("#supModel").selectOption("no");
  await expect(page.locator(`#supBody tr[data-supopen="${EMPTY}"]`)).toHaveCount(1);
  await page.locator("#supModel").selectOption("");

  // Hồ sơ: tổng "N model" của các mục bằng số ở danh sách.
  await page.locator(`#supBody tr[data-supopen="${FULL}"] .hlname`).click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
  const sums = await page.locator("#supModels > details > summary").allInnerTexts();
  const total = sums.reduce((a, t) => a + Number(t.match(/· (\d+) model/)?.[1] || 0), 0);
  expect(total).toBe(n);
});
