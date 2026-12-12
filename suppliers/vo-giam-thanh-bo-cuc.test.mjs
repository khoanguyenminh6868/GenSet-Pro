// node --test suppliers/vo-giam-thanh-bo-cuc.test.mjs — bốn bố cục máy trần / máy có vỏ giảm thanh trước đây chưa đọc (vo-giam-thanh PR 2,
// Khoa duyệt 12/12/2026): `ENC_LAYOUTS` của web/catalog.js là danh sách TƯỜNG MINH (NCC + n + mọi dòng tiêu đề nguyên văn + số ô),
// chỉ thêm vào `encSpecs` (bản chuẩn); `specs` (danh mục, Gợi ý cấu hình, chấm) không đổi. Dòng thật của suppliers/cn.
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
const memo = new Map();
const recs = (id) => { if (!memo.has(id)) memo.set(id, CAT.fromSupplier(sup(id))); return memo.get(id); };
// Bản ghi động cơ của dòng (dòng nguồn bắt đầu bằng `start`) ở bảng n.
const rec = (id, n, start, s = null) => {
  const r = (s ? CAT.fromSupplier(s) : recs(id)).filter((o) => o.n === n && o.kind === "engine" && String(o.line || "").startsWith(start));
  assert.ok(r.length >= 1, `${id} n${n} ${start}: có bản ghi`);
  return r[0];
};
// Bản + chữ ô của từng giá trị kích thước / khối lượng sau spec-norm, như bản chuẩn đọc (specs + encSpecs).
const builds = (o, key) => SN.normalizeRecord(withEnc(o), sup(o.supplierId).specTables[o.table].rows).filter((x) => x.key === key).map((x) => `${x.cond?.enclosure || "?"}=${x.raw.value}`).sort();
const specOf = (o, key) => (o.specs || []).filter((x) => x.key === key).map((x) => x.value);

test("shunfeng n102 SC-100: \"开架机组尺寸(mm×mm) 重量 (kg)\" phủ hai ô → máy trần 2325×815×1315 / 990, máy có vỏ 3100×1100×1652 / 1950; specs không đổi", () => {
  const o = rec("shunfeng-changzhou", 102, "| SC-100 | 6BTA5.9-G |");
  assert.deepEqual(specOf(o, "dims"), []);
  assert.deepEqual(specOf(o, "weight"), []);
  assert.deepEqual(builds(o, "dims"), ["enclosed=3100×1100×1652", "open=2325×815×1315"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=1950", "open=990"]);
  // Đơn vị lấy từ chữ tiêu đề nguyên văn: kích thước mm, khối lượng kg.
  const n = SN.normalizeRecord(withEnc(o), []).filter((x) => x.key === "weight");
  assert.ok(n.every((x) => x.unit === "kg"));
});

test("shunfeng n101 SV500 (Khoa 12/12/2026): ô khối lượng máy trần \"41149\" bỏ trống theo dropspec tường minh (builds: open); khối lượng máy có vỏ 6480 và kích thước giữ", () => {
  const o = rec("shunfeng-changzhou", 101, "| SV500 | TWD1643GE |");
  assert.deepEqual(builds(o, "weight"), ["enclosed=6480"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=5000×1600×2455", "open=3415×1330×1940"]);
  // Dòng bên cạnh không bị ngoại lệ đụng.
  assert.deepEqual(builds(rec("shunfeng-changzhou", 101, "| SV450 | TAD1642GE |"), "weight"), ["enclosed=5908", "open=3555"]);
  // Nguồn đổi chữ dòng → ngoại lệ hết hiệu lực (đọc lại như chữ nguồn).
  const s = sup("shunfeng-changzhou"), t = s.specTables[0], i = t.rows.findIndex((r) => r.startsWith("| SV500 |"));
  t.rows[i] = t.rows[i].replace("| 6480", "| 6490");
  assert.deepEqual(builds(rec("shunfeng-changzhou", 101, "| SV500 | TWD1643GE |", s), "weight"), ["enclosed=6490", "open=41149"]);
});

test("shunfeng n104 SP-1000: ô kích thước máy có vỏ là tên container \"40′标准集装箱\" KHÔNG đọc; khối lượng cùng tiêu đề vẫn đọc (chữ nguồn)", () => {
  const o = rec("shunfeng-changzhou", 104, "| SP-1000 | 4012-46TWG2 |");
  assert.deepEqual(builds(o, "dims"), ["open=4775×1800×2345"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=17030", "open=7700"]);
});

test("shunfeng n104 SP-1600: ô máy có vỏ \"/\" → chỉ máy trần", () => {
  const o = rec("shunfeng-changzhou", 104, "| SP-1600 | 4016TAG2 |");
  assert.deepEqual(builds(o, "dims"), ["open=5770×2880×3520"]);
  assert.deepEqual(builds(o, "weight"), ["open=13450"]);
});

test("rise-power n110 RDL28: \"Dimension | Weight\" trên \"Open Type | Sound Proof | Open Type | Sound Proof\" → bốn ô cuối, kích thước cũ thêm bản", () => {
  const o = rec("rise-power", 110, "| RDL28 | 28/35 |");
  assert.deepEqual(specOf(o, "dims"), ["1650×760×1350"], "specs như cũ: một kích thước, không bản");
  assert.deepEqual(specOf(o, "weight"), []);
  assert.deepEqual(builds(o, "dims"), ["enclosed=2500×1000×1500", "open=1650×760×1350"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=1450", "open=720"]);
});

test("rise-power n120 RDL560-60: dòng 8 ô (thiếu ô cuối) KHÔNG đọc thêm", () => {
  const o = rec("rise-power", 120, "| RDL560-60 |");
  assert.equal((o.encSpecs || []).length, 0);
});

test("long-gen n107 LGMS1815: ô \"40HQ\" không đọc, ba ô còn lại đọc (trước đây cả dòng không ra số nào)", () => {
  const o = rec("long-gen", 107, "| LGMS1815 |");
  assert.deepEqual(specOf(o, "weight"), []);
  assert.deepEqual(builds(o, "dims"), ["open=6150*2150*2400"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=19500", "open=13500"]);
});

test("long-gen n110 LGCS-1375: \"20\\\" container | 10000\" → thêm khối lượng máy có vỏ 10000; số máy trần giữ như cũ, không đọc hai lần", () => {
  const o = rec("long-gen", 110, "| LGCS-1375 | 1000 | 1250 | 1100 | 1375 | KTA50-G3 |");
  assert.deepEqual(specOf(o, "weight"), ["7500"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=10000", "open=7500"]);
  assert.deepEqual(builds(o, "dims"), ["open=4500*1800*2200"]);
});

test("long-gen n102 LGXL-11 (dòng không có ô container): giữ y như lượt đọc cũ, ENC_LAYOUTS không thêm gì", () => {
  const o = rec("long-gen", 102, "| LGXL-11 |");
  assert.deepEqual(builds(o, "weight"), ["enclosed=600", "open=400"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=1600*800*1100", "open=1450*650*1100"]);
  assert.equal((o.encSpecs || []).length, 2, "chỉ hai giá trị của lượt hai (#1498)");
});

test("xinhengxin n106 XHX-C22: ô ghép \"1750x850x1260/620\" → kích thước + khối lượng của đúng bản cột", () => {
  const o = rec("xinhengxin-fujian", 106, "| XHX-C22 | 22/27.5 | 24/30 | 50 | 4B3.9-G1 |");
  assert.deepEqual(specOf(o, "dims"), []);
  assert.deepEqual(builds(o, "dims"), ["enclosed=2250x1000x1300", "open=1750x850x1260"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=900", "open=620"]);
});

test("xinhengxin: ô ghép vỡ / dòng lệch ô không đọc (thà thiếu)", () => {
  // "1350x750x10501469" không có "/" → ô máy trần bỏ, ô máy có vỏ đúng dạng vẫn đọc.
  const p12 = rec("xinhengxin-fujian", 107, "| XHX-P12 | 12/15 | 13.2/16.5 | 50 | 403D-15G |");
  assert.deepEqual(builds(p12, "dims"), ["enclosed=1850x850x1100"]);
  assert.deepEqual(builds(p12, "weight"), ["enclosed=680"]);
  // "4100x15002100/4706" chỉ hai số kích thước → bỏ; ô kia đọc.
  const p480 = rec("xinhengxin-fujian", 107, "| XHX-P480 |");
  assert.deepEqual(builds(p480, "dims"), ["enclosed=6058x2438x2896"]);
  // Dòng 11 ô (ô động cơ "|HC12V132ZL-LAG1A" thừa một "|"): không đọc.
  const d550 = CAT.fromSupplier(sup("xinhengxin-fujian")).filter((o) => o.n === 117 && String(o.line).startsWith("| XHX-D550 |"));
  assert.ok(d550.every((o) => !(o.encSpecs || []).length));
});

test("tiêu đề nguồn đổi chữ → mục danh sách hết hiệu lực, không đọc gì thêm", () => {
  const s = sup("shunfeng-changzhou");
  s.specTables[1].header = [s.specTables[1].header[0].replace("开架机组尺寸", "开架尺寸")];
  const o = rec("shunfeng-changzhou", 102, "| SC-100 | 6BTA5.9-G |", s);
  assert.equal((o.encSpecs || []).length, 0);
});

test("NCC ngoài danh sách: fromSupplier y như trước (encSpecs không đổi)", () => {
  const s = sup("awt-aiweite");
  const a = CAT.fromSupplier(s);
  assert.ok(a.some((o) => (o.encSpecs || []).length), "awt vẫn có encSpecs của #1498");
  assert.ok(a.every((o) => !(o.encSpecs || []).some((x) => /\(mm \/kg\)|开架机组/.test(x.label))));
});
