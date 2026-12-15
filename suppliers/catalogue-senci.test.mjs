// node --test suppliers/catalogue-senci.test.mjs — senci (catalogue-tiep, 16/12/2026): "SENCI 2025 Industrial Genset catalogue"
// (202504287584) đọc từ chữ đã lưu bằng mục `sections` của catalog-text.mjs (n5001, chỉ trang MỘT bảng); 12 bảng một ô n2001 (chữ
// `-layout`, 0 bản ghi) bỏ, nguồn n2001 giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "senci.json"), "utf8"));
const spec = CATALOG_TEXT.senci[0];
const text = fs.readFileSync(path.join(ROOT, "sources", "senci", "5001.md"), "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = () => readCatalog(spec, text, `Catalog ${spec.file}`);
const recs = C.fromSupplier(S);

test("senci: bảng lưu = bộ đọc đọc lại chữ PDF đã lưu; bảng n2001 không còn, nguồn n2001 còn", () => {
  const { tables, missing } = read();
  assert.deepEqual(missing, []);
  assert.deepEqual(S.specTables.filter((t) => t.n === 5001).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
  assert.deepEqual(tables.map((t) => t.rows.length), [22, 28, 25, 21, 25, 36]);
  assert.equal(S.specTables.filter((t) => t.n === 2001).length, 0);
  assert.ok(S.sources.find((s) => s.n === 2001) && S.sources.find((s) => s.n === 5001).url === S.sources.find((s) => s.n === 2001).url);
});

test("senci: bản ghi theo đúng ô (model trần, ESP / PRP kW, động cơ, xi lanh, dung tích, kích thước / khối lượng hai bản)", () => {
  const [a] = recs.filter((o) => o.n === 5001 && o.genset === "SC21DCF");
  assert.deepEqual([a.model, a.freq, a.power], ["4B3.9-G11", 50, { standby: { kW: 19 }, prime: { kW: 17 } }]);
  assert.deepEqual(a.specs.map((x) => [x.key, x.value]), [["cyl", "L4"], ["disp", "3.9"], ["dims", "1800*850*1300"], ["weight", "710"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.key, x.value]).sort(), [["dims", "2000*900*1250"], ["weight", "900"]]);
  assert.ok(recs.some((o) => o.n === 5001 && o.freq === 60 && o.genset === "SC1125WCF") === false); // dòng "40HQ" ở ô kích thước vỏ: bỏ
  assert.equal(recs.filter((o) => o.n === 5001 && !o.genset).length, 0);
  assert.equal(recs.some((o) => o.n === 5001 && /E$/.test(o.model || "") && /^SC\d/.test(o.model)), false);
});

test("senci: dòng tự mâu thuẫn / trang hai bảng không đọc", () => {
  const d = read().dropped;
  assert.match(d.find((x) => x.line.startsWith("| SC200WCF | SC200WCE | 150 | 160 |")).why, /^ESP 150 không lớn hơn PRP 160/);
  // trang hai bảng cạnh nhau (DCEC 03–04 …): không có mục nên dòng không vào bảng nào
  assert.equal(recs.some((o) => o.n === 5001 && o.model === "QSB3.9-G31"), false);
});
