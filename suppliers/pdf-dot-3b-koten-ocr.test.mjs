// PDF đợt 3 phần B (Khoa duyệt 14/12/2026): catalogue series koten "… Series Silent Diesel Generator Set" + tờ đơn "K…D6 Data Sheet" là
// PDF ảnh, OCR bằng tesseract trên Actions (nhánh tạm `pdf-dot-3/ocr`, 3 lượt A / B / D). Ô chỉ nạp khi ≥ 2 lượt giống, không lượt
// nào ra giá trị khác hợp lệ, và qua kiểm chéo (kW = 0,8 × kVA, số trong mã = kVA, mã động cơ có ở NCC khác, xi lanh / dung tích /
// điều tốc bằng giá trị nhiều NCC khác nhất). Dòng (model + động cơ) đã có bản ghi: không thêm bản ghi; bảng OCR cũ cùng URL chỉ được
// thêm 3 ô vào dòng cũ (ô cũ giữ nguyên từng chữ).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "koten-power.json"), "utf8"));
const recs = C.fromSupplier(S).filter((o) => o.kind === "engine" && o.genset);
const spec = (o, k) => (o.specs || []).find((s) => s.key === k)?.value;
const ADDED = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator | Cylinders | Displacement (L) | Governor |";

test("bảng OCR mới n4016–4024: 35 dòng, mỗi (model + động cơ) chỉ một bản ghi ở koten", () => {
  // koten-ocr-2 mục 3 thêm bảng riêng "(OCR, kW làm tròn như tờ in)" dưới các nguồn n4016 / 4018 / 4021 / 4022: không tính ở đây.
  const nw = recs.filter((o) => o.n >= 4016 && o.n <= 4024 && !/kW làm tròn/.test(o.title));
  assert.equal(nw.length, 35);
  for (const o of nw) {
    const same = recs.filter((x) => C.keyOf(x.genset) === C.keyOf(o.genset) && C.keyOf(x.model) === C.keyOf(o.model));
    assert.equal(same.length, 1, `${o.genset} ${o.model}`);
  }
  const kb = nw.find((o) => o.genset === "KB1000D5");
  assert.equal(kb.model, "8M33G1100/5");
  assert.deepEqual(kb.power, { prime: { kW: 800, kVA: 1000 }, standby: { kW: 880, kVA: 1100 } });
  assert.equal(kb.freq, 50);
  assert.deepEqual(["cyl", "disp", "gov"].map((k) => spec(kb, k)), ["V8", "26.14", "ECU"]);
  const kdp = nw.find((o) => o.genset === "KDP-850");
  assert.equal(kdp.freq, 60);
  assert.equal(kdp.model, "4006-23TAG3A");
});

test("bảng OCR cũ cùng URL (4003–4008, 4013): giữ mọi dòng cũ, chỉ thêm Cylinders / Displacement (L) / Governor", () => {
  for (const n of [4003, 4004, 4005, 4006, 4007, 4008, 4013]) {
    const t = S.specTables.find((x) => x.n === n);
    assert.equal(t.header[0], ADDED, `n${n}`);
    for (const r of t.rows) assert.equal(r.split("|").length, 12, `n${n} ${r}`);
  }
  const kb = recs.find((o) => o.n === 4005 && o.genset === "KB135D5");
  assert.deepEqual(["cyl", "disp", "gov"].map((k) => spec(kb, k)), ["6", "6.75", "Electronic"]);
  // KB30D5: hai lượt đọc khác mã động cơ ("4M06G35/5" chỉ lượt D) → dòng cũ không thêm ô.
  // Mã đọc sai của lượt cũ "KB30DS": chữ bảng giữ nguyên, bản ghi mang KB30D5 (ngoại lệ setgenset, koten-ocr-2 mục 2).
  const k30 = recs.find((o) => o.n === 4005 && o.genset === "KB30D5");
  assert.ok(k30);
  assert.equal(spec(k30, "cyl"), undefined);
});

test("tờ đơn KF20D6 (n4024): số của tờ, mã tổ máy theo tên tệp", () => {
  const o = recs.find((x) => x.n === 4024);
  assert.equal(o.genset, "KF20D6");
  assert.equal(o.model, "4DW81-28D");
  assert.deepEqual(o.power, { prime: { kW: 16, kVA: 20 }, standby: { kW: 17.6, kVA: 22 } });
  assert.equal(o.freq, 60);
  assert.deepEqual(["cyl", "disp", "gov"].map((k) => spec(o, k)), ["4", "2.27", "Mechanical"]);
  const src = fs.readFileSync(path.join(ROOT, "sources", "koten-power", "4024.md"), "utf8");
  assert.match(src.split("\n")[0], /KF20D6%20Data%20Sheet\.pdf$/);
});
