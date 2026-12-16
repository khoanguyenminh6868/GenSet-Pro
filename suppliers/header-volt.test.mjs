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
  assert.equal(C.HEADER_VOLTS.length, 25);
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
  // 1021: + bản ghi động cơ SP344CC của HD-100 (n107), có từ khi `isCode` nhận "SP344CC" (catalogue-tiep-3 c)
  assert.equal(k, 1021);
});

test("không gán: n105 (tiêu đề 60 Hz, tên trang 50Hz → tần số trống), n119 (hai tần số), n111 (dòng tiêu đề không được lưu)", () => {
  for (const n of [105, 111, 119]) assert.ok(!recs.some((o) => o.n === n && o.specs.some((sp) => sp.key === "voltage")), `n${n}`);
  assert.ok(recs.filter((o) => o.n === 105).every((o) => o.freq == null));
});

test("416 V (sua-ncc-1512 mục 7, Khoa duyệt 15/12/2026): n112 / n115 / n123 nhận 416V, 90 bản ghi, không bản ghi nào bị cờ absurd vì điện áp", async () => {
  const L = await import("./row-flags-lib.mjs");
  const r = recs.filter((o) => [112, 115, 123].includes(o.n));
  assert.equal(r.length, 90);
  assert.ok(r.every((o) => o.freq === 60 && o.specs.some((sp) => sp.key === "voltage" && sp.value === "416V")));
  for (const o of r) for (const sp of o.specs.filter((x) => x.key === "voltage")) assert.equal(L.absurdOf(sp, o), true, `${o.n} ${o.model}`);
  assert.equal(L.absurdOf({ key: "voltage", label: "417V", value: "417V" }, r[0]), false); // số kề bên vẫn vô lý
});
