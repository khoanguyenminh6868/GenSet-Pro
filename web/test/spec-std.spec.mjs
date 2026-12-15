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
      // unit "kWm": nguồn ghi chữ kWm (man-dong-co-2 việc 2), màn in "kWm"; các mục "kW" in "kW" (nguồn sao ghi vậy).
      { value: { rating: "prime", rpm: 1500, kwm: 80 }, unit: "kWm", suppliers: 2, ids: ["a", "b"], cond: { rating: "prime", rpm: 1500 } },
      { value: { rating: null, rpm: null, kwm: [11, 1500, 13, 1800] }, unit: "kW", suppliers: 1, ids: ["c"], missing: ["ambiguous", "speed"] },
      { value: { rating: null, rpm: 1500, kwm: 11 }, unit: "kW", suppliers: 1, ids: ["c"], cond: { rpm: 1500 } },
      { value: { rating: null, rpm: 1800, kwm: 13 }, unit: "kW", suppliers: 1, ids: ["c"], cond: { rpm: 1800 } },
      { value: { rating: null, rpm: 1500, kwm: 15 }, unit: "kW", suppliers: 1, ids: ["d"], cond: { hp: 20, rpm: 1500 } },
      // Ô khoảng "70-75" (ban-chuan-khoang): hai đầu { min, max }, hiện "70-75 kWm" như nguồn, không trung bình, không chọn một đầu.
      { value: { rating: null, rpm: null, kwm: { min: 70, max: 75 } }, unit: "kW", suppliers: 1, ids: ["f"], missing: ["speed"], raw: "70-75" }],
    power_hp: [{ value: { rating: null, rpm: 1500, hp: 20 }, unit: "hp", suppliers: 1, ids: ["d"], cond: { rpm: 1500 } }, { value: { rating: null, rpm: null, hp: 20 }, unit: "hp", suppliers: 1, ids: ["e"] }],
    // Trường Khoa duyệt 12/12/2026 (them-truong-chuan): số + đơn vị nguồn ghi, điều kiện, ghi chú thiếu.
    exhaust_temp: [{ value: 650, unit: "°C", cond: { op: "≤" }, missing: ["rating"], suppliers: 2 }, { value: 555, unit: "°C", cond: { rating: "prime" }, suppliers: 1 }],
    starter_power: [{ value: 1.4, unit: "kW", suppliers: 1 }] },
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
// Số lượt tải nhóm của phần động cơ: 5 nhóm cũ + 7 trường Khoa duyệt 12/12/2026 (them-truong-chuan, FIG_GROUPS của web/spec-std.js)
// + lượt `power_hp` của nhóm công suất (`more`, dong-co-chuan-hoa-43).
const N_ENG = 13;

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
    // Mọi nhóm động cơ xin danh sách NCC + cờ hãng (`sup`; man-dong-co-chinh-hang 14/12/2026: tách số hãng / số NCC cần id NCC).
    expect(await calls(page)).toEqual([{ part: "engine", fields: ["cylinders", "cyl_layout"], has: "cylinders", sup: true }, { part: "engine", fields: ["compression"], has: "compression", sup: true }, { part: "engine", fields: ["displacement"], has: "displacement", sup: true }, { part: "engine", fields: ["speed"], has: "speed", sup: true }, { part: "engine", fields: ["power_kwm", "power_hp"], has: "power_kwm", sup: true },
      // dong-co-chuan-hoa-43: thêm một lượt `power_hp` cho model chỉ có HP.
      { part: "engine", fields: ["power_hp"], has: "power_hp", sup: true },
      // Trường Khoa duyệt 12/12/2026 (them-truong-chuan): mỗi trường một lượt.
      ...["exhaust_temp", "exhaust_flow", "exhaust_back_pressure", "intake_air_flow", "cooling_air_flow", "starter_power", "charging_current"].map((f) => ({ part: "engine", fields: [f], has: f, sup: true }))]);
    // Một lượt nhỏ lấy NCC hãng của từng doc động cơ.
    expect(await page.evaluate(() => window.__gb.specstdMakers)).toEqual(["engine"]);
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
    await expect(pd.locator(":scope > div")).toHaveCount(6);
    // Điều kiện: mỗi bộ một dòng "•" dưới số, cả khi chỉ một bộ; ngoặc không còn chữ "điều kiện nguồn ghi:" (tach-dieu-kien, Khoa 15/12/2026 C1).
    const row = (i) => pd.locator(":scope > div").nth(i), head = (i) => row(i).locator(":scope > span.muted"), conds = (i) => row(i).locator(".mkconds > div");
    await expect(head(0)).toHaveText("(1 nhà cung cấp)");
    await expect(row(0).locator("b")).toHaveText("11 kW");
    // Bộ chỉ 1 NCC không ghi "(1)"; từ 2 NCC giữ số (Khoa 15/12/2026, cau-hoi/tach-dieu-kien-c1 C1).
    await expect(conds(0)).toHaveText(["1500 rpm"]);
    await expect(row(1).locator("b")).toHaveText("13 kW");
    await expect(conds(1)).toHaveText(["1800 rpm"]);
    await expect(row(2).locator("b")).toHaveText("15 kW");
    await expect(conds(2)).toHaveText(["1500 rpm"]);
    // Ô khoảng hiện đúng chữ nguồn "70-75" (hai đầu), không "72,5", không chỉ "70" hay "75".
    await expect(row(3)).toHaveText("70-75 kW (1 nhà cung cấp)");
    await expect(conds(3)).toHaveCount(0);
    await expect(pd).not.toContainText("72,5");
    await expect(head(4)).toHaveText("(2 nhà cung cấp)");
    await expect(conds(4)).toHaveText(["liên tục (prime) · 1500 rpm (2)"]);
    await expect(head(5)).toHaveText("(2 nhà cung cấp)");
    await expect(conds(5)).toHaveText(["không ghi điều kiện", "1500 rpm"]);
    for (const t of await pd.locator(".mkconds > div").allTextContents()) expect(t).not.toMatch(/\(1\)$/);
    await expect(pd).not.toContainText("điều kiện nguồn ghi");
    await expect(pd).not.toContainText("1500 kW");
    await expect(pd).not.toContainText("1800 kW");
    // Trường mới (them-truong-chuan): nhóm có nhãn "bản chuẩn", mỗi mục một dòng; không quy đổi đơn vị.
    const et = page.locator("#catBody dt", { hasText: "Nhiệt độ khí xả" });
    await expect(et).toContainText("bản chuẩn");
    const ed = et.locator("xpath=following-sibling::dd[1]");
    await expect(ed.locator("div").nth(0)).toHaveText("≤ 650 °C — nguồn không ghi mức công suất (2 nhà cung cấp)");
    await expect(ed.locator("div").nth(1)).toHaveText("555 °C (liên tục (prime)) (1 nhà cung cấp)");
    await expect(page.locator("#catBody dt", { hasText: "Công suất đề" }).locator("xpath=following-sibling::dd[1]")).toHaveText("1,4 kW (1 nhà cung cấp)");
    // Ca trộn: model có số đơn + ô khoảng giữ đường cũ cho cả model → không nhãn "bản chuẩn" ở mục công suất, không "60 kWm".
    await page.locator("#catBody .btn", { hasText: "Danh sách" }).click();
    await page.locator('#catBody tr[data-catitem="1104C44TAG2"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Công suất động cơ" })).not.toContainText("bản chuẩn");
    await expect(page.locator("#catBody dd", { hasText: "60 kW" })).toHaveCount(0);
  });
});

test("không có bản chuẩn (API lỗi): giữ chữ nguyên văn như trước", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#dong-co");
  await ready(page);
  await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
  await expect(cell(page, "4BT39G2")).not.toContainText("thẳng hàng");
  await expect(cell(page, "1104C44TAG2")).not.toContainText("Số xi lanh");
  expect((await calls(page)).length).toBe(N_ENG);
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
    // 1104C-44TAG2 thêm nhờ bản chuẩn, các model còn lại giữ chữ cũ: số model có số xi lanh = số model cũ + 1. Tab Động cơ không còn ô
    // "Thông số" (dong-co-loc-gon, Khoa 15/12/2026): đếm thẳng dòng của bảng (số xi lanh là mục đầu của CAT_KEY_SPECS nên luôn hiện).
    while (await page.locator("#catMore").count()) await page.locator("#catMore").click();
    await expect(page.locator('#catBody tr[data-catitem] td[data-l="Thông số"]', { hasText: "Số xi lanh:" })).toHaveCount(7);
    await expect(page.locator("#catSpec")).toHaveCount(0);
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
      expect((await calls(page)).length).toBe(N_ENG);
    });
  });
}
// Đọc dấu / băm mã đọc lỗi: không im lặng (A2).
const ERR_CASES = [
  ["API dấu lỗi", { specstdMeta: "fail" }, 0],
  ["băm mã đọc lỗi", { readers: "fail" }, 0],
  ["đọc lại phần đầu của dấu lỗi", { specstdHeadFail: true }, N_ENG],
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

// ---------- Đầu phát: định mức theo điện áp (man-thong-so-dau-phat) ----------
// TGI184S16: 50 Hz hai điện áp + một dòng không ghi chế độ + một giá trị một nguồn; 60 Hz một dòng; nguồn không ghi cách nối / nhiệt độ môi
// trường / hiệu suất của dòng nào cũng được. UCI274G có một dòng hỏng (kVA là chữ) nên giữ đường cũ cho cả model. TG184S16 có 30 dòng (thu gọn).
const rt = (voltage, hz, duty, kva, kw, extra = {}) => ({ value: { voltage, connection: null, phases: 3, hz, duty, insulation_rise: "125/40°C", kva, kw, efficiency_pct: null, ...extra }, suppliers: 2 });
const many = Array.from({ length: 30 }, (_, i) => rt(380 + i, 50, "continuous", 100 + i, 80 + i));
const ALT = { alternator: [
  { id: "alternator:TGI184S16", key: "TGI184S16", hash: "a1", model: "TGI184S16", make: null, fields: { ratings: [
    rt(415, 50, "standby", 440, 352), rt(380, 50, "continuous", 400, 320, { efficiency_pct: 93.5 }), rt(380, 50, null, 410, null), rt(400, 60, "continuous", 380, 304),
    { value: { voltage: 440, connection: null, phases: 3, hz: 50, duty: "continuous", insulation_rise: "H/125 K", ambient_c: 40, kva: 135, kw: null, efficiency_pct: null }, suppliers: 0, origin: "one-source" }] } },
  { id: "alternator:UCI274G", key: "UCI274G", hash: "a2", model: "UCI274G", make: null, fields: { ratings: [rt(400, 50, "continuous", 200, 160), { value: { voltage: 400, hz: 50, phases: 3, duty: "continuous", kva: "200" }, suppliers: 1 }] } },
  { id: "alternator:TG184S16", key: "TG184S16", hash: "a3", model: "TG184S16", make: null, fields: { ratings: many } },
] };
test.describe("đầu phát có định mức theo bản chuẩn", () => {
  test.use({ patch: { specstd: ALT } });
  test("bảng mỗi dòng một điện áp, điều kiện null là 'nguồn không ghi'; số cũ giữ; model hỏng / không có giữ đường cũ", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dau-phat");
    await ready(page);
    // Một lượt tải, chỉ trường `ratings`, không xin danh sách NCC.
    expect(await calls(page)).toEqual([{ part: "alternator", fields: ["ratings"], has: "ratings" }, { part: "alternator", fields: ["voltage_adjust_range"], has: "voltage_adjust_range" }]);
    // Số cũ trong danh sách (cấp bảo vệ) còn nguyên.
    await expect(cell(page, "TGI184S16")).toContainText("Cấp bảo vệ: IP");
    await page.locator('#catBody tr[data-catitem="TGI184S16"]').click();
    const dt = page.locator("#catBody dt", { hasText: "Định mức theo điện áp" });
    await expect(dt).toContainText("bản chuẩn");
    await expect(page.locator("#catBody dt", { hasText: "Cấp bảo vệ" })).toBeVisible();
    const dd = dt.locator("xpath=following-sibling::dd[1]");
    const t50 = dd.locator("details").nth(0), t60 = dd.locator("details").nth(1);
    await expect(t50.locator("summary")).toContainText("50 Hz · 4 dòng định mức");
    await expect(t60.locator("summary")).toContainText("60 Hz · 1 dòng định mức");
    await expect(dd.locator("details[open]")).toHaveCount(2); // ít dòng: mở sẵn
    const heads = await t50.locator("th").allTextContents();
    expect(heads).toEqual(["Điện áp (V)", "kVA", "kW", "Số pha", "Chế độ", "Cấp / độ tăng nhiệt (chữ nguồn)", "Nhiệt độ môi trường (°C)", "Hiệu suất (%)", "Nguồn"]); // cột "Cách nối" bỏ vì mọi dòng không ghi
    const rows = t50.locator("tbody tr");
    // Sắp xếp: nguồn nhà cung cấp trước, một nguồn sau; chế độ liên tục, dự phòng, rồi "nguồn không ghi".
    await expect(rows.nth(0)).toHaveText(/^380\s*400\s*320\s*3\s*liên tục \(continuous\)\s*125\/40°C\s*nguồn không ghi\s*93,5\s*2 nhà cung cấp$/);
    await expect(rows.nth(1)).toContainText("dự phòng (standby)");
    await expect(rows.nth(2)).toContainText("nguồn không ghi"); // chế độ null không mặc định "liên tục"
    await expect(rows.nth(2)).not.toContainText("liên tục");
    await expect(rows.nth(3)).toContainText("một nguồn internet, chưa nhà cung cấp nào ghi");
    await expect(rows.nth(3)).toContainText("H/125 K");
    await expect(rows.nth(3)).toContainText("40");
    await expect(dd).toContainText("Mọi dòng của model này nguồn không ghi: cách nối, cuộn dây.");
    await expect(dd).toContainText("không nội suy, không quy đổi kW ↔ kVA");
    // Model có dòng hỏng: đường cũ cho cả model (không nhãn bản chuẩn, không bảng).
    await page.locator("#catBack").click();
    await ready(page);
    await page.locator('#catBody tr[data-catitem="UCI274G"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Định mức theo điện áp" })).toHaveCount(0);
    await expect(page.locator("#catBody dt", { hasText: "Ổn định điện áp" })).toBeVisible();
    // Model không có trong bản chuẩn: đường cũ.
    await page.locator("#catBack").click();
    await ready(page);
    await page.locator('#catBody tr[data-catitem="TG164S11"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Định mức theo điện áp" })).toHaveCount(0);
    // 30 dòng: thu gọn, mở ra thì đủ 30 dòng.
    await page.locator("#catBack").click();
    await ready(page);
    await page.locator('#catBody tr[data-catitem="TG184S16"]').click();
    const big = page.locator("#catBody dt", { hasText: "Định mức theo điện áp" }).locator("xpath=following-sibling::dd[1]");
    await expect(big.locator("details")).toHaveCount(1);
    await expect(big.locator("details[open]")).toHaveCount(0);
    await big.locator("summary").click();
    await expect(big.locator("tbody tr")).toHaveCount(30);
  });
  test("ô chọn 'Thông số' đếm model có định mức theo bản chuẩn", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dau-phat");
    await ready(page);
    await expect(page.locator("#catSpec option", { hasText: "Có định mức theo điện áp (2)" })).toHaveCount(1); // TGI184S16 + TG184S16; UCI274G hỏng
  });
});

// Giao diện bảng định mức (soát #1309 L1, L2): số không bị xuống dòng giữa chừng ("33,6" thành "33," / "6"), và trên điện thoại bảng
// rộng hết hàng, kVA / kW thấy ngay không cần cuộn ngang. Cả desktop 1280 và mobile 375 (trang không tràn ngang).
const rowsUi = [];
for (const v of [380, 415]) for (const [d, k] of [["continuous", 33.6], ["standby", 36.9]]) for (let i = 0; i < 4; i++) rowsUi.push(rt(v, 50, d, +(k + i * 1.1).toFixed(1), +(26.9 + i).toFixed(1), { insulation_rise: "H:150K Stand-by/ 40°C", ...(i === 2 ? { efficiency_pct: 93.5 } : {}),
  ...(i === 0 ? { winding: "311/312/12" } : i === 1 ? { winding: "13/14", winding_note: "Winding 13/14 is the recommended option for 380V (60Hz)" } : {}) }));
const ALT_UI = { alternator: [{ id: "alternator:TGI184S16", key: "TGI184S16", hash: "a1", model: "TGI184S16", make: null, fields: { ratings: rowsUi } }] };
// Soát #1309 L3 (Khoa chốt 02/12/2026): dòng cùng MỌI điều kiện mà khác kVA / kW hiện cả hai, đánh dấu + một câu ghi chú; không gộp, không chọn số.
// HCI444C 380 V 60 Hz liên tục 105/40°C có 240 và 275 kVA; cặp 415 V chỉ khác hiệu suất thì không ghi chú.
const hciC = { insulation_rise: "105/40°C" };
const ALT_DUP = { alternator: [{ id: "alternator:TGI184S16", key: "TGI184S16", hash: "a1", model: "TGI184S16", make: null, fields: { ratings: [
  rt(380, 60, "continuous", 240, 192, hciC), rt(380, 60, "continuous", 275, 220, hciC), rt(415, 60, "continuous", 300, 240, hciC), rt(415, 60, "continuous", 300, 240, { ...hciC, efficiency_pct: 94 }),
  rt(380, 50, "continuous", 200, 160, hciC)] } }] };
test.describe("đầu phát: dòng cùng điều kiện khác kVA / kW", () => {
  test.use({ patch: { specstd: ALT_DUP } });
  test("hiện cả hai dòng, đánh dấu, một câu ghi chú cạnh khối 60 Hz; cặp chỉ khác hiệu suất và khối 50 Hz không ghi chú", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dau-phat");
    await ready(page);
    await page.locator('#catBody tr[data-catitem="TGI184S16"]').click();
    const dd = page.locator("#catBody dt", { hasText: "Định mức theo điện áp" }).locator("xpath=following-sibling::dd[1]");
    const b60 = dd.locator("details", { hasText: "60 Hz ·" }), b50 = dd.locator("details", { hasText: "50 Hz ·" });
    await expect(b60.locator("tbody tr")).toHaveCount(4); // không gộp, không chọn số
    await expect(b60.locator("tbody tr").nth(0)).toContainText("240");
    await expect(b60.locator("tbody tr").nth(1)).toContainText("275");
    await expect(b60.locator(".chip", { hasText: "cùng điều kiện, khác số" })).toHaveCount(2);
    await expect(b60.locator("tbody tr").nth(0)).toContainText("cùng điều kiện, khác số");
    await expect(b60.locator("tbody tr").nth(2)).not.toContainText("cùng điều kiện, khác số"); // 415 V chỉ khác hiệu suất
    await expect(b60.locator(".rdupnote")).toHaveCount(1);
    await expect(b60.locator(".rdupnote")).toHaveText("Nguồn ghi hai số cho cùng điều kiện (các dòng đánh dấu \"cùng điều kiện, khác số\"), có thể khác cách nối hoặc hai tài liệu làm tròn khác nhau; xem tài liệu gốc.");
    await expect(b50.locator(".chip, .rdupnote")).toHaveCount(0);
  });
});
// ban-chuan-winding (Khoa 02/12/2026): HCI444C 380 V 60 Hz liên tục 105/40°C: 240 kVA là cuộn dây 311/312/12, 275 kVA là cuộn dây 13/14
// (Ratings Book n2001) → hai điều kiện, không đánh dấu; lời khuyên nguồn ghi in nguyên văn dưới bảng. "311" (tờ riêng) và "311/312/12"
// chung số 311 nên vẫn là cùng điều kiện: khác số thì đánh dấu.
const WDG_NOTE = "Winding 13/14 is the recommended option for 380V (60Hz)";
const ALT_WDG = { alternator: [{ id: "alternator:TGI184S16", key: "TGI184S16", hash: "a1", model: "TGI184S16", make: null, fields: { ratings: [
  rt(380, 60, "continuous", 240, 192, { ...hciC, winding: "311/312/12" }), rt(380, 60, "continuous", 275, 220, { ...hciC, winding: "13/14", winding_note: WDG_NOTE }),
  rt(440, 50, "continuous", 33.6, 26.9, { ...hciC, winding: "311" }), rt(440, 50, "continuous", 33.6, 26.8, { ...hciC, winding: "311/312/12" })] } }] };
test.describe("đầu phát: cuộn dây", () => {
  test.use({ patch: { specstd: ALT_WDG } });
  test("cột 'Cuộn dây (chữ nguồn)', khác cuộn dây không đánh dấu, lời khuyên nguồn dưới bảng", async ({ page }) => {
    test.setTimeout(120000);
    await page.goto("/#dau-phat");
    await ready(page);
    await page.locator('#catBody tr[data-catitem="TGI184S16"]').click();
    const dd = page.locator("#catBody dt", { hasText: "Định mức theo điện áp" }).locator("xpath=following-sibling::dd[1]");
    const b60 = dd.locator("details", { hasText: "60 Hz ·" }), b50 = dd.locator("details", { hasText: "50 Hz ·" });
    expect(await b60.locator("th").allTextContents()).toEqual(["Điện áp (V)", "kVA", "kW", "Số pha", "Chế độ", "Cấp / độ tăng nhiệt (chữ nguồn)", "Cuộn dây (chữ nguồn)", "Nguồn"]);
    await expect(b60.locator("tbody tr")).toHaveCount(2);
    await expect(b60.locator("tbody tr").nth(0)).toHaveText(/^380\s*275\s*220\s*3\s*liên tục \(continuous\)\s*105\/40°C\s*13\/14 \*\s*2 nhà cung cấp$/);
    await expect(b60.locator("tbody tr").nth(1)).toHaveText(/^380\s*240\s*192\s*3\s*liên tục \(continuous\)\s*105\/40°C\s*311\/312\/12\s*2 nhà cung cấp$/);
    await expect(b60.locator("tbody tr").nth(0).locator("span[title]")).toHaveAttribute("title", WDG_NOTE);
    await expect(b60.locator(".chip, .rdupnote")).toHaveCount(0);
    await expect(b50.locator(".chip", { hasText: "cùng điều kiện, khác số" })).toHaveCount(2);
    await expect(dd.locator(".rwdgnote")).toHaveCount(1);
    await expect(dd.locator(".rwdgnote")).toHaveText(`* Cuộn dây: nguồn ghi "${WDG_NOTE}".`);
    await expect(dd).not.toContainText("nguồn không ghi: cách nối, cuộn dây");
  });
});
for (const [name, vp] of [["desktop 1280", { width: 1280, height: 900 }], ["mobile 375", { width: 375, height: 800 }]]) {
  test.describe(`đầu phát: bảng định mức ${name}`, () => {
    test.use({ patch: { specstd: ALT_UI }, viewport: vp });
    test("số và chữ không xuống dòng; kVA / kW trong tầm nhìn; trang không tràn ngang", async ({ page }) => {
      test.setTimeout(120000);
      await page.goto("/#dau-phat");
      await ready(page);
      await page.locator('#catBody tr[data-catitem="TGI184S16"]').click();
      const dt = page.locator("#catBody dt", { hasText: "Định mức theo điện áp" }), dd = dt.locator("xpath=following-sibling::dd[1]");
      await expect(dd.locator("tbody tr")).toHaveCount(16);
      await expect(dd.locator("td", { hasText: /^33,6$/ })).toHaveCount(2);
      // L1: mọi ô một dòng (các hộp chữ của ô cùng một độ cao) và white-space: nowrap.
      const wrapped = await dd.locator("td, th").evaluateAll((els) => els.filter((e) => {
        // Xuống dòng làm các hộp chữ lệch nhau cả dòng chữ (≥ 12 px); hộp chữ của chip khác cỡ nên lệch vài px là bình thường.
        const r = document.createRange(); r.selectNodeContents(e);
        const tops = [...r.getClientRects()].map((x) => x.top);
        return (tops.length && Math.max(...tops) - Math.min(...tops) > 8) || getComputedStyle(e).whiteSpace !== "nowrap";
      }).map((e) => `${e.textContent} | white-space ${getComputedStyle(e).whiteSpace} | ${e.getBoundingClientRect().height} px`));
      expect(wrapped).toEqual([]);
      // L2: nhãn nhóm đứng trên, bảng rộng gần hết màn; kVA, kW (cột 2, 3) thấy ngay trong khung, không cần cuộn ngang.
      const m = await dd.evaluate((e) => {
        const w = e.querySelector(".tablewrap").getBoundingClientRect(), th = [...e.querySelectorAll("thead th")], at = (i) => th[i].getBoundingClientRect();
        return { ddW: e.getBoundingClientRect().width, wrapW: w.width, wrapRight: w.right, kva: th[1].textContent, kw: th[2].textContent, kvaRight: at(1).right, kwRight: at(2).right, page: document.documentElement.scrollWidth, vw: innerWidth };
      });
      expect([m.kva, m.kw]).toEqual(["kVA", "kW"]);
      expect(m.wrapW).toBeGreaterThanOrEqual(Math.min(m.vw - 100, 900)); // trước sửa: 171 px trên điện thoại, 647 px trên desktop
      expect(m.wrapW).toBeGreaterThanOrEqual(m.ddW - 2); // bảng rộng hết dd
      expect(m.kvaRight).toBeLessThanOrEqual(m.wrapRight);
      expect(m.kwRight).toBeLessThanOrEqual(m.wrapRight);
      expect(m.page).toBeLessThanOrEqual(m.vw);
      // Nhãn nhóm đứng trên hàng riêng (dt và dd cùng cột trái).
      const pos = await page.evaluate(() => { const d = [...document.querySelectorAll("#catBody dt.rt")][0], v = d.nextElementSibling; return { dtX: d.getBoundingClientRect().left, ddX: v.getBoundingClientRect().left, dtBottom: d.getBoundingClientRect().bottom, ddTop: v.getBoundingClientRect().top }; });
      expect(Math.abs(pos.dtX - pos.ddX)).toBeLessThan(2);
      expect(pos.ddTop).toBeGreaterThanOrEqual(pos.dtBottom - 1);
    });
  });
}
