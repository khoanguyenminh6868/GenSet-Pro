// node --test suppliers/lop-g-con-sot.test.mjs — lớp ổn tần ISO 8528-5 của ĐỘNG CƠ, các dòng hãng còn sót sau #1778 (lop-g-con-sot, điều phối
// duyệt 16/12/2026; soát #1778 C1, cau-hoi lop-g-dong-co C4): tờ Perkins một mã của perkins-sheets (2506C-E15TAG1–4), câu Perkins 4006 tách ô
// giả "| l Digital governing to ISO 8528-5 | Class G2 with", bảng ngang Baudouin "Engines for Genset" n2001 hàng "Governing Class".
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const J = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
// NCC tổ máy giả để danh mục có 2506C-E15TAG4 / 4006-23TAG4 (danh mục chỉ dựng từ perkins + baudouin thì thiếu hai mã này).
const STUB = { id: "x", name: "X", role: "genset_oem", sources: [{ n: 101, url: "https://x" }], specTables: [{ n: 101, title: "Perkins diesel generator", header: ["| Genset | Prime kVA | Prime kW | Engine Model"],
  rows: ["| X825 | 825 | 660 | 2506C-E15TAG4", "| X1125 | 1125 | 900 | 4006-23TAG4"] }] };
const SUPS = [J("perkins"), J("baudouin"), STUB], CATB = C.build(SUPS), FACTS = modelFacts(CATB, SUPS);
const gc = (m) => (FACTS.get(`engine:${C.keyOf(m)}`) || []).filter((f) => f.key === "govClass").map((f) => [f.supplierId, f.n, f.value, !!f.sheet]);

test("govClassOf: dòng 4006 tách ô giả đọc; dòng cắt khác, câu tiếp thị, hàng 'Governing Class' trơn không đọc", () => {
  assert.deepEqual(C.govClassOf("| l Digital governing to ISO 8528-5 | Class G2 with"), { value: "G2", quote: "| l Digital governing to ISO 8528-5 | Class G2 with" });
  for (const l of ["| isochronous | capability", "| Governing to ISO 8528-5 class G2 with isochronous | capability", "| l Digital governing to ISO 8528-5 | Class G2 with isochronous",
    "| ISO 8528-5 G2 performance. The 2806J provides | size provide optimum power density. The", "                   Governing Class                             G3                 G3"]) assert.equal(C.govClassOf(l), null, l);
});

test("Perkins: 2506C-E15TAG1 / TAG3 / TAG4 G3 và 4006-23TAG2A / 3A / 4 G2 từ tờ một mã (fact tờ hãng)", () => {
  assert.deepEqual(gc("2506C-E15TAG1"), [["perkins", 1014, "G3", true]]);
  assert.deepEqual(gc("2506C-E15TAG3"), [["perkins", 1015, "G3", true]]);
  assert.deepEqual(gc("2506C-E15TAG4"), [["perkins", 1088, "G3", true]]);
  assert.deepEqual(gc("2506C-E15TAG2"), [["perkins", 1040, "G3", true]]); // n1087 cùng dòng câu: một fact (trùng khoá + NCC + dòng)
  assert.deepEqual(gc("4006-23TAG2A"), [["perkins", 1093, "G2", true]]); // n1094 (tờ 1800 v/p) cùng dòng
  assert.deepEqual(gc("4006-23TAG3A"), [["perkins", 1095, "G2", true]]);
  assert.deepEqual(gc("4006-23TAG4"), [["perkins", 1097, "G2", true]]);
  // Câu tiếp thị "achieving ISO 8528-5 G2 performance" (2806J-E18TAG1 n1021): không thêm fact (fact G2 của mã này có từ trang n2006).
  assert.deepEqual(gc("2806J-E18TAG1"), [["perkins", 2006, "G2", true]]);
  // Dòng câu 4006 không thành ô điều tốc (`gov`) của danh mục / fact.
  for (const m of ["4006-23TAG2A", "4006-23TAG3A", "4006-23TAG4"]) assert.ok(!(FACTS.get(`engine:${C.keyOf(m)}`) || []).some((f) => f.key !== "govClass" && /Digital governing/.test(f.line)), m);
});

test("Baudouin n2001: hàng 'Governing Class' theo cột model của hàng 'Engine model' đứng trước", () => {
  const b = SUPS[1], t = b.specTables.find((x) => x.n === 2001), x = C.makerAcrossFacts(b, t);
  assert.equal(x.length, 19);
  assert.deepEqual(x.slice(0, 9).map((y) => y.model), ["6M12G6D2/5", "6M16G4D2/5", "6M21G440/5E3", "6M21G500/5E3", "6M21G6D2/5", "8M21G688/5E3", "6M33D660E310", "8M33G5D2/5", "12M26D968E200"]);
  assert.deepEqual(x.slice(9).map((y) => y.model), ["12M33D1210E200", "12M33G1650/5", "16M33G1900/5", "16M33G2000/5", "16M33G2250/5", "20M33G2500/5", "12M55G2750/5", "16M55G3300/5", "16M55G3750/5", "16M55G4000/5"]);
  assert.ok(x.every((y) => y.key === "govClass" && y.value === "G3"));
  // Fact: chỉ mã danh mục do Baudouin làm (12M26D968E200 / 12M33D1210E200 là Weichai; 6M12… trang 1 chưa có trong danh mục).
  for (const m of ["12M33G1650/5", "16M33G1900/5", "16M33G2000/5", "16M33G2250/5", "20M33G2500/5", "12M55G2750/5", "16M55G3300/5", "16M55G3750/5", "16M55G4000/5"]) assert.deepEqual(gc(m), [["baudouin", 2001, "G3", true]], m);
  for (const m of ["12M26D968E200", "12M33D1210E200"]) assert.deepEqual(gc(m), [], m);
  // Bảng không cho bản ghi danh mục (catalog: false), như trước.
  assert.equal(C.fromSupplier(b).filter((o) => o.n === 2001).length, 0);
  // Hai lớp khác nhau trên một hàng, hay số ô khác số model: không chắc cột → bỏ cả hàng.
  const mk = (row) => C.makerAcrossFacts(b, { ...t, rows: [t.rows[0], row] });
  assert.equal(mk(t.rows[3].replace(/G3(\s*)$/, "G2$1")).length, 0);
  assert.equal(mk(t.rows[3].replace(/\s+G3\s*$/, "")).length, 0);
});
