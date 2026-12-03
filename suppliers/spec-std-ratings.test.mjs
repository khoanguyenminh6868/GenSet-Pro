// Định mức đầu phát trên màn Thông số (man-thong-so-dau-phat): web/spec-std.js ratingsOf + suppliers/spec-std-compare-alt.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
const { classifyAlt, oldNumbers, screenOf } = await import(pathToFileURL(path.join(ROOT, "spec-std-compare-alt.mjs")).href);

const it = (v, extra = {}) => ({ value: { voltage: 380, connection: null, phases: 3, hz: 50, duty: "continuous", insulation_rise: "125/40°C", kva: 400, kw: 320, efficiency_pct: null, ...v }, suppliers: 2, ...extra });

test("GROUPS.ratings: phần đầu phát, trường ratings, nhóm thêm với khoá ảo, không ids", () => {
  assert.deepEqual(S.GROUPS.ratings, { part: "alternator", fields: ["ratings"], has: "ratings", catKey: "altRatings", vi: "Định mức theo điện áp", add: true });
  assert.equal(S.GROUPS.ratings.ids, undefined); // mỗi dòng định mức là một giá trị riêng, số NCC = `suppliers` (bớt egress)
  assert.equal(S.groupOf("ratings", { ratings: [it({})] }).rows.length, 1);
});

test("điều kiện null giữ null: không mặc định chế độ / nhiệt độ / cách nối; cột mọi dòng null vào `absent`", () => {
  const c = S.ratingsOf({ ratings: [it({ duty: null, kw: null }), it({ voltage: null, duty: "standby", kva: 440, kw: 352 })] });
  assert.equal(c.rows.length, 2);
  assert.deepEqual(c.rows.map((r) => r.duty), ["standby", null]); // "nguồn không ghi" xếp sau liên tục / dự phòng
  assert.equal(c.rows.find((r) => r.voltage == null).voltage, null);
  assert.equal(c.rows.find((r) => r.duty == null).kw, null); // không quy đổi kW từ kVA
  assert.deepEqual(c.absent.sort(), ["ambient", "connection", "eff", "winding"]);
  assert.equal(S.ratingDutyText(null), "nguồn không ghi");
  assert.equal(S.ratingDutyText("continuous"), "liên tục (continuous)");
});

test("mỗi điện áp một dòng, không gộp; cùng hz thì điện áp tăng dần; giá trị một nguồn đứng cuối", () => {
  const c = S.ratingsOf({ ratings: [it({ voltage: 440 }), it({ voltage: 380 }), it({ voltage: 415 }), it({ voltage: 400, hz: 60 }), it({ voltage: 360 }, { origin: "one-source", suppliers: 0 })] });
  assert.deepEqual(c.rows.map((r) => `${r.hz}/${r.voltage}${r.oneSource ? "*" : ""}`), ["50/380", "50/415", "50/440", "60/400", "50/360*"]);
  assert.equal(c.rows.at(-1).oneSource, true);
  assert.equal(c.rows[0].suppliers, 2);
  assert.equal(c.rows[0].unknown, false);
  assert.equal(c.text, "5 dòng định mức");
});

test("chữ nguồn của cấp / độ tăng nhiệt giữ nguyên, không tách", () => {
  const c = S.ratingsOf({ ratings: [it({ insulation_rise: "H:150K Stand-by/ 40°C" })] });
  assert.equal(c.rows[0].rise, "H:150K Stand-by/ 40°C");
});

test("mục hỏng → null (cả model giữ đường cũ); không có ratings → null", () => {
  for (const bad of [{ kva: "400" }, { kva: null }, { kva: -1 }, { duty: "prime" }, { hz: 55 }, { phases: 2 }, { voltage: "380" }, { efficiency_pct: 120 }, { insulation_rise: 5 }, { connection: "" }]) {
    assert.equal(S.ratingsOf({ ratings: [it({}), it(bad)] }), null, JSON.stringify(bad));
  }
  assert.equal(S.ratingsOf({ ratings: [{ value: "x" }] }), null);
  assert.equal(S.ratingsOf({ ratings: [] }), null);
  assert.equal(S.ratingsOf({}), null);
  assert.equal(S.ratingsOf(null), null);
  assert.equal(S.groupOf("ratings", null), null);
});

test("so cũ ↔ mới: nhóm cũ giữ nguyên, mất 0 số cũ; mọi số của bản chuẩn có trên bảng", () => {
  const e = { key: "X", model: "X", suppliers: [1, 2], kva: [80, 138], kw: [12.7, 110], specs: [{ key: "eff", values: [{ value: "94.5 %" }] }, { key: "insul", values: [{ value: "Class H" }] }] };
  const doc = { fields: { ratings: [it({ kva: 138, kw: 110, efficiency_pct: 94.5 }), it({ voltage: 415, kva: 150, kw: 120 })] } };
  const r = classifyAlt(e, doc);
  assert.equal(r.kind, "moi");
  assert.deepEqual(r.lost, []);
  assert.deepEqual(r.missing, []);
  assert.deepEqual([...oldNumbers(e)].sort((a, b) => a - b), [12.7, 80, 94.5, 110, 138]);
  assert.deepEqual(r.overlap, [94.5, 110, 138]); // số cũ trùng số định mức (chỉ để biết)
  assert.equal(screenOf(e, S.ratingsOf(doc.fields))[0].key, "altRatings");
  assert.equal(screenOf(e, S.ratingsOf(doc.fields)).length, e.specs.length + 1);
  // Không ratings / hỏng: đường cũ, không mất.
  assert.equal(classifyAlt(e, { fields: {} }).why, "khong-co-ratings");
  assert.equal(classifyAlt(e, undefined).kind, "cu");
});

test("soát #1309 L3: dòng cùng MỌI điều kiện mà khác kVA / kW được đánh dấu `dup` (không gộp, không chọn số); chỉ khác hiệu suất thì không", () => {
  const hci = { hz: 60, voltage: 380, duty: "continuous", insulation_rise: "105/40°C" };
  const c = S.ratingsOf({ ratings: [
    it({ ...hci, kva: 240, kw: 192 }), it({ ...hci, kva: 275, kw: 220 }), // HCI444C 380 V 60 Hz: hai số cho cùng điều kiện
    it({ ...hci, voltage: 415, kva: 300, kw: 240 }), it({ ...hci, voltage: 415, kva: 300, kw: 240, efficiency_pct: 94 }), // chỉ khác hiệu suất
    it({ ...hci, voltage: 440, kva: 320, kw: 256 }), // một dòng
    it({ ...hci, voltage: 380, duty: "standby", kva: 400, kw: 320 }), // khác chế độ: không cùng điều kiện
    it({ ...hci, kva: 250, kw: 200 }, { origin: "one-source", suppliers: 0 }), // giá trị một nguồn có nhãn riêng, không tính vào nhóm
  ] });
  assert.equal(c.rows.length, 7); // không gộp, không bỏ dòng nào
  assert.equal(c.dupGroups, 1);
  assert.deepEqual(c.rows.filter((r) => r.dup).map((r) => r.kva).sort(), [240, 275]);
  assert.equal(c.rows.filter((r) => r.oneSource && r.dup).length, 0);
  assert.equal(c.rows.find((r) => r.voltage === 415 && r.eff === 94).dup, undefined);
  // Cùng nhóm nhưng khác nhiệt độ môi trường / cách nối thì không phải cùng điều kiện.
  const d = S.ratingsOf({ ratings: [it({ kva: 100, kw: 80, ambient_c: 40 }), it({ kva: 110, kw: 88, ambient_c: 50 }), it({ kva: 120, kw: 96, connection: "Y" })] });
  assert.equal(d.dupGroups, 0);
  assert.equal(d.rows.some((r) => r.dup), false);
});

test("ban-chuan-winding: cuộn dây khác là điều kiện khác (không `dup`); cuộn dây chung một số hay một bên không ghi vẫn cùng điều kiện", () => {
  const hci = { hz: 60, voltage: 380, duty: "continuous", insulation_rise: "105/40°C" };
  const note = "Winding 13/14 is the recommended option for 380V (60Hz)";
  // HCI444C 60 Hz 380 V 105/40: 240 kVA = winding 311/312/12, 275 kVA = winding 13/14 (Ratings Book n2001).
  const c = S.ratingsOf({ ratings: [it({ ...hci, kva: 240, kw: 192, winding: "311/312/12" }), it({ ...hci, kva: 275, kw: 220, winding: "13/14", winding_note: note })] });
  assert.equal(c.dupGroups, 0);
  assert.deepEqual(c.rows.map((r) => r.winding), ["13/14", "311/312/12"]);
  assert.equal(c.rows.find((r) => r.winding === "13/14").windingNote, note);
  assert.equal(c.absent.includes("winding"), false);
  // "311" (tờ riêng) và "311/312/12" (Ratings Book) chung số 311: khác số thì vẫn đánh dấu; một bên không ghi cũng vậy.
  const d = S.ratingsOf({ ratings: [it({ ...hci, kva: 33.6, kw: 26.9, winding: "311" }), it({ ...hci, kva: 33.6, kw: 26.8, winding: "311/312/12" }),
    it({ ...hci, voltage: 415, kva: 50, kw: 40, winding: null }), it({ ...hci, voltage: 415, kva: 52, kw: 41.6, winding: "14" }),
    it({ ...hci, voltage: 440, kva: 50, kw: 40, winding: "14" }), it({ ...hci, voltage: 440, kva: 60, kw: 48, winding: "311/312/12" })] });
  assert.equal(d.dupGroups, 2);
  assert.deepEqual(d.rows.filter((r) => r.dup).map((r) => `${r.voltage}/${r.kw}`).sort(), ["380/26.8", "380/26.9", "415/40", "415/41.6"]);
  assert.equal(S.windingMeets("14", "13/14"), true);
  assert.equal(S.windingMeets("311/711", "311/312/12"), true);
  assert.equal(S.windingMeets("14", "311/312/12"), false);
  assert.equal(S.windingMeets(null, "07"), true);
  assert.equal(S.windingMeets("51 (2/3 Pitch)", "51 (5/6 Pitch)"), false);
  // Cuộn dây không phải chữ (số, chuỗi rỗng) → mục hỏng, cả model giữ đường cũ.
  assert.equal(S.ratingsOf({ ratings: [it({}), it({ winding: 311 })] }), null);
  assert.equal(S.ratingsOf({ ratings: [it({}), it({ winding: "" })] }), null);
});
