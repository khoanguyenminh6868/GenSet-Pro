// Màn Chủ đầu tư: thông tin đơn vị từ trang công khai muasamcong (investor/<mã>, bot lấy một lần, sau đó chỉ chủ đầu tư mới; Khoa duyệt 12/12/2026).
// Hiện địa chỉ, ngày lấy, link nguồn; mỗi mã (MST / mã z…) một mục, không gộp; mã trang không có / chưa lấy ghi rõ; không có
// thông tin cá nhân. Dữ liệu BỊA (cả tên, địa chỉ, số máy bàn); cấu trúc doc như genbid-sync.js investors ghi.
import { test, expect, openApp, invAt } from "./fixtures.mjs";

const B = (name, tax, price, won = false) => ({ name, taxCode: tax, bidPrice: price, finalPrice: price, winPrice: won ? price : null, won, reason: "", discount: "" });
const H = (key, o) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA (gói BỊA)", investorName: "Bệnh viện Đa khoa BỊA", investorCode: "9990001112", location: "Tỉnh Quảng Nam",
  bidForm: "CHCT", field: "HH", publicDate: "2025-03-01T02:00:00.000Z", bidCloseDate: "2025-03-11T02:00:00.000Z", estimatedPrice: 1000000000, final: true, status: "CNTTT",
  lots: [{ lotNo: "", lotName: "", price: 1000000000, goods: [], bidders: [B("Nhà thầu BỊA", "9991000001", 900000000, true)] }], ...o });
const BIDHIST = {
  IB2597200001: H("IB2597200001"),
  // Hai chi nhánh dùng mã z… khác nhau dưới cùng tên? Không: mỗi tên một nhóm; nhóm này có hai mã (MST + z…) nhờ cùng tên.
  IB2597200002: H("IB2597200002", { investorName: "Ngân hàng BỊA - Chi nhánh 1", investorCode: "z999000001" }),
  IB2597200003: H("IB2597200003", { investorName: "Ngân hàng BỊA - Chi nhánh 1", investorCode: "z999000002" }),
  IB2597200004: H("IB2597200004", { investorName: "Đơn vị BỊA không mã", investorCode: "" }),
};
const SRC = "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list?_render=detail-cdt&tendererCode=vn9990001112";
const INVESTOR = {
  "9990001112": { code: "9990001112", orgCode: "vn9990001112", fullName: "BỆNH VIỆN ĐA KHOA BỊA", enName: "FAKE GENERAL HOSPITAL", taxCode: "9990001112",
    businessType: "Đơn vị hành chính, đơn vị sự nghiệp", businessTypeCode: "NON_BUSINESS_UNIT", agency: "UBND tỉnh BỊA", agencyCode: "99", budgetCode: "",
    province: "Tỉnh Quảng Nam", provinceCode: "49", ward: "Phường BỊA", wardCode: "99999", street: "Số 1 đường BỊA", phone: "02350000000", web: "",
    fetchedAt: "2026-12-01T04:00:00.000Z", src: SRC },
  z999000001: { code: "z999000001", notFound: true, fetchedAt: "2026-12-01T04:05:00.000Z", src: "https://muasamcong.mof.gov.vn/web/guest/approved-contractors-list" },
  // z999000002 chưa lấy (không có doc).
};
test.use({ patch: { colls: { bidhist: BIDHIST, investor: INVESTOR } } });

for (const device of ["máy tính", "điện thoại"]) {
  test.describe(device, () => {
    if (device === "điện thoại") test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test("có doc: địa chỉ + ngày lấy + link nguồn; mục Thông tin đơn vị chỉ trường đơn vị", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent("Bệnh viện Đa khoa BỊA"));
      await invAt(page, "Bệnh viện Đa khoa BỊA");
      const facts = page.locator("#invBody .invfacts");
      await expect(facts).toContainText("Số 1 đường BỊA, Phường BỊA, Tỉnh Quảng Nam");
      await expect(facts).toContainText("lấy 01/12/2026");
      await expect(facts.locator("a", { hasText: "nguồn" })).toHaveAttribute("href", SRC);
      const unit = page.locator("#invBody section", { hasText: "Thông tin đơn vị (muasamcong)" });
      for (const t of ["BỆNH VIỆN ĐA KHOA BỊA", "vn9990001112", "UBND tỉnh BỊA", "Đơn vị hành chính, đơn vị sự nghiệp", "02350000000", "không lưu thông tin cá nhân"]) await expect(unit).toContainText(t);
      // Trường trang không ghi (website, mã quan hệ ngân sách) không có dòng.
      await expect(unit).not.toContainText("Website");
      await expect(unit).not.toContainText("Mã quan hệ ngân sách");
      if (device === "điện thoại") { const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); expect(sw).toBeLessThanOrEqual(vw); }
    });

    test("hai mã z… của một nhóm: mỗi mã một dòng (không gộp); trang không có mã / chưa lấy ghi rõ; nhóm không mã ghi lý do", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent("Ngân hàng BỊA - Chi nhánh 1"));
      await invAt(page, "Ngân hàng BỊA - Chi nhánh 1");
      const rows = page.locator("#invBody .invfacts .invaddr");
      await expect(rows).toHaveCount(2);
      await expect(rows.filter({ hasText: "z999000001" })).toContainText("Trang công khai muasamcong không có mã này");
      await expect(rows.filter({ hasText: "z999000002" })).toContainText("Chưa lấy");
      await expect(page.locator("#invBody section", { hasText: "Thông tin đơn vị (muasamcong)" })).toHaveCount(0);
      await page.goto("/#cdt/" + encodeURIComponent("Đơn vị BỊA không mã"));
      await page.reload();
      await invAt(page, "Đơn vị BỊA không mã");
      await expect(page.locator("#invBody .invfacts")).toContainText("Nguồn không ghi mã đơn vị");
    });
  });
}

test("link nguồn chỉ khi là trang muasamcong (doc hỏng / lạ thì không vẽ link)", async ({ page }) => {
  await page.addInitScript(() => { window.__gbPatch.colls.investor["9990001112"].src = "javascript:alert(1)"; });
  await openApp(page, "#cdt/" + encodeURIComponent("Bệnh viện Đa khoa BỊA"));
  await invAt(page, "Bệnh viện Đa khoa BỊA");
  await expect(page.locator("#invBody .invfacts")).toContainText("Số 1 đường BỊA");
  await expect(page.locator("#invBody .invfacts a", { hasText: "nguồn" })).toHaveCount(0);
});
