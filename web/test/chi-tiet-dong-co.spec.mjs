// Chi tiết động cơ / đầu phát (Khoa 13/12/2026): bảng dòng nguồn của mọi nhà cung cấp cùng độ rộng cột; link nguồn nằm trong ô
// "Dòng nguyên văn"; bộ phận đi kèm và bộ điều khiển nằm trong ô "Thông số trong dòng"; cột nhãn của các lưới thông số hẹp.
import { test, expect } from "./fixtures.mjs";

const HEAD = ["Tổ máy", "Công suất tổ máy", "Thông số trong dòng", "Dòng nguyên văn"];
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
// Model nhiều nhà cung cấp nhất (≤ 3: nhóm mở sẵn) có dòng ghi bộ phận đi kèm, chọn từ danh mục của trang.
const pick = (page, list) => page.evaluate((k) => {
  const e = window.GenbidCatalog.build(Object.values(window.__gb.colls.supplier))[k].filter((x) => x.suppliers.length <= 3 && x.uses.some((u) => u.other)).sort((a, b) => b.suppliers.length - a.suppliers.length)[0];
  return { key: e.key, model: e.model, other: e.uses.find((u) => u.other).other, suppliers: e.suppliers.length, uses: e.uses.length };
}, list);

for (const [hash, list, part] of [["#dong-co", "engines", "Đầu phát"], ["#dau-phat", "alternators", "Động cơ"]]) {
  test(`${hash}: bốn cột, cùng độ rộng ở mọi nhà cung cấp; nguồn và ${part.toLowerCase()} gộp vào ô`, async ({ page }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/" + hash);
    await ready(page);
    const e = await pick(page, list);
    if (list === "engines") expect(e.suppliers).toBeGreaterThan(1);
    await page.locator("#catBody #catQ").fill(e.model);
    await page.locator(`#catBody tr[data-catitem="${e.key}"]`).first().click();
    const tables = page.locator("#catBody table.catrows");
    await expect(tables).toHaveCount(e.suppliers);
    const widths = await tables.evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll("thead th")].map((x) => Math.round(x.getBoundingClientRect().width))));
    for (const w of widths) expect(w).toEqual(widths[0]);
    expect(await tables.evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll("thead th")].map((x) => x.textContent)))).toEqual(widths.map(() => HEAD));
    await expect(page.locator("#catBody .catrows td:nth-child(4) .catsrc")).toHaveCount(e.uses);
    await expect(page.locator("#catBody .catrows td:nth-child(3)").filter({ hasText: `${part}: ${e.other}` }).first()).toBeVisible();
    // Cột nhãn: mọi lưới bằng nhau, không quá 210 px.
    const labels = await page.locator("#catBody dl.kvd").evaluateAll((ds) => ds.map((d) => parseFloat(getComputedStyle(d).gridTemplateColumns)));
    expect(labels.length).toBeGreaterThan(0);
    for (const x of labels) expect(x).toBe(labels[0]);
    expect(labels[0]).toBeLessThanOrEqual(210);
  });
}

test("điện thoại 375: dòng nguồn thành thẻ, không tràn ngang", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/#dong-co");
  await ready(page);
  await page.locator("#catBody [data-catitem]").first().click();
  await expect(page.locator("#catBody table.catrows").first()).toBeAttached();
  expect(await page.locator("#catBody .mscroll").evaluate((x) => x.scrollWidth - x.clientWidth)).toBeLessThanOrEqual(1);
});
