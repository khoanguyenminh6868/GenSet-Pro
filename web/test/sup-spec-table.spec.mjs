// Bảng "Bảng gốc từ website" (trước: "Cấu hình các model") của hồ sơ NCC (R327): dòng không bắt đầu bằng "|" ("Prime power: 300kW / 375kVA" của tờ dọc,
// "a | b" của bảng dán thiếu dấu đầu) phải hiện đủ chữ, không mất ô đầu; dấu "|" cuối dòng không thêm ô trống.
// Hồ sơ thật superwatt-swt (bảng 0 có dòng không "|") + một bảng bịa cho dòng thiếu "|" đầu.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, SEED, openApp } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SID = "superwatt-swt";
const S = JSON.parse(fs.readFileSync(path.join(HERE, "..", "..", "suppliers", "cn", SID + ".json"), "utf8"));
const FAKE = { n: S.specTables[0].n, title: "Bảng bịa R327", header: ["| Model | Prime |"], rows: ["GF-1 | 100 kW", "| GF-2 | 200 kW |"] };
const SUP = { ...S, specTables: [...S.specTables, FAKE] };

test.use({ patch: { colls: { supplier: { [SID]: SUP } } } });

async function openTable(page, i) {
  await openApp(page);
  await page.locator("#supBtn").click();
  await expect(page.locator("#supBody tr[data-supopen]")).toHaveCount(Object.keys(SEED.colls.supplier).length + 1);
  await page.locator(`#supBody tr[data-supopen="${SID}"] .hlname`).click();
  await page.locator("#supRawTables > summary").click(); // "Bảng gốc từ website" (trước: "Cấu hình các model"), chỉ superadmin
  const d = page.locator(`details[data-spect="${SID}|${i}"]`);
  await d.locator("summary").click();
  await expect(d.locator("table.suptable")).toBeVisible();
  return d;
}
const cells = (d) => d.locator("tbody tr").evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => c.textContent)));

test("dòng không '|' hiện nguyên chữ, dòng '|' tách ô như cũ", async ({ page }) => {
  const d = await openTable(page, 0);
  const got = await cells(d);
  expect(got).toHaveLength(S.specTables[0].rows.length);
  expect(got[0]).toEqual(["Prime power: 300kW / 375kVA"]);
  const i = S.specTables[0].rows.indexOf("| Genset Model | SS413");
  expect(got[i]).toEqual(["Genset Model", "SS413"]);
  expect(got.filter((r) => !r.join("").trim())).toEqual([]);
});

test("dòng thiếu '|' đầu giữ ô đầu; '|' cuối không thêm ô trống", async ({ page }) => {
  const d = await openTable(page, S.specTables.length);
  expect(await d.locator("thead tr").evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => c.textContent)))).toEqual([["Model", "Prime"]]);
  expect(await cells(d)).toEqual([["GF-1", "100 kW"], ["GF-2", "200 kW"]]);
});
