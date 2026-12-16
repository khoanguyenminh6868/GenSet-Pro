// agy-nap-lo5 bộ điều khiển (Khoa 16/12/2026): tờ / sổ SmartGen HGM1790N (smartgen.cn) nạp bằng maker-datasheets.mjs (nhánh
// controller_maker: giữ mọi dòng trừ chân trang, tiêu đề là dòng đầu nêu model) vào smartgen n1015.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { controllerSheetFacts } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const rec = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "smartgen.json"), "utf8"));
const sp = (s) => String(s).replace(/\s+/g, " ").trim();

test("smartgen n1015: nguồn tier A trên smartgen.cn, tiêu đề HGM1790N, mọi dòng có nguyên văn trong tệp nguồn", () => {
  const s = rec.sources.find((x) => x.n === 1015);
  assert.ok(s && s.tier === "A");
  assert.match(new URL(s.url).hostname, /(^|\.)smartgen\.cn$/);
  const t = rec.specTables.find((x) => x.n === 1015);
  assert.equal(t.title, "Datasheet: HGM1790N");
  const lines = new Set(fs.readFileSync(path.join(ROOT, s.file), "utf8").split(/\r?\n/).map(sp));
  for (const l of t.rows) assert.ok(lines.has(sp(l)), l);
});

test("controllerSheetFacts gắn dòng của tờ cho HGM1790N", () => {
  const t = rec.specTables.find((x) => x.n === 1015);
  const models = new Set(controllerSheetFacts(rec, t).map((x) => x.model));
  assert.ok(models.has("HGM1790N"), [...models].join(", "));
});
