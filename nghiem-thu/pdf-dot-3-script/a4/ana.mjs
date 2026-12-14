// ana.mjs <wt> <log.json> <out.tsv> : 102 tổ máy nhiều bản (log lượt 1: sameRead + containsRead + readDiff) — đọc lại MỖI link bằng
// SHEET_PICK của <wt>, so từng ô (mã riêng, không dùng readContains của sheet-datasheets): khoá ô → giá trị mỗi link.
// Ô so: công suất từng mức / đơn vị (số), tần số, hãng, mã động cơ, từng thông số (key|build) chuẩn hoá: bỏ khoảng trắng, chữ sau số
// viết thường (đơn vị). Trạng thái: "giong" (mọi ô như nhau theo chuẩn hoá), "chua-tron" (một bản có mọi ô của các bản kia), "hai-phia"
// (không số chung nào khác nhưng mỗi bản có ô bản kia không có), "khac-so" (≥ 1 ô chung khác giá trị).
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , WT, LOG, OUT] = process.argv;
await import(pathToFileURL(path.join(WT, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const T = "/home/user/wt-tai/pdf-dot-3/text/lees-power";
const idx = new Map(fs.readFileSync(path.join(T, "_index.tsv"), "utf8").split("\n").filter(Boolean).map((l) => l.split("\t")).filter((r) => r[1] === "200").map((r) => [r[0], r[6]]));
const log = JSON.parse(fs.readFileSync(LOG, "utf8"));
const groups = new Map();
const add = (g, e, urls) => { const k = `${g}\t${e}`; if (!groups.has(k)) groups.set(k, new Set()); urls.forEach((u) => groups.get(k).add(u)); };
for (const x of log.readDiff || []) { const [g, e, us] = x.split("\t"); add(g, e, us.split(" ")); }
for (const x of [...(log.sameRead || []), ...(log.containsRead || [])]) { const [u, g, e, why] = x.split("\t"); add(g, e, [u, why.match(/https?:\/\/\S+\.pdf/)[0]]); }
const norm = (v, u = "") => { const s = `${v ?? ""}${u ?? ""}`.replace(/\s+/g, "").replace(/(\d+)\.(\d*?)0+(?!\d)/g, (x, a, b) => (b ? `${a}.${b}` : a)); const m = s.match(/^([\d.,:*x×/]*\d)(\D.*)?$/i); return m ? m[1] + (m[2] || "").toLowerCase() : s; };
const cells = (o) => {
  const m = new Map(), put = (k, v) => { if (v != null && v !== "") m.set(k, (m.has(k) ? m.get(k) + " ‖ " : "") + v); };
  for (const [lvl, p] of Object.entries(o.power || {})) for (const u of ["kVA", "kW"]) if (p && p[u] != null) put(`power.${lvl}.${u}`, String(p[u]));
  put("freq", o.freq ? String(o.freq) : ""); put("brand", o.brand || ""); put("engine", o.engine || "");
  for (const s of o.specs || []) put(`spec.${s.key}${s.build ? "|" + s.build : ""}`, norm(s.value, s.unitCell));
  return m;
};
const raw = (o) => { const m = new Map(); for (const s of o.specs || []) m.set(`spec.${s.key}${s.build ? "|" + s.build : ""}`, `${s.value}${s.unitCell ? " [" + s.unitCell + "]" : ""}`); return m; };
const rows = [["trang_thai", "to_may", "dong_co", "o", "gia_tri (theo thứ tự link)", "links"].join("\t")];
const stat = {};
for (const [k, us] of [...groups].sort()) {
  const urls = [...us];
  const os = urls.map((u) => C.sheetPick("lees-power", fs.readFileSync(path.join(T, idx.get(u) + ".txt"), "utf8").split("\n")));
  const cs = os.map(cells), rw = os.map(raw);
  const keys = [...new Set(cs.flatMap((m) => [...m.keys()]))].sort();
  const diffNum = keys.filter((x) => cs.filter((m) => m.has(x)).length >= 2 && new Set(cs.filter((m) => m.has(x)).map((m) => m.get(x))).size > 1);
  const holdsAll = cs.map((a, i) => cs.every((b, j) => i === j || [...b].every(([kk, v]) => a.get(kk) === v)));
  const st = diffNum.length ? "khac-so" : cs.every((m) => m.size === cs[0].size && holdsAll.every(Boolean)) ? "giong" : holdsAll.some(Boolean) ? "chua-tron" : "hai-phia";
  stat[st] = (stat[st] || 0) + 1;
  for (const x of keys) {
    const vs = cs.map((m, i) => (m.has(x) ? (rw[i].get(x) || m.get(x)) : "(không có)"));
    if (new Set(cs.map((m) => m.get(x) ?? "∅")).size === 1 && !vs.some((v, i) => v !== vs[0])) continue;
    rows.push([st, ...k.split("\t"), x + (diffNum.includes(x) ? " [KHÁC SỐ]" : cs.every((m) => m.has(x)) ? " [cách viết]" : " [có/không]"), vs.join(" | "), urls.join(" ")].join("\t"));
  }
  if (st === "chua-tron" || st === "giong") rows.push([st, ...k.split("\t"), "(chọn)", `bản ${holdsAll.indexOf(true) + 1} chứa trọn`, urls.join(" ")].join("\t"));
}
fs.writeFileSync(OUT, rows.join("\n") + "\n");
console.log(groups.size, "tổ máy", JSON.stringify(stat));
