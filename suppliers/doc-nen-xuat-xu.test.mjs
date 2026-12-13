// node --test suppliers/*.test.mjs — đọc tỉ số nén và nhóm xuất xứ (doc-nen-xuat-xu, soát #1627 / #1634, 13/12/2026; Khoa quyết
// 13/12/2026: không thoả tỉ số nén là KHÔNG ĐẠT, cấu hình không đạt bị bỏ khỏi danh sách nên đọc sót / đọc oan đều có hậu quả).
// Mọi dòng HSMT lấy nguyên văn từ bidhist (gói ghi bên cạnh).
// (1) comprLines đọc sót: dấu chấm cuối câu sau ":1.", dòng nhãn liệt kê (nhãn đầu không có số), "tỷ lệ nén", số không ":1", chữ
//     "lớn hơn hoặc bằng" / "không nhỏ hơn"; dòng không có số vẫn trống.
// (2) "tham khảo / tương đương" chỉ khi nói về chính tỉ số nén.
// (3) comprFit: số nguồn ít chữ số thập phân hơn ngưỡng mà ngưỡng nằm trong khoảng làm tròn → chưa rõ (null).
// (4) reqGroupOf: G7 / G20 + vùng / nước liệt kê cùng vế, "hoặc tương đương"; madeChecks / ctlMakeOk / altFillMakeOk theo đó.
import test from "node:test";
import assert from "node:assert/strict";
import { comprLines, comprReqOf, comprReqText, comprDecs, comprChecks, reqGroupOf, reqGroupHas, madeChecks, ctlMakeOk, altFillMakeOk } from "./config-bot.mjs";
import { codeOf } from "./reqcodes.mjs";
const STD = globalThis.GenbidSpecStd; // config-bot.mjs nạp web/spec-std.js
const C = globalThis.GenbidCatalog;

const kinds = (t) => comprLines(t).map((c) => `${c.kind}${c.strict ? "!" : ""}:${c.x}`);
const req = (t) => comprReqText(comprReqOf(comprLines(t)));

test("(1a) dấu chấm / phẩy cuối câu ngay sau số: vẫn đọc", () => {
  assert.deepEqual(kinds("Động cơ: Tỷ số nén (C): Tỷ số nén tối thiểu 16,0:1."), ["min:16"]); // IB2200038691
  assert.deepEqual(kinds("Máy phát điện dự phòng: Động cơ - tỷ số nén: Tỷ số nén 13.1:1."), ["exact:13.1"]); // IB2400202566
  assert.deepEqual(kinds("Mục I.1 - Tổ máy 1250kVA: Động cơ - tỉ số nén: Tỉ số nén 14.0:1."), ["exact:14"]); // IB2400029771
  assert.deepEqual(kinds("Phần I - Máy 2500 kVA: Động cơ - tốc độ, tỉ số nén: Tốc độ quay định mức 1500 vòng/phút; tốc độ giới hạn 1725 +/- 50 vòng/phút; tỉ số nén 14,5 : 1."), ["exact:14.5"]); // IB2500039578
  assert.deepEqual(kinds("Máy 12KVA: Động cơ - Dung tích, đường kính, hành trình xi lanh, tỉ số nén: Tổng dung tích xilanh ≤ 1,826 lít; đường kính xilanh ≤ 87 mm; hành trình xilanh ≥ 102,4 mm; tỉ số nén ≥ 20:1."), ["min:20"]); // IB2400453359
  // Số thập phân thật vẫn không bị cắt: "16,05" không phải 16,0 rồi dấu phẩy; "16.055" (ba số lẻ) không đọc như trước.
  assert.deepEqual(kinds("Tỷ số nén: ≥ 16,05:1."), ["min:16.05"]);
  assert.deepEqual(kinds("Tỷ số nén: ≥ 16.055:1"), []);
});

test("(1b) dòng nhãn liệt kê: nhãn đầu là nhãn của hàng, số ở lần nhãn sau", () => {
  assert.deepEqual(kinds("Tổ máy 12,5 kVA: Động cơ - xilanh, tỉ số nén, điều tốc: Số xilanh ≥ 3, thẳng hàng; tỉ số nén ≤ 17:1; điều tốc cơ khí, tự động theo phụ tải"), ["max:17"]); // IB2200053768
  assert.deepEqual(kinds("Động cơ: Kích thước xilanh, số xilanh, tỷ số nén: Đường kính xilanh > 87 mm; khoảng chạy piston > 92.4 mm; số xilanh 4; tỷ số nén > 22:1"), ["min!:22"]); // IB2200015404
  assert.deepEqual(kinds("Tổ máy 200 kVA: Động cơ - Tốc độ piston và tỉ số nén: Tốc độ piston 6,2 m/giây; tỉ số nén 17.2:1."), ["exact:17.2"]); // IB2300147913: 6,2 là tốc độ piston
  assert.deepEqual(kinds("Máy phát điện 300 kVA: Động cơ - tỷ số nén, dung tích: Tỷ số nén 16.8; dung tích xi lanh > 10.34 lít."), ["exact:16.8"]); // IB2400095756
  assert.deepEqual(kinds("Phần I - Máy 15kVA/16.5kVA 3 pha: Động cơ - kích thước xi lanh, tỷ số nén: Đường kính ≤ 88 mm; hành trình ≥ 100 mm; dung tích xi lanh ≤ 1.830 lít; tỷ số nén ≥ 20.1"), ["min:20.1"]); // IB2500084609
  assert.deepEqual(kinds("Tổ máy 2500kVA: Động cơ - công suất, tỉ số nén, dung tích: Công suất động cơ dự phòng > 2.145kWm; tỉ số nén > 14,5 : 1; dung tích xi lanh 60,2 lít (3673 in3); bộ điều tốc điện tử."), ["min!:14.5"]); // IB2400333932
  assert.deepEqual(kinds("Động cơ diesel: Dung tích xi lanh, tỷ số nén: Dung tích xi lanh <78 lít; tỷ số nén <15.5:1"), ["max!:15.5"]); // IB2500360231
  // Số xi lanh trước nhãn thứ hai vẫn không phải tỉ số nén (IB2300046231).
  assert.deepEqual(kinds("Số xilanh và tỷ số nén: 6 xilanh; tỷ số nén > 17.5:1"), ["min!:17.5"]);
  // Một dòng một số: nhãn của hàng và giá trị cùng dẫn tới một số thì chỉ một mục.
  assert.equal(comprLines("Động cơ - tỷ số nén, điều tốc: Tỷ số nén ≥ 17:1; điều tốc cơ khí").length, 1);
});

test("(1c) nhãn \"tỷ lệ nén\", \"18:01\", chữ \"lớn hơn hoặc bằng\" / \"không nhỏ hơn\"", () => {
  assert.deepEqual(kinds("Máy phát điện 600kVA: Động cơ - tỷ lệ nén: 15:1"), ["exact:15"]); // IB2300116009
  assert.deepEqual(kinds("Tổ máy phát điện - Động cơ: Tỉ lệ nén: 14.1:1"), ["exact:14.1"]); // IB2400027592
  assert.deepEqual(kinds("Hạng mục 1 - Máy phát điện: Động cơ - kích thước và khởi động: Hành trình piston (mm) 85x95; tỷ lệ nén 18:01; khởi động đề nổ"), ["exact:18"]); // IB2300255495
  assert.deepEqual(kinds("Máy phát điện 8,5 kVA: Động cơ - tỉ số nén: Lớn hơn hoặc bằng 18:1."), ["min:18"]); // IB2400121273
  assert.deepEqual(kinds("Động cơ: Tỷ số nén: Không nhỏ hơn 8.5:1."), ["min:8.5"]); // IB2300305914
  assert.equal(req("Động cơ: Tỷ số nén: Không nhỏ hơn 8.5:1."), "≥ 8,5:1");
  // Mã yêu cầu của agent: "tỷ lệ nén" là compression (không để code tự thêm một yêu cầu "Tỷ số nén" thứ hai).
  assert.equal(codeOf({ item: "Động cơ - tỷ lệ nén" }), "compression");
  assert.equal(codeOf({ item: "Tỷ lệ công suất" }), "other");
  // Chữ cùng nghĩa (không có trong bidhist hiện nay, khoá chiều): "lớn hơn" chặt, "không lớn hơn" / "không quá" là tối đa.
  assert.deepEqual(kinds("Tỷ số nén: lớn hơn 17:1"), ["min!:17"]);
  assert.deepEqual(kinds("Tỷ số nén: không lớn hơn 18:1"), ["max:18"]);
  assert.deepEqual(kinds("Tỷ số nén: không quá 18:1"), ["max:18"]);
  assert.deepEqual(kinds("Tỷ số nén: nhỏ hơn hoặc bằng 18:1"), ["max:18"]);
});

test("(1d) 12 gói không có số vẫn trống (\"nhà thầu nêu cụ thể\", OCR hỏng)", () => {
  for (const t of ["Động cơ: Số xy lanh, tỉ số nén, hành trình xi lanh: Nhà thầu khai báo",
    "Máy phát điện 750 kVA - Động cơ: hãng, model, số xi lanh, dung tích, đường kính x hành trình, tỷ số nén, dung tích dầu bôi trơn, dung tích nước làm mát: Nhà thầu ghi rõ các thông số này; HSMT không nêu giá trị cụ thể",
    "Tổ máy 40 kVA: Động cơ - số xy lanh, tỉ số nén, hành trình xilanh: Nhà thầu nêu cụ thể số xy lanh, tỉ số nén, hành trình xilanh; không quy định giá trị",
    "Động cơ: tỷ số nén: Giá trị đọc được là \"2321\" (bắt buộc), có thể do lỗi quét nên không xác định chính xác",
    "Tổ máy 80kVA/96kVA: Động cơ - tỉ số nén, hành trình xilanh: Nhà thầu nêu cụ thể",
    "Động cơ - Tỷ số nén: Có yêu cầu mức tối thiểu, bản đọc được ghi \">202\" nên chưa chắc chắn về giá trị.",
    "Thông số không cơ bản - Động cơ: Mã hiệu, dung tích xi lanh, dung tích dầu bôi trơn, tỉ số nén: Nhà thầu khai báo"]) assert.deepEqual(kinds(t), [], t);
});

test("(2) \"tham khảo / tương đương\" chỉ khi nói về chính tỉ số nén", () => {
  // Dòng kề nói "hoặc tương đương" về aptomat / bơm / tiêu chuẩn / đầu phát: không phải tham khảo.
  assert.deepEqual(kinds("Máy 20 kVA 3 pha: Động cơ - loại và thông số: Diesel, 4 kỳ; 4 xilanh thẳng hàng; tỷ số nén ≥ 18.9:1\nMáy 20 kVA 3 pha: Aptomat đầu ra: Aptomat 3 pha/ 3 cực, hãng Mitsubishi, Fuji, LS hoặc tương đương"), ["min:18.9"]); // IB2300046353
  assert.deepEqual(kinds("Máy phát điện 625 kVA: Động cơ - tỷ số nén: ≥ 14,6 : 1\nMáy phát điện 625 kVA: Động cơ - bơm nhiên liệu/kiểu điều tốc: Bơm cao áp phun trực tiếp / điều tốc điện tử (hoặc tương đương)"), ["min:14.6"]); // IB2300022940
  assert.deepEqual(kinds("Tổ máy 160 kVA: Kích thước, trọng lượng (có vỏ): 3800 mm x 1200 mm x 2255 mm; 2575 kg (+ dầu bôi trơn). Chỉ mang tính tham khảo theo Ghi chú.\nTổ máy 160 kVA: Động cơ - xi lanh: 6 xy lanh xếp thẳng hàng; dung tích 8.071 L; đường kính xi lanh 111 x 139 mm; tỉ số nén 16.7:1"), ["exact:16.7"]); // IB2400602840
  // Cùng dòng nhưng "hoặc tương đương" là của thương hiệu / xuất xứ (vế khác): không phải tham khảo.
  assert.deepEqual(kinds("Máy 30 KVA - Động cơ: Thương hiệu, loại, xilanh: Thương hiệu EU hoặc G7 hoặc tương đương, xuất xứ nhà thầu đề xuất; dung tích ≥ 2,3 lít; tỉ số nén ≥ 17.5:1; ≥ 4 xilanh thẳng hàng."), ["min:17.5"]); // IB2200062073
  assert.deepEqual(kinds("Phần 2 - Máy 150 kVA: Động cơ: Động cơ Diesel 4 thì; xuất xứ và thương hiệu lắp ráp thuộc các nước G7 hoặc tương đương; tỉ số nén ≤ 18.0:1; dầu diesel cấp 2."), ["max:18"]); // IB2300190927
  // Của chính tỉ số nén: vẫn tham khảo.
  assert.deepEqual(kinds("Động cơ: Tỷ số nén: Tương đương 14.6:1"), ["ref:14.6"]); // IB2500432527
  assert.deepEqual(kinds("Máy phát điện 200 kVA: Động cơ (hãng, thông số tham khảo): Hãng Cummins (hoặc tương đương); thông số tham khảo: công suất liên tục 183kW; tỉ số nén 16.0:1; điều chỉnh tốc độ điện tử"), ["ref:16"]); // IB2200070865
  assert.deepEqual(kinds("Máy phát điện 400 kVA: Động cơ - số xi lanh, tỉ số nén, điều chỉnh tốc độ: 6 xi lanh; tỉ số nén 17.0:1; điều chỉnh tốc độ điện tử (thông số tham khảo)."), ["ref:17"]); // IB2400258097
  assert.deepEqual(kinds("- Động cơ: hãng Cummins (hoặc tương | đương) có các thông số kỹ thuật ( tham khảo) như sau: | Số xi lanh: 6 L; Tỉ số nén: 16.0:1"), ["ref:16"]);
  // Ô bảng gói dòng: dòng dưới chỉ là ghi chú tham khảo.
  assert.deepEqual(kinds("| Tỷ số nén | 17:1\n| (tham khảo)"), ["ref:17"]);
  assert.deepEqual(kinds("| Tỷ số nén | 17:1 (hoặc tương đương)"), ["ref:17"]);
});

test("(3) comprFit: số nguồn ít chữ số thập phân hơn ngưỡng, ngưỡng trong khoảng làm tròn → chưa rõ", () => {
  const fit = STD.comprFit, v = STD.comprVerdictOf;
  // Năm dạng soát nêu (26 hàng / 6 lượt).
  assert.equal(fit(17, { kind: "min", lo: 17.3 }), null);
  assert.equal(fit(16, { kind: "min", lo: 16.3, strict: true }), null);
  assert.equal(fit(16, { kind: "min", lo: 16.3 }), null);
  assert.equal(fit(18, { kind: "min", lo: 18.2 }), null);
  assert.equal(fit(19, { kind: "max", hi: 18.5 }), null);
  assert.equal(v([17, 17], { kind: "min", lo: 17.3 }), "unclear");
  // Ngoài khoảng làm tròn: vẫn không thoả.
  assert.equal(fit(17, { kind: "min", lo: 17.5 }), false);
  assert.equal(fit(16, { kind: "min", lo: 17 }), false);
  assert.equal(fit(19, { kind: "max", hi: 18.5, strict: true }), false);
  assert.equal(fit(19, { kind: "max", hi: 18.4 }), false);
  assert.equal(fit(17.2, { kind: "min", lo: 17.3 }), false);
  assert.equal(fit(16, { kind: "band", lo: 16.3, hi: 18 }), null);
  assert.equal(fit(15, { kind: "band", lo: 16.3, hi: 18 }), false);
  // Phần coi là đạt giữ luật làm tròn 20/11; số trơ giữ (17 ↔ 17,3 khác).
  assert.equal(fit(13.9, { kind: "min", lo: 14 }), true);
  assert.equal(fit(17, { kind: "min", lo: 17 }), true);
  assert.equal(fit(17, { kind: "exact", x: 17.3 }), false);
  assert.equal(fit(17.4, { kind: "min", lo: 17.3 }), true);
  // Chỉ số NGUYÊN như nguồn viết: "17.0:1" có một chữ số lẻ (d = 1) nên ≥ 17,3 là không thoả.
  assert.deepEqual(["17:1", "17.0:1", "17 : 1", "16,85", "17.0：1", "18:01"].map(comprDecs), [0, 1, 0, 2, 1, 0]);
  assert.equal(fit(17, { kind: "min", lo: 17.3 }, 1), false);
  assert.equal(fit(17, { kind: "min", lo: 17.3 }, 0), null);
  assert.equal(v([17, 17], { kind: "min", lo: 17.3 }, [1, 1]), "not_met");
  assert.equal(v([17, 17], { kind: "min", lo: 17.3 }, [1, 0]), "unclear");
});

test("(3b) comprChecks: nguồn \"17:1\" → chưa rõ, nguồn \"17.0:1\" → không đạt với ≥ 17,3", () => {
  const F = (value, supplierId) => ({ key: "compr", value, supplierId, n: 101, line: `| Compression ratio | ${value}` });
  const R = [{ code: "compression", item: "Tỷ số nén", requirement: "≥ 17,3:1", quote: "tỷ số nén ≥ 17.3:1", part: "engine", level: "core", byCode: true, comprAuto: true }];
  const run = (facts) => comprChecks({ rank: 1, engine: { model: "WP10D264E200" }, checks: [] }, R, facts, { comprReq: { kind: "min", lo: 17.3, strict: false } }).checks[0].status;
  assert.equal(run([F("17:1", "a")]), "unclear");
  assert.equal(run([F("17.0:1", "a")]), "not_met");
  assert.equal(run([F("17:1", "a"), F("17.0:1", "b")]), "unclear");
  assert.equal(run([F("17.5:1", "a")]), "met");
});

test("(4a) reqGroupOf: vùng / nước liệt kê cùng G7 / G20, \"hoặc tương đương\"", () => {
  const g = (t) => { const r = reqGroupOf(t); return r && [r.grp, r.open, r.label]; };
  assert.deepEqual(g("- Xuất xứ: G7/ASIA hoặc tương đương"), ["g7", true, "G7 / ASIA (hoặc tương đương)"]); // IB2600594596
  assert.deepEqual(g("- Xuất xứ: G7/ASIA"), ["g7", false, "G7 / ASIA"]);
  assert.deepEqual(g("Máy 250 kVA: Động cơ Diesel - Nước sản xuất: ASIAN/EU/G7 hoặc tương đương."), ["g7eu", true, "G7 / EU / ASIA (hoặc tương đương)"]); // IB2400111485
  assert.deepEqual(g("Phần A - Máy 1 pha: … sản xuất từ năm 2024 trở lại đây tại EU, G7, ASEAN hoặc tương đương"), ["g7eu", true, "G7 / EU / ASEAN (hoặc tương đương)"]); // IB2400514548
  assert.deepEqual(g("Xuất xứ: G7, EU, Ấn độ, Singapore, Hàn Quốc."), ["g7eu", false, "G7 / EU / Hàn Quốc / Ấn Độ / Singapore"]); // IB2400285076
  assert.deepEqual(g("Tổ máy phát điện: Xuất xứ: Hàng hóa có xuất xứ thuộc nhóm nước EU, G7 hoặc Việt Nam"), ["g7eu", false, "G7 / EU / Việt Nam"]); // IB2400191578
  assert.deepEqual(g("Động cơ: Thương hiệu: Thuộc các hãng EU hoặc G7 hoặc tương đương"), ["g7eu", true, "G7 / EU (hoặc tương đương)"]); // IB2300236144
  assert.deepEqual(g("Máy phát điện 250kVA - Động cơ: Chất lượng, năm sản xuất: Tương đương G7, mới 100%"), ["g7", true, "G7 (hoặc tương đương)"]); // IB2300078874
  // Vế khác không tính; "trừ Trung Quốc" không mở nhóm; chỉ G7 thì như cũ.
  assert.deepEqual(g("Thương hiệu Cummins, Perkins hoặc tương đương, xuất xứ G7"), ["g7", false, "G7"]);
  assert.deepEqual(g("Model C18 hoặc tương đương; nhà sản xuất chính hãng; xuất xứ G7."), ["g7", false, "G7"]);
  assert.deepEqual(g("Động cơ: Xuất xứ: G20 (trừ Trung Quốc)"), ["g20", false, "G20"]);
  assert.deepEqual(g("Động cơ: Xuất xứ: EU – G7"), ["g7eu", false, "G7 / EU"]);
  assert.equal(reqGroupOf("Xuất xứ: Nhật Bản"), null);
  assert.equal(reqGroupHas(reqGroupOf("G7/ASIA"), "CN"), true);
  assert.equal(reqGroupHas(reqGroupOf("G7"), "CN"), false);
  assert.equal(reqGroupHas("g7", "JP"), true);
});

// Cấu hình KOHLER SDMO D440 (động cơ Doosan P158LE) của IB2600594596 cỡ 400, dựng tối thiểu: một NCC, dòng không ghi nơi.
const H = "| Model | Prime kVA | Prime kW | Engine | Stamford Alternator |";
const sup = (id, title, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title, header: [H], rows }] });
const list = [sup("ccec", "CCEC Series(50HZ)-Xiamen Aosif Engineering Ltd.", ["| AC1 | 750 | 600 | KTA38-G2 | S5L1D-H41 |"]),
  sup("imp", "Imported Cummins Series(50HZ)-Xiamen Aosif Engineering Ltd.", ["| AC2 | 750 | 600 | KTA38-G2 | S5L1D-H41 |"])];

test("(4b) madeChecks: \"G7/ASIA hoặc tương đương\" — làm tại Trung Quốc đạt; \"G7 hoặc tương đương\" cần xác nhận; chỉ G7 vẫn không đạt", () => {
  const built = C.build(list), rowOf = (sid) => built.engines.find((e) => e.key === C.keyOf("KTA38-G2")).uses.find((u) => u.supplierId === sid);
  const R = (quote) => [{ code: "engine_origin", item: "Xuất xứ động cơ", requirement: quote, quote, part: "engine", level: "core" }];
  const cfg = (sid) => ({ engine: { model: "KTA38-G2", make: "Cummins", src: { kind: "catalog", supplierId: sid } }, checks: [{ item: "Xuất xứ động cơ", status: "met", offered: "Cummins" }] });
  const one = (sid, quote) => madeChecks(cfg(sid), R(quote), rowOf(sid), built).checks[0];
  const asia = one("ccec", "- Xuất xứ: G7/ASIA hoặc tương đương");
  assert.equal(asia.status, "met"); assert.match(asia.note, /thuộc nhóm G7 \/ ASIA \(hoặc tương đương\)/);
  const eq = one("ccec", "Động cơ: Xuất xứ: G20/G7 hoặc tương đương"); // IB2300191244
  assert.equal(eq.status, "confirm"); assert.equal(eq.confirm, "document"); assert.match(eq.note, /hoặc tương đương/);
  assert.equal(one("ccec", "Động cơ: Xuất xứ: EU – G7").status, "not_met");
  assert.equal(one("ccec", "Động cơ: Xuất xứ: G7, EU, Ấn độ, Singapore, Hàn Quốc.").status, "not_met");
  assert.equal(one("imp", "- Xuất xứ: G7/ASIA hoặc tương đương").status, "met");
  // Lũy đẳng.
  const again = madeChecks(cfg("ccec"), R("- Xuất xứ: G7/ASIA hoặc tương đương"), rowOf("ccec"), built);
  assert.equal(JSON.stringify(madeChecks(JSON.parse(JSON.stringify(again)), R("- Xuất xứ: G7/ASIA hoặc tương đương"), rowOf("ccec"), built)), JSON.stringify(again));
});

test("(4c) BĐK / đầu phát ghép theo tờ hãng: nhóm mở theo vùng HSMT liệt kê, \"hoặc tương đương\" không loại", () => {
  const o = (t) => { const g = reqGroupOf(t); return { grp: g.grp, ...(g.also.length ? { also: g.also } : {}), ...(g.open ? { open: true } : {}), label: g.label, basis: "origin" }; };
  assert.equal(ctlMakeOk("SmartGen", "HGM9320", { origin: o("G7/ASIA") }).ok, true);
  assert.equal(ctlMakeOk("SmartGen", "HGM9320", { origin: o("G7 hoặc tương đương") }).ok, true);
  assert.equal(ctlMakeOk("SmartGen", "HGM9320", { origin: { grp: "g7", basis: "origin" } }).ok, false);
  assert.equal(altFillMakeOk("Engga", "EG280", { origin: o("G7/ASIA") }).ok, true);
  assert.equal(altFillMakeOk("Engga", "EG280", { origin: { grp: "g7", basis: "origin" } }).ok, false);
});
