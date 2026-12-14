// Công suất tổ máy trang ghi sai (cong-suat-ghi-sai, Khoa duyệt 14/12/2026; ngoại lệ `fixpower` của web/catalog.js): tab Tổ máy hiện
// số đã sửa kèm dấu ở danh sách, chi tiết (bản chuẩn) và bảng dòng nguồn; không in số cũ của nguồn ngoài dòng nguyên văn.
// Dữ liệu: dữ liệu mẫu + hồ sơ thật elitech-power; bản chuẩn giả = standardOf THẬT cắt như api/specstd.js (như tab-to-may.spec.mjs).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const EXTRA = { "elitech-power": JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", "elitech-power.json"), "utf8")) };
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const DOCS = standardOf(SUPS).filter((d) => d.part === "genset");
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET } });

test("elitech EPS8SDA-3: danh sách + chi tiết hiện 8 kVA kèm dấu đã sửa, standby trống; EPS625SDA-3 không dấu", async ({ page }) => {
  test.setTimeout(120000);
  const r = ROWS.find((x) => x.sid === "elitech-power" && x.model === "EPS8SDA-3");
  expect(r?.powerFixed).toBe(true);
  await page.goto("/#to-may");
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  await openFilter(page);
  await page.locator("#gsSup").selectOption("elitech-power");
  await page.locator("#gsQ").fill("EPS8SDA-3");
  const tr = page.locator(`#catList tr[data-catitem="${r.id}"]`);
  await expect(tr.locator('td[data-l="Công suất"]')).toContainText("Liên tục (prime): 8 kVA");
  await expect(tr.locator('td[data-l="Công suất"]')).not.toContainText("Dự phòng");
  await expect(tr.locator(".tmfixed")).toHaveText("công suất đã sửa");
  await tr.locator(".hlname").click();
  await expect(page.locator("#catBody .tmkv").first()).toBeVisible();
  const pw = page.locator('dd[data-tmf="power"]');
  await expect(pw).toContainText("8 kVA");
  await expect(pw).toContainText("đã sửa theo ngoại lệ, Khoa duyệt 14/12/2026");
  await expect(pw).not.toContainText("20 kVA");
  // Bảng dòng nguồn: dòng nguyên văn giữ số nguồn, ô công suất là số đã sửa + dấu (mức, đơn vị; không số).
  const fx = page.locator("#catBody .catfixed");
  await expect(fx).toHaveText("Công suất đã sửa: liên tục (prime) kVA; bỏ trống: dự phòng (standby) kVA");
  await expect(page.locator("#catBody code").filter({ hasText: "| EPS8SDA-3 | SDEC | 20KVA | 22KVA |" })).toHaveCount(1);
  // EPS625SDA-3 (nguồn đúng): không dấu.
  const r625 = ROWS.find((x) => x.sid === "elitech-power" && x.model === "EPS625SDA-3");
  expect(r625.powerFixed).toBeUndefined();
  expect(TM.listHtml([r625], {})).not.toContain("công suất đã sửa");
});
