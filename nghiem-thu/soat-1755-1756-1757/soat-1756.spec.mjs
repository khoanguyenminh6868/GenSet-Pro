import { clipReport } from "./khong-cat-chu.mjs";
// Tab "Tổ máy": một dòng = NCC + model + động cơ (to-may-tach-dong-co, Khoa 12/12/2026). Dữ liệu: dữ liệu mẫu + hai hồ sơ thật trong
// suppliers/cn (longkai-power: LG22C ghi hai động cơ Cummins 4B3.9-G1 / 4B3.9-G2; kaichen-jiangsu: KCC350GF có dòng không đọc ra mã
// động cơ). Bản chuẩn giả = standardOf THẬT của các NCC trên trang, cắt như api/specstd.js. TM_SHOT=<thư mục> thì chụp ảnh.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openApp, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["longkai-power", "kaichen-jiangsu"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", id + ".json"), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { gensetModelOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
await import(pathToFileURL(path.join(ROOT, "web", "to-may.js")).href);
const TM = globalThis.GenbidToMay, CAT = globalThis.GenbidCatalog;
const SUPS = [...Object.values(SEED.colls.supplier), ...Object.values(EXTRA)];
const ALL = standardOf(SUPS), DOCS = ALL.filter((d) => d.part === "genset");
// Doc động cơ / đầu phát / BĐK như api/specstd.js ?part=&key= trả (PR 2: thông số chuẩn của bộ phận trong chi tiết).
const PARTS = Object.fromEntries(ALL.filter((d) => d.part !== "genset").map((d) => [d.id, partDocOf({ id: d.id, hash: d.hash, model: d.model, make: d.make, suppliers: d.suppliers, fields: d.fields }, d.part, d.key)]));
const GENSET = Object.fromEntries(DOCS.map((d) => [d.supplierId, Object.fromEntries(Object.entries(d.models).map(([k, m]) => [k, gensetModelOf({ id: d.id, hash: d.hash }, m, k, "model")]))]));
const ROWS = TM.indexOf(CAT.build(SUPS.filter((s) => s.status !== "incomplete")), CAT.gensetKeyOf);
const SHOT = process.env.TM_SHOT;
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, name), fullPage: false }); } };

test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: PARTS } });
const listReady = (page) => expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
// ---- soát độc lập #1756 (không commit): mọi dạng khí thải không thang của bản chuẩn thật, 6 bề rộng × sáng / tối ----
const G1 = "longkai-power|LG22C@4B39G1";
const EMREAL = JSON.parse(fs.readFileSync(process.env.EM_REAL, "utf8"));
const P2 = { ...PARTS, "engine:4B39G1": { ...PARTS["engine:4B39G1"], fields: { ...PARTS["engine:4B39G1"].fields, emission: EMREAL } } };
test.use({ patch: { colls: { supplier: EXTRA }, specstdGenset: GENSET, specstdPart: P2 } });
for (const w of [360, 390, 768, 1024, 1366, 1920]) for (const theme of ["dark", "light"]) {
  test(`khí thải thật ${w} ${theme}`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/#to-may");
    await listReady(page);
    if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
    if (w < 700) await openFilter(page);
    await page.locator("#gsSup").selectOption("longkai-power");
    await page.locator("#gsQ").fill("LG22C");
    await page.locator(`#catList tr[data-catitem="${G1}"] .hlname`).click();
    const dd = page.locator('dl[data-tmpart="engine"] dd[data-tmp="emission"]');
    await expect(dd).toBeVisible();
    const vals = await dd.locator(".tmval").allInnerTexts();
    fs.mkdirSync(process.env.SOAT_OUT, { recursive: true });
    fs.writeFileSync(`${process.env.SOAT_OUT}/vals-${w}-${theme}.json`, JSON.stringify(vals));
    await dd.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.SOAT_OUT}/em-${w}-${theme}.png` });
    expect(vals.length).toBe(EMREAL.length);
    expect(await clipReport(page, 'dl[data-tmpart="engine"]')).toEqual([]);
  });
}
