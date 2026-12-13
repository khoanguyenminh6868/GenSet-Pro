// node --test suppliers/bo-doc-4-ncc.test.mjs — bộ đọc cho lượt cào lại 15 NCC (bo-doc-4-ncc, việc Khoa duyệt 12/12/2026; báo cáo
// nghiem-thu/bo-doc-4-ncc.md nhánh dieu-phoi). Chữ trang không đổi mà bản cào mới lưu bảng khác dạng:
// (1) koten-power: bảng tổ máy + động cơ + tiêu hao gộp MỘT bảng → `COLUMN_FIRST` đọc tổ máy từng cột (tần số mỗi cột), phần động cơ
//     đọc riêng như bảng động cơ cũ; (2) camda-generator: dòng tiêu đề "| Genset Model | Standby power | …" nay nằm trong bảng đã lưu
//     → mục `HEADER_LINES` vẫn áp (chỉ đặt lại dòng mô tả "…50Hz 3 phases+4 wires…"). Mọi ca là dòng thật trong suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", id + ".json"), "utf8"));
const only = (s, tables) => ({ ...s, specTables: tables });
const pw = (p) => JSON.stringify(p);

// n107 (cào lại 12/12/2026, cao-lai-15-ncc-2): bản chụp 24/11 cùng URL ở n108 bị bỏ hẳn (trang trùng URL, điều phối 12/12/2026);
// bảng gộp của n107 nay y nguyên từng dòng bảng n108 cũ nên mọi số kiểm dưới đây giữ nguyên.
test("koten n107 (bảng gộp tổ máy + động cơ + tiêu hao): tổ máy có tần số từng cột, tiêu hao L/h, không đọc '8hrs', không gán công suất động cơ cho tổ máy", () => {
  const s = load("koten-power"), t = s.specTables.find((x) => x.n === 107);
  assert.ok(t.rows.includes("| Frequency | 50Hz | 60Hz") && t.rows.some((r) => r.startsWith("| Engine Model | WP2.3D25E200")), "bảng gộp của n107");
  assert.ok(!s.specTables.some((x) => x.n === 108), "n108 (trang trùng URL) đã bỏ");
  const notes = [], rs = C.fromSupplier(only(s, [t]), notes);
  const sets = rs.filter((r) => r.genset);
  assert.deepEqual(sets.map((r) => [r.genset, r.model, r.freq]), [["KW20D5", "WP2.3D25E200", 50], ["KW25D6", "WP2.3D30E201", 60]]);
  assert.equal(pw(sets[0].power), pw({ prime: { kW: 16, kVA: 20 }, standby: { kW: 17.6, kVA: 22 } }));
  const sp = (r) => Object.fromEntries(r.specs.map((x) => [x.key, x.value]));
  assert.deepEqual(sp(sets[0]), { phase: "3Ph", voltage: "230/400V", fuel: "5.6", fuel75: "4.2", fuel50: "2.8" });
  assert.equal(sp(sets[1]).fuel, "6.58");
  assert.ok(!sets.some((r) => r.specs.some((x) => x.key === "tank")), "Fuel Tank Capacity | 8hrs là giờ chạy");
  // Phần động cơ đọc riêng, như bảng "| Engine Model |" mà lượt cào trước lưu riêng: bản ghi động cơ, công suất "Rated power".
  const eng = rs.filter((r) => !r.genset);
  assert.deepEqual(eng.map((r) => [r.model, pw(r.power), r.freq]), [["WP2.3D25E200", pw({ rated: { kW: 23 } }), null], ["WP2.3D30E201", pw({ rated: { kW: 27 } }), null]]);
  assert.ok(notes.some((x) => /COLUMN_FIRST: tổ máy đọc từng cột/.test(x.reason)));
});

test("koten: bảng tổ máy đã tách (lượt cào cũ, n102) đọc y như trước; NCC ngoài danh sách không đi COLUMN_FIRST", () => {
  // PR dữ liệu 4 NCC (12/12/2026) đưa n102 sang bản cào gộp; ba bảng tách của lượt cào cũ chép NGUYÊN VĂN từ cn/ của main 06185787.
  const s = load("koten-power"), title = s.specTables.find((x) => x.n === 102).title;
  const ts = [
    { header: [], rows: ["| Model | KW38D5 | KW45D6", "| Frequency | 50Hz | 60Hz", "| Phase | 3Ph | 3Ph", "| Voltage | 230/400V | 127/220V", "| Prime Power | 30kW/38kVA | 36kW/45kVA", "| Standby Power | 33kW/41kVA | 37kW/46kVA", "| Fuel Tank Capacity | 8hrs | 8hrs"] },
    { header: ["| Engine Model | WP2.3D40E200 | WP2.3D47E201"], rows: ["| Engine speed | 1500rpm | 1800rpm", "| Rated power | 39 kW | 43 kW"] },
    { header: [], rows: ["| 100% Prime power | 9.3 | 11.1", "| 75% Prime power | 6.7 | 8.2", "| 50% Prime power | 4.6 | 5.7"] },
  ].map((t) => ({ n: 102, title, ...t }));
  const src = fs.readFileSync(path.join(ROOT, "sources", "koten-power", "102.md"), "utf8").split("\n").map((l) => l.trim());
  for (const t of ts) for (const l of [...t.header, ...t.rows]) assert.ok(src.includes(l), l);
  const rs = C.fromSupplier(only(s, ts));
  assert.deepEqual(rs.filter((r) => r.genset).map((r) => [r.genset, r.freq, r.specs.map((x) => x.key).join(",")]), [["KW38D5", 50, "phase,voltage"], ["KW45D6", 60, "phase,voltage"]]);
  // Cùng bảng gộp n107 dưới id khác: đọc bằng bảng nhãn như trước (không tần số).
  const t = s.specTables.find((x) => x.n === 107);
  const other = C.fromSupplier({ ...s, id: "koten-khac", specTables: [t] });
  assert.ok(other.length && other.every((r) => r.freq == null));
});

test("camda n137: bảng cào lại giữ dòng tiêu đề 'Genset Model …' (dòng cuối của HEADER_LINES.add): mục vẫn áp, chỉ thêm dòng mô tả 50 Hz; ô '220SL' không thành động cơ", () => {
  const s = load("camda-generator"), t = s.specTables.find((x) => x.n === 137 && C.cellsOf(x.rows[0])[0] === "KDGC22S");
  const hl = C.HEADER_LINES.find((x) => x.supplierId === "camda-generator" && x.n === 137 && x.first === "KDGC22S");
  // cn/ nay là bản cào lại (PR dữ liệu 4 NCC, 12/12/2026): tiêu đề đã giữ dòng "Genset Model …"; dạng cũ = bỏ dòng đó.
  const isKept = t.header[0] === hl.add[hl.add.length - 1];
  const kept = isKept ? t : { ...t, header: [hl.add[hl.add.length - 1], ...t.header] };
  const old = isKept ? { ...t, header: t.header.slice(1) } : t;
  assert.equal(old.header[0], hl.header);
  assert.equal(kept.header[0], "| Genset Model | Standby power | Prime power | Engine Model | Alternator Model | Dimension L×W×H（mm) | Weight (kg)");
  const rows = [t.rows[0], "| KDGC220SL | 275 | 220SL | 250 | 200 | 6LTAA8.9-G2 | UCDI274K | 2540×1018×1527 | 1985"];
  for (const tab of [old, kept]) {
    const rs = C.fromSupplier(only(s, [{ ...tab, rows }]));
    assert.deepEqual(rs.map((r) => [r.kind, r.model, r.freq]), [["engine", "4B3.9-G2", 50], ["alternator", "PI144E", 50], ["engine", "6LTAA8.9-G2", 50], ["alternator", "UCDI274K", 50]]);
    assert.equal(pw(rs[0].power), pw({ standby: { kVA: 27, kW: 22 }, prime: { kVA: 25, kW: 20 } }));
    assert.equal(rs[2].power, null);
  }
  // Tiêu đề khác (dòng đầu không phải dòng cuối của `add`): mục hết hiệu lực như trước, có note.
  const notes = [];
  C.fromSupplier(only(s, [{ ...t, header: ["| Model | Standby | Prime", ...old.header] }]), notes);
  assert.ok(notes.some((x) => /dòng tiêu đề bổ sung: bảng đổi tiêu đề/.test(x.reason)));
});
