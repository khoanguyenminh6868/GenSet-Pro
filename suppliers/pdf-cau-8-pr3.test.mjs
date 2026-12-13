// node --test suppliers/pdf-cau-8-pr3.test.mjs — PDF câu 8 PR 3 (Khoa 13/12/2026): mẫu tờ thứ hai của voltgent "Industrial Range"
// (SHEET_FORMATS "voltgentIR", 42 tờ Stage V "…-S5") và ô nạp khí cắt kiểu khác ghép qua CUT_JOIN_LINES.
// Dòng lấy từ bảng tờ đã lưu trong cn/voltgent.json (chữ nguyên văn của tờ).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "voltgent.json"), "utf8"));
const ir = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: \S+-S5$/.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
// the sheet's record (n 1552–1593), not the web row of the same set (n102)
const of = (set) => recs.find((o) => o.genset === set && o.kind === "engine" && o.n >= 1552 && o.n <= 1593);
const sp = (o, key) => (o.specs || []).find((x) => x.key === key);
const enc = (o, key) => (o.encSpecs || []).find((x) => x.key === key);
const src = (n) => fs.readFileSync(path.join(ROOT, "sources", "voltgent", `${n}.md`), "utf8").split(/\r?\n/).map((l) => l.trim());

test("42 tờ Industrial Range: n 1552–1593 (sau 551 tờ cũ), đọc lại từ dòng đã giữ ra đúng tên tổ máy", () => {
  assert.equal(ir.length, 42);
  assert.deepEqual(ir.map((t) => t.n), Array.from({ length: 42 }, (_, i) => 1552 + i));
  for (const t of ir) {
    const o = C.sheetPick("voltgent", t.rows);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
    assert.equal(t.rows[0], o.genset, "dòng đầu của bảng là tên tổ máy in trên tờ");
    assert.ok(of(o.genset), t.title);
  }
});

test("dấu nhận tờ riêng: mẫu cũ không đọc tờ Industrial Range, mẫu mới không đọc tờ cũ", () => {
  const vg = C.SHEET_FORMATS.filter((f) => f.supplierId === "voltgent");
  assert.deepEqual(vg.map((f) => f.format), ["voltgent", "voltgentIR"]);
  assert.ok(!vg[0].title.test("Datasheet: VR9-5-S5") && vg[1].title.test("Datasheet: VR9-5-S5"));
  assert.ok(vg[0].title.test("Datasheet: VC138-5-S3") && !vg[1].title.test("Datasheet: VC138-5-S3"));
  const SP = (f, lines) => C.sheetPick("voltgent", lines) && f;
  for (const t of S.specTables.filter((x) => C.isSheetNo(x.n))) {
    const isIR = /-S5$/.test(t.title), lines = src(t.n).slice(4);
    assert.ok(SP(isIR, lines) !== undefined);
    const o = C.sheetPick("voltgent", lines);
    assert.equal(`Datasheet: ${o.genset}`, t.title, `n${t.n}`);
  }
});

test("VR9-5-S5: công suất, động cơ, nhãn có đơn vị (unitCell), khối lượng / bồn hai bản, bộ điều khiển", () => {
  const e = of("VR9-5-S5");
  assert.deepEqual(e.power, { standby: { kVA: 9, kW: 7 }, prime: { kVA: 9, kW: 7 } });
  assert.equal(e.freq, 50);
  assert.equal(e.model, "3D11G3/A");
  assert.equal(e.other, null, "tờ không ghi model đầu phát");
  assert.deepEqual([sp(e, "disp").value, sp(e, "disp").unitCell], ["1.1", "L"]);
  assert.deepEqual([sp(e, "bore").value, sp(e, "bore").unitCell], ["76*78.3", "mm"]);
  assert.deepEqual([sp(e, "fuel").value, sp(e, "fuel").unitCell], ["3.2", "L/H"]);
  assert.equal(sp(e, "fuel75"), undefined, "\"/\": không số");
  assert.deepEqual([sp(e, "intakeAir").value, sp(e, "intakeAir").unitCell], ["11.1", "L/S"]);
  assert.deepEqual([sp(e, "exhTemp").value, sp(e, "exhTemp").unitCell], ["470", "°C"]);
  assert.equal(sp(e, "asp").value, "Natural");
  assert.equal(sp(e, "cyl").value, "3-L");
  assert.equal(sp(e, "emission").value, "Stage V");
  assert.equal(sp(e, "controller").value, "InteliLite AMF 25");
  assert.deepEqual([sp(e, "weight").value, sp(e, "weight").unitCell, sp(e, "tank").value], ["530", "kg", "50"]);
  // bản cách âm 780 kg cho 9 kVA = 87 kg/kVA: ngoài 2–60 của sheetGates → bỏ (không sửa); bồn 50 L giữ
  assert.ok(src(1552).includes("| VR9-5-S5 | Silent set | 1900 | 950 | 1250 | 780 | 50"));
  assert.deepEqual([enc(e, "weight"), enc(e, "tank").value], [undefined, "50"]);
  assert.equal(sp(e, "dims"), undefined, "kích thước ba ô A / B / C: không đọc");
  assert.deepEqual(e.specs.filter((x) => x.key === "gsType").map((x) => x.value), ["Open set", "Silent set"], "loại máy: chữ cột Constructure");
  assert.equal(sp(e, "battery"), undefined, "ắc quy: \"60\" không giữ được Ah của nhãn");
});

test("tờ in dòng kích thước của tổ máy khác (VYM8-5-S5 in VYM20-5-S5): không đọc khối lượng / bồn", () => {
  const e = of("VYM8-5-S5");
  assert.ok(src(1573).includes("| VYM20-5-S5 | Open set | 1400 | 750 | 1000 | 480 | 65"));
  assert.equal(sp(e, "weight"), undefined);
  assert.equal((e.encSpecs || []).length, 0);
});

test("tờ không ghi model bộ điều khiển (VYM40-5-S5 chỉ có đề mục \"Control Module-AMF 25\"): không gán", () => {
  assert.equal(sp(of("VYM40-5-S5"), "controller"), undefined);
});

test("số trái luật của chính tờ bỏ, không sửa: VS550 prime 4000 kW > standby 440 kW, VS600 prime 550 kVA / 360 kW", () => {
  assert.ok(src(1592).includes("| Prime Power (kW) | 4000"));
  assert.equal(of("VS550-5-S5").power, null);
  assert.deepEqual(of("VS600-5-S5").power, { standby: { kVA: 600, kW: 480 } });
});

test("tờ khác động cơ web: cấu hình riêng (VR20-5-S5 3M18TG5/5, web 3M18TG7/5; VYM10-5-S5 3TNM80F-NGGE, web 3TNV80F-NGGE)", () => {
  assert.equal(of("VR20-5-S5").model, "3M18TG5/5");
  assert.equal(of("VYM10-5-S5").model, "3TNM80F-NGGE");
});
