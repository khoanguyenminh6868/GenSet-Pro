// keypower-22 (Khoa duyệt 15/12/2026, qua điều phối): 22 tờ keypower in tên model KHÁC trang chứa nó mà công suất + động cơ + Hz là
// của trang ("cùng máy, chỉ khác tên", nghiem-thu/keypower-23-khac-model.md nhánh dieu-phoi). 19 tờ nạp vào model TRANG, ngoại lệ
// tường minh từng tờ (ô model soát mắt `alias`); tên in trên tờ giữ ở tệp nguồn; ô công suất tờ khác trang bỏ (không đè số đang có).
// Việc A: 3 trang (p223 p524 p497) mà TIÊU ĐỀ ghi đúng tên, ô "Model:" gõ sai → tên trang theo tiêu đề (`KP_TEN_TRANG_SAI` của
// web/catalog.js; + p492 "KPH625P" thiếu gạch nối, quét mọi trang), tờ của chúng nạp vào model ĐÃ SỬA (tờ in đúng tên đó).
// Việc B: p178 (tờ "KP-D70P" 48/60 · 52/65, trang KP-D73P) nạp thành tổ máy MỚI KP-D70P (`newModel`). Việc C: p1113, p395, p394,
// p401 không nạp. Việc D: luật 0/O so trang bỏ qua dấu cách (p840 / p841 "BF6M1013FC G2" = trang "BF6M1013FCG2").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { rescue, webRow, pageRow } from "./ocr-sheet-load.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const S = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "keypower.json"), "utf8"));
const eye = JSON.parse(fs.readFileSync(path.join(ROOT, "ocr-eye-keypower.json"), "utf8")).cells;
const srcOf = (n) => fs.readFileSync(path.join(ROOT, S.sources.find((x) => x.n === n).file), "utf8");
const nOfPage = (pid) => S.sources.find((x) => C.isSheetNo(x.n) && new RegExp(`^From: .*_${pid}\\.html$`, "m").test(srcOf(x.n)))?.n;
const pageTable = (pid) => { const s = S.sources.find((x) => !C.isSheetNo(x.n) && new RegExp(`_${pid}\\.html$`).test(x.url)); return S.specTables.find((t) => t.n === s.n); };
const pageOf = (pid) => pageRow(pageTable(pid));
const IDS = "p41 p47 p50 p51 p59 p531 p679 p680 p681 p683 p80 p181 p403 p440 p452 p779 p846 p1107 p1139".split(" ");
const FIXED = [["p223", 718, "KP-W375P", "KP-W400P"], ["p524", 10006, "KPX-C494P", "KPX-C394P"], ["p497", 395, "KP-H900P", "KP-H913P"], ["p492", 528, "KPH625P", "KP-H625P"],
  // sua-nho-1512-2 PR 1b (Khoa duyệt 15/12/2026): p1113 chỉ sửa tên trang; tờ không nạp (việc C).
  ["p1113", 10070, "KPX-YC55P", "KPX-YC69P"]];
const recs = C.fromSupplier(S);

test("rescue alias: model trang phải đúng `alias.page`", () => {
  const r = rescue({ sheet: { fields: {} } }, [{ field: "model", value: "KP-C450P", alias: { page: "KP-C450S" } }], { model: "KP-C451S" });
  assert.match(r.why, /alias/);
});

test("dữ liệu: đúng 19 tờ alias, nạp vào model trang, tên in trên tờ ở tệp nguồn, công suất / tiêu hao tờ = trang", () => {
  const al = eye.filter((e) => e.alias);
  assert.deepEqual(al.map((e) => e.id).sort(), [...IDS].sort());
  for (const e of al) {
    const n = nOfPage(e.id), t = S.specTables.find((x) => x.n === n), w = pageOf(e.id);
    assert.ok(n >= 1810 && n <= 1831, `${e.id} n${n}`);
    assert.equal(w.modelWas, undefined, `${e.id}: trang không sửa tên`);
    assert.equal(e.alias.page, w.model);
    assert.equal(t.title, `Datasheet: ${w.model}`);
    assert.ok(srcOf(n).includes(`TÊN TRÊN TỜ: tờ in "${e.value}"`), e.id);
    const o = C.sheetPick("keypower", t.rows);
    const pair = (p) => (p ? `${p.kW}/${p.kVA}` : null), web = (s) => (s && /\d/.test(s) ? s.replace(/\s+/g, "") : null);
    if (o.power?.prime) assert.equal(pair(o.power.prime), web(w.prime), `${e.id} prime`);
    if (o.power?.standby) assert.equal(pair(o.power.standby), web(w.standby), `${e.id} standby`);
    // Ô động cơ cổng đã nhận giữ nguyên chữ OCR; khoá động cơ = trang.
    assert.equal(C.keyOf(o.engine), C.keyOf(w.engine), `${e.id} engine`);
  }
});

test("việc A: tên trang theo tiêu đề (ngoại lệ từng trang), ô Model gốc giữ ở nguồn; tờ p223 / p524 / p497 vào model đã sửa", () => {
  assert.deepEqual(C.KP_TEN_TRANG_SAI.map((x) => [x.n, x.from, x.to]), FIXED.map(([, n, from, to]) => [n, from, to]));
  for (const [pid, n, from, to] of FIXED) {
    const t = pageTable(pid);
    assert.equal(t.n, n);
    assert.ok(t.rows.includes(`Model: ${from}`), `${pid}: ô Model gốc giữ ở bảng nguồn`);
    assert.equal(t.title.split(/\s+/)[0], to, `${pid}: tiêu đề`);
    // Công suất trong tiêu đề = prime của trang.
    const [, kw, kva] = t.title.match(/([\d.]+)kW ([\d.]+)kVA/);
    assert.equal(webRow(t.rows).prime, `${kw}/${kva}`, pid);
    assert.equal(pageOf(pid).model, to);
    const rs = recs.filter((r) => r.n === n);
    assert.ok(rs.length >= 1 && rs.every((r) => r.genset === to), `${pid}: bản ghi trang mang tên ${to}`);
  }
  for (const [pid, , from, to] of FIXED.slice(0, 3)) {
    const n = nOfPage(pid), t = S.specTables.find((x) => x.n === n);
    assert.equal(t.title, `Datasheet: ${to}`, pid);
    assert.ok(srcOf(n).includes(`TÊN TRANG SỬA: ô "Model:" của trang ghi "${from}"`), pid);
    const e = eye.find((x) => x.id === pid && x.field === "model");
    assert.equal(e.value, to); assert.equal(e.alias, undefined);
    // Tên sai không còn mang động cơ của trang này (KP-W375P là máy thật khác: p222 300/375 WP13D385E200, n759 / n1089).
    const eng = C.keyOf(webRow(pageTable(pid).rows).engine);
    assert.ok(!recs.some((r) => r.genset === from && C.keyOf(r.model) === eng), `${from}@${eng}: không còn bản ghi tên sai`);
  }
  // Tiêu đề đổi → ngoại lệ hết hiệu lực (đọc như cũ).
  const S2 = JSON.parse(JSON.stringify(S)), t2 = S2.specTables.find((t) => t.n === 718);
  t2.title += " x";
  assert.equal(C.fromSupplier(S2).find((r) => r.n === 718).genset, "KP-W375P");
  assert.equal(pageRow(t2).model, "KP-W375P");
  // KP-H913P: hai cấu hình (p497 DP222CC, p500 DP222CCK).
  assert.deepEqual([...new Set(recs.filter((r) => r.genset === "KP-H913P" && r.kind === "engine").map((r) => C.keyOf(r.model)))].sort(), ["DP222CC", "DP222CCK"]);
});

test("việc B: p178 thành tổ máy MỚI KP-D70P theo tờ, không gắn vào KP-D73P; tên 70 ↔ 60 kVA ghi ở nguồn", () => {
  const e = eye.find((x) => x.id === "p178" && x.field === "model");
  assert.equal(e.value, "KP-D70P");
  assert.deepEqual([e.newModel.prime, e.newModel.standby], ["48/60", "52/65"]);
  assert.deepEqual(e.newModel.reader1, e.newModel.reader2);
  const n = nOfPage("p178"), t = S.specTables.find((x) => x.n === n);
  assert.equal(n, 1832);
  assert.equal(t.title, "Datasheet: KP-D70P");
  assert.match(srcOf(n), /TỔ MÁY MỚI THEO TỜ/);
  assert.match(srcOf(n), /không khớp 60 kVA/);
  const r = recs.filter((x) => x.n === n);
  assert.equal(r.length, 1);
  assert.equal(r[0].genset, "KP-D70P");
  assert.deepEqual(r[0].power, { prime: { kW: 48, kVA: 60 }, standby: { kW: 52, kVA: 65 } });
  assert.equal(C.keyOf(r[0].model), C.keyOf("BF4M2012C G1"));
  // KP-D73P giữ đúng số trang, không bản ghi nào của tờ p178.
  const d73 = recs.filter((x) => x.genset === "KP-D73P");
  assert.ok(d73.length >= 1 && d73.every((x) => x.n !== n && x.power?.prime?.kVA === 72.5), "KP-D73P");
  assert.equal(pageOf("p178").model, "KP-D73P");
});

test("việc C: p1113, p395, p394, p401 không nạp", () => {
  for (const pid of ["p1113", "p395", "p394", "p401"]) assert.equal(nOfPage(pid), undefined, pid);
  assert.ok(!eye.some((e) => e.id === "p1113"));
});

test("việc D: p840 / p841 nạp, luật 0/O so trang bỏ qua dấu cách", () => {
  for (const [pid, n, eng, page] of [["p840", 1833, "BF6M1013FC G2", "BF6M1013FCG2"], ["p841", 1834, "BF6M1013FC G3", "BF6M1013FCG3"]]) {
    assert.equal(nOfPage(pid), n, pid);
    assert.equal(pageOf(pid).engine, page);
    const e = eye.find((x) => x.id === pid && x.field === "engine");
    assert.equal(e.value, eng); assert.match(e.rule, /0\/O/);
    const r = recs.filter((x) => x.n === n);
    assert.equal(r.length, 1); assert.equal(r[0].model, eng); assert.equal(C.keyOf(r[0].model), C.keyOf(page));
  }
});
