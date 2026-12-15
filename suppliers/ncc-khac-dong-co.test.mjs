// Xi lanh / tỉ số nén / điều tốc theo NCC KHÁC cùng mã động cơ (ncc-khac-dong-co, Khoa 15/12/2026 duyệt sau #1774): NCC của cấu hình
// không ghi mục đó mà NCC khác ghi cho ĐÚNG mã → chấm theo số đó (ghi NCC + tệp:dòng); các NCC ghi khác nhau → cần xác nhận.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { otherNccChecks, OTHER_NCC_RULE, srcLineNo, srcLineOf } from "./config-bot.mjs";

const cfg = (extra = {}) => ({ engine: { model: "4DX21-45D-YFD10W", make: "FAWDE" }, genset: { model: "LG24X", src: { kind: "catalog", supplierId: "own", n: 101, line: "| LG24X | 24 | 4DX21-45D-YFD10W |" } }, suppliers: [{ supplierId: "own", n: 101 }], checks: [], ...extra });
const req = (code, item, requirement) => ({ item, code, part: "engine", level: "core", requirement, quote: requirement });
const fact = (key, value, supplierId, n, line) => ({ key, label: key, value, supplierId, n, line, text: line });
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ncc-khac-"));
fs.mkdirSync(path.join(dir, "a")); fs.mkdirSync(path.join(dir, "b"));
fs.writeFileSync(path.join(dir, "a", "396.md"), "x\n| Engine Model | 4DX21-45D-YFD10W\n| No. of cylinders | 4\n| Compression Ratio | 18:1\n| Governor | Electric\n");
fs.writeFileSync(path.join(dir, "b", "535.md"), "| TG34FW | 4DX21-45D-YFD10W | 4L | Mechanical |\n");
const ctx = { sourcesDir: dir };

test("NCC khác ghi số xi lanh, NCC của cấu hình không ghi → chấm theo NCC khác, ghi tệp:dòng", () => {
  const c = cfg({ checks: [{ item: "Số xi lanh", status: "unclear", offered: "Nguồn chưa ghi", part: "engine" }] });
  otherNccChecks(c, [req("cylinders", "Số xi lanh", "≥ 4 xi lanh")], [fact("cyl", "4", "a", 396, "| No. of cylinders | 4")], ctx);
  const x = c.checks[0];
  assert.equal(x.status, "met"); assert.equal(x.rule, OTHER_NCC_RULE); assert.equal(x.was, "unclear");
  assert.deepEqual(x.otherNcc, [{ supplierId: "a", n: 396, line: "| No. of cylinders | 4", value: "4", file: "a/396.md", lineNo: 3 }]);
  assert.match(x.note, /a a\/396\.md:3/);
  // ≥ 6 → không đạt
  const d = cfg();
  otherNccChecks(d, [req("cylinders", "Số xi lanh", "≥ 6 xi lanh")], [fact("cyl", "4", "a", 396, "| No. of cylinders | 4")], ctx);
  assert.equal(d.checks[0].status, "not_met");
});

test("hai NCC khác ghi khác nhau → cần xác nhận, không chọn", () => {
  const c = cfg();
  otherNccChecks(c, [req("governor", "Bộ điều tốc", "Điều tốc điện tử")], [fact("gov", "Electric", "a", 396, "| Governor | Electric"), fact("gov", "Mechanical", "b", 535, "| TG34FW | 4DX21-45D-YFD10W | 4L | Mechanical |")], ctx);
  const x = c.checks[0];
  assert.equal(x.status, "confirm"); assert.equal(x.confirm, "document"); assert.match(x.note, /cần xác nhận/);
  assert.equal(x.otherNcc.length, 2); assert.equal(x.otherNcc[1].lineNo, 1);
});

test("tỉ số nén: số chính xác HSMT ↔ NCC khác (comprExactOf) và ≥", () => {
  const c = cfg();
  otherNccChecks(c, [req("compression", "Tỷ số nén", "≥ 17:1")], [fact("compr", "18:1", "a", 396, "| Compression Ratio | 18:1")], ctx);
  assert.equal(c.checks[0].status, "met");
  const d = cfg();
  otherNccChecks(d, [req("compression", "Tỷ số nén", "≥ 19:1")], [fact("compr", "18:1", "a", 396, "| Compression Ratio | 18:1")], ctx);
  assert.equal(d.checks[0].status, "not_met");
});

test("NCC của cấu hình có fact đúng mã → chấm theo nó (đi trước NCC khác); ô của chính dòng → không đụng", () => {
  const c = cfg({ checks: [{ item: "Bộ điều tốc", status: "unclear", part: "engine" }] });
  otherNccChecks(c, [req("governor", "Bộ điều tốc", "Điều tốc điện tử")], [fact("gov", "Mechanical", "own", 101, "| LG24X | Mechanical |"), fact("gov", "Electric", "a", 396, "| Governor | Electric")], ctx);
  assert.equal(c.checks[0].status, "not_met"); assert.equal(c.checks[0].rule, OTHER_NCC_RULE); assert.equal(c.checks[0].ownNcc, true);
  assert.deepEqual(c.checks[0].otherNcc.map((s) => s.supplierId), ["own"]);
  const d = cfg();
  otherNccChecks(d, [req("cylinders", "Số xi lanh", "≥ 4 xi lanh")], [fact("cyl", "4", "a", 396, "| No. of cylinders | 4")], { ...ctx, row: { specs: [{ key: "cyl", value: "4" }] } });
  assert.equal(d.checks.length, 0);
});

test("check đạt / không đạt của agent, của luật khác, yêu cầu không so được → giữ; chạy lại lũy đẳng", () => {
  const f = [fact("cyl", "4", "a", 396, "| No. of cylinders | 4")];
  const c = cfg({ checks: [{ item: "Số xi lanh", status: "met", part: "engine", offered: "4" }, { item: "Bộ điều tốc", status: "unclear", byCode: true, rule: "gov-to-hang", part: "engine" }] });
  otherNccChecks(c, [req("cylinders", "Số xi lanh", "≥ 6 xi lanh"), req("governor", "Bộ điều tốc", "Điều tốc điện tử")], [...f, fact("gov", "Electric", "a", 396, "| Governor | Electric")], ctx);
  assert.equal(c.checks[0].status, "met"); assert.equal(c.checks[1].rule, "gov-to-hang");
  const d = cfg();
  otherNccChecks(d, [req("cylinders", "Số xi lanh", "6 xi lanh thẳng hàng")], f, ctx);
  assert.equal(d.checks.length, 0);
  const e = cfg({ checks: [{ item: "Số xi lanh", status: "unclear", part: "engine" }] });
  otherNccChecks(e, [req("cylinders", "Số xi lanh", "≥ 4 xi lanh")], f, ctx);
  const once = JSON.stringify(e.checks);
  otherNccChecks(e, [req("cylinders", "Số xi lanh", "≥ 4 xi lanh")], f, ctx);
  assert.equal(JSON.stringify(e.checks), once);
});

test("srcLineNo: dòng đúng chữ, không thấy → null", () => {
  assert.equal(srcLineNo("a", 396, "| Governor | Electric", dir), 5);
  assert.equal(srcLineNo("a", 396, "| Governor | Mechanical", dir), null);
  assert.equal(srcLineNo("zz", 1, "x", dir), null);
});

test("srcLineOf: tờ một tổ máy (line là dòng tiêu đề) → dòng có nhãn + giá trị trong tệp", () => {
  assert.deepEqual(srcLineOf({ supplierId: "a", n: 396, line: "| Engine Model | 4DX21-45D-YFD10W", label: "Governor", value: "Electric" }, dir), { no: 5, text: "| Governor | Electric" });
  assert.deepEqual(srcLineOf({ supplierId: "a", n: 396, line: "| Compression Ratio | 18:1", label: "Compression Ratio", value: "18:1" }, dir), { no: 4, text: "| Compression Ratio | 18:1" });
  assert.equal(srcLineOf({ supplierId: "a", n: 396, line: "x", label: "Governor", value: "Hydraulic" }, dir), null);
});
