// so-hang-con-thieu (điều phối 15/12/2026, luật Khoa: có số của chính hãng thì in đậm, không có mới ghi "Không có thông tin chính thức
// từ hãng"): màn Thông số động cơ của Perkins 1103A-33TG1 — hồ sơ THẬT perkins.json + bản chuẩn THẬT (standardOf, cắt như api/specstd.js
// sup=1) — công suất cơ 41 / 46 kWm (50 Hz), 49 / 54 kWm (60 Hz), tốc độ 1500 / 1800 rpm in đậm; nước làm mát 10.2 litres hiện số của tờ;
// không dòng nào của ba mục nói "Không có thông tin chính thức". Mục tờ hãng có ghi mà không nhóm nào của màn có: thêm dòng (QSB7-G5 dạng thử).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const EXTRA = { perkins: JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", "perkins.json"), "utf8")) };
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { rowOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const ALL = standardOf([...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)]).filter((d) => d.part === "engine");
// Như API sup=1: mọi trường, mục cắt theo KEEP_SUP; `makers` / `makerKeys` cho lượt ?makers=1 của fake-shim.
const apiRow = (d) => ({ ...rowOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, ...Object.fromEntries(Object.keys(d.fields).map((f) => [`f_${f}`, d.fields[f]])) }, Object.keys(d.fields), false, true), ...(d.makers ? { makers: d.makers, makerKeys: d.makerKeys } : {}) });
const ENG = ALL.map(apiRow);
const PART = Object.fromEntries(ALL.map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, "engine", d.key)]));
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const loaded = (page) => expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head");
const dd = (page, label) => page.locator("#catBody dt", { hasText: label }).first().locator("xpath=following-sibling::dd[1]");

async function open(page, model, key) {
  await page.goto("/#dong-co");
  await ready(page);
  await loaded(page);
  // Điện thoại: ô tìm nằm trong khung lọc thu gọn.
  if (!(await page.locator("#catBody #catQ").isVisible())) await openFilter(page);
  await page.locator("#catBody #catQ").fill(model);
  await page.locator(`#catBody tr[data-catitem="${key}"]`).first().click();
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible({ timeout: 60000 });
}

test.describe("Perkins 1103A-33TG1 (dữ liệu thật)", () => {
  test.use({ patch: { colls: { supplier: EXTRA }, specstd: { engine: ENG }, specstdPart: PART } });
  for (const [w, h] of [[1366, 900], [375, 800]]) test(`số hãng in đậm, không 'Không có thông tin chính thức' ở công suất / tốc độ / nước làm mát (${w} px)`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    await open(page, "1103A-33TG1", "1103A33TG1");
    const pow = dd(page, "Công suất động cơ");
    // Cùng số, cùng mức: "kWm" theo Hz của catalog n5001 và "kW" net theo rpm của tờ perkins.com n1070 GỘP thành một ô (gop-nhan-dong-co,
    // Khoa 15/12/2026); chữ từng tờ ở ghi chú.
    await expect(pow.locator(".mkval b")).toHaveText(["41 kWm", "46 kWm", "49 kWm", "54 kWm"]);
    await expect(pow.locator(".mkval").first()).toContainText("tờ hãng ghi: 41 kWm (liên tục (prime), 50 Hz); 41 kW (liên tục (prime), 1500 rpm, công suất net)");
    for (const c of ["liên tục (prime), 50 Hz", "dự phòng (standby), 50 Hz", "liên tục (prime), 60 Hz", "dự phòng (standby), 60 Hz",
      "liên tục (prime), 1500 rpm, công suất net", "dự phòng (standby), 1500 rpm, công suất net", "liên tục (prime), 1800 rpm, công suất net", "dự phòng (standby), 1800 rpm, công suất net"]) await expect(pow.locator(".mkval")).toContainText([c]);
    await expect(dd(page, "Tốc độ quay").locator(".mkval b")).toHaveText(["1500 rpm", "1800 rpm"]);
    const cool = dd(page, "Nước làm mát");
    // so-hang-tiep D: spec-norm đọc "10.2 litres" (n1032) ra 10.2 L, màn in "10,2 L"; n1070 "10.2 (2.7)" dưới nhãn "litres (US gal)"
    // đọc ra 10.2 L theo đơn vị nhãn (us-gal-tier4i, Khoa chốt 15/12/2026) → bản chuẩn một mục, màn MỘT ô (không cần luật màn).
    await expect(cool.locator(".mkval.mksheet")).toHaveCount(1);
    await expect(cool.locator(".mkval.mksheet")).toContainText(["10,2 L"]);
    await expect(cool.locator(".mkval.mksheet")).toContainText(["số của hãng"]);
    await expect(cool).not.toContainText("10.2 (2.7)");
    for (const x of [pow, dd(page, "Tốc độ quay"), cool]) { await expect(x.locator(".mkno")).toHaveCount(0); await expect(x.locator(".mkhid")).toHaveCount(0); }
    await expect(page.locator("#catBody .note.mkno")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

// Mục tờ hãng có ghi mà KHÔNG nhóm nào của màn có (không NCC nào ghi nước làm mát): dòng được thêm, hiện số của tờ; cả động cơ không
// thành "Không có thông tin chính thức từ hãng". Dữ liệu thử: NCC mẫu "tecgen-fujian" đóng vai NCC hãng của 1106A-70TAG4 (như man-dong-co-3).
const HANG = "tecgen-fujian";
const D2 = { id: "engine:1106A70TAG4", key: "1106A70TAG4", hash: "h", model: "1106A-70TAG4", make: "Perkins", fields: { cylinders: [{ value: 6, suppliers: 1, ids: ["hosem-power"] }] }, makers: [HANG], makerKeys: ["coolant"] };
const P2 = { "engine:1106A70TAG4": { id: "engine:1106A70TAG4", hash: "h", part: "engine", key: "1106A70TAG4", model: "1106A-70TAG4", make: "Perkins", suppliers: [HANG, "hosem-power"],
  fields: { cylinders: [{ value: 6, suppliers: 1, ids: ["hosem-power"] }], coolant_capacity: [{ value: "21 litres", missing: ["number-text"], suppliers: 1, ids: [HANG], maker: true }] } } };
test.describe("mục tờ hãng có ghi, không nhóm nào của màn có", () => {
  test.use({ patch: { specstd: { engine: [D2] }, specstdPart: P2 } });
  test("thêm dòng 'Nước làm mát' với số của tờ; không câu 'Không có thông tin chính thức' cho cả động cơ", async ({ page }) => {
    test.setTimeout(180000);
    await open(page, "1106A-70TAG4", "1106A70TAG4");
    await expect(dd(page, "Nước làm mát").locator(".mkval.mksheet")).toContainText("21 litres");
    await expect(page.locator("#catBody .note.mkno")).toHaveCount(0);
  });
});
