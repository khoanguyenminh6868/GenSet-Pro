// node --test suppliers/stamford-mot-pha.test.mjs — tờ Stamford "Dedicated Single Phase" mẫu PI144 (stamford-mot-pha, Khoa duyệt
// 16/12/2026 C1 soát #1803): PI144G / PI144F / PI144D (stamford-avk-china n1101–1103) tự ghi "Dedicated Single Phase generators
// have 4 ends brought" và khối định mức chỉ có "| Series (V) | 220 | 230 | 240" + "| Parallel (V) | 110 | 115 | 120". `ratingsOf`
// không đọc khối này nên trước đây `sheetPhaseOf` ra null và fact của tờ (ổn định điện áp ±1 %, hiệu suất…) dùng cho cả tổ máy ba
// pha (HSMT 3 pha 25 kVA: 44 dòng ứng viên −297 / −300). Nay `stamfordDedicatedSingle` (ratings.mjs) là căn cứ pha 1 → phase 1.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts, phaseFits, sheetPhaseOf, sourceBothPhases } from "./config-bot.mjs";
import { stamfordDedicatedSingle, ratingsOf } from "./ratings.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const ID = "stamford-avk-china";
const text = (n, id = ID) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");

test("chữ của chính tờ: n1101–1103 có câu 'Dedicated Single Phase' và cặp Series (V) / Parallel (V); không dòng định mức đọc được", () => {
  for (const n of [1101, 1102, 1103]) {
    const t = text(n);
    assert.match(t, /\| Dedicated Single Phase generators have 4 ends brought/, `n${n}`);
    assert.match(t, /\n\| Series \(V\) \| 220 \| 230 \| 240 [^\n]*\n\| Parallel \(V\) \| 110 \| 115 \| 120 /, `n${n}`);
    assert.equal(ratingsOf(t).filter((r) => r.part === "alternator").length, 0, `n${n}`);
    assert.equal(stamfordDedicatedSingle(t), true, `n${n}`);
  }
});

test("sheetPhaseOf: n1101–1103 → 1 (không 'ghi cả hai'); 7 tờ còn lại của lô giữ như trước (3 hoặc null)", () => {
  for (const n of [1101, 1102, 1103]) {
    assert.equal(sheetPhaseOf(ID, n), 1, `n${n}`);
    assert.equal(sourceBothPhases(ID, n), false, `n${n}`);
  }
  const want = { 1100: 3, 1104: 3, 1105: 3, 1106: 3, 1107: 3, 1108: 3, 1109: 3 };
  for (const [n, p] of Object.entries(want)) {
    assert.equal(sheetPhaseOf(ID, Number(n)), p, `n${n}`);
    assert.equal(stamfordDedicatedSingle(text(n)), false, `n${n}`);
  }
  // Tờ một pha mẫu khác giữ đường cũ: n1085 S1L2-R1 ("| 50 | Series (V) |", đọc được định mức) vẫn 1 qua ratingsOf, không qua hàm mới.
  assert.equal(stamfordDedicatedSingle(text(1085)), false);
  assert.equal(sheetPhaseOf(ID, 1085), 1);
});

test("stamfordDedicatedSingle cần ĐỦ hai ý của tờ, không suy từ điện áp", () => {
  const t = text(1101);
  assert.equal(stamfordDedicatedSingle(t.replace("Dedicated Single Phase generators", "Generators")), false, "thiếu câu một pha");
  assert.equal(stamfordDedicatedSingle(t.replace(/\| Parallel \(V\) \|/g, "| Other (V) |")), false, "Series không có Parallel ngay dưới");
  assert.equal(stamfordDedicatedSingle(t.replace("| Series (V) | 220", "| Series Star (V) | 220")), false, "có dòng Star");
  assert.equal(stamfordDedicatedSingle(t.replace(/\| Series \(V\) \|[^\n]*\n\| Parallel/g, "| Parallel")), false, "chỉ có Parallel");
  assert.equal(stamfordDedicatedSingle("| Dedicated Single Phase generators have 4 ends brought\n| 220 | 230 | 240"), false, "chỉ có điện áp");
  assert.equal(stamfordDedicatedSingle(""), false);
});

test("modelFacts: mọi fact của n1101–1103 mang phase 1 (tổ máy ba pha không nhận), fact 7 tờ còn lại không đổi pha", () => {
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${ID}.json`), "utf8"));
  const NS = [1100, 1101, 1102, 1103, 1104, 1105, 1106, 1107, 1108, 1109];
  const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
  const alt = (m) => ({ key: C.keyOf(m), model: m, make: "Stamford", uses: [] });
  const models = ["PI144G", "PI144F", "PI144D", "PI734B", "UCI274E", "UCI274H"];
  const f = modelFacts({ engines: [], alternators: models.map(alt) }, [only]);
  for (const [m, n] of [["PI144G", 1101], ["PI144F", 1102], ["PI144D", 1103]]) {
    const xs = (f.get(`alternator:${C.keyOf(m)}`) || []).filter((x) => x.n === n);
    assert.ok(xs.length >= 5, `${m}: ${xs.length}`);
    assert.ok(xs.every((x) => x.phase === 1), m);
    assert.ok(xs.some((x) => x.key === "vreg"), `${m}: có fact ổn định điện áp`);
    assert.ok(xs.every((x) => !phaseFits(x, 3) && phaseFits(x, 1) && !phaseFits(x, null)), m);
  }
  for (const m of ["PI734B", "UCI274E", "UCI274H"]) {
    const xs = (f.get(`alternator:${C.keyOf(m)}`) || []).filter((x) => NS.includes(x.n));
    assert.ok(xs.length > 0 && xs.every((x) => x.phase === 3), m);
  }
});
