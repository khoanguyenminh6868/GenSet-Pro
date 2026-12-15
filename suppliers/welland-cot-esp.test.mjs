// node --test suppliers/welland-cot-esp.test.mjs — welland-va-related PR 1 (điều phối 12/12/2026): bảng welland-power
// "| | GenName | ESP kVA | Phases | Freq | …" (ô trống đầu tiêu đề) trên dòng "| 51WB0020A00 | 19 | 1 | 50 | … | View" (ô "View"
// cuối không có tiêu đề): dòng và tiêu đề cùng 11 ô nên luật "ô trống đầu là ô lạc" không áp, mọi tiêu đề lệch phải một ô và
// "ESP kVA" đọc số pha (main c72bc478: 297 / 297 bản ghi động cơ standby 1 hoặc 3 kVA, tần số null). Danh sách tường minh
// `LINK_TAIL` (NCC + dòng tiêu đề nguyên văn): bỏ ô "View", rồi luật cũ căn cột. ESP là dự phòng; không suy prime, không quy đổi.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const HEAD = "| | GenName | ESP kVA | Phases | Freq | Engine Brand | Engine Model | EU Emissions Level | Radtype | Alternator Brand | Alt. Model |";
const sup = (id, tables) => ({ id, country: "GB", confidence: "high", role: "genset_oem", specTables: tables });
const J = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), "utf8"));

test("dòng thật của sources/welland-power/101.md: standby 19 kVA, 1 pha, 50 Hz", () => {
  const src = fs.readFileSync(new URL("./sources/welland-power/101.md", import.meta.url), "utf8").split("\n");
  const line = "| 51WB0020A00 | 19 | 1 | 50 | Baudouin | 4M06G2D0/S | None | TROP | Stamford | S1L2-J1 | View";
  assert.ok(src.includes(HEAD) && src.includes(line), "dòng nguồn nguyên văn");
  const notes = [];
  const r = C.fromSupplier(sup("welland-power", [{ n: 101, title: "Welland Power UK Diesel Generators", header: [HEAD], rows: [line] }]), notes);
  const e = r.find((x) => x.kind === "engine"), a = r.find((x) => x.kind === "alternator");
  assert.deepEqual(e.power, { standby: { kVA: 19 } });
  assert.equal(e.freq, 50);
  assert.equal(e.specs.find((x) => x.key === "phase").value, "1");
  assert.deepEqual([e.model, a.model, e.genset], ["4M06G2D0/S", "S1L2-J1", "51WB0020A00"]);
  assert.deepEqual(a.power, { standby: { kVA: 19 } });
  assert.equal(e.line, line, "dòng lưu kèm bản ghi giữ nguyên văn (cả ô View)");
  assert.ok(notes.some((x) => x.reason === "ô liên kết cuối dòng không có tiêu đề cột: bỏ"));
});

test("mọi bản ghi welland-power trong cn/: kVA = ô ESP, pha = ô Phases, tần số = ô Freq của chính dòng", () => {
  const recs = C.fromSupplier(J("./cn/welland-power.json"));
  // 596 = 594 + 2 (web-dot-6-bo-cuc, 14/12/2026): n104 lấy bản cào 13/12/2026, thêm dòng 53WC1675B01 (KTA50GS8 / LSA50.2L8, 1650 kVA).
  assert.equal(recs.length, 596);
  for (const r of recs) {
    const c = C.cellsOf(r.line);
    assert.deepEqual(r.power, { standby: { kVA: Number(c[1]) } }, r.line);
    assert.equal(r.freq, Number(c[3]), r.line);
    assert.equal(r.specs.find((x) => x.key === "phase")?.value, c[2], r.line);
  }
});

test("chỉ đúng NCC + tiêu đề của danh sách; dòng không có ô View thì như cũ", () => {
  const line = "| 51WB0020A00 | 19 | 1 | 50 | Baudouin | 4M06G2D0/S | None | TROP | Stamford | S1L2-J1 | View";
  const other = C.fromSupplier(sup("khac", [{ n: 101, title: "x", header: [HEAD], rows: [line] }])).find((x) => x.kind === "engine");
  assert.deepEqual(other.power, { standby: { kVA: 1 } }, "NCC khác: luật chung không đổi");
  const noView = "| 51WB0020A00 | 19 | 1 | 50 | Baudouin | 4M06G2D0/S | None | TROP | Stamford | S1L2-J1";
  const w = C.fromSupplier(sup("welland-power", [{ n: 101, title: "x", header: [HEAD], rows: [noView] }])).find((x) => x.kind === "engine");
  assert.deepEqual(w.power, { standby: { kVA: 19 } }, "dòng ngắn hơn tiêu đề một ô: luật cũ vốn đã căn đúng");
});

test("n104: dòng máy nằm trong tiêu đề (headerRows) cũng đọc đúng", () => {
  const inHead = "| 53WC0140A00 | 150 | 3 | 50 | Cummins | 6BTAA5.9G6 | None | TROP | Stamford | UCI274E1 | View";
  const e = C.fromSupplier(sup("welland-power", [{ n: 104, title: "Welland Power UK Diesel Generators", header: [HEAD, inHead],
    rows: ["| 53WC0720A01 | 693 | 3 | 50 | Cummins | VTA28G5 | None | TROP | Stamford | S5L1D-F41 | View"] }])).filter((x) => x.kind === "engine");
  assert.deepEqual(e.map((r) => [r.model, r.power.standby.kVA, r.freq]), [["VTA28G5", 693, 50], ["6BTAA5.9G6", 150, 50]]);
});
