// node --test web/test/investor.test.mjs — hàm thuần của màn Chủ đầu tư (web/investor.js), dữ liệu giả (không có bidhist thật).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Nạp vào chính global (mảng tạo trong vm context khác realm thì deepStrictEqual báo khác).
for (const f of ["bidprice.js", "investor.js"]) vm.runInThisContext(fs.readFileSync(path.join(WEB, f), "utf8"), { filename: f });
const INV = globalThis.GenbidInvestor;
const OUR = "4101623015";

const bidder = (name, tax, price, won = false, reason = "") => ({ name, taxCode: tax, bidPrice: price, finalPrice: price, winPrice: won ? price : null, won, reason, discount: "" });
const doc = (key, o) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA", investorName: "Bệnh viện A", investorCode: "", location: "Tỉnh Quảng Nam", bidForm: "CHCT", field: "HH",
  publicDate: "2025-03-01T02:00:00.000Z", bidCloseDate: "2025-03-11T02:00:00.000Z", estimatedPrice: 1000, final: true, lots: [], ...o });
const lot = (price, bidders, o = {}) => ({ lotNo: "", lotName: "", price, goods: [], bidders, ...o });

const DOCS = {
  K1: doc("K1", { investorCode: "0100000001", lots: [lot(1000, [bidder("CTY X", "111", 900, true), bidder("CTY Y", "222", 950, false, "Không đáp ứng yêu cầu kỹ thuật của E-HSMT")])] }),
  // Cùng MST, tên khác (đổi tên): gộp.
  K2: doc("K2", { investorName: "BỆNH VIỆN A (TÊN MỚI)", investorCode: "0100000001", publicDate: "2026-01-05T02:00:00.000Z", lots: [lot(1000, [bidder("CTY X", "111", 800, true)])] }),
  // Cùng tên khác dấu / hoa thường (khoá tên): gộp, kể cả không có mã.
  K3: doc("K3", { investorName: "bệnh viện a", publicDate: "2024-06-01T02:00:00.000Z", lots: [lot(1000, [bidder("CTY X", "111", 980, true), bidder("CTY Z", "333", 990), bidder("Công ty Thảo Nguyên", OUR, 995, false, "Không đánh giá do nhà thầu có giá dự thầu xếp thứ 3")])] }),
  // Mã z… chung, tên khác: KHÔNG gộp (chỉ gợi ý).
  Z1: doc("Z1", { investorName: "Ngân hàng B - Chi nhánh 1", investorCode: "z000000001", location: "Thành phố Hà Nội", lots: [lot(500, [bidder("CTY Q", "444", 400, true)])] }),
  Z2: doc("Z2", { investorName: "Ngân hàng B - Chi nhánh 2", investorCode: "z000000001", location: "TP. Hà Nội", lots: [] }),
  // Hai phần (lô).
  M1: doc("M1", { investorName: "Cảng C", bidName: "Mua sắm máy phát điện dự phòng", estimatedPrice: 3000, lots: [
    lot(1000, [bidder("CTY X", "111", 700, true)], { lotNo: "P1", lotName: "Phần 1: Máy phát điện 100 kVA" }),
    lot(2000, [bidder("CTY Y", "222", 1900, true), bidder("CTY X", "111", 1950)], { lotNo: "P2", lotName: "Phần 2: Máy phát điện 200 kVA" })] }),
  // Không phải gói máy phát: bỏ.
  N1: doc("N1", { bidName: "Mua sắm điều hoà", lots: [] }),
};

test("gộp theo khoá tên đã có hoặc cùng MST; mã z… không gộp", () => {
  const idx = INV.build([], DOCS, { ownTax: OUR });
  const a = idx.find("Bệnh viện A");
  assert.equal(a.n, 3);
  assert.deepEqual(a.tenders.map((r) => r.key), ["K2", "K1", "K3"]); // mới đăng trước
  assert.equal(idx.find("BỆNH VIỆN A (TÊN MỚI)"), a);
  assert.deepEqual(a.codes.map((c) => [c.code, c.mst, c.n]), [["0100000001", true, 2]]);
  assert.equal(a.names.length, 3);
  const b1 = idx.find("Ngân hàng B - Chi nhánh 1"), b2 = idx.find("Ngân hàng B - Chi nhánh 2");
  assert.notEqual(b1, b2);
  assert.equal(idx.find("Mua sắm điều hoà"), null);
  assert.equal(idx.list.reduce((s, g) => s + g.n, 0), 6, "gói không phải máy phát không tính");
});

test("gợi ý nghi trùng: cùng mã z… có lý do, không tự gộp", () => {
  const idx = INV.build([], DOCS, {});
  const d = INV.dupes(idx.find("Ngân hàng B - Chi nhánh 1"), idx);
  assert.equal(d.length, 1);
  assert.equal(d[0].g.name, "Ngân hàng B - Chi nhánh 2");
  assert.match(d[0].why, /z000000001/);
  assert.deepEqual(INV.dupes(idx.find("Bệnh viện A"), idx), []);
});

test("tên chỉ khác chữ viết tắt là nghi trùng; tên chi nhánh khác nhau thì không", () => {
  const D = {
    a: doc("a", { investorName: "Công ty CP Điện X", lots: [] }), b: doc("b", { investorName: "Công ty Cổ phần Điện X", lots: [] }),
    c: doc("c", { investorName: "Trung tâm mạng miền Bắc", lots: [] }), d: doc("d", { investorName: "Trung tâm mạng miền Trung", lots: [] }),
  };
  const idx = INV.build([], D, {});
  assert.equal(INV.dupes(idx.find("Công ty CP Điện X"), idx)[0]?.g.name, "Công ty Cổ phần Điện X");
  assert.deepEqual(INV.dupes(idx.find("Trung tâm mạng miền Bắc"), idx), []);
});

test("số danh sách: đang mở, tổng giá gói, gói gần nhất, nhà thầu trung bình mỗi phần", () => {
  const open = { _key: "O1", notifyNo: "O1", bidName: "Mua sắm máy phát điện 50 kVA", investorName: "Bệnh viện A", publicDate: "2026-12-01T02:00:00.000Z", bidCloseDate: "2030-01-10T03:00:00.000Z", estimatedPrice: 500, open: true };
  const idx = INV.build([open], DOCS, {});
  const a = idx.find("Bệnh viện A");
  assert.equal(a.n, 4);
  assert.deepEqual(a.open.map((r) => r.key), ["O1"]);
  assert.equal(a.sum, 3500);
  assert.equal(a.last, "2026-12-01T02:00:00.000Z");
  assert.equal(a.lotsWithBidders, 3);
  assert.equal(a.avgNb, 2); // (2 + 1 + 3) / 3
  assert.equal(INV.build([], DOCS, {}).find("Cảng C").avgNb, 1.5);
});

test("chi tiết: giá trúng / giá gói chỉ khi đủ MIN_N phần; dưới ngưỡng thì chỉ liệt kê", () => {
  const idx = INV.build([], DOCS, { ownTax: OUR });
  const D = INV.detail(idx.find("Bệnh viện A"));
  assert.equal(D.ratio.n, 3);
  assert.equal(D.ratio.median, 0.9);
  assert.equal(D.ratio.min, 0.8);
  assert.equal(D.ratio.max, 0.98);
  assert.deepEqual(D.ratio.ids.slice().sort(), ["K1|0", "K2|0", "K3|0"]);
  // đ/kVA: 100 kVA × 1 máy (tên gói).
  assert.equal(D.perKva.median, 9);
  const c = INV.detail(idx.find("Cảng C"));
  assert.equal(c.ratio.n, 2);
  assert.equal(c.ratio.median, undefined);
  assert.deepEqual(c.ratio.values.map((x) => x.v), [0.7, 0.95]);
});

test("chi tiết: cạnh tranh, nhà thầu, lý do, công ty mình, theo năm", () => {
  const idx = INV.build([], DOCS, { ownTax: OUR });
  const D = INV.detail(idx.find("Bệnh viện A"));
  assert.deepEqual(D.competition.buckets.map((b) => b.n), [1, 2, 0, 0]);
  assert.equal(D.bidders[0].name, "CTY X");
  assert.equal(D.bidders[0].wins, 3);
  assert.deepEqual(D.reasons.map((r) => [r.id, r.n]), [["rank", 1], ["tech", 1]]);
  assert.deepEqual([D.own.joined.n, D.own.won.n, D.own.lost.n, D.own.pending.n], [1, 0, 1, 0]);
  assert.deepEqual(D.years.map((y) => [y.year, y.n]), [["2026", 1], ["2025", 1], ["2024", 1]]);
  assert.ok(D.signs?.quen, "CTY X trúng 3/3 phần: dấu hiệu 'quen' theo lockSigns");
  assert.deepEqual(D.forms.map((x) => [x.key, x.n]), [["CHCT", 3]]);
});

test("yêu cầu kỹ thuật: chỉ chữ có trong Chương V / xuất xứ yêu cầu; gói không có chữ thì không tính vào mẫu số", () => {
  const D0 = {
    r1: doc("r1", { config: { text: "Động cơ: thương hiệu thuộc nhóm nước G7. Hãng Cummins hoặc tương đương" }, lots: [lot(1000, [], { goods: [{ name: "Máy phát điện", reqOrigin: "Châu Âu" }] })] }),
    r2: doc("r2", { config: { text: "Xuất xứ: Trung Quốc" }, lots: [] }),
    r3: doc("r3", { lots: [] }),
  };
  const D = INV.detail(INV.build([], D0, {}).find("Bệnh viện A"));
  const n = Object.fromEntries(D.reqs.map((r) => [r.id, r.n]));
  assert.equal(D.withText.n, 2);
  assert.deepEqual(D.noText, ["r3"]);
  assert.equal(n.g7, 1); assert.equal(n.eu, 1); assert.equal(n.cn, 1);
});

test("gói bị huỷ, gói chưa có kết quả và phần không có nhà thầu trúng", () => {
  const D0 = { h: doc("h", { status: "DHTBMT", lots: [] }), p: doc("p", { final: false, lots: [lot(1000, [bidder("CTY X", "111", 900)])] }) };
  const g = INV.build([], D0, {}).find("Bệnh viện A");
  assert.equal(g.tenders.find((r) => r.key === "h").cancelled, true);
  const D = INV.detail(g);
  assert.equal(D.ratio.n, 0);
  assert.equal(D.decided.n, 0);
  assert.equal(D.bidders[0].wins, 0);
});

test("tỉnh hiện theo phần có tiền tố Tỉnh / Thành phố / TP.; lý do xếp nhóm theo chữ nguồn", () => {
  assert.equal(INV.provName("Xã A, Huyện B, Tỉnh Quảng Nam"), "Quảng Nam");
  assert.equal(INV.provName("TP. Hồ Chí Minh"), "Hồ Chí Minh");
  assert.equal(INV.provName(""), "");
  assert.equal(INV.mstOf("0100109106-001"), "0100109106-001");
  assert.equal(INV.mstOf("z000012510"), "");
  assert.equal(INV.reasonKind("Không đánh giá do nhà thầu có giá dự thầu xếp thứ 3"), "rank");
  assert.equal(INV.reasonKind("Không đáp ứng yêu cầu kỹ thuật của E-HSMT"), "tech");
  assert.equal(INV.reasonKind("Không đáp ứng về năng lực và kinh nghiệm"), "cap");
  assert.equal(INV.reasonKind("E-HSDT không hợp lệ"), "valid");
  assert.equal(INV.reasonKind("Không đáp ứng yêu cầu của E-HSMT"), "other");
});
