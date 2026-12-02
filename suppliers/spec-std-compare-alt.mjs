// So khớp màn "Thông số" ĐẦU PHÁT cũ ↔ mới (man-thong-so-dau-phat, Khoa duyệt 02/12/2026): mới = bảng định mức `ratings` của bản chuẩn
// (web/spec-std.js ratingsOf, đúng hàm trang dùng), THÊM vào đầu danh sách nhóm (`add: true`), không thay nhóm cũ nào.
//   node suppliers/spec-std-compare-alt.mjs [--out <tệp.tsv>] [--md <tệp.md>]
// Chạy trên MỌI model đầu phát của danh mục, không lấy mẫu. Không đổi dữ liệu, không gọi mạng (dựng từ suppliers/cn).
// Hai phép đo:
//   (1) MẤT: mọi SỐ của màn cũ (số trong chữ của MỌI nhóm `e.specs`, dải kVA / kW của tổ máy) phải còn trên màn mới. Màn mới = nhóm
//       định mức + CHÍNH các nhóm cũ nên mất 0 theo cấu tạo; vẫn đo thật (từng số của ô nhiều số), để lỗi cấu tạo sau này lộ ra.
//   (2) BẢN CHUẨN → MÀN: mọi số của mọi dòng `ratings` phải có mặt trên bảng (kVA, kW, điện áp, tần số, hiệu suất, nhiệt độ), điều kiện
//       null giữ null (không mặc định chế độ / nhiệt độ).
// Cũng in số cũ TRÙNG số định mức (chỉ để biết, không là lỗi) và model giữ đường cũ + lý do.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;

const numsIn = (text) => [...String(text ?? "").matchAll(/\d+(?:[.,]\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));
// Số của màn CŨ: chữ của mọi giá trị của mọi nhóm + dải kVA / kW của tổ máy.
export function oldNumbers(e) {
  const out = new Set();
  for (const g of e.specs || []) for (const v of g.values || []) for (const n of numsIn(v.value)) out.add(n);
  for (const n of [...(e.kva || []), ...(e.kw || [])]) if (Number.isFinite(n)) out.add(n);
  return out;
}
// Màn mới (mô phỏng catGroups với `add`): [nhóm định mức?, ...nhóm cũ].
export const screenOf = (e, ratings) => [...(ratings ? [{ key: "altRatings", ratings }] : []), ...(e.specs || [])];
// `e`: dải kVA / kW của tổ máy dùng model, trang luôn hiện ở đầu chi tiết, ngoài các nhóm (không đổi).
const screenNumbers = (groups, e = null) => {
  const out = new Set(e ? [...(e.kva || []), ...(e.kw || [])].filter(Number.isFinite) : []);
  for (const g of groups) {
    if (g.ratings) { for (const r of g.ratings.rows) for (const k of ["voltage", "hz", "phases", "ambient", "kva", "kw", "eff"]) if (r[k] != null) out.add(r[k]); continue; }
    for (const v of g.values || []) for (const n of numsIn(v.value)) out.add(n);
  }
  return out;
};
// Lý do model giữ đường cũ.
function whyOld(fields) {
  const list = fields && fields.ratings;
  if (!Array.isArray(list) || !list.length) return "khong-co-ratings";
  return "muc-hong";
}
// → { kind: "moi" | "cu", ... } cho một model.
export function classifyAlt(e, doc) {
  const fields = doc && doc.fields;
  const c = STD.ratingsOf(fields);
  const old = oldNumbers(e);
  const row = { key: e.key, model: e.model, suppliers: e.suppliers.length ?? e.suppliers.size ?? e.suppliers, oldCount: old.size };
  if (!c) return { ...row, kind: "cu", why: whyOld(fields), lost: [], missing: [], overlap: [], rows: 0 };
  const screen = screenNumbers(screenOf(e, c), e);
  const lost = [...old].filter((n) => !screen.has(n)).sort((a, b) => a - b);
  // Bản chuẩn → bảng: mỗi số của mỗi mục phải có trên bảng.
  const onTable = screenNumbers([{ ratings: c }]), missing = [];
  for (const it of fields.ratings) for (const [k, n] of Object.entries(it.value)) if (typeof n === "number" && !onTable.has(n)) missing.push(`${k}=${n}`);
  // Điều kiện null của bản chuẩn không được thành giá trị: đếm dòng mà bảng có chế độ / nhiệt độ mà bản chuẩn không ghi.
  for (const k of ["duty", "connection", "voltage", "kw", "efficiency_pct"]) {
    const src = fields.ratings.filter((it) => it.value[k] == null).length, key = { efficiency_pct: "eff" }[k] || k;
    if (c.rows.filter((r) => r[key] == null).length !== src) missing.push(`null-${k}-lech`);
  }
  const overlap = [...old].filter((n) => onTable.has(n)).sort((a, b) => a - b);
  return { ...row, kind: "moi", why: "", lost, missing, overlap, rows: c.rows.length, hz: [...new Set(c.rows.map((r) => r.hz))].join("/"), nullDuty: c.rows.filter((r) => r.duty == null).length, dupGroups: c.dupGroups, dupRows: c.rows.filter((r) => r.dup).length };
}

export function compareAlt(entries, docs) {
  const rows = entries.map((e) => classifyAlt(e, docs.get(e.key)));
  const counts = { moi: 0, cu: 0, "khong-co-ratings": 0, "muc-hong": 0, lost: 0, missing: 0, dupGroups: 0, dupModels: 0 };
  for (const r of rows) { counts[r.kind]++; if (r.why) counts[r.why]++; counts.lost += r.lost.length; counts.missing += r.missing.length; counts.dupGroups += r.dupGroups || 0; if (r.dupGroups) counts.dupModels++; }
  return { rows, counts };
}
export const tsvOf = ({ rows }) => ["key\tmodel\tncc\tloai\tly_do_duong_cu\tdong_dinh_muc\ttan_so\tdong_che_do_null\tso_cu\tso_cu_mat\tso_chuan_thieu_tren_bang\tso_cu_trung_dinh_muc\tnhom_cung_dieu_kien_khac_so\tdong_trong_nhom",
  ...rows.map((r) => [r.key, r.model, r.suppliers, r.kind, r.why, r.rows, r.hz ?? "", r.nullDuty ?? "", r.oldCount, r.lost.join(","), r.missing.join(","), (r.overlap || []).length, r.dupGroups ?? "", r.dupRows ?? ""].join("\t"))].join("\n") + "\n";

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
  const dir = path.join(ROOT, "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
  const built = globalThis.GenbidCatalog.build(list);
  const docs = new Map(standardOf(list, { built }).filter((d) => d.part === "alternator").map((d) => [d.key, d]));
  const res = compareAlt(built.alternators, docs);
  const known = new Set(built.alternators.map((e) => e.key)), orphan = [...docs.keys()].filter((k) => !known.has(k) && STD.ratingsOf(docs.get(k).fields)).length;
  const c = res.counts;
  const md = [`Đầu phát, ${res.rows.length} model trong danh mục:`, "", "| loại | số model |", "|---|---:|", `| màn mới có bảng định mức | ${c.moi} |`, `| giữ đường cũ: không có ratings | ${c["khong-co-ratings"]} |`,
    `| giữ đường cũ: có mục hỏng | ${c["muc-hong"]} |`, `| số cũ MẤT (tổng số, mọi model) | ${c.lost} |`, `| số của bản chuẩn không có trên bảng | ${c.missing} |`, `| doc ratings không có ở danh mục | ${orphan} |`,
    `| nhóm dòng CÙNG điều kiện mà khác kVA / kW (màn ghi chú; không gộp, không chọn số) | ${c.dupGroups} nhóm / ${c.dupModels} model |`].join("\n");
  console.log(md);
  if (opt("--out")) fs.writeFileSync(opt("--out"), tsvOf(res));
  if (opt("--md")) fs.writeFileSync(opt("--md"), `${md}\n`);
  if (c.lost || c.missing || orphan) process.exitCode = 1;
}
