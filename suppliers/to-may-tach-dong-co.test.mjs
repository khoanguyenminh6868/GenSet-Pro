// Một dòng tổ máy = NCC + model + động cơ (to-may-tach-dong-co, Khoa 12/12/2026: "nếu có 2 dòng động cơ khác nhau thì tách ra làm
// 2 dòng model, ghi rõ động cơ"). Khoá dựng ở HAI nơi phải giống nhau: web/to-may.js indexOf (tab Tổ máy) và phần "Genset rows" của
// spec-standard.mjs (bản chuẩn). Dòng thật trong suppliers/cn + một danh mục giả cho luật.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["catalog.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["longkai-power", "wintpower", "kaichen-jiangsu", "interpower-international"];
const LIST = IDS.map(sup);
const BUILT = CAT.build(LIST);
const ROWS = TM.indexOf(BUILT, CAT.gensetKeyOf);
const DOCS = standardOf(LIST, { built: BUILT }).filter((d) => d.part === "genset");
const STD = new Map(DOCS.flatMap((d) => Object.entries(d.models).map(([k, m]) => [`${d.supplierId}|${k}`, m])));
const model = (mid) => ROWS.filter((r) => r.mid === mid);
const pw = (xs) => [...new Set(xs.map((p) => `${p.rating} ${p.kva}/${p.kw}`))].sort();

test("Longkai LG22C: hai động cơ Cummins 4B3.9-G1 / 4B3.9-G2 thành hai dòng, mỗi dòng chỉ số của dòng bảng ghi động cơ đó", () => {
  const ms = model("longkai-power|LG22C");
  assert.deepEqual(ms.map((r) => r.id), ["longkai-power|LG22C@4B39G1", "longkai-power|LG22C@4B39G2"]);
  for (const r of ms) {
    assert.equal(r.split, true);
    assert.equal(r.configs, 2);
    assert.deepEqual(r.engines.map((e) => e.model), [r.eng === "4B39G1" ? "4B3.9-G1" : "4B3.9-G2"]);
    // Mọi dòng nguồn của cấu hình có bản ghi động cơ ĐÚNG khoá đó.
    for (const u of r.uses) assert.ok(BUILT.engines.some((e) => e.key === r.eng && e.uses.some((x) => x.supplierId === u.supplierId && x.n === u.n && x.table === u.table && x.row === u.row && x.genset === (u.genset ?? u.model))), r.id);
    // Công suất của cấu hình = hợp công suất các dòng nguồn của nó (không lấy của động cơ kia).
    assert.deepEqual(pw(r.power), pw(r.uses.flatMap((u) => Object.entries(u.power || {}).map(([rating, p]) => ({ rating, kva: p.kVA ?? null, kw: p.kW ?? null })))));
  }
  // Bảng danh sách ghi rõ "một trong 2 cấu hình theo động cơ", cột Động cơ chỉ còn động cơ của dòng.
  const html = TM.listHtml(ms, { showSup: false, open: "tab" });
  assert.equal((html.match(/một trong 2 cấu hình theo động cơ/g) || []).length, 2);
  assert.match(html, /<td data-l="Động cơ" class="small"><div>[^<]*<b>4B3\.9-G1<\/b><\/div><\/td>/);
  assert.match(html, /<td data-l="Động cơ" class="small"><div>[^<]*<b>4B3\.9-G2<\/b><\/div><\/td>/);
});

test("một động cơ viết hai cách (cùng khoá động cơ của danh mục) KHÔNG tách: wintpower WTC530 QSZ13G3 / QSZ13-G3", () => {
  const ms = model("wintpower|WTC530");
  assert.equal(ms.length, 1);
  assert.equal(ms[0].id, "wintpower|WTC530"); // khoá cũ giữ nguyên
  assert.equal(ms[0].split, false);
  assert.deepEqual(ms[0].engines.map((e) => e.model).sort(), ["QSZ13-G3", "QSZ13G3"]);
  assert.equal(new Set(ms[0].engines.map((e) => e.key)).size, 1);
});

test("dòng không có mã động cơ của model đã tách: cấu hình riêng `@-`, không gán vào động cơ nào (kaichen KCC350GF)", () => {
  const ms = model("kaichen-jiangsu|KCC350GF");
  assert.ok(ms.length >= 3, String(ms.length));
  const none = ms.filter((r) => r.noEngine);
  assert.deepEqual(none.map((r) => r.id), ["kaichen-jiangsu|KCC350GF@-"]);
  assert.deepEqual(none[0].engines, []);
  assert.equal(none[0].eng, "");
  // Dòng này ghi chữ động cơ ở ô khác mà bộ đọc không ra mã: màn ghi "không có mã động cơ đọc được", không viết "nguồn không ghi".
  assert.ok(none[0].uses.some((u) => /NTA855/.test(u.other || "")));
  const html = TM.listHtml(none, { showSup: false, open: "tab" });
  assert.match(html, /Không có mã động cơ đọc được/);
  assert.doesNotMatch(html, /Nguồn không ghi động cơ/);
  for (const r of ms.filter((x) => !x.noEngine)) assert.ok(r.engines.length && r.eng, r.id);
});

test("model chỉ một động cơ + dòng bảng không ghi mã: giữ gộp chung như trước (interpower GFE145BSC)", () => {
  const ms = model("interpower-international|GFE145BSC");
  assert.equal(ms.length, 1);
  assert.equal(ms[0].id, "interpower-international|GFE145BSC");
  assert.equal(ms[0].split, false);
  assert.equal(ms[0].noCode, true);
  assert.ok(ms[0].engines.length >= 1);
  assert.equal(ms[0].rows, 2);
});

test("bản chuẩn cùng khoá với danh sách; số đếm model ≠ số cấu hình; tổng dòng bảng mỗi model giữ nguyên", () => {
  assert.deepEqual([...STD.keys()].sort(), ROWS.map((r) => r.id).sort());
  for (const r of ROWS) {
    const m = STD.get(r.id);
    assert.equal(m.model, r.model, r.id);
    assert.deepEqual([...new Set((m.fields.engine_model || []).map((x) => TM.joinKey(x.value)))].sort(), [...new Set(r.engines.map((x) => TM.joinKey(x.model)))].sort(), r.id);
  }
  // Mỗi dòng nguồn thuộc đúng MỘT cấu hình.
  const ids = ROWS.flatMap((r) => r.uses.map((u) => JSON.stringify([u.supplierId, u.n, u.table, u.row ?? null, u.genset ?? u.model])));
  assert.equal(new Set(ids).size, ids.length);
  const c = TM.countsOf(ROWS);
  assert.ok(c.configs > c.models);
  assert.equal(c.models, new Set(ROWS.map((r) => r.mid)).size);
  assert.match(TM.countText(ROWS), new RegExp(`^${c.models} model · ${c.configs} cấu hình theo động cơ$`));
  assert.equal(TM.countText(model("wintpower|WTC530")), "1 model");
  // Ô chọn NCC đếm model, không đếm cấu hình.
  assert.equal(new Map(TM.facetsOf(ROWS).suppliers).get("longkai-power"), new Set(ROWS.filter((r) => r.sid === "longkai-power").map((r) => r.mid)).size);
});

test("bộ kiểm trùng mã (spec-value-check dupCodes) không coi các cấu hình theo động cơ của một model là trùng", async () => {
  const { dupCodes } = await import("./spec-value-check.mjs");
  const g = dupCodes(DOCS).list.filter((x) => x.part === "genset" && x.supplier === "longkai-power" && x.code === "LG22C");
  assert.deepEqual(g, []);
});

// Danh mục giả: dòng 1 động cơ A, dòng 2 động cơ A viết khác, dòng 3 động cơ B, dòng 4 chỉ đầu phát, dòng 5 ô hai mã A + B.
const use = (kind, model, row, extra = {}) => ({ supplierId: "x", n: 1, table: 0, row, kind, model, genset: "G-100", power: { prime: { kVA: 100 + row } }, freq: 50, ...extra });
const FAKE = {
  engines: [
    { key: "A1", make: "Cummins", uses: [use("engine", "A-1", 1), use("engine", "A1", 2), use("engine", "A-1", 5)] },
    { key: "B2", make: "Cummins", uses: [use("engine", "B-2", 3), use("engine", "B-2", 5)] },
  ],
  alternators: [{ key: "S1", make: "Stamford", uses: [use("alternator", "S1", 1), use("alternator", "S1", 4)] }],
  gensets: [],
};
test("luật khoá (danh mục giả): mỗi khoá động cơ một dòng, ô hai mã là cấu hình riêng, dòng không động cơ `@-`", () => {
  const rows = TM.indexOf(FAKE, CAT.gensetKeyOf);
  assert.deepEqual(rows.map((r) => [r.id, r.rows, r.eng, r.configs, r.noEngine]), [
    ["x|G100@-", 1, "", 4, true], ["x|G100@A1", 2, "A1", 4, false], ["x|G100@A1+B2", 1, "A1+B2", 4, false], ["x|G100@B2", 1, "B2", 4, false]]);
  const a = rows.find((r) => r.eng === "A1");
  assert.deepEqual(a.power.map((p) => p.kva).sort(), [101, 102]);
  assert.deepEqual(a.alternators.map((x) => x.model), ["S1"]); // đầu phát của dòng 1 (dòng A)
  assert.deepEqual(rows.find((r) => r.noEngine).alternators.map((x) => x.model), ["S1"]);
  assert.deepEqual(rows.find((r) => r.noEngine).power.map((p) => p.kva), [104]);
  // Chỉ một động cơ (bỏ B): dòng không động cơ gộp chung, khoá cũ.
  const one = TM.indexOf({ ...FAKE, engines: [FAKE.engines[0]] }, CAT.gensetKeyOf);
  assert.deepEqual(one.map((r) => [r.id, r.rows, r.split]), [["x|G100", 4, false]]);
});

// Gợi ý cấu hình bấm tổ máy tham chiếu (cfgGensetOpen → findRow với c.engine.model của ứng viên) mở ĐÚNG dòng model + động cơ.
// Đo toàn bộ 12/12/2026: 15.636 lượt (mọi dòng tách × mọi tên động cơ ghi của dòng), 0 sai.
test("findRow (Gợi ý → Tổ máy): đúng dòng động cơ; dòng một động cơ thắng ô hai mã 'A + B' (victory V220C)", () => {
  const list = ["longkai-power", "victory-generator"].map(sup);
  const rows = TM.indexOf(CAT.build(list), CAT.gensetKeyOf);
  const f = (sid, model, engine) => TM.findRow(rows, { sid, model, engine }, CAT.gensetKeyOf, CAT.keyOf);
  assert.equal(f("longkai-power", "LG22C", "4B3.9-G1"), "longkai-power|LG22C@4B39G1");
  assert.equal(f("longkai-power", "LG22C", "4B3.9-G2"), "longkai-power|LG22C@4B39G2");
  assert.equal(f("longkai-power", "LG22C", ""), "longkai-power|LG22C"); // không mã động cơ: khoá model → bảng các cấu hình
  const v = rows.filter((r) => r.mid === "victory-generator|V220C");
  assert.ok(v.some((r) => r.eng === "6LTAA89G2") && v.some((r) => r.eng.includes("+") && r.eng.split("+").includes("6LTAA89G2")), v.map((r) => r.eng).join(", "));
  assert.equal(f("victory-generator", "V220C", "6LTAA8.9-G2"), "victory-generator|V220C@6LTAA89G2");
  for (const r of rows) if (r.split && r.engines.length && !r.eng.includes("+")) for (const m of r.engines) assert.equal(f(r.sid, r.model, m.model), r.id, `${r.id} ${m.model}`);
});
