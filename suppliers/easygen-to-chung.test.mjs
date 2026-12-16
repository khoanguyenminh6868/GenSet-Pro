// easygen-to-chung (điều phối 15/12/2026, soát #1748 / #1763 O1): tờ Woodward n1004 là MỘT tờ chung easYgen-600 / 800. Dòng
// kích thước vỡ cột "| X | 166 | x 45 | mm3" là của easYgen-600 (209 × 166 × 45 mm3), trước đây rơi về cả hai model.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { controllerSheetFacts } from "./config-bot.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const s = JSON.parse(fs.readFileSync(path.join(ROOT, "cn", "woodward.json"), "utf8"));
const t = s.specTables.find((x) => x.n === 1004);
const facts = controllerSheetFacts(s, t);
const modelsOf = (line) => [...new Set(facts.filter((x) => x.f.line === line).map((x) => x.model))].sort();

test("tệp nguồn n1004 vẫn ghi đúng các dòng kích thước", () => {
  const src = fs.readFileSync(path.join(ROOT, "sources", "woodward", "1004.md"), "utf8").split("\n");
  const i = src.indexOf("| Case Dimension | easYgen-600: | 209");
  assert.ok(i > 0);
  assert.deepEqual(src.slice(i, i + 4), ["| Case Dimension | easYgen-600: | 209", "| X | 166 | x 45 | mm3", "| (Reverse polarity protected) | Supply. | easYgen-800: | 237", "| x | 172 | x 45 | mm3"]);
});

test("dòng kích thước của 600 chỉ là của EASYGEN600; dòng của 800 chỉ của EASYGEN800", () => {
  assert.deepEqual(modelsOf("| Case Dimension | easYgen-600: | 209"), ["EASYGEN600"]);
  assert.deepEqual(modelsOf("| X | 166 | x 45 | mm3"), ["EASYGEN600"]);
  assert.deepEqual(modelsOf("| x | 172 | x 45 | mm3"), ["EASYGEN800"]);
  assert.deepEqual(modelsOf("| x | 141 | mm2"), ["EASYGEN600"]);
  assert.deepEqual(modelsOf("| x | 160 | mm2"), ["EASYGEN800"]);
});

// easygen-2-dong (16/12/2026): hai dòng ghép hai cột tách thành phần chung (cả hai) + ô của 800 → mỗi model thêm 2 fact.
test("số dòng của hai model: 182 / 182 (trước ngoại lệ 180 / 181; trước easygen-2-dong 180 / 180)", () => {
  assert.equal(facts.filter((x) => x.model === "EASYGEN600").length, 182);
  assert.equal(facts.filter((x) => x.model === "EASYGEN800").length, 182);
});

test("ngoại lệ chỉ áp đúng NCC + n: cùng dòng ở bảng khác vẫn theo luật chung", () => {
  const other = { ...t, n: 9999 };
  const f2 = controllerSheetFacts(s, other).filter((x) => x.f.line === "| X | 166 | x 45 | mm3").map((x) => x.model).sort();
  assert.deepEqual(f2, ["EASYGEN600", "EASYGEN800"]);
});
