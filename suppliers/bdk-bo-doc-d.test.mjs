// Bộ đọc D (Khoa duyệt 07/12/2026; nghiem-thu/bdk-bo-doc-c.md câu A, nghiem-thu/bdk-4-model.md A1 / A2):
// (1) Luật "bảng có chú thích" của bộ đọc C áp cho mọi đề mục loại: BLOCK (→ alarms), SAFETY TRIP / SAFETY TRIP AND STOP
//     (→ protections), WARNING (→ alarms). Tên cụt / ghép sai đã soát tay ghi ở controllers-features-loai.json.
// (2) Tiêu đề nối model bằng gạch dưới ("HGM9420N_HGM9420LT"): HGM9420LT nhận các dòng chung của tờ (sheetFactsOf, mentionsOf);
//     dòng "Order Model" kèm mô-đun SGE02-4G không cho cellular_sms.
// (3) Datasheet GC315 (sices 1002): dòng không nêu model, không chữ biến thể (Plus / Link / ETH / GSM / GPRS / LTE / 2G / 5G) là
//     của GC315 gốc; Plus / Link / GC400 không nhận gì; Technical Manual chung "GC315-GC400" giữ luật cũ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { alarmSections, controllerFeatures, checkCtlFeatureValues, mentionsOf, sheetFactsOf, baseGC315Line } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const names = (rows) => alarmSections({ rows }, { supplierId: "smartgen" }).items.map((x) => `${x.fid}=${x.value}`);
const docsOf = (byModel, models) => models.map((m) => {
  const fields = {};
  for (const x of byModel.get(m) || []) (fields[x.fid] ||= []).push({ value: x.value, raw: x.raw, src: x.src, origin: "ctl-sheet", ...(x.cond ? { cond: x.cond } : {}) });
  return { id: `controller:${m}`, key: m, part: "controller", fields };
});

test("BLOCK / SAFETY TRIP / SAFETY TRIP AND STOP / WARNING có chú thích bảng cùng tên: đọc như SHUTDOWN / TRIP", () => {
  assert.deepEqual(names(["5.3 BLOCK ALARMS", "Table 10 Block Alarms", "| 32 | Battery Under Voltage", "| 33 | Fail to Sync.", "| 48 | AIN8 Comm. Failure"]),
    ["alarms=Battery Under Voltage", "alarms=Fail to Sync.", "alarms=AIN8 Comm. Failure"]);
  assert.deepEqual(names(["5.4 SAFETY TRIP ALARMS", "Table 11 Safety Trip Alarms", "| 34 | MSC Too Few Sets", "5.5 SAFETY TRIP AND STOP ALARMS", "Table 12 Safety Trip and Stop Alarms", "| 41 | AIN24 Comm. Failure"]),
    ["protections=MSC Too Few Sets", "protections=AIN24 Comm. Failure"]);
  // Đuôi mã mô-đun của WARNING ("| 65 | AIN16-M02" + "| Comm. Fail | …"); chú thích bảng kế hết mục.
  assert.deepEqual(names(["6.1 WARNING ALARMS", "Table 7 Warning Alarms", "| 1 | Over Speed", "| 65 | AIN16-M02", "| Comm. Fail | communication data", "Table 8 Block Alarms", "| 66 | Fuel Relay Output"]),
    ["alarms=Over Speed", "alarms=AIN16-M02 Comm. Fail"]);
  // Chú thích của bảng khác: luật cũ.
  assert.deepEqual(names(["5.3 BLOCK ALARMS", "Table 10 Trip Alarms", "| 32 | Battery Under Voltage"]), []);
});

test("Dữ liệu thật 1005 / 1011: mục BLOCK / SAFETY / đuôi WARNING đọc được, tên cụt soát tay bị loại, kiểm chéo đúng", () => {
  const sg = read("smartgen");
  const { byModel } = controllerFeatures([sg]);
  const at = (m, fid, n, row) => (byModel.get(m) || []).filter((x) => x.fid === fid && x.src.n === n && x.src.row === row).map((x) => x.value);
  const vals = (m, fid) => new Set((byModel.get(m) || []).filter((x) => x.fid === fid).map((x) => x.value));
  for (const m of ["HGM9510N", "HGM9530N"]) {
    assert.deepEqual(at(m, "alarms", 1005, 806), ["Battery Over Voltage"]); // "| 31 | Battery" + "| Over Voltage | …" (BLOCK)
    assert.deepEqual(at(m, "alarms", 1005, 854), ["Ground Relay Close Failure"]);
    assert.deepEqual(at(m, "protections", 1005, 889), ["MSC Too Few Sets"]); // SAFETY TRIP
    assert.deepEqual(at(m, "protections", 1005, 918), ["AIN24 Comm. Failure"]); // SAFETY TRIP AND STOP
    // Loại: "Difference High" (mất "AIN24 Cylinder Temp."), "Ground Relay Open" (mất "Failure"), "Ground" + "Failure" (mất "Relay Close").
    assert.deepEqual([at(m, "alarms", 1005, 833), at(m, "alarms", 1005, 856), at(m, "protections", 1005, 904)], [[], [], []]);
    assert.ok(!vals(m, "protections").has("Ground Failure"));
  }
  assert.deepEqual(at("HGM9420N", "alarms", 1011, 1034), ["BAC150CAN Comm. Fail"]); // đuôi WARNING
  assert.deepEqual(at("HGM9420N", "alarms", 1011, 1121), ["AIN16-M02 Comm. Fail"]); // BLOCK
  // Loại: "Maintenance" + "Due" (mất "Time N"), "Flex. Sensor 1 Wrong Open" ("Open" là của mục sau).
  for (const r of [1080, 1082, 1084, 1067]) assert.deepEqual(at("HGM9420N", "alarms", 1011, r), [], `dòng ${r}`);
  assert.ok(!vals("HGM9420N", "alarms").has("Maintenance Due") && !vals("HGM9420N", "alarms").has("Flex. Sensor 1 Wrong Open"));
  assert.deepEqual(checkCtlFeatureValues(docsOf(byModel, ["HGM9510N", "HGM9530N", "HGM9420N"]), [sg]).bad, []);
});

test("HGM9420LT: tiêu đề gạch dưới 'HGM9420N_HGM9420LT' → nhận dòng chung của tờ như HGM9420N", () => {
  assert.deepEqual(mentionsOf("HGM9420N_HGM9420LT controller back panel is as below:").flatMap((m) => m.keys), ["HGM9420N", "HGM9420LT"]);
  const sg = read("smartgen"), t = sg.specTables.find((x) => x.n === 1011);
  const facts = sheetFactsOf(sg, t);
  assert.ok(facts.some((x) => x.model === "HGM9420LT") && facts.some((x) => x.model === "HGM9420N"));
  // Dòng trả lại là dòng gốc của bảng (raw / src.row không đổi).
  assert.ok(facts.every((x) => t.rows.includes(x.f.line)));
  const { byModel } = controllerFeatures([sg]);
  const set = (m) => new Set((byModel.get(m) || []).map((x) => `${x.fid}\t${JSON.stringify(x.value)}\t${x.src.row}`));
  const n = set("HGM9420N"), lt = set("HGM9420LT");
  assert.ok(lt.size > 300);
  // Mọi cặp của LT là cặp của N cùng dòng; N hơn LT đúng dòng "| Working Temperature | HGM9420N: (-25~+70)°C".
  assert.deepEqual([...lt].filter((x) => !n.has(x)), []);
  assert.deepEqual([...n].filter((x) => !lt.has(x)), ["operating_temp\t\"(-25~+70)°C\"\t311"]);
  // Bảng "Order Model" (mô-đun 4G SGE02-4G ngoài): không cellular_sms.
  assert.ok(!(byModel.get("HGM9420LT") || []).some((x) => x.fid === "cellular_sms"));
  assert.deepEqual(checkCtlFeatureValues(docsOf(byModel, ["HGM9420LT"]), [sg]).bad, []);
});

test("GC315 gốc: dòng không tên model, không chữ biến thể của datasheet sices 1002; Plus / Link không nhận; GC400 chỉ từ tờ riêng 1005", () => {
  const sc = read("sices");
  const t1002 = sc.specTables.find((x) => x.n === 1002), t1003 = sc.specTables.find((x) => x.n === 1003);
  assert.ok(baseGC315Line(t1002.title, "GC315", "USB serial port for configuration and encrypted FW update"));
  assert.ok(!baseGC315Line(t1002.title, "GC315PLUS", "USB serial port for configuration and encrypted FW update"));
  assert.ok(!baseGC315Line(t1003.title, "GC315", "USB serial port for configuration and encrypted FW update"));
  assert.ok(!baseGC315Line(t1002.title, "GC315", "| • | GC315 Plus version with RS232 and (insulated) RS485 serial ports"));
  assert.ok(!baseGC315Line(t1002.title, "GC315", "| emergency stop terminal – for fuel and crank | GSM/GPRS/EDGE"));
  const { byModel } = controllerFeatures([sc]);
  const fids = (m) => [...new Set((byModel.get(m) || []).map((x) => x.fid))].sort();
  assert.deepEqual(fids("GC315"), ["accuracy", "auto_start_stop", "can", "dimensions", "display", "ecu_support", "emergency_stop", "event_log", "front_ip",
    "mains_failure", "prot_earth_fault", "prot_overcurrent", "prot_reverse_power", "remote_start", "usb"]);
  assert.ok((byModel.get("GC315") || []).every((x) => x.src.n === 1002));
  // modbus_rtu dòng 99 (bảng cổng nối tiếp xen với GC315 Plus) đã soát tay loại.
  assert.ok(!fids("GC315").includes("modbus_rtu"));
  for (const m of ["GC315PLUS", "GC315LINK"]) assert.deepEqual(byModel.get(m) || [], [], m);
  // GC400 chỉ nhận từ datasheet riêng [sices 1005] (gc400, 07/12/2026), không từ 1002 / 1003.
  assert.ok((byModel.get("GC400") || []).every((x) => x.src.n === 1005));
  // 36 cặp soát tay: 27 đúng; 9 loại (mục GC400 Link, GPRS / REWIND, "AMF active" của câu công suất).
  assert.deepEqual(fids("GC400"), ["can", "ecu_support", "ethernet", "event_log", "front_ip", "load_sharing", "max_sets", "modbus_rtu", "modbus_tcp",
    "prot_earth_fault", "remote_start", "rs232", "rs485", "snmp", "synchronising", "usb"]);
  assert.equal((byModel.get("GC400") || []).length, 27);
  assert.ok(!(byModel.get("GC400") || []).some((x) => x.src.row >= 73 && x.src.row <= 84), "mục GC400 Link / Options"); // +1 từ dòng 60 (R154: dòng "GC400" lặp)
  assert.deepEqual(checkCtlFeatureValues(docsOf(byModel, ["GC400"]), [sc]).bad, []);
  assert.deepEqual(checkCtlFeatureValues(docsOf(byModel, ["GC315"]), [sc]).bad, []);
});
