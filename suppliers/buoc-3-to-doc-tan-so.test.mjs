// node --test suppliers/*.test.mjs — buoc-3-to-doc, điểm 2 của đo gộp lượt 8: tờ dọc đọc tần số khi CHÍNH tờ ghi (nhãn Frequency +
// 50 / 60, kể cả ô đơn vị "Hz" chen giữa; nhãn tốc độ + 1500 / 1800 rpm theo luật freqIn; "Speed / Frequency | RPM / Hz. | 1500/50").
// "50/60", "1500/1800", "Frequency regulation" không cho tần số; tên trang ghi tần số khác dòng của tờ (kubota n125) → để trống.
// Và quyết định Khoa 25/11/2026: kubota-japan 12 bảng Z482 / D1005 / V1305 lấy hãng Kubota từ tên trang (danh sách n tường minh).
// Mọi ca đọc thẳng suppliers/cn (dòng thật).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import "../web/catalog.js";

const C = globalThis.GenbidCatalog;
const cn = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const vert = (id, notes = []) => C.fromSupplier(cn(id), notes).filter((o) => o.sheet === "bảng dọc");
const one = (id, n, over = {}) => { const s = cn(id); return { ...s, specTables: s.specTables.filter((t) => t.n === n).map((t) => ({ ...t, ...over })) }; };
// westinpower: bảng tờ cũ n1117 / n1119 / n1121 (cn/ nay giữ bảng tờ đọc lại bằng westinpowerT, PDF đợt 1a 13/12/2026)
const OLD_W = JSON.parse(fs.readFileSync(new URL("./fixtures/westinpower-to-cu.json", import.meta.url), "utf8")).specTables;
const oldW = (n) => ({ ...cn("westinpower"), specTables: OLD_W.filter((t) => n == null || t.n === n) });
// lees-power: bảng tờ cũ "Datasheet: PDF" n1093 / n1100–1118 … (cn/ nay giữ tờ leesLS thay, PDF đợt 3 phần A a3 14/12/2026)
const OLD_L = JSON.parse(fs.readFileSync(new URL("./fixtures/lees-to-cu.json", import.meta.url), "utf8")).specTables;
const oldL = (n) => ({ ...cn("lees-power"), specTables: OLD_L.filter((t) => n == null || t.n === n) });
const hasL = (n, line) => assert.ok(OLD_L.some((t) => t.n === n && t.rows.includes(line)), `lees n${n}: không còn dòng ${line}`);
const has = (id, n, line) => assert.ok(cn(id).specTables.some((t) => t.n === n && [...(t.header || []), ...t.rows].includes(line)), `${id} n${n}: không còn dòng ${line}`);

test("kubota-japan: '| Frequency | Hz | 50 / 60' (ô đơn vị chen giữa) cho tần số của cả 27 bản ghi (n125: ngoại lệ Khoa 30/11/2026)", () => {
  has("kubota-japan", 123, "| Frequency | Hz | 60");
  has("kubota-japan", 104, "| Frequency | Hz | 50");
  const r = vert("kubota-japan");
  assert.equal(r.length, 27);
  const by = Object.fromEntries(r.map((o) => [o.n, o.freq]));
  // ba máy 60 Hz của đo gộp lượt 8 (J313, SQ-1140, SQ-1200)
  assert.equal(by[123], 60); assert.equal(by[126], 60); assert.equal(by[127], 60);
  assert.equal(by[104], 50); assert.equal(by[101], 50);
  assert.deepEqual(r.filter((o) => !o.freq).map((o) => o.n), []);
});

test("kubota-japan n125: tên trang '50Hz' mâu thuẫn '| Frequency | Hz | 60' của tờ → luật chung để trống, có note; riêng J324 n125 tin tờ (SHEET_FREQ_TRUST, Khoa 30/11/2026)", () => {
  has("kubota-japan", 125, "| Frequency | Hz | 60");
  assert.match(cn("kubota-japan").specTables.find((t) => t.n === 125).title, /\b50Hz\b/);
  // Luật chung không đổi: dòng tần số không còn y chữ của danh sách (thêm một dấu cách trong dòng) → để trống + note.
  const s0 = one("kubota-japan", 125);
  s0.specTables = s0.specTables.map((t) => ({ ...t, rows: t.rows.map((l) => (l === "| Frequency | Hz | 60" ? "| Frequency |  Hz | 60" : l)) }));
  const n0 = [], r0 = C.fromSupplier(s0, n0);
  assert.deepEqual(r0.map((o) => [o.genset, o.freq]), [["J324", null]]);
  assert.ok(n0.some((x) => /tên trang ghi tần số khác/.test(x.reason)));
  // Ngoại lệ tường minh: kubota-japan n125 J324 → 60 Hz, note "ngoại lệ tần số theo tờ".
  const notes = [], r = C.fromSupplier(one("kubota-japan", 125), notes);
  assert.deepEqual(r.map((o) => [o.genset, o.model, o.freq]), [["J324", "V1305", 60]]);
  assert.ok(notes.some((x) => /ngoại lệ tần số theo tờ/.test(x.reason)));
  assert.ok(!notes.some((x) => /tên trang ghi tần số khác/.test(x.reason)));
});

test("kubota-japan 12 bảng Z482 / D1005 / V1305: hãng Kubota 'tên trang' (11 bản ghi; n118 J320 trùng khoá Jenbacher); 16 bảng khác giữ như cũ (không hãng)", () => {
  const r = vert("kubota-japan"), listed = [106, 112, 114, 115, 117, 119, 121, 122, 124, 125, 131];
  const z = r.filter((o) => listed.includes(o.n));
  assert.equal(z.length, 11);
  // n118: model tổ máy "J320" là khoá động cơ khí Jenbacher J320 (innio-jenbacher) → V_PART_MODELS, không ra bản ghi
  const notes = [];
  assert.equal(C.fromSupplier(one("kubota-japan", 118), notes).length, 0);
  assert.ok(notes.some((x) => /model tổ máy trùng/.test(x.reason) && x.detail === "J320"));
  for (const o of z) {
    assert.ok(["Z482", "D1005", "V1305"].includes(o.model), `n${o.n} ${o.model}`);
    assert.deepEqual(o.makes, [{ name: "Kubota", via: "tên trang" }]);
    assert.match(o.title, /Kubota/);
  }
  for (const o of r.filter((o) => !listed.includes(o.n))) assert.deepEqual(o.makes, [], `n${o.n}`);
  // J112 n114: dòng nguồn "| Model | - | D1005", 50 Hz
  has("kubota-japan", 114, "| Model | - | D1005");
  assert.deepEqual(z.filter((o) => o.n === 114).map((o) => [o.genset, o.model, o.freq]), [["J112", "D1005", 50]]);
  // NCC khác, cùng bảng: Z482 không đọc
  assert.equal(C.fromSupplier({ ...one("kubota-japan", 106), id: "khac" }).length, 0);
});

test("tốc độ có đơn vị: lees '| Rated speed | rpm | 1800' → 60 Hz, westinpower '| Rated rotation speed | r/min | 1500' → 50 Hz", () => {
  hasL(1100, "| Rated speed | rpm | 1800");
  const lees = C.fromSupplier(oldL()).filter((o) => o.sheet === "bảng dọc");
  assert.equal(lees.length, 20);
  assert.equal(lees.find((o) => o.n === 1100).freq, 60);
  assert.equal(lees.find((o) => o.n === 1093).freq, 50); // "| Rated speed | rpm | 1500"
  assert.equal(lees.filter((o) => o.freq === 60).length, 19);
  assert.ok(OLD_W.find((t) => t.n === 1117).rows.includes("| Rated rotation speed | r/min | 1500"));
  assert.deepEqual(C.fromSupplier(oldW()).filter((o) => o.sheet === "bảng dọc").map((o) => o.freq), [50, 50, 50]);
});

test("nhãn đôi: powerpack '| Speed / Frequency | RPM / Hz. | 1500/50', aosif '| Frequency/Speed | 50Hz/1500rpm' → 50 Hz", () => {
  has("powerpack", 101, "| Speed / Frequency | RPM / Hz. | 1500/50");
  const pp = vert("powerpack");
  assert.equal(pp.length, 126);
  assert.ok(pp.every((o) => o.freq === 50));
  has("aosif", 1109, "| Frequency/Speed | 50Hz/1500rpm");
  // catalogue-tiep-3 c: từ khi `isCode` nhận "SP344CC", tờ aosif n1109 ("| Model | SP344CC") đọc bằng bộ đọc bảng như 133 tờ aosif khác
  // (bản ghi động cơ, tần số trống như các tờ đó), không còn là bảng dọc
  assert.deepEqual(vert("aosif").map((o) => o.freq), []);
  assert.ok(C.fromSupplier(cn("aosif")).some((o) => o.n === 1109 && o.kind === "engine" && o.model === "SP344CC"));
});

test("không cho tần số: '1500/1800 (50/60Hz)' (pulita n104), bảng không ghi (kanpor), hai tốc độ trái nhau", () => {
  has("pulita-energy", 104, "| Rated Speed (r/min) | 1500/1800 (50/60Hz) | 1500/1800 (50/60Hz)");
  assert.ok(vert("pulita-energy").every((o) => o.freq == null));
  assert.ok(vert("kanpor-fuan").every((o) => o.freq == null));
  // tờ lees n1100 thêm dòng 50 Hz: hai giá trị → trống, note
  const s = oldL(1100), t = s.specTables[0];
  const notes = [], r = C.fromSupplier({ ...s, specTables: [{ ...t, rows: [...t.rows, "| Frequency | Hz | 50"] }] }, notes);
  assert.equal(r.filter((o) => o.sheet === "bảng dọc")[0].freq, null);
  assert.ok(notes.some((x) => /cả 50 lẫn 60/.test(x.reason)));
  // "Frequency regulation , steady state | ≤5%" (westinpower) và "Max. stand by power at rated RPM" không là nhãn tần số / tốc độ
  const w = oldW(1117), wt = w.specTables[0];
  const keep = wt.rows.filter((l) => !/rotation speed|Engine speed Rated/i.test(l));
  assert.ok(keep.some((l) => /Frequency regulation/.test(l)));
  assert.equal(C.fromSupplier({ ...w, specTables: [{ ...wt, rows: keep }] }).filter((o) => o.sheet === "bảng dọc")[0].freq, null);
});

test("astra-fuan: 44 bản ghi tờ dọc đều 50 Hz ('| Frequency | 50Hz', '| Speed | 1500RPM')", () => {
  const r = vert("astra-fuan");
  assert.equal(r.length, 44);
  assert.ok(r.every((o) => o.freq === 50));
});
