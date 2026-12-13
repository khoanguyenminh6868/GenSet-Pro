// node --test suppliers/pdf-dot-1a-wintpower.test.mjs — PDF đợt 1a (tiếp, 13/12/2026, điều phối): tờ PDF một tổ máy của wintpower
// (SHEET_FORMATS "wintpowerWT", hai mẫu: "WT-C25 Technical Data sheet" có dòng tổ máy "| WT-C25 | 22 | 25 | 18 | 20 | … |", và
// "WT-R22 22KVA Technical Data sheet" có "| GENSET MODEL NO. | WT-R22"). Dòng lấy từ bảng tờ đã lưu trong cn/wintpower.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "wintpower.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: WT-/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const tab = (genset) => sheets.find((t) => t.title === `Datasheet: ${genset}`);
const at = (genset, kind = "engine") => recs.find((o) => o.n === tab(genset).n && o.kind === kind);
const sp = (o, key) => o.specs.find((x) => x.key === key);
const val = (o, key) => (sp(o, key) || {}).value;

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề; bảng tờ đầu phát cũ (WT164G …) giữ nguyên", () => {
  assert.equal(sheets.length, 71, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("wintpower", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
  assert.equal(S.specTables.filter((t) => t.n >= 1001 && t.n <= 1015 && /^Datasheet: WT\d/.test(t.title)).length, 15);
});

test("mẫu C: thứ tự cột công suất theo dòng tiêu đề (Prime trước ở WT-C44, Standby trước ở WT-C880), động cơ + đầu phát của dòng tổ máy", () => {
  const e = at("WT-C44"), a = at("WT-C44", "alternator");
  assert.deepEqual(e.power, { prime: { kVA: 40, kW: 32 }, standby: { kVA: 44, kW: 36 } });
  assert.equal(e.model, "4BT3.9-G2");
  assert.equal(e.freq, 50);
  assert.equal(a.model, "LSA42.3 S5");
  assert.deepEqual([sp(e, "bore").value, sp(e, "bore").unitCell], ["102X120", "mm"]);
  assert.deepEqual([sp(e, "coolant").value, sp(e, "coolant").unitCell], ["28", "L"]);
  const t880 = tab("WT-C880");
  if (t880) assert.deepEqual(at("WT-C880").power, { standby: { kVA: 880, kW: 720 }, prime: { kVA: 800, kW: 640 } });
});

test("mẫu C: dòng tổ máy \"4B3.9-G1\" ↔ trang thông số \"Cummins 4BT3.9-G1\" (WT-C25): hai mã động cơ, không nạp", () => {
  assert.equal(tab("WT-C25"), undefined);
});

test("mẫu R: chỉ Standby; \"Continuous output\" không là prime (Khoa 20/11/2026); động cơ, đầu phát, BĐK, kích thước hai bản", () => {
  const e = at("WT-R22"), a = at("WT-R22", "alternator");
  assert.deepEqual(e.power, { standby: { kW: 18, kVA: 22 } });
  assert.equal(e.model, "N4100DS-30");
  assert.equal(a.model, "WT184G18");
  assert.equal(val(e, "current"), "32A");
  assert.deepEqual([sp(e, "disp").value, sp(e, "disp").unitCell], ["3.61", "L"]);
  assert.equal(val(e, "dims"), "1750x800x1300");
  assert.equal(((e.encSpecs || []).find((x) => x.key === "dims") || {}).value, "2300x980x1450");
  assert.match(val(e, "controller"), /HGM6120NC$/);
  assert.equal(val(a, "avr"), "AVR AS440");
});

test("mẫu R (soát #1620 mục 2): xi lanh × π/4 × nòng² × hành trình lệch dung tích > 5 % → bỏ xi lanh + dung tích ở đúng 7 tờ, không sửa số", () => {
  const ns = [1074, 1084, 1058, 1060, 1035, 1045, 1050];
  let checked = 0;
  for (const t of sheets) {
    const o = C.sheetPick("wintpower", t.rows), e = recs.find((r) => r.n === t.n && r.kind === "engine");
    const bo = t.rows.find((r) => /^\| Bore\(mm\) \| /.test(r)), st = t.rows.find((r) => /^\| Stoke\(mm\) \| /.test(r));
    if (!bo || !st) continue;
    checked++;
    const drop = ns.includes(t.n);
    assert.equal(!!sp(e, "cyl") || !!sp(e, "disp"), !drop, `n${t.n} ${t.title}`);
    assert.equal(o.notes.some((x) => /lệch dung tích quá 5 %/.test(x[0])), drop, `n${t.n}`);
  }
  assert.equal(checked, 38);
  // WT-R80: "| Number of cylinders | 6", 105 × 135, "| Total displacement(L) | 4.67" (4 cylinders give 4.67 L): neither 6 nor 4 is loaded
  const e = at("WT-R80");
  assert.equal(e.model, "R4105BZLDS");
  assert.equal(sp(e, "cyl"), undefined);
  assert.equal(sp(e, "disp"), undefined);
  assert.equal(val(e, "compr"), "17:1"); // not a geometry cell: kept
});

test("ô nén mâu thuẫn nguồn khác (điều phối 13/12/2026, soát #1620 mục 1): bỏ ở đúng 7 tờ; ô nén một nguồn giữ chữ tờ", () => {
  const gone = { 1083: "QSZ13-G3", 1027: "KTA38-G2B", 1017: "4BTA3.9G11", 1031: "4RT55-88D", 1016: "4BT3.9-G2", 1063: "4BTA3.9-G2", 1077: "4BTA3.9-G2" };
  for (const [n, engine] of Object.entries(gone)) {
    const t = sheets.find((x) => x.n === +n), o = C.sheetPick("wintpower", t.rows), e = recs.find((r) => r.n === +n && r.kind === "engine");
    assert.equal(o.engine, engine, `n${n}`);
    assert.ok(o.specs.some((x) => x.key === "compr"), `n${n}: tờ có ô nén`);
    assert.equal(sp(e, "compr"), undefined, `n${n}`);
  }
  // one source (no other supplier writes a ratio for N4100DS-30 / JE493DB-02): as the sheet writes it
  assert.equal(val(at("WT-R22"), "compr"), "17:1");
  assert.equal(val(at("WT-I27"), "compr"), "18.2:1");
});

test("ô dung tích / nòng in sai của mẫu C (điều phối 13/12/2026, soát #1620 lần 2 mục 5): bỏ đúng 8 ô ở 6 tờ, dòng tờ giữ; tờ chỉ lệch bảng wintpower n103 cũ giữ ô", () => {
  // n → [tổ máy, động cơ, [khoá, dòng tờ nguyên văn]…]
  const gone = {
    1022: ["WT-C165", "6BTAA5.9G12", [["disp", "| Displacement | L | 8.3 | BS5514,AS1359,ICE34"], ["bore", "| Bore/Stroke | mm | 114X1135"]]],
    1023: ["WT-C175", "6CTA8.3G2", [["bore", "| Bore/Stroke | mm | 114X1135"]]],
    1025: ["WT-C275", "6LTAA8.9-G3", [["disp", "| Displacement | L | 8.3 | BS5514,AS1359,ICE34"]]],
    1064: ["WT-C300", "6LTAA8.9-G3", [["disp", "| Displacement | L | 8.3 | BS5514,AS1359,ICE34"]]],
    1078: ["WT-C350", "6LTAA9.5-G1", [["disp", "| Displacement | L | 10.8 | BS5514,AS1359,ICE34"]]],
    1083: ["WT-C550", "QSZ13-G3", [["disp", "| Displacement | L | 18.9 | BS5514,AS1359,ICE34"], ["bore", "| Bore/Stroke | mm | 159X159"]]],
  };
  const notes = [], all = C.fromSupplier(S, notes);
  for (const [n, [genset, engine, cells]] of Object.entries(gone)) {
    const t = sheets.find((x) => x.n === +n), o = C.sheetPick("wintpower", t.rows), e = all.find((r) => r.n === +n && r.kind === "engine");
    assert.equal(o.genset, genset, `n${n}`);
    assert.equal(o.engine, engine, `n${n}`);
    const keys = cells.map(([k]) => k);
    for (const [k, line] of cells) {
      assert.ok(t.rows.includes(line), `n${n}: dòng tờ giữ`);
      assert.ok(o.specs.some((x) => x.key === k), `n${n}: bộ đọc vẫn đọc ${k}`);
      assert.equal(sp(e, k), undefined, `n${n} ${k}`);
    }
    // the other figures of the sheet: kept (disp / bore not listed for the sheet stay)
    for (const k of ["disp", "bore", "coolant", "oil", "fuel", "gov"].filter((k) => !keys.includes(k))) assert.ok(sp(e, k), `n${n}: giữ ${k}`);
    assert.equal(notes.filter((q) => q.n === +n && /soát #1620 lần 2 mục 5/.test(q.detail || "")).length, keys.length, `n${n}: ghi note`);
  }
  assert.equal(notes.filter((q) => /soát #1620 lần 2 mục 5/.test(q.detail || "")).length, 8);
  // kept: these differ only from wintpower's own old table n103 (no other supplier, or comappower #127 3.61L for N4100DS-30)
  for (const [n, disp] of [[1036, "3.61"], [1037, "3.61"], [1038, "3.61"], [1039, "4.15"], [1040, "4.15"], [1048, "11.6"], [1049, "11.97"], [1075, "11.6"]])
    assert.equal(val(all.find((r) => r.n === n && r.kind === "engine"), "disp"), disp, `n${n}`);
});
