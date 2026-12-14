// Hàm thuần của bộ lọc tab Động cơ (web/loc-dong-co.js; loc-dong-co, Khoa 14/12/2026). Chữ trong ca là cách ghi THẬT của
// suppliers/cn (bảng xếp nhóm ở nghiem-thu/loc-dong-co.md nhánh dieu-phoi).
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const WEB = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const f of ["conversions.js", "spec-norm.js", "spec-std.js", "loc-dong-co.js"]) await import(pathToFileURL(path.join(WEB, f)).href);
const L = globalThis.GenbidLocDongCo, S = globalThis.GenbidSpecStd;

test("điều tốc: cơ khí / điện tử / ECU theo chữ nguồn; hai kiểu ghi cả hai; chữ không xếp được là Khác", () => {
  const cases = {
    Electronic: ["elec"], Electrical: ["elec"], "电子式": ["elec"], "EFC Electrical": ["elec"], "Electronic/M": ["elec"], "Electrical (GAC governor)": ["elec"],
    ECU: ["ecu"], "EMS2 / ECU": ["ecu"], "Electronically Controlled Common Rail System": ["ecu"], "Electric Unit Pump System": ["ecu"], "ECM Electronic": ["ecu"],
    Mechanical: ["mech"], Mechanic: ["mech"], "机械调速M": ["mech"], "Mmechanical speed governors": ["mech"], "Heinzman Mechanical Governor": ["mech"],
    "Mechanical/ Electrical": ["elec", "mech"], "机械/电子式": ["elec", "mech"], "Mechanically actuated electronically controlled": ["elec", "mech"],
    "GAC governor": ["khac"], "G-Drive Governor": ["khac"],
  };
  for (const [t, want] of Object.entries(cases)) assert.deepEqual(L.govOf(t), want, t);
});

test("làm mát: nước (két nước) / không khí; ô hai môi chất là Khác", () => {
  const cases = { Water: ["water"], "水冷": ["water"], "Forced Water Cooling Cycle": ["water"], Radiator: ["water"], "Liquid (water + 50% glycol)": ["water"], "wassergekühlt": ["water"],
    "整体自带风扇闭式 循环水冷": ["water"], "Air cooled": ["air"], "风冷": ["air"], "air-water": ["khac"], "OIL TO AIR & AIR TO AIR": ["khac"], "1 Pump / 2 Loop Cooling System": ["khac"],
    // soát #1668 điểm 2: cụm intercooler / aftercooler không đẩy ô sang Khác.
    "Water-cooled, turbocharged, air to air intercooled": ["water"], "Radiator cooled, air-to-air aftercooler": ["water"], "Air to air charge cooled": ["khac"],
    // sua-nho-1512-2 PR 2: "charge air cooled" là làm mát khí nạp, bỏ trước khi đọc (Hyundai P126TI).
    "Jacket Water and Charge Air Cooled": ["water"], "Water cooled, charge-air cooler": ["water"], "Charge Air Cooled": ["khac"] };
  for (const [t, want] of Object.entries(cases)) assert.deepEqual(L.coolOf(t), want, t);
});

test("khởi động: điện 12 / 24 V chỉ khi chữ ghi điện áp; khí nén; đề tay; không đoán", () => {
  const cases = { Electrical: ["e"], "Electric （电启动）": ["e"], "电起动": ["e"], "24V": ["e24"], DC24V: ["e24"], "Electric 24 volt DC": ["e24"], "24V 3.7KW": ["e24"],
    "12V ELECTRIC": ["e12"], "Electric Starting System, DC 12V": ["e12"], "12V/24V options": ["e12", "e24"], "12/24V options": ["e12", "e24"],
    "Recoil or Electric": ["e", "recoil"], "Recoil start (Manual) & Key start (Electric)": ["e", "recoil"], "24V DC Electric Start / Air Start": ["e24", "air"],
    "24V DC; -20°C standard (-38°C optional dual preheater)": ["e24"], Hydraulic: ["khac"],
    // soát #1668 điểm 1: khí nén không kéo theo Điện.
    "Air starter": ["air"], "Air motor start": ["air"], "Pneumatic starting motor": ["air"], "Electric starter, air starter optional": ["e", "air"] };
  for (const [t, want] of Object.entries(cases)) assert.deepEqual(L.startOf(t), want, t);
});

test("nạp khí (Khoa 14/12/2026): ba giá trị của bản chuẩn theo chữ nguồn; nêu cả hai, chỉ ghi làm mát khí nạp, ô cắt cụt là Khác", () => {
  const cases = { Turbocharged: ["turbo"], "涡轮增压": ["turbo"], "Turbo-charged": ["turbo"], "Exhaust gas turbocharging": ["turbo"], "water cooled, Turbo": ["turbo"],
    "Turbocharged&No-Intercooling": ["turbo"], "Supercharged non-intercooled": ["turbo"],
    "Turbocharged & Aftercooled": ["turbo_aftercooled"], "增压中冷": ["turbo_aftercooled"], "Turbo charged A2A": ["turbo_aftercooled"], "Turbo, CAC": ["turbo_aftercooled"],
    "Turbocharged, water/air": ["turbo_aftercooled"], "Turbocharged & Air charge cooled": ["turbo_aftercooled"], "涡轮增压，空空中冷": ["turbo_aftercooled"],
    "Turbo charging & turbocharged air cooling": ["turbo_aftercooled"], TTA: ["turbo_aftercooled"], LTA: ["turbo_aftercooled"],
    Natural: ["natural"], "Naturally aspirated": ["natural"], "自然吸气": ["natural"], "Air natural aspirated": ["natural"],
    "Turbocharged and": ["khac"], "Turbocharged with": ["khac"], "Turbo,": ["khac"], "Turbocharged and Air": ["khac"], "Turbocharged and Low": ["khac"],
    Aftercooled: ["khac"], "Natural Turbocharged & Aftercooled": ["khac"], "Air natural cooled": ["khac"] };
  for (const [t, want] of Object.entries(cases)) assert.deepEqual(L.aspOf(t), want, t);
  // Giá trị chính đếm theo nhóm đã xếp (như bản chuẩn): NCC khác nhau mỗi nhóm, nhiều nhất thắng, bằng thì cả hai; ô Khác chỉ khi
  // không ô nào đọc được.
  const v = (value, ids) => ({ label: "Aspiration", value, suppliers: ids, rows: ids.length });
  assert.deepEqual(L.keysOf(eng({ asp: [v("Turbocharged", ["a", "b", "c"]), v("Naturally aspirated", ["d"])] })).asp, ["turbo"]);
  assert.deepEqual(L.keysOf(eng({ asp: [v("Turbocharged", ["a", "b"]), v("增压中冷", ["a", "c"]), v("Turbocharged & Aftercooled", ["d"])] })).asp, ["turbo_aftercooled"]);
  assert.deepEqual(L.keysOf(eng({ asp: [v("Turbocharged", ["a", "b"]), v("增压中冷", ["c", "d"])] })).asp, ["turbo", "turbo_aftercooled"]);
  assert.deepEqual(L.keysOf(eng({ asp: [v("Turbocharged and", ["a", "b", "c"]), v("Turbocharged", ["d"])] })).asp, ["turbo"]);
  assert.deepEqual(L.keysOf(eng({ asp: [v("Turbocharged and", ["a"])] })).asp, ["khac"]);
  assert.equal(L.labelOf("asp", "turbo_aftercooled"), "Tăng áp, làm mát khí nạp");
  const fc = L.facets([{ asp: ["natural"] }, { asp: ["turbo"] }, {}]);
  assert.deepEqual([fc.asp, fc.none.asp], [[["natural", 1], ["turbo", 1]], 1]);
});

test("khí thải: theo thang nguồn ghi (spec-norm), không quy đổi; mức không kèm thang là nhóm riêng", () => {
  const e = (value, label = "Emission") => L.emisOf({ label, value });
  assert.deepEqual(e("T3"), ["?tier|3"]);
  assert.deepEqual(e("TIER 2"), ["?tier|2"]);
  assert.deepEqual(e("EPA Tier II"), ["EPA Tier|2"]);
  assert.deepEqual(e("EPA TIER 4 FINAL"), ["EPA Tier|4F"]);
  assert.deepEqual(e("国 II"), ["CN|2"]);
  assert.deepEqual(e("CN III"), ["CN|3"]);
  assert.deepEqual(e("Stage V"), ["?stage|5"]);
  assert.deepEqual(e("Stage 3A"), ["?stage|3A"]);
  assert.deepEqual(e("EU Stage V"), ["EU Stage|5"]);
  assert.deepEqual(e("EU Stage II / EPA Tier 2"), ["EU Stage|2", "EPA Tier|2"]);
  assert.deepEqual(e("Non-Road Emission Exempt"), ["exempt"]);
  assert.deepEqual(e("CHINA STAGE"), ["khac"]);
  assert.equal(L.emisLabel("?tier|3"), "Tier 3 (không rõ thang)");
  assert.equal(L.emisLabel("EU Stage|3A"), "EU Stage IIIA");
  assert.equal(L.emisLabel("EPA Tier|4F"), "EPA Tier 4 Final");
  assert.equal(L.emisLabel("CN|2"), "China 2");
});

const eng = (specs) => ({ kind: "engine", specs: Object.entries(specs).map(([key, vals]) => ({ key, values: vals.map((v) => (typeof v === "string" ? { label: key, value: v } : v)) })) });

test("keysOf: số đọc bằng spec-norm, nhiều nguồn giữ mọi giá trị, chữ không ra số là khác, không ghi = không có khoá", () => {
  const k = L.keysOf(eng({ compr: ["17.5:1", "16:1", "xx"], cyl: ["6 L", "V12", "Inline"], speed: ["1500 RPM (Changeable)", "3000 3600"], gov: ["Electronic"], cooling: ["Water"], start: ["24V"], emission: ["T3"] }));
  assert.deepEqual(k.compr, [16, 17.5, "khac"]);
  assert.deepEqual(k.cyl, [6, 12, "khac"]);
  assert.deepEqual(k.lay.sort(), ["L", "V"]);
  assert.deepEqual(k.speed, [1500, 3000, 3600]);
  assert.deepEqual([k.gov, k.cool, k.start, k.emis], [["elec"], ["water"], ["e24"], ["?tier|3"]]);
  assert.deepEqual(L.keysOf(eng({})), {});
});

test("withStd: nhóm bản chuẩn thay xi lanh / tỉ số nén / tốc độ (gộp làm tròn giữ mọi số nguồn ghi), nhóm khác giữ chữ nguồn", () => {
  const base = L.keysOf(eng({ cyl: ["4"], compr: ["17:1"], gov: ["Mechanical"] }));
  const fields = { cylinders: [{ value: 4, suppliers: 2 }, { value: 6, suppliers: 2 }], cyl_layout: [{ value: "V", suppliers: 1 }],
    compression: [{ value: 17.3, suppliers: 2, ids: ["a", "b"] }, { value: 17.34, suppliers: 1, ids: ["c"] }], speed: [{ value: 1800, suppliers: 1, ids: ["a"] }] };
  const groups = ["cyl", "compr", "speed"].map((n) => { const c = S.groupOf(n, fields); return { key: n, std: c, values: c.values }; });
  const k = L.withStd(base, groups);
  assert.deepEqual(k.cyl, [4, 6]);
  assert.deepEqual(k.lay, ["V"]);
  assert.deepEqual(k.compr, [17.3, 17.34]);
  assert.deepEqual(k.speed, [1800]);
  assert.deepEqual(k.gov, ["mech"]);
  assert.equal(L.withStd(base, [{ key: "cyl", values: [] }]), base); // nhóm đường cũ (không std): không đổi
});

test("giá trị chính (soát ảnh #1668): xi lanh / bố trí / tỉ số nén chỉ lấy giá trị in đậm, bằng phiếu thì cả hai; tốc độ lấy mọi giá trị", () => {
  // Đường cũ: values[0] (catalog sắp theo số NCC) + giá trị ngang số NCC.
  const v = (value, n) => ({ label: "x", value, suppliers: Array.from({ length: n }, (_, i) => "s" + i), rows: n });
  const k = L.keysOf(eng({ cyl: [v("4", 5), v("6", 1)], compr: [v("17.3:1", 3), v("16.5:1", 3), v("18:1", 1)], speed: [v("1500", 5), v("1800", 1)] }));
  assert.deepEqual(k.cyl, [4]);
  assert.deepEqual(k.compr, [16.5, 17.3]);
  assert.deepEqual(k.speed, [1500, 1800]);
  // Bản chuẩn: std.top; 4BTA3.9-G2 thật: 4 (40 NCC) / 6 (1), thẳng hàng 12 / V 1, tỉ số nén 17,3 (10) / 16,5 (3).
  const fields = { cylinders: [{ value: 4, suppliers: 40 }, { value: 6, suppliers: 1 }], cyl_layout: [{ value: "inline", suppliers: 12 }, { value: "V", suppliers: 1 }],
    compression: [{ value: 17.3, suppliers: 10 }, { value: 16.5, suppliers: 3 }], speed: [{ value: 1500, suppliers: 5 }, { value: 1800, suppliers: 1 }] };
  const groups = ["cyl", "compr", "speed"].map((n) => { const c = S.groupOf(n, fields); return { key: n, std: c, values: c.values }; });
  const s = L.withStd({}, groups);
  assert.deepEqual([s.cyl, s.lay, s.compr, s.speed], [[4], ["L"], [17.3], [1500, 1800]]);
});

test("bố trí đọc riêng khỏi số xi lanh (soát #1668): giá trị chính \"16\" không ghi bố trí vẫn ra V của nguồn khác", () => {
  const v = (value, ids) => ({ label: "x", value, suppliers: ids, rows: ids.length });
  // KTA50-G3 thật: "16" (30 NCC), "16V" (8), "12" (6), "16 L" (1): số xi lanh = 16, bố trí = V.
  const k = L.keysOf(eng({ cyl: [v("16", ["a", "b", "c"]), v("16V", ["d", "e"]), v("12", ["f"]), v("16 L", ["g"])] }));
  assert.deepEqual([k.cyl, k.lay], [[16], ["V"]]);
  // Bằng phiếu thì cả hai; một NCC ghi hai lần cùng bố trí chỉ đếm một lần.
  assert.deepEqual(L.keysOf(eng({ cyl: [v("6", ["a"]), v("6L", ["b"]), v("V6", ["c"])] })).lay.sort(), ["L", "V"]);
  assert.deepEqual(L.keysOf(eng({ cyl: [v("6L", ["a"]), v("6 in line", ["a"]), v("V6", ["b", "c"])] })).lay, ["V"]);
  // Không nguồn nào ghi bố trí: không có khoá.
  assert.equal(L.keysOf(eng({ cyl: [v("6", ["a"])] })).lay, undefined);
});

test("matches: VÀ giữa các ô, BẤT KỲ giá trị trong một ô; chưa ghi; khoảng tỉ số nén", () => {
  const k = { compr: [16.5, 18], cyl: [6], speed: [1500, 1800], gov: ["elec"] };
  const f = (o) => ({ comprFrom: "", comprTo: "", comprNone: "", cyl: "", lay: "", emis: "", gov: "", cool: "", start: "", speed: "", asp: "", ...o });
  assert.equal(L.matches(k, f({})), true);
  assert.equal(L.matches(k, f({ speed: "1800" })), true);
  assert.equal(L.matches(k, f({ speed: "3000" })), false);
  assert.equal(L.matches(k, f({ comprFrom: "17", comprTo: "17.9" })), false);
  assert.equal(L.matches(k, f({ comprFrom: "17,5" })), true); // dấu phẩy thập phân
  assert.equal(L.matches(k, f({ comprTo: "16.5" })), true);
  assert.equal(L.matches(k, f({ cool: "none" })), true);
  assert.equal(L.matches(k, f({ gov: "none" })), false);
  assert.equal(L.matches(k, f({ comprNone: "1" })), false);
  assert.equal(L.matches({ compr: ["khac"] }, f({ comprFrom: "10" })), false);
  assert.equal(L.matches({ compr: ["khac"] }, f({ comprNone: "1" })), false); // có ghi (chưa đọc ra số) ≠ chưa ghi
  assert.equal(L.matches(k, f({ cyl: "6", gov: "elec", speed: "1500" })), true);
  assert.equal(L.matches(k, f({ cyl: "6", gov: "mech" })), false);
  assert.equal(L.on(f({ comprTo: "18", cyl: "6" })), 2);
});

test("facets: số model mỗi giá trị, chưa ghi; thứ tự tốc độ chính trước", () => {
  const fc = L.facets([{ speed: [1500, 1000] }, { speed: [3600] }, { speed: [1500] }, {}]);
  assert.deepEqual(fc.speed, [[1500, 2], [3600, 1], [1000, 1]]);
  assert.equal(fc.none.speed, 1);
  assert.equal(fc.comprNone, 4);
});
