// loc-dong-co-dt-gon (Khoa 19/12/2026, ảnh màn Động cơ trên Android): (1) viền ô lọc không bị đôi / tràn ra ngoài khi chạm vào ô;
// (2) ô đang chọn chỉ hiện giá trị ("Thẳng hàng", không "Bố trí: Thẳng hàng (1277)"); (3) Tỉ số nén và Công suất động cơ chỉ còn ô "từ";
// (4) mọi ô lọc hiện đủ trên một màn hình điện thoại, không phải cuộn (khung lọc không cuộn, ô cuối nằm trong màn hình).
// Dữ liệu thật (mọi NCC của suppliers/cn) như loc-dong-co-cs.spec.mjs: chữ dài nhất là của dữ liệu thật. Nhãn @dc-that: chạy ở job
// to-may-loc của test-web.yml (job web có hạn 15 phút, đã gần đầy).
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
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 120000 });

// Mọi ô lọc trong màn hình, khung lọc không cuộn; trả số đo để báo khi hỏng.
const fit = (page) => page.evaluate(() => {
  const box = document.querySelector("#catFilt"), items = [...box.querySelectorAll(".lkfilt > *")].filter((x) => x.getBoundingClientRect().height > 0);
  const bottom = Math.max(...items.map((x) => x.getBoundingClientRect().bottom));
  return { scroll: box.scrollHeight - box.clientHeight, bottom: Math.ceil(bottom), screen: window.innerHeight, rows: new Set(items.map((x) => Math.round(x.getBoundingClientRect().top))).size };
});
const ok = (m) => m.scroll <= 1 && m.bottom <= m.screen;

// 360 / 390 px rộng; cao 740 px = phần trang thấy được của Chrome Android trên máy 390 × 844 (thanh địa chỉ + thanh trạng thái).
for (const w of [360, 390]) {
  test(`điện thoại ${w} px: mọi ô lọc tab Động cơ vừa một màn hình, chỉ ô "từ", giá trị không kèm nhãn, viền tiêu điểm không tràn @dc-that`, async ({ page }) => {
    test.setTimeout(240000);
    await page.route("**/__test/seed.json", (r) => r.fulfill({ status: 200, contentType: "application/json", body: seedOf() }));
    await page.setViewportSize({ width: w, height: 740 });
    await page.goto("/#dong-co");
    await ready(page);
    await openFilter(page);
    await expect(page.locator("#catPowBox")).toBeVisible();
    // (3) Chỉ ô "từ".
    await expect(page.locator("#catComprTo, #catPowTo")).toHaveCount(0);
    await expect(page.locator("#catComprFrom")).toHaveAttribute("placeholder", "từ");
    await expect(page.locator("#catPowFrom")).toHaveAttribute("placeholder", "từ");
    // (4) Mặc định.
    let m = await fit(page);
    await page.screenshot({ path: test.info().outputPath(`mac-dinh-${w}.png`) });
    expect(ok(m), JSON.stringify(m)).toBe(true);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    // Như ảnh của Khoa: công suất "chưa có số", bố trí thẳng hàng, tỉ số nén "chưa ghi" (3 bộ lọc, nút "Xoá lọc" hiện).
    await page.selectOption("#catPowUnit", "none");
    await page.selectOption("#catLay", "L");
    await page.selectOption("#catComprNone", "1");
    await expect(page.locator("#catFiltN")).toContainText("3 bộ lọc");
    await expect(page.locator("#catClear")).toBeVisible();
    // (2) Ô đang chọn: giá trị không nhãn, không số model; danh sách thả xuống giữ số.
    const shown = (id) => page.locator("#" + id).evaluate((s) => s.selectedOptions[0].text);
    expect(await shown("catLay")).toBe("Thẳng hàng");
    expect(await shown("catPowUnit")).toBe("chưa có số");
    expect(await shown("catComprNone")).toBe("chưa ghi");
    const others = await page.locator("#catLay option:not(:checked)").evaluateAll((os) => os.slice(1).map((o) => o.textContent));
    expect(others.length).toBeGreaterThan(0);
    for (const t of others) expect(t).toMatch(/ \(\d+\)$/);
    for (const id of ["catCyl", "catEmis", "catGov", "catCool", "catStart", "catSpeed", "catAsp", "catBrand", "catMade"]) {
      const texts = await page.locator(`#${id} option`).evaluateAll((os) => os.slice(1).map((o) => o.textContent));
      for (const t of texts) expect(t, id).not.toMatch(/^(Xi lanh|Bố trí|Khí thải|Điều tốc|Làm mát|Khởi động|Tốc độ|Nạp khí|TH|SX): /);
    }
    m = await fit(page);
    await page.screenshot({ path: test.info().outputPath(`anh-khoa-${w}.png`) });
    expect(ok(m), JSON.stringify(m)).toBe(true);
    expect(await clipReport(page, "#catFilt")).toEqual([]);
    // (1) Chạm / Tab vào ô đang lọc: vòng tiêu điểm vẽ đè lên viền của ô (một viền), nằm trong khung lọc.
    await page.focus("#catCyl");
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const el = document.activeElement, cs = getComputedStyle(el), r = el.getBoundingClientRect(), b = document.querySelector("#catFilt").getBoundingClientRect();
      return { id: el.id, fv: el.matches(":focus-visible"), offset: parseFloat(cs.outlineOffset), width: parseFloat(cs.outlineWidth), out: r.left + parseFloat(cs.outlineOffset) < b.left || r.right - parseFloat(cs.outlineOffset) > b.right };
    });
    expect(ring.id).toBe("catLay");
    expect(ring.fv).toBe(true);
    expect(ring.offset + ring.width).toBeLessThanOrEqual(0); // không vẽ ra ngoài viền của ô
    expect(ring.out).toBe(false);
    // Khung số: vòng của khung, không thêm vòng của ô số bên trong.
    await page.selectOption("#catComprNone", "");
    await page.focus("#catComprFrom");
    await page.keyboard.type("16");
    const inner = await page.evaluate(() => ({ input: getComputedStyle(document.activeElement).outlineStyle, box: parseFloat(getComputedStyle(document.querySelector("#catComprBox")).outlineOffset) }));
    expect(inner.input).toBe("none");
    expect(inner.box).toBeLessThanOrEqual(-2);
  });
}
