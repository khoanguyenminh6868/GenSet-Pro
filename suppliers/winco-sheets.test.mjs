// node --test suppliers/winco-sheets.test.mjs — tờ thông số tổ máy Winco SP-… (68 tờ, đọc 13/12/2026; web/catalog.js SHEET_PICK.winco,
// SHEET_FORMATS `multi`: một tờ ra nhiều tổ máy / nhiều dòng điện áp). Dòng lấy từ bảng tờ đã lưu trong cn/winco.json (nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "conversions.js")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const { hzOfRow } = await import("./config-bot.mjs");
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "winco.json"), "utf8"));
const FIRST = 1013;
const sheets = S.specTables.filter((t) => t.n >= FIRST && t.n <= 1999);
const notes = [], recs = C.fromSupplier(S, notes).filter((o) => o.n >= FIRST), sets = C.gensetsOf(S).filter((o) => o.n >= FIRST);
const of = (set, volt, ph, kind = "engine") => recs.filter((o) => o.genset === set && o.kind === kind && val(o, "voltage") === volt && val(o, "phase") === `${ph}-PH`);
const val = (o, key) => (o.specs.find((x) => x.key === key) || {}).value;
const source = (n) => fs.readFileSync(path.join(ROOT, "sources", "winco", `${n}.md`), "utf8");

test("mỗi tờ đã lưu đọc lại từ dòng đã giữ ra đúng tên; một URL một tờ; dòng đã giữ có nguyên văn trong tệp nguồn", () => {
  assert.equal(sheets.length, 68);
  const urls = S.sources.filter((s) => s.n >= FIRST).map((s) => s.url);
  assert.equal(new Set(urls).size, urls.length);
  assert.equal(new Set(S.sources.map((s) => s.url)).size, S.sources.length, "URL trùng với nguồn cũ");
  for (const t of sheets) {
    assert.equal(`Datasheet: ${C.sheetPick("winco", t.rows).genset}`, t.title);
    const lines = new Set(source(t.n).split(/\r?\n/).map((l) => l.trim()));
    for (const r of t.rows) assert.ok(lines.has(r), `${t.n}: ${r}`);
  }
});

test("DR100F4: mỗi điện áp / pha giữ W, kVA, A, áp-tô-mát của đúng dòng; động cơ, tiêu hao GAL/HR; đầu phát \"VARIES\" để trống", () => {
  const a = of("DR100F4", "120/240", 1), b = of("DR100F4", "277/480", 3);
  assert.equal(a.length, 1);
  assert.equal(b.length, 1);
  assert.deepEqual(a[0].power, { prime: { kW: 90, kVA: 90 }, standby: { kW: 100, kVA: 100 } });
  assert.deepEqual(b[0].power, { prime: { kW: 103.5, kVA: 129 }, standby: { kW: 115, kVA: 143 } });
  assert.equal(val(a[0], "pf"), "1.0");
  assert.equal(val(b[0], "pf"), "0.8");
  assert.equal(val(b[0], "breaker"), "175A");
  assert.deepEqual(b[0].specs.filter((x) => x.key === "current").map((x) => x.value), ["155", "172"]);
  assert.equal(b[0].model, "NEF67 TM1X");
  assert.equal(b[0].other, null);
  assert.equal(b[0].freq, 60);
  assert.equal(b[0].fuel, "diesel");
  assert.equal(val(b[0], "fuel"), "7.71");
  assert.equal(b[0].specs.find((x) => x.key === "fuel").unitCell, "GAL/HR");
  assert.ok(!recs.some((o) => o.genset === "DR100F4" && o.kind === "alternator"));
});

test("động cơ đúng cặp nhãn - giá trị ở bốn tờ brief nêu", () => {
  for (const [set, model, make] of [["DR100F4", "NEF67 TM1X", "FPT"], ["DR250F4", "C87TE 1PV", "FPT"], ["DR400V4-XX/1", "TAD1353GE", "Volvo Penta"], ["DR600B4", "6M33G8D2/6", "Baudouin"]]) {
    const r = recs.filter((o) => o.genset === set && o.kind === "engine");
    assert.ok(r.length >= 4, set);
    for (const o of r) { assert.equal(o.model, model); assert.deepEqual(o.makes.map((m) => m.name), [make]); }
  }
  assert.equal(val(of("DR600B4", "277/480", 3)[0], "fuel"), "170"); // cột L/Hr của "Load | Gal/Hr | L/Hr"
});

test("GRP215P4 / GRP310P4 / GRP460P4 \"Derate … for 50Hz\" là hệ số giảm tải: máy 60 Hz, không công suất 50 Hz, dòng giữ nguyên văn", () => {
  for (const [set, pct] of [["GRP215P4", 15], ["GRP310P4", 22], ["GRP460P4", 22]]) {
    const t = sheets.find((x) => x.title === `Datasheet: ${set}`), r = recs.filter((o) => o.n === t.n);
    assert.ok(t.rows.includes(`Derate ${pct}% for 50Hz`), set);
    assert.ok(r.length >= 4, set);
    for (const o of r) {
      assert.equal(o.freq, 60, set);
      assert.equal(hzOfRow(o), 60, set);
      assert.equal(o.power, null, set);
      assert.equal(o.fuel, "gas");
    }
    // Không có dòng "FREQUENCY | 60 HZ" thì để trống, không lấy 50 từ dòng Derate.
    assert.equal(C.sheetPick("winco", t.rows.filter((l) => !/FREQUENCY/.test(l))).freq, null);
  }
});

test("máy khí: LP khác NG thì không đọc công suất (note), LP = NG (PSS21F4, PSS40R4) thì đọc mức rated; không đọc tiêu hao", () => {
  const [x] = of("PSS30F4", "277/480", 3);
  assert.equal(x.power, null);
  assert.ok(notes.some((q) => q.n === x.n && /LP khác NG/.test(q.reason)));
  assert.deepEqual(of("PSS21F4", "277/480", 3)[0].power, { rated: { kW: 24, kVA: 30 } });
  assert.deepEqual(sets.find((o) => o.model === "PSS40R4" && val(o, "voltage") === "120/208").power, { rated: { kW: 40, kVA: 50 } });
  assert.ok(![...recs, ...sets].some((o) => o.fuel === "gas" && o.specs.some((s) => /^fuel/.test(s.key))));
});

test("PTO không có động cơ: mỗi tên model lấy đúng dòng của nó, CONTINUOUS là rated, số nằm ở dòng dưới vẫn đúng", () => {
  assert.ok(!recs.some((o) => /PTO/.test(o.genset) && o.kind === "engine"));
  const r = (set) => recs.filter((o) => o.genset === set);
  assert.equal(r("27PTOC4-03").length, 1);
  assert.deepEqual(r("27PTOC4-03")[0].power, { standby: { kW: 27.6 }, rated: { kW: 23.5 } });
  assert.equal(r("27PTOC4-03")[0].model, "S0L2-U1");
  assert.deepEqual(r("35PTOC4-18")[0].power, { standby: { kW: 36 }, rated: { kW: 30.6 } });
  assert.equal(r("35PTOC4-18")[0].model, "S1L2-J1");
  assert.equal(val(r("35PTOC4-18")[0], "breaker"), "50A, 480V");
  const w = sets.filter((o) => o.model === "W85PTOS-3"); // đầu phát "VARIES": chỉ là tổ máy
  assert.equal(w.length, 1);
  assert.deepEqual(w[0].power, { standby: { kW: 85 }, rated: { kW: 65 } });
});

test("tờ nhiều biến thể: mã điện áp -03 / -04 / -17 / -18 chỉ nhận dòng của nó, STARTING WATTS không đọc", () => {
  for (const [set, volt, ph, brk] of [["EC22000VE-03/B", "120/240", 1, "80A"], ["EC22000VE-04/B", "120/208", 3, "60A"], ["EC22000VE-18/B", "277/480", 3, "30A"]]) {
    const r = recs.filter((o) => o.genset === set && o.kind === "engine");
    assert.equal(r.length, 1, set);
    assert.equal(val(r[0], "voltage"), volt);
    assert.equal(val(r[0], "phase"), `${ph}-PH`);
    assert.equal(val(r[0], "breaker"), brk);
    assert.deepEqual(r[0].power, { rated: { kW: 19 } }); // "22,000" là STARTING WATTS
  }
  assert.equal(val(recs.find((o) => o.genset === "WL12000HE-17/A"), "voltage"), "132/230");
  // EC25000VE: tờ chỉ in tên -03/A; dòng "(1)" và ba dòng 3 pha không có tên in trên tờ: ghi note, không gán.
  const e = recs.filter((o) => /^EC25000VE/.test(o.genset));
  assert.deepEqual([...new Set(e.map((o) => o.line))].length, 1);
  assert.deepEqual(e[0].power, { rated: { kW: 20 } });
  assert.equal(notes.filter((q) => q.n === e[0].n && /không có tên tổ máy riêng/.test(q.reason)).length, 4);
});

test("tờ tự mâu thuẫn: để trống, không sửa (RP50 prime > standby, RP130 kVA ghi theo VA, DR300F4 dung tích); DR20 kVA \"2\": nhận kW, bỏ kVA", () => {
  // WINCO_KVA_TYPO (điều phối 13/12/2026, soát #1609 mục 5): "20,000 | 2 | 60" — W đọc được, kVA gõ sai; dòng điện 60 A khớp 20 kW / 0.8.
  const dr = of("DR20I4", "120/240", 3)[0];
  assert.deepEqual(dr.power, { prime: { kW: 18, kVA: 22.5 }, standby: { kW: 20 } });
  assert.deepEqual(dr.specs.filter((x) => x.key === "current").map((x) => [x.label, x.value]), [["PRIME AMPS", "54"], ["STANDBY AMPS", "60"]]);
  assert.ok(notes.some((q) => q.n === dr.n && /WINCO_KVA_TYPO/.test(q.reason)));
  // Ngoại lệ chỉ đúng một dòng: các dòng khác của DR20I4 giữ kVA, dòng tờ khác lệch kVA vẫn để trống (RP130).
  assert.deepEqual(of("DR20I4", "120/208", 3)[0].power, { prime: { kW: 18, kVA: 22.5 }, standby: { kW: 20, kVA: 25 } });
  assert.equal(notes.filter((q) => /WINCO_KVA_TYPO/.test(q.reason)).length, 1);
  assert.deepEqual(of("RP50F4", "277/480", 3)[0].power, { standby: { kW: 47.5, kVA: 59.375 } });
  assert.equal(val(of("RP50F4", "277/480", 3)[0], "fuel"), undefined);
  assert.deepEqual(of("RP130F4", "277/480", 3)[0].power, { standby: { kW: 110 }, prime: { kW: 100 } });
  const d = of("DR300F4", "277/480", 3)[0];
  for (const k of ["disp", "bore", "cyl"]) assert.equal(val(d, k), undefined);
});

test("ô động cơ chỉ ghi dung tích / họ máy (\"4.3L\", \"22L\", \"61\", \"VANGUARD 61\") không thành model động cơ", () => {
  for (const o of recs.filter((x) => x.kind === "engine")) assert.ok(!/^(?:VANGUARD(?: 61)?|\d+(?:\.\d+)? ?L?(?: INDUSTRIAL)?)$/.test(o.model), `${o.n} ${o.model}`);
});

test("hai tờ khác tổ máy cùng động cơ, cùng dòng định mức không bị gộp làm một", () => {
  for (const set of ["WL22000VE-03/A", "WL22000VE-03/C", "WL12000HE-03/B", "WL12000HE-03/D"]) assert.equal(recs.filter((o) => o.genset === set && o.kind === "engine").length, 1, set);
});

test("bộ điều khiển chỉ theo dòng \"… CONTROLLER\" của tờ, không lấy phụ kiện hoà / màn từ xa", () => {
  const all = new Set([...recs, ...sets].map((o) => val(o, "controller")).filter(Boolean));
  assert.deepEqual([...all].sort(), ["BASLER DGC 2020HD", "DSE 3110", "DSE 7310", "DSE 7310 MKII", "DSE7320 MKII"]);
});

test("đầu phát dùng cho cả máy diesel lẫn máy khí (UCI224F1L, UCI274F, UCDI274K): bản ghi đầu phát ở tờ diesel không ghi nhiên liệu, động cơ vẫn diesel", () => {
  for (const [set, code] of [["RP50F4", "UCI224F1L"], ["RP130F4", "UCI274F"], ["RP210F4", "UCDI274K"]]) {
    const r = recs.filter((o) => o.genset === set), a = r.filter((o) => o.kind === "alternator"), e = r.filter((o) => o.kind === "engine");
    assert.ok(a.length >= 3 && e.length >= 3, set);
    for (const o of a) { assert.equal(o.model, code); assert.equal(o.fuel, undefined, set); }
    for (const o of e) assert.equal(o.fuel, "diesel", set);
  }
  assert.ok(recs.some((o) => o.genset === "RP415F4" && o.kind === "alternator" && o.fuel === "diesel"));
});

test("WINCO_SPEC_SKIP: tỉ số nén n1021 (NEF67TE2PV, một nguồn), n1027 / n1028 (TAD1641GE / 1642GE, nguồn mâu thuẫn) không nạp; dòng tờ và tệp nguồn giữ nguyên", () => {
  // Điều phối 13/12/2026 theo soát #1609 (câu a / c chờ Khoa chốt): danh sách tường minh, không nới luật chung.
  for (const [n, engine, line] of [[1021, "NEF67 TE2PV", "| COMPRESSION RATIO | 16.5:1"], [1027, "TAD1641GE", "| COMPRESSION RATIO | 17.0:1"], [1028, "TAD1642GE", "| COMPRESSION RATIO | 17.0:1"]]) {
    const t = sheets.find((x) => x.n === n), r = recs.filter((o) => o.n === n);
    assert.ok(t.rows.includes(line), `${n}: dòng tờ vẫn giữ`);
    assert.ok(source(n).split(/\r?\n/).includes(line), `${n}: tệp nguồn giữ nguyên`);
    assert.equal(C.sheetPick("winco", t.rows).specs.find((x) => x.key === "compr").value, line.split(" | ")[1], `${n}: bộ đọc vẫn đọc được`);
    assert.ok(r.some((o) => o.kind === "engine" && o.model === engine), `${n}: ${engine}`);
    for (const o of r) assert.equal(val(o, "compr"), undefined, `${n} ${o.kind} ${o.model}`);
    // Các ô khác của tờ vẫn nạp (dung tích, xi lanh, bore).
    assert.ok(r.some((o) => o.kind === "engine" && val(o, "cyl") && val(o, "bore")), `${n}: ô khác giữ`);
    assert.equal(notes.filter((q) => q.n === n && /WINCO_SPEC_SKIP/.test(q.reason)).length, 1, `${n}: ghi note`);
  }
  // Chỉ ba tờ đó: tờ Winco khác vẫn nạp tỉ số nén (NEF67 TM1X 17.5:1 ở n1019 / n1020).
  const withCompr = new Set(recs.filter((o) => val(o, "compr")).map((o) => o.n));
  for (const n of [1021, 1027, 1028]) assert.ok(!withCompr.has(n));
  assert.ok(withCompr.has(1019) && withCompr.has(1020));
  assert.equal(notes.filter((q) => /WINCO_SPEC_SKIP/.test(q.reason)).length, 3);
});

test("nhiên liệu theo chữ tờ: W6010KE / EC6010KE ghi \"Kohler Industrial Diesel Engine\" → diesel; Honda GX / iGX / Vanguard → xăng theo danh sách Khoa 13/12/2026", () => {
  for (const n of [1066, 1076]) {
    const t = sheets.find((x) => x.n === n), r = recs.filter((o) => o.n === n);
    assert.ok(t.rows.includes("Kohler Industrial Diesel Engine"), `${n}: dòng tờ được giữ`);
    assert.ok(r.length >= 1, `${n}`);
    for (const o of r) { assert.equal(o.model, "KD440"); assert.equal(o.fuel, "diesel"); assert.equal(o.fuelFrom, "A"); assert.equal(o.fuelWhy, 'tờ ghi "Kohler Industrial Diesel Engine"'); }
  }
  // Dòng "Isuzu Industrial Engine" (không chữ diesel) không gắn gì. Honda GX / iGX và Vanguard (Khoa duyệt 13/12/2026, nghiem-thu/winco.md
  // câu 6, soat-1609-lan-2.md câu (b)): xăng mức K theo danh sách tường minh WINCO_GASOLINE (số tờ + dòng ENGINE BRAND / MODEL nguyên văn).
  // Máy khí PSS dùng Vanguard ghi cột LP | NG: "gas" theo tờ. CRX1000, Baudouin DR600B4 và máy PTO: tờ không ghi, để trống.
  const GAS_N = [1063, 1064, 1065, 1067, 1068, 1069, 1070, 1071, 1072, 1073, 1074, 1075, 1077, 1078, 1079];
  for (const n of GAS_N) {
    const t = sheets.find((x) => x.n === n), r = [...recs, ...sets].filter((o) => o.n === n);
    assert.ok(t.rows.some((l) => /^\| ENGINE MODEL \| (?:i?GX\d|VANGUARD|61$)/.test(l)), `${n}: dòng động cơ của tờ`);
    assert.ok(!t.rows.some((l) => /DIESEL|\| LP\b|\bNG\b/.test(l)), `${n}: tờ không ghi diesel / LP / NG`);
    assert.ok(r.length >= 1, `${n}`);
    for (const o of r) { assert.equal(o.fuel, "gasoline", `${n} ${o.kind} ${o.model}`); assert.equal(o.fuelFrom, "K"); assert.match(o.fuelWhy, /Khoa 13\/12\/2026/); }
  }
  const got = [...recs, ...sets].filter((o) => o.fuel === "gasoline");
  assert.deepEqual([...new Set(got.map((o) => o.n))].sort(), GAS_N.slice().sort());
  for (const o of [...recs, ...sets].filter((x) => [1030, 1080, 1045, 1046, 1047, 1048, 1049, 1050, 1051, 1052, 1053].includes(x.n))) assert.equal(o.fuel, undefined, `${o.n} ${o.model}`);
  // Hai tờ máy khí Vanguard giữ "gas".
  for (const n of [1035, 1036]) for (const o of recs.filter((x) => x.n === n)) assert.equal(o.fuel, "gas");
});
