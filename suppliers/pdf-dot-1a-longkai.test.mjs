// node --test suppliers/pdf-dot-1a-longkai.test.mjs — PDF đợt 1a, đọc lại longkai-power (Khoa 13/12/2026 "Đọc lại đi"): 165 tờ đã
// có bảng cũ "Datasheet: Download" (bộ đọc chung hai cột) + tờ mới LG100WP-60HZ, đọc bằng SHEET_FORMATS "longkaiLG". Dòng lấy từ
// bảng tờ đã lưu trong cn/longkai-power.json. Kết quả của các ngoại lệ đã chốt theo n (LONGKAI_HEAD_KW soát #1542 N4, dropspec xi
// lanh / tờ thân khác động cơ điều phối 21/11/2026, tiêu hao Khoa 24/11/2026) phải giữ nguyên sau khi đọc lại.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "longkai-power.json"), "utf8"));
const F = C.SHEET_FORMATS.find((f) => f.supplierId === "longkai-power");
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && F.title.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const at = (n, kind = "engine") => recs.find((o) => o.n === n && o.kind === kind);
const val = (o, key) => ((o.specs || []).find((x) => x.key === key) || {}).value;
const enc = (o, key) => ((o.encSpecs || []).find((x) => x.key === key) || {}).value;

test("160 tờ đọc bằng mẫu mới, đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề; 4 tờ tự mâu thuẫn giữ bảng cũ", () => {
  assert.equal(sheets.length, 160, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("longkai-power", t.rows);
    assert.ok(o && o.engine, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
  // LG700SC (đầu tờ SC33W1150D2, thân SC33G1150D2), LG110SD / LG150SD / LG200SD (đầu tờ "LG…SD", thân "LG…C"): không đọc lại.
  const old = S.specTables.filter((t) => C.isSheetNo(t.n) && t.title === "Datasheet: Download");
  assert.deepEqual([...new Set(old.map((t) => t.n))].sort(), [1022, 1029, 1031, 1034]);
  // n1064 / n1147: cùng tệp với n1062 / n1146 ở CDN khác (cùng sha256): một tờ.
  assert.ok(!S.specTables.some((t) => t.n === 1064 || t.n === 1147));
});

test("LONGKAI_HEAD_KW: 114 tờ đọc lại cho đúng kW / kVA của danh sách cũ; 3 tờ không đọc lại vẫn theo danh sách", () => {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, "fixtures", "longkai-head-kw.json"), "utf8"));
  assert.equal(list.length, 117);
  for (const [n, genset, line, kW, kVA] of list) {
    const o = recs.find((x) => x.n === n && x.kind === "engine");
    assert.ok(o, `n${n}`);
    assert.equal(o.genset, genset, `n${n}`);
    assert.deepEqual(o.power?.prime, { kVA, kW }, `n${n} ${genset}`);
    if (![1022, 1029, 1034].includes(n)) assert.ok(o.lines.rows.includes(line), `n${n}`);
  }
});

test("dòng 'Standby Power' đầu tờ là standby (bảng cũ đọc 'Rated standard power' là rated); kVA phải trùng bảng", () => {
  assert.deepEqual(at(1001).power, { prime: { kVA: 68.75, kW: 55 }, standby: { kVA: 75.63, kW: 60.5 } });
  for (const o of recs.filter((x) => F.title.test(x.title))) assert.equal(o.power?.rated, undefined, `n${o.n}`);
  // n1016 đầu tờ 481.25 kVA, bảng 481.28: tờ tự mâu thuẫn, không đọc standby.
  assert.equal(at(1016).power.standby, undefined);
  // "704W/880KVA" (W không K): kVA giữ, không kW.
  assert.deepEqual(at(1110).power.standby, { kVA: 880 });
});

test("n1012, n1013 \"250KW312.5KVA\" (thiếu /) và n1050 \"Prime Power: | 25KW/31.25KVA\" (tách ô): kW tổ máy theo dòng đó (soát #1551 câu 2)", () => {
  assert.deepEqual(at(1012).power.prime, { kVA: 312.5, kW: 250 });
  assert.deepEqual(at(1013).power.prime, { kVA: 312.5, kW: 250 });
  assert.deepEqual(at(1050).power.prime, { kVA: 31.25, kW: 25 });
  // n1061 LG80C ghi "75KW/93.75KVA": khác số trong tên, không đọc kW (soát #1551 N2).
  assert.equal(at(1061).power.prime.kW, undefined);
});

test("5 tờ cờ absurd (soát #1542 N4): giữ chỉ kVA", () => {
  for (const n of [1053, 1094, 1107, 1158, 1165]) assert.equal(at(n).power.prime.kW, undefined, `n${n}`);
});

test("ngoại lệ dropspec cũ (nay `drop` của mẫu): kết quả giữ nguyên", () => {
  for (const n of [1158, 1159, 1016]) assert.equal(val(at(n), "cyl"), undefined, `n${n}`);
  for (const [n, keys] of [[1053, ["cyl", "bore", "fuel", "fuel75", "fuel50"]], [1069, ["bore", "fuel", "fuel75", "fuel50"]], [1144, ["cyl", "bore", "fuel", "fuel75", "fuel50"]], [1107, ["fuel", "fuel75", "fuel50"]]])
    for (const k of keys) assert.equal(val(at(n), k), undefined, `n${n} ${k}`);
  assert.equal(val(at(1069), "cyl"), "6 in line");
  // n1166 (tờ mới): nén 18 ≠ depco 17.5 → bỏ ô nén (câu 3).
  assert.equal(val(at(1166), "compr"), undefined);
  // n1074 LG160C QSL8.9-G2 "17.3：1" (một nguồn, số khuôn của tờ QSB; Khoa duyệt 13/12/2026): bỏ riêng ô nén, số khác giữ.
  assert.equal(val(at(1074), "compr"), undefined);
  assert.equal(val(at(1074), "cyl"), "6 in line");
  assert.ok(at(1074).lines.rows.includes("| Compression ratio | 17.3：1"));
  // QSNT-G1 (n1080) 14, QSK38-G6 (n1111) 14.5: giữ.
  assert.equal(val(at(1080), "compr"), "14.0：1");
  assert.equal(val(at(1111), "compr"), "14.5:1");
});

test("tiêu hao ≈ 0,06 L/kWh (Khoa 24/11/2026: n1085 LG288C, n1104 LG520C): luật kiểm chéo của tờ tự bỏ, không cần ngoại lệ", () => {
  for (const n of [1085, 1104]) for (const k of ["fuel", "fuel75", "fuel50"]) assert.equal(val(at(n), k), undefined, `n${n} ${k}`);
  assert.equal(at(1085).power.prime.kW, 288);
  // n1055 / n1056 (LG50C / LG60C, cùng dòng "50% … 9.1" của n1085): ngoại lệ cũ ghi tổ máy LG288C nên chưa từng áp; giữ như cũ.
  assert.equal(val(at(1055), "fuel"), "17.6");
});

test("kích thước / khối lượng theo bản trần (Open) và bản có vỏ (Silent); tờ hai bản có vỏ (Denyo / Atlas) không đọc", () => {
  const e = at(1001);
  assert.equal(val(e, "dims"), "1900*800*1250");
  assert.equal(val(e, "weight"), "1500");
  assert.equal(enc(e, "dims"), "2688*1080*1450");
  assert.equal(enc(e, "weight"), "2000");
  assert.equal(val(at(1023), "weight"), undefined);
  assert.equal(enc(at(1023), "weight"), undefined);
});

test("động cơ, đầu phát, BĐK, tần số; ô nạp khí bị cắt giữ nguyên văn (spec-standard CUT_JOIN_LINES ghép)", () => {
  const e = at(1001), a = at(1001, "alternator");
  assert.equal(e.model, "SC4H95D2");
  assert.equal(a.model, "LK224F");
  assert.equal(e.other, "LK224F");
  assert.equal(e.freq, 50);
  assert.equal(val(e, "controller"), "DSE6120MK3");
  assert.equal(val(a, "ip"), "IP 23");
  assert.equal(val(e, "ip"), undefined);
  assert.equal(val(at(1073), "asp"), "Turbo,");
  const w = at(1166);
  assert.equal(w.genset, "LG100WP");
  assert.equal(w.model, "WP6D132E201");
  assert.equal(w.freq, 60);
  assert.equal(val(w, "speed"), "1800");
});
