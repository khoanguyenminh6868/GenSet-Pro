// node --test suppliers/cong-suat-ghi-sai.test.mjs — cong-suat-ghi-sai (Khoa duyệt 14/12/2026 "ok, làm như đề xuất"): công suất tổ máy
// mà trang NCC ghi sai, sửa / bỏ trống bằng NGOẠI LỆ TƯỜNG MINH từng dòng (`fixpower`, CONG_SUAT_GHI_SAI của web/catalog.js).
// Bảng nguồn giữ nguyên văn; nguồn đổi chữ / số thì ngoại lệ hết hiệu lực. 65 ô sửa + 55 ô bỏ trống (elitech n1001, depco
// n2257 / n2631, keypower n987 / n847 / n647 / n725). Dòng nguồn thật của suppliers/cn.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf } from "./spec-standard.mjs";
import { flagRows } from "./row-flags.mjs";
import "../web/to-may.js";
import { gensetModelOf } from "../web/api/specstd.js";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const C = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const IDS = ["elitech-power", "depco-power", "keypower"];
const recsOf = (id, n) => C.fromSupplier(sup(id)).filter((r) => r.n === n);
const one = (rs, genset, kind = "engine") => { const x = rs.filter((r) => r.genset === genset && r.kind === kind); assert.equal(x.length, 1, `${genset} ${kind}`); return x[0]; };

test("bảng nguồn giữ nguyên văn: 53 dòng EPS…SDA-3(B), tên = số trong link", () => {
  const rows = sup("elitech-power").specTables.filter((t) => t.n === 1001).flatMap((t) => t.rows).filter((r) => /\| SDEC \|/.test(r) && /SDA-3B? \|/.test(r));
  assert.equal(rows.length, 53);
  for (const r of rows) {
    const c = r.split("|").map((x) => x.trim());
    assert.equal(c[1].match(/^EPS([\d.]+)SDA/)[1], c[9].match(/-sdec-([\d.]+)kva-/)[1], r);
  }
});

test("elitech n1001: 51 dòng prime kVA = số trong tên, standby trống, không kW; EPS625SDA-3 / -3B y nguồn", () => {
  const rs = recsOf("elitech-power", 1001).filter((r) => /SDA-3B?$/.test(r.genset || ""));
  assert.equal(rs.length, 53);
  let fixed = 0;
  for (const r of rs) {
    const name = Number(r.genset.match(/^EPS([\d.]+)SDA/)[1]);
    if (name === 625) { assert.deepEqual(r.power, { prime: { kVA: 625 }, standby: { kVA: 688 } }); assert.equal(r.powerFixed, undefined); continue; }
    assert.deepEqual(r.power, { prime: { kVA: name } }, r.genset);
    assert.deepEqual(r.powerFixed.map((f) => [f.level, f.unit, f.to]), [["prime", "kVA", name], ["standby", "kVA", null]]);
    assert.ok(r.powerFixed.every((f) => f.why && f.src && f.khoa === "Khoa 14/12/2026 (cong-suat-ghi-sai)"));
    fixed++;
  }
  assert.equal(fixed, 51);
  const r8 = one(rs, "EPS8SDA-3");
  assert.deepEqual(r8.powerFixed.map((f) => f.from), [20, 22]);
  assert.ok(r8.line.includes("| 20KVA | 22KVA |"), "dòng nguồn giữ số cũ");
});

test("depco n2257 / n2631: số theo phần đầu chính trang (cả bản ghi đầu phát cùng dòng)", () => {
  assert.deepEqual(one(recsOf("depco-power", 2257), "DPK-DM-275").power, { prime: { kW: 200, kVA: 250 }, standby: { kW: 220, kVA: 275 } });
  const r = recsOf("depco-power", 2631);
  for (const kind of ["engine", "alternator"]) assert.deepEqual(one(r, "DPK-DB-44", kind).power, { prime: { kW: 32, kVA: 40 }, standby: { kW: 35, kVA: 44 } }, kind);
  // Căn cứ: phần đầu chính trang có đúng các số đó.
  for (const [n, nums] of [[2257, ["200", "250", "220", "275"]], [2631, ["32", "40", "35", "44"]]]) {
    const L = fs.readFileSync(path.join(ROOT, "sources", "depco-power", `${n}.md`), "utf8").split(/\r?\n/);
    for (const [i, lab] of ["PRP (kW):", "PRP (kVA):", "ESP (kW):", "ESP (kVA):"].entries()) assert.equal(L[L.indexOf(lab) + 1].trim(), nums[i], `${n} ${lab}`);
  }
});

test("keypower: n987 standby theo tờ n1260, n847 prime + standby, n647 / n725 bỏ standby giữ prime", () => {
  assert.deepEqual(one(recsOf("keypower", 987), "KPX-W3750P").power, { prime: { kVA: 3750, kW: 3000 }, standby: { kVA: 4125, kW: 3300 } });
  assert.deepEqual(one(recsOf("keypower", 847), "KP-B600P").power, { prime: { kVA: 600, kW: 480 }, standby: { kVA: 660, kW: 528 } });
  assert.deepEqual(one(recsOf("keypower", 647), "KPX-H344P").power, { prime: { kVA: 344, kW: 275 } });
  assert.deepEqual(one(recsOf("keypower", 725), "KPX-F63P").power, { prime: { kVA: 63, kW: 50 } });
  assert.ok(fs.readFileSync(path.join(ROOT, "sources", "keypower", "1260.md"), "utf8").includes("| Power | kW/kVA | 3000/ 3750 | 3300/ 4125"));
  assert.ok(fs.readFileSync(path.join(ROOT, "sources", "keypower", "847.md"), "utf8").includes("KP-B600P 50Hz 480kW 600kVA"));
});

test("đếm: 65 ô sửa, 55 ô bỏ trống (mỗi dòng nguồn một lần)", () => {
  let fix = 0, drop = 0;
  // Chỉ mục của việc này (cong-suat-5-dong thêm mục depco khác, đếm ở cong-suat-5-dong.test.mjs).
  for (const id of IDS) for (const r of C.fromSupplier(sup(id))) if (r.kind === "engine") for (const f of r.powerFixed || []) if (f.khoa === "Khoa 14/12/2026 (cong-suat-ghi-sai)") f.to == null ? drop++ : fix++;
  assert.equal(fix, 65);
  assert.equal(drop, 55);
});

test("ca âm: nguồn đổi số / chữ dòng → ngoại lệ không khớp, đọc như cũ", () => {
  const s = sup("elitech-power");
  for (const t of s.specTables) if (t.n === 1001) t.rows = t.rows.map((x) => x.replace("| EPS8SDA-3 | SDEC | 20KVA |", "| EPS8SDA-3 | SDEC | 21KVA |"));
  const r = C.fromSupplier(s).find((x) => x.n === 1001 && x.genset === "EPS8SDA-3");
  assert.deepEqual(r.power, { prime: { kVA: 21 }, standby: { kVA: 22 } });
  assert.equal(r.powerFixed, undefined);
  const k = sup("keypower");
  for (const t of k.specTables) if (t.n === 725) t.rows = t.rows.map((x) => x.replace("Standby Power (kW/kVA): 47/59", "Standby Power (kW/kVA): 55/69"));
  assert.deepEqual(C.fromSupplier(k).find((x) => x.n === 725 && x.genset === "KPX-F63P").power, { prime: { kVA: 63, kW: 50 }, standby: { kVA: 69, kW: 55 } });
});

test("cờ absurd dung tích của depco n2257 DPK-DM-275 tự hết (kW đã sửa)", () => {
  const { flags } = flagRows([sup("depco-power")]);
  const f = [...flags.values()].filter((x) => x.o.n === 2257 && x.o.genset === "DPK-DM-275");
  assert.ok(!f.some((x) => x.reasons.some((r) => r.code === "absurd")), JSON.stringify(f.map((x) => x.reasons)));
});

test("bản chuẩn + tab Tổ máy: số đã sửa, mang dấu, raw là ô nguồn số cũ; danh sách = bản chuẩn", () => {
  const S = IDS.map(sup);
  const docs = standardOf(S, { oneSource: [] }).filter((d) => d.part === "genset");
  const model = (sid, name) => { const d = docs.find((x) => x.supplierId === sid || x.id === `genset:${sid}`); const m = d && Object.values(d.models || {}).find((x) => x.model === name); assert.ok(m, `${sid} ${name}`); return m; };
  const p8 = model("elitech-power", "EPS8SDA-3").fields.power;
  assert.deepEqual(p8.map((x) => x.value), [{ rating: "prime", kva: 8, kw: null, hz: 50 }]);
  assert.equal(p8[0].raw, "20"); // cellWith: số cũ của nguồn (ô "20KVA"), không phải số đã sửa
  assert.deepEqual(p8[0].fixed, { cells: [{ unit: "kVA", from: 20, to: 8 }], khoa: "Khoa 14/12/2026 (cong-suat-ghi-sai)" });
  const p625 = model("elitech-power", "EPS625SDA-3").fields.power;
  assert.ok(p625.every((x) => !x.fixed));
  const pk = model("keypower", "KP-B600P").fields.power;
  // keypower-207 việc 4: tờ OCR của chính máy (p455, cổng loại oan vì ô model, soát mắt) in đúng số đã sửa 480/600 · 528/660 →
  // bản chuẩn lấy ô tờ (không cần sửa); không có tờ thì là số đã sửa của trang n847.
  assert.deepEqual(pk.map((x) => [x.value.rating, x.value.kw, x.value.kva]), [["prime", 480, 600], ["standby", 528, 660]]);
  assert.ok(pk.every((x) => x.fixed || C.isSheetNo(x.src?.n)), JSON.stringify(pk.map((x) => x.src)));
  // Danh sách tab Tổ máy (danh mục trên máy) = bản chuẩn, dòng sửa mang dấu ở cột Công suất.
  const rows = TM.indexOf(C.build(S), C.gensetKeyOf);
  const r8 = rows.find((r) => r.sid === "elitech-power" && r.model === "EPS8SDA-3");
  assert.deepEqual(r8.power, [{ rating: "prime", kva: 8, kw: null, hz: 50 }]);
  assert.equal(r8.powerFixed, true);
  assert.match(TM.listHtml([r8], {}), /công suất đã sửa/);
  assert.equal(rows.find((r) => r.sid === "elitech-power" && r.model === "EPS625SDA-3").powerFixed, undefined);
  // API (gensetModelOf) giữ dấu `fixed` chỉ với `khoa`, không số nguồn.
  const api = gensetModelOf({ id: "genset:elitech-power", hash: "h" }, model("elitech-power", "EPS8SDA-3"), "EPS8SDA3", "model");
  assert.deepEqual(api.fields.power[0].fixed, { khoa: "Khoa 14/12/2026 (cong-suat-ghi-sai)" });
  assert.equal(api.fields.power[0].raw, undefined);
  const html = TM.detailHtml(r8, api, {});
  assert.match(html, /đã sửa theo ngoại lệ, Khoa duyệt 14\/12\/2026/);
  assert.doesNotMatch(html.replace(/<code>[\s\S]*?<\/code>/g, ""), /20 kVA/, "không in số cũ của nguồn");
});
