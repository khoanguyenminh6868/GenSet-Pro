// Tờ chưa vào catalog, đọc tay vào modelFacts (doc-to-dong-co, soát #1774 việc (b), điều phối 15/12/2026): SHEET_ROWS ghi từng dòng
// nguồn (số dòng + chữ nguyên văn); code kiểm chữ với tệp nguồn, lấy đúng ô của mã (bảng nhiều cột: đúng cột; ô gộp cả bảng: ô duy
// nhất), rồi thêm fact cho động cơ của danh mục. Không gộp mã gần giống, không đổi giá trị nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SHEET_ROWS, sheetRowFacts, modelFacts } from "./config-bot.mjs";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "sources");
const keyOf = (m) => globalThis.GenbidCatalog.keyOf(m);
const factOf = (fs_, model, key, sid) => fs_.filter((f) => f.model === keyOf(model) && f.key === key && (!sid || f.supplierId === sid));

test("SHEET_ROWS: mọi dòng khớp tệp nguồn từng ký tự, 0 dòng bị bỏ", () => {
  const { facts, bad } = sheetRowFacts({ sourcesDir: SRC, withBad: true });
  assert.deepEqual(bad.map((b) => `${b.it.s}[${b.it.n}] ${b.it.model} ${b.no ?? "head"}: ${b.why}`), []);
  assert.ok(facts.length >= 100, `${facts.length}`);
  for (const it of SHEET_ROWS) {
    const L = fs.readFileSync(path.join(SRC, it.s, `${it.n}.md`), "utf8").split("\n").map((l) => l.replace(/\r$/, "").trim());
    for (const [no, line] of [it.head, ...it.rows]) assert.equal(L[no - 1], line.trim(), `${it.s}[${it.n}]:${no}`);
  }
  // Giá trị là chữ nguồn, nằm nguyên trong dòng.
  for (const f of facts) assert.ok(f.line.includes(f.value), `${f.supplierId}[${f.n}] ${f.value}`);
});

test("các ca soát #1774: số nguyên văn của đúng mã", () => {
  const F = sheetRowFacts({ sourcesDir: SRC });
  const one = (model, key, sid) => { const l = factOf(F, model, key, sid); assert.equal(l.length, 1, `${model} ${key} ${sid}: ${l.length}`); return l[0].value; };
  assert.equal(one("QTA20V-EG2950D", "gov"), "Electronic Governing");
  assert.equal(one("QTA16V-EG2660D", "gov"), "Electronic Governing");
  assert.equal(factOf(F, "HY4A140Z-D25", "compr").map((f) => `${f.n}:${f.value}`).sort().join(","), "4:17.5:1,5001:17.5:1");
  assert.equal(one("6BTA5.9G5", "compr"), "17.6:1"); // aksa ghi "6BTA5.9-G5": cùng khoá danh mục
  assert.equal(one("4DX21-45D-YFD10W", "compr"), "18:1");
  assert.equal(one("4DX21-45D-YFD10W", "gov"), "Electric");
  assert.equal(one("QC4102D", "compr"), "16:1");
  assert.equal(one("QC4102D", "gov"), "MECH OR ELECTRIC");
  assert.equal(one("YCD4V22D-55", "compr"), "17.3:1");
  assert.equal(one("4DX21-53D-HMS20W", "compr"), "17:1");
  assert.equal(one("YCT16660-G31", "gov"), "ECU");
  assert.equal(one("DM01VP", "compr"), "17.0 : 1");
  assert.equal(one("DM01VP", "gov"), "Controlled by ECU");
  assert.equal(one("4M10G4D0/S", "compr"), "17.5:1");
  assert.equal(one("Y4110D", "compr"), "18");
});

test("bảng nhiều cột: mỗi mã lấy đúng ô của cột mình; ô gộp cả bảng cho mọi cột", () => {
  const F = sheetRowFacts({ sourcesDir: SRC });
  const v = (m, k) => factOf(F, m, k, "googol").map((f) => f.value);
  assert.deepEqual(v("QTA8V-EG1230D", "cyl"), ["8"]);
  assert.deepEqual(v("QTA12VEG1960D", "disp"), ["64.5"]);
  assert.deepEqual(v("QTA16V-EG2660D", "cyl"), ["16"]);
  assert.deepEqual(v("QTA20V-EG3330D", "disp"), ["107.5"]);
  assert.deepEqual(v("QTA16V-EG2440D", "gov"), ["Electronic Governing"]);
  // "Number of cylinders | 3 | 4" (yangdong, 2 ô cho 15 model): không đọc.
  assert.deepEqual(factOf(F, "Y4110D", "cyl"), []);
});

test("không gộp mã gần giống: chỉ đúng mã có fact", () => {
  // Tờ tecgen-fujian (sheet-rows-tecgen.json, tecgen-to-sot) ghi đúng các mã này trên tờ của chính chúng: test đó kiểm riêng.
  const F = sheetRowFacts({ sourcesDir: SRC }).filter((f) => !(f.supplierId === "tecgen-fujian" && f.byHand === "tecgen-to-sot"));
  for (const m of ["4DW93-42D-YFD10W", "QTA20V-EG2950", "6BTA5.9G2", "4TNV98", "HY4A140Z", "DM01"]) assert.deepEqual(factOf(F, m, "compr").concat(factOf(F, m, "gov")), [], m);
});

test("dòng nguồn đổi (tệp khác chữ) → bỏ dòng đó, không lấy số", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "doc-to-"));
  fs.mkdirSync(path.join(dir, "tecgen-fujian"));
  const t = fs.readFileSync(path.join(SRC, "tecgen-fujian", "396.md"), "utf8").replace("| Compression Ratio | 18:1", "| Compression Ratio | 19:1");
  fs.writeFileSync(path.join(dir, "tecgen-fujian", "396.md"), t);
  const { facts, bad } = sheetRowFacts({ sourcesDir: dir, withBad: true });
  assert.deepEqual(factOf(facts, "4DX21-45D-YFD10W", "compr"), []);
  assert.equal(factOf(facts, "4DX21-45D-YFD10W", "gov")[0].value, "Electric");
  assert.ok(bad.some((b) => b.it.s === "tecgen-fujian" && b.no === 153));
  fs.rmSync(dir, { recursive: true, force: true });
});

test("modelFacts: fact vào đúng động cơ của danh mục; tờ của chính hãng động cơ mang `sheet`", () => {
  const cat = { engines: [{ key: keyOf("QTA20V-EG2950D"), make: "Googol", uses: [] }, { key: keyOf("4DX21-45D-YFD10W"), make: "FAWDE", uses: [] }], alternators: [] };
  const sups = [{ id: "googol", role: "engine_maker", names: { en: "Chongqing Googol Engine-Tech" }, specTables: [] }, { id: "tecgen-fujian", role: "genset_oem", names: { en: "Tecgen" }, specTables: [] }];
  const f = modelFacts(cat, sups);
  const g = (f.get(`engine:${keyOf("QTA20V-EG2950D")}`) || []).find((x) => x.key === "gov");
  assert.equal(g.value, "Electronic Governing"); assert.equal(g.supplierId, "googol"); assert.equal(g.n, 129); assert.equal(g.sheet, true);
  const c = (f.get(`engine:${keyOf("4DX21-45D-YFD10W")}`) || []).find((x) => x.key === "compr");
  assert.equal(c.value, "18:1"); assert.equal(c.sheet, undefined); assert.equal(c.line, "| Compression Ratio | 18:1");
  // Động cơ không có trong danh mục, NCC không có trong danh sách: không fact.
  assert.equal(f.get(`engine:${keyOf("QC4102D")}`), undefined);
  assert.equal(modelFacts(cat, [sups[1]]).get(`engine:${keyOf("QTA20V-EG2950D")}`), undefined);
});
