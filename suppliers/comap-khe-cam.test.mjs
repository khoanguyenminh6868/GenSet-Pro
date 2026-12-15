// Khe cắm mô-đun theo manual ComAp (comap-khe-cam, Khoa duyệt 15/12/2026): số khe + cặp cắm cùng lúc của `khe` trong manualFindings;
// hai mô-đun cùng lúc đạt khi manual ghi được, vượt số khe thì không chọn cùng nhau, manual không ghi số khe thì vẫn cần xác nhận.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as CMAN from "./ctl-manual.mjs";
import * as CM from "./ctl-module.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const comap = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comap.json"), "utf8"));
const idx = CMAN.manualIndex([comap]), doc = (k) => idx.get(k);
const mk = (name, status = "unclear", extra = {}) => ({ part: "controller", name, item: name, status, ...extra });
const MOD = (k) => CM.COMM_MODULES.find((m) => m.key === k);
const G4 = [{ supplierId: "comap", n: 1014, line: "CM2-4G-GPS | GSM / 4G modem, SMS", own: true }], ETH = [{ supplierId: "comap", n: 1015, line: "Wired Internet connection via Ethernet port", own: true }];
const run = (parts, key, ctl) => { CMAN.manualChecks(parts, doc(key), { stash: CM.stash, ctl, modFacts: new Map() }); return ctl; };

test("dữ liệu: số khe theo manual (1 khe AMF8 / AMF9 / AMF20 SW 1.9; 2 khe còn lại); NT / NTC không ghi → không có khe", () => {
  const so = Object.fromEntries(comap.manualFindings.map((g) => [g.model, g.khe?.so ?? null]));
  assert.deepEqual(so, {
    "InteliLite 4 AMF25": 2, "InteliLite 4 AMF20": 2, "InteliLite 4 AMF8": 1, "InteliLite 4 AMF9": 1, "InteliLite 4 MRS16": 2,
    "InteliLite AMF25 (SW 1.9)": 2, "InteliLite AMF20 (SW 1.9)": 1, "InteliGen 200": 2, "InteliGen4 200": 2, "InteliGen 500": 2,
    "InteliGen 500 G2": 2, "InteliGen 1000": 2, "InteliGen NTC GC": null, "InteliGen NTC BaseBox": null, "InteliLite NT AMF25": null, "InteliLite NT AMF20": null,
  });
  assert.deepEqual(CMAN.checkManualFindings(comap), []);
  // Repo công khai: không câu nguyên văn (verify đã chặn cụm Latinh dài); không bộ một khe nào có cặp.
  for (const g of comap.manualFindings) if (g.khe?.so === 1) assert.equal(g.khe.cung_luc, undefined, g.model);
});

test("verify: khe sai dạng bị bắt", () => {
  const bad = structuredClone(comap), k = bad.manualFindings.find((g) => g.model === "InteliLite 4 AMF8").khe;
  Object.assign(k, { so: 0, cung_luc: [["CM3-Ethernet", "CM3-Ethernet"]], la: 1, ghi_chu: "Lorem ipsum dolor sit amet consectetur" }); // chuỗi Latinh vô nghĩa ≥ 5 từ: verify phải bắt
  delete k.trang;
  const e = CMAN.checkManualFindings(bad).join("\n");
  for (const re of [/so phải là số khe/, /cần trang/, /cặp hai mô-đun khác nhau/, /khoá la không khai/, /chữ Latinh dài/, /cần trang_cung_luc/]) assert.match(e, re);
});

test("slotFit: ok / no / unknown", () => {
  const f = (k, ms) => CMAN.slotFit(doc(k), ms);
  assert.equal(f("INTELILITE4AMF25", ["CM-RS232-485"]), "ok");
  assert.equal(f("INTELILITE4AMF25", ["CM-RS232-485", "CM2-4G-GPS"]), "ok");
  assert.equal(f("INTELILITE4AMF25", ["CM-RS232-485", "CM2-4G-GPS", "CM3-Ethernet"]), "no"); // 3 > 2 khe
  assert.equal(f("INTELILITE4AMF8", ["CM-RS232-485", "CM2-4G-GPS"]), "no"); // 1 khe
  assert.equal(f("INTELIGEN200", ["CM-4G-GPS", "CM-GPRS"]), "no"); // manual đánh dấu không cùng lúc
  assert.equal(f("INTELIGEN500", ["CM-Ethernet", "CM-RS232-485"]), "unknown"); // CM-Ethernet không có trong bảng cặp
  assert.equal(f("INTELIGEN1000", ["CM2-4G-GPS", "CM-RS232-485"]), "unknown"); // bảng cặp ghi CM-4G-GPS: không gộp mã gần giống
  assert.equal(f("INTELILITE4AMF25", ["CM-RS232-485", "InternetBridge-NT"]), "unknown"); // không phải mô-đun cắm khe của bộ
  assert.equal(f("INTELILITENTAMF20", ["CM-RS232-485", "CM2-4G-GPS"]), "unknown"); // manual không ghi số khe
});

test("check: AMF25 RS232 + 4G → hai mô-đun cắm cùng lúc được → đạt cả hai, ghi chú số khe + trang, lũy đẳng", () => {
  const ctl = { model: "InteliLite 4 AMF25", modules: [{ model: "CM2-4G-GPS", make: "ComAp", offeredBy: null, why: ["4G"] }] };
  const parts = [mk("Cổng RS232")];
  run(parts, "INTELILITE4AMF25", ctl);
  assert.equal(parts[0].status, "met"); assert.deepEqual(parts[0].viaModule, ["CM-RS232-485"]);
  assert.equal(parts[0].ctlManual.slot, undefined); assert.equal(parts[0].ctlManual.open, undefined);
  assert.match(parts[0].note, /CM2-4G-GPS \+ CM-RS232-485 cắm cùng lúc được: InteliLite 4 AMF25 có 2 khe \(manual InteliLite 4 AMF25 Global Guide 2\.0\.0, trang 882, 883\)/);
  assert.deepEqual(ctl.modules.map((m) => m.model), ["CM2-4G-GPS", "CM-RS232-485"]);
  const before = JSON.stringify(parts);
  CM.commRestore(parts[0]); ctl.modules = ctl.modules.slice(0, 1);
  run(parts, "INTELILITE4AMF25", ctl);
  assert.equal(JSON.stringify(parts), before);
});

// Hết khe → không đạt (C1, Khoa 15/12/2026), ghi chú số khe + trang; không phải "cần xác nhận".
test("check: AMF8 một khe đã có CM2-4G-GPS → RS232 không đạt, ghi rõ 1 khe + trang; không thêm mô-đun", () => {
  const ctl = { model: "InteliLite 4 AMF8", modules: [{ model: "CM2-4G-GPS", make: "ComAp", offeredBy: null, why: ["4G"] }] };
  const parts = [mk("Cổng RS232")];
  run(parts, "INTELILITE4AMF8", ctl);
  assert.equal(parts[0].status, "not_met"); assert.equal(parts[0].ctlManual.open, undefined); assert.ok(parts[0].ctlManual.full);
  assert.equal(parts[0].confirm, undefined);
  assert.match(parts[0].note, /ghi InteliLite 4 AMF8 có 1 khe cắm mô-đun \(trang 303, 563\): không cắm cùng lúc được CM2-4G-GPS \+ CM-RS232-485 nên không đạt/);
  assert.deepEqual(ctl.modules.map((m) => m.model), ["CM2-4G-GPS"]);
});

test("check: ba mô-đun trên AMF25 (2 khe) → mô-đun thứ ba không vào; phần của nó không đạt; phần khác vẫn đạt", () => {
  const ctl = { model: "InteliLite 4 AMF25", modules: [{ model: "CM2-4G-GPS", make: "ComAp", offeredBy: null, why: ["4G"] }, { model: "CM3-Ethernet", make: "ComAp", offeredBy: null, why: ["Ethernet"] }] };
  const parts = [mk("Cổng RS232"), mk("SNMP")];
  run(parts, "INTELILITE4AMF25", ctl);
  assert.equal(parts[0].status, "not_met"); assert.match(parts[0].note, /có 2 khe .*không cắm cùng lúc được CM2-4G-GPS \+ CM3-Ethernet \+ CM-RS232-485/);
  assert.equal(parts[1].status, "met"); assert.deepEqual(parts[1].viaModule, ["CM3-Ethernet"]); // SNMP dùng lại CM3-Ethernet đã có
  assert.deepEqual(ctl.modules.map((m) => m.model), ["CM2-4G-GPS", "CM3-Ethernet"]);
});

test("check: mô-đun chưa có tờ (EM-BIO8-EFCP, chạm đất) khi khe đã đủ → không đạt (hết khe), ghi chú nói hết khe; còn khe → cần xác nhận", () => {
  const ctl = { model: "InteliLite 4 AMF9", modules: [{ model: "CM2-4G-GPS", make: "ComAp", offeredBy: null, why: ["4G"] }] };
  const parts = [mk("Bảo vệ chạm đất")];
  run(parts, "INTELILITE4AMF9", ctl);
  assert.equal(parts[0].status, "not_met");
  assert.match(parts[0].note, /EM-BIO8-EFCP.*có 1 khe cắm mô-đun.*không cắm cùng lúc được CM2-4G-GPS \+ EM-BIO8-EFCP nên không đạt/);
  const free = [mk("Bảo vệ chạm đất")];
  run(free, "INTELILITE4AMF9", { model: "InteliLite 4 AMF9", modules: [] });
  assert.equal(free[0].status, "confirm"); // mô-đun chưa có tờ, khe còn: vẫn cần xác nhận
});

test("pairScore: AMF8 một khe, cặp có CM2-4G-GPS → phần RS232 không đạt (notMet), không nằm trong chưa rõ", () => {
  const man = CMAN.manualPairOf(doc("INTELILITE4AMF8"));
  const g4 = { m: MOD("CM24GGPS"), facts: G4 };
  const s = CM.pairScore(["Kết nối 4G", "Cổng RS232"], [], [g4], man);
  assert.deepEqual(s.notMet, ["Cổng RS232"]); assert.ok(!s.unclear.includes("Cổng RS232"));
  assert.match(CM.altLineOf([{ model: "InteliLite 4 AMF8", modules: [], ...s }]), /không đạt \(hết khe cắm mô-đun theo manual\): Cổng RS232/);
  // Hai khe: cùng cặp còn khe → không phải hết khe.
  const s2 = CM.pairScore(["Kết nối 4G", "Cổng RS232"], [], [g4], CMAN.manualPairOf(doc("INTELILITE4AMF25")));
  assert.deepEqual(s2.notMet, []);
});

test("C2: InteliNano AMF5 một khe theo datasheet [comap 1021] (không có manual); InteliSys Gas không có mục", () => {
  const d = doc("INTELINANOAMF5");
  assert.ok(d); assert.equal(d.khe.so, 1); assert.deepEqual(d.rows, []); assert.equal(d.manual, null);
  assert.equal(CMAN.slotFit(d, ["CM2-4G-GPS", "CM3-Ethernet"]), "no");
  assert.equal(CMAN.slotFit(d, ["CM2-4G-GPS"]), "ok");
  assert.equal(idx.get("INTELISYSGAS"), undefined);
  // Câu số khe + bảng mô-đun cắm nằm trong tệp nguồn của tờ (dữ liệu đã có trong repo).
  const src = fs.readFileSync(path.join(ROOT, "sources", "comap", "1021.md"), "utf8");
  assert.match(src, /\bone slot\b/);
  for (const m of d.khe.mo_dun) assert.ok(src.includes(`| ${m} |`), m);
  assert.ok(comap.specTables.some((t) => t.n === 1021));
  // Không có kết luận chức năng: manualChecks không đổi phần nào; commModules / bestPair không chọn hai mô-đun.
  const parts = [mk("Cổng RS232")];
  CMAN.manualChecks(parts, d, { stash: CM.stash, ctl: { modules: [] }, modFacts: new Map() });
  assert.equal(parts[0].status, "unclear");
  const man = CMAN.manualPairOf(d);
  const compat = [{ m: MOD("CM24GGPS"), compat: { by: "controller" } }, { m: MOD("CM3ETHERNET"), compat: { by: "controller" } }];
  const bp = CM.bestPair(["Kết nối 4G", "Cổng Ethernet"], [], compat, new Map([["CM24GGPS", G4], ["CM3ETHERNET", ETH]]), man);
  assert.equal(bp.modules.length, 1);
  assert.match(CMAN.SLOT_NOTE(d, ["CM2-4G-GPS", "CM3-Ethernet"]), /^Theo datasheet InteliNano AMF 5 \[comap 1021\] ghi InteliNano AMF5 có 1 khe cắm mô-đun: không cắm cùng lúc được/);
});

test("commModules: bộ một khe không chọn hai mô-đun; hai khe chọn được hai", () => {
  const parts = () => [mk("Kết nối 4G"), mk("Cổng Ethernet")];
  const compat = [{ m: MOD("CM24GGPS"), compat: { by: "controller" } }, { m: MOD("CM3ETHERNET"), compat: { by: "controller" } }];
  const modFacts = new Map([["CM24GGPS", G4], ["CM3ETHERNET", ETH]]);
  const one = { controller: { model: "InteliLite 4 AMF8" } }, p1 = parts();
  CM.commModules(one, p1, [], compat, modFacts, (ms) => CMAN.slotFit(doc("INTELILITE4AMF8"), ms));
  assert.equal(one.controller.modules.length, 1); assert.equal(p1.filter((x) => x.status === "met").length, 1);
  const two = { controller: { model: "InteliLite 4 AMF25" } }, p2 = parts();
  CM.commModules(two, p2, [], compat, modFacts, (ms) => CMAN.slotFit(doc("INTELILITE4AMF25"), ms));
  assert.equal(two.controller.modules.length, 2); assert.equal(p2.filter((x) => x.status === "met").length, 2);
  const none = { controller: { model: "X" } }, p3 = parts(); // không truyền fits: như trước
  CM.commModules(none, p3, [], compat, modFacts);
  assert.equal(none.controller.modules.length, 2);
});

test("bộ thấp nhất đủ: AMF8 một khe chỉ một mô-đun; AMF25 hai khe cả hai; NT không số khe chưa rõ như trước", () => {
  const names = ["RS232", "GSM/SMS"], modFacts = new Map([["CM24GGPS", G4]]), compat = [{ m: MOD("CM24GGPS") }];
  const bp = (k) => CM.bestPair(names, [], compat, modFacts, CMAN.manualPairOf(doc(k)));
  assert.equal(bp("INTELILITE4AMF8").met, 1); assert.equal(bp("INTELILITE4AMF8").modules.length, 1);
  assert.equal(bp("INTELILITE4AMF25").met, 2); assert.deepEqual(bp("INTELILITE4AMF25").manualModules, ["CM-RS232-485"]);
  const s = CM.pairScore(names, [], [{ m: MOD("CM24GGPS"), facts: G4 }, { m: MOD("CMRS232485"), facts: [] }], CMAN.manualPairOf(doc("INTELILITE4AMF8")));
  assert.equal(s.parts[0].status, "unclear"); assert.ok(s.parts[0].slot);
});
