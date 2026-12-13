// node --test suppliers/tablesof-related.test.mjs — welland-va-related PR 2 (điều phối 12/12/2026, soát #1493 N1): trang một
// model có khối "Related Products" (máy KHÁC). `tablesOf` chỉ bỏ khối đó khi phần trên đã đủ một tờ; trang ghi "N.A." / "NA"
// cho một mức thì phần trên "chưa đủ" nên cả trang vào bảng (KP-C687S nhận prime 20/25 của KP-C25P). Nay: tờ của cả trang mà
// có ít nhất một dòng tờ ĐỨNG TRÊN tiêu đề thì bỏ mọi dòng từ tiêu đề trở xuống. Tiêu đề đứng trước mọi dòng tờ (menu, thanh
// bên: victory-generator, engga n109, wagna-power n103) thì đọc cả trang như trước. Ca thật: tệp nguồn sources/keypower.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tablesOf } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const textOf = (id, n) => fs.readFileSync(path.join(ROOT, "sources", id, `${n}.md`), "utf8").split("\n").slice(3).join("\n").replace(/\n$/, "");
const J = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));

test("keypower n10055 KP-C687S (prime N.A.): chỉ dòng của chính máy, không dòng KP-C25P dưới Related Products", () => {
  const text = textOf("keypower", 10055);
  assert.ok(text.includes("Prime Power (kW/kVA): N.A.") && text.includes("\nRelated Products\n") && text.includes("Model: KP-C25P"));
  const t = tablesOf(text);
  assert.equal(t.length, 1);
  assert.deepEqual(t[0].rows, ["Fuel cons L/H(100%):", "Frequency: 50Hz", "Model: KP-C687S", "Standby Power (kW/kVA): 550/687",
    "Fuel cons 100%(L/H): 127.8", "Engine Model: KTAA19-G7", "Protection grade: IP23"]);
  assert.ok(!t[0].rows.some((r) => /KP-C25P|20\/25/.test(r)));
});

test("keypower n241 KPG-C500P (trang máy khí, mọi mức để trống): không lấy 'Prime Power Rating: 250kW' của máy HMT13F bên dưới", () => {
  const t = tablesOf(textOf("keypower", 241));
  assert.deepEqual(t.map((x) => x.rows), [["Engine Model: K19N-G4", "Frequency: 50Hz"]]);
});

test("dựng lại mọi trang keypower từ tệp nguồn đã lưu = cn/keypower.json hiện tại (970 trang, #1493)", () => {
  const cn = J("cn/keypower.json").specTables.filter((t) => t.n >= 101 && t.n !== 1);
  const byN = new Map();
  for (const t of cn) (byN.get(t.n) || byN.set(t.n, []).get(t.n)).push({ header: t.header || [], rows: t.rows });
  // Trang máy, không gồm tờ PDF đọc bằng OCR (n 1001–1999, dải số tờ `isSheetNo`; ocr-sheet-load.mjs, keypower-pr-du-lieu 13/12/2026).
  const files = fs.readdirSync(path.join(ROOT, "sources/keypower")).map((f) => Number(f.replace(/\.md$/, ""))).filter((n) => n >= 101 && !(n >= 1001 && n <= 1999));
  assert.equal(files.length, 970);
  for (const n of files) assert.deepEqual(tablesOf(textOf("keypower", n)).map((t) => ({ header: t.header || [], rows: t.rows })), byN.get(n) || [], `n${n}`);
});

test("tiêu đề Related Products đứng TRƯỚC tờ của trang (menu): đọc cả trang như trước", () => {
  const text = ["Products", "Related Products", "Some menu", "Model: AB-100", "Prime Power: 80kW/100kVA", "Standby Power: 88kW/110kVA",
    "Engine Model: 4B3.9-G2", "Frequency: 50Hz"].join("\n");
  assert.deepEqual(tablesOf(text)[0].rows, ["Model: AB-100", "Prime Power: 80kW/100kVA", "Standby Power: 88kW/110kVA", "Engine Model: 4B3.9-G2", "Frequency: 50Hz"]);
  // victory-generator n118: bảng "|" thật nằm sau tiêu đề trong menu: giữ.
  const v = tablesOf(textOf("victory-generator", 118));
  assert.ok(v.some((t) => t.rows.some((r) => r.includes("LPG2500"))));
});

test("phần trên tự đủ một tờ: như trước (chỉ phần trên)", () => {
  const text = ["Model: AB-100", "Prime Power: 80kW/100kVA", "Standby Power: 88kW/110kVA", "Engine Model: 4B3.9-G2", "Related Products",
    "Model: CD-200", "Prime Power: 160kW/200kVA", "Standby Power: 176kW/220kVA", "Engine Model: 6BTA5.9-G2"].join("\n");
  assert.deepEqual(tablesOf(text)[0].rows, ["Model: AB-100", "Prime Power: 80kW/100kVA", "Standby Power: 88kW/110kVA", "Engine Model: 4B3.9-G2"]);
});
