// may-tau-phan-loai PR B (Khoa 15/12/2026): tab Tổ máy của Danh mục có ô lọc "Loại: Máy phát điện / Tàu" (mặc định: tất cả) theo phân loại
// tàu của catalog.js (`use: "marine"`, marine[] của hồ sơ NCC), và khối lọc của tab gọn còn 2 DÒNG trên máy tính (1280 / 1440 / 1920, sáng /
// tối) mà không ô nào mất chữ (khong-cat-chu.mjs); điện thoại giữ lưới 2 cột cũ. Dữ liệu THẬT (mọi NCC của suppliers/cn).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, expect, openFilter } from "./fixtures.mjs";
import { clipReport } from "./khong-cat-chu.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CN = path.join(HERE, "..", "..", "suppliers", "cn");
let realSeed = null;
const seedOf = () => {
  if (realSeed) return realSeed;
  const seed = JSON.parse(fs.readFileSync(path.join(HERE, "fixtures", "seed.json"), "utf8"));
  seed.colls.supplier = Object.fromEntries(fs.readdirSync(CN).filter((f) => f.endsWith(".json")).sort().map((f) => { const d = JSON.parse(fs.readFileSync(path.join(CN, f), "utf8")); return [d.id, d]; }));
  return (realSeed = JSON.stringify(seed));
};
const SHOTS = process.env.TM_SHOTS || null; // thư mục lưu ảnh (báo cáo), không đặt thì không chụp
async function openReal(page, w, theme = "dark") {
  await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
  await page.setViewportSize({ width: w, height: w < 700 ? 800 : 1000 });
  await page.goto("/#to-may");
  await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 200000 });
  if (theme === "light") await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  await openFilter(page);
  await expect(page.locator("#gsUse")).toBeVisible();
}
// Số dòng của khối lọc: các ô hiện, gom theo đỉnh (lệch ≤ 4 px là cùng dòng).
const rowsOf = (page) => page.evaluate(() => {
  const tops = [...document.querySelector(".tmfilt").children].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getBoundingClientRect().top).sort((a, b) => a - b);
  const rows = []; for (const t of tops) if (!rows.length || t - rows[rows.length - 1] > 4) rows.push(t);
  return rows.length;
});
const countOf = async (page) => Number((await page.locator("#catCount").textContent()).replace(/[^\d]/g, ""));

// Mọi test của tệp mang "@tm-that" (dữ liệu thật, nặng): job `to-may-loc` của test-web.yml chạy riêng, job `web` bỏ qua.
test("ô Loại: Máy phát điện / Tàu theo phân loại tàu, số đếm khớp danh sách, Xoá lọc trả về tất cả @tm-that", async ({ page }) => {
  test.setTimeout(300000);
  await openReal(page, 1440);
  const opts = await page.locator("#gsUse option").evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
  expect(opts.map((o) => o[0])).toEqual(["", "generator", "marine"]);
  expect(opts[0][1]).toBe("Loại");
  expect(opts[1][1]).toMatch(/^Máy phát điện \(\d+\)$/);
  expect(opts[2][1]).toMatch(/^Tàu \(\d+\)$/);
  const nOf = (t) => Number(t.match(/\((\d+)\)/)[1]);
  const all = await countOf(page);
  await page.selectOption("#gsUse", "marine");
  await expect(page.locator("#gsUse")).toHaveClass(/\bon\b/);
  await expect(page.locator("#gsClear")).toBeVisible();
  await expect.poll(() => countOf(page)).toBe(nOf(opts[2][1]));
  // Tổ máy tàu (walter n116 lấy lại, weichai-hm n301 lấy lại) hiện; tổ máy trên bờ (koop KDF6700WE) không.
  const ids = () => page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem));
  const find = async (q) => { await page.fill("#gsQ", q); await page.waitForTimeout(400); return ids(); };
  expect(await find("CCFJ50JW")).toContain("walter-yangzhou|CCFJ50JW@4BTA39GM65");
  expect(await find("CQFJ30J")).toContain("weichai-heavy-machinery|CQFJ30JW#");
  expect(await find("KDF6700WE")).toEqual([]);
  await page.selectOption("#gsUse", "generator");
  expect(await find("KDF6700WE")).toContain("koop-changzhou|KDF6700WE");
  expect(await find("CCFJ50JW")).toEqual([]);
  await page.fill("#gsQ", "");
  await expect.poll(() => countOf(page)).toBe(nOf(opts[1][1]));
  // Hai loại cộng lại ≥ tất cả (model có cả dòng tàu lẫn dòng trên bờ đếm ở cả hai).
  expect(nOf(opts[1][1]) + nOf(opts[2][1])).toBeGreaterThanOrEqual(all);
  await page.click("#gsClear");
  await expect(page.locator("#gsUse")).toHaveValue("");
  await expect.poll(() => countOf(page)).toBe(all);
});

for (const w of [1280, 1440, 1920]) for (const theme of ["dark", "light"]) {
  test(`máy tính ${w} px ${theme === "dark" ? "tối" : "sáng"}: khối lọc Tổ máy 2 dòng, không mất chữ (dữ liệu thật) @tm-that`, async ({ page }) => {
    test.setTimeout(900000);
    await openReal(page, w, theme);
    expect(await rowsOf(page)).toBeLessThanOrEqual(2);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    if (SHOTS) await page.locator("#mdl").screenshot({ path: path.join(SHOTS, `to-may-loc-${w}-${theme}.png`) });
    // Đang lọc (Loại = Tàu, 50 Hz, công suất 500 kVA): vẫn 2 dòng, không mất chữ.
    await page.selectOption("#gsUse", "marine"); await page.selectOption("#gsFreq", "50"); await page.fill("#gsPower", "500");
    await expect(page.locator("#gsClear")).toBeVisible();
    expect(await rowsOf(page)).toBeLessThanOrEqual(2);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    if (SHOTS) await page.locator("#mdl").screenshot({ path: path.join(SHOTS, `to-may-loc-${w}-${theme}-dang-loc.png`) });
    // Mọi lựa chọn của mọi ô (lần lượt, như người dùng chọn): không lựa chọn nào bị cắt (hàng được xuống dòng thêm khi chọn tên rất dài).
    if (theme === "dark") {
      await page.click("#gsClear");
      expect(await clipReport(page, "#catFilt", { allOptions: true })).toEqual([]);
    }
  });
}

for (const w of [360, 390]) {
  test(`điện thoại ${w} px: giữ lưới 2 cột cũ, ô Loại có mặt, không mất chữ @tm-that`, async ({ page }) => {
    test.setTimeout(300000);
    await openReal(page, w);
    expect(await page.locator(".tmfilt").evaluate((x) => [getComputedStyle(x).display, getComputedStyle(x).gridTemplateColumns.split(" ").length])).toEqual(["grid", 2]);
    expect(await page.locator("#gsUse").evaluate((s) => s.dataset.tmfit || "")).toBe("");
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    if (SHOTS) await page.locator("#mdl").screenshot({ path: path.join(SHOTS, `to-may-loc-${w}-dark.png`) });
  });
}
