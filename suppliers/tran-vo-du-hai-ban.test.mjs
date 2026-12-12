// node --test suppliers/tran-vo-du-hai-ban.test.mjs — bản trần / bản vỏ đủ hai bản (Khoa duyệt 12/12/2026): dòng bảng ghi cả cột bản
// trần (Open Type) lẫn bản vỏ (Silent / Canopy / Soundproof…) của cùng một trường (khối lượng, kích thước; bồn, độ ồn cùng luật). Lượt
// đọc thường của web/catalog.js giữ MỘT ô (`specs`, không đổi: danh mục, Gợi ý cấu hình, chấm yêu cầu đọc nó); `encSpecs` giữ ô bị bỏ
// và bản của ô đã giữ khi tiêu đề hai tầng mới nói bản; chỉ suppliers/spec-standard.mjs đọc `encSpecs` (withEnc). Dòng thật của suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const { withEnc, standardOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
const memo = new Map();
const recs = (id) => { if (!memo.has(id)) memo.set(id, CAT.fromSupplier(sup(id))); return memo.get(id); };
const rec = (id, n, pick, kind = "engine") => {
  const r = recs(id).filter((o) => o.n === n && o.kind === kind && pick(o));
  assert.equal(r.length, 1, `${id} n${n}: đúng một bản ghi`);
  return r[0];
};
const byLine = (start) => (o) => String(o.line || "").startsWith(start);
// Bản của từng giá trị (số / kích thước như ô nguồn) sau spec-norm, đọc như bản chuẩn đọc (specs + encSpecs).
const builds = (o, key) => {
  const t = sup(o.supplierId).specTables[o.table];
  return SN.normalizeRecord(withEnc(o), t.rows).filter((n) => n.key === key).map((n) => `${n.cond?.enclosure || "?"}=${n.raw.value}`).sort();
};
const plain = (o) => { const { encSpecs, ...x } = o; return x; };

test("spec-norm và catalog.js dùng CÙNG chữ trần / vỏ (B_OPEN / B_SILENT là bản sao OPEN / SILENT của enclosureIn)", () => {
  const src = (f) => fs.readFileSync(path.join(ROOT, "web", f), "utf8");
  const re = (s, name) => s.match(new RegExp(`const ${name} = (/.*/i);`))[1];
  assert.equal(re(src("catalog.js"), "B_OPEN"), re(src("spec-norm.js"), "OPEN"));
  assert.equal(re(src("catalog.js"), "B_SILENT"), re(src("spec-norm.js"), "SILENT"));
});

test("awt-aiweite n101 AWT-P379: khối lượng trần 3300 + vỏ 4600; ô kích thước trần vỡ \"3350*12002000\" KHÔNG đọc, không tách", () => {
  const o = rec("awt-aiweite", 101, byLine("| AWT-P379 | 342 | 428 | 379 | 474 | 2406J-E13TAG3 | 3350*12002000 | 3300 | 4000*1600*2150 | 4600"));
  assert.deepEqual(o.specs.filter((x) => x.key === "weight").map((x) => x.value), ["3300"], "specs như cũ: một khối lượng");
  assert.deepEqual(builds(o, "weight"), ["enclosed=4600", "open=3300"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=4000*1600*2150"]);
  assert.ok(![...o.specs, ...(o.encSpecs || [])].some((x) => /3350|12002000/.test(x.value)), "ô vỡ không thành giá trị");
});

test("awt-aiweite n101 AWT-P8: tiêu đề một tầng nêu bản ở từng ô → đủ bốn giá trị", () => {
  const o = rec("awt-aiweite", 101, byLine("| AWT-P8 | 7 | 9 | 8 | 10 | 403D-11G |"));
  assert.deepEqual(builds(o, "weight"), ["enclosed=600", "open=300"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=2000*850*1250", "open=1200*700*1100"]);
});

test("wintpower n101: tiêu đề hai tầng ghi bản VỎ TRƯỚC (\"Genset canopy data | Genset open data\") → không gán ngược", () => {
  const o = rec("wintpower", 101, byLine("| WT-C35 | 35/28 | 31/25 | 8.6 | 4B3.9G2 |"));
  // Ô theo thứ tự: 2450*1080*1865 | 1350 (canopy) | 1725*950*1500 | 830 (open).
  assert.deepEqual(builds(o, "weight"), ["enclosed=1350", "open=830"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=2450*1080*1865", "open=1725*950*1500"]);
});

test("jinlongteng n101: tiêu đề một tầng ghi Silent trước Open; khối lượng không nêu bản lấy bản của ô kích thước cùng khối", () => {
  const o = rec("jinlongteng-fujian", 101, byLine("| JDC22 | 16 | 20 | 18 | 22 | 4B3.9-G11 |"));
  assert.deepEqual(builds(o, "dims"), ["enclosed=2150*980*1210", "open=1550*740*1200"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=850", "open=650"]);
});

test("gtl-power n101: \"Open Genset | Silent Genset\" trên \"Dimension(mm) | weight(kg) | Dimension(mm) | weight(kg)\" (hai tầng)", () => {
  const o = rec("gtl-power", 101, byLine("| CCW-1250T5 | 1250 | 1000 | 1375 | 1100 | KTA50-G3 |"));
  assert.deepEqual(builds(o, "weight"), ["enclosed=15000", "open=9400"]);
  assert.deepEqual(builds(o, "dims"), ["enclosed=6058*2438*2591", "open=5000*2060*2500"]);
});

test("jet-power n129: lượt hai đọc cùng ô dưới nhãn dòng đơn vị (\"Kg\") — ghép theo chữ ô, giữ nhãn cũ \"Weight\"", () => {
  const o = rec("jet-power", 129, byLine("| P-10 | 10 | 8 | 9 | 7 | 403A-11G1 |"));
  assert.deepEqual(o.specs.filter((x) => x.key === "weight").map((x) => `${x.label}=${x.value}`), ["Weight=352"]);
  assert.deepEqual(builds(o, "weight"), ["enclosed=552", "open=352"]);
  assert.deepEqual(o.encSpecs.filter((x) => x.same && x.key === "weight").map((x) => x.label), ["Weight"]);
});

test("kaihua n119 / penlucky n101: \"Dimension mm Open Type | Soundproof Type\" → ô chỉ ghi bản là kích thước bản đó", () => {
  const o = rec("penlucky", 101, byLine("| PLY45 | 45 | 40 | YC4D60-D21 |"));
  assert.deepEqual(builds(o, "dims"), ["enclosed=2400*1000*1500", "open=1800*750*1200"]);
});

test("excel-power n101: \"Dimension\" phủ \"OPEN | SILENT\" → hai ô kích thước liền nhau theo thứ tự dòng con", () => {
  const o = rec("excel-power-ningde", 101, byLine("| EP-YM6.5KW | 6.5 | 8.1 | 7.2 | 9 | 3TNV76-GGE |"));
  assert.deepEqual(builds(o, "dims"), ["enclosed=1800*840*1150", "open=1110*730*950"]);
});

test("bảng nhãn: gb-power n1001 (\"For Open Type\" / \"For Sound Proof Type\"), kanpor n101 (开架款 / 静音款, nhiều model theo cột)", () => {
  const g = rec("gb-power", 1001, (o) => o.model === "403D-11G");
  assert.deepEqual(builds(g, "weight"), ["enclosed=760KGS", "open=320KGS"]);
  assert.deepEqual(builds(g, "dims"), ["enclosed=205×100×126 CM", "open=132×55×110 CM"]);
  const k = rec("kanpor-fuan", 101, (o) => o.genset === "KPC1375");
  assert.deepEqual(builds(k, "dims"), ["enclosed=6000x2200x2600", "open=4850x2000x2320"]);
});

test("ca âm: nguồn chỉ có một bản → không thêm gì", () => {
  // awt-aiweite AWT-B1250: ô bản vỏ là "/".
  const a = rec("awt-aiweite", 103, byLine("| AWT-B1250 | 1250 | 1563 | 1400 | 1750 | 16M33G0D3/5 |"));
  assert.equal(a.encSpecs, undefined);
  assert.deepEqual(builds(a, "weight"), ["open=13000"]);
  // kaihua n125 HC-1000GF2: ô bản vỏ là tên container "ISO 20'ft GP".
  const h = rec("kaihua-genset", 125, byLine("| HC-1000GF2 | 1137 | 1025 | 16V2000G45 |"));
  assert.deepEqual(builds(h, "dims"), ["open=4500*2100*2080"]);
});

test("weiman n101 GF-240 và shengfeng n101 GF/GFS-90: khối lượng không ghi bản lấy bản của ô bản đứng trước / cùng khối", () => {
  const w = rec("weiman-fujian", 101, byLine("| GF-240 | 160 | 200 | 184 | 230 | WT10D238E |"));
  assert.deepEqual(builds(w, "weight"), ["enclosed=2920", "open=2130"]);
  assert.deepEqual(builds(w, "dims"), ["enclosed=3900*1400*2260", "open=3280*1050*1750"]);
  const s = rec("shengfeng-fuan", 101, byLine("| GF/GFS-90 | 90 | 113 |"));
  assert.deepEqual(builds(s, "weight"), ["enclosed=2100", "open=1900"]);
});

test("ca âm: keliang n116 WT-C1400 chỉ một kích thước (ô kia \"40HQ\"); penlucky \"ISO 20’ft GP\" là tên container", () => {
  for (const o of recs("keliang-fuan").filter((o) => String(o.line || "").startsWith("| WT-C1400 |"))) {
    assert.equal(builds(o, "dims").length, 1);
    assert.ok(!(o.encSpecs || []).some((x) => x.key === "dims" && !x.same));
  }
  const p = rec("penlucky", 102, byLine("| PLC825 | 825 | 750 | KTA38-G2 |"));
  assert.deepEqual(builds(p, "dims"), ["open=4550*2100*2320"]);
});

test("ô ghép kích thước / khối lượng (xinhengxin \"2300x850x1300/1300\") và tiêu đề phủ hai ô (shunfeng): lượt đọc thường + lượt hai KHÔNG đọc; chỉ danh sách tường minh ENC_LAYOUTS đọc (vo-giam-thanh PR 2, Khoa 12/12/2026; suppliers/vo-giam-thanh-bo-cuc.test.mjs)", () => {
  const x = recs("xinhengxin-fujian").filter((o) => String(o.line || "").startsWith("| XHX-C100 | 100/125 |"));
  assert.ok(x.length);
  // specs giữ rỗng; mọi giá trị thêm có nhãn của danh sách (cột "Open type /weight" / "Soundproof type /weight" + đơn vị "mm /kg").
  for (const o of x) { assert.deepEqual(o.specs.filter((y) => y.key === "weight" || y.key === "dims"), []); assert.ok((o.encSpecs || []).every((y) => /type \/weight \(mm ?\/ ?kg\)/.test(y.label))); }
  const s = recs("shunfeng-changzhou").filter((o) => String(o.line || "").startsWith("| SC-100 | 6BTA5.9-G |"));
  assert.ok(s.length);
  for (const o of s) { assert.deepEqual(o.specs.filter((y) => y.key === "weight" || y.key === "dims"), []); assert.ok((o.encSpecs || []).every((y) => /机组尺寸/.test(y.label))); }
});

test("ca âm: tiêu đề nêu bản ở bảng không có hai cột cùng trường → không gắn bản (mamo \"OPEN | SOUNDPROOF | TRAILER\" là ô đánh dấu)", () => {
  for (const o of recs("mamo-power")) assert.equal(o.encSpecs, undefined);
});

test("specs của mọi bản ghi y lượt đọc một bản: encSpecs chỉ thêm (NCC có bảng hai bản)", () => {
  for (const id of ["awt-aiweite", "wintpower", "kachai-hangzhou", "long-gen", "victory-generator"]) {
    const s = sup(id), withE = CAT.fromSupplier(s);
    // Bỏ hẳn bảng ghi bản (không còn chữ trần / vỏ) thì fromSupplier không đọc lần hai: specs phải y hệt.
    const bare = { ...s, specTables: s.specTables.map((t) => ({ ...t, header: (t.header || []).map((h) => h.replace(/open|silent|canopy|sound\s*-?proof|enclos\w*|container|开架|静音/gi, "x")), rows: (t.rows || []).map((h) => h.replace(/open|silent|canopy|sound\s*-?proof|enclos\w*|container|开架|静音/gi, "x")) })) };
    assert.equal(withE.length, recs(id).length);
    for (const o of withE) for (const e of o.encSpecs || []) assert.ok(["weight", "dims", "tank", "noise"].includes(e.key) && ["open", "enclosed"].includes(e.build), id);
    assert.ok(CAT.fromSupplier(bare).every((o) => !o.encSpecs), `${id}: không chữ trần / vỏ → không encSpecs`);
  }
});

test("bản chuẩn: doc tổ máy awt-aiweite AWT-P379 có khối lượng hai bản, mỗi giá trị kèm điều kiện bản", () => {
  const docs = standardOf([sup("awt-aiweite")]);
  const d = docs.find((x) => x.id === "genset:awt-aiweite");
  const w = d.models[CAT.keyOf("AWT-P379")].fields.weight.map((x) => `${x.cond?.enclosure}=${x.value}`).sort();
  assert.deepEqual(w, ["enclosed=4600", "open=3300"]);
});
