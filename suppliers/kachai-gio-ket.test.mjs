// node --test suppliers/kachai-gio-ket.test.mjs — hai việc Khoa quyết 12/12/2026 (kachai-gio-ket):
// (1) kachai-hangzhou n2005 SPI/U24M: khối lượng bản VỎ "10000" → 1000 kg (nguồn gõ thừa số 0), ngoại lệ tường minh kiểu fixspec cho
//     đúng một dòng; bản trần 750 giữ; luật chung của fixspec không đổi.
// (2) himoinsa-china n132 / n142 / n143 chỉ có "Cooling Air Flow" trơn: gió két (coolAir), như các bảng himoinsa còn lại; NCC khác không đổi.
// Dòng thật của suppliers/cn và tệp nguồn suppliers/sources.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const { withEnc } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "suppliers", "sources", id, `${n}.md`), "utf8");
const LINE = "| SPI/U24M | 30 | 33 | 24 | 26 | 1103A-33G | M | K184E | S0L2-P1 | 1730x900x1190 | 750 | 2280*950*1250 | 10000";
const only = (s, n) => ({ ...s, specTables: s.specTables.filter((t) => t.n === n) });
const spiRecs = (s) => CAT.fromSupplier(only(s, 2005)).filter((o) => o.genset === "SPI/U24M");
const encW = (o) => (o.encSpecs || []).filter((x) => x.key === "weight").map((x) => `${x.build}=${x.value}`).sort();

test("kachai n2005: nguồn ghi đúng dòng SPI/U24M với ô cuối 10000", () => {
  const t = sup("kachai-hangzhou").specTables.find((x) => x.n === 2005);
  assert.ok(t.rows.includes(LINE));
  assert.match(src("kachai-hangzhou", 2005), /SPI\/U24M \| 30 \| 33 \| 24 \| 26 \| 1103A-33G \| M \| K184E \| S0L2-P1 \| 1730x900x1190 \| 750 \| 2280\*950\*1250 \| 10000/);
});

test("kachai n2005 SPI/U24M: bản vỏ 10000 → 1000 ở cả bản ghi động cơ lẫn đầu phát; bản trần 750 và `specs` giữ", () => {
  const r = spiRecs(sup("kachai-hangzhou"));
  assert.deepEqual(r.map((o) => o.kind).sort(), ["alternator", "engine"]);
  for (const o of r) {
    assert.deepEqual(o.specs.filter((x) => x.key === "weight").map((x) => x.value), ["750"], "specs: một khối lượng như cũ");
    assert.deepEqual(encW(o), ["enclosed=1000", "open=750"]);
    const f = o.encSpecs.find((x) => x.key === "weight" && x.build === "enclosed");
    assert.deepEqual([f.fixed.from, f.fixed.why.includes("Khoa 12/12/2026"), /căn cứ NCC khác/.test(f.fixed.why)], ["10000", true, true]);
    // spec-norm / bản chuẩn đọc specs + encSpecs: khối lượng vỏ 1000, trần 750.
    const t = sup("kachai-hangzhou").specTables.find((x) => x.n === 2005);
    const w = SN.normalizeRecord(withEnc(o), t.rows).filter((n) => n.key === "weight").map((n) => `${n.cond?.enclosure || "?"}=${n.raw.value}`).sort();
    assert.deepEqual(w, ["enclosed=1000", "open=750"]);
  }
});

test("kachai n2005: chỉ SPI/U24M đổi — mọi dòng khác của bảng giữ y cũ (so với bản đọc khi bỏ ngoại lệ)", () => {
  const s = sup("kachai-hangzhou");
  const now = CAT.fromSupplier(only(s, 2005));
  // Bản "không có ngoại lệ": đổi chữ dòng SPI/U24M trong bảng để khớp dòng ngoại lệ không còn.
  const t = s.specTables.find((x) => x.n === 2005);
  const s0 = { ...s, specTables: [{ ...t, rows: t.rows.map((l) => (l === LINE ? l.replace("| 750 |", "|  750 |") : l)) }] };
  const before = CAT.fromSupplier(s0).filter((o) => o.n === 2005);
  const key = (o) => JSON.stringify([o.kind, o.model, o.genset, o.line.trim(), o.specs.map((x) => [x.key, x.value]), (o.encSpecs || []).map((x) => [x.key, x.build, x.value])]);
  assert.equal(now.length, before.length);
  const diff = now.map(key).filter((k, i) => k !== key(before[i]));
  assert.equal(diff.length, 2, "đúng hai bản ghi (động cơ + đầu phát) đổi");
  assert.ok(diff.every((k) => k.includes("SPI/U24M")));
  // Dòng trước cũng được dòng ngoại lệ "dòng nguyên văn trim" khớp: ở đây dòng có thêm dấu cách cuối vẫn trim → chỉ cần bảo đảm số bản ghi đổi đúng 2.
});

test("kachai: nguồn đổi chữ dòng (hoặc số khác 10000) thì ngoại lệ không áp — đọc như nguồn", () => {
  const s = sup("kachai-hangzhou");
  const t = s.specTables.find((x) => x.n === 2005);
  const edit = (f) => ({ ...s, specTables: [{ ...t, rows: t.rows.map((l) => (l.startsWith("| SPI/U24M |") ? f(l) : l)) }] });
  const a = CAT.fromSupplier(edit((l) => l.replace(/10000$/, "12000"))).filter((o) => o.n === 2005 && o.genset === "SPI/U24M");
  for (const o of a) assert.deepEqual(encW(o), ["enclosed=12000", "open=750"]);
  const b = CAT.fromSupplier(edit((l) => l.replace("| S0L2-P1 |", "| S0L2-P2 |"))).filter((o) => o.n === 2005 && o.genset === "SPI/U24M");
  for (const o of b) assert.deepEqual(encW(o), ["enclosed=10000", "open=750"]);
});

test("kachai: luật chung của fixspec không đổi — dòng khác cùng NCC có khối lượng vỏ lớn không bị sửa", () => {
  const r = CAT.fromSupplier(only(sup("kachai-hangzhou"), 2005));
  const fixed = r.flatMap((o) => (o.encSpecs || []).filter((x) => x.fixed));
  assert.equal(fixed.length, 2);
  assert.ok(r.every((o) => !(o.fixed || []).length), "không bản ghi nào mang fixed[] (bản trần không đổi)");
});

// ---- Việc 2: himoinsa-china n132 / n142 / n143 ----
const coolKeys = (s, n) => {
  const m = {};
  for (const o of CAT.fromSupplier(only(s, n))) for (const x of o.specs) if (/^cooling air flow$/i.test(x.label)) (m[o.kind] = m[o.kind] || new Set()).add(`${x.key}=${x.value}`);
  return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, [...v]]));
};

test("himoinsa-china n132 / n142 / n143: 'Cooling Air Flow' trơn → coolAir (không còn airflow đầu phát)", () => {
  const s = sup("himoinsa-china");
  for (const [n, v] of [[132, "0,175 m3/s"], [142, "0,693 m3/s"], [143, "0,693 m3/s"]]) {
    const t = s.specTables.find((x) => x.n === n);
    assert.ok(t.rows.includes(`Cooling Air Flow: ${v}`));
    assert.ok(!t.rows.some((l) => /alternator\s*fan\s*air\s*flow/i.test(l)), `n${n}: không có dòng Alternator fan air flow`);
    assert.match(src("himoinsa-china", n), new RegExp(`NECESSARY AMOUNT OF AIR\\.\\nIntake air flow: [^\\n]+\\nCooling Air Flow: ${v}\\n`));
    const k = coolKeys(s, n);
    assert.ok(Object.keys(k).length >= 1);
    for (const list of Object.values(k)) assert.deepEqual(list, [`coolAir=${v}`]);
  }
});

test("himoinsa-china: mọi bảng có dòng Alternator fan air flow vẫn như cũ (coolAir + airflow)", () => {
  const s = sup("himoinsa-china");
  for (const t of s.specTables) {
    if (![101, 130, 134, 144].includes(t.n)) continue;
    const specs = CAT.fromSupplier(only(s, t.n)).flatMap((o) => o.specs).map((x) => x.key);
    assert.ok(specs.includes("coolAir") && specs.includes("airflow"), `n${t.n}`);
  }
});

test("NCC khác cùng nhãn trơn không đổi: bản sao bảng n142 dưới id himoinsa / hipower vẫn đọc 'Cooling Air Flow' là airflow", () => {
  const s = sup("himoinsa-china");
  const t = s.specTables.find((x) => x.n === 142);
  for (const id of ["himoinsa", "other-ncc"]) {
    const copy = { ...s, id, specTables: [t] };
    const k = coolKeys(copy, 142);
    for (const list of Object.values(k)) assert.deepEqual(list, ["airflow=0,693 m3/s"]);
  }
  // Cùng NCC, số n khác (không trong danh sách): y cũ.
  const copy2 = { ...s, specTables: [{ ...t, n: 999 }] };
  for (const list of Object.values(coolKeys(copy2, 999))) assert.deepEqual(list, ["airflow=0,693 m3/s"]);
});

// Khảo sát của PR này (hipower / teksan) đã làm ở gio-scfm-teksan (Khoa duyệt 12/12/2026; test gio-scfm-teksan.test.mjs): nay hipower đọc
// coolAir / airflow scfm, teksan 11 bảng có bản ghi động cơ. Ở đây chỉ giữ ca ngoài danh sách: teksan n152–n154 (máy khí, không số) vẫn 0.
test("hipower / teksan: đã đọc ở gio-scfm-teksan; teksan n152–n154 vẫn không bản ghi", () => {
  const h = sup("hipower"), te = sup("teksan");
  for (const n of [102, 104, 106, 108, 109, 111, 123, 125, 126, 128, 129, 131]) {
    const keys = CAT.fromSupplier(only(h, n)).flatMap((o) => o.specs.map((x) => x.key));
    assert.ok(keys.includes("coolAir") && keys.includes("airflow"), `hipower n${n}`);
  }
  for (const n of [152, 153, 154]) assert.equal(CAT.fromSupplier(only(te, n)).length, 0, `teksan n${n}`);
  for (const n of [115, 122, 123, 131, 132]) assert.equal(CAT.fromSupplier(only(te, n)).length, 1, `teksan n${n}`);
});
