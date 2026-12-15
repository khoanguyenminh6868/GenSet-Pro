// node --test suppliers/o-dinh-so.test.mjs — o-dinh-so (Khoa 15/12/2026, C3 của cau-hoi/soat-1741): ô công suất dính số + tốc độ không
// dấu ngăn ("961500", "8901500"). Kiểm tay 15/12/2026 (báo cáo nghiem-thu/tach-dieu-kien.md nhánh dieu-phoi): hai ô của fdk-energy đọc
// ĐÚNG qua ngoại lệ tường minh POWER_CELL_FIX (dong-co-chuan-hoa-43, Khoa 14/12/2026) — 6BT5.9G2 96 kW @1500 (cặp 96 / 106 cùng tổ máy
// 80 / 88 kW còn ở keypower n1579 và jinlongteng n101), 8M33D975E310 890 kW @1500 (tờ ghi standby 975/1500, tổ máy 800 / 880 kW).
// Quét MỌI ô của suppliers/cn: ngoài hai ô đó chỉ còn power-hf n102 "22/-331500" (không bản ghi nào đọc). Ô dính số mới (cào lại) làm
// test đỏ: soát tay, thêm ngoại lệ tường minh nếu đọc được chắc, KHÔNG nới luật đọc chung.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { POWER_CELL_FIX } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(HERE, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog;
const DIR = path.join(HERE, "cn");
const SUPS = fs.readdirSync(DIR).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8")));
// Số + tốc độ chuẩn dính liền, không có chữ số / dấu chấm / phẩy / "/" đứng sát hai đầu.
const GLUE = /(?<![\d.,/])(\d{1,4})(1500|1800|3000|3600)(?![\d.,])/;
// Nhãn dòng nói tốc độ (chỉ nhãn của chính dòng: tiêu đề bảng có "rpm" ở cột khác thì ô khối lượng 11500 kg không là ô dính số).
const SPEED_LABEL = /rpm|r\/min|speed|转速|转\/分|rev\/min/i;
const KNOWN = ["fdk-energy|1007|961500", "fdk-energy|1274|8901500", "power-hf|102|22/-331500"];
const srcLines = (sid, n) => fs.readFileSync(path.join(HERE, "sources", sid, `${n}.md`), "utf8").split(/\r?\n/).map((l) => l.trim());

test("mọi ô dính số + tốc độ ở dòng nhãn tốc độ của suppliers/cn: đúng ba ô đã soát tay", () => {
  const hits = [];
  for (const s of SUPS) for (const t of s.specTables || []) for (const r of [...(t.header || []), ...(t.rows || [])]) {
    const cells = String(r).split("|").map((c) => c.trim()).filter((c, i, a) => i > 0 || c !== "" || a.length === 1);
    // Nhãn ở một trong hai ô đầu ("| Dongfeng) | Displacement | …" của tờ PDF lệch ô); ô giữa dòng máy ("Electronic speed controller"
    // của sdec n2006) không là nhãn.
    const lab = cells.slice(0, 2).findIndex((c) => SPEED_LABEL.test(c));
    if (lab < 0) continue;
    for (const c of cells.slice(lab + 1)) if (GLUE.test(c)) hits.push(`${s.id}|${t.n}|${c}`);
  }
  assert.deepEqual([...new Set(hits)].sort(), [...KNOWN].sort());
});

test("hai ô fdk-energy có ngoại lệ POWER_CELL_FIX; ô power-hf n102 không bản ghi nào đọc", () => {
  for (const k of KNOWN.slice(0, 2)) {
    const [s, n, cell] = k.split("|");
    assert.ok(POWER_CELL_FIX.some((e) => e.s === s && e.n === Number(n) && e.cell === cell), k);
  }
  const hf = SUPS.find((s) => s.id === "power-hf");
  const read = (CAT.fromSupplier(hf) || []).flatMap((r) => r.specs || []).filter((sp) => String(sp.value ?? "").includes("331500"));
  assert.deepEqual(read, []);
});

test("căn cứ kiểm tay: 96 / 106 kW @1500 của 6BT5.9-G2 còn ở tờ NCC khác cùng tổ máy 80 / 88 kW; tờ fdk-energy còn đủ dòng", () => {
  const kp = srcLines("keypower", 1579);
  assert.ok(kp.includes("| Prime power/Speed | 96/1500 (kW/rpm)") && kp.includes("| Standby power/Speed | 106/1500 (kW/rpm)"));
  assert.ok(srcLines("jinlongteng-fujian", 101).some((l) => l.startsWith("| JDC110 | 80 | 100 | 88 | 110 | 6BT5.9-G2 | 96 | 106 |")));
  const a = srcLines("fdk-energy", 1007), b = srcLines("fdk-energy", 1274);
  for (const l of ["| Prime Power | 80KW/100KVA", "| Standby Power | 88KW/110KVA", "| Engine Model | 6BT5.9G2"]) assert.ok(a.includes(l), l);
  for (const l of ["| Prime Power | 800KW/1000KVA", "| Standby Power | 880KW/1100KVA", "| Engine Model | 8M33D975E310"]) assert.ok(b.includes(l), l);
});
