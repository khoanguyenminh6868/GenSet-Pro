// Bộ điều khiển của cấu hình ghép phải đúng điều kiện HSMT (bdk-ghep-dieu-kien-hsmt, Khoa 11/12/2026 "Làm PR nháp"):
// loại (AMF), hãng / xuất xứ / model HSMT nêu, và đúng đời model NCC chào. Cùng lý do với đầu phát (altFillMakeOk): code chọn,
// check đặt lại (restoreComposed), agent không đổi được.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
import { test } from "node:test";
import assert from "node:assert/strict";
import { composeConfigs, altReqsOf, ctlNeedOf, ctlMakeOk } from "./config-bot.mjs";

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
  const sup = [{ id: "a", controllers: [{ model: "DSE7320", line: "Deep Sea DSE7320", src: [5] }] }, ...SUP.slice(1)];
  const c = pick(ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)] }), null, sup);
  assert.equal(c.controller.model, "DSE7320");
  assert.equal(c.controller.src.supplierId, "a");
  assert.match(c.composedWhy.controller, /chứng minh trên tờ DSE7320 MKII, cần hỏi đời/);
  assert.ok(c.gaps.some((g) => /NCC a ghi DSE7320, không ghi đời.*DSE7320 MKII/.test(g)));
  // Ghi đúng đời: không hỏi.
  const sup2 = [{ id: "a", controllers: [{ model: "DSE7320 MKII", line: "Deep Sea DSE7320 MKII", src: [5] }] }, ...SUP.slice(1)];
  const c2 = pick(ctlRows({ "Deep Sea": [ctlRow("DSE7320 MKII", 73)] }), null, sup2);
  assert.equal(c2.controller.model, "DSE7320 MKII");
  assert.ok(!c2.gaps.some((g) => /không ghi đời/.test(g)));
  // DSE4520 có tờ riêng (#1466 nạp tờ cũ, chỉ USB → không đủ): NCC ghi "DSE4520" không được tính là DSE4520 MKII đủ.
  const sup3 = [{ id: "a", controllers: [{ model: "DSE4520", line: "Deep Sea DSE4520", src: [5] }] }, ...SUP.slice(1)];
  facts.set("controller:DSE4520MKII", [{ supplierId: "dse", n: 1050, line: "x" }]);
  const c3 = pick(ctlRows({ "Deep Sea": [ctlRow("DSE4520 MKII", 45), ctlRow("DSE4520", 45, "amf", 0)] }), null, sup3);
  assert.equal(c3.controller.model, "DSE4520 MKII");
  assert.equal(c3.controller.src.kind, "maker", "theo tờ hãng, không phải bộ NCC chào");
});
