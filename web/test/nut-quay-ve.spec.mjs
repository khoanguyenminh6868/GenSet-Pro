// Nút "← <tên màn trước>" (Khoa 13/12/2026): mọi màn mở từ một màn khác có nút về đúng màn đó, đúng chỗ đang cuộn; X chỉ đóng.
// Kèm ba lỗi giao diện tìm thấy cùng ngày: Back đứng yên sau link <a href="#"> sang NCC, cột giá trị bị ép hẹp ở chi tiết động
// cơ trên điện thoại, chữ "Bộ điều khiển" tràn ô tab. Chạy ở máy tính và điện thoại 390.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";

const tender = (k) => SEED.colls.feed.current.tenders.find((t) => t.notifyNo === k) || SEED.colls.bidhist[k];
const back = (page) => page.locator("[data-navback]").filter({ visible: true });
const h3 = (page) => page.locator("#mdl .dethead h3");
const scroll = (page) => page.locator("#mdl .mscroll").evaluate((e) => e.scrollTop);
async function firstItem(page) {
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  await page.locator("#catList tr[data-catitem] .hlname").first().click();
  await expect(h3(page)).toBeVisible();
}

for (const [view, use] of [["máy tính", { viewport: { width: 1366, height: 800 } }], ["điện thoại", { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]) {
  test.describe(view, () => {
    test.use(use);
    test.setTimeout(90000);

    test("Tổ máy → nhà cung cấp: nút về đúng tổ máy; Back của trình duyệt về ngay lần đầu", async ({ page }) => {
      await openApp(page, "#to-may");
      await firstItem(page);
      await expect(back(page)).toHaveCount(0); // mở từ danh sách của chính màn này: chỉ có "← Danh sách"
      const model = (await h3(page).evaluate((e) => e.firstChild.textContent)).trim();
      for (const how of ["nút", "Back"]) {
        await page.locator("#mdl .dethead a[data-supopen]").first().click();
        await expect(page.locator("#supBack")).toBeVisible();
        await expect(back(page)).toHaveText("← " + model);
        if (how === "nút") await back(page).click(); else await page.goBack();
        await expect(page.locator("#catBack")).toBeVisible();
        await expect(h3(page)).toContainText(model);
        await expect(back(page)).toHaveCount(0);
      }
    });

    test("gói → nhà cung cấp → danh sách → nhà cung cấp khác: nút vẫn về gói, đúng tab và chỗ cuộn", async ({ page }) => {
      await openApp(page, "#goi/" + RICH);
      await openTab(page, "config");
      const link = page.locator("#dbody [data-supopen]:not([data-gsfind])").filter({ visible: true }).first();
      await link.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const at = await page.locator("#dbody").evaluate((e) => e.scrollTop);
      await link.click();
      await expect(back(page)).toHaveText("← Gói " + RICH);
      await page.locator("#supBack").click();
      await page.locator("#supList tr[data-supopen] .hlname").first().click();
      await expect(page.locator("#supBack")).toBeVisible();
      await expect(back(page)).toHaveText("← Gói " + RICH);
      await back(page).click();
      await expect(page.locator("#ov")).toBeHidden();
      await expect(page.locator('#dtabs [data-dt="config"]')).toHaveAttribute("aria-selected", "true");
      expect(Math.abs((await page.locator("#dbody").evaluate((e) => e.scrollTop)) - at)).toBeLessThan(5);
    });

    test("gói → nhà thầu → chính gói đó → nút về nhà thầu → nút về gói; X đóng hẳn", async ({ page }) => {
      await openApp(page);
      await page.locator(`#grid tr[data-key="${RICH}"] td.c-name`).click();
      await expect(page.locator("#dtitle")).toHaveText(tender(RICH).bidName);
      await expect(back(page)).toHaveCount(0);
      const bd = page.locator("#dbody table.bdtbl [data-bdopen]").first(), name = (await bd.innerText()).trim();
      await bd.click();
      await expect(back(page)).toHaveText("← Gói " + RICH);
      await page.locator(`#bdBody [data-bdtender="${RICH}"]`).first().click();
      await expect(page.locator("#ov")).toBeHidden();
      await expect(back(page)).toHaveText("← " + name);
      await back(page).click();
      await expect(h3(page)).toHaveText(name);
      await back(page).click();
      await expect(page.locator("#ov")).toBeHidden();
      await expect(back(page)).toHaveCount(0);
      // Mở lại từ nhà thầu rồi bấm X: về danh sách gói, không mở lại nhà thầu.
      await bd.click();
      await page.locator(`#bdBody [data-bdtender="${RICH}"]`).first().click();
      await expect(back(page)).toHaveText("← " + name);
      await page.locator("#dclose").click();
      await expect(page.locator("#ov")).toBeHidden();
      await expect(page.locator("#drawer")).not.toHaveClass(/\bopen\b/);
    });

    test("ô số liệu → gói: nút về danh sách của ô đó", async ({ page }) => {
      await openApp(page);
      await page.locator("[data-kpi]").first().click();
      const title = await page.locator("#dtitle").textContent();
      await page.locator("#dbody [data-openkey]").first().click();
      await expect(back(page)).toHaveText("← " + title);
      await back(page).click();
      await expect(page.locator("#dtitle")).toHaveText(title);
    });

    test("nhà cung cấp → động cơ / đầu phát: nút về đúng nhà cung cấp và chỗ cuộn", async ({ page }) => {
      await openApp(page, "#nha-cung-cap");
      await page.locator('#supBody tr[data-supopen="kaichen-jiangsu"] .hlname').click();
      const item = page.locator("#supModels tr[data-catitem]").filter({ visible: true }).first();
      await expect(item).toBeVisible({ timeout: 60000 });
      await item.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const at = await scroll(page);
      await item.locator("td").first().click();
      await expect(page.locator("#catBack")).toBeVisible();
      await back(page).click();
      await expect(page.locator("#supBack")).toBeVisible();
      await expect.poll(async () => Math.abs((await scroll(page)) - at)).toBeLessThan(30);
    });

    test("thanh tab của gói: tab đang mở nằm trong màn hình, mép mờ khi còn tab khuất", async ({ page }) => {
      await openApp(page, "#goi/" + RICH);
      const tabs = page.locator("#dtabs"), inView = () => tabs.evaluate((el) => { const b = el.querySelector('[aria-selected="true"]').getBoundingClientRect(), r = el.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; });
      const wide = await tabs.evaluate((e) => e.scrollWidth > e.clientWidth);
      expect(wide).toBe(view === "điện thoại");
      if (wide) await expect(tabs).toHaveClass(/more-r/); else await expect(tabs).not.toHaveClass(/more-/);
      await openTab(page, "hsdt");
      await page.locator("#dclose").click();
      await page.goBack(); // mở lại gói ở đúng tab
      await expect(tabs.locator('[data-dt="hsdt"]')).toHaveAttribute("aria-selected", "true");
      expect(await inView()).toBe(true);
      if (wide) await expect(tabs).toHaveClass(/more-l/);
    });
  });
}

for (const width of [360, 390]) test(`điện thoại ${width}: cột giá trị của chi tiết động cơ đủ rộng, chữ tab không tràn ô, nút đóng ≥ 40 px`, async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width, height: 800 });
  await openApp(page, "#dong-co");
  await expect(page.locator("#catList tr[data-catitem]").first()).toBeVisible({ timeout: 60000 });
  const over = await page.locator(".cattabs button").evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent));
  expect(over).toEqual([]);
  expect(await page.locator("#mdl").evaluate((e) => e.querySelector(".cattabs").getBoundingClientRect().right <= e.getBoundingClientRect().right)).toBe(true);
  const x = await page.locator("#mdl .mbanner [data-close]").boundingBox();
  expect(Math.min(x.width, x.height)).toBeGreaterThanOrEqual(40);
  await firstItem(page);
  const cols = await page.locator("#catBody dl.kvd").evaluateAll((ds) => ds.map((d) => getComputedStyle(d).gridTemplateColumns.split(" ").map(parseFloat)));
  expect(cols.length).toBeGreaterThan(0);
  for (const [label, value] of cols) expect(value).toBeGreaterThan(label * 1.3);
});

// Khoa 13/12/2026: hai nút "← trang trước" và "← Danh sách" cùng một dòng ở mọi trang chi tiết, cả khi tên dài và khi trang tự vẽ lại.
const DETAILS = [
  ["nhà cung cấp", "#dong-co", async (page) => { await firstItem(page); await page.locator("#mdl .mscroll [data-supopen]").first().click(); }, "#supBack"],
  ["động cơ", "#goi/" + RICH, async (page) => { await openTab(page, "config"); await page.locator("#dbody [data-catopen]").filter({ visible: true }).first().click(); }, "#catBack"],
  ["nhà thầu", "#goi/" + RICH, async (page) => { await page.locator("#dbody [data-bdopen]").first().click(); }, "#bdBack"],
  ["chủ đầu tư", "#goi/" + RICH, async (page) => { await page.locator("#dbody [data-invopen]").first().click(); }, "#invBack"],
];
for (const width of [360, 1366]) for (const [name, hash, go, list] of DETAILS) test(`hai nút quay về cùng một dòng: ${name} (${width} px)`, async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width, height: 800 });
  await openApp(page, hash);
  await go(page);
  const same = async () => {
    await expect(page.locator(list)).toBeVisible({ timeout: 60000 });
    const b = page.locator(".dethead [data-navback]");
    await expect(b).toBeVisible();
    const [x, y, m] = [await b.boundingBox(), await page.locator(list).boundingBox(), await page.locator("#mdl").boundingBox()];
    expect(Math.abs(x.y - y.y)).toBeLessThan(1);
    expect(Math.abs(x.height - y.height)).toBeLessThan(1);
    expect(x.x + x.width).toBeLessThan(y.x);
    expect(y.x + y.width).toBeLessThanOrEqual(m.x + m.width);
  };
  await same();
  // Tên dài: cắt bằng "…", nút kia không xuống dòng.
  await page.locator("[data-navback] span").filter({ visible: true }).last().evaluate((e) => { e.textContent = "← " + "CÔNG TY TNHH TÊN RẤT DÀI ".repeat(8); });
  await same();
  // Trang tự vẽ lại (dữ liệu về, không có lượt bấm): nút trở lại đúng chỗ.
  await page.evaluate(() => { const r = document.querySelector("#mdl .dethead > .row"); document.querySelector("#mback").remove(); r.append(document.createElement("i")); });
  await same();
  await page.locator(list).click();
  await expect(page.locator("#mdl .mbanner + #mback [data-navback]")).toBeVisible(); // danh sách: nút ngay dưới tên màn
});

test("điện thoại: bộ lọc Nhà cung cấp và Thông số cấu hình gập sẵn, bấm thì mở; máy tính luôn hiện", async ({ page }) => {
  test.setTimeout(90000);
  for (const [hash, box] of [["#nha-cung-cap", "#supFilt"], ["#dong-co", "#catFilt"], ["#to-may", "#catFilt"]]) {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("about:blank");
    await openApp(page, hash);
    await expect(page.locator(box + "Tg")).toHaveAttribute("aria-expanded", "false", { timeout: 60000 });
    await expect(page.locator(box + " input").first()).toBeHidden();
    await page.locator(box + "Tg").click();
    await expect(page.locator(box + " input").first()).toBeVisible();
    await page.locator(box + "Tg").click();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator(box + " input").first()).toBeVisible();
  }
});

for (const width of [390, 1280]) test(`hồ sơ nhà cung cấp: nút Xóa sát mép phải, sau nút Loại trừ (${width} px)`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await openApp(page, "#nha-cung-cap");
  await page.locator('#supBody tr[data-supopen="kaichen-jiangsu"] .hlname').click();
  const [d, r] = [await page.locator("#supDel").boundingBox(), await page.locator(".supnamerow > .row").boundingBox()];
  expect(Math.abs(d.x + d.width - (r.x + r.width))).toBeLessThan(2);
  expect(await page.locator("#supDel").evaluate((e) => e.nextElementSibling)).toBe(null);
});

// Điện thoại hẹp (Khoa 17/12/2026: "nút xóa bị rớt dòng"): Loại trừ, Tìm Thông Số, Xóa luôn chung một dòng, Xóa không đứng
// một mình; cả khi NCC đã loại trừ (nút "Bỏ loại trừ" + chip "Đã loại trừ"). NCC_XOA_SHOT=<thư mục> thì chụp ảnh hàng nút.
for (const width of [360, 390, 412]) for (const excl of [false, true]) test(`hồ sơ nhà cung cấp: Xóa cùng dòng với Loại trừ, Tìm Thông Số (${width} px${excl ? ", đã loại trừ" : ""})`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  await openApp(page, "#nha-cung-cap");
  await page.locator('#supBody tr[data-supopen="kaichen-jiangsu"] .hlname').click();
  if (excl) {
    await page.locator("#supExcl").click();
    await expect(page.locator("#supExcl")).toHaveText("Bỏ loại trừ");
  }
  const box = (sel) => page.locator(sel).boundingBox();
  const [ex, sp, del, row] = [await box("#supExcl"), await box("#supSpecRun"), await box("#supDel"), await box(".supnamerow > .row")];
  const mid = (b) => b.y + b.height / 2;
  expect(Math.abs(mid(del) - mid(ex))).toBeLessThan(3);
  expect(Math.abs(mid(del) - mid(sp))).toBeLessThan(3);
  for (const b of [ex, sp, del]) expect(b.x + b.width).toBeLessThanOrEqual(row.x + row.width + 1);
  expect(Math.abs(del.x + del.width - (row.x + row.width))).toBeLessThan(2);
  // Chữ trên nút không xuống dòng (nút cao một dòng như nhau) và trang không tràn ngang.
  expect(Math.abs(del.height - ex.height)).toBeLessThan(2);
  expect(await page.locator(".supnamerow > .row").evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  if (process.env.NCC_XOA_SHOT) await page.locator(".supnamerow").screenshot({ path: `${process.env.NCC_XOA_SHOT}/ncc-xoa-${width}${excl ? "-loai-tru" : ""}.png` });
});

test("hồ sơ nhà cung cấp: máy tính giữ cỡ nút như cũ (1280 px)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page, "#nha-cung-cap");
  await page.locator('#supBody tr[data-supopen="kaichen-jiangsu"] .hlname').click();
  const css = await page.locator("#supDel").evaluate((e) => { const c = getComputedStyle(e); return [c.paddingLeft, c.fontSize]; });
  expect(css).toEqual(["9px", "12.5px"]);
});
