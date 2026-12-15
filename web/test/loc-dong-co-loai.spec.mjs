// Ô "Loại" của tab Động cơ (may-tau-phan-loai C6, điều phối duyệt 15/12/2026): lọc Máy phát điện / Tàu như tab Tổ máy (mặc định tất cả),
// nhãn "Tàu" ở dòng danh sách / chi tiết. DỮ LIỆU THẬT (mọi NCC của suppliers/cn): số trong ô và số động cơ khi lọc phải bằng số tự đếm
// ở đây từ danh mục dựng bằng catalog.js (dòng nguồn `use: "marine"`: mọi dòng tàu → tàu, không dòng tàu → máy phát điện, lẫn → cả hai).
// Khối lọc máy tính giữ 3 dòng, không ô nào mất chữ (khong-cat-chu.mjs) ở 1280 / 1440 / 1920 sáng / tối, cả khi đang lọc Tàu; điện thoại
// 360 / 390 không mất chữ. Thẻ @dc-that: chạy ở job CI to-may-loc (job web 15 phút hết giờ khi thêm ca đếm dữ liệu thật ~1,8 phút).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
const SUPS = fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")));
let realSeed = null;
const seedOf = () => {
  if (realSeed) return realSeed;
  const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
  seed.colls.supplier = Object.fromEntries(SUPS.map((d) => [d.id, d]));
  return (realSeed = JSON.stringify(seed));
};
// Đếm độc lập (không gọi hàm của trang): số dòng nguồn tàu của từng động cơ.
let counted = null;
async function countOf() {
  if (counted) return counted;
  for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(HERE, "..", f)).href);
  const b = globalThis.GenbidCatalog.build(SUPS.filter((s) => s && s.status !== "incomplete"));
  const out = { all: b.engines.length, marine: 0, generator: 0, mix: 0, onlyMarine: null, mixed: null };
  for (const e of b.engines) {
    const m = e.uses.filter((u) => u.use === "marine").length;
    if (m) out.marine++;
    if (m < e.uses.length) out.generator++;
    if (m && m < e.uses.length) { out.mix++; out.mixed ||= { model: e.model, m, n: e.uses.length }; }
    if (m && m === e.uses.length) out.onlyMarine ||= e.model;
  }
  return (counted = out);
}
async function openReal(page, w, theme) {
  await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
  await page.goto("/#dong-co");
  await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });
  if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await openFilter(page);
  await expect(page.locator("#catUse")).toBeVisible();
}
const lineCount = (page) => page.evaluate(() => {
  const ps = [...document.querySelectorAll(".lkfilt > *")].map((x) => x.getBoundingClientRect()).filter((r) => r.height > 0).sort((a, b) => a.top - b.top);
  const lines = [];
  for (const r of ps) { const l = lines.find((l) => r.top < l.bot && r.bottom > l.top); if (l) l.bot = Math.max(l.bot, r.bottom); else lines.push({ top: r.top, bot: r.bottom }); }
  return lines.length;
});
const countShown = async (page) => Number((await page.locator("#catCount").textContent()).match(/^(\d+) model/)[1]);

test("ô Loại: số đúng (đếm độc lập), lọc đúng số động cơ, Xoá lọc, nhãn Tàu ở dòng và chi tiết (dữ liệu thật) @dc-that", async ({ page }) => {
  test.setTimeout(300000);
  const c = await countOf();
  expect(c.marine).toBeGreaterThan(500); // 15/12/2026: 583 động cơ có dòng tàu (547 chỉ tàu + 36 lẫn)
  await openReal(page, 1440, "dark");
  await expect(page.locator("#catUse option")).toHaveText(["Loại", `Máy phát điện (${c.generator})`, `Tàu (${c.marine})`]);
  await expect(page.locator("#catUse")).toHaveValue(""); // mặc định tất cả
  expect(await countShown(page)).toBe(c.all);
  await page.selectOption("#catUse", "marine");
  // Lựa chọn đang chọn: chữ ngắn không số (khối lọc giữ 3 dòng); các lựa chọn khác giữ số.
  await expect(page.locator("#catUse option")).toHaveText(["Loại", `Máy phát điện (${c.generator})`, "Tàu"]);
  await expect(page.locator("#catUse")).toHaveClass(/\bon\b/);
  await expect(page.locator("#catClear")).toBeVisible();
  expect(await countShown(page)).toBe(c.marine);
  // Mọi dòng đang hiện đều có nhãn Tàu (chỉ tàu hay lẫn).
  const tags = await page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.querySelector("td .chip")?.textContent || ""));
  expect(tags.length).toBeGreaterThan(0);
  expect(tags.every((t) => t === "Tàu" || t === "Tàu + máy phát điện")).toBe(true);
  await page.selectOption("#catUse", "generator");
  expect(await countShown(page)).toBe(c.generator);
  await expect(page.locator("#catUse option")).toHaveText(["Loại", "Máy phát điện", `Tàu (${c.marine})`]);
  await page.click("#catClear");
  await expect(page.locator("#catUse")).toHaveValue("");
  expect(await countShown(page)).toBe(c.all);
  // Chi tiết động cơ chỉ tàu / lẫn.
  await page.fill("#catQ", c.onlyMarine);
  await page.locator("#catList tr[data-catitem]", { hasText: c.onlyMarine }).first().click();
  await expect(page.locator(".kvd dd").first()).toHaveText("Động cơ · tàu");
  await page.click("#catBack");
  await page.fill("#catQ", c.mixed.model);
  await page.locator("#catList tr[data-catitem]", { hasText: c.mixed.model }).first().click();
  await expect(page.locator(".kvd dd").first()).toHaveText(`Động cơ · tàu (${c.mixed.m} dòng nguồn) và máy phát điện (${c.mixed.n - c.mixed.m} dòng nguồn)`);
  await expect(page.locator(".catrows td[data-l='Tổ máy'] .chip")).toHaveCount(c.mixed.m);
});

for (const w of [1280, 1440, 1920]) for (const theme of ["dark", "light"]) {
  test(`3 dòng ${w} px ${theme === "dark" ? "tối" : "sáng"} có ô Loại: mặc định và đang lọc Tàu, không mất chữ (dữ liệu thật) @dc-that`, async ({ page }) => {
    test.setTimeout(240000);
    await openReal(page, w, theme);
    expect(await lineCount(page)).toBe(3);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    // MỌI lựa chọn của ô Loại (soát #1792: "Máy phát điện (6763)" từng đẩy "Khởi động" xuống dòng 4), rồi chọn lại "Loại" (tất cả).
    for (const v of ["generator", "marine", ""]) {
      await page.selectOption("#catUse", v);
      await expect(page.locator("#catClear")).toBeVisible({ visible: !!v });
      expect(await lineCount(page), `Loại = "${v}"`).toBe(3);
      expect(await clipReport(page, "#catFilt")).toEqual([]);
    }
    // Ô Loại ở đầu dòng 3 (dòng 1 / 2 hết chỗ), cùng hàng và bên trái ô Tỉ số nén.
    const [c, u] = await Promise.all(["#catComprBox", "#catUse"].map((s) => page.locator(s).boundingBox()));
    expect(Math.abs(c.y - u.y)).toBeLessThan(10);
    expect(u.x).toBeLessThan(c.x);
  });
}

// Phông DejaVu Sans (CI Ubuntu, rộng hơn Inter của máy cloud): ép phông cả trang rồi đo lại mọi lựa chọn, 1280 px (bề rộng hẹp nhất của khung).
test("3 dòng 1280 px phông DejaVu Sans: mọi lựa chọn ô Loại @dc-that", async ({ page }) => {
  test.setTimeout(240000);
  // Phông đặt TRƯỚC khi trang vẽ, để fitSel / fitQ của trang đo bằng DejaVu (hàm của trang không ra ngoài phạm vi toàn cục).
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => {
    const s = document.createElement("style");
    s.textContent = '*{font-family:"DejaVu Sans"!important}';
    document.head.appendChild(s);
  }));
  await openReal(page, 1280, "dark");
  const fam = await page.locator("#catUse").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(fam).toContain("DejaVu");
  test.skip(!(await page.evaluate(() => document.fonts.check('14px "DejaVu Sans"'))), "máy không có phông DejaVu Sans");
  for (const v of ["", "generator", "marine", ""]) {
    await page.selectOption("#catUse", v);
    expect(await lineCount(page), `Loại = "${v}"`).toBe(3);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
  }
});

for (const w of [360, 390]) {
  test(`điện thoại ${w} px: ô Loại không mất chữ, mặc định và đang lọc @dc-that`, async ({ page }) => {
    test.setTimeout(240000);
    await openReal(page, w, "dark");
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    for (const v of ["generator", "marine"]) { await page.selectOption("#catUse", v); expect(await clipReport(page, "#catFilt")).toEqual([]); }
  });
}
