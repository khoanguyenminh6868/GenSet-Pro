// agy-nap-lo5-tiep (Khoa duyệt 16/12/2026, cau-hoi agy-nap-lo5 C3 / C4 / C7): phần còn lại của lô 5 / 6, trên dữ liệu thật cn/.
// C3: 10 tờ TỔ MÁY MTU "DS…" (mtu-rolls-royce n1008–1017) chỉ ghi mã động cơ → bảng "Datasheet: <mã động cơ>" chỉ gồm dòng nhãn ĐỘNG CƠ chọn
// tay như #1727 (bố trí, dung tích, tỉ số nén, tốc độ, điều tốc, dầu, nước áo máy); không dòng công suất (mức "data center continuous" /
// "prime power for stationary emergency" / 3D), không dòng Bore / Stroke (modelFacts đọc mỗi dòng thành một fact `bore`: dòng Stroke ra bore).
// C4: Baudouin Fiche A4 2020 6M21 (n1024) / 12M26 (n1025) đọc bằng mục Fiche của MAKER_LISTS.baudouin (mã 12M26… hai chữ số trước "M").
// C7: tiêu đề Ricardo n1001 "Datasheet: R6113AZLD" để modelFacts đọc tờ; n1002 (490D, mã nhiều hãng dùng chung) giữ tiêu đề cũ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const sp = (s) => String(s).replace(/\s+/g, " ").trim();
const MTU = { 1008: "16V4000G24F", 1009: "16V4000G14F", 1010: "12V4000G24F", 1011: "20V4000G34F", 1012: "20V4000G24F", 1013: "20V4000G14F", 1014: "12V4000G14F",
  1015: "16V4000G14S", 1016: "12V1600G70F", 1017: "16V2000G76F" };
const SHEETS = { "mtu-rolls-royce": [Object.keys(MTU).map(Number), /^mtu-solutions\.com$/], baudouin: [[1024, 1025], /^baudouin\.com$/], "ricardo-weifang": [[1001], /^ricardoengine\.com$/] };

test("mỗi tờ: nguồn tier A trên tên miền hãng, tệp nguồn có thật, mọi dòng bảng (kể cả tiêu đề cột) có nguyên văn trong tệp", () => {
  for (const [id, [ns, host]] of Object.entries(SHEETS)) {
    const r = read(id);
    for (const n of ns) {
      const s = r.sources.find((x) => x.n === n);
      assert.ok(s, `${id} n${n}: thiếu source`);
      assert.equal(s.tier, "A");
      assert.match(new URL(s.url).hostname.replace(/^www\./, ""), host);
      const text = fs.readFileSync(path.join(ROOT, s.file), "utf8"), lines = new Set(text.split(/\r?\n/).map(sp));
      assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
      const ts = r.specTables.filter((t) => t.n === n);
      assert.equal(ts.length, 1, `${id} n${n}`);
      for (const l of [...ts[0].header, ...ts[0].rows]) assert.ok(lines.has(sp(l)), `${id} n${n}: "${l}" không có trong ${s.file}`);
    }
  }
});

test("MTU DS…: tiêu đề = mã động cơ của dòng '| Model |' trong tờ, chỉ dòng nhãn động cơ, không dòng công suất / Bore / Stroke", () => {
  const r = read("mtu-rolls-royce");
  for (const [n, model] of Object.entries(MTU)) {
    const t = r.specTables.find((x) => x.n === Number(n)), text = fs.readFileSync(path.join(ROOT, `sources/mtu-rolls-royce/${n}.md`), "utf8");
    assert.equal(t.title, `Datasheet: ${model}`);
    assert.ok(text.split(/\r?\n/).some((l) => l.startsWith(`| Model | ${model}`)), `n${n}: tờ không ghi model ${model}`);
    for (const l of t.rows) {
      assert.match(l, /^\| (Arrangement|Displacement|Compression ratio|Rated|Engine governor|Total oil system|Engine jacket water|Total coolant)/, `n${n}: ${l}`);
      assert.doesNotMatch(l, /kWm|kWe|kVA|Bore|Stroke/i, `n${n}: ${l}`);
    }
  }
});

test("danh mục: tờ MTU không dựng bản ghi; tờ Fiche chỉ dựng bản ghi động cơ của đúng các dòng model (như n1022 / n1023 trên main: chỉ tốc độ, không công suất)", () => {
  const only = (id, ns) => { const r = read(id); return { ...r, specTables: r.specTables.filter((t) => ns.includes(t.n)) }; };
  const m = C.build([only("mtu-rolls-royce", SHEETS["mtu-rolls-royce"][0])]);
  assert.deepEqual([...(m.engines || []), ...(m.alternators || [])].map((e) => e.key), []);
  const b = only("baudouin", [1024, 1025]), rows = new Set(b.specTables.flatMap((t) => t.rows.filter((l) => /^\| \d{1,2}M\d{2}G/.test(l))));
  const recs = C.fromSupplier(b);
  assert.equal(recs.length, 15);
  for (const o of recs) {
    assert.equal(o.kind, "engine");
    assert.ok(rows.has(o.line), o.line);
    assert.ok(o.line.startsWith(`| ${o.model} | `), o.line);
    assert.equal(o.power, null);
    assert.deepEqual((o.specs || []).map((x) => x.key), ["speed"], o.model);
  }
  // Cùng cách đọc như tờ Fiche 6M26 đã có (n1022).
  assert.deepEqual(C.fromSupplier(only("baudouin", [1022])).map((o) => `${o.kind}:${o.model}:${(o.specs || []).map((x) => x.key)}`),
    ["engine:6M26G500/5:speed", "engine:6M26G550/5:speed", "engine:6M26G450/6:speed", "engine:6M26G500/6:speed"]);
});

const factsOf = (id, ns, model, make) => {
  const r = read(id), only = { ...r, specTables: r.specTables.filter((t) => ns.includes(t.n)) };
  const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make, uses: [] }], alternators: [] }, [only]);
  return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}${x.rpm ? `@${x.rpm}` : ""}`).sort();
};

test("modelFacts MTU: số động cơ của đúng mã, không fact công suất", () => {
  assert.deepEqual(factsOf("mtu-rolls-royce", [1008], "16V4000G24F", "MTU"), ["compr=16.4", "disp=76.3", "gov=ECU 9", "oil=300"]);
  assert.deepEqual(factsOf("mtu-rolls-royce", [1016], "12V1600G70F", "MTU"), ["compr=17.5", "disp=21", "gov=ECU 8", "oil=72.5"]);
  assert.deepEqual(factsOf("mtu-rolls-royce", [1015], "16V4000G14S", "MTU"), ["compr=16.5:1", "gov=electronic", "oil=300 (79.3)"]);
  assert.deepEqual(factsOf("mtu-rolls-royce", [1017], "16V2000G76F", "MTU"), ["compr=17.5", "disp=35.7", "gov=ADEC (ECU 9)", "oil=102"]);
  for (const [n, model] of Object.entries(MTU)) assert.ok(!factsOf("mtu-rolls-royce", [Number(n)], model, "MTU").some((x) => /^eng/.test(x)), model);
});

test("Baudouin Fiche 6M21 / 12M26: PRP / ESP kWm theo tốc độ, model '^' chỉ standby, thông số chung của series", () => {
  const s = read("baudouin");
  const of = (n) => C.makerAcrossFacts(s, s.specTables.find((t) => t.n === n)).map((x) => `${x.model}|${x.key}=${x.value}${x.rpm ? `@${x.rpm} ${x.rating}` : ""}`);
  const a = of(1024), b = of(1025);
  assert.equal(a.length, 28);
  assert.equal(b.length, 44);
  assert.deepEqual(a.filter((x) => x.startsWith("6M21G385/5|")), ["6M21G385/5|engPower=350@1500 prime", "6M21G385/5|engPower=385@1500 standby", "6M21G385/5|bore=127 x 165 mm",
    "6M21G385/5|disp=12.54 L", "6M21G385/5|cyl=6"]);
  assert.deepEqual(a.filter((x) => x.startsWith("6M21G400/6^|") && /engPower/.test(x)), ["6M21G400/6^|engPower=460@1800 standby"]);
  assert.deepEqual(b.filter((x) => x.startsWith("12M26G1100/5|")), ["12M26G1100/5|engPower=889@1500 prime", "12M26G1100/5|engPower=973@1500 standby",
    "12M26G1100/5|bore=150 x 150 mm", "12M26G1100/5|disp=31.8 L", "12M26G1100/5|cyl=12"]);
  assert.deepEqual(b.filter((x) => x.startsWith("12M26G1000/6^|") && /engPower/.test(x)), ["12M26G1000/6^|engPower=1115@1800 standby"]);
  // Mục Fiche cũ (6M26 / 6M33) đọc y như trước.
  assert.equal(of(1022).length, 20);
  assert.equal(of(1023).length, 36);
});

test("Ricardo n1001 'Datasheet: R6113AZLD' ra số của tờ; n1002 (490D) giữ tiêu đề cũ", () => {
  const r = read("ricardo-weifang");
  assert.equal(r.specTables.find((t) => t.n === 1001).title, "Datasheet: R6113AZLD");
  assert.match(r.specTables.find((t) => t.n === 1002).title, /^Datasheet: 21KW Weifang Ricardo Engine 490D_/);
  assert.deepEqual(factsOf("ricardo-weifang", [1001], "R6113AZLD", "Ricardo"), ["asp=Turbocharger and inter cooler", "bore=113*130", "cooling=Forced Cooling", "cyl=6", "disp=7.82"]);
});
