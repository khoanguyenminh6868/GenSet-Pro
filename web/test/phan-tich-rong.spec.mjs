// Bản phân tích RỖNG (Khoa 01/12/2026: "Đã phân tích" mà 0 mục, 0 thông số thì là lỗi): analysis/<TBMT> status "done"
// nhưng không có giá trị nào (bản bot đăng trước 01/12/2026). Trang coi là lỗi: không hiện "Đã phân tích", hiện lý do +
// nút Phân tích lại; danh sách có nhãn "Lỗi phân tích". Dữ liệu giả.
import { test, expect, SEED, RICH, openApp, openTab, reqsOf } from "./fixtures.mjs";

const EMPTY = {
  summary: "", keyInfo: { bidName: null, generatorCapacity: null, budget: "" }, generatorSets: [], technicalSpecs: [],
  contractTerms: [], qualificationRequirements: [], highlights: [], requiredDocuments: [], restrictiveClauses: [], questionsForClarification: [],
};
const base = JSON.parse(JSON.stringify(SEED.colls.analysis[RICH]));
const HSMT = { [RICH]: { files: [{ name: "E-HSMT (BỊA).pdf", size: 120000 }], updatedAt: "2026-11-02T00:00:00.000Z" } };

for (const [name, result] of [
  ["đúng dạng", EMPTY],
  ["bọc lớp", { status: "done", result: EMPTY, notes: [], analyzedAt: "2026-11-30T20:54:09Z", by: "hsmt-worker", highlights: [], generatorSets: [] }],
]) {
  test.describe(`bản phân tích rỗng (${name})`, () => {
    test.use({ patch: { colls: { hsmt: HSMT, analysis: { [RICH]: { ...base, status: "done", result, analyzedAt: "2026-11-30T20:54:09.000Z" } } } } });

    test("tab Phân tích: báo rỗng + Phân tích lại, không 'Đã phân tích'; danh sách có nhãn lỗi", async ({ page }) => {
      await openApp(page);
      const row = page.locator(`#grid tbody tr[data-key="${RICH}"]`);
      await expect(row.locator(".chip", { hasText: "Lỗi phân tích" })).toBeVisible();
      await openApp(page, "#goi/" + RICH);
      await openTab(page, "analysis");
      const body = page.locator("#dbody");
      await expect(body).toContainText("Bản phân tích rỗng");
      await expect(body.locator(".chip.ok", { hasText: "Đã phân tích" })).toHaveCount(0);
      await expect(body).not.toContainText("Thông số kỹ thuật (0)");
      await body.locator('[data-act="reanalyze"]').click();
      await expect.poll(async () => (await reqsOf(page, "analysisreq")).length).toBe(1);
    });
  });
}

test.describe("bản phân tích có một giá trị: vẫn là Đã phân tích", () => {
  test.use({ patch: { colls: { analysis: { [RICH]: { ...base, status: "done", result: { ...EMPTY, keyInfo: { budget: "1.000.000.000 đ" } } } } } } });
  test("tab Phân tích không báo rỗng", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "analysis");
    await expect(page.locator("#dbody .chip.ok", { hasText: "Đã phân tích" })).toBeVisible();
    await expect(page.locator("#dbody")).not.toContainText("Bản phân tích rỗng");
  });
});
