// Nút "Ẩn" của kết quả Tìm Thông Số (màn Nhà cung cấp, chỉ Superadmin). Lượt không tìm được gì ghi CÙNG một lỗi vào
// specreq và specmatch (config-bot.mjs specJob): trước 12/12/2026 lỗi ở specreq chặn luôn nút Ẩn.
import { test, expect, openApp } from "./fixtures.mjs";

const SID = "hosem-power", REQ = "2026-11-14T07:00:00.000Z", AT = "2026-11-14T07:06:00.000Z", NONE = "không bổ sung được gì mới";
const colls = (reqError, result, doneAt = AT) => ({
  specreq: { [SID]: { spec: true, requestedAt: REQ, doneAt, error: reqError } },
  specmatch: { [SID]: { at: AT, result: { summary: "Tóm tắt lượt tìm", added: [], skipped: [], notes: ["ghi chú"], ...result } } },
});
async function openSup(page) {
  await openApp(page);
  await page.locator("#supBtn").click();
  await page.locator(`#supBody tr[data-supopen="${SID}"] .hlname`).click();
}

test.describe("lượt không tìm được gì", () => {
  test.use({ patch: { colls: colls(NONE, { error: NONE }) } });
  test("bấm Ẩn thì ẩn, tải lại trang vẫn ẩn", async ({ page }) => {
    await openSup(page);
    const box = page.locator("#supSpecReq");
    await expect(box).toContainText(`Chưa bổ sung được: ${NONE}`);
    await expect(box.locator(".note")).toHaveCount(1);
    await page.locator("#supSpecHide").click();
    await expect(box).toBeHidden();
    await page.reload();
    await openSup(page);
    await expect(page.locator("#supSpecRun")).toBeVisible();
    await expect(box).toBeHidden();
  });
});

test.describe("lượt sau hỏng, không có kết quả mới", () => {
  test.use({ patch: { colls: colls("bot lỗi mạng", { error: NONE }, "2026-11-15T07:00:00.000Z") } });
  test("ẩn kết quả cũ, lỗi mới vẫn hiện", async ({ page }) => {
    await openSup(page);
    const box = page.locator("#supSpecReq");
    await expect(box).toContainText("bot lỗi mạng");
    await page.locator("#supSpecHide").click();
    await expect(page.locator("#supSpecHide")).toHaveCount(0);
    await expect(box).toContainText("bot lỗi mạng");
    await expect(box).not.toContainText("Tóm tắt lượt tìm");
  });
});
