// So khớp màn "Thông số" BỘ ĐIỀU KHIỂN với bản chuẩn (man-thong-so-bdk, Khoa chốt 02/12/2026): màn mới = nhóm `ctl` (web/spec-std.js
// ctlOf, đúng hàm trang dùng), THÊM vào chi tiết bộ điều khiển (không có số cũ để thay: e.specs rỗng).
//   node suppliers/spec-std-compare-ctl.mjs [--out <tệp.tsv>] [--md <tệp.md>]
// Chạy trên MỌI model bộ điều khiển của danh mục (dựng từ suppliers/cn), không lấy mẫu, không gọi mạng. Phép đo:
//   (1) KHỚP: mọi giá trị hiện ra (theo trường, theo chữ) có trong bản chuẩn VÀ mọi giá trị bản chuẩn của 28 trường đều hiện (đọc độc lập
//       từ `doc.fields`, không qua ctlOf).
//   (2) MODEL KHÔNG DỮ LIỆU: không trường nào trong 28 trường → ctlOf null (không vẽ mục).
//   (3) KHÔNG BỊA: "Không" chỉ hiện khi nguồn ghi false; bool thiếu không thành dòng.
//   (4) CỠ PHẢN HỒI API: tổng byte JSON của `rowOf` (slim, không ids) cho các trường của nhóm, một lượt tải không `has`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;

// Giá trị mong đợi của một model, đọc độc lập: { trường → Set chữ }.
export function expectedOf(fields) {
  const out = new Map();
  for (const key of STD.CTL_FIELDS) {
    const kind = STD.CTL_SECTIONS.flatMap(([, it]) => it).find(([k]) => k === key)[2];
    const list = fields && Array.isArray(fields[key]) ? fields[key] : [];
    if (!list.length) continue;
    out.set(key, new Set(list.map((it) => (kind === "b" ? (it.value === true ? "Có" : it.value === false ? "Không" : `?${it.value}`) : String(it.value).trim()))));
  }
  return out;
}
export function shownOf(c) {
  const out = new Map();
  if (c) for (const s of c.sections) for (const r of s.rows) out.set(r.key, new Set(r.values.map((v) => v.text)));
  return out;
}
export function classifyCtl(e, doc) {
  const fields = doc && doc.fields;
  const c = STD.ctlOf(fields), exp = expectedOf(fields), shown = shownOf(c);
  const row = { key: e.key, model: e.model, kind: c ? "moi" : "khong", truong: shown.size, giaTri: [...shown.values()].reduce((n, s) => n + s.size, 0), thieuTrenMan: [], thuaTrenMan: [], khong: 0, sections: c ? c.sections.map((s) => s.vi).join("|") : "" };
  for (const [k, set] of exp) for (const t of set) if (!shown.get(k)?.has(t)) row.thieuTrenMan.push(`${k}=${t}`);
  for (const [k, set] of shown) for (const t of set) if (!exp.get(k)?.has(t)) row.thuaTrenMan.push(`${k}=${t}`);
  for (const set of shown.values()) if (set.has("Không")) row.khong++;
  if (!c && exp.size) row.thieuTrenMan.push("model-co-du-lieu-ma-khong-ve");
  if (c && !exp.size) row.thuaTrenMan.push("model-khong-du-lieu-ma-ve");
  return row;
}
export function compareCtl(entries, docs) {
  const rows = entries.map((e) => classifyCtl(e, docs.get(e.key)));
  const c = { models: rows.length, moi: 0, khong: 0, thieu: 0, thua: 0, khongCo: 0, giaTri: 0 };
  for (const r of rows) { c[r.kind === "moi" ? "moi" : "khong"]++; c.thieu += r.thieuTrenMan.length; c.thua += r.thuaTrenMan.length; c.khongCo += r.khong; c.giaTri += r.giaTri; }
  return { rows, counts: c };
}
export const tsvOf = ({ rows }) => ["key\tmodel\tloai\tso_truong\tso_gia_tri\tkhoi\tthieu_tren_man\tthua_tren_man\tdong_khong",
  ...rows.map((r) => [r.key, r.model, r.kind, r.truong, r.giaTri, r.sections, r.thieuTrenMan.join(","), r.thuaTrenMan.join(","), r.khong].join("\t"))].join("\n") + "\n";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
  const { rowOf } = await import(pathToFileURL(path.join(ROOT, "..", "web", "api", "specstd.js")).href);
  const dir = path.join(ROOT, "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
  const built = globalThis.GenbidCatalog.build(list);
  const all = standardOf(list, { built }).filter((d) => d.part === "controller");
  const docs = new Map(all.map((d) => [d.key, d]));
  const res = compareCtl(built.controllers, docs);
  const known = new Set(built.controllers.map((e) => e.key)), orphan = all.filter((d) => !known.has(d.key) && STD.ctlOf(d.fields)).length;
  // Cỡ phản hồi: đúng hình PostgREST → rowOf (slim, không ids / unread, không `full`), các trang 1000 dòng (256 doc = một trang).
  const wire = all.map((d) => rowOf({ id: d.id || `controller:${d.key}`, hash: d.hash || "h", model: d.fields?.model?.[0]?.value ?? null, make: d.fields?.brand?.[0]?.value ?? null,
    ...Object.fromEntries(STD.CTL_FIELDS.map((f) => [`f_${f}`, d.fields?.[f] ?? null])) }, STD.CTL_FIELDS, false, false, false));
  const bytes = Buffer.byteLength(JSON.stringify(wire)), withData = wire.filter((r) => Object.keys(r.fields).length).length;
  const c = res.counts;
  const md = [`Bộ điều khiển, ${c.models} model trong danh mục:`, "", "| loại | số model |", "|---|---:|", `| màn mới có mục Thông số | ${c.moi} |`, `| không dữ liệu 28 trường: không vẽ mục | ${c.khong} |`,
    `| giá trị hiện trên màn (tổng) | ${c.giaTri} |`, `| giá trị bản chuẩn KHÔNG hiện trên màn | ${c.thieu} |`, `| giá trị hiện trên màn KHÔNG có trong bản chuẩn | ${c.thua} |`, `| dòng "Không" (chỉ khi nguồn ghi false) | ${c.khongCo} |`,
    `| doc bộ điều khiển có dữ liệu mà không có ở danh mục | ${orphan} |`, `| phản hồi API (slim, ${all.length} dòng, ${withData} có trường) | ${bytes} byte (${(bytes / 1024).toFixed(1)} KB) |`].join("\n");
  console.log(md);
  if (opt("--out")) fs.writeFileSync(opt("--out"), tsvOf(res));
  if (opt("--md")) fs.writeFileSync(opt("--md"), `${md}\n`);
  if (c.thieu || c.thua || orphan) process.exitCode = 1;
}
