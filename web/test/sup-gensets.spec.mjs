// Tổ máy của bảng không ghi mã động cơ (việc C PR 2, Khoa 20/11/2026 "PA1 trước"): catalog.js gensetsOf / build().gensets
// hiện ở hồ sơ NCC, mỗi mức công suất như nguồn ghi, không câu trích / dòng nguồn (SHOW_SRC).
// Từ tab-to-may (Khoa 12/12/2026, B): mục riêng "Tổ máy (bảng không ghi mã động cơ)" gộp vào mục "Tổ máy" của hồ sơ (cùng bảng với tab Tổ
// máy của Danh mục, web/to-may.js listHtml); các tổ máy này mang nhãn "bảng không ghi mã động cơ", cột Động cơ ghi hãng của bảng.
// Hồ sơ thật superwatt-swt (bảng trong GENSET_TABLES) trộn vào dữ liệu mẫu.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, SEED, openApp } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SID = "superwatt-swt";
const S = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "suppliers", "cn", SID + ".json"), "utf8"));
const NOCODE = "bảng không ghi mã động cơ";

test.use({ patch: { colls: { supplier: { [SID]: S } } } });

async function openSup(page, id) {
  await openApp(page);
  await page.locator("#supBtn").click();
  await expect(page.locator("#supBody tr[data-supopen]")).toHaveCount(Object.keys(SEED.colls.supplier).length + 1);
  await page.locator(`#supBody tr[data-supopen="${id}"] .hlname`).click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 30000 });
}
const section = (page) => page.locator("#supModels details", { has: page.locator("summary", { hasText: /^Tổ máy · / }) });

test("hồ sơ NCC: tổ máy của bảng không ghi mã động cơ với prime / standby / tần số / hãng, không chữ nguồn", async ({ page }) => {
  await openSup(page, SID);
  const d = section(page);
  await expect(d.locator("summary")).toContainText(` · 7 ${NOCODE}`);
  if ((await d.getAttribute("open")) === null) await d.locator("summary").click();
  await expect(d).toContainText("Gợi ý cấu hình chưa dùng");
  const rows = d.locator("tbody tr", { hasText: NOCODE });
  await expect(rows).toHaveCount(7);
  const row = (m) => rows.filter({ has: page.locator("td:first-child .hlname", { hasText: new RegExp(`^${m}$`) }) });
  const sc688 = row("SC688");
  await expect(sc688).toContainText("Liên tục (prime): 625 kVA / 500 kW");
  await expect(sc688).toContainText("Dự phòng (standby): 688 kVA / 550 kW");
  await expect(sc688).toContainText("50 Hz");
  await expect(sc688).toContainText("Cummins");
  await expect(row("SC688X")).toContainText("60 Hz");
  // SHOW_SRC = false: không link / câu trích nguồn trong mục.
  await expect(d.locator("a, q")).toHaveCount(0);
});

test("NCC không có bảng trong danh sách tổ máy: không có nhãn bảng không ghi mã động cơ", async ({ page }) => {
  await openSup(page, "hosem-power");
  await expect(page.locator("#supModels details", { hasText: "Tổ máy (bảng không ghi mã động cơ)" })).toHaveCount(0);
  await expect(section(page).locator("summary")).not.toContainText(NOCODE);
});
