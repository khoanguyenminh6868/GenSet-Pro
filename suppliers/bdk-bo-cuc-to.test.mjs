// Loại BĐK ở những tờ hãng dàn chữ khác thường (bdk-bac-theo-so-model, Khoa 11/12/2026: "Kiểm tra lại xem còn model nào khác bị
// lỗi tương tự không" rồi "3 kiểu, DSE7220 ghi tay"): câu "X has all functions of Y as well as …" xuống dòng (HGM9320, HGM9620),
// tên nối gạch dưới (HGM9420N_HGM9420LT), tên viết tắt cả dòng (HGM7X10 / HGM7X20), câu "start/stop by remote start signal"
// (HGM7110N), và DSE7220 ghi tay (tờ chạy hai cột chữ trong một ô), chỉ khi tờ còn đủ câu trích. Dòng lấy nguyên văn từ cn/.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as CB from "./config-bot.mjs";
import * as CM from "./ctl-module.mjs";

const rec = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const makers = ["smartgen", "deep-sea-electronics"].map(rec);
const kinds = (sups = makers) => CM.ctlKinds(sups, { modelsIn: CB.ctlModelsIn });
const of = (k, ms) => ms.map((m) => CM.kindOf(k, m));

test("SmartGen: câu xuống dòng, tên gạch dưới, tên HGM7X đọc ra đúng loại", () => {
  const k = kinds();
  assert.deepEqual(of(k, ["HGM9310", "HGM9320", "HGM9610", "HGM9620"]), ["start", "amf", "start", "amf"]);
  assert.deepEqual(of(k, ["HGM9420N", "HGM9420LT"]), ["amf", "amf"]);
  assert.deepEqual(of(k, ["HGM7210", "HGM7210CAN", "HGM7220", "HGM7220CAN"]), ["start", "start", "amf", "amf"]);
  assert.deepEqual(of(k, ["HGM7110N", "HGM7120N"]), ["start", "amf"]);
  // Bản MPU / CAN theo câu của tờ "HGM9320 MPU(CAN)".
  assert.deepEqual(of(k, ["HGM9310MPU", "HGM9310CAN", "HGM9320MPU", "HGM9320CAN"]), ["start", "start", "amf", "amf"]);
});

test("đoạn mở đầu của tờ không phải loại: HGM9520 vẫn hoà, HGM4020T / HGM9600 vẫn chưa rõ", () => {
  const k = kinds();
  assert.deepEqual(of(k, ["HGM9520", "HGM4020T", "HGM9600"]), ["sync", null, null]);
});

test("tên viết tắt HGM7X10 chỉ dùng tên trên tiêu đề tờ; tiêu đề không có thì không đoán", () => {
  const t = (title) => [{ id: "x", role: "controller_maker", specTables: [{ n: 1, title, rows: ["HGM7X10: Auto Start Module, controls genset to start or stop automatically by remote start signal.", "HGM7X20: Auto Main Failure, updates based on HGM7X10, especially for automatic system composed"] }] }];
  const k1 = kinds(t("Datasheet: HGM7200 SERIES (HGM7210/7220/7210CAN/7220CAN)"));
  assert.deepEqual(of(k1, ["HGM7210", "HGM7220CAN"]), ["start", "amf"]);
  const k2 = kinds(t("Datasheet: GENSET CONTROLLER"));
  assert.equal([...k2.keys()].filter((m) => m.startsWith("HGM72")).length, 0);
});

test("DSE7220 ghi tay là AMF chỉ khi tờ còn đủ câu trích; DSE7210 vẫn chỉ khởi động", () => {
  assert.deepEqual(of(kinds(), ["DSE7210", "DSE7220"]), ["start", "amf"]);
  const ds = structuredClone(rec("deep-sea-electronics"));
  const t = ds.specTables.find((x) => x.n === 1011);
  t.rows = t.rows.filter((l) => !l.includes("is an Auto Mains (Utility) Failure"));
  assert.equal(CM.kindOf(kinds([rec("smartgen"), ds]), "DSE7220"), null);
  assert.ok(CM.CTL_KIND_BY_HAND.every((e) => e.quotes.length && ["amf", "sync", "start"].includes(e.kind)));
});
