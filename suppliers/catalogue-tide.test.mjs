// node --test suppliers/catalogue-tide.test.mjs — tide-power (catalogue-5-ncc, 15/12/2026): "Diesel Genset Selector Sheets" 50 / 60 Hz
// (v2603) đọc từ chữ đã lưu bằng `lead` của catalog-text.mjs (8 ô đầu của dòng đầu mỗi máy), n5001 / n5002; 29 bảng Tìm NCC n2001 /
// n2002 cùng URL (chữ -layout lệch dòng, 2 bản ghi, cả hai có bản mới chứa trọn) bị thay.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "tide-power.json"), "utf8"));
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "tide-power", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const FILES = { 5001: "50Hz-Diesel-Genset-Selector-Sheets-v2603", 5002: "60Hz-Diesel-Genset-Selector-Sheets-v2603" };
const read = (n) => readCatalog(CATALOG_TEXT["tide-power"].find((x) => x.file === FILES[n]), pdfText(n), `Catalog ${FILES[n]}`);
const recs = C.fromSupplier(S);

test("tide: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; bảng Tìm NCC n2001 / n2002 không còn", () => {
  for (const n of [5001, 5002]) {
    const { tables, missing } = read(n);
    assert.deepEqual(missing, []);
    assert.deepEqual(S.specTables.filter((t) => t.n === n).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
    assert.ok(S.sources.find((s) => s.n === n).url.endsWith(`/${FILES[n]}.pdf`));
  }
  assert.deepEqual([5001, 5002].map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [263, 184]);
  assert.deepEqual(S.specTables.filter((t) => t.n === 2001 || t.n === 2002), []);
  assert.equal(S.controllers.filter((c) => (c.src || []).some((n) => n === 2001 || n === 2002)).length, 0);
});

test("tide: bản ghi theo đúng ô (PRP kW / kVA, ESP kW / kVA, động cơ, bộ điều khiển, tần số của tệp); trang không có tiêu đề cột thì bỏ", () => {
  const [a] = recs.filter((o) => o.n === 5001 && o.genset === "FB250-C");
  assert.deepEqual([a.model, a.freq, a.power], ["NT855-GA", 50, { prime: { kW: 200, kVA: 250 }, standby: { kW: 220, kVA: 275 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["controller", "DSE6120"]]);
  const [b] = recs.filter((o) => o.n === 5001 && o.genset === "FB500-P");
  assert.deepEqual([b.model, b.power], ["2506C-E15TAG2", { prime: { kW: 400, kVA: 500 }, standby: { kW: 440, kVA: 550 } }]);
  assert.equal(recs.filter((o) => o.n === 5002).every((o) => o.freq === 60), true);
  // trang 1 (FENOVA 10–2750 kVA): chữ không có dòng tiêu đề cột → không đọc, có liệt kê
  const d = read(5001).dropped.find((x) => x.line.startsWith("| 9.6 | 12 | 10.6 | 13 | SA315G1 |"));
  assert.match(d.why, /^trang không có tiêu đề cột/);
  assert.equal(recs.filter((o) => o.genset === "FB12-SA").length, 0);
  // chỉ 8 ô đầu: "A" / "B" (không đơn vị), khí thải, kích thước, bộ vỏ FC… / HC… không đọc
  assert.deepEqual([...new Set(recs.filter((o) => o.n >= 5001).flatMap((o) => o.specs.map((x) => x.key)))], ["controller"]);
});
