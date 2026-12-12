// Bù nguồn "Yêu cầu kỹ thuật hay gặp" mỗi tháng (genbid-sync.js reqfill, điều phối 12/12/2026): hàm thuần ở sync-pure.js.
// Dữ liệu GIẢ (cấu trúc bidhist thật: config.text, lots[].goods[].reqOrigin, url).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

const vn = (s) => Date.parse(s.replace(" ", "T") + ":00+07:00");
const SLOTS = ["10:10", "14:10", "18:10"];
const H = (key, o = {}) => ({ notifyNo: key, bidName: "Mua sắm máy phát điện 100 kVA", url: "https://muasamcong.mof.gov.vn/x", lots: [], ...o });

test("gói thiếu chữ yêu cầu: không config.text, không xuất xứ yêu cầu, không Phân tích; không đọc lại gói đã đọc HSMT", () => {
  const bh = [
    H("A1", { config: { text: "Xuất xứ: G7" } }),
    H("A2", { lots: [{ goods: [{ name: "Máy phát điện", reqOrigin: "Châu Âu" }] }] }),
    H("A3"), // có Phân tích
    H("A4"), // thiếu
    H("A5", { config: { text: "", src: "không có tệp HSMT" } }), // thiếu nhưng đã đọc (cache)
    H("A6", { bidName: "Mua sắm điều hoà" }), // không phải máy phát
    H("A7", { url: "" }), // không có trang kết quả
    null,
  ];
  const ana = new Set(["A3"]), cache = { A5: { kvas: [], text: "" } };
  assert.deepEqual(P.reqFillTargets(bh, ana, cache).map((d) => d.notifyNo), ["A4"]);
  // Chạy dở: A4 đọc xong (vào cache) → lượt sau không còn gì.
  assert.deepEqual(P.reqFillTargets(bh, ana, { ...cache, A4: { kvas: [] } }), []);
  assert.deepEqual(P.reqFillTargets([], ana, {}), []);
  // Phần cần Claude: gói máy phát chưa có Phân tích (A1, A2, A4, A5, A7).
  assert.equal(P.reqAiPending(bh, ana), 5);
  assert.equal(P.reqTextMissing(H("x", { config: { text: "  " } }), new Set()), true);
});

test("lịch tháng: ngày làm việc đầu tháng sau Sync; cuối tuần; sát mốc; tháng đã xong; sang tháng; hai máy", () => {
  const at = (t, o = {}) => P.monthlyDue({ now: vn(t), slots: SLOTS, host: "PC1", lastSync: "2026-12-01 10:10", ...o });
  assert.equal(at("2026-12-01 09:00").why, "chờ Sync đầu ngày");
  assert.equal(at("2026-12-01 10:30", { lastSync: "2026-11-30 18:10" }).why, "Sync hôm nay chưa chạy xong");
  assert.deepEqual(at("2026-12-01 10:30"), { due: true, why: "", month: "2026-12" });
  assert.equal(at("2026-12-01 13:50").why, "sắp tới Sync 14:10");
  assert.equal(P.monthlyDue({ now: vn("2026-11-01 11:00"), lastSync: "2026-11-01 10:10" }).why, "cuối tuần"); // Chủ nhật
  assert.equal(P.monthlyDue({ now: vn("2026-11-02 11:00"), lastSync: "2026-11-02 10:10" }).due, true); // thứ Hai = ngày làm việc đầu tháng
  const done = { month: "2026-12", doneAt: "2026-12-01T08:00:00Z" };
  assert.equal(at("2026-12-02 11:00", { lastSync: "2026-12-02 10:10", round: done }).why, "tháng 2026-12 đã xong");
  assert.equal(P.monthlyDue({ now: vn("2027-01-01 11:00"), lastSync: "2027-01-01 10:10", round: done }).due, true);
  // Chưa xong: ngày làm việc sau vẫn làm tiếp.
  assert.equal(at("2026-12-03 11:00", { lastSync: "2026-12-03 10:10", round: { month: "2026-12", host: "PC1" } }).due, true);
  const now = vn("2026-12-01 11:00"), base = { now, lastSync: "2026-12-01 10:10", host: "PC1" };
  assert.equal(P.monthlyDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: new Date(now + 6e5).toISOString() } }).why, "máy sandbox đang làm");
  assert.equal(P.monthlyDue({ ...base, round: { month: "2026-12", host: "sandbox", leaseUntil: new Date(now - 6e4).toISOString() } }).due, true);
});
