// node --test suppliers/*.test.mjs — doc-nho-1712 PR B (Khoa duyệt 17/12/2026, câu C1 cau-hoi/soat-1825-1826.md nhánh dieu-phoi):
// từ #1826 tờ aosif n1109 (264723127178.pdf, "| Model | SP344CC") đi đường bảng nhãn (fromLabelTable) như 133 tờ aosif khác, nơi
// `freqIn(…, true)` không đọc "| Frequency/Speed | 50Hz/1500rpm" → bản ghi động cơ SP344CC mất tần số 50. `bothLabelFreq`: dòng nhãn
// đôi (V_BOTH_LABEL) hai phần cùng một tần số → tần số đó; hai tần số / hơn hai phần → không. Tên tệp không thành tên tổ máy.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const one = (id, n) => { const s = cn(id); return { ...s, specTables: s.specTables.filter((t) => +t.n === n) }; };
const src = (id, n) => fs.readFileSync(new URL(`./sources/${id}/${n}.md`, import.meta.url), "utf8");

test("aosif n1109 SP344CC: tần số 50 theo '| Frequency/Speed | 50Hz/1500rpm', không có tên tổ máy là tên tệp", () => {
  assert.ok(src("aosif", 1109).includes("| Frequency/Speed | 50Hz/1500rpm"));
  const r = C.fromSupplier(one("aosif", 1109), []);
  assert.deepEqual(r.map((o) => [o.kind, o.model, o.freq, o.genset]), [["engine", "SP344CC", 50, null]]);
  assert.ok(!r.some((o) => /264723127178/.test(String(o.genset ?? "")) || /\.pdf$/i.test(String(o.model))));
  // các số #1826 đã thêm vẫn giữ
  assert.deepEqual(r[0].power, { prime: { kVA: 80, kW: 64 }, standby: { kVA: 88, kW: 70 } });
});

test("mọi bản ghi aosif của tờ có dòng 'Frequency/Speed | 50Hz/1500rpm' (135) có tần số 50", () => {
  const s = cn("aosif"), recs = C.fromSupplier(s, []);
  const tabs = new Set(s.specTables.map((t, i) => ([...(t.header || []), ...t.rows].includes("| Frequency/Speed | 50Hz/1500rpm") ? i : -1)).filter((i) => i >= 0));
  const of = recs.filter((o) => tabs.has(o.table));
  assert.equal(of.length, 135);
  assert.ok(of.every((o) => o.freq === 50));
});

test("hai tần số / dạng khác trên dòng nhãn đôi: không cho tần số (jiuan-power)", () => {
  const s = cn("jiuan-power"), recs = C.fromSupplier(s, []);
  const lineOf = (o) => [...(s.specTables[o.table].header || []), ...s.specTables[o.table].rows].find((l) => /^\|\s*frequency\s*\/\s*speed\s*\|/i.test(l));
  const by = {};
  for (const o of recs) { const l = lineOf(o); if (l) (by[l] ||= new Set()).add(o.freq); }
  assert.deepEqual([...by["| Frequency/Speed | 50Hz/1500rpm"]], [50]);
  assert.deepEqual([...by["| Frequency/Speed | 60Hz/1800rpm"]], [60]);
  for (const l of ["| Frequency / Speed | 50Hz / 1500RPM; 60Hz / 1800RPM", "| Frequency/Speed | 50Hz/1500rpm, 60Hz/1800rpm",
    "| Frequency / Speed | 50Hz / 1500rpm (60Hz / 1800rpm optional)", "| Frequency / Speed | 50 Hz / 1500 rpm, 60 Hz / 1800 rpm"]) assert.deepEqual([...by[l]], [null], l);
});

test("tờ n1109 sửa tay dòng nhãn đôi: tần số / tốc độ trái nhau, hai dòng khác tần số → không; nhãn tần số riêng có số → theo nhãn đó", () => {
  const L = "| Frequency/Speed | 50Hz/1500rpm";
  const f = (...repl) => {
    const s = one("aosif", 1109);
    const t = s.specTables.find((x) => x.rows.includes(L));
    const sup = { ...s, specTables: s.specTables.map((x) => (x === t ? { ...x, rows: x.rows.flatMap((r) => (r === L ? repl : [r])) } : x)) };
    return C.fromSupplier(sup, []).filter((o) => o.kind === "engine").map((o) => o.freq);
  };
  assert.deepEqual(f(L), [50]);
  assert.deepEqual(f("| Frequency/Speed | 60Hz/1800rpm"), [60]);
  assert.deepEqual(f("| Frequency/Speed | 50Hz/1800rpm"), [null]);
  assert.deepEqual(f(L, "| Speed/Frequency | 1800rpm/60Hz"), [null]);
  assert.deepEqual(f(L, "| Frequency | 60"), [60]); // nhãn tần số riêng (freqIn) đứng trước, như trước PR
});
