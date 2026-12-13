// node --test suppliers/kubota-d722.test.mjs — kubota-japan D722 (việc kubota-d722, 13/12/2026; soát #1586 nghĩ D722 10,4 kW bị ghép
// vào dòng J310 / J313 / GL-9000 "80–137 kVA"). Không có ghép sai: mỗi trang kubota-japan là một bảng dọc của MỘT tổ máy, động cơ
// và công suất cùng bảng (sources/kubota-japan/107, 113, 116, 120, 123, 132.md); các gói đưa dòng D722 vào top 30 là gói 6–12,5 kVA.
// "80–137" là đọc nhầm khoá dòng của do-gop / bảng soát: CAT.keyOf bỏ dấu chấm, "10.0 (8.0)" thành "100(80)".
// Test khoá: công suất đọc đúng từng bảng, dòng D722 không lọt vào gói ≥ 80 kVA, có mặt ở gói 10 kVA.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { candidates, hintsOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const kj = JSON.parse(fs.readFileSync(new URL("./cn/kubota-japan.json", import.meta.url), "utf8"));
const free = () => ({ ...hintsOf("Chương V. Yêu cầu kỹ thuật\n50 Hz"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });

// Nguyên văn nguồn: tổ máy → [prime kVA, prime kW, standby kVA, standby kW] ở dòng "Prime Output" / "Standby Output" của chính bảng.
const D722 = { "GL-9000": [8, 8, 8.8, 8.8], J108: [8, 8, 8.8, 8.8], J310: [10, 8, 11, 8.8], J110: [10, 10, 11, 11], J313: [12.5, 10, 13.7, 11], "GL-11000": [10, 10, 11, 11] };

test("kubota-japan: dòng D722 lấy công suất của chính bảng (8–13,7 kVA), không công suất bảng khác", () => {
  const recs = C.fromSupplier(kj).filter((o) => (o.lines?.rows || []).some((r) => /\|\s*Model\s*\|\s*-\s*\|\s*D722\s*$/.test(r)));
  assert.deepEqual(recs.map((o) => o.genset).sort(), Object.keys(D722).sort());
  for (const o of recs) {
    const [pkva, pkw, skva, skw] = D722[o.genset];
    assert.deepEqual(o.power, { prime: { kVA: pkva, kW: pkw }, standby: { kVA: skva, kW: skw } }, o.genset);
    // Tổ máy, công suất và động cơ cùng một bảng (cùng n).
    const t = kj.specTables.find((x) => x.n === o.n);
    assert.ok(t.rows.some((r) => r.includes(`| ${o.genset}`)) && t.rows.some((r) => /\|\s*D722\s*$/.test(r)), `n${o.n}`);
    assert.ok(Math.max(pkva, skva) < 15, `${o.genset} không thể là 80–137 kVA`);
  }
});

test("khoá dòng (CAT.keyOf) bỏ dấu chấm: '10.0 (8.0)' → '100(80)', không phải 100 kVA", () => {
  assert.equal(C.keyOf("| Prime Output | kVA (kW) | 10.0 (8.0)"), "|PRIMEOUTPUT|KVA(KW)|100(80)");
  assert.equal(C.keyOf("| Standby Output | kVA (kW) | 13.7 (11.0)"), "|STANDBYOUTPUT|KVA(KW)|137(110)");
});

test("candidates: dòng D722 của kubota-japan có ở gói 10 kVA, không ở gói 80 / 100 / 125 kVA", () => {
  const cat = C.build([kj]);
  const d722 = (cap) => candidates(cat, cap, free(), { suppliers: [kj], makeCap: 0 }).all.filter((r) => r.e.key === "D722").map((r) => r.u.genset).sort();
  assert.ok(d722({ value: 10, unit: "kVA" }).includes("J310"));
  for (const v of [80, 100, 125]) assert.deepEqual(d722({ value: v, unit: "kVA" }), [], `${v} kVA`);
});
