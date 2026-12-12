// gio-scfm-teksan (Khoa duyệt 12/12/2026; khảo sát nghiem-thu/kachai-gio-ket.md): (a) hipower ghi lưu lượng gió bằng scfm: "Cooling Air
// Flow" (cùng bảng có "Alternator fan air flow") = coolAir, "Alternator fan air flow" = airflow, số + "scfm" giữ như nguồn (không coi là
// cfm, không quy đổi); (b) teksan 11 bảng dọc: tổ máy là tiêu đề trang, dòng "Model" là động cơ (tệp nguồn ghi "| Engine" ngay trên),
// "Cooling Air Flow 60 Hz" ở khối động cơ = coolAir. Dòng thật trong suppliers/cn và suppliers/sources.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, N = globalThis.GenbidSpecNorm;
const sup = (id) => JSON.parse(fs.readFileSync(path.join(ROOT, "cn", `${id}.json`), "utf8"));
const specsOf = (recs, n, kind, key) => recs.filter((o) => o.n === n && o.kind === kind).flatMap((o) => (o.specs || []).filter((x) => x.key === key).map((x) => x.value));
const norm = (s, o, key) => { const sp = o.specs.find((x) => x.key === key), t = s.specTables[o.table]; const r = N.normalize(sp, { title: t.title, header: t.header, rows: t.rows }); return [r.num, r.unit, r.missing]; };

test("hipower n102: Cooling Air Flow 28,393 scfm = coolAir, Alternator fan air flow 2,839 scfm = airflow; số 28393 / 2839, đơn vị scfm", () => {
  const s = sup("hipower"), recs = CAT.fromSupplier(s, []);
  assert.deepEqual(specsOf(recs, 102, "engine", "coolAir"), ["28,393 scfm"]);
  assert.deepEqual(specsOf(recs, 102, "alternator", "airflow"), ["2,839 scfm"]);
  const e = recs.find((o) => o.n === 102 && o.kind === "engine");
  assert.equal(e.model, "TWD1683GE");
  assert.deepEqual(norm(s, e, "coolAir"), [28393, "scfm", []]);
  assert.deepEqual(norm(s, e, "airflow"), [2839, "scfm", []]);
  // n112: chỉ có dòng đầu phát → airflow, không coolAir.
  assert.deepEqual(specsOf(recs, 112, "alternator", "airflow"), ["2,098 scfm"]);
  assert.deepEqual(specsOf(recs, 112, "engine", "coolAir"), []);
  // 19 bảng có airflow, 12 bảng có coolAir.
  assert.equal(new Set(recs.filter((o) => (o.specs || []).some((x) => x.key === "airflow")).map((o) => o.n)).size, 19);
  assert.equal(new Set(recs.filter((o) => (o.specs || []).some((x) => x.key === "coolAir")).map((o) => o.n)).size, 12);
});

test("scfm không là cfm; airflow chỉ nhận thêm số + scfm (cfm / m3/h vẫn như cũ)", () => {
  const fits = (k, v) => CAT.SPEC[k].ok.test(v);
  assert.ok(fits("airflow", "2,839 scfm"));
  const r = N.normalize({ key: "coolAir", label: "Cooling Air Flow", value: "28,393 scfm" }, {});
  assert.deepEqual([r.num, r.unit], [28393, "scfm"]);
  const c = N.normalize({ key: "coolAir", label: "Cooling Air Flow", value: "6816 cfm" }, {});
  assert.equal(c.unit, "cfm");
});

test("teksan 11 bảng dọc: tổ máy = tiêu đề, động cơ = dòng Model, Cooling Air Flow 60 Hz = coolAir (m³/min)", () => {
  const s = sup("teksan"), recs = CAT.fromSupplier(s, []);
  const want = { 115: ["TJ12PE6", "403D-11G", "35,4 m3/min"], 122: ["TJ15PE6", "403D-15G", "49,8 m3/min"], 123: ["TJ17PE6", "403D-15G", "49,8 m3/min"], 131: ["TJ25BD6", "4M06G2D0/S", "74 m3/min"],
    132: ["TJ26PE6", "404D-22G", "46,8 m3/min"], 137: ["TJ30BD6", "4M06G4D0/S", "74 m3/min"], 142: ["TJ40PE6", "1103A-33G", "70 m3/min"], 146: ["TJ40BD6", "4M06G6D0/S", "58 m3/min"],
    160: ["TJ50BD6", "4M06G8D0/S", "103,3 m3/min"], 168: ["TJ60PE6", "1103A-33TG1", "70 m3/min"], 172: ["TJ70BD6", "4M06G10D0/S", "130 m3/min"] };
  for (const [n, [g, e, air]] of Object.entries(want)) {
    const o = recs.filter((x) => x.n === +n);
    assert.equal(o.length, 1, `n${n}`);
    assert.deepEqual([o[0].kind, o[0].genset, o[0].model, o[0].freq], ["engine", g, e, 60], `n${n}`);
    assert.deepEqual(specsOf(recs, +n, "engine", "coolAir"), [air], `n${n}`);
    // Tệp nguồn: "| Engine" ngay trên "| Model | <mã>" (đầu mục bị crawl bỏ khỏi specTables).
    const src = fs.readFileSync(path.join(ROOT, "sources", "teksan", `${n}.md`), "utf8").split("\n");
    const i = src.findIndex((l) => l.trim() === `| Model | ${e}`);
    assert.ok(i > 1 && src[i - 2].trim() === "| Engine" && /^\| Manufacturer \| (PERKINS|BAUDOUIN)$/.test(src[i - 1].trim()), `n${n}: ${src[i - 2]} / ${src[i - 1]}`);
    // Dòng Cooling Air Flow nằm trước "| Alternator" (khối động cơ).
    const j = src.findIndex((l) => /^\| Cooling Air Flow 60 Hz \|/.test(l));
    assert.ok(j > i && src.slice(i, j).every((l) => l.trim() !== "| Alternator"), `n${n}`);
  }
  const t115 = recs.find((x) => x.n === 115);
  assert.deepEqual(t115.power, { prime: { kVA: 11 }, standby: { kVA: 12 } });
  assert.deepEqual(norm(s, t115, "coolAir").slice(0, 2), [35.4, "m³/min"]);
  // Ngoài danh sách: n151–n154 (khí, không số) và bảng không dòng Model: không bản ghi mới.
  for (const n of [151, 152, 153, 154, 171]) assert.equal(recs.filter((x) => x.n === n).length, 0, `n${n}`);
  // Twin n103 y cũ (13 bản ghi).
  assert.equal(recs.filter((x) => x.n === 103).length, 13);
});

test("NCC khác: 'Cooling Air Flow 60 Hz' trong bảng dọc vẫn không là coolAir (danh sách chỉ teksan)", () => {
  const s = { id: "khac", status: "verified", specTables: [{ n: 115, title: "TJ12PE6", header: [], rows: sup("teksan").specTables.find((t) => t.n === 115).rows }] };
  assert.equal(CAT.fromSupplier(s, []).length, 0);
});
