// node --test suppliers/buoc-4-h.test.mjs — buoc-4-h (25/11/2026): readers of genset.ambient, genset.overload, alternator.altitude,
// alternator.type (web/catalog.js SPECS ambient / overload / altitude / altType, partKey; web/spec-norm.js altitude). Cases are
// rows of suppliers/cn, read from the files so the source text stays verbatim.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
const fits = (label, value) => { const k = CAT.specKey(label); return k && CAT.SPEC[k].ok.test(value) ? k : null; };
const specOf = (recs, key) => recs.map((o) => `${o.kind} ${o.model} ${o.genset ?? ""} = ${(o.specs || []).filter((s) => s.key === key).map((s) => s.value).join(" ; ")}`);

test("ambient: site temperature / altitude labels; radiator, start, storage, engine coolant limit, 'Höhe' are not", () => {
  for (const [l, v] of [["Altitude", "≤1000m"], ["环境温度", "≤40 ℃"], ["海拔高度", "≤1000M"], ["海拔要求", "≤1000 m"], ["Ambient Temp", "≤40 C"], ["Standard Ambient Temperature", "40°C"],
    ["Altitude Condition", "≤1000m"], ["Reference Site Altitude", "≤ 1000 m"], ["Ambient temperature(℃)", "40"]])
    assert.equal(fits(l, v), "ambient", l);
  // "Operating temperature" (Khoa 25/11/2026: mở cho tổ máy): past specKeyOf's "rating" block only when the label STARTS with it; a
  // controller's datasheet gives no engine / alternator record, so its range never reaches genset.ambient.
  for (const l of ["Operating temperature", "Operating Temperature", "Operating temperature (min/max) (2)"]) assert.equal(CAT.specKey(l), "ambient", l);
  for (const l of ["Max. allowable operating temperature", "Rated operating temperature rise"]) assert.notEqual(CAT.specKey(l), "ambient", l);
  for (const l of ["Ambient capacity of radiator……………………………50℃", "Min Ambient for Unaided Start", "Min Ambient Temp for Unaided Cold Start", "Max. allowable operating temperature",
    "Ambient temperature (storage)......................-30 to 80 °C / -22 to 176 °F", "海拔功率修正表", "Ambient temperature and altitude derating", "Höhe 1)", "Noise / Ambient", "toAftercoolers @ 25°C Ambient (℃)"])
    assert.notEqual(CAT.specKey(l), "ambient", l);
  assert.equal(CAT.specKey("Noise / Ambient"), "noise"); // unchanged
});

test("overload: the set's overload capability; a protection, timeout, ANSI code, overload power column are not", () => {
  for (const [l, v] of [["过载能力", "1.5倍2分钟"], ["过载能力", "过载 10%一小时"], ["Overload capability", "110% 1h in 12h"]]) assert.equal(fits(l, v), "overload", `${l} ${v}`);
  for (const l of ["Overload (real power)", "Overload Timeout", "Overload protection", "Current overload", "Overload Action", "过载 功率(kw)", "Load shed via overload # levels", "Overload Measurement"])
    assert.notEqual(CAT.specKey(l), "overload", l);
  assert.equal(fits("Overload", "32"), null); // comap: ANSI 32, no capability
});

test("altType: alternator type labels; a bare Type / 类型 and a cell that is a model or a genset kind are not", () => {
  for (const [l, v] of [["Alternator Type:", "Brushless, Self-Exciting"], ["Alternator type", "Self-excited,2-pole,single phase"], ["AlternatorType", "Brushless, 3 Phase"], ["电机类型", "无刷三相交流同步发电机"], ["Alternator Type", "Brushless sel-excited"]])
    assert.equal(fits(l, v), "altType", l);
  for (const l of ["Type", "类型", "类 型", "型式", "Type:"]) assert.notEqual(CAT.specKey(l), "altType", l);
  assert.equal(fits("Alternator type", "ECP32 2S4 C"), null); // endress: the alternator's code
  assert.equal(fits("Generator type", "Silent Gasoline / LPG/NG Generator"), null); // slong: a genset kind
});

test("altType keeps 'Alternator type | <code>' as the alternator's model (endress n109: 34 records before the key)", () => {
  const recs = CAT.fromSupplier(sup("endress-stromerzeuger")).filter((o) => o.n === 109 && o.kind === "alternator");
  assert.deepEqual(recs.map((o) => o.model), ["ECP32 2S4 C"]);
  assert.equal(recs[0].specs.some((s) => s.key === "altType"), false);
});

test("altType of a table across: each model gets its own column (victory n130, 50 Hz and 60 Hz tables)", () => {
  const notes = [];
  const recs = CAT.fromSupplier(sup("victory-generator"), notes).filter((o) => o.n === 130);
  // 50 Hz table (48): "| Model: | VT11000ME | VT11000ME-3": each column its own type.
  assert.deepEqual(specOf(recs.filter((o) => o.table === 48), "altType").sort(), ["engine LT620 VT11000ME = Self-excited,2-pole,single phase", "engine LT620 VT11000ME-3 = Self-excited,4-pole, three phases"]);
  // 60 Hz table (49): "| Model: | VT11000ME | VT11000ME" (điều phối 30/11/2026). The second column is the three-phase set ("Phase | Three
  // phases"), named like the first: the two types differ, so neither column gets one, and VT11000ME never takes the three-phase type.
  const t49 = recs.filter((o) => o.table === 49);
  assert.equal(t49.length, 2);
  assert.deepEqual(specOf(t49, "altType"), ["engine LT620 VT11000ME = ", "engine LT620 VT11000ME = "]);
  assert.ok(!recs.some((o) => o.genset === "VT11000ME" && (o.specs || []).some((s) => s.key === "altType" && /three/i.test(s.value))));
  assert.ok(notes.some((x) => x.n === 130 && /cột trùng model/.test(x.reason)));
  // Older keys of those columns are as before (only the keys of this PR are dropped): both phases stay on table 49.
  assert.deepEqual(specOf(t49, "phase").sort(), ["engine LT620 VT11000ME = Single phase", "engine LT620 VT11000ME = Three phases"]);
});

test("two columns of one model, the same value in both: kept (a value that does not differ is no doubt)", () => {
  const recs = CAT.fromSupplier({ id: "x", country: "CN", status: "verified", specTables: [{ n: 1, title: "t", header: [], rows: [
    "| Model: | AB1000E | AB1000E", "| Prime power | 10 kVA | 12 kVA", "| Engine Model | ZX620 | ZX620", "| Alternator type | Brushless | Brushless", "| Battery | 12V 60AH | 12V 45AH",
  ] }] });
  assert.ok(recs.length >= 2, JSON.stringify(recs.map((o) => o.model)));
  for (const o of recs) {
    assert.equal(specOf([o], "altType")[0].split("= ")[1], "Brushless");
    assert.equal(specOf([o], "battery")[0].split("= ")[1], "");
  }
});

test("altitude under the 'Alternator' heading is the alternator's; in the set's part it is the set's ambient (huali n2005 / n2008)", () => {
  const recs = CAT.fromSupplier(sup("huali-shandong"));
  const n2008 = recs.filter((o) => o.n === 2008), n2005 = recs.filter((o) => o.n === 2005);
  assert.deepEqual(specOf(n2008.filter((o) => o.kind === "alternator"), "altitude"), ["alternator HLF-400  = ≤ 1000 m"]);
  assert.deepEqual(specOf(n2008, "ambient"), ["engine 2506C-E15TAG2  = ", "alternator HLF-400  = "]);
  assert.deepEqual(specOf(n2005, "ambient"), ["engine 1106A-70TAG4  = ≤ 1000 m", "alternator HLF150  = ≤ 1000 m"]);
  assert.deepEqual(specOf(n2005, "altitude"), ["engine 1106A-70TAG4  = ", "alternator HLF150  = "]);
  // Models without the line get nothing (n2006 HLF200 writes no altitude).
  for (const o of recs.filter((x) => x.n !== 2005 && x.n !== 2008)) assert.equal((o.specs || []).some((s) => s.key === "altitude" || s.key === "ambient"), false, `${o.n} ${o.model}`);
});

test("altPhase (Khoa 25/11/2026 thêm): phases under 'Alternator Specifications' are the alternator's; the set's phase stays as before (fdk-energy n1001)", () => {
  const recs = CAT.fromSupplier(sup("fdk-energy")).filter((o) => o.n === 1001);
  assert.ok(recs.length);
  for (const o of recs) {
    const by = (k) => (o.specs || []).filter((s) => s.key === k).map((s) => `${s.label}=${s.value}`);
    assert.deepEqual(by("phase"), ["Phase=Three"], o.model); // "| Phase | Three" of the set's part, unchanged
    // under "Alternator Specifications": the alternator's (PDF đợt 1a tiếp, fdkFDK parts reader: only on the alternator record)
    assert.deepEqual(by("altPhase"), o.kind === "alternator" ? ["Number of phase=3"] : [], o.model);
  }
  assert.ok(recs.some((o) => o.kind === "alternator"));
});

test("altPhase: the first phases line in the set's part is not the alternator's (huali n2006: 'Phase' twice)", () => {
  const recs = CAT.fromSupplier(sup("huali-shandong")).filter((o) => o.n === 2006);
  for (const o of recs) assert.deepEqual((o.specs || []).filter((s) => s.key === "altPhase" || s.key === "phase").map((s) => s.key).sort(), ["altPhase", "phase"], o.model);
  // A model whose sheet writes phases only in the set's part gets no altPhase (n2014 has no 'Alternator' heading line with phases).
  for (const o of CAT.fromSupplier(sup("huali-shandong")).filter((x) => ![2005, 2006, 2008].includes(x.n))) assert.equal((o.specs || []).some((s) => s.key === "altPhase"), false, `${o.n} ${o.model}`);
});

test("two-column PDF flattened (longkai n1067 '| Engine-DCEC Cummin | s'): no part's key", () => {
  const recs = CAT.fromSupplier(sup("longkai-power")).filter((o) => o.n === 1067);
  assert.ok(recs.length);
  for (const o of recs) {
    assert.equal((o.specs || []).some((s) => ["altPhase", "altitude", "altAmbient", "engAmbient", "ambient"].includes(s.key)), false, o.model);
  }
  assert.ok(CAT.fromSupplier(sup("longkai-power")).every((o) => !(o.specs || []).some((s) => s.key === "altPhase")));
});

test("breaker / battery / standards labels; a controller's alarm, a battery voltage, a bare 'Standard' are not", () => {
  for (const [l, v] of [["Circuit Breaker", "4-Pole"], ["MCCB:", "ABB,Chint,etc"], ["Breaker", "630A"], ["Breaker Model", "S203-C80"]]) assert.equal(fits(l, v), "breaker", `${l} ${v}`);
  for (const l of ["Circuit Breaker Rated Current (A)", "Breaker failure", "Breaker settings", "Overload protection", "Breaker control via fascia buttons", "Breaker position failure"]) assert.notEqual(CAT.specKey(l), "breaker", l);
  assert.equal(fits("AC circuit breaker", "52"), null); // comap: an ANSI code, not a breaker
  for (const [l, v] of [["Battery", "36AH"], ["Battery Capacity", "60×2"], ["Number of batteries", "2"], ["Battery", "100AH/24V"]]) assert.equal(fits(l, v), "battery", `${l} ${v}`);
  for (const l of ["Battery Voltage", "Battery Under Voltage", "Battery Charging Alternator", "Battery Charger Model", "Battery voltage monitoring", "Min. recommended battery capacity (24V)"]) assert.notEqual(CAT.specKey(l), "battery", l);
  for (const [l, v] of [["Standards", "ISO8528"], ["CERTIFICATION", "CSA C22.2 No. 100:14"], ["Certificate", "CE"]]) assert.equal(fits(l, v), "standards", `${l} ${v}`);
  for (const l of ["Standard", "STANDARD", "ISO 8528 Generator Standard"]) assert.notEqual(CAT.specKey(l), "standards", l); // "Standard" = standard equipment
  assert.equal(fits("Standards", "Yes"), null);
});

test("breaker / battery of a table across: the value of the row's own column (kachai n2009, westinpower n112)", () => {
  const colOf = (id, n, key) => CAT.fromSupplier(sup(id)).filter((o) => o.n === n && (o.specs || []).some((s) => s.key === key))
    .map((o) => { const c = CAT.cellsOf(o.line); const v = (o.specs || []).find((s) => s.key === key).value; return `${o.genset} ${v} ${c[c.length - 1] === v || c.includes(v) ? "ok" : "LỆCH"}`; });
  const brk = colOf("kachai-hangzhou", 2009, "breaker");
  assert.ok(brk.length >= 20);
  assert.deepEqual(brk.filter((x) => x.endsWith("LỆCH")), []);
  const bat = colOf("westinpower", 112, "battery");
  assert.ok(bat.length >= 20);
  assert.deepEqual(bat.filter((x) => x.endsWith("LỆCH")), []);
  // Before the keys existed, the walk stopped at the battery / breaker column and lost what followed (kaichen n5002).
  const kc = CAT.fromSupplier(sup("kaichen-jiangsu")).filter((o) => o.n === 5002);
  assert.ok(kc.length);
  for (const o of kc) assert.deepEqual((o.specs || []).map((s) => s.key).filter((k) => ["tank", "weight", "dims"].includes(k)).sort(), ["dims", "tank", "weight"], o.model);
});

test("the second pair of a four-cell line (tecgen '| Cooling Method | … | Ambient Temp | ≤40 C')", () => {
  const recs = CAT.fromSupplier(sup("tecgen-fujian")).filter((o) => o.n === 102);
  assert.ok(recs.length);
  for (const o of recs.filter((x) => x.genset)) {
    assert.deepEqual((o.specs || []).filter((s) => s.key === "ambient").map((s) => `${s.label}=${s.value}`), ["Ambient Temp=≤40 C"], o.model);
    assert.ok((o.specs || []).some((s) => s.key === "cooling"), "ô đầu vẫn đọc như cũ"); // the first pair is unchanged
  }
});

test("a field holding several facts keeps both lines (superwatt n107: ambient temperature AND altitude)", () => {
  const recs = CAT.fromSupplier(sup("superwatt-swt")).filter((o) => o.n === 107);
  assert.ok(recs.length);
  for (const o of recs) {
    assert.deepEqual((o.specs || []).filter((s) => s.key === "ambient").map((s) => s.value).sort(), ["40°C", "≤1000m"], o.model);
  }
});

test("Khoa 25/11/2026: overload under 'Alternator' is the alternator's; 'Operating temperature' has a key; a type cell that affirms brushless", async () => {
  // A label sheet: the set's part, then the alternator's (the rows of senci n113, written as a sheet with headings).
  const rec = { id: "t-overload", status: "complete", country: "CN", specTables: [{ n: 1, title: "t", header: ["| Model | GF-300"], rows: [
    "| Prime Power | 300kW/375kVA", "| Overload capability | 110% 1h in 12h", "Engine", "| Engine Model | YC6MK350L-D20", "Alternator", "| Alternator Model | SC314G300D7", "| 过载能力 | 过载 10%一小时"] }] };
  const recs = CAT.fromSupplier(rec);
  const of = (k) => recs.flatMap((o) => (o.specs || []).filter((s) => s.key === k).map((s) => `${o.kind} ${s.value}`)).sort();
  assert.deepEqual(of("altOverload"), ["alternator 过载 10%一小时", "engine 过载 10%一小时"]);
  assert.deepEqual(of("overload"), ["alternator 110% 1h in 12h", "engine 110% 1h in 12h"]);
  assert.equal(CAT.specKey("Operating temperature (min/max) (2)"), "ambient");
  assert.equal(CAT.specKey("Operating Temperature"), "ambient");
  const { brushlessTypeOf } = await import(pathToFileURL(path.join(ROOT, "suppliers", "spec-standard.mjs")).href);
  for (const t of ["Brushless, Self-Exciting", "无刷三相交流同步发电机", "Self-excitation , Brushless Type", "không chổi than, tự kích"]) assert.equal(brushlessTypeOf(t), true, t);
  for (const t of ["Self-excited,2-pole,single phase", "synchron", "non-brushless", "not brushless", "brush type", "有刷"]) assert.equal(brushlessTypeOf(t), false, t);
});

test("spec-norm altitude: the figure and the operator; metres only when written", () => {
  const n = (value, label = "Altitude Requirement", header = []) => SN.normalize({ key: "altitude", label, value }, { header });
  const a = n("≤ 1000 m");
  assert.equal(a.num, 1000); assert.equal(a.unit, "m"); assert.equal(a.op, "≤"); assert.deepEqual(a.missing, []);
  assert.equal(n("1000", "Altitude(m)").unit, "m");
  const b = n("1000");
  assert.equal(b.num, 1000); assert.equal(b.unit, null); assert.ok(b.missing.includes("unit"));
  assert.ok(n("0 to 4000 m with derating").missing.includes("value"));
  assert.equal(n("1,000m").num, 1000);
});
