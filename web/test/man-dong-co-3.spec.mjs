// man-dong-co-3 (Khoa duyệt 14/12/2026): (1) ô lọc tab Động cơ theo SỐ CỦA HÃNG khi có, không có thì như cũ — danh sách lọc và chi
// tiết in đậm cùng một số; (2) dòng "Tờ của hãng có ghi mục này…" hiện số của tờ (doc động cơ ?part=engine&key=); (3) tab Tổ máy,
// phần động cơ: số hãng in đậm / "Số liệu từ Nhà Cung Cấp" gập, cùng cách màn Thông số động cơ; (4) chốt soát #1704: danh sách NCC
// hãng rỗng / chưa tải được = CHƯA tách, không nói "Không có thông tin chính thức từ hãng". Dữ liệu thử: NCC mẫu "tecgen-fujian"
// đóng vai NCC hãng (chỉ là dữ liệu thử); tab Tổ máy dùng hồ sơ thật longkai-power (LG22C @ 4B3.9-G1) như to-may-tach-dong-co.spec.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const HANG = "tecgen-fujian";
const doc = (key, model, make, fields, extra = {}) => ({ id: `engine:${key}`, key, hash: "h", model, make, fields, ...extra });
const ENG = [
  // Tỉ số nén: hãng 16,2; một NCC 16,5 (bằng phiếu: giá trị chính cũ là cả hai; NCC cao hơn hãng để ô "từ" thử được số NCC bị bỏ).
  doc("1104C44TAG2", "1104C-44TAG2", "Perkins", { cylinders: [{ value: 4, suppliers: 2, ids: [HANG, "hosem-power"], maker: true }],
    compression: [{ value: 16.2, suppliers: 1, ids: [HANG], maker: true }, { value: 16.5, suppliers: 1, ids: ["kaichen-jiangsu"] }] }, { makers: [HANG], makerKeys: ["compr", "cyl"] }),
  // Tờ hãng ghi điện áp hệ thống (nhóm đường cũ "Điện áp", chưa chuyển sang bản chuẩn).
  doc("1106A70TAG4", "1106A-70TAG4", "Perkins", { cylinders: [{ value: 6, suppliers: 1, ids: ["hosem-power"] }] }, { makers: [HANG], makerKeys: ["elecv"] }),
];
const PART = { "engine:1106A70TAG4": { id: "engine:1106A70TAG4", hash: "h", part: "engine", key: "1106A70TAG4", model: "1106A-70TAG4", make: "Perkins", suppliers: [HANG, "hosem-power"],
  fields: { cylinders: [{ value: 6, suppliers: 1, ids: ["hosem-power"] }], electrical_vdc: [{ value: 24, unit: "VDC", suppliers: 1, ids: [HANG], maker: true }] } } };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const loaded = (page) => expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head");
const shown = async (page) => { while (await page.locator("#catMore").count()) await page.locator("#catMore").click(); return page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem)); };
const dd = (page, label) => page.locator("#catBody dt", { hasText: label }).first().locator("xpath=following-sibling::dd[1]");

test.describe("Danh mục động cơ", () => {
  test.use({ patch: { specstd: { engine: ENG }, specstdPart: PART } });
  test("ô lọc tỉ số nén (chỉ ô 'từ') theo số hãng: từ 16,2 (hãng) ra model, từ 16,3 (chỉ NCC 16,5 đạt) không; chi tiết in đậm đúng số đó", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    await loaded(page);
    await openFilter(page);
    await expect(page.locator("#catComprTo")).toHaveCount(0); // bỏ ô "đến" (loc-dong-co-dt-gon, Khoa 19/12/2026)
    await page.fill("#catComprFrom", "16.2");
    await expect.poll(() => shown(page)).toContain("1104C44TAG2");
    await page.fill("#catComprFrom", "16.3");
    await expect.poll(() => shown(page)).not.toContain("1104C44TAG2");
    await page.fill("#catComprFrom", "");
    await page.locator('#catBody tr[data-catitem="1104C44TAG2"]').click();
    await expect(dd(page, "Tỉ số nén").locator(".mkval b")).toHaveText(["16,2 : 1"]);
  });
  test("dòng 'tờ hãng có ghi': hiện số của tờ (24 VDC, số của hãng), không còn câu 'màn chưa hiện được'; doc tải khi mở", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    await loaded(page);
    expect(await page.evaluate(() => window.__gb.specstdPart || [])).toEqual([]);
    const row = page.locator('#catBody tr[data-catitem="1106A70TAG4"]');
    while (!(await row.count()) && (await page.locator("#catMore").count())) await page.locator("#catMore").click();
    await row.click();
    const v = dd(page, "Điện áp");
    await expect(v.locator(".mkval.mksheet")).toContainText("24 VDC");
    await expect(v.locator(".mkval.mksheet")).toContainText("số của hãng");
    await expect(v.locator(".mkhid")).toHaveCount(0);
    expect(await page.evaluate(() => window.__gb.specstdPart)).toEqual([{ part: "engine", key: "1106A70TAG4" }]);
  });
});

// Tab Tổ máy: hồ sơ thật longkai-power + bản chuẩn THẬT của các NCC trên trang (standardOf), cắt như api/specstd.js; NCC hãng giả lập
// bằng `makers` của dòng 4B39G1 (một NCC có trong doc).
const EXTRA = { "longkai-power": JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", "longkai-power.json"), "utf8")) };
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ALL = standardOf(SUPS);
const GENSET = Object.fromEntries(ALL.filter((d) => d.part === "genset").map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const E = ALL.find((d) => d.id === "engine:4B39G1");
// Đánh dấu một mục cylinders là của "hãng" (NCC đầu của mục): dữ liệu thử, như HANG ở trên.
const cyl0 = E.fields.cylinders[0], MKID = cyl0.ids[0];
const EDOC = { ...E, fields: { ...E.fields, cylinders: [{ ...cyl0, maker: true }, ...E.fields.cylinders.slice(1)] } };
const PARTS = Object.fromEntries(ALL.filter((d) => d.part !== "genset").map((d) => { const x = d.id === EDOC.id ? EDOC : d; return [d.id, partDocOf({ id: x.id, hash: x.hash, model: x.model, make: x.make, suppliers: x.suppliers, fields: x.fields }, x.part, x.key)]; }));
const G1 = "longkai-power|LG22C@4B39G1";
async function openTm(page) {
  await page.goto("/#to-may");
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  await openFilter(page);
  await page.locator("#gsSup").selectOption("longkai-power");
  await page.locator("#gsQ").fill("LG22C");
  await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
  await expect(page.locator('dl[data-tmpart="engine"]').first()).toBeVisible({ timeout: 60000 });
}
test.describe("Tổ máy: phần động cơ", () => {
  test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS, specstd: { engine: [{ id: "engine:4B39G1", key: "4B39G1", hash: "h", fields: {}, makers: [MKID], makerKeys: ["cyl"] }] } } });
  test("số hãng in đậm kèm 'số của hãng', số NCC trong khối gập sẵn; trường chỉ NCC ghi: 'Không có thông tin chính thức từ hãng'; mọi mục còn", async ({ page }) => {
    test.setTimeout(120000);
    await openTm(page);
    const eng = page.locator('dl[data-tmpart="engine"]').first(), cyl = eng.locator('dd[data-tmp="cylinders"]');
    await expect(cyl.locator(".mkval")).toContainText("số của hãng");
    await expect(cyl.locator(".mkval b")).toHaveText([String(cyl0.value)]);
    const fold = eng.locator("details.nccfold").first();
    await expect(fold).not.toHaveAttribute("open", "");
    await expect(eng.locator('dd[data-tmp="speed"] .mkno').or(eng.locator('dd[data-tmp="power_kwm"] .mkno')).first()).toContainText("Không có thông tin chính thức từ hãng");
    // Mọi mục của doc (trừ phần NCC trùng hãng, tính hai lần) có một dòng .tmval.
    const d = PARTS["engine:4B39G1"], n = Object.values(d.fields).reduce((a, xs) => a + xs.length, 0);
    const own = cyl0.ids.filter((x) => x === MKID).length && cyl0.ids.length > 1 ? 1 : 0;
    await expect(page.locator('[data-tmpart="engine"] .tmval, .nccfold [data-tmpart="engine"] .tmval')).toHaveCount(n + own);
    await expect(page.locator("#catBody .tmmknosplit")).toHaveCount(0);
  });
});
test.describe("Tổ máy: chưa biết NCC hãng", () => {
  // Lượt makers trả rỗng (bản chuẩn đăng hỏng / API cũ): chốt an toàn → hiện như cũ + câu "Chưa tách được".
  test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS, specstd: { engine: [] } } });
  test("không tách, không câu 'Không có thông tin chính thức', đủ mục như trước", async ({ page }) => {
    test.setTimeout(120000);
    await openTm(page);
    await expect(page.locator("#catBody .tmmknosplit")).toContainText("Chưa tách được số của hãng");
    await expect(page.locator("#catBody")).not.toContainText("Không có thông tin chính thức từ hãng");
    await expect(page.locator('dl[data-tmpart="engine"] .mkval')).toHaveCount(0);
  });
});
