// Tên bộ điều khiển + "NCC chào" đúng máy (ten-bdk-dung-may, Khoa 13/12/2026, áp mọi gói; ctl-offer.mjs):
// (1) tên chính là model có datasheet hãng chứng minh (DSE7320 MKII), chữ NCC ghi xuống dòng phụ ("NCC X ghi DSE7320, cần hỏi
// đời"); model NCC ghi có tờ riêng của đúng đời (DSE4520) thì giữ. (2) chỉ "NCC chào" khi dòng / trang của ĐÚNG máy (hoặc câu cho
// cả dãy) ghi bộ điều khiển; câu về máy khác / câu chung: "NCC X có dùng …, chưa rõ cho máy này, cần hỏi".
// Ca thật IB2600603983 (configmatch 2026-12-12T14:55:24Z), dòng nguyên văn của suppliers/cn + suppliers/sources.
process.env.GENBID_STD_ENGINE = "0";
process.env.GENBID_STD_CTL = "0";
process.env.GENBID_COMPOSED = "1";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import * as CB from "./config-bot.mjs";
import * as CO from "./ctl-offer.mjs";

const CAT = globalThis.GenbidCatalog;
const rec = (id) => JSON.parse(fs.readFileSync(new URL(`./cn/${id}.json`, import.meta.url), "utf8"));
const IDS = ["generatordieselchina", "fudiankang-hunan", "kaihua-genset", "rise-power", "deep-sea-electronics"];
const sups = IDS.map(rec);
const built = CAT.build(sups), sup = new Map(sups.map((s) => [s.id, s]));
const idx = CO.ctlOfferIndex({ built, sup, sourcesDir: fileURLToPath(new URL("./sources", import.meta.url)) });
const useOf = (id, engine, pred = () => true) => built.engines.find((e) => e.key === CAT.keyOf(engine)).uses.find((u) => u.supplierId === id && pred(u));
const kindOf = (id, engine, model, pred) => { const u = useOf(id, engine, pred); return idx.forRow({ ...u, engineKey: CAT.keyOf(engine) }).find((x) => x.entry.model === model)?.kind; };

const GDC = "| R-P750D5/S | 660 / 825 | 600 / 750 | 2806A-E18TTAG5 | 113.0 / 150.7 | Details →";
const GDC101 = "This model is rated 2000 kW Prime / 2200 kW Standby at 50Hz (1500 rpm), with a Stamford / Leroy-Somer alternator and DSE7320 controller. Key differences below.";

test("phân loại: máy khác (generatordieselchina [101] MTU), trang riêng (fudiankang [2009]), câu chung (kaihua [3002], rise-power [3001])", () => {
  // Cấu hình 1: dòng của gói [125] không ghi bộ điều khiển; câu [101] là của máy MTU R-MYC2500D5/S (trang một máy khác).
  assert.equal(kindOf("generatordieselchina", "2806A-E18TTAG5", "DSE7320", (u) => u.n === 125), "other");
  // Cấu hình 3: trang riêng của FDK-M825/H1 [2009] ghi "Control System: DSE7320" (mục hồ sơ chỉ ghi nguồn [2001]).
  assert.equal(kindOf("fudiankang-hunan", "S6R2-PTAA-C", "DSE7320", (u) => u.n === 2009), "page");
  // … còn trang của máy khác [2001] (FDK-CC1500/H1) với dòng S6R2 thì không: tờ [2009] mới là của máy này.
  assert.equal(idx.classify({ supplierId: "fudiankang-hunan", n: 2001, line: "Engine Model: Cummins KTA50-G8", engineKey: "KTA50G8" }, rec("fudiankang-hunan").controllers[0]).kind, "page");
  // Cấu hình 6, 7: câu ở trang bộ điều khiển (danh sách / giới thiệu).
  assert.equal(kindOf("kaihua-genset", "DC16 072A 02-13", "DSE7320", (u) => u.n === 114), "general");
  assert.equal(kindOf("rise-power", "12V2000G63", "DSE7320", (u) => u.n === 118), "general");
  // Câu "All models … each with … DSE7320 controller" trên trang nhiều máy [102] là của cả dãy chứa máy đó.
  const u102 = built.engines.flatMap((e) => e.uses.map((u) => ({ u, e }))).find((x) => x.u.supplierId === "generatordieselchina" && x.u.n === 102);
  if (u102 && idx.machinesOf("generatordieselchina", 102).size > 1) assert.equal(idx.forRow({ ...u102.u, engineKey: u102.e.key }).find((x) => x.entry.model === "DSE7320")?.kind, "range");
});

test("candidates: điểm y main (mọi mục hồ sơ); chữ lý do 'có dùng, chưa rõ cho máy này' cho câu máy khác / câu chung, 'trang của máy này' cho trang riêng", () => {
  const cap = { value: 750, unit: "kVA" }, hints = CB.hintsOf("Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz\nCông suất liên tục (Prime) 750 kVA");
  const r = CB.candidates(built, cap, hints, { suppliers: sups, max: 200, makeCap: 0 });
  const g = r.all.find((x) => x.u.supplierId === "generatordieselchina" && x.u.line === GDC);
  assert.ok(g, "dòng R-P750D5/S");
  assert.ok(g.why.some((w) => /^NCC có dùng .*Deep Sea DSE7320.*, chưa rõ cho máy này$/.test(w)), g.why.join("; "));
  assert.ok(!g.why.some((w) => /trang của máy này ghi/.test(w)));
  // Điểm: +40 datasheet vẫn tính trên mọi mục hồ sơ như main (điều phối 13/12/2026: không đổi điểm ứng viên).
  assert.ok(g.why.includes("bộ điều khiển có datasheet hãng"));
  const f = r.all.find((x) => x.u.supplierId === "fudiankang-hunan" && x.u.n === 2009);
  assert.ok(f && f.why.some((w) => /^trang của máy này ghi bộ điều khiển Deep Sea DSE7320/.test(w)), f?.why.join("; "));
  assert.ok(f.why.includes("bộ điều khiển có datasheet hãng"), "DSE7320 → tờ DSE7320 MKII (đời khác) vẫn có datasheet như trước");
});

const HSMT = "Chương V. Yêu cầu kỹ thuật\nTần số 50 Hz\nCông suất liên tục (Prime) 750 kVA\nBộ điều khiển có chức năng AMF (tự động khi mất điện lưới)";
const cfg = (engine, s, controller) => ({ rank: 1, engine: { model: engine, src: { kind: "catalog", supplierId: s.supplierId, n: s.n, line: s.line } }, controller, suppliers: [s], checks: [] });
const run = (configs) => { const o = CB.check({ requirements: [], configs }, { hsmtText: HSMT, suppliers: sups, readWeb: () => null, origin: "all" }); CB.rankConfigs(o.result); return o.result; };

test("cấu hình 1 (generatordieselchina): không tính là chào, tên DSE7320 MKII + dòng phụ, RFQ hỏi lắp cho máy này và hỏi đời", () => {
  const r = run([cfg("2806A-E18TTAG5", { supplierId: "generatordieselchina", n: 125, line: GDC }, { model: "DSE7320", make: "Deep Sea", src: { kind: "controller", supplierId: "generatordieselchina", n: 101, line: GDC101 } })]);
  const c = r.configs[0];
  assert.equal(c.controller.model, "DSE7320 MKII");
  assert.deepEqual(c.controller.asked, { model: "DSE7320", by: ["generatordieselchina"], gen: true, note: "NCC generatordieselchina ghi DSE7320, cần hỏi đời" });
  assert.deepEqual(c.controller.used, { by: "generatordieselchina", kind: "other", label: "NCC generatordieselchina có dùng DSE7320, chưa rõ cho máy này, cần hỏi" });
  assert.equal(c.suppliers[0].hasController, false);
  assert.equal(c.suppliers[0].ctlUse, "other");
  assert.ok(c.rfq.some((q) => q.item === "Bộ điều khiển DSE7320 MKII" && /lắp cho tổ máy này/.test(q.ask)));
  assert.ok(c.rfq.some((q) => q.item === "Đời bộ điều khiển DSE7320 MKII" && /NCC ghi DSE7320/.test(q.ask)));
  assert.equal(CB.wholeSupplier(c), false, "câu máy khác không là NCC chào trọn bộ");
  // Lũy đẳng: chạy lại check trên kết quả đã đặt tên.
  const again = run(JSON.parse(JSON.stringify(r.configs))).configs[0];
  assert.equal(JSON.stringify(again.controller), JSON.stringify(c.controller));
  assert.equal(JSON.stringify(again.suppliers), JSON.stringify(c.suppliers));
});

test("cấu hình 3 (fudiankang FDK-M825/H1 [2009]): đúng máy, tính là chào; tên DSE7320 MKII + dòng phụ", () => {
  const s = { supplierId: "fudiankang-hunan", n: 2009, line: "FDK Genset Model: FDK-M825/H1" };
  const r = run([cfg("S6R2-PTAA-C", s, { model: "DSE7320", make: "Deep Sea", src: { kind: "controller", supplierId: "fudiankang-hunan", n: 2001, line: "Control System: DSE7320" } })]);
  const c = r.configs[0];
  assert.equal(c.controller.model, "DSE7320 MKII");
  assert.equal(c.controller.asked.note, "NCC fudiankang-hunan ghi DSE7320, cần hỏi đời");
  assert.equal(c.controller.used, undefined);
  assert.equal(c.suppliers[0].hasController, true);
  assert.equal(c.suppliers[0].ctlUse, undefined);
});

test("cấu hình 6 (kaihua 'HGM9510 Deepsea 7320'): câu chung; 'Deepsea 7320' viết khác cũng đặt tên DSE7320 MKII", () => {
  const s = { supplierId: "kaihua-genset", n: 114, line: "| KH-561GF | 771 | 617 | 701 | 561 | DC16 072A 02-13 | 4300*1800*2430 | 4800 |" };
  const t = (rec("kaihua-genset").specTables || []).find((x) => x.n === 114 && x.rows.some((l) => l.startsWith("| KH-561GF |")));
  s.line = t.rows.find((l) => l.startsWith("| KH-561GF |"));
  const r = run([cfg("DC16 072A 02-13", s, { model: "Deepsea 7320", make: "Deep Sea", src: { kind: "controller", supplierId: "kaihua-genset", n: 3002, line: "HGM9510 Deepsea 7320" } })]);
  const c = r.configs[0];
  assert.equal(c.controller.model, "DSE7320 MKII");
  assert.equal(c.controller.asked.model, "Deepsea 7320");
  assert.equal(c.controller.asked.note, "NCC kaihua-genset ghi Deepsea 7320, cần hỏi đời");
  assert.equal(c.controller.used.kind, "general");
  assert.equal(c.suppliers[0].ctlUse, "general");
  assert.equal(c.suppliers[0].ctlAs, "DSE7320");
});

test("cấu hình 7 (rise-power câu chung 'DSE7320 Auto Mains (Utility) Failure Controller …'): không tính là chào", () => {
  const t = rec("rise-power").specTables.find((x) => x.n === 118), line = t.rows.find((l) => l.startsWith("| RMM576 |"));
  const r = run([cfg("12V2000G63", { supplierId: "rise-power", n: 118, line }, { model: "DSE7320", make: "Deep Sea", src: { kind: "controller", supplierId: "rise-power", n: 3001, line: "DSE7320 Auto Mains (Utility) Failure Controller (Communications and Expansion)" } })]);
  const c = r.configs[0];
  assert.equal(c.controller.model, "DSE7320 MKII");
  assert.equal(c.controller.used.label, "NCC rise-power có dùng DSE7320, chưa rõ cho máy này, cần hỏi");
  assert.equal(c.suppliers[0].hasController, false);
});

test("DSE4520 có tờ riêng (tờ cũ #1466): giữ tên DSE4520, không đổi sang MKII, không dòng phụ đời", () => {
  const s = { supplierId: "generatordieselchina", n: 115, line: "| Engine Model | QSB6.7-G32" };
  const line = rec("generatordieselchina").controllers.find((x) => x.model === "DSE4520").line;
  const r = run([cfg("QSB6.7-G32", s, { model: "DSE4520", make: "Deep Sea", src: { kind: "controller", supplierId: "generatordieselchina", n: 115, line } })]);
  const c = r.configs[0];
  assert.equal(c.controller.model, "DSE4520");
  assert.equal(c.controller.asked, undefined);
  assert.equal(c.controller.docNote, undefined);
  // Trang riêng của máy 150 kW này [115] ghi DSE4520: NCC chào.
  assert.equal(c.controller.used, undefined);
  assert.equal(c.suppliers[0].hasController, true);
});

test("không có tờ nào chứng minh: giữ chữ NCC ghi, nói rõ chưa có tài liệu; ctlNameRestore trả lại chữ cũ", () => {
  const c = { controller: { model: "DSE7320 MKII", asked: { model: "DSE7320", gen: true }, docNote: "x" } };
  CB.ctlNameRestore(c);
  assert.deepEqual(c.controller, { model: "DSE7320" });
  const r = run([cfg("2806A-E18TTAG5", { supplierId: "generatordieselchina", n: 125, line: GDC }, { model: "DSE9999", make: "Deep Sea", src: { kind: "controller", supplierId: "generatordieselchina", n: 101, line: GDC101 } })]);
  assert.equal(r.configs[0].controller.model, "DSE9999");
  assert.match(r.configs[0].controller.docNote, /Chưa có datasheet hãng của DSE9999/);
});

// Soát #1584 (điều phối 13/12/2026): "loại oan". Trang của MỘT tổ máy bán hai bản 50 / 60 Hz (koten-power [157] KDY-60/S | KDY-68/S,
// cùng YT4B2Z-D, "| Model | HGM6120N") và trang sản phẩm trên bảng cả dãy (stone-power [107] tiêu đề 450KVA, "Engine Model | 6ZTAA13-G4")
// là trang của đúng máy đó; tiêu đề dải ("20KW To 400KW", bobig-power [113]) và bảng giá nhiều máy (genmac [2007]) thì không.
test("soát #1584: trang một tổ máy 50 / 60 Hz và trang sản phẩm trên bảng cả dãy là trang của đúng máy; dải công suất / bảng giá thì không", () => {
  const ss = ["koten-power", "stone-power", "bobig-power", "genmac"].map(rec), b = CAT.build(ss);
  const ix = CO.ctlOfferIndex({ built: b, sup: new Map(ss.map((s) => [s.id, s])), sourcesDir: fileURLToPath(new URL("./sources", import.meta.url)) });
  const kinds = (id, n, engine, genset) => {
    const e = b.engines.find((x) => x.key === CAT.keyOf(engine)), u = e.uses.find((x) => x.supplierId === id && x.n === n && (!genset || x.genset === genset));
    return Object.fromEntries(ix.forRow({ ...u, engineKey: e.key }).map((x) => [x.entry.model, x.kind]));
  };
  assert.equal(kinds("koten-power", 157, "YT4B2Z-D", "KDY-60/S").HGM6120N, "page");
  assert.equal(kinds("koten-power", 157, "YT4B2Z-D", "KDY-68/S").HGM6120N, "page");
  const st = kinds("stone-power", 107, "6ZTAA13-G4", "SC450E5");
  assert.equal(st.DSE6020, "page"); assert.equal(st.DSE7320, "page");
  // Cùng SC450E5 450 kVA nhưng động cơ KTA19-G3 chỉ có trong bảng cả dãy: không phải máy của trang.
  assert.equal(kinds("stone-power", 107, "KTA19-G3", "SC450E5").DSE7320, "general");
  assert.equal(kinds("bobig-power", 113, "WP2.3D25E200", "BWC28").DSE7320, "general");
  // (catalogue-5-ncc 15/12/2026: bảng Tìm NCC n2007 thay bằng dòng catalogue n5001 cùng URL)
  assert.equal(kinds("genmac", 5001, "1103A-33G", "ALPHA G30PO").DSE7320, "general");
});

test("kết quả cũ (không có asked / used / ctlUse): web vẫn vẽ như trước", () => {
  const html = fs.readFileSync(new URL("../web/index.html", import.meta.url), "utf8");
  const lines = html.split("\n"), i = lines.findIndex((l) => l.startsWith("function cfgCtlSubHtml"));
  const fn = lines.slice(i, lines.findIndex((l, k) => k > i && l === "}") + 1).join("\n");
  const h = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? v[i] : ""), "");
  const sub = new Function("h", `${fn}; return cfgCtlSubHtml;`)(h);
  assert.equal(sub({ model: "DSE7320" }), "");
  assert.match(sub({ model: "DSE7320 MKII", asked: { note: "NCC a ghi DSE7320, cần hỏi đời" } }), /cfgctlsub.*NCC a ghi DSE7320, cần hỏi đời/);
});
