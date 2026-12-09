// node --test suppliers/codex-d-xep-hang.test.mjs — Codex review nhóm D, phần xếp hạng ứng viên (Khoa 09/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import { candidates, hintsOf, check, scoreOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const table = (rows) => ({ n: 101, title: "Gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], rows });

test("R237: HSMT ghi cả kVA lẫn kW prime thì dòng có kW prime dưới mức bị loại dù kVA đủ", () => {
  const list = [
    { id: "a", country: "CN", confidence: "high", specTables: [table(["| A-500 | 500 | 380 | NTA855-G1B | HCI444ES |"])] },
    { id: "b", country: "CN", confidence: "high", specTables: [table(["| B-500 | 500 | 400 | KTA19-G3 | HCI444ES |"])] },
  ];
  const hints = hintsOf("Chương V. Yêu cầu kỹ thuật\nCông suất liên tục (Prime): ≥ 500 kVA / 400 kW\nTần số 50 Hz");
  assert.deepEqual({ ...hints.minPrime }, { kVA: 500, kW: 400 });
  const out = candidates(C.build(list), { value: 500, unit: "kVA" }, hints, { suppliers: list });
  const rows = [...out.top, ...(out.dropped || [])];
  const a = rows.find((r) => r.u.supplierId === "a"), b = rows.find((r) => r.u.supplierId === "b");
  assert.ok(a && b);
  assert.ok((a.ruled || []).includes("prime"), "dòng 380 kW phải bị loại theo kW prime");
  assert.match(a.why.join(" "), /< 400 kW/);
  assert.ok(!(b.ruled || []).includes("prime"));
});

test("R249: 'không đạt' mà câu trích không có trong nguồn thành 'chưa rõ', không tính là lỗi chắc chắn; chạy lại vẫn vậy", () => {
  const line = "| B-1 | 275 | 220 | NTA855-G1B | UCI274G | 6 | 14 |";
  const sups = [{ id: "b", country: "CN", confidence: "high", role: "genset_oem", specTables: [{ n: 102, title: "Cummins gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator | Cylinders | Displacement (L) |"], rows: [line] }] }];
  const hsmt = "Chương V. Yêu cầu kỹ thuật\nĐộng cơ: số xi lanh ≥ 8\nCông suất prime ≥ 250 kVA, 50Hz";
  const src = { kind: "catalog", supplierId: "b", n: 102, line };
  const cfg = { requirements: [{ item: "Số xi lanh", requirement: "≥ 8", quote: "số xi lanh ≥ 8", part: "engine", level: "core" }],
    configs: [{ rank: 1, engine: { model: "NTA855-G1B", src }, alternator: { model: "UCI274G", src }, suppliers: [{ supplierId: "b", n: 102, line }],
      checks: [{ item: "Số xi lanh", hsmtQuote: "số xi lanh ≥ 8", offered: "4 xi lanh", sourceQuote: "| Cylinders | 4", part: "engine", status: "not_met" }] }] };
  const opts = { hsmtText: hsmt, suppliers: sups, readWeb: () => null, origin: "all" };
  const { result } = check(cfg, opts);
  const x = result.configs[0].checks[0];
  assert.equal(x.status, "unclear");
  assert.ok(x.unverified);
  assert.match(x.note, /chưa tính là không đạt\./);
  assert.equal(scoreOf(result.configs[0])[0], 0, "không còn đếm là không đạt");
  const again = check(result, opts).result.configs[0].checks[0];
  assert.equal(again.status, "unclear");
  assert.equal(again.note.match(/chưa tính là không đạt/g).length, 1);
});

test("R248: nhóm agent ghi 'không đạt' mà chỉ gửi một phần thì vẫn thêm các phần còn thiếu (chưa kiểm)", () => {
  const line = "| B-1 | 275 | 220 | NTA855-G1B | UCI274G |";
  const sups = [{ id: "b", country: "CN", confidence: "high", role: "genset_oem", specTables: [{ n: 102, title: "Cummins gensets 50Hz", header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], rows: [line] }] }];
  const src = { kind: "catalog", supplierId: "b", n: 102, line };
  const cfg = { requirements: [{ item: "Bảo vệ", requirement: "Quá áp, thấp áp", quote: "Bảo vệ: quá áp, thấp áp", part: "engine", level: "core", parts: [{ item: "Quá áp" }, { item: "Thấp áp" }] }],
    configs: [{ rank: 1, engine: { model: "NTA855-G1B", src }, alternator: { model: "UCI274G", src }, suppliers: [{ supplierId: "b", n: 102, line }],
      checks: [{ item: "Bảo vệ", status: "not_met", part: "engine", parts: [{ item: "Quá áp", status: "not_met", offered: "không có", sourceQuote: line }] }] }] };
  const { result } = check(cfg, { hsmtText: "Chương V. Yêu cầu kỹ thuật\nBảo vệ: quá áp, thấp áp", suppliers: sups, readWeb: () => null, origin: "all" });
  const g = result.configs[0].checks.find((x) => (x.itemWas || x.item) === "Bảo vệ");
  assert.deepEqual(g.parts.map((p) => p.item).sort(), ["Quá áp", "Thấp áp"]);
  assert.equal(g.parts.find((p) => p.item === "Thấp áp").status, "unclear");
});
