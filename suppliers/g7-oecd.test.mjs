// sua-nho-1512-2 PR 3 (Khoa duyệt 15/12/2026): HSMT ghi "G7, OECD, NICs" (IB2300062472) là nhóm MỞ RỘNG: không lọc chặt theo G7
// (originOfHsmt / partOriginOfHsmt không đặt nhóm), madeChecks: nơi / thương hiệu ngoài G7 là "cần xác nhận" (danh mục không có danh
// sách nước OECD / NICs), trong G7 vẫn "đạt". Dòng HSMT lấy nguyên văn từ bidhist / hsmttext (gói ghi bên cạnh).
import test from "node:test";
import assert from "node:assert/strict";
import { originOfHsmt, partOriginOfHsmt, reqGroupOf, reqGroupHas, madeChecks } from "./config-bot.mjs";
const C = globalThis.GenbidCatalog;

test("nhóm mở rộng: không lọc theo G7; dòng G7 không kèm OECD / NICs như cũ", () => {
  const cfg = [ // IB2300062472, config.text
    "Động cơ: Hãng sản xuất: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)",
    "Đầu phát: Hãng sản xuất: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)",
    "Bộ điều khiển: Hãng sản xuất, xuất xứ: Thuộc các nước nhóm G7, OECD (bắt buộc); xuất xứ/nhãn hiệu do nhà thầu đề xuất",
  ].join("\n");
  assert.equal(originOfHsmt(cfg), null);
  assert.deepEqual(partOriginOfHsmt(cfg), { engine: null, alternator: null, controller: null });
  assert.equal(originOfHsmt("Xuất xứ: G7 hoặc OECD"), null); // IB2500395874
  // Bỏ OECD / NICs: lại là G7 chặt.
  assert.equal(originOfHsmt(cfg.replace(/, OECD(, NICs)?/g, "")).origin, "g7");
  assert.equal(partOriginOfHsmt(cfg.replace(/, OECD(, NICs)?/g, "")).engine.basis, "brand");
  // Dòng "Ví dụ về nhóm nước … (OECD), … G20, G8, G7..." của mẫu luật vẫn không là luật.
  assert.equal(originOfHsmt("Ví dụ về nhóm nước, vùng lãnh thổ: Châu Âu, Châu Á, Châu Mỹ...; Liên minh Châu Âu (EU), Hiệp hội các quốc gia Đông Nam Á (ASEAN), Tổ chức Hợp tác và Phát triển Kinh tế (OECD), nhóm các nền kinh tế lớn G20, G8, G7..."), null);
});

test("reqGroupOf: OECD / NICs cùng vế → mở, nhãn nêu nhóm; vế khác không đổi", () => {
  const g = reqGroupOf("Động cơ: Hãng sản xuất: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)");
  assert.equal(g.open, true); assert.deepEqual(g.wide, ["OECD", "NICs"]); assert.equal(g.label, "G7 / OECD / NICs");
  assert.equal(reqGroupHas(g, "JP"), true); assert.equal(reqGroupHas(g, "KR"), false);
  assert.deepEqual(reqGroupOf("Động cơ: Xuất xứ: EU – G7"), { grp: "g7eu", also: [], open: false, names: [], label: "G7 / EU" });
  assert.equal(reqGroupOf("Động cơ: Xuất xứ: G20/G7 hoặc tương đương").label, "G20 (hoặc tương đương)");
  // Hai vế cùng áp, chỉ một vế mở rộng: không mở (như "tương đương").
  assert.equal(reqGroupOf("Nhà sản xuất G7, OECD; xuất xứ thuộc nhóm các nước G7").open, false);
});

const H = "| Model | Prime kVA | Prime kW | Engine | Stamford Alternator |";
const sup = (id, title, rows) => ({ id, country: "CN", confidence: "high", specTables: [{ n: 101, title, header: [H], rows }] });
const list = [sup("ccec", "CCEC Series(50HZ)-Xiamen Aosif Engineering Ltd.", ["| AC1 | 750 | 600 | KTA38-G2 | S5L1D-H41 |"])];
test("madeChecks: nơi ngoài G7 + HSMT G7 / OECD → cần xác nhận (không còn không đạt); chỉ G7 vẫn không đạt", () => {
  const built = C.build(list), row = built.engines.find((e) => e.key === C.keyOf("KTA38-G2")).uses[0];
  const R = (quote) => [{ code: "engine_origin", item: "Xuất xứ động cơ", requirement: quote, quote, part: "engine", level: "core" }];
  const one = (quote, status = "met") => madeChecks({ engine: { model: "KTA38-G2", make: "Cummins", src: { kind: "catalog", supplierId: "ccec" } }, checks: [{ item: "Xuất xứ động cơ", status, offered: "Cummins" }] }, R(quote), row, built).checks[0];
  const w = one("Động cơ: Xuất xứ: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)");
  assert.equal(w.status, "confirm"); assert.equal(w.confirm, "document");
  assert.match(w.note, /nhóm mở rộng G7 \/ OECD \/ NICs/); assert.doesNotMatch(w.note, /tương đương/);
  assert.equal(one("Động cơ: Xuất xứ: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)", "not_met").status, "confirm");
  assert.equal(one("Động cơ: Xuất xứ: EU – G7").status, "not_met");
});

test("madeChecks: thương hiệu ngoài G7 (Doosan, Hàn Quốc) + HSMT hãng G7 / OECD / NICs → cần xác nhận; thương hiệu G7 → đạt", () => {
  const ls = [sup("dsn", "Doosan Series(50HZ)", ["| DS1 | 500 | 400 | DP158LD | S5L1D-H41 |"]), sup("cum", "Cummins Series(50HZ)", ["| CS1 | 750 | 600 | KTA38-G2 | S5L1D-H41 |"])];
  const built = C.build(ls);
  const q = "Động cơ: Hãng sản xuất: Thuộc các nước nhóm G7, OECD, NICs (bắt buộc)";
  const R = [{ code: "engine_origin", item: "Hãng động cơ", requirement: q, quote: q, part: "engine", level: "core" }];
  const run = (model, make, sid, status) => { const e = built.engines.find((x) => x.key === C.keyOf(model)); return madeChecks({ engine: { model, make, src: { kind: "catalog", supplierId: sid } }, checks: [{ item: "Hãng động cơ", status, offered: make }] }, R, e.uses[0], built).checks[0]; };
  assert.equal(built.engines.find((x) => x.key === C.keyOf("DP158LD")).make, "Doosan");
  const d = run("DP158LD", "Doosan", "dsn", "not_met");
  assert.equal(d.status, "confirm"); assert.equal(d.confirm, "document"); assert.match(d.note, /ngoài nhóm G7, HSMT ghi nhóm mở rộng G7 \/ OECD \/ NICs/);
  assert.equal(run("KTA38-G2", "Cummins", "cum", "unclear").status, "met");
});
