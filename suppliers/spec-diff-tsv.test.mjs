// spec-diff-tsv.mjs: mỗi thông số thêm / đổi / bỏ một dòng, kèm dòng nguồn nguyên văn (cả cặp nhãn nằm trong `header`).
import test from "node:test";
import assert from "node:assert/strict";
import { changes } from "./spec-diff-tsv.mjs";

const sup = {
  id: "x", specTables: [{ n: 104, title: "t", header: ["| Alternator Type | Self-excited"], rows: ["| Rated Power | 6 kW", "| Phase | 3"] }],
};
const rec = (specs, line) => ({ supplierId: "x", n: 104, table: 0, row: line ? 1 : undefined, line, kind: "engine", model: "192F", genset: "DG", specs });
const side = (list) => ({ C: { fromSupplier: () => list }, S: [sup] });

test("thêm / đổi / bỏ, dòng nguồn từ bản ghi hoặc từ bảng (kể cả header)", () => {
  const A = side([rec([{ key: "phase", label: "Phase", value: "3" }, { key: "weight", label: "Weight", value: "90" }])]);
  const B = side([rec([{ key: "phase", label: "Phase", value: "3" }, { key: "altType", label: "Alternator Type", value: "Self-excited" }, { key: "weight", label: "Weight", value: "95" }])]);
  const out = changes(A, B);
  assert.deepEqual(out.map((r) => [r[7], r[8], r[9], r[10], r[12]]), [
    ["altType", "thêm", "", "Self-excited", "| Alternator Type | Self-excited"],
    ["weight", "đổi", "90", "95", ""],
  ]);
  assert.equal(changes(A, B, new Set(["altType"])).length, 1);
  const lined = changes(side([rec([], "| 192F | 3")]), side([rec([{ key: "phase", label: "Phase", value: "3" }], "| 192F | 3")]));
  assert.equal(lined[0][12], "| 192F | 3");
  assert.equal(changes(B, A).find((r) => r[7] === "altType")[8], "bỏ");
});
