// node --test suppliers/codex-d-tan-so.test.mjs — Khoa 10/12/2026 (IB2200094981: sanq KTA19G3 550 kVA 60 Hz lên hạng 1): HSMT không
// nêu tần số → mặc định 50 Hz: máy 60 Hz LUÔN xếp sau, không bị loại, ĐIỂM không đổi (soát #1463: trừ điểm làm rơi khỏi cấu hình ghép).
import test from "node:test";
import assert from "node:assert/strict";
import * as bot from "./config-bot.mjs";

const { candidates, hintsOf, cnSuppliers, freqOfHsmt } = bot;
const C = globalThis.GenbidCatalog;
const t = (title, row) => [{ n: 101, title, header: ["| Model | Prime kVA | Prime kW | Engine | Alternator |"], rows: [row] }];
const sup = (id, title, row) => ({ id, country: "CN", confidence: "high", specTables: t(title, row) });
const SILENT = "Máy phát điện 550 kVA, 3 pha, 380 V";
// a-60 đúng cỡ, có đầu phát (điểm cao hơn); b-50, c-none chào 650 kVA không đầu phát: theo điểm thì a-60 đứng trước.
const list = [
  sup("a-60", "Gensets 60Hz", "| G-1 | 550 | 440 | KTA19-G3 | HCI544F |"),
  sup("b-50", "Gensets 50Hz", "| G-2 | 650 | 520 | KTA19-G4 | |"),
  sup("c-none", "Gensets", "| G-3 | 650 | 520 | KTA19-G8 | |"),
];
const run = (text, over = {}, opts = {}) => {
  process.env.GENBID_STD_ENGINE = "0";
  const hints = { ...hintsOf(text), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [], ...over };
  return candidates(C.build(list), { value: 550, unit: "kVA" }, hints, { suppliers: list, origin: "cn", cn: cnSuppliers(list), ...opts });
};
const ids = (rows) => rows.map((r) => r.u.supplierId), rowOf = (R, id) => R.all.find((r) => r.u.supplierId === id);

test("HSMT không nêu tần số: máy 60 Hz điểm cao hơn vẫn đứng sau dòng 50 Hz và dòng không ghi tần số", () => {
  const R = run(SILENT);
  assert.ok(rowOf(R, "a-60").score > rowOf(R, "b-50").score && rowOf(R, "a-60").score > rowOf(R, "c-none").score, "ca thử phải có điểm 60 Hz cao hơn");
  for (const list of [R.top, R.all]) { assert.equal(list.length, 3); assert.equal(ids(list).at(-1), "a-60"); }
  assert.match(rowOf(R, "a-60").why.join(" "), /máy 60 Hz, HSMT không nêu tần số/);
});

test("điểm và danh sách y như khi không có luật: không trừ điểm, không loại, không mất dòng", () => {
  const R = run(SILENT), off = run(SILENT, { freqSilent: false });
  assert.equal(ids(off.top)[0], "a-60");
  assert.deepEqual(ids(R.all).sort(), ids(off.all).sort());
  assert.deepEqual(ids(R.top).sort(), ids(off.top).sort());
  assert.equal(R.dropped.length, off.dropped.length);
  for (const id of ids(off.all)) assert.equal(rowOf(R, id).score, rowOf(off, id).score, id);
  assert.deepEqual(rowOf(R, "a-60").ruled, []);
});

test("hạng ghim của luật B và lượt Đồng bộ cũng không đưa máy 60 Hz lên trước", () => {
  for (const opts of [{ pinTop: 1 }, { pinTop: 5 }, { sync: {} }, { origin: "all" }]) assert.equal(ids(run(SILENT, {}, opts).top).at(-1), "a-60", JSON.stringify(opts));
});

test("mã Baudouin đuôi /6 (bản 60 Hz) mà dòng không ghi Hz cũng xếp sau; đuôi /5 thì không (soát #1463 lần 2, N1)", () => {
  const two = (code) => [sup("a-code", "Gensets", `| G-1 | 550 | 440 | ${code} | HCI544F |`), list[1], list[2]];
  const go = (code, over = {}) => {
    process.env.GENBID_STD_ENGINE = "0";
    const L = two(code), hints = { ...hintsOf(SILENT), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [], ...over };
    return candidates(C.build(L), { value: 550, unit: "kVA" }, hints, { suppliers: L, origin: "cn", cn: cnSuppliers(L) });
  };
  assert.equal(ids(go("6M33G660/6", { freqSilent: false }).top)[0], "a-code", "ca thử phải đứng đầu khi không có luật");
  const R = go("6M33G660/6");
  assert.equal(ids(R.top).at(-1), "a-code");
  assert.equal(R.top.length, 3);
  assert.equal(rowOf(R, "a-code").silent60, true);
  assert.equal(ids(go("6M33G660/5").top)[0], "a-code");
});

test("HSMT nêu 60 Hz hoặc 50/60 Hz: không xếp sau theo luật này", () => {
  for (const text of ["Máy phát 550 kVA, tần số 50/60 Hz", "Máy phát 550 kVA, tần số 60 Hz", "Máy phát 550 kVA, tần số 60 (Hz)"]) {
    const a = rowOf(run(text), "a-60");
    assert.ok(!a.silent60, text);
    assert.doesNotMatch(a.why.join(" "), /HSMT không nêu tần số/, text);
  }
});

test("cách ghi tần số: 50 (Hz), 50 ± 0,5 Hz, (50 ± 0,2) Hz là có nêu 50 Hz", () => {
  for (const [text, hz] of [["Tần số ≥ 50 (Hz)", 50], ["Tần số: 50 (Hz)", 50], ["Tần số: 50 ± 0,5 Hz", 50], ["Tần số: (50 ± 0,2) Hz.", 50], ["Tần số 50 +/- 1% Hz", 50],
    ["Tần số 50 Hz", 50], ["Tần số 60Hz", 60], ["Tần số 60 ± 0,5 Hz", 60], ["Tần số: 50/60Hz", null], ["Tần số: 50/60 (Hz)", null]]) {
    assert.equal(freqOfHsmt(text), hz, text);
    assert.equal(bot.freqSilentOf(text), false, text);
  }
  for (const text of [SILENT, "Tần số kích từ: 150 Hz", "Tần số: 150 (Hz)", "Dòng 50 A (60 phút)"]) {
    assert.equal(freqOfHsmt(text), null, text);
    assert.equal(bot.freqSilentOf(text), true, text);
  }
});
