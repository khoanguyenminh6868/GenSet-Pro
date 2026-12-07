// node --test suppliers/sheet-formats.test.mjs — tờ một tổ máy của green-power-generators và cgm-italia (SHEET_FORMATS của
// web/catalog.js, gp-cgm-datasheet; Khoa 07/12/2026 "cào tất cả datasheet của green-power và cgm", điều phối 08/12/2026).
// Dòng lấy nguyên văn từ chữ của tờ (pdftotext -table + pdfText), như sheet-datasheets.mjs lưu.
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const rec = (id, title, rows, n = 1500) => ({ id, role: "genset_maker", names: { en: id }, specTables: [{ n, title, header: [], rows }] });
const read = (id, title, rows, n) => { const notes = []; return { out: C.fromSupplier(rec(id, title, rows, n), notes), notes }; };

// GP11-REHLKO-ST-SV.pdf: hãng và mã động cơ trên hai dòng không nhãn, mã có dấu cách.
const GP11 = [
  "| GP11 A/K-SV | GP11 SH/K-SV | GP11 S/K-SV",
  "| PERFORMANCES DU GROUP | PRESTACIÓN DELGRUPO | 50Hz | 60Hz",
  "| PRP | PRP | PRP | PRP | 10 kVA",
  "| PRP | PRP | PRP | PRP | 8 kW",
  "| ESP | ESP | ESP | ESP | 11 kVA",
  "| ESP | ESP | ESP | ESP | 8,8 kW",
  "| MOTORE | ENGINE",
  "| Constructeur et modèle | Costructor y tipo",
  "REHLKO",
  "KSD 1403 NA",
  "| N. cylindres | N. cilindros | 3",
  "| Cylindrée totale | Cilindrada | 1391 cc",
];
// GP10006M31-BAUDOUIN-ST-0.pdf: tờ chép 12 xi lanh / 31800 cc của 12M26G1000/5 (Khoa 07/12/2026: bỏ hai số).
const GP1000 = [
  "| GP1000 | A/B | GP1000 SM/B",
  "| PERFORMANCES DU GROUP | PRESTACIÓN DELGRUPO | 50Hz | 60Hz",
  "| PRP | PRP | PRP | PRP | 900 kVA",
  "| PRP | PRP | PRP | PRP | 720 kW",
  "| ESP | ESP | ESP | ESP | 1000 kVA",
  "| ESP | ESP | ESP | ESP | 800 kW",
  "| MOTORE | ENGINE",
  "| Constructeur et modèle | Costructor y tipo",
  "Baudouin",
  "6M31G1000/5",
  "| N. cylindres | N. cilindros | 12",
  "| Cylindrée totale | Cilindrada | 31800 cc",
];
// it-en-fr-80B.pdf và it-en-fr-1500CU.pdf (tờ "SERIE 4" cũ).
const CGM80B = [
  "| 80B | 3~ 50 Hz. 400V",
  "| PRIME POWER | STAND-BY POWER",
  "| kVA | kW",
  "| 80 | 64 | 88 | 70,4",
  "| Motore – Engine – Moteur | BAUDOUIN 4M11G90/5",
  "| ENGINE | N. cilindri – Nr. of cylinders – N. cylindres | 4",
  "| Alessaggio x corsa – Bore x stroke – Alésage x course | 105 x 130",
  "| Cilindrata – Displacement – Déplacement | 4500",
];
const CGM1500 = [
  "| CGM | -1500CU",
  "| PRIME POWER | STAND-BY POWER",
  "| kVA | kW",
  "| 1500 | 1200 | 1650 | 1320 | AGG. FEB 2018",
  "| Motore – Engine – Moteur | CUMMINS QSK50-G4",
  "| N. cilindri – Nr. of cylinders – N. cylindres | V16",
  "| Alessaggio x corsa – Bore x stroke – Alésage x course | 159 x 159",
  "| Cilindrata – Displacement – Déplacement | 50300",
];
const spec = (o, k) => (o.specs.find((x) => x.key === k) || {}).value;

test("green-power: tổ máy, công suất 50 Hz, hãng + mã động cơ dòng không nhãn, xi lanh, dung tích", () => {
  const { out } = read("green-power-generators", "Datasheet: GP11 A/K-SV", GP11);
  assert.equal(out.length, 1);
  const o = out[0];
  assert.equal(o.kind, "engine");
  assert.equal(o.genset, "GP11 A/K-SV");
  assert.equal(o.model, "KSD 1403 NA");
  assert.deepEqual(o.makes.map((m) => m.name), ["Kohler"]); // Rehlko → Kohler (ENGINE_BRANDS, Khoa 30/11/2026)
  assert.deepEqual(o.power, { prime: { kVA: 10, kW: 8 }, standby: { kVA: 11, kW: 8.8 } });
  assert.equal(o.freq, 50);
  assert.equal(spec(o, "cyl"), "3");
  assert.equal(spec(o, "disp"), "1391 cc");
  assert.equal(o.line, GP11[0]); // dòng tổ máy: hai tờ cùng động cơ không bị gộp (mergeRepeats)
});

test("green-power GP10006M31: dropspec xi lanh + dung tích (Khoa 07/12/2026), giữ dòng và công suất", () => {
  const { out, notes } = read("green-power-generators", "Datasheet: GP1000 SM/B", GP1000);
  assert.equal(out.length, 1);
  assert.equal(out[0].model, "6M31G1000/5");
  assert.equal(spec(out[0], "cyl"), undefined);
  assert.equal(spec(out[0], "disp"), undefined);
  assert.deepEqual(out[0].power.prime, { kVA: 900, kW: 720 });
  assert.ok(notes.some((n) => n.reason === "bỏ thông số theo tờ"));
  // cùng tên tổ máy, động cơ 12M26G1000/5: số giữ (đúng của 12M26)
  const other = read("green-power-generators", "Datasheet: GP1000 SM/B", GP1000.map((l) => (l === "6M31G1000/5" ? "12M26G1000/5" : l))).out[0];
  assert.equal(spec(other, "cyl"), "12");
  assert.equal(spec(other, "disp"), "31800 cc");
});

test("cgm: model tổ máy, prime / standby, động cơ, xi lanh, đường kính × hành trình, dung tích", () => {
  const o = read("cgm-italia", "Datasheet: 80B", CGM80B).out[0];
  assert.equal(o.genset, "80B");
  assert.equal(o.model, "4M11G90/5");
  assert.deepEqual(o.makes.map((m) => m.name), ["Baudouin"]);
  assert.deepEqual(o.power, { prime: { kVA: 80, kW: 64 }, standby: { kVA: 88, kW: 70.4 } });
  assert.equal(o.freq, 50);
  assert.equal(spec(o, "cyl"), "4");
  assert.equal(spec(o, "bore"), "105 x 130");
  assert.equal(spec(o, "disp"), "4500");
  const s4 = read("cgm-italia", "Datasheet: 1500CU", CGM1500).out[0];
  assert.equal(s4.genset, "1500CU");
  assert.equal(s4.model, "QSK50-G4");
  assert.equal(s4.freq, null); // tờ SERIE 4 không ghi Hz ở dòng đã lưu
  assert.equal(spec(s4, "cyl"), "V16");
});

test("chỉ đọc khi tiêu đề đúng model của tờ, chỉ dải 1001–1999, chỉ NCC trong danh sách", () => {
  assert.equal(read("cgm-italia", "Datasheet: 90B", CGM80B).out.length, 0);
  assert.equal(read("cgm-italia", "Datasheet: 80B", CGM80B, 2001).out.length, 0);
  assert.equal(read("other-supplier", "Datasheet: 80B", CGM80B).out.length, 0);
  // ô không đúng dạng giá trị bị bỏ, không sửa ("6 in linea – in line – en ligne")
  const rows = CGM80B.map((l) => (l.endsWith("N. cylindres | 4") ? "| N. cilindri – Nr. of cylinders – N. cylindres | 6 in linea – in line – en ligne" : l));
  assert.equal(spec(read("cgm-italia", "Datasheet: 80B", rows).out[0], "cyl"), undefined);
});

test("sheetPick đọc tờ đầy đủ ra đúng các dòng lưu (đọc lại trên dòng lưu cho cùng kết quả)", () => {
  const full = ["| SCHEDA TECNICA | /", "GP11-SV", ...GP11.slice(0, 2), "x", ...GP11.slice(2, 8), ...GP11.slice(8), "| ALTERNATORE | ALTERNATOR", "| Constructeur et modèle | Costructor y tipo", "STAMFORD", "S0L1-H"];
  const o = C.sheetPick("green-power-generators", full);
  assert.deepEqual(o.rows, GP11);
  assert.deepEqual(C.sheetPick("green-power-generators", o.rows).rows, GP11);
});
