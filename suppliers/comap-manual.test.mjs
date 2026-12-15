// Kết luận đọc manual ComAp (comap-manual-ket-luan PR 2, điều phối 14/12/2026; Khoa duyệt 14/12/2026): dữ liệu `manualFindings` của
// cn/comap.json, nhánh verify riêng, bản chuẩn chỉ thêm, chấm lá check và bộ thấp nhất đủ theo kết luận của ĐÚNG model.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as CMAN from "./ctl-manual.mjs";
import * as CM from "./ctl-module.mjs";
import { checkRecord } from "./verify.mjs";
import { stdIds } from "./ctl-req.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const comap = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comap.json"), "utf8"));
const idx = CMAN.manualIndex([comap]);
const doc = (k) => idx.get(k);

test("dữ liệu: 16 model, 1.706 dòng, khoá đúng model; SW 1.9 khoá riêng", () => {
  assert.equal(comap.manualFindings.length, 16);
  assert.equal(comap.manualFindings.reduce((a, g) => a + g.rows.length, 0), 1706);
  assert.equal(idx.size, 16 + CMAN.SHEET_SLOTS.length); // + bộ chỉ có số khe theo datasheet (comap-khe-cam C2)
  assert.ok(idx.has("INTELILITEAMF25SW19") && idx.has("INTELILITEAMF20SW19"));
  // Tên NCC không ghi đời / mã đặt hàng không có khoá manual (vẫn "cần xác nhận đời", PR 1).
  for (const k of ["INTELILITEAMF25", "INTELILITEAMF20", "AMF25", "INTELIGENNTC", "IGNTCGC", "IGNTCBB", "INTELIGENNT"]) assert.ok(!idx.has(k), k);
  assert.deepEqual(CMAN.checkManualFindings(comap), []);
});

test("verify: nhánh riêng bắt khoá quote, trạng thái lạ, thiếu trang, câu chữ Latinh dài, hồ sơ không phải hãng BĐK", () => {
  const bad = structuredClone(comap), r = bad.manualFindings[0].rows;
  r[0].quote = "x"; r[1].trang_thai = "có"; delete r[2].trang; r[3].ghi_chu = "The controller provides the protection when configured";
  const errs = CMAN.checkManualFindings(bad);
  assert.ok(errs.some((e) => /khoá quote/.test(e)), "quote");
  assert.ok(errs.some((e) => /trang_thai "có"/.test(e)), "trạng thái");
  assert.ok(errs.some((e) => /cần trang/.test(e)), "trang");
  assert.ok(errs.some((e) => /chữ Latinh dài/.test(e)), "câu chép");
  assert.ok(CMAN.checkManualFindings({ ...comap, role: "genset_oem" }).some((e) => /controller_maker/.test(e)));
  assert.ok(checkRecord(bad, path.join(ROOT, "cn", "comap.json")).errors.length >= 4);
});

test("trạng thái theo chức năng (Khoa 14/12/2026)", () => {
  const v = (k, t) => CMAN.tokenVerdict(doc(k), t).v;
  assert.equal(v("INTELILITE4AMF25", "rs485"), "yes"); // cổng có sẵn; dòng "thêm cổng thứ hai cần mô-đun" không che
  assert.equal(v("INTELILITE4AMF20", "rs485"), "module"); // IL4 AMF20 RS485 = cần mô-đun
  assert.equal(v("INTELIGENNTCGC", "load_sharing"), "confirm"); // cần dongle = cần xác nhận
  assert.equal(v("INTELIGENNTCBASEBOX", "load_demand"), "confirm");
  assert.equal(v("INTELILITENTAMF20", "can"), "no");
  for (const k of ["INTELIGEN4200", "INTELIGEN500G2", "INTELIGEN1000", "INTELIGENNTCGC", "INTELIGENNTCBASEBOX"]) assert.equal(v(k, "earth_fault"), "yes", k); // chạm đất: đạt kèm ghi chú
  assert.equal(v("INTELILITE4AMF9", "reverse_power"), "confirm"); // "Chưa chắc"
  assert.equal(v("INTELIGEN500", "modbus_tcp"), "confirm");
  assert.equal(v("INTELILITE4AMF20", "synchronising"), null); // không thấy trong manual: như chưa có tin
  assert.equal(v("INTELILITE4AMF25", "low_oil_pressure"), "yes"); // áp dầu: đạt (phải gắn cảm biến)
});

test("bản chuẩn: chỉ thêm, không đè giá trị datasheet", () => {
  const ds = { rs485: [{ value: true, raw: "dòng datasheet", origin: "ctl-sheet" }], protections: [{ value: "Overspeed (ANSI 12)", raw: "x", origin: "ctl-sheet" }] };
  const f = CMAN.manualFields(ds, doc("INTELILITE4AMF25"));
  assert.equal(f.rs485, ds.rs485);
  assert.equal(f.protections[0], ds.protections[0]);
  assert.ok(!f.protections.slice(1).some((it) => it.canon.includes("overspeed")), "quá tốc đã có ở datasheet");
  assert.ok(f.protections.slice(1).every((it) => it.origin === "ctl-manual" && /^Kết luận đọc từ manual /.test(it.raw) && it.src.manual && it.src.page));
  assert.equal(f.emergency_stop?.[0]?.value, true);
  // ctl-req đọc id của mục manual qua `canon`.
  assert.ok(stdIds(f).has("low_oil_pressure"));
  // Không có kết luận: y nguyên.
  assert.equal(CMAN.manualFields(ds, null), ds);
});

test("chấm lá: chưa rõ → đạt / không đạt / cần xác nhận; đạt trái manual → cần xác nhận; chạy lại lũy đẳng", () => {
  const mk = (name, status = "unclear", extra = {}) => ({ part: "controller", name, item: name, status, ...extra });
  const parts = [mk("RS485"), mk("Bảo vệ chạm đất"), mk("Modbus TCP", "met", { sourceQuote: "Modbus TCP", note: "agent" }), mk("Chia tải")];
  CMAN.manualChecks(parts, doc("INTELILITE4AMF20"), { stash: CM.stash });
  // RS485 cần mô-đun CM-RS232-485 (manual nêu tên): đạt qua mô-đun (comap-mo-dun, Khoa 14/12/2026; ca kỹ ở comap-mo-dun.test.mjs).
  assert.equal(parts[0].status, "met"); assert.deepEqual(parts[0].viaModule, ["CM-RS232-485"]); assert.ok(!parts[0].ctlManual.open);
  assert.equal(parts[1].status, "unclear"); // chạm đất: không thấy trong manual → giữ
  const p2 = parts[2];
  assert.equal(p2.status, CMAN.tokenVerdict(doc("INTELILITE4AMF20"), "modbus_tcp").v === "yes" ? "met" : "confirm");
  CM.commRestore(p2);
  assert.equal(p2.status, "met"); assert.equal(p2.note, "agent"); assert.equal(p2.ctlManual, undefined); assert.equal(p2.confirm, undefined);
  const nt = [mk("CAN / J1939"), mk("Bảo vệ quá tốc độ")];
  CMAN.manualChecks(nt, doc("INTELILITENTAMF20"), { stash: CM.stash });
  assert.equal(nt[0].status, "not_met");
  assert.equal(nt[1].status, "met");
  assert.match(nt[1].sourceQuote, /^Kết luận đọc từ manual InteliLite NT/);
  assert.ok(nt[1].factSrc.manual && nt[1].factSrc.page);
  // Chạy lại: không chấm hai lần.
  const before = JSON.stringify(nt);
  CMAN.manualChecks(nt, doc("INTELILITENTAMF20"), { stash: CM.stash });
  assert.equal(JSON.stringify(nt), before);
});

test("bộ thấp nhất đủ (pairScore): kết luận manual thay dòng datasheet", () => {
  const facts = [{ supplierId: "comap", n: 1, line: "Remote display via RS485" }];
  assert.equal(CM.pairScore(["RS485"], facts).met, 1);
  assert.equal(CM.pairScore(["RS485"], facts, [], CMAN.manualPairOf(doc("INTELILITE4AMF20"))).met, 0); // cần mô-đun, cặp chưa có mô-đun
  assert.equal(CM.pairScore(["RS485"], [], [], CMAN.manualPairOf(doc("INTELILITE4AMF25"))).met, 1); // có sẵn
  assert.deepEqual(CM.pairScore(["RS485"], facts, [], null), CM.pairScore(["RS485"], facts));
  // Cần mô-đun: dòng của bộ không đủ, mô-đun của cặp có chức năng thì đạt qua mô-đun.
  const sms = [{ supplierId: "comap", n: 1, line: "SMS messages" }], mod = { m: CM.COMM_MODULES.find((m) => m.key === "CM24GGPS"), facts: [{ supplierId: "comap", n: 2, line: "CM2-4G-GPS | GSM / 4G modem, SMS", own: true }] };
  const man = CMAN.manualPairOf(doc("INTELILITE4AMF25"));
  assert.equal(CMAN.partVerdict(doc("INTELILITE4AMF25"), "GSM/SMS").v, "module");
  assert.equal(CM.pairScore(["GSM/SMS"], sms, [], man).met, 0);
  const s = CM.pairScore(["GSM/SMS"], sms, [mod], man);
  assert.equal(s.met, 1); assert.deepEqual(s.modules, ["CM2-4G-GPS"]);
});
