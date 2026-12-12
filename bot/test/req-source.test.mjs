// Nguồn chữ của mục "Yêu cầu kỹ thuật hay gặp" làm trong Sync hằng ngày (điều phối 12/12/2026, Khoa chốt: KHÔNG lịch tháng, KHÔNG AI):
// hàm thuần ở sync-pure.js. Dữ liệu GIẢ (cấu trúc bidhist thật: config.text, lots[].goods[].reqOrigin, url; notice/<TBMT>.chapters).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

const H = (key, o = {}) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA", url: "https://muasamcong.mof.gov.vn/x", lots: [], ...o });

test("không còn lịch tháng / phần đếm cần Claude (monthlyDue, reqAiPending)", () => {
  assert.equal(P.monthlyDue, undefined);
  assert.equal(P.reqAiPending, undefined);
});

test("gói cũ thiếu chữ yêu cầu: không config.text, không xuất xứ yêu cầu, không Phân tích, không reqtext; không đọc lại; không gói đã đánh dấu không đọc được", () => {
  const bh = [
    H("A1", { config: { text: "Xuất xứ: G7" } }),
    H("A2", { lots: [{ goods: [{ name: "Máy phát điện", reqOrigin: "Châu Âu" }] }] }),
    H("A3"), // có Phân tích
    H("A4"), // thiếu
    H("A5", { config: { text: "", src: "không có tệp HSMT" } }), // thiếu nhưng đã đọc (cache)
    H("A6", { bidName: "Mua sắm điều hoà" }), // không phải máy phát
    H("A7", { url: "" }), // không có trang kết quả
    H("A8", { config: { text: "", unreadable: true } }), // đã đánh dấu tệp không đọc được
    H("A9"), // có reqtext
    null,
  ];
  const ana = new Set(["A3"]), cache = { A5: { kvas: [], text: "" } }, reqIds = new Set(["A9"]);
  assert.deepEqual(P.reqFillTargets(bh, ana, cache, { reqIds }).map((d) => d.notifyNo), ["A4"]);
  // Chạy dở: A4 đọc xong (vào cache) → lượt sau không còn gì (tự dừng).
  assert.deepEqual(P.reqFillTargets(bh, ana, { ...cache, A4: { kvas: [] } }, { reqIds }), []);
  assert.deepEqual(P.reqFillTargets([], ana, {}), []);
  assert.equal(P.reqTextMissing(H("x", { config: { text: "  " } }), new Set()), true);
  assert.equal(P.reqTextMissing(H("x"), new Set(), new Set(["x"])), false);
});

test("gói cũ: tối đa 10 gói mỗi Sync, gói mới nhất trước; hết thì rỗng", () => {
  const bh = Array.from({ length: 25 }, (_, i) => H("IB26" + String(100 + i).padStart(8, "0")));
  const first = P.reqFillTargets(bh, new Set(), {});
  assert.equal(first.length, 10);
  assert.equal(P.REQ_BACKFILL_MAX, 10);
  assert.equal(first[0].notifyNo, "IB2600000124"); // mới nhất trước
  const cache = Object.fromEntries(first.map((d) => [d.notifyNo, { kvas: [] }]));
  assert.equal(P.reqFillTargets(bh, new Set(), cache).length, 10);
  const all = Object.fromEntries(bh.map((d) => [d.notifyNo, { kvas: [] }]));
  assert.deepEqual(P.reqFillTargets(bh, new Set(), all), []);
  assert.equal(P.REQ_UNREADABLE_TRIES, 2);
});

test("gói mới: Chương V trong thông báo mời thầu đã đọc → reqtext gọn; không có chương V thì không; không mở thêm trang", () => {
  const lines = ["Công suất: 500 kVA, 3 pha", "Động cơ: Cummins hoặc tương đương, xuất xứ G7", "Đầu phát: Stamford, xuất xứ Châu Âu", "Điều khoản thanh toán chuyển khoản 30 ngày", "Số lượng: 02 tổ"];
  const body = Array.from({ length: 400 }, (_, i) => `Dòng giả số ${i}: không liên quan đến yêu cầu`).concat(lines).join("\n");
  const notice = { notifyNo: "IB2600000001", chapters: [{ name: "Chương III. Tiêu chuẩn đánh giá", text: "x".repeat(900) }, { name: "Chương V. Yêu cầu về kỹ thuật", text: body }] };
  const rq = P.noticeReqText(notice);
  assert.ok(rq && rq.text.includes("G7") && rq.text.includes("Châu Âu"));
  assert.ok(!rq.text.includes("Điều khoản thanh toán"), "chỉ dòng yêu cầu kỹ thuật, như config.text");
  assert.ok(rq.text.length < body.length / 4 && rq.text.length <= 6000, "gọn hơn nhiều so với chương gốc");
  assert.match(rq.src, /Chương V/);
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương III", text: body }] }), null);
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương VII. Mẫu hợp đồng", text: body }] }), null, "VII không phải V");
  assert.equal(P.noticeReqText({ chapters: [{ name: "Chương V", text: "ngắn" }] }), null);
  assert.equal(P.noticeReqText({ chapters: [] }), null);
  assert.equal(P.noticeReqText(null), null);
  // Đo (dữ liệu giả): chương V hơn 20 KB chữ → doc reqtext cỡ vài trăm byte.
  const bytes = JSON.stringify({ notifyNo: "IB2600000001", ...rq }).length;
  assert.ok(bytes < 1500, `doc reqtext ${bytes} byte`);
});

test("bidhist từ trang kết quả Sync: cùng dạng historyRound; không ghi đè bản đầy đủ hơn bằng bản thiếu", () => {
  const lot = (n) => ({ lotNo: "", bidders: Array.from({ length: n }, (_, i) => ({ name: "Nhà thầu giả " + i, taxCode: "01000000" + i })) });
  const feedT = { notifyNo: "IB2600000002", bidName: "Mua máy phát điện", investorName: "Bệnh viện giả", investorCode: "vn0100000001", location: "Hà Nội", publicDate: "2026-12-01T01:00:00Z", estimatedPrice: 1e9 };
  const h = P.histFromFeed(feedT);
  assert.equal(h.investorCode, "0100000001"); // bỏ tiền tố vn như histTender
  assert.equal(h.notifyNo, "IB2600000002");
  const fresh = { ...h, final: false, source: "kqmt", lots: [lot(2)], url: "u", at: "t2" };
  assert.equal(P.histKeepFuller(null, fresh), fresh); // chưa có: ghi
  assert.equal(P.histKeepFuller(null, { ...fresh, lots: [] }), null); // trang không có nhà thầu: không ghi
  // Bản cũ đã có kết quả cuối, bản mới chỉ biên bản mở thầu: giữ cũ.
  assert.equal(P.histKeepFuller({ ...fresh, final: true, lots: [lot(3)] }, fresh), null);
  // Cùng mức nhưng ít nhà thầu hơn: giữ cũ. Có kết quả cuối: thay, giữ config cũ và trường bản cũ có mà bản mới không có.
  assert.equal(P.histKeepFuller({ ...fresh, lots: [lot(3)] }, fresh), null);
  const old = { ...fresh, lots: [lot(1)], config: { text: "G7", kvas: [] }, winnerTax: ["x"] };
  const up = P.histKeepFuller(old, { ...fresh, final: true, lots: [lot(2)] });
  assert.equal(up.final, true);
  assert.deepEqual(up.config, old.config);
  assert.deepEqual(up.winnerTax, ["x"]);
});
