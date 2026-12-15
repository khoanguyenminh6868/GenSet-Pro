// koten-ocr-2 (Khoa duyệt 14/12/2026 qua điều phối; việc tiếp sau #1686, bàn giao `nghiem-thu/koten-ocr-2-ban-giao.md` nhánh dieu-phoi):
//  (1) bảng OCR cũ KHÁC URL (n4001 / 4002 Cummins "(5)", 4009 / 4010 Kofo, 4011 / 4012 Yangdong, 4014 / 4015 Perkins "(5)"): dòng cùng
//      tổ máy + động cơ + 4 số công suất với tệp mới cùng series + Hz chỉ được THÊM 3 ô Cylinders / Displacement (L) / Governor; nguồn
//      của ô thêm ghi trong .md của bảng cũ (URL + sha256 tệp mới + nguồn n chứa chữ OCR của tệp mới, n4025–4028 là nguồn mới).
//  (2) mã đọc sai của lượt cũ (KB30DS / KB60DS n4005, KP180DS5 n4014): ROW_EXCEPTIONS setgenset, chữ bảng giữ nguyên.
//  (3) dòng tờ tự làm tròn kW (kW ≠ 0,8 × kVA): ngoại lệ tường minh từng dòng, nạp như tờ in ở bảng "(OCR, kW làm tròn như tờ in)".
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
const trio = (o) => ["cyl", "disp", "gov"].map((k) => spec(o, k));
const src = (n) => fs.readFileSync(path.join(ROOT, "sources", "koten-power", `${n}.md`), "utf8");
const ADDED = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model | Alternator | Cylinders | Displacement (L) | Governor |";

test("mục 1: bảng OCR cũ khác URL chỉ được thêm 3 ô; dòng không khớp giữ nguyên chữ", () => {
  const want = { 4001: 30, 4002: 28, 4009: 8, 4010: 8, 4011: 10, 4012: 13, 4014: 23, 4015: 5 };
  for (const [n, k] of Object.entries(want)) {
    const t = S.specTables.find((x) => x.n === +n);
    assert.equal(t.header[0], ADDED, `n${n}`);
    const full = t.rows.filter((r) => r.split("|").length === 12);
    assert.equal(full.length, k, `n${n}: số dòng thêm ô`);
    for (const r of t.rows) assert.ok(src(n).includes(r), `n${n}: .md có dòng ${r}`);
  }
  const kc = recs.find((o) => o.n === 4001 && o.genset === "KC73D5");
  assert.deepEqual(trio(kc), ["4", "3.9", "Electronic"]);
  // KC50D5: tệp "(3)" không đủ 2 lượt cùng mã động cơ → dòng cũ không thêm ô.
  assert.ok(S.specTables.find((x) => x.n === 4001).rows.includes("| KC50D5 | 40 | 50 | 44 | 55 | 4BTA3.9-G2 |"));
  // Dòng cũ ở n4001 cùng mã tổ máy mà khác động cơ với tệp "(3)" (KTA19-G3A ↔ QSZ13-G10): không đụng.
  assert.ok(S.specTables.find((x) => x.n === 4001).rows.includes("| KC500D5 | 400 | 500 | 440 | 550 | KTA19-G3A |"));
  // Đầu phát cũ (ô thứ 7) giữ nguyên, ô thêm đứng sau.
  assert.ok(S.specTables.find((x) => x.n === 4014).rows.includes("| KP100D5 | 80 | 100 | 88 | 110 | 1104C-44TAG2 | 274C | 4 | | Electronic |"));
  // Nguồn của ô thêm: ghi URL + sha256 của tệp mới trong .md bảng cũ.
  assert.match(src(4001), /NGUỒN CỦA CÁC Ô THÊM: 50HZ Cummins Series Silent Diesel Generator Set\(3\)\.pdf .*sha256 9b6252524452/);
  assert.match(src(4009), /nguồn n4025/);
});

test("nguồn mới n4025–4028: URL tệp mới, chữ OCR 3 lượt, câu trích có trong tệp", () => {
  const want = { 4025: "50HZ%20Kofo%20Series%20Silent%20Diesel%20Generator%20Set(7).pdf", 4026: "50HZ%20Yangdong%20Series%20Silent%20Diesel%20Generator%20Set.pdf",
    4027: "60HZ%20Yangdong%20Series%20Silent%20Diesel%20Generator%20Set.pdf", 4028: "50HZ%20-%20Denyo%20Type%20Fawde%20Series%20Silent%20Diesel%20Generator%20Set.pdf" };
  for (const [n, f] of Object.entries(want)) {
    const s = S.sources.find((x) => x.n === +n);
    assert.ok(s.url.endsWith("/" + f), `n${n}`);
    for (const p of ["A", "B", "D"]) assert.match(src(n), new RegExp(`--- Chữ OCR lượt ${p} trang 1`));
  }
});

test("mục 2: mã đọc sai của lượt cũ sửa bằng ngoại lệ, chữ bảng giữ nguyên", () => {
  const t5 = S.specTables.find((x) => x.n === 4005), t14 = S.specTables.find((x) => x.n === 4014);
  assert.ok(t5.rows.some((r) => r.startsWith("| KB30DS |")) && t5.rows.some((r) => r.startsWith("| KB60DS |")));
  assert.ok(t14.rows.some((r) => r.startsWith("| KP180DS5 |")));
  assert.equal(recs.filter((o) => /^(KB30DS|KB60DS|KP180DS5)$/.test(o.genset)).length, 0);
  const kp = recs.find((o) => o.n === 4014 && o.genset === "KP180D5");
  assert.equal(kp.model, "1106A-70TAG3");
  assert.deepEqual(kp.power, { prime: { kW: 144, kVA: 180 }, standby: { kW: 160, kVA: 200 } });
  assert.deepEqual(trio(kp), ["6", "7.01", "Mechanical"]);
  const kb60 = recs.find((o) => o.n === 4005 && o.genset === "KB60D5");
  assert.deepEqual(trio(kb60), ["4", undefined, "Electronic"]);
  assert.equal(spec(recs.find((o) => o.n === 4005 && o.genset === "KB30D5"), "cyl"), undefined);
  // KP180D5 mới (50HZ Perkins) là cùng máy: không thêm bản ghi thứ hai.
  assert.equal(recs.filter((o) => o.genset === "KP180D5" && o.model === "1106A-70TAG3").length, 1);
});

test("mục 3: 11 dòng tờ làm tròn nạp như tờ in, bảng nối cuối mảng", () => {
  const t3 = S.specTables.filter((t) => /kW làm tròn như tờ in/.test(t.title));
  assert.deepEqual(t3.map((t) => `${t.n}:${t.rows.length}`), ["4026:1", "4028:1", "4016:2", "4018:3", "4021:1", "4022:3"]);
  assert.deepEqual(S.specTables.slice(-6), t3);
  const get = (g) => recs.find((o) => o.genset === g && /kW làm tròn/.test(o.title));
  assert.deepEqual(get("KP900D5").power, { prime: { kW: 728, kVA: 900 }, standby: { kW: 800, kVA: 1000 } });
  assert.deepEqual(get("KY31D5").power, { prime: { kW: 25, kVA: 31 }, standby: { kW: 28, kVA: 34 } });
  assert.equal(get("KDP-357").freq, 60);
  assert.deepEqual(trio(get("KC475D5")), ["6", "13", "ECU"]);
  // Không nạp: mã động cơ không đủ 2 lượt (KB18D5, KB29D6, KB38D6); đã có ở koten (KY75D5 n5001, KS15D5 n143, KS110D6 n5001);
  // không phải làm tròn (KWE00D6 / KWE55D6 / KR80D5).
  for (const g of ["KB18D5", "KB29D6", "KB38D6", "KY75D5", "KS15D5", "KS110D6", "KR80D5"]) assert.equal(get(g), undefined, g);
  for (const t of t3) for (const r of t.rows) assert.ok(src(t.n).includes(r), `n${t.n}: .md có dòng ${r}`);
  // Mỗi (tổ máy + động cơ) mục 3 chỉ một bản ghi ở koten.
  for (const t of t3) for (const r of t.rows) {
    const [g, , , , , e] = r.replace(/^\|\s*/, "").split("|").map((x) => x.trim());
    assert.equal(recs.filter((o) => C.keyOf(o.genset) === C.keyOf(g) && C.keyOf(o.model) === C.keyOf(e)).length, 1, `${g} ${e}`);
  }
});
