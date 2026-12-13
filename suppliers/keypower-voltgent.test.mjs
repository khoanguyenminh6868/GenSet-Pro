// node --test suppliers/keypower-voltgent.test.mjs — gop/keypower-voltgent (điều phối 13/12/2026, soát #1621 mục 8 / mục 4 và
// soát #1618 lỗi THẤP): (a) KP_SPEC_SKIP: các ô tờ keypower OCR mâu thuẫn mọi nguồn khác không nạp, ô khác của tờ giữ; (b) luật
// hình học xi lanh của sheetGates chạy cả khi đơn vị dung tích nằm ở ô riêng (`unitCell`). (c) CUT_JOIN_LINES: chuan-hoa-329.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "conversions.js")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const source = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split(/\r?\n/).map((l) => l.trim());
const KP = load("keypower"), kpNotes = [], kpRecs = C.fromSupplier(KP, kpNotes);
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;

// n → [mã động cơ, [khoá, dòng nguyên văn]…]
const SKIP = {
  1341: ["DP222CA", [["compr", "| Compression ratio | 14.6:1"]]],
  1349: ["YC4D60-D25", [["compr", "| Compression ratio | 17.5:1"]]],
  1096: ["16M33D1530E310", [["compr", "| Compression ratio | 15:1"]]],
  1100: ["20M33D2020E310", [["compr", "| Compression ratio | 15:1"]]],
  1384: ["YC6B210L-D20", [["disp", "| Displacement | 6.87 L"]]],
  1226: ["20M33G2000/6", [["cyl", "| Number of cylinders | 16"], ["disp", "| Displacement | 52.3 L"], ["bore", "| Bore x Stroke | 150 x 185 mm"]]],
  1138: ["4ZTAA4.1-G21", [["bore", "| Bore x Stroke | 105x 115mm"]]],
  // soát #1644 mục 6: nén tờ ≠ mọi nguồn khác (S12R-PTAA2-C 13.5:1 ở 8 nguồn; CA6DF2-21D 17.0:1 ở depco-power #2300).
  1405: ["S12R-PTAA2-C", [["compr", "| Compression ratio | 14:1"]]],
  1476: ["CA6DF2-21D", [["compr", "| Compression ratio | 17.5:1"]]],
  1477: ["CA6DF2-21D", [["compr", "| Compression ratio | 17.5:1"]]],
};

test("KP_SPEC_SKIP: ô liệt kê không nạp, dòng tờ + tệp nguồn giữ nguyên, mọi ô khác của tờ vẫn nạp", () => {
  for (const [n, [engine, cells]] of Object.entries(SKIP)) {
    const t = KP.specTables.find((x) => x.n === +n), r = kpRecs.filter((o) => o.n === +n);
    assert.equal(r.length, 1, `${n}`);
    assert.equal(r[0].model, engine, `${n}`);
    const pick = C.sheetPick("keypower", t.rows), gone = cells.map(([k]) => k);
    for (const [k, line] of cells) {
      assert.ok(t.rows.includes(line), `${n}: dòng tờ giữ`);
      assert.ok(source("keypower", n).includes(line), `${n}: tệp nguồn giữ`);
      assert.equal(pick.specs.find((x) => x.key === k).value, line.split(" | ").pop(), `${n}: bộ đọc vẫn đọc ${k}`);
      assert.equal(val(r[0], k), undefined, `${n} ${k}`);
    }
    // Ô khác: đúng các khoá bộ đọc ra, trừ khoá liệt kê và khoá mà cổng giá trị đã bỏ từ trước (note "giá trị không đúng dạng",
    // vd n1405 asp "Tarbocharged with after cooler").
    const bad = kpNotes.filter((q) => q.n === +n && /giá trị không đúng dạng/.test(q.reason)).map((q) => q.detail.split(":")[0]);
    assert.deepEqual(r[0].specs.map((x) => x.key).sort(), pick.specs.map((x) => x.key).filter((k) => !gone.includes(k) && !bad.includes(k)).sort(), `${n}: ô khác giữ`);
    assert.equal(kpNotes.filter((q) => q.n === +n && /KP_SPEC_SKIP/.test(q.reason)).length, cells.length, `${n}: ghi note`);
  }
  // n1226 vẫn giữ tỉ số nén; n1341 vẫn giữ ô khác (vd mã động cơ, công suất).
  assert.equal(val(kpRecs.find((o) => o.n === 1226), "compr"), "15: 1");
  assert.deepEqual(kpRecs.find((o) => o.n === 1341).power, { prime: { kW: 690, kVA: 862.5 }, standby: { kW: 760, kVA: 950 } });
});

test("KP_SPEC_SKIP n1179: tờ in standby = prime 750/938 → bỏ mức standby, giữ prime; tờ khác vẫn đủ hai mức", () => {
  const t = KP.specTables.find((x) => x.n === 1179), r = kpRecs.find((o) => o.n === 1179);
  assert.ok(t.rows.includes("| Power | kW/kVA | 750/938 | 750/938"));
  assert.deepEqual(C.sheetPick("keypower", t.rows).power, { prime: { kW: 750, kVA: 938 }, standby: { kW: 750, kVA: 938 } });
  assert.deepEqual(r.power, { prime: { kW: 750, kVA: 938 } });
  assert.equal(kpNotes.filter((q) => /KP_SPEC_SKIP/.test(q.reason)).length, 13);
  // 389 tờ của #1621 (n1001–1389; tờ soát mắt nạp sau lấy số từ n1390).
  const sheets = kpRecs.filter((o) => o.n >= 1001 && o.n <= 1389);
  assert.equal(sheets.length, 389);
  // 332 tờ đủ hai mức ở bản gộp trơn (#1621), trừ n1179.
  assert.equal(sheets.filter((o) => o.power && o.power.prime && o.power.standby).length, 331);
});

test("sheetGates: hình học xi lanh chạy cả khi đơn vị dung tích ở ô riêng (voltgent n1558 4F24TIG11, landtop-fuzhou n1037 4ZT3.5-G21)", () => {
  for (const [id, n, model] of [["voltgent", 1558, "4F24TIG11"], ["landtop-fuzhou", 1037, "4ZT3.5-G21"]]) {
    const S = load(id), notes = [], r = C.fromSupplier(S, notes).filter((o) => o.n === n && o.kind === "engine");
    assert.equal(r.length, 1, `${id} ${n}`);
    assert.equal(r[0].model, model);
    const pick = C.sheetPick(id, S.specTables.find((x) => x.n === n).rows);
    const disp = pick.specs.find((x) => x.key === "disp");
    assert.ok(disp.unitCell && /^L$/i.test(disp.unitCell) && !/l/i.test(disp.value), `${id} ${n}: đơn vị ở ô riêng`);
    for (const k of ["cyl", "bore", "disp"]) assert.equal(val(r[0], k), undefined, `${id} ${n} ${k}`);
    assert.equal(notes.filter((q) => q.n === n && q.reason === "tờ: số trái luật kiểm chéo").length, 3, `${id} ${n}`);
  }
  // Tờ voltgent S5 khác giữ (n1588 DC09 lệch 3,2 %, dưới ngưỡng 5 %).
  const V = load("voltgent"), r = C.fromSupplier(V).find((o) => o.n === 1588 && o.kind === "engine");
  assert.ok(val(r, "disp") && val(r, "bore") && val(r, "cyl"));
});
