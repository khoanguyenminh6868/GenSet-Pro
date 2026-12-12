// node --test suppliers/no-nho-bo-doc.test.mjs — "nợ nhỏ bộ đọc" (brief điều phối 12/12/2026, 7 mục). Dòng lấy nguyên văn từ suppliers/cn
// (và một bảng của dữ liệu cào lại thu-cao/15ncc-g1 cho mục 7); không có chữ HSMT (mục 3 dùng câu tự viết cùng dạng).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "conversions.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const recs = (id, n) => { const s = cn(id); return C.fromSupplier({ ...s, specTables: s.specTables.filter((t) => t.n === n) }).filter((o) => o.n === n); };

test("1. longkai tờ hai cột: 'Prime power | KW' dưới Engine- là công suất ĐỘNG CƠ, không là kW tổ máy", () => {
  // n1009 LG180SC: "| Rated prime power | kva | 225" (tổ máy) ... "| Engine-SDEC | Power factor | 0.8" ... "| Prime power | KW | 184" (động cơ)
  for (const o of recs("longkai-power", 1009)) {
    assert.equal(o.genset, "LG180SC");
    assert.deepEqual(o.power.prime, { kVA: 225 }, "184 kW của động cơ không vào prime của tổ máy");
    assert.deepEqual(o.specs.filter((x) => x.key === "engPower").map((x) => [x.label, x.value, x.unitCell]), [["Prime power", "184", "KW"]]);
  }
  // n1032 LG160SD: 200 kVA tổ máy + "Prime power | KW | 200" của động cơ: trước đây ra prime 200 kW / 200 kVA.
  assert.ok(recs("longkai-power", 1032).every((o) => o.power.prime.kW == null && o.power.prime.kVA === 200));
  // n1089 LG320C: "| Rated net power(with fan) | Kw | 358" (cột động cơ của tờ hai cột) không là `rated` kW của tổ máy.
  for (const o of recs("longkai-power", 1089).filter((o) => o.kind === "engine")) {
    assert.equal(o.power.rated?.kW, undefined, "358 kW không vào rated của tổ máy");
    if ((o.lines?.rows || []).some((r) => r.includes("Rated net power(with fan) | Kw | 358"))) assert.ok(o.specs.some((x) => x.key === "engPower" && x.label === "Rated net power(with fan)" && x.value === "358"));
  }
  // n1149: dòng "Max power(with fan) | Kw | 1007" vẫn giữ cạnh công suất prime của động cơ.
  const e = recs("longkai-power", 1149).find((o) => o.kind === "engine");
  assert.deepEqual(e.specs.filter((x) => x.key === "engPower").map((x) => [x.label, x.value]), [["Prime power", "904"], ["Max power(with fan)", "1007"]]);
  const sn = globalThis.GenbidSpecNorm.normalizeRecord(e).filter((x) => x.key === "engPower");
  assert.deepEqual(sn.map((x) => x.num), [904, 1007]);
  assert.deepEqual([sn[0].unit, sn[0].cond.rating], ["kW", "prime"], "đơn vị kW từ ô 'KW', mức prime từ nhãn");
});
