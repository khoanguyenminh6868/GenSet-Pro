// mecca-power n5001 (catalog PDF 2026): cột xi lanh / dung tích của phần "Toàn bộ chữ của PDF" vào modelFacts (mecca-n5001, Khoa duyệt
// 16/12/2026 câu C2 cau-hoi/luat-dong-co-tiep). Mã động cơ KHÔNG đọc từ chữ PDF: dòng chữ PDF ghép với dòng bảng đã kiểm (cùng trang,
// model tổ máy, 4 số công suất, đúng chữ mã) hay dòng trang web mecca (cùng model, công suất, chữ mã). Cột Gov. không đọc (tờ không có
// chú giải chữ viết tắt). Mã ghi khác / các dòng ghi khác số → `ask` (cần xác nhận), không chọn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { meccaTextRows, meccaTextFacts, modelFacts, normFig, MECCA_TEXT } from "./config-bot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CAT = globalThis.GenbidCatalog;
const keyOf = (m) => CAT.keyOf(m);
const MECCA = JSON.parse(fs.readFileSync(path.join(HERE, "cn", "mecca-power.json"), "utf8"));
const SRC = fs.readFileSync(path.join(HERE, "sources", "mecca-power", "5001.md"), "utf8").split("\n").map((l) => l.replace(/\r$/, ""));
const CUT = SRC.indexOf("--- Toàn bộ chữ của PDF ---");
const cat = CAT.build([MECCA]);
const R = meccaTextFacts(cat, { withAsk: true });
const vals = (m, k) => R.facts.filter((f) => f.model === keyOf(m) && f.key === k).map((f) => f.value);

test("dòng chữ PDF: đúng 1.108 dòng có cột xi lanh, mỗi dòng là dòng nguyên văn của tệp ở phần chữ PDF", () => {
  const rows = meccaTextRows();
  assert.equal(rows.length, 1108);
  for (const r of rows) {
    assert.ok(r.no > CUT + 1, `${r.no}`);
    assert.equal(SRC[r.no - 1].trim(), r.line);
    const t = r.line.split(/\s+/), d = t.findIndex((x) => /^\d+\*\d+\*\d+$/.test(x));
    assert.equal(t[d - 3], r.cyl); assert.equal(t[d - 2], r.disp);
  }
});

test("fact: chỉ xi lanh / dung tích, giá trị là chữ ô đúng cột của dòng nguồn, dòng có ô mã của động cơ", () => {
  // 1.724 của #1812 + 154 (C3: 77 dòng chữ PDF theo mã như in, MECCA_N5001_SUA) + 144 (C2: mã cột "Model (new)" của 72 dòng Yuchai đã
  // ghép; chỉ khoá có trong danh mục vào modelFacts) — mecca-n5001-tiep; + 4 (xi lanh / dung tích của 2 dòng SP344CC, từ khi `isCode`
  // nhận "SP344CC", catalogue-tiep-3 c).
  assert.equal(R.facts.length, 2026);
  assert.equal(new Set(R.facts.map((f) => f.model)).size, 847);
  for (const f of R.facts) {
    assert.ok(["cyl", "disp"].includes(f.key), f.key);
    assert.equal(f.supplierId, MECCA_TEXT.s); assert.equal(f.n, MECCA_TEXT.n);
    const nos = SRC.map((l, i) => (l.trim() === f.line ? i + 1 : 0)).filter(Boolean);
    assert.equal(nos.length, 1, f.line); assert.ok(nos[0] > CUT + 1);
    const t = f.line.split(/\s+/), d = t.findIndex((x) => /^\d+\*\d+\*\d+$/.test(x));
    assert.equal(f.value, t[d - (f.key === "cyl" ? 3 : 2)], f.line);
    // Mã như in có thể ba ô ("DC13 507A 300", "1706A － E93TAG1").
    assert.ok(t.some((x, i) => [1, 2, 3].some((w) => keyOf(t.slice(i, i + w).join(" ")) === f.model)), `${f.model}: ${f.line}`);
  }
});

test("các ca: 6/L, 4L, mã ghi khác, ô hai mã, các dòng ghi khác số", () => {
  assert.deepEqual(vals("YC6T660-D31", "cyl"), ["6/L"]);
  assert.deepEqual(vals("YC6T660-D31", "disp"), ["16.35"]);
  assert.deepEqual(vals("4B3.9-G11", "cyl"), ["4L", "4L"]);
  assert.deepEqual(vals("BF4M1013EC G1", "cyl"), ["4L/TCA", "4L/TCA"]); // dòng 2413 (web mecca ghi đúng "BF4M1013EC G1") + dòng 2332 (C3)
  // Dòng bảng "BFM3" ↔ chữ PDF "BFM3 G3": từ mecca-n5001-tiep C3 bản ghi mang mã như in (MECCA_N5001_SUA) và đọc số.
  assert.deepEqual(vals("BFM3", "cyl"), []);
  assert.deepEqual(vals("BFM3 G3", "cyl"), ["4L/NA"]);
  // MC500S DC13: hai dòng chữ PDF cùng model + công suất in hai mã khác nhau → vẫn cần xác nhận, không đọc.
  assert.ok(R.ask.some((a) => a.engine === keyOf("DC13") && a.why === "mã động cơ ghi khác" && a.text.join() === "3757: DC13 072A 02-13,3819: DC13 072A 02-12"));
  // "4Z2.3-G12/21": catalog tách hai mã → dòng không nói số thuộc mã nào, không đọc.
  assert.deepEqual(vals("4Z2.3-G12", "cyl"), []);
  // 4012-46TWG2A: dòng 1988 "12L", dòng 2131 "12V" → không chọn.
  assert.deepEqual(vals("4012-46TWG2A", "cyl"), []);
  assert.ok(R.ask.some((a) => a.engine === keyOf("4012-46TWG2A") && a.key === "cyl" && a.why === "các dòng ghi khác số"));
  // "14" và "14.0" là một số: đọc cả hai, mỗi fact giữ chữ dòng của nó.
  assert.deepEqual(vals("NTA855-G1", "disp").sort(), ["14", "14.0"]);
});

test("cột Gov. không đọc: không fact `gov` nào của n5001 ngoài dòng soát #1774 (SHEET_ROWS)", () => {
  const F = modelFacts(cat, [MECCA]);
  const gov = [...F.values()].flat().filter((f) => f.supplierId === "mecca-power" && f.n === 5001 && f.key === "gov");
  // Chỉ dòng 3138 (#1787): YC6T660-D31 (YCT16660-G31 chỉ có khi danh mục có khoá đó từ NCC khác).
  assert.ok(gov.length >= 1);
  for (const f of gov) { assert.equal(f.value, "ECU"); assert.equal(f.line, SRC[3137].trim()); assert.ok(!f.byHand || f.byHand === "doc-to-dong-co"); }
});

test("modelFacts: fact vào động cơ của danh mục, chuẩn hoá ra đúng số xi lanh / lít; NCC không trong danh sách thì không có", () => {
  const F = modelFacts(cat, [MECCA]);
  const mine = [...F.values()].flat().filter((f) => f.byHand === "mecca-n5001");
  // 1.723 + 154 của C3 (khoá C2 không có trong danh mục chỉ-mecca nên không vào); một dung tích
  assert.equal(mine.length, 1881); // + 4 SP344CC (catalogue-tiep-3 c); một dung tích (YC6T660-D31 dòng 3138) trùng dòng SHEET_ROWS #1787
  for (const f of mine) {
    const { r, ok } = normFig(f);
    assert.ok(ok, `${f.key} ${f.value}`);
    if (f.key === "cyl") { assert.equal(r.count, Number(f.value.match(/^\d+/)[0])); assert.equal(r.cond.layout, /V/.test(f.value) ? "V" : "L"); }
    else { assert.equal(r.num, Number(f.value)); assert.equal(r.unit, "L"); }
  }
  const other = JSON.parse(fs.readFileSync(path.join(HERE, "cn", "aksa-power.json"), "utf8"));
  const G = modelFacts(CAT.build([MECCA, other]), [other]);
  assert.equal([...G.values()].flat().filter((f) => f.byHand === "mecca-n5001").length, 0);
});

test("tệp nguồn không có (hay thư mục tạm): không fact, không lỗi", () => {
  assert.deepEqual(meccaTextRows({ sourcesDir: path.join(HERE, "khong-co") }), []);
  assert.deepEqual(meccaTextFacts(cat, { sourcesDir: path.join(HERE, "khong-co") }), []);
});
