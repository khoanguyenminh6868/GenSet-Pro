// Tab Tổ máy nhanh (tang-toc-to-may, điều phối 12/12/2026; soát #1545 T1): danh sách của `GenbidToMay.lister` và `sortRows` mới phải
// bằng TỪNG DÒNG cách cũ — bản chép NGUYÊN hàm sortRows / matches của origin/main trước #1545 (OLD dưới đây, đừng sửa theo to-may.js),
// trên mọi bộ lọc × kiểu sắp và chữ tìm gõ dần / xoá dần. Q1: chỉ mục worker dựng sẵn (cat.gsRows) qua structured clone (như
// postMessage / IndexedDB) = indexOf trên danh mục đã chép, và `uses` của dòng vẫn là chính object của danh mục.
// Dữ liệu: 1/7 số NCC của suppliers/cn (mọi NCC thì chạy lâu; phép so đủ 43.423 dòng ở dieu-phoi nghiem-thu/tang-toc-to-may.tsv).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import v8 from "node:v8";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const dir = path.join(ROOT, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().filter((f, i) => i % 7 === 0)
  .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const cat = CAT.build(list);
const ROWS = TM.indexOf(cat, CAT.gensetKeyOf);

// ---- Bản cũ (origin/main 4790075, web/to-may.js), chép nguyên ----
const OLD = (() => {
  function matches(r, f) {
    const q = String(f.q || "").trim().toLowerCase();
    if (q && ![r.model, ...r.engines.map((x) => x.model), ...r.alternators.map((x) => x.model)].some((x) => String(x).toLowerCase().includes(q))) return false;
    if (f.sup && r.sid !== f.sup) return false;
    if (f.make && !(f.make === "—" ? !r.engineMakes.length : r.engineMakes.includes(f.make))) return false;
    if (f.freq && !r.freq.includes(Number(f.freq))) return false;
    const v = Number(String(f.power ?? "").replace(",", "."));
    const u = f.unit === "kW" ? "kw" : "kva";
    if (v > 0 && !r.power.some((p) => (!f.rating || p.rating === f.rating) && p[u] != null && p[u] >= v && p[u] <= v * 1.35)) return false;
    return true;
  }
  const low = (r, u) => { const v = r.power.map((p) => p[u]).filter((x) => x != null); return v.length ? Math.min(...v) : Infinity; };
  function sortRows(rows, sort, supName = (x) => x) {
    const s = rows.slice();
    if (sort === "model") return s.sort((a, b) => a.model.localeCompare(b.model, "vi") || (a.id < b.id ? -1 : 1));
    if (sort === "sup") return s.sort((a, b) => String(supName(a.sid)).localeCompare(String(supName(b.sid)), "vi") || a.model.localeCompare(b.model, "vi"));
    return s.sort((a, b) => low(a, "kva") - low(b, "kva") || low(a, "kw") - low(b, "kw") || a.model.localeCompare(b.model, "vi") || (a.id < b.id ? -1 : 1));
  }
  return { matches, sortRows };
})();

const sids = [...new Set(ROWS.map((r) => r.sid))];
// Tên giả có trùng (thứ tự giữ nguyên khi tên bằng nhau) và có dấu.
const supName = (sid) => (sids.indexOf(sid) % 5 === 0 ? "Đồng tên" : sid.replace(/-/g, " "));
const ids = (l) => l.map((r) => r.id).join("\n");
let seed = 11;
const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };

test("dữ liệu đủ lớn để thử", () => {
  assert.ok(ROWS.length > 3000, `${ROWS.length} dòng`);
  assert.ok(sids.length > 20);
});

test("sortRows mới = sortRows cũ trên mọi kiểu sắp", () => {
  for (const s of ["power", "model", "sup", "lạ"]) assert.equal(ids(TM.sortRows(ROWS, s, supName)), ids(OLD.sortRows(ROWS, s, supName)), s);
});

test("lister = sortRows(rows.filter(matches)) cũ: mọi bộ lọc × kiểu sắp, chữ tìm gõ dần / xoá dần, đổi tên NCC", () => {
  const fc = TM.facetsOf(ROWS), L = TM.lister(ROWS);
  const check = (f, s, names = supName) => {
    const want = OLD.sortRows(ROWS.filter((r) => OLD.matches(r, f)), s, names), got = L(f, s, names);
    assert.equal(ids(got), ids(want), JSON.stringify([f, s]));
    assert.equal(TM.countText(got), TM.countText(want));
  };
  let n = 0;
  const combos = [];
  for (const sup of ["", sids[1], "khong-co"]) for (const make of ["", fc.makes[0][0], "—"]) for (const freq of ["", "50", "60"])
    for (const power of ["", "100", "12,5", "0"]) for (const unit of ["kVA", "kW"]) for (const rating of ["", "prime", "standby"])
      combos.push({ q: "", sup, make, freq, power, unit, rating });
  for (let i = 0; i < combos.length; i += 3) { check(combos[i], ["power", "model", "sup"][i % 3]); n++; }
  const words = ["6btaa", "KTA19", " cummins ", "\u0000", "6\u0000b", "zzzz", "Đ", "号", "-", "(", ...Array.from({ length: 30 }, () => {
    const r = ROWS[rnd(ROWS.length)], w = String(r.model); const a = rnd(Math.max(1, w.length - 1)); return w.slice(a, a + 1 + rnd(5));
  })];
  const bases = [combos[0], { ...combos[0], freq: "50" }, { ...combos[0], power: "100", unit: "kW", rating: "prime" }];
  for (const w of words) for (const s of ["power", "model", "sup"]) {
    const b = bases[rnd(bases.length)];
    for (let i = 1; i <= w.length; i++) { check({ ...b, q: w.slice(0, i) }, s); n++; }
    for (let i = w.length - 1; i >= 0; i -= 2) { check({ ...b, q: w.slice(0, i) }, s); n++; }
  }
  check({ ...combos[0], q: "a" }, "sup", (sid) => "Z " + sid); // tên NCC đổi: sắp lại
  check({ ...combos[0], q: "a" }, "sup");
  assert.ok(n > 700, `${n} ca`);
});

test("Q1: chỉ mục worker dựng sẵn qua structured clone = indexOf trên danh mục đã chép, uses dùng chung", () => {
  const sent = { ...cat, gsRows: TM.indexOf(cat, CAT.gensetKeyOf), gsCode: "x" };
  const got = v8.deserialize(v8.serialize(sent)); // cùng thuật toán structured clone của postMessage / IndexedDB
  const again = TM.indexOf(got, CAT.gensetKeyOf);
  const plain = (rows) => JSON.stringify(rows);
  assert.equal(plain(got.gsRows), plain(again));
  const uses = new Set([...got.engines, ...got.alternators, ...(got.gensets || [])].flatMap((e) => e.uses));
  assert.ok(got.gsRows.every((r) => r.uses.every((u) => uses.has(u))), "uses của dòng phải là object của danh mục");
  assert.ok(got.gsRows.every((r, i) => r.uses.every((u, j) => u === again[i].uses[j])));
});
