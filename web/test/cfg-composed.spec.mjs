// Thẻ cấu hình của lượt cờ GENBID_COMPOSED (goi-y-8-cau-hinh PR 4, đặc tả 3(e)): chip loại ("NCC chào trọn bộ" / "Cấu hình ghép" /
// "Tìm trên internet" / "Thiếu …"), dòng "Lệch HSMT", không in tóm tắt / ghi chú danh sách, nhãn "BĐK thấp hơn đủ" (`lowCtl`), "NCC X chào, cần hỏi"
// (`askBy`), "Không đạt theo tờ hãng" (`sheetBelow`, check `altSheet`). Kết quả cũ (không ghi chú "Danh sách …", không trường mới): như trước.
import { test, expect, SEED, RICH, openApp, openTab } from "./fixtures.mjs";

const cm = SEED.colls.configmatch[RICH];
const NEW = ".cfgkind, .cfgdev, .cfglow, .cfgask, .cfgsheet, .cfgsheetchk";

test("kết quả cũ: không chip loại, không dòng Lệch HSMT, không nhãn mới", async ({ page }) => {
  await openApp(page, "#goi/" + RICH);
  await openTab(page, "config");
  await expect(page.locator("#dbody .cfgcard").first()).toBeVisible();
  await expect(page.locator(`#dbody :is(${NEW})`)).toHaveCount(0);
});

test.describe("lượt cờ bật", () => {
  const [c0, c1] = cm.result.configs;
  const cat = (model, supplierId = "ncc-a") => ({ model, src: { kind: "catalog", supplierId, n: 1, line: model } });
  const web = { kind: "internet", url: "https://x.example/a", file: "web/1.txt" };
  const bad = { item: "Công suất đầu phát", requirement: "≥ 100 kVA", status: "not_met", part: "alternator" };
  const whole = { ...c0, rank: 1, engine: cat("E-TRON"), alternator: cat("A-TRON"),
    controller: { ...cat("DSE8610 MKII"), lowCtl: { model: "DSE7320 MKII", by: [], fromMaker: true },
      offerNote: "Có bộ điều khiển thấp hơn đủ mọi chức năng truyền thông HSMT nêu: DSE7320 MKII (theo tài liệu hãng, NCC chưa chào); cần xác nhận." },
    checks: [...(c0.checks || []), { item: "Độ ồn", requirement: "≤ 75 dB", status: "not_met", part: "genset" }] };
  const composed = { ...c1, rank: 2, composed: true, composedId: "G1", engine: cat("E-GHEP"), alternator: { model: "A-HANG", src: { kind: "maker", supplierId: "leroy", n: 1001 }, fromMaker: true },
    controller: { ...cat("DSE4520 MKII", "ncc-ip"), src: { kind: "controller", supplierId: "ncc-ip", line: "DSE4520 MKII" }, askBy: { supplierId: "ncc-ip", model: "DSE4520 MKII" } },
    checks: (c1.checks || []).filter((x) => x.status !== "not_met") };
  const internet = { ...c1, rank: 3, engine: { model: "E-WEB", src: web }, alternator: { model: "A-WEB", src: web,
    sheetBelow: { kva: 100, max: 90, label: "400 V 50 Hz", why: "tờ hãng ghi 90 kVA < 100 kVA cần", lines: [], src: { supplierId: "leroy", n: 1002 } } },
    // Soát #1391 N2 (ca 592658 / 595853): cấu hình internet không có BĐK.
    controller: undefined,
    checks: [{ ...bad, offered: "A-WEB: 90 kVA", byCode: true, rule: "dau-phat-to-hang", altSheet: true, note: "Không đạt theo tờ hãng" }] };
  const lack = { ...c1, rank: 4, engine: cat("E-THIEU"), alternator: cat("A-THIEU"), controller: undefined, checks: [] };
  const notes = ["Ghi chú cũ giữ nguyên.",
    "Danh sách 4 cấu hình: 1 NCC chào trọn bộ, 1 cấu hình ghép (code ghép, hoặc có bộ phận theo tài liệu hãng), 1 cấu hình tìm trên internet, 1 cấu hình thiếu đầu phát / bộ điều khiển.",
    "Không có model NCC nào đạt mọi yêu cầu bắt buộc: mọi cấu hình NCC chào trọn bộ đều có điểm không đạt; xem cấu hình ghép."];
  const doc = { ...cm, result: { ...cm.result, summary: "Tóm tắt của agent (BỊA).", notes, configs: [whole, composed, internet, lack] } };
  test.use({ patch: { colls: { configmatch: { [RICH]: doc } } } });

  test("chip loại, Lệch HSMT, không tóm tắt / ghi chú danh sách, nhãn lowCtl / askBy / tờ hãng", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "config");
    const cards = page.locator("#dbody .cfgcard");
    await expect(cards).toHaveCount(4);
    await expect(cards.nth(0).locator("summary .cfgkind")).toHaveText("NCC chào trọn bộ");
    await expect(cards.nth(0).locator("summary .cfgkind")).toHaveClass(/\bok\b/);
    await expect(cards.nth(1).locator("summary .cfgkind")).toHaveText("Cấu hình ghép");
    await expect(cards.nth(1).locator("summary .cfgkind")).toHaveClass(/\bwarn\b/);
    await expect(cards.nth(2).locator("summary .cfgkind")).toHaveText("Tìm trên internet");
    await expect(cards.nth(3).locator("summary .cfgkind")).toHaveText("Thiếu bộ điều khiển");
    // Soát #1391 N2: chip loại không che bộ phận thiếu; thẻ đủ bộ phận không có chip "Thiếu …".
    await expect(cards.nth(2).locator("summary .cfgmiss")).toHaveText("Thiếu bộ điều khiển");
    await expect(cards.nth(0).locator("summary .cfgmiss")).toHaveCount(0);
    await expect(cards.nth(1).locator("summary .cfgmiss")).toHaveCount(0);
    // Lệch HSMT: mọi mục không đạt, chỉ thẻ có.
    await expect(cards.nth(0).locator(".cfgdev")).toContainText("Lệch HSMT:");
    await expect(cards.nth(0).locator(".cfgdev")).toContainText("Độ ồn");
    await expect(cards.nth(1).locator(".cfgdev")).toHaveCount(0);
    for (const i of [1, 2, 3]) await cards.nth(i).evaluate((d) => { d.open = true; });
    await expect(cards.nth(2).locator(".cfgdev")).toHaveText("Lệch HSMT: Công suất đầu phát");
    // lowCtl: nhãn riêng + câu offerNote.
    await expect(cards.nth(0).locator(".cfglow")).toHaveText("BĐK thấp hơn đủ: DSE7320 MKII");
    await expect(cards.nth(0).locator(".cfgalt", { has: page.locator(".cfglow") })).toContainText("NCC chưa chào");
    // Soát #1391 N3: chip đã nói model + NCC chào / chưa chào, câu offerNote không lặp lại.
    const lowBox = cards.nth(0).locator(".cfgalt", { has: page.locator(".cfglow") });
    await expect(lowBox).toContainText("Cần xác nhận.");
    await expect(lowBox).not.toContainText("Có bộ điều khiển thấp hơn đủ");
    expect((await lowBox.innerText()).split("DSE7320 MKII").length - 1).toBe(1);
    expect((await lowBox.innerText()).split("NCC chưa chào").length - 1).toBe(1);
    // askBy.
    await expect(cards.nth(1).locator(".cfgblk", { hasText: "Bộ điều khiển:" }).first().locator(".cfgask")).toHaveText("NCC ncc-ip chào, cần hỏi");
    // Đầu phát dưới mức theo tờ hãng: chip ở dòng đầu phát + chip ở ô kết quả của check.
    await expect(cards.nth(2).locator(".cfgblk", { hasText: "Đầu phát:" }).first().locator(".cfgsheet")).toHaveText("Không đạt theo tờ hãng");
    await expect(cards.nth(2).locator(".cfgsheet")).toHaveAttribute("title", "tờ hãng ghi 90 kVA < 100 kVA cần");
    await expect(cards.nth(2).locator(".cfgsheetchk")).toHaveText("theo tờ hãng");
    // Khoa 13/12/2026: không in tóm tắt và hai ghi chú danh sách ở đâu cả; ghi chú khác vẫn ở dưới.
    for (const s of ["Tóm tắt của agent (BỊA)", "Không có model NCC nào đạt", "Danh sách 4 cấu hình"]) await expect(page.locator("#dbody")).not.toContainText(s);
    const tail = page.locator("#dbody .note", { hasText: "Lưu ý về độ tin cậy" });
    await expect(tail).toContainText("Ghi chú cũ giữ nguyên.");
  });
});

// PR 3d (web): `alternator.altFill` = đầu phát ghép cho dòng NCC không ghi đầu phát. Nhãn ALT_FILL_LABEL, nguồn, kVA ở cột tờ, số sau suy giảm;
// không tính "NCC chào trọn bộ"; cấu hình không có altFill như trước.
test.describe("đầu phát ghép (altFill)", () => {
  const [c0, c1] = cm.result.configs;
  const LABEL = "Đầu phát ghép, NCC chưa ghi trên dòng chào";
  const cat = (model, supplierId = "ncc-a") => ({ model, src: { kind: "catalog", supplierId, n: 1, line: model } });
  const sheet = { supplierId: "leroy", n: 1001, label: "400 V 50 Hz", kva: 110, derated: 99, derate: 0.9, lines: [] };
  const viaMaker = { ...c0, rank: 1, engine: cat("E-1"), controller: cat("DSE7320 MKII"),
    alternator: { model: "A-HANG", src: { kind: "maker", supplierId: "leroy", n: 1001 }, fromMaker: true, label: LABEL, altFill: { kind: "maker", supplierId: "leroy", n: 1001, sheet } } };
  const viaCat = { ...c1, rank: 2, engine: cat("E-2"), controller: cat("DSE7320 MKII"),
    alternator: { model: "A-NCC2", src: { kind: "catalog", supplierId: "ncc-b", n: 2, line: "A-NCC2" }, label: LABEL,
      altFill: { kind: "catalog", supplierId: "ncc-b", n: 2, line: "A-NCC2", sheet: { supplierId: "leroy", n: 1002, label: "400 V 50 Hz", kva: 105, lines: [] } } } };
  const plain = { ...c1, rank: 3, engine: cat("E-3"), alternator: cat("A-3"), controller: cat("C-3") };
  const doc = { ...cm, result: { ...cm.result, notes: ["Danh sách 3 cấu hình: 1 NCC chào trọn bộ, 2 cấu hình ghép."], configs: [viaMaker, viaCat, plain] } };
  test.use({ patch: { colls: { configmatch: { [RICH]: doc } } } });

  test("nhãn, nguồn, kVA, suy giảm; không phải trọn bộ; cấu hình thường như cũ", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "config");
    const cards = page.locator("#dbody .cfgcard");
    await expect(cards).toHaveCount(3);
    for (const i of [0, 1, 2]) await cards.nth(i).evaluate((d) => { d.open = true; });
    for (const i of [0, 1]) await expect(cards.nth(i).locator("summary .cfgkind")).toHaveText("Cấu hình ghép");
    await expect(cards.nth(2).locator("summary .cfgkind")).toHaveText("NCC chào trọn bộ");
    const row0 = cards.nth(0).locator(".cfgblk", { hasText: "Đầu phát:" }).first();
    await expect(row0.locator(".cfgaltfill")).toHaveText(LABEL);
    await expect(row0.locator(".cfgaltsrc")).toContainText("datasheet hãng leroy [1001]");
    await expect(row0.locator(".cfgaltsrc")).toContainText("110 kVA ở cột 400 V 50 Hz");
    await expect(row0.locator(".cfgaltsrc")).toContainText("99 kVA sau suy giảm (hệ số 0.9)");
    const row1 = cards.nth(1).locator(".cfgblk", { hasText: "Đầu phát:" }).first();
    await expect(row1.locator(".cfgaltfill")).toHaveText(LABEL);
    await expect(row1.locator(".cfgaltsrc")).toContainText("NCC ncc-b chào [2]");
    await expect(row1.locator(".cfgaltsrc")).toContainText("tờ hãng leroy [1002]: 105 kVA ở cột 400 V 50 Hz");
    await expect(row1.locator(".cfgaltsrc")).not.toContainText("suy giảm");
    await expect(cards.nth(2).locator(".cfgaltfill, .cfgaltsrc")).toHaveCount(0);
  });
});

// ghep-dau-phat-bo-trong (điều phối 14/12/2026, IB2600626251 #6 / #7): cấu hình còn thiếu đầu phát / BĐK chỉ mang chip "Thiếu …", không
// "Cấu hình ghép", dù BĐK theo tài liệu hãng (dòng BĐK theo tài liệu hãng vẫn hiện) hay BĐK NCC dùng chưa rõ cho máy này (`used`);
// cấu hình ghép code dựng mà chưa có BĐK cũng vậy. Kết quả cũ đã lưu (chỉ thiếu bộ phận, không trường mới) hiện như vậy luôn.
test.describe("thiếu bộ phận không mang chip Cấu hình ghép", () => {
  const [c0, c1] = cm.result.configs;
  const cat = (model, supplierId = "ncc-a") => ({ model, src: { kind: "catalog", supplierId, n: 1, line: model } });
  const CTL_LABEL = "Bộ điều khiển chọn theo tài liệu hãng, NCC chưa chào";
  const makerCtl = { ...c0, rank: 1, engine: cat("4TNV98"), alternator: null,
    controller: { model: "DSE7320 MKII", make: "Deep Sea", src: { kind: "maker", supplierId: "deep-sea-electronics", n: 1001 }, fromMaker: true, label: CTL_LABEL } };
  const usedCtl = { ...c1, rank: 2, engine: cat("DP024CAP"), alternator: null,
    controller: { model: "DSE7320 MKII", make: "Deep Sea", src: { kind: "controller", supplierId: "ncc-a", n: 1067, line: "| Control module | Deepsea 7320" }, used: { by: "ncc-a", kind: "other", label: "NCC ncc-a có dùng DSE7320, chưa rõ cho máy này, cần hỏi" } } };
  const composedNoCtl = { ...c1, rank: 3, composed: true, composedId: "G1", engine: cat("E-GHEP"), alternator: { model: "A-HANG", src: { kind: "maker", supplierId: "leroy", n: 1001 }, fromMaker: true }, controller: undefined };
  const doc = { ...cm, result: { ...cm.result, notes: ["Danh sách 3 cấu hình: 0 NCC chào trọn bộ, 0 cấu hình ghép (code ghép, hoặc có bộ phận theo tài liệu hãng), 3 cấu hình thiếu đầu phát / bộ điều khiển."], configs: [makerCtl, usedCtl, composedNoCtl] } };
  test.use({ patch: { colls: { configmatch: { [RICH]: doc } } } });

  test("chỉ chip Thiếu …, không Cấu hình ghép; dòng BĐK theo tài liệu hãng giữ", async ({ page }) => {
    await openApp(page, "#goi/" + RICH);
    await openTab(page, "config");
    const cards = page.locator("#dbody .cfgcard");
    await expect(cards).toHaveCount(3);
    for (const i of [0, 1, 2]) await cards.nth(i).evaluate((d) => { d.open = true; });
    await expect(cards.nth(0).locator("summary .cfgkind")).toHaveText("Thiếu đầu phát");
    await expect(cards.nth(1).locator("summary .cfgkind")).toHaveText("Thiếu đầu phát");
    await expect(cards.nth(2).locator("summary .cfgkind")).toHaveText("Thiếu bộ điều khiển");
    await expect(page.locator("#dbody summary .cfgkind", { hasText: "Cấu hình ghép" })).toHaveCount(0);
    await expect(page.locator("#dbody summary .cfgmiss")).toHaveCount(0);
    const ctlRow = cards.nth(0).locator(".cfgblk", { hasText: "Bộ điều khiển:" }).first();
    await expect(ctlRow).toContainText("Tài liệu hãng");
    await expect(ctlRow).toContainText("NCC chưa chào");
    await expect(cards.nth(1).locator(".cfgused")).toHaveText("NCC có dùng, chưa rõ cho máy này");
  });
});
