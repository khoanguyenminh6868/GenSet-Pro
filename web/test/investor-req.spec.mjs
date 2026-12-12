// Màn Chủ đầu tư, mục "Yêu cầu kỹ thuật hay gặp" (Khoa duyệt 12/12/2026): thêm chữ từ Phân tích (bản lite trang đã tải) của gói
// ĐANG MỞ; mỗi gói tính một lần; ghi rõ bao nhiêu gói đang mở / đã đóng có chữ; gói đang mở chưa có Phân tích ghi "chưa có
// Phân tích". Dữ liệu BỊA: Phân tích cho hai gói đang mở của "Bệnh viện Thử Nghiệm" (feed mẫu), lịch sử thầu cho gói đã đóng.
import { test, expect, SEED, openApp, invAt } from "./fixtures.mjs";

const INV = "Bệnh viện Thử Nghiệm";
const feed = Object.fromEntries(SEED.colls.feed.current.tenders.map((t) => [t.notifyNo, t]));
const done = (result) => ({ status: "done", by: "hsmt-worker", analyzedAt: "2026-12-01T02:00:00.000Z", notes: [], result, _lite: true });
const ANALYSIS = {
  IB2699000102: done({ summary: "Mua 01 máy phát điện (gói BỊA)", keyInfo: { generatorCapacity: "200 kVA dự phòng" },
    highlights: [{ severity: "critical", category: "technical", title: "Động cơ phải xuất xứ G7", detail: "Động cơ thuộc nhóm nước G7", quote: "Xuất xứ động cơ: G7 (BỊA)", reference: null, recommendation: "Chào hàng Trung Quốc sẽ bị loại" }],
    restrictiveClauses: ["Đầu phát sản xuất tại Châu Âu (BỊA)"], technicalSpecs: [{ item: "Công suất", requirement: "200 kVA", quote: null, reference: null }] }),
  IB2699000103: { status: "running" },
};
// Gói đã đóng (đóng 30/10/2026) có Chương V trong lịch sử thầu.
const closed = feed.IB2699000104;
const BIDHIST = { [closed.notifyNo]: { ...closed, final: false, status: "CNTTT", lots: [], config: { text: "Động cơ: thương hiệu thuộc nhóm nước G7 (BỊA)", src: "Chương V" } } };
test.use({ patch: { colls: { analysis: ANALYSIS, bidhist: BIDHIST } } });

const reqSec = (page) => page.locator("#invBody section", { hasText: "Yêu cầu kỹ thuật hay gặp" });
const histKeys = (page) => page.locator("#invHist [data-invtender]").evaluateAll((rs) => [...new Set(rs.map((r) => r.dataset.invtender))].sort());

for (const device of ["máy tính", "điện thoại"]) {
  test.describe(device, () => {
    if (device === "điện thoại") test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const tap = (loc) => (device === "điện thoại" ? loc.tap() : loc.click());

    test("Phân tích của gói đang mở vào mục yêu cầu; đếm đang mở / đã đóng; gói chưa có Phân tích ghi rõ, bấm ra đúng gói", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent(INV));
      await invAt(page, INV);
      const sec = reqSec(page);
      // 2 gói có chữ: IB2699000102 (Phân tích, đang mở) + IB2699000104 (Chương V, đã đóng).
      await expect(sec).toContainText("Trên 2 gói có chữ yêu cầu");
      await expect(sec).toContainText("1 gói đang mở (1 từ Phân tích)");
      await expect(sec).toContainText("1 gói đã đóng");
      // G7: có ở cả hai nguồn của hai gói khác nhau → 2 gói (1 đang mở, 1 đã đóng). Châu Âu chỉ ở Phân tích.
      await expect(sec.locator("li", { hasText: "G7" })).toContainText("2 gói");
      await expect(sec.locator("li", { hasText: "G7" })).toContainText("1 đang mở, 1 đã đóng");
      await expect(sec.locator("li", { hasText: "Châu Âu" })).toContainText("1 gói");
      // "Trung Quốc" chỉ có trong lời khuyên của Agent (recommendation): không tính.
      await expect(sec.locator("li", { hasText: "Trung Quốc" })).toContainText("0 gói");
      // Gói đang mở chưa có Phân tích: 103 (đang chạy), 106, 107 (105 đã huỷ TBMT: không phải đang mở).
      const noAna = sec.locator(".invnoana");
      await expect(noAna).toContainText("3 gói đang mở chưa có Phân tích");
      // Ngày dữ liệu mới nhất (giờ Phân tích của IB2699000102) và số gói còn thiếu chữ: 3 đang mở + 1 đã huỷ (IB2699000105).
      await expect(sec.locator(".invfresh")).toContainText("Dữ liệu mới nhất của mục này: 01/12/2026");
      await expect(sec.locator(".invfresh")).toContainText("còn 4 gói chưa có chữ yêu cầu (1 đã đóng)");
      await tap(noAna.locator("a.invn"));
      await expect(page.locator("#invHist .invfocus")).toBeVisible();
      expect(await histKeys(page)).toEqual(["IB2699000103", "IB2699000106", "IB2699000107"]);
      await tap(page.locator("#invUnfocus"));
      await tap(sec.locator("li", { hasText: "G7" }).locator("a.invn"));
      expect(await histKeys(page)).toEqual(["IB2699000102", "IB2699000104"]);
      if (device === "điện thoại") { const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); expect(sw).toBeLessThanOrEqual(vw); }
    });

    test("tự cập nhật: Phân tích mới về khi màn đang mở thì mục yêu cầu tính lại, không cần tải lại trang", async ({ page }) => {
      await openApp(page, "#cdt/" + encodeURIComponent(INV));
      await invAt(page, INV);
      await expect(reqSec(page).locator(".invnoana")).toContainText("3 gói đang mở");
      // Bot ghi Phân tích cho IB2699000106 (DB giả đẩy snapshot như Supabase realtime).
      // Phân tích rỗng (chỉ có tóm tắt, không thông tin / yêu cầu nào: analysisEmptyWhy của trang) vẫn là "chưa có Phân tích".
      await page.evaluate(() => window.__gb.push("analysis", "IB2699000106", { status: "done", result: { summary: "Xuất xứ: Việt Nam (BỊA)" } }));
      await page.waitForTimeout(300);
      await expect(reqSec(page).locator(".invnoana")).toContainText("3 gói đang mở");
      await page.evaluate(() => window.__gb.push("analysis", "IB2699000106", { status: "done", result: { summary: "Mua máy phát (BỊA)",
        highlights: [{ severity: "warning", category: "technical", title: "Xuất xứ", detail: "", quote: "Xuất xứ: Việt Nam (BỊA)", reference: null, recommendation: "" }] } }));
      await expect(reqSec(page).locator(".invnoana")).toContainText("2 gói đang mở");
      await expect(reqSec(page).locator("li", { hasText: "Việt Nam" })).toContainText("1 gói");
    });

    // Soát #1497 B1: Phân tích tải LỖI không được hiện như "N gói đang mở chưa có Phân tích".
    test.describe("Phân tích tải lỗi", () => {
      test.use({ patch: { colls: { analysis: ANALYSIS, bidhist: BIDHIST }, failColls: ["analysis"] } });
      test("ghi riêng \"Không tải được Phân tích\", không ghi chưa có; tải lại được thì màn tự đổi", async ({ page }) => {
        await openApp(page, "#cdt/" + encodeURIComponent(INV));
        await invAt(page, INV);
        const sec = reqSec(page);
        await expect(sec.locator(".invanaerr")).toContainText("Không tải được Phân tích của 4 gói đang mở");
        await expect(sec.locator(".invnoana")).toHaveCount(0);
        await expect(sec).not.toContainText("chưa có Phân tích");
        await expect(sec).not.toContainText("Đang tải Phân tích");
        // Chữ từ Chương V của gói đã đóng vẫn hiện.
        await expect(sec).toContainText("1 gói đã đóng");
        // Tải lại được: màn tự đổi, không cần tải lại trang.
        await page.evaluate(() => window.__gb.recover("analysis"));
        await expect(sec.locator(".invanaerr")).toHaveCount(0);
        await expect(sec.locator(".invnoana")).toContainText("3 gói đang mở chưa có Phân tích");
        await expect(sec).toContainText("1 gói đang mở (1 từ Phân tích)");
      });
    });

    // Điều phối 12/12/2026: Chương V mà Sync đã đọc cho gói MỚI (reqtext/<TBMT>) là nguồn chữ của gói đang mở, không AI, không tải thêm trang.
    test.describe("reqtext của gói mới", () => {
      test.use({ patch: { colls: { analysis: ANALYSIS, bidhist: BIDHIST, reqtext: { IB2699000103: { notifyNo: "IB2699000103", text: "Động cơ: xuất xứ G7 (BỊA)", src: "Chương V trong thông báo mời thầu", at: "2026-12-10T01:00:00.000Z" } } } } });
      test("gói đang mở chưa có Phân tích nhưng có reqtext: tính vào chữ yêu cầu, không còn ghi chưa có Phân tích; reqtext về sau cũng tự cập nhật", async ({ page }) => {
        await openApp(page, "#cdt/" + encodeURIComponent(INV));
        await invAt(page, INV);
        const sec = reqSec(page);
        await expect(sec).toContainText("Trên 3 gói có chữ yêu cầu"); // 102 (Phân tích), 103 (reqtext), 104 (Chương V đã đóng)
        await expect(sec.locator("li", { hasText: "G7" })).toContainText("3 gói");
        await expect(sec.locator(".invnoana")).toContainText("2 gói đang mở chưa có Phân tích"); // 106, 107
        await expect(sec.locator(".invfresh")).toContainText("Dữ liệu mới nhất của mục này: 10/12/2026");
        await page.evaluate(() => window.__gb.push("reqtext", "IB2699000106", { notifyNo: "IB2699000106", text: "Đầu phát: Châu Âu (BỊA)", src: "Chương V trong thông báo mời thầu", at: "2026-12-11T01:00:00.000Z" }));
        await expect(sec.locator(".invnoana")).toContainText("1 gói đang mở chưa có Phân tích");
        await expect(sec.locator("li", { hasText: "Châu Âu" })).toContainText("2 gói");
      });
    });

    // Soát #1497 N4: reqtext tải lỗi thì màn nói không tải được, không hiện như thiếu chữ / chưa có Phân tích.
    test.describe("reqtext tải lỗi", () => {
      test.use({ patch: { colls: { analysis: ANALYSIS, bidhist: BIDHIST }, failColls: ["reqtext"] } });
      test("ghi riêng 'Không tải được chữ yêu cầu của gói mới'; tải lại được thì màn tự đổi", async ({ page }) => {
        await openApp(page, "#cdt/" + encodeURIComponent(INV));
        await invAt(page, INV);
        const sec = reqSec(page);
        await expect(sec.locator(".invreqerr")).toContainText("Không tải được chữ yêu cầu của gói mới (3 gói đang mở)"); // 103, 106, 107
        await expect(sec.locator(".invnoana")).toHaveCount(0);
        await page.evaluate(() => window.__gb.recover("reqtext"));
        await expect(sec.locator(".invreqerr")).toHaveCount(0);
        await expect(sec.locator(".invnoana")).toContainText("3 gói đang mở chưa có Phân tích");
      });
    });
  });
}
