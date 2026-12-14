// node recdiff2.mjs <before.json> <after.json> <catalog.js của bên sau> [<catalog.js bên trước>] — so MỌI bản ghi koten trước ↔ sau
// theo nội dung (không theo vị trí): khoá = n + chữ dòng nguồn gốc (o.line) + tổ máy gốc + kind. In mọi khác biệt từng trường.
import fs from "node:fs";
import { pathToFileURL } from "node:url";
const [, , bf, af, catA, catB] = process.argv;
async function recsOf(f, cat) {
  delete globalThis.GenbidCatalog;
  await import(pathToFileURL(cat).href + "?" + Math.random());
  const C = globalThis.GenbidCatalog;
  return C.fromSupplier(JSON.parse(fs.readFileSync(f, "utf8")), []);
}
const B = await recsOf(bf, catB || catA), A = await recsOf(af, catA);
const strip = (o) => { const { table, row, line, lines, notes, title, ...rest } = o; return rest; };
const keyOf = (o) => [o.kind, o.n, o.model, o.genset, JSON.stringify(o.power)].join("|");
// ghép theo vị trí dòng nguồn: n + số dòng trong bảng + tiêu đề bảng (bảng thêm mới thì không có bên trước)
const pos = (o) => [o.kind, o.n, o.title, o.row, o.model].join("|");
const mb = new Map(), ma = new Map();
for (const o of B) { const k = pos(o); (mb.get(k) || mb.set(k, []).get(k)).push(o); }
for (const o of A) { const k = pos(o); (ma.get(k) || ma.set(k, []).get(k)).push(o); }
const out = { same: 0, gone: [], added: [], changed: [] };
for (const [k, bs] of mb) {
  const as = ma.get(k) || [];
  if (bs.length !== as.length) { out.gone.push(...bs.slice(as.length).map((o) => k)); out.added.push(...as.slice(bs.length).map(() => k)); }
  for (let i = 0; i < Math.min(bs.length, as.length); i++) {
    const b = strip(bs[i]), a = strip(as[i]);
    if (JSON.stringify(b) === JSON.stringify(a)) { out.same++; continue; }
    const d = [];
    for (const f of new Set([...Object.keys(b), ...Object.keys(a)])) {
      if (f === "specs") {
        const sb = new Map((b.specs || []).map((s) => [s.key, s])), sa = new Map((a.specs || []).map((s) => [s.key, s]));
        for (const [kk, s] of sb) if (!sa.has(kk)) d.push(`MẤT spec ${kk}=${s.value}`); else if (JSON.stringify(sa.get(kk)) !== JSON.stringify(s)) d.push(`ĐỔI spec ${kk}: ${JSON.stringify(s)} → ${JSON.stringify(sa.get(kk))}`);
        for (const [kk, s] of sa) if (!sb.has(kk)) d.push(`THÊM spec ${kk}=${s.value}`);
      } else if (JSON.stringify(b[f]) !== JSON.stringify(a[f])) d.push(`ĐỔI ${f}: ${JSON.stringify(b[f])} → ${JSON.stringify(a[f])}`);
    }
    out.changed.push([k, d]);
  }
}
for (const [k, as] of ma) if (!mb.has(k)) out.added.push(...as.map(() => k));
console.log("bản ghi trước", B.length, "sau", A.length, "| giống", out.same, "| đổi", out.changed.length, "| mất", out.gone.length, "| thêm", out.added.length);
const kinds = {};
for (const [, d] of out.changed) for (const x of d) { const t = x.replace(/[:=].*$/, ""); kinds[t] = (kinds[t] || 0) + 1; }
console.log(kinds);
for (const [k, d] of out.changed) console.log("ĐỔI\t" + k + "\t" + d.join(" ; "));
for (const k of out.gone) console.log("MẤT\t" + k);
for (const k of out.added) console.log("THÊM\t" + k);
