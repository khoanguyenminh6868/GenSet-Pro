// node --test suppliers/them-truong-chuan.test.mjs — trường Khoa duyệt 12/12/2026 (them-truong-chuan): nhiệt độ / lưu lượng khí xả, áp suất
// ngược khí xả, lưu lượng khí nạp, gió làm mát (két nước), công suất đề, dòng sạc ắc quy (động cơ), dải chỉnh điện áp (đầu phát), tốc độ quay
// và điều kiện trần / vỏ của bồn (tổ máy). Bộ đọc: web/catalog.js NEW_SPECS (nhãn hẹp, khoá mềm), web/spec-norm.js `figure`, bản chuẩn
// suppliers/spec-standard.mjs, màn Thông số web/spec-std.js FIG_GROUPS / figOf. Ca lấy dòng thật của suppliers/cn (đọc từ tệp).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "spec-std.js"]) await import(pathToFileURL(path.join(ROOT, "web", f)).href);
const CAT = globalThis.GenbidCatalog, SN = globalThis.GenbidSpecNorm, STD = globalThis.GenbidSpecStd;
const FIELDS = JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "spec-fields.json"), "utf8"));
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "suppliers", "cn", `${id}.json`), "utf8"));
const NEW = { exhTemp: "exhaust_temp", exhFlow: "exhaust_flow", backPress: "exhaust_back_pressure", intakeAir: "intake_air_flow", coolAir: "cooling_air_flow", starterKw: "starter_power", chargeA: "charging_current", vAdjust: "voltage_adjust_range" };

test("spec-fields: trường mới có khoá đọc, đơn vị, không có mã yêu cầu HSMT (không vào Gợi ý cấu hình)", () => {
  const by = (part, id) => FIELDS.parts[part].find((f) => f.id === id);
  for (const [key, id] of Object.entries(NEW)) {
    const part = key === "vAdjust" ? "alternator" : "engine", f = by(part, id);
    assert.ok(f, `${part}.${id}`);
    assert.equal(f.key, key);
    assert.equal(f.type, "number");
    assert.ok(f.unit, `${id}: đơn vị`);
    assert.equal(f.req, undefined, `${id}: không có req`);
    assert.equal(CAT.SPEC[key].scope, part, `${key}: scope`);
  }
  assert.equal(by("genset", "speed").key, "speed");
  assert.equal(by("genset", "speed").req, undefined);
  assert.deepEqual(by("genset", "tank").cond, ["enclosure"]);
  for (const id of ["dimensions", "weight"]) assert.deepEqual(by("genset", id).cond, ["enclosure"]);
});

test("nhãn: khớp hẹp, không lẫn khí xả / khí nạp / gió két / gió đầu phát; nhãn khoá cũ đang đọc ra số giữ khoá cũ", () => {
  const want = {
    exhTemp: ["Exhaust Gas Temperature: Prime", "Exhaust Gas Temperature (Standby)", "Exhaust Gas Temp.", "排气温度（℃）", "排烟温度", "排气温度 Exhaust temperature", "• Exhaust Temperature @Standby Rating", "Exhaust gas temperature after turbine（℃）"],
    exhFlow: ["Exhaust Gas Flow: Prime", "Exhaust gas flow (L/s)", "• Exhaust Gas Flow @Standby Rating", "最大排气流量 Exhaust flow (L/sec)", "Exhaust Gas flow m3/min"],
    backPress: ["Max Back Pressure at Standby Power", "Max Back Pressure, Standby Power, Turbo", "Maximum Allowable Back Pressure:", "允许背压", "Max back pressure"],
    intakeAir: ["Intake air flow", "进气流量 Air intake flow (L/sec)", "Combustion Air Flow Prime", "INTAKE AIR CONSUMPTION", "• Intake Air Flow@Standby Rating", "Intake Air Flow (L/s)"],
    coolAir: ["Radiator Cooling Airflow:", "Cooling Fan Air Flow", "Fan air flow w/o restriction (m3/s)"],
    starterKw: ["Starting power", "Starter power (kW)", "Starting Power (kW)"],
    chargeA: ["Charging current", "Battery Charging Alternator", "Charging Alternator", "Battery Charging System, Negative Ground", "Charging voltage/current", "充电电流"],
    vAdjust: ["Voltage setting range", "Voltage Setting Range", "Voltage adjust range", "Voltage adjust", "(电压整定范围)：", "电压调整范围", "电压调节范围", "Related range of voltage setting", "No Load Voltage Range"],
  };
  for (const [k, labels] of Object.entries(want)) for (const l of labels) assert.equal(CAT.specKey(l), k, l);
  // Giữ y khoá cũ (khoá cũ đang đọc ra số ở các nhãn này): gió làm mát đầu phát, ổn định điện áp, khởi động, dung tích.
  const keep = { "Cooling Air Flow": "airflow", "Cooling Air Flow 60 Hz": "airflow", "Alternator fan air flow": "airflow",
    "Voltage regulation": "vreg", "Starting motor capactiy (V.kw)": "start", "排气量 (L)": "disp", "排气量": "disp", "Cranking Motor Voltage": "elecv", "Over Speed": "overspeed" };
  for (const [l, k] of Object.entries(keep)) assert.equal(CAT.specKey(l), k, l);
  // sua-3-nhan-thong-so câu 3 (Khoa duyệt 12/12/2026): chữ Hán 电压调整范围 = dải chỉnh, thắng chữ Anh "regulation" (trước đó `vreg`).
  assert.equal(CAT.specKey("电压调整范围： Voltage regulation range"), "vAdjust");
  // Không là trường mới: nhãn mơ hồ / thứ khác (không khoá hoặc khoá khác, nhưng không phải khoá mới).
  for (const l of ["Engine air flow", "Exhaust air flow (m3/min)", "Max. Combustion Air Intake Restriction", "External Restriction to Cooling Airflow:", "Available restriction on air flow (mm H2O)",
    "Exhaust Gas Recirculation 1 Temperature", "AIN24 Exhaust Temp.", "After Treatment Exhaust Gas Temperature*", "Start Relay Output", "Time of starter power up", "Max.directly-starting Motor (kW)",
    "Starting motor capacity (V-kW)", "Battery Charger Model", "Battery charging failure", "电压波动范围： Voltage fluctuation range:", "Voltage Range", "Input voltage range", "Speed stability", "Steady state speed regulation(%)", "27℃ air consumption（m3/min）"])
    assert.ok(!(CAT.specKey(l) in NEW), `${l} → ${CAT.specKey(l)}`);
  // "Speed stability" không là ổn định tần số; "Over speed" không là tốc độ quay.
  assert.notEqual(CAT.specKey("Speed stability"), "freg");
  assert.notEqual(CAT.specKey("Over Speed"), "speed");
});

test("bảng nhãn: số đọc từ dòng thật, ô đơn vị riêng vào unitCell, hai mức prime / standby là hai giá trị", () => {
  const recOf = (id, n, model) => CAT.fromSupplier(sup(id)).find((o) => o.n === n && o.kind === "engine" && (!model || o.model === model));
  const g = recOf("genlitec", 1014);
  const pick = (o, k) => o.specs.filter((s) => s.key === k).map((s) => `${s.label} = ${s.value}${s.unitCell ? ` [${s.unitCell}]` : ""}`);
  assert.deepEqual(pick(g, "exhFlow"), ["Exhaust Gas Flow: Prime = 12.5 (441) [m³/min (cfm)]", "Exhaust Gas Flow: Standby = 13.3 (470) [m³/min (cfm)]"]);
  assert.deepEqual(pick(g, "exhTemp"), ["Exhaust Gas Temperature: Prime = 555 (1031) [°C (°F)]", "Exhaust Gas Temperature: Standby = 580 (1076) [°C (°F)]"]);
  const n = SN.normalizeRecord({ ...g, specs: g.specs.filter((s) => s.key === "exhFlow") });
  assert.deepEqual(n.map((r) => [r.num, r.unit, r.cond.rating]), [[12.5, "m³/min", "prime"], [13.3, "m³/min", "standby"]]);
  // aosif: "Battery Charging Alternator | 35A" thêm dòng sạc, ô "35A" vẫn là `other` (đầu phát) của bản ghi như trước (luồng đọc cũ giữ nguyên).
  const a = recOf("aosif", 1088);
  assert.deepEqual(pick(a, "chargeA"), ["Battery Charging Alternator = 35A"]);
  assert.equal(a.other, "35A");
  // hosem n111: "| Cooling Fan Air Flow | m3/min | 130" (gió quạt két nước), không phải gió làm mát đầu phát.
  const h = recOf("hosem-power", 111);
  assert.deepEqual(pick(h, "coolAir"), ["Cooling Fan Air Flow = 130 [m3/min]"]);
  assert.equal(h.specs.some((s) => s.key === "airflow"), false);
  // wintpower n145: cột "Exhaust Gas Temp." của bảng dòng, đơn vị ºC ở dòng đơn vị của tiêu đề.
  const w = CAT.fromSupplier(sup("wintpower")).find((o) => o.n === 145 && o.model === "SC4H95D2");
  const wt = w.specs.find((s) => s.key === "exhTemp");
  assert.equal(wt.value, "600");
  const wn = SN.normalizeRecord({ ...w, specs: [wt] })[0];
  assert.deepEqual([wn.num, wn.unit, wn.missing], [600, "°C", []]);
});

test("màn Thông số: nhóm mới thay khoá cũ cùng tên, hiện số + đơn vị nguồn, điều kiện, ghi chú thiếu; mục hỏng → đường cũ", () => {
  for (const [key, id] of Object.entries(NEW)) {
    const g = STD.GROUPS[key];
    assert.ok(g, key);
    assert.deepEqual([g.part, g.fields, g.has, g.catKey], [key === "vAdjust" ? "alternator" : "engine", [id], id, key]);
  }
  const f = { exhaust_temp: [{ value: 650, unit: "°C", cond: { op: "≤" }, missing: ["rating"], suppliers: 2 }, { value: 555, unit: "°C", cond: { rating: "prime" }, suppliers: 1 }, { value: [405, 410], unit: "°C", missing: ["ambiguous", "rating"], suppliers: 1 }] };
  const c = STD.groupOf("exhTemp", f, (n) => String(n).replace(".", ","));
  assert.deepEqual(c.values.map((v) => v.label), ["≤ 650 °C — nguồn không ghi mức công suất", "555 °C (liên tục (prime))", "405 / 410 °C — một ô ghi nhiều số, chưa rõ số nào của điều kiện nào; nguồn không ghi mức công suất"]);
  assert.deepEqual(c.values.map((v) => v.suppliers), [2, 1, 1]);
  assert.deepEqual(c.top, []);
  const v = STD.groupOf("vAdjust", { voltage_adjust_range: [{ value: 5, unit: "%", cond: { op: "≥", pm: true }, suppliers: 1 }, { value: "95-105", unit: "%", suppliers: 1 }] });
  assert.deepEqual(v.values.map((x) => x.label), ["≥ ±5 %", "95–105 %"]);
  assert.deepEqual(STD.groupOf("coolAir", { cooling_air_flow: [{ value: 1.86, unit: "m³/s", suppliers: 1 }] }, (n) => String(n).replace(".", ",")).values[0].label, "1,86 m³/s");
  assert.equal(STD.groupOf("exhFlow", { exhaust_flow: [{ value: { min: 1 }, suppliers: 1 }] }), null);
  assert.equal(STD.groupOf("exhFlow", {}), null);
  // Không dùng ở Gợi ý cấu hình: khoá mới không có trong mã nào của config-bot (chỉ qua CAT.NEW_KEYS để BỎ chúng).
  const bot = fs.readFileSync(path.join(ROOT, "suppliers", "config-bot.mjs"), "utf8");
  for (const k of [...Object.keys(NEW), ...Object.values(NEW)]) assert.ok(!new RegExp(`\\b${k}\\b`).test(bot), `config-bot đọc ${k}`);
});

test("Gợi ý cấu hình: fact của modelFacts KHÔNG có khoá mới (điểm theo số khoá fact không đổi); bản chuẩn xin { stdKeys: true }", async () => {
  const B = await import(pathToFileURL(path.join(ROOT, "suppliers", "config-bot.mjs")).href);
  assert.deepEqual([...B.STD_ONLY_KEYS].sort(), Object.keys(NEW).sort());
  const list = ["genlitec", "aosif", "hipower"].map(sup), cat = CAT.build(list);
  const keysOf = (m) => new Set([...m.values()].flat().map((f) => f.key));
  const plain = keysOf(B.modelFacts(cat, list)), std = keysOf(B.modelFacts(cat, list, { stdKeys: true }));
  for (const k of Object.keys(NEW)) assert.ok(!plain.has(k), `fact Gợi ý có ${k}`);
  for (const k of ["exhTemp", "exhFlow", "intakeAir", "chargeA", "backPress", "starterKw"]) assert.ok(std.has(k), `bản chuẩn thiếu ${k}`);
  for (const k of plain) assert.ok(std.has(k), k);
  assert.match(fs.readFileSync(path.join(ROOT, "suppliers", "spec-standard.mjs"), "utf8"), /modelFacts\(built, list, \{ stdKeys: true \}\)/);
});
