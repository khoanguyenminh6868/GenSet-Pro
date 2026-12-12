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
  // Không còn airflow (đầu phát) từ dòng này; dòng "Alternator fan air flow" giữ y cũ (không vào: trước đó cột đã có airflow của "Cooling Air Flow").
  assert.deepEqual(sp.filter((x) => x.key === "airflow"), []);
  assert.ok(!sp.some((x) => /alternator fan/i.test(x.label)));
  const r = SN.normalizeRecord({ specs: [cool[0]] })[0];
  assert.equal(r.unit, "m³/s");
  assert.equal(r.num, 0.8);
  // himoinsa-china cùng mẫu.
  const c = specsOf(sup("himoinsa-china"), 101);
  assert.ok(c.some((x) => x.key === "coolAir" && x.value === "0,8 m3/s"));
  assert.ok(!c.some((x) => x.key === "airflow"));
});

test("câu 1 (âm): bảng KHÔNG có dòng 'Alternator fan air flow' giữ airflow như cũ; nhãn 'Cooling Air Flow 60 Hz' (teksan) giữ airflow", () => {
  // himoinsa-china n132: nguồn chỉ có "Cooling Air Flow: 0,175 m3/s" dưới "NECESSARY AMOUNT OF AIR", không có dòng gió đầu phát.
  assert.doesNotMatch(src("himoinsa-china", 132), /Alternator fan air flow/i);
  const sp = specsOf(sup("himoinsa-china"), 132);
  assert.ok(sp.some((x) => x.key === "airflow" && x.label === "Cooling Air Flow" && x.value === "0,175 m3/s"));
  assert.ok(!sp.some((x) => x.key === "coolAir"));
  // Bỏ dòng "Alternator fan air flow" khỏi bảng himoinsa n101 → về y cũ (airflow).
  const s = only(sup("himoinsa"), 101);
  s.specTables = s.specTables.map((t) => ({ ...t, rows: t.rows.filter((l) => !/^Alternator fan air flow/i.test(l)) }));
  const sp2 = specsOf(s, 101);
  assert.ok(sp2.some((x) => x.key === "airflow" && x.value === "0,8 m3/s"));
  assert.ok(!sp2.some((x) => x.key === "coolAir"));
  // Nhãn không trơn: khoá theo nhãn như cũ.
  assert.equal(CAT.specKey("Cooling Air Flow 60 Hz"), "airflow");
  assert.equal(CAT.specKey("Cooling Air Flow"), "airflow");
  // hipower: bảng có dòng gió đầu phát nhưng ô "28,393 scfm" không đúng dạng lưu lượng của khoá mới → giữ y cũ (trước và sau đều không đọc).
  const h = specsOf(sup("hipower"), 102);
  assert.ok(!h.some((x) => x.key === "coolAir" || x.key === "airflow"));
});

test("câu 2: westinpower 'Engine air flow' dưới đề mục 'Air intake' → intakeAir; mọi n của ngoại lệ có đề mục đó ngay trên trong tệp nguồn", () => {
  const s = sup("westinpower");
  const rule = { from: 1001, to: 1150 };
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
  assert.equal(seen, 150);
  // Bảng nhãn (n1001) và bảng dọc (n1117).
  assert.ok(specsOf(s, 1001).some((x) => x.kind === "engine" && x.key === "intakeAir" && x.label === "Engine air flow" && x.value === "175L/min"));
  assert.ok(specsOf(s, 1117).some((x) => x.kind === "engine" && x.key === "intakeAir" && x.value === "13.2L/min"));
  const r = SN.normalizeRecord({ specs: [{ key: "intakeAir", label: "Engine air flow", value: "175L/min" }] })[0];
  assert.equal(r.unit, "L/min");
  assert.equal(r.num, 175);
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
