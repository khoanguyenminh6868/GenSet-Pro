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
    MECH: ["mech"], Mech: ["mech"], mech: ["mech"], ECM: ["ecu"], "Mech pump": ["khac"], // tecgen-mech, Khoa 16/12/2026: chỉ trọn ô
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

// ---------- loc-dong-co-cs (Khoa duyệt 15/12/2026): công suất ĐỘNG CƠ + khí thải tờ hãng ----------
test("công suất động cơ (chữ catalog thật): số + đơn vị như nguồn, HP / PS giữ số gốc, khoảng hai đầu, chữ không đọc được là Khác", () => {
  const cases = [
    ["Max Power (kW/Hp)", "1380/1849", ["kW|1380"]], ["Prime power / Speed (KW/RPM)", "28.2kw/1500", ["kW|28.2"]],
    ["Max. Standby power at rated speed", "1227KW/1669HP", ["kW|1227"]], ["Engine power/kw", "1097", ["kW|1097"]],
    ["Rated power (HP)", "100 hp / 1500 rpm", ["HP|100"]], ["Power (PS)", "136PS", ["PS|136"]],
    ["额定功率/转速（kw/rpm）", "75-118/3000", ["kW|75-118"]], ["Engine power", "abc", ["khac"]],
  ];
  for (const [label, value, want] of cases) assert.deepEqual(L.powOld({ label, value }), want, `${label} | ${value}`);
  // keysOf: nhóm engPower → khoá pow; không có nhóm → không có khoá.
  assert.deepEqual(L.keysOf({ specs: [{ key: "engPower", values: [{ label: "Engine power/kw", value: "1097", suppliers: ["a"] }, { label: "Rated power (HP)", value: "100 hp / 1500 rpm", suppliers: ["b"] }] }] }).pow, ["kW|1097", "HP|100"]);
  assert.equal(L.keysOf({ specs: [] }).pow, undefined);
});

test("công suất động cơ (bản chuẩn): kW / kWm → kW, HP / bhp → HP, PS → PS, khoảng; không đơn vị / chữ nguyên văn → Khác; số hãng thay số NCC", () => {
  const f = { power_kwm: [{ value: { rating: "prime", rpm: 1500, kwm: 103 }, unit: "kWm", suppliers: 2, ids: ["a", "h"], maker: true }, { value: { rating: "standby", rpm: 1500, kwm: { min: 618, max: 680 } }, unit: "kW", suppliers: 1, ids: ["b"] },
    { value: { rating: null, rpm: null, figure: 50 }, suppliers: 1, ids: ["c"] }], power_hp: [{ value: { rating: null, rpm: 1500, hp: 136 }, unit: "PS", suppliers: 1, ids: ["d"] }, { value: { rating: null, rpm: 1500, hp: 140 }, unit: "bhp", suppliers: 1, ids: ["e"] }] };
  const c = S.groupOf("power", f, String);
  assert.deepEqual(L.powStd(c).sort(), ["HP|140", "PS|136", "kW|103", "kW|618-680", "khac"].sort());
  const g = { key: "engPower", std: c, values: c.values, sname: "power", fields: f, unread: null };
  assert.deepEqual(L.withStd({ pow: ["kW|1"] }, [g]).pow.sort(), L.powStd(c).sort());
  // NCC hãng "h": chỉ số của tờ hãng (103 kWm), không lấy số NCC khác.
  assert.deepEqual(L.withMakers({ pow: ["kW|1"] }, [g], new Set(["h"])).pow, ["kW|103"]);
});

test("lọc công suất: cùng đơn vị so thẳng, khác đơn vị đổi về kW bằng conversions.js; khoảng giao; chưa có số; facets", () => {
  const k = (...pow) => ({ pow });
  const m = (key, f) => L.matches(key, { powFrom: "", powTo: "", powUnit: "kW", powNone: "", ...f });
  assert.ok(m(k("kW|100"), { powFrom: "100", powTo: "100" }));
  assert.ok(m(k("HP|134"), { powFrom: "134", powTo: "134", powUnit: "HP" })); // cùng đơn vị: không quy đổi
  assert.ok(!m(k("HP|134.1"), { powFrom: "100" })); // 134,1 × 0,7457 = 99,998 kW < 100
  assert.ok(m(k("HP|134.11"), { powFrom: "100" })); // 100,006 kW
  assert.ok(m(k("kW|100"), { powFrom: "134", powTo: "135", powUnit: "HP" })); // 134 hp = 99,92 kW, 135 hp = 100,67 kW
  assert.ok(m(k("PS|136"), { powFrom: "100", powTo: "100.1" })); // 136 × 0,73549875 = 100,03 kW
  assert.ok(m(k("kW|618-680"), { powFrom: "650", powTo: "660" }) && !m(k("kW|618-680"), { powFrom: "700" }));
  assert.ok(!m(k("khac"), { powFrom: "1" }) && !m({}, { powTo: "99999" }));
  assert.ok(m(k("khac"), { powNone: "1" }) && m({}, { powNone: "1" }) && !m(k("kW|5"), { powNone: "1" }));
  assert.equal(L.on({ powUnit: "HP" }), 0); // chỉ đổi đơn vị: chưa lọc
  assert.equal(L.on({ powFrom: "10" }), 1);
  const fc = L.facets([k("kW|5"), k("khac"), {}, k("HP|7", "khac")]);
  assert.deepEqual([fc.pow, fc.powNone, fc.powOther], [2, 2, 1]);
});

test("khí thải tờ hãng: {thang, mức} → mã ô lọc bằng bảng tường minh; thang null không gán; NCC không ghi khí thải vẫn theo tờ", () => {
  assert.deepEqual(L.emisStdIds([{ scale: "EPA Tier", level: "4F" }, { scale: "EU Stage", level: "5" }]), ["EPA Tier|4F", "EU Stage|5"]);
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "3A" }]), ["?|3A"]); // tờ ghi "Stage IIIA", không kèm EU
  assert.equal(L.labelOf("emis", "?|3A"), "Mức IIIA (không rõ thang)");
  // C2 (loc-dong-co-tiep): bản chuẩn giữ chữ nguồn ở `word` → cùng mã với đường NCC (emisOf đọc chữ "Stage II" / "T3").
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "2", word: "Stage" }]), L.emisOf({ label: "Emission", value: "Stage II" }));
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "3", word: "Tier" }]), L.emisOf({ label: "Emission", value: "T3" }));
  // "Tier 4i" (us-gal-tier4i 15/12/2026): đường NCC và bản chuẩn cùng mã "?tier|4i", nhãn "Tier 4 Interim"; trước đây ra "?tier|4".
  assert.deepEqual(L.emisOf({ label: "Emission", value: "Tier 4i" }), ["?tier|4i"]); // wiseke-taizhou n107
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "4i", word: "Tier" }]), ["?tier|4i"]);
  assert.equal(L.labelOf("emis", "?tier|4i"), "Tier 4 Interim (không rõ thang)");
  assert.deepEqual(L.emisOf({ label: "Emissions", value: "U.S. EPA T4i Stationary & CARB" }), ["EPA Tier|4i"]); // aurora-generators n1002
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "2", word: "Stage" }]), ["?stage|2"]);
  assert.equal(L.labelOf("emis", "?stage|2"), "Stage II (không rõ thang)");
  assert.deepEqual(L.emisStdIds([{ scale: null, level: "2", word: "Foo" }]), ["?|2"]); // chữ lạ: không đoán
  assert.deepEqual(L.emisStdIds([{ scale: "CN", level: "2" }, { scale: "Foo", level: "2" }, { scale: "CN", level: "x" }]), ["CN|2", "khac"]);
  for (const [sc, lv, id] of [["EPA Tier", "2", "EPA Tier|2"], ["EU Stage", "3A", "EU Stage|3A"], ["Euro", "3", "Euro|3"], ["IMO", "2", "IMO|2"]]) assert.deepEqual(L.emisStdIds([{ scale: sc, level: lv }]), [id]);
  const more = { keys: new Set(["emission"]), sheet: { emission: [{ value: [{ scale: "EPA Tier", level: "2" }], ids: ["h"] }, { value: [{ scale: "CN", level: "3" }], ids: ["x"] }] } };
  // Nhóm khí thải có nhưng không giá trị nào của NCC hãng → số của tờ (chỉ mục của NCC hãng).
  const g = { key: "emission", values: [{ value: "国三", label: "排放", suppliers: ["a"] }] };
  assert.deepEqual(L.withMakers({ emis: ["CN|3"] }, [g], new Set(["h"]), more).emis, ["EPA Tier|2"]);
  // Không NCC nào ghi khí thải (không có nhóm) → dòng tờ hãng của chi tiết → ô lọc theo tờ.
  assert.deepEqual(L.withMakers({}, [], new Set(["h"]), more).emis, ["EPA Tier|2"]);
  // makerKeys không có emission → không đổi.
  assert.equal(L.withMakers({}, [], new Set(["h"]), { ...more, keys: new Set() }).emis, undefined);
});

test("làm mát / nạp khí / khởi động / điều tốc theo tờ hãng khi không NCC nào ghi nhóm (C3, chữ tờ thật của Lister Petter / Perkins)", () => {
  const sheet = { cooling: [{ value: "Liquid", ids: ["lister-petter"] }], starting: [{ value: "Hand (electric)", ids: ["lister-petter"] }],
    aspiration: [{ value: "Turbo & Air to Air Intercooler", ids: ["lister-petter"] }], governor: [{ value: "Electronic Governor", ids: ["lister-petter"] }] };
  const mk = new Set(["lister-petter"]), more = { keys: new Set(["cooling", "start", "asp", "gov"]), sheet };
  const k = L.withMakers({ cyl: [6] }, [], mk, more);
  assert.deepEqual([k.cool, k.start, k.asp, k.gov, k.cyl], [["water"], ["e"], ["turbo_aftercooled"], ["elec"], [6]]);
  // Cùng mã với đường NCC đọc chữ đó.
  assert.deepEqual(k.cool, L.coolOf("Liquid"));
  // makerKeys không có khoá / mục không phải của NCC hãng → không đổi.
  assert.equal(L.withMakers({}, [], mk, { ...more, keys: new Set(["gov"]) }).cool, undefined);
  assert.equal(L.withMakers({}, [], new Set(["x"]), more).cool, undefined);
  // Có nhóm NCC (giá trị của NCC khác, không phải hãng): như cũ — lấy chữ của tờ cho nhóm đó.
  const g = { key: "cooling", values: [{ value: "Air cooled", label: "Cooling", suppliers: ["a"] }] };
  assert.deepEqual(L.withMakers({ cool: ["air"] }, [g], mk, more).cool, ["water"]);
});
