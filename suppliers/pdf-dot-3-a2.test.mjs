// PDF đợt 3 phần A, PR a2 (Khoa duyệt 13/12/2026): tờ có lớp chữ của lees-power (leesLS), đọc từ chữ lưu ở sources/ (chữ tách
// trên Actions, nhánh `pdf-dot-3/tai`). Hai mẫu trang 1 ("| MODEL | …" ô công suất đan với cột "Standard Features"; "| MODEL: | …");
// tổ máy + động cơ đã có bảng tờ cũ n1001+ (link khác) thì tờ mới không nạp (luật một tờ), bảng cũ giữ nguyên — a3 (14/12/2026):
// trừ khi tổ máy + động cơ + tần số trùng (tờ mới thay bảng cũ, `pdf-dot-3-a3.test.mjs`); 425 tờ a2 + 3 SAME_READ + 40 thay = 468.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "lees-power.json"), "utf8"));
const fmt = C.SHEET_FORMATS.find((f) => f.supplierId === "lees-power" && f.format === "leesLS");
const sheets = S.specTables.filter((t) => C.isSheetNo(+t.n) && fmt.title.test(t.title));
const body = (n) => { const t = fs.readFileSync(path.join(ROOT, "sources", "lees-power", `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };
const pick = (g) => C.sheetPick("lees-power", sheets.find((t) => t.title === `Datasheet: ${g}`).rows);

test("lees: 475 tờ (a4); đọc lại từ rows ra đúng tên + y rows, mọi dòng rows là dòng của chữ tờ", () => {
  assert.equal(sheets.length, 475);
  for (const t of sheets) {
    const o = C.sheetPick("lees-power", t.rows);
    assert.equal(t.title, `Datasheet: ${o.genset}`, `n${t.n}`);
    assert.deepEqual(C.sheetPick("lees-power", body(t.n)).rows, t.rows, `n${t.n}`);
    const lines = new Set(body(t.n).map((l) => l.trim()));
    for (const r of t.rows) assert.ok(lines.has(r), `n${t.n}: ${r}`);
  }
});

test("lees mẫu cũ (ô công suất đan cột) và mẫu mới (dòng chấm Manufacturer……VOLVO)", () => {
  const a = pick("LSC110S3");
  assert.deepEqual(a.power, { standby: { kVA: 110, kW: 88 }, prime: { kVA: 100, kW: 80 } });
  assert.deepEqual([a.freq, a.brand, a.engine], [50, "CUMMINS", "6BT5.9-G2"]);
  const b = pick("LSV280S3-6");
  assert.deepEqual(b.power, { standby: { kVA: 278, kW: 222 }, prime: { kVA: 253, kW: 202 } });
  assert.deepEqual([b.freq, b.brand, b.engine], [60, "VOLVO", "TAD841GE"]);
  // (a4: + tiêu hao 75 / 50 %, điện áp, tốc độ)
  assert.deepEqual(b.specs.map((s) => [s.key, s.value]), [["disp", "7.7L"], ["compr", "17.5:1"], ["fuel", "60.2"], ["fuel75", "45.8"], ["fuel50", "32.5"], ["voltage", "127/220V;255/440V"], ["speed", "1800"]]);
});

test("lees: standby = prime (LSIM650S3 650 / 520 cả hai) → không đọc công suất; ô hai mã động cơ không dựng động cơ", () => {
  assert.equal(pick("LSIM650S3").power, undefined);
  for (const t of sheets) { const o = C.sheetPick("lees-power", t.rows); assert.ok(!o.engine || !/\/[A-Z]+\d/.test(o.engine), `n${t.n} ${o.engine}`); }
});

test("lees: không tổ máy + động cơ nào vừa có tờ mới vừa có bảng tờ cũ n1001+", () => {
  const N = new Set(sheets.map((t) => t.n));
  const k = (o) => `${o.genset}|${C.keyOf(o.model)}`;
  const recs = C.fromSupplier(S).filter((o) => o.kind === "engine");
  const old = new Set(recs.filter((o) => C.isSheetNo(+o.n) && !N.has(+o.n)).map(k));
  for (const o of recs.filter((o) => N.has(+o.n))) assert.ok(!old.has(k(o)), `n${o.n} ${k(o)}`);
});
