// mecca-power n5001 tiếp (Khoa duyệt 16/12/2026, cau-hoi/mecca-n5001 C2 + C3; báo cáo nghiem-thu/mecca-n5001-tiep.md nhánh dieu-phoi).
// C3: bảng catalog-pdf cắt đuôi mã ("BF6M1013EC G1" → "BF6M1013EC", "DC13 072A 02-11" → "DC13", "1706A － E93TAG1" → "E93TAG1"): ngoại lệ
// TƯỜNG MINH `MECCA_N5001_SUA` (catalog.js, `setmodel`) từng dòng bảng → mã như in. C2: trang Yuchai "Engine Model | Model (new)": số của
// dòng đã ghép cũng cho mã cột "Model (new)" trên cùng dòng.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { meccaTextRows, meccaTextFacts, modelFacts } from "./config-bot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CAT = globalThis.GenbidCatalog;
const keyOf = (m) => CAT.keyOf(m);
const SUA = CAT.MECCA_N5001_SUA;
const MECCA = JSON.parse(fs.readFileSync(path.join(HERE, "cn", "mecca-power.json"), "utf8"));
const SRC = fs.readFileSync(path.join(HERE, "sources", "mecca-power", "5001.md"), "utf8").split("\n").map((l) => l.replace(/\r$/, ""));
const CUT = SRC.indexOf("--- Toàn bộ chữ của PDF ---");
const cat = CAT.build([MECCA]);
const R = meccaTextFacts(cat, { withAsk: true });
const ROWS = meccaTextRows();
const vals = (m, k) => R.facts.filter((f) => f.model === keyOf(m) && f.key === k).map((f) => f.value);
// Trang của một dòng tệp (phần bảng: tiêu đề "Catalog … — trang N …"; phần chữ PDF: "## trang N …").
const pageOf = (no) => { for (let i = no - 1; i >= 0; i--) { const m = SRC[i].match(/(?:— |^## )(trang \d+ (?:trái|phải))/); if (m) return m[1]; } return null; };
const codeOf = (t) => { const d = t.findIndex((x) => /^\d+\*\d+\*\d+$/.test(x)); return t.slice(5, d - 5).join(" "); };

test("C3: mỗi mục là dòng bảng nguyên văn của đúng trang, mã như in là mã của mọi dòng chữ PDF cùng model + công suất", () => {
  assert.equal(SUA.length, 68);
  assert.equal(SUA.reduce((s, x) => s + x.pdf.length, 0), 77);
  for (const x of SUA) {
    const page = x.pageTitle.replace("Catalog mecca-power-catalog-2026 — ", "").replace(/ \(\d0Hz\)$/, "");
    const at = SRC.map((l, i) => (i < CUT && l === x.line && pageOf(i + 1) === page ? i : -1)).filter((i) => i >= 0);
    assert.equal(at.length, 1, x.line);
    assert.ok(SRC.slice(0, at[0]).reverse().find((l) => l.startsWith("Catalog mecca-power-catalog-2026 — ")) === x.pageTitle, x.pageTitle);
    const c = x.line.split("|").map((s) => s.trim()).slice(1);
    assert.equal(c[5], x.from);
    const P = [c[4], c[3], c[2], c[1]].join(" ");
    for (const [no, text] of x.pdf) {
      assert.ok(no > CUT + 1);
      assert.equal(SRC[no - 1].trim(), text, `${no}`);
      assert.equal(pageOf(no), page);
      const t = text.split(/\s+/);
      assert.equal(t[0], x.genset); assert.equal(t.slice(1, 5).join(" "), P, text);
      assert.equal(codeOf(t), x.to, text);
    }
    const w = x.to.split(" ");
    assert.ok(w[0] === x.from || w.at(-1) === x.from || keyOf(x.to) === keyOf(x.from), `${x.from} → ${x.to}`);
    // Mọi dòng chữ PDF cùng trang + model + công suất mà mã mở / đóng bằng mã của bảng đều có trong mục và in đúng mã đó.
    const sib = ROWS.filter((r) => r.page.startsWith(page) && r.genset === x.genset && r.powers.join(" ") === P);
    const mine = sib.filter((r) => { const v = r.engine.split(" "); return v[0] === x.from || v.at(-1) === x.from || keyOf(r.engine) === keyOf(x.from); });
    assert.deepEqual(mine.map((r) => r.no).sort(), x.pdf.map(([no]) => no).sort(), x.line);
  }
});

test("C3: bản ghi danh mục của dòng mang mã như in; số đọc theo mã đó; các dòng hai mã vẫn cần xác nhận", () => {
  for (const x of SUA) {
    const us = cat.engines.flatMap((e) => e.uses.filter((u) => u.n === 5001 && u.line === x.line && u.title === x.pageTitle).map((u) => [e.key, u.model]));
    assert.deepEqual(us, [[keyOf(x.to), x.to]], x.line);
  }
  assert.deepEqual(vals("BF6M1013EC G1", "cyl"), ["6L/TCA", "6L/TCA"]);
  assert.deepEqual(vals("BF6M1013EC G1", "disp"), ["7.146", "7.146"]);
  assert.deepEqual(vals("DC13 507A 300", "disp"), ["12.7", "12.7"]);
  assert.deepEqual(vals("1706A-E93TAG1", "cyl"), ["6L", "6L"]); // dòng 1956 (bảng ghi "1706A-E93TAG1") + dòng 2109 (C3)
  // Cùng khoá với "6KTAA25-G311" (keyOf bỏ dấu chấm): dòng 3479 thêm vào các dòng đã đọc của khoá.
  assert.ok(R.facts.some((f) => f.model === keyOf("6KTAA25-G31.1") && f.key === "disp" && f.value === "25.2" && f.line === SRC[3478].trim()));
  assert.deepEqual(vals("DC13", "cyl"), []);
  const amb = R.ask.filter((a) => a.why === "mã động cơ ghi khác").map((a) => `${a.line} ${a.text.join(", ")}`).sort();
  assert.equal(amb.length, 6);
  assert.ok(amb.includes("| MC660S | 480 | 600 | 528 | 660 | DC16 | 3781: DC16 093A 02-53, 3783: DC16 078A 02-41, 3845: DC16 093A 02-53, 3847: DC16 078A 02-41"));
  // Dòng web ghi động cơ khác chữ PDF: không chọn.
  assert.ok(R.ask.some((a) => a.why === "mã động cơ ghi khác dòng web" && a.code === "QSM11-G6"));
});

test("C2: mã cột Model (new) nhận số của dòng đã ghép, chỉ trên cùng dòng; dòng không ghép (C4) không đọc", () => {
  const yu = ROWS.filter((r) => r.newCode);
  const hit = new Set(R.facts.filter((f) => f.model === keyOf(yu.find((r) => r.line === f.line)?.engine || "")).map((f) => f.line));
  const newFacts = R.facts.filter((f) => { const r = yu.find((y) => y.line === f.line); return r && f.model === keyOf(r.newCode); });
  assert.equal(newFacts.length, 144);
  for (const f of newFacts) {
    const r = yu.find((y) => y.line === f.line);
    assert.ok(hit.has(f.line), `dòng ${r.no} chưa ghép mà mã mới có số`);
    assert.equal(f.value, f.key === "cyl" ? r.cyl : r.disp);
  }
  assert.deepEqual(vals("YCA7.3TAA245-G20", "cyl"), ["6/L"]);
  assert.deepEqual(vals("YCA7.3TAA245-G20", "disp"), ["7.25"]);
  // MC69YC YC4D90Z-D21 / YCD4.2T90-G20 (dòng 3064): không có dòng bảng / dòng web → không đọc mã nào.
  assert.deepEqual(vals("YCD4.2T90-G20", "cyl"), []);
  assert.deepEqual(vals("YC4D90Z-D21", "cyl"), []);
  // Ô "/" không là mã.
  assert.ok(!R.facts.some((f) => f.model === "/" || f.model === ""));
  // Vào modelFacts chỉ khi danh mục có khoá (khoá của NCC khác).
  const other = { id: "x-ncc", role: "genset_oem", status: "partial", specTables: [{ n: 101, title: "t", header: ["| Model | Prime kW | Prime kVA | Engine model"], rows: ["| X245 | 180 | 225 | YCA7.3TAA245-G20"] }] };
  const F = modelFacts(CAT.build([MECCA, other]), [MECCA]);
  const got = (F.get("engine:" + keyOf("YCA7.3TAA245-G20")) || []).filter((f) => f.byHand === "mecca-n5001").map((f) => f.value).sort();
  assert.deepEqual(got, ["6/L", "7.25"]);
});
