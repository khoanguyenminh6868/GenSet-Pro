// node --test suppliers/pdf-edge-fg-wilson.test.mjs — tờ PDF thông số của fg-wilson (Khoa duyệt tải 13/12/2026, nhánh pdf-edge;
// SHEET_FORMATS "fgWilson"): một tổ máy, cột 50 Hz | 60 Hz cạnh nhau, số hệ mét kèm số Mỹ trong ngoặc. Dòng lấy từ bảng tờ đã lưu
// trong cn/fg-wilson.json (chữ xpdf -table + pdfText, nguyên văn); số mong đợi đọc bằng mắt trên ảnh tờ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "fg-wilson.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set, freq = 50, kind = "engine") => recs.find((o) => o.genset === set && o.freq === freq && o.kind === kind);
const val = (o, key, label = /./) => (o.specs.find((x) => x.key === key && label.test(x.label)) || {}).value;

test("82 tờ (78 của #1604 + 4 tờ sua-ncc-1512); mỗi tờ đọc lại từ dòng đã giữ ra đúng tên của tiêu đề và có bản ghi động cơ + đầu phát", () => {
  assert.equal(sheets.length, 82);
  for (const t of sheets) {
    assert.equal(`Datasheet: ${C.sheetPick("fg-wilson", t.rows)?.genset}`, t.title);
    for (const kind of ["engine", "alternator"]) assert.ok(recs.some((o) => o.n === t.n && o.kind === kind), `${t.title} ${kind}`);
  }
});

test("mọi giá trị là chữ của tờ (ô ghép: từng ô)", () => {
  for (const o of recs) {
    const text = fs.readFileSync(path.join(ROOT, "sources", "fg-wilson", `${o.n}.md`), "utf8").replace(/[\s|]+/g, " ");
    for (const sp of o.specs) for (const v of sp.joinedCells || [sp.value]) assert.ok(text.includes(v), `${o.genset} ${sp.key} ${v}`);
  }
});

test("P9.5-4: tờ hai tần số ra hai bản ghi, mỗi bản ghi số của cột mình; tiêu hao 60 Hz không nạp", () => {
  const a = of("P9.5-4"), b = of("P9.5-4", 60);
  assert.deepEqual(a.power, { prime: { kVA: 8.5, kW: 6.8 }, standby: { kVA: 9.5, kW: 7.6 } });
  assert.deepEqual(b.power, { prime: { kVA: 10, kW: 8 }, standby: { kVA: 11, kW: 8.8 } });
  assert.notEqual(a.row, b.row); // dòng tên thứ hai: doc tổ máy đếm cả hai
  assert.equal(val(a, "engPower", /Prime/), "8.6"); assert.equal(val(b, "engPower", /Prime/), "10.7");
  assert.equal(val(a, "exhTemp", /Standby/), "420"); assert.equal(val(b, "exhTemp", /Standby/), "515");
  assert.equal(val(a, "coolAir"), "24"); assert.equal(val(b, "coolAir"), "32.7");
  assert.equal(val(a, "fuel", /Prime/), "2.7"); assert.equal(val(a, "fuel50", /Standby/), "1.6");
  assert.equal(val(b, "fuel"), undefined);
  assert.equal(val(a, "dims"), "1550 × 620 × 1020"); assert.equal(val(a, "weight", /Dry/), "226"); assert.equal(val(a, "weight", /Wet/), "231");
});

test("P33-3: trang động cơ ghi cả 1500 | 1800 rpm, tờ chỉ định mức 50 Hz → chỉ đọc cột 50 Hz", () => {
  const a = of("P33-3");
  assert.equal(of("P33-3", 60), undefined);
  assert.equal(val(a, "speed"), "1500"); assert.equal(val(a, "engPower", /Prime/), "28.2"); assert.equal(val(a, "intakeAir", /Prime/), "2.2");
});

test("P249-5: tờ chỉ có cột 60 Hz → mọi số là của 60 Hz", () => {
  const a = of("P249-5", 60), p = of("P249-5", 60, "alternator");
  assert.equal(of("P249-5"), undefined);
  assert.equal(val(a, "speed"), "1800"); assert.equal(val(a, "fuel", /^60 Hz Prime/), "49.7"); assert.equal(val(a, "coolant"), "33.1626");
  assert.equal(p.model, "LL5114F"); assert.equal(p.makes[0].name, "Leroy-Somer"); assert.equal(val(a, "controller"), "DSE7410");
});

test("P2500-1P chỉ có prime; tờ không ghi mức / hãng thì để trống", () => {
  assert.deepEqual(of("P2500-1P").power, { prime: { kVA: 2500, kW: 2000 } });
  assert.equal(val(of("P2500-1P"), "fuel75"), "389.2");
  assert.deepEqual(of("P7.5-1S", 50, "alternator").makes, []); // "Alternator Make" trống trên tờ
  assert.equal(of("P9.5-1", 50, "alternator").makes[0].name, "FG Wilson");
});

test("PE2500-2 bản thường và bản 10,5 kV là hai tờ, hai tổ máy", () => {
  assert.equal(of("PE2500-2", 50, "alternator").model, "LL9324P");
  const h = of("PE2500-2 (High Voltage)");
  assert.equal(h.other, "LSA 53XL9IDC"); assert.equal(val(h, "voltage"), "10.5kV"); assert.equal(val(h, "weight", /Dry/), "16231");
});

test("chuẩn hoá: lít/giờ (không phải gal của ngoặc), mức và tải; kích thước đúng thứ tự; công suất động cơ kèm tốc độ", () => {
  const N = SN.normalizeRecord(of("P450-3")), n = (key, re = /./) => N.find((r) => r.key === key && re.test(r.raw.label));
  assert.deepEqual([n("fuel", /Prime/).num, n("fuel", /Prime/).unit, n("fuel", /Prime/).cond.load, n("fuel", /Standby/).cond.rating], [78.2, "L/h", 100, "standby"]);
  assert.deepEqual(n("dims").dims, { L: 3800, W: 1131, H: 2156 });
  assert.deepEqual([n("engPower", /Standby/).num, n("engPower", /Standby/).cond.rpm], [412.5, 1500]);
  assert.deepEqual([n("disp"), n("cyl").count], [undefined, 6]);
});

test("dung tích tròn một chữ số ('12.5 (762.8)', '61.1 (3730)') để trống như litreRound của #1606; đường kính × hành trình giữ", () => {
  // soát #1604 lỗi 2: "61.1" < HSMT "≥ 61.123 L" loại nhầm 5016-E61TRG3 (IB2300233670)
  assert.equal(recs.filter((o) => o.specs.some((x) => x.key === "disp")).length, 0);
  const e = recs.filter((o) => o.kind === "engine" && /^5016/.test(o.model));
  assert.ok(e.length >= 1);
  for (const o of e) { assert.equal(val(o, "disp"), undefined); assert.equal(val(o, "bore"), "160 × 190"); }
  const notes = [];
  C.fromSupplier(S, notes);
  assert.equal(notes.filter((x) => C.isSheetNo(x.n) && /tròn một chữ số/.test(x.reason)).length, 80); // + P26-3S "3.3", P500-3_SA "15.2" (sua-ncc-1512)
});

test("kích thước số thập phân chỉ cho fg-wilson: tờ NCC khác giữ luật cũ (westinpower n1001 TP2500T '6010mm*2200mm*2783.5mm' không đọc, như main)", () => {
  const W = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "westinpower.json"), "utf8"));
  const t = W.specTables.find((x) => x.n === 1001);
  assert.ok(t.rows.some((l) => l.includes("6010mm*2200mm*2783.5mm")));
  const w = C.fromSupplier(W).filter((o) => o.n === 1001);
  assert.ok(w.length >= 1);
  // (the sheet's silent size "12000mm*3200mm*3670mm" is read, as on main)
  for (const o of w) {
    const dims = [...o.specs, ...(o.encSpecs || [])].filter((x) => x.key === "dims").map((x) => x.value);
    assert.deepEqual(dims, ["12000mm*3200mm*3670mm"], o.model);
  }
});

test("ô nén mâu thuẫn mọi nguồn khác (điều phối 13/12/2026, hoan-tat-3-pr câu a): bỏ ở đúng 3 tờ, dòng tờ giữ; ô khác + tờ khác giữ", () => {
  const gone = { 1030: ["P90-3S", "1104C-44TAG2", "| Compression Ratio | 18.3:1"], 1032: ["P110-3", "1104C-44TAG2", "| Compression Ratio | 18.3:1"], 1065: ["P2500-1P", "4016-61TRG3X", "| Compression Ratio | 13.0:1"] };
  const notes = [], all = C.fromSupplier(S, notes);
  for (const [n, [genset, engine, line]] of Object.entries(gone)) {
    const t = sheets.find((x) => x.n === +n), o = C.sheetPick("fg-wilson", t.rows);
    assert.equal(o.genset, genset, `n${n}`);
    assert.equal(o.engine, engine, `n${n}`);
    assert.ok(t.rows.includes(line), `n${n}: dòng tờ giữ`);
    assert.equal(o.specs.find((x) => x.key === "compr").value, line.split(" | ").pop(), `n${n}: bộ đọc vẫn đọc`);
    const e = all.filter((r) => r.n === +n && r.kind === "engine");
    assert.ok(e.length >= 1);
    for (const r of e) { assert.equal(val(r, "compr"), undefined, `n${n}`); assert.ok(val(r, "bore"), `n${n}: giữ bore`); }
    assert.ok(notes.some((q) => q.n === +n && /hoan-tat-3-pr câu a/.test(q.detail || "")), `n${n}: note`);
  }
  // 5016 13.8:1 (một nguồn, điều phối: giữ)
  for (const n of [1076, 1077, 1078]) assert.equal(val(all.find((r) => r.n === n && r.kind === "engine"), "compr"), "13.8:1", `n${n}`);
});

// sua-ncc-1512 (Khoa duyệt 15/12/2026; chữ tờ ở nhánh dieu-phoi nghiem-thu/fgw-4-to/): 4 tờ trước đây không nạp.
test("4 tờ sua-ncc-1512: P26-3S n1079, P40-4S n1080, P500-3_SA n1081 (tổ máy riêng, không phải P500-3), P400-3 n1082 (tiếng Tây Ban Nha)", () => {
  const want = {
    1079: ["P26-3S", "1103A-33G1", "FGL20050-M", { prime: { kVA: 24, kW: 24 }, standby: { kVA: 26, kW: 26 } }],
    1080: ["P40-4S", "1103C-33TG3", "FGL20080-M", { prime: { kVA: 36, kW: 36 }, standby: { kVA: 40, kW: 40 } }],
    1081: ["P500-3_SA", "2506A-E15TAG1", "FG29A360", { prime: { kVA: 450, kW: 360 }, standby: { kVA: 500, kW: 400 } }],
    1082: ["P400-3", "2206A-E13TAG2", "FG29A280", { prime: { kVA: 350, kW: 280 }, standby: { kVA: 400, kW: 320 } }],
  };
  for (const [n, [set, eng, alt, power]] of Object.entries(want)) {
    const e = recs.filter((o) => o.n === +n && o.kind === "engine"), a = recs.filter((o) => o.n === +n && o.kind === "alternator");
    assert.equal(e.length, 1, `n${n}`); assert.equal(a.length, 1, `n${n}`);
    assert.deepEqual([e[0].genset, e[0].model, e[0].freq, e[0].power], [set, eng, 50, power], `n${n}`);
    assert.equal(a[0].model, alt, `n${n}`);
    // số pha: tờ không ghi chữ pha → để trống (câu C4 chờ Khoa; không suy từ 230 V / hệ số 1)
    assert.equal(e[0].phase, undefined, `n${n}`);
  }
  // P500-3_SA là tổ máy riêng: khoá khác P500-3 của trang web n157 (455 / 500 kVA)
  assert.notEqual(C.gensetKeyOf("P500-3_SA"), C.gensetKeyOf("P500-3"));
  assert.ok(!recs.some((o) => o.genset === "P500-3"));
  // P26-3S / P40-4S: hệ số công suất 1 như tờ ghi
  for (const n of [1079, 1080]) assert.equal(val(recs.find((o) => o.n === n && o.kind === "engine"), "pf"), "1");
});

test("P400-3 tiếng Tây Ban Nha: chỉ đọc dòng liệt kê nguyên văn trong FGW_ES_SHEETS; chữ tiếng Tây Ban Nha / dung tích một chữ số không đọc", () => {
  const e = recs.find((o) => o.n === 1082 && o.kind === "engine"), a = recs.find((o) => o.n === 1082 && o.kind === "alternator");
  assert.equal(val(e, "engPower", /Prime/), "324.2"); assert.equal(val(e, "engPower", /Standby/), "368.4");
  assert.equal(val(e, "fuel", /Prime/), "68.6"); assert.equal(val(e, "fuel", /Standby/), "77.8");
  assert.equal(val(e, "bore"), "130 × 157"); assert.equal(val(e, "compr"), "16.3:1"); assert.equal(val(e, "oil"), "40"); assert.equal(val(e, "pf"), "0.8");
  for (const k of ["disp", "asp", "cooling", "gov", "engType", "ambient", "overload", "breaker"]) assert.equal(val(e, k), undefined, k);
  assert.equal(val(a, "avr"), "A106 MKII"); assert.equal(val(a, "wires"), "12");
  // một dòng đổi chữ → số đó không đọc (không đoán)
  const t = sheets.find((x) => x.n === 1082);
  const o = C.sheetPick("fg-wilson", t.rows.map((l) => (l === "| Relación de compresión | 16.3:1" ? "| Relación de compresión | 16.4:1" : l)));
  assert.equal(o.specs.find((x) => x.key === "compr"), undefined);
  assert.ok(o.notes.some((x) => x[1] === "compr"));
  // tờ tiếng Tây Ban Nha khác (không có trong danh sách): không đọc
  assert.equal(C.sheetPick("fg-wilson", t.rows.map((l) => (l === "P400-3" ? "P450-3" : l))), null);
});
