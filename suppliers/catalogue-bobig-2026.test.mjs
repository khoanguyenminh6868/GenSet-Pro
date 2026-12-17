// node --test suppliers/catalogue-bobig-2026.test.mjs — bobig-power (bobig-2026, 16/12/2026): "BOBIG 2026 Catalogue" do Khoa cung cấp
// (14 trang ảnh, không lớp chữ): chữ OCR đã soát từng ô với ảnh trang lưu ở sources/bobig-power/5001.md, đọc bằng mục `sections`
// của catalog-text.mjs (25 bảng theo hãng động cơ, trang 5–14). Bảng web cũ (n101…) giữ nguyên: dòng khác số với web là hai dòng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { CATALOG_TEXT, readCatalog } = await import("./catalog-text.mjs");
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "bobig-power.json"), "utf8"));
const spec = CATALOG_TEXT["bobig-power"][0];
const md = fs.readFileSync(path.join(ROOT, "sources", "bobig-power", "5001.md"), "utf8");
const text = md.split("\n--- Toàn bộ chữ của PDF ---\n")[1];
const read = () => readCatalog(spec, text, `Catalog ${spec.file}`);
const recs = C.fromSupplier(S).filter((o) => o.n === 5001);
const eng = (g, m) => recs.filter((o) => o.kind === "engine" && o.genset === g && o.model === m);

test("bobig 2026: bảng lưu = bộ đọc đọc lại chữ đã lưu; 25 bảng, 660 dòng; 4 dòng bỏ có lý do", () => {
  const { tables, missing, dropped } = read();
  assert.deepEqual(missing, []);
  assert.deepEqual(S.specTables.filter((t) => t.n === 5001).map((t) => [t.title, t.header, t.rows]), tables.map((t) => [t.title, t.header, t.rows]));
  assert.equal(tables.length, 25);
  assert.equal(tables.reduce((a, t) => a + t.rows.length, 0), 660);
  assert.deepEqual(dropped.map((d) => d.line.split(" | ")[0]).sort(), ["| BFA415", "| BK8", "| BYN6", "| BYN8"]);
  const src = S.sources.find((s) => s.n === 5001);
  assert.match(md, /^URL: https:\/\/www\.bobigpower\.com\/\nAccessed: 2026-12-16\nVia: catalogue PDF do Khoa cung cấp 16\/12\/2026/);
  assert.ok(src && text.includes(src.quote[0]));
});

test("bobig 2026: bản ghi theo đúng ô (công suất 4 ô, động cơ, công suất động cơ prime / standby, đầu phát, kích thước hai bản)", () => {
  const [a] = eng("BC22", "4B3.9-G11");
  assert.deepEqual([a.freq, a.power, a.other], [50, { prime: { kVA: 20, kW: 16 }, standby: { kVA: 22, kW: 18 } }, "BW-184ES"]);
  assert.deepEqual(a.specs.filter((x) => x.key === "engPower").map((x) => [x.label, x.value]), [["Engine power/kw Prime", "20"], ["Engine power/kw Standby", "22"]]);
  assert.deepEqual(a.encSpecs.map((x) => [x.build, x.value]), [["open", "1550*720*1300"], ["enclosed", "2100*930*1200"]]);
  // ô động cơ in kèm nơi sản xuất: mã là phần trước "made in"
  assert.equal(eng("BP33", "1103A-33G").length, 2);
  // "**" ở ô bản cách âm: không có kích thước bản vỏ
  const [b] = eng("BYU2750", "YCC105TA3300-G31");
  assert.deepEqual(b.encSpecs || [], []);
  // BC250: ô công suất động cơ trống / "0" → không đọc
  assert.deepEqual(eng("BC250", "6CTAA8.3-G9")[0].specs.filter((x) => x.key === "engPower"), []);
  assert.equal(recs.filter((o) => !o.genset).length, 0);
});

test("bobig 2026: tên tổ máy BYN… in ở cả bảng YANMAR và YUNNEI — hai động cơ khác nhau, không gộp", () => {
  assert.equal(eng("BYN14", "3TNV88-GGE").length, 1);
  assert.equal(eng("BYN14", "YN25ANJ18").length, 1);
  assert.equal(eng("BYN14", "DEF20NKA4").length, 1);
});

test("bobig 2026: mọi dòng bảng web cũ (n < 5001) còn nguyên", () => {
  for (const t of S.specTables.filter((t) => t.n < 5001)) assert.ok(t.rows.length > 0);
  const old = S.specTables.filter((t) => t.n < 5001);
  // origin/main 612468969bac trước khi nạp catalogue: 151 bảng, 1663 dòng
  assert.equal(old.length, 151);
  assert.equal(old.reduce((s, t) => s + t.rows.length, 0), 1663);
});
