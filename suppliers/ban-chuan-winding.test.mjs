// Bản chuẩn đầu phát: cuộn dây (winding), tờ hãng thắng bản chép (danh sách tường minh), gộp làm tròn kW ≤ 1 %, raw = dòng model
// (ban-chuan-winding, Khoa duyệt 02/12/2026 "Ok" cho điều tra L3 #1309). Dùng chữ nguồn đã lưu trong sources/.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stamfordRatings, stamfordBookRatings } from "./ratings.mjs";
import { ratingRows, windingMeets, RATING_COPY_OVER, standardOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const src = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8");
const load = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));

test("Ratings Book n2001: mỗi bảng một cuộn dây, đọc từ hàng 'Winding' ở mọi cách dàn trang", () => {
  const r = stamfordBookRatings(src("stamford-avk-china", 2001));
  const lv = r.filter((x) => /^LVSI804/.test(x.model));
  assert.deepEqual([r.length - lv.length, lv.length], [4568, 235]); // số dòng cũ không đổi; 235 dòng "P80 LVSI804…" đọc thêm (agy-nap-con-lai 15/12/2026)
  assert.equal(r.filter((x) => x.winding == null).length, 0);
  const at = (model, hz, volt, rise, w) => r.filter((x) => x.model === model && x.hz === hz && x.volt === volt && x.rise === rise && (w === undefined || x.winding === w));
  // HCI444C 60 Hz 380 V 105/40: hai bảng, hai cuộn dây (điều tra L3 nhóm A).
  assert.deepEqual(at("HCI444C", 60, 380, "105/40°C").map((x) => [x.winding, x.kVA, x.kW]).sort(), [["13/14", 275, 220], ["311/312/12", 240, 192]]);
  // "Winding" rồi "311/312/12 Standby …"; "Winding Standby …" rồi "25/26/65 163/27 …"; "Winding TEMPERATURE RISE" rồi "311 Standby …".
  assert.deepEqual([...new Set(r.map((x) => x.winding))].sort(), ["07/17", "13/14", "25/26/65", "27/28", "311", "311/312/12", "312"]);
  // Lời khuyên của nguồn chỉ gắn vào dòng cuộn dây 13/14, 380 V, 60 Hz; không dòng nào khác.
  const note = "Winding 13/14 is the recommended option for 380V (60Hz)";
  assert.equal(r.filter((x) => x.windingNote).length, r.filter((x) => x.winding === "13/14" && x.volt === 380 && x.hz === 60).length);
  assert.ok(r.filter((x) => x.windingNote).every((x) => x.windingNote === note && x.winding === "13/14" && x.volt === 380 && x.hz === 60));
  assert.equal(at("HCI444C", 60, 380, "105/40°C", "311/312/12")[0].windingNote, undefined);
  // Chữ số kW nguồn ghi ("409.6", "512.0" đọc thành 512).
  assert.ok(r.every((x) => x.kW == null || Number(x.kWText) === x.kW));
});

test("tờ riêng: cuộn dây từ tiêu đề; '/ 0.8 Power Factor' không phải cuộn dây; tờ không ghi → null", () => {
  const w = (id, n) => [...new Set(stamfordRatings(src(id, n)).map((x) => x.winding))];
  assert.deepEqual(w("stamford-avk-china", 1007), ["14"]); // "PI044G - Winding 14", "| Winding 14 / 0.8 Power | Factor"
  assert.deepEqual(w("stamford-avk-china", 1061), ["13"]); // PI734B - Winding 13
  assert.deepEqual(w("stamford-avk-china", 1002), ["311"]); // UCI274C - Winding 311
  assert.deepEqual(w("stamford-avk-china", 1021), ["311/312"]); // "S6L1D-C4 Wdg.311/312"
  assert.deepEqual(w("stamford-avk-china", 1065), ["12"]); // "| LV 804 S | WDG 12 - Technical Data Sheet"
  assert.deepEqual(w("stamford-avk-china", 1055), ["311/711"]); // "S1L2-J Winding 311 / 711"
  // Sửa #1315 (soát 03/12/2026): "HCI634K - Winding 311 and 312" / "| Winding 311 | and 312 | 0.8 Power Factor" là HAI cuộn dây (lỗi A);
  // WT734C chỉ ghi "WINDING 312" trên một dòng riêng (lỗi C, trước đọc null); "ends (Winding 312) or 12 ends (Winding 311)" là câu, không đọc.
  assert.deepEqual(w("stamford-avk-china", 1070), ["311/312"]);
  assert.equal(stamfordRatings(src("stamford-avk-china", 1070)).length, 32); // số dòng không đổi, chỉ cột cuộn dây
  assert.deepEqual(w("wintpower", 1015), ["312"]);
  assert.equal(windingMeets("311/312", "311/312/12"), true);
  const k = stamfordRatings(src("stamford-avk-china", 1049)).find((x) => x.hz === 50 && x.volt === 400 && x.rise === "150/40°C");
  assert.deepEqual([k.kVA, k.kW, k.kWText], [512, 410, "410"]);
});

const row = (o) => ({ part: "alternator", model: "M", hz: 50, duty: "Standby", rise: "150/40°C", phase: 3, volt: 400, kVA: 512, kW: 410, eff: null, winding: null, supplierId: "s", n: 1, lines: [], ...o });

test("tờ hãng thắng bản chép: chỉ cặp liệt kê, chỉ dòng cùng điều kiện khác số", () => {
  assert.deepEqual(RATING_COPY_OVER.map((p) => [p.copy.id, p.copy.n, p.maker.id, p.maker.n]), [["gfe-power", [1025], "leroy-somer-fuzhou", [1018, 1020]]]);
  const ls = row({ supplierId: "leroy-somer-fuzhou", n: 1018, kVA: 360, kW: 288 }), gfeBad = row({ supplierId: "gfe-power", n: 1025, kVA: 360, kW: 286 });
  const gfeSame = row({ supplierId: "gfe-power", n: 1025, volt: 415, kVA: 300, kW: 240 }), lsSame = row({ supplierId: "leroy-somer-fuzhou", n: 1020, volt: 415, kVA: 300, kW: 240 });
  const gfeAlone = row({ supplierId: "gfe-power", n: 1025, volt: 440, kVA: 380, kW: 304 });
  const r = ratingRows([ls, gfeBad, gfeSame, lsSame, gfeAlone]);
  assert.deepEqual(r.copyDrop, [gfeBad]);
  assert.deepEqual(r.rows, [ls, gfeSame, lsSame, gfeAlone]);
  // NCC / nguồn khác: không có luật.
  assert.deepEqual(ratingRows([ls, { ...gfeBad, n: 1024 }]).copyDrop, []);
  assert.deepEqual(ratingRows([{ ...ls, supplierId: "x" }, gfeBad]).copyDrop, []);
});

test("gộp làm tròn: cùng kVA, kW lệch ≤ 1 %, giữ số ghi nhiều chữ số hơn; hoà thì Ratings Book; dòng bỏ có hiệu suất thì không gộp", () => {
  const book = row({ n: 2001, kW: 409.6, kWText: "409.6", winding: "311/312/12" }), sheet = row({ n: 1049, kW: 410, kWText: "410", eff: 93.7, winding: "311" });
  let r = ratingRows([sheet, book]);
  assert.deepEqual(r.rows, [sheet, book]); // tờ riêng có hiệu suất 93.7, Ratings Book không ghi: KHÔNG gộp (Khoa chốt 02/12/2026)
  assert.deepEqual(r.roundDrop, []);
  r = ratingRows([{ ...sheet, eff: null }, book]);
  assert.deepEqual(r.rows, [book]); // không hiệu suất: gộp, giữ số nhiều chữ số hơn
  assert.equal(r.roundDrop.length, 1);
  // Dòng giữ cũng có hiệu suất: vẫn gộp.
  assert.equal(ratingRows([sheet, { ...book, eff: 93.8 }]).rows.length, 1);
  // "908.0" (Ratings Book) và "904" (tờ riêng, hiệu suất 95.5): HCI634K, không gộp vì hiệu suất; không hiệu suất thì 908 thắng.
  r = ratingRows([row({ kVA: 1135, kW: 904, kWText: "904", eff: 95.5 }), row({ n: 2001, supplierId: "stamford-avk-china", kVA: 1135, kW: 908, kWText: "908.0" })]);
  assert.deepEqual(r.rows.map((x) => x.kW), [904, 908]);
  r = ratingRows([row({ kVA: 1135, kW: 904, kWText: "904" }), row({ kVA: 1135, kW: 908, kWText: "908.0" })]);
  assert.deepEqual(r.rows.map((x) => x.kW), [908]);
  // Cùng số chữ số ("10.5" và "10.4"): giữ số của Ratings Book n2001 (Khoa chốt 02/12/2026); không có Ratings Book thì giữ cả hai.
  assert.equal(ratingRows([row({ kVA: 13.1, kW: 10.5, kWText: "10.5" }), row({ kVA: 13.1, kW: 10.4, kWText: "10.4" })]).rows.length, 2);
  const bk = row({ supplierId: "stamford-avk-china", n: 2001, kVA: 13.1, kW: 10.4, kWText: "10.4" });
  assert.deepEqual(ratingRows([row({ supplierId: "stamford-avk-china", n: 1005, kVA: 13.1, kW: 10.5, kWText: "10.5" }), bk]).rows, [bk]);
  assert.deepEqual(ratingRows([bk, row({ kVA: 13.1, kW: 10.5, kWText: "10.5" })]).rows, [bk]);
  // Hoà chữ số mà tờ riêng có hiệu suất: không gộp.
  assert.equal(ratingRows([row({ kVA: 13.1, kW: 10.5, kWText: "10.5", eff: 88 }), bk]).rows.length, 2);
  // Ratings Book số ít chữ số hơn: tờ riêng thắng như cũ (luật chữ số trước luật nguồn).
  const bk2 = row({ supplierId: "stamford-avk-china", n: 2001, kW: 410, kWText: "410" });
  assert.deepEqual(ratingRows([bk2, row({ kW: 409.6, kWText: "409.6" })]).rows.map((x) => x.kW), [409.6]);
  // Lệch > 1 %, khác kVA, khác điều kiện, khác cuộn dây: không gộp.
  assert.equal(ratingRows([row({ kW: 400, kWText: "400" }), row({ kW: 409.6, kWText: "409.6" })]).rows.length, 2);
  assert.equal(ratingRows([row({ kVA: 513, kWText: "410" }), row({ kW: 409.6, kWText: "409.6" })]).rows.length, 2);
  assert.equal(ratingRows([row({ volt: 415, kWText: "410" }), row({ kW: 409.6, kWText: "409.6" })]).rows.length, 2);
  assert.equal(ratingRows([row({ winding: "14", kWText: "410" }), row({ kW: 409.6, kWText: "409.6", winding: "311/312/12" })]).rows.length, 2);
  // Không có kWText (bộ đọc khác): đếm chữ số của số.
  assert.deepEqual(ratingRows([row({ kW: 410 }), row({ kW: 409.6 })]).rows.map((x) => x.kW), [409.6]);
  assert.equal(windingMeets("311", "311/312/12"), true);
  assert.equal(windingMeets("13/14", "311/312/12"), false);
});

test("bản chuẩn stamford-avk-china: cột winding, lời khuyên, raw là dòng model; số dòng như cũ trừ dòng gộp", () => {
  // Doc đầu phát có khi một NCC chào model: stone-power (HCI444C, HCI544C), sinogen (HCI544C, HCI634K).
  const rr = {};
  const docs = standardOf([load("stamford-avk-china"), load("stone-power"), load("sinogen")], { oneSource: [], ratingsReport: rr });
  const d = docs.find((x) => x.id === "alternator:HCI444C");
  const at = d.fields.ratings.filter((it) => it.value.hz === 60 && it.value.voltage === 380 && it.value.insulation_rise === "105/40°C");
  assert.deepEqual(at.map((it) => [it.value.winding, it.value.kva, it.value.kw, it.value.winding_note ?? null]).sort(),
    [["13/14", 275, 220, "Winding 13/14 is the recommended option for 380V (60Hz)"], ["311/312/12", 240, 192, null]]);
  // raw: dòng model của bảng (trước là "Star 380V 60Hz/1800rpm" khi kVA = 380).
  for (const it of d.fields.ratings.filter((x) => x.src?.n === 2001)) assert.ok(it.raw.trim().startsWith("HCI444C"), it.raw);
  // Gộp làm tròn (sửa #1315, Khoa chốt 02/12/2026): mọi dòng tờ riêng lệch làm tròn với Ratings Book (HCI544C n1049, HCI634K n1070)
  // đều mang hiệu suất mà Ratings Book không ghi → KHÔNG gộp dòng nào; hai dòng ở lại thành nhóm "cùng điều kiện, khác số".
  assert.deepEqual(rr.roundDrop, []);
  assert.deepEqual(rr.copyDrop, []);
  const k = docs.find((x) => x.id === "alternator:HCI634K").fields.ratings.filter((it) => it.value.hz === 50 && it.value.voltage === 400 && it.value.insulation_rise === "125/40°C" && it.value.duty === "continuous");
  assert.deepEqual(k.map((it) => [it.value.kva, it.value.kw, it.value.efficiency_pct, it.value.winding, it.src.n]).sort(), [[1135, 904, 95.5, "311/312", 1070], [1135, 908, null, "311/312/12", 2001]]);
});

test("bản chuẩn TAL046 / 049: dòng gfe-power 1025 lệch tờ Leroy-Somer bị bỏ (65), dòng cùng số giữ", () => {
  const rr = {};
  // Doc TAL046 / 049 có khi welland-power / gti-power chào model.
  const docs = standardOf([load("gfe-power"), load("leroy-somer-fuzhou"), load("welland-power"), load("gti-power")], { oneSource: [], ratingsReport: rr });
  assert.equal(rr.copyDrop.length, 65);
  assert.ok(rr.copyDrop.every((x) => x.supplierId === "gfe-power" && x.n === 1025 && /^TAL 04[69]/.test(x.model)));
  const tal = docs.filter((d) => /^alternator:TAL04[69]/.test(d.id));
  assert.ok(tal.length >= 10);
  for (const d of tal) for (const it of d.fields.ratings || []) assert.ok(!(it.ids || []).includes("gfe-power") || it.ids.includes("leroy-somer-fuzhou") || !d.fields.ratings.some((o) => o !== it && o.ids?.includes("leroy-somer-fuzhou") && o.value.hz === it.value.hz && o.value.voltage === it.value.voltage && o.value.duty === it.value.duty && o.value.insulation_rise === it.value.insulation_rise));
});
