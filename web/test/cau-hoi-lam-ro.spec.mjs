// Câu hỏi làm rõ HSMT (Khoa 13/12/2026): chỉ ở tab Phân tích, kèm nút chép văn bản gửi chủ đầu tư; tab Cấu hình gợi ý không còn mục này.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";

const an = SEED.colls.analysis[RICH], cm = SEED.colls.configmatch[RICH];
const ASKS = ["Tỷ số nén \"≥ 19:1\" có chấp nhận giá trị khác không? (BỊA)", "Điều tốc \"Cơ khí\" có chấp nhận\n điều tốc điện tử không? (BỊA)"];
const withAsks = (asks) => ({ ...an, result: { ...an.result, questionsForClarification: asks } });
const clarify = [{ item: "Mục riêng của cấu hình (BỊA)", quoteA: "a", why: "Lý do (BỊA).", by: "agent" }];

test.describe("có câu hỏi", () => {
  test.use({ patch: { colls: { analysis: { [RICH]: withAsks(ASKS) }, configmatch: { [RICH]: { ...cm, result: { ...cm.result, clarify } } } } } });

  for (const width of [1280, 360]) test(`tab Phân tích: nút chép đủ câu hỏi, không gập / mở mục (${width}px)`, async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async (t) => { window.__copied = t; } } }); });
    await page.setViewportSize({ width, height: 800 });
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "analysis");
    const sec = page.locator("#dbody details.sec", { hasText: "Câu hỏi nên gửi làm rõ (2)" }), btn = sec.locator("[data-anaask]");
    await btn.scrollIntoViewIfNeeded();
    await expect(sec).not.toHaveAttribute("open", /.*/);
    await btn.click();
    await expect(sec).not.toHaveAttribute("open", /.*/);
    const text = await page.evaluate(() => window.__copied);
    expect(text).toContain(`(số TBMT ${RICH})`);
    expect(text).toContain("1. " + ASKS[0]);
    expect(text).toContain("2. Điều tốc \"Cơ khí\" có chấp nhận điều tốc điện tử không? (BỊA)");
    expect(text).not.toContain("Mục riêng của cấu hình");
    const box = await btn.boundingBox();
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    await sec.locator("summary > span").click();
    await expect(sec.locator("li")).toHaveCount(2);
    await sec.screenshot({ path: test.info().outputPath("cau-hoi.png") });
  });

  test("tab Cấu hình gợi ý: không còn mục câu hỏi làm rõ", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "config");
    await expect(page.locator("#dbody .cfgcard").first()).toBeVisible();
    await expect(page.locator("#dbody")).not.toContainText("Câu hỏi làm rõ HSMT");
    await expect(page.locator("#dbody")).not.toContainText("Mục riêng của cấu hình");
  });
});

test.describe("không có câu hỏi", () => {
  test.use({ patch: { colls: { analysis: { [RICH]: withAsks([]) } } } });
  test("không vẽ nút chép", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "analysis");
    await expect(page.locator("#dbody")).toContainText("Câu hỏi nên gửi làm rõ (0)");
    await expect(page.locator("#dbody [data-anaask]")).toHaveCount(0);
  });
});
