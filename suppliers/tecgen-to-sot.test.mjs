// Tờ một tổ máy tecgen-fujian vào modelFacts (tecgen-to-sot, Khoa duyệt 16/12/2026 cau-hoi luat-dong-co-tiep C3): lượt cào bỏ dòng lặp
// "Compression Ratio" / "Governor" / "No. of cylinders" khỏi specTables; sheet-rows-tecgen.json ghi lại từng dòng nguồn (số dòng + chữ nguyên
// văn), sheetRowFacts kiểm với tệp nguồn. Các tờ ghi khác nhau cho cùng mã: giữ mọi số, luật chấm để cần xác nhận (không chọn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHEET_ROWS, sheetRowFacts, otherNccChecks } from "./config-bot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url)), SRC = path.join(HERE, "sources");
const keyOf = (m) => globalThis.GenbidCatalog.keyOf(m);
const TEC = JSON.parse(fs.readFileSync(path.join(HERE, "sheet-rows-tecgen.json"), "utf8"));
const F = sheetRowFacts({ sourcesDir: SRC });
const T = F.filter((f) => f.supplierId === "tecgen-fujian" && f.byHand === "tecgen-to-sot");
const vals = (model, key) => [...new Set(T.filter((f) => f.model === keyOf(model) && f.key === key).map((f) => f.value))].sort();

test("sheet-rows-tecgen.json: mọi mục vào SHEET_ROWS, mọi dòng khớp nguồn từng ký tự, 0 dòng bị bỏ", () => {
  assert.ok(TEC.length > 100, `${TEC.length}`);
  assert.equal(SHEET_ROWS.filter((it) => it.s === "tecgen-fujian").length, TEC.length + 5); // + 5 tờ của doc-to-dong-co
  const { bad } = sheetRowFacts({ sourcesDir: SRC, withBad: true });
  assert.deepEqual(bad.filter((b) => b.it.s === "tecgen-fujian").map((b) => `${b.it.n} ${b.it.model} ${b.no ?? "head"}: ${b.why}`), []);
  for (const it of TEC) {
    const L = fs.readFileSync(path.join(SRC, "tecgen-fujian", `${it.n}.md`), "utf8").split("\n").map((l) => l.replace(/\r$/, "").trim());
    for (const [no, line] of [it.head, ...it.rows]) assert.equal(L[no - 1], line.trim(), `tecgen[${it.n}]:${no}`);
  }
  // Chỉ ba mục; giá trị là ô nguyên văn của dòng.
  for (const f of T) { assert.ok(["cyl", "compr", "gov"].includes(f.key), `${f.n} ${f.key}`); assert.ok(f.line.includes(f.value), `${f.n} ${f.value}`); }
});

test("mã các tờ ghi khác nhau: giữ mọi số nguồn, không chọn", () => {
  assert.ok(vals("4B3.9-G1", "compr").includes("16.5:1") && vals("4B3.9-G1", "compr").includes("17.3:1"), vals("4B3.9-G1", "compr").join());
  // 1106A-70TG1: n804 ghi "| Cylinder | 4" (dòng hai cặp), các tờ khác 6 → cả hai.
  assert.ok(vals("1106A-70TG1", "cyl").includes("4") && vals("1106A-70TG1", "cyl").includes("6"), vals("1106A-70TG1", "cyl").join());
  // n735 nêu HAI mã ("| Engine Model | 1106A-70TG1 | 1106A-70TAG2") mà dòng "| Compression Ratio | 16:1" chỉ một ô: không biết của mã nào → không đọc.
  assert.deepEqual(T.filter((f) => f.n === 735), []);
});

test("dòng hai cặp nhãn (pair) và nhiều cột cùng chữ (same): đúng ô", () => {
  const pair = T.filter((f) => TEC.some((it) => it.n === f.n && it.rows.some(([no, l, o]) => l === f.line && o?.pair)));
  assert.ok(pair.length > 0);
  for (const f of pair) { const c = f.line.split("|").map((x) => x.trim()).filter(Boolean); assert.equal(c[c.indexOf(f.label) + 1], f.value); }
  const same = T.filter((f) => TEC.some((it) => it.n === f.n && it.rows.some(([no, l, o]) => l === f.line && o?.same)));
  for (const f of same) { const c = f.line.split("|").map((x) => x.trim()).filter(Boolean).slice(1); assert.ok(c.every((x) => x === f.value), f.line); }
});

test("NCC của cấu hình là tecgen, các tờ ghi khác nhau → cần xác nhận", () => {
  const facts = T.filter((f) => f.model === keyOf("4B3.9-G1") && f.key === "compr").map((f) => ({ ...f }));
  const c = { engine: { model: "4B3.9-G1", make: "Cummins" }, suppliers: [{ supplierId: "tecgen-fujian", n: facts[0].n }], checks: [] };
  otherNccChecks(c, [{ item: "Tỉ số nén", code: "compression", part: "engine", level: "core", requirement: "≥ 16:1", quote: "≥ 16:1" }], facts, { sourcesDir: SRC });
  assert.equal(c.checks[0].status, "confirm"); assert.equal(c.checks[0].ownNcc, true);
});
