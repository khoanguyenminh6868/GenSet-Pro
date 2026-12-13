// PDF đợt 4c (Khoa duyệt 13/12/2026): gfe-power nhiều bản tờ của một tổ máy + động cơ → nạp MỘT bản chỉ khi mọi số đọc ra giống hệt
// (`SAME_READ` / `readSum` / `readDiff` của sheet-datasheets.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const { readSum, readDiff } = await import("./sheet-datasheets.mjs");
const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "gfe-power.json"), "utf8"));
const fmt = C.SHEET_FORMATS.find((f) => f.supplierId === "gfe-power" && f.format === "gfeG");
const sheets = cn.specTables.filter((t) => C.isSheetNo(+t.n) && fmt.title.test(t.title));

test("readSum: nhãn không so, số / ô có-không thì so", () => {
  const a = { genset: "X", engine: "E1", power: { prime: { kW: 10 } }, specs: [{ key: "oil", label: "Oil", value: "8", unitCell: "L" }] };
  const b = { ...a, specs: [{ key: "oil", label: "Lube oil capacity", value: "8", unitCell: "L" }] };
  assert.equal(readSum(a), readSum(b));
  const c = { ...a, specs: [] };
  assert.notEqual(readSum(a), readSum(c));
  assert.equal(readDiff([a, c]), "specs: oil");
  assert.equal(readDiff([a, { ...a, power: { prime: { kW: 11 } } }]), "power");
});

test("mỗi tổ máy + động cơ chỉ một tờ gfeG; ba bảng cũ cùng URL được đọc lại, không nhân đôi", () => {
  const seen = new Map();
  for (const t of sheets) {
    const o = C.sheetPick("gfe-power", t.rows);
    assert.equal(t.title, `Datasheet: ${o.genset}`);
    const k = `${C.gensetKeyOf(o.genset)}|${C.keyOf(o.engine)}`;
    assert.ok(!seen.has(k), `${k}: n${seen.get(k)} và n${t.n}`);
    seen.set(k, t.n);
  }
  for (const [n, g] of [[1002, "GFE3000BSC"], [1005, "GFE2200CSC"], [1006, "GFE2000CSC"]]) {
    const ts = cn.specTables.filter((t) => t.n === n);
    assert.deepEqual(ts.map((t) => t.title), [`Datasheet: ${g}`], `n${n}`);
  }
  assert.ok(sheets.length >= 56, String(sheets.length));
});
