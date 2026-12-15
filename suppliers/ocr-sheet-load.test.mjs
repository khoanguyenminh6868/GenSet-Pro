// keypower OCR sheets → cn/ (keypower-pr-du-lieu, điều phối 13/12/2026): the reader's frame is the OCR frame, the loader takes
// only sheets the gate kept whose model + engine + Hz are the page's, and every stored line is a line of the sheet's source file.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sheetLines, decide, webRow, pageRow, applyEye, eyeCells } from "./ocr-sheet-load.mjs";
const here = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;

test("KP_OCR_ROWS là bản sao các hàng của khung tờ keypower (khoá, nhãn, đơn vị, số cột, thứ tự)", () => {
  const tpl = JSON.parse(fs.readFileSync(path.join(here, "sheet-templates", "keypower.json"), "utf8"));
  const rows = tpl.blocks.flatMap((b) => b.rows.map((r) => [r.key, r.label, r.unit ?? null, r.cols?.length ?? b.cols.length])).filter((r) => r[0] !== "model");
  assert.deepEqual(C.KP_OCR_ROWS.map((r) => [r[0], r[1], r[2], r[4]]), rows);
});

const LINES = ["| GENERATOR MODEL | KP-C25P", "| Power | kW/kVA | 20/25 | 22/27.5", "| Rated speed | r.p.m. | 1500", "| Frequency | Hz | 50",
  "| Power factor | Cosφ | 0.8", "| DIMENSION | OPEN TYPE | SILENT TYPE", "| Dry weight | kg | 950 | -", "| Fuel tank | L | 100 | 100",
  "| ENGINE | Cummins®", "| Engine model | 4B3.9-G1", "| Compression ratio | 17.3:1", "| Prime power/Speed | 24/1500 (kW/rpm)",
  "| Standby power/Speed | 27/1500 (kW /rpm)", "| Speed stability (%) | ≤5%", "| Power factor | 0.8"];

test("bộ đọc keypowerOCR: model, công suất hai mức, Hz, động cơ, hãng, bản trần / vỏ, đơn vị công suất động cơ ở unitCell", () => {
  const o = C.sheetPick("keypower", LINES);
  assert.equal(o.genset, "KP-C25P");
  assert.deepEqual(o.power, { prime: { kW: 20, kVA: 25 }, standby: { kW: 22, kVA: 27.5 } });
  assert.equal(o.freq, 50); assert.equal(o.engine, "4B3.9-G1"); assert.equal(o.brand, "Cummins®");
  const sp = (k) => o.specs.filter((x) => x.key === k);
  assert.deepEqual(sp("engPower").map((x) => [x.label, x.value, x.unitCell]), [["Prime power/Speed", "24/1500", "(kW/rpm)"], ["Standby power/Speed", "27/1500", "(kW /rpm)"]]);
  assert.deepEqual(sp("weight").map((x) => [x.value, x.build]), [["950", "open"]]);
  assert.deepEqual(o.encSpecs.map((x) => [x.key, x.value, x.build]), [["tank", "100", "enclosed"]]);
  assert.deepEqual(sp("pf").map((x) => x.value), ["0.8"]); // "Power factor | Cosφ" của tổ máy, không phải hàng đầu phát
  assert.equal(sp("speed")[0].unitCell, "r.p.m.");
  assert.ok(!o.rows.includes("| Speed stability (%) | ≤5%")); // không đọc: không là ổn định tần số
  for (const l of o.rows) assert.ok(LINES.includes(l));
});

test("bộ đọc: hàng hai cột khi DIMENSION không ghi OPEN TYPE | SILENT TYPE thì không đọc", () => {
  const o = C.sheetPick("keypower", LINES.map((l) => (l.startsWith("| DIMENSION") ? "| DIMENSION | SILENT TYPE | OPEN TYPE" : l)));
  assert.ok(!o.specs.some((x) => x.key === "weight" || x.key === "tank"));
});

const sheet = (keep, extra = {}) => ({ judge: { keep, drop: {}, eye: [], ...extra }, sheet: { fields: { engine: keep.engine ?? ["X"], engineMake: ["Cummins®"] } } });
const web = webRow(["Frequency: 50Hz", "Model: KP-C25P", "Prime Power (kW/kVA): 20/25", "Engine Model: 4B3.9-G1"]);

test("bộ nạp: chỉ tờ cùng model + động cơ + Hz với trang máy, tờ in mã", () => {
  const k = { model: ["KP-C25P"], engine: ["4B3.9-G1"], hz: ["50"] };
  assert.equal(decide(sheet(k), web).ok, true);
  assert.match(decide(sheet({ ...k, engine: undefined }), web).why, /mã động cơ/);
  assert.match(decide(sheet({ ...k, model: [null] }), web).why, /model/);
  assert.match(decide(sheet({ ...k, hz: ["60"] }), web).why, /tần số/);
  assert.match(decide(sheet({ ...k, engine: ["4B3.9-G2"] }), web).why, /động cơ tờ/);
  assert.match(decide(sheet(k, { reject: "tờ ghi model khác" }), web).why, /cổng kiểm loại/);
});

test("bộ nạp: dòng theo khung, cột không nhận ghi '-', hãng như tờ in", () => {
  const s = sheet({ model: ["KP-C25P"], engine: ["4B3.9-G1"], engineMake: ["CUMMINS"], weight: ["950", null] });
  assert.deepEqual(sheetLines(s), ["| GENERATOR MODEL | KP-C25P", "| Dry weight | kg | 950 | -", "| ENGINE | Cummins®", "| Engine model | 4B3.9-G1"]);
});

test("dữ liệu: mỗi tờ OCR một bảng, mọi dòng bảng có trong tệp nguồn, đọc ra đúng một bản ghi động cơ của tờ", () => {
  const s = JSON.parse(fs.readFileSync(path.join(here, "cn", "keypower.json"), "utf8"));
  const sheets = s.specTables.filter((t) => C.isSheetNo(t.n));
  assert.ok(sheets.length > 0);
  const froms = new Set();
  for (const t of sheets) {
    const src = s.sources.find((x) => x.n === t.n), md = fs.readFileSync(path.join(here, src.file), "utf8").split("\n");
    const from = md.find((l) => l.startsWith("From: "));
    assert.ok(from && !froms.has(from), `${t.n}: trang máy ghi hai tờ`); froms.add(from);
    for (const l of t.rows) assert.ok(md.includes(l), `${t.n}: ${l}`);
    assert.equal(t.title, `Datasheet: ${C.cellsOf(t.rows[0]).pop()}`);
  }
  const recs = C.fromSupplier(s).filter((r) => C.isSheetNo(r.n));
  assert.equal(recs.length, sheets.length);
  assert.ok(recs.every((r) => r.kind === "engine" && r.sheetParts && r.freq));
});

test("soát mắt (ocr-eye-keypower.json): chỉ điền ô cổng để trống, chỉ model / engine; ô đã nhận không đổi", () => {
  const s = sheet({ model: ["KP-C25P"], hz: ["50"] }, { drop: { engine: "không đủ phiếu" } });
  assert.deepEqual(applyEye(s, [{ id: "p1", field: "engine", value: "4B3.9-G1" }, { id: "p1", field: "model", value: "KP-C99P" }]), ["engine"]);
  assert.equal(s.judge.keep.model[0], "KP-C25P");
  assert.equal(decide(s, web).ok, true);
  assert.deepEqual(applyEye(s, undefined), []);
});

test("ngoại lệ tường minh một tờ (keypower-207 việc 2, Khoa 14/12/2026): mã tờ coi là mã trang chỉ khi cả hai đúng từng ký tự", () => {
  const w = { ...web, engine: "6KTAA25-G32.1" }, k = { model: ["KP-C25P"], engine: ["6KTAA25-G321"], hz: ["50"] };
  assert.match(decide(sheet(k), w).why, /động cơ tờ/); // luật chung: dấu chấm vẫn là khác
  assert.equal(decide(sheet(k), w, { engine: { sheet: "6KTAA25-G321", page: "6KTAA25-G32.1" } }).ok, true);
  assert.match(decide(sheet({ ...k, engine: ["6KTAA25-G322"] }), w, { engine: { sheet: "6KTAA25-G321", page: "6KTAA25-G32.1" } }).why, /động cơ tờ/);
  assert.match(decide(sheet(k), { ...w, engine: "6KTAA25-G32" }, { engine: { sheet: "6KTAA25-G321", page: "6KTAA25-G32.1" } }).why, /động cơ tờ/);
});

test("luật 0/O phải đứng đầu `rule` (soát #1706): chuỗi luật I/l nhắc \"0/O\" không mở cổng 0/O; `newModel` cần công suất hai người trùng + ngày Khoa", () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "eye-")), "e.json");
  const run = (cells) => { fs.writeFileSync(tmp, JSON.stringify({ cells })); return eyeCells(tmp); };
  const c = { id: "p1", field: "engine", value: "BF4M2012C G1", reader1: "BF4M2012C G1", reader2: "BF4M2012C G1" };
  assert.throws(() => run([{ ...c, rule: "I/l cùng điều kiện như 0/O, Khoa 14/12/2026" }]), /0 \/ O/);
  assert.throws(() => run([{ ...c, rule: "xem luật 0/O, Khoa 13/12/2026" }]), /0 \/ O/);
  assert.equal(run([{ ...c, rule: "0/O cùng nét, Khoa 13/12/2026" }]).get("p1").length, 1);
  const m = { id: "p2", field: "model", value: "KP-D7P", reader1: "KP-D7P", reader2: "KP-D7P" };
  const nm = { prime: "48/60", standby: "52/65", reader1: ["48/60", "52/65"], reader2: ["48/60", "52/65"], approved: "Khoa 15/12/2026" };
  assert.equal(run([{ ...m, newModel: nm }]).get("p2").length, 1);
  assert.throws(() => run([{ ...m, newModel: { ...nm, reader2: ["48/60", "52/66"] } }]), /tổ máy mới/);
  assert.throws(() => run([{ ...m, newModel: { ...nm, approved: "" } }]), /tổ máy mới/);
  assert.throws(() => run([{ ...c, newModel: nm, rule: "0/O" }]), /tổ máy mới/);
});

test("luật I/l (Khoa 14/12/2026, như 0/O): ô có I / l phải mang rule I/l; ngoại lệ phải có mã trang + ngày Khoa duyệt", () => {
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "eye-")), "e.json");
  const run = (cells) => { fs.writeFileSync(tmp, JSON.stringify({ cells })); return eyeCells(tmp); };
  const c = { id: "p1", field: "model", value: "KP-I25P", reader1: "KP-I25P", reader2: "KP-I25P" };
  assert.throws(() => run([c]), /I \/ l/);
  assert.equal(run([{ ...c, rule: "I/l cùng điều kiện 0/O, Khoa 14/12/2026" }]).get("p1").length, 1);
  const e = { id: "p2", field: "engine", value: "6KTAA25-G321", reader1: "6KTAA25-G321", reader2: "6KTAA25-G321" };
  assert.throws(() => run([{ ...e, exception: { page: "6KTAA25-G32.1" } }]), /ngoại lệ/);
  assert.equal(run([{ ...e, exception: { page: "6KTAA25-G32.1", approved: "Khoa 14/12/2026" } }]).get("p2").length, 1);
});

test("dữ liệu soát mắt: mỗi ô có hai người đọc trùng từng ký tự; ô 0 / O chỉ theo luật 0/O (Khoa 13/12/2026), ô I / l theo luật I/l (Khoa 14/12/2026), cả hai khớp trang từng ký tự; ngoại lệ p799; tờ nạp nhờ ô soát mắt ghi rõ trong tệp nguồn, số n sau 1389", () => {
  const eye = JSON.parse(fs.readFileSync(path.join(here, "ocr-eye-keypower.json"), "utf8"));
  const s = JSON.parse(fs.readFileSync(path.join(here, "cn", "keypower.json"), "utf8"));
  assert.equal(eye.cells.length, 505); // + 4 (keypower-22 việc B / D: p178 model + động cơ, p840 / p841 động cơ) // + 44 (keypower-22: 22 tờ × tên in trên tờ / động cơ) // 196 + 204 (keypower-207: 203 tờ + p799) + 57 (việc 4: 27 tờ cứu × model / động cơ + 3 cấu hình riêng)
  for (const e of eye.cells) {
    assert.equal(e.reader1, e.value); assert.equal(e.reader2, e.value);
    if (/[0O]/.test(e.value)) assert.match(e.rule || "", /0\/O/, `${e.id}: ${e.value}`);
    if (/[Il]/.test(e.value)) assert.match(e.rule || "", /I\/l/, `${e.id}: ${e.value}`);
    assert.match(e.crop, new RegExp(`^${e.field}-c1-p\\d+-x\\d+-y\\d+\\.png$`));
  }
  assert.equal(eye.cells.filter((e) => e.rule).length, 296);
  assert.equal(eye.cells.filter((e) => /I\/l/.test(e.rule || "")).length, 5);
  assert.deepEqual(eye.cells.filter((e) => e.exception).map((e) => [e.id, e.value, e.exception.page]), [["p799", "6KTAA25-G321", "6KTAA25-G32.1"]]);
  const eyed = s.sources.filter((x) => C.isSheetNo(x.n) && /SOÁT MẮT/.test(fs.readFileSync(path.join(here, x.file), "utf8")));
  assert.equal(eyed.length, 435); // + 3 tờ keypower-22 việc B / D (p178, p840, p841) // + 12 tờ keypower-22 có ô động cơ soát mắt // + 30 tờ việc 4 (27 tờ cứu, 3 cấu hình riêng)
  assert.ok(eyed.every((x) => x.n >= 1390 && x.n <= 1834));
  // Ô 0/O của tờ đã nạp = mã trang máy từng ký tự (dòng "Model:" / "Engine Model:" của bảng trang).
  const page = new Map(s.sources.filter((x) => !C.isSheetNo(x.n)).map((x) => [String(x.url).match(/_(p\d+)\.html$/)?.[1], s.specTables.find((t) => t.n === x.n)]));
  const loaded = new Set(eyed.map((x) => String(fs.readFileSync(path.join(here, x.file), "utf8").match(/^From: .*_(p\d+)\.html$/m)?.[1])));
  // Ô `alias` (tên in trên tờ, keypower-22) không so trang: tờ nạp vào model trang `alias.page`.
  for (const e of eye.cells.filter((e) => e.alias)) assert.equal(webRow(page.get(e.id).rows).model, e.alias.page, `${e.id} alias`);
  // Model trang đã sửa theo tiêu đề (KP_TEN_TRANG_SAI, pageRow); ô model tổ máy mới (`newModel`, p178) không so trang; dấu cách
  // không tính (Khoa 15/12/2026, p840 / p841 "BF6M1013FC G2" = trang "BF6M1013FCG2").
  const ns = (x) => String(x).replace(/\s+/g, "");
  for (const e of eye.cells.filter((e) => e.rule && !e.alias && !e.newModel && loaded.has(e.id))) assert.equal(ns(pageRow(page.get(e.id))[e.field]), ns(e.value), `${e.id} ${e.field}`);
});
