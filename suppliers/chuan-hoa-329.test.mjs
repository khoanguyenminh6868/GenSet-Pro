// chuan-hoa-329 (30/11/2026): 329 giá trị "chưa chuẩn" của bản chuẩn, sửa theo MẪU ở lớp bản chuẩn (spec-standard.mjs), không
// sửa dữ liệu cn/. Ca lấy dòng thật của nguồn; phần cuối chạy standardOf trên hồ sơ thật của các NCC đó.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { enumOf, valueOf, bearingOfExcit, insulOptions, governorOptions, unitCellOf, standardOf, FIELDS, CHARGE_COOL_ONLY, CUT_JOIN_LINES, cutJoinOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SN = globalThis.GenbidSpecNorm;
const F = (part, id) => FIELDS.parts[part].find((f) => f.id === id);
const enumVal = (part, id, text, next = null) => enumOf(F(part, id), text, next)?.value ?? null;

// ---------- Nhóm 1: "Single bearing, Brushless," dưới nhãn "Exciter type" (fdk-energy n1016 dòng 77) ----------
test("ô kích từ chỉ ghi ổ đỡ + brushless: ổ đỡ 1, không có giá trị kích từ", () => {
  const sp = { key: "excit", label: "Exciter type", value: "Single bearing, Brushless," };
  assert.deepEqual(bearingOfExcit(sp), { num: 1, rest: "Single bearing" });
  assert.equal(valueOf(F("alternator", "excitation"), null, sp).drop, "o-do-khong-choi-than");
});
test("ô kích từ ghi brushless + kích từ thật: không đụng tới ổ đỡ", () => {
  assert.equal(bearingOfExcit({ key: "excit", label: "Excitation", value: "Brushless, self-excited" }), null);
  assert.equal(bearingOfExcit({ key: "excit", label: "Excitation", value: "Self-excited" }), null);
  // Không có chữ bearing: không đọc số ổ dù phần còn lại là "Single".
  assert.equal(bearingOfExcit({ key: "excit", label: "Excitation", value: "Single, Brushless" }), null);
});

// ---------- Nhóm 2: ô đơn vị cùng dòng của bảng nhãn ----------
const engPower = (label, value, lines, extra = {}) => {
  const sp = { key: "engPower", label, value, ...extra };
  const n = SN.normalize(sp, {});
  return { sp, n, uc: unitCellOf(sp, n, lines) };
};
test("hosem n102 '| Engine Max.Output Power | kW | 58': đơn vị kW lấy từ ô cùng dòng", () => {
  const { sp, n, uc } = engPower("Engine Max.Output Power", "58", ["| Engine Max.Output Power | kW | 58"]);
  assert.equal(n.unit, null);
  assert.equal(uc, "kW");
  assert.equal(SN.normalize({ ...sp, unitCell: uc }, {}).unit, "kW");
});
test("longkai n1101 '| Max power(with fan) | Kw | 575': đơn vị kW", () => {
  assert.equal(engPower("Max power(with fan)", "575", ["| Max power(with fan) | Kw | 575", "| Max power(with fan) | Kw | 1007"]).uc, "Kw");
});
test("không có ô đơn vị cùng dòng / dòng khác dạng / ô unitspec: không gán đơn vị", () => {
  // beidou n101 "| BD-S1000 | 1000 | 1100 | 6WTAA35-G31 | 1103/1213 | …": tiêu đề "Engine Power" không ghi đơn vị.
  assert.equal(engPower("Engine Power", "1103/1213", ["| BD-S1000 | 1000 | 1100 | 6WTAA35-G31 | 1103/1213 | 4100*2000*2200 | 6300"]).uc, null);
  // Ô đơn vị không phải công suất.
  assert.equal(engPower("Engine Max.Output Power", "58", ["| Engine Max.Output Power | kVA | 58"]).uc, null);
  // ettes unitspec (Khoa 24/11/2026: giữ thiếu đơn vị) dù dòng có ô đơn vị.
  assert.equal(engPower("Rated power (kW/Hp)", "3311", ["| Rated power (kW/Hp) | kW | 3311"], { unitMissing: true }).uc, null);
  // Hai dòng cùng nhãn + số mà hai đơn vị khác nhau: không chọn.
  assert.equal(engPower("Engine power", "58", ["| Engine power | kW | 58", "| Engine power | HP | 58"]).uc, null);
});

// ---------- Nhóm 3 (c): chữ chứa đúng một giá trị chuẩn rõ ràng ----------
test("điều tốc: 'Electronic ECM', 'ECM Electronic', 'BYC P7100/Electronic' là electronic", () => {
  assert.equal(enumVal("engine", "governor", "Electronic ECM"), "electronic"); // westinpower n1100
  assert.equal(enumVal("engine", "governor", "ECM Electronic"), "electronic"); // fdk-energy n1015
  assert.equal(enumVal("engine", "governor", "BYC P7100/Electronic"), "electronic"); // aosif n1031
});
test("điều tốc ô hai kiểu (Khoa 30/11/2026 C1): ghi CẢ HAI giá trị", () => {
  const gov = F("engine", "governor");
  for (const t of ["Mechanical/ Electrical", "Mechanical/Electrical", "Electronic / Mechanical", "Electric/Mechanical", "Electronic/mechanical"]) // depco, longkai, fdk, westinpower
    assert.deepEqual(governorOptions(gov, t).values.slice().sort(), ["electronic", "mechanical"], t);
  // legapower n110 cột "Gov": "M" không được nguồn giải nghĩa (cùng cột có "M" trơn, trang không ghi Mechanical) → CHƯA CHUẨN
  // (K2, Khoa 30/11/2026), không ghi riêng "electronic".
  assert.equal(governorOptions(gov, "Electronic/M"), null);
  assert.equal(valueOf(gov, null, { key: "gov", label: "Gov", value: "Electronic/M" }).missing[0], "enum");
  assert.equal(governorOptions(gov, "EMS2 / ECU"), null); // cách viết đã có của ecu: đi đường cũ
  assert.equal(governorOptions(gov, "BYC P7100/Electronic"), null); // đã là cách viết của electronic
  assert.equal(governorOptions(gov, "Electronic/Hydraulic"), null); // phần lạ: không đoán
  assert.equal(enumVal("engine", "governor", "G-Drive Governor"), null);
});
test("chữ hệ thống nhiên liệu dưới nhãn điều tốc (Khoa 30/11/2026 C2): để trống, không suy ra điện tử", () => {
  const gov = F("engine", "governor");
  for (const t of ["Electronically Controlled Common Rail System", "Electric Unit Pump System", "Electronically-control high pressure common", "Electronic unit pump", "Electronically controlled unit pump"])
    assert.equal(valueOf(gov, null, { key: "gov", label: "Governor Type", value: t }).drop, "he-thong-nhien-lieu", t);
  assert.equal(valueOf(gov, null, { key: "gov", label: "Governor", value: "Electronic" }).value, "electronic");
});

// ---------- Nhóm 4: nạp khí ----------
test("K1 (Khoa 30/11/2026): ô nạp khí bị cắt không còn nhận turbo từ luật o-cut", () => {
  for (const t of ["Turbocharged and", "Turbocharged &", "Turbocharged ,", "Turbo,", "Turbocharged and Air"]) {
    assert.equal(enumVal("engine", "aspiration", t), null, t);
    assert.equal(valueOf(F("engine", "aspiration"), null, { key: "asp", label: "Aspiration", value: t }).missing[0], "enum", t);
  }
});
test("K1: CUT_JOIN_LINES ghép phần còn lại từ dòng kế của CHÍNH tệp nguồn (đúng dòng nguyên văn)", () => {
  // 38 ô = 40 ô o-cut cũ trừ aosif n1026 / n1032 (dòng kế "| Air | Recommended minimum" xen chữ ô khác: chưa chuẩn).
  // PDF đợt 1 (12/12/2026): 14 ô voltgent của bảng "[EN]" cũ → 138 ô của các tờ đọc lại (số tờ mới): 24 + 138 = 162.
  // PDF câu 8 PR 3 (13/12/2026): +100 ô voltgent cắt kiểu khác ("Turbocharger and" + "intercooled", "Turbocharged with" + "air to air
  // intercooled", …; quét mọi tờ): 162 + 100 = 262. gop/keypower-voltgent (điều phối 13/12/2026, soát #1618 câu 1): + n1130
  // "Turbochanger&" + "Aftercooler" và n1230 "Turbo-Charged," + "Aircooler" = 264.
  assert.equal(CUT_JOIN_LINES.length, 264);
  assert.equal(new Set(CUT_JOIN_LINES.map((e) => `${e.s}|${e.n}`)).size, 264);
  assert.deepEqual(cutJoinOf("voltgent", 1130, "Aspiration type", "Turbochanger&"), { value: "turbo_aftercooled", joined: "Aftercooler" });
  assert.deepEqual(cutJoinOf("voltgent", 1230, "Aspiration type", "Turbo-Charged,"), { value: "turbo_aftercooled", joined: "Aircooler" });
  assert.deepEqual(cutJoinOf("voltgent", 1232, "Aspiration type", "Turbocharger and"), { value: "turbo_aftercooled", joined: "intercooled" });
  for (const e of CUT_JOIN_LINES) {
    const label = e.s === "voltgent" ? "Aspiration type" : "Aspiration";
    const r = cutJoinOf(e.s, e.n, label, e.cell);
    assert.deepEqual(r, { value: "turbo_aftercooled", joined: e.parts.join(" ") }, `${e.s} n${e.n}`);
    // Mỗi dòng liệt kê nằm nguyên văn, liền sau dòng ô, trong tệp nguồn.
    const L = fs.readFileSync(path.join(ROOT, "sources", e.s, `${e.n}.md`), "utf8").split(/\r?\n/).map((l) => l.trim());
    const i = L.indexOf(`| ${label} | ${e.cell}`);
    assert.deepEqual(L.slice(i + 1, i + 1 + e.lines.length), e.lines, `${e.s} n${e.n}`);
  }
  assert.deepEqual(cutJoinOf("aosif", 1057, "Aspiration", "Turbocharged and"), { value: "turbo_aftercooled", joined: "Aftercooled" });
  assert.deepEqual(cutJoinOf("fdk-energy", 1015, "Aspiration", "Turbocharged &"), { value: "turbo_aftercooled", joined: "Charge Air Cooled" });
  assert.equal(cutJoinOf("aosif", 1026, "Aspiration", "Turbocharged and"), null); // không trong danh sách
  assert.equal(cutJoinOf("aosif", 1057, "Aspiration type", "Turbocharged and"), null); // nhãn khác: không có dòng đó
  assert.equal(cutJoinOf("aosif", 1057, "Aspiration", "Turbocharged"), null); // chữ ô khác
});
test("ô bị cắt mà dòng có ô kế tiếp: vẫn ghép ô (luật ghep-o), không cắt", () => {
  const r = enumOf(F("engine", "aspiration"), "Turbocharged and", "Aftercooled");
  assert.deepEqual([r.value, r.rule], ["turbo_aftercooled", "ghep-o"]);
});
test("chữ không bị cắt mà lạ: không cắt lấy phần đầu", () => {
  assert.equal(enumVal("engine", "aspiration", "Natural Turbocharged & Aftercooled"), null); // powerpack n113: tự mâu thuẫn
  // longkai n1124 "Supercharged non-intercooled": Khoa 03/12/2026 (chua-chuan-43 A3) thêm đúng chuỗi vào same.turbo; "Supercharged" trơn vẫn không.
  assert.equal(enumVal("engine", "aspiration", "Supercharged non-intercooled"), "turbo");
  assert.equal(enumVal("engine", "aspiration", "Supercharged"), null);
  assert.equal(enumVal("engine", "aspiration", "Aftercooled"), null); // voltgent n1019: không ghi tăng áp
  assert.equal(enumVal("engine", "governor", "Electronic/M"), null);
});
test("nạp khí: cách viết khác của giá trị đã có", () => {
  const cases = { "Turbochcarged": "turbo", "Turbo-charging": "turbo", "涡轮增压Turbo": "turbo", "water-cooled,4 valves, Turbo charged": "turbo",
    "Natural aspiration": "natural", "Natural Aspiration": "natural", "Turbocharged With After Cooler": "turbo_aftercooled", "增压中冷 Turbo-charge": "turbo_aftercooled",
    "Turbo & intercool": "turbo_aftercooled", "In-line,4strokes,4valves,water-cooled,Turbo charged with aftercooler": "turbo_aftercooled" };
  for (const [t, v] of Object.entries(cases)) assert.equal(enumVal("engine", "aspiration", t), v, t);
});

test("ô chỉ ghi \"Aftercooled\" (Khoa 30/11/2026): vào làm mát khí nạp, không suy ra tăng áp", () => {
  // voltgent n1019 "| Aspiration type | Aftercooled" (n1018 / n1021 / n1028 cùng chữ).
  for (const t of ["Aftercooled", "After-cooled", "aftercooled"]) assert.ok(CHARGE_COOL_ONLY.test(t), t);
  for (const t of ["Turbocharged & Aftercooled", "Natural Turbocharged & Aftercooled", "Supercharged non-intercooled", "Non-aftercooled", "Intercooled"]) assert.ok(!CHARGE_COOL_ONLY.test(t), t);
  const docs = standardOf([JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "voltgent.json"), "utf8"))], { oneSource: [] }).filter((d) => d.part === "engine");
  const cool = docs.flatMap((d) => (d.fields.charge_cooling || []).filter((x) => x.raw === "Aftercooled").map((x) => ({ x, key: d.key })));
  assert.deepEqual([...new Set(cool.map(({ x }) => x.src.supplierId))], ["voltgent"]);
  assert.ok(cool.every(({ x }) => x.value === "Aftercooled"));
  assert.ok(cool.length >= 1);
  assert.ok(!docs.some((d) => (d.fields.aspiration || []).some((x) => x.raw === "Aftercooled")));
});

// ---------- Nhóm 5:"H /IP22 or F/IP21" (mingbang-mbkl n145, nhãn "Insulation Class/Protection Grade") ----------
test("cách điện hai phương án: H + IP22 và F + IP21, không chọn một", () => {
  assert.deepEqual(insulOptions(F("alternator", "insulation"), "H /IP22 or F/IP21"), [{ insulation: "H", ip: "IP22" }, { insulation: "F", ip: "IP21" }]);
  assert.equal(insulOptions(F("alternator", "insulation"), "H"), null);
  assert.equal(insulOptions(F("alternator", "insulation"), "H /IP22"), null);
});

// ---------- Trên hồ sơ thật ----------
test("standardOf trên hồ sơ thật: các ô trên ra giá trị chuẩn, ettes / beidou giữ thiếu đơn vị", () => {
  const ids = ["fdk-energy", "mingbang-mbkl", "hosem-power", "longkai-power", "ettes-power", "beidou-yangzhou", "voltgent"];
  const sups = ids.map((id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8")));
  const docs = standardOf(sups, { oneSource: [] });
  const doc = (part, key) => docs.find((d) => d.part === part && d.key === key);
  const hci = doc("alternator", "HCI444ES").fields;
  assert.ok(!(hci.excitation || []).some((x) => /bearing/i.test(String(x.value))));
  assert.ok(hci.bearing.some((x) => x.value === 1 && x.raw === "Single bearing, Brushless," && x.src.supplierId === "fdk-energy"));
  assert.ok(hci.brushless.some((x) => x.value === true));
  const mb = doc("alternator", "MBC100").fields;
  assert.deepEqual(mb.insulation.filter((x) => x.raw === "H /IP22 or F/IP21").map((x) => x.value).sort(), ["F", "H"]);
  assert.deepEqual(mb.ip.filter((x) => x.raw === "H /IP22 or F/IP21").map((x) => x.value).sort(), ["IP21", "IP22"]);
  const bf = doc("engine", "BF4M2012").fields.power_kwm.find((x) => x.src?.supplierId === "hosem-power" && x.raw === "58");
  assert.equal(bf.unit, "kW");
  assert.equal(bf.value.kwm, 58);
  const kta = doc("engine", "KTA19G8").fields.power_kwm.find((x) => x.raw === "575");
  assert.equal(kta.value.kwm, 575);
  // Ettes unitspec: vẫn cột figure + missing unit.
  const et = docs.filter((d) => d.part === "engine").flatMap((d) => d.fields.power_kwm || []).filter((x) => x.src?.supplierId === "ettes-power" && /^(3311|2590|507\/580)$/.test(String(x.raw)));
  assert.ok(et.length >= 3);
  for (const x of et) { assert.ok("figure" in x.value, x.raw); assert.ok(x.missing.includes("unit")); }
  // Bảng cũ n101–n104 (ô không đơn vị); trang cào lại web-dot-6 (13/12/2026, n ≥ 121) ghi "50KW" có đơn vị: không thuộc ca này.
  const bd = docs.filter((d) => d.part === "engine").flatMap((d) => d.fields.power_kwm || []).filter((x) => x.src?.supplierId === "beidou-yangzhou" && x.src.n <= 104);
  assert.ok(bd.length > 0 && bd.every((x) => "figure" in x.value));
  // K1: ô cắt không bao giờ ra turbo; ô trong CUT_JOIN_LINES ra turbo_aftercooled, raw = ô, joinedLines = phần ghép từ dòng kế.
  const asp = docs.filter((d) => d.part === "engine").flatMap((d) => d.fields.aspiration || []);
  const CUT = new Set(["Turbocharged and", "Turbocharged &", "Turbocharged ,", "Turbo,", "Turbocharged and Air"]);
  assert.ok(!asp.some((x) => CUT.has(x.raw) && x.value === "turbo"));
  assert.ok(asp.some((x) => x.raw === "Turbocharged and" && x.value === "turbo_aftercooled" && x.joinedLines === "Aftercooled" && x.rawJoined));
  assert.ok(asp.some((x) => x.raw === "Turbocharged &" && x.value === "turbo_aftercooled" && x.joinedLines === "Charge Air Cooled"));
  assert.ok(asp.some((x) => x.raw === "Turbo," && x.value === "turbo_aftercooled" && x.joinedLines === "Air/Water cooling"));
});
