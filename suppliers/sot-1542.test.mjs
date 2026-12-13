// node --test suppliers/sot-1542.test.mjs — soát #1542 N1 / N2 / N4 (brief điều phối 12/12/2026). Dòng lấy nguyên văn từ suppliers/cn.
// N1: "SP344CC" (mã động cơ Doosan, isCode bỏ vì dạng "<số>CC") là ĐỘNG CƠ ở aj-power n102 / long-gen n108 (ROLE_FIX_ROWS `engineCell`).
// N2: kachai n2004 SDK240D ô động cơ bị cắt "P126TI-": không bản ghi động cơ; đầu phát là cột Stamford như các dòng khác.
// N4: longkai tờ hai cột: kW tổ máy theo dòng tiêu đề "| … Generator | Prime Power: xKW/yKVA" của chính tờ (LONGKAI_HEAD_KW, danh sách tường minh).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const recs = (id, n) => { const s = cn(id); return C.fromSupplier({ ...s, specTables: s.specTables.filter((t) => t.n === n) }).filter((o) => o.n === n); };
const roles = (id, n, genset, re = /./) => recs(id, n).filter((o) => o.genset === genset && re.test(o.line || "")).map((o) => `${o.kind}:${o.model}:${o.other ?? ""}`).sort();

test("N1. SP344CC là động cơ (aj-power n102, long-gen n108); đầu phát giữ cột như các dòng khác", () => {
  assert.ok(cn("aj-power").specTables.some((t) => t.n === 102 && t.rows.includes("| AJ88 | 50hz | Three Phase | 1500 | 80.0 | 88.0 | | SP344CC | MA2114F | AJ88 Hyundai 50Hz")));
  assert.deepEqual(roles("aj-power", 102, "AJ88", /SP344CC/), ["alternator:MA2114F:SP344CC", "engine:SP344CC:MA2114F"]);
  assert.deepEqual(roles("long-gen", 108, "LGDO-88"), ["alternator:TAL-A44-C:SP344CC", "engine:SP344CC:TAL-A44-C"]);
  assert.deepEqual(roles("long-gen", 108, "LGDO-100"), ["alternator:TAL-A44-D:SP344CC", "engine:SP344CC:TAL-A44-D"]);
  // Dòng SP344CB cùng bảng: y như cũ.
  assert.deepEqual(roles("long-gen", 108, "LGDO-69"), ["alternator:TAL-A42-H:SP344CB", "engine:SP344CB:TAL-A42-H"]);
  assert.deepEqual(roles("aj-power", 102, "AJ66", /SP344CB/), ["alternator:MA2114D:SP344CB", "engine:SP344CB:MA2114D"]);
});

test("N2. kachai n2004 SDK240D 'P126TI-' (cắt chữ): không bản ghi động cơ; đầu phát S4L1D-D41 cột Stamford", () => {
  assert.ok(cn("kachai-hangzhou").specTables.some((t) => t.n === 2004 && t.rows.some((r) => r.startsWith("| SDK240D | 300 | 330 | 240 | 264 | P126TI- | | K314C | S4L1D-D41 |"))));
  assert.deepEqual(roles("kachai-hangzhou", 2004, "SDK240D"), ["alternator:S4L1D-D41:"]);
  assert.deepEqual(roles("kachai-hangzhou", 2004, "SDK220D"), ["alternator:S4L1D-D41:P126TI", "engine:P126TI:S4L1D-D41"]);
});

test("N4. longkai: kW tổ máy theo dòng 'Prime Power: xKW/yKVA' của chính tờ; tờ tự mâu thuẫn / dòng khác dạng / tờ absurd giữ chỉ kVA", () => {
  const prime = (n) => [...new Set(recs("longkai-power", n).map((o) => JSON.stringify(o.power?.prime ?? null)))];
  assert.deepEqual(prime(1001), [JSON.stringify({ kVA: 68.75, kW: 55 })]);
  assert.deepEqual(prime(1164), [JSON.stringify({ kVA: 3250, kW: 2600 })]);
  // Dòng tiêu đề khác số trong tên (LG50C "52KW/65KVA"), khác kVA bảng (LG136WP 170 vs 181.25: nay cả prime không đọc), "1000W" (W không K).
  for (const n of [1054, 1132, 1115]) assert.ok(prime(n).every((p) => !JSON.parse(p) || JSON.parse(p).kW == null), String(n));
  // Thiếu "/" (n1012 "250KW312.5KVA") và tách ô (n1050 "Prime Power: | 25KW/31.25KVA"): khớp tên + kVA bảng, soát #1551 câu 2 cho
  // thêm; từ PDF đợt 1a đọc lại (Khoa 13/12/2026) bộ đọc longkaiLG đọc được.
  assert.deepEqual(prime(1012), [JSON.stringify({ kVA: 312.5, kW: 250 })]);
  assert.deepEqual(prime(1050), [JSON.stringify({ kVA: 31.25, kW: 25 })]);
  // 9 tờ cờ absurd (row-flags): không đụng.
  for (const n of [1053, 1094, 1107, 1158, 1165]) assert.ok(prime(n).every((p) => !JSON.parse(p) || JSON.parse(p).kW == null), String(n));
  // Mọi bản ghi được thêm kW: dòng tiêu đề nguyên văn nằm trong chữ tờ, kW / kVA đúng số của dòng đó, kVA trùng ô "Rated prime power | kva".
  const all = C.fromSupplier(cn("longkai-power")), RE = /Prime Power:\s*(\d+(?:\.\d+)?)KW\/(\d+(?:\.\d+)?)KVA$/;
  let n = 0;
  for (const o of all) {
    if (o.n < 1001 || o.power?.prime?.kW == null) continue;
    const rows = (o.lines?.rows || []).map((x) => String(x).trim()), hl = rows.find((x) => RE.test(x));
    if (!hl) continue;
    const m = hl.match(RE), kva = rows.find((x) => /^\| Rated prime power \| kva \|/.test(x));
    if (+m[1] !== o.power.prime.kW) continue; // kW từ chỗ khác (không phải danh sách này)
    assert.equal(o.power.prime.kVA, +m[2], `${o.n} ${o.genset}`);
    assert.equal(+String(kva).split("|").pop(), +m[2], `${o.n} ${o.genset}`);
    n++;
  }
  assert.ok(n >= 230, String(n)); // 230 bản ghi / 117 tờ của LONGKAI_HEAD_KW (+ bản ghi đã có kW trùng dòng tiêu đề từ trước)
});
