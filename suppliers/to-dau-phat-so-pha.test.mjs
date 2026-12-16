// node --test suppliers/to-dau-phat-so-pha.test.mjs — tờ đầu phát theo số pha (Khoa duyệt N2 soát #1361, 08/12/2026; s1l2-r1
// 09/12/2026): tờ S1L2-R1 Wdg 05 / 705 (stamford-avk-china n1085) là bản MỘT pha ("Single Phase Efficiency Curves", định mức "| 50 |
// Series (V) | 230 …") của một mã mà NCC chào cả cho tổ máy ba pha. Fact / thuộc tính của tờ mang `phase` (sheetPhaseOf: chữ tờ tự
// ghi + mọi dòng định mức cùng số pha); tổ máy chỉ nhận fact của tờ đúng số pha (phaseFits).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { altColumns, altFit, altNeedOf, candidates, hintsOf, modelFacts, phaseFits, sectionPhaseOf, SECTION_PHASE_KEYS, sheetPhaseOf, sourcePhases, sourceRatings, SOURCE_PHASE_SKIP } from "./config-bot.mjs";
// Hàm thêm ở soát #1387 lần 3 lấy qua namespace: tệp vẫn nạp được trên đầu cũ (6aae4c87) để test L1 / L2 đỏ theo hành vi.
import * as CB from "./config-bot.mjs";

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

test("tờ dải ghi cả hai số pha (leroy-somer-fuzhou 1015 TAL 040): THD / ổn định điện áp theo đề mục trang; đặc tính khung không mang số pha", () => {
  // "TAL 040 - Three-phase 10 to 20 kVA …" ↔ "TAL 040 - Dedicated single-phase 10.5 to 16 kVA …"
  assert.equal(sheetPhaseOf("leroy-somer-fuzhou", 1015), null);
  assert.equal(sectionPhaseOf("leroy-somer-fuzhou", 1015, "| Voltage regulation (**) | ± 1 % | ± 0.5 %"), 3);
  assert.equal(sectionPhaseOf("leroy-somer-fuzhou", 1015, "| Voltage regulation (*) | ± 1 %"), 1);       // phần một pha, AVR R121
  assert.equal(sectionPhaseOf("leroy-somer-fuzhou", 1015, "| Total Harmonic Distortion THD (***) in no-load | < 3.5 %"), 3);
  assert.equal(sectionPhaseOf("leroy-somer-fuzhou", 1015, "| Insulation class | H"), 1);                 // dòng của phần một pha, nhưng khoá insul không theo đề mục (bên dưới)
  assert.equal(sectionPhaseOf("leroy-somer-fuzhou", 1004, "| Voltage regulation (*) | ± 0.8 % | ± 0.5"), null);   // đề mục không ghi pha
  assert.ok(SECTION_PHASE_KEYS.has("thd") && SECTION_PHASE_KEYS.has("vreg") && !SECTION_PHASE_KEYS.has("insul"));
  // Fact thật: đặc tính khung không mang số pha; thd mang 3; vreg phần một pha mang 1.
  // NCC chào model TAL 040 / 042 / 044 (model chỉ có trong tờ hãng thì không có trong danh mục): mọi hồ sơ có chữ "TAL 04".
  const dir = new URL("./cn/", import.meta.url), ids = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && /TAL\s?0?4[024]/.test(fs.readFileSync(new URL(f, dir), "utf8"))).map((f) => f.slice(0, -5));
  const list = ids.map(real), cat = C.build(list), facts = modelFacts(cat, list);
  const all = [...facts].filter(([k]) => k.startsWith("alternator:")).flatMap(([, v]) => v).filter((f) => f.supplierId === "leroy-somer-fuzhou" && [1015, 1016, 1017].includes(f.n));
  assert.ok(all.length > 0, "có fact từ tờ 1015–1017");
  assert.ok(all.filter((f) => ["insul", "ip", "excit", "overspeed"].includes(f.key)).every((f) => !f.phase), "đặc tính khung không mang số pha");
  assert.ok(all.filter((f) => f.key === "thd").every((f) => f.phase === 3));
  // Khoa chốt 09/12: THD / điều chỉnh áp chỉ cho tổ máy 3 pha — vreg phần "Dedicated single-phase" (R121 ± 1 %) bỏ (soát #1387 lần 3 L2b).
  assert.ok(all.filter((f) => f.key === "vreg").every((f) => f.phase === 3) && all.some((f) => f.key === "vreg"));
  assert.ok(!all.some((f) => f.key === "vreg" && f.line === "| Voltage regulation (*) | ± 1 %"));
  // Đề mục không ghi pha (1004 TAL-A46, 1010, 1018; kwise 1002): THD / vreg vẫn chỉ cho tổ máy 3 pha (L2a).
  const rtl = sourceRatings([real("leroy-somer-fuzhou")]);
  assert.ok([...rtl.attr.values()].flat().filter((a) => a.supplierId === "leroy-somer-fuzhou" && a.key === "vreg").every((a) => a.phase === 3));
  assert.equal(typeof CB.configPhaseOf, "function");
  assert.equal(CB.configPhaseOf("leroy-somer-fuzhou", 1004, "vreg", "| Voltage regulation (*) | ± 0.8 % | ± 0.5"), 3);
  assert.equal(CB.configPhaseOf("kwise-generator", 1002, "thd", "| THD | 2.5%"), 3);
  assert.equal(CB.configPhaseOf("leroy-somer-fuzhou", 1015, "vreg", "| Voltage regulation (*) | ± 1 %"), "drop");
  assert.equal(CB.configPhaseOf("leroy-somer-fuzhou", 1004, "insul", "| Insulation class | H"), null);   // đặc tính khung: mọi tổ máy
});

// Soát #1387 lần 3 L2a: tờ ghi cả hai số pha mà đề mục không ghi pha — leroy-somer-fuzhou 1004 (TAL-A46), 1010 (LSA 46.3),
// 1018 (TAL 046, "| Phase | 3 ph. | 1 ph. …") và kwise-generator 1002 ("| Phase | 3-Phases | 3-Phases | 1-Phase"): 30 fact THD / vreg
// và 18 thuộc tính vreg lsSheetAttrs từng mang phase null (= dùng cho MỌI tổ máy, kể cả một pha). Khoa chốt 09/12: chỉ tổ máy 3 pha.
test("tờ ghi cả hai số pha, đề mục không ghi pha (LS 1004 / 1010 / 1018, kwise 1002): THD / vreg chỉ cho tổ máy 3 pha", () => {
  const dir = new URL("./cn/", import.meta.url);
  const ids = fs.readdirSync(dir).filter((f) => f.endsWith(".json") && (/TAL\s?-?A?\s?0?46|LSA\s?46\.3|KAL\s?184/i.test(fs.readFileSync(new URL(f, dir), "utf8")) || ["kwise-generator.json", "leroy-somer-fuzhou.json"].includes(f))).map((f) => f.slice(0, -5));
  const list = ids.map(real), facts = modelFacts(C.build(list), list);
  const mine = (f) => (f.supplierId === "leroy-somer-fuzhou" && [1004, 1010, 1018].includes(f.n)) || (f.supplierId === "kwise-generator" && f.n === 1002);
  const fx = [...facts].filter(([k]) => k.startsWith("alternator:")).flatMap(([, v]) => v).filter((f) => mine(f) && ["thd", "vreg"].includes(f.key));
  // 32 từ catalogue-tiep (#1793): saonon chào LSA46.3M7 / M8 nên dòng vreg của LS 1010 gắn thêm cho hai model đó (phase 3)
  assert.equal(fx.length, 32, "32 fact THD / vreg của bốn tờ");
  assert.deepEqual(fx.filter((f) => f.phase !== 3).map((f) => `${f.supplierId} ${f.n} ${f.key} ${f.line}`), []);
  assert.ok(fx.every((f) => !phaseFits(f, 1) && phaseFits(f, 3)), "không dùng cho tổ máy một pha");
  const at = [...sourceRatings([real("leroy-somer-fuzhou")]).attr.values()].flat().filter((a) => mine(a) && a.key === "vreg");
  assert.equal(at.length, 18, "18 thuộc tính vreg lsSheetAttrs");
  assert.ok(at.every((a) => a.phase === 3));
});

// Soát #1387 lần 3 L1: altFit / makerAltFix / makerAlts (contKva) từng lấy CỘT BA PHA cho gói một pha — yêu cầu 1 pha 12 kVA,
// 50 Hz, cấp H: TALA40C cột 1 ph. liên tục 7 kVA mà altFit trả "ok", 13 kVA (cột 3 pha); TAL040D 10,5 → "ok" 15; TAL042C 19 → 32.
test("altFit: gói MỘT pha so cột \"1 ph.\" của tờ hãng (TALA40C 7 kVA < 12 kVA → below), gói ba pha vẫn cột ba pha", () => {
  const rt = sourceRatings([real("leroy-somer-fuzhou")]);
  const need1 = altNeedOf([], { cap: { value: 12, unit: "kVA" }, hsmtText: "Chương V. Yêu cầu kỹ thuật\nMáy phát điện 12 kVA, 1 pha, 230 V, 50 Hz" });
  const need3 = altNeedOf([], { cap: { value: 12, unit: "kVA" }, hsmtText: "Chương V. Yêu cầu kỹ thuật\nMáy phát điện 12 kVA, 3 pha, 400 V, 50 Hz" });
  const one = Object.fromEntries(["TALA40C", "TAL040D", "TAL042C"].map((m) => [m, altFit(rt, need1, m)]));
  assert.deepEqual(Object.fromEntries(Object.entries(one).map(([m, f]) => [m, [f.state, f.max]])), { TALA40C: ["below", 7], TAL040D: ["below", 10.5], TAL042C: ["ok", 19] });
  assert.ok(Object.values(one).every((f) => /1 pha/.test(f.col.label)));
  const three = altFit(rt, need3, "TALA40C");
  assert.deepEqual([three.state, three.max], ["ok", 13]);
  assert.match(three.col.label, /3 pha/);
});

test("altColumns: tổ máy MỘT pha lấy cột \"1 ph.\" của tờ, tổ máy ba pha lấy cột ba pha", () => {
  const rt = sourceRatings([real("leroy-somer-fuzhou")]);
  const key = [...rt.alt.keys()].find((k) => { const l = rt.alt.get(k); return l.some((x) => x.phase === 1 && x.hz === 50 && x.duty === "Cont.") && l.some((x) => x.phase === 3 && x.hz === 50 && x.duty === "Cont."); });
  assert.ok(key, "có model định mức cả 3 lẫn 1 pha");
  const l = rt.alt.get(key), three = altColumns(l, { hz: 50 }), one = altColumns(l, { hz: 50, phase: 1 });
  assert.ok(three && one, key);
  assert.ok(one.kVA.max < three.kVA.max, `${key}: 1 pha ${one.kVA.max} < 3 pha ${three.kVA.max}`);
  // contKva (altFit / makerAltFix / makerAlts, soát #1387 lần 3 L1): gói 1 pha (altNeedOf.phase) lấy cột "1 ph."
  const need1 = altNeedOf([], { cap: { value: 10, unit: "kVA" }, hsmtText: "Chương V. Yêu cầu kỹ thuật\nMáy phát điện 10 kVA, 1 pha, 230 V, 50 Hz" });
  const need3 = altNeedOf([], { cap: { value: 10, unit: "kVA" }, hsmtText: "Chương V. Yêu cầu kỹ thuật\nMáy phát điện 10 kVA, 3 pha, 400 V, 50 Hz" });
  assert.equal(need1.phase, 1);
  assert.equal(need3.phase, 3);
  const c1 = CB.contKva(l, need1), c3 = CB.contKva(l, need3);
  assert.ok(c1 && c3, key);
  assert.ok(c1.max < c3.max && /1 pha/.test(c1.label) && /3 pha/.test(c3.label), `${key}: ${c1.label} ${c1.max} / ${c3.label} ${c3.max}`);
});

test("phaseFits: tờ một pha chỉ cho tổ máy một pha; tờ ba pha không cho tổ máy một pha; chưa rõ số pha thì bỏ tờ một pha", () => {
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
