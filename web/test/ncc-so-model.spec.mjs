// "N model" ở danh sách Nhà cung cấp = số model hồ sơ NCC hiện (Khoa 19/12/2026: "có NCC báo có model nhưng vào xem thì không
// thấy"). Trước: số dòng của bảng gốc (specTables), nên NCC có bảng mà danh mục không ra model nào (stamford-avk-china: 1.587 dòng,
// tờ hãng đọc đường khác) báo "1587 model" mà hồ sơ trống. Nay hồ sơ hãng có mục "Model trong tờ thông số của hãng" (web/hang-model.js)
// và số đó tính vào; werna-alternator (bảng không đọc ra model nào) không báo model. Hồ sơ thật trộn vào dữ liệu mẫu.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openApp } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const real = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "suppliers", "cn", id + ".json"), "utf8"));
const EMPTY = "werna-alternator", FULL = "superwatt-swt", MAKER = "stamford-avk-china";

test.use({ patch: { colls: { supplier: { [EMPTY]: real(EMPTY), [FULL]: real(FULL), [MAKER]: real(MAKER) } } } });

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

test("hồ sơ hãng: mục Model trong tờ thông số của hãng, số ở danh sách gồm mục này", async ({ page }) => {
  await openApp(page);
  await page.locator("#supBtn").click();
  await expect(cell(page, MAKER)).toContainText(/\d+ model/, { timeout: 60000 });
  const n = Number((await cell(page, MAKER).innerText()).match(/(\d+) model/)[1]);
  await page.locator(`#supBody tr[data-supopen="${MAKER}"] .hlname`).click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
  const d = page.locator("#supModels > details", { has: page.locator("summary", { hasText: "Model trong tờ thông số của hãng" }) });
  await expect(d.locator("summary")).toContainText(`· ${n} model`);
  await d.locator("summary").click();
  await expect(d.locator("tbody tr", { hasText: "UCI224F" })).toHaveCount(1);
});
