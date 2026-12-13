// node --test suppliers/hai-to-mot-ban.test.mjs — hai tờ PDF chữ GIỐNG HỆT của cùng model + động cơ thì nạp một (Khoa duyệt 13/12/2026;
// nghiem-thu/pdf-dot-1b-tiep.md câu 2, pdf-dot-1b.md câu 3 nhánh dieu-phoi; sheet-datasheets.mjs `sameTextPick`). Chữ khác dù một ký tự
// thì vẫn không nạp (luật "đúng một tờ"). Dữ liệu: 13 tờ nạp thêm (powerzoo 6, superwatt-swt 5, agg-power 1, landtop-fuzhou 1).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "conversions.js")).href);
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const { sameTextPick } = await import("./sheet-datasheets.mjs");
const sheet = (url, text) => ({ l: { url }, d: { url, text }, o: { genset: "X1", engine: "E1" } });

test("sameTextPick: chữ giống hệt → một tờ (tờ đã có số trước, không thì link đầu); khác một ký tự / một tờ → null", () => {
  const a = sheet("https://h1/a.pdf", "| Model | X1\n| Engine | E1\n| Prime | 100kW"), b = sheet("https://h2/a.pdf", a.d.text);
  assert.deepEqual(sameTextPick([a, b]), { keep: a, dups: [b] });
  assert.equal(sameTextPick([a, b], new Map([["https://h2/a.pdf", 1007]])).keep, b);
  assert.equal(sameTextPick([a, sheet("https://h2/a.pdf", a.d.text.replace("100", "101"))]), null);
  assert.equal(sameTextPick([a, sheet("https://h2/a.pdf", a.d.text + "\n")]), null);
  assert.equal(sameTextPick([a]), null);
  assert.equal(sameTextPick([]), null);
});

test("SAME_TEXT_IGNORE (Khoa chốt 13/12/2026): CHỈ powerzoo P1250P5 + 4012-46TWG2A bỏ qua đúng hai dòng chân trang, giữ bản không chân trang", () => {
  const FOOT = "| www.powerzoos.com | E-mail: info@powerzoos.com\nTel: +86 13358296663";
  const p = (url, text, genset = "P1250P5") => ({ l: { url }, d: { url, text }, o: { genset, engine: "4012-46TWG2A" } });
  const body = "| GENERATOR MODEL | P1250P5\n| Power | kW/kVA | 1000/1250", a = p("https://h/a.pdf", body), b = p("https://h/b.pdf", `${body}\n${FOOT}`);
  assert.equal(sameTextPick([b, a], new Map(), "powerzoo").keep, a);
  // NCC khác, tổ máy khác, hay khác thêm một chữ số: không nhận.
  assert.equal(sameTextPick([b, a], new Map(), "superwatt-swt"), null);
  assert.equal(sameTextPick([p("https://h/b.pdf", `${body}\n${FOOT}`, "P1100P5"), p("https://h/a.pdf", body, "P1100P5")], new Map(), "powerzoo"), null);
  assert.equal(sameTextPick([p("https://h/b.pdf", `${body.replace("1000", "1001")}\n${FOOT}`), a], new Map(), "powerzoo"), null);
  // Dữ liệu: đúng tờ không chân trang được nạp (n1755), tệp nguồn không có dòng chân trang.
  const pz = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "powerzoo.json"), "utf8")).filter((t) => t.title === "Datasheet: P1250P5");
  assert.deepEqual(pz.map((t) => t.n), [1755]);
  assert.match(pz[0].url, /aidlmBpiKirloSRjlnqqikoko\.pdf$/);
  assert.ok(!fs.readFileSync(path.join(ROOT, "sources", "powerzoo", "1755.md"), "utf8").includes("E-mail: info@powerzoos.com"));
});

const ADDED = {
  powerzoo: ["Y34P6", "Y49P6", "Y40P6", "P13P5", "C320P6", "YC3000P5", "P1250P5"],
  "superwatt-swt": ["SY688", "SY2750", "SCM30X", "SC2500", "SC2500"],
  "agg-power": ["P50D5"],
  "landtop-fuzhou": ["LTP47R"],
};
const NS = { powerzoo: [1749, 1750, 1751, 1752, 1753, 1754, 1755] };

test("14 tờ nạp thêm (13 chữ giống hệt + P1250P5): có ở datasheets + cn (cùng dòng), có tệp nguồn, dòng tờ nguyên văn trong tệp, đọc lại ra đúng tên tổ máy", () => {
  for (const [id, names] of Object.entries(ADDED)) {
    const cn = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
    const ds = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", `${id}.json`), "utf8"));
    const added = ds.filter((t) => names.includes(t.title.replace(/^Datasheet: /, "")));
    for (const name of new Set(names)) assert.ok(added.filter((t) => t.title === `Datasheet: ${name}`).length >= names.filter((x) => x === name).length, `${id} ${name}`);
    for (const t of added) {
      const c = cn.specTables.find((x) => x.n === t.n);
      assert.ok(c, `${id} n${t.n} có trong cn`);
      assert.deepEqual(c.rows, t.rows);
      const file = path.join(ROOT, "sources", id, `${t.n}.md`);
      assert.ok(fs.existsSync(file), file);
      const text = fs.readFileSync(file, "utf8"), lines = new Set(text.split(/\r?\n/).map((l) => l.trim()));
      assert.match(text, new RegExp(`^URL: ${t.url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "m"));
      for (const r of t.rows) assert.ok(lines.has(r.trim()), `${id} n${t.n}: ${r}`);
      assert.equal(C.sheetPick(id, t.rows).genset, t.title.replace(/^Datasheet: /, ""));
      assert.ok(cn.sources.some((s) => s.n === t.n && s.url === t.url), `${id} n${t.n} nguồn`);
    }
  }
  const pz = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "powerzoo.json"), "utf8"));
  assert.deepEqual(pz.filter((t) => NS.powerzoo.includes(t.n)).map((t) => t.title.replace(/^Datasheet: /, "")), ADDED.powerzoo);
});

test("cặp chữ KHÁC vẫn không nạp: sanq SQC95 (Governer Mechanical ↔ Electronic)", () => {
  const sq = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "sanq-power.json"), "utf8"));
  assert.ok(!sq.some((t) => t.title === "Datasheet: SQC95"));
});
