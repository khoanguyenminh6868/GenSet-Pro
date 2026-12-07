// Bộ đọc C (Khoa 03/12/2026, sau soát #1318): mục đánh số còn bỏ sót của bộ đọc B.
// (1) Đề mục SHUTDOWN / TRIP / TRIP AND STOP có chú thích bảng của chính nó ngay dưới ("Table 13 Trip Alarms"): số mục được bắt đầu
//     lớn và nhảy số (bản PDF đánh số tiếp / mất mục), mã mô-đun là tên ("| 60 | AIN8" + "| Comm. Fail | …"); chú thích bảng kế
//     ("Table 12 Terminal Connection Description") hết mục. BLOCK / SAFETY TRIP / WARNING: bộ đọc D (Khoa duyệt 07/12/2026), test `bdk-bo-doc-d.test.mjs`.
// (2) Tên bắt đầu bằng số hiệu ("| 22 | 1#ATS Fail Warn").
// (3) SHARED_ALARM_SHEETS: mục cảnh báo của tờ viết chung (SmartGen 1002) cho mọi model tiêu đề nêu. Woodward 1003 đã bỏ khỏi
//     danh sách (bdk-don-1324): từ #1324 `controllerSheetFacts` đã gắn cả tờ cho EASYGEN3200, kết quả như cũ.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { alarmSections, controllerFeatures, checkCtlFeatureValues, SHARED_ALARM_SHEETS, sharedAlarmOf } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const read = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const names = (rows, supplierId = "smartgen") => alarmSections({ rows }, { supplierId }).items.map((x) => `${x.fid}=${x.value}`);

test("Đề mục có chú thích bảng của chính nó: số bắt đầu lớn, nhảy số, mã mô-đun; chú thích bảng kế hết mục", () => {
  const rows = [
    "5.6 TRIP ALARMS",
    "When controller detects trip alarms, it will open breaker directly but not stop the genset. Users need to",
    "Table 13 Trip Alarms",
    "After gen is closed, the voltage difference between busbar and",
    "| 34 | Volt. Asynchrony",
    "| 35 | Freq. Asynchrony",
    "| 41 | Digital Input Alarm",
    "| 60 | AIN8",
    "| Comm. Fail | communication data, it will issue alarm signal;",
    "| 64 | BAC150CAN",
    "Table 16 Terminal Connection Description",
    "| 65 | Fuel Relay Output | 1.5mm2",
  ];
  assert.deepEqual(names(rows), ["protections=Volt. Asynchrony", "protections=Freq. Asynchrony", "protections=Digital Input Alarm", "protections=AIN8 Comm. Fail"]);
  // "TRIP AND STOP ALARM" + "Table 14 Trip and Stop Alarms" (số ít / số nhiều vẫn là cùng đề mục).
  assert.deepEqual(names(["5.7 TRIP AND STOP ALARM", "Table 14 Trip and Stop Alarms", "| 34 | Mains Over Freq.", "| 38 | Mains", "| ROCOF | issue an alarm signal."]),
    ["protections=Mains Over Freq.", "protections=Mains ROCOF"]);
  // Nhảy số trong SHUTDOWN có chú thích; số nhỏ hơn ("| 7 | WIRING CONNECTION") hết mục.
  assert.deepEqual(names(["6.5 SHUTDOWN ALARMS", "Table 11 Shutdown Alarms", "| 1 | Emergency Stop", "| 26 | Flex. Sensor 1 High", "| 42 | Gen Reverse Phase", "| 7 | WIRING CONNECTION", "| 8 | Fuel Relay Output"]),
    ["protections=Emergency Stop", "protections=Flex. Sensor 1 High", "protections=Gen Reverse Phase"]);
});

test("Không chú thích bảng, hoặc chú thích của đề mục khác: luật cũ (mục đầu ≤ 3, tăng 1–3)", () => {
  assert.deepEqual(names(["5.6 TRIP ALARMS", "| 34 | Volt. Asynchrony", "| 35 | Freq. Asynchrony"]), []);
  assert.deepEqual(names(["5.6 TRIP ALARMS", "Table 12 Shutdown Alarms", "| 34 | Volt. Asynchrony"]), []);
  assert.deepEqual(names(["6.2 SHUTDOWN ALARM", "| 1 | Over Speed", "| 9 | Fuel Relay Output"]), ["protections=Over Speed"]);
  // BLOCK / SAFETY TRIP / WARNING có chú thích: bộ đọc D (Khoa duyệt 07/12/2026) đọc như SHUTDOWN / TRIP, xem bdk-bo-doc-d.test.mjs.
  // Không chú thích thì vẫn luật cũ.
  assert.deepEqual(names(["5.3 BLOCK ALARMS", "| 32 | Battery Under Voltage"]), []);
  assert.deepEqual(names(["6.1 WARNING ALARMS", "| 1 | Over Speed", "| 65 | AIN16-M02", "| Comm. Fail | communication data"]), ["alarms=Over Speed"]);
});

test("Tên bắt đầu bằng số hiệu '1#ATS'", () => {
  assert.deepEqual(names(["5.1 WARNINGS", "| 1 | Door Inhibit Warn", "| 2 | 1#ATS Fail Warn", "fail warning is enabled, it will initiate a warning alarm and the", "| 3 | 2#ATS Fail Warn"]),
    ["alarms=Door Inhibit Warn", "alarms=1#ATS Fail Warn", "alarms=2#ATS Fail Warn"]);
});

test("Dữ liệu thật: smartgen 1005 / 1011 / 1009, mục cụt bị loại, mọi giá trị kiểm chéo đúng", () => {
  const sg = read("smartgen"), ww = read("woodward");
  const { byModel } = controllerFeatures([sg, ww]);
  const vals = (m, fid) => new Set((byModel.get(m) || []).filter((x) => x.fid === fid).map((x) => x.value));
  const at = (m, fid, n, row) => (byModel.get(m) || []).filter((x) => x.fid === fid && x.src.n === n && x.src.row === row).map((x) => x.value);
  for (const m of ["HGM9510N", "HGM9530N"]) {
    // 5.6 TRIP ALARMS (dòng 924 "| 34 | Volt. Asynchrony"), 5.7 TRIP AND STOP ALARM (dòng 981 "| 38 | Mains" + "| ROCOF | …").
    assert.deepEqual(at(m, "protections", 1005, 924), ["Volt. Asynchrony"]);
    assert.deepEqual(at(m, "protections", 1005, 981), ["Mains ROCOF"]);
    for (const v of ["Gen Close Failure", "Mains Vector Shift", "MSC Mains Decoupling", "Static Parallel Failure", "Ground Relay Close Failure"]) assert.ok(vals(m, "protections").has(v), `${m} ${v}`);
    // Tên cụt soát tay loại (controllers-features-loai.json): "Difference High" mất "AIN24 Cylinder Temp.", "Ground Relay Open" mất "Failure".
    assert.ok(!vals(m, "protections").has("Difference High") && !vals(m, "protections").has("Ground Relay Open") && !vals(m, "protections").has("Ground Relay Close"));
  }
  // 1011: TRIP (bắt đầu "| 30 |", nhảy 30 → 34), TRIP AND STOP (mã "| 60 | AIN8" + "| Comm. Fail | …"), đuôi SHUTDOWN sau "| 26 |" → "| 35 |".
  assert.deepEqual(at("HGM9420N", "protections", 1011, 1162), ["Flex. Sensor 3 Low"]);
  assert.deepEqual(at("HGM9420N", "protections", 1011, 1253), ["AIN8 Comm. Fail"]);
  for (const v of ["Gen Reverse Phase", "Gen Loss of Phase", "AIN16-M02 Sensor Open", "Maintenance Time 1 Due", "AIN24 Exhaust Temp. High"]) assert.ok(vals("HGM9420N", "protections").has(v), v);
  assert.ok(!vals("HGM9420N", "protections").has("Maintenance Time 1"), "Maintenance Time 1 mất 'Due'");
  // BLOCK của 1011 (dòng 1037–1135): bộ đọc D đọc (bdk-bo-doc-d.test.mjs), chỉ thành alarms.
  assert.ok(!(byModel.get("HGM9420N") || []).some((x) => x.fid === "protections" && x.src.n === 1011 && x.src.row > 1037 && x.src.row < 1136));
  assert.ok(vals("HGM4020T", "alarms").has("1#ATS Fail Warn") && vals("HGM4020T", "alarms").has("2#ATS Fail Warn"));
});

test("SHARED_ALARM_SHEETS: mục cảnh báo của tờ chung cho mọi model tiêu đề nêu, chỉ đúng tờ, kiểm chéo đúng", () => {
  const sg = read("smartgen"), ww = read("woodward");
  const { byModel } = controllerFeatures([sg, ww]);
  const vals = (m, fid) => [...new Set((byModel.get(m) || []).filter((x) => x.fid === fid).map((x) => x.value))].sort();
  // Woodward 1003: EASYGEN3200 nhận đúng 9 giá trị protections như EASYGEN3100. Từ ctl-sheet-facts (Khoa duyệt 07/12/2026,
  // controllerSheetFacts tách "easYgen-3100XT/3200XT") EASYGEN3200 nhận cả các trường khác của tờ, cùng bộ trường như EASYGEN3100.
  assert.equal(vals("EASYGEN3200", "protections").length, 9);
  assert.deepEqual(vals("EASYGEN3200", "protections"), vals("EASYGEN3100", "protections"));
  const fids = (m) => [...new Set((byModel.get(m) || []).map((x) => x.fid))].sort();
  assert.deepEqual(fids("EASYGEN3200"), fids("EASYGEN3100"));
  // SmartGen 1002 "5.1 WARNINGS": cả bốn model nhận "Fail To Stop" / "Low Fuel Level".
  for (const m of ["HGM6110U", "HGM6110UC", "HGM6120U", "HGM6120UC"]) assert.deepEqual(vals(m, "alarms"), ["Fail To Stop", "Low Fuel Level"], m);
  // Không áp cho tờ / model khác.
  const t1003 = ww.specTables.find((t) => t.n === 1003);
  // Woodward 1003 không còn là ngoại lệ (EASYGEN3200 nhận đủ 9 protections ở trên nhờ controllerSheetFacts).
  assert.ok(!sharedAlarmOf("woodward", t1003, "EASYGEN3200") && !SHARED_ALARM_SHEETS.some((e) => e.supplierId === "woodward"));
  const t1002 = sg.specTables.find((t) => t.n === 1002 && SHARED_ALARM_SHEETS.some((e) => e.title === t.title));
  assert.ok(sharedAlarmOf("smartgen", t1002, "HGM6110U") && !sharedAlarmOf("smartgen", { ...t1002, title: "khác" }, "HGM6110U") && !sharedAlarmOf("woodward", t1002, "HGM6110U"));
  assert.ok(SHARED_ALARM_SHEETS.every((e) => !e.models.some((m) => ["HGM410", "HGM9610", "HGM7120N"].includes(m))));
  // Kiểm chéo: giá trị gán theo ngoại lệ đọc lại được; giá trị sai thì bị bắt.
  const item = (x) => ({ value: x.value, raw: x.raw, src: x.src, origin: "ctl-sheet" });
  const docs = ["EASYGEN3200", "HGM6110U"].map((m) => {
    const l = byModel.get(m), fields = {};
    for (const x of l) (fields[x.fid] ||= []).push(item(x));
    return { id: `controller:${m}`, key: m, part: "controller", fields };
  });
  assert.deepEqual(checkCtlFeatureValues(docs, [sg, ww]).bad, []);
  const wrong = structuredClone(docs[0]);
  wrong.fields.alarms = [{ ...wrong.fields.protections[0] }];
  assert.ok(checkCtlFeatureValues([wrong], [sg, ww]).bad.length > 0);
});
