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
test("ô Loại: máy phát chạy dầu / xăng / khí và Tàu, số đếm khớp danh sách, Xoá lọc trả về tất cả @tm-that", async ({ page }) => {
  test.setTimeout(300000);
  await openReal(page, 1440);
  const opts = await page.locator("#gsUse option").evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
  expect(opts.map((o) => o[0])).toEqual(["", "diesel", "gasoline", "gas", "marine"]);
  expect(opts[0][1]).toBe("Loại");
  expect(opts[1][1]).toMatch(/^Máy phát điện chạy dầu \(\d+\)$/);
  expect(opts[2][1]).toMatch(/^Máy phát điện chạy xăng \(\d+\)$/);
  expect(opts[3][1]).toMatch(/^Máy phát điện chạy khí \(\d+\)$/);
  expect(opts[4][1]).toMatch(/^Tàu \(\d+\)$/);
  const nOf = (t) => Number(t.match(/\((\d+)\)/)[1]);
  const all = await countOf(page);
  await page.selectOption("#gsUse", "marine");
  await expect(page.locator("#gsUse")).toHaveClass(/\bon\b/);
  await expect(page.locator("#gsClear")).toBeVisible();
  await expect.poll(() => countOf(page)).toBe(nOf(opts[4][1]));
  // Lựa chọn đang chọn hiện chữ ngắn không số (khối lọc giữ 2 dòng khi đang lọc), danh sách thả xuống vẫn kèm số.
  expect(await page.locator("#gsUse option:checked").textContent()).toBe("Tàu");
  expect(await page.locator('#gsUse option[value="diesel"]').textContent()).toMatch(/^Máy phát điện chạy dầu \(\d+\)$/);
  // Tổ máy tàu (walter n116 lấy lại, weichai-hm n301 lấy lại) hiện; tổ máy trên bờ (koop KDF6700WE) không.
  const ids = () => page.locator("#catList tr[data-catitem]").evaluateAll((rs) => rs.map((r) => r.dataset.catitem));
  const find = async (q) => { await page.fill("#gsQ", q); await page.waitForTimeout(400); return ids(); };
  expect(await find("CCFJ50JW")).toContain("walter-yangzhou|CCFJ50JW@4BTA39GM65");
  expect(await find("CQFJ30J")).toContain("weichai-heavy-machinery|CQFJ30JW#");
  expect(await find("KDF6700WE")).toEqual([]);
  await page.selectOption("#gsUse", "diesel");
  expect(await find("KDF6700WE")).toContain("koop-changzhou|KDF6700WE");
  expect(await find("CCFJ50JW")).toEqual([]);
  expect(await find("1E45F")).toEqual([]);
  await page.selectOption("#gsUse", "gasoline");
  expect(await find("1E45F")).toContain("bison-zhejiang|1E45F");
  expect(await find("KDF6700WE")).toEqual([]);
  await page.selectOption("#gsUse", "gas");
  expect(await find("ACNGLS100")).toContain("acepow-fuan|ACNGLS100");
  await page.fill("#gsQ", "");
  await expect.poll(() => countOf(page)).toBe(nOf(opts[3][1]));
  await page.selectOption("#gsUse", "diesel");
  await expect.poll(() => countOf(page)).toBe(nOf(opts[1][1]));
  // Các loại cộng lại ≥ tất cả (model có nhiều loại dòng đếm ở mỗi loại).
  expect(opts.slice(1).reduce((a, o) => a + nOf(o[1]), 0)).toBeGreaterThanOrEqual(all);
  await page.click("#gsClear");
  await expect(page.locator("#gsUse")).toHaveValue("");
  await expect.poll(() => countOf(page)).toBe(all);
});

test("ô Điện áp: mức tăng dần rồi Không ghi điện áp, số đếm khớp danh sách, dải khớp mọi mức @tm-that", async ({ page }) => {
  test.setTimeout(300000);
  await openReal(page, 1440);
  const opts = await page.locator("#gsVolt option").evaluateAll((os) => os.map((o) => [o.value, o.textContent]));
  expect(opts[0]).toEqual(["", "Điện áp"]);
  expect(opts.at(-1)[1]).toMatch(/^Không ghi điện áp \(\d+\)$/);
  const lv = opts.slice(1, -1).map((o) => Number(o[0]));
  expect(lv).toEqual(lv.slice().sort((a, b) => a - b));
  for (const v of [220, 230, 380, 400, 415]) expect(lv).toContain(v);
  expect(opts.find((o) => o[0] === "400")[1]).toMatch(/^400 V \(\d+\)$/);
  const nOf = (t) => Number(t.match(/\((\d+)\)/)[1]);
  const all = await countOf(page);
  for (const v of ["400", "220"]) {
    await page.selectOption("#gsVolt", v);
    await expect(page.locator("#gsVolt")).toHaveClass(/\bon\b/);
    await expect.poll(() => countOf(page)).toBe(nOf(opts.find((o) => o[0] === v)[1]));
    expect(await page.locator("#gsVolt option:checked").textContent()).toBe(`${v} V`);
  }
  await page.selectOption("#gsVolt", opts.at(-1)[0]);
  await expect.poll(() => countOf(page)).toBe(nOf(opts.at(-1)[1]));
  await page.click("#gsClear");
  await expect(page.locator("#gsVolt")).toHaveValue("");
  await expect.poll(() => countOf(page)).toBe(all);
});

for (const w of [1280, 1440, 1920]) for (const theme of ["dark", "light"]) {
  test(`máy tính ${w} px ${theme === "dark" ? "tối" : "sáng"}: khối lọc Tổ máy 2 dòng, không mất chữ (dữ liệu thật) @tm-that`, async ({ page }) => {
    test.setTimeout(900000);
    await openReal(page, w, theme);
    expect(await rowsOf(page)).toBeLessThanOrEqual(2);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    if (SHOTS) await page.locator("#mdl").screenshot({ path: path.join(SHOTS, `to-may-loc-${w}-${theme}.png`) });
    // Đang lọc (Loại = Tàu, 50 Hz, 400 V, công suất 500 kVA): vẫn 2 dòng, không mất chữ.
    await page.selectOption("#gsUse", "marine"); await page.selectOption("#gsFreq", "50"); await page.selectOption("#gsVolt", "400"); await page.fill("#gsPower", "500");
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
  test(`điện thoại ${w} px: lưới (ô nửa dòng), Loại | Sắp xếp chung dòng, không mất chữ @tm-that`, async ({ page }) => {
    test.setTimeout(300000);
    await openReal(page, w);
    // Lưới 12 cột (ô thường 6 = nửa dòng như lưới 2 cột cũ; Loại 5, Sắp xếp 7: loai-cung-dong-sap-xep, Khoa 17/12/2026).
    expect(await page.locator(".tmfilt").evaluate((x) => [getComputedStyle(x).display, getComputedStyle(x).gridTemplateColumns.split(" ").length])).toEqual(["grid", 12]);
    const top = (sel) => page.locator(sel).evaluate((x) => Math.round(x.getBoundingClientRect().top));
    expect(await top("#gsUse")).toBe(await top("#gsSort"));
    // Mọi lựa chọn của ô Loại và Sắp xếp (lựa chọn đang chọn hiện chữ ngắn): không lựa chọn nào bị cắt.
    for (const id of ["#gsUse", "#gsSort"]) {
      const keep = await page.locator(id).inputValue();
      for (const v of await page.locator(`${id} option`).evaluateAll((os) => os.map((o) => o.value))) {
        await page.selectOption(id, v);
        expect(await clipReport(page, "#catFilt"), `${id} = ${v}`).toEqual([]);
        expect(await top("#gsUse")).toBe(await top("#gsSort"));
      }
      await page.selectOption(id, keep);
    }
    expect(await page.locator("#gsUse").evaluate((s) => s.dataset.tmfit || "")).toBe("");
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    if (SHOTS) await page.locator("#mdl").screenshot({ path: path.join(SHOTS, `to-may-loc-${w}-dark.png`) });
  });
}
