// Prompt Phân tích / Chương V: tỉ số nén và vật liệu (Khoa 13/12/2026: "khi phân tích cần phân tích luôn về tỉ số nén và các yếu tố
// liên quan đến vật liệu"). Kiểm tĩnh: luật có trong prompt, hình dạng JSON không đổi (các khoá đầu ra mà web / bot đọc).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const KIT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "genbid-hsmt");
const read = (f) => fs.readFileSync(path.join(KIT, f), "utf8");

test("analysis-prompt.md: mục riêng tỉ số nén, mục riêng từng vật liệu, cảnh báo kèm việc cần chuẩn bị", () => {
  const p = read("analysis-prompt.md");
  const dom = p.slice(p.indexOf("## DOMAIN"), p.indexOf("## Nhiệm vụ"));
  assert.match(dom, /Compression ratio and materials \(Khoa, 2026-12-13/);
  assert.match(dom, /compression ratio[^\n]*an entry of its own \(item "Động cơ - tỷ số nén"/);
  assert.match(dom, /Never write a bare figure as a limit, nor a limit as a bare figure/);
  for (const part of ["alternator winding", "cylinder head", "busbars", "enclosure", "fuel tank", "base frame", "radiator", "exhaust pipe", "panel enclosure", "bolts"]) assert.ok(dom.includes(part), part);
  assert.match(dom, /engine maker's datasheet that states the compression ratio/);
  assert.match(dom, /never write that no engine or product meets it/);
  // Không đổi chỗ: luật câu hỏi làm rõ (giá trị thiết kế động cơ) vẫn đứng sau.
  assert.ok(dom.indexOf("Compression ratio and materials") < dom.indexOf("Technical questions for the investor"));
});

test("analysis-prompt.md: hình dạng JSON (ANALYSIS_SHAPE) giữ đủ khoá", () => {
  const p = read("analysis-prompt.md"), shape = p.slice(p.indexOf("## ANALYSIS_SHAPE"));
  const top = [...shape.matchAll(/^  "(\w+)":/gm)].map((m) => m[1]);
  assert.deepEqual(top, ["summary", "keyInfo", "generatorSets", "technicalSpecs", "contractTerms", "qualificationRequirements", "highlights", "requiredDocuments", "restrictiveClauses", "questionsForClarification"]);
  assert.match(shape, /"technicalSpecs": \[ \{ "item": string, "requirement": string, "quote": string\|null/);
  assert.match(shape, /"severity": "critical"\|"warning"\|"info", "category": "deadline"\|"eligibility"\|"technical"/);
});

test("specs-prompt.md: tỉ số nén và vật liệu, hình dạng JSON không đổi", () => {
  const p = read("specs-prompt.md");
  assert.match(p, /compression ratio, when stated, is an entry of its own \(item "Động cơ - tỷ số nén"\)/);
  assert.match(p, /Each material requirement the text states is an entry of its own/);
  const top = [...p.slice(p.indexOf("```")).matchAll(/^  "(\w+)":/gm)].map((m) => m[1]);
  assert.deepEqual(top, ["generatorCapacity", "generatorSets", "technicalSpecs", "_notes"]);
});
