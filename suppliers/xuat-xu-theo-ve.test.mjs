// node --test suppliers/*.test.mjs — nhóm xuất xứ đọc theo từng vế (xuat-xu-theo-ve, soát #1639 mục 4, 13/12/2026).
// Mọi dòng HSMT lấy nguyên văn từ bidhist (gói ghi bên cạnh). Quyết định Khoa 13/12/2026 giữ nguyên: "G7 / EU hoặc tương đương" thật
// sự nói về nước thì nơi ngoài nhóm là "cần xác nhận", không phải "không đạt".
// (1) "hoặc tương đương" trong ngoặc danh sách hãng khuyến nghị / ví dụ, hoặc của model bộ điều khiển, không mở nhóm nước.
// (2) Cờ mở và nước liệt kê thêm tính theo từng vế, chỉ lấy vế của đúng bộ phận đang chấm; nhiều vế cùng áp thì cùng phải đạt.
// (3) Phủ định đứng sau tên vùng ("EU/G7 (Asian không chấp nhận)") không cho vùng đó.
import test from "node:test";
import assert from "node:assert/strict";
import { reqGroupOf, reqGroupFor, reqGroupHas, madeChecks, ctlNeedOf, ctlMakeOk } from "./config-bot.mjs";
const C = globalThis.GenbidCatalog;
const g = (t, part) => { const r = reqGroupOf(t, part); return r && [r.grp, r.open, r.label]; };

test("(1) ngoặc khuyến nghị / model: không mở nhóm", () => {
  // IB2400224420, IB2500598824, IB2600027651
  assert.deepEqual(g("Động cơ: Xuất xứ: Thương hiệu từ các nước EU hoặc G7 (khuyến nghị Baudouin, Kuota, Mistshubishi, Huyndai, KOHLER, DOOSAN, Perkins hoặc tương đương); cam kết cung cấp CO, CQ gốc trước khi nghiệm thu bàn giao", "engine"), ["g7eu", false, "G7 / EU"]);
  assert.deepEqual(g("Đầu phát - Xuất xứ, năm sản xuất, serial, CO/CQ: Thương hiệu từ các nước EU hoặc G7 (khuyến nghị Sincro, Leroy Sommer, Linz, MECC ALTE hoặc tương đương). Năm sản xuất không quá 1 năm từ ngày mở thầu.", "alternator"), ["g7eu", false, "G7 / EU"]);
  // IB2400115378: tương đương của model BĐK, chữ G7 chỉ trong ngoặc.
  assert.deepEqual(g("Phần C - Máy Cummins 500 kVA: Bộ điều khiển: ComAp Intelite-NT (nhập khẩu chính hãng G7), 18500 hoặc tương đương; số lượng 1 bộ", "controller"), ["g7", false, "G7"]);
  // Giữ: ngoặc nói về hàng chào (IB2300127113); "G7 / EU hoặc tương đương" (Khoa 13/12/2026).
  assert.deepEqual(g("Động cơ: Thương hiệu: EU/G7 (nhà thầu được chào hàng tương đương hoặc ưu việt hơn)", "engine"), ["g7eu", true, "G7 / EU (hoặc tương đương)"]);
  assert.deepEqual(g("Động cơ: Thương hiệu: Thuộc các hãng EU hoặc G7 hoặc tương đương", "engine"), ["g7eu", true, "G7 / EU (hoặc tương đương)"]); // IB2300236144
  assert.deepEqual(g("- Xuất xứ: G7/ASIA hoặc tương đương", "engine"), ["g7", true, "G7 / ASIA (hoặc tương đương)"]); // IB2600594596
  // Bỏ ngoặc khuyến nghị thì chữ cũng y vậy.
  assert.deepEqual(g("Động cơ: Xuất xứ: Thương hiệu từ các nước EU hoặc G7; cam kết cung cấp CO", "engine"), ["g7eu", false, "G7 / EU"]);
});

test("(2) theo vế của bộ phận", () => {
  // IB2400104800, IB2500159012: Việt Nam chỉ cho tổ máy.
  const t1 = "Máy phát điện 300 kVA: Xuất xứ: Máy phát điện: EU/G7/Việt Nam. Trong đó động cơ, đầu phát, bộ điều khiển: EU/G7.";
  for (const p of ["engine", "alternator", "controller"]) assert.deepEqual(g(t1, p), ["g7eu", false, "G7 / EU"]);
  assert.deepEqual(g("Yêu cầu chung: Xuất xứ: Máy phát điện: EU/G7/Việt Nam; trong đó Động cơ, Đầu phát, Bộ điều khiển: EU/G7", "engine"), ["g7eu", false, "G7 / EU"]);
  // IB2500536474: động cơ / đầu phát theo vế của chúng; BĐK không được nêu → vế tổ máy.
  const t2 = "Máy phát điện - Xuất xứ, thương hiệu: Máy phát điện sản xuất tại các nước G7 hoặc Việt Nam; động cơ và đầu phát có thương hiệu từ các nước thuộc nhóm G7.";
  assert.deepEqual(g(t2, "engine"), ["g7", false, "G7"]);
  assert.deepEqual(g(t2, "alternator"), ["g7", false, "G7"]);
  assert.deepEqual(g(t2, "controller"), ["g7", false, "G7 / Việt Nam"]);
  // IB2500570880: hai điều kiện cùng phải đạt → G7 chặt.
  assert.deepEqual(g("Máy 250kVA - Hệ thống điều khiển: Nhà sản xuất, xuất xứ: Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ thuộc nhóm các nước G7", "controller"), ["g7eu", false, "G7 / EU"]);
  // IB2300249535: vế 2 đòi hãng G7 không kèm tương đương; dòng của động cơ một vế vẫn mở.
  assert.deepEqual(g("Xuất xứ hãng sản xuất máy phát điện: Hãng sản xuất thuộc các nước khối G7 hoặc tương đương; máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7 hoặc tại các nước không thuộc G7", "engine"), ["g7", false, "G7"]);
  assert.deepEqual(g("Máy phát điện 5kVA: Động cơ - Hãng sản xuất/model/xuất xứ: Có thương hiệu của các nước G7 hoặc tương đương, xuất xứ hàng chính hãng", "engine"), ["g7", true, "G7 (hoặc tương đương)"]);
  // Một dòng hai bộ phận: mỗi bộ phận vế của nó.
  const t3 = "Xuất xứ: động cơ thương hiệu G7 hoặc tương đương; đầu phát thương hiệu G7, Hàn Quốc";
  assert.deepEqual(g(t3, "engine"), ["g7", true, "G7 (hoặc tương đương)"]);
  assert.deepEqual(g(t3, "alternator"), ["g7", false, "G7 / Hàn Quốc"]);
});

test("(3) phủ định sau tên vùng", () => {
  assert.deepEqual(g("Động cơ: Xuất xứ: EU/G7 (Asian không chấp nhận)", "engine"), ["g7eu", false, "G7 / EU"]);
  assert.deepEqual(g("Động cơ: Xuất xứ: G7, Trung Quốc: không chấp nhận", "engine"), ["g7", false, "G7"]);
  assert.equal(reqGroupHas(reqGroupOf("Động cơ: Xuất xứ: EU/G7 (Asian không chấp nhận)", "engine"), "CN"), false);
  assert.deepEqual(g("Động cơ: Xuất xứ: G7/ASIA", "engine"), ["g7", false, "G7 / ASIA"]);
});

test("reqGroupFor: requirement và quote tính riêng; nhóm theo cả hai, mở theo quote", () => {
  // IB2600603983: quote cắt dòng mất "EU" → nhóm vẫn G7 / EU.
  assert.equal(reqGroupFor("Hãng thuộc nhóm G7 / EU", "2     Nhà sản xuất/ nhãn hiệu         Nhóm các nước khối G7,", "engine").grp, "g7eu");
  // Chữ agent viết lại bỏ vế xuất xứ chặt: quote quyết.
  const q = "Máy 250kVA - Hệ thống điều khiển: Nhà sản xuất, xuất xứ: Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ thuộc nhóm các nước G7";
  assert.equal(reqGroupFor("Nhà sản xuất EU/G7 hoặc tương đương", q, "controller").open, false);
  assert.equal(reqGroupFor("Xuất xứ G7 hoặc tương đương", "", "engine").open, true);
  assert.equal(reqGroupFor("", "", "engine"), null);
});

// Cấu hình động cơ Cummins KTA38-G2 làm tại Trung Quốc (dòng CCEC), như doc-nen-xuat-xu.test.mjs (4b).
const H = "| Model | Prime kVA | Prime kW | Engine | Stamford Alternator |";
const list = [{ id: "ccec", country: "CN", confidence: "high", specTables: [{ n: 101, title: "CCEC Series(50HZ)-Xiamen Aosif Engineering Ltd.", header: [H], rows: ["| AC1 | 750 | 600 | KTA38-G2 | S5L1D-H41 |"] }] }];

test("madeChecks: khuyến nghị trong ngoặc là G7 / EU chặt (không đạt), \"G7 / EU hoặc tương đương\" vẫn cần xác nhận", () => {
  const built = C.build(list), row = built.engines.find((e) => e.key === C.keyOf("KTA38-G2")).uses[0];
  const one = (requirement, quote) => madeChecks({ engine: { model: "KTA38-G2", make: "Cummins", src: { kind: "catalog", supplierId: "ccec" } }, checks: [{ item: "Xuất xứ động cơ", status: "met", offered: "Cummins" }] },
    [{ code: "engine_origin", item: "Xuất xứ động cơ", requirement, quote, part: "engine", level: "core" }], row, built).checks[0];
  assert.equal(one("Xuất xứ: EU hoặc G7", "Động cơ: Xuất xứ: Nơi sản xuất từ các nước EU hoặc G7 (khuyến nghị Kubota, Mitsubishi, Perkins, Yanmar hoặc tương đương); cam kết cung cấp CO").status, "not_met");
  assert.equal(one("Xuất xứ: EU hoặc G7", "Động cơ: Xuất xứ: Nơi sản xuất từ các nước EU hoặc G7 hoặc tương đương; cam kết cung cấp CO").status, "confirm");
  assert.equal(one("Xuất xứ: EU/G7", "Máy phát điện 300 kVA: Xuất xứ: Máy phát điện: EU/G7/Trung Quốc. Trong đó động cơ, đầu phát, bộ điều khiển: EU/G7.").status, "not_met");
});

test("ctlNeedOf: hai điều kiện của cùng dòng BĐK → nhóm chặt", () => {
  const q = "Máy 250kVA - Hệ thống điều khiển: Nhà sản xuất, xuất xứ: Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ thuộc nhóm các nước G7";
  const need = ctlNeedOf([{ code: "ctl_origin", item: "Xuất xứ BĐK", requirement: "Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ G7", quote: q }]);
  assert.equal(!!need.origin.open, false);
  assert.equal(ctlMakeOk("SmartGen", "HGM9320", need).ok, false);
  const open = ctlNeedOf([{ code: "ctl_origin", item: "Xuất xứ BĐK", requirement: "Thương hiệu G7 hoặc tương đương", quote: "Bộ điều khiển: Thương hiệu thuộc các hãng nước G7 hoặc tương đương" }]);
  assert.equal(open.origin.open, true);
  assert.equal(ctlMakeOk("SmartGen", "HGM9320", open).ok, true);
});
