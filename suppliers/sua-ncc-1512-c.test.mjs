// node --test suppliers/sua-ncc-1512-c.test.mjs — comappower kích thước hai bản (sua-ncc-1512 mục 9, Khoa duyệt 15/12/2026; câu C13 của
// cau-hoi/cau-cu-loc.md nhánh dieu-phoi). `crawl-specs` `tablesOf` (trang một máy "nhãn | giá trị", `LABEL`) trước đây làm rơi dòng
// "| Open Type Dimensions (L×W×H) | …" / "| Silent Type Dimensions (L×W×H) | …" (nhãn mở bằng chữ bản máy). Nay nhận; 78 bảng
// comappower dựng lại TỪ tệp nguồn đã lưu (không cào lại): rows = tablesOf(chữ tệp nguồn), chỉ thêm hai dòng đó, thứ tự giữ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tablesOf } from "./crawl-specs.mjs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comappower.json"), "utf8"));
const specs = JSON.parse(fs.readFileSync(path.join(ROOT, "specs", "comappower.json"), "utf8"));
const DIM = /^\| (Open|Silent) Type Dimensions \(L×W×H\) \| /;
const dimTables = s.specTables.filter((t) => t.rows.some((r) => DIM.test(r)));

test("78 bảng có hai dòng kích thước; rows = tablesOf của tệp nguồn, specs/ cùng rows", () => {
  assert.equal(dimTables.length, 78);
  for (const t of dimTables) {
    assert.equal(t.rows.filter((r) => DIM.test(r)).length, 2, `n${t.n}`);
    const raw = fs.readFileSync(path.join(ROOT, "sources", "comappower", `${t.n}.md`), "utf8");
    const tt = tablesOf(raw.split("\n").slice(3).join("\n").replace(/\n$/, ""));
    assert.equal(tt.length, 1, `n${t.n}`);
    assert.deepEqual(t.rows, tt[0].rows, `n${t.n}`);
    assert.ok(specs.some((x) => x.n === t.n && JSON.stringify(x.rows) === JSON.stringify(t.rows)), `specs n${t.n}`);
  }
});

test("bản trần → encSpecs build open, bản vỏ → build enclosed; vỏ ghi '40ft High Cube Container mm' không đọc (bản trần ở specs)", () => {
  const recs = C.fromSupplier(s).filter((o) => dimTables.some((t) => t.n === o.n));
  assert.equal(recs.length, 78);
  let both = 0, open = 0;
  for (const o of recs) {
    const t = s.specTables[o.table], cell = (b) => t.rows.find((r) => r.startsWith(`| ${b} Type Dimensions`)).split(" | ").pop();
    const enc = (o.encSpecs || []).filter((x) => x.key === "dims"), sp = o.specs.filter((x) => x.key === "dims");
    // "40ft High Cube Container mm" (không số): không đọc; "6058×2438×2900 (20ft Container) mm" (n141) có số: đọc như các tờ khác.
    if (/^40ft High Cube Container mm$/.test(cell("Silent"))) {
      assert.deepEqual(sp.map((x) => x.value), [cell("Open")], `n${o.n}`); assert.equal(enc.length, 0); open++;
    } else {
      assert.deepEqual(enc.map((x) => `${x.build}=${x.value}`), [`open=${cell("Open")}`, `enclosed=${cell("Silent")}`], `n${o.n}`); assert.equal(sp.length, 0); both++;
    }
  }
  assert.deepEqual([both, open], [75, 3]);
});
