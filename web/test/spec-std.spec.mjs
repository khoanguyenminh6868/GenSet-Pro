// Màn "Thông số" đọc bản chuẩn cho nhóm đã chuyển (bước 5; web/spec-std.js, api/specstd.js qua window.genbidSpecStd).
// Nhóm đã chuyển: số xi lanh, tỉ số nén, dung tích của động cơ. Đường cũ (chữ nguyên văn của catalog.js) giữ làm dự phòng khi bản chuẩn lỗi / tắt.
import { test, expect } from "./fixtures.mjs";

// Bản chuẩn giả: 4BT3.9G2 (dữ liệu mẫu ghi "4") có 4 và 6 bằng phiếu; 1104C-44TAG2 (dữ liệu mẫu không ghi) có 4.
const STD = { engine: [
  { id: "engine:4BT39G2", key: "4BT39G2", hash: "h1", model: "4BT3.9G2", make: "Cummins", fields: {
    cylinders: [{ value: 4, suppliers: 2, raw: "4" }, { value: 6, suppliers: 2, raw: "6" }, { value: 4, suppliers: 1, cond: { x: 1 } }, { value: 8, suppliers: 0, origin: "one-source" }],
    // Tỉ số nén 17,3 / 17,34 chỉ khác độ làm tròn: một giá trị (buoc-5-q2), NCC c ghi cả hai cách → 3 NCC, không 4.
    cyl_layout: [{ value: "inline", suppliers: 3 }], compression: [{ value: 17.3, suppliers: 3, ids: ["a", "b", "c"] }, { value: 17.34, suppliers: 1, ids: ["c"] }, { value: 16.5, suppliers: 1, ids: ["d"] }],
    // Dung tích: 3,9 / 3,92 gộp; số thiếu đơn vị và số còn "cc" không hiện.
    displacement: [{ value: 3.9, unit: "L", suppliers: 2, ids: ["a", "b"] }, { value: 3.92, unit: "L", suppliers: 1, ids: ["b"] }, { value: 39, suppliers: 5, missing: ["unit"], ids: ["e"] }, { value: 3920, unit: "cc", suppliers: 4, ids: ["f"] }],
    // Tốc độ: 1500 ghi rpm và 1500 thiếu đơn vị là MỘT giá trị (3 NCC), 1800 một NCC.
    speed: [{ value: 1500, unit: "rpm", suppliers: 2, ids: ["a", "b"] }, { value: 1500, missing: ["unit"], suppliers: 1, ids: ["c"] }, { value: 1800, unit: "rpm", suppliers: 1, ids: ["d"] }],
    // Công suất (man-thong-so-cong-suat): 80 kW liên tục @1500 hai NCC; ô cặp "11/1500 13/1800" = mục options cả ô (bỏ trùng) + hai mục theo
    // cặp; ô "15/20/1500" nhãn kw/hp/rpm = mục kW còn cond.hp + mục HP riêng (HP hiện một lần, không quy đổi); 20 HP không bằng 20 kWm.
    power_kwm: [
      { value: { rating: "prime", rpm: 1500, kwm: 80 }, unit: "kW", suppliers: 2, ids: ["a", "b"], cond: { rating: "prime", rpm: 1500 } },
      { value: { rating: null, rpm: null, kwm: [11, 1500, 13, 1800] }, unit: "kW", suppliers: 1, ids: ["c"], missing: ["ambiguous", "speed"] },
      { value: { rating: null, rpm: 1500, kwm: 11 }, unit: "kW", suppliers: 1, ids: ["c"], cond: { rpm: 1500 } },
      { value: { rating: null, rpm: 1800, kwm: 13 }, unit: "kW", suppliers: 1, ids: ["c"], cond: { rpm: 1800 } },
      { value: { rating: null, rpm: 1500, kwm: 15 }, unit: "kW", suppliers: 1, ids: ["d"], cond: { hp: 20, rpm: 1500 } },
      // Ô khoảng "70-75" (ban-chuan-khoang): hai đầu { min, max }, hiện "70-75 kWm" như nguồn, không trung bình, không chọn một đầu.
      { value: { rating: null, rpm: null, kwm: { min: 70, max: 75 } }, unit: "kW", suppliers: 1, ids: ["f"], missing: ["speed"], raw: "70-75" }],
    power_hp: [{ value: { rating: null, rpm: 1500, hp: 20 }, unit: "hp", suppliers: 1, ids: ["d"], cond: { rpm: 1500 } }, { value: { rating: null, rpm: null, hp: 20 }, unit: "hp", suppliers: 1, ids: ["e"] }] },
    // NCC g và a bị bỏ hẳn vì số không đọc chắc được; a đã tính ở số lít nên chỉ g (và e thiếu đơn vị) là "chưa tính".
    unread: { displacement: ["a", "g"] } },
  // Chỉ có số thiếu đơn vị: không có số chuẩn, model giữ đường cũ.
  { id: "engine:1104C44TAG2", key: "1104C44TAG2", hash: "h2", model: "1104C-44TAG2", make: "Perkins", fields: { cylinders: [{ value: 4, suppliers: 1 }], displacement: [{ value: 44, suppliers: 1, missing: ["unit"] }],
    // Ca trộn: có số đơn 1800 VÀ ô hai tốc độ (chữ) → giữ đường cũ cho cả model, không hiện "1800 rpm" một mình (soát #1304).
    speed: [{ value: 1800, unit: "rpm", suppliers: 1, ids: ["a"] }, { value: "3000 3600", unit: "rpm", suppliers: 1, ids: ["b"] }],
    // Ca trộn công suất: có số đơn VÀ ô khoảng (chuỗi "65-72") → giữ đường cũ cho cả model, không hiện "60 kWm" một mình.
    power_kwm: [{ value: { rating: null, rpm: 1500, kwm: 60 }, unit: "kW", suppliers: 1, ids: ["a"], cond: { rpm: 1500 } }, { value: { rating: null, rpm: null, kwm: "65-72" }, unit: "kW", suppliers: 1, ids: ["b"] }] } },
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const cell = (page, key) => page.locator(`#catBody tr[data-catitem="${key}"] td[data-l="Thông số"]`);
const calls = (page) => page.evaluate(() => window.__gb.specstd || []);

test.describe("có bản chuẩn", () => {
  test.use({ patch: { specstd: STD } });
  test("danh sách và chi tiết hiện số xi lanh của bản chuẩn; chỉ tải trường của nhóm đã chuyển", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    // Bố trí là mục riêng, không nối vào số (bản chuẩn không nói thẳng hàng đi cùng 4 hay 6).
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4 / 6 (+1)");
    await expect(cell(page, "4BT39G2")).toContainText("Bố trí xi lanh: thẳng hàng");
    await expect(cell(page, "4BT39G2")).not.toContainText("6 thẳng hàng");
    await expect(cell(page, "1104C44TAG2")).toContainText("Số xi lanh: 4");
    // Mỗi nhóm một lượt tải, chỉ trường của nhóm, chỉ doc có trường đó.
    // Chỉ nhóm gộp giá trị (tỉ số nén, dung tích) xin danh sách NCC (`sup`).
    expect(await calls(page)).toEqual([{ part: "engine", fields: ["cylinders", "cyl_layout"], has: "cylinders" }, { part: "engine", fields: ["compression"], has: "compression", sup: true }, { part: "engine", fields: ["displacement"], has: "displacement", sup: true }, { part: "engine", fields: ["speed"], has: "speed", sup: true }, { part: "engine", fields: ["power_kwm", "power_hp"], has: "power_kwm", sup: true }]);
    await expect(cell(page, "4BT39G2")).toContainText("Tốc độ quay: 1500 rpm (+1)");
    // Model có cả số đơn lẫn ô hai tốc độ trong bản chuẩn: giữ chữ nguyên văn của đường cũ ("1500 RPM"), không hiện "1800 rpm".
    await expect(cell(page, "1104C44TAG2")).toContainText("Tốc độ quay: 1500 RPM");
    await expect(cell(page, "1104C44TAG2")).not.toContainText("1800");
    await expect(cell(page, "4BT39G2")).toContainText("Dung tích xi lanh: 3,92 L");
    await expect(cell(page, "1104C44TAG2")).not.toContainText("44 L");
    await page.locator('#catBody tr[data-catitem="4BT39G2"]').click();
    const dd = page.locator("#catBody dt", { hasText: "Số xi lanh" }).locator("xpath=following-sibling::dd[1]");
    await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).toContainText("bản chuẩn");
    // Hai mục 4 (khác điều kiện) là một giá trị, lấy số NCC lớn hơn; giá trị một nguồn có nhãn riêng, đứng cuối.
    await expect(dd.locator("div").nth(0)).toHaveText("4 (2 nhà cung cấp)");
    await expect(dd.locator("div").nth(1)).toHaveText("6 (2 nhà cung cấp)");
    await expect(dd.locator("div").nth(2)).toHaveText("8 (một nguồn internet, chưa nhà cung cấp nào ghi)");
    await expect(dd).toContainText("4 và 6 cùng số nhà cung cấp nhiều nhất");
    await expect(dd).toContainText("Bố trí xi lanh (trường riêng, bản chuẩn không ghi đi cùng số nào): thẳng hàng (3 nhà cung cấp)");
    await expect(dd).not.toContainText("cột \"");
    // Tỉ số nén: dấu phẩy thập phân của trang, "… : 1".
    const cr = page.locator("#catBody dt", { hasText: "Tỉ số nén" }).locator("xpath=following-sibling::dd[1]");
    await expect(page.locator("#catBody dt", { hasText: "Tỉ số nén" })).toContainText("bản chuẩn");
    // Gộp làm tròn: số chính xác nhất (như Gợi ý cấu hình dispExact), số NCC = hợp, kèm các cách nguồn ghi; không câu trích.
    await expect(cr.locator("div").nth(0)).toHaveText("17,34 : 1 (3 nhà cung cấp; nguồn ghi 17,3 : 1 (3), 17,34 : 1 (1), chỉ khác độ làm tròn)");
    await expect(cr.locator("div").nth(1)).toHaveText("16,5 : 1 (1 nhà cung cấp)");
    await expect(cr).not.toContainText("Các nguồn ghi khác nhau");
    // Dung tích: một giá trị sau gộp; số thiếu đơn vị / cc không hiện như số chuẩn.
    const dl = page.locator("#catBody dt", { hasText: "Dung tích xi lanh" }).locator("xpath=following-sibling::dd[1]");
    await expect(page.locator("#catBody dt", { hasText: "Dung tích xi lanh" })).toContainText("bản chuẩn");
    await expect(dl.locator("div")).toHaveCount(2);
    await expect(dl.locator("div").nth(0)).toHaveText("3,92 L (2 nhà cung cấp; nguồn ghi 3,9 L (2), 3,92 L (1), chỉ khác độ làm tròn)");
    await expect(dl.locator("div").nth(1)).toHaveText("Còn 1 nguồn ghi số mà bộ đọc chưa xác định được đơn vị, 1 nguồn ghi số chưa đọc chắc được, 1 nguồn khác, chưa tính.");
    // Tốc độ: một giá trị 1500 (hợp NCC a, b, c), 1800.
    const sp = page.locator("#catBody dt", { hasText: "Tốc độ quay" }).locator("xpath=following-sibling::dd[1]");
    await expect(page.locator("#catBody dt", { hasText: "Tốc độ quay" })).toContainText("bản chuẩn");
    await expect(sp.locator("div").nth(0)).toHaveText("1500 rpm (3 nhà cung cấp)");
    await expect(sp.locator("div").nth(1)).toHaveText("1800 rpm (1 nhà cung cấp)");
    await expect(sp).not.toContainText("3000");
    // Công suất: mỗi số một dòng, kWm trước HP; điều kiện (loại, tốc độ) kèm số NCC; HP chỉ số nguồn ghi (20 HP hai NCC, không 15 kW × hệ số);
    // mục options cả ô cặp không hiện thành số lạ (1500 / 1800 không thành công suất).
    const pw = page.locator("#catBody dt", { hasText: "Công suất động cơ" });
    await expect(pw).toContainText("bản chuẩn");
    const pd = pw.locator("xpath=following-sibling::dd[1]");
    await expect(pd.locator("div")).toHaveCount(6);
    await expect(pd.locator("div").nth(0)).toHaveText("11 kWm (1 nhà cung cấp; điều kiện nguồn ghi: 1500 rpm (1))");
    await expect(pd.locator("div").nth(1)).toHaveText("13 kWm (1 nhà cung cấp; điều kiện nguồn ghi: 1800 rpm (1))");
    await expect(pd.locator("div").nth(2)).toHaveText("15 kWm (1 nhà cung cấp; điều kiện nguồn ghi: 1500 rpm (1))");
    // Ô khoảng hiện đúng chữ nguồn "70-75" (hai đầu), không "72,5", không chỉ "70" hay "75".
    await expect(pd.locator("div").nth(3)).toHaveText("70-75 kWm (1 nhà cung cấp)");
    await expect(pd).not.toContainText("72,5");
    await expect(pd.locator("div").nth(4)).toHaveText("80 kWm (2 nhà cung cấp; điều kiện nguồn ghi: liên tục (prime), 1500 rpm (2))");
    await expect(pd.locator("div").nth(5)).toHaveText("20 HP (2 nhà cung cấp; điều kiện nguồn ghi: không ghi điều kiện (1), 1500 rpm (1))");
    await expect(pd).not.toContainText("1500 kWm");
    await expect(pd).not.toContainText("1800 kWm");
    // Ca trộn: model có số đơn + ô khoảng giữ đường cũ cho cả model → không nhãn "bản chuẩn" ở mục công suất, không "60 kWm".
    await page.locator("#catBody .btn", { hasText: "Danh sách" }).click();
    await page.locator('#catBody tr[data-catitem="1104C44TAG2"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Công suất động cơ" })).not.toContainText("bản chuẩn");
    await expect(page.locator("#catBody dd", { hasText: "60 kWm" })).toHaveCount(0);
  });
});

test("không có bản chuẩn (API lỗi): giữ chữ nguyên văn như trước", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#dong-co");
  await ready(page);
  await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
  await expect(cell(page, "4BT39G2")).not.toContainText("thẳng hàng");
  await expect(cell(page, "1104C44TAG2")).not.toContainText("Số xi lanh");
  expect((await calls(page)).length).toBe(5);
});

test.describe("tắt bằng localStorage genbid:specstd = 0", () => {
  test.use({ patch: { specstd: STD } });
  test("không tải bản chuẩn, hiện đường cũ", async ({ page }) => {
    test.setTimeout(120000);
    await page.addInitScript(() => localStorage.setItem("genbid:specstd", "0"));
    await page.goto("/#dong-co");
    await ready(page);
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
    await expect(cell(page, "4BT39G2")).not.toContainText("4 / 6");
    expect(await calls(page)).toEqual([]);
  });
});

// Soát điều phối 30/11/2026: bản chuẩn trên Supabase có thể cũ hơn danh mục NCC; model không có giá trị trong bản chuẩn thì
// GIỮ chữ cũ của model đó (không xoá lặng lẽ). Có dấu phiên bản (Q1, buoc-5-q1) mà CÙNG dấu vẫn vậy ("để trống" chờ Khoa).
test.describe("bản chuẩn thiếu model", () => {
  test.use({ patch: { specstd: { engine: [STD.engine[1]] } } });
  test("model không có trong bản chuẩn giữ đường cũ, model có thì theo bản chuẩn", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    await expect(cell(page, "1104C44TAG2")).toContainText("Số xi lanh: 4");
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
    await expect(cell(page, "4BT39G2")).not.toContainText("Bố trí xi lanh");
    // 1104C-44TAG2 thêm nhờ bản chuẩn, các model còn lại giữ chữ cũ: số đếm của ô chọn = số model cũ + 1.
    await expect(page.locator("#catSpec option", { hasText: "Có số xi lanh" })).toHaveText("Có số xi lanh (7)");
  });
});

// Dấu phiên bản chung (Q1 bước 5, Khoa 30/11/2026: khác dấu thì KHÔNG trộn hai đường trong một màn): mọi model theo đường cũ +
// dòng ghi rõ; bản chuẩn vẫn tải (để khớp lại khi dấu khớp), nhưng không hiện.
const oldPath = async (page, why) => {
  await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
  await expect(cell(page, "4BT39G2")).not.toContainText("4 / 6");
  await expect(cell(page, "1104C44TAG2")).not.toContainText("Số xi lanh");
  const note = page.locator("#catList .note").first();
  await expect(note).toContainText(why);
  await expect(note).toContainText("chép nguyên văn");
  await expect(note).toContainText("Tải lại trang để kiểm lại");
  await page.locator('#catBody tr[data-catitem="4BT39G2"]').click();
  await expect(page.locator("#catBody .note").first()).toContainText(why);
  await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).not.toContainText("bản chuẩn");
};
const OK_READERS = { "web/catalog.js": "auto" };
const STAMP_CASES = [
  ["NCC trên trang chưa vào dấu (Tìm NCC ghi lên web trước khi PR merge)", { specstdMeta: { v: 1, state: "done", at: "t", readers: OK_READERS, ahead: [], suppliers: {} } }, "Có nhà cung cấp vừa sửa trên web, bản chuẩn chưa tính tới"],
  ["dấu đang writing (workflow đang đăng)", { specstdMeta: { v: 1, state: "writing", at: "t", suppliers: {} } }, "Bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong"],
  ["dấu đổi giữa lúc tải nhóm", { specstdMetaHead: { state: "writing", at: "t2" } }, "Bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong"],
  ["chưa có dấu", { specstdMeta: null }, "Chưa có bản chuẩn."],
  ["mã đọc web/* khác mã đã dựng bản chuẩn", { specstdMeta: { v: 1, state: "done", at: "t", readers: { "web/catalog.js": "a" }, ahead: [], suppliers: "auto" }, readers: { "web/catalog.js": "b" } }, "Web và bản chuẩn khác phiên bản mã"],
  ["trang không đưa được mã đọc (A8: không so được thì lệch)", { readers: null }, "Chưa so được trang với bản chuẩn"],
];
for (const [name, patch, why] of STAMP_CASES) {
  test.describe(`khác dấu: ${name}`, () => {
    test.use({ patch: { specstd: STD, ...patch } });
    test("đường cũ cho cả màn, ghi rõ", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#dong-co");
      await ready(page);
      await oldPath(page, why);
      expect((await calls(page)).length).toBe(5);
    });
  });
}
// Đọc dấu / băm mã đọc lỗi: không im lặng (A2).
const ERR_CASES = [
  ["API dấu lỗi", { specstdMeta: "fail" }, 0],
  ["băm mã đọc lỗi", { readers: "fail" }, 0],
  ["đọc lại phần đầu của dấu lỗi", { specstdHeadFail: true }, 5],
];
for (const [name, patch, nCalls] of ERR_CASES) {
  test.describe(`lỗi dấu: ${name}`, () => {
    test.use({ patch: { specstd: STD, ...patch } });
    test("đường cũ + dòng ghi chú, dặn tải lại trang", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#dong-co");
      await ready(page);
      await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
      await expect(cell(page, "4BT39G2")).not.toContainText("4 / 6");
      const note = page.locator("#catList .note").first();
      await expect(note).toContainText("Không đọc được dấu phiên bản của bản chuẩn");
      await expect(note).toContainText("tải lại trang để thử lại");
      expect((await calls(page)).length).toBe(nCalls);
    });
  });
}
test.describe("cùng dấu, mã đọc khớp", () => {
  test.use({ patch: { specstd: STD, specstdMeta: { v: 1, state: "done", at: "t", readers: { "web/catalog.js": "a" }, ahead: [], suppliers: "auto" }, readers: { "web/catalog.js": "a" } } });
  test("hiện bản chuẩn, không có dòng cập nhật; đọc dấu trước và phần đầu sau khi tải", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dong-co");
    await ready(page);
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4 / 6 (+1)");
    await expect(page.locator("#catList .note")).toHaveCount(0);
    expect(await page.evaluate(() => window.__gb.specstdMeta)).toEqual(["full", "head"]);
  });
});
