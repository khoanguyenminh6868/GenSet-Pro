// node --test suppliers/web-dot-5-hz-2.test.mjs — web-dot-5 PR 2 (điều phối 13/12/2026, đợt 5 khảo sát datasheet).
// TABLE_CAPTIONS cho minsun-motor "| … QUOTATION (50Hz)", acepow-fuan "| 50HZ YANGDONG …", rise-power "| Deutz Series Generator Set 50Hz …".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const recs = (id) => C.fromSupplier(JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8")));
const hz = (rs, n, genset, engine) => {
  const xs = rs.filter((r) => r.kind === "engine" && r.n === n && r.genset === genset && r.model === engine);
  assert.equal(xs.length, 1, `${n} ${genset} ${engine}: ${xs.length} bản ghi`);
  return xs[0].freq;
};

test("minsun-motor: bảng dưới '… QUOTATION (50Hz)' / '(60Hz)' nhận đúng tần số", () => {
  const rs = recs("minsun-motor");
  // GF-P80 ở cả hai bảng n101 với công suất khác (80 kVA / 64 kW ↔ 100 kVA / 80 kW): hai bản ghi, mỗi bảng một tần số.
  assert.equal(rs.filter((r) => r.kind === "engine" && r.n === 101 && r.genset === "GF-P80").map((r) => r.freq).sort().join(), "50,60");
  assert.equal(hz(rs, 108, "GF-W20", "WP2.3D30E201"), 60);
  assert.equal(hz(rs, 118, "GF-Y10", "YD380D"), 60);
});

test("minsun-motor n109: tên trang '50Hz SDEC …' nhưng bảng thứ hai có đề mục + chú thích '60Hz' → 60 Hz theo bảng (CAPTION_WINS, Khoa 13/12/2026)", () => {
  const rs = recs("minsun-motor");
  assert.equal(hz(rs, 109, "GF-S20", "4Z2.3-G12"), 60);
  assert.equal(hz(rs, 109, "GF-S20", "4Z2.7-G11"), 50);
  // GF-S400 ghi nguyên văn ở cả hai bảng: mỗi bảng một bản ghi theo tần số của bảng.
  assert.deepEqual(recs("minsun-motor").filter((r) => r.kind === "engine" && r.n === 109 && r.genset === "GF-S400").map((r) => r.freq).sort(), [50, 60]);
  assert.deepEqual(C.CAPTION_WINS ?? null, null, "CAPTION_WINS là danh sách trong, không xuất");
});

test("minsun-motor n111: bảng GF-P30 thứ hai nằm dưới '| … QUOTATION (0Hz)' (nguồn in sai) → không nhận chú thích (50Hz) của bảng trên", () => {
  const rs = recs("minsun-motor");
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "minsun-motor" && x[1] === 111 && x[2].startsWith("| GF-P30 ")));
  const p30 = rs.filter((r) => r.kind === "engine" && r.n === 111 && r.genset === "GF-P30").map((r) => `${r.table}:${r.freq}`).sort();
  assert.deepEqual(p30, ["10:50", "11:null"], "bảng trên (50Hz) giữ 50, bảng dưới (0Hz) để trống");
  assert.equal(hz(rs, 111, "GF-P20", "404A-22G1"), 50);
  // n105 bảng GF-C25 "(60Hz)": dòng ngay dưới bảng là "50Hz CUMMINS …" → không đưa vào danh sách, giữ như cũ.
  assert.equal(hz(rs, 105, "GF-C25", "4B3.9-G11"), null);
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "minsun-motor" && x[2].startsWith("| GF-C25 ")));
});

test("rise-power n110 và acepow-fuan: chú thích một ô ngay trên bảng", () => {
  const r = recs("rise-power"), a = recs("acepow-fuan");
  assert.equal(hz(r, 110, "RDL28", "D226B-3D"), 50);
  assert.equal(hz(r, 110, "RDL32-60", "D226B-3D"), 60);
  // n106 "50/60Hz, 230V/400V": hai tần số, không đưa vào.
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "rise-power" && x[1] === 106));
  assert.equal(hz(a, 114, "APYD-12", "YD4KD"), 50);
  assert.ok(!C.TABLE_CAPTIONS.some((x) => x[0] === "awt-aiweite"));
});
