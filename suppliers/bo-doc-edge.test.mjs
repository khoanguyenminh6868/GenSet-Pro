// node --test suppliers/bo-doc-edge.test.mjs — bộ đọc cho bảng Edge (bo-doc-edge, Khoa duyệt 13/12/2026).
// (1) traknus: cột công suất đứng SAU cột động cơ / đầu phát, hai cột "Base Load" đứng trước "Prime" (POWER_AFTER_PARTS):
//     prime / standby đọc theo tiêu đề từng cột, Base Load không đọc, ô tự mâu thuẫn (PL300P standby 339 kVA / 220 kW) để trống.
// (2) fg-wilson / stephill / kigerpower: tờ một tổ máy không có dòng "Model" đúng kiểu nên bản ghi chỉ từ dòng sản phẩm
//     (LABEL_SPEC_SHEETS): đường kính × hành trình, dung tích, khối lượng, độ ồn, bồn dầu đọc theo nhãn tường minh, giá trị nguyên văn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const recsOf = (id) => { const notes = []; return { recs: C.fromSupplier(load(id), notes), notes }; };
const spec = (r, k) => (r.specs || []).filter((x) => x.key === k).map((x) => x.value);

const H_CAT = ["| CATEGORIES | GENSET MODEL | PERKINS ENGINE SERIES | ALTERNATOR MODEL | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF | 1500 REV/MIN, 50Hz, 380/220V, 3PH, 0.8 PF",
  "| CATEGORIES | GENSET MODEL | PERKINS ENGINE SERIES | ALTERNATOR MODEL | Base Load | Base Load | Prime | Prime | Standby | Standby",
  "| CATEGORIES | GENSET MODEL | PERKINS ENGINE SERIES | ALTERNATOR MODEL | kVA | kw | kVA | kw | kVA | kw"];
const traknus = (header, rows, id = "traknus") => C.fromSupplier({ id, country: "ID", role: "genset_oem", confidence: "high", specTables: [{ n: 101, title: "GENSET", header, rows }] }, []);

test("traknus: Base Load '*' — prime / standby theo tiêu đề cột, cả bản ghi động cơ lẫn đầu phát", () => {
  const r = traknus(H_CAT, ["| SMALL | PL10P-SS | 403A-11G | TAL-A40-C | * | * | 9 | 7.2 | 10 | 8"]);
  assert.deepEqual(r.map((x) => [x.kind, x.model]), [["engine", "403A-11G"], ["alternator", "TAL-A40-C"]]);
  for (const x of r) assert.deepEqual(x.power, { prime: { kVA: 9, kW: 7.2 }, standby: { kVA: 10, kW: 8 } });
});

test("traknus: Base Load có số — không đọc thành prime / standby / rated", () => {
  const r = traknus(H_CAT, ["| BIG | PL750P-SS | 4006-23TAG2A | TAL-A49-C | 600 | 480 | 750 | 600 | 825 | 660"]);
  assert.deepEqual(r[0].power, { prime: { kVA: 750, kW: 600 }, standby: { kVA: 825, kW: 660 } });
});

test("traknus: ô tự mâu thuẫn PL300P standby 339 kVA / 220 kW — để trống mức standby, prime giữ", () => {
  const r = traknus(H_CAT, ["| MEDIUM | PL300P-SS | 1706A-E93TAG1 | TAL-A46-G | * | * | 307 | 246 | 339 | 220"]);
  assert.deepEqual(r[0].power, { prime: { kVA: 307, kW: 246 } });
});

test("traknus: chỉ NCC trong danh sách; NCC khác cùng bảng đọc như cũ (không công suất)", () => {
  const r = traknus(H_CAT, ["| SMALL | PL10P-SS | 403A-11G | TAL-A40-C | * | * | 9 | 7.2 | 10 | 8"], "ncc-khac");
  assert.equal(r[0].power, null);
});

test("traknus trong repo: 104 bản ghi có công suất; dấu phẩy thập phân '7,2'; hai PL300P chỉ có prime", () => {
  const { recs, notes } = recsOf("traknus");
  assert.equal(recs.length, 104);
  assert.equal(recs.filter((x) => x.power).length, 104);
  const pl10 = recs.find((x) => x.n === 108 && x.kind === "engine");
  assert.deepEqual(pl10.power, { prime: { kVA: 9, kW: 7.2 }, standby: { kVA: 10, kW: 8 } });
  const pl300 = recs.filter((x) => /^PL300P/.test(x.genset));
  assert.equal(pl300.length, 4);
  for (const x of pl300) assert.deepEqual(x.power, { prime: { kVA: 307, kW: 246 } });
  assert.equal(notes.filter((x) => /không khớp một tổ máy/.test(x.reason)).length, 2);
});

test("fg-wilson: đường kính × hành trình từ hai dòng mm (inch trong ngoặc không đọc); dung tích tròn một chữ số để trống", () => {
  const r = recsOf("fg-wilson").recs.find((x) => x.n === 101);
  assert.equal(r.genset, "P7.5-1S");
  assert.deepEqual(spec(r, "bore"), ["77 × 81 mm"]);
  // soát #1606 A (điều phối 13/12/2026): "1.1l (69 cu. in)" không đọc, bản ghi giữ
  assert.deepEqual(spec(r, "disp"), []);
  // tờ thiếu dòng Bore (n102): không đọc nửa cặp
  const r2 = recsOf("fg-wilson").recs.find((x) => x.n === 102);
  assert.deepEqual(spec(r2, "bore"), []);
});

test("fg-wilson n2001+: ô ghi lặp hai lần ('1.1l (69 cu. in) 1.1l (69 cu. in)') không trong danh sách, không đọc", () => {
  for (const r of recsOf("fg-wilson").recs.filter((x) => x.n >= 2001)) assert.deepEqual(r.specs, []);
});

test("stephill: bồn dầu / độ ồn / khối lượng nguyên văn; ô 'MGW …' (chưa có basis) không đọc", () => {
  const { recs, notes } = recsOf("stephill");
  const a = recs.find((x) => x.n === 101), b = recs.find((x) => x.n === 103), c = recs.find((x) => x.n === 2005);
  assert.deepEqual([spec(a, "tank"), spec(a, "noise"), spec(a, "weight")], [["280.0 Litres"], ["67dBA @ 7 metres"], ["1300 KG"]]);
  assert.deepEqual([spec(b, "weight"), spec(c, "weight")], [[], []]);
  assert.deepEqual(spec(b, "tank"), ["350 Litres"]);
  assert.equal(notes.filter((x) => /không đúng dạng thông số/.test(x.reason) && /MGW/.test(x.detail)).length, 2);
});

test("fg-wilson: mọi dung tích tròn một chữ số để trống (note), dòng gốc giữ; 5016-E61TRG3 không mang '61.1l'", () => {
  const { recs, notes } = recsOf("fg-wilson");
  assert.equal(recs.filter((x) => spec(x, "disp").length).length, 0);
  // 79 ô trang web + 80 tờ PDF (78 của #1604 + P26-3S / P500-3_SA của sua-ncc-1512, cùng luật litreRounded: "61.1 (3730)")
  assert.equal(notes.filter((x) => /tròn một chữ số/.test(x.reason)).length, 79 + 80);
  const e = recs.filter((x) => /5016A?C?-?E61TRG3/.test(x.model));
  assert.ok(e.length >= 3);
  // tờ PDF (#1604) ghi "160 × 190" + ô đơn vị "mm"; trang web "160 × 190 mm"
  for (const x of e) { assert.deepEqual(spec(x, "disp"), []); assert.deepEqual(spec(x, "bore"), [C.isSheetNo(x.n) ? "160 × 190" : "160 × 190 mm"]); }
});

test("kigerpower: hai kiểu tờ (nhãn có đơn vị / ô có đơn vị)", () => {
  const recs = recsOf("kigerpower").recs;
  const a = recs.find((x) => x.n === 101), b = recs.find((x) => x.n === 111);
  assert.deepEqual([spec(a, "disp"), spec(a, "tank"), spec(a, "weight")], [["418"], ["15"], ["152"]]);
  assert.deepEqual([spec(b, "disp"), spec(b, "weight"), spec(b, "noise"), spec(b, "tank")], [["531cc"], ["115kg"], ["85dB"], ["12.5L"]]);
});

test("tờ ghi tên tổ máy khác dòng sản phẩm: không gắn thông số", () => {
  const s = load("stephill"), t = s.specTables.find((x) => x.n === 101);
  const notes = [], recs = C.fromSupplier({ ...s, specTables: s.specTables.map((x) => (x === t ? { ...t, header: ["SSDP99"] } : x)) }, notes);
  const r = recs.find((x) => x.n === 101);
  if (r) assert.deepEqual(r.specs, []);
  assert.ok(notes.some((x) => /không ghi đúng tên tổ máy/.test(x.reason)) || !r);
});
