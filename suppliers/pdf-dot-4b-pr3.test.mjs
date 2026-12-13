// PDF đợt 4b, PR 3 (Khoa duyệt 13/12/2026): tờ một tổ máy của genesal-energy (genesalG) và plus-power (plusPP), đọc từ chữ lưu
// ở sources/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["genesal-energy", "plus-power"];
const fmt = (id) => C.SHEET_FORMATS.find((f) => f.supplierId === id && ["genesalG", "plusPP"].includes(f.format));
const sheets = (id) => cn(id).specTables.filter((t) => C.isSheetNo(+t.n) && fmt(id).title.test(t.title));
const body = (id, n) => { const t = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };

test("mỗi tờ: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng rows là dòng của chữ tờ", () => {
  for (const id of IDS) {
    const ts = sheets(id);
    assert.ok(ts.length >= 13, id);
    for (const t of ts) {
      const o = C.sheetPick(id, t.rows);
      assert.equal(t.title, `Datasheet: ${o.genset}`, `${id} n${t.n}`);
      const lines = new Set(body(id, t.n).map((l) => l.trim()));
      for (const r of t.rows) assert.ok(lines.has(r), `${id} n${t.n}: ${r}`);
    }
  }
});

test("genesal GEN110F: tên đầu tờ, chỉ PRP (STP không đọc), động cơ dòng mã sau dòng hãng, phẩy thập phân giữ nguyên", () => {
  const t = sheets("genesal-energy").find((x) => x.title === "Datasheet: GEN110F");
  const o = C.sheetPick("genesal-energy", t.rows);
  assert.deepEqual(o.power, { prime: { kVA: 100, kW: 80 } });
  assert.equal(o.brand, "Iveco");
  assert.equal(o.engine, "NEF45 TM2A");
  assert.equal(o.specs.find((s) => s.key === "fuel75").value, "16,2");
  assert.equal(o.freq, undefined);
  assert.ok(sheets("genesal-energy").some((x) => x.title === "Datasheet: GEN14,5K"));
});

test("plus-power IU22: thứ tự Model (tổ máy, động cơ, đầu phát, BĐK), kVA đầu tờ = Prime", () => {
  const t = sheets("plus-power").find((x) => x.title === "Datasheet: IU22");
  const o = C.sheetPick("plus-power", t.rows);
  assert.equal(o.engine, "4JA1-F1");
  assert.equal(o.brand, "ISUZU");
  assert.equal(o.alt.model, "184ES");
  assert.equal(o.ctl.value, "Smartgen 6120");
  assert.deepEqual(o.power, { prime: { kVA: 20 }, standby: { kVA: 22 } });
  assert.equal(o.freq, 50);
  // PR275 writes its alternator "274k": not read
  const p = sheets("plus-power").find((x) => x.title === "Datasheet: PR275");
  assert.ok(p && !C.sheetPick("plus-power", p.rows).alt);
});

test("plus-power: dung tích mâu thuẫn mọi nguồn khác bị bỏ bằng drop", () => {
  for (const g of ["PR165", "PR550"]) {
    const r = C.fromSupplier(cn("plus-power")).find((x) => x.genset === g && x.kind === "engine" && C.isSheetNo(+x.n));
    assert.ok(r && !r.specs.some((s) => s.key === "disp"), g);
  }
});

test("bộ đọc PR 3 không nhận tờ của NCC khác", () => {
  for (const f of fs.readdirSync(path.join(ROOT, "cn")).filter((x) => x.endsWith(".json"))) {
    const id = f.replace(/\.json$/, "");
    for (const t of cn(id).specTables || []) {
      if (!C.isSheetNo(+t.n)) continue;
      for (const me of IDS) if (me !== id) assert.equal(C.sheetPick(me, t.rows || []), null, `${me} đọc tờ ${id} n${t.n}`);
    }
  }
});
