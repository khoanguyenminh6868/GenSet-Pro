// Bản phân tích agent ghi bọc theo dạng tài liệu web (IB2600601829, 30/11/2026): analysis.result = {status, result: <phân
// tích thật>, notes, analyzedAt, by, highlights, generatorSets}. Trang gỡ lớp bọc (analysisOf) nên cột Công Suất đọc được.
// Yêu cầu Phân tích trả lỗi mà không có bản phân tích: cột Công Suất hiện nhãn "Phân tích lỗi" thay cho "Chưa rõ".
import { test, expect, SEED, RICH, openApp } from "./fixtures.mjs";

const real = JSON.parse(JSON.stringify(SEED.colls.analysis[RICH]));
real.result.keyInfo.generatorCapacity = "80 kVA dự phòng";
real.result.generatorSets = [];
real.result.technicalSpecs = [];
const wrapped = { ...real, result: { status: "done", result: real.result, notes: [], analyzedAt: real.analyzedAt || "2026-11-30T20:54:09Z", by: "hsmt-worker", highlights: [], generatorSets: [] } };

test.describe("bản phân tích bọc lớp", () => {
  test.use({ patch: { colls: { analysis: { [RICH]: wrapped } } } });
  test("cột Công Suất đọc công suất ở lớp trong", async ({ page }) => {
    await openApp(page);
    const row = page.locator(`#grid tbody tr[data-key="${RICH}"]`);
    await expect(row).toContainText("80 kVA");
  });
});

test.describe("Phân tích lỗi", () => {
  const colls = { analysis: { [RICH]: null }, analysisreq: { [RICH]: { notifyNo: RICH, requestedAt: "2026-11-30T20:00:00.000Z", doneAt: "2026-11-30T20:10:00.000Z", error: "Agent tạm hết hạn mức sử dụng" } } };
  test.use({ patch: { colls } });
  test("cột Công Suất hiện nhãn Phân tích lỗi, kèm lý do ở title", async ({ page }) => {
    await openApp(page);
    const row = page.locator(`#grid tbody tr[data-key="${RICH}"]`);
    const chip = row.locator(".chip", { hasText: "Phân tích lỗi" });
    // Gói có công suất trong tên thì cột vẫn hiện công suất: chỉ kiểm khi tên gói không ghi công suất.
    const hasCapInName = await row.locator(".cap").count();
    test.skip(hasCapInName > 0, "gói mẫu ghi công suất trong tên hoặc HSMT");
    await expect(chip).toHaveAttribute("title", /hết hạn mức/);
  });
});
