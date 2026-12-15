// Màn "Thông số" khi bản chuẩn (spec_std) KHÔNG dùng được: mỗi ca khẳng định (1) màn vẫn hiện số theo đường cũ cho MỌI model,
// (2) không có nhãn "bản chuẩn" / số gộp của bản chuẩn, (3) câu lý do đúng với ca, (4) không treo (bấm mở chi tiết được),
// (5) không lỗi console (fixtures.mjs tự kiểm). Ca đã có ở spec-std.spec.mjs (dấu writing / none / readers / reader-empty / suppliers
// mới / head đổi / lỗi dấu / lỗi băm / thiếu model) không lặp lại; file này lo các đường lỗi còn lại. Dữ liệu tải giả: fake-shim.js
// (patch.specstdFailCalls, specstdHang, specstdMetaRaw, specstdHeadRaw); các hàm shim.js thật: shim-specstd.test.mjs.
import { test, expect, SEED } from "./fixtures.mjs";

const doc = (key, model, make, fields, unread) => ({ id: `engine:${key}`, key, hash: "h", model, make, fields, ...(unread ? { unread } : {}) });
const STD = { engine: [
  doc("4BT39G2", "4BT3.9G2", "Cummins", { cylinders: [{ value: 4, suppliers: 2 }, { value: 6, suppliers: 2 }], cyl_layout: [{ value: "inline", suppliers: 3 }],
    compression: [{ value: 17.3, suppliers: 3, ids: ["a", "b", "c"] }], displacement: [{ value: 3.9, unit: "L", suppliers: 2, ids: ["a", "b"] }] }),
  doc("1104C44TAG2", "1104C-44TAG2", "Perkins", { cylinders: [{ value: 4, suppliers: 1 }] }),
] };
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const cell = (page, key) => page.locator(`#catBody tr[data-catitem="${key}"] td[data-l="Thông số"]`);
const calls = (page) => page.evaluate(() => window.__gb.specstd || []);
// Số lượt tải nhóm của phần động cơ: 5 nhóm cũ + 7 trường Khoa duyệt 12/12/2026 (them-truong-chuan, FIG_GROUPS của web/spec-std.js)
// + lượt `power_hp` của nhóm công suất (`more`, dong-co-chuan-hoa-43).
const N_ENG = 13;
const OLD_NOTE = "màn hiện số từ bảng của nhà cung cấp";
const LOAD_NOTE = "Không tải được bản chuẩn từ máy chủ";
const STAMP_NOTE = "Không đọc được dấu phiên bản của bản chuẩn";

// Đường cũ nguyên vẹn: số xi lanh nguyên văn, không số gộp "4 / 6", không bố trí, không nhãn bản chuẩn ở danh sách lẫn chi tiết.
// `fold`: bản chuẩn dùng được mà động cơ không có số nào của hãng (man-dong-co-chinh-hang): mục Thông số động cơ là một câu + một
// khối gập "Số liệu từ Nhà Cung Cấp", mở khối rồi mới thấy dòng.
async function oldPath(page, { note, noNote, fold } = {}) {
  await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4");
  await expect(cell(page, "4BT39G2")).not.toContainText("4 / 6");
  await expect(cell(page, "4BT39G2")).not.toContainText("Bố trí xi lanh");
  await expect(cell(page, "1104C44TAG2")).not.toContainText("Số xi lanh");
  await expect(page.locator("#catList .chip", { hasText: "bản chuẩn" })).toHaveCount(0);
  const n = page.locator("#catList .note");
  if (noNote) await expect(n).toHaveCount(0);
  else { await expect(n).toHaveCount(1); for (const t of [].concat(note)) await expect(n.first()).toContainText(t); }
  await page.locator('#catBody tr[data-catitem="4BT39G2"]').click(); // không treo: mở được chi tiết
  if (fold) {
    await expect(page.locator("#catBody .mkno").first()).toContainText("Không có thông tin chính thức từ hãng");
    await page.locator("#catBody details.nccfold > summary").first().click();
  } else await expect(page.locator("#catBody details.nccfold")).toHaveCount(0); // chưa biết NCC nào là hãng: hiện như trước
  await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).toBeVisible();
  await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).not.toContainText("bản chuẩn");
  await expect(page.locator("#catBody .chip", { hasText: "bản chuẩn" })).toHaveCount(0);
  if (!noNote) await expect(page.locator("#catBody .note").first()).toContainText([].concat(note)[0]);
}
const open = async (page) => { await page.goto("/#dong-co"); await ready(page); };

// ---------- 1. /api/specstd lỗi: 500 / 401 / 403 / mạng / JSON hỏng đều tới màn thành "shim ném" ----------
for (const status of [500, 502, 401, 403]) {
  test.describe(`nhóm tải lỗi HTTP ${status}`, () => {
    test.use({ patch: { specstd: STD, specstdFailCalls: [0, 1, 2, 3, 4], specstdFailStatus: status } });
    test("đường cũ + dòng lý do 'không tải được bản chuẩn', dặn tải lại trang", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      await oldPath(page, { note: [LOAD_NOTE, `(máy chủ trả ${status})`, "tải lại trang để thử lại"] });
      await expect(page.locator("#catBody .note").first()).not.toContainText("lỗi mạng hoặc phiên đăng nhập"); // không đoán nguyên nhân
      expect((await calls(page)).length).toBe(N_ENG);
    });
  });
}
test.describe("không có bản chuẩn nào (mạng đứt / JSON hỏng: shim ném không kèm mã, fake-shim không đặt patch.specstd)", () => {
  test("đường cũ + dòng lý do, KHÔNG in mã HTTP và không đoán nguyên nhân", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await oldPath(page, { note: LOAD_NOTE });
    await expect(page.locator("#catBody .note").first()).not.toContainText("máy chủ trả");
    await expect(page.locator("#catBody .note").first()).not.toContainText("lỗi mạng hoặc phiên đăng nhập");
  });
});

// ---------- 1b. quá hạn: yêu cầu treo, shim.js ném { timeout: true } sau 30 s (fake-shim mô phỏng; hạn thật: shim-specstd.test.mjs) ----------
const TIMEOUT_NOTE = ["Tải bản chuẩn quá 30 giây chưa xong", "tải lại trang để thử lại"];
const notLoadNote = async (page) => { const n = page.locator("#catBody .note").first(); await expect(n).not.toContainText(LOAD_NOTE); await expect(n).not.toContainText(STAMP_NOTE); };
for (const [name, patch, nCalls, nMeta] of [
  ["nhóm tải treo", { specstd: STD, specstdHang: true }, N_ENG, ["full"]],
  ["đọc dấu đầy đủ treo", { specstd: STD, specstdMetaHang: true }, 0, ["full"]],
  ["băm mã đọc treo", { specstd: STD, readersHang: true }, 0, ["full"]],
  ["đọc lại phần đầu của dấu treo", { specstd: STD, specstdHeadHang: true }, N_ENG, ["full", "head"]],
]) {
  test.describe(`quá hạn: ${name}`, () => {
    test.use({ patch });
    test("đường cũ dùng được, có dòng lý do quá hạn (riêng, không là 'không tải được' / 'không đọc được dấu')", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      // Bộ lọc theo thông số vẫn chạy khi bản chuẩn quá hạn (tab Động cơ không còn ô "Thông số", dong-co-loc-gon: dùng ô Xi lanh).
      await page.locator("#catCyl").selectOption({ index: 1 });
      await page.locator("#catCyl").selectOption({ index: 0 });
      await oldPath(page, { note: TIMEOUT_NOTE });
      await notLoadNote(page);
      expect((await calls(page)).length).toBe(nCalls);
      expect(await page.evaluate(() => window.__gb.specstdMeta)).toEqual(nMeta);
    });
  });
}

// ---------- 1c. mảng rỗng ----------
// Tải XONG: đã gọi cả ba nhóm và đã đọc lại phần đầu của dấu (bước cuối của specStdOf), rồi chờ trang vẽ lại.
const loaded = async (page) => { await expect.poll(async () => (await page.evaluate(() => window.__gb.specstdMeta || [])).join(), { timeout: 60000 }).toBe("full,head"); await page.waitForTimeout(300); };
test.describe("bản chuẩn là mảng rỗng (dấu khớp)", () => {
  test.use({ patch: { specstd: { engine: [] } } });
  test("mọi model giữ đường cũ, không nhãn bản chuẩn, không dòng cập nhật (cùng dấu, model không có số: quyết định chủ dự án)", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await loaded(page); // đã tải xong cả ba nhóm + đọc lại dấu (không lỗi: lỗi thì có dòng lý do) rồi mới khẳng định
    expect((await calls(page)).length).toBe(N_ENG);
    // Chốt an toàn (soát #1704, man-dong-co-3): danh sách NCC hãng rỗng = chưa biết NCC hãng → KHÔNG nói "Không có thông tin
    // chính thức từ hãng"; hiện như trước kèm câu "Chưa tách được…".
    await oldPath(page, { noNote: true });
    await expect(page.locator("#catBody .mkno")).toHaveCount(0);
    await expect(page.locator("#catBody")).not.toContainText("Không có thông tin chính thức từ hãng");
    await expect(page.locator("#catBody")).toContainText("Chưa tách được số của hãng khỏi số nhà cung cấp");
  });
});

// ---------- 1d. lỗi ném SAU khi tải xong (dòng null trong dữ liệu) ----------
test.describe("dữ liệu tải xong nhưng có dòng null", () => {
  test.use({ patch: { specstd: { engine: [...STD.engine, null] } } });
  test("màn không vỡ, đường cũ, dòng lý do 'đã tải nhưng không đọc được' (không nói là lỗi mạng / máy chủ / dấu)", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await expect(page.locator("#catList .note")).toHaveCount(1, { timeout: 60000 }); // lỗi xảy ra sau khi tải xong nhóm
    expect((await calls(page)).length).toBe(N_ENG);
    expect(await page.evaluate(() => window.__gb.specstdMeta)).toEqual(["full", "head"]); // đã đọc lại dấu; lỗi nằm ở bước dựng bảng từ dữ liệu đã tải
    await oldPath(page, { note: ["Bản chuẩn đã tải về nhưng không đọc được", "tải lại trang để thử lại"] });
    await expect(page.locator("#catBody .note").first()).not.toContainText("Không tải được");
    await notLoadNote(page);
    await expect(page.locator("#catBody .note").first()).not.toContainText("máy chủ");
  });
});

// ---------- 2. dấu phiên bản: các dạng thân lạ + NCC đổi / ahead ----------
// `head`: phần đầu khớp thân (không phải ca "dấu đổi giữa chừng"). Với dấu {} thì phần đầu là dạng API THẬT trả (api/specstd.js
// ?meta=head: { state: null, at: null, commit: null } khi dòng dấu thiếu trường), không phải {}.
const STAMP_RAW = [
  ["dấu là chuỗi", "oops", {}, "Chưa có bản chuẩn."],
  ["dấu là mảng", [], {}, "Chưa có bản chuẩn."],
  ["dấu là {} (không suppliers), phần đầu như API thật", {}, { state: null, at: null, commit: null }, "Bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong"],
];
for (const [name, raw, head, note] of STAMP_RAW) {
  test.describe(`dấu lạ: ${name}`, () => {
    test.use({ patch: { specstd: STD, specstdMetaRaw: raw, specstdHeadRaw: head } });
    test("đường cũ, lý do đúng (không dùng bản chuẩn), không lỗi console", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      await oldPath(page, { note });
    });
  });
}
test.describe("đọc lại phần đầu của dấu trả null (dấu biến mất giữa lúc tải)", () => {
  test.use({ patch: { specstd: STD, specstdHeadRaw: null } });
  test("coi như dấu đổi giữa chừng: đường cũ + 'đang được đăng lại'", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await oldPath(page, { note: "Bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong" });
  });
});
const supIds = Object.keys(SEED.colls.supplier || {});
test.describe("NCC đổi sau lần đăng (updated_at khác dấu)", () => {
  test.use({ patch: { specstd: STD, specstdMeta: { v: 1, state: "done", at: "t", readers: { "web/catalog.js": "auto" }, ahead: [], suppliers: Object.fromEntries(supIds.map((id) => [id, { u: "2000-01-01T00:00:00.000Z" }])) } } });
  test("đường cũ + câu nêu số nhà cung cấp lệch", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await oldPath(page, { note: ["Có nhà cung cấp vừa sửa trên web, bản chuẩn chưa tính tới", "nhà cung cấp)."] });
  });
});
test.describe("NCC nằm trong `ahead` của dấu (web khác git đã dựng bản chuẩn)", () => {
  test.use({ patch: { specstd: STD, specstdMeta: { v: 1, state: "done", at: "t", readers: { "web/catalog.js": "auto" }, ahead: [{ id: supIds[0] }], suppliers: "auto" } } });
  test("đường cũ + câu 'nhà cung cấp vừa sửa' với đúng 1 NCC", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await oldPath(page, { note: "Có nhà cung cấp vừa sửa trên web, bản chuẩn chưa tính tới (1 nhà cung cấp)." });
  });
});
test.describe("dấu chưa đọc được (401 khi đọc dấu)", () => {
  test.use({ patch: { specstd: STD, specstdMeta: "fail" } });
  test("lý do là 'không đọc được dấu', KHÔNG phải 'không tải được bản chuẩn'", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await oldPath(page, { note: STAMP_NOTE });
    await expect(page.locator("#catBody .note").first()).not.toContainText(LOAD_NOTE);
    expect((await calls(page)).length).toBe(0); // chưa có dấu thì không tải nhóm
  });
});

// ---------- 3. model / trường trong bản chuẩn ----------
test.describe("doc có nhưng thiếu trường đang xem (cùng dấu)", () => {
  // 4BT39G2 chỉ có số xi lanh: nhóm nén / dung tích không có số → RIÊNG hai nhóm đó giữ đường cũ, xi lanh theo bản chuẩn.
  test.use({ patch: { specstd: { engine: [doc("4BT39G2", "4BT3.9G2", "Cummins", { cylinders: [{ value: 4, suppliers: 2 }, { value: 6, suppliers: 2 }] })] } } });
  test("nhóm thiếu trường giữ chữ cũ, nhóm có trường theo bản chuẩn, không dòng cập nhật, không nhãn sai ở nhóm cũ", async ({ page }) => {
    test.setTimeout(120000);
    await open(page);
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4 / 6");
    await expect(page.locator("#catList .note")).toHaveCount(0);
    await page.locator('#catBody tr[data-catitem="4BT39G2"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).toContainText("bản chuẩn");
    // Nhóm không có số trong bản chuẩn giữ đường cũ, KHÔNG gắn nhãn "bản chuẩn". Thực tế của model này (seed): tỉ số nén không có
    // số ở đường cũ nên nhóm không hiện; dung tích hiện theo đường cũ (một dòng "Dung tích xi lanh", không nhãn).
    await expect(page.locator("#catBody dt", { hasText: "Tỉ số nén" })).toHaveCount(0);
    const disp = page.locator("#catBody dt", { hasText: "Dung tích xi lanh" });
    await expect(disp).toHaveCount(1);
    await expect(disp).not.toContainText("bản chuẩn");
  });
});

// ---------- 4. tải một phần ----------
for (const [name, failCalls, nMeta] of [["nhóm 1 lỗi, 2 nhóm 200", [0], ["full"]], ["nhóm 2 lỗi", [1], ["full"]], ["nhóm 3 lỗi", [2], ["full"]], ["nhóm 4 (tốc độ) lỗi", [3], ["full"]], ["nhóm cuối (công suất) lỗi", [4], ["full"]]]) {
  test.describe(`tải một phần: ${name}`, () => {
    test.use({ patch: { specstd: STD, specstdFailCalls: failCalls } });
    test("không trộn: MỌI model theo đường cũ (kể cả nhóm tải được), có dòng lý do; không đọc lại phần đầu dấu", async ({ page }) => {
      test.setTimeout(120000);
      await open(page);
      await oldPath(page, { note: LOAD_NOTE });
      expect((await calls(page)).length).toBe(N_ENG); // mọi nhóm đã gọi song song
      expect(await page.evaluate(() => window.__gb.specstdMeta)).toEqual(nMeta);
      // Nhóm nén / dung tích (đã tải được ở ca nhóm 1 lỗi) cũng không lộ ra từ bản chuẩn.
      await expect(page.locator("#catBody dd", { hasText: "nhà cung cấp)" })).toHaveCount(0);
    });
  });
}
test.describe("tải một phần rồi tải lại trang", () => {
  test("lần mở sau (tải lại trang) thử lại và hiện bản chuẩn; trong cùng lần mở thì KHÔNG tự thử lại", async ({ page }) => {
    test.setTimeout(180000);
    // Lần đầu: nhóm 2 lỗi; sau tải lại: không lỗi. Cờ ở localStorage (cùng origin, sống qua tải lại).
    await page.addInitScript((std) => {
      const first = !localStorage.getItem("gb:spec-retry");
      localStorage.setItem("gb:spec-retry", "1");
      window.__gbPatch = { specstd: std, ...(first ? { specstdFailCalls: [1] } : {}) };
    }, STD);
    await open(page);
    await oldPath(page, { note: LOAD_NOTE });
    // Chuyển màn đi rồi về trong cùng lần mở: không gọi lại.
    await page.goto("/#nha-cung-cap"); await page.goto("/#dong-co");
    await page.waitForTimeout(500);
    expect((await calls(page)).length).toBe(N_ENG);
    await page.reload();
    await ready(page);
    await expect(cell(page, "4BT39G2")).toContainText("Số xi lanh: 4 / 6");
    await expect(page.locator("#catList .note")).toHaveCount(0);
    await page.locator('#catBody tr[data-catitem="4BT39G2"]').click();
    await expect(page.locator("#catBody dt", { hasText: "Số xi lanh" })).toContainText("bản chuẩn");
  });
});

// ---------- Đầu phát: định mức theo điện áp (man-thong-so-dau-phat) ----------
// Lỗi tải / quá hạn / dấu lệch: màn đầu phát giữ đường cũ (không bảng định mức, không nhãn "bản chuẩn"), có dòng lý do, mở chi tiết được.
const ALT = { alternator: [{ id: "alternator:TGI184S16", key: "TGI184S16", hash: "a1", model: "TGI184S16", make: null,
  fields: { ratings: [{ value: { voltage: 380, connection: null, phases: 3, hz: 50, duty: "continuous", insulation_rise: "125/40°C", kva: 400, kw: 320, efficiency_pct: null }, suppliers: 2 }] } }] };
const altOld = async (page, note) => {
  await page.goto("/#dau-phat");
  await expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
  await expect(page.locator("#catList .note")).toContainText(note);
  await page.locator('#catBody tr[data-catitem="TGI184S16"]').click();
  await expect(page.locator("#catBody dt", { hasText: "Cấp bảo vệ" })).toBeVisible();
  await expect(page.locator("#catBody dt", { hasText: "Định mức theo điện áp" })).toHaveCount(0);
  await expect(page.locator("#catBody .chip", { hasText: "bản chuẩn" })).toHaveCount(0);
};
test.describe("đầu phát: tải lỗi HTTP 500", () => {
  test.use({ patch: { specstd: ALT, specstdFailCalls: [0] } });
  test("đường cũ + dòng lý do", async ({ page }) => { test.setTimeout(120000); await altOld(page, LOAD_NOTE); });
});
test.describe("đầu phát: quá hạn", () => {
  test.use({ patch: { specstd: ALT, specstdHang: true } });
  test("đường cũ + câu quá 30 giây", async ({ page }) => { test.setTimeout(120000); await altOld(page, "Tải bản chuẩn quá 30 giây chưa xong"); });
});
test.describe("đầu phát: dấu đang writing", () => {
  test.use({ patch: { specstd: ALT, specstdMeta: { v: 1, state: "writing", at: "t", readers: { "web/catalog.js": "a" }, ahead: [], suppliers: "auto" }, readers: { "web/catalog.js": "a" } } });
  test("đường cũ + câu dấu", async ({ page }) => { test.setTimeout(120000); await altOld(page, "đang được đăng lại"); });
});
