// node --test suppliers/catalogue-saonon.test.mjs — saonon (catalogue-tiep, 16/12/2026): 8 tờ series 2019 tiếng Anh (n5001–5008) đọc từ
// chữ đã lưu bằng mục `sections` của catalog-text.mjs (`keep`, `side`, `drop`); bản tiếng Trung / Nga dùng để soát chéo, cột nước làm mát
// không ghi (các bản in khác số), bảng 2023 n2001–2078: xem catalogue-saonon-2023.test.mjs (68 bảng thay bằng n5009).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "saonon.json"), "utf8"));
const N = [5001, 5002, 5003, 5004, 5005, 5006, 5007, 5008];
const FILES = Object.fromEntries(CATALOG_TEXT.saonon.map((x, i) => [N[i], x]));
const pdfText = (n) => fs.readFileSync(path.join(ROOT, "sources", "saonon", `${n}.md`), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = (n) => readCatalog(FILES[n], pdfText(n), `Catalog ${FILES[n].file}`);
const recs = C.fromSupplier(S);

test("saonon: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; bảng 2023 còn nguyên", () => {
  for (const n of N) {
    const { tables, missing } = read(n);
    assert.deepEqual(missing, []);
    assert.deepEqual(S.specTables.filter((t) => t.n === n).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
    assert.ok(S.sources.find((s) => s.n === n).url.endsWith(`/${FILES[n].file}.pdf`));
  }
  assert.deepEqual(N.map((n) => S.specTables.filter((t) => t.n === n).reduce((a, t) => a + t.rows.length, 0)), [36, 57, 45, 23, 67, 21, 37, 37]);
  // bảng 2023 cũ: 68 bảng được catalogue 2023 đọc lại (n5009, catalogue-saonon-2023.test.mjs) thay; 10 bảng dòng tách còn lại
  assert.equal(S.specTables.filter((t) => t.n >= 2001 && t.n <= 2078).length, 10);
});

test("saonon: bản ghi theo đúng ô (model trần, công suất, động cơ, đầu phát, tiêu hao, kích thước / khối lượng hai bản, bồn, dầu)", () => {
  const [a] = recs.filter((o) => o.n === 5002 && o.genset === "S10JSP" && o.model === "403A-11G1");
  assert.deepEqual([a.freq, a.other, a.power], [50, "LSA40VS1", { standby: { kVA: 10, kW: 8 }, prime: { kVA: 9, kW: 7 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["fuel", "2.6"], ["dims", "1500×650×1225"], ["weight", "425"], ["tank", "160"], ["oil", "4.9"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.key, x.value]).sort(), [["dims", "2200×1033×1304"], ["weight", "896"]]);
  // hai bảng cạnh nhau (CCEC | DCEC): nửa phải của dòng 32 ô là một dòng riêng
  const [b] = recs.filter((o) => o.n === 5003 && o.genset === "S45HC" && o.kind === "engine");
  assert.deepEqual([b.model, b.power], ["4BT3.9-G2", { standby: { kVA: 44, kW: 35 }, prime: { kVA: 40, kW: 32 } }]);
  assert.equal(recs.filter((o) => o.n === 5006 || o.n === 5007 || o.n === 5008).every((o) => o.freq === 60), true);
  // không ghi model bản vỏ, không ghi nước làm mát
  assert.equal(recs.some((o) => o.n >= 5001 && /^S\d+[A-Z]+\d?S$/.test(o.model || "")), false);
  assert.equal(recs.some((o) => o.n >= 5001 && (o.specs || []).some((x) => x.key === "coolant")), false);
  // mọi bản ghi mới có tổ máy
  assert.equal(recs.filter((o) => o.n >= 5001 && !o.genset).length, 0);
});

test("saonon: dòng bỏ có lý do (các bản in khác số, dòng \"/\", ô nhãn, dòng tách)", () => {
  const d = read(5003).dropped;
  assert.match(d.find((x) => x.line.startsWith("| S65HC | S65HCS | 63 |")).why, /^các bản in khác số: bản Nga/);
  assert.equal(d.some((x) => /S…CC/.test(x.why)), false);
  assert.equal(recs.some((o) => o.genset === "S65HC" && o.n >= 5001), false);
  assert.match(read(5004).dropped.find((x) => x.line.startsWith("| Shanghai | S1500SSM |")).why, /17 ô/);
  assert.match(read(5005).dropped.find((x) => x.line.startsWith("| S200YC |")).why, /41\.\.5/);
  assert.match(read(5001).dropped.find((x) => x.line.startsWith("| S90AC |")).why, /1500×830×1250/);
});

test("saonon: tên tổ máy \"S…CC\" (CCEC 50 Hz, catalogue-tiep-2 C3) là tổ máy, không là dung tích", () => {
  const cc = recs.filter((o) => o.n === 5003 && /^S\d+CC$/.test(o.genset || ""));
  assert.equal(cc.filter((o) => o.kind === "engine").length, 23);
  const [a] = cc.filter((o) => o.genset === "S250CC" && o.kind === "engine");
  assert.deepEqual([a.model, a.other, a.freq, a.power], ["NT855-GA", "UCDI274J", 50, { standby: { kVA: 250, kW: 200 }, prime: { kVA: 225, kW: 180 } }]);
  // bộ đọc chung (catalogue-tiep-3 c, Khoa duyệt 16/12/2026): chữ HOA liền số + "CC" cả ô là mã; số + cc (có dấu cách / chữ thường /
  // không chữ trước số) vẫn là dung tích
  for (const x of ["S250CC", "YCM200CC", "YCM1200CC", "SP344CC", "D8000CC", "D6CC", "DP222CC", "DP222 CC"]) assert.equal(C.isCode(x), true, x);
  for (const x of ["250CC", "250 cc", "2500cc", "OHV 208cc", "s250cc", "Ycm200cc", "S 250CC", "SP344cc"]) assert.equal(C.isCode(x), false, x);
});
