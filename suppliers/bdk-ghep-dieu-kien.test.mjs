// Bộ điều khiển của cấu hình ghép phải đúng điều kiện HSMT (bdk-ghep-dieu-kien-hsmt, Khoa 11/12/2026 "Làm PR nháp"):
// loại (AMF), hãng / xuất xứ / model HSMT nêu, và đúng đời model NCC chào. Cùng lý do với đầu phát (altFillMakeOk): code chọn,
// check đặt lại (restoreComposed), agent không đổi được.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import { composeConfigs, altReqsOf, ctlNeedOf, ctlMakeOk, ctlDeviceOf, hsmtCommNames } from "./config-bot.mjs";
import * as CM from "./ctl-module.mjs";

const row = (key, make, sid, n) => ({ e: { key, model: key, make }, u: { supplierId: sid, n, line: `| ${key} | ${n} |` }, a: null, ruled: [], score: 100 });
const MAKER = [{ model: "ECP32 2L4 C", make: "Mecc Alte", supplierId: "mecc-alte", n: 1009, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];
const NEED = { kva: 80, hz: 50, volts: [400] };
const ctlRow = (model, step, kind = "amf", met = 1) => ({ model, kind, met, total: 1, step, modules: [], unclear: met ? [] : ["RS485"] });
const ctlRows = (byMake, need = null) => ({ names: ["RS485"], need, byMake: new Map(Object.entries(byMake).map(([m, rows]) => [m, { rows, pick: null }])) });
const facts = new Map([
  ["controller:HGM4020N", [{ supplierId: "smartgen", n: 2001, line: "x" }]],
  ["controller:DSE7320MKII", [{ supplierId: "dse", n: 1016, line: "x" }]],
  ["controller:DSE8610MKII", [{ supplierId: "dse", n: 1020, line: "x" }]],
  ["controller:DKG309", [{ supplierId: "datakom", n: 3001, line: "x" }]],
]);
const SUP = [{ id: "a", controllers: [] }, { id: "dse", role: "controller_maker" }, { id: "smartgen", role: "controller_maker" }, { id: "datakom", role: "controller_maker" }];
const pick = (ctl, ctlNeed, sup = SUP) => composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl, ctlNeed, suppliers: sup, facts }).configs[0];
const need = (...specs) => ctlNeedOf(altReqsOf(specs.map(([item, requirement]) => ({ item, requirement, quote: "" }))));

test("ctlNeedOf đọc hãng, model, 'tương đương', nhóm xuất xứ từ dòng phân tích", () => {
  assert.equal(need(["Bộ điều khiển", "Có chức năng AMF"]), null, "HSMT không nêu hãng / xuất xứ / model");
  assert.deepEqual(need(["Bộ điều khiển", "Nhà sản xuất/nhãn hiệu: Nhóm các nước khối G7, EU"]).origin, { grp: "g7eu", basis: "brand" });
  assert.deepEqual(need(["Xuất xứ bộ điều khiển", "G7"]).origin, { grp: "g7", basis: null });
  const named = need(["Bộ điều khiển", "Deep Sea DSE7320 hoặc tương đương"]);
  assert.deepEqual([named.makes, named.models, named.equivalent], [["Deep Sea"], ["DSE7320"], true]);
  assert.equal(need(["Bộ điều khiển", "Deep Sea DSE8610 MKII"]).equivalent, false);
});

test("ctlMakeOk: nhóm G7/EU theo thương hiệu bỏ SmartGen (CN), Datakom (TR); giữ Deep Sea (GB), ComAp (CZ)", () => {
  const n = need(["Bộ điều khiển", "Nhà sản xuất/nhãn hiệu: Nhóm các nước khối G7, EU"]);
  for (const [make, model, ok] of [["SmartGen", "HGM4020N", false], ["Datakom", "DKG309", false], ["Deep Sea", "DSE7320 MKII", true], ["ComAp", "InteliLite AMF25", true]])
    assert.equal(ctlMakeOk(make, model, n).ok, ok, make);
  assert.match(ctlMakeOk("SmartGen", "HGM4020N", n).why, /SmartGen.*ngoài nhóm G7 \/ EU/);
  assert.equal(ctlMakeOk("SmartGen", "HGM4020N", null).ok, true, "HSMT không nêu: không lọc");
});

test("HSMT đòi G7/EU: bộ ghép không lấy SmartGen dù bậc thấp hơn (ca biến thể IB2600603983 → HGM4020)", () => {
  // NCC b chào SmartGen nên hãng SmartGen xếp trước (ctlMakeOrder), như các lượt có NCC Trung Quốc.
  const sup = [...SUP, { id: "b", controllers: [{ model: "HGM6120N", line: "SmartGen HGM6120N" }] }];
  const ctl = ctlRows({ SmartGen: [ctlRow("HGM4020N", 40)], "Deep Sea": [ctlRow("DSE7320 MKII", 73)] });
  assert.equal(pick(ctl, null, sup).controller.model, "HGM4020N", "không có điều kiện hãng: hãng xếp trước, bậc thấp nhất");
  const c = pick(ctl, need(["Bộ điều khiển", "Nhà sản xuất/nhãn hiệu: Nhóm các nước khối G7, EU"]), sup);
  assert.equal(c.controller.model, "DSE7320 MKII");
  // Chỉ còn bộ ngoài nhóm: không chọn, lý do nêu bộ bị bỏ.
  const only = pick(ctlRows({ SmartGen: [ctlRow("HGM4020N", 40)] }), need(["Bộ điều khiển", "Nhà sản xuất/nhãn hiệu: Nhóm các nước khối G7, EU"]));
  assert.equal(only.controller, undefined);
  assert.match(only.composedWhy.controller, /bỏ 1 bộ.*SmartGen.*ngoài nhóm G7 \/ EU/);
});

test("HSMT nêu model (không 'tương đương'): chỉ bộ đó; có 'tương đương': không lọc", () => {
  const ctl = ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73), ctlRow("DSE8610 MKII", 86)] });
  assert.equal(pick(ctl, need(["Bộ điều khiển", "Deep Sea DSE8610 MKII"])).controller.model, "DSE8610 MKII");
  assert.equal(pick(ctl, need(["Bộ điều khiển", "Deep Sea DSE8610 MKII hoặc tương đương"])).controller.model, "DSE7320 MKII");
  // Hãng nêu không 'tương đương': bỏ hãng khác.
  const two = ctlRows({ SmartGen: [ctlRow("HGM4020N", 40)], "Deep Sea": [ctlRow("DSE7320 MKII", 73)] });
  assert.equal(pick(two, need(["Hãng bộ điều khiển", "Deep Sea"])).controller.model, "DSE7320 MKII");
});

test("HSMT đòi AMF: bộ datasheet hãng không ghi loại không được chọn (lowestCtlRows giữ nó cho agent xem)", () => {
  const ctl = ctlRows({ SmartGen: [ctlRow("HGM4020N", 40, null)], "Deep Sea": [ctlRow("DSE7320 MKII", 73, "amf")] }, "amf");
  assert.equal(pick(ctl, null).controller.model, "DSE7320 MKII");
  const none = pick(ctlRows({ SmartGen: [ctlRow("HGM4020N", 40, null)] }, "amf"), null);
  assert.equal(none.controller, undefined);
  assert.match(none.composedWhy.controller, /HGM4020N: datasheet hãng không ghi loại, HSMT đòi/);
});

test("đời model: NCC ghi 'DSE7320' (không đời), tờ chứng minh là DSE7320 MKII → chọn kèm câu hỏi đời; model có hàng riêng theo tờ riêng", () => {
  // ten-bdk-dung-may (Khoa 13/12/2026): NCC chỉ "chào" khi dòng của máy ghi bộ đó → dòng RDC4-N1 của a ghi bộ (trước: mọi mục hồ sơ).
  const onRow = (ctl, sup, ctlText) => composeConfigs({ rows: [{ ...row("RDC4-N1", "X", "a", 1), u: { supplierId: "a", n: 1, line: `| RDC4-N1 | 1 | ${ctlText} |` } }], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts }).configs[0];
  const sup = [{ id: "a", controllers: [{ model: "DSE7320", line: "Deep Sea DSE7320", src: [5] }] }, ...SUP.slice(1)];
  const c = onRow(ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)] }), sup, "Deep Sea DSE7320");
  assert.equal(c.controller.model, "DSE7320", "prep giữ chữ NCC ghi; check đặt tên theo tờ (ctlNameApply)");
  assert.equal(c.controller.src.supplierId, "a");
  assert.match(c.composedWhy.controller, /chứng minh trên tờ DSE7320 MKII, cần hỏi đời/);
  assert.ok(c.gaps.some((g) => /NCC a ghi DSE7320, cần hỏi đời.*DSE7320 MKII/.test(g)));
  // Cùng mục hồ sơ nhưng dòng của máy không ghi (câu chung): tờ hãng, ghi "có dùng".
  const gen = pick(ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)] }), null, sup);
  assert.equal(gen.controller.src.kind, "maker");
  assert.match(gen.composedWhy.controller, /NCC a có dùng DSE7320, chưa rõ cho máy này, cần hỏi/);
  // Ghi đúng đời: không hỏi.
  const sup2 = [{ id: "a", controllers: [{ model: "DSE7320 MKII", line: "Deep Sea DSE7320 MKII", src: [5] }] }, ...SUP.slice(1)];
  const c2 = onRow(ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)] }), sup2, "Deep Sea DSE7320 MKII");
  assert.equal(c2.controller.model, "DSE7320 MKII");
  assert.ok(!c2.gaps.some((g) => /cần hỏi đời/.test(g)));
  // DSE4520 có tờ riêng (#1466 nạp tờ cũ, chỉ USB → không đủ): NCC ghi "DSE4520" không được tính là DSE4520 MKII đủ.
  const sup3 = [{ id: "a", controllers: [{ model: "DSE4520", line: "Deep Sea DSE4520", src: [5] }] }, ...SUP.slice(1)];
  facts.set("controller:DSE4520MKII", [{ supplierId: "dse", n: 1050, line: "x" }]);
  const c3 = onRow(ctlRows({ "Deep Sea": [ctlRow("DSE4520 MKII", 45), ctlRow("DSE4520", 45, "amf", 0)] }), sup3, "Deep Sea DSE4520");
  assert.equal(c3.controller.model, "DSE4520 MKII");
  assert.equal(c3.controller.src.kind, "maker", "theo tờ hãng, không phải bộ NCC chào");
});

test("đồng bộ thương hiệu có bộ điều khiển: bộ cùng hãng động cơ trước; đòi đủ mọi bộ phận thì bỏ bộ hãng khác", () => {
  const f2 = new Map([...facts, ["controller:APM403", [{ supplierId: "rehlko-controls", n: 1002, line: "x" }]]]);
  const sup = [...SUP, { id: "rehlko-controls", role: "controller_maker" }];
  const ctl = ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)], Rehlko: [ctlRow("APM403", 90)] });
  const go = (sync, make = "Kohler") => composeConfigs({ rows: [row("KD27V12", make, "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl, sync, suppliers: sup, facts: f2 }).configs[0];
  assert.equal(go(null).controller.model, "DSE7320 MKII", "không đòi đồng bộ: thứ tự cũ");
  assert.equal(go({ need: 2, parts: ["engine", "alternator", "controller"] }).controller.model, "APM403", "động cơ Kohler: APM (Rehlko) trước");
  assert.equal(go({ need: 2, parts: ["engine", "alternator"] }).controller.model, "DSE7320 MKII", "đồng bộ không gồm bộ điều khiển: không đổi");
  // Đòi 3/3: bộ hãng khác không bao giờ đạt → bỏ; động cơ không có bộ cùng hãng thì không chọn, nêu lý do.
  const all3 = { need: 3, parts: ["engine", "alternator", "controller"] };
  assert.equal(go(all3).controller.model, "APM403");
  const none = go(all3, "Mitsubishi");
  assert.equal(none.controller, undefined);
  assert.match(none.composedWhy.controller, /DSE7320 MKII: hãng Deep Sea, HSMT đòi đồng bộ cả 3 bộ phận/);
});

test("thiết bị không phải bộ điều khiển tổ máy (màn hình từ xa, bộ lưới / chuyển nguồn…) không được chọn dù đủ chức năng", () => {
  const sheet = (n, title, rows = []) => ({ n, title, rows });
  const dse = { id: "dse", role: "controller_maker", specTables: [
    sheet(1031, "Datasheet: DSEGenset® | DSE8003 MKII | SPECIFICATIONS", ["| 7” COLOUR MULTI-SET REMOTE | OVERVIEW", "| DISPLAY | CONTINUOUS VOLTAGE RATING"]),
    sheet(1061, "Datasheet: dseGenset | dse8860 | ENVIRONMENTAL TESTING STANDARDS", ["| AUTO TRANSFER SWITCH & MAINS | EMC Generic Immunity Standard for the"]),
    sheet(1001, "Datasheet: | DSE7310 MKII Auto Start & DSE7320 MKII | Auto", ["| Used in conjunction with DSE remote displays", ...Array(8).fill("| KEY FEATURES"), "| Compatible with DSE8660 MKII Auto Transfer Switch & Mains"]),
  ] };
  const sup = [{ id: "a", controllers: [] }, dse];
  const f2 = new Map([["controller:DSE8003MKII", [{ supplierId: "dse", n: 1031, line: "x" }]], ["controller:DSE8860", [{ supplierId: "dse", n: 1061, line: "x" }]], ["controller:DSE7320MKII", [{ supplierId: "dse", n: 1001, line: "x" }]]]);
  assert.equal(ctlDeviceOf(f2, sup, "DSE8003 MKII"), "màn hình / phần mềm giám sát từ xa");
  assert.equal(ctlDeviceOf(f2, sup, "DSE8860"), "bộ điều khiển lưới / chuyển nguồn");
  assert.equal(ctlDeviceOf(f2, sup, "DSE7320 MKII"), null, "tờ bộ tổ máy nhắc thiết bị khác ở dòng sau (ngoài tên + 8 dòng đầu): vẫn là bộ tổ máy");
  const ctl = ctlRows({ "Deep Sea": [ctlRow("DSE8003 MKII", 80, null), ctlRow("DSE8860", 88, null), ctlRow("DSE7320 MKII", 73)] });
  const c = composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctl, suppliers: sup, facts: f2 }).configs[0];
  assert.equal(c.controller.model, "DSE7320 MKII");
  const only = composeConfigs({ rows: [row("RDC4-N1", "X", "a", 1)], need: NEED, makerList: MAKER, ctlRows: ctlRows({ "Deep Sea": [ctlRow("DSE8003 MKII", 80, null)] }), suppliers: sup, facts: f2 }).configs[0];
  assert.equal(only.controller, undefined);
  assert.match(only.composedWhy.controller, /DSE8003 MKII: màn hình \/ phần mềm giám sát từ xa, không phải bộ điều khiển tổ máy/);
});

test("'Internet/5G' (IB2600601812) đọc là internet qua 4G hoặc 5G, không đòi 5G", () => {
  assert.deepEqual(CM.subsOf("Điều khiển từ xa qua cổng Internet/5G").map((s) => s.k), ["4G/5G", "Internet"]);
  assert.deepEqual(CM.subsOf("4G/5G").map((s) => s.k), ["4G/5G"]);
  assert.deepEqual(CM.subsOf("Kết nối 5G").map((s) => s.k), ["5G"], "5G nêu riêng vẫn đòi 5G");
  assert.deepEqual(CM.subsOf("4G, Internet/5G").map((s) => s.k), ["4G", "Internet"], "4G nêu riêng: đã đủ cho phần 4G hoặc 5G");
  assert.deepEqual(hsmtCommNames("Chương V Yêu cầu kỹ thuật\nBộ điều khiển: giám sát từ xa qua Internet/5G, cổng RS485"), ["4G/5G", "Internet", "RS485"]);
  const sub = CM.SUBS.find((s) => s.k === "4G/5G");
  assert.ok(CM.ctlShows("| Remote communication | 4G LTE modem", sub));
  assert.ok(CM.ctlShows("| Remote communication | 5G router", sub));
  assert.equal(CM.ctlShows("| Remote communication | GSM modem", sub), null);
  // Một dòng ghi "không có 4G" chỉ thiếu 4G; thiếu cả 4G và 5G thì mới thiếu "4G hoặc 5G".
  assert.ok(CM.factShows({ line: "| 5G router", lacks: ["4G"] }, sub));
  assert.equal(CM.factShows({ line: "| 4G / 5G router", lacks: ["4G", "5G"] }, sub), null);
});
