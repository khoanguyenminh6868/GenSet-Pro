// Bộ đọc B (Khoa duyệt 03/12/2026): mục cảnh báo có ĐỀ MỤC LOẠI của manual hãng BĐK → protections / alarms.
// SmartGen "SHUTDOWN / TRIP AND STOP / TRIP ALARM" → protections, "WARNING ALARM(S)" / "WARNINGS" → alarms, đề mục khác (BLOCK…)
// không đọc; DSE "IEEE C37.2 - NN …" theo đề mục; Woodward "Name (ANSI NN)" dưới đề mục bảo vệ động cơ / máy phát.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { alarmSections, controllerFeatures, deniedOf } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const names = (rows, supplierId = "smartgen") => alarmSections({ rows }, { supplierId }).items.map((x) => `${x.fid}=${x.value}`);

test("SmartGen: phân loại theo đề mục, mục đánh số, dừng ở đề mục kế, bỏ mục lục", () => {
  const rows = [
    "5.1 WARNINGS..........................11",
    "5.2 SHUTDOWN ALARMS...................13",
    "| 5.1 | WARNING ALARMS",
    "| 1 | Over Speed",
    "When the controller detects that the genset speed has exceeded",
    "| 2 | Low Fuel Level | When the fuel level is low, it will initiate a warning alarm.",
    "6.2 SHUTDOWN ALARM",
    "| 1 | Emergency Stop",
    "| 2 | Low Oil Pressure",
    "6.3 TRIP AND STOP ALARM",
    "| 1 | Reverse Power",
    "6.4 TRIP ALARM",
    "| 1 | Earth Fault",
    "5.3 BLOCK ALARMS",
    "| 1 | Over Power",
    "| 7 | WIRING CONNECTION",
    "| 1 | B- | 2.5mm2",
  ];
  assert.deepEqual(names(rows), ["alarms=Over Speed", "alarms=Low Fuel Level", "protections=Emergency Stop", "protections=Low Oil Pressure", "protections=Reverse Power", "protections=Earth Fault"]);
  assert.deepEqual(alarmSections({ rows }, { supplierId: "smartgen" }).otherHeads.map((x) => x.head), ["BLOCK ALARMS"]);
  // Bảng đấu dây sau đề mục "| 6 | CONNECTIONS" (số nhỏ hơn / chữ hoa) không phải mục cảnh báo.
  assert.deepEqual(names(["| 5.2 | SHUTDOWN ALARMS", "| 1 | Emergency Stop", "| 6 | CONNECTIONS", "| 3 | Emergency Stop | 2.5mm2", "| 4 | Fuel Relay Output | 1.5mm2"]), ["protections=Emergency Stop"]);
  // Số mục nhảy quá 3 → hết mục.
  assert.deepEqual(names(["6.2 SHUTDOWN ALARM", "| 1 | Over Speed", "| 9 | Fuel Relay Output"]), ["protections=Over Speed"]);
  // Hãng khác không đọc mục đánh số.
  assert.deepEqual(names(["6.2 SHUTDOWN ALARM", "| 1 | Over Speed"], "deep-sea-electronics"), []);
});

test("SmartGen: ghép tên tách dòng (sau số mục / trước số mục), ca hai nghĩa thì không đọc", () => {
  // (Mục đầu mỗi đề mục phải là số 1–3, như nguồn.) Tên chạy xuống dòng sau: "| 1 | Oil Pressure" + "| Sensor | When …" + "| Open | warning …".
  assert.deepEqual(names(["| 5.1 | WARNINGS", "| 1 | Oil Pressure", "| Sensor | When sensor hasn’t connected to corresponding port, controller will send", "| Open | warning alarm signal and it will be displayed in LCD.", "| 2 | Input Warn"]),
    ["alarms=Oil Pressure Sensor Open", "alarms=Input Warn"]);
  // Câu mô tả chạy tiếp: "| Failure | the pre-set value, …" là của mục trên.
  assert.deepEqual(names(["6.1 WARNING", "| 1 | Charge Alternator", "When the controller detects that charger voltage has fallen below", "| Failure | the pre-set value, it will initiate a warning alarm.", "| 2 | Battery Under Volt"]),
    ["alarms=Charge Alternator Failure", "alarms=Battery Under Volt"]);
  // Tên bắt đầu ở dòng trên số mục: "| Negative Sequence | When …" + "| 2 | Current".
  assert.deepEqual(names(["6.1 WARNING", "| 1 | Earth Fault", "the earth fault current has exceeded the pre-set value and the", "| Negative Sequence | When the controller detects the imbalance current has exceeded", "| 2 | Current"]),
    ["alarms=Earth Fault", "alarms=Negative Sequence Current"]);
  // Hai dòng tên trước số mục: "| AIN24 | Cylinder" + "| Temp. | When …" + "| 2 | High".
  assert.deepEqual(names(["| 5.1 | WARNING ALARMS", "| 1 | AIN24 Comm. Failure", "| AIN24 | Cylinder", "| Temp. | When this is enabled and the controller detects cylinder temperature", "| 2 | High"]),
    ["alarms=AIN24 Comm. Failure", "alarms=AIN24 Cylinder Temp. High"]);
  // Dòng chỉ có chữ tên nằm giữa hai mục sau một dòng chữ ("| Maintenance | Due" … "| 2 | Warning"): không biết của mục nào → bỏ cả hai.
  assert.deepEqual(names(["| 5.1 | WARNINGS", "| 1 | Oil Pressure Open", "Maintenance type is running time.", "| Maintenance | Due", "than maintenance time of user setting", "| 2 | Warning", "| 3 | High Temp."]),
    ["alarms=High Temp."]);
  // Mảnh tên ("| 2 | Current", "| 23 | Flexible", "Flexible Sensor 2") không đọc.
  assert.deepEqual(names(["6.2 SHUTDOWN ALARM", "| 1 | Current", "| 2 | Flexible", "| 3 | Flexible Sensor 2", "| 4 | Gen Over Current"]), ["protections=Gen Over Current"]);
});

test("Deep Sea 'IEEE C37.2 - NN': theo đề mục; 26 / 63 / 71 chỉ khi chính dòng nêu tên bảo vệ động cơ", () => {
  const rows = [
    "7.3 | WARNING ALARMS",
    "Coolant Temp High | The module detected that the engine coolant temperature had",
    "IEEE C37.2 – 26 Apparatus Thermal | risen above the High Coolant Temperature Pre-Alarm Trip level",
    "IEEE 37.2 – 27 DC Undervoltage | the Plant Battery Undervolts Warning Trip level for the configured",
    "7.5 | SHUTDOWN ALARMS",
    "IEEE C37.2 - 12 Overspeed Device | Over Speed Alarm Trip level for the configured delay timer.",
    "IEEE C37.2 - 63 Pressure Switch | after the Safety On Delay timer had expired.",
    "IEEE C37.2 - 5 Stopping Device",
    "IEEE C37.2 - 48 Incomplete | not meet the required Crank Disconnect criteria during the",
    "IEEE C37.2 – 50 Instantaneous | Current Alarm in this document.",
    "IEEE C37.2 – 27DC Undervoltage | alternator had risen above the Charge Alternator Shutdown Trip",
  ];
  assert.deepEqual(names(rows, "deep-sea-electronics"), ["alarms=High Coolant Temperature (IEEE C37.2 26)", "alarms=DC Undervoltage (IEEE 37.2 27)", "protections=Overspeed Device (IEEE C37.2 12)", "protections=Undervoltage (IEEE C37.2 27DC)"]);
  // Ngoài đề mục loại: không đọc.
  assert.deepEqual(names(["IEEE C37.2 - 12 Overspeed Device"], "deep-sea-electronics"), []);
});

test("Woodward 'Name (ANSI NN)': chỉ dưới đề mục bảo vệ động cơ / máy phát, dòng trọn, mã bảo vệ", () => {
  const rows = [
    "Engine-Control/Protection",
    "|  | Engine overspeed and underspeed (ANSI 12 & 14).",
    "Generator Protection",
    "|  | Directional power (ANSI 32) and reverse",
    "| power (ANSI | 32R)",
    "|  | Phase over current with voltage restraint | (ANSI 51V)",
    "|  | Power Factor (ANSI 55)",
    "|  | Synch check (ANSI 25)",
    "Mains Protection (Generator Decoupling)",
    "|  | Phase shift (ANSI 78)",
  ];
  assert.deepEqual(names(rows, "woodward"), ["protections=Engine overspeed and underspeed (ANSI 12 & 14)", "protections=Phase over current with voltage restraint (ANSI 51V)"]);
});

test("dữ liệu thật: giá trị mới đúng model, cặp đã soát tay bị loại không vào", () => {
  const F = controllerFeatures(["smartgen", "deep-sea-electronics", "woodward"].map(read)).byModel;
  const vals = (m, fid) => new Set((F.get(m) || []).filter((x) => x.fid === fid).map((x) => x.value));
  const p = vals("HGM6120N", "protections"), a = vals("HGM6120N", "alarms");
  for (const v of ["Emergency Stop", "Over Speed", "Low Oil Pressure", "High Temp.", "Oil Pressure Sensor Open"]) assert.ok(p.has(v), v);
  for (const v of ["Low Fuel Level", "Battery Under Voltage"]) assert.ok(a.has(v), v);
  // HGM9510 (smartgen 1003): mục trip and stop phía lưới.
  assert.ok(vals("HGM9510", "protections").has("Mains ROCOF"));
  // DSE7320 MKII: mã bảo vệ theo IEEE; công tắc áp suất (63) không gắn tên trên dòng → không đọc.
  const d = vals("DSE7320MKII", "protections");
  assert.ok(d.has("Overspeed Device (IEEE C37.2 12)") && d.has("High Coolant Temperature (IEEE C37.2 26)"));
  assert.ok(![...d, ...vals("DSE7320MKII", "alarms")].some((x) => /Pressure Switch|Stopping Device|Incomplete/.test(x)));
  // easYgen-3100XT: phía lưới không đọc.
  const w = vals("EASYGEN3100", "protections");
  assert.ok(w.has("Engine overspeed and underspeed (ANSI 12 & 14)") && !w.has("Phase shift (ANSI 78)"));
  // Cặp đã soát tay và loại (controllers-features-loai.json): HGM400 "Gen" + "Frequency" mất Over / Under.
  assert.ok(deniedOf("protections", "| 11 | Gen | Frequency | and the corresponding alarm information will be displayed on"));
  assert.ok(!vals("HGM420", "protections").has("Gen Frequency"));
  // Mục BLOCK ALARMS (HGM9510N / 9530N) không vào trường nào: tên chỉ có ở mục đó không xuất hiện.
  const blockOnly = alarmSections(read("smartgen").specTables.find((t) => t.n === 1005), { supplierId: "smartgen" }).otherHeads.map((x) => x.head);
  assert.deepEqual(blockOnly, ["BLOCK ALARMS", "SAFETY TRIP ALARMS", "SAFETY TRIP AND STOP ALARMS"]);
});
