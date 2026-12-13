// node --test suppliers/no-nho-bo-doc.test.mjs — "nợ nhỏ bộ đọc" (brief điều phối 12/12/2026, 7 mục). Dòng lấy nguyên văn từ suppliers/cn
// (và một bảng của dữ liệu cào lại thu-cao/15ncc-g1 cho mục 7); không có chữ HSMT (mục 3 dùng câu tự viết cùng dạng).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { modelFacts, factsFor } from "./config-bot.mjs";
import * as CM from "./ctl-module.mjs";
import { checkValue } from "./spec-value-check.mjs";
import { standardOf, dropHalfPower } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "conversions.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const recs = (id, n) => { const s = cn(id); return C.fromSupplier({ ...s, specTables: s.specTables.filter((t) => t.n === n) }).filter((o) => o.n === n); };

test("1. longkai tờ hai cột: 'Prime power | KW' dưới Engine- là công suất ĐỘNG CƠ, không là kW tổ máy", () => {
  // n1009 LG180SC: "| Rated prime power | kva | 225" (tổ máy) ... "| Engine-SDEC | Power factor | 0.8" ... "| Prime power | KW | 184" (động cơ)
  for (const o of recs("longkai-power", 1009)) {
    assert.equal(o.genset, "LG180SC");
    // (soát #1542 N4: kW tổ máy nay là 180 của dòng tiêu đề "Prime Power: 180KW/225KVA" — LONGKAI_HEAD_KW, từ PDF đợt 1a đọc lại thì bộ
    // đọc longkaiLG — không phải 184 của động cơ)
    assert.deepEqual(o.power.prime, { kVA: 225, kW: 180 }, "184 kW của động cơ không vào prime của tổ máy");
    // engPower chỉ ở bản ghi động cơ (bộ đọc theo phần); nhãn bị cắt dòng "| Rated net power(with | fan)" + "| Kw | 208" nay đọc được.
    assert.deepEqual(o.specs.filter((x) => x.key === "engPower").map((x) => [x.label, x.value, x.unitCell]),
      o.kind === "engine" ? [["Prime power", "184", "KW"], ["Rated net power(with fan)", "208", "Kw"]] : []);
  }
  // n1032 LG160SD: 200 kVA tổ máy + "Prime power | KW | 200" của động cơ: trước đây ra prime 200 kW / 200 kVA.
  // (soát #1542 N4: kW 160 từ dòng tiêu đề "Prime Power: 160KW/200KVA", không phải 200 của động cơ)
  assert.ok(recs("longkai-power", 1032).every((o) => o.power.prime.kW === 160 && o.power.prime.kVA === 200));
  // n1089 LG320C: "| Rated net power(with fan) | Kw | 358" (cột động cơ của tờ hai cột) không là `rated` kW của tổ máy.
  for (const o of recs("longkai-power", 1089).filter((o) => o.kind === "engine")) {
    assert.equal(o.power.rated?.kW, undefined, "358 kW không vào rated của tổ máy");
    if ((o.lines?.rows || []).some((r) => r.includes("Rated net power(with fan) | Kw | 358"))) assert.ok(o.specs.some((x) => x.key === "engPower" && x.label === "Rated net power(with fan)" && x.value === "358"));
  }
  // n1149: dòng "Max power(with fan) | Kw | 1007" vẫn giữ cạnh công suất prime của động cơ.
  const e = recs("longkai-power", 1149).find((o) => o.kind === "engine");
  assert.deepEqual(e.specs.filter((x) => x.key === "engPower").map((x) => [x.label, x.value]), [["Prime power", "904"], ["Max power(with fan)", "1007"]]);
  const sn = globalThis.GenbidSpecNorm.normalizeRecord(e).filter((x) => x.key === "engPower");
  assert.deepEqual(sn.map((x) => x.num), [904, 1007]);
  assert.deepEqual([sn[0].unit, sn[0].cond.rating], ["kW", "prime"], "đơn vị kW từ ô 'KW', mức prime từ nhãn");
});

test("2. mã đầu phát không còn ở vai động cơ (ROLE_FIX_ROWS): ô động cơ vỡ / mã Doosan bị đảo vai", () => {
  const roles = (id, n, genset) => recs(id, n).filter((o) => o.genset === genset).map((o) => `${o.kind}:${o.model}`).sort();
  // "| GW138(S) | … | WP6D l 32E200 | 27.2 | Electrical | ASG274D | …": ô động cơ OCR vỡ → không bản ghi động cơ, ASG274D là đầu phát.
  assert.ok(!roles("agestar", 103, "GW138(S)").includes("engine:ASG274D"));
  assert.ok(roles("agestar", 103, "GW138(S)").includes("alternator:ASG274D"));
  assert.ok(roles("aj-power", 102, "AJ88").includes("alternator:MA2114F"));
  assert.ok(!roles("aj-power", 102, "AJ88").includes("engine:MA2114F"));
  assert.ok(roles("rcg-power", 108, "R-SC500D5-S").filter((r) => r.includes("WR544C")).every((r) => r.startsWith("alternator:")));
  assert.ok(!roles("uleengen", 115, "CCFJ600W").includes("engine:MX-H-630-4"));
  // Bảng Doosan: P086TI… là động cơ; đầu phát là mã đầu phát đầu tiên sau nó (cột các dòng "DP…" của cùng bảng đọc), không có thì mã đã bị lấy làm động cơ.
  assert.deepEqual(roles("long-gen", 108, "LGDO-193"), ["alternator:TAL-A44-K", "engine:P086TI-1"]);
  assert.deepEqual(roles("jet-power", 126, "DS-175"), ["alternator:JET274F/128KW", "engine:P086TI-I"]);
  assert.deepEqual(roles("kachai-hangzhou", 2004, "SDK160D"), ["alternator:UCI274H", "engine:P086TI"]);
  assert.deepEqual(roles("sanq-power", 105, "SQD275"), ["alternator:UCDI274K", "engine:P126T I"]);
  assert.deepEqual(roles("sanq-power", 110, "SQD275"), ["alternator:UCDI274K", "engine:P126T I"]);
  assert.equal(C.keyOf("P126T I"), C.keyOf("P126TI"), "ô 'P126T I' cùng khoá với P126TI của NCC khác");
  const sr = recs("sr-genset", 2010).filter((o) => /^\| 185 \| 148 \|/.test(o.line || "")).map((o) => `${o.kind}:${o.model}`).sort();
  assert.deepEqual(sr, ["alternator:TAL-A44-K", "engine:P086TI-1"]);
  // Bảng không trong danh sách: giữ y như cũ (agestar n104 đọc đúng vai từ trước).
  assert.ok(roles("agestar", 104, "GC-150(S)").includes("engine:6BTAA5.9-G2"));
});

test("4. alternator.air_flow: scfm có dải riêng theo đơn vị, không quy đổi", () => {
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 2839, unit: "scfm" }), []);
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 267, unit: "scfm" }), []);
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 5, unit: "scfm" }).map((x) => x.rule), ["ngoai-dai"]);
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 0.5, unit: "m3/s" }), []);
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 2839, unit: "m3/s" }).map((x) => x.rule), ["ngoai-dai"], "dải m3/s giữ nguyên");
  assert.deepEqual(checkValue("alternator", "air_flow", { value: 2, unit: "L/s" }).map((x) => x.rule), ["don-vi"]);
});

test("5. HGM6110U / 6120U: dòng gãy 'MODBUS protocol;' (dòng trên nêu RS485) không cho Modbus / BMS", () => {
  const sups = [cn("smartgen")], facts = modelFacts(C.build(sups), sups);
  const has = (model, name) => { const e = CM.commEval(name, factsFor(facts, "controller", model), []); return e.subs.length > 0 && e.per.every((p) => p.by); };
  for (const m of ["HGM6110U", "HGM6120U"]) for (const k of ["Modbus", "BMS"]) assert.equal(has(m, k), false, `${m} × ${k}`);
  for (const m of ["HGM6110UC", "HGM6120UC"]) assert.equal(has(m, "Modbus"), true, `${m} có RS485`);
});

test("6. tổ máy: mục công suất chỉ có kVA bỏ khi đã có mục cùng mức / kVA / Hz đủ kW (bản chuẩn và tab Tổ máy cùng luật)", () => {
  const list = [{ rating: "prime", kva: 15, kw: 12, hz: 60 }, { rating: "prime", kva: 15, kw: null, hz: 60 }, { rating: "standby", kva: 16, kw: null, hz: 60 },
    { rating: "prime", kva: 15, kw: null, hz: 50 }, { rating: "prime", kva: null, kw: 12, hz: 60 }];
  const want = [list[0], list[2], list[3], list[4]];
  assert.deepEqual(dropHalfPower(list, (p) => p), want);
  assert.deepEqual(TM.dropHalfPower(list, (p) => p), want);
  const doc = standardOf([cn("teksan")]).find((d) => d.id === "genset:teksan");
  let half = 0;
  for (const m of Object.values(doc.models)) {
    const pw = (m.fields.power || []).map((it) => it.value);
    half += pw.filter((p) => p.kw == null && pw.some((q) => q !== p && q.kw != null && q.rating === p.rating && q.kva === p.kva && q.hz === p.hz)).length;
  }
  assert.equal(half, 0);
});

test("7. koten bảng gộp: ô động cơ '182 kW (Standby)' đọc với mức ô ghi", () => {
  // thu-cao/15ncc-g1 koten-power n174 (dòng nguyên văn, bảng gộp tổ máy + động cơ).
  const rows = ["| Model | KB200D5 | KB200D6", "| Frequency | 50Hz | 60Hz", "| Phase | 3Ph | 3Ph", "| Voltage | 230/400V | 127/220V",
    "| Prime Power | 160 kW/200 kVA | 160 kW/200 kVA", "| Standby Power | 176 kW/220 kVA | 176 kW/220 kVA", "| Fuel Tank Capacity | 8hrs | 8hrs",
    "| Engine Model | 6M16G220/5 | 6M11G176/6", "| Engine speed | 1500rpm | 1800rpm", "| Rated power | 182 kW | 182 kW (Standby)", "| Bore | 126mm | 105mm",
    "| Strock | 130mm | 130mm", "| Displacement | 9.726L |", "| 100% Prime power | 42.1 | 43.7", "| 75% Prime power | 31.6 | 32.6", "| 50% Prime power | 21.9 | 22.6"];
  const s = { id: "koten-power", country: "CN", sources: [], specTables: [{ n: 174, title: "Supply 200kva Baudouin Silent Diesel Generator Set Wholesale Factory - Fuzhou Koten Power Equipment Co.,Ltd.", header: [rows[0]], rows: rows.slice(1) }] };
  const eng = C.fromSupplier(s).filter((o) => o.kind === "engine" && !o.genset);
  assert.deepEqual(eng.map((o) => [o.model, o.power]), [["6M16G220/5", { rated: { kW: 182 } }], ["6M11G176/6", { standby: { kW: 182 } }]]);
});
