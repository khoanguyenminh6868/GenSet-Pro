// So khớp đường đọc CŨ ↔ MỚI của màn "Thông số" (bước 5 chuẩn hoá datasheet): cũ = nhóm thông số `e.specs` của
// GenbidCatalog.build (chữ nguyên văn theo từng cách viết, web đang hiện), mới = bản chuẩn (spec-standard.mjs standardOf) đọc
// qua web/spec-std.js, đúng hàm trang web dùng. Chạy trên MỌI model của phần, không lấy mẫu.
//   node suppliers/spec-std-compare.mjs --group cyl [--out <tệp.tsv>] [--md <tệp.md>]
// Không đổi dữ liệu, không gọi mạng: hai đường cùng dựng từ suppliers/cn/*.json (bản chuẩn trên Supabase cũng sinh từ đó).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// web/ là "type": "module": tệp gắn vào globalThis như conversions.js / catalog.js.
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;

// Số xi lanh đọc từ CHỮ của đường cũ, không qua spec-norm (để so độc lập với bộ đọc của bản chuẩn): số nguyên 1–2 chữ số
// đầu tiên của ô ("6", "6L", "V12", "12V", "6 cylinder in line", "4/16" xi lanh / van → 4). Không có → null.
export function oldCylNum(text) {
  const m = String(text ?? "").normalize("NFKC").match(/(?<!\d)(\d{1,2})(?!\d)/);
  const n = m ? Number(m[1]) : null;
  return n >= 1 && n <= 40 ? n : null;
}

// Bố trí xi lanh đọc từ CHỮ cũ (chỉ để in cạnh số, không xếp loại): "12V" / "V12" / "V-type" → V, "6L" / "in-line" → inline.
export function oldLayout(text) {
  const t = String(text ?? "").normalize("NFKC");
  if (/\bv\s*-?\s*\d|[\d°]\s*-?\s*v\b|v[\s-]*type|v型|chữ\s*v|vee/i.test(t)) return "V";
  if (/\bl\s*-?\s*\d|\d\s*-?\s*l\b|in[\s-]*line|\bline\b|直列|thẳng/i.test(t)) return "inline";
  return null;
}

// Một model: { old: { texts, nums, top }, new: { nums, top, layouts } } → loại khớp.
//   khop          cùng tập số, cùng số đứng đầu
//   gop-cach-viet cùng tập số và số đầu, đường cũ có nhiều cách viết hơn ("6" + "6L" là một giá trị ở bản chuẩn)
//   dau-hoa       cùng tập số, bản chuẩn có nhiều số bằng phiếu đứng đầu ("12 / 18") và số đầu cũ là một trong số đó
//   dau-khac      cùng tập số, số đứng đầu cũ không nằm trong số đứng đầu mới (bản chuẩn đếm NCC theo SỐ, đường cũ theo CHỮ)
//   moi-thieu     số có ở đường cũ, không có ở bản chuẩn (bản chuẩn bỏ ô không đọc ra số, dropspec / fixspec…)
//   moi-them      số có ở bản chuẩn, không có ở đường cũ
//   chi-cu        chỉ đường cũ có số xi lanh (web sẽ ẩn khi dùng bản chuẩn)
//   chi-moi       chỉ bản chuẩn có
export function classifyCyl(oldG, fields) {
  const texts = (oldG?.values || []).map((v) => v.value);
  const oldNums = [...new Set(texts.map(oldCylNum).filter((n) => n != null))].sort((a, b) => a - b);
  const oldTop = oldG?.values?.length ? oldCylNum(oldG.values[0].value) : null;
  const c = STD.cylOf(fields);
  const newNums = c ? [...new Set(c.values.map((v) => v.n))].sort((a, b) => a - b) : [];
  const newTop = c ? c.top : [];
  const oldLay = [...new Set(texts.map(oldLayout).filter(Boolean))].sort();
  const row = { texts, oldNums, oldTop, newNums, newTop, newText: STD.cylText(c), oldLay, newLay: c ? c.layouts.map((l) => l.value).sort() : [] };
  if (!texts.length && !c) return null;
  if (!c) return { ...row, kind: "chi-cu" };
  if (!texts.length) return { ...row, kind: "chi-moi" };
  const lost = oldNums.filter((n) => !newNums.includes(n)), added = newNums.filter((n) => !oldNums.includes(n));
  if (lost.length) return { ...row, kind: "moi-thieu", lost, added };
  if (added.length) return { ...row, kind: "moi-them", lost, added };
  if (!newTop.includes(oldTop)) return { ...row, kind: "dau-khac" };
  if (newTop.length > 1) return { ...row, kind: "dau-hoa" };
  return { ...row, kind: texts.length > newNums.length ? "gop-cach-viet" : "khop" };
}

// entries: build().engines; docs: Map key → doc bản chuẩn. → { counts, rows }
export function compareCyl(entries, docs) {
  const rows = [], counts = {};
  for (const e of entries) {
    const g = (e.specs || []).find((x) => x.key === "cyl");
    const r = classifyCyl(g, docs.get(e.key)?.fields);
    if (!r) continue;
    rows.push({ key: e.key, model: e.model, suppliers: e.suppliers.length ?? e.suppliers.size, ...r });
    counts[r.kind] = (counts[r.kind] || 0) + 1;
  }
  // Model chỉ có ở bản chuẩn (không có ở danh mục): không thể xảy ra khi cùng đầu vào; đếm để lộ lệch dữ liệu.
  const known = new Set(entries.map((e) => e.key));
  counts["khong-co-o-danh-muc"] = [...docs.keys()].filter((k) => !known.has(k) && STD.cylOf(docs.get(k).fields)).length;
  return { counts, rows };
}

const KINDS = ["khop", "gop-cach-viet", "dau-hoa", "dau-khac", "moi-thieu", "moi-them", "chi-cu", "chi-moi", "khong-co-o-danh-muc"];
export function mdOf({ counts, rows }) {
  const total = rows.length;
  const lines = [`Số xi lanh, ${total} model động cơ có số ở ít nhất một đường:`, "", "| loại | số model |", "|---|---:|"];
  for (const k of KINDS) lines.push(`| ${k} | ${counts[k] || 0} |`);
  const lay = (r) => `${r.oldLay.join("/")}→${r.newLay.join("/")}`;
  const layDiff = rows.filter((r) => r.oldLay.join("/") !== r.newLay.join("/"));
  lines.push("", `Bố trí xi lanh (in riêng, không nối vào số): cũ ↔ mới khác ở ${layDiff.length} model${layDiff.length ? `: ${Object.entries(layDiff.reduce((m, r) => ((m[lay(r)] = (m[lay(r)] || 0) + 1), m), {})).map(([k, n]) => `${k || "(trống)"} ${n}`).join(", ")}` : ""}.`);
  for (const k of ["dau-hoa", "dau-khac", "moi-thieu", "moi-them", "chi-cu", "chi-moi"]) {
    const list = rows.filter((r) => r.kind === k);
    if (!list.length) continue;
    lines.push("", `${k} (${list.length}${list.length > 25 ? ", 25 model nhiều NCC nhất" : ""}):`);
    for (const r of list.sort((a, b) => b.suppliers - a.suppliers || (a.key < b.key ? -1 : 1)).slice(0, 25)) lines.push(`- ${r.model} (${r.suppliers} NCC): cũ ${JSON.stringify(r.texts)} → mới ${JSON.stringify(r.newNums)}${r.newTop.length ? ` đầu ${r.newTop.join(" / ")}` : ""}`);
  }
  return lines.join("\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
  const group = opt("--group") || "cyl";
  if (group !== "cyl") { console.error(`nhóm ${group} chưa có (đã chuyển: cyl)`); process.exit(2); }
  const { standardOf } = await import(pathToFileURL(path.join(ROOT, "spec-standard.mjs")).href);
  const CAT = globalThis.GenbidCatalog;
  const dir = path.join(ROOT, "cn");
  const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")))
    .filter((s) => s && s.status !== "incomplete");
  const built = CAT.build(list);
  const docs = new Map(standardOf(list, { built }).filter((d) => d.part === "engine").map((d) => [d.key, d]));
  const res = compareCyl(built.engines, docs);
  const md = mdOf(res);
  console.log(md);
  if (opt("--md")) fs.writeFileSync(opt("--md"), `${md}\n`);
  if (opt("--out")) fs.writeFileSync(opt("--out"), ["key\tmodel\tncc\tloai\tcu_chu\tcu_so\tcu_dau\tmoi_so\tmoi_dau\tmoi_chu\tcu_bo_tri\tmoi_bo_tri", ...res.rows.map((r) => [r.key, r.model, r.suppliers, r.kind, r.texts.join(" ; "), r.oldNums.join(","), r.oldTop ?? "", r.newNums.join(","), r.newTop.join("/"), r.newText, r.oldLay.join("/"), r.newLay.join("/")].join("\t"))].join("\n") + "\n");
}
