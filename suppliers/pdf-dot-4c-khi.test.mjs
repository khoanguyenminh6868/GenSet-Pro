// PDF đợt 4c (điều phối 13/12/2026): tờ tổ máy KHÍ của repower-gas (repowerGas) và jichai-huanneng (jichaiGas), đọc từ chữ lưu ở
// sources/. Nhiên liệu: chữ của chính tờ (dòng đầu tờ / mục "Gas engine" được giữ trong rows) cho "gas" mức B; không bản ghi nào
// của các tờ này được thiếu nhiên liệu hay ra diesel.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const FMT = { "repower-gas": "repowerGas", "jichai-huanneng": "jichaiGas" };
const fmt = (id) => C.SHEET_FORMATS.find((f) => f.supplierId === id && f.format === FMT[id]);
const sheets = (id) => cn(id).specTables.filter((t) => C.isSheetNo(+t.n) && fmt(id).title.test(t.title));
const body = (id, n) => { const t = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };
const recs = (id) => C.fromSupplier(cn(id)).filter((o) => sheets(id).some((t) => t.n === o.n));

test("mỗi tờ: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng rows là dòng của chữ tờ", () => {
  const want = { "repower-gas": ["1200GF-T", "1900GF-TK1", "300GF-T", "3500GF-T"], "jichai-huanneng": ["1000GF9-Z", "1200GF-T", "200GF"] };
  for (const id of Object.keys(FMT)) {
    const ts = sheets(id);
    assert.deepEqual(ts.map((t) => t.title.replace("Datasheet: ", "")).sort(), want[id], id);
    for (const t of ts) {
      const o = C.sheetPick(id, t.rows);
      assert.equal(t.title, `Datasheet: ${o.genset}`, `${id} n${t.n}`);
      const lines = new Set(body(id, t.n).map((l) => l.trim()));
      for (const r of t.rows) assert.ok(lines.has(r), `${id} n${t.n}: ${r}`);
    }
  }
});

test("mọi bản ghi của tờ khí: nhiên liệu gas từ chữ của chính tờ", () => {
  for (const id of Object.keys(FMT)) {
    const rs = recs(id);
    assert.ok(rs.length >= 3, id);
    for (const o of rs) assert.equal(o.fuel, "gas", `${id} n${o.n} ${o.genset}: ${o.fuelWhy}`);
  }
});

test("repower-gas 300GF-T: công suất không ghi mức (rated), động cơ hai dòng cùng mã, tốc độ thấp không đọc", () => {
  const t = sheets("repower-gas").find((x) => x.title === "Datasheet: 300GF-T");
  const o = C.sheetPick("repower-gas", t.rows);
  assert.equal(o.engine, "JC15D/T");
  assert.deepEqual(o.power, { rated: { kW: 300, kVA: 375 } });
  assert.equal(o.freq, 50);
  assert.ok(!o.specs.some((s) => s.key === "speed"));
  const b = C.sheetPick("repower-gas", sheets("repower-gas").find((x) => x.title === "Datasheet: 1900GF-TK1").rows);
  assert.equal(b.engine, "L20V190ZLT-2");
  assert.deepEqual(b.power, { rated: { kW: 1900 } });
});

test("jichai 1000GF9-Z: kVA dưới nhãn dòng điện và điện áp tự mâu thuẫn không đọc; 1200GF-T hai dòng động cơ trùng", () => {
  const o = C.sheetPick("jichai-huanneng", sheets("jichai-huanneng").find((x) => x.title === "Datasheet: 1000GF9-Z").rows);
  assert.deepEqual(o.power, { rated: { kW: 1000 } });
  assert.ok(!o.specs.some((s) => s.key === "voltage"));
  assert.equal(o.engine, "H16V190ZLZ-2");
  const c = C.sheetPick("jichai-huanneng", sheets("jichai-huanneng").find((x) => x.title === "Datasheet: 1200GF-T").rows);
  assert.equal(c.engine, "H16V190ZLT-2");
  assert.deepEqual(c.power, { rated: { kW: 1200, kVA: 1500 } });
});
