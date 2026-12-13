// Khoa 13/12/2026, câu 4 và 9 (nghiem-thu/trinh-khoa-sang-13-12.md, nhánh dieu-phoi): cách đọc yêu cầu đồng bộ / xuất xứ trong
// HSMT. (1) câu cho nhà thầu CHỌN một trong nhiều cách không là đòi đồng bộ; (2) một dòng "thương hiệu G7" + "xuất xứ ASEAN /
// Asian" hoặc "hoặc tương đương" ở vế khác: vế G7 là luật của bộ phận đó; (3) gói nhiều phần cùng cỡ, mỗi phần đòi khác nhau: mỗi
// phần một lượt, đọc riêng; (4) "động cơ, đầu phát và bộ điều khiển được sản xuất và bảo hành bởi một hãng duy nhất" (IB2600194231)
// là đòi cả ba, IB2400446772 vẫn không. Đo trên mọi HSMT + lô ở nghiem-thu/hsmt-cau-4-9.md.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
const C = await import("./config-bot.mjs");
const BP = globalThis.GenbidBidprice;
const syncOf = (lines) => { const s = BP.brandSyncOf(lines.join("\n")); return s && [s.need, s.parts]; };
const originOf = (lines, sizing = null) => { const o = C.originOfHsmt(lines.join("\n"), sizing); return o && [o.origin, o.scope]; };

test("(1) a choice of ways is no requirement, however the ways are laid out", () => {
  // IB2500287209 HSMT (lô thứ hai): "một trong hai yêu cầu sau:" then the ways
  assert.equal(syncOf(["- Máy mới 100% sản xuất từ năm 2024 trở lại đây. Máy phát điện bao gồm động cơ, đầu phát đảm bảo đáp ứng một trong hai yêu cầu sau:", "+ Động cơ cùng thương hiệu với tổ máy", "+ Động cơ có thương hiệu của các nước thuộc khối G7"]), null);
  // A way with the same make four lines and more below the choice (the 3-line look-back alone missed it)
  assert.equal(syncOf(["Động cơ, đầu phát, bộ điều khiển đáp ứng một trong các phương án sau:", "+ Động cơ có thương hiệu của các nước G7", "+ Đầu phát có thương hiệu của các nước G7", "+ Bộ điều khiển có thương hiệu của các nước G7",
    "+ Động cơ, đầu phát và bộ điều khiển cùng thương hiệu với tổ máy"]), null);
  // ... and the rows of one part each under it are not merged into a requirement
  assert.equal(syncOf(["Máy phát điện đáp ứng một trong năm yêu cầu sau:", "+ a", "+ b", "+ c", "+ Động cơ: cùng thương hiệu với tổ máy", "+ Đầu phát: cùng thương hiệu với tổ máy"]), null);
  // IB2600511196 HSMT (cột phải, chữ cách đầu dòng) and lô
  assert.equal(syncOf(["                                    Động cơ và đầu phát phải được sản xuất bởi", "                               cùng một hãng sản xuất hoặc là cấu hình được nhà", "                               sản xuất tổ máy xác nhận là cấu hình đồng bộ,"]), null);
  assert.equal(syncOf(["Tổ máy: Cấu hình đồng bộ nguyên bộ: Là tổ máy phát điện đồng bộ, nguyên bộ; động cơ, đầu phát và thiết bị chính theo cấu hình tiêu chuẩn của nhà sản xuất. Động cơ và đầu phát do cùng một hãng sản xuất hoặc là cấu hình được nhà sản xuất tổ máy xác nhận là đồng bộ, tương thích"]), null);
  // The list after a choice ends at the first line that is no bullet: a requirement below it is read
  assert.deepEqual(syncOf(["Đáp ứng một trong hai yêu cầu sau:", "+ Động cơ thương hiệu G7", "+ Đầu phát thương hiệu G7", "Năm sản xuất: 2024", "Tình trạng: mới 100%", "Tính đồng bộ: Động cơ, đầu phát, bộ điều khiển cùng một hãng sản xuất"]), [3, ["engine", "alternator", "controller"]]);
});

test("(2) the G7 clause of a line is the part's rule, the ASEAN / 'tương đương' clause is left out", () => {
  // IB2500553750 lô + HSMT
  assert.deepEqual(originOf(["Máy phát điện 200 kVA: Động cơ (thương hiệu, xuất xứ): Động cơ thương hiệu G7, xuất xứ Asian"]), ["g7", "parts"]);
  assert.deepEqual(originOf(["- Động cơ yêu cầu thương hiệu G7, xuất xứ Asian"]), ["g7", "parts"]);
  // IB2500084609 / IB2500211376 lô
  assert.deepEqual(originOf(["Phần I - Máy 15kVA/16.5kVA 3 pha: Động cơ - hãng, thương hiệu, xuất xứ: Chọn hãng động cơ phù hợp công suất, ưu tiên Kubota, Yanmar, Perkin…; thương hiệu G7; xuất xứ khối các nước ASEAN"]), ["g7", "parts"]);
  // IB2500386628 lô: "Model C18 hoặc tương đương; …; xuất xứ G7."
  assert.deepEqual(originOf(["Tổ máy phát điện diesel hàng hải (hạng mục 1): Động cơ - Model, nhà sản xuất, xuất xứ: Model C18 hoặc tương đương; nhà sản xuất chính hãng; xuất xứ G7."]), ["g7", "parts"]);
  // The brand, not the place: the engine may be made in ASEAN (partOriginOfHsmt basis)
  const p = C.partOriginOfHsmt("Máy phát điện 200 kVA: Động cơ (thương hiệu, xuất xứ): Động cơ thương hiệu G7, xuất xứ Asian\nMáy phát điện 200 kVA: Bảng điều khiển: Bảng điều khiển xuất xứ G7");
  assert.equal(p.engine.basis, "brand");
  assert.equal(p.controller.basis, "origin");
  // Unchanged: the group and the other countries in ONE clause; a preference, "tương đương" of the group itself; a score; ATS
  assert.equal(originOf(["Động cơ: Xuất xứ: G7, ASEAN"]), null);
  assert.equal(originOf(["Động cơ: Xuất xứ: G7 hoặc tương đương"]), null);
  assert.equal(originOf(["Động cơ: Xuất xứ: ưu tiên G7"]), null);
  assert.equal(originOf(["Động cơ: thương hiệu G7 (10 điểm); xuất xứ ASEAN"]), null);
  assert.equal(originOf(["Tủ ATS: Thiết bị chuyển đổi chính: Xuất xứ EU/G7; tiêu chuẩn IEC 60947-6-1 hoặc tương đương"]), null);
  // A cell under the alternator's section heading is the alternator's (IB2400592848 HSMT), the engine's section its own
  assert.deepEqual(originOf(["II", "Yêu cầu đối với động cơ", "Hãng sản xuất", "Thuộc các nước G7", "III", "Yêu cầu đối với đầu phát điện", "Xuất xứ", "Thuộc các nước G7 hoặc G20"]), ["g7", "parts"]);
});

const PARTS = [
  "Phần A - Máy diesel 8,5 kVA: Công suất liên tục (100% tải): ≥ 8,5 kVA/8,5 kW",
  "Phần A - Máy diesel 8,5 kVA: Động cơ - hãng sản xuất, xuất xứ: Hãng sản xuất và xuất xứ thuộc các nước G7",
  "Phần A - Máy diesel 8,5 kVA: Đầu phát - hãng, xuất xứ: Hãng sản xuất thuộc các nước G7; xuất xứ thuộc các nước G7 hoặc G20",
  "Phần B - Máy xăng 8,5 kVA: Công suất liên tục (100% tải): ≥ 8,5 kVA/8,5 kW",
  "Phần B - Máy xăng 8,5 kVA: Động cơ - hãng, xuất xứ: Hãng sản xuất do nhà thầu cung cấp thông tin; thương hiệu cùng với thương hiệu đầu phát; xuất xứ thuộc các nước G7 hoặc G20",
  "Phần B - Máy xăng 8,5 kVA: Đầu phát - hãng, xuất xứ: Hãng sản xuất do nhà thầu cung cấp thông tin; thương hiệu cùng với thương hiệu tổ máy; xuất xứ thuộc các nước G7 hoặc G20",
].join("\n");

test("(3) parts of one size that ask differently are runs of their own, each read on its own", () => {
  const found = C.sizesOf(["8,5 kVA"], "Cung cấp máy phát điện 8,5KVA");
  assert.equal(found.length, 1);
  const list = C.partSizesOf(found, PARTS);
  assert.deepEqual(list.map((s) => [s.label, s.part]), [["8,5 kVA – Phần A", "phần a"], ["8,5 kVA – Phần B", "phần b"]]);
  const [a, b] = list.map((s) => ({ size: s, sizes: list }));
  assert.deepEqual(C.originOfHsmt(PARTS, a)?.origin, "g7");
  assert.deepEqual(C.originOfHsmt(PARTS, b)?.origin, "g20");
  assert.equal(C.syncOfRun(PARTS, a), null);
  assert.deepEqual(C.syncOfRun(PARTS, b)?.parts, ["engine", "alternator"]);
  assert.equal(C.hintsOf(PARTS, "", a).fuel, "diesel");
  assert.equal(C.hintsOf(PARTS, "", b).fuel, "gasoline");
  // the whole tender as before: one run reads every part (the widest group, Phần B's same make)
  assert.equal(C.originOfHsmt(PARTS)?.origin, "g20");
  // runsOf: one run a part, the size's cap
  assert.deepEqual(C.runsOf(found, PARTS).map((r) => [r.cap.value, r.sizing.size.part]), [[8.5, "phần a"], [8.5, "phần b"]]);
  // the sizing as meta.json keeps it (JSON) reads the same
  const j = JSON.parse(JSON.stringify(a));
  assert.equal(C.originOfHsmt(PARTS, j)?.origin, "g7");
});

test("(3) parts that ask the same, a heading with no figure, an HSMT heading of no fuel: one run", () => {
  const found = C.sizesOf(["12 kVA"], "Máy phát điện 12 kVA");
  const same = ["Phần 1 - Máy 12 kVA: Động cơ: thương hiệu G7", "Phần 2 - Máy 12 kVA: Động cơ: thương hiệu G7"].join("\n");
  assert.equal(C.partSizesOf(found, same).length, 1);
  assert.deepEqual(C.runsOf(found, same, () => ({ value: 12, unit: "kVA" })).map((r) => r.sizing), [null]);
  // "Phần động cơ và đầu phát …" is no part (its "id" is a word)
  assert.equal(C.partSizesOf(found, ["Máy phát điện 12 kVA chạy dầu diesel", "Phần động cơ và đầu phát được nối ghép", "Động cơ: Xuất xứ: G7"].join("\n")).length, 1);
  // Two headings of a set with no fuel ("trong nhà" / "ngoài trời", a contents line) split nothing
  assert.equal(C.partSizesOf(found, ["Máy phát điện 12 kVA (loại trong nhà)", "Động cơ: Xuất xứ: G7", "Máy phát điện 12 kVA (loại ngoài trời)", "Động cơ: Xuất xứ: G20"].join("\n")).length, 1);
  // HSMT: headings of the set by fuel (IB2400592848)
  const h = ["Máy phát điện 12KVA chạy nhiên liệu dầu Diesel, có vỏ cách âm", "Động cơ", "Xuất xứ", "Thuộc các nước G7", "Máy phát điện 12KVA chạy nhiên liệu xăng, có vỏ cách âm", "Động cơ", "Xuất xứ", "Thuộc các nước G7 hoặc G20"].join("\n");
  const hl = C.partSizesOf(found, h);
  assert.equal(hl.length, 2);
  assert.deepEqual(hl.map((s) => C.originOfHsmt(h, { size: s, sizes: hl })?.origin), ["g7", "g20"]);
});

test("(4) IB2600194231: the three parts 'được sản xuất và bảo hành bởi một hãng duy nhất' (OCR, wrapped) are asked; IB2400446772 not", () => {
  // HSMT (OCR of a scanned table: "dieu khiên", the left column's "1 | Ching loại:" on the last line)
  assert.deepEqual(syncOf(["+ Máy phát điện 3 pha Diesel", "+ Tổ máy phát điện phải có động cơ, đầu phát", "và bộ dieu khiên được sản xuat và bảo hành", "1 | Ching loại: bởi một hãng duy nhất.", "+ Số Serial của tổ máy phát điện phải tra được"]), [3, ["engine", "alternator", "controller"]]);
  // lô
  assert.deepEqual(syncOf(["Tổ máy phát điện: Hãng sản xuất: Động cơ, đầu phát và bộ điều khiển phải do một hãng duy nhất sản xuất và bảo hành."]), [3, ["engine", "alternator", "controller"]]);
  // IB2400446772 (HSMT + lô): the set "được thiết kế và bảo hành bởi 1 nhà sản xuất", its list has "phụ tùng"
  assert.equal(syncOf(["                                     Máy phát điện chạy dầu diesel; Tổ máy phát điện", "                                     bao gồm: Động cơ, đầu phát, bảng điều khiển,", " 1    Kiểu máy                       phụ tùng... Tổ máy phát điện được thiết kế và bảo", "                                     hành bởi 1 nhà sản xuất. Đầy đủ giấy tờ chứng"]), null);
  assert.equal(syncOf(["Tổ máy: Kiểu máy: Máy phát điện chạy dầu diesel; tổ máy gồm động cơ, đầu phát, bảng điều khiển, phụ tùng; được thiết kế và bảo hành bởi 1 nhà sản xuất; đầy đủ giấy tờ chứng nhận của hãng sản xuất để chứng minh."]), null);
  // Back over lines that go on in lower case to the row the sentence starts in (IB2500448140), not past it
  assert.deepEqual(syncOf(["Tổ máy phát điện bao gồm: Động cơ,", "đầu phát, bảng điều khiển ... phải", "được thiết kế, sản xuất và bảo hành", "bởi một nhà sản xuất duy nhất nhằm"]), [3, ["engine", "alternator", "controller"]]);
  assert.equal(syncOf(["Động cơ: Xuất xứ: G7", "Đầu phát: Xuất xứ: G7.", "phải được kiểm tra trước khi giao", "bởi một nhà sản xuất duy nhất"]), null);
  // A condition wrapped over lines ("nếu …") stays a condition (IB2400218348 HSMT)
  assert.equal(syncOf(["      + Hồ sơ chứng nhận xuất xứ (CO), chất lượng (CQ) của cả tổ máy, nếu hãng", "sản xuất máy phát điện và các hãng sản xuất các bộ phận chính của máy phát điện", "(động cơ, đầu phát, bảng điều khiển) cùng một hãng sản xuất. Hoặc"]), null);
});

// Soát #1525 / #1553 (nghiem-thu/soat-1525-1553.md, nhánh dieu-phoi) L1, L2, L4.
test("L1: an assembler's row is judged alike whatever its engine's make when the clause does not ask the engine", () => {
  const sync = { need: 2, parts: ["alternator", "controller"], quote: "Đầu phát và bộ điều khiển cùng một hãng sản xuất" };
  const s = { country: "CN", role: "genset_oem", names: { en: "Xx Power Equipment Co" } };
  const known = C.syncRowVerdict(sync, null, { e: { make: "Perkins", model: "1106A-70TAG4" }, a: null, s, ctl: [] });
  const unknown = C.syncRowVerdict(sync, null, { e: { make: "", model: "X123" }, a: null, s, ctl: [] });
  assert.equal(known.off, unknown.off);
  assert.equal(known.off, true);
  // L2: the reason names only the parts the clause asks
  assert.doesNotMatch(known.why.join(" "), /động cơ/);
  assert.match(known.why.join(" "), /bộ điều khiển/);
  // the clause asks the engine: its make still counts, both ways
  const e3 = { need: 3, parts: ["engine", "alternator", "controller"], quote: "Động cơ, đầu phát, bộ điều khiển cùng một hãng" };
  assert.equal(C.syncRowVerdict(e3, null, { e: { make: "Perkins", model: "1106A-70TAG4" }, s, ctl: [] }).off, true);
  assert.match(C.syncRowVerdict(e3, null, { e: { make: "Perkins", model: "1106A-70TAG4" }, s, ctl: [] }).why.join(" "), /động cơ \S+ không phải của xưởng/);
});

test("L2: the reason quotes every row of a merged requirement", () => {
  const sync = BP.brandSyncOf(["Động cơ: Hãng: cùng được sản xuất bởi nhà sản xuất tổ máy", "Đầu phát: Hãng: cùng được sản xuất bởi nhà sản xuất tổ máy"].join("\n"));
  assert.equal(sync.rows.length, 2);
  const v = C.syncRowVerdict(sync, null, { e: { make: "Perkins", model: "1106A-70TAG4" }, a: { make: "Stamford", model: "UCI274C" }, s: { country: "CN", role: "genset_oem", names: { en: "Xx Power" } }, ctl: [] });
  assert.equal(v.off, true);
  assert.match(v.why[0], /Động cơ: Hãng.*‖.*Đầu phát: Hãng/);
});

test("L4: the OEM ban of a tender of several sizes is of the size that states it", () => {
  const t = ["Máy 500 kVA: Công suất liên tục ≥ 500 kVA", "Máy 500 kVA: Tính đồng bộ: tổ máy lắp ráp OEM không được chấp nhận", "Máy 30 kVA: Công suất liên tục ≥ 30 kVA", "Máy 30 kVA: Động cơ: 4 kỳ"].join("\n");
  const sizes = C.sizesOf(["500 kVA, 30 kVA"], "Máy 500 kVA và 30 kVA");
  assert.equal(sizes.length, 2);
  const of = (kva) => C.hintsOf(t, "", { size: sizes.find((s) => s.kva === kva), sizes }).oemBan;
  assert.ok(of(500));
  assert.equal(of(30), undefined);
  assert.ok(C.hintsOf(t).oemBan);
});
