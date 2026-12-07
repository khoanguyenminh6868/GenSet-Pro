// raw.json (list.mjs) + concepts.mjs + hsmt.json (hsmt.mjs) → b4-ten-khac.tsv (mỗi tên nguồn "Tên khác" một dòng) + tóm tắt theo Ý.
//   node tsv.mjs raw.json hsmt.json out.tsv
import fs from "node:fs";
import { conceptOf } from "./concepts.mjs";
const [rawF, hsmtF, out] = process.argv.slice(2);
const raw = JSON.parse(fs.readFileSync(rawF, "utf8")), hs = JSON.parse(fs.readFileSync(hsmtF, "utf8"));
const LOAI = { "bi-danh": "GOM (bí danh tên chuẩn đã có)", "moi-q8": "ĐỀ XUẤT tên mới (ý Q8 đã duyệt cho chấm HSMT)", moi: "ĐỀ XUẤT tên mới", giu: "GIỮ nguyên văn" };
const clean = (s) => String(s ?? "").replace(/[\t\n\r]+/g, " ");
const rows = [["ten_nguon", "so_model", "ncc", "truong", "y", "xu_ly", "ten_viet", "hsmt_goi", "hsmt_goi_mua_moi", "cach_dem_hsmt", "model", "nguon_mau", "dong_mau"].join("\t")];
const by = new Map();
for (const e of raw) {
  const c = conceptOf(e.name) || { id: "??", kind: "??", vi: "" }, h = hs[c.id];
  rows.push([e.name, e.models.length, e.sups.join(","), e.fields.join(","), c.id, LOAI[c.kind] || c.kind, c.vi, h ? h.goi : 0, h ? h.goiMuaMoi : 0, h ? h.how : "", e.models.join(","),
    e.raws[0]?.src ? `${e.raws[0].src.supplierId} ${e.raws[0].src.n}` : "", e.raws[0]?.raw || ""].map(clean).join("\t"));
  if (!by.has(c.id)) by.set(c.id, { id: c.id, kind: c.kind, vi: c.vi, names: 0, values: 0, models: new Set(), h });
  const b = by.get(c.id); b.names++; b.values += e.models.length; e.models.forEach((m) => b.models.add(m));
}
rows.push("", ["y", "xu_ly", "ten_viet", "so_ten_nguon", "so_gia_tri", "so_model", "hsmt_goi", "cach_dem"].join("\t"));
for (const b of [...by.values()].sort((x, y) => (y.h?.goi || 0) - (x.h?.goi || 0) || y.values - x.values))
  rows.push([b.id, LOAI[b.kind] || b.kind, b.vi, b.names, b.values, b.models.size, b.h ? b.h.goi : 0, b.h ? b.h.how : ""].map(clean).join("\t"));
fs.writeFileSync(out, rows.join("\n") + "\n");
for (const b of [...by.values()].sort((x, y) => (y.h?.goi || 0) - (x.h?.goi || 0) || y.values - x.values)) console.log([b.id, b.kind, b.names, b.values, b.models.size, b.h ? b.h.goi : 0].join("\t"));
