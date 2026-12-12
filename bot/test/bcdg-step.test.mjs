// bcdg-step.js: báo cáo đánh giá E-HSDT và quyết định phê duyệt KQLCNT (Khoa 12/12/2026) của một gói, deps giả.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { bcdgStep, failDoc } = createRequire(import.meta.url)("../genbid-hsmt/bcdg-step.js");

const REP = { id: "61a84ce8-bb8c-4a64-805b-199c5195ef22", name: "bcdg.pdf" }, DEC = { id: "426dfb00-0931-4d26-a4b4-b0b447517b5d", name: "qd.pdf" };
const OLD = { notifyNo: "IB1", files: [{ ...REP, size: 9, md5: "m", path: "IB1/rep" }], reason: "lý do cũ", verdict: "fail", scan: true, at: "cũ" };
function deps(o = {}) {
  const calls = { down: [], up: [], text: [] };
  return { calls, now: () => "T", stored: (m) => m.id.slice(0, 8), download: async (t) => { calls.down.push(...t.map((f) => f.id)); return t.filter((f) => !(o.miss || []).includes(f.id)).map((f) => ({ id: f.id, file: f.id, bytes: 10, md5: "x" })); },
    upload: async (f) => { calls.up.push(f); return "IB1/" + f.slice(0, 8); }, text: (f) => { calls.text.push(f); return { text: "", ocr: 0 }; } };
}
const run = (b, prev, d, o = {}) => bcdgStep({ key: "IB1", b, prev, deps: d, ...o });

test("gói mới: lưu cả hai tệp, chỉ đọc chữ báo cáo", async () => {
  const d = deps(), { doc, line } = await run({ reportFiles: [REP], decisionFiles: [DEC] }, null, d);
  assert.deepEqual(doc.files.map((f) => [f.id, f.kind, !!f.path]), [[REP.id, undefined, true], [DEC.id, "decision", true]]);
  assert.deepEqual(d.calls.text, [REP.id]);
  assert.equal(doc.decisionDone, true);
  assert.equal(doc.error, undefined);
  assert.match(line, /1\/1 tệp \+ quyết định KQLCNT/);
});

test("lấy bù: gói đã có báo cáo chỉ tải quyết định, giữ lý do cũ; lần sau không làm gì", async () => {
  const d = deps(), b = { reportFiles: [REP], decisionFiles: [DEC] }, { doc } = await run(b, OLD, d);
  assert.deepEqual(d.calls.down, [DEC.id]);
  assert.deepEqual(d.calls.text, []);
  assert.deepEqual([doc.reason, doc.verdict, doc.scan, doc.decisionDone, doc.files.length], ["lý do cũ", "fail", true, true, 2]);
  assert.equal((await run(b, doc, deps())).doc, null);
});

test("trang không có tệp quyết định: ghi decisionDone để không chọn lại mãi", async () => {
  const d = deps(), { doc } = await run({ reportFiles: [REP], decisionFiles: [] }, OLD, d);
  assert.deepEqual([doc.decisionDone, doc.error, doc.reason, d.calls.down.length], [true, undefined, "lý do cũ", 0]);
});

test("quyết định tải lỗi: giữ báo cáo, thử lại, sau 3 lần thì bỏ", async () => {
  let doc = OLD;
  for (const t of [1, 2, 3]) {
    ({ doc } = await run({ reportFiles: [REP], decisionFiles: [DEC] }, doc, deps({ miss: [DEC.id] })));
    assert.deepEqual([doc.tries, !!doc.giveUp, !!doc.decisionDone, doc.files[0].path, doc.reason], [t, t === 3, t === 3, "IB1/rep", "lý do cũ"]);
  }
});

test("gói đã bỏ vì trang không có báo cáo: vẫn lấy quyết định, đếm lại từ đầu rồi bỏ báo cáo sau 3 lần", async () => {
  let doc = { notifyNo: "IB1", files: [], error: "không thấy tệp báo cáo trên trang", tries: 3, giveUp: true };
  const seen = [];
  for (let i = 0; i < 3; i++) { const d = deps(); ({ doc } = await run({ reportFiles: [], decisionFiles: [DEC] }, doc, d)); seen.push([doc.tries, !!doc.giveUp, d.calls.down.length]); }
  assert.equal(doc.files[0].kind, "decision");
  assert.equal(doc.decisionDone, true);
  // Lần đầu đã xong quyết định nhưng còn chờ báo cáo: thử tiếp, không tải lại quyết định.
  assert.deepEqual(seen, [[1, false, 1], [2, false, 0], [3, true, 0]]);
});

test("trang nay không còn báo cáo mà kho đã có: giữ báo cáo, không báo lỗi", async () => {
  const { doc } = await run({ reportFiles: [], decisionFiles: [DEC] }, OLD, deps());
  assert.deepEqual([doc.files.map((f) => f.path), doc.error, doc.reason], [["IB1/rep", "IB1/426dfb00"], undefined, "lý do cũ"]);
});

test("--reread: chỉ đọc lại báo cáo, không tải hay tải lên quyết định", async () => {
  const d = deps(), { doc } = await run({ reportFiles: [REP], decisionFiles: [DEC] }, OLD, d, { reread: true });
  assert.deepEqual([d.calls.down, d.calls.up, doc.decisionDone], [[REP.id], [], undefined]);
  const prev = { ...OLD, decisionDone: true, files: [...OLD.files, { ...DEC, kind: "decision", path: "IB1/dec" }] }, d2 = deps();
  const r = await run({ reportFiles: [REP], decisionFiles: [DEC] }, prev, d2, { reread: true });
  assert.deepEqual([d2.calls.down, r.doc.files[1].path, r.doc.decisionDone], [[REP.id], "IB1/dec", true]);
});

test("trang lỗi (failDoc): gói cũ đã bỏ được thử lại 3 lần rồi dừng hẳn", () => {
  let doc = { ...OLD, error: "x", tries: 3, giveUp: true };
  for (const t of [1, 2, 3]) { ({ doc } = failDoc("IB1", "không tìm thấy", doc, "T")); assert.deepEqual([doc.tries, !!doc.giveUp, !!doc.decisionDone], [t, t === 3, t === 3]); }
  assert.deepEqual([doc.reason, doc.scan], ["lý do cũ", true]);
});
