// node --test suppliers/so-hang-tiep-d.test.mjs — so-hang-tiep D (điều phối 15/12/2026): bộ đọc dung tích nước làm mát / dầu bôi trơn
// của spec-norm (capacity): "10.2 litres" → 10.2 L; ô chỉ có số mà nhãn ghi "(l)" → đơn vị theo nhãn; không có đơn vị ở đâu → số thiếu
// đơn vị (như trước); cách viết khác (khoảng "18-20", gallon, hai số) → bản chuẩn giữ NGUYÊN VĂN ô (chữ, missing "number-text").
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const docOf = (docs, key) => docs.find((d) => d.id === `engine:${key}`);
const of = (d, fid, id) => (d.fields[fid] || []).filter((it) => (it.ids || []).includes(id)).map((it) => [it.value, it.unit ?? null, it.raw, it.missing || []]);

test("Perkins 1103A-33TG1 n1032 '| Total coolant capacity | 10.2 litres' → 10.2 L (raw nguyên văn)", () => {
  const d = docOf(standardOf([load("perkins")]), "1103A33TG1");
  // Tờ perkins.com n1070 (PR #1696) cùng model: "10.2 (2.7)" dưới nhãn "litres (US gal)" → 10.2 L theo đơn vị nhãn (us-gal-tier4i,
  // Khoa chốt 15/12/2026), cùng số với n1032 nên một mục (raw của mục đầu "10.2 litres").
  assert.deepEqual(of(d, "coolant_capacity", "perkins"), [[10.2, "L", "10.2 litres", []]]);
});

test("Cummins KTA50-G3 n1001 '| Coolant capacity (l) | 152.0' → 152 L lấy đơn vị ở nhãn", () => {
  const d = docOf(standardOf([load("cummins-engines"), load("agg-fuzhou")]), "KTA50G3");
  assert.deepEqual(of(d, "coolant_capacity", "cummins-engines"), [[152, "L", "152.0", []]]);
});

test("khoảng '18-20' dưới nhãn '机油容量(L)' (aoke-yangzhou) → giữ nguyên văn, không chọn một đầu, không bỏ mục", () => {
  const d = docOf(standardOf([load("aoke-yangzhou")]), "YC6B180LD20");
  const xs = of(d, "oil_capacity", "aoke-yangzhou");
  assert.ok(xs.some(([v, u, raw, m]) => v === "18-20" && u === null && raw === "18-20" && m.includes("number-text")), JSON.stringify(xs));
});
