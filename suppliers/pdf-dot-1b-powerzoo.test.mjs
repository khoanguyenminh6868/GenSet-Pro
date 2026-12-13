// node --test suppliers/pdf-dot-1b-powerzoo.test.mjs — PDF đợt 1b tiếp (điều phối 13/12/2026): tờ PDF một tổ máy của powerzoo
// (SHEET_FORMATS "powerzooP": "| GENERATOR MODEL | B100P5", "| Generator | PRP" + "ESP" trên "| Power | kW/kVA | 80/100 | 88/110",
// "Engine Specifications" hai cột đan dòng). Dòng lấy từ bảng tờ đã lưu trong cn/powerzoo.json (chữ xpdf -table + pdfText, nguyên văn).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "powerzoo.json"), "utf8"));
const sheets = S.specTables.filter((t) => C.isSheetNo(t.n) && /^Datasheet: /.test(t.title));
const recs = C.fromSupplier(S).filter((o) => C.isSheetNo(o.n));
const of = (set) => recs.find((o) => o.genset === set && o.kind === "engine");
const sp = (o, key) => o.specs.find((x) => x.key === key) || {};
const enc = (o, key) => (o.encSpecs || []).find((x) => x.key === key) || {};

test("mọi tờ đã lưu đọc lại từ chính dòng đã giữ ra đúng tên tổ máy của tiêu đề; một bản ghi động cơ mỗi tờ, không đầu phát", () => {
  // 748 + 6 tờ hai bản chữ giống hệt (hai-to-mot-ban, Khoa duyệt 13/12/2026; test hai-to-mot-ban.test.mjs)
  // + P1250P5 (n1755, SAME_TEXT_IGNORE, Khoa chốt 13/12/2026)
  assert.equal(sheets.length, 755, `${sheets.length} tờ`);
  for (const t of sheets) {
    const o = C.sheetPick("powerzoo", t.rows);
    assert.ok(o, t.title);
    assert.equal(`Datasheet: ${o.genset}`, t.title);
  }
  assert.equal(recs.length, 755);
  assert.equal(recs.filter((o) => o.kind !== "engine").length, 0); // "| ALTERNATOR | ALTERNATOR": tờ không ghi model đầu phát
});

test("B100P5: PRP ô trước, ESP ô sau; tốc độ / điện áp đơn vị ở ô riêng; khối lượng + bồn hai bản; tiêu hao PRP 100 / 75 / 50 %", () => {
  const e = of("B100P5");
  assert.equal(e.model, "4M10G110/5");
  assert.deepEqual(e.power, { prime: { kW: 80, kVA: 100 }, standby: { kW: 88, kVA: 110 } });
  assert.equal(e.freq, 50);
  assert.deepEqual([sp(e, "speed").value, sp(e, "speed").unitCell], ["1500", "rpm"]);
  assert.deepEqual([sp(e, "voltage").value, sp(e, "voltage").unitCell], ["380~415", "V"]);
  assert.deepEqual([sp(e, "weight").value, sp(e, "weight").build, enc(e, "weight").value, enc(e, "weight").build], ["1183", "open", "1253", "enclosed"]);
  assert.deepEqual([sp(e, "tank").value, enc(e, "tank").value], ["180", "165"]);
  assert.equal(sp(e, "bore").value, "105 × 118 mm");
  assert.equal(sp(e, "disp").value, "4.1 L");
  // "| Consumption | @ | 100% load PRP | 21.3" + "L/H": nhãn PDF tách ô, đơn vị xuống dòng; ESP 24.4 không có khoá, không đọc
  assert.equal(sp(e, "fuel").value, "21.3 L/H");
  assert.equal(sp(e, "fuel75").value, "15.7 L/H");
  assert.equal(sp(e, "fuel50").value, "10.9 L/H");
  assert.equal(e.specs.some((x) => x.value === "24.4" || /24\.4/.test(x.value)), false);
  assert.equal(sp(e, "dims").value, undefined); // ba ô L / W / H: không ghép
  assert.equal(sp(e, "cooling").value, undefined); // hai ô bản trần / vỏ: không đọc
});

test("Deutz: \"| Engine model | BF6M1013FC | G2\" đọc một mã có dấu cách như web ghi", () => {
  assert.equal(of("D200P6").model, "BF6M1013FC G2");
});

test("số không đơn vị (khí xả, áp suất ngược...) và \"17:01\" (ô kiểu ngày giờ) không đọc", () => {
  for (const o of recs) for (const x of o.specs) {
    if (/^(exhTemp|exhFlow|backPress|intakeAir|coolAir)$/.test(x.key)) assert.doesNotMatch(x.value, /^\d+([.,]\d+)?$/, `${o.genset} ${x.key}`);
    if (x.key === "compr") assert.doesNotMatch(x.value, /:0\d$/, o.genset);
    if (x.key === "asp") assert.doesNotMatch(x.value, /(,| and)$/, o.genset);
  }
});

test("tờ in tên tổ máy / động cơ khác tên tệp không nạp (Y9P5（3TNV76-GGE） in 3TNM68-GGE; S40P5 in S40P4)", () => {
  const urls = new Set(S.sources.map((s) => decodeURIComponent(s.url)));
  assert.equal([...urls].some((u) => /Y9P5（3TNV76-GGE）/.test(u)), false);
  assert.equal([...urls].some((u) => /S40P5（4ZT3\.2-G11）/.test(u)), false);
  assert.equal(of("S40P4"), undefined);
});

test("mọi giá trị của bản ghi tờ có nguyên văn trong chữ tờ đã lưu", () => {
  const sq = (x) => String(x).replace(/\s+/g, "");
  for (const o of recs) {
    const T = sq(fs.readFileSync(path.join(ROOT, "sources", "powerzoo", `${o.n}.md`), "utf8"));
    for (const x of [...o.specs, ...(o.encSpecs || [])]) assert.ok(T.includes(sq(x.value)), `${o.n} ${x.key} ${x.value}`);
    assert.ok(T.includes(sq(o.genset)));
  }
});
