// codex-nap-1612 (Khoa 16/12/2026 duyệt C2): ba trang sản phẩm listerpetter.com cho mã gốc LP322EVG1 / LP322EVG2 / LP430EVG2
// (n1018–1020, cùng cách n1012 LP311EVG1), không gán cho mã "_sNNN" của khảo sát.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "lister-petter.json"), "utf8"));
const sheets = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "lister-petter.json"), "utf8"));
const SHEETS = { 1018: "LP322EVG1", 1019: "LP322EVG2", 1020: "LP430EVG2" };
const NS = Object.keys(SHEETS).map(Number);
const only = { ...rec, specTables: rec.specTables.filter((t) => NS.includes(t.n)) };
const facts = (model) => {
  const f = modelFacts({ engines: [{ key: C.keyOf(model), model, make: "Lister Petter", uses: [] }], alternators: [] }, [only]);
  return (f.get(`engine:${C.keyOf(model)}`) || []).map((x) => `${x.key}=${x.value}`).sort();
};

test("n1018–1020: nguồn listerpetter.com đúng trang của mã, mọi dòng nguyên văn trong tệp, cn = datasheets", () => {
  for (const [n, model] of Object.entries(SHEETS).map(([n, m]) => [Number(n), m])) {
    const s = rec.sources.find((x) => x.n === n);
    assert.equal(s.url, `https://listerpetter.com/product/${model.toLowerCase()}/`);
    assert.equal(s.tier, "A");
    const text = fs.readFileSync(path.join(ROOT, s.file), "utf8"), lines = new Set(text.split(/\r?\n/));
    assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
    assert.ok(text.includes(`# Mercury Max ${model} - Lister Petter`));
    for (const q of s.quote) assert.ok(lines.has(q), q);
    const t = rec.specTables.filter((x) => x.n === n);
    assert.equal(t.length, 1);
    assert.equal(t[0].title, `Datasheet: Mercury Max ${model} - Lister Petter`);
    for (const l of t[0].rows) assert.ok(lines.has(l), `n${n}: ${l}`);
    const d = sheets.find((x) => x.n === n);
    assert.deepEqual([d.title, d.rows], [t[0].title, t[0].rows]);
  }
  assert.ok(!/_s\d/.test(JSON.stringify(only.specTables)), "không gán cho mã _sNNN");
});

test("bảng mới không dựng bản ghi danh mục", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), []);
});

test("modelFacts: số của đúng trang, theo đúng mã", () => {
  assert.deepEqual(facts("LP322EVG1").filter((x) => /^(cyl|disp|compr|bore|asp)=/.test(x)),
    ["asp=Natural", "bore=94 × 107", "compr=18.0:1", "cyl=3L", "disp=2.2 litres"]);
  assert.deepEqual(facts("LP322EVG2").filter((x) => /^(cyl|disp|compr|bore|asp)=/.test(x)),
    ["asp=Turbo & Intercooler", "bore=94 × 107", "compr=17.5:1", "cyl=3L", "disp=2.2 litres"]);
  assert.deepEqual(facts("LP430EVG2").filter((x) => /^(cyl|disp|compr|bore|asp)=/.test(x)),
    ["asp=Turbo", "bore=94 × 107", "compr=17.5:1", "cyl=4L", "disp=3.0 litres"]);
});
