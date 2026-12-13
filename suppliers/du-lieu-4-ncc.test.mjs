// node --test suppliers/du-lieu-4-ncc.test.mjs — PR dữ liệu 4 NCC (sau #1524 sửa bộ đọc; điều phối 12/12/2026, Khoa quyết 12/12/2026).
// Đọc dữ liệu thật ở suppliers/cn + sources:
// - koten 18 trang bảng gộp lấy bản cào 12/12 (giữ số n theo URL): tổ máy giữ Hz, thêm tiêu hao đúng ô.
// - ettes n106–118 (trang khí web đã gỡ) bỏ: EC-150N5 BỎ HẲN (Khoa), 12 model còn lại có ở trang mới.
// - elitech n163 EPS125IZA-3S BỎ HẲN (Khoa); n107 / n108 đổi địa chỉ (bản mới đủ dòng ở trang mới) bỏ bản cũ.
// - elitech n174 "Baudouin 12M26" (tên họ động cơ) không thành khoá động cơ; mã thật của họ 12M26 còn đủ.
// - powerzoo 14 trang đổi địa chỉ cùng mã "pd…": giữ n cũ, URL mới (điều phối 12/12/2026 câu 3).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
const has = (id, n) => fs.existsSync(path.join(ROOT, "sources", id, `${n}.md`));

test("koten n102: bản cào 12/12 (bảng gộp) đọc ra Hz theo cột và tiêu hao 75 % đúng ô", () => {
  const t = src("koten-power", 102);
  assert.match(t, /^Accessed: 2026-12-12$/m);
  assert.ok(t.includes("| 75% Prime power | 6.7 | 8.2"));
  const rs = C.fromSupplier(load("koten-power")).filter((o) => o.n === 102 && o.kind === "engine");
  const g = (m) => rs.find((o) => o.genset === m);
  assert.equal(g("KW38D5").freq, 50);
  assert.equal(g("KW45D6").freq, 60);
  assert.equal(g("KW38D5").specs.find((x) => x.key === "fuel75")?.value, "6.7");
  assert.equal(g("KW45D6").specs.find((x) => x.key === "fuel75")?.value, "8.2");
});

test("ettes: EC-150N5 không còn ở đâu; n106–118 bỏ; 12 model khí còn lại có bản ghi ở trang mới", () => {
  const s = load("ettes-power");
  assert.ok(!JSON.stringify(s).includes("EC-150N5"));
  assert.ok(!fs.readFileSync(path.join(ROOT, "specs", "ettes-power.json"), "utf8").includes("EC-150N5"));
  for (let n = 106; n <= 118; n++) { assert.ok(!has("ettes-power", n), `n${n}`); assert.ok(!s.sources.some((x) => x.n === n), `nguồn n${n}`); }
  const rs = C.fromSupplier(s);
  for (const m of ["EC-30N5", "EC-40N5", "EC-60N5", "EC-80N5", "EC-100N5", "EC-120N5", "EC-200N5", "EC-280N5", "EC-300N5", "EC-500N5", "EC-800N5", "EC-1000N5"])
    assert.ok(rs.some((o) => o.genset === m), m);
});

test("elitech: EPS125IZA-3S không còn ở đâu; n107 / n108 / n163 bỏ, model của n107 / n108 còn ở trang địa chỉ mới", () => {
  const s = load("elitech-power");
  assert.ok(!JSON.stringify(s).includes("EPS125IZA"));
  for (const n of [107, 108, 163]) assert.ok(!has("elitech-power", n), `n${n}`);
  const rs = C.fromSupplier(s);
  assert.ok(rs.some((o) => o.genset === "EPS25CUA-3S"));
  assert.ok(rs.some((o) => o.genset === "EPS40DZA-3S" && o.model === "BFM3G2"));
});

test("elitech n174: ô 'Baudouin 12M26' (tên họ) không thành khoá động cơ; chữ nguồn giữ; mã thật họ 12M26 còn trong danh mục", () => {
  const line = "| EPS1100WC-3S | Baudouin 12M26 | 1000 | 800 | 1100 | 880 | Stage II | Stamford | DSE | 50/60 | 3 | Link";
  const s = load("elitech-power");
  assert.ok(src("elitech-power", 174).split("\n").some((l) => l.trim() === line));
  assert.ok(s.specTables.some((t) => t.n === 174 && t.rows.includes(line)));
  assert.ok(!C.fromSupplier(s).some((o) => o.kind === "engine" && C.keyOf(o.model) === C.keyOf("12M26")));
  const ids = fs.readdirSync(path.join(ROOT, "cn")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", f), "utf8")));
  const keys = new Set(C.build(ids.filter((x) => x.status !== "incomplete")).engines.map((e) => e.key));
  assert.ok(!keys.has(C.keyOf("12M26")));
  for (const m of ["12M26G2D0/S", "12M26G1000/5", "12M26G1100/5", "12M26G900/5", "12M26D968E200", "12M26D902E200"]) assert.ok(keys.has(C.keyOf(m)), m);
});

test("powerzoo n103: trang đổi địa chỉ cùng mã pd552412748 giữ n cũ, URL mới, cùng tổ máy", () => {
  const s = load("powerzoo");
  const u = s.sources.find((x) => x.n === 103).url;
  assert.match(u, /pd552412748\.html$/);
  assert.match(src("powerzoo", 103), /^Accessed: 2026-12-12$/m);
  assert.ok(C.fromSupplier(s).some((o) => o.n === 103));
});
