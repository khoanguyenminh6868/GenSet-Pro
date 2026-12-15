// node --test suppliers/sua-3-nhan-thong-so.test.mjs — ba nhãn Khoa duyệt 12/12/2026 (sua-3-nhan-thong-so; câu 1-3 của nghiem-thu/them-truong-chuan.md
// nhánh dieu-phoi). Bộ đọc: web/catalog.js PLAIN_COOL_AIR / ALT_FAN_AIR (câu 1), HEADING_KEYS (câu 2), mẫu `vAdjust` của NEW_SPECS (câu 3).
// Ca lấy dòng thật của suppliers/cn và mở lại tệp nguồn suppliers/sources/<id>/<n>.md; ca âm dựng từ chính các dòng đó (đổi NCC / số nguồn / bỏ dòng).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const { sheetFacts } = await import(pathToFileURL(path.join(ROOT, "suppliers", "config-bot.mjs")).href);
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "suppliers", "sources", id, `${n}.md`), "utf8");
// Mọi thông số (khoá, nhãn, giá trị) của các bản ghi một bảng.
const specsOf = (s, n) => CAT.fromSupplier(s).filter((o) => o.n === n).flatMap((o) => o.specs.map((x) => ({ kind: o.kind, model: o.model, ...x })));
const only = (s, n) => ({ ...s, specTables: s.specTables.filter((t) => t.n === n) });

test("câu 1: 'Cooling Air Flow' trơn → coolAir (động cơ) chỉ khi cùng bảng có dòng 'Alternator fan air flow'", () => {
  const s = sup("himoinsa");
  const t = s.specTables.find((x) => x.n === 101);
  // Nguồn: "- NECESSARY AMOUNT OF AIR." / "Cooling Air Flow: 0,8 m3/s" / "Alternator fan air flow: 0,177 m3/s".
  assert.match(src("himoinsa", 101), /NECESSARY AMOUNT OF AIR\.\nIntake air flow: 88,7 m3\/h\nCooling Air Flow: 0,8 m3\/s\nAlternator fan air flow: 0,177 m3\/s/);
  assert.ok(t.rows.includes("Alternator fan air flow: 0,177 m3/s"));
  const sp = specsOf(s, 101);
  const cool = sp.filter((x) => x.key === "coolAir");
  assert.ok(cool.length >= 1);
  for (const x of cool) assert.deepEqual([x.label, x.value], ["Cooling Air Flow", "0,8 m3/s"]);
  // Gió làm mát đầu phát (airflow) nay là dòng riêng "Alternator fan air flow" (lượt 2 câu 1, Khoa duyệt 12/12/2026), không còn là "Cooling Air Flow".
  const alt = sp.filter((x) => x.key === "airflow");
  assert.ok(alt.length >= 1);
  for (const x of alt) assert.deepEqual([x.label, x.value], ["Alternator fan air flow", "0,177 m3/s"]);
  const ra = SN.normalizeRecord({ specs: [alt[0]] })[0];
  assert.equal(ra.num, 0.177);
  assert.match(ra.unit, /m3\/s|m³\/s/);
  // 5 đầu phát mất fact gió ở lượt 1 nay có số của chính dòng gió đầu phát (S0L1L1, S0L1P1, PI044H, S0L2F1, S1L2J1).
  const recs = [...CAT.fromSupplier(sup("himoinsa")), ...CAT.fromSupplier(sup("himoinsa-china"))].filter((o) => o.kind === "alternator");
  for (const m of ["S0L1L1", "S0L1P1", "PI044H", "S0L2F1", "S1L2J1"]) {
    const a = recs.filter((o) => CAT.keyOf(o.model) === m).flatMap((o) => o.specs.filter((x) => x.key === "airflow"));
    assert.ok(a.length >= 1, m);
    for (const x of a) assert.equal(x.label, "Alternator fan air flow", m);
  }
  const r = SN.normalizeRecord({ specs: [cool[0]] })[0];
  assert.equal(r.unit, "m³/s");
  assert.equal(r.num, 0.8);
  // himoinsa-china cùng mẫu.
  const c = specsOf(sup("himoinsa-china"), 101);
  assert.ok(c.some((x) => x.key === "coolAir" && x.value === "0,8 m3/s"));
  assert.ok(c.filter((x) => x.key === "airflow").every((x) => x.label === "Alternator fan air flow" && x.value === "0,105 m3/s"));
});

test("câu 1 (âm): bảng KHÔNG có dòng 'Alternator fan air flow' giữ airflow như cũ; nhãn 'Cooling Air Flow 60 Hz' (teksan) giữ airflow", () => {
  // himoinsa-china n132: nguồn chỉ có "Cooling Air Flow: 0,175 m3/s" dưới "NECESSARY AMOUNT OF AIR", không có dòng gió đầu phát.
  // Từ kachai-gio-ket (Khoa 12/12/2026) n132 / n142 / n143 là ngoại lệ TƯỜNG MINH → coolAir; ca âm: cùng bảng ở số n khác giữ airflow.
  assert.doesNotMatch(src("himoinsa-china", 132), /Alternator fan air flow/i);
  const sp = specsOf(sup("himoinsa-china"), 132);
  assert.ok(sp.some((x) => x.key === "coolAir" && x.label === "Cooling Air Flow" && x.value === "0,175 m3/s"));
  assert.ok(!sp.some((x) => x.key === "airflow"));
  const hc = sup("himoinsa-china"), t132 = hc.specTables.find((t) => t.n === 132);
  const sp0 = specsOf({ ...hc, specTables: [{ ...t132, n: 998 }] }, 998);
  assert.ok(sp0.some((x) => x.key === "airflow" && x.label === "Cooling Air Flow" && x.value === "0,175 m3/s"));
  assert.ok(!sp0.some((x) => x.key === "coolAir"));
  // Bỏ dòng "Alternator fan air flow" khỏi bảng himoinsa n101 → về y cũ (airflow).
  const s = only(sup("himoinsa"), 101);
  s.specTables = s.specTables.map((t) => ({ ...t, rows: t.rows.filter((l) => !/^Alternator fan air flow/i.test(l)) }));
  const sp2 = specsOf(s, 101);
  assert.ok(sp2.some((x) => x.key === "airflow" && x.value === "0,8 m3/s"));
  assert.ok(!sp2.some((x) => x.key === "coolAir"));
  // Nhãn không trơn: khoá theo nhãn như cũ.
  assert.equal(CAT.specKey("Cooling Air Flow 60 Hz"), "airflow");
  assert.equal(CAT.specKey("Cooling Air Flow"), "airflow");
  // hipower: bảng có dòng gió đầu phát; từ gio-scfm-teksan (Khoa duyệt 12/12/2026) ô scfm đọc được → coolAir + airflow theo cùng luật này.
  assert.ok(sup("hipower").specTables.find((t) => t.n === 102).rows.includes("Alternator fan air flow: 2,839 scfm"));
  const h = specsOf(sup("hipower"), 102);
  assert.ok(h.some((x) => x.key === "coolAir" && x.value === "28,393 scfm") && h.some((x) => x.key === "airflow" && x.value === "2,839 scfm"));
});

test("câu 2: westinpower 'Engine air flow' dưới đề mục 'Air intake' → intakeAir; mọi n của ngoại lệ có đề mục đó ngay trên trong tệp nguồn", () => {
  const s = sup("westinpower");
  const rule = { from: 1001, to: 1151 }; // (n1151 TB44L: PDF đợt 1a 13/12/2026, cùng mẫu tờ)
  let seen = 0;
  for (const f of fs.readdirSync(path.join(ROOT, "suppliers", "sources", "westinpower"))) {
    const n = Number(f.replace(/\.md$/, ""));
    const lines = src("westinpower", n).split(/\r?\n/);
    for (const [i, l] of lines.entries()) {
      if (!/^\|\s*Engine air flow\s*\|/i.test(l)) continue;
      assert.ok(n >= rule.from && n <= rule.to, `n${n} ngoài dải ngoại lệ`);
      const prev = lines.slice(0, i).reverse().find((x) => x.trim());
      assert.equal(prev.trim(), "Air intake", `n${n}: dòng trên "Engine air flow"`);
      seen++;
    }
  }
  // 151 trước khi bỏ 85 bảng tờ bản L / Z (westinpower T → L → Z, Khoa duyệt 13/12/2026) → 66; westinpower-tan-so (14/12/2026):
  // bỏ 1127.md / 1129.md (bảng tờ cũ TP220ZS / TP220LS đã bỏ theo T → L → Z còn sót tệp), thêm 1054.md (TP1650LS 127/220 V) → 65;
  // sua-nho-1412-b (Khoa duyệt 14/12/2026): bỏ bảng tờ cũ n1118 TP220TS + 1118.md → 64.
  assert.equal(seen, 64);
  // Bảng nhãn (n1001) và bảng dọc (n1117).
  assert.ok(specsOf(s, 1001).some((x) => x.kind === "engine" && x.key === "intakeAir" && x.label === "Engine air flow" && x.value === "175L/min"));
  assert.ok(specsOf(s, 1117).some((x) => x.kind === "engine" && x.key === "intakeAir" && x.value === "13.2L/min"));
  // Lượt 2 câu 2: ô "L/min" mang `unitDoubt` → "chưa đọc được: đơn vị nghi sai ở nguồn" (không số, không quy đổi), chữ nguồn giữ ở raw.
  const lmin = specsOf(s, 1001).find((x) => x.key === "intakeAir");
  assert.ok(lmin.unitDoubt);
  const r = SN.normalizeRecord({ specs: [lmin] })[0];
  assert.equal(r.num, undefined);
  assert.equal(r.unit, null);
  assert.deepEqual(r.missing, ["unitDoubt"]);
  assert.equal(r.cond.unitWritten, "L/min");
  assert.equal(r.raw.value, "175L/min");
  // Âm: ô m³/min, m³/s của westinpower đọc như thường.
  const m3 = CAT.fromSupplier(s).flatMap((o) => o.specs).filter((x) => x.key === "intakeAir" && /m\s*[3³]/i.test(x.value));
  assert.equal(m3.length, 31); // (63 trước khi bỏ bảng tờ bản L / Z: westinpower T → L → Z, Khoa duyệt 13/12/2026)
  for (const x of m3) assert.ok(!x.unitDoubt, x.value);
  const r3 = SN.normalizeRecord({ specs: [{ key: "intakeAir", label: "Engine air flow", value: "2.6 m3/s" }] })[0];
  assert.equal(r3.num, 2.6);
  // Âm: "L/min" của khoá / NCC khác không bị đánh dấu.
  assert.equal(SN.normalizeRecord({ specs: [{ key: "intakeAir", label: "Engine air flow", value: "175L/min" }] })[0].num, 175);
  const lmAll = CAT.fromSupplier(s).flatMap((o) => o.specs).filter((x) => x.key === "intakeAir" && /l\s*\/\s*min/i.test(x.value));
  assert.equal(lmAll.length, 29); // 79 trước khi bỏ bảng tờ bản L / Z (westinpower T → L → Z, Khoa duyệt 13/12/2026) → 29; + n1054 TP1650LS "133L/min" (westinpower-tan-so) → 30; − n1118 TP220TS (sua-nho-1412-b) → 29
  assert.ok(lmAll.every((x) => x.unitDoubt));
  // Ô cụt "1." (nguồn ngắt dòng "1.\n1.5m3/s") và "NA": không đọc, không đoán.
  assert.match(src("westinpower", 1041), /\| Engine air flow \| 1\.\n1\.5m3\/s/);
  for (const n of [1041, 1059]) assert.ok(!specsOf(s, n).some((x) => x.key === "intakeAir"), `n${n}`);
});

test("câu 2 (âm): không áp cho NCC khác, số nguồn ngoài dải, hay nhãn khác", () => {
  const w = only(sup("westinpower"), 1001);
  const other = { ...w, id: "nha-cung-cap-khac" };
  assert.ok(!specsOf(other, 1001).some((x) => x.key === "intakeAir"));
  const outN = { ...w, specTables: w.specTables.map((t) => ({ ...t, n: 999 })) };
  assert.ok(!specsOf(outN, 999).some((x) => x.key === "intakeAir"));
  assert.equal(CAT.specKey("Engine air flow"), null);
});

test("câu 3: '电压调整范围： Voltage regulation range' (longhong-foshan) → dải chỉnh vAdjust theo chữ Hán; chữ Anh trơn giữ vreg", () => {
  const s = sup("longhong-foshan");
  const rows = s.specTables.filter((t) => t.n >= 2001 && t.n <= 2015).flatMap((t) => t.rows.filter((l) => /电压调整范围/.test(l)));
  assert.equal(rows.length, 15);
  for (const l of rows) assert.equal(l, "| 电压调整范围： Voltage regulation range | ≥5％");
  assert.equal(CAT.specKey("电压调整范围： Voltage regulation range"), "vAdjust");
  const r = SN.normalizeRecord({ specs: [{ key: "vAdjust", label: "电压调整范围： Voltage regulation range", value: "≥5％" }] })[0];
  assert.equal(r.unit, "%");
  assert.equal(r.num, 5);
  assert.equal(r.cond.op, "≥");
  // Tờ tổ máy (config-bot sheetFacts, kiểm alt_vreg): dòng này nay là dải chỉnh, không còn là ổn định điện áp.
  const t = s.specTables.find((x) => x.n === 2001);
  const f = sheetFacts({ supplierId: s.id, n: 2001, tables: [t], quotes: [] }).find((x) => /电压调整范围/.test(x.label));
  assert.equal(f.key, "vAdjust");
  // Âm: nhãn chỉ chữ Anh giữ vreg như cũ (shanhua "| Voltage regulation | (电压整定范围)： | ≥±5%": ô nhãn đầu là "Voltage regulation").
  for (const l of ["Voltage regulation", "Voltage regulation range", "Steady state voltage regulation"]) assert.equal(CAT.specKey(l), "vreg", l);
  assert.notEqual(CAT.specKey("电压波动范围： Voltage fluctuation range:"), "vAdjust"); // dao động, không là dải chỉnh
});

test("lượt 2 câu 3: shanhua '| Voltage regulation | (电压整定范围)： | ≥±5%' → vAdjust theo ô chữ Hán; ô chữ Hán khác giữ y cũ", () => {
  const s = sup("shanhua");
  // Nguồn: 87 dòng, đúng nguyên văn (mở lại tệp nguồn n1001).
  assert.match(src("shanhua", 1001), /\| Voltage regulation \| \(电压整定范围\)： \| ≥±5%/);
  const rows = s.specTables.flatMap((t) => t.rows.filter((l) => /电压整定范围/.test(l)));
  assert.equal(rows.length, 87);
  for (const l of rows) assert.equal(l, "| Voltage regulation | (电压整定范围)： | ≥±5%");
  const sp = specsOf(only(s, 1001), 1001);
  const va = sp.filter((x) => x.key === "vAdjust");
  assert.ok(va.length >= 1);
  for (const x of va) assert.deepEqual([x.label, x.value], ["Voltage regulation", "≥±5%"]);
  const r = SN.normalizeRecord({ specs: [va[0]] })[0];
  assert.equal(r.num, 5);
  assert.equal(r.unit, "%");
  assert.equal(r.cond.op, "≥");
  assert.equal(r.cond.pm, true);
  // vreg của bản ghi vẫn là dòng "电压调整Voltage Regulation | ±5%" như trước.
  assert.ok(sp.some((x) => x.key === "vreg" && x.label === "电压调整Voltage Regulation" && x.value === "±5%"));
  // Tờ (sheetFacts) và modelFacts đọc cùng dòng thành vAdjust.
  const t = s.specTables.find((x) => x.n === 1001 && x.rows.some((l) => /电压整定范围/.test(l)));
  const f = sheetFacts({ supplierId: s.id, n: 1001, tables: [t], quotes: [] }).find((x) => x.label === "Voltage regulation");
  assert.equal(f.key, "vAdjust");
  // Âm: ô chữ Hán là ổn định điện áp ("(稳定电压调整率)：") giữ vreg; ô nhãn đơn "Voltage regulation" giữ vreg.
  assert.equal(CAT.adjustCell("(稳定电压调整率)："), false);
  assert.equal(CAT.adjustCell("(电压整定范围)："), true);
  const g = sheetFacts({ supplierId: s.id, n: 1001, tables: [{ title: "x", rows: ["| Voltage Regulation, Stead State | (稳定电压调整率)： | ≤±1%"] }], quotes: [] })[0];
  assert.equal(g.key, "vreg");
  assert.equal(CAT.specKey("Voltage regulation"), "vreg");
});
