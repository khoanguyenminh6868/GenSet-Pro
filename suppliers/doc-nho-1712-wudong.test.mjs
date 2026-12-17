// node --test suppliers/*.test.mjs — doc-nho-1712 PR A (Khoa duyệt 17/12/2026, câu C1 cau-hoi/soat-1817.md nhánh dieu-phoi): bảng
// wudong-wuxi n105 (tổ máy WD250…WDE2750, hai bảng "型号 | 常用功率 | 备用功率 | 发动机 | 发电机 | 敞开式 | 静音型" trên
// "| | KVA | kW | KVA | kW | | | L*W*H(mm) | Veight(kg) | L*W*H(mm) | Veight(kg)") sau #1817 chỉ đọc kích thước kiểu hở. Nay:
// "Veight(kg)" (trang gõ sai) là khối lượng qua danh sách nhãn tường minh LABEL_TYPOS; `specs` có kích thước + khối lượng kiểu hở
// (như googol); `encSpecs` (bản chuẩn đọc) có cả hai bản: kiểu hở (same) và kiểu im lặng 静音型. Ô ">5035×1885×2450" (dấu ">")
// không phải số đúng: không vào encSpecs (ENC_NOT_EXACT). Mọi số so với ô của dòng nguồn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const src = fs.readFileSync(new URL("./sources/wudong-wuxi/105.md", import.meta.url), "utf8").split("\n").map((l) => l.trim());
const cellsOf = (l) => l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((x) => x.trim());
const recs = () => C.fromSupplier({ ...cn("wudong-wuxi"), specTables: cn("wudong-wuxi").specTables.filter((t) => +t.n === 105) }, []);

test("nhãn 'Veight(kg)' chỉ có ở wudong-wuxi n105 (toàn cn/), đúng hai bảng", () => {
  const hits = [];
  for (const f of fs.readdirSync(new URL("./cn/", import.meta.url)).filter((x) => x.endsWith(".json"))) {
    const s = JSON.parse(fs.readFileSync(new URL(`./cn/${f}`, import.meta.url), "utf8"));
    for (const t of s.specTables || []) if ([...(t.header || []), ...(t.rows || [])].some((l) => /veight/i.test(String(l)))) hits.push(`${s.id} ${t.n}`);
  }
  assert.deepEqual(hits, ["wudong-wuxi 105", "wudong-wuxi 105"]);
  assert.ok(src.includes("| | KVA | kW | KVA | kW | | | L*W*H(mm) | Veight(kg) | L*W*H(mm) | Veight(kg)"));
});

test("WD250: specs kích thước + khối lượng kiểu hở; encSpecs kiểu hở (same) + kiểu im lặng 静音型, đúng ô của dòng", () => {
  const row = "| WD250 | 250 | 200 | 275 | 220 | WD129TAD23 | WD274K | 3200×1100×1800 | 3000 | 4350×1650×1810 | 3600";
  assert.ok(src.includes(row));
  const of = recs().filter((r) => r.line === row);
  assert.deepEqual(of.map((r) => r.kind).sort(), ["alternator", "engine"]);
  for (const r of of) {
    assert.deepEqual(r.specs, [{ key: "dims", label: "L*W*H(mm)", value: "3200×1100×1800" }, { key: "weight", label: "Veight(kg)", value: "3000" }]);
    assert.deepEqual(r.encSpecs.map((x) => [x.key, x.build, x.value, !!x.same]).sort(), [
      ["dims", "enclosed", "4350×1650×1810", false], ["dims", "open", "3200×1100×1800", true],
      ["weight", "enclosed", "3600", false], ["weight", "open", "3000", true]]);
  }
});

test("42 dòng × 2 bản ghi: mỗi số là ô của dòng (ô 7 / 8 kiểu hở, 9 / 10 kiểu im lặng); ô '>5035×1885×2450' không vào encSpecs", () => {
  const all = recs();
  assert.equal(all.length, 84);
  let gt = 0;
  for (const r of all) {
    assert.ok(src.includes(r.line), r.line);
    const c = cellsOf(r.line);
    assert.equal(c.length, 11);
    assert.deepEqual(Object.fromEntries(r.specs.map((x) => [x.key, x.value])), { dims: c[7], weight: c[8] });
    const enc = Object.fromEntries(r.encSpecs.map((x) => [`${x.key}|${x.build}`, x.value]));
    assert.equal(r.encSpecs.length, Object.keys(enc).length);
    assert.equal(enc["dims|open"], c[7]); assert.equal(enc["weight|open"], c[8]); assert.equal(enc["weight|enclosed"], c[10]);
    if (c[9].startsWith(">")) { gt++; assert.equal(enc["dims|enclosed"], undefined); } else assert.equal(enc["dims|enclosed"], c[9]);
  }
  assert.equal(gt, 14); // 7 dòng WDE… × (động cơ + đầu phát)
});

test("NCC khác không đổi: googol n119 (cùng bố cục, nhãn 'Weight (kg)') vẫn đọc như #1817", () => {
  const g = C.fromSupplier({ ...cn("googol"), specTables: cn("googol").specTables.filter((t) => +t.n === 119) }, []);
  const e = g.find((r) => r.kind === "engine" && r.genset === "GPDG3300E");
  assert.deepEqual(e.specs, [{ key: "dims", label: "Dimension (L×W×H mm)", value: "7250×2900×3300" }, { key: "weight", label: "Weight (kg)", value: "20500" }]);
});
