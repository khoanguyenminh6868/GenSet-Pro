// Màn Chủ đầu tư (web/investor.js, Khoa 12/12/2026): nút trên thanh, /#chu-dau-tu (danh sách) và /#cdt/<tên> (một chủ đầu tư,
// link cũ của ngăn kéo); tìm không dấu, lọc tỉnh, sắp xếp; số bấm được tới gói nguồn; Back / tải lại đúng màn; máy tính và
// điện thoại, giao diện tối và sáng. Dữ liệu BỊA thêm vào bidhist mẫu (test.use patch). Lỗi console do fixtures.mjs kiểm.
import { test, expect, SEED, openApp, invAt } from "./fixtures.mjs";

const B = (name, tax, price, won = false, reason = "") => ({ name, taxCode: tax, bidPrice: price, finalPrice: price, winPrice: won ? price : null, won, reason, discount: "" });
const H = (key, o) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA (gói BỊA)", investorName: "Bệnh viện Đa khoa BỊA", investorCode: "9990001112", location: "Tỉnh Quảng Nam",
  bidForm: "CHCT", field: "HH", publicDate: "2025-03-01T02:00:00.000Z", bidCloseDate: "2025-03-11T02:00:00.000Z", openedAt: "2025-03-11T03:00:00.000Z", estimatedPrice: 1000000000,
  final: true, status: "CNTTT", lots: [], ...o });
const L = (price, bidders, o = {}) => ({ lotNo: "", lotName: "", price, goods: [], bidders, ...o });
const INV_A = "Bệnh viện Đa khoa BỊA";
const A = {
  IB2597100001: H("IB2597100001", { lots: [L(1000000000, [B("Nhà thầu BỊA Một", "9991000001", 900000000, true, ""), B("Nhà thầu BỊA Hai", "9991000002", 950000000, false, "Không đáp ứng yêu cầu kỹ thuật của E-HSMT")])],
    config: { text: "Động cơ: thương hiệu thuộc nhóm nước G7.", src: "Chương V" } }),
  // Cùng MST, viết tên khác: gộp.
  IB2597100002: H("IB2597100002", { investorName: "BỆNH VIỆN ĐA KHOA BỊA (TÊN MỚI)", publicDate: "2026-02-01T02:00:00.000Z", bidCloseDate: "2026-02-11T02:00:00.000Z",
    lots: [L(1000000000, [B("Nhà thầu BỊA Một", "9991000001", 800000000, true)])] }),
  IB2597100003: H("IB2597100003", { publicDate: "2024-05-01T02:00:00.000Z", bidCloseDate: "2024-05-11T02:00:00.000Z",
    lots: [L(1000000000, [B("Nhà thầu BỊA Một", "9991000001", 980000000, true), B("Nhà thầu BỊA Ba", "9991000003", 990000000, false, "Không đánh giá do nhà thầu có giá dự thầu xếp thứ 3")])] }),
  // Chủ đầu tư khác, ít gói, hai phần.
  IB2597100004: H("IB2597100004", { investorName: "Cảng hàng không BỊA", investorCode: "z000999001", location: "Thành phố Hà Nội", estimatedPrice: 3500000000, bidName: "Mua sắm máy phát điện dự phòng (gói BỊA)",
    lots: [L(1000000000, [B("Nhà thầu BỊA Hai", "9991000002", 700000000, true)], { lotNo: "P1", lotName: "Phần 1: Máy phát điện 100 kVA" }),
      L(2000000000, [B("Nhà thầu BỊA Ba", "9991000003", 1900000000, true), B("Nhà thầu BỊA Một", "9991000001", 1950000000)], { lotNo: "P2", lotName: "Phần 2: Máy phát điện 200 kVA" })] }),
  // Soát #1488 B1: phần xây lắp có chữ "máy phát điện" không vào thống kê giá, bảng ghi lý do.
  IB2597100005: H("IB2597100005", { investorName: "Ban xây lắp BỊA", investorCode: "", field: "XL", bidName: "Xây dựng nhà làm việc; Nhà để máy phát điện 75 kVA (gói BỊA)", estimatedPrice: 60000000000,
    lots: [L(60000000000, [B("Nhà thầu BỊA Bốn", "9991000004", 55000000000, true)])] }),
};
test.use({ patch: { colls: { bidhist: A } } });
const ALL_A = ["IB2597100002", "IB2597100001", "IB2597100003"]; // mới đăng trước
const histKeys = (page) => page.locator("#invHist [data-invtender]").evaluateAll((rs) => [...new Set(rs.map((r) => r.dataset.invtender))]);

for (const device of ["máy tính", "điện thoại"]) {
  test.describe(device, () => {
    if (device === "điện thoại") test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const tap = (loc) => (device === "điện thoại" ? loc.tap() : loc.click());

    test("nút Chủ đầu tư → danh sách: tìm không dấu, lọc tỉnh, sắp xếp; bấm → chi tiết; Back về danh sách, Back về trang chủ", async ({ page }) => {
      await openApp(page);
      await tap(page.locator("#invBtn"));
      await expect(page.locator("#invList tr[data-invgo]").first()).toBeVisible();
      expect(new URL(page.url()).hash).toBe("#chu-dau-tu");
      await page.locator("#invFiltTg").isVisible().then((v) => v && page.locator("#invFiltTg").getAttribute("aria-expanded").then((x) => x === "false" && tap(page.locator("#invFiltTg"))));
      await page.locator("#invQ").fill("benh vien da khoa bia");
      await expect(page.locator("#invList tr[data-invgo]")).toHaveCount(1);
      const row = page.locator(`#invList tr[data-invgo="${INV_A}"]`);
      await expect(row).toContainText("3"); // 3 gói máy phát (gộp theo MST)
      await expect(row).toContainText("2 cách viết tên");
      await page.locator("#invQ").fill("");
      await page.locator("#invProv").selectOption({ label: "Hà Nội" });
      await expect(page.locator("#invList tr[data-invgo]")).toHaveCount(1);
      await expect(page.locator("#invList tr[data-invgo]")).toHaveAttribute("data-invgo", "Cảng hàng không BỊA");
      await page.locator("#invProv").selectOption("");
      await page.locator("#invQ").fill("bia");
      await page.locator("#invSort").selectOption("sum");
      await expect(page.locator("#invList tr[data-invgo]")).toHaveCount(3);
      await expect(page.locator("#invList tr[data-invgo]").nth(0)).toHaveAttribute("data-invgo", "Ban xây lắp BỊA"); // 60 tỷ
      await expect(page.locator("#invList tr[data-invgo]").nth(1)).toHaveAttribute("data-invgo", "Cảng hàng không BỊA"); // 3,5 tỷ > 3 × 1 tỷ
      await page.locator("#invSort").selectOption("n");
      await expect(page.locator("#invList tr[data-invgo]").first()).toHaveAttribute("data-invgo", INV_A); // 3 gói > 1 gói
      await tap(page.locator(`#invList tr[data-invgo="${INV_A}"] .hlname`));
      await invAt(page, INV_A);
      expect(new URL(page.url()).hash).toBe("#cdt/" + encodeURIComponent(INV_A));
      await page.goBack();
      await expect(page.locator("#invList tr[data-invgo]").first()).toBeVisible();
      await page.goBack();
      await expect(page.locator("#ov")).toBeHidden();
      expect(page.url()).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/?$/);
      if (device === "điện thoại") { const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); expect(sw).toBeLessThanOrEqual(vw); }
    });

    test("chi tiết: số liệu đúng nguồn, mỗi số bấm được tới gói nguồn, dưới ngưỡng không có trung vị", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent(INV_A));
      await invAt(page, INV_A);
      const body = page.locator("#invBody");
      await expect(body.locator(".invfacts")).toContainText("9990001112");
      await expect(body.locator(".invfacts")).toContainText("Quảng Nam");
      // Chưa có investor/<mã> (bot chưa lấy): ghi rõ, không suy ra. Có doc: web/test/investor-info.spec.mjs.
      await expect(body.locator(".invfacts")).toContainText("Chưa lấy (bot lấy thông tin chủ đầu tư mới sau lượt Sync)");
      expect(await histKeys(page)).toEqual(ALL_A);
      // Giá trúng / giá gói: 3 phần, trung vị 90%, thấp nhất 80%, cao nhất 98%.
      const price = body.locator("section", { hasText: "Giá trúng so với giá gói" });
      await expect(price).toContainText("Trung vị 90%");
      await expect(price).toContainText("thấp nhất 80%");
      await expect(price).toContainText("cao nhất 98%");
      await tap(price.locator("a.invn").first());
      await expect(page.locator("#invHist h4")).toBeInViewport();
      await expect(page.locator("#invHist .invfocus")).toHaveCount(0); // số gồm mọi gói: không lọc gì nên không có "Xem hết"
      expect((await histKeys(page)).sort()).toEqual([...ALL_A].sort());
      // Lý do: một lượt "Không đạt kỹ thuật" → bảng chỉ còn gói đó.
      await tap(body.locator("section", { hasText: "Lý do nhà thầu" }).locator("li", { hasText: "Không đạt kỹ thuật" }).locator("a.invn").first());
      expect(await histKeys(page)).toEqual(["IB2597100001"]);
      await tap(page.locator("#invUnfocus"));
      expect(await histKeys(page)).toEqual(ALL_A);
      // Yêu cầu G7: 1 gói có chữ.
      await expect(body.locator("section", { hasText: "Yêu cầu kỹ thuật hay gặp" })).toContainText("Xuất xứ / thương hiệu G7: 1 gói");
      // Nhà thầu trúng nhiều nhất, có link sang màn Nhà thầu.
      await expect(body.locator("section", { hasText: "Nhà thầu đã dự" }).locator("tbody tr").first()).toContainText("Nhà thầu BỊA Một");
      // Chủ đầu tư hai phần: chỉ 2 phần có giá → không trung vị, ghi rõ số phần.
      await page.goto("/#cdt/" + encodeURIComponent("Cảng hàng không BỊA"));
      await invAt(page, "Cảng hàng không BỊA");
      const p2 = page.locator("#invBody section", { hasText: "Giá trúng so với giá gói" });
      await expect(p2).toContainText("Chỉ có 2 phần");
      await expect(p2).not.toContainText("Trung vị");
    });

    test("bấm gói ở lịch sử → mở gói; nút ← về lại đúng chủ đầu tư; Back cũng vậy", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent(INV_A));
      await invAt(page, INV_A);
      await tap(page.locator('#invHist [data-invtender="IB2597100001"]').first());
      await expect(page.locator("#ov")).toBeHidden();
      await expect(page.locator("#dtitle")).toHaveText(A.IB2597100001.bidName);
      await page.goBack();
      await invAt(page, INV_A);
      await tap(page.locator('#invHist [data-invtender="IB2597100001"]').first());
      await expect(page.locator("#dtitle")).toHaveText(A.IB2597100001.bidName);
      await tap(page.locator("#dback [data-navback]"));
      await invAt(page, INV_A);
    });

    test("tải lại trang ở /#cdt/<tên> và /#chu-dau-tu mở đúng màn; tên chủ đầu tư trong chi tiết gói dẫn sang màn này", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent(INV_A));
      await invAt(page, INV_A);
      await page.reload();
      await invAt(page, INV_A);
      await page.goto("/#chu-dau-tu");
      await page.reload();
      await expect(page.locator("#invList tr[data-invgo]").first()).toBeVisible();
      // Gói đang mở của danh sách (feed mẫu): chủ đầu tư có mục "Gói đang mở".
      const feed = SEED.colls.feed.current.tenders.find((t) => t.notifyNo === "IB2699000102");
      await page.goto("/#goi/" + feed.notifyNo);
      await page.reload(); // đổi hash không tải lại trang (web/CLAUDE.md)
      await expect(page.locator("#dtitle")).toHaveText(feed.bidName);
      await tap(page.locator("#dbody [data-invopen]"));
      await invAt(page, feed.investorName);
      await expect(page.locator("#invBody section", { hasText: "Gói đang mở" }).locator(`[data-invtender="${feed.notifyNo}"]`)).toBeVisible();
    });
  });
}

test("phần xây lắp không vào giá trúng / đ/kVA, bảng ghi lý do; #cdt/100% gõ tay không lỗi", async ({ page }) => {
  await openApp(page, "#cdt/" + encodeURIComponent("Ban xây lắp BỊA"));
  await invAt(page, "Ban xây lắp BỊA");
  await expect(page.locator("#invBody section", { hasText: "Giá trúng so với giá gói" })).toContainText("Chưa có phần mua sắm máy phát");
  await expect(page.locator("#invHist .invwhy")).toHaveText("Không tính vào thống kê giá: lĩnh vực Xây lắp, không phải hàng hoá.");
  await page.goto("/#cdt/100%");
  await page.reload();
  await expect(page.locator("#invBody")).toContainText('Không có gói máy phát nào của chủ đầu tư "100%"'); // lỗi console (URIError) thì fixtures báo đỏ
});

for (const theme of ["dark", "light"]) {
  test(`giao diện ${theme === "dark" ? "tối" : "sáng"}: chữ tên chủ đầu tư và số đọc được trên nền`, async ({ page }) => {
    await openApp(page, "#cdt/" + encodeURIComponent(INV_A));
    await page.evaluate((t) => document.documentElement.setAttribute("data-theme", t), theme);
    await invAt(page, INV_A);
    const [name, text, bg] = await page.evaluate(() => [getComputedStyle(document.querySelector("#invName")).color, getComputedStyle(document.querySelector("#invBody .invsec")).color, getComputedStyle(document.querySelector("#mdl")).backgroundColor]);
    const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).map(Number).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p); return (a + 0.05) / (b + 0.05); };
    expect(ratio(name, bg)).toBeGreaterThan(3); // tiêu đề chữ lớn đậm, cùng màu tên ở màn Nhà thầu
    expect(ratio(text, bg)).toBeGreaterThan(4.5);
  });
}

// Khoa 12/12/2026: màn không cuộn được vì #invBody thiếu trong luật khung cuộn (.modal.pane ẩn phần thừa): phải lăn chuột tới
// được dòng cuối của danh sách và của chi tiết, và tiêu đề Lịch sử gói không nằm khuất dưới phần tên dính trên đầu.
test.describe("cuộn", () => {
  const MANY = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`IB25972${String(i).padStart(5, "0")}`, H(`IB25972${String(i).padStart(5, "0")}`, { investorName: `Chủ đầu tư BỊA số ${i}`, investorCode: "",
    lots: [L(1000000000, [B("Nhà thầu BỊA Một", "9991000001", 900000000, true)])] })]));
  test.use({ patch: { colls: { bidhist: { ...A, ...MANY } } }, viewport: { width: 1272, height: 634 } });
  const wheelEnd = async (page) => { const box = await page.locator("#mdl").boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.7); for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 1500); await page.waitForTimeout(30); } };
  test("lăn chuột tới dòng cuối danh sách và cuối chi tiết; số bấm được đưa tới tiêu đề Lịch sử gói", async ({ page }) => {
    await openApp(page, "#chu-dau-tu");
    await expect(page.locator("#invList tr[data-invgo]").first()).toBeVisible();
    await wheelEnd(page);
    await expect(page.locator("#invList tr[data-invgo]").last()).toBeInViewport();
    await expect(page.locator("#invQ")).toBeInViewport(); // ô tìm đứng yên
    await openApp(page, "#cdt/" + encodeURIComponent(INV_A));
    await page.reload();
    await invAt(page, INV_A);
    await wheelEnd(page);
    await expect(page.locator("#invHist tbody tr").last()).toBeInViewport();
    await page.locator("#invBody .invfacts .invn").first().click();
    const [h4, head] = await page.evaluate(() => [document.querySelector("#invHist h4").getBoundingClientRect().top, document.querySelector("#invBody .dethead").getBoundingClientRect().bottom]);
    expect(h4).toBeGreaterThanOrEqual(head - 1);
  });

  // Kiểm trên máy thật 12/12/2026: "Xem thêm nhà thầu" rồi mở một gói, quay về thì phần mở rộng gập lại nên vị trí cuộn lệch.
  test.describe("quay về", () => {
    const LONG = { IB2597300001: H("IB2597300001", { investorName: "Chủ đầu tư nhiều nhà thầu BỊA", investorCode: "",
      lots: [L(1000000000, Array.from({ length: 40 }, (_, i) => B(`Nhà thầu BỊA số ${i}`, `99920000${String(i).padStart(2, "0")}`, 900000000 + i, i === 0)))] }) };
    for (let i = 2; i < 25; i++) LONG[`IB25973000${String(i).padStart(2, "0")}`] = H(`IB25973000${String(i).padStart(2, "0")}`, { investorName: "Chủ đầu tư nhiều nhà thầu BỊA", investorCode: "", lots: [L(1000000000, [B("Nhà thầu BỊA số 0", "9992000000", 900000000, true)])] });
    test.use({ patch: { colls: { bidhist: LONG } } });
    for (const how of ["Back", "nút ←"]) test(`${how}: về đúng vị trí, phần xem thêm còn mở`, async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent("Chủ đầu tư nhiều nhà thầu BỊA"));
      await page.locator("#invMoreBd").click();
      await expect(page.locator("#invMoreBd")).toHaveCount(0);
      const row = page.locator("#invHist [data-invtender]").nth(10);
      await row.evaluate((e) => e.scrollIntoView({ block: "center" }));
      const at = () => page.locator("#invBody .mscroll").evaluate((e) => e.scrollTop);
      const before = await at();
      await row.click();
      await expect(page.locator("#dtitle")).toBeVisible();
      if (how === "Back") await page.goBack(); else await page.locator("#dback [data-navback]").click();
      await expect(page.locator("#invName")).toBeVisible();
      await expect.poll(at).toBeGreaterThan(before - 5);
      expect(await at()).toBeLessThan(before + 5);
      await expect(page.locator("#invMoreBd")).toHaveCount(0);
    });
  });
});
