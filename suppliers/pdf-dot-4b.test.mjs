// PDF đợt 4b (Khoa duyệt 13/12/2026): tờ một tổ máy của biao-xiamen (biaoU), genlitec (genlitecG), younes-bros (younesYB),
// đọc từ chữ lưu ở sources/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["biao-xiamen", "genlitec", "younes-bros"];
const fmt = (id) => C.SHEET_FORMATS.find((f) => f.supplierId === id && ["biaoU", "genlitecG", "younesYB"].includes(f.format));
const sheets = (id) => cn(id).specTables.filter((t) => C.isSheetNo(+t.n) && fmt(id).title.test(t.title));
const body = (id, n) => { const t = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };
const recs = (id, n) => C.fromSupplier(cn(id)).filter((r) => +r.n === n);

test("mỗi tờ đợt 4b: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng rows là dòng của chữ tờ", () => {
  for (const id of IDS) {
    const ts = sheets(id);
    assert.ok(ts.length > 40, id);
    for (const t of ts) {
      const o = C.sheetPick(id, t.rows);
      assert.equal(t.title, `Datasheet: ${o.genset}`, `${id} n${t.n}`);
      const lines = new Set(body(id, t.n).map((l) => l.trim()));
      for (const r of t.rows) assert.ok(lines.has(r), `${id} n${t.n}: ${r}`);
    }
  }
});

test("biao UC24: công suất, động cơ GP737-G1, đầu phát UJ24, đơn vị từ nhãn; hai tờ chữ giống hệt nạp một", () => {
  const ts = sheets("biao-xiamen").filter((x) => x.title === "Datasheet: UC24");
  assert.equal(ts.length, 1);
  const o = C.sheetPick("biao-xiamen", ts[0].rows);
  assert.deepEqual(o.power, { prime: { kW: 24, kVA: 30 }, standby: { kW: 27, kVA: 33 } });
  assert.equal(o.freq, 50);
  assert.equal(o.engine, "GP737-G1");
  assert.equal(o.alt.model, "UJ24");
  assert.deepEqual(o.specs.find((s) => s.key === "disp"), { key: "disp", label: "Displacement-L", value: "3.6", unitCell: "L" });
  assert.deepEqual(recs("biao-xiamen", ts[0].n).map((r) => `${r.kind} ${r.model}`).sort(), ["alternator UJ24", "engine GP737-G1"]);
});

test("biao UW80: tờ tự mâu thuẫn bố trí (V-Type ↔ 4L) không đọc số xi lanh", () => {
  const t = sheets("biao-xiamen").find((x) => x.title === "Datasheet: UW80");
  const o = C.sheetPick("biao-xiamen", t.rows);
  assert.equal(o.engine, "UK737-G9A");
  assert.ok(!o.specs.some((s) => s.key === "cyl"));
});

test("genlitec GPC150S5: tên bản cách âm, động cơ hai trang khớp, nhiên liệu L/h, khối lượng hai bản", () => {
  const t = sheets("genlitec").find((x) => x.title === "Datasheet: GPC150S5");
  const o = C.sheetPick("genlitec", t.rows);
  assert.deepEqual(o.power, { prime: { kVA: 150, kW: 120 }, standby: { kVA: 165, kW: 132 } });
  assert.equal(o.freq, 50);
  assert.equal(o.engine, "6BTAA5.9-G12");
  assert.equal(o.alt.model, "S274G120");
  assert.equal(o.specs.find((s) => s.key === "fuel").value, "34");
  assert.equal(o.encSpecs[0].value, "2300");
});

test("genlitec: tờ ghi hai mã động cơ khác nhau ở hai trang thì không có bản ghi; tên có hậu tố -I / -II theo dòng đầu", () => {
  const two = ["GPC210S6 | GPC210D6", "Powered by", "| Model | GPC210S6 | GPC210D6", "| Engine brand | CUMMINS", "| Engine model | 6CTAA8.3-G2",
    "| MODEL: CUMMINS 6CTA8.3-G2 | MODEL: GENLITEC S274G120"];
  const o = C.sheetPick("genlitec", two);
  assert.ok(o && !o.engine);
  const s = C.sheetPick("genlitec", ["GPC250S5-II | GPC250D5-II", "Powered by", "| Model | GPC250S5 | GPC250D5"]);
  assert.equal(s.genset, "GPC250S5-II");
  assert.ok(sheets("genlitec").some((x) => x.title === "Datasheet: GPC250S5-II"));
});

test("genlitec: 73 bảng tờ cũ 'Datasheet: Download as PDF' của URL không đọc lại vẫn giữ", () => {
  assert.equal(cn("genlitec").specTables.filter((t) => t.title === "Datasheet: Download as PDF").length, 73);
});

test("younes YBLP 83: tên trước '–', TYPE khớp mã đầu tờ, giá trị ở dòng '| : |' kế nhãn", () => {
  const t = sheets("younes-bros").find((x) => x.title === "Datasheet: YBLP 83");
  const o = C.sheetPick("younes-bros", t.rows);
  assert.equal(o.engine, "LP443G3");
  assert.equal(o.brand, "LISTER PETTER");
  assert.deepEqual(o.power, { prime: { kW: 66, kVA: 83 }, standby: { kW: 73, kVA: 90 } });
  assert.equal(o.specs.find((s) => s.key === "disp").value, "4.3 Liter");
  // "In Line, Turbo Charged" + "| & | air": the cell is cut, not read
  const y = sheets("younes-bros").find((x) => x.title === "Datasheet: YBC 320");
  assert.ok(!C.sheetPick("younes-bros", y.rows).specs.some((s) => s.key === "asp"));
});

test("mâu thuẫn nguồn genlitec: ô trong danh sách drop bị bỏ, ô khác giữ", () => {
  const r = C.fromSupplier(cn("genlitec")).find((x) => x.genset === "GPC313S5-II" && x.kind === "engine" && C.isSheetNo(+x.n));
  assert.ok(r && !r.specs.some((s) => ["disp", "compr", "bore"].includes(s.key)));
  assert.ok(r.specs.some((s) => s.key === "cyl"));
});

test("bộ đọc đợt 4b không nhận tờ của NCC khác", () => {
  for (const f of fs.readdirSync(path.join(ROOT, "cn")).filter((x) => x.endsWith(".json"))) {
    const id = f.replace(/\.json$/, "");
    for (const t of cn(id).specTables || []) {
      if (!C.isSheetNo(+t.n)) continue;
      for (const me of IDS) if (me !== id) assert.equal(SHEET_OF(me, t.rows || []), null, `${me} đọc tờ ${id} n${t.n}`);
    }
  }
});
function SHEET_OF(me, rows) { return C.sheetPick(me, rows); }
