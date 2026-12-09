// Cấu hình gợi ý và báo giá (sửa theo rà soát nội bộ R331, R334, R337).
import { test, expect, SEED, RICH, openApp, openTab, writesOf } from "./fixtures.mjs";

const CM = SEED.colls.configmatch[RICH], BPAT = SEED.colls.bidprice[RICH].at;

// R331: danh sách cấu hình đổi trong lúc hộp xác nhận xoá đang mở thì không ghi đè bằng bản đã chụp.
test("xoá cấu hình: danh sách vừa đổi lúc hộp xác nhận mở thì không ghi, có báo", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "config");
  await page.locator("#dbody .cfgdelbtn").first().click();
  await expect(page.locator("#cfgDelOk")).toBeVisible();
  // Bản mới về (Gợi ý lại) trong lúc hộp đang mở.
  await page.evaluate(([k, d]) => window.__gb.push("configmatch", k, d), [RICH, { ...CM, at: "2099-01-01T00:00:00.000Z" }]);
  await page.waitForTimeout(300);
  await page.locator("#cfgDelOk").click();
  await expect(page.locator(".toast", { hasText: "Danh sách cấu hình vừa thay đổi" })).toBeVisible();
  await expect(page.locator(".toast", { hasText: "Đã xoá cấu hình" })).toHaveCount(0);
  expect(await writesOf(page, "configmatch/")).toHaveLength(0);
});

test("xoá cấu hình: danh sách không đổi thì vẫn xoá được", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "config");
  await page.locator("#dbody .cfgdelbtn").first().click();
  await page.locator("#cfgDelOk").click();
  await expect(page.locator(".toast", { hasText: "Đã xoá cấu hình #1" })).toBeVisible();
  const w = (await writesOf(page, "configmatch/" + RICH)).at(-1).data;
  expect(w.result.configs).toHaveLength(CM.result.configs.length - 1);
});

// R334: dòng báo giá đã có tệp hoặc dòng giá thì không đổi nhà cung cấp.
test.describe("đổi nhà cung cấp của dòng báo giá", () => {
  const item = { id: "i1", desc: "Tổ máy 100 kVA (BỊA)", qty: 1, unitPrice: 1000, currency: "VND", date: "2026-12-01" };
  test.use({ patch: { colls: { quote: { [RICH]: { rows: [
    { id: "r1", supplierId: "tecgen-fujian", files: [{ name: "BG (BỊA).pdf", size: 10, url: "/_gh/bg" }], items: [] },
    { id: "r2", supplierId: "hosem-power", files: [], items: [item] },
    { id: "r3", supplierId: "", files: [], items: [] },
  ] } } } } });
  test("dòng có tệp / có giá bị khoá, dòng trống vẫn chọn được", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "price");
    await expect(page.locator('select[data-qsup="r1"]')).toBeDisabled();
    await expect(page.locator('select[data-qsup="r2"]')).toBeDisabled();
    await expect(page.locator('select[data-qsup="r3"]')).toBeEnabled();
  });
});

// R337: sửa / xoá cấu hình sau lần tính giá thì giá đang hiện là theo cấu hình cũ.
test.describe("giá theo cấu hình cũ", () => {
  const later = new Date(Date.parse(BPAT) + 3600e3).toISOString();
  test.use({ patch: { colls: { configmatch: { [RICH]: { ...CM, editedAt: later } } } } });
  test("cấu hình sửa sau lần tính giá thì có dòng báo giá cũ", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "price");
    await expect(page.locator("#dbody .note.warn", { hasText: "Giá tính theo cấu hình gợi ý cũ" })).toBeVisible();
  });
});

test("cấu hình chưa sửa sau lần tính giá thì không có dòng báo giá cũ", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "price");
  await expect(page.locator("#dbody .qrow").first()).toBeVisible();
  await expect(page.locator("#dbody .note.warn", { hasText: "Giá tính theo cấu hình gợi ý cũ" })).toHaveCount(0);
});
