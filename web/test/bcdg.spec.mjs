// Tab Tổng quan, dưới bảng nhà thầu: báo cáo đánh giá E-HSDT và quyết định phê duyệt KQLCNT (Khoa 12/12/2026). Dữ liệu bịa.
import { test, expect, RICH, openApp } from "./fixtures.mjs";

const BID = { [RICH]: { final: true, at: "2026-12-06T09:09:00.000Z", source: "muasamcong (kết quả lựa chọn nhà thầu)", list: [{ rank: 1, name: "Nhà thầu A (BỊA)", taxCode: "0100000001", bidPrice: 1000, won: true }, { rank: 2, name: "Nhà thầu B (BỊA)", taxCode: "0100000002", bidPrice: 2000 }] } };
const REP = { id: "r", name: "bao cao (BỊA).pdf", size: 2097152, path: RICH + "/r.pdf" }, DEC = { id: "d", kind: "decision", name: "quyet dinh (BỊA).pdf", size: 524288, path: RICH + "/d.pdf" };
const patch = (d) => ({ patch: { colls: { bidders: BID, bcdg: { [RICH]: { notifyNo: RICH, reason: "", verdict: "", scan: true, at: "2026-12-12T04:00:00.000Z", ...d } } } } });

test.describe("có cả hai tệp, báo cáo scan không trích được lý do", () => {
  test.use(patch({ files: [REP, DEC], decisionDone: true }));
  for (const width of [1280, 375]) test(`hai nút tải đúng tệp, không còn hai dòng chú thích (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openApp(page, "#goi/" + RICH);
    const body = page.locator("#dbody"), box = body.locator(".bcdg");
    await expect(box.locator("button")).toHaveText([/Tải báo cáo đánh giá · 2\.0 MB$/, /Tải quyết định phê duyệt · 512 KB$/]);
    await expect(box.locator("[data-bcdg]").nth(1)).toHaveAttribute("data-bcdg", DEC.path);
    await expect(box).toContainText("Quyết định phê duyệt KQLCNT");
    for (const s of ["đọc từ muasamcong", "Chưa trích được lý do"]) await expect(body).not.toContainText(s);
    expect(await box.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    if (process.env.BCDG_SHOT) { await box.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.BCDG_SHOT}/bcdg-${width}.png` }); }
  });
});

test.describe("trang không có báo cáo, chỉ có quyết định", () => {
  test.use(patch({ files: [DEC], decisionDone: true, error: "không thấy tệp báo cáo trên trang", tries: 3, giveUp: true }));
  test("vẫn có nút tải quyết định", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await expect(page.locator("#dbody")).toContainText("Chưa lấy được báo cáo đánh giá E-HSDT");
    await expect(page.locator("#dbody [data-bcdg]")).toHaveText([/Tải quyết định phê duyệt · 512 KB$/]);
  });
});
