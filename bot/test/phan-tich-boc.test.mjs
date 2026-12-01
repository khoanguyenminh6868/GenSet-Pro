// result.json của Phân tích bọc theo dạng tài liệu web (IB2600601829, 30/11/2026): bot gỡ lớp bọc (unwrapAnalysis).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

const inner = { summary: "Mua 2 tổ máy", keyInfo: { generatorCapacity: "80 kVA" }, generatorSets: [{ qty: 1, primeKva: 80 }], technicalSpecs: [], highlights: [] };

test("đối tượng ANALYSIS_SHAPE đúng dạng: giữ nguyên", () => {
  const u = P.unwrapAnalysis(inner);
  assert.equal(u.result, inner);
  assert.equal(u.wrapped, 0);
  assert.equal(u.error, "");
  assert.deepEqual(u.notes, []);
});

test("bọc một lớp theo dạng tài liệu web: gỡ, lấy notes của lớp bọc", () => {
  const raw = { status: "done", result: inner, notes: ["Trang 3 là scan"], analyzedAt: "2026-11-30T20:54:09Z", by: "hsmt-worker" };
  const u = P.unwrapAnalysis(raw);
  assert.equal(u.result, inner);
  assert.equal(u.wrapped, 1);
  assert.equal(u.error, "");
  assert.deepEqual(u.notes, ["Trang 3 là scan"]);
});

test("bản ghi web cũ: hai lớp, lớp ngoài có highlights / generatorSets bot tự thêm", () => {
  const raw = { status: "done", result: { status: "done", result: inner, notes: [], analyzedAt: "x", by: "hsmt-worker", highlights: [], generatorSets: [] }, notes: [], analyzedAt: "y", by: "hsmt-worker" };
  const u = P.unwrapAnalysis(raw);
  assert.equal(u.result, inner);
  assert.equal(u.wrapped, 2);
});

test("có keyInfo ở cấp trên: không gỡ dù có trường result", () => {
  const odd = { ...inner, result: { a: 1 } };
  assert.equal(P.unwrapAnalysis(odd).result, odd);
});

test("lớp ngoài có khoá lạ: không gỡ", () => {
  const raw = { status: "done", result: inner, foo: 1 };
  const u = P.unwrapAnalysis(raw);
  assert.equal(u.wrapped, 0);
  assert.match(u.error, /không có trường nào/);
});

// ---------- missedAuto: lưới an toàn của chuỗi tự động sau Sync ----------
const NOW = Date.parse("2026-12-01T03:10:00Z");
const isAuto = (n) => /m[áa]y\s*ph[áa]t\s*đi[ệe]n/i.test(String(n || "").normalize("NFC"));
const T = (o = {}) => ({ notifyNo: "IB2600601829", bidName: "Mua sắm máy phát điện cho đài", publicDate: "2026-11-30T15:23:00Z", bidCloseDate: "2026-12-10T03:00:00Z", ...o });
const hsmt = { IB2600601829: { files: [{ name: "a.pdf" }] } };
const run = (docs, opts = {}) => P.missedAuto([T(opts.t)], { hsmt, ...docs }, { nowMs: NOW, isAuto, ...opts });

test("missedAuto: chưa từng có yêu cầu Phân tích → gửi Phân tích", () => {
  const r = run({});
  assert.equal(r.length, 1);
  assert.equal(r[0].action, "analysis");
  assert.match(r[0].why, /chưa có yêu cầu/);
});

test("missedAuto: yêu cầu đang chờ / vừa gửi / tên không phải máy phát / chưa có tệp / quá 7 ngày / đã đóng → không gửi", () => {
  assert.equal(run({ analysisreq: { IB2600601829: { requestedAt: "2026-12-01T03:00:00Z" } } }).length, 0);
  assert.equal(run({}, { skip: new Set(["IB2600601829"]) }).length, 0);
  assert.equal(run({}, { t: { bidName: "Tư vấn lập hồ sơ" } }).length, 0);
  assert.equal(P.missedAuto([T()], {}, { nowMs: NOW, isAuto }).length, 0);
  assert.equal(run({}, { t: { publicDate: "2026-11-20T00:00:00Z" } }).length, 0);
  assert.equal(run({}, { t: { bidCloseDate: "2026-11-30T00:00:00Z" } }).length, 0);
  assert.equal(run({}, { t: { status: "cancelled" } }).length, 0);
});

test("missedAuto: Phân tích lỗi đủ 3 giờ → gửi lại; chưa đủ 3 giờ hoặc đã gửi 2 lần → không", () => {
  const req = (doneAt) => ({ analysisreq: { IB2600601829: { requestedAt: "2026-11-30T20:00:00Z", doneAt, error: "Agent tạm hết hạn mức" } } });
  const r = run(req("2026-11-30T20:10:00Z"));
  assert.equal(r[0].action, "analysis");
  assert.match(r[0].why, /Phân tích lỗi: Agent tạm hết hạn mức/);
  assert.equal(run(req("2026-12-01T02:00:00Z")).length, 0);
  assert.equal(run(req("2026-11-30T20:10:00Z"), { tries: { IB2600601829: 2 } }).length, 0);
});

test("missedAuto: bản phân tích bọc lớp, có công suất, chưa có Gợi ý cấu hình → gửi Gợi ý cấu hình", () => {
  const analysis = { IB2600601829: { status: "done", result: { status: "done", result: inner, notes: [], analyzedAt: "x", by: "hsmt-worker", highlights: [], generatorSets: [] } } };
  const done = { IB2600601829: { requestedAt: "2026-11-30T20:36:58Z", doneAt: "2026-11-30T20:54:09Z", error: "" } };
  const r = run({ analysis, analysisreq: done });
  assert.equal(r.length, 1);
  assert.equal(r[0].action, "config");
  assert.equal(run({ analysis, analysisreq: done, configreq: { IB2600601829: { requestedAt: "x" } } }).length, 0, "đã có Gợi ý cấu hình");
  assert.equal(run({ analysis: { IB2600601829: { status: "done", result: inner } }, analysisreq: done }).length, 0, "bản phân tích đúng dạng: chuỗi đã chạy bình thường");
});

test("không phải bản phân tích: báo lỗi", () => {
  assert.match(P.unwrapAnalysis([]).error, /không phải một đối tượng/);
  assert.match(P.unwrapAnalysis({ status: "done", notes: [] }).error, /không có trường nào/);
  // Chỉ có tóm tắt là bản rỗng (phan-tich-rong.test.mjs, 01/12/2026); có một giá trị keyInfo là dùng được.
  assert.match(P.unwrapAnalysis({ summary: "x" }).error, /bản phân tích rỗng/);
  assert.equal(P.unwrapAnalysis({ summary: "x", keyInfo: { budget: "1 tỷ" } }).error, "");
});
