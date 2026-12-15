// Thứ tự chọn bộ điều khiển của cấu hình ghép (thu-tu-bdk-ghep, Khoa 13/12/2026 "ok đồng ý", qua điều phối; thay luật 09/12 "NCC bán
// chính động cơ chào thì giữ"): trong các bộ qua mọi điều kiện cứng, bộ datasheet chứng minh NHIỀU chức năng HSMT nêu nhất trước; ngang
// nhau mới tới bộ NCC chào cho máy này, rồi "thấp nhất đủ"; bộ hoà đồng bộ khi HSMT không đòi hoà xếp sau. NCC chào đúng máy bộ khác
// thì cấu hình ghi "NCC X chào Y cho máy này (không chọn: …)". Và noteDropped ghi lý do thật khi code bỏ một cấu hình.
// Ca thật IB2600603983 (lượt 12/12/2026 14:42Z): Baudouin 6M31G825/5 + LSA 49.3 M8 + DSE7420 (câu máy khác của voltgent [101]) bị cắt
// khỏi 8 theo điểm, ghi chú nói sai "trùng cấu hình khác hoặc vượt số cấu hình mỗi hãng động cơ". Dữ liệu NCC thật của suppliers/cn;
// yêu cầu HSMT viết lại bằng lời của test (không chép HSMT), mức đầu phát / BĐK đóng băng từ prep của gói.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
process.env.GENBID_COMPOSED = "1";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as CB from "./config-bot.mjs";

const CAT = globalThis.GenbidCatalog;
const rec = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const SOURCES = fileURLToPath(new URL("./sources", import.meta.url));

// Yêu cầu bộ điều khiển của gói, viết lại: AMF, 7 chức năng truyền thông, các bảo vệ / đo / hiển thị.
const HSMT = [
  "Chương V. Yêu cầu kỹ thuật",
  "Công suất liên tục (Prime) 700 kVA, tần số 50 Hz, điện áp 380/400 V, 3 pha",
  "Bộ điều khiển tự động khởi động khi mất điện lưới, điều khiển ATS",
  "Bộ điều khiển có cổng truyền thông RS485, RS232, USB, Ethernet; giám sát từ xa qua 4G và Internet; kết nối BMS",
  "Bảo vệ quá tải, ngắn mạch, áp lực dầu thấp, nhiệt độ nước cao, vượt tốc, dừng khẩn, điện áp accu, lỗi sạc",
  "Hiển thị điện áp, dòng điện, tần số, công suất, hệ số công suất, giờ vận hành, mức nhiên liệu trên màn hình; lưu sự kiện",
  "Chế độ làm việc Auto / Manual; kết nối ECU động cơ",
].join("\n");
// prep IB2600603983 (cây ten-bdk-dung-may, 13/12/2026): mức đầu phát và điều kiện BĐK HSMT nêu (xuất xứ hãng G7 / EU).
const NEED = { kva: 750, from: [{ kva: 750, what: "đầu phát" }], hz: 50, volts: [380, 400], ins: "H", exc: [], sc: true, vreg: 0.5, makes: [], equivalent: false, origin: { grp: "g7eu", basis: "brand" }, site: null, model: "", modelText: "", phase: 3 };
const CTL_NEED = { makes: [], models: [], equivalent: false, origin: { grp: "g7eu", basis: "brand" } };
const IDS = ["voltgent", "weichai-power", "weichai-heavy-machinery", "acepow-fuan", "deep-sea-electronics", "comap", "smartgen", "leroy-somer-fuzhou"];

test("IB2600603983: bản ghép 6M31G825/5 + LSA 49.3 M8 + DSE7320 MKII (tờ hãng, chứng minh nhiều chức năng nhất); voltgent chào DSE6120 cho VB825-5 thì ghi kèm lý do", () => {
  const sups = IDS.filter((id) => fs.existsSync(new URL(`./cn/${id}.json`, import.meta.url))).map(rec);
  const cat = CAT.build(sups), facts = CB.modelFacts(cat, sups), cap = { value: 700, unit: "kVA" };
  const alt = CB.makerAltsOf(sups, [{ item: "Đầu phát", requirement: "Công suất đầu phát liên tục ≥ 750 kVA, 380/400 V, 50 Hz, cấp cách điện H", part: "alternator" }], { cap, hsmtText: HSMT, sourcesDir: SOURCES });
  const compose = { need: NEED, makerList: alt.list || [], RT: CB.sourceRatings(sups), engineUses: new Map(cat.engines.map((e) => [e.key, e.uses || []])), ctlNeed: CTL_NEED, sync: null };
  const md = CB.catalogMd(cat, cap, CB.hintsOf(HSMT), { suppliers: sups, origin: "all", cn: CB.cnSuppliers(sups), hsmtText: HSMT, facts, compose });
  const g = md.composed.configs.find((c) => c.engine.model === "6M31G825/5");
  assert.ok(g, md.composed.configs.map((c) => `${c.engine.model} + ${c.controller?.model}`).join("; "));
  assert.equal(g.alternator.model, "LSA 49.3 M8");
  assert.equal(g.controller.model, "DSE7320 MKII");
  assert.equal(g.controller.src.kind, "maker");
  assert.ok(!md.composed.configs.some((c) => /DSE7420/.test(c.controller?.model || "")), "DSE7420 của voltgent [101] là câu về máy Perkins khác, không chào cho VB825-5");
  // DSE7320 MKII chứng minh nhiều chức năng hơn DSE7420 MKII (tờ không có manual).
  assert.match(g.composedWhy.controller, /datasheet chứng minh (\d+)\/(\d+) chức năng bộ điều khiển khác HSMT nêu/);
  assert.match(g.composedWhy.controller, /NCC voltgent chào DSE6120 cho máy này \(không chọn: đạt \d\/7 chức năng truyền thông HSMT nêu\)/);
  assert.ok(g.gaps.some((x) => /^Bộ điều khiển: NCC voltgent chào DSE6120 cho máy này .*; code chọn DSE7320 MKII\.$/.test(x)), g.gaps.join(" | "));
  // Soát #1584 N3: câu "NCC X có dùng …" / gap "có lắp cho tổ máy này không" chỉ hỏi NCC CỦA cấu hình (acepow-fuan không có dòng 6M31G825/5).
  for (const c of md.composed.configs) {
    const own = new Set(c.suppliers.map((s) => s.supplierId));
    for (const t of [c.composedWhy.controller, ...c.gaps]) for (const [, id] of t.matchAll(/NCC (\S+) có dùng/g)) assert.ok(own.has(id), `${c.engine.model}: hỏi ${id} ngoài NCC của cấu hình ${[...own].join(", ")}`);
  }
});

// ---------- thứ tự trong composeConfigs (bảng ctlRows giả) ----------
const row = (key, make, sid, n, line) => ({ e: { key, model: key, make }, u: { supplierId: sid, n, line: line || `| ${key} | ${n} |` }, a: null, ruled: [], score: 100 });
const MAKER = [{ model: "ECP32 2L4 C", make: "Mecc Alte", supplierId: "mecc-alte", n: 1009, url: "u", lines: ["l"], kva: 90, label: "H 40 °C", options: [] }];
const NEED80 = { kva: 80, hz: 50, volts: [400] };
const fn = (total, unclear) => ({ total, unclear: Array.from({ length: unclear }, (_, i) => `f${i}`) });
const ctlRows = (rows, need = null) => ({ names: ["RS485"], need, byMake: new Map([["Deep Sea", { rows: rows.map((r) => ({ met: 1, total: 1, modules: [], unclear: [], kind: "amf", ...r })), pick: null }]]) });
const factsOf = (...models) => new Map(models.map((m, i) => [`controller:${CAT.keyOf(m)}`, [{ supplierId: "dse", n: 1001 + i, line: "x" }]]));
const SUPS = (offer) => [{ id: "a", controllers: offer ? [{ brand: "Deep Sea", model: offer, line: `Deep Sea ${offer}`, src: [1] }] : [] }, { id: "dse", role: "controller_maker" }];
const compose1 = (ctl, offer, facts) => CB.composeConfigs({ rows: [row("E1", "X", "a", 1, offer ? `| E1 | 1 | Deep Sea ${offer} |` : null)], need: NEED80, makerList: MAKER, ctlRows: ctl, suppliers: SUPS(offer), facts }).configs[0];

test("soát #1584 N3: NCC của lượt không có dòng của động cơ không bị hỏi 'có lắp cho tổ máy này không'", () => {
  const sups = [{ id: "a", controllers: [] }, { id: "b", controllers: [{ brand: "Deep Sea", model: "DSE7320", line: "Deep Sea DSE7320 for all gensets of the world", src: [9] }] }, { id: "dse", role: "controller_maker" }];
  const both = CB.composeConfigs({ rows: [row("E1", "X", "a", 1), row("E2", "Y", "b", 9)], need: NEED80, makerList: MAKER, ctlRows: ctlRows([{ model: "DSE7320 MKII", fn: fn(5, 0) }]), suppliers: sups, facts: factsOf("DSE7320 MKII") }).configs;
  const g = both.find((c) => c.engine.model === "E1");
  assert.equal(g.controller.model, "DSE7320 MKII");
  assert.doesNotMatch(g.composedWhy.controller, /NCC b/);
  assert.ok(!g.gaps.some((x) => /NCC b/.test(x)), g.gaps.join(" | "));
  // NCC b có dòng E2 thì vẫn được hỏi trên cấu hình E2 (của chính nó).
  const g2 = both.find((c) => c.engine.model === "E2");
  if (g2) assert.match(g2.composedWhy.controller, /NCC b có dùng DSE7320/);
});

test("thứ tự: bộ chứng minh nhiều chức năng hơn thắng bộ NCC chào trên dòng; NCC chào bộ khác thì ghi kèm lý do", () => {
  const ctl = ctlRows([{ model: "DSE7320 MKII", step: 73, fn: fn(22, 1) }, { model: "DSE7420 MKII", step: 74, fn: fn(22, 11) }]);
  const g = compose1(ctl, "DSE7420 MKII", factsOf("DSE7320 MKII", "DSE7420 MKII"));
  assert.equal(g.controller.model, "DSE7320 MKII");
  assert.equal(g.controller.src.kind, "maker");
  assert.match(g.composedWhy.controller, /datasheet chứng minh 21\/22 chức năng bộ điều khiển khác HSMT nêu \(chưa rõ: f0\)/);
  assert.match(g.composedWhy.controller, /NCC a chào DSE7420 MKII cho máy này \(không chọn: datasheet DSE7420 MKII chứng minh 11\/22 chức năng bộ điều khiển khác HSMT nêu, DSE7320 MKII 21\/22\)$/);
  assert.ok(g.gaps.includes("Bộ điều khiển: NCC a chào DSE7420 MKII cho máy này (không chọn: datasheet DSE7420 MKII chứng minh 11/22 chức năng bộ điều khiển khác HSMT nêu, DSE7320 MKII 21/22); code chọn DSE7320 MKII."));
});

test("thứ tự: ngang số chức năng thì bộ NCC chào cho máy này trước bộ thấp nhất đủ", () => {
  const ctl = ctlRows([{ model: "DSE7320 MKII", step: 73, fn: fn(22, 2) }, { model: "DSE7420 MKII", step: 74, fn: fn(22, 2) }]);
  const g = compose1(ctl, "DSE7420 MKII", factsOf("DSE7320 MKII", "DSE7420 MKII"));
  assert.equal(g.controller.model, "DSE7420 MKII");
  assert.equal(g.controller.src.kind, "controller");
  assert.match(g.composedWhy.controller, /^NCC a chào cho máy này; đủ 1 chức năng truyền thông HSMT nêu; datasheet chứng minh 20\/22/);
  // Không NCC nào chào: bộ thấp nhất đủ (bậc 73).
  assert.equal(compose1(ctl, null, factsOf("DSE7320 MKII", "DSE7420 MKII")).controller.model, "DSE7320 MKII");
});

test("thứ tự: bộ hoà đồng bộ khi HSMT không đòi hoà xếp sau dù chứng minh nhiều hơn; HSMT đòi hoà thì như mọi bộ", () => {
  const rows = [{ model: "DSE7320 MKII", step: 73, fn: fn(22, 3) }, { model: "DSE8610 MKII", step: 86, kind: "sync", fn: fn(22, 0) }];
  const g = compose1(ctlRows(rows), "DSE8610 MKII", factsOf("DSE7320 MKII", "DSE8610 MKII"));
  assert.equal(g.controller.model, "DSE7320 MKII");
  assert.match(g.composedWhy.controller, /NCC a chào DSE8610 MKII cho máy này \(không chọn: bộ hoà đồng bộ, HSMT không đòi hoà\)/);
  // HSMT đòi hoà: lowestCtlRows chỉ để lại bộ hoà; trong đó bộ chứng minh nhiều hơn trước.
  const s = ctlRows([{ model: "DSE8610 MKII", step: 86, kind: "sync", fn: fn(22, 4) }, { model: "DSE8620 MKII", step: 87, kind: "sync", fn: fn(22, 1) }], "sync");
  assert.equal(compose1(s, null, factsOf("DSE8610 MKII", "DSE8620 MKII")).controller.model, "DSE8620 MKII");
});

test("ctlFuncsNamed: chức năng ngoài nhóm truyền thông; 'đồng bộ' chỉ khi HSMT đòi hoà", () => {
  const named = CB.ctlFuncsNamed(HSMT).map((w) => w.label);
  assert.ok(named.includes("quá tải") && named.includes("mất điện lưới") && named.includes("giờ vận hành"), named.join(", "));
  assert.ok(!named.some((l) => /rs485|usb|ethernet|bms/i.test(l)), "nhóm truyền thông chấm riêng cùng mô-đun");
  assert.ok(!CB.ctlFuncsNamed(`${HSMT}\nTổ máy đồng bộ thương hiệu động cơ, đầu phát`).some((w) => w.label === "đồng bộ"));
  assert.ok(CB.ctlFuncsNamed(`${HSMT}\nBộ điều khiển hòa đồng bộ, chạy song song 2 máy`).some((w) => /đồng bộ/.test(w.label)));
  assert.deepEqual(CB.ctlProofOf([{ line: "Overload alarm" }, { line: "Short circuit protection" }], CB.ctlFuncsNamed(HSMT).slice(0, 3)), { total: 3, unclear: ["áp lực dầu"] });
});

// Điểm (scoreOf) đóng băng của lượt 12/12/2026 14:42Z: 8 cấu hình giữ lại 15–17 "chưa rõ" động cơ + BĐK; bản Baudouin với DSE7420
// ước ~31, với DSE7320 MKII ~13 (điều phối, dữ liệu agent của lượt).
const SCORES = [["Perkins", "2806A-E18TTAG5", 15, 6], ["FPT", "V20 TE2", 15, 7], ["Mitsubishi", "S6R2-PTAA-C", 15, 8], ["Scania", "DC16 072A 02-16", 17, 7], ["Volvo Penta", "TWD1645GE-B", 17, 8], ["Scania", "DC16 072A 02-13", 17, 8], ["MTU", "12V2000G63", 17, 8], ["Cummins", "QSK19-G33", 17, 10]];
const checks = (core, other) => [...Array.from({ length: core }, (_, i) => ({ item: `BĐK ${i}`, part: "controller", level: "core", status: "unclear" })), ...Array.from({ length: other }, (_, i) => ({ item: `Đầu phát ${i}`, part: "alternator", level: "core", status: "unclear" }))];
const cfgOf = ([make, model, core, other], i, extra = {}) => ({ rank: i + 1, engine: { make, model }, alternator: { model: "LSA 49.3 M8" }, controller: { model: "DSE7320 MKII" }, suppliers: [{ supplierId: `s${i}` }], checks: checks(core, other), ...extra });
const baudouin = (ctl, core) => cfgOf(["Baudouin", "6M31G825/5", core, 7], 8, { composed: true, composedId: "G3", controller: { model: ctl, src: { kind: "maker" } } });

// Đây là điểm ƯỚC của điều phối (chỉ "chưa rõ"); thứ hạng thật do agent chấm: phiên soát #1584 chạy lại ra hạng 3 vì kích thước tổ
// máy rộng 2130 > 2000 mm "không đạt". Test chỉ khoá luật xếp (rankConfigs theo scoreOf), không khoá hạng thật của gói.
test("IB2600603983 (điểm ước): với DSE7320 MKII (~13 chưa rõ, 0 không đạt) bản Baudouin đứng hạng 1; thêm một 'không đạt' thì bị bỏ (bo-khong-dat, Khoa 13/12/2026)", () => {
  const result = { requirements: [], configs: [...SCORES.map((s, i) => cfgOf(s, i)), baudouin("DSE7320 MKII", 13)] };
  CB.rankConfigs(result);
  assert.equal(result.configs[0].engine.model, "6M31G825/5");
  assert.equal(result.configs.length, 8);
  const b = baudouin("DSE7320 MKII", 13);
  b.checks.push({ item: "Kích thước tổ máy", part: "genset", level: "core", status: "not_met" });
  const r2 = { requirements: [], configs: [...SCORES.slice(0, 2).map((s, i) => cfgOf(s, i)), b] };
  CB.rankConfigs(r2);
  assert.equal(r2.configs.length, 2);
  assert.ok(!r2.configs.some((c) => c.engine.model === "6M31G825/5"));
  assert.equal(r2.dropped[0].fails[0].item, "Kích thước tổ máy");
});

test("noteDropped: cấu hình ra ngoài 8 theo điểm ghi số không đạt / chưa rõ của nó và của cấu hình thứ 8 (không còn câu mặc định gộp)", () => {
  const configs = [...SCORES.map((s, i) => cfgOf(s, i)), baudouin("DSE7420", 31)];
  const given = configs.map((c) => ({ rank: c.rank, key: CB.cfgKey(c), name: CB.cfgName(c) }));
  const result = { requirements: [], configs, notes: [] };
  CB.rankConfigs(result);
  CB.noteDropped(given, result, []);
  assert.ok(!result.configs.some((c) => c.engine.model === "6M31G825/5"));
  assert.deepEqual(result.notes.filter((n) => /Code đã bỏ/.test(n)), ["Code đã bỏ cấu hình Baudouin 6M31G825/5 agent đề xuất: ngoài 8 cấu hình theo điểm: 0 không đạt, 38 chưa rõ; cấu hình thứ 8 giữ lại, Cummins QSK19-G33: 0 không đạt, 27 chưa rõ."]);
  assert.ok(!result.notes.some((n) => /trùng cấu hình khác hoặc vượt số cấu hình mỗi hãng/.test(n)));
});

test("noteDropped: trùng bộ phận (gộp NCC) và vượt trần hãng ghi đúng lý do của từng ca", () => {
  // Hai bản cùng động cơ + đầu phát + BĐK: bản sau gộp NCC vào bản trước.
  const a = cfgOf(["Cummins", "KTAA19-G6A", 5, 0], 0), b = cfgOf(["Cummins", "KTAA19-G6A", 6, 0], 1, { alternator: { model: "LSA 49.3 M8" }, genset: { model: "X750" } });
  // Cummins: trần 1 cấu hình mỗi hãng (cờ ghép: trần mềm, không có cấu hình nào thay chỗ thì vẫn giữ; ở đây danh sách đủ 8 → bỏ).
  const fill = SCORES.slice(0, 7).map((s, i) => cfgOf(s, i + 2));
  const c2 = cfgOf(["Cummins", "QSK19-G33", 20, 0], 9);
  const configs = [a, b, ...fill, c2];
  const given = configs.map((c) => ({ rank: c.rank, key: CB.cfgKey(c), name: CB.cfgName(c) }));
  const result = { requirements: [], configs, notes: [] };
  CB.rankConfigs(result);
  CB.noteDropped(given, result, []);
  const notes = result.notes.filter((n) => /Code đã bỏ/.test(n));
  assert.ok(notes.some((n) => /Cummins X750 agent đề xuất: trùng động cơ \+ đầu phát \+ bộ điều khiển với Cummins KTAA19-G6A: NCC gộp vào cấu hình đó\.$/.test(n)), notes.join("\n"));
  assert.ok(notes.some((n) => /Cummins QSK19-G33 agent đề xuất: vượt trần 1 cấu hình mỗi hãng động cơ Cummins \(0 không đạt, 20 chưa rõ\); cấu hình sẽ thay chỗ, .*không có thêm "không đạt"\.$/.test(n)), notes.join("\n"));
});
