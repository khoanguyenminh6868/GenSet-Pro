// Việc C (ctl-hsmt-c): yêu cầu đặc biệt về bộ điều khiển chấm theo bản chuẩn BĐK. Mỗi khối test = một câu Khoa duyệt 03/12/2026
// ("10 câu như đề xuất", nghiem-thu/ctl-hsmt-de-xuat.md nhánh dieu-phoi). Dòng nguồn trong test là dòng thật của suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as R from "./ctl-req.mjs";
import * as CM from "./ctl-module.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const v = (value, raw, n = 1001, row = 1, supplierId = "smartgen") => ({ value, raw, src: { supplierId, n, table: 0, row }, origin: "ctl-sheet", suppliers: 1 });
// HGM6120N (smartgen 1003 / 1008, bộ đọc B): mục SHUTDOWN / WARNING.
const SG = {
  protections: [v("Low Oil Pressure", "| 3 | Low Oil Pressure | When the oil pressure value"), v("High Temp.", "| 2 | High Temp. | When the temperature value"), v("Over Speed", "| 4 | Over Speed | When the speed"),
    v("Gen Over Voltage", "| 7 | Gen Over Voltage |"), v("Gen Under Voltage", "| 8 | Gen Under Voltage |"), v("Gen Over Frequency", "| 5 | Gen Over Frequency |"), v("Gen Under Frequency", "| 6 | Gen Under Frequency |"),
    v("Emergency Stop", "| 1 | Emergency Stop |")],
  alarms: [v("Low Fuel Level", "| 6 | Low Fuel Level | When the fuel level"), v("Charge Alt Fail", "| 4 | Charge Alt Fail |")],
  emergency_stop: [v(true, "Emergency stop input")],
};
const leaf = (name, status = "unclear", extra = {}) => ({ name, status, grouped: true, ...extra });

test("Q1 phạm vi: chỉ mã bảo vệ / cảnh báo / màn hình-ngôn ngữ / other; đo lường để agent", () => {
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_measure", SG), null);
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_start_amf", SG), null);
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_protection", SG).status, "met");
  // Mục có số (other): nguồn DC, nhiệt độ, IP.
  const ds = { dc_supply: [v("8-36 V DC", "| Power supply | 8-36 V DC", 1001, 60, "comap")], front_ip: [v("IP65", "| Protection degree (front | IP 65", 1001, 71, "comap")] };
  assert.equal(R.ctlStdEval({ name: "Nguồn cấp bộ điều khiển", requirement: "8 – 36 VDC", status: "unclear" }, "other", ds).status, "met");
  assert.equal(R.ctlStdEval({ name: "Cấp bảo vệ bộ điều khiển", requirement: "IP65", status: "unclear" }, "other", ds).status, "met");
  // Ý ngoài từ điển (bảo trì, lập trình logic, đèn LED…): giữ check agent.
  assert.equal(R.ctlStdEval({ name: "Hẹn bảo trì", requirement: "Hẹn bảo trì theo ngày / giờ chạy; lập trình logic", status: "unclear" }, "other", ds), null);
});

test("Q2 dòng datasheet thô không bao giờ làm đạt; chỉ giá trị bản chuẩn", () => {
  // Bản chuẩn không có áp dầu; dòng thô có chữ "Low Oil Pressure" (facts) → vẫn giữ agent.
  const facts = [{ line: "| Low Oil Pressure | Shutdown", supplierId: "smartgen", n: 1003 }];
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_protection", { protections: [v("Over Speed", "| 4 | Over Speed |")] }, { facts }), null);
  // Đạt thì câu trích là `raw` của giá trị bản chuẩn + nguồn của nó.
  const r = R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_protection", SG);
  assert.equal(r.sourceQuote, "| 3 | Low Oil Pressure | When the oil pressure value");
  assert.deepEqual(r.factSrc, { supplierId: "smartgen", n: 1001, line: "| 3 | Low Oil Pressure | When the oil pressure value" });
  // Giá trị một nguồn internet không dùng.
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp"), "ctl_protection", { protections: [{ ...SG.protections[0], origin: "one-source" }] }), null);
});

test("Q3 nâng chưa rõ; hạ đạt CHỈ khi số trái HSMT; không có dữ liệu thì giữ agent", () => {
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp", "met"), "ctl_protection", SG), null, "đạt của agent + bản chuẩn đồng ý: giữ nguyên câu agent");
  assert.equal(R.ctlStdEval(leaf("Mức nước làm mát thấp"), "ctl_protection", SG), null, "bản chuẩn không ghi: giữ chưa rõ, không bao giờ 'không đạt' theo tên");
  assert.equal(R.ctlStdEval(leaf("Áp suất dầu thấp", "not_met"), "ctl_protection", SG), null, "không đạt của agent giữ nguyên");
  const dse = { dc_supply: [v("8 V to 35 V DC continuous", "| Continuous Voltage | Rating | 8 V to 35 V DC continuous", 1001, 86, "deep-sea-electronics")] };
  const lowered = R.ctlStdEval({ name: "Nguồn cấp", requirement: "8 – 36 VDC", status: "met" }, "other", dse);
  assert.equal(lowered.status, "not_met");
  assert.match(lowered.offered, /8 V to 35 V DC continuous không bao 8…36 V DC/);
  // Đạt của agent, ngôn ngữ (không phải số) thiếu tiếng Việt: không hạ.
  const sg = { languages: [v("Chinese, English, Spanish, Russian, Portuguese, Turkish, Polish and French", "| Languages | Chinese, English, Spanish, Russian, Portuguese, Turkish, Polish and French")] };
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Có tiếng Việt", status: "met" }, "ctl_display_lang", sg), null);
  // Một vế không đọc được → giữ agent (trừ khi một vế số trái HSMT).
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Có tiếng Việt; logo hãng khi chờ", status: "unclear" }, "ctl_display_lang", sg), null);
});

test("Q3 lũy đẳng trong check: commRestore trả lại câu agent, kể cả cờ unverified và confirm", () => {
  const x = { item: "Bảo vệ: Áp suất dầu thấp", status: "unclear", unverified: true, note: "agent", offered: "" };
  CM.stash(x); x.codeWas.unverifiedWas = true; delete x.unverified;
  Object.assign(x, { status: "confirm", confirm: "order", ctlStd: { key: "X" }, offered: "code", sourceQuote: "q" });
  CM.commRestore(x);
  assert.deepEqual(x, { item: "Bảo vệ: Áp suất dầu thấp", status: "unclear", unverified: true, note: "agent", offered: "" });
});

test("Q4 tắt / dừng máy phải ở protections; chỉ cảnh báo thì protections hoặc alarms", () => {
  // Mức nhiên liệu thấp chỉ ở alarms (WARNING) của HGM6120N.
  assert.equal(R.ctlStdEval(leaf("Dừng khi mức nhiên liệu thấp"), "ctl_alarm_log", SG), null);
  assert.equal(R.ctlStdEval(leaf("Mức nhiên liệu thấp"), "ctl_protection", SG), null, "nhóm Bảo vệ, dừng máy → protections");
  assert.equal(R.ctlStdEval(leaf("Cảnh báo mức nhiên liệu thấp"), "ctl_alarm_log", SG).status, "met");
  assert.equal(R.ctlStdEval(leaf("Mức nhiên liệu thấp"), "ctl_alarm_log", SG).status, "met");
  assert.equal(R.ctlStdEval(leaf("Lỗi sạc ắc quy: Cảnh báo"), "ctl_protection", SG).status, "met", "đuôi chỉ 'Cảnh báo' → cả alarms");
  assert.equal(R.ctlStdEval(leaf("Nhiệt độ nước làm mát cao: Cảnh báo & tắt máy"), "ctl_alarm_log", SG).status, "met", "High Temp. ở SHUTDOWN");
  // Soát #1338 (ca A / B / C): mức "tắt / dừng / ngừng máy" của chữ đầu yêu cầu, tên nhóm hay yêu cầu nhóm áp cho MỌI vế, mọi mã.
  for (const code of ["ctl_alarm_log", "other"]) {
    const a = R.ctlStdEval({ name: "Bảo vệ động cơ", requirement: "Dừng máy khi áp suất dầu thấp, mức nhiên liệu thấp", status: "unclear" }, code, SG);
    assert.equal(a, null, `A ${code}: vế sau dấu phẩy vẫn phải ở protections`);
  }
  assert.equal(R.ctlStdEval(leaf("Mức nhiên liệu thấp"), "ctl_alarm_log", SG, { groupItem: "Cảnh báo, dừng máy" }), null, "B: tên nhóm có 'dừng máy'");
  assert.equal(R.ctlStdEval(leaf("Mức nhiên liệu thấp"), "other", SG, { groupItem: "Ngừng máy khi sự cố" }), null, "C: 'ngừng máy'");
  assert.equal(R.ctlStdEval(leaf("Mức nhiên liệu thấp"), "ctl_alarm_log", SG, { groupItem: "Cảnh báo, nhật ký sự kiện", groupRequirement: "Cảnh báo và tắt máy khi sự cố" }), null, "yêu cầu nhóm có 'tắt máy'");
  assert.equal(R.ctlStdEval(leaf("Cảnh báo mức nhiên liệu thấp"), "ctl_alarm_log", SG, { groupItem: "Cảnh báo, dừng máy" }).status, "met", "vế tự ghi 'Cảnh báo' thì alarms đủ");
  assert.equal(R.ctlStdEval({ name: "Bảo vệ động cơ", requirement: "Dừng máy khi áp suất dầu thấp, quá tốc", status: "unclear" }, "ctl_alarm_log", SG).status, "met", "mọi vế ở protections");
  // Bool emergency_stop là bảo vệ.
  assert.equal(R.ctlStdEval(leaf("Nút dừng khẩn cấp"), "ctl_protection", { emergency_stop: SG.emergency_stop }).status, "met");
  // Ngắn mạch: chỉ quá dòng tức thời (ANSI 50 / 50P / chữ short circuit), không lấy bool quá dòng chung.
  assert.equal(R.ctlStdEval(leaf("Ngắn mạch"), "ctl_protection", { prot_overcurrent: [v(true, "Overcurrent")] }), null);
  assert.equal(R.ctlStdEval(leaf("Ngắn mạch"), "ctl_protection", { protections: [v("Overcurrent (ANSI 50/50TD)", "| Overcurrent | 50/50TD", 1001, 150, "comap")] }).status, "met");
  // "cao / thấp" = HAI ý, cả hai phải có.
  assert.equal(R.ctlStdEval(leaf("Điện áp cao/thấp"), "ctl_protection", { protections: [SG.protections[3]] }), null);
  const both = R.ctlStdEval(leaf("Điện áp cao/thấp"), "ctl_protection", SG);
  assert.equal(both.status, "met");
  assert.equal(both.alsoQuotes.length, 1);
});

test("Q5 yêu cầu chung: đủ bộ cơ bản thì đạt (yêu cầu chung), thiếu thì giữ agent; '…' ghi chú", () => {
  const r = R.ctlStdEval({ name: "Bảo vệ, dừng máy", requirement: "Đầy đủ chức năng bảo vệ", status: "unclear" }, "ctl_protection", SG);
  assert.equal(r.status, "met");
  assert.equal(r.generic, true);
  const thieu = { ...SG, protections: SG.protections.filter((x) => x.value !== "Over Speed") };
  assert.equal(R.ctlStdEval({ name: "Bảo vệ, dừng máy", requirement: "Đầy đủ chức năng bảo vệ", status: "unclear" }, "ctl_protection", thieu), null);
  const more = R.ctlStdEval({ name: "Bảo vệ", requirement: "Áp suất dầu thấp, vượt tốc, …", status: "unclear" }, "ctl_protection", SG);
  assert.equal(more.status, "met");
  assert.ok(more.notes.some((n) => /không chấm/.test(n)));
  // Câu chung kiểu khác ("Dừng máy khi vượt ngưỡng cảnh báo") không phải Q5: giữ agent.
  assert.equal(R.ctlStdEval({ name: "Bảo vệ", requirement: "Dừng máy khi vượt ngưỡng cảnh báo", status: "unclear" }, "ctl_protection", SG), null);
});

test("Q6 ngôn ngữ: danh sách đóng thiếu tiếng Việt → cần xác nhận; 'Multiple language support' → chưa rõ; Việt hoặc Anh + English → đạt", () => {
  const closed = { languages: [v("Chinese, English, Spanish, Russian, Portuguese, Turkish, Polish and French", "| Languages | Chinese, English, …")] };
  const r = R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Có tiếng Việt", status: "unclear" }, "ctl_display_lang", closed);
  assert.equal(r.status, "confirm");
  assert.match(r.offered, /Chinese, English/);
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Có tiếng Việt", status: "unclear" }, "ctl_display_lang", { languages: [v("Multiple language support", "Multiple language support")] }), null);
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Có tiếng Việt", status: "unclear" }, "ctl_display_lang", { languages: [v("Chinese, English or other languages", "x")] }), null, "danh sách mở");
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ", requirement: "Tiếng Việt hoặc tiếng Anh", status: "unclear" }, "ctl_display_lang", closed).status, "met");
  const lcd = { ...closed, display: [v("132x64 LCD with backlight", "| LCD | 132x64 LCD with backlight")] };
  assert.equal(R.ctlStdEval({ name: "Ngôn ngữ, màn hình", requirement: "LCD, tiếng Việt hoặc tiếng Anh", status: "unclear" }, "ctl_display_lang", lcd).status, "met");
});

test("Q7 số kém HSMT: có biến thể → cần xác nhận (tên biến thể); không → không đạt kèm hai số; không dung sai", () => {
  // InteliLite 4 AMF25 (comap 1001 dòng 75 / 77-78).
  const amf = { operating_temp: [v("-20˚C to +70˚C", "| Operating temperature | -20˚C to +70˚C", 1001, 68, "comap")] };
  const facts = [{ line: "| Operating temperature | -20˚C to +70˚C", supplierId: "comap", n: 1001 }, { line: "| Operating temperature | -40˚C to +70˚C | 6-36 V DC open contact", supplierId: "comap", n: 1001 },
    { line: "| Storage temperature | -30˚C to +80˚C", supplierId: "comap", n: 1001 }];
  const rows = ["| Operating temperature | -20˚C to +70˚C", "| Operating temperature | -40˚C to +70˚C | 6-36 V DC open contact", "for Low Temp. version"];
  const r = R.ctlStdEval({ name: "Nhiệt độ", requirement: "−25…65 °C", status: "unclear" }, "other", amf, { facts, rowsOf: () => rows });
  assert.equal(r.status, "confirm");
  assert.equal(r.variant.name, "for Low Temp. version");
  assert.match(r.notes[0], /-40˚C to \+70˚C/);
  // Không có dòng biến thể → không đạt kèm hai số.
  const no = R.ctlStdEval({ name: "Nhiệt độ", requirement: "−25…65 °C", status: "unclear" }, "other", amf, { facts: facts.slice(0, 1) });
  assert.equal(no.status, "not_met");
  assert.match(no.offered, /-20˚C to \+70˚C không bao -25…65 °C/);
  // Dòng kho bảo quản (storage) không là biến thể; dòng đời khác (version) cũng không.
  assert.equal(R.ctlStdEval({ name: "Nhiệt độ", requirement: "−25…65 °C", status: "unclear" }, "other", amf, { facts: [facts[2], { ...facts[1], version: "X" }] }).status, "not_met");
  // Không dung sai: 35 < 36 là không đạt.
  assert.equal(R.ctlStdEval({ name: "Nguồn", requirement: "nguồn 8–36 VDC", status: "unclear" }, "other", { dc_supply: [v("DC8.0V to DC35.0V, continuous", "x")] }).status, "not_met");
  // Đủ ngưỡng thì đạt (0…55 °C trong −30…70 °C).
  assert.equal(R.ctlStdEval({ name: "Nhiệt độ", requirement: "0 °C đến +55 °C hoặc rộng hơn", status: "unclear" }, "other", { operating_temp: [v("-30 °C to +70 °C", "x")] }).status, "met");
});

test("Q8 tên chuẩn ý động cơ (tên nguồn → id), không gom tên mơ hồ", () => {
  assert.deepEqual(R.srcIds("High Temp. Shutdown"), ["high_coolant_temp"]);
  assert.deepEqual(R.srcIds("Low OP Warn"), ["low_oil_pressure"]);
  assert.deepEqual(R.srcIds("High Coolant Temperature (IEEE C37.2 26)"), ["high_coolant_temp"]);
  assert.deepEqual(R.srcIds("Low Fuel Level (IEEE C37.2 71)"), ["low_fuel_level"]);
  assert.deepEqual(R.srcIds("Low Water Level"), ["low_coolant_level"]);
  assert.deepEqual(R.srcIds("Charge Alternator Failure"), ["charge_fail"]);
  assert.deepEqual(R.srcIds("Gen Loss of Phase"), ["loss_of_phase"]);
  // Tên có số = cảm biến lập trình được của SmartGen (HGM4020T "| 26 | High Temp. 1 | programmable sensor 1…"): không gom.
  for (const s of ["Low Oil Pressure 2", "High Temp. 1 Shutdown", "Low Fuel Level 2", "Low Level", "Low Pressure 2 Shutdown", "Aux Low OP Alarm", "Aux High Temp Alarm", "Low Coolant Warning"]) assert.deepEqual(R.srcIds(s), [], s);
  // B4 (08/12/2026): "Temp. Sensor Open" nay có tên chuẩn trên màn (sensor_open) nhưng KHÔNG có vế HSMT nào đòi id này: "sự cố cảm biến" của HSMT vẫn không chấm (dòng bên dưới).
  assert.deepEqual(R.srcIds("Temp. Sensor Open"), ["sensor_open"]);
  assert.equal(R.protClause("Sự cố cảm biến nhiệt độ"), null);
  // Tên bảng web vẫn trước (PROT_CANON).
  assert.deepEqual(R.srcIds("Over Speed"), ["overspeed"]);
  assert.deepEqual(R.srcIds("Over/under frequency (ANSI 81 O/U)"), ["overfrequency", "underfrequency"]);
  // Từ điển yêu cầu tiếng Việt (tên phần thật của các lượt đã lưu).
  const ids = (s) => R.protClause(s)?.ids || null;
  assert.deepEqual(ids("Áp lực dầu nhớt thấp dưới mức cho phép"), ["low_oil_pressure"]);
  assert.deepEqual(ids("Nhiệt độ nước làm mát / động cơ cao"), ["high_coolant_temp"]);
  assert.deepEqual(ids("Tần số quá cao/quá thấp cho phép"), ["overfrequency", "underfrequency"]);
  assert.deepEqual(ids("Điện áp ắc quy thấp/cao"), ["aux_overvoltage", "aux_undervoltage"]);
  assert.deepEqual(ids("Quá tải/quá dòng"), ["overload", "overcurrent"]);
  assert.deepEqual(ids("Sai lệch điện áp AC giữa các pha quá lớn"), ["voltage_unbalance"]);
  for (const s of ["Lệch pha", "Mức nhiên liệu thấp (ngưỡng cài đặt được)", "Mức nhiên liệu thấp / hết nhiên liệu", "Sự cố cảm biến nhiệt độ", "Công suất phản kháng ngược (kVAr)", "Khởi động không được: Cảnh báo và không cho khởi động tiếp", "Quá dòng / cắt tải khi quá tải"]) assert.equal(R.protClause(s), null, s);
});

test("Q9 bản sao BĐK NCC chào (ctlTwin) chấm như mọi cấu hình: check gọi theo BĐK của từng cấu hình", async () => {
  // check áp ctlStdApply cho MỌI check bộ điều khiển trong vòng kiểm (bản sao được sinh TRƯỚC vòng đó, xem config-bot.mjs).
  const src = (await import("node:fs")).readFileSync(path.join(HERE, "config-bot.mjs"), "utf8");
  const twinAt = src.indexOf("const t = ctlTwinOf(c) || ctlLowTwinOf(c);"), applyAt = src.indexOf("ctlStdApply(c, x);");
  assert.ok(twinAt > 0 && applyAt > twinAt, "bản sao sinh trước vòng kiểm có ctlStdApply");
  assert.doesNotMatch(src.slice(applyAt - 200, applyAt), /ctlTwin/, "không loại bản sao");
});

test("Q9 BĐK ghi không đời (DSE7320) → doc đời hiện hành (DSE7320MKII) nhưng chỉ 'cần xác nhận', không hạ đạt của agent", async () => {
  const CB = await import(pathToFileURL(path.join(HERE, "config-bot.mjs")).href);
  const RG = await import(pathToFileURL(path.join(HERE, "fixtures", "runs", "regress.mjs")).href);
  const run = RG.runsOf("config").find((r) => r.tender === "IB2600592684" && r.name === "config-1");
  const b = RG.readBundle(run.input);
  const res = JSON.parse(JSON.stringify(b.result));
  // Lượt thật: agent chấm "đạt" các nhóm một phần "Bảo vệ" / "Cảnh báo" (yêu cầu "Đầy đủ chức năng …"); để chưa rõ cho phép thử.
  for (const c of res.configs) for (const x of c.checks || []) if (/^(Bảo vệ|Cảnh báo)/.test(x.item) && x.parts?.length === 1) { x.parts[0].status = "unclear"; x.status = "unclear"; }
  const ctl = (c) => c.checks.filter((x) => x.part === "controller").flatMap((x) => (x.parts?.length ? x.parts : [x]));
  const before = new Map(res.configs.filter((c) => c.controller?.model === "DSE7320").map((c) => [c.rank, ctl(c).map((p) => p.status)]));
  const out = CB.check(res, { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, ctlStd: new Map([["DSE7320MKII", SG]]) }).result;
  // ten-bdk-dung-may (Khoa 13/12/2026 quyết 1): check đặt tên theo tờ (DSE7320 MKII), chữ NCC ghi ở `asked.model`.
  const wrote = (c) => c.controller?.asked?.model || c.controller?.model;
  assert.ok(out.configs.filter((c) => wrote(c) === "DSE7320").every((c) => c.controller.model === "DSE7320 MKII" && c.controller.asked.gen));
  const leaves = out.configs.filter((c) => wrote(c) === "DSE7320").flatMap(ctl);
  const coded = leaves.filter((p) => p.ctlStd);
  assert.ok(coded.length > 0, "có lá được code chấm");
  for (const p of coded) { assert.equal(p.status, "confirm"); assert.equal(p.ctlStd.version, "DSE7320MKII"); assert.match(p.note, /cần NCC xác nhận đúng đời/); }
  for (const p of leaves) if (!p.ctlStd) assert.notEqual(p.status, "confirm");
  assert.ok(before.size > 0);
});

test("Q10 kết quả đã lưu chỉ chấm lại khi check chạy lại; không có bản chuẩn thì y như trước", async () => {
  const CB = await import(pathToFileURL(path.join(HERE, "config-bot.mjs")).href);
  const RG = await import(pathToFileURL(path.join(HERE, "fixtures", "runs", "regress.mjs")).href);
  const run = RG.runsOf("config").find((r) => r.tender === "IB2600586587");
  const b = RG.readBundle(run.input);
  const go = (res, ctlStd) => CB.check(res, { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, cap: b.meta.cap || null, sourcesDir: path.join(HERE, "fixtures", "runs", run.tender, "sources-none"), ...(ctlStd ? { ctlStd } : {}) }).result;
  const plain = go(JSON.parse(JSON.stringify(b.result)), null);
  // HGM6120N / HGM6110N: bản chuẩn giả có đủ các ý HSMT của lượt này.
  const doc = { ...SG, protections: [...SG.protections, v("Gen Loss of Phase", "| 9 | Gen Loss of Phase |"), v("Over Power", "| 10 | Over Power |")] };
  const std = new Map([["HGM6120N", doc], ["HGM6110N", doc]]);
  const once = go(JSON.parse(JSON.stringify(b.result)), std);
  const ctlLeaves = (res) => res.configs.flatMap((c) => c.checks.filter((x) => x.part === "controller").flatMap((x) => (x.parts?.length ? x.parts : [x]).map((p) => `${c.rank}|${x.item}|${p.item}|${p.status}|${p.sourceQuote || ""}`)));
  assert.notDeepEqual(ctlLeaves(once), ctlLeaves(plain), "có bản chuẩn thì code chấm");
  // Chạy lại check (Gợi ý lại / keepFound) trên kết quả đã chấm: y hệt (lũy đẳng).
  const twice = go(JSON.parse(JSON.stringify(once)), std);
  assert.deepEqual(ctlLeaves(twice), ctlLeaves(once));
  // Chạy lại KHÔNG bản chuẩn: câu agent trở lại y như chưa từng chấm.
  const back = go(JSON.parse(JSON.stringify(once)), null);
  assert.deepEqual(ctlLeaves(back), ctlLeaves(plain));
  // Bản chuẩn rỗng (BĐK không có doc) = không đổi gì.
  assert.deepEqual(ctlLeaves(go(JSON.parse(JSON.stringify(b.result)), new Map())), ctlLeaves(plain));
});
