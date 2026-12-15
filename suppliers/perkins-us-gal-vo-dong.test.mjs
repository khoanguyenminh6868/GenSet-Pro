// node --test suppliers/perkins-us-gal-vo-dong.test.mjs — perkins-us-gal-vo-dong (Khoa duyệt 15/12/2026, cau-hoi/us-gal-tier4i C1 nhánh
// dieu-phoi): tờ perkins.com n1090 / n1057 ghi nhãn "…, litres" rồi "(US gal)" ở HÀNG SAU của tệp nguồn, nên bảng chỉ có "…, litres". NGOẠI
// LỆ TƯỜNG MINH (web/spec-norm.js US_GAL_SPLIT: NCC + n + dòng nguyên văn) đọc như luật "litres (US gal)": số đầu + L. Không nới luật chung:
// nhãn chỉ "litres" ở nơi khác, ô khoảng (C2) vẫn như cũ.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf } from "./spec-standard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SN = globalThis.GenbidSpecNorm;
const load = (id) => JSON.parse(fs.readFileSync(path.join(HERE, "cn", `${id}.json`), "utf8"));
const docOf = (docs, key) => docs.find((d) => d.id === `engine:${key}`);
const of = (d, fid, id) => (d.fields[fid] || []).filter((it) => (it.ids || []).includes(id)).map((it) => [it.value, it.unit ?? null, it.missing || []]);
const src = (n) => fs.readFileSync(path.join(HERE, "sources", "perkins", `${n}.md`), "utf8").split(/\r?\n/);

test("tệp nguồn còn đúng hai hàng vỡ dòng mà ngoại lệ dựa vào (dòng đổi → xem lại ngoại lệ)", () => {
  const a = src(1090), b = src(1057);
  assert.equal(a[66], "| Total lubricating oil capacity, litres | 62 (16.4) | 68 (18)");
  assert.equal(a[67], "(US gal)");
  assert.equal(b[76], "| Total coolant capacity, litres | 2.6 (0.7) | 5.2 | (1.4) | 6.0 | (1.6)");
  assert.equal(b[77], "(US gal)");
});

test("bản chuẩn: dầu 2806A-E18TAG1A / TAG2 / TAG3 62 L, TTAG4–7 68 L; nước làm mát 403F-15G 6 L, 403J-07G 2.6 L (hết ô chữ 'A (B)')", () => {
  const docs = standardOf([load("perkins")]);
  for (const m of ["2806AE18TAG1A", "2806AE18TAG2", "2806AE18TAG3"]) assert.deepEqual(of(docOf(docs, m), "oil_capacity", "perkins"), [[62, "L", []]], m);
  for (const m of ["2806AE18TTAG4", "2806AE18TTAG5", "2806AE18TTAG6", "2806AE18TTAG7"]) assert.deepEqual(of(docOf(docs, m), "oil_capacity", "perkins"), [[68, "L", []]], m);
  assert.deepEqual(of(docOf(docs, "403F15G"), "coolant_capacity", "perkins"), [[6, "L", []]]);
  assert.deepEqual(of(docOf(docs, "403J07G"), "coolant_capacity", "perkins"), [[2.6, "L", []]]);
});

test("ngoại lệ chỉ đúng NCC + n + dòng: NCC khác, n khác, dòng khác, nhãn chỉ 'litres' → vẫn chưa đọc ra số", () => {
  const rec = (o) => SN.normalizeRecord({ kind: "engine", supplierId: "perkins", n: 1090, line: "| Total lubricating oil capacity, litres | 62 (16.4)", specs: [{ key: "oil", label: "Total lubricating oil capacity, litres", value: "62 (16.4)" }], ...o })[0];
  assert.equal(rec({}).num, 62);
  assert.equal(rec({}).unit, "L");
  assert.ok(rec({ supplierId: "fg-wilson" }).missing.includes("value"));
  assert.ok(rec({ n: 1091 }).missing.includes("value"));
  assert.ok(rec({ line: "| Total lubricating oil capacity, litres | 62 (16.4) | 68 (18)" }).missing.includes("value"));
  assert.ok(rec({ specs: [{ key: "oil", label: "Total lubricating oil capacity, litres", value: "62 (16)" }], line: "| Total lubricating oil capacity, litres | 62 (16)" }).missing.includes("value"));
  // normalize một ô không có NCC / n: luật chung, nhãn chỉ "litres" → missing value như trước
  assert.ok(SN.normalize({ key: "oil", label: "Total lubricating oil capacity, litres", value: "62 (16.4)" }).missing.includes("value"));
});
