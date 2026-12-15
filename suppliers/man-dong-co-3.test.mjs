// node --test suppliers/man-dong-co-3.test.mjs — man-dong-co-3 (Khoa duyệt 14/12/2026): (1) ô lọc tab Động cơ theo SỐ CỦA HÃNG khi có
// (GenbidLocDongCo.withMakers); (2) dòng "tờ của hãng có ghi" hiện số của tờ (GenbidToMay.partSheetVals); (3) phần động cơ của chi
// tiết Tổ máy tách số hãng / số NCC (GenbidToMay.partEngineHtml); API: doc động cơ ?part=&key= giữ ids / maker, ?makers=1 có `sheet`.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(HERE, "..", "web");
for (const f of ["conversions.js", "spec-norm.js", "spec-std.js", "loc-dong-co.js", "to-may.js"]) await import(pathToFileURL(path.join(WEB, f)).href);
const { partDocOf, makersRowOf, MAKER_SHEET } = await import(pathToFileURL(path.join(WEB, "api", "specstd.js")).href);
const L = globalThis.GenbidLocDongCo, S = globalThis.GenbidSpecStd, TM = globalThis.GenbidToMay;
const HANG = "perkins", MK = new Set([HANG]);

// Nhóm như catGroups của trang: bản chuẩn có std / sname / fields; đường cũ là e.specs.
const stdGroup = (name, fields) => { const g = S.GROUPS[name], c = S.groupOf(name, fields, String); return { key: g.catKey, std: c, values: c.values, sname: name, fields, unread: null, scope: "engine" }; };

test("ô lọc: tỉ số nén theo số hãng (Perkins 2506D-E15TAG2: hãng 16, NCC 17 nhiều hơn) — không có hãng thì như cũ", () => {
  const fields = { compression: [{ value: 16, suppliers: 1, ids: [HANG], maker: true }, { value: 17, suppliers: 3, ids: ["a", "b", "c"] }] };
  const g = [stdGroup("compr", fields)], k0 = L.withStd({}, g);
  assert.deepEqual(k0.compr, [17]); // giá trị chính cũ = nhiều NCC nhất
  assert.deepEqual(L.withMakers(k0, g, MK).compr, [16]);
  assert.equal(L.withMakers(k0, g, new Set()), k0, "makers rỗng = chưa biết NCC hãng: không đổi");
  assert.equal(L.withMakers(k0, g, null), k0);
  assert.equal(L.withMakers(k0, g, new Set(["khac"])), k0, "doc không có NCC hãng: không đổi");
});

test("ô lọc: xi lanh hãng không ghi bố trí → bố trí giữ như cũ; hãng ghi bố trí → theo hãng; tốc độ hãng = mọi số hãng", () => {
  const cyl = { cylinders: [{ value: 16, suppliers: 1, ids: [HANG], maker: true }, { value: 16, suppliers: 2, ids: ["a", "b"] }], cyl_layout: [{ value: "V", suppliers: 2, ids: ["a", "b"] }] };
  const g = [stdGroup("cyl", cyl)], k0 = L.withStd({}, g), k = L.withMakers(k0, g, MK);
  assert.deepEqual(k.cyl, [16]);
  assert.deepEqual(k.lay, ["V"]);
  const cyl2 = { ...cyl, cyl_layout: [{ value: "inline", suppliers: 1, ids: [HANG], maker: true }, { value: "V", suppliers: 2, ids: ["a", "b"] }] };
  assert.deepEqual(L.withMakers(L.withStd({}, [stdGroup("cyl", cyl2)]), [stdGroup("cyl", cyl2)], MK).lay, ["L"]);
  const sp = { speed: [{ value: 1500, unit: "rpm", suppliers: 1, ids: [HANG], maker: true }, { value: 1800, unit: "rpm", suppliers: 4, ids: ["a", "b", "c", "d"] }] };
  const gs = [stdGroup("speed", sp)];
  assert.deepEqual(L.withStd({}, gs).speed, [1500, 1800]);
  assert.deepEqual(L.withMakers(L.withStd({}, gs), gs, MK).speed, [1500]);
});

test("ô lọc: mục có cờ thiếu ids (kho / API cũ) → không tách, như cũ; đường cũ theo giá trị catalog có NCC hãng", () => {
  const fields = { compression: [{ value: 16, suppliers: 1, maker: true }, { value: 17, suppliers: 3, ids: ["a", "b", "c"] }] };
  const g = [stdGroup("compr", fields)], k0 = L.withStd({}, g);
  assert.equal(L.withMakers(k0, g, MK), k0);
  const old = [{ key: "gov", scope: "engine", values: [{ value: "Mechanical", label: "Governor", suppliers: ["a", "b"] }, { value: "Electronic", label: "Governor", suppliers: [HANG] }] }];
  const k1 = L.keysOf({ specs: old });
  assert.deepEqual(k1.gov.sort(), ["elec", "mech"]);
  assert.deepEqual(L.withMakers(k1, old, MK).gov, ["elec"]);
});

test("ô lọc: nhóm đường cũ không có số hãng mà tờ hãng có ghi (makerKeys + sheet của ?makers=1) → theo chữ của tờ", () => {
  const old = [{ key: "cooling", scope: "engine", values: [{ value: "Air cooled", label: "Cooling", suppliers: ["a"] }] }];
  const k0 = L.keysOf({ specs: old });
  assert.deepEqual(k0.cool, ["air"]);
  const more = { keys: new Set(["cooling"]), sheet: { cooling: [{ value: "Water-cooled", ids: [HANG] }] } };
  assert.deepEqual(L.withMakers(k0, old, MK, more).cool, ["water"]);
  assert.deepEqual(L.withMakers(k0, old, MK, { keys: new Set(), sheet: more.sheet }).cool, ["air"], "makerKeys không có khoá → như cũ");
  assert.deepEqual(L.withMakers(k0, old, MK, { keys: more.keys, sheet: { cooling: [{ value: "Water", ids: ["x"] }] } }).cool, ["air"], "id không phải hãng → như cũ");
});

const DOC = { id: "engine:2506DE15TAG2", hash: "h", model: "2506D-E15TAG2", make: "Perkins", suppliers: [HANG, "a", "b"], fields: {
  brand: [{ value: "Perkins", suppliers: 3, ids: [HANG, "a", "b"], maker: true }],
  compression: [{ value: 16, suppliers: 1, ids: [HANG], maker: true, raw: "16:1", src: { n: 1 } }, { value: 17, suppliers: 2, ids: ["a", "b"] }],
  cooling: [{ value: "Water-cooled", suppliers: 1, ids: [HANG], maker: true }],
  bore_stroke: [{ value: "137 × 171", unit: "mm", suppliers: 2, ids: [HANG, "a"], maker: true }],
  speed: [{ value: 1500, unit: "rpm", suppliers: 2, ids: ["a", "b"] }] } };

test("API: doc động cơ ?part=&key= giữ ids + maker (không raw / src); đầu phát không", () => {
  const d = partDocOf(DOC, "engine", "2506DE15TAG2");
  assert.deepEqual(d.fields.compression[0], { value: 16, suppliers: 1, ids: [HANG], maker: true });
  assert.deepEqual(partDocOf({ ...DOC, id: "alternator:X" }, "alternator", "X").fields.compression[0], { value: 16, suppliers: 1 });
  const r = makersRowOf({ id: DOC.id, makers: [HANG], makerKeys: ["cooling"], ...Object.fromEntries(MAKER_SHEET.map((f) => [`s_${f}`, DOC.fields[f]])) });
  assert.deepEqual(r.sheet, { cooling: [{ value: "Water-cooled", ids: [HANG] }] });
});

test("tab Tổ máy: phần động cơ tách số hãng in đậm + số NCC gập; định danh không tách; mọi mục còn; chưa biết NCC hãng → như cũ + câu", () => {
  const doc = partDocOf(DOC, "engine", "2506DE15TAG2"), name = () => "Perkins Engines";
  const html = TM.partEngineHtml(doc, MK, { makerName: name });
  assert.ok(html.includes('class="tmval mkval"><b>16</b> <span class="muted small">(số của hãng Perkins Engines)</span>'), html);
  assert.ok(/<details class="ctlfold nccfold"><summary>.*Số liệu từ Nhà Cung Cấp: 1 giá trị · 2 NCC<\/summary>.*<b>17<\/b>/.test(html));
  assert.ok(html.includes("<b>Perkins</b>"), "hãng (định danh) hiện như cũ");
  // Đường kính × hành trình: hãng + NCC cùng số → có ở cả hai phía.
  assert.equal((html.match(/137 × 171/g) || []).length, 2);
  // Tốc độ: chỉ NCC ghi → "Không có thông tin chính thức từ hãng" + khối gập.
  assert.ok(/data-tmp="speed"><div class="muted small mkno">Không có thông tin chính thức từ hãng<\/div><details/.test(html));
  // Doc không có số hãng (makers đã tải, model không có NCC hãng): một câu + một khối gập.
  const none = TM.partEngineHtml(doc, new Set(["khac"]), { makerName: name });
  assert.equal((none.match(/note mkno/g) || []).length, 1);
  assert.equal((none.match(/<details class="ctlfold nccfold">/g) || []).length, 1);
  // Chưa biết NCC hãng / thiếu ids → như partHtml + câu "Chưa tách được".
  for (const mk of [null, new Set()]) { const x = TM.partEngineHtml(doc, mk, {}); assert.ok(x.includes(TM.MK_NOSPLIT) && x.includes(TM.partHtml("engine", doc, {})) && !x.includes("Không có thông tin chính thức")); }
  const old = { ...doc, fields: { ...doc.fields, compression: [{ value: 16, suppliers: 1, maker: true }] } };
  assert.ok(TM.partEngineHtml(old, MK, {}).includes(TM.MK_NOSPLIT));
});

test("dòng 'tờ hãng có ghi': partSheetVals ra số của tờ theo khoá danh mục; khoá danh mục = spec-fields.json (+ MAKER_KEY_EXTRA)", () => {
  const doc = partDocOf(DOC, "engine", "2506DE15TAG2");
  assert.deepEqual(TM.partSheetVals(doc, "cooling", MK, { makerName: () => "Perkins Engines" }), [{ label: "Water-cooled", note: "số của hãng Perkins Engines" }]);
  assert.deepEqual(TM.partSheetVals(doc, "bore", MK, { makerName: () => "P" }).map((x) => x.label), ["137 × 171 mm"]);
  assert.deepEqual(TM.partSheetVals(doc, "speed", MK, {}), []);
  assert.equal(TM.partSheetVals(doc, "cooling", new Set(), {}), null);
  const sf = JSON.parse(fs.readFileSync(path.join(HERE, "spec-fields.json"), "utf8"));
  const want = Object.fromEntries((sf.parts.engine.fields || sf.parts.engine).filter((f) => f.key).map((f) => [f.id, f.key]));
  const src = fs.readFileSync(path.join(HERE, "spec-standard.mjs"), "utf8"), extra = JSON.parse(src.match(/const MAKER_KEY_EXTRA = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":'));
  assert.deepEqual(TM.ENGINE_CAT_KEY, { ...want, ...extra });
});
