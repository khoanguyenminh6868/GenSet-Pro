// node --test suppliers/*.test.mjs — đọc lại bảng định mức có nhãn cột từ datasheet đã lưu (ratings.mjs, PR 5, 2026-11-11).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { stamfordRatings, stamfordBookRatings, lsRatings, cumminsRatings, meccOldRatings } from "./ratings.mjs";
import { altColumns, sourceRatings, comboChecks, ratingsFor } from "./config-bot.mjs";

// Lines as the saved Stamford UCI274C sheet has them (sources/stamford-avk-china/1002.md): the 50 Hz block runs each
// class on its own line with N/A for 440 V, the 60 Hz block is one row of 16.
const STAMFORD = ["URL: https://example/UCI274C.pdf", "Accessed: 2026-11-02", "", "UCI274C - Winding 311", "Technical Data Sheet", "RATINGS",
  "| Class - Temp Rise | Cont. F - | 105/40°C | Cont. H - 125/40°C", "| Standby - | 150/40°C", "| Standby - | 163/27°C",
  "| 50 | Series Star (V) | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440",
  "| Hz | Parallel Star (V) | 190 | 200 | 208 | 220 | 190 | 200 | 208 | 220 | 190 | 200 | 208 | 220 | 190 | 200 | 208 | 220",
  "| kVA | 84.0 | 84.0 | 84.0", "| N/A | 100.0 100.0 100.0", "| N/A | 106.0 106.0 | 106.0", "| N/A | 110.0 110.0 | 110.0", "N/A",
  "| kW | 67.2 | 67.2 | 67.2", "| N/A | 80.0 | 80.0 | 80.0", "| N/A | 84.8 | 84.8 | 84.8", "| N/A | 88.0 | 88.0 | 88.0", "N/A",
  "| Efficiency (%) | 90.7 | 91.1 | 91.3", "| N/A | 89.8 | 90.3 | 90.6", "| N/A | 89.5 | 90.0 | 90.4", "| N/A | 89.2 | 89.8 | 90.2", "N/A",
  "| 60 | Series Star (V) | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480",
  "| kVA | 97.5 | 106.3 | 106.3 | 112.5 | 112.5 | 117.5 | 117.5 | 125.0 | 116.3 | 125.0 | 125.0 | 132.5 | 120.0 | 127.5 | 127.5 | 137.5",
  "| Efficiency (%) | 90.9 | 91.0 | 91.4 | 91.5 | 90.2 | 90.6 | 91.0 | 91.1 | 90.0 | 90.2 | 90.7 | 90.8 | 89.8 | 90.1 | 90.6 | 90.6", "DIMENSIONS"].join("\n");

test("Stamford / Wintpower: each figure with its frequency, duty, temperature rise and voltage; lines verbatim", () => {
  const r = stamfordRatings(STAMFORD), at = (hz, rise, v) => r.find((x) => x.hz === hz && x.rise === rise && x.volt === v);
  assert.equal(r[0].model, "UCI274C");
  assert.deepEqual((({ duty, kVA, kW, eff }) => ({ duty, kVA, kW, eff }))(at(50, "125/40°C", 400)), { duty: "Cont.", kVA: 100, kW: 80, eff: 90.3 });
  assert.equal(at(50, "105/40°C", 415).eff, 91.3);
  assert.equal(at(50, "163/27°C", 380).duty, "Standby");
  assert.equal(at(50, "105/40°C", 440), undefined); // N/A
  assert.equal(at(60, "150/40°C", 480).kVA, 132.5);
  const lines = new Set(STAMFORD.split("\n"));
  assert.ok(r.every((x) => x.lines.every((l) => lines.has(l))));
  // A Wintpower header the PDF cut ("| C | nt. H …", "| St | andb …"): read the same.
  const cut = STAMFORD.replace("| Class - Temp Rise | Cont. F - | 105/40°C | Cont. H - 125/40°C\n| Standby - | 150/40°C\n| Standby - | 163/27°C",
    "| Class - Temp Rise | Cont. F | 105/40°C\n| C | nt. H 125/40°C\n| St | andb | 150/40°C\n| St | andb | 163/27°C\n| y | y");
  assert.deepEqual([...new Set(stamfordRatings(cut).map((x) => `${x.rise}:${x.duty}`))], ["105/40°C:Cont.", "125/40°C:Cont.", "150/40°C:Standby", "163/27°C:Standby"]);
  // A "Winding 14" sheet: the frequency is on the RATINGS line, the voltage line has no "| 50 |" cell.
  const w14 = ["UCI224F - Winding 14", "", "UCI224F", "| 60Hz | RATINGS", "| Class - Temp Rise | Cont. | F - 105/40°C", "| Cont. | H - 125/40°C | Standby - 150/40°C | Standby - 163/27°C",
    "| Series Star (V) | 380 | 400 | 416 | 380 | 400 | 416 | 380 | 400 | 416 | 380 | 400 | 416",
    "| kVA | 75.0 | 75.0 | 75.0 | 85.0 | 85.0 | 85.0 | 89.4 | 89.4 | 89.4 | 92.0 | 92.0 | 92.0",
    "| Efficiency (%) | 91.0 | 91.2 | 91.3 | 90.6 | 90.9 | 91.0 | 90.4 | 90.7 | 90.9 | 90.3 | 90.7 | 90.8"].join("\n");
  const r14 = stamfordRatings(w14);
  assert.deepEqual(r14.filter((x) => x.volt === 400).map((x) => [x.hz, x.duty, x.rise, x.kVA, x.eff]), [[60, "Cont.", "105/40°C", 75, 91.2], [60, "Cont.", "125/40°C", 85, 90.9], [60, "Standby", "150/40°C", 89.4, 90.7], [60, "Standby", "163/27°C", 92, 90.7]]);
  // A row whose cells the PDF dropped (8 figures for 16 columns): that row is not used.
  const lost = STAMFORD.replace(/\| 60 \| Series Star[\s\S]*DIMENSIONS/, "| 60 | Series Star (V) | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480 | 416 | 440 | 460 | 480\n| kVA | 12.0 | 13.3 | 13.3 | 14.1 | 13.5 | 14.8 | 14.8 | 15.0\nDIMENSIONS");
  assert.equal(stamfordRatings(lost).filter((x) => x.hz === 60).length, 0);
});

const LS = ["Ratings 50 Hz - 1500 R.P.M. - 6 & 12-wire", "| kVA / kW - P.F. = | 0.8", "| Duty/T°C | Continuous/ 40°C | Continuous/ 40°C | Stand-by/ 40°C | Stand-by/ 27°C",
  "| Class/T°K | H:125K | F:105K | H:150K | H:163K", "| Phase | 3ph. | 1ph. | 3ph. | 1ph. | 3ph. | 1ph. | 3ph. | 1ph.",
  "| Y | 380V | 400V 415V 440V* | 380V 400V 415V 440V* | 380V 400V 415V 440V* | 380V | 400V 415V 440V*",
  "| TAL-A44-J | kVA | 143 | 150 | 143 | 73 | 129 | 135 | 129 | 66 | 150 | 158 | 150 | 77 | 157 | 165 | 157 | 80",
  "| kW | 114.4 | 120.0 | 114.4 | 58.4 | 103.2108.0 103.2 | 52.8 | 120.0126.4 120.0 | 61.6 | 125.6 | 132.0 | 125.6 | 64.0",
  "| TAL-A44-L | kVA | 180 | 180 | 180 | 171 | 90 | 164 164 | 164 | 156 | 82 | 191 191 | 191 | 181 | 95 | 200 | 200 | 200 | 188 | 99"].join("\n");

test("Leroy-Somer: kVA by duty / class / phase / voltage; a starred voltage only when the row has its column", () => {
  const r = lsRatings(LS), j = r.filter((x) => x.model === "TAL-A44-J");
  assert.equal(j.length, 16);
  assert.deepEqual(j.filter((x) => x.phase === 3 && x.volt === 400).map((x) => [x.duty, x.rise, x.kVA]),
    [["Cont.", "H:125K Continuous/ 40°C", 150], ["Cont.", "F:105K Continuous/ 40°C", 135], ["Standby", "H:150K Stand-by/ 40°C", 158], ["Standby", "H:163K Stand-by/ 27°C", 165]]);
  assert.ok(j.every((x) => x.kW === null)); // the kW row has figures run together: not used
  const l = r.filter((x) => x.model === "TAL-A44-L");
  assert.equal(l.length, 20); assert.equal(l.find((x) => x.volt === 440 && x.rise.startsWith("H:125K")).kVA, 171);
});

const CUMMINS = ["Specification Sheet", "", "QSL9-G5", "", "\f1500 rpm (50 Hz Ratings)", "", "Gross engine output                   Net engine output                       Typical generator set output", "",
  "Standby Prime     Base                Standby Prime     Base   Standby (ESP)       Prime (PRP)              Base (COP)", "",
  "     kWm/BHP                              kWm/BHP              kWe       kVA      kWe                 kVA  kWe               kVA", "",
  "310/415 268/359 228/305               296/397 257/345 217/291  276       345       240                300   202              253"].join("\n");

test("Cummins sheet: gross and net kWm by rating at the sheet's speed (a page break before the heading)", () => {
  const r = cumminsRatings(CUMMINS);
  assert.deepEqual(r.map((x) => [x.model, x.hz, x.rpm, x.rating, x.gross, x.net]), [["QSL9-G5", 50, 1500, "standby", 310, 296], ["QSL9-G5", 50, 1500, "prime", 268, 257], ["QSL9-G5", 50, 1500, "base", 228, 217]]);
});

test("altColumns: the row's frequency, the rating's duty, the HSMT's voltage; nothing without a frequency", () => {
  const r = stamfordRatings(STAMFORD);
  const p = altColumns(r, { hz: 50, rating: "prime", reqs: [{ code: "voltage", requirement: "400/230 V" }] });
  assert.deepEqual([p.eff.min, p.eff.max, p.kVA.min, p.kVA.max], [90.3, 91.1, 84, 100]);
  assert.match(p.label, /Cont\. 105\/40°C \/ 125\/40°C, 50 Hz, 400 V/);
  assert.equal(altColumns(r, { hz: 50, rating: "standby" }).kVA.max, 110);
  assert.equal(altColumns(r, { hz: null }), null);
  // Labeled efficiency replaces the range of every figure in the power balance.
  const row = { line: "| x |", freq: 50, specs: [{ key: "engPower", label: "Engine Prime Power / Speed (KW/RPM)", value: "100/1500" }], power: { prime: { kVA: 112.5, kW: 90 } } };
  const c = comboChecks({ alternator: { model: "UCI274C" }, checks: [] }, { combo: {}, row, altRatings: r, reqs: [{ code: "voltage", requirement: "400/230 V" }] });
  assert.equal(c.combo.power.status, "ok"); assert.match(c.combo.power.text, /90,3–91,1% \(datasheet UCI274C: Cont\./);
  // kVA below the set's prime kVA: a question with the columns named, never a warning.
  assert.match(c.comboAsk.find((q) => q.item === "Công suất định mức đầu phát").ask, /Cont\. 105\/40°C \/ 125\/40°C, 50 Hz, 400 V: lớn nhất 100 kVA/);
  assert.equal(c.warnings, undefined);
});

test("sourceRatings: only the saved sources a supplier lists; the maker's engine output as a rated fact", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rt-"));
  fs.mkdirSync(path.join(dir, "st")); fs.writeFileSync(path.join(dir, "st", "1002.md"), STAMFORD); fs.writeFileSync(path.join(dir, "st", "1003.md"), STAMFORD.replace(/UCI274C/g, "UCI274X"));
  fs.mkdirSync(path.join(dir, "cu")); fs.writeFileSync(path.join(dir, "cu", "2001.md"), CUMMINS + "\n©2021 Cummins Inc.");
  const RT = sourceRatings([{ id: "st", role: "alternator_maker", names: { en: "STAMFORD" }, sources: [{ n: 1002, url: "u" }] }, { id: "cu", role: "genset_oem", names: { en: "Cummins Inc." }, sources: [{ n: 2001 }] }], dir);
  assert.ok(RT.alt.get("UCI274C")?.length); assert.equal(RT.alt.get("UCI274X"), undefined); // 1003 is not in its record
  const e = RT.eng.get("QSL9G5");
  assert.deepEqual(e.map((f) => [f.key, f.kW, f.rpm, f.maker]), [["engStandby", 296, 1500, true], ["engPrime", 257, 1500, true]]);
  fs.rmSync(dir, { recursive: true, force: true });
});

// PR 6 (2026-11-11): the Stamford Industrial Ratings Book, S-range sheets, Cummins sheets saved with pdftotext -table.
const BOOK = ["              4 POLE Three Phase", "", "Star          400V       50Hz/1500rpm", "                         0.8 Power Factor", "Parallel Star 200V", "",
  "                                                    TEMPERATURE RISE", "", "      Winding", "",
  "    311/312/12           Standby           Standby                Continuous             Continuous      Continuous", "",
  "                           163/27                     150/40      125/40 (H)             105/40 (F)      80/40 (B)", "",
  "       Model          kVA          kW    kVA                  kW  kVA      kW            kVA     kW      kVA     kW", "",
  "HCI544D              590.0       472.0   575.0        460.0       550.0    440.0         495.0   396.0   429.0   343.2", "",
  "S4L1D-D         1    340.0       272.0   330.0        264.0       310.0    248.0         285.0   228.0   245.0   196.0", "",
  "HCI544X              590.0       472.0   575.0", "", "1. Available with single bearing only"].join("\n");

test("Ratings Book: three-phase tables by star voltage and frequency; a footnote after the model; short rows left out", () => {
  const r = stamfordBookRatings(BOOK), at = (m, rise) => r.find((x) => x.model === m && x.rise === rise);
  assert.deepEqual((({ hz, volt, duty, kVA, kW }) => ({ hz, volt, duty, kVA, kW }))(at("HCI544D", "125/40°C")), { hz: 50, volt: 400, duty: "Cont.", kVA: 550, kW: 440 });
  assert.equal(at("HCI544D", "163/27°C").duty, "Standby");
  assert.equal(at("S4L1D-D", "105/40°C").kVA, 285);
  assert.equal(r.filter((x) => x.model === "HCI544X").length, 0);
  assert.equal(stamfordBookRatings(BOOK.replace("Three Phase", "Single Phase")).length, 0);
  // Class B 80/40 is read but not used for a prime set (altColumns keeps F and H).
  assert.deepEqual(altColumns(r.filter((x) => x.model === "HCI544D"), { hz: 50, rating: "prime" }).kVA, { min: 495, max: 550 });
});

test("S-range sheet: 'RATINGS AT 0.8 POWER FACTOR', standby columns first, model from the 'Wdg.311' line; HCI title with a space", () => {
  const S = ["| Page | 8 | S4L1D-D41_A056E878 Rev.D_24.08.2020", "S4L1D-D41 Wdg.311", "RATINGS AT 0.8 POWER FACTOR",
    "| Class - Temp Rise | Standby - | 163/27°C", "| Standby | - | 150/40°C", "| Cont. H | - | 125/40°C", "| Cont. F - | 105/40°C",
    "| 50 | Series Star (V) | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440 | 380 | 400 | 415 | 440",
    "| kVA | 330 | 340 | 340 | 320 | 320 | 330 | 330 | 310 | 300 | 310 | 310 | 290 | 280 | 285 | 285 | 270",
    "| Efficiency (%) | 92.1 | 92.3 | 92.6 | 93.2 | 92.3 92.5 | 92.7 | 93.3 | 92.7 | 92.9 | 93.1 | 93.6 | 93.1 | 93.3 | 93.4 | 93.8"].join("\n");
  const r = stamfordRatings(S), at = (rise) => r.find((x) => x.volt === 400 && x.rise === rise);
  assert.equal(r[0].model, "S4L1D-D41");
  assert.deepEqual([at("163/27°C").duty, at("163/27°C").kVA, at("125/40°C").duty, at("125/40°C").kVA, at("125/40°C").eff], ["Standby", 340, "Cont.", 310, 92.9]);
  assert.equal(stamfordRatings(STAMFORD.replace("UCI274C - Winding 311", "HCI 534D/544D - Winding 311"))[0].model, "HCI534D/544D");
});

test("Cummins sheet saved with pdftotext -table: any spacing in the headings", () => {
  const r = cumminsRatings(CUMMINS.replace("Net engine output", "Net  engine output").replace("Gross engine output", "Gross engine  output"));
  assert.deepEqual(r.filter((x) => x.rating === "prime").map((x) => [x.gross, x.net]), [[268, 257]]);
});

test("ratings of a catalog model written with its make before the code (PR 7)", () => {
  const m = new Map([["S4L1DC41", [{ model: "S4L1D-C41" }]], ["S4L1DG4", [{ model: "S4L1D-G4" }]]]);
  assert.equal(ratingsFor(m, "Stamford S4L1D-C41").length, 1);
  assert.equal(ratingsFor(m, "S4L1D-C41").length, 1);
  // Same code only: no near name (S4L1D-G41 is not S4L1D-G4), no make alone.
  assert.equal(ratingsFor(m, "Stamford S4L1D-G41").length, 0);
  assert.equal(ratingsFor(m, "Stamford").length, 0);
  assert.equal(ratingsFor(m, "").length, 0);
});

test("S4L1D C / D / E / F: tờ hãng gọi hai tên (…-D4-D-W311.pdf ↔ tiêu đề D41), đúng bốn cặp, hai chiều", () => {
  for (const L of ["C", "D", "E", "F"]) {
    const a = new Map([[`S4L1D${L}41`, [{ model: `S4L1D-${L}41` }]]]), b = new Map([[`S4L1D${L}4`, [{ model: `S4L1D-${L}4` }]]]);
    assert.equal(ratingsFor(a, `S4L1D-${L}4`).length, 1);
    assert.equal(ratingsFor(a, `Stamford S4L1D-${L}4`).length, 1);
    assert.equal(ratingsFor(b, `S4L1D-${L}41`).length, 1);
  }
  // Không gộp: không có bằng chứng hãng.
  const all = new Map(["S4L1DG4", "S4L1DG41", "S7L1DF4", "S7L1DF41", "S1L2Y", "HCI544F", "UCI224D", "S4L1DC41", "S4L1DD41"].map((k) => [k, [{ model: k }]]));
  const only = (k) => new Map([[k, [{ model: k }]]]);
  assert.equal(ratingsFor(only("S4L1DG4"), "S4L1D-G41").length, 0);
  assert.equal(ratingsFor(only("S4L1DG41"), "S4L1D-G4").length, 0);
  assert.equal(ratingsFor(only("S7L1DF4"), "S7L1D-F41").length, 0);
  assert.equal(ratingsFor(only("S1L2Y"), "S1L2-Y1").length, 0);
  assert.equal(ratingsFor(only("HCI544F"), "HCI544FS").length, 0);
  assert.equal(ratingsFor(only("UCI224D"), "224D").length, 0);
  assert.equal(ratingsFor(all, "S4L1D-E4").length, 0); // E41 vắng trong bản đồ: không lan sang họ khác
});

test("Mecc Alte ECO38: đúng 5 cặp tên danh mục → dòng tờ hãng có số cực, một chiều; ECP / ECO46 / ECO40 không gộp", () => {
  const sheet = (m) => new Map([[m.toUpperCase().replace(/[\s\-_.]/g, ""), [{ model: m }]]]);
  const PAIRS = [["ECO38-1LC", "ECO38 1L4 C"], ["ECO38-1SC", "ECO38 1S4 C"], ["ECO38-2LC", "ECO38 2L4 C"], ["ECO38-2MC", "ECO38 2M4 C"], ["ECO38-2SC", "ECO38 2S4 C"]];
  for (const [cat, row] of PAIRS) assert.equal(ratingsFor(sheet(row), cat).length, 1, cat);
  // Một chiều: tên trên tờ không tự nhận tờ của tên danh mục.
  assert.equal(ratingsFor(sheet("ECO38-1LC"), "ECO38 1L4 C").length, 0);
  // Không gộp (không có bằng chứng): ECP (cả 2 và 4 cực), ECO46 không ghi cực (có bản 6 cực), ECO40 không chữ loại (có B và C), ECO43 (NCC không ghi loại "A": không có câu hãng nói chỉ có loại A), Stamford.
  const all = new Map(["ECP28M4C", "ECP28MC4C", "ECO462L4A", "ECO401S4C", "ECO402L4C", "ECO402L4A", "ECO432L4A", "ECO431M4A", "ECO431S4A", "ECO43VL4A", "ECO46 1S4 A", "ECO40VL4C", "S7L1DF4"].map((k) => [k, [{ model: k }]]));
  for (const m of ["ECP28-MC", "ECP28-VLC", "ECP32-1LC", "ECO46-2L", "ECO46-1S", "ECO40-1S", "ECO40-2L", "ECO40-VL", "ECO43-2LN", "ECO43-1M", "ECO43-1S", "ECO43-2M", "ECO43-2S", "ECO43-VL", "ECO43-1SN/4", "ECO46-1S/4", "S7L1D-F41"]) assert.equal(ratingsFor(all, m).length, 0, m);
  assert.equal(ratingsFor(sheet("ECO38 1L4 C"), "ECO38-1L").length, 0); // không bỏ chữ cuộn
});

test("Ratings Book: frequency line written '50hz/1500rpm' (lowercase) reads like '50Hz/1500rpm' (R122)", () => {
  assert.ok(stamfordBookRatings(BOOK).length > 0);
  const bare = (rs) => rs.map(({ lines, raw, ...x }) => x);
  assert.deepEqual(bare(stamfordBookRatings(BOOK.replace("50Hz/1500rpm", "50hz/1500rpm"))), bare(stamfordBookRatings(BOOK)));
});

test("Tên NCC có mã hãng: chú thích công suất và DPC hai phần nối theo mã hãng, ba phần thì không (Khoa 08/12)", () => {
  const map = new Map(["LSA472M7", "S4L1SF4", "UCI274C", "PI044F", "TALA49E", "S4L1SE4", "UCI224G", "TALA44C", "S4L1DD41"].map((k) => [k, [{ model: k, url: "https://www.stamford-avk.com/x.pdf" }]]));
  for (const [name, key] of [["LSA47.2M7/400KW", "LSA472M7"], ["S4L1S-F4(320KW)", "S4L1SF4"], ["UCI274C-80KW", "UCI274C"], ["PI044F/12.5KVA", "PI044F"],
    ["DPC404F/TAL-A49-E", "TALA49E"], ["DPC314EL/ S4L1S-E4", "S4L1SE4"], ["S4L1D-D4(248KW)", "S4L1DD41"]]) assert.deepEqual(ratingsFor(map, name).map((x) => x.model), [key], name);
  // Ba phần nêu hai hãng, mã còn lại không có trong bản đồ, hai phần mà phần đầu không phải DPC: không nối.
  for (const name of ["DPC224G/UCI224G/ TAL-A44-C", "JET184H/30KW", "PI734E1 OR S7L1D-J4", "TAL-A49-E/UCI274C", "400KW"]) assert.equal(ratingsFor(map, name).length, 0, name);
});

test("Tên nối theo mã hãng: không lấy định mức 1 pha, chỉ tờ lưu từ trang hãng (soát #1723, C1 tạm theo đề xuất)", () => {
  const ST = "https://www.stamford-avk.com/s.pdf", LS = "https://www.leroy-somer.com/l.pdf";
  const map = new Map([
    ["S1L2K1", [{ model: "S1L2-K1", phase: 1, url: ST }]], // n1076 "(Single Phase)" only
    ["TALA46G", [{ model: "TAL-A46-G", phase: 3, url: LS }, { model: "TAL-A46-G", phase: 1, url: LS }, { model: "TAL-A46-G", url: LS }]],
    ["LSA472M7", [{ model: "LSA 47.2 M7", phase: 3, url: "https://www.depco.com/u.pdf" }]], // leroy-somer-fuzhou n1021
    ["S4L1DD41", [{ model: "S4L1D-D41", phase: 3, url: "https://cdn.shopify.com/s.pdf" }]], // gfe-power n1030
  ]);
  assert.equal(ratingsFor(map, "S1L2-K1(32KW)").length, 0);
  assert.deepEqual(ratingsFor(map, "DPC314E/TAL-A46-G").map((x) => x.phase), [3, undefined]);
  assert.equal(ratingsFor(map, "LSA47.2M7/400KW").length, 0);
  assert.equal(ratingsFor(map, "S4L1D-D4(248KW)").length, 0);
  // Tên đúng khoá của tờ: như cũ, không lọc.
  assert.equal(ratingsFor(map, "S1L2-K1").length, 1);
  assert.equal(ratingsFor(map, "TAL-A46-G").length, 3);
});

test("S0L1-L1 (stamford-avk-china n1090): ô tần số bị cắt \"5\" / \"6\" đọc 50 / 60 Hz khi đúng bộ điện áp của tờ", () => {
  const text = fs.readFileSync(new URL("./sources/stamford-avk-china/1090.md", import.meta.url), "utf8"), r = stamfordRatings(text);
  const at = (hz, volt, rise) => { const x = r.find((y) => y.hz === hz && y.volt === volt && y.rise.startsWith(rise)); return x && [x.kVA, x.kW, x.eff]; };
  assert.equal(r.length, 24);
  assert.deepEqual(at(50, 400, "125/40"), [12.5, 10, 82.1]);
  assert.deepEqual(at(60, 480, "125/40"), [15, 12, 83.8]);
  assert.equal(at(50, 440, "125/40"), undefined); // N/A
  assert.equal(stamfordRatings(text.replace("| 5 | Series Star (V) | 380", "| 5 | Series Star (V) | 390")).filter((x) => x.hz === 50).length, 0);
});

test("Ratings Book: dòng \"P80 LVSI804R\" là model LVSI804R (stamford-avk-china n2001)", () => {
  const r = stamfordBookRatings(fs.readFileSync(new URL("./sources/stamford-avk-china/2001.md", import.meta.url), "utf8")).filter((x) => /804/.test(x.model));
  assert.deepEqual([...new Set(r.map((x) => x.model))].sort(), ["LVSI804R", "LVSI804S", "LVSI804T", "LVSI804W", "LVSI804X", "LVSI804Y"]);
  for (const x of r) assert.ok(x.lines.at(-1).startsWith("P80 " + x.model) && x.lines.at(-1).includes(String(x.kVA)), x.lines.at(-1));
});

test("Mecc Alte tờ cũ 4 cực (mecc-alte n1019–1021): kVA cấp H / F theo điện áp, không đọc cột IP45; tên thiếu \"/4\" và hai tên đại lý nối một chiều (Khoa 14/12)", () => {
  const read = (n) => meccOldRatings(fs.readFileSync(new URL(`./sources/mecc-alte/${n}.md`, import.meta.url), "utf8"));
  assert.deepEqual([1019, 1020, 1021].map((n) => read(n).length), [84, 60, 72]);
  const at = (l, model, hz, volt) => l.filter((x) => x.model === model && x.hz === hz && x.volt === volt).map((x) => [x.cls, x.kVA]);
  assert.deepEqual(at(read(1020), "ECO43-VL/4", 50, 415), [["H", 1330], ["F", 1210]]);
  assert.deepEqual(at(read(1021), "ECO46-2L/4", 60, 440), [["H", 2840], ["F", 2550]]);
  assert.equal(meccOldRatings(fs.readFileSync(new URL("./sources/mecc-alte/1021.md", import.meta.url), "utf8").replace("| 4 POLE", "| 6 POLE")).length, 0);
  const only = (k) => new Map([[k, [{ model: k, url: "https://www.stamford-avk.com/x.pdf" }]]]);
  for (const [a, b] of [["ECO40-1S", "ECO401S/4"], ["ECO 40-1.5L", "ECO4015L/4"], ["ECO46-2L", "ECO462L/4"], ["S5L1D-G41", "S5L1DG4"], ["S5L1D-G41(560KW)", "S5L1DG4"], ["UCI 224C1", "UCI224C"]]) assert.equal(ratingsFor(only(b), a).length, 1, a);
  for (const [a, b] of [["ECO43-1S", "ECO431SN/4"], ["ECO46-VL", "ECO462L/4"], ["ECO40-1S/4", "ECO401S"], ["S5L1D-G4", "S5L1DG41"], ["UCI224E1", "UCI224E"], ["S5L1D-H41", "S5L1DH4"]]) assert.equal(ratingsFor(only(b), a).length, 0, a);
});
