// PDF đợt 3 phần A (Khoa duyệt 13/12/2026): tờ có lớp chữ của koten-power (kotenKD) và kente-power (kentKT = mẫu R của wintpower),
// đọc từ chữ lưu ở sources/ (chữ tách trên Actions, nhánh `pdf-dot-3/tai`). Mỗi tờ: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng
// rows là dòng của chữ tờ; số chỉ lấy khi tờ tự khớp (tần số đầu tờ ↔ dòng công suất; dòng điện ↔ kVA / điện áp).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const FMT = { "koten-power": "kotenKD", "kente-power": "kentKT", teksan: "teksanTJ" };
const fmt = (id) => C.SHEET_FORMATS.find((f) => f.supplierId === id && f.format === FMT[id]);
const sheets = (id) => cn(id).specTables.filter((t) => C.isSheetNo(+t.n) && fmt(id).title.test(t.title));
const body = (id, n) => { const t = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };
const recs = (id) => C.fromSupplier(cn(id)).filter((o) => sheets(id).some((t) => t.n === o.n));
const byTitle = (id, g) => sheets(id).find((t) => t.title === `Datasheet: ${g}`);

test("mỗi tờ: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng rows là dòng của chữ tờ", () => {
  // koten 35 + 3 (sua-nho-1412-b, Khoa duyệt 14/12/2026: tờ khác tần số là cấu hình riêng, n1008 / 1023 / 1024)
  const want = { "koten-power": 38, "kente-power": 6, teksan: 18 };
  for (const id of Object.keys(FMT)) {
    const ts = sheets(id);
    assert.equal(ts.length, want[id], id);
    for (const t of ts) {
      const o = C.sheetPick(id, t.rows);
      assert.equal(t.title, `Datasheet: ${o.genset}`, `${id} n${t.n}`);
      assert.deepEqual(C.sheetPick(id, body(id, t.n)).rows, t.rows, `${id} n${t.n}: đọc lại từ chữ tờ ra y rows`);
      const lines = new Set(body(id, t.n).map((l) => l.trim()));
      for (const r of t.rows) assert.ok(lines.has(r), `${id} n${t.n}: ${r}`);
    }
  }
});

test("koten KDY-30/S: công suất PRP / ESP, tần số đầu tờ, động cơ hai trang cùng mã, khối lượng hai bản", () => {
  const o = C.sheetPick("koten-power", byTitle("koten-power", "KDY-30/S").rows);
  assert.deepEqual(o.power, { prime: { kW: 24, kVA: 30 }, standby: { kW: 26, kVA: 33 } });
  assert.equal(o.freq, 50);
  assert.equal(o.engine, "YT3B2-D");
  assert.equal(o.brand, "YTO");
  assert.deepEqual(o.specs.filter((s) => s.key === "weight").map((s) => [s.value, s.build]), [["703", "open"]]);
  assert.deepEqual(o.encSpecs.map((s) => [s.key, s.value, s.build]), [["weight", "850", "enclosed"]]);
  assert.ok(!o.specs.some((s) => s.key === "bore"), "nòng / hành trình hai dòng riêng: không đọc");
  assert.ok(!o.alt, "đầu phát không ghi model");
});

test("koten KDY-70/S: đầu tờ 50Hz mà dòng công suất 60/1800 → không đọc công suất, tần số", () => {
  // (n1009 "60HZ YTO 70KVA"; tờ 50 Hz n1008 "50HZ YTO 65KVA" cùng tên nạp từ sua-nho-1412-b)
  const o = C.sheetPick("koten-power", sheets("koten-power").find((t) => t.n === 1009).rows);
  assert.equal(o.genset, "KDY-70/S");
  assert.equal(o.power, undefined);
  assert.equal(o.freq, undefined);
  assert.equal(o.engine, "LR4B3Z-D");
});

test("kente KT-Y: standby (Continuous output không là prime), đầu phát Kentpower, dòng điện KT-Y15 lệch kVA bị bỏ", () => {
  const a = C.sheetPick("kente-power", byTitle("kente-power", "KT-Y15").rows);
  assert.deepEqual(a.power, { standby: { kW: 12, kVA: 15 } });
  assert.equal(a.freq, 50);
  assert.equal(a.engine, "YD480D");
  assert.deepEqual(a.alt && [a.alt.model, a.alt.brand], ["KT164C", "Kentpower"]);
  assert.ok(!a.specs.some((s) => s.key === "current"), "38 A cho 15 kVA / 380 V");
  const b = C.sheetPick("kente-power", byTitle("kente-power", "KT-Y25").rows);
  assert.equal(b.specs.find((s) => s.key === "current").value, "38");
  for (const o of recs("kente-power")) assert.ok(!o.power || !o.power.prime, `n${o.n}: không có prime`);
});

test("teksan TJ30-RPE: ESP / PRP, động cơ dưới 'Motor', tần số dòng tốc độ = đầu tờ, số phẩy thập phân không đọc", () => {
  const o = C.sheetPick("teksan", byTitle("teksan", "TJ30-RPE").rows);
  assert.deepEqual(o.power, { standby: { kVA: 33, kW: 26 }, prime: { kVA: 30, kW: 24 } });
  assert.deepEqual([o.brand, o.engine, o.freq], ["PERKINS", "1103A-33G", 50]);
  assert.deepEqual(o.specs.map((s) => [s.key, s.value]), [["speed", "1500 rpm"], ["cyl", "3"]]);
  assert.equal(o.ctl.value, "DSE-7310");
  const u = C.sheetPick("teksan", byTitle("teksan", "TJT4F92HD").rows);
  assert.equal(u.freq, 60);
});

test("wintpower mẫu R không đổi khi tách phần đầu tờ (wtRHead)", () => {
  const w = cn("wintpower").specTables.filter((t) => C.isSheetNo(+t.n) && /^Datasheet: WT-[A-Z]+\d/.test(t.title));
  let r = 0;
  for (const t of w) { const o = C.sheetPick("wintpower", t.rows); if (o && /^WT-(R|YD|KF)/.test(o.genset || "")) { r++; assert.equal(t.title, `Datasheet: ${o.genset}`); } }
  assert.ok(r >= 30, `mẫu R: ${r} tờ`);
});
