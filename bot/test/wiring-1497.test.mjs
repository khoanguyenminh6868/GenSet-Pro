// Soát #1501 / #1497 lần 3 (12/12/2026): hàm thuần mới + "dây" trong genbid-sync.js (tệp không nạp được vào test, nên dây được kiểm
// bằng chữ của chính hàm: bỏ yieldIf / --full / ngân sách / outcomes.push / bọc investorRoundClean thì test đỏ).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const SRC = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
// Thân hàm: từ dòng "[async ]function <tên>(" tới dòng "}" đầu dòng kế tiếp.
const body = (name) => {
  const m = SRC.match(new RegExp(`^(?:async )?function ${name}\\(`, "m"));
  assert.ok(m, `không thấy hàm ${name}`);
  const from = m.index, end = SRC.indexOf("\n}\n", from);
  assert.ok(end > from, `không thấy hết hàm ${name}`);
  return SRC.slice(from, end + 3);
};
const count = (s, sub) => s.split(sub).length - 1;

test("reqFailTally: lượt chỉ có 1–2 gói ném lỗi vẫn được đếm; 'lỗi cả lượt' chỉ khi ≥ 3 gói và mọi gói đều ném", () => {
  assert.equal(P.REQ_ROUND_MIN, 3);
  const A = { key: "A", kind: "thrown" };
  // Lượt 1 gói: lần 1 đếm, lần 2 ghi dấu (tái hiện của soát: trước đây luôn {fails:{}, mark:[]}).
  let t = P.reqFailTally({}, [A]);
  assert.deepEqual(t, { fails: { A: 1 }, mark: [] });
  t = P.reqFailTally(t.fails, [A]);
  assert.deepEqual(t, { fails: { A: 2 }, mark: ["A"] });
  // Lượt 2 gói đều ném: cũng đếm.
  t = P.reqFailTally({}, [A, { key: "B", kind: "thrown" }]);
  assert.deepEqual(t, { fails: { A: 1, B: 1 }, mark: [] });
  // Lượt 3 gói đều ném: lỗi chung, không đếm; 3 gói mà 1 gói đọc được thì đếm lỗi của hai gói kia.
  const three = ["A", "B", "C"].map((key) => ({ key, kind: "thrown" }));
  assert.deepEqual(P.reqFailTally({}, three), { fails: {}, mark: [] });
  assert.deepEqual(P.reqFailTally({}, [...three.slice(0, 2), { key: "C", kind: "ok" }]).fails, { A: 1, B: 1 });
  // Gói không tải được (null) luôn đếm, kể cả lượt 1 gói.
  assert.deepEqual(P.reqFailTally({}, [{ key: "N", kind: "null" }]).fails, { N: 1 });
});

test("yieldPending: có Sync đang chờ hoặc có Lấy tệp đang chờ thì nhường; không có gì thì thôi", () => {
  assert.equal(P.yieldPending(null, []), false);
  assert.equal(P.yieldPending({}, []), false);
  assert.equal(P.yieldPending({ pending: false }, []), false);
  assert.equal(P.yieldPending({ pending: true }, []), true);
  assert.equal(P.yieldPending(null, [{ id: "f1" }]), true);
  assert.equal(P.yieldPending(undefined, undefined), false);
});

test("ngân sách Chương V gói cũ trong Sync là 5 phút", () => {
  assert.equal(P.REQ_ROUND_MS, 5 * 60e3);
});

const M1 = "0123456789abcdef", M2 = "fedcba9876543210";
test("investorRoundClean: bỏ khoá theo mã của bản cũ (tried và skipped), giữ khoá bằng dấu và các trường khác", () => {
  const r = { host: "PC1", leaseUntil: "x", tried: { "0100000001": { n: 1 }, [M1]: { n: 2 } }, skipped: { "0100000002": 1, [M2]: 1 } };
  const c = P.investorRoundClean(r);
  assert.deepEqual(c.tried, { [M1]: { n: 2 } });
  assert.deepEqual(c.skipped, { [M2]: 1 });
  assert.equal(c.host, "PC1"); assert.equal(c.leaseUntil, "x");
  assert.ok(r.tried["0100000001"], "không sửa bản gốc");
  assert.equal(P.investorRoundClean(null), null);
  assert.deepEqual(P.investorRoundClean({ host: "H" }).tried, {});
  // Ghi lại như runInvestors làm (lượt ghi khoá): không còn mã nào trong doc.
  const written = JSON.stringify({ ...{ tried: {}, ...P.investorRoundClean(r) }, host: "PC1" });
  assert.ok(!/0100000001|0100000002/.test(written));
});

test("dây historyConfigRound: nhường trước mỗi gói, mọi nhánh đều ghi outcomes, báo lỗi cho reqFailTally", () => {
  const b = body("historyConfigRound");
  assert.equal(count(b, "if (list && yieldIf && await yieldIf()) {"), 1);
  assert.ok(b.indexOf("if (list && yieldIf && await yieldIf()) {") < b.indexOf("try {"), "yieldIf phải chạy trước khi đọc gói");
  assert.match(b, /if \(list && yieldIf && await yieldIf\(\)\) \{[^}]*break;/);
  for (const kind of ["ok", "null", "thrown"]) assert.equal(count(b, `outcomes.push({ key: d.notifyNo, kind: "${kind}" })`), 1, kind);
  assert.match(b, /reqFailTally\(readJson\(REQFAIL_FILE, \{\}\), outcomes\)/);
  assert.match(b, /if \(list && !opt\("dry"\) && outcomes\.length\)/);
});

test("dây reqBackfill: ngân sách REQ_ROUND_MS và yieldIf dựng từ yieldPending (Sync + Lấy tệp)", () => {
  const b = body("reqBackfill");
  assert.match(b, /until: Date\.now\(\) \+ REQ_ROUND_MS, yieldIf/);
  assert.match(b, /const yieldIf = async \(\) => yieldPending\(await apiGet\("\?kind=sync"\)[^;]*await pendingFiles\(\)[^;]*\);/);
});

test("dây history --full: force: !!opt(\"full\") truyền vào histRoundDoc; không --full thì earlyStop vẫn dừng", () => {
  assert.equal(count(SRC, 'force: !!opt("full")'), 1);
  assert.match(SRC, /histRoundDoc\([^\n]*force: !!opt\("full"\) \}\)/);
  assert.match(SRC, /const earlyStop = !opt\("full"\) && /);
});

test("dây runInvestors: bọc investorRoundClean ngay khi đọc round và khi đọc lại sau khoá; nhường qua yieldPending", () => {
  const b = body("runInvestors");
  assert.equal(count(b, "investorRoundClean("), 2);
  assert.ok(b.includes('round = investorRoundClean((await doc("investorround", "current")) || null);'));
  assert.ok(b.includes("round = investorRoundClean(back);"));
  // Lần bọc đầu phải ở trước lần ghi khoá đầu tiên (post lượt ghi khoá).
  assert.ok(b.indexOf('investorRoundClean((await doc("investorround"') < b.indexOf('coll: "investorround", id: "current"'));
  assert.match(b, /if \(yieldPending\(await apiGet\("\?kind=sync"\)[^\n]*await pendingFiles\(\)[^\n]*\)\) \{ lines\.push\("nhường Sync \/ Lấy tệp"\); break; \}/);
});
