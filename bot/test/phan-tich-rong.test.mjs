// Bản phân tích RỖNG (Khoa 01/12/2026: "Đã phân tích" mà 0 mục, 0 thông số thì là lỗi): analysisEmpty / unwrapAnalysis
// báo lỗi, missedAuto gửi lại bản rỗng đã lỡ đăng. Dữ liệu giả, không có chữ HSMT thật.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");

const EMPTY = {
  summary: "", keyInfo: { bidName: null, notifyNo: null, generatorCapacity: null, budget: "" },
  generatorSets: [], technicalSpecs: [], contractTerms: [], qualificationRequirements: [], highlights: [],
  requiredDocuments: [], restrictiveClauses: [], questionsForClarification: [],
};

test("rỗng: đúng dạng nhưng không có giá trị nào", () => {
  assert.match(P.analysisEmpty(EMPTY), /bản phân tích rỗng/);
  assert.match(P.unwrapAnalysis(EMPTY).error, /bản phân tích rỗng/);
  assert.match(P.analysisEmpty({ keyInfo: {} }), /bản phân tích rỗng/);
});

test("rỗng: giá trị chỉ là khoảng trắng, 'null', '-', mục mảng toàn null, tổ máy không có số công suất", () => {
  const r = { ...EMPTY, keyInfo: { bidName: "  ", budget: "null", warranty: "-" }, technicalSpecs: [{ item: "", requirement: null }], requiredDocuments: [" "], generatorSets: [{ qty: 2, primeKva: null, standbyKva: 0, quote: null }] };
  assert.match(P.analysisEmpty(r), /bản phân tích rỗng/);
});

test("rỗng: chỉ có tóm tắt → vẫn rỗng, lý do kèm tóm tắt (cắt 160 ký tự)", () => {
  const e = P.analysisEmpty({ ...EMPTY, summary: "Không đọc được tệp đính kèm.\n" + "x".repeat(300) });
  assert.match(e, /tóm tắt của agent: "Không đọc được tệp đính kèm\. x+"\)$/);
  assert.ok(e.length < 300);
});

test("không rỗng: một giá trị bất kỳ là đủ (bản thiếu một phần vẫn đăng như cũ)", () => {
  assert.equal(P.analysisEmpty({ ...EMPTY, keyInfo: { ...EMPTY.keyInfo, budget: "1.000.000.000 đ" } }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, generatorSets: [{ qty: 1, primeKva: 80 }] }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, technicalSpecs: [{ item: "Điện áp", requirement: "400 V" }] }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, requiredDocuments: ["Giấy phép kinh doanh"] }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, highlights: [{ severity: "info", title: "Một điểm" }] }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, questionsForClarification: ["Hỏi bên mời thầu"] }), "");
});

test("rỗng: keyInfo chỉ có bốn trường định danh (chép từ đề bài) vẫn là rỗng; thêm trường khác có chữ thì không", () => {
  const id = { bidName: "Mua máy phát điện", notifyNo: "IB0000000001", investor: "Ban A", procuringEntity: "Bên B" };
  assert.match(P.analysisEmpty({ ...EMPTY, keyInfo: id }), /bản phân tích rỗng/);
  assert.match(P.unwrapAnalysis({ ...EMPTY, keyInfo: id }).error, /bản phân tích rỗng/);
  assert.equal(P.analysisEmpty({ ...EMPTY, keyInfo: { ...id, closingTime: "10:00 ngày 10/12/2026" } }), "");
  assert.equal(P.analysisEmpty({ ...EMPTY, keyInfo: id, requiredDocuments: ["Giấy phép"] }), "", "mục khác có chữ thì vẫn có nội dung");
});

test("bọc lớp + rỗng bên trong: gỡ lớp rồi vẫn báo rỗng", () => {
  const u = P.unwrapAnalysis({ status: "done", result: EMPTY, notes: [], analyzedAt: "x", by: "hsmt-worker" });
  assert.equal(u.wrapped, 1);
  assert.match(u.error, /bản phân tích rỗng/);
});

// ---------- missedAuto: bản rỗng đã lỡ đăng ----------
const NOW = Date.parse("2026-12-01T03:10:00Z");
const isAuto = (n) => /m[áa]y\s*ph[áa]t\s*đi[ệe]n/i.test(String(n || "").normalize("NFC"));
const T = { notifyNo: "IB0000000001", bidName: "Mua sắm máy phát điện", publicDate: "2026-11-30T15:00:00Z", bidCloseDate: "2026-12-10T03:00:00Z" };
const hsmt = { IB0000000001: { files: [{ name: "a.pdf" }] } };
const done = { IB0000000001: { requestedAt: "2026-11-30T20:36:58Z", doneAt: "2026-11-30T20:54:09Z", error: "" } };
const run = (analysis, opts = {}) => P.missedAuto([T], { hsmt, analysis, analysisreq: done }, { nowMs: NOW, isAuto, ...opts });

test("missedAuto: bản rỗng đăng ≥ 3 giờ → gửi lại Phân tích; chưa 3 giờ / đã gửi 2 lần → không", () => {
  const r = run({ IB0000000001: { status: "done", result: EMPTY, analyzedAt: "2026-11-30T20:54:09Z" } });
  assert.equal(r.length, 1);
  assert.equal(r[0].action, "analysis");
  assert.match(r[0].why, /bản phân tích rỗng/);
  assert.equal(run({ IB0000000001: { status: "done", result: EMPTY, analyzedAt: "2026-12-01T02:00:00Z" } }, { nowMs: NOW }).length, 0, "chưa 3 giờ");
  assert.equal(run({ IB0000000001: { status: "done", result: EMPTY, analyzedAt: "2026-11-30T20:54:09Z" } }, { tries: { IB0000000001: 2 } }).length, 0, "đã gửi lại 2 lần");
});

test("missedAuto: bản rỗng bọc lớp → gửi lại Phân tích (không gửi Gợi ý cấu hình)", () => {
  const r = run({ IB0000000001: { status: "done", result: { status: "done", result: EMPTY, notes: [], analyzedAt: "x", by: "hsmt-worker", highlights: [], generatorSets: [] }, analyzedAt: "2026-11-30T20:54:09Z" } });
  assert.equal(r.length, 1);
  assert.equal(r[0].action, "analysis");
});

test("missedAuto: bản có nội dung → không gửi lại", () => {
  assert.equal(run({ IB0000000001: { status: "done", result: { ...EMPTY, keyInfo: { generatorCapacity: "80 kVA" }, generatorSets: [{ qty: 1, primeKva: 80 }] }, analyzedAt: "2026-11-30T20:54:09Z" } }).length, 0);
});
