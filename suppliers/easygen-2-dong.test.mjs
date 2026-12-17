// easygen-2-dong (Khoa duyệt 16/12/2026 "sửa luôn 2 dòng", cau-hoi/sua-nho-1612.md C2): tờ Woodward n1004 là MỘT tờ cho easYgen-600
// và easYgen-800. Hai dòng PDF ghép hai cột "| (Reverse polarity protected) | Supply. | easYgen-800: | 237" và "| Minimum supply
// voltage | 6.5 V | easYgen-800: | 214": nửa trái (cột "Power Supply") là thông số CHUNG, nửa phải (cột "Housing") là ô của 800.
// Ngoại lệ tường minh CTL_LINE_PARTS (config-bot.mjs) + CTL_VALUE_JOIN (controllers-features.mjs). Đọc tệp nguồn thật.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { controllerSheetFacts, ctlLineParts, ctlLineTextOf } from "./config-bot.mjs";
import { controllerFeatures, ctlFeatureFields, checkCtlFeatureValues, CTL_VALUE_JOIN, joinOf } from "./controllers-features.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "woodward.json"), "utf8"));
const ti = s.specTables.findIndex((x) => x.n === 1004), t = s.specTables[ti];
const facts = controllerSheetFacts(s, t);
const modelsOf = (line) => [...new Set(facts.filter((x) => x.f.line === line).map((x) => x.model))].sort();
const L1 = "| (Reverse polarity protected) | Supply. | easYgen-800: | 237", L2 = "| Minimum supply voltage | 6.5 V | easYgen-800: | 214";
const OPV = "| Operating Voltage | 8.0 VDC to 35.0 VDC, Continuous Power";

test("tệp nguồn n1004: khối Power Supply / Housing đúng thứ tự cột như bảng lưu", () => {
  const src = fs.readFileSync(path.join(ROOT, "sources", "woodward", "1004.md"), "utf8").split("\n");
  const i = src.indexOf("| Power Supply | Housing");
  assert.ok(i > 0);
  assert.deepEqual(src.slice(i, i + 10), ["| Power Supply | Housing", OPV, "| Case Dimension | easYgen-600: | 209", "| X | 166 | x 45 | mm3", L1, "| x | 172 | x 45 | mm3",
    "| Maximum supply voltage | Short Time 80 V (5-10 s); Long T. 50 V", "| Panel Cutout | easYgen-600: | 186", "| x | 141 | mm2", L2]);
  // Bảng lưu (cn) giữ đúng các dòng đó, liền nhau.
  const r = t.rows.indexOf(OPV);
  assert.deepEqual([t.rows[r + 3], t.rows[r + 8]], [L1, L2]);
  // Tờ chị em n1001 (easYgen-1600 / 1700 / 1800) cùng cột trái: "Operating Voltage … Continuous Power" + "(Reverse polarity protected) | Supply.".
  const sis = fs.readFileSync(path.join(ROOT, "sources", "woodward", "1001.md"), "utf8").split("\n");
  assert.ok(sis.some((x) => x.startsWith(`${OPV} |`)) && sis.includes("| (Reverse polarity protected) | Supply. | 1800)") && sis.includes("| Minimum supply voltage | 6.5 V"));
});

test("hai phần ghép lại đúng nguyên văn dòng", () => {
  for (const line of [L1, L2]) assert.equal(ctlLineParts("woodward", 1004, line).map((p) => p.text).join(" "), line);
  assert.equal(ctlLineParts("woodward", 1001, L1), null);
  assert.equal(ctlLineParts("woodward", 1004, `${L1} `), null);
  assert.equal(ctlLineTextOf("woodward", 1004, L1, "EASYGEN600"), "| (Reverse polarity protected) | Supply.");
  assert.equal(ctlLineTextOf("woodward", 1004, L1, "EASYGEN800"), L1);
});

test("nửa thông số chung của CẢ HAI model; ô easYgen-800 chỉ của 800", () => {
  assert.deepEqual(modelsOf("| (Reverse polarity protected) | Supply."), ["EASYGEN600", "EASYGEN800"]);
  assert.deepEqual(modelsOf("| Minimum supply voltage | 6.5 V"), ["EASYGEN600", "EASYGEN800"]);
  assert.deepEqual(modelsOf("| easYgen-800: | 237"), ["EASYGEN800"]);
  assert.deepEqual(modelsOf("| easYgen-800: | 214"), ["EASYGEN800"]);
  assert.deepEqual(modelsOf(L1), []);
  assert.deepEqual(modelsOf(L2), []);
  // Dòng nối tiếp ô của 800 (chữ "x" thường) vẫn chỉ của 800; các dòng của 600 giữ nguyên.
  assert.deepEqual(modelsOf("| x | 172 | x 45 | mm3"), ["EASYGEN800"]);
  assert.deepEqual(modelsOf("| x | 160 | mm2"), ["EASYGEN800"]);
  assert.deepEqual(modelsOf("| X | 166 | x 45 | mm3"), ["EASYGEN600"]);
  assert.deepEqual(modelsOf("| x | 141 | mm2"), ["EASYGEN600"]);
  // Fact của phần giữ số dòng gốc.
  for (const x of facts.filter((y) => y.f.line === "| easYgen-800: | 237")) assert.equal(t.rows[x.f.row], L1);
  assert.equal(facts.filter((x) => x.model === "EASYGEN600").length, 182);
  assert.equal(facts.filter((x) => x.model === "EASYGEN800").length, 182);
});

test("ngoại lệ chỉ đúng NCC + n: cùng dòng ở bảng khác vẫn theo luật chung", () => {
  const f2 = controllerSheetFacts(s, { ...t, n: 9999 });
  assert.deepEqual([...new Set(f2.filter((x) => x.f.line === L1).map((x) => x.model))], ["EASYGEN800"]);
  assert.equal(f2.filter((x) => x.f.line === "| easYgen-800: | 237").length, 0);
  assert.equal(joinOf("woodward", { ...t, n: 9999 }, t.rows.indexOf(OPV)), null);
  // Mục thứ hai là của tờ chị em n1001 (easygen-1600-dc.test.mjs).
  assert.deepEqual(CTL_VALUE_JOIN.map((x) => x.n), [1004, 1001]);
});

test("dc_supply của cả hai đủ câu như tờ in; raw của 600 không có ô của 800; kiểm chéo nhận", () => {
  const { byModel } = controllerFeatures([s]);
  const r = t.rows.indexOf(OPV), tail = t.rows.indexOf(L1);
  for (const m of ["EASYGEN600", "EASYGEN800"]) {
    const dc = byModel.get(m).filter((x) => x.fid === "dc_supply" && x.src.n === 1004);
    assert.deepEqual(dc.map((x) => x.value), ["8.0 VDC to 35.0 VDC, Continuous Power Supply"], m);
    assert.deepEqual(dc[0].src, { supplierId: "woodward", n: 1004, table: ti, row: r, joinRow: tail });
    assert.equal(dc[0].raw, `${OPV} ${ctlLineTextOf("woodward", 1004, L1, m)}`);
    assert.equal(/easYgen-800/.test(dc[0].raw), m === "EASYGEN800");
    // Không còn bản cụt "… Continuous Power".
    assert.ok(!byModel.get(m).some((x) => x.value === "8.0 VDC to 35.0 VDC, Continuous Power"), m);
    const doc = { id: `controller:${m}`, part: "controller", key: m, fields: ctlFeatureFields({}, byModel.get(m)) };
    assert.deepEqual(checkCtlFeatureValues([doc], [s]).bad, [], m);
    const bad = structuredClone(doc), it = bad.fields.dc_supply.find((x) => x.src.joinRow != null);
    it.src.joinRow = tail + 1;
    assert.equal(checkCtlFeatureValues([bad], [s]).bad.length, 1);
    const bad2 = structuredClone(doc);
    bad2.fields.dc_supply.find((x) => x.src.joinRow != null).raw = OPV;
    assert.equal(checkCtlFeatureValues([bad2], [s]).bad.length, 1);
  }
});
