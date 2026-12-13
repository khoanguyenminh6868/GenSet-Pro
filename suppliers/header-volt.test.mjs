// node --test suppliers/*.test.mjs — điện áp ở tiêu đề cột (web-dot-5-tiep, Khoa duyệt 13/12/2026 "làm bằng danh sách tường minh").
// jet-power ghi "| Model | 400V / 50Hz / 1500RPM | SDEC Diesel Engine | …" ở dòng tiêu đề đầu, không dòng nào ghi điện áp: HEADER_VOLTS
// (catalog.js) gán "400V" cho mọi bản ghi của bảng có đúng tần số đó. Mọi ô kiểm với tệp nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "jet-power.json"), "utf8"));
const recs = C.fromSupplier(s);

test("mỗi mục HEADER_VOLTS: ô có trong dòng tiêu đề đầu của bảng đã lưu và trong tệp nguồn", () => {
  assert.equal(C.HEADER_VOLTS.length, 22);
  for (const [id, n, cell] of C.HEADER_VOLTS) {
    const ts = s.specTables.filter((t) => t.n === n && C.cellsOf(t.header?.[0] || "").includes(cell));
    assert.ok(ts.length >= 1, `${id} n${n}`);
    const src = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
    for (const t of ts) assert.ok(src.includes(t.header[0]), `${id} n${n}: ${t.header[0]}`);
  }
});

test("mọi bản ghi của bảng trong danh sách có điện áp = số V của ô tiêu đề, tần số = tần số ô", () => {
  let k = 0;
  for (const o of recs) {
    const t = s.specTables[o.table], x = C.HEADER_VOLTS.find((e) => e[1] === t.n && C.cellsOf(t.header?.[0] || "").includes(e[2]));
    if (!x) continue;
    const [, v, hz] = x[2].match(/^(\d{3})V\s*\/\s*(50|60)Hz/);
    assert.equal(o.freq, +hz, `n${t.n} ${o.model}`);
    const vs = o.specs.filter((sp) => sp.key === "voltage");
    assert.deepEqual(vs.map((sp) => [sp.titleCell, sp.label, sp.value]), [[x[2], `${v}V`, `${v}V`]], `n${t.n} ${o.model}`);
    k++;
  }
  assert.equal(k, 930);
});

test("không gán: n105 (tiêu đề 60 Hz, tên trang 50Hz → tần số trống), n119 (hai tần số), n111 (dòng tiêu đề không được lưu), n112 / n115 / n123 (416 V ngoài STD_VOLT, chờ Khoa)", () => {
  for (const n of [105, 111, 119, 112, 115, 123]) assert.ok(!recs.some((o) => o.n === n && o.specs.some((sp) => sp.key === "voltage")), `n${n}`);
  assert.ok(recs.filter((o) => o.n === 105).every((o) => o.freq == null));
});
