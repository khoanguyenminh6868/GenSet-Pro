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
  assert.deepEqual([5001, 5002].map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [330, 243]);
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
  // trang 1–2 (FENOVA, tiêu đề cột là hình): đọc theo tiêu đề trang 3 (catalogue-tiep, điều phối duyệt C4) khi dòng qua phép kiểm thứ tự cột
  const [c] = recs.filter((o) => o.n === 5001 && o.genset === "FB12-SA");
  assert.deepEqual([c.model, c.power], ["SA315G1", { prime: { kW: 9.6, kVA: 12 }, standby: { kW: 10.6, kVA: 13 } }]);
  assert.ok(S.specTables.some((t) => t.n === 5001 && t.title.endsWith("trang 1, tiêu đề cột theo trang 3 (50Hz)") && t.rows.includes("| FB12-SA | 9.6 | 12 | 10.6 | 13 | SA315G1 | 3L/NA | DSE4520")));
  // dòng trang mượn không qua phép kiểm (model "FB90-LP" trên 100 kVA; 19 kW ↔ 0,8 × 23 kVA) thì bỏ, có liệt kê
  for (const l of ["| 80 | 100 | 88 | 110 | LP443EG4 | 4L/TCA | DSE6120 | FB90-LP |", "| 17 | 21 | 19 | 23 | SA427G1 | 4L/NA | DSE4520 | FB21-SA |"]) {
    assert.match(read(5001).dropped.find((x) => x.line.startsWith(l)).why, /^trang không có tiêu đề cột: đọc theo tiêu đề trang 3 nhưng 8 ô không qua/);
  }
  assert.equal(recs.filter((o) => o.genset === "FB90-LP" || (o.genset === "FB21-SA" && o.n === 5001)).length, 0);
  // phép kiểm thứ tự đúng trên gần hết dòng của trang CÓ tiêu đề (dòng trượt là làm tròn / tên khác kVA, trang có tiêu đề vẫn đọc)
  const lead = CATALOG_TEXT["tide-power"][0].lead;
  const titled = S.specTables.filter((t) => t.n >= 5001 && !/tiêu đề cột theo/.test(t.title)).flatMap((t) => t.rows).map((r) => r.replace(/^\|\s*/, "").split("|").map((x) => x.trim()));
  assert.deepEqual([titled.length, titled.filter((x) => !lead.borrow.order([...x.slice(1, 8), x[0]])).length], [447, 8]);
  // chỉ 8 ô đầu: "A" / "B" (không đơn vị), khí thải, kích thước, bộ vỏ FC… / HC… không đọc
  assert.deepEqual([...new Set(recs.filter((o) => o.n >= 5001).flatMap((o) => o.specs.map((x) => x.key)))], ["controller"]);
});
