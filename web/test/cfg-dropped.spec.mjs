// Màn Gợi ý khi bot đã bỏ cấu hình không đạt (bo-khong-dat, Khoa 13/12/2026; `dropNotMet` của suppliers/config-bot.mjs ghi
// `result.dropped` + ghi chú "Đã bỏ N cấu hình không đạt …" + `message` khi về 0): khối gập "Đã bỏ N cấu hình …" (`cfgDroppedHtml`)
// khi còn 0, 1–2 cấu hình; ghi chú đó không in lại ở "Lưu ý về độ tin cậy"; điện thoại không tràn ngang.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";

const cm = SEED.colls.configmatch[RICH];
const dropped = [
  { key: "|a1|x", dkey: "|a1|x|dse7320", name: "Cummins 6BTAA5.9-G2", fails: [{ item: "Tỷ số nén", offered: "16,5:1", hsmt: "Tỉ số nén ≥ 17:1" }] },
  { key: "|b2|y", dkey: "|b2|y|", name: "Doosan DP086LA (động cơ DP086LA)", fails: [{ item: "Đồng bộ thương hiệu", offered: "động cơ (hãng Doosan), đầu phát (hãng Stamford), bộ điều khiển (hãng Deep Sea)", hsmt: "Ít nhất 2/3 bộ phận do chính hãng sản xuất tổ máy làm ra" }, { item: "Bộ điều tốc", offered: "Cơ khí", hsmt: "Điện tử" }] },
];
const note = "Đã bỏ 2 cấu hình không đạt yêu cầu bắt buộc: Cummins 6BTAA5.9-G2 (Tỷ số nén: chào 16,5:1 ↔ HSMT Tỉ số nén ≥ 17:1); Doosan DP086LA (Đồng bộ thương hiệu: …; +1 điểm).";
const box = (page) => page.locator("#dbody details.cfgdropped");

async function seesDropped(page) {
  await expect(box(page)).toHaveCount(1);
  await expect(box(page).locator("summary")).toHaveText("Đã bỏ 2 cấu hình không đạt yêu cầu bắt buộc");
  await box(page).evaluate((d) => { d.open = true; });
  await expect(box(page).locator("li")).toHaveCount(2);
  await expect(box(page).locator("li").nth(0)).toContainText("Cummins 6BTAA5.9-G2: Tỷ số nén: chào 16,5:1 ↔ HSMT Tỉ số nén ≥ 17:1");
  await expect(box(page).locator("li").nth(1)).toContainText("Bộ điều tốc: chào Cơ khí ↔ HSMT Điện tử");
  // Ghi chú "Đã bỏ …" không in lại ở danh sách lưu ý.
  await expect(page.locator("#dbody .note.warn li", { hasText: /^Đã bỏ 2 cấu hình/ })).toHaveCount(0);
}

for (const [label, vp] of [["máy tính", null], ["điện thoại", { width: 390, height: 844 }]]) {
  test.describe(`còn 2 cấu hình (${label})`, () => {
    const doc = { ...cm, result: { ...cm.result, notes: ["Ghi chú cũ giữ nguyên.", note], dropped, configs: cm.result.configs.slice(0, 2) } };
    test.use({ patch: { colls: { configmatch: { [RICH]: doc } } } });
    test("khối Đã bỏ + 2 thẻ", async ({ page }) => {
      if (vp) await page.setViewportSize(vp);
      await openApp(page, "#goi/" + RICH);
      await openTab(page, "config");
      await expect(page.locator("#dbody .cfgcard")).toHaveCount(2);
      await seesDropped(page);
      await expect(page.locator("#dbody .note.warn li", { hasText: "Ghi chú cũ giữ nguyên." })).toHaveCount(1);
      if (vp) expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  });
  test.describe(`còn 0 cấu hình (${label})`, () => {
    const message = "Không còn cấu hình nào đạt mọi yêu cầu bắt buộc: đã bỏ 2 cấu hình không đạt; yêu cầu làm trượt: Tỷ số nén (1/2 cấu hình), Đồng bộ thương hiệu (1/2 cấu hình), Bộ điều tốc (1/2 cấu hình).";
    const doc = { ...cm, result: { ...cm.result, notes: [note], dropped, configs: [], message } };
    test.use({ patch: { colls: { configmatch: { [RICH]: doc } } } });
    test("message nêu yêu cầu làm trượt + khối Đã bỏ", async ({ page }) => {
      if (vp) await page.setViewportSize(vp);
      await openApp(page, "#goi/" + RICH);
      await openTab(page, "config");
      await expect(page.locator("#dbody .cfgcard")).toHaveCount(0);
      await expect(page.locator("#dbody .note.warn", { hasText: "Không tìm thấy cấu hình phù hợp." })).toContainText(message);
      await seesDropped(page);
      if (vp) expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  });
}

test("kết quả cũ (không `dropped`): không khối Đã bỏ", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "config");
  await expect(page.locator("#dbody .cfgcard").first()).toBeVisible();
  await expect(box(page)).toHaveCount(0);
});
