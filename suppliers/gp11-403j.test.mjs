// node --test suppliers/gp11-403j.test.mjs — green-power-generators n1257 tờ GP11 SH/P-SV (GP11_403J của web/catalog.js, sua-nho-1512-3 C3,
// Khoa duyệt 15/12/2026): ô "Brand and model" ghi "403J-11G (M)" ("(M)" = điều tốc Mechanical của chính tờ) → model động cơ "403J-11G",
// cùng khoá với 8 NCC khác. Ngoại lệ TƯỜNG MINH một tờ: dòng nguyên văn đổi thì hết hiệu lực; không nới luật chung (ngoặc khác giữ như đọc).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const GP = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "green-power-generators.json"), "utf8"));
const n1257 = (s) => C.fromSupplier(s, []).filter((r) => r.n === 1257 && r.kind === "engine");

test("tờ GP11 SH/P-SV n1257: model động cơ 403J-11G (khoá 403J11G), xi lanh / dung tích của tờ giữ nguyên", () => {
  const t = GP.specTables.find((x) => x.n === 1257);
  assert.ok(t.rows.includes("403J-11G (M)"), "dòng nguyên văn còn trong cn/");
  const rs = n1257(GP);
  assert.equal(rs.length, 1);
  assert.equal(rs[0].model, "403J-11G");
  assert.equal(C.keyOf(rs[0].model), "403J11G");
  assert.equal(rs[0].genset, "GP11 SH/P-SV");
  const spec = (k) => rs[0].specs.find((x) => x.key === k)?.value;
  assert.equal(spec("cyl"), "3");
  assert.equal(spec("disp"), "1130 cc");
});

test("dòng nguồn đổi chữ → ngoại lệ hết hiệu lực (đọc như cũ); không nới luật chung", () => {
  const edit = (from, to) => ({ ...GP, specTables: GP.specTables.map((t) => (t.n === 1257 ? { ...t, rows: t.rows.map((r) => (r === from ? to : r)) } : t)) });
  // Chữ khác (thêm khoảng trắng / ngoặc khác) không khớp dòng nguyên văn: model đọc như bộ đọc chung.
  assert.equal(n1257(edit("403J-11G (M)", "403J-11G (E)"))[0].model, "403J-11G (E)");
  assert.equal(n1257(edit("403J-11G (M)", "403J-11G  (M)"))[0]?.model === "403J-11G", false);
});
