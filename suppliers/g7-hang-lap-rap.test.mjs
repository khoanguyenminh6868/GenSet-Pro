// Khoa duyệt 15/12/2026 (cau-hoi/cau-cu-loc.md C2 + C16, nhánh dieu-phoi): (a) "máy do hãng các nước G7 sản xuất, lắp ráp tại các
// nước G7 hoặc tại các nước không thuộc G7" là THƯƠNG HIỆU G7, lắp ở đâu cũng được (IB2300249535); (b) câu cho CHỌN một trong các tổ hợp
// không đặt nhóm lọc động cơ (IB2500287209); (c) nhãn "Hãng sản xuất:" cách dòng G7 ba dòng vẫn là nhãn của ô (IB2300062472 HSMT), nhưng
// không lấy nhãn của dòng khác. Đo trên mọi chữ HSMT + lô: nghiem-thu/g7-dien-ap.md nhánh dieu-phoi.
import { test } from "node:test";
import assert from "node:assert/strict";
process.env.GENBID_STD_ENGINE = "0";
const C = await import("./config-bot.mjs");
const of = (lines, sizing = null) => { const o = C.originOfHsmt(lines.join("\n"), sizing); return o && [o.origin, o.scope, o.basis]; };

test("(a) G7 make, assembled in or out of G7: the brand", () => {
  // IB2300249535 lô (dòng chung + dòng động cơ / đầu phát "Có thương hiệu của các nước G7 hoặc tương đương, xuất xứ hàng chính hãng")
  const lo = [
    "Xuất xứ hãng sản xuất máy phát điện: Hãng sản xuất thuộc các nước khối G7 hoặc tương đương; máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7 hoặc tại các nước không thuộc G7",
    "Máy phát điện 5kVA: Động cơ - Hãng sản xuất/model/xuất xứ: Có thương hiệu của các nước G7 hoặc tương đương, xuất xứ hàng chính hãng",
    "Máy phát điện 5kVA: Đầu phát - Hãng sản xuất/model/xuất xứ: Có thương hiệu của các nước G7 hoặc tương đương, xuất xứ hàng chính hãng",
  ];
  assert.deepEqual(of(lo), ["g7", "genset", "brand"]);
  // IB2300249535 HSMT: câu ngắt ba dòng
  const h = [
    "(nếu có). Máy phát điện phải thỏa mãn các yêu cầu kỹ thuật quy định tại Mục",
    "này. Máy phát điện mới 100%, sản xuất năm 2022, 2023.",
    "- Hãng sản xuất máy phát điện thuộc các nước khối G7 hoặc tương",
    "đương. Máy phát điện do các hãng của các nước thuộc khối G7 sản suất, lắp ráp",
    "tại các nước thuộc khối G7 hoặc tại các nước không thuộc khối G7.",
    "b) Yêu cầu kỹ thuật chi tiết",
    "B Động cơ",
    "1 Năm sản xuất 2022, 2023",
    "2 Hãng sản xuất/ model/ xuất Có thương hiệu của các nước G7 hoặc",
    "xứ tương đương, xuất xứ hàng chính hãng",
  ];
  assert.deepEqual(of(h), ["g7", "genset", "brand"]);
  // The check reads the same way (madeBasisOf)
  assert.equal(C.madeBasisOf("máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7 hoặc tại các nước không thuộc G7"), "brand");
  // Assembled only in G7 is still the place
  assert.deepEqual(of(["Xuất xứ: máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7"]), ["g7", "genset", "origin"]);
  assert.equal(C.madeBasisOf("máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7"), "origin");
  // A place outside ANOTHER group is no "anywhere": still the place
  assert.equal(C.madeBasisOf("hãng G7 sản xuất, lắp ráp tại các nước G7 hoặc tại các nước không thuộc G20"), "origin");
});

test("(a) a line whose every G7 clause is wider goes by the clauses' value, not its label", () => {
  // IB2400473260 lô: "Hãng, xuất xứ, năm sản xuất: Thương hiệu … EU hoặc G7 hoặc tương đương; xuất xứ do nhà thầu cung cấp thông tin"
  assert.deepEqual(of([
    "Máy phát điện 12 kVA: Thương hiệu: Hàng hóa có thương hiệu thuộc nhóm nước EU, G7 hoặc Việt Nam",
    "Máy phát điện 12 kVA: Động cơ - Hãng, xuất xứ, năm sản xuất: Thương hiệu thuộc các hãng EU hoặc G7 hoặc tương đương; xuất xứ do nhà thầu cung cấp thông tin; năm sản xuất 2024 trở lại đây",
  ]), ["g7eu", "genset", "brand"]);
  // The value says the place: the place
  assert.deepEqual(of([
    "Tổ máy: Thương hiệu: thương hiệu thuộc nhóm G7",
    "Động cơ: Xuất xứ: sản xuất tại các nước G7 hoặc tương đương",
  ]), ["g7", "genset", "origin"]);
});

test("(b) a choice of ways sets no group of the engine", () => {
  // IB2500287209 lô Phần 1 (một dòng) and Phần 2 ("cùng thương hiệu với tổ máy hoặc … G7")
  assert.equal(of(["Phần 1 - Máy dầu 25KVA: Thương hiệu động cơ, đầu phát: Động cơ và đầu phát phải đáp ứng một trong bốn tổ hợp: cùng thương hiệu với tổ máy; động cơ G7 + đầu phát cùng thương hiệu tổ máy; đầu phát G7 + động cơ cùng thương hiệu tổ máy; động cơ và đầu phát G7"]), null);
  assert.equal(of(["Phần 2 - Máy xăng 10KVA: Thương hiệu động cơ: Động cơ cùng thương hiệu với tổ máy hoặc động cơ thương hiệu các nước G7"]), null);
  // IB2500287209 HSMT: the ways as a list under "… một trong bốn yêu cầu sau:"
  const h = [
    "- Máy mới 100% sản xuất từ năm 2024 trở lại đây. Máy phát điện bao gồm động cơ, đầu phát đảm bảo đáp ứng một trong bốn yêu cầu sau:",
    "+ Động cơ, đầu phát cùng thương hiệu với tổ máy",
    "+ Động cơ có thương hiệu của các nước G7 và đầu phát có cùng thương hiệu với tổ máy",
    "+ Đầu phát có thương hiệu của các nước G7 và động cơ có cùng thương hiệu với tổ máy",
    "+ Động cơ và đầu phát có thương hiệu của các nước G7",
  ];
  assert.equal(of(h), null);
  assert.deepEqual(C.partOriginOfHsmt(h.join("\n")), { engine: null, alternator: null, controller: null });
  // A rule after the list (no bullet) is read again
  assert.deepEqual(of([...h, "", "Động cơ: Xuất xứ: G7"]), ["g7", "parts", "origin"]);
  // "hoặc" without the set's own brand is no choice
  assert.deepEqual(of(["Động cơ: Thương hiệu: Động cơ thương hiệu Nhật Bản hoặc các nước G7"]), ["g7", "parts", "origin"]);
});

test("(c) the cell's label three lines up", () => {
  // IB2300062472 HSMT
  const h = [
    "B YÊU CẦU KỸ THUẬT CỤ THỂ", "I Yêu cầu về động cơ", "Hãng sản xuất:", "Thuộc các nước", "1 bắt buộc đáp ứng", "nhóm G7, OECD,", "NICs",
    "2 Nơi sản xuất Nhà thầu cung cấp thông tin đáp ứng",
    "II Yêu cầu về đầu phát", "Hãng sản xuất:", "Thuộc các nước", "1 bắt buộc đáp ứng", "nhóm G7, OECD,", "NICs",
  ];
  // sua-nho-1512-2 PR 3 (Khoa 15/12/2026): "G7, OECD, NICs" is the wider group: no group the engine must be of (ngoài G7 = cần xác nhận)
  assert.equal(of(h), null);
  // The label three lines up still read for a plain G7 cell
  const g7 = h.map((x) => (x === "nhóm G7, OECD," ? "nhóm G7" : x)).filter((x) => x !== "NICs");
  assert.deepEqual(of(g7).slice(0, 2), ["g7", "parts"]);
  // The cell's next line only OECD / NICs ("nhóm G7," / "OECD, NICs") is the wider group too
  assert.equal(of(g7.map((x) => (x === "nhóm G7" ? "nhóm G7," : x)).flatMap((x) => (x === "nhóm G7," ? [x, "OECD, NICs"] : [x]))), null);
  // Only the alternator's (under its section): no group of the engine, as before
  assert.equal(of(g7.slice(7)), null);
  // A label with a row between (a ":" on the lines between) is another row's: not taken
  assert.equal(of(["Xuất xứ:", "Tiêu chuẩn: ISO 8528", "1 bắt buộc", "nhóm G7"]), null);
  // A long line ending with ":" is no label alone
  assert.equal(of(["Nhà thầu phải nêu rõ hãng sản xuất, nước sản xuất, năm sản xuất của mọi thiết bị trong bảng sau:", "Thuộc các nước", "1 bắt buộc", "nhóm G7"]), null);
});
