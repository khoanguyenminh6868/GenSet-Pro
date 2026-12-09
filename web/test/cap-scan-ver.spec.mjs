// Cột Công Suất trang tự đọc từ tệp HSMT (sửa theo rà soát nội bộ R316, R317):
// - thiếu một đoạn chữ của hồ sơ thì không đọc phần còn lại như bản đủ;
// - kết quả đọc đã lưu chỉ dùng khi còn đúng bản HSMT đã đọc, tệp đổi thì đọc lại.
import { test, expect, SEED, openApp } from "./fixtures.mjs";

const PART = "IB2699000102"; // hồ sơ 2 đoạn, máy chủ chỉ còn đoạn đầu
const NEWV = "IB2699000107"; // hồ sơ đã đổi bản sau lần đọc trước
// Tên gói không ghi công suất (không thì trang lấy số từ tên, không đọc tệp).
const feed = JSON.parse(JSON.stringify(SEED.colls.feed.current));
for (const t of feed.tenders) if (t.notifyNo === PART || t.notifyNo === NEWV) t.bidName = "Mua sắm máy phát điện (BỊA)";
test.use({ patch: { colls: {
  feed: { current: feed },
  hsmt: {
    [PART]: { notifyNo: PART, files: [{ name: "A (BỊA).pdf", size: 1, hasText: true }], textChunks: 2, updatedAt: "p1" },
    [NEWV]: { notifyNo: NEWV, files: [{ name: "B (BỊA).pdf", size: 1, hasText: true }], textChunks: 1, updatedAt: "v2" },
  },
  hsmttext: {
    [PART + "_0"]: { text: "Máy phát điện công suất 777 kVA" },
    [NEWV + "_0"]: { text: "Máy phát điện công suất 50 kVA" },
  },
} } });

test("bản HSMT mới thì đọc lại, không giữ số của bản cũ (R317)", async ({ page }) => {
  await page.addInitScript((k) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.setItem("genbid:capScan2", JSON.stringify({ [k]: ["v1", { text: "99 kVA", n: 99 }] }));
  }, NEWV);
  await openApp(page);
  const rowNew = page.locator(`#grid tbody tr[data-key="${NEWV}"]`);
  await expect(rowNew).toContainText("50 kVA");
  await expect(rowNew).not.toContainText("99 kVA");
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem("genbid:capScan2")));
  expect(seen[NEWV][0]).toBe("v2");
});

test("thiếu đoạn chữ thì không hiện công suất đọc dở (R316)", async ({ page }) => {
  await openApp(page);
  const rowPart = page.locator(`#grid tbody tr[data-key="${PART}"]`);
  await expect(rowPart).toBeVisible();
  // Gói kia đọc xong (vòng quét đi qua cả hai gói) rồi mới xét gói thiếu đoạn.
  await expect(page.locator(`#grid tbody tr[data-key="${NEWV}"]`)).toContainText("50 kVA");
  await page.waitForTimeout(500);
  await expect(rowPart).not.toContainText("777");
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem("genbid:capScan2") || "{}"));
  expect(seen[PART]).toBeUndefined();
});
