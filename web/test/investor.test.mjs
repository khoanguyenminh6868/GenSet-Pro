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
  // đ/kVA: hàng trúng không ghi số máy → không tính (không mặc định 1 máy).
  assert.equal(D.perKva.n, 0);
  assert.ok(D.lots.every((l) => l.kvaWhy === "hàng trúng không ghi số máy"));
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

test("yêu cầu kỹ thuật: thêm Phân tích của gói ĐANG MỞ, mỗi gói một lần, ghi rõ đang mở / đã đóng / chưa có Phân tích", () => {
  const D0 = { c1: doc("c1", { config: { text: "Xuất xứ: G7" }, lots: [] }), c2: doc("c2", { lots: [] }) };
  const t = (k, o = {}) => ({ _key: k, notifyNo: k, bidName: "Mua sắm máy phát điện 200 kVA", investorName: "Bệnh viện A", open: true, ...o });
  const done = (result) => ({ status: "done", result });
  const ANA = {
    o1: done({ summary: "Mua 1 máy phát 200 kVA", highlights: [{ severity: "critical", title: "Động cơ xuất xứ G7", detail: "Động cơ phải thuộc nhóm nước G7", quote: "Xuất xứ động cơ: G7", recommendation: "Chào hàng Trung Quốc thì bị loại" }], restrictiveClauses: ["Đầu phát sản xuất tại Châu Âu"] }),
    // Gói đang mở mà cũng có bidhist có Chương V (cả hai nguồn): chỉ tính một lần.
    o2: done({ highlights: [{ title: "G7", detail: "", quote: "Thương hiệu G7" }] }),
    // Phân tích chưa xong / lỗi: chưa có.
    o3: { status: "running" }, o4: { status: "error", error: "x" },
    // Gói đã đóng có Phân tích (Phân tích lúc còn mở, hay bản `specs` của gói cũ): VẪN dùng (điều phối 12/12/2026).
    c2: { ...done({ restrictiveClauses: ["Xuất xứ G7"] }), analyzedAt: "2026-11-20T00:00:00Z" },
  };
  const docs = { ...D0, c1: { ...D0.c1, at: "2026-11-26T08:00:00Z" }, o2: doc("o2", { config: { text: "Động cơ G7" }, lots: [] }) };
  const tenders = [t("o1"), t("o2"), t("o3"), t("o4"), t("o5"), t("cx", { open: true, cancelled: true })];
  const g = INV.build(tenders, docs, { analyses: (k) => ANA[k] || null }).find("Bệnh viện A");
  const D = INV.detail(g);
  const n = Object.fromEntries(D.reqs.map((r) => [r.id, r]));
  // Có chữ: c1 (đã đóng, Chương V), c2 (đã đóng, Phân tích), o1 (Phân tích), o2 (cả hai, một lần) → 4 gói.
  assert.equal(D.withText.n, 4);
  assert.equal(n.g7.n, 4); assert.equal(n.g7.open, 2); assert.equal(n.g7.closed, 2);
  assert.equal(n.eu.n, 1);
  // "Trung Quốc" chỉ có ở recommendation (lời khuyên của Agent): không tính.
  assert.equal(n.cn.n, 0);
  assert.deepEqual(D.reqSrc.open.ids.sort(), ["o1", "o2"]);
  assert.deepEqual(D.reqSrc.openAna.ids.sort(), ["o1", "o2"]);
  assert.deepEqual(D.reqSrc.closed.ids.sort(), ["c1", "c2"]);
  assert.deepEqual(D.reqSrc.closedAna.ids, ["c2"]);
  // o3, o4 (Phân tích chưa xong / lỗi), o5 (không có): chưa có Phân tích. Gói huỷ cx (không chữ) là gói đã đóng thiếu chữ.
  assert.deepEqual(D.reqSrc.openNoAna.ids.sort(), ["o3", "o4", "o5"]);
  assert.deepEqual(D.reqSrc.closedNo.ids.sort(), ["cx"]);
  assert.equal(D.reqSrc.loading.n, 0);
  // Ngày dữ liệu mới nhất: giờ đọc lịch sử thầu của c1 (26/11) mới hơn giờ Phân tích của c2 (20/11).
  assert.equal(D.reqSrc.latest, "2026-11-26T08:00:00Z");
  // Trang chưa tải xong Phân tích (analyses = null): "đang tải", không ghi "chưa có Phân tích".
  const L = INV.detail(INV.build(tenders, docs, { analyses: null }).find("Bệnh viện A"));
  assert.equal(L.reqSrc.openNoAna.n, 0);
  assert.deepEqual(L.reqSrc.loading.ids.sort(), ["o1", "o3", "o4", "o5"]);
  assert.equal(L.withText.n, 2); // c1, o2 (Chương V)
  // Tải Phân tích LỖI (analyses = "error"): ghi riêng "không tải được", KHÔNG ghi chưa có, cũng không "đang tải".
  const F = INV.detail(INV.build(tenders, docs, { analyses: "error" }).find("Bệnh viện A"));
  assert.equal(F.reqSrc.openNoAna.n, 0);
  assert.equal(F.reqSrc.loading.n, 0);
  assert.deepEqual(F.reqSrc.failed.ids.sort(), ["o1", "o3", "o4", "o5"]);
  assert.equal(F.withText.n, 2);
  // Tự cập nhật: Phân tích mới về thì lần dựng sau có (không lịch, không lưu).
  const D2 = INV.detail(INV.build(tenders, docs, { analyses: (k) => ({ ...ANA, o5: done({ summary: "Yêu cầu xuất xứ Việt Nam" }) })[k] || null }).find("Bệnh viện A"));
  assert.equal(D2.reqSrc.openNoAna.n, 2);
  assert.equal(Object.fromEntries(D2.reqs.map((r) => [r.id, r.n])).vn, 1);
});

test("phụ kiện (điều phối 12/12/2026): giảm chấn, sạc ắc quy, phao, nước giải nhiệt, ống khói / tiêu âm, đường ống nhiên liệu là phụ kiện; chống sét, dầu diesel, xăng, lọc riêng là hàng khác", () => {
  const acc = ["Cao su giảm chấn", "Bộ sạc ắc qui tự động", "Phao báo mức dầu", "Nước giải nhiệt loại ELC (200 lít/phuy)", "Ông thoát khói, gia công +bulon",
    "Bọc cách nhiệt Pô giảm âm", "Hệ thống ống dẫn khí thải nối dài từ máy ra ngoài phòng máy", "Hệ thống dẫn gió nóng và bạt nối mềm", "Chụp thoát gió từ két nước",
    "Đường ống nhiên liệu: - Đường ống cấp dầu", "Đường ống dầu cấp, dầu hồi", "Cút chuyển hướng ống thoát khói", "HỆ THỐNG NHIÊN LIỆU TỪ ỐNG XUẤT DẦU", "Dầu bôi trơn", "Tiêu âm"];
  const other = ["Bộ chống sét", "Cắt lọc sét 3 pha 100/160KA", "Dầu Diesel chạy máy", "Dầu DO 0,05S-II", "Xăng E5- Ron 92", "Nhiên liệu chạy thử", "Lọc nhiên liệu", "Bộ lọc khí", "Lọc dầu 1R-0756"];
  for (const name of acc) assert.deepEqual(INV.otherGoods([{ name, qty: 1, unitPrice: 1 }]), [], name);
  for (const name of other) assert.equal(INV.otherGoods([{ name, qty: 1, unitPrice: 1 }]).length, 1, name);
  // Tổ máy vẫn là tổ máy; "dầu diesel cho máy phát" vẫn là dầu (hàng khác).
  assert.deepEqual(INV.otherGoods([{ name: "Máy phát điện 100 kVA", qty: 1 }]), []);
  assert.equal(INV.otherGoods([{ name: "Dầu diesel cho máy phát điện", qty: 1 }]).length, 1);
  // Cả phần: có dòng dầu diesel thì không vào thống kê giá (lý do ghi ở bảng).
  const d = doc("F1", { lots: [lot(1000, [bidder("CTY X", "111", 900, true)], { goods: [{ name: "Máy phát điện 100 kVA", qty: 1, unitPrice: 800 }, { name: "Dầu Diesel chạy máy", qty: 200, unitPrice: 0.5 }] })] });
  const [l] = INV.lotRowsOf("F1", d, "");
  assert.match(l.priceWhy, /hàng khác máy phát \(Dầu Diesel chạy máy\)/);
  assert.equal(l.ratio, null);
  const d2 = doc("F2", { lots: [lot(1000, [bidder("CTY X", "111", 900, true)], { goods: [{ name: "Máy phát điện 100 kVA", qty: 1, unitPrice: 800 }, { name: "Phao báo mức dầu", qty: 1, unitPrice: 5 }] })] });
  assert.equal(INV.lotRowsOf("F2", d2, "")[0].ratio, 0.9);
});

test("anaTextOf: chỉ Phân tích xong và là đối tượng; bỏ lời khuyên / câu hỏi của Agent", () => {
  assert.equal(INV.anaTextOf(null), "");
  assert.equal(INV.anaTextOf({ status: "done", result: [] }), "");
  assert.equal(INV.anaTextOf({ status: "done", result: "x" }), "");
  assert.equal(INV.anaTextOf({ status: "pending", result: { summary: "G7" } }), "");
  const s = INV.anaTextOf({ status: "done", result: { summary: "A", questionsForClarification: ["Có chấp nhận Trung Quốc?"], technicalSpecs: [{ item: "Công suất", requirement: "200 kVA", quote: null }], generatorSets: [{ qty: 1, quote: "01 máy 200kVA" }] } });
  assert.match(s, /200 kVA/); assert.match(s, /01 máy/);
  assert.doesNotMatch(s, /Trung Quốc/);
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

// Soát #1488 B1: đ/kVA và giá trúng / giá gói chỉ tính phần Hàng hoá thật sự mua máy phát.
const set = (name, qty, unitPrice, o = {}) => ({ name, qty, unit: "Máy", unitPrice, code: "", desc: "", ...o });
test("B1: đ/kVA đọc số máy và kVA từ dòng hàng trúng; tên '7±0,5KVA' là 7 kVA", () => {
  const D0 = {
    a: doc("a", { lots: [lot(1000, [bidder("X", "111", 900, true)], { goods: [set("Máy phát điện diesel 100 kVA", 2, 400), set("Tủ ATS 200A", 2, 50, { unit: "Tủ" })] })] }),
    b: doc("b", { bidName: "Mua sắm máy nổ phát điện chạy xăng, công suất 7±0,5KVA", lots: [lot(1000, [bidder("X", "111", 700, true)], { goods: [set("Máy nổ phát điện chạy xăng", 1, 700)] })] }),
  };
  const ls = INV.detail(INV.build([], D0, {}).find("Bệnh viện A")).lots;
  const a = ls.find((l) => l.key === "a"), b = ls.find((l) => l.key === "b");
  assert.equal(a.perKva, 900 / (100 * 2));
  assert.equal(a.priceWhy, "");
  assert.equal(b.kva, 7);
  assert.equal(b.perKva, 100);
});

test("B1 ca âm: xây lắp, hỗn hợp, phần có hàng khác máy phát, kVA chỉ ở bản tóm tắt HSMT → không vào thống kê giá", () => {
  const D0 = {
    xl: doc("xl", { field: "XL", bidName: "Xây dựng Nhà ở công vụ; Nhà để máy phát điện 75 kVA", lots: [lot(1000, [bidder("X", "111", 900, true)], { goods: [set("Máy phát điện 75 kVA", 1, 100)] })] }),
    hh: doc("hh", { field: "HON_HOP", lots: [lot(1000, [bidder("X", "111", 900, true)])] }),
    mix: doc("mix", { bidName: "Thiết bị điều hòa không khí, máy phát điện", lots: [lot(1000, [bidder("X", "111", 900, true)], { goods: [
      set("Máy điều hoà không khí Package giấu trần nối ống gió", 12, 60, { unit: "Bộ" }), set("Máy phát điện chạy dầu diesel 7 kVA", 1, 50)] })] }),
    pipe: doc("pipe", { bidName: "Mua sắm ống thép đen đúc các loại, Máy phát điện 3 pha", lots: [lot(1000, [bidder("X", "111", 950, true)], { goods: [
      set("Ống thép đen đúc D114", 1500, 0.3, { unit: "Ống" }), set("Máy phát điện 3 pha loại 15kW", 5, 30)] })] }),
    cfg: doc("cfg", { bidName: "Mua sắm máy phát điện", config: { kvas: [{ v: 58, u: "kVA" }] }, lots: [lot(1000, [bidder("X", "111", 900, true)], { goods: [set("Máy phát điện 1 pha", 5, 180)] })] }),
    acc: doc("acc", { lots: [lot(1000, [bidder("X", "111", 900, true)], { goods: [set("Máy phát điện 100 kVA", 1, 800), set("Vỏ cách âm", 1, 50, { unit: "Bộ" }), set("Bình ắc quy 12V", 2, 5, { unit: "Bình" })] })] }),
  };
  const D = INV.detail(INV.build([], D0, {}).find("Bệnh viện A"));
  const l = (k) => D.lots.find((x) => x.key === k);
  assert.match(l("xl").priceWhy, /Xây lắp/);
  assert.match(l("hh").priceWhy, /Hỗn hợp/);
  assert.match(l("mix").priceWhy, /hàng khác máy phát \(Máy điều hoà/);
  assert.match(l("pipe").priceWhy, /Ống thép/);
  for (const k of ["xl", "hh", "mix", "pipe"]) { assert.equal(l(k).ratio, null, k); assert.equal(l(k).perKva, null, k); }
  assert.equal(l("cfg").perKva, null); // 58 kVA chỉ ở bản tóm tắt HSMT, dòng hàng không ghi kVA
  assert.equal(l("cfg").kvaWhy, "không đọc được công suất");
  assert.equal(l("acc").priceWhy, ""); // vỏ cách âm, ắc quy là phụ kiện của tổ máy
  assert.equal(l("acc").perKva, 9);
  assert.deepEqual(D.ratio.ids.sort(), ["acc|0", "cfg|0"]);
  assert.equal(D.ratio.median, undefined); // 2 phần < MIN_N
  assert.equal(D.perKva.n, 1);
});

test("gói đã xoá không hiện; 'Toàn quốc' không phải tỉnh; #cdt/100% không ném lỗi", () => {
  const D0 = { a: doc("a", { location: "Toàn quốc", lots: [] }), b: doc("b", { lots: [] }) };
  const g = INV.build([], D0, { deleted: { b: { at: "x" } } }).find("Bệnh viện A");
  assert.deepEqual(g.tenders.map((r) => r.key), ["a"]);
  assert.deepEqual(g.provs, []);
  assert.equal(INV.provName("Toàn quốc"), "");
  assert.equal(INV.decodeHash("100%"), "100%");
  assert.equal(INV.decodeHash("B%E1%BB%87nh"), "Bệnh");
});

test("lý do về giá / thứ hạng nhận nhiều cách viết; trượt kỹ thuật thắng chữ xếp hạng", () => {
  for (const s of ["Không đánh giá", "Không phải giá chào thấp nhất", "Giá dự thầu không phải thấp nhất", "Nhà thầu có giá chào thầu cao hơn nhà thầu trúng thầu (Đánh giá theo quy trình 02)",
    "XH 3", "Không xét", "Giá chào không cạnh tranh", "Nhà thầu vượt qua bước đánh giá về kỹ thuật nhưng giá chào thầu không phải là thấp nhất (xếp hạng 2)"]) assert.equal(INV.reasonKind(s), "rank", s);
  assert.equal(INV.reasonKind("Không xếp hạng (do không đáp ứng yêu cầu kỹ thuật nêu trong e-HSMT)"), "tech");
  assert.equal(INV.reasonKind("E-HSDT của nhà thầu được đánh giá không đáp ứng yêu cầu của E-HSMT về kỹ thuật nên không được đánh giá tiếp"), "tech");
  assert.equal(INV.reasonKind("Không đáp ứng về năng lực và kinh nghiệm"), "cap");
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

test("yêu cầu kỹ thuật: reqtext (Chương V Sync đã đọc cho gói MỚI) là nguồn chữ của gói đang mở; không trùng khi bidhist đã có chữ; không phải AI", () => {
  const t = (k, o = {}) => ({ _key: k, notifyNo: k, bidName: "Mua sắm máy phát điện 200 kVA", investorName: "Bệnh viện A", open: true, ...o });
  const RQ = { n1: { notifyNo: "n1", text: "Động cơ xuất xứ G7. Đầu phát Châu Âu", src: "Chương V trong thông báo mời thầu", at: "2026-12-05T01:00:00Z" },
    n2: { notifyNo: "n2", text: "Xuất xứ G7", src: "Chương V trong thông báo mời thầu", at: "2026-12-06T01:00:00Z" } };
  const docs = { n2: doc("n2", { config: { text: "Xuất xứ G7 (bidhist)", src: "HSMT webform" }, lots: [] }) };
  const tenders = [t("n1"), t("n2"), t("n3")];
  const g = INV.build(tenders, docs, { analyses: () => null, reqtexts: RQ }).find("Bệnh viện A");
  const D = INV.detail(g), n = Object.fromEntries(D.reqs.map((r) => [r.id, r]));
  assert.equal(D.withText.n, 2); // n1 (reqtext), n2 (bidhist; reqtext của n2 không tính lần hai)
  assert.equal(n.g7.n, 2); assert.equal(n.eu.n, 1);
  assert.deepEqual(D.reqSrc.openNoAna.ids, ["n3"]); // n1 có chữ từ reqtext nên không còn là "chưa có Phân tích"
  assert.equal(D.reqSrc.latest, "2026-12-05T01:00:00Z"); // ngày dữ liệu mới nhất: giờ Sync đọc Chương V của n1
  const row = g.tenders.find((r) => r.key === "n1");
  assert.equal(row.cfgSrc, "Chương V trong thông báo mời thầu");
  assert.equal(g.tenders.find((r) => r.key === "n2").cfgSrc, "HSMT webform"); // bidhist ưu tiên
  // Không có reqtext: như trước.
  const g0 = INV.build(tenders, docs, { analyses: () => null }).find("Bệnh viện A");
  assert.equal(INV.detail(g0).withText.n, 1);
});

test("thông tin đơn vị (investor/<mã>): mỗi mã một mục, không gộp z…; trang không có / chưa lấy / đang tải; link nguồn chỉ muasamcong", () => {
  const g = { codes: [{ code: "0100000001", mst: true, n: 2, ids: ["a"] }, { code: "z000000001", mst: false, n: 1, ids: ["b"] }, { code: "z000000002", mst: false, n: 1, ids: ["c"] }] };
  const info = {
    "0100000001": { code: "0100000001", street: "Số 1 (giả)", ward: "Phường A (giả)", province: "Tỉnh B (giả)", fetchedAt: "2026-12-01T00:00:00Z", src: "https://muasamcong.mof.gov.vn/x" },
    z000000001: { code: "z000000001", notFound: true, fetchedAt: "2026-12-01T00:00:00Z", src: "javascript:alert(1)" },
  };
  const r = INV.infoOf(g, info);
  assert.deepEqual(r.map((x) => [x.code, x.state, x.address, x.src]), [
    ["0100000001", "ok", "Số 1 (giả), Phường A (giả), Tỉnh B (giả)", "https://muasamcong.mof.gov.vn/x"],
    ["z000000001", "notFound", "", ""],
    ["z000000002", "none", "", ""],
  ]);
  assert.deepEqual(INV.infoOf(g, undefined).map((x) => x.state), ["loading", "loading", "loading"]);
  assert.deepEqual(INV.infoOf({ codes: [] }, info), []);
  assert.equal(INV.addressOf({ street: "", ward: "Xã C", province: null }), "Xã C");
});

test("yêu cầu kỹ thuật: reqtext tải LỖI → gói đang mở không có chữ khác ghi 'không tải được chữ yêu cầu', không ghi chưa có Phân tích / đang tải", () => {
  const t = (k) => ({ _key: k, notifyNo: k, bidName: "Mua sắm máy phát điện 200 kVA", investorName: "Bệnh viện A", open: true });
  const docs = { n2: doc("n2", { config: { text: "Xuất xứ G7" }, lots: [] }) };
  const g = INV.build([t("n1"), t("n2"), t("n3")], docs, { analyses: () => null, reqtexts: "error" }).find("Bệnh viện A");
  const D = INV.detail(g);
  assert.deepEqual(D.reqSrc.reqFailed.ids.sort(), ["n1", "n3"]); // n2 có chữ từ bidhist
  assert.equal(D.reqSrc.openNoAna.n, 0);
  assert.equal(D.reqSrc.loading.n, 0);
  assert.equal(D.withText.n, 1);
  // Không lỗi (reqtext tải được, rỗng): như trước, ghi chưa có Phân tích.
  const g2 = INV.build([t("n1"), t("n2"), t("n3")], docs, { analyses: () => null, reqtexts: {} }).find("Bệnh viện A");
  assert.equal(INV.detail(g2).reqSrc.reqFailed.n, 0);
  assert.equal(INV.detail(g2).reqSrc.openNoAna.n, 2);
});
