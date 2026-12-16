// ncc-5-bdk (Khoa 16/12/2026 "ok đổi thành 5 đi. Và cần chấm thêm điểm cho ncc có dòng ghi đúng bộ điều khiển"): mỗi cấu hình tối
// đa 5 NCC (trước 3); code xếp lại sau agent: NCC có DÒNG BẢNG (`line`) ghi đúng model BĐK của cấu hình lên trước, còn lại giữ thứ
// tự agent; NCC Tìm NCC (`fromFind`) vào cùng khoá như NCC khác (như trước); dòng không có trong CSDL (`unverified`) không được lên. check chạy lại
// ra y nguyên (lũy đẳng), rankConfigs gộp NCC của cấu hình bị bỏ cũng xếp theo cùng luật.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
delete process.env.GENBID_NAMED_SELLER;
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { check, rankConfigs, composeConfigs, ctlOnLine, orderCfgSuppliers, MAX_CFG_SUPPLIERS } from "./config-bot.mjs";
import { runsOf, readBundle, tmpDir } from "./fixtures/runs/regress.mjs";

const clone = (x) => JSON.parse(JSON.stringify(x));
const ids = (c) => c.suppliers.map((s) => s.supplierId);

test("tối đa 5 NCC một cấu hình", () => assert.equal(MAX_CFG_SUPPLIERS, 5));

test("ctlOnLine: dòng ghi đúng model BĐK (không tính đời MK), model khác thì không", () => {
  const dse = { model: "DSE7320 MKII", make: "Deep Sea" };
  assert.equal(ctlOnLine("| 100kVA | 6BT5.9-G2 | Stamford | DSE7320 |", dse), true);
  assert.equal(ctlOnLine("| 100kVA | 6BT5.9-G2 | Deepsea 7320 MKII |", { model: "DSE7320", make: "Deep Sea" }), true);
  assert.equal(ctlOnLine("| 100kVA | 6BT5.9-G2 | DSE6120 |", dse), false);
  assert.equal(ctlOnLine("| 100kVA | 6BT5.9-G2 | Stamford |", dse), false);
  // Tên chuỗi SmartGen "HGM6110N/6120N": mỗi mã sau dấu gạch chéo là một model.
  assert.equal(ctlOnLine("| 50kVA | SmartGen HGM6110N/6120N |", { model: "HGM6120N" }), true);
  assert.equal(ctlOnLine("| 50kVA | x |", null), false);
  assert.equal(ctlOnLine("", dse), false);
});

// Soát #1827 (điều phối 16/12/2026, `nghiem-thu/soat-1827-1828.tsv` nhánh dieu-phoi): dòng thật mà bản đầu (chuỗi con của dòng bỏ
// mọi ký tự không chữ-số) nhận nhầm. Chỉ tính model catalog.js đọc ra từ dòng, so khoá (bỏ đời MK): không chuỗi con, không ghép ô.
test("ctlOnLine: không chuỗi con, không ghép qua ranh giới ô (ca của soát #1827)", () => {
  const no = [
    ["HGM6120N", "| ● Controller | HGM6120NC"], // long-gen
    ["HGM6120N", "Generating Set Control System HGM6120NC"], // wintpower
    ["HGM6120N", "Fixed HGM6110CAN, HGM6120NC application diagram error;"], // smartgen
    ["HGM6120", "| Controller | SMARTGEN HGM6120N"], // genlitec: HGM6120 ≠ HGM6120N
    ["HGM6120", "| SCF-175 | 193 | 154 | 175 | 140 | 6BTAA5.9-G12 | SK-112-L | HGM6120N"], // sunkings
    ["HGM6110", "| Control Panel | Smartgen HGM6110N"], // koten
    ["TG350", "| 484GF | 484/605 | 3012TG | 3500*1406*2000 | 4500"], // huatai / xinzhengfa / changsong: ghép "TG" + "350" qua ô
    ["TG350", "| TG350B | 320 | 256 | 350 | 280 | 6M16G350/5 | 320 | 6L | Elec | TGI314S256 | 71.5 | 3100x1100x1850"], // tecgen
    ["TG350", "| TG350 kW: 350 Engine: Doosan, 18.3L, Turbocharged, Air Cooled V-10 Download Spec | TG350 | 350 |"], // taylor: tên tổ máy
    ["6110K", "| GPC138S6 | 110kW/138kVA"], // ghép "S6" + "110k" qua ô
    ["AMF25", "| E | 0 | 38 | 250 | B300 | 2115 | 2800 x 1310 x 1800 | C300 | 2780 | 3700 x 1400 x 2250 | 69 | QA250AMF25 | Q"], // cgm
    ["GC600", "| GC-600(S) | 600 | 480 | 550 | 440 | KTAA19-G5 | 151 | Electrical | 18.9 | ASG544E | 4800*1830*2500 | 5050"], // agestar: tên tổ máy
    ["GC350", "| GC-350(S) | 350 | 280 | 313 | 250 | NTA855-G1B | 94 | Electrical | 13 | ASG444D | 4300*1430*2160 | 3700"],
    ["InteliGen 500", "InteliGen 500 G2"], // comap: hai khoá theo đời (comap-tach-doi)
    ["DSE7320", "| 100kVA | DSE73200 |"],
  ];
  for (const [m, line] of no) assert.equal(ctlOnLine(line, { model: m }), false, `${m} ← ${line}`);
  const yes = [
    ["HGM6120N", "| SCF-175 | 193 | 154 | 175 | 140 | 6BTAA5.9-G12 | SK-112-L | HGM6120N"],
    ["HGM6120NC", "| ● Controller | HGM6120NC"],
    ["HGM6110N", "| Control Panel | Smartgen HGM6110N"],
    ["DSE7320 MKII", "| 100kVA | DSE7320 |"],
  ];
  for (const [m, line] of yes) assert.equal(ctlOnLine(line, { model: m }), true, `${m} ← ${line}`);
});

test("orderCfgSuppliers: dòng ghi BĐK trước, rồi các khoá cũ (chào BĐK, dòng có trong CSDL, NCC dòng tổ máy, đầu phát), rồi thứ tự agent", () => {
  const ctl = { model: "DSE7320 MKII" };
  const s = (id, line, x = {}) => ({ supplierId: id, n: 1, line, ...x });
  // a: chào BĐK theo trang (hasController) nhưng dòng không ghi → sau b / d (dòng ghi); u: dòng ghi nhưng không có trong CSDL → không lên.
  const c = { controller: ctl, genset: { src: { supplierId: "g" } }, suppliers: [s("a", "| E | x |", { hasController: true }), s("f", "| E | DSE7320 |", { fromFind: true }), s("b", "| E | DSE7320 MKII |"), s("u", "| E | DSE7320 |", { unverified: true }), s("c", "| E | y |"), s("g", "| E | z |"), s("h", "| E | w |", { hasAlternator: true }), s("d", "| E | DSE 7320 |")] };
  assert.deepEqual(orderCfgSuppliers(c).map((x) => x.supplierId), ["f", "b", "d", "a", "g", "h", "c", "u"]);
  // Lũy đẳng: xếp lại lần hai không đổi.
  const once = { ...c, suppliers: orderCfgSuppliers(c) };
  assert.deepEqual(orderCfgSuppliers(once), once.suppliers);
  // Cấu hình không BĐK: chỉ các khoá cũ.
  assert.deepEqual(orderCfgSuppliers({ ...c, controller: undefined }).map((x) => x.supplierId), ["a", "g", "h", "f", "b", "c", "d", "u"]);
});

// Lượt thật IB2600601812 (fixture hồi quy): cấu hình #1 6BT5.9-G2 + Smartgen 6120, dòng của eastern-lion-fuan [108] ghi bộ điều khiển.
const run = runsOf("config").find((r) => r.tender === "IB2600601812");
function withRun(fn) {
  const b = readBundle(run.input), dir = tmpDir(run.tender);
  try {
    for (const [f, text] of Object.entries(b.sources || {})) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), text); }
    const go = (result) => { const o = check(clone(result), { hsmtText: b.hsmtText, suppliers: b.suppliers, readWeb: () => null, origin: b.meta.origin, basis: b.meta.basis, sized: !!b.meta.sized, sourcesDir: dir }); rankConfigs(o.result); return { result: clone(o.result), problems: o.problems }; };
    return fn(go, b);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test("check: NCC có dòng ghi BĐK lên đầu dù agent xếp cuối; giữ tối đa 5; lũy đẳng", () => withRun((go, b) => {
  const input = clone(b.result), c0 = input.configs.find((c) => c.rank === 1);
  assert.deepEqual(ids(c0), ["eastern-lion-fuan", "uleengen", "aosif"]);
  assert.equal(ctlOnLine(c0.suppliers[0].line, c0.controller), true);
  assert.ok(!c0.suppliers.slice(1).some((s) => ctlOnLine(s.line, c0.controller)));
  // Agent xếp NCC có dòng ghi BĐK cuối, thêm 3 NCC khác của lượt (dòng không có trong bảng của họ → unverified, vẫn giữ, không lên):
  // 6 NCC → code giữ 5.
  const extra = ["fdk-energy", "jet-power", "westinpower"].map((id) => ({ supplierId: id, n: 1, line: `| 6BT5.9-G2 | ${c0.controller.model} |`, why: "x" }));
  c0.suppliers = [c0.suppliers[1], c0.suppliers[2], c0.suppliers[0], ...extra];
  const one = go(input), c1 = one.result.configs.find((c) => c.engine.model === c0.engine.model);
  assert.deepEqual(ids(c1), ["eastern-lion-fuan", "uleengen", "aosif", "fdk-energy", "jet-power"]);
  assert.ok(c1.suppliers.slice(3).every((s) => s.unverified));
  // Lỗi dòng chỉ ghi cho NCC được giữ (westinpower bị cắt thì không có dòng lỗi).
  assert.ok(one.problems.some((p) => p.includes("jet-power")));
  assert.ok(!one.problems.some((p) => p.includes("westinpower") && /dòng/.test(p)));
  const two = go(one.result), three = go(two.result);
  assert.deepEqual(two.result, one.result);
  assert.deepEqual(three.result, one.result);
}));

test("check: cấu hình không có NCC nào có dòng ghi BĐK thì thứ tự như luật cũ (các khoá cũ, rồi thứ tự agent)", () => withRun((go, b) => {
  const input = clone(b.result), c0 = input.configs.find((c) => c.rank === 2);
  assert.ok(!c0.suppliers.some((s) => ctlOnLine(s.line, c0.controller)));
  c0.suppliers.reverse();
  const agent = ids(c0);
  const out = go(input).result.configs.find((c) => c.engine.model === c0.engine.model);
  const old = (s) => [!s.unverified && s.hasController ? 0 : 1, s.unverified ? 1 : 0, out.genset?.src?.supplierId === s.supplierId ? 0 : 1, s.hasAlternator ? 0 : 1, agent.indexOf(s.supplierId)];
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  assert.deepEqual(ids(out), [...out.suppliers].sort((x, y) => cmp(old(x), old(y))).map((s) => s.supplierId));
}));

test("rankConfigs: NCC gộp từ cấu hình trùng được xếp theo cùng luật (dòng ghi BĐK lên trước), tối đa 5", () => {
  const ctl = { model: "DSE7320 MKII", make: "Deep Sea" };
  const s = (id, line) => ({ supplierId: id, n: 1, line });
  const base = (rank, sups) => ({ rank, engine: { model: "6BT5.9-G2", make: "Cummins" }, alternator: { model: "UCI274C" }, controller: clone(ctl), suppliers: sups, checks: [] });
  const result = { configs: [base(1, [s("a", "| x |"), s("b", "| y |")]), base(2, [s("c", "| DSE7320 |"), s("d", "| z |"), s("e", "| w |"), s("f", "| v |")])], requirements: [] };
  rankConfigs(result);
  assert.equal(result.configs.length, 1);
  assert.deepEqual(ids(result.configs[0]), ["c", "a", "b", "d", "e"]);
});

test("composeConfigs: cấu hình ghép kèm tới 5 NCC có dòng động cơ (trước 3)", () => {
  const row = (sid, n) => ({ e: { key: "QSB5-G3", model: "QSB5-G3", make: "Cummins" }, u: { supplierId: sid, n, line: `| QSB5-G3 | ${n} |` }, a: null, ruled: [], score: 100 });
  const MAKER = [{ model: "ECP32 2L4 C", make: "Mecc Alte", supplierId: "mecc-alte", n: 1009, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];
  const sups = ["a", "b", "c", "d", "e", "f", "g"];
  const r = composeConfigs({ rows: sups.map((id, i) => row(id, 101 + i)), top: [], need: { kva: 80, hz: 50, volts: [400] }, makerList: MAKER, ctlRows: null, suppliers: sups.map((id) => ({ id, controllers: [] })), facts: new Map() });
  assert.equal(r.configs.length, 1);
  assert.deepEqual(ids(r.configs[0]), ["a", "b", "c", "d", "e"]);
});
