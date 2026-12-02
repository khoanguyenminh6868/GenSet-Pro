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
  assert.deepEqual(c.absent.sort(), ["ambient", "connection", "eff"]);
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
