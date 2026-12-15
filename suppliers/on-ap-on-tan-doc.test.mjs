// node --test suppliers/on-ap-on-tan-doc.test.mjs — bộ đọc nhãn ISO 8528-5 (on-ap-on-tan-sua C4, Khoa duyệt 15/12/2026; chồng PR C1–C3):
//   (1) "| Steady-state voltage deviation | ≤±1%" (kaihua 242 tờ dưới "GENERATING SET DATA"; xinhengxin 2 dòng bảng chung) → `vreg`;
//   (2) "| Governing Class | ISO 8528 G2 / G3" (fg-wilson 62 tờ) → `iso8528` của tổ máy; "ISO 8528" không cấp, "IS0 8528 G3", "ISO 8528 3G"
//       không đọc. Bảng tờ lưu (`cn/`, `datasheets/`) chỉ giữ dòng bộ đọc giữ: hai nhãn này được thêm vào `rows` (dựng lại từ sources/).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as SW from "./spec-wants.mjs";
import { specRowCells, modelFacts } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const J = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const srcLines = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n").slice(4);
const recsOf = (id) => C.fromSupplier(J(id));
const specOf = (o, key) => (o?.specs || []).filter((x) => x.key === key).map((x) => x.value);

test("(2) fg-wilson 'Governing Class | ISO 8528 Gx' → iso8528 của tổ máy, chỉ dạng ISO 8528 G1–G4", () => {
  const got = (n) => [...new Set(specOf(C.sheetPick("fg-wilson", srcLines("fg-wilson", n)), "iso8528"))];
  // n1052 2206A-E13TAG5 dòng 73 "| Governing Class | ISO 8528 G3"; n1014 "… G2".
  assert.deepEqual(got(1052), ["G3"]);
  assert.deepEqual(got(1014), ["G2"]);
  // n1001 "| Governing Class | ISO 8528" (không cấp), n1068 "ISO 8528 3G", n1076 / 1077 / 1078 "IS0 8528 G3" (chữ số 0): không đọc.
  assert.deepEqual(got(1001), []);
  for (const n of [1068, 1076, 1077, 1078]) assert.deepEqual(got(n), [], `n${n}`);
  // Bảng lưu giữ dòng nhãn (đọc lại từ rows ra cùng kết quả như từ chữ nguồn) và bản ghi tổ máy mang ô.
  const t = J("fg-wilson").specTables.find((x) => x.n === 1052);
  assert.ok(t.rows.includes("| Governing Class | ISO 8528 G3"));
  const rs = recsOf("fg-wilson").filter((o) => o.n === 1052);
  assert.ok(rs.length && rs.some((o) => specOf(o, "iso8528").includes("G3")));
  let n = 0;
  for (const s of J("fg-wilson").specTables) if (s.rows.some((l) => /^\| Governing Class \| ISO 8528 G[23]$/.test(l))) n++;
  assert.equal(n, 62);
});

test("(1) kaihua 'Steady-state voltage deviation' → vreg (ô của dòng tổ máy; C1: ô của dòng thắng)", () => {
  const o = C.sheetPick("kaihua-genset", srcLines("kaihua-genset", 1008));
  assert.deepEqual(specOf(o, "vreg"), ["≤±1%"]);
  // "Steady-state frequency band" vẫn là freg của tổ máy như cũ.
  assert.deepEqual(specOf(o, "freg"), ["≤1.5%"]);
  let n = 0;
  for (const s of J("kaihua-genset").specTables) if (s.rows.includes("| Steady-state voltage deviation | ≤±1%")) n++;
  assert.equal(n, 242);
  // Bảng chung (SPECS): nhãn ISO vào vreg, không vào voltage.
  assert.equal(C.specKey("Steady-state voltage deviation"), "vreg");
  assert.equal(C.specKey("Transient voltage deviation"), null);
  // Dòng kaihua ±1 % đạt HSMT ±1 % theo ô của chính dòng.
  const r = recsOf("kaihua-genset").find((x) => x.n === 1008 && specOf(x, "vreg").length);
  assert.ok(r);
  // Số của TỔ MÁY: `rowOnly`, không vào fact model đầu phát (dòng NCC khác cùng đầu phát không dùng số tổ máy kaihua).
  assert.ok(r.specs.filter((x) => x.key === "vreg").every((x) => x.rowOnly));
  const cat = C.build([J("kaihua-genset")]), facts = modelFacts(cat, [J("kaihua-genset")]);
  assert.equal([...facts.values()].flat().filter((f) => f.key === "vreg" && /Steady-state voltage deviation/.test(f.line || "")).length, 0);
  const cells = specRowCells({ supplierId: "kaihua-genset", n: r.n, line: r.line, specs: r.specs }, null);
  assert.equal(SW.scoreRow({ avr: 1 }, [], null, { row: cells }).score, SW.POINTS.avr);
});
