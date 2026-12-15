// node --test suppliers/pdf-cau-8-pr2.test.mjs — PDF câu 8 PR 2 (Khoa 13/12/2026): loại máy (genset.genset_type, khoá gsType) và cấp
// ISO 8528-5 (genset.iso8528_class, khoá iso8528) đọc từ tờ PDF khi tờ ghi nguyên văn; chỉ bộ đọc tờ (SHEET_PICK) đặt hai khoá này
// (nhãn của SPEC không khớp gì), nên bảng của NCC khác không đổi. Thương hiệu, nơi sản xuất, bước tải: tờ không ghi → không có khoá.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const C = globalThis.GenbidCatalog;
const { standardOf } = await import("./spec-standard.mjs");
const IDS = ["pauway-tianjin", "voltgent", "kaihua-genset"];
const S = Object.fromEntries(IDS.map((id) => [id, JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"))]));
const recs = Object.fromEntries(IDS.map((id) => [id, C.fromSupplier(S[id], []).filter((o) => o.kind === "engine" && C.isSheetNo(o.n))]));
const tally = (id) => {
  const c = {};
  for (const o of recs[id]) for (const sp of o.specs.filter((x) => x.key === "gsType" || x.key === "iso8528")) c[`${sp.key}=${sp.value}`] = (c[`${sp.key}=${sp.value}`] || 0) + 1;
  return c;
};

test("số giá trị đọc được theo NCC", () => {
  assert.deepEqual(tally("pauway-tianjin"), { "gsType=开式": 354, "iso8528=G3": 434, "iso8528=G2": 47 });
  // PDF câu 8 PR 3: 35 / 42 tờ Industrial Range có dòng kích thước của chính tổ máy (cột Constructure "Open set" / "Silent set").
  assert.deepEqual(tally("voltgent"), { "gsType=OPEN + SILENT": 457, "gsType=SILENT": 71, "gsType=Open set": 35, "gsType=Silent set": 35 });
  assert.deepEqual(tally("kaihua-genset"), { "gsType=Open": 27, "gsType=Silent": 27, "gsType=open type": 242, "gsType=Soundproof Type": 159 });
});

test("mỗi giá trị có nguyên văn trong một dòng đã giữ của chính tờ", () => {
  for (const id of IDS) for (const o of recs[id]) {
    const t = S[id].specTables.find((x) => x.n === o.n);
    for (const sp of o.specs.filter((x) => x.key === "gsType" || x.key === "iso8528")) {
      assert.ok(t.rows.some((r) => r.includes(sp.value)), `${id} n${o.n} ${sp.key}=${sp.value}`);
      if (sp.key === "iso8528") assert.ok(t.rows.some((r) => r.includes(`根据ISO 8528-5，发电机组符合${sp.value}`)), `${id} n${o.n}`);
    }
  }
});

test("không đọc danh sách tuỳ chọn là loại máy (pauway ◇ 拖车式, kaihua Trailer type), không đọc 标准型 / 静音型 N/A", () => {
  for (const id of IDS) for (const o of recs[id]) for (const sp of o.specs.filter((x) => x.key === "gsType")) assert.ok(!/拖车|trailer|mobile|移动|标准型|静音型/i.test(sp.value), `${id} ${sp.value}`);
});

test("bảng không phải tờ (mọi NCC) không cho gsType / iso8528", () => {
  const dir = path.join(ROOT, "cn");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    if (!s.specTables?.length || s.status === "incomplete") continue;
    // fg-wilson: tờ "Governing Class | ISO 8528 Gx" cũng cho iso8528 (on-ap-on-tan-sua C4, Khoa duyệt 15/12/2026), chỉ ở bảng tờ.
    const parts = new Set(s.specTables.filter((t) => [...IDS, "fg-wilson"].includes(s.id) && C.isSheetNo(t.n)).map((t) => t.n));
    for (const o of C.fromSupplier(s, [])) if (!parts.has(o.n)) assert.ok(!(o.specs || []).some((sp) => sp.key === "gsType" || sp.key === "iso8528"), `${s.id} n${o.n}`);
  }
});

test("bản chuẩn: genset_type / iso8528_class ở doc tổ máy của ba NCC", () => {
  const docs = standardOf(IDS.map((id) => S[id]));
  const p = docs.find((d) => d.id === "genset:pauway-tianjin").models;
  const any = Object.values(p).find((m) => m.fields.iso8528_class);
  assert.ok(any && ["G2", "G3"].includes(any.fields.iso8528_class[0].value));
  assert.ok(Object.values(p).filter((m) => m.fields.iso8528_class).length >= 470);
  assert.ok(Object.values(p).every((m) => (m.fields.iso8528_class || []).every((x) => ["G2", "G3"].includes(x.value) && !(x.missing || []).length)));
  const v = docs.find((d) => d.id === "genset:voltgent").models;
  assert.ok(Object.values(v).some((m) => (m.fields.genset_type || []).some((x) => x.value === "OPEN + SILENT")));
  const k = docs.find((d) => d.id === "genset:kaihua-genset").models;
  assert.ok(Object.values(k).some((m) => (m.fields.genset_type || []).some((x) => x.value === "Soundproof Type")));
  // không trường thương hiệu / nơi sản xuất / bước tải nào lấy từ tờ
  for (const d of docs.filter((x) => x.part === "genset")) for (const m of Object.values(d.models)) for (const f of ["brand", "made_in", "load_step"]) assert.ok(!(m.fields[f] || []).some((x) => x.src && C.isSheetNo(x.src.n)), `${d.id} ${f}`);
});
