// node --test suppliers/to-hang-ban-chuan.test.mjs — ba loại tờ hãng vào bản chuẩn (to-hang-ban-chuan, 08/12/2026; soát #1356 / #1357
// mục 5): (i) bảng "Datasheet:" của NCC engine_maker (makerSheetUses), (ii) tờ Stamford mẫu 2024 / một pha (stamfordRatings),
// (iii) Rehlko APM303 / APM403 trong danh sách BĐK (catalog.js CONTROLLERS).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";
import { makerSheetUses, standardOf } from "./spec-standard.mjs";
import { stamfordRatings, ratingsOf } from "./ratings.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));

// ---------- (i) tờ của hãng động cơ ----------
const engine = (model, make = "Acme") => ({ key: C.keyOf(model), model, make, uses: [] });
const cat = { engines: [engine("P126TI"), engine("AX6-T1"), engine("AX6-T2")], alternators: [] };
const maker = (tables) => ({ id: "acme", role: "engine_maker", names: { en: "Acme Engines" }, specTables: tables });
const P126 = { n: 1001, title: "Datasheet: P126TI", header: [], rows: ["| Bore | 123mm", "| Stroke | 155mm", "| Displacement liter | 11.05", "| Lubricating oil | 15W40 to API CG4", "| Starting voltage | 24V"] };

test("modelFacts: dòng Bore / Stroke riêng không vào khoá bore; cặp do makerConstCells ghép (soát #1357 L4)", () => {
  const f = modelFacts(cat, [maker([P126])]).get(`engine:${C.keyOf("P126TI")}`) || [];
  const bore = f.filter((x) => x.key === "bore");
  assert.deepEqual(bore.map((x) => x.value), ["123 × 155"]);
  assert.ok(bore[0].makerConst);
  assert.ok(!f.some((x) => x.key === "bore" && /^(bore|stroke)$/i.test(x.label)), "không còn fact bore từ một dòng");
});

test("makerSheetUses: tờ một model đọc mọi fact trừ cấp nhớt SAE; cặp bore × stroke trỏ dòng Bore", () => {
  const s = maker([P126]), byId = new Map([[s.id, s]]);
  const key = C.keyOf("P126TI"), facts = modelFacts(cat, [s]).get(`engine:${key}`);
  const uses = makerSheetUses(facts, byId, [], key);
  const by = Object.fromEntries(uses.map((u) => [u.specs[0].key, u]));
  assert.ok(!uses.some((u) => /15W40/.test(u.specs[0].value)), "15W40 to API CG4 không là dung tích dầu");
  assert.equal(by.bore.specs[0].value, "123 × 155 mm", "hai ô ghi mm: cặp ghép mang mm (soát #1361 N1)");
  assert.deepEqual(by.bore.lines.rows, ["| Bore | 123mm", "| Stroke | 155mm"]);
  assert.equal(by.bore.row, 0);
  assert.equal(by.disp.line, "| Displacement liter | 11.05");
  assert.ok(uses.every((u) => u.supplierId === "acme" && u.n === 1001 && u.table === 0));
  // Bảng đã có trong e.uses (CAT.build đọc được) không đọc lần hai.
  assert.deepEqual(makerSheetUses(facts, byId, [{ supplierId: "acme", table: 0 }], key), []);
});

test("makerSheetUses: tờ chung nhiều model chỉ nhận dòng đúng hai ô; fact không phải hãng động cơ thì bỏ", () => {
  const fam = { n: 1002, title: "Datasheet: AX6-T Electric Power Engines", header: [], rows: ["| AX6-T1 | AX6-T2", "| Compression ratio | 16.8:1", "| Total lubricating oil capacity, litres (US | gal) | 16.5 (4.4)"] };
  const s = maker([fam]), byId = new Map([[s.id, s]]);
  const facts = [
    { key: "compr", label: "Compression ratio", value: "16.8:1", supplierId: "acme", n: 1002, line: "| Compression ratio | 16.8:1" },
    { key: "oil", label: "Total lubricating oil capacity, litres (US", value: "16.5 (4.4)", supplierId: "acme", n: 1002, line: "| Total lubricating oil capacity, litres (US | gal) | 16.5 (4.4)" },
  ];
  assert.deepEqual(makerSheetUses(facts, byId, [], C.keyOf("AX6-T1")).map((u) => u.specs[0].key), ["compr"]);
  assert.deepEqual(makerSheetUses(facts, new Map([["acme", { ...s, role: "genset_oem" }]]), [], C.keyOf("AX6-T1")), []);
});

test("makerSheetUses: cùng số nguồn nhiều bảng (Volvo Penta n1010) — bảng có tiêu đề nêu đúng model", () => {
  const t = (m) => ({ n: 1010, title: `Datasheet: ${m} — Volvo Penta product bulletin`, header: [], rows: ["| Compression ratio | 18.1:1"] });
  const s = { id: "vp", role: "engine_maker", names: { en: "Volvo Penta" }, specTables: [t("TAD1341GE-B"), t("TAD1342GE-B")] };
  const f = [{ key: "compr", label: "Compression ratio", value: "18.1:1", supplierId: "vp", n: 1010, line: "| Compression ratio | 18.1:1", sheet: true }];
  assert.equal(makerSheetUses(f, new Map([["vp", s]]), [], C.keyOf("TAD1342GE-B"))[0].table, 1);
  assert.equal(makerSheetUses(f, new Map([["vp", s]]), [], C.keyOf("TAD1341GE-B"))[0].table, 0);
});

test("standardOf: giá trị tờ Volvo Penta (main) vào doc động cơ, có cờ maker, src là bảng của chính model", () => {
  // Doc động cơ chỉ có khi một NCC chào model (genmac); tờ hãng chỉ thêm giá trị.
  const docs = standardOf([load("volvo-penta"), load("genmac")], { oneSource: [], ctlFeatures: { byModel: new Map() } });
  const d = docs.find((x) => x.id === `engine:${C.keyOf("TAD1342GE-B")}`);
  assert.ok(d, "có doc");
  const c = (d.fields.compression || []).find((x) => x.value === 18.1);
  assert.ok(c && c.maker, "tỉ số nén 18.1 có cờ maker");
  const t = load("volvo-penta").specTables[c.src.table];
  assert.match(t.title, /TAD1342GE-B/);
  assert.equal(c.raw, "18.1:1");
});

// ---------- (ii) tờ Stamford mẫu 2024 / một pha ----------
const DASH = `S1L2-Y1 Winding 14
RATINGS AT 0.8 POWER FACTOR
| Class - Temp Rise | Standby
| - | 163/27°C | Standby - 150/40°C
| Cont. H | - | 125/40°C
| Cont. | F - 105/40°C
| 50 | Series Star (V)
| Hz | Parallel Star (V)
| N/A | N/A | N/A | N/A
| 60 | Series Star (V) | 380 | 400 | 416
| - | 380 | 400 | 416
| - | 380 | 400 | 416
| - | 380 | 400 | 416
-
| kVA | 75.0 | 75.0 | 75.0
| - | 73.8 | 73.8 | 73.8
| - | 70.0 | 70.0 | 70.0
| - | 65.0 | 65.0 | 65.0
-
| kW | 60.0 | 60.0 | 60.0
| - | 59.0 | 59.0 | 59.0
| - | 56.0 | 56.0 | 56.0
| - | 52.0 | 52.0 | 52.0
-
| Efficiency (%) | 89.3 | 89.5 | 89.5
| - | 89.5 | 89.6 | 89.7
| - | 89.9 | 90.1 | 90.1
| - | 90.5 | 90.5 | 90.5
-
De-Rates`;
test("stamfordRatings: mỗi nhóm một dòng '| - |' (S1L2-Y1 n1075)", () => {
  const r = stamfordRatings(`x\nx\n${DASH}`);
  assert.equal(r.length, 12);
  const at = (rise, volt) => r.find((x) => x.rise === rise && x.volt === volt);
  assert.deepEqual([at("163/27°C", 380).kVA, at("163/27°C", 380).kW, at("163/27°C", 380).duty], [75, 60, "Standby"]);
  assert.deepEqual([at("150/40°C", 400).kVA, at("150/40°C", 400).eff, at("150/40°C", 400).duty], [73.8, 89.6, "Standby"]);
  assert.deepEqual([at("125/40°C", 416).kVA, at("125/40°C", 416).kW, at("125/40°C", 416).duty], [70, 56, "Cont."]);
  assert.deepEqual([at("105/40°C", 380).kVA, at("105/40°C", 380).eff, at("105/40°C", 380).duty], [65, 90.5, "Cont."]);
  assert.ok(r.every((x) => x.hz === 60 && x.phase === 3 && x.model === "S1L2-Y1" && x.winding === "14"));
  assert.ok(r.every((x) => String(x.lines[0]).includes(String(x.kVA))), "dòng kVA đứng đầu (raw)");
});

const SINGLE = `S1L2-K1 Wdg.311 / 711 (Single Phase) - Technical Data Sheet
RATINGS
50Hz
| Class - Temp Rise | Cont. F -
| Cont. H - | Standby - | Standby -
| 105/40°C 0.8pf | 125/40°C 0.8pf | 150/40°C 0.8pf | 163/27°C 0.8pf
| Double Delta (V) | 220 | 230 | 240 | 220 | 230 | 240 | 220 | 230 | 240 | 220 | 230 | 240
| Parallel Delta (V) | 110 | 115 | 120 | 110 | 115 | 120 | 110 | 115 | 120 | 110 | 115 | 120
| kVA | 20.3 20.4 20.4 | 22.3 22.4 22.4 | 24.1 24.2 24.2 | 24.6 24.6 24.6
| kW | 16.2 16.3 16.3 | 17.8 17.9 17.9 | 19.3 19.4 19.4 | 19.7 19.7 19.7
| Efficiency (%) | 79.4 79.6 79.8 | 79.0 79.3 79.5 | 78.6 79.0 79.2 | 78.5 78.9 79.2
| Class - Temp Rise | Cont. F -
| Cont. H - | Standby - | Standby -
| 105/40°C 1.0pf | 125/40°C 1.0pf | 150/40°C 1.0pf | 163/27°C 1.0pf
| Double Delta (V) | 220 | 230 | 240 | 220 | 230 | 240 | 220 | 230 | 240 | 220 | 230 | 240
| kVA | 23.0 23.0 23.0 | 25.2 25.3 25.3 | 27.2 27.3 27.3 | 27.8 27.8 27.8
| kW | 23.0 23.0 23.0 | 25.2 25.3 25.3 | 27.2 27.3 27.3 | 27.8 27.8 27.8
De-Rates`;
test("stamfordRatings: tờ một pha Double Delta — chỉ khối 0.8 pf, chế độ theo thứ tự cột, pha 1", () => {
  const r = stamfordRatings(`x\nx\n${SINGLE}`);
  assert.equal(r.length, 12, "khối 1.0 pf không đọc");
  const at = (rise, volt) => r.find((x) => x.rise === rise && x.volt === volt);
  assert.deepEqual([at("105/40°C", 220).kVA, at("105/40°C", 220).kW, at("105/40°C", 220).eff, at("105/40°C", 220).duty], [20.3, 16.2, 79.4, "Cont."]);
  assert.deepEqual([at("125/40°C", 230).kVA, at("125/40°C", 230).duty], [22.4, "Cont."]);
  assert.deepEqual([at("150/40°C", 240).kVA, at("150/40°C", 240).duty], [24.2, "Standby"]);
  assert.deepEqual([at("163/27°C", 240).kW, at("163/27°C", 240).duty], [19.7, "Standby"]);
  assert.ok(r.every((x) => x.hz === 50 && x.phase === 1 && x.conn === "Double Delta" && x.model === "S1L2-K1" && x.winding === "311/711"));
  assert.ok(r.every((x) => String(x.lines[0]).startsWith("| kVA |")), "dòng kVA đứng đầu (raw), không phải dòng 230 V");
  // Số chữ của chế độ khác số nhiệt độ: không đọc.
  assert.deepEqual(stamfordRatings(`x\nx\n${SINGLE.replace("| Cont. H - | Standby - | Standby -", "| Cont. H - | Standby -")}`).filter((x) => x.hz === 50), []);
});

test("stamfordRatings: '| 50 | Series (V)' + hàng hệ số công suất — chỉ cột 0.8 (gfe-power n1040, bản chép tờ S1L2-R1)", () => {
  const r = ratingsOf(fs.readFileSync(path.join(HERE, "sources", "gfe-power", "1040.md"), "utf8"));
  assert.deepEqual(r.map((x) => [x.duty, x.rise, x.kVA, x.kW, x.eff]), [["Standby", "163/27°C", 33, 26.4, 81.7], ["Standby", "150/40°C", 32, 25.6, 82.1], ["Cont.", "125/40°C", 30, 24, 82.9], ["Cont.", "105/40°C", 27.3, 21.8, 83.7]]);
  assert.ok(r.every((x) => x.phase === 1 && x.volt === 230 && x.hz === 50 && x.model === "S1L2-R1" && x.lines[0].startsWith("| kVA |")));
});

test("stamfordRatings: tiêu đề '| RATINGS AT 0.8 POWER | FACTOR' (S0L1-H1 n1081)", () => {
  const t = `S0L1-H1 Winding 17\nS0L1-H1 - Technical Data Sheet\n| RATINGS AT 0.8 POWER | FACTOR\n| Class - Temp Rise | Standby\n| - | 163/27°C | Standby - 150/40°C\n| Cont. H | - | 125/40°C\n| Cont. | F - 105/40°C\n| 50 | Series Star (V)\n| 60 | Series Star (V) | 600 | 600 | 600 | 600\n| Hz | Parallel Star (V) | 300 | 300 | 300 | 300\n| kVA | 13.6 | 13.1 | 12.5 | 11.3\n| kW | 10.9 | 10.5 | 10.0 | 9.0\nDe-Rates`;
  assert.deepEqual(stamfordRatings(t).map((x) => [x.duty, x.rise, x.volt, x.kVA, x.kW]), [["Standby", "163/27°C", 600, 13.6, 10.9], ["Standby", "150/40°C", 600, 13.1, 10.5], ["Cont.", "125/40°C", 600, 12.5, 10], ["Cont.", "105/40°C", 600, 11.3, 9]]);
});

// ---------- (iii) Rehlko APM ----------
test("controllersIn: APM303 / APM403, bản S / P là model riêng; 'Kohler' / 'Rehlko' trơn không là BĐK", () => {
  const m = (l) => C.controllersIn(l).map((x) => `${x.brand}:${x.model}`);
  assert.deepEqual(m("APM303 CONTROLLER"), ["Rehlko:APM303"]);
  assert.deepEqual(m("Kohler APM403 Controller"), ["Rehlko:APM403"]);
  assert.deepEqual(m("The APM403P offers the additional versatility of paralleling"), ["Rehlko:APM403P"]);
  assert.deepEqual(m("Rehlko controller with remote start"), []);
  assert.deepEqual(m("KOHLER KDI 2504M engine, Deepsea controller"), ["Deep Sea:null"]);
});
