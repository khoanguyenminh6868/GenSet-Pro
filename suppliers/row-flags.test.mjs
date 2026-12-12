// node --test suppliers/row-flags.test.mjs — cổng kiểm chất lượng theo dòng (Chất lượng 1: phát hiện, mức drop / show).
// Dòng bảng lấy nguyên văn từ suppliers/cn (18/11/2026), ghi nguồn ở từng ca.
import test from "node:test";
import assert from "node:assert/strict";
import { flagRows, absurdOf, rowKey, overHalf, dropped, LEVEL, REASONS, webDoc, post } from "./row-flags.mjs";
import { blockedRows, lineKey } from "./row-flags-lib.mjs";
import { candidates, hintsOf, rowOkOf, rowFlagsOf } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const sup = (id, tables) => ({ id, country: "CN", confidence: "high", specTables: tables.map(([n, title, header, rows]) => ({ n, title, header, rows })) });
const codesOf = (r, id) => [...r.flags.values()].filter((f) => f.o.supplierId === id).flatMap((f) => f.reasons.map((x) => x.code));

// Fixture dạng bảng 高压发电机组 của yingtai-jiangsu n113, ô điện áp ghi "1150" (số vô lý). Dòng thật của n113 thiếu ô điện áp
// và nay catalog.js đọc đúng (lech-cot-11.test.mjs), nên fixture có đủ ô để cổng vẫn bị thử.
const YT = sup("yingtai-jiangsu", [[113, "高压发电机组", [
  "| 机组型号 | 主用功率 (KW) | 备用功率 (KW) | 额定电压 (V) | 发动机型号 | 缸数",
], ["| 1000GF | 1000 | 1100 | 1150 | KTA50-G3 | 16"]]]);

test("absurd: ô điện áp vô lý (1150 V) bị gắn cờ", () => {
  const r = flagRows([YT]);
  const f = [...r.flags.values()].find((x) => x.o.model === "KTA50-G3");
  assert.ok(f, "dòng KTA50-G3 phải bị gắn cờ");
  assert.ok(f.reasons.some((x) => x.code === "absurd" && /voltage "1150"/.test(x.detail)), JSON.stringify(f.reasons));
  assert.equal(dropped(f), true, "số vô lý: mức drop (Khoa 18/11/2026)");
});

test("ba lý do, mỗi lý do một mức (Khoa 18/11/2026: bỏ lowRead, swap; cylMaj chỉ hiện; doubt = danh sách tường minh, soat-1539 L3)", () => {
  assert.deepEqual(Object.keys(REASONS).sort(), ["absurd", "cylMaj", "doubt"]);
  assert.deepEqual(LEVEL, { absurd: "drop", cylMaj: "show", doubt: "drop" });
});

test("absurd: số đúng mà checkSpec chặn thì được nới (cao thế 10,5 kV, 220 V, dòng chỉ ghi kVA, động cơ lớn)", () => {
  // honny-dongguan n102: tổ máy 10,5 kV, 1000 kVA prime → 55 A.
  assert.equal(absurdOf({ key: "current", label: "额定 电流 (A)", value: "55.0" }, { power: { standby: { kVA: 1100, kW: 880 }, prime: { kVA: 1000, kW: 800 } } }), true);
  // westinpower n1052: 1375 kVA ở 220 V → 3609 A.
  assert.equal(absurdOf({ key: "current", label: "Rated Current", value: "3609" }, { power: { prime: { kVA: 1250, kW: 1000 }, standby: { kW: 1100, kVA: 1375 } } }), true);
  // hosem-power n117: dòng chỉ ghi kVA → kW = kVA × 0,8 (575 kVA → 460 kW, động cơ 570 kW).
  assert.equal(absurdOf({ key: "engPower", label: "Engine Max.Output Power", value: "570" }, { power: { prime: { kVA: 575 }, standby: { kVA: 633 } } }), true);
  // Ô không có số, dòng không có công suất: không xét.
  assert.equal(absurdOf({ key: "cyl", label: "Cylinder Arrangement", value: "In-line" }, { power: null }), null);
  assert.equal(absurdOf({ key: "weight", label: "Weight", value: "1200" }, { power: null }), null);
  // Danh sách điện áp: một mức chuẩn là đạt.
  assert.equal(absurdOf({ key: "voltage", label: "Voltage [V]", value: "220,230,240,110/220" }, { power: null }), true);
  // R159: a bare comma list is a list, a thousands comma stays one number.
  assert.equal(absurdOf({ key: "voltage", label: "Voltage [V]", value: "220,230,240" }, { power: null }), true);
  assert.equal(absurdOf({ key: "speed", label: "Speed (rpm)", value: "1,500" }, { power: null }), true);
  assert.equal(absurdOf({ key: "voltage", label: "Voltage [V]", value: "13,800" }, { power: null }), true);
  // Dòng điện vô lý thật: jiangchai-xuzhou n107 "7200" A cho tổ 400 kW.
  assert.equal(absurdOf({ key: "current", label: "电流（A）", value: "7200" }, { power: { prime: { kW: 400 }, standby: { kW: 450 } } }), false);
});

test("cylMaj: số xi lanh lệch giá trị thắng số đông (≥ 3 NCC, gấp ≥ 3 lần) bị gắn cờ, chỉ dòng lệch", () => {
  const H = ["| Model | Prime kVA | Prime kW | Engine | No. of Cylinder |"];
  const mk = (id, cyl) => sup(id, [[101, "Gensets", H, [`| X${id.length}1250 | 1250 | 1000 | KTA50-G3 | ${cyl} |`]]]);
  // comappower n102 ghi "12" cho KTA50-G3 (16 xi lanh).
  const S = [mk("a-one", 16), mk("b-two", 16), mk("c-three", 16), mk("comappower", 12)];
  const r = flagRows(S);
  assert.deepEqual(codesOf(r, "comappower"), ["cylMaj"]);
  assert.equal(dropped([...r.flags.values()].find((f) => f.o.supplierId === "comappower")), false, "cylMaj: chỉ hiện, không loại");
  for (const id of ["a-one", "b-two", "c-three"]) assert.deepEqual(codesOf(r, id), []);
  // Hai NCC chưa đủ số đông: không gắn cờ.
  assert.deepEqual(codesOf(flagRows([mk("a-one", 16), mk("b-two", 16), mk("comappower", 12)]), "comappower"), []);
});

test("rowKey: bền qua đánh số lại nguồn / bảng; đổi khi chữ của dòng đổi", () => {
  const H = ["| Model | Prime kVA | Prime kW | Engine | Cylinder |"];
  const a = C.fromSupplier(sup("k", [[101, "t", H, ["| G100 | 100 | 80 | 6BTA5.9-G2 | 6 |"]]]))[0];
  const b = C.fromSupplier(sup("k", [[1, "x", H, ["x"]], [205, "t", H, ["| G100 | 100 | 80 |  6BTA5.9-G2 | 6 |"]]])).find((o) => o.model === "6BTA5.9-G2");
  const c = C.fromSupplier(sup("k", [[101, "t", H, ["| G100 | 110 | 88 | 6BTA5.9-G2 | 6 |"]]]))[0];
  assert.equal(rowKey(a), rowKey(b));
  assert.notEqual(rowKey(a), rowKey(c));
});

test("overHalf: NCC có quá nửa số bảng bị nghi", () => {
  const bySup = new Map([["p", { tables: new Set([0, 1, 2]), flagged: new Set([0, 1]) }], ["q", { tables: new Set([0, 1]), flagged: new Set([0]) }]]);
  assert.deepEqual(overHalf(bySup).map((x) => x.id), ["p"]);
});

test("--post: doc rowflags/current mang chữ nguyên văn của dòng; chỉ ghi khi danh sách dòng khác bản trên web", async () => {
  const doc = webDoc([...flagRows([YT]).flags.entries()]);
  const r = doc.rows.find((x) => x.model === "KTA50-G3");
  assert.equal(r.text, YT.specTables[0].rows[0]);
  assert.deepEqual([r.supplierId, r.n, r.table, r.row, r.kind, r.drop], ["yingtai-jiangsu", 113, 0, 0, "engine", true]);
  const calls = [], old = globalThis.fetch, env = { ...process.env }, log = console.log;
  let web = { at: "cũ", rows: doc.rows };
  globalThis.fetch = async (url, o = {}) => {
    calls.push({ url: String(url), method: o.method || "GET", body: o.body });
    return { ok: true, json: async () => (web ? [{ data: web }] : []), text: async () => "" };
  };
  process.env.SUPABASE_URL = "http://sb.invalid"; process.env.SUPABASE_SERVICE_ROLE_KEY = "k";
  console.log = () => {};
  try {
    await post(doc, false);
    assert.deepEqual(calls.map((c) => c.method), ["GET"], "giống bản trên web: không ghi");
    web = { at: "cũ", rows: [] };
    await post(doc, false);
    assert.deepEqual(calls.map((c) => c.method), ["GET", "GET", "POST"]);
    const [row] = JSON.parse(calls[2].body);
    assert.deepEqual([row.coll, row.id, row.updated_at], ["rowflags", "current", doc.at]);
    web = null; calls.length = 0;
    await post(doc, true);
    assert.equal(calls.length, 0, "--dry: không gọi web");
  } finally { globalThis.fetch = old; process.env = env; console.log = log; }
});

// B(iii): dòng nghi sai ra khỏi candidates (config-bot.mjs) theo blockedRows + quyết định rowok trên web.
const HB = "| Model | Prime kVA | Prime kW | Engine | Alternator | Displacement (L) |";
const supB = (id, row) => sup(id, [[101, "Gensets", [HB], [row]]]);
const B3 = [
  supB("good-a", "| A-700 | 700 | 560 | KTA38-G2 | S5L1D-H41 | 38 |"),
  supB("bad-b", "| B-700 | 700 | 560 | KTA38-G2 | S5L1D-H41 | 3800 |"), // dung tích 3800 L: số vô lý
  supB("good-c", "| C-700 | 700 | 560 | QSK23-G2 | S5L1D-H41 | 23 |"),
];
const keyOfSup = (S, id) => [...flagRows(S).flags].find(([, f]) => f.o.supplierId === id)?.[0];
const free = () => ({ ...hintsOf("Chương V. Yêu cầu kỹ thuật\n50 Hz"), engineMakes: [], altMakes: [], ctrlMakes: [], ctrlModels: [] });
const cand = (S, blocked) => candidates(C.build(S), { value: 700, unit: "kVA" }, free(), { suppliers: S, blocked });
const ids = (r) => r.all.map((x) => x.u.supplierId).sort();

test("blockedRows: dòng số vô lý bị loại; rowok 'ok' đúng khoá giữ lại; rowok 'drop' loại dòng không cờ", () => {
  const k = keyOfSup(B3, "bad-b");
  assert.ok(k, "dòng 3800 L phải bị cờ absurd");
  const C0 = C.fromSupplier(B3[1])[0];
  assert.deepEqual([...blockedRows(B3)], [lineKey(C0)]);
  assert.equal(blockedRows(B3, { "bad-b": { [k]: { d: "ok" } } }).size, 0, "đã cho dùng");
  const kc = rowKey(C.fromSupplier(B3[2])[0]);
  assert.deepEqual([...blockedRows(B3, { "good-c": { [kc]: { d: "drop" } } })].sort(), [lineKey(C0), lineKey(C.fromSupplier(B3[2])[0])].sort());
  // Khoá của NCC khác ghi nhầm vào doc của NCC này: không áp.
  assert.equal(blockedRows(B3, { "good-a": { [k]: { d: "ok" } } }).size, 1);
});

test("blockedRows: chữ dòng đổi (nguồn cập nhật) thì quyết định cũ thôi áp", () => {
  const k = keyOfSup(B3, "bad-b");
  const B4 = [B3[0], supB("bad-b", "| B-700 | 700 | 560 | KTA38-G2 | S5L1D-H41 | 3800 L |"), B3[2]];
  assert.notEqual(keyOfSup(B4, "bad-b"), k);
  assert.equal(blockedRows(B4, { "bad-b": { [k]: { d: "ok" } } }).size, 1, "\"cho dùng\" của dòng cũ không áp cho dòng mới");
});

test("candidates: dòng bị chặn ra khỏi all kèm lý do rowflag; không chặn thì như cũ; điểm dòng khác không đổi", () => {
  const before = cand(B3, null), after = cand(B3, blockedRows(B3));
  assert.deepEqual(ids(before), ["bad-b", "good-a", "good-c"]);
  assert.deepEqual(ids(after), ["good-a", "good-c"]);
  assert.deepEqual(after.dropped.filter((d) => d.ruled.includes("rowflag")).map((d) => d.u.supplierId), ["bad-b"]);
  const score = (r) => Object.fromEntries(r.all.map((x) => [x.u.supplierId, x.score]));
  const s0 = score(before), s1 = score(after);
  for (const id of ["good-a", "good-c"]) assert.equal(s1[id], s0[id], id);
  assert.deepEqual(ids(cand(B3, new Set())), ids(before));
});

test("rowOkOf: đọc rowok/<NCC> thành bảng; đọc lỗi thì rỗng (dòng số vô lý vẫn bị loại)", async () => {
  assert.deepEqual(await rowOkOf(async () => [{ id: "x", data: { k: { d: "ok" } } }]), { x: { k: { d: "ok" } } });
  const err = console.error; console.error = () => {};
  try { assert.deepEqual(await rowOkOf(async () => { throw new Error("mạng"); }), {}); } finally { console.error = err; }
});

test("blockedRows: quyết định áp cho cả DÒNG (số vô lý gắn cờ cả động cơ lẫn đầu phát của dòng)", () => {
  const keys = [...flagRows(B3).flags.keys()].filter((k) => k.startsWith("bad-b|"));
  assert.deepEqual(keys.map((k) => k.split("|")[1]).sort(), ["alternator", "engine"]);
  const alt = keys.find((k) => k.includes("|alternator|")), eng = keys.find((k) => k.includes("|engine|"));
  assert.equal(blockedRows(B3, { "bad-b": { [alt]: { d: "ok" } } }).size, 0, "cho dùng bản ghi đầu phát: cả dòng");
  assert.equal(blockedRows(B3, { "bad-b": { [alt]: { d: "ok" }, [eng]: { d: "drop" } } }).size, 1, "hai quyết định khác nhau: bỏ hẳn thắng");
});

test("blockedRows từ rows của rowflags/current (workflow tính) = tự tính; rowFlagsOf đọc lỗi thì null (tự tính)", async () => {
  const doc = webDoc([...flagRows(B3).flags.entries()]);
  assert.deepEqual([...blockedRows([], {}, doc.rows)], [...blockedRows(B3)]);
  const k = keyOfSup(B3, "bad-b");
  assert.equal(blockedRows([], { "bad-b": { [k]: { d: "ok" } } }, doc.rows).size, 0);
  assert.deepEqual(await rowFlagsOf(async (c, id) => (c === "rowflags" && id === "current" ? doc : null)), doc.rows);
  const err = console.error; console.error = () => {};
  try {
    assert.equal(await rowFlagsOf(async () => { throw new Error("403"); }), null);
    assert.equal(await rowFlagsOf(async () => undefined), null);
  } finally { console.error = err; }
});
