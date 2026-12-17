// codex-nap-1612 (Khoa 16/12/2026 duyệt C3): tờ 1306C-E87TAG5 của dbg.co.th (n1143). Chữ PDF tách bằng poppler -bbox ghép theo
// tung độ (khối "General Data" của chữ -table lệch một dòng nhãn ↔ giá trị). Không lấy: "Induction System" (ô cắt sang dòng sau),
// "Cylinder Arrangement" (chữ, không là số xi lanh), "Total Lubrication System / Capacity" (nhãn hai dòng), kích thước một chiều,
// bảng tiêu hao (tiêu đề cột "1500 rev/min | 1800 rev/min" đè lên "l/hr | Imp gal/hr": không rõ cột).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { modelFacts } from "./config-bot.mjs";

const C = globalThis.GenbidCatalog;
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "perkins.json"), "utf8"));
const sheets = JSON.parse(fs.readFileSync(path.join(ROOT, "datasheets", "perkins.json"), "utf8"));
const only = { ...rec, specTables: rec.specTables.filter((t) => t.n === 1143) };

test("n1143: nguồn dbg.co.th, mọi dòng nguyên văn trong tệp, cn = datasheets", () => {
  const s = rec.sources.find((x) => x.n === 1143);
  assert.equal(s.url, "https://www.dbg.co.th/perkins/downloads/ss/1306C-E87TAG5.pdf");
  assert.equal(s.tier, "A");
  const text = fs.readFileSync(path.join(ROOT, s.file), "utf8"), lines = new Set(text.split(/\r?\n/));
  assert.equal(text.split("\n", 1)[0], `URL: ${s.url}`);
  assert.ok(lines.has("| 1306C-E87TAG5"));
  for (const q of s.quote) assert.ok(lines.has(q), q);
  const t = rec.specTables.filter((x) => x.n === 1143);
  assert.equal(t.length, 1);
  assert.equal(t[0].title, "Datasheet: 1306C-E87TAG5");
  for (const l of t[0].rows) assert.ok(lines.has(l), l);
  const d = sheets.find((x) => x.n === 1143);
  assert.deepEqual([d.title, d.rows], [t[0].title, t[0].rows]);
});

test("n1143 không dựng bản ghi danh mục", () => {
  const cat = C.build([only]);
  assert.deepEqual([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key), []);
});

test("n1143: hình học tự khớp (6 × π/4 × 116.6² × 135.9 = 8,71 L)", () => {
  assert.ok(Math.abs(6 * Math.PI / 4 * 116.6 ** 2 * 135.9 / 1e6 - 8.7) / 8.7 < 0.01);
});

test("modelFacts 1306C-E87TAG5", () => {
  const f = modelFacts({ engines: [{ key: C.keyOf("1306C-E87TAG5"), model: "1306C-E87TAG5", make: "Perkins", uses: [] }], alternators: [] }, [only]);
  assert.deepEqual((f.get(`engine:${C.keyOf("1306C-E87TAG5")}`) || []).map((x) => `${x.key}=${x.value}`).sort(),
    ["bore=116.6 x 135.9 mm", "compr=16.9:1", "cooling=Water-cooled", "cyl=6", "disp=8.7 litres", "engType=4 stroke"]);
});
