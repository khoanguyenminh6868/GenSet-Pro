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
  "mm",
  "| Cilindrata – Displacement – Déplacement | 4500",
  "cc",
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

test("green-power: dropspec theo tờ hãng động cơ (đo top 30 #1343), chỉ trường lệch", () => {
  const sheet = (genset, brand, engine, cyl, disp) => GP1000.map((l, i) => (i === 0 ? `| ${genset}` : l === "Baudouin" ? brand : l === "6M31G1000/5" ? engine
    : l.endsWith("| 12") ? l.replace(/12$/, cyl) : l.endsWith("31800 cc") ? l.replace("31800", disp) : l));
  const one = (g, b, e, c, d) => read("green-power-generators", `Datasheet: ${g}`, sheet(g, b, e, c, d)).out[0];
  for (const g of ["GP610 A/B", "GP660 A/B"]) {
    const o = one(g, "Baudouin", "8M21G660/5", "6", "19600");
    assert.equal(spec(o, "cyl"), undefined);
    assert.equal(spec(o, "disp"), undefined);
  }
  for (const [g, b, e, c, d] of [["GP 66 A/B", "Baudouin", "4M10G2D0/S", "4", "4500"], ["GP1870 SM/B", "Baudouin", "16M33G1900/5", "16", "45842"],
    ["GP350 A/V", "VOLVO", "TAD843GE", "6", "12780"], ["GP810 A/V", "VOLVO", "TWD1744GE", "6", "16120"]]) {
    const o = one(g, b, e, c, d);
    assert.equal(spec(o, "cyl"), c, g);
    assert.equal(spec(o, "disp"), undefined, g);
  }
  // tờ khác cùng động cơ (đối chứng không phải tờ hãng, chờ Khoa): không bỏ
  assert.equal(spec(one("GP610 A/H", "DOOSAN", "DP158CC", "10", "18273"), "cyl"), "10");
});

test("cgm: model tổ máy, prime / standby, động cơ, xi lanh, đường kính × hành trình, dung tích", () => {
  const o = read("cgm-italia", "Datasheet: 80B", CGM80B).out[0];
  assert.equal(o.genset, "80B");
  assert.equal(o.model, "4M11G90/5");
  assert.deepEqual(o.makes.map((m) => m.name), ["Baudouin"]);
  assert.deepEqual(o.power, { prime: { kVA: 80, kW: 64 }, standby: { kVA: 88, kW: 70.4 } });
  assert.equal(o.freq, 50);
  assert.equal(spec(o, "cyl"), "4");
  // đơn vị đứng ở dòng sau của tờ: giá trị mang đơn vị như tờ ghi (đo top 30 #1343: "4500" trơ là BLOCK ở normFig)
  assert.equal(spec(o, "bore"), "105 x 130 mm");
  assert.equal(spec(o, "disp"), "4500 cc");
  // tờ SERIE 4 cũ không ghi đơn vị dung tích ở đâu: không đọc dung tích (không đoán "cc" theo độ lớn), có note
  const s4b = read("cgm-italia", "Datasheet: 1500CU", CGM1500);
  assert.equal(spec(s4b.out[0], "disp"), undefined);
  assert.ok(s4b.notes.some((n) => /dung tích không ghi đơn vị/.test(n.reason)));
  // green-power: "| Cylindrée totale | Cilindrada | 8800" (không đơn vị): NGOẠI LỆ Khoa 08/12/2026 chỉ cho tờ green-power, đọc là cc
  // (giá trị "1391" nguyên văn + `unitCell: "cc"`, dòng lưu vẫn là dòng không đơn vị của tờ, có note); cgm SERIE 4 ở trên vẫn không đọc.
  const gpBareRows = GP11.map((l) => l.replace("1391 cc", "1391")), gpBareR = read("green-power-generators", "Datasheet: GP11 A/K-SV", gpBareRows), gpBare = gpBareR.out[0];
  assert.equal(spec(gpBare, "disp"), "1391");
  assert.equal(gpBare.specs.find((x) => x.key === "disp").unitCell, "cc");
  assert.equal(spec(gpBare, "cyl"), "3");
  assert.ok(gpBare.lines.rows.includes("| Cylindrée totale | Cilindrada | 1391"));
  assert.ok(gpBareR.notes.some((n) => /đọc là cc theo Khoa 08\/12\/2026/.test(n.reason)));
  // ngoại lệ không áp cho tờ khí PSI / NCC khác: dropspec theo tờ hãng vẫn đứng sau (GP1000 6M31 bỏ cả cyl và disp)
  assert.equal(spec(read("green-power-generators", "Datasheet: GP1000 SM/B", GP1000.map((l) => l.replace("31800 cc", "31800"))).out[0], "disp"), undefined);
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
  // "6 in linea – in line – en ligne": số xi lanh đứng trước, chữ "in line" là của chính tờ → "6 in line"; dạng khác vẫn bị bỏ, không sửa
  const rows = CGM80B.map((l) => (l.endsWith("N. cylindres | 4") ? "| N. cilindri – Nr. of cylinders – N. cylindres | 6 in linea – in line – en ligne" : l));
  assert.equal(spec(read("cgm-italia", "Datasheet: 80B", rows).out[0], "cyl"), "6 in line");
  const odd = CGM80B.map((l) => (l.endsWith("N. cylindres | 4") ? "| N. cilindri – Nr. of cylinders – N. cylindres | a V – 90° en ligne" : l));
  assert.equal(spec(read("cgm-italia", "Datasheet: 80B", odd).out[0], "cyl"), undefined);
});

// Ô còn trống của #1343 đọc được (soat-1343, Khoa 08/12/2026): đơn vị dính số, KVA chữ hoa, dòng tần số đứng TRƯỚC dòng tên tổ máy,
// đường kính "91,4 x 127" dấu phẩy. Chữ đọc từ sources/ (GP280-HYUNDAI, GP1120, 25CU).
test("green-power: công suất dính đơn vị / KVA chữ hoa, tần số khi dòng PERFORMANCES đứng trước dòng tên", () => {
  const glued = GP11.map((l) => l.replace("| PRP | PRP | PRP | PRP | 10 kVA", "| PRP | PRP | PRP | PRP | 10KVA").replace("| PRP | PRP | PRP | PRP | 8 kW", "| PRP | PRP | PRP | PRP | 7.6kW").replace("| ESP | ESP | ESP | ESP | 11 kVA", "| ESP | ESP | ESP | ESP | 11 KVA"));
  assert.deepEqual(read("green-power-generators", "Datasheet: GP11 A/K-SV", glued).out[0].power, { prime: { kVA: 10, kW: 7.6 }, standby: { kVA: 11, kW: 8.8 } });
  // GP1120-BAUDOUIN: "| PERFORMANCES DU GROUP | PRESTACIÓN DELGRUPO | 50Hz | 60Hz" rồi các dòng PRP / ESP, tên tổ máy "GP1120 A/B" ở dòng trơ SAU
  const late = [GP11[1], GP11[2], GP11[3], GP11[4], GP11[5], "GP1120 A/B", ...GP11.slice(6)];
  const o = read("green-power-generators", "Datasheet: GP1120 A/B", late).out[0];
  assert.equal(o.freq, 50);
  assert.equal(o.genset, "GP1120 A/B");
  assert.equal(o.line, "GP1120 A/B"); // dòng tổ máy vẫn đứng đầu `rows`
  // dòng "| MOTEUR | MOTOR | 50Hz | 60Hz" của phần động cơ KHÔNG phải dòng tần số
  const noPerf = GP11.filter((l) => !/PERFORMANCES/.test(l)).concat(["| MOTEUR | MOTOR | 50Hz | 60Hz"]);
  assert.equal(read("green-power-generators", "Datasheet: GP11 A/K-SV", noPerf).out[0].freq, null);
  // đọc lại trên dòng đã lưu cho cùng kết quả
  assert.deepEqual(C.sheetPick("green-power-generators", C.sheetPick("green-power-generators", late).rows).rows, C.sheetPick("green-power-generators", late).rows);
});

test("cgm: đường kính × hành trình ghi dấu phẩy thập phân ('91,4 x 127' + dòng mm)", () => {
  const rows = CGM80B.map((l) => l.replace("105 x 130", "91,4 x 127"));
  const o = read("cgm-italia", "Datasheet: 80B", rows).out[0];
  assert.equal(spec(o, "bore"), "91,4 x 127 mm");
  // không có dòng "mm" sau: không đoán đơn vị
  assert.equal(spec(read("cgm-italia", "Datasheet: 80B", rows.filter((l, i) => !(l === "mm" && rows[i - 1].includes("Bore x stroke")))).out[0], "bore"), undefined);
});

test("sheetPick đọc tờ đầy đủ ra đúng các dòng lưu (đọc lại trên dòng lưu cho cùng kết quả)", () => {
  const full = ["| SCHEDA TECNICA | /", "GP11-SV", ...GP11.slice(0, 2), "x", ...GP11.slice(2, 8), ...GP11.slice(8), "| ALTERNATORE | ALTERNATOR", "| Constructeur et modèle | Costructor y tipo", "STAMFORD", "S0L1-H"];
  const o = C.sheetPick("green-power-generators", full);
  assert.deepEqual(o.rows, GP11);
  assert.deepEqual(C.sheetPick("green-power-generators", o.rows).rows, GP11);
});
