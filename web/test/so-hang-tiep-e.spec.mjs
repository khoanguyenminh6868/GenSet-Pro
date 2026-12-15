// so-hang-tiep E + sửa #1742 (soát soat-so-hang-tiep C1, điều phối duyệt 15/12/2026): màn Thông số động cơ, công suất của HÃNG có hai
// nguồn hãng ghi điều kiện khác nhau. Hồ sơ THẬT (mọi NCC của hai doc + NCC hãng) + bản chuẩn THẬT (standardOf, cắt như api/specstd.js
// sup=1). Mỗi loại điều kiện tối đa một giá trị → MỘT điều kiện (DP054CBK 197 kWm); một loại có từ hai giá trị → từng điều kiện riêng,
// giữ cặp mức ↔ tốc độ (TAD840GE-B 194 kWm, DP054CBK 179 kWm), không in tích "liên tục, dự phòng, 1500 rpm, 1800 rpm". 360–1920 px:
// không ô nào cắt chữ (bộ nhớ giao-dien-khong-mat-chu), không tràn ngang. `SHTE_SHOT=<thư mục>` thì chụp ảnh mục công suất.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, SEED, openFilter } from "./fixtures.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, "..", "..");
const IDS = ["agg-fuzhou", "awt-aiweite", "cgm-italia", "green-power-generators", "jet-power", "kaihua-genset", "mecca-power", "tecnogen", "tellhow-power", "volvo-penta", "aosif", "hd-hyundai-infracore"];
const EXTRA = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"))]));
const { standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const { rowOf, partDocOf } = await import(pathToFileURL(path.join(ROOT, "web", "api", "specstd.js")).href);
const ALL = standardOf([...Object.values(SEED.colls.supplier).filter((s) => !EXTRA[s.id]), ...Object.values(EXTRA)]).filter((d) => d.part === "engine");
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
  if (!(await page.locator("#catBody #catQ").isVisible())) await openFilter(page);
  await page.locator("#catBody #catQ").fill(model);
  // 360 px: khung lọc mở che dòng đầu danh sách → thu lại sau khi gõ.
  const tg = page.locator("#mdl .filttg");
  if (await tg.isVisible() && (await tg.getAttribute("aria-expanded")) === "true") await tg.click();
  await page.locator(`#catBody tr[data-catitem="${key}"]`).first().click();
  await expect(page.locator("#catBody h4", { hasText: "Thông số động cơ" })).toBeVisible({ timeout: 60000 });
}
// Ô cắt chữ: phần tử có overflow khác visible mà nội dung rộng / cao hơn khung (ellipsis, hidden, clip).
const clipped = (loc) => loc.evaluate((root) => [root, ...root.querySelectorAll("*")].filter((el) => {
  const s = getComputedStyle(el);
  if (s.display === "none" || !el.getClientRects().length) return false;
  const hide = (v) => v !== "visible";
  return (hide(s.overflowX) && el.scrollWidth > el.clientWidth + 1) || (hide(s.overflowY) && el.scrollHeight > el.clientHeight + 1) || s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1;
}).map((el) => `${el.tagName}.${el.className}: ${el.textContent.slice(0, 80)}`));

// Chuỗi = một điều kiện trong ngoặc; mảng = từ hai điều kiện, mỗi điều kiện một dòng `.mkconds > div` (tach-dieu-kien, Khoa 15/12/2026).
const CASES = [
  { model: "TAD840GE-B", key: "TAD840GEB", hang: "Volvo Penta", vals: { "194 kWm": ["dự phòng (standby) · 1500 rpm · 50 Hz · công suất net", "liên tục (prime) · 1800 rpm · 60 Hz · công suất net"] } },
  { model: "DP054CBK", key: "DP054CBK", hang: null, vals: {
    "179 kWm": ["dự phòng (standby) · 1500 rpm", "dự phòng (standby) · 50 Hz · công suất gross", "liên tục (prime) · 1800 rpm"],
    "197 kWm": "điều kiện: dự phòng (standby), 1800 rpm, 60 Hz, công suất gross" } },
];
const TICH = /liên tục \(prime\), dự phòng \(standby\)|1500 rpm, 1800 rpm|50 Hz, 60 Hz/;

test.describe("số hãng nhiều điều kiện (dữ liệu thật)", () => {
  test.use({ patch: { colls: { supplier: EXTRA }, specstd: { engine: ENG }, specstdPart: PART } });
  for (const c of CASES) for (const [w, h] of [[1920, 1000], [1280, 800], [768, 1000], [390, 844], [360, 740]]) test(`${c.model}: điều kiện giữ cặp, một loại một giá trị thì gộp, không cắt chữ (${w} px)`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: w, height: h });
    await open(page, c.model, c.key);
    const pow = dd(page, "Công suất động cơ"), mk = pow.locator(".mkval");
    for (const [v, note] of Object.entries(c.vals)) {
      const row = mk.filter({ has: page.locator("b", { hasText: new RegExp(`^${v}$`) }) });
      await expect(row).toHaveCount(1);
      if (Array.isArray(note)) { await expect(row).toContainText("điều kiện:)"); await expect(row.locator(".mkconds > div")).toHaveText(note); }
      else await expect(row).toContainText(note);
    }
    for (const t of await mk.allTextContents()) expect(t).not.toMatch(TICH);
    for (const t of await mk.locator(".mkconds > div").allTextContents()) expect(t.split(" · ").join(", ")).not.toMatch(TICH);
    expect(await clipped(pow)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (process.env.SHTE_SHOT) { fs.mkdirSync(process.env.SHTE_SHOT, { recursive: true }); await pow.screenshot({ path: path.join(process.env.SHTE_SHOT, `${c.key}-${w}.png`) }); }
  });
});
