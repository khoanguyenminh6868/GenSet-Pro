// node --test suppliers/qua-tai-senci.test.mjs — qua-tai-senci (30/11/2026): a label sheet of two label | value pairs per line (W === 3)
// whose part headings and labels are spaced Han ("| 柴 油 机 技 术 | | |", "| 型 号 | SC314G300D7 | 结 构 | 一体式", senci-jiangsu n113).
// Rows are read from suppliers/cn so the source text stays verbatim.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));

test("headingOf: spaced Han part headings and the 技术 suffix", () => {
  assert.equal(CAT.headingOf("柴 油 机 技 术"), "engine");
  assert.equal(CAT.headingOf("发电机技术"), "alternator");
  assert.equal(CAT.headingOf("柴油机技术参数"), "engine"); // unchanged
  assert.equal(CAT.headingOf("Engine"), "engine"); // unchanged
});

test("senci n113: engine + alternator records, the alternator's overload from the line's second pair", () => {
  const s = sup("senci-jiangsu"), t = s.specTables.find((x) => +x.n === 113 && x.rows.some((r) => r.includes("过载能力")));
  assert.ok(t.rows.includes("| 柴 油 机 技 术 | | |"));
  assert.ok(t.rows.includes("| 额定功率（KW） | 300 | 过载能力 | 过载 10%一小时"));
  const recs = CAT.fromSupplier({ ...s, specTables: [t] }, []);
  assert.deepEqual(recs.map((o) => `${o.kind} ${o.model}`).sort(), ["alternator SC314G300D7", "engine YCMJ12520-D40"]);
  const alt = recs.find((o) => o.kind === "alternator");
  assert.deepEqual(alt.specs.filter((x) => x.key === "altOverload").map((x) => x.value), ["过载 10%一小时"]);
  // the genset's site conditions on the same line pairs stay `ambient`, not the alternator's
  assert.deepEqual(alt.specs.filter((x) => x.key === "ambient").map((x) => x.value).sort(), ["-15℃～45℃", "≤1000M"].sort());
});

test("slong n107: a Latin first cell with empty cells ('| Engine | |') is not a part heading", () => {
  const s = sup("slong-power"), t = s.specTables.find((x) => +x.n === 107 && x.rows.includes("| Engine | |"));
  assert.ok(t);
  const recs = CAT.fromSupplier({ ...s, specTables: [t] }, []);
  assert.equal(recs.filter((o) => o.kind === "engine").length, 0, recs.map((o) => `${o.kind} ${o.model}`).join(", "));
});

test("second pair on a W === 3 sheet only when cells 1 and 3 are labels", () => {
  // two pairs per line: the second pair is read; a line whose first cell is a figure is not a label | value | label | value line
  const sheet = (last) => CAT.fromSupplier({ id: "x", specTables: [{ n: 1, header: [], rows: [
    "| 发电机技术 | | |", "| 型号 | SC314G300D7 | 结构 | 一体式", "| 绝缘等级 | H 级 | 功率因素 | 0.8 滞后", last] }] }, []);
  const amb = (recs) => { assert.equal(recs.length, 1); return recs.flatMap((o) => (o.specs || []).filter((x) => x.value === "≤1000M").map((x) => x.value)); };
  assert.deepEqual(amb(sheet("| 启动方式 | 电启动 | 海拔高度 | ≤1000M")), ["≤1000M"]);
  assert.deepEqual(amb(sheet("| 40 | 电启动 | 海拔高度 | ≤1000M")), []);
});
