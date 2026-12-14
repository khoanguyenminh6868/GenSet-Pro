// bdk-ds-4 (điều phối 22/11/2026): datasheet ComAp phải gắn được vào model NCC ghi (InteliSys Gas, InteliDrive DCU Marine,
// IG-NT / IG-NTC-BB / IG500 / IG1000, "InteliLite 4" / "InteliSys" / "InteliMains" trơn), kèm `version` để cần xác nhận.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const bot = await import(pathToFileURL(path.join(ROOT, "config-bot.mjs")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;

test("catalog.js đọc InteliSys Gas / InteliDrive DCU Marine là model riêng", () => {
  const m = (t) => C.controllersIn(t).filter((x) => x.model).map((x) => x.model);
  assert.deepEqual(m("ComAp InteliSys Gas Controller"), ["InteliSys Gas"]);
  assert.deepEqual(m("ComAp InteliDrive DCU Marine"), ["InteliDrive"]); // bộ điều khiển động cơ: không model riêng
  assert.deepEqual(m("ComAp InteliSys NTC BaseBox"), ["InteliSys NTC"]);
  assert.deepEqual(m("ComAp InteliGen 1000"), ["InteliGen 1000"]);
  assert.deepEqual(m("ComAp InteliLite NT AMF 20"), ["InteliLite NT AMF20"]);
});

test("modelFacts / factsFor: tờ hãng ComAp tới model NCC ghi", () => {
  const recs = ["comap"].map((id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8")));
  const facts = bot.modelFacts({ engines: [], alternators: [] }, recs);
  const n = (model) => bot.factsFor(facts, "controller", model);
  for (const m of ["InteliSys Gas", "InteliGen NT", "InteliGen NTC GC", "InteliGen NTC BaseBox"]) assert.ok(n(m).length > 0, m);
  // tên NCC viết tắt: có dòng, MỌI dòng mang `version` = đúng tờ (cần xác nhận đời). comap-tach-doi (Khoa duyệt 14/12/2026): trước đây
  // "InteliGen NTC" là khoá có tờ riêng (hai tờ GC + BaseBox gộp) và vế `|| x.version` cho qua mọi tên tờ; nay so đúng tên tờ.
  for (const [m, sheets] of [["IG1000", ["InteliGen 1000"]], ["IG500", ["InteliGen 500"]], ["IG-NT", ["InteliGen NT"]], ["IG-NTC-BB", ["InteliGen NTC BaseBox"]],
    ["InteliGen NTC", ["InteliGen NTC BaseBox", "InteliGen NTC GC"]], ["InteliGen4", ["InteliGen4 200"]], ["InteliSys", ["InteliSys Gas", "InteliSys NTC"]]]) {
    const f = n(m);
    assert.ok(f.length > 0, m);
    assert.deepEqual([...new Set(f.map((x) => x.version))].sort(), sheets, `${m} version`);
  }
  // không gắn bừa: IG200 (InteliGen 200 ≠ InteliGen4 200), InteliLite NT AMF20 / MRS10 (không có datasheet hãng)
  // InteliDrive DCU Marine: bộ điều khiển động cơ, không tính là BĐK tổ máy (điều phối 22/11/2026): tờ lưu nhưng không gắn model.
  for (const m of ["IG200", "InteliLite NT AMF20", "MRS10", "InteliDrive DCU Marine"]) assert.equal(n(m).length, 0, m);
});

// comap-tach-doi (Khoa duyệt 14/12/2026, nghiem-thu/manual-comap.md câu 6, 7): mỗi đời / bản ComAp một khoá, không trộn dòng.
const STD = globalThis.GenbidSpecStd;
const recs = [JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "comap.json"), "utf8"))];
const facts = bot.modelFacts({ engines: [], alternators: [] }, recs);
const own = (m) => bot.factsFor(facts, "controller", m).filter((f) => !f.version);
const sheetsOf = (m) => [...new Set(own(m).map((f) => f.n))].sort();
const name1 = (t) => C.controllersIn(t).filter((x) => x.model).map((x) => x.model);

test("tên đầy đủ ComAp ra đúng model, không rơi về khoá chung", () => {
  for (const [t, m] of [["ComAp InteliGen 500 G2", "InteliGen 500 G2"], ["ComAp InteliGen 500", "InteliGen 500"], ["InteliGen4 200", "InteliGen4 200"],
    ["InteliGen 4 200", "InteliGen4 200"], ["ComAp InteliGen 200", "InteliGen 200"], ["Order code: IG-NTC GC", "InteliGen NTC GC"], ["ComAp InteliGen NTC GC", "InteliGen NTC GC"],
    ["InteliGen NTC BaseBox", "InteliGen NTC BaseBox"], ["② InteliGenNTC-BaseBox", "InteliGen NTC BaseBox"], ["ComAp IG-NTC-BB (sync)", "InteliGen NTC BaseBox"],
    ["ComAp InteliGen NTC", "InteliGen NTC"], ["ComAp IG-NTC", "InteliGen NTC"], ["ComAp InteliGen4", "InteliGen 4"],
    ["ComAp InteliLite AMF25", "InteliLite AMF25"], ["ComAp InteliLite 4 AMF25", "InteliLite 4 AMF25"], ["ComAp InteliLite NT AMF25", "InteliLite NT AMF25"], ["IL-NT AMF20", "InteliLite NT AMF20"]])
    assert.deepEqual(name1(t), [m], t);
  // InteliGen NT GC / BaseBox: chưa tách (ngoài phạm vi), giữ như cũ.
  assert.deepEqual(name1("ComAp IG-NT-BB"), ["InteliGen NT"]);
});

test("từng cặp đời: mỗi khoá chỉ dòng của tờ mình", () => {
  // InteliGen 500 (1022) ↔ InteliGen 500 G2 (1008)
  assert.deepEqual(sheetsOf("InteliGen 500"), [1022]);
  assert.deepEqual(sheetsOf("InteliGen 500 G2"), [1008]);
  assert.ok(!bot.factsFor(facts, "controller", "InteliGen 500").some((f) => f.n === 1008), "500 không lấy dòng 500 G2");
  assert.ok(!bot.factsFor(facts, "controller", "InteliGen 500 G2").some((f) => f.n === 1022), "500 G2 không lấy dòng 500");
  // InteliGen4 200 (1009) ↔ InteliGen 200 (chưa có tờ: 0 dòng, không mượn InteliGen4 200)
  assert.deepEqual(sheetsOf("InteliGen4 200"), [1009]);
  assert.equal(bot.factsFor(facts, "controller", "InteliGen 200").length, 0);
  // InteliGen NTC GC (1005) ↔ NTC BaseBox (1007); "InteliGen NTC" trơn: cả hai, đều cần xác nhận
  // Mã đặt hàng NCC ghi nguyên chuỗi ("IG-NTC GC", như "IG-NTC-BB"): đúng tờ, kèm `version` (luật tên tắt bdk-ds-4).
  for (const [m, n] of [["IG-NTC GC", 1005], ["IG-NTC-BB", 1007]]) assert.deepEqual([...new Set(bot.factsFor(facts, "controller", m).map((f) => f.n))], [n], m);
  assert.deepEqual(sheetsOf("InteliGen NTC GC"), [1005]);
  assert.deepEqual(sheetsOf("InteliGen NTC BaseBox"), [1007]);
  assert.deepEqual(own("InteliGen NTC"), []);
  assert.deepEqual([...new Set(bot.factsFor(facts, "controller", "InteliGen NTC").map((f) => f.n))].sort(), [1005, 1007]);
  // InteliLite 4 AMF25 / AMF20 chỉ tờ mình; InteliLite NT chưa có tờ: 0 dòng, không mượn InteliLite 4
  assert.deepEqual(sheetsOf("InteliLite 4 AMF25"), [1001]);
  assert.deepEqual(sheetsOf("InteliLite 4 AMF20"), [1002]);
  for (const m of ["InteliLite NT AMF25", "InteliLite NT AMF20"]) assert.equal(bot.factsFor(facts, "controller", m).length, 0, m);
});

test("AMF25 / AMF20 không ghi đời: nhiều đời, trang không chọn đời nào kể cả khi chỉ một đời có datasheet", () => {
  assert.deepEqual(STD.ctlManyGen("AMF25"), ["InteliLite AMF25 (SW 1.9, không có số 4)", "InteliLite 4 AMF25", "InteliLite NT AMF25"]);
  assert.deepEqual(STD.ctlManyGen("INTELILITEAMF20"), ["InteliLite AMF20 (SW 1.9, không có số 4)", "InteliLite 4 AMF20", "InteliLite NT AMF20"]);
  for (const k of ["INTELILITE4AMF25", "INTELILITENTAMF25", "AMF8", "MRS16", "DSE7320"]) assert.equal(STD.ctlManyGen(k), null, k);
  const keys = ["INTELILITE4AMF25", "INTELILITE4AMF20"], has = (k) => keys.includes(k);
  const r = STD.ctlDocsOf("AMF25", keys, has);
  assert.deepEqual(r.keys, ["INTELILITE4AMF25"]);
  assert.equal(r.gen, true);
  assert.equal(r.many.length, 3);
  // Đúng tên đầy đủ: một doc, không `many`.
  assert.deepEqual(STD.ctlDocsOf("INTELILITE4AMF25", keys, has), { keys: ["INTELILITE4AMF25"], gen: false });
  // InteliGen NTC trơn: hai doc (liệt kê, không chọn); InteliGen4 trơn → InteliGen4 200.
  const docs = (key, ks) => STD.ctlDocsOf(key, ks, (k) => ks.includes(k));
  assert.deepEqual(docs("INTELIGENNTC", ["INTELIGENNTCGC", "INTELIGENNTCBASEBOX"]).keys, ["INTELIGENNTCBASEBOX", "INTELIGENNTCGC"]);
  assert.deepEqual(docs("INTELIGEN4", ["INTELIGEN4200", "INTELIGEN200"]), { keys: ["INTELIGEN4200"], gen: true });
  assert.deepEqual(docs("INTELIGEN500", ["INTELIGEN500G2"]), { keys: [], gen: false });
  assert.deepEqual(docs("INTELIGEN200", ["INTELIGEN4200"]), { keys: [], gen: false });
});

test("bot: AMF25 không ghi đời → chức năng BĐK đạt / không đạt thành cần xác nhận đời (tính như chưa rõ), chạy lại lũy đẳng", () => {
  const mk = () => ({ controller: { make: "ComAp", model: "AMF25" }, checks: [
    { item: "Truyền thông RS485", part: "controller", status: "met", factSrc: { supplierId: "comap", n: 1001, line: "x" }, version: "InteliLite 4 AMF25", note: "Code ghi." },
    { item: "Bảo vệ", part: "controller", status: "unclear", parts: [{ item: "Quá dòng", status: "met", sourceQuote: "x" }, { item: "Chạm đất", status: "not_met", factSrc: { supplierId: "comap", n: 1001, line: "y" } }, { item: "Ngắn mạch", status: "unclear" }] },
    { item: "Bộ điều khiển ComAp (HSMT nêu đích danh)", part: "controller", status: "met", sourceQuote: "ComAp AMF25" },
    { item: "Công suất", part: "genset", status: "met", sourceQuote: "x" }] });
  const c = bot.ctlGenChecks(mk());
  const [comm, prot, trait, power] = c.checks;
  assert.equal(comm.status, "confirm");
  assert.equal(comm.ctlGen, true);
  assert.equal(comm.genHold, "met");
  assert.match(comm.note, /^Code ghi\. Code ghi: ComAp có 3 đời AMF25 khác chức năng/);
  assert.deepEqual(prot.parts.map((p) => p.status), ["confirm", "confirm", "unclear"]);
  assert.equal(prot.status, "unclear");
  assert.equal(trait.status, "met", "check hãng HSMT nêu đích danh không phụ thuộc đời");
  assert.equal(power.status, "met");
  assert.equal(c.gaps.length, 1);
  // scoreOf: cần xác nhận đời tính như chưa rõ (đạt chỉ còn check hãng và công suất)
  const plain = mk();
  assert.ok(bot.scoreOf(c)[3] + bot.scoreOf(c)[4] > bot.scoreOf(plain)[3] + bot.scoreOf(plain)[4]);
  // chạy lại: gỡ rồi giữ lại cho cùng một JSON
  const again = JSON.parse(JSON.stringify(c));
  for (const x of again.checks) { bot.ctlGenRelease(x); for (const p of x.parts || []) bot.ctlGenRelease(p); }
  assert.equal(again.checks[0].status, "met");
  assert.equal(again.checks[0].note, "Code ghi.");
  bot.ctlGenChecks(again);
  assert.deepEqual(again, c);
  // Tên đầy đủ "InteliLite 4 AMF25": không đổi gì.
  const full = mk(); full.controller.model = "InteliLite 4 AMF25";
  assert.deepEqual(bot.ctlGenChecks(full), { ...mk(), controller: { make: "ComAp", model: "InteliLite 4 AMF25" } });
});

test("lowestCtlRows: tên trơn nhiều đời → mỗi tờ một dòng, không chấm cả danh sách dưới tên tờ đầu", async () => {
  const CM = await import(pathToFileURL(path.join(ROOT, "ctl-module.mjs")).href);
  const kinds = CM.ctlKinds(recs, { modelsIn: bot.ctlModelsIn });
  const H = "Chương V. Yêu cầu kỹ thuật\nBộ điều khiển hòa đồng bộ, chạy song song; cổng RS485, USB\nMàn hình LCD; lưu sự kiện";
  const rowsOf = (ms) => bot.lowestCtlRows(ms, facts, recs, H, kinds).byMake.get("ComAp").rows;
  const bare = rowsOf(["InteliGen"]), one = (m) => rowsOf([m])[0];
  assert.ok(["InteliGen NT", "InteliGen 500 G2", "InteliGen4 200", "InteliGen NTC GC"].every((m) => bare.some((r) => r.model === m)), bare.map((r) => r.model).join(", "));
  for (const m of ["InteliGen NT", "InteliGen 500 G2", "InteliGen 500"]) {
    const r = bare.find((x) => x.model === m), own1 = one(m);
    assert.deepEqual([r.met, r.total, r.fn], [own1.met, own1.total, own1.fn], m);
  }
  // Hãng khác không đổi (điều phối 14/12/2026: PR ComAp không đổi bộ chọn của hãng khác): HGM9510 trơn vẫn một dòng tên HGM9510N như main.
  const sg = [JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "smartgen.json"), "utf8"))];
  const sgFacts = bot.modelFacts({ engines: [], alternators: [] }, sg), sgKinds = CM.ctlKinds(sg, { modelsIn: bot.ctlModelsIn });
  const L = bot.lowestCtlRows(["HGM9510"], sgFacts, sg, H, sgKinds).byMake.get("SmartGen");
  assert.deepEqual(L.rows.map((r) => r.model), ["HGM9510N"]);
  assert.equal(L.pick.model, "HGM9510N");
});
