// node --test suppliers/*.test.mjs — comappower tờ dọc (web-dot-5-tiep, điều phối 13/12/2026).
// Lượt cào 12/12/2026 (nhánh thử thu-cao/dot5-comappower, ghép giữ số n theo URL: n101–n113 như cũ, trang mới n114+) có 78 trang một
// tổ máy dạng "| Generator Model | COM-C28 (Super Silent Canopy / Open Frame Optional)" / "| Engine Brand & Model | Cummins 4B3.9-G12
// (Water-cooled, 4-Stroke Diesel)": bộ đọc chung không ra bản ghi ("Generator Model" là nhãn đầu phát của V_ALT, ô có chữ chọn lựa).
// V_LISTED_SHEETS (catalog.js) là danh sách TƯỜNG MINH [n, tổ máy, động cơ]; mọi dòng kiểm với tệp nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comappower.json"), "utf8"));
const recs = C.fromSupplier(s);
const L = C.V_LISTED_SHEETS.find((x) => x.supplierId === "comappower");
const srcOf = (n) => fs.readFileSync(path.join(ROOT, "sources", "comappower", `${n}.md`), "utf8").replace(/\r/g, "").split("\n").map((l) => l.trim());

test("mỗi mục V_LISTED_SHEETS comappower: dòng model + dòng động cơ có nguyên văn trong nguồn và trong đúng một bảng cn/", () => {
  assert.equal(L.sheets.length, 78);
  for (const [n, g, e] of L.sheets) {
    const src = srcOf(n), ml = L.model(g);
    assert.ok(src.includes(ml), `n${n}: ${ml}`);
    const el = src.filter((l) => (l.match(L.engine) || [])[2] === e);
    assert.equal(el.length, 1, `n${n}: dòng động cơ ${e}`);
    const ts = s.specTables.filter((t) => t.n === n && t.rows.includes(ml) && t.rows.includes(el[0]));
    assert.equal(ts.length, 1, `n${n}: bảng`);
  }
});

test("mỗi mục ra đúng một bản ghi động cơ với tổ máy + động cơ đúng như trang, công suất là số của dòng Prime / Standby", () => {
  for (const [n, g, e] of L.sheets) {
    const r = recs.filter((o) => o.n === n);
    assert.equal(r.length, 1, `n${n}`);
    assert.equal(r[0].kind, "engine");
    assert.equal(r[0].genset, g);
    assert.equal(r[0].model, e);
    const t = s.specTables[r[0].table], line = (lv) => t.rows.find((x) => x.startsWith(`| ${lv} Power | `));
    for (const [lv, w] of [["prime", "Prime"], ["standby", "Standby"]]) {
      const p = r[0].power[lv];
      assert.ok(p && line(w).includes(`| ${String(p.kVA)} kVA / ${String(p.kW)} kW`), `n${n} ${lv}: ${JSON.stringify(p)} / ${line(w)}`);
    }
  }
});

test("tần số: chỉ dòng ghi MỘT tần số kèm tốc độ (\"50Hz (1500 RPM) — …\") cho 50 Hz; \"50Hz / 60Hz (1500 / 1800 RPM)\" để trống; không đọc speed từ dòng đó", () => {
  let f50 = 0, none = 0;
  for (const [n] of L.sheets) {
    const r = recs.find((o) => o.n === n), t = s.specTables[r.table], fl = t.rows.find((x) => x.startsWith("| Frequency & Speed | "));
    if (fl.startsWith("| Frequency & Speed | 50Hz (1500 RPM) — ")) { assert.equal(r.freq, 50, `n${n}`); f50++; }
    else { assert.ok(fl.startsWith("| Frequency & Speed | 50Hz / 60Hz (1500 / 1800 RPM)"), fl); assert.equal(r.freq, null, `n${n}`); none++; }
    assert.ok(!r.specs.some((x) => x.key === "speed"), `n${n}`);
  }
  assert.deepEqual([f50, none], [23, 55]);
});

test("COM-C110 (n129) là model riêng: không gộp với COM110C của bảng series", () => {
  assert.notEqual(C.keyOf("COM-C110"), C.keyOf("COM110C"));
  const a = recs.filter((o) => o.genset === "COM-C110");
  assert.deepEqual(a.map((o) => [o.n, o.model]), [[129, "6BT5.9-G2"]]);
  assert.ok(!recs.some((o) => o.genset === "COM110C" && o.n === 129));
});

test("trang cũ n101–n113 (bảng series) giữ đúng số bản ghi như trước lượt ghép", () => {
  const per = {};
  for (const o of recs.filter((x) => x.n < 114)) per[o.n] = (per[o.n] || 0) + 1;
  assert.deepEqual(per, { 101: 96, 102: 113, 103: 68, 104: 9, 105: 67, 106: 77, 107: 41, 108: 59, 109: 16, 110: 34, 111: 41, 113: 30 });
});
