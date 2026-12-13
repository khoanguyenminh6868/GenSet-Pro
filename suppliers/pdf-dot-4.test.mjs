// PDF đợt 4 (Khoa duyệt 13/12/2026): tờ một tổ máy của mpmc-powertech (mpmcM) và gfe-power (gfeG), đọc từ chữ lưu ở sources/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["mpmc-powertech", "gfe-power"];
const TITLE = { "mpmc-powertech": /^Datasheet: M[A-Z]*\d+\S*$/, "gfe-power": /^Datasheet: GFE\d+[A-Z]+(-\d+)?$/ };
const sheets = (id) => cn(id).specTables.filter((t) => C.isSheetNo(+t.n) && TITLE[id].test(t.title));
const body = (id, n) => { const t = fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n"); return t.slice(t.indexOf("") + 1); };

test("mỗi tờ đợt 4: đọc lại từ rows ra đúng tên in trên tờ, mọi dòng rows là dòng của chữ tờ", () => {
  for (const id of IDS) {
    const ts = sheets(id);
    assert.ok(ts.length > 30, id);
    for (const t of ts) {
      const o = C.sheetPick(id, t.rows);
      assert.equal(t.title, `Datasheet: ${o.genset}`, `${id} n${t.n}`);
      const lines = new Set(body(id, t.n).map((l) => l.trim()));
      for (const r of t.rows) assert.ok(lines.has(r), `${id} n${t.n}: ${r}`);
    }
  }
});

test("mpmc MCL1000(S)-1: công suất từ dòng Rated, động cơ hai chỗ khớp, đầu phát mã dài của trang đầu phát", () => {
  const t = sheets("mpmc-powertech").find((x) => x.title === "Datasheet: MCL1000(S)-1");
  const o = C.sheetPick("mpmc-powertech", t.rows);
  assert.deepEqual(o.power, { prime: { kVA: 1000, kW: 800 }, standby: { kVA: 1100, kW: 880 } });
  assert.equal(o.freq, 50);
  assert.equal(o.engine, "KTA38-G5");
  assert.equal(o.alt.model, "LYG404E-V01");
  const recs = C.fromSupplier(cn("mpmc-powertech")).filter((r) => +r.n === t.n);
  assert.deepEqual(recs.map((r) => `${r.kind} ${r.model}`).sort(), ["alternator LYG404E-V01", "engine KTA38-G5"]);
  assert.deepEqual(recs.find((r) => r.kind === "alternator").makes, []); // "LYG" names no make: none given
});

test("mpmc: ô hai mã động cơ và hai mã khác nhau trên một tờ thì không có bản ghi động cơ", () => {
  const two = ["| Engine | S6R2-PTA/S6R2-PTA-C", "| Engine model | S6R2-PTA/S6R2-PTA-C"];
  const base = ["Model: MMH600(S)-1", "Powered by Mitsubishi/SME", "| Prime Power | Standby Power", "| 50Hz | Rated | 400V/230V | 600 | 480 | 660 | 528",
    "| Rated Speed | 1500 RPM (Unchangeable)", "Engine Specifications", "| Number of cylinders & Arrangement | 6 & Inline", "Alternator Specifications", "| Alternator | Ratings Table"];
  const o = C.sheetPick("mpmc-powertech", [...base.slice(0, 5), two[0], ...base.slice(5, 6), two[1], ...base.slice(6)]);
  assert.ok(!o.engine);
  assert.ok(o.notes.some((n) => n[0] === "một ô ghi hai mã"));
});

test("mâu thuẫn nguồn: ô nén / dung tích / nòng trong danh sách drop bị bỏ, ô khác giữ", () => {
  const r = C.fromSupplier(cn("mpmc-powertech")).find((x) => x.genset === "MDS120(S)-1" && x.kind === "engine");
  assert.ok(r && !r.specs.some((s) => s.key === "compr"));
  assert.ok(r.specs.some((s) => s.key === "disp"));
  const g = C.fromSupplier(cn("gfe-power")).find((x) => x.genset === "GFE150PSC" && x.kind === "engine");
  assert.ok(g && !g.specs.some((s) => ["disp", "bore"].includes(s.key)));
});

test("soát #1646: bỏ ô nén QSK19-G14 / QSK19-G13 / QSL8.9-G2; n1353 standby tự mâu thuẫn không đọc", () => {
  const R = C.fromSupplier(cn("mpmc-powertech")).filter((x) => x.kind === "engine");
  for (const [g, e] of [["MCL450(S)-1", "QSK19-G14"], ["MCL500(S)-1", "QSK19-G13"], ["MCL200(S)-1", "QSL8.9-G2"]]) {
    const r = R.filter((x) => x.genset === g && x.model === e);
    assert.ok(r.length && r.every((x) => !x.specs.some((s) => s.key === "compr") && x.specs.some((s) => s.key === "disp")), g);
  }
  const p = (n) => R.find((x) => x.n === n).power;
  assert.deepEqual(p(1353), { prime: { kVA: 500, kW: 400 } });
  assert.deepEqual(p(1352).standby, { kVA: 562.5, kW: 450 });
  const bad = (cn("mpmc-powertech").specTables || []).filter((t) => C.isSheetNo(+t.n) && (C.sheetPick("mpmc-powertech", t.rows || []) || { notes: [] }).notes.some((n) => n[1] === "power.standby"));
  assert.deepEqual(bad.map((t) => t.n), [1353]);
});

test("bộ đọc đợt 4 không nhận tờ của NCC khác", () => {
  for (const f of fs.readdirSync(path.join(ROOT, "cn")).filter((x) => x.endsWith(".json"))) {
    const id = f.replace(/\.json$/, "");
    if (IDS.includes(id)) continue;
    for (const t of cn(id).specTables || []) {
      if (!C.isSheetNo(+t.n)) continue;
      for (const me of IDS) assert.equal(C.sheetPick(me, t.rows || []), null, `${me} đọc tờ ${id} n${t.n}`);
    }
  }
});
