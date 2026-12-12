// Tab "Tổ máy": một dòng = NCC + model + động cơ (to-may-tach-dong-co, Khoa 12/12/2026). Dữ liệu: dữ liệu mẫu + hai hồ sơ thật trong
// suppliers/cn (longkai-power: LG22C ghi hai động cơ Cummins 4B3.9-G1 / 4B3.9-G2; kaichen-jiangsu: KCC350GF có dòng không đọc ra mã
// động cơ). Bản chuẩn giả = standardOf THẬT của các NCC trên trang, cắt như api/specstd.js. TM_SHOT=<thư mục> thì chụp ảnh.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openApp } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["longkai-power", "kaichen-jiangsu"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const DOCS = standardOf(SUPS).filter((d) => d.part === "genset");
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const SHOT = process.env.TM_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
const G1 = "longkai-power|LG22C@4B39G1", G2 = "longkai-power|LG22C@4B39G2";

test("LG22C: hai dòng, mỗi dòng một động cơ; chi tiết ghi động cơ, sang cấu hình kia; bản chuẩn tải đúng khoá cấu hình", async ({ page }) => {
  test.setTimeout(120000);
  expect(ROWS.filter((r) => r.mid === "longkai-power|LG22C").map((r) => r.id)).toEqual([G1, G2]);
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption("longkai-power");
  await page.locator("#gsQ").fill("LG22C");
  const rows = page.locator("#catList tr[data-catitem]");
  await expect(rows).toHaveCount(ROWS.filter((r) => r.sid === "longkai-power" && TM.matches(r, { q: "LG22C" })).length);
  const a = page.locator(`#catList tr[data-catitem="${G1}"]`), b = page.locator(`#catList tr[data-catitem="${G2}"]`);
  await expect(a.locator('td[data-l="Động cơ"]')).toHaveText(/4B3\.9-G1/);
  await expect(a.locator('td[data-l="Động cơ"]')).not.toHaveText(/G2/);
  await expect(b.locator('td[data-l="Động cơ"]')).toHaveText(/4B3\.9-G2/);
  await expect(b.locator('td[data-l="Động cơ"]')).not.toHaveText(/G1/);
  await expect(a).toContainText("một trong 2 cấu hình theo động cơ");
  // Số đếm: model và cấu hình là hai con số.
  const hit = ROWS.filter((r) => TM.matches(r, { q: "LG22C", sup: "longkai-power" }));
  await expect(page.locator("#catCount")).toHaveText(TM.countText(hit));
  await a.scrollIntoViewIfNeeded();
  await shot(page, "tach-dong-co-danh-sach-may-tinh.png");
  await a.locator(".hlname").click();
  await expect(page.locator("#catBody h3")).toHaveText(/LG22C · động cơ .*4B3\.9-G1/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).toHaveText(/4B3\.9-G1/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).not.toHaveText(/G2/);
  await expect(page.locator(".tmcfgs")).toContainText("Model này có 2 cấu hình theo động cơ");
  await shot(page, "tach-dong-co-chi-tiet-may-tinh.png");
  await page.locator(`.tmcfgs a[data-gscfg="${G2}"]`).click();
  await expect(page.locator("#catBody h3")).toHaveText(/4B3\.9-G2/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).not.toHaveText(/G1/);
  expect(await page.evaluate(() => window.__gb.specstdGenset)).toEqual([{ sid: "longkai-power", key: "LG22C@4B39G1" }, { sid: "longkai-power", key: "LG22C@4B39G2" }]);
});

test("dòng không đọc ra mã động cơ của model đã tách: dòng riêng, ghi 'Không có mã động cơ đọc được'", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#to-may");
  await listReady(page);
  await page.locator("#gsSup").selectOption("kaichen-jiangsu");
  await page.locator("#gsQ").fill(ROWS.find((r) => r.id === "kaichen-jiangsu|KCC350GF@-").model);
  const none = page.locator('#catList tr[data-catitem="kaichen-jiangsu|KCC350GF@-"]');
  await expect(none.locator('td[data-l="Động cơ"]')).toHaveText(/Không có mã động cơ đọc được/);
  await expect(page.locator("#catList")).not.toContainText("Nguồn không ghi động cơ");
  await none.locator(".hlname").click();
  await expect(page.locator("#catBody h3")).toHaveText(/không có mã động cơ đọc được/);
  await expect(page.locator('dd[data-tmf="engine_model"]')).toHaveCount(0);
});

// Link đã lưu trước khi tách (hồ sơ NCC, lịch sử Back) mang khoá `<NCC>|<model>`: mô phỏng bằng một link data-catopen như của hồ sơ NCC.
const oldLink = (page, key) => page.evaluate((k) => {
  const a = Object.assign(document.createElement("a"), { href: "#", textContent: "link cũ" });
  a.dataset.catopen = "genset"; a.dataset.catkey = k; a.id = "oldLink";
  document.body.append(a); a.click(); a.remove();
}, key);
test("link cũ (khoá model không động cơ) mở được: hiện các cấu hình của model, bấm một dòng mở chi tiết", async ({ page }) => {
  test.setTimeout(120000);
  await openApp(page);
  await oldLink(page, "longkai-power|LG22C");
  await expect(page.locator("#catBody .note")).toContainText("Model này có 2 cấu hình theo động cơ", { timeout: 60000 });
  await expect(page.locator("#catList tr[data-catitem]")).toHaveCount(2);
  await page.locator(`#catList tr[data-catitem="${G2}"] .hlname`).click();
  await expect(page.locator("#catBody h3")).toHaveText(/4B3\.9-G2/);
  await page.locator("#catBack").click();
  await listReady(page);
  // Model không tách: khoá cũ vẫn là khoá của dòng, mở thẳng chi tiết.
  const one = ROWS.find((r) => r.sid === "longkai-power" && !r.split);
  await page.locator("#mdl .mclose, #mdl [aria-label='Đóng']").first().click();
  await oldLink(page, one.id);
  await expect(page.locator("#catBody h3")).toHaveText(one.model);
});

test("hồ sơ NCC: 'N model' đếm model, số cấu hình theo động cơ ghi riêng", async ({ page }) => {
  test.setTimeout(120000);
  await openApp(page);
  await page.locator("#supBtn").click();
  await page.locator('#supBody tr[data-supopen="longkai-power"] .hlname').click();
  await expect(page.locator("#supModels:not([data-id])")).toBeVisible({ timeout: 60000 });
  const c = TM.countsOf(ROWS.filter((r) => r.sid === "longkai-power"));
  expect(c.configs).toBeGreaterThan(c.models);
  await expect(page.locator("#supModels summary", { hasText: /^Tổ máy · / })).toHaveText(new RegExp(`^Tổ máy · ${c.models} model · ${c.configs} cấu hình theo động cơ`));
});

test.describe("điện thoại 390", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test("danh sách + chi tiết cấu hình không tràn ngang", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#to-may");
    await listReady(page);
    const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    await page.locator("#gsSup").selectOption("longkai-power");
    await page.locator("#gsQ").fill("LG22C");
    await expect(page.locator(`#catList tr[data-catitem="${G1}"]`)).toBeVisible();
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "tach-dong-co-danh-sach-dien-thoai.png");
    await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
    await expect(page.locator(".tmcfgs")).toBeVisible();
    expect(await wide()).toBeLessThanOrEqual(0);
    await shot(page, "tach-dong-co-chi-tiet-dien-thoai.png");
  });
});
