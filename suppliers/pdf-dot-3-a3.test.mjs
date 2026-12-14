// PDF đợt 3 phần A, PR a3 (Khoa duyệt 14/12/2026), lees-power:
// (1) tổ máy + động cơ có 2–3 bản tờ khác chữ: nạp MỘT bản chỉ khi mọi số đọc ra giống hệt (`SAME_READ` như gfe-power);
// (2) bảng tờ cũ "Datasheet: PDF" (crawl-datasheets) ở URL khác: tờ mới thay khi tổ máy + động cơ + tần số trùng (`REPLACE_OLD`,
//     tần số bảng cũ = của bản ghi, không có thì dòng "| Hz | 50" chữ tờ cũ in); không trùng đủ ba thứ → giữ bảng cũ, không nạp tờ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const { oldSheetFreq } = await import("./sheet-datasheets.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "lees-power.json"), "utf8"));
const fmt = C.SHEET_FORMATS.find((f) => f.supplierId === "lees-power" && f.format === "leesLS");
const sheets = S.specTables.filter((t) => C.isSheetNo(+t.n) && fmt.title.test(t.title));
const url = new Map(S.sources.map((s) => [s.n, s.url]));
const recs = C.fromSupplier(S);

test("oldSheetFreq: một giá trị Hz của chữ tờ cũ (có thể kèm ô của cột đan), hai giá trị hay không có → null", () => {
  assert.equal(oldSheetFreq("| Pf.0.8 | Frequency\n| Hz | 50\n| Rated speed | rpm | 1500"), 50);
  assert.equal(oldSheetFreq("| Frequency | Hz | 60 | ØThe generator set complies with ISO 8528-5, Class G3"), 60);
  assert.equal(oldSheetFreq("| Hz | 50\n| Frequency | Hz | 60"), null);
  assert.equal(oldSheetFreq("| Rotor balancing | 125% 60 Hz, 150% 50 Hz\nØThe 50Hz generator set"), null);
});

test("lees a3: 467 tờ leesLS (424 a2 + 3 + 40; a4: 474, + 7 tờ chứa trọn); 155 bảng tờ cũ 'Datasheet: PDF' còn lại; bảng cũ bị thay không còn bảng / nguồn / tệp", () => {
  assert.equal(sheets.length, 474);
  assert.equal(S.specTables.filter((t) => t.title === "Datasheet: PDF").length, 155);
  for (const n of [1093, 1100, 1118, 1119, 1122, 1156, 1160, 1164, 1191, 1193, 1200]) {
    assert.ok(!S.specTables.some((t) => t.n === n) && !S.sources.some((s) => s.n === n), `n${n}`);
    assert.ok(!fs.existsSync(path.join(ROOT, "sources", "lees-power", `${n}.md`)), `n${n}.md`);
  }
});

test("lees a3: không bảng tờ cũ nào còn cùng tổ máy + động cơ + tần số với một tờ leesLS", () => {
  const N = new Set(sheets.map((t) => t.n)), oldN = new Set(S.specTables.filter((t) => t.title === "Datasheet: PDF").map((t) => t.n));
  const freqOf = (o) => o.freq ?? oldSheetFreq(fs.readFileSync(path.join(ROOT, "sources", "lees-power", `${o.n}.md`), "utf8"));
  const k = (o, f) => `${C.gensetKeyOf(o.genset)}|${C.keyOf(o.model)}|${f}`;
  const nw = new Set(recs.filter((o) => o.kind === "engine" && N.has(+o.n)).map((o) => k(o, o.freq)));
  for (const o of recs.filter((o) => o.kind === "engine" && oldN.has(+o.n))) assert.ok(!nw.has(k(o, freqOf(o))), `n${o.n} ${o.genset} ${o.model}`);
});

test("lees a3: bảng cũ thay bằng tờ cùng tổ máy + động cơ + tần số (LSV350S3-E rated 254 → standby / prime; LSM1510S3-6 60 Hz)", () => {
  const one = (g) => { const r = recs.filter((o) => o.kind === "engine" && o.genset === g && sheets.some((t) => t.n === +o.n)); assert.equal(r.length, 1, g); return r[0]; };
  const a = one("LSV350S3-E");
  assert.deepEqual([a.model, a.freq, a.power], ["TAD1351GE", 50, { standby: { kVA: 350, kW: 280 }, prime: { kVA: 318, kW: 254 } }]);
  const b = one("LSM1510S3-6");
  assert.deepEqual([b.model, b.freq, b.power], ["18V2000G85", 60, { standby: { kVA: 1510, kW: 1208 }, prime: { kVA: 1370, kW: 1096 } }]);
  assert.equal(url.get(+b.n), "https://rirorwxhjiknlr5q.ldycdn.com/LSM1510S3-6-aidnqBpoKqqRliSmjpklklqk.pdf");
});

test("lees a3 SAME_READ: 3 tổ máy LSYC (mọi số giống hệt) nạp một bản; tổ máy có số khác (LSDS410S3 HYUNDAI ↔ DOOSAN, 11L ↔ 11.051 L) không nạp", () => {
  for (const g of ["LSYC2500S3-6", "LSYC2750S3-6", "LSYC3000S3-6"]) assert.equal(sheets.filter((t) => t.title === `Datasheet: ${g}`).length, 1, g);
  for (const g of ["LSDS410S3", "LSDS510S3", "LSP22S"]) assert.equal(sheets.filter((t) => t.title === `Datasheet: ${g}`).length, 0, g);
});
