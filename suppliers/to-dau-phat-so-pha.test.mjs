// node --test suppliers/to-dau-phat-so-pha.test.mjs — tờ đầu phát theo số pha (Khoa duyệt N2 soát #1361, 08/12/2026; s1l2-r1
// 09/12/2026): tờ S1L2-R1 Wdg 05 / 705 (stamford-avk-china n1085) là bản MỘT pha ("Single Phase Efficiency Curves", định mức "| 50 |
// Series (V) | 230 …") của một mã mà NCC chào cả cho tổ máy ba pha. Fact / thuộc tính của tờ mang `phase` (sheetPhaseOf: chữ tờ tự
// ghi + mọi dòng định mức cùng số pha); tổ máy chỉ nhận fact của tờ đúng số pha (phaseFits).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { candidates, hintsOf, modelFacts, phaseFits, sheetPhaseOf, sourcePhases, sourceRatings, SOURCE_PHASE_SKIP } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const real = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const H = (s) => hintsOf(`Chương V. Yêu cầu kỹ thuật\n${s}`);

test("sheetPhaseOf: tờ một pha n1085 (và bản chép gfe-power n1040) → 1, tờ ba pha S1L2-J1 n1083 → 3, tệp không có → null", () => {
  assert.equal(sheetPhaseOf("stamford-avk-china", 1085), 1);
  assert.equal(sheetPhaseOf("gfe-power", 1040), 1);
  assert.equal(sheetPhaseOf("stamford-avk-china", 1083), 3);
  assert.equal(sheetPhaseOf("stamford-avk-china", 999999), null);
  assert.equal(sheetPhaseOf("khong-co", 1085), null);
});

test("sourcePhases: mọi cách ghi số pha (soát #1387 L1), bỏ cảm biến AVR / câu mẫu / dạng số trong chữ tự do", () => {
  const P = (t, o) => [...sourcePhases(t, o)].sort().join("/");
  assert.equal(P("| Phase | Three"), "3");                                  // fdk-energy n1078
  assert.equal(P("| Number of phases | 3"), "3");
  assert.equal(P("| Phase / Connection | 3-phase, 4-wire"), "3");
  assert.equal(P("| Connection Type | 3 Phase and 12 Wires “Star” Connection"), "3");
  assert.equal(P("| 接线方式 Connecting Type | 三相四线"), "3");
  assert.equal(P("| 三相四线 | 无刷自励磁"), "3");                              // shanhua: nhãn rơi dòng khác
  assert.equal(P("| Phase: | One phase, two wires"), "1");
  assert.equal(P("Single Phase Efficiency Curves"), "1");
  assert.equal(P("THREE PHASE EFFICIENCY CURVES"), "3");
  assert.equal(P("| Sensing | single-phase"), "");                          // cảm biến AVR (linz)
  assert.equal(P("All single-phase generator sets are rated at unity or 1.0 power factor."), "");   // câu mẫu gfe-power
  assert.equal(P("| L/L | 1-phase"), "");                                    // loại sự cố ngắn mạch (leroy-somer)
  assert.equal(P("| Alternator 3 phase voltage unbalance shut down | ●"), "");
  assert.equal(P("House Single Phase 10kVA Perkins Generator Set", { free: false }), "");   // trang NCC: chỉ dòng nhãn
  assert.equal(P("| Phase | Three phase / Single Phase", { free: false }), "1/3");   // beidou n103: ô ghi cả hai → null
  // soát #1387 lần 2 L2
  assert.equal(P("| | Voltage | Frequency | Phase | Alternator | 230 V (m) | 50 Hz | Single phase | S1L2.J1 | Double delta", { free: false }), "1");   // himoinsa
  assert.equal(P("Single phase", { free: false }), "");                       // menu lọc của trang (dòng không có "|")
  assert.equal(P("| Phases/Poles | 03/04"), "3");                             // aosif n1065
  assert.equal(P("| • Number of phase power | 3"), "3");                      // sanq-power n1001
  assert.equal(P("| Phase | Three phase / Single Phase", { free: true }), "1/3");
});

test("sheetPhaseOf trên tệp nguồn thật: tờ tổ máy fdk-energy n1078 → 3; trang hosem n111 (chữ thanh bên) → null; gfe-power n1038 → null (Khoa bỏ)", () => {
  assert.equal(sheetPhaseOf("fdk-energy", 1078), 3);
  assert.equal(sheetPhaseOf("fdk-energy", 1125), 3);
  assert.equal(sheetPhaseOf("hosem-power", 111), null);
  assert.equal(sheetPhaseOf("gfe-power", 1038), null);
  assert.ok(SOURCE_PHASE_SKIP.some((x) => x.supplierId === "gfe-power" && x.n === 1038));
  assert.equal(sheetPhaseOf("leroy-somer-fuzhou", 1011), 3);                 // "| L/L | 1-phase" của bảng ngắn mạch không tính
  assert.equal(sheetPhaseOf("leroy-somer-fuzhou", 1004), null);              // tờ định mức cả 3 ph. lẫn 1 ph.
  assert.equal(sheetPhaseOf("himoinsa", 101), 1);                            // HYW-20 M5 "| … | Single phase | S1L2.J1 |"
  assert.equal(sheetPhaseOf("himoinsa", 106), 3);
  assert.equal(sheetPhaseOf("aosif", 1065), 3);
  assert.equal(sheetPhaseOf("sanq-power", 1001), 3);
  assert.equal(sheetPhaseOf("beidou-yangzhou", 103), null);
});

test("fact đầu phát từ tờ tổ máy fdk-energy (\"| Phase | Three\") mang phase 3: gói MỘT pha không cộng cho dòng NCC khác cùng đầu phát", () => {
  const list = [real("fdk-energy"), real("kaihua-genset")], cat = C.build(list);
  const facts = modelFacts(cat, list);
  const f = (facts.get("alternator:S0L1L1") || []).filter((x) => x.supplierId === "fdk-energy" && x.n === 1078);
  assert.ok(f.length > 0, "fact S0L1L1 từ fdk-energy n1078");
  assert.ok(f.every((x) => x.phase === 3));
  const plain = new Map([...facts].map(([k, v]) => [k, v.map(({ phase, ...x }) => x)]));
  const key = (r) => `${r.u.supplierId}|${r.e.key}|${C.keyOf(r.u.line || (r.u.lines?.rows || []).join(" "))}`;
  const one = H("Máy phát điện 12,5 kVA, 1 pha, 230 V, 50 Hz");
  const run = (fs2) => new Map(candidates(cat, { value: 12.5, unit: "kVA" }, one, { suppliers: list, facts: fs2, makeCap: 0 }).all.filter((r) => r.u.supplierId === "kaihua-genset" && r.a?.key === "S0L1L1").map((r) => [key(r), r.score]));
  const a = run(facts), b = run(plain);
  assert.ok(a.size > 0, "có dòng kaihua-genset đầu phát S0L1L1");
  for (const [k, s] of a) assert.ok(s < b.get(k), `${k}: ${b.get(k)} → ${s}`);
});

test("phaseFits:tờ một pha chỉ cho tổ máy một pha; tờ ba pha không cho tổ máy một pha; chưa rõ số pha thì bỏ tờ một pha", () => {
  assert.equal(phaseFits({}, 3), true);
  assert.equal(phaseFits({}, null), true);
  assert.equal(phaseFits({ phase: 1 }, 1), true);
  assert.equal(phaseFits({ phase: 1 }, 3), false);
  assert.equal(phaseFits({ phase: 1 }, null), false);
  assert.equal(phaseFits({ phase: 3 }, 3), true);
  assert.equal(phaseFits({ phase: 3 }, null), true);
  assert.equal(phaseFits({ phase: 3 }, 1), false);
});

test("modelFacts / sourceRatings: mọi fact và thuộc tính S1L2R1 từ tờ n1085 mang phase 1, nguyên văn dòng tờ", () => {
  // Model chỉ có trong tờ hãng không có trong danh mục: cần NCC chào S1L2-R1 (uleengen).
  const list = [real("uleengen"), real("stamford-avk-china")], cat = C.build(list);
  const f =(modelFacts(cat, list).get("alternator:S1L2R1") || []).filter((x) => x.n === 1085);
  assert.ok(f.length >= 5, `fact n1085: ${f.length}`);
  assert.ok(f.every((x) => x.phase === 1));
  assert.ok(f.some((x) => x.key === "eff" && x.value === "81.7"));
  const src = fs.readFileSync(new URL("./sources/stamford-avk-china/1085.md", import.meta.url), "utf8");
  for (const x of f) assert.ok(src.includes(x.line), x.line);
  const at = (sourceRatings(list).attr.get("S1L2R1") || []).filter((a) => a.n === 1085);
  assert.ok(at.length > 0 && at.every((a) => a.phase === 1));
  // Tờ ba pha (S1L2-J1 n1083) mang phase 3.
  assert.ok((modelFacts(cat, list).get("alternator:S1L2J1") || []).filter((x) => x.n === 1083).every((x) => x.phase === 3));
});

test("candidates: dòng có đầu phát S1L2R1 ở gói BA pha không cộng điểm fact của tờ một pha; gói MỘT pha thì cộng như trước", () => {
  const list = [real("uleengen"), real("stamford-avk-china")], cat = C.build(list);
  const facts = modelFacts(cat, list);
  const plain = new Map([...facts].map(([k, v]) => [k, v.map(({ phase, ...x }) => x)]));
  const key = (r) => `${r.u.supplierId}|${r.e.key}|${C.keyOf(r.u.line || "")}`;
  const run = (hints, fs2) => new Map(candidates(cat, { value: 50, unit: "kVA" }, hints, { suppliers: list, facts: fs2, makeCap: 0 }).all.filter((r) => r.a?.key === "S1L2R1").map((r) => [key(r), r]));
  const three = H("Máy phát điện 50 kVA, 3 pha 4 dây, 400/230 V, 50 Hz"), one = H("Máy phát điện 50 kVA, 1 pha, 230 V, 50 Hz");
  assert.equal(three.phase, 3);
  assert.equal(one.phase, 1);
  const t1 = run(three, facts), t0 = run(three, plain);
  assert.ok(t1.size > 0, "có dòng uleengen đầu phát S1L2R1");
  let down = 0;
  for (const [k, r] of t1) { const o = t0.get(k); assert.ok(o, k); assert.ok(r.score <= o.score, k); if (r.score < o.score) down++; }
  assert.ok(down > 0, "ít nhất một dòng mất điểm fact tờ một pha");
  const o1 = run(one, facts), o0 = run(one, plain);
  for (const [k, r] of o1) assert.equal(r.score, o0.get(k)?.score, k);
});
