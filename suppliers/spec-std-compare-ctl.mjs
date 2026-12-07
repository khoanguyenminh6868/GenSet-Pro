// So khớp màn "Thông số" BỘ ĐIỀU KHIỂN với bản chuẩn (man-thong-so-bdk, Khoa chốt 02/12/2026): màn mới = nhóm `ctl` (web/spec-std.js
// ctlOf, đúng hàm trang dùng), THÊM vào chi tiết bộ điều khiển (không có số cũ để thay: e.specs rỗng).
//   node suppliers/spec-std-compare-ctl.mjs [--out <tệp.tsv>] [--md <tệp.md>]
// Chạy trên MỌI model bộ điều khiển của danh mục (dựng từ suppliers/cn), không lấy mẫu, không gọi mạng. Phép đo:
//   (1) KHỚP: mọi giá trị hiện ra (theo dòng, theo "mã") có trong bản chuẩn VÀ mọi giá trị bản chuẩn của 41 trường đều hiện (đọc độc
//       lập từ `doc.fields`, không qua ctlOf). "Mã" theo kiểu dòng: chữ (bool / chữ / số + đơn vị / số tổ máy + điều kiện), "loại=số"
//       (ngõ vào / ra, từ `parts`), "trường=tên nguồn nguyên văn" (bảo vệ / cảnh báo, từ `src`) và "trường bool=Có" (từ `fields`).
//   (2) MODEL KHÔNG DỮ LIỆU: không trường nào trong 41 trường → ctlOf null (không vẽ mục).
//   (3) KHÔNG BỊA: "Không" chỉ hiện khi nguồn ghi false; bool thiếu không thành dòng.
//   (4) TÊN CHUẨN: mỗi giá trị bảo vệ / cảnh báo có `id` thì mọi tên nguồn gộp vào nó phải ra đúng `id` đó (protCanonOf) và chữ hiện
//       bắt đầu bằng tên Việt của `id`; tên không khớp bảng hiện nguyên văn (đếm riêng "nguyên văn").
//   (5) CỠ PHẢN HỒI API: tổng byte JSON của `rowOf` (slim, không ids) cho các trường của nhóm, một lượt tải không `has`.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;
const ITEMS = STD.CTL_SECTIONS.flatMap(([, it]) => it);
const boolText = (v) => (v === true ? "Có" : v === false ? "Không" : `?${v}`);

// Giá trị mong đợi của một model, đọc độc lập: { khoá dòng → Set mã }.
export function expectedOf(fields) {
  const out = new Map();
  const put = (key, tok) => { if (!out.has(key)) out.set(key, new Set()); out.get(key).add(tok); };
  for (const [key, , kind, extra] of ITEMS) {
    const list = fields && Array.isArray(fields[key]) ? fields[key] : [];
    for (const it of list) {
      const v = it.value;
      if (kind === "b") put(key, boolText(v));
      else if (kind === "t") put(key, String(v).trim());
      else if (kind === "n") put(key, `${v} ${extra}`);
      else if (kind === "m") put(key, `${v} tổ máy${it.cond?.application ? ` — ${String(it.cond.application).trim()}` : ""}`);
      else if (kind === "io") put(key, `${v?.kind}=${v?.count}`);
      else if (kind === "p") put(key, `${key}=${String(v).trim()}`);
    }
    if (kind === "p") for (const [b] of extra) for (const it of fields && Array.isArray(fields[b]) ? fields[b] : []) put(key, `${b}=${boolText(it.value)}`);
  }
  return out;
}
export function shownOf(c) {
  const out = new Map();
  if (c) for (const s of c.sections) for (const r of s.rows) {
    const set = new Set();
    for (const v of r.values) {
      if (r.kind === "io") for (const p of v.parts) for (const n of p.counts) set.add(`${p.kind}=${n}`);
      else if (r.kind === "p" || r.kind === "es") {
        // Dòng "Dừng khẩn" (es) tách từ dòng Bảo vệ: tính vào khoá "protections" (tên nguồn + bool emergency_stop).
        const k = r.kind === "es" ? "protections" : r.key, no = r.kind === "es" ? v.text === "Không" : /nguồn ghi không có$/.test(v.text);
        for (const t of v.src) set.add(`${k}=${t}`);
        for (const f of v.fields) if (f !== k) set.add(`${f}=${no ? "Không" : "Có"}`);
      } else set.add(v.text);
    }
    const k = r.kind === "es" ? "protections" : r.key;
    out.set(k, new Set([...(out.get(k) || []), ...set]));
  }
  return out;
}
// Lỗi tên chuẩn của một model (đo 4) + số giá trị hiện nguyên văn.
export function canonCheck(c) {
  const bad = [];
  let raw = 0;
  const vi = new Map(STD.PROT_CANON.map(([id, t]) => [id, t]));
  if (c) for (const s of c.sections) for (const r of s.rows) if (r.kind === "p" || r.kind === "es") for (const v of r.values) {
    if (r.kind === "es") { if (v.id !== "emergency_stop" || !["Có", "Không"].includes(v.text)) bad.push(`dung-khan:${v.text}`); }
    else if (v.id === "emergency_stop" || (r.key !== "protections" && r.key !== "alarms")) bad.push(`dung-khan-trong-danh-sach:${v.text}`);
    if (!v.id) { raw++; if (v.src.length !== 1 || v.text !== v.src[0] || STD.protCanonOf(v.src[0]).id) bad.push(`nguyen-van:${v.text}`); continue; }
    if (r.kind === "p" && !v.text.startsWith(vi.get(v.id))) bad.push(`chu:${v.text}`);
    // Một tên nguồn có thể ra hai tên chuẩn (81O/U): tên nguồn phải có id của dòng trong danh sách id của nó.
    for (const t of v.src) if (!STD.protCanonOf(t).all.some((x) => x.id === v.id)) bad.push(`id:${t}→${v.id}`);
  }
  return { bad, raw };
}
export function classifyCtl(e, doc) {
  const fields = doc && doc.fields;
  const c = STD.ctlOf(fields), exp = expectedOf(fields), shown = shownOf(c);
  const cc = canonCheck(c), lines = c ? c.sections.flatMap((s) => s.rows) : [];
  const row = { key: e.key, model: e.model, kind: c ? "moi" : "khong", truong: shown.size, giaTri: [...shown.values()].reduce((n, s) => n + s.size, 0), thieuTrenMan: [], thuaTrenMan: [], khong: 0, sections: c ? c.sections.map((s) => s.vi).join("|") : "",
    dongHien: lines.reduce((n, r) => n + r.values.length, 0), bvDong: lines.filter((r) => r.kind === "p").reduce((n, r) => n + r.values.length, 0), nguyenVan: cc.raw, tenChuanSai: cc.bad };
  for (const [k, set] of exp) for (const t of set) if (!shown.get(k)?.has(t)) row.thieuTrenMan.push(`${k}=${t}`);
  for (const [k, set] of shown) for (const t of set) if (!exp.get(k)?.has(t)) row.thuaTrenMan.push(`${k}=${t}`);
  for (const set of shown.values()) for (const t of set) if (t === "Không" || t.endsWith("=Không")) row.khong++;
  if (!c && exp.size) row.thieuTrenMan.push("model-co-du-lieu-ma-khong-ve");
  if (c && !exp.size) row.thuaTrenMan.push("model-khong-du-lieu-ma-ve");
  return row;
}
export function compareCtl(entries, docs) {
  const rows = entries.map((e) => classifyCtl(e, docs.get(e.key)));
  const c = { models: rows.length, moi: 0, khong: 0, thieu: 0, thua: 0, khongCo: 0, giaTri: 0, dongHien: 0, bvModel: 0, bvDong: 0, nguyenVan: 0, tenChuanSai: 0 };
  for (const r of rows) {
    c[r.kind === "moi" ? "moi" : "khong"]++; c.thieu += r.thieuTrenMan.length; c.thua += r.thuaTrenMan.length; c.khongCo += r.khong; c.giaTri += r.giaTri;
    c.dongHien += r.dongHien; c.bvDong += r.bvDong; c.nguyenVan += r.nguyenVan; c.tenChuanSai += r.tenChuanSai.length; if (r.sections.includes("Bảo vệ, hiển thị")) c.bvModel++;
  }
  return { rows, counts: c };
}
export const tsvOf = ({ rows }) => ["key\tmodel\tloai\tso_truong\tso_gia_tri\tso_dong_hien\tdong_bao_ve_canh_bao\tkhoi\tthieu_tren_man\tthua_tren_man\tdong_khong\tnguyen_van\tten_chuan_sai",
  ...rows.map((r) => [r.key, r.model, r.kind, r.truong, r.giaTri, r.dongHien, r.bvDong, r.sections, r.thieuTrenMan.join(","), r.thuaTrenMan.join(","), r.khong, r.nguyenVan, r.tenChuanSai.join(",")].join("\t"))].join("\n") + "\n";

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
  const md = [`Bộ điều khiển, ${c.models} model trong danh mục:`, "", "| loại | số model |", "|---|---:|", `| màn mới có mục Thông số | ${c.moi} |`, `| không dữ liệu ${STD.CTL_FIELDS.length} trường: không vẽ mục | ${c.khong} |`,
    `| có khối "Bảo vệ, hiển thị" | ${c.bvModel} |`, `| giá trị bản chuẩn so được (tổng) | ${c.giaTri} |`, `| dòng con hiện trên màn (tổng) | ${c.dongHien} |`, `| dòng con Bảo vệ + Cảnh báo | ${c.bvDong} |`,
    `| tên bảo vệ / cảnh báo hiện nguyên văn (không khớp bảng) | ${c.nguyenVan} |`, `| lỗi tên chuẩn | ${c.tenChuanSai} |`, `| giá trị bản chuẩn KHÔNG hiện trên màn | ${c.thieu} |`, `| giá trị hiện trên màn KHÔNG có trong bản chuẩn | ${c.thua} |`, `| dòng "Không" (chỉ khi nguồn ghi false) | ${c.khongCo} |`,
    `| doc bộ điều khiển có dữ liệu mà không có ở danh mục | ${orphan} |`, `| phản hồi API (slim, ${all.length} dòng, ${withData} có trường) | ${bytes} byte (${(bytes / 1024).toFixed(1)} KB) |`].join("\n");
  console.log(md);
  if (opt("--out")) fs.writeFileSync(opt("--out"), tsvOf(res));
  if (opt("--md")) fs.writeFileSync(opt("--md"), `${md}\n`);
  if (c.thieu || c.thua || c.tenChuanSai || orphan) process.exitCode = 1;
}
