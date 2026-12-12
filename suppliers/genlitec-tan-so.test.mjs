// node --test suppliers/genlitec-tan-so.test.mjs — genlitec sau cào lại 15 NCC (cao-lai-15-ncc-2): 5 trang mà tên trang ghi một tần số,
// dòng "Frequency:" + "Speed:" của chính bảng ghi tần số kia → tần số theo dòng của bảng (`setfreq`, điều phối 12/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const s = JSON.parse(fs.readFileSync(new URL("./cn/genlitec.json", import.meta.url), "utf8"));
const recs = C.fromSupplier(s);
const CASES = [[433, "BF8M1015C-LA G1B", 60, 50], [465, "BF8M1015CP-LA G1B", 50, 60], [481, "BF8M1015CP-LA G2B", 50, 60], [493, "BF8M1015CP-LA G3B", 50, 60], [504, "HC12V132ZL-LAG2B", 50, 60]];

test("nguồn: tên trang và dòng Frequency / Speed của bảng ghi hai tần số khác nhau", () => {
  for (const [n, , title, freq] of CASES) {
    const t = s.specTables.find((x) => x.n === n);
    assert.match(t.title, new RegExp(`${title}Hz`), `n${n}`);
    assert.ok(t.rows.includes(`Frequency: ${freq}Hz`) && t.rows.includes(`Speed: ${freq === 50 ? 1500 : 1800} RPM`), `n${n}`);
  }
});

test("bản ghi lấy tần số của dòng bảng", () => {
  for (const [n, model, , freq] of CASES) {
    const r = recs.filter((o) => o.n === n && o.kind === "engine" && o.model === model);
    assert.ok(r.length, `n${n}`);
    assert.ok(r.every((o) => o.freq === freq), `n${n} ${model}`);
  }
});
