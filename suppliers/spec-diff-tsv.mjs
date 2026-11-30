// Danh sách ĐẦY ĐỦ mọi thông số mới / đổi / bỏ giữa hai bản mã đọc, mỗi dòng một giá trị, để soát độc lập từng cặp
// (điều phối 30/11/2026, PR #1252 buoc-4-h). Dùng chung bộ nạp / khoá bản ghi của `spec-diff.mjs` (so MỌI bản ghi, không lấy mẫu).
//   node suppliers/spec-diff-tsv.mjs <cũ: thư mục | git:ref> <mới> [--keys k1,k2] > ra.tsv
// Cột: NCC, n, bảng, dòng, loại bản ghi, model, tổ máy, khoá, đổi (thêm / đổi / bỏ), giá trị cũ, giá trị mới, nhãn, dòng nguồn
// nguyên văn. Dòng nguồn: dòng bảng của bản ghi (bảng cột / dòng), còn bảng nhãn thì dòng của bảng có cả nhãn lẫn giá trị
// (dòng đầu tiên như vậy; không có thì để trống). Tệp ra chỉ có chữ của bảng công khai trong `suppliers/cn`, nhưng KHÔNG commit.
import { pathToFileURL } from "node:url";
import path from "node:path";
import { loadSide, checkoutRef, records } from "./spec-diff.mjs";

const clean = (x) => String(x ?? "").replace(/[\t\r\n]+/g, " ").trim();
const specsOf = (o) => {
  const m = new Map();
  for (const s of o?.specs || []) {
    const l = m.get(s.key) || [];
    l.push(s);
    m.set(s.key, l);
  }
  return m;
};
// Dòng của bảng nguồn có cả nhãn và giá trị (bảng nhãn không có `line` trên bản ghi).
function sourceLine(sup, o, sp) {
  if (o.line) return o.line;
  const t = sup?.specTables?.[o.table];
  if (!t || !sp) return "";
  // Bảng nhãn một tổ máy có thể giữ cặp nhãn | giá trị trong `header` (xinhengxin n104 "| Alternator Type | Self-excited").
  const lines = [...(t.header || []), ...(t.rows || [])];
  const has = (r, x) => String(r).includes(String(x));
  return lines.find((r) => has(r, sp.label) && has(r, sp.value)) || lines.find((r) => has(r, sp.value)) || "";
}

export function changes(A, B, keys = null) {
  const a = records(A), b = records(B);
  const sups = new Map(B.S.map((s) => [s.id, s]));
  const out = [];
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const oa = a.get(k), ob = b.get(k), o = ob || oa;
    const sa = specsOf(oa), sb = specsOf(ob);
    for (const key of new Set([...sa.keys(), ...sb.keys()])) {
      if (keys && !keys.has(key)) continue;
      const la = sa.get(key) || [], lb = sb.get(key) || [];
      for (let i = 0; i < Math.max(la.length, lb.length); i++) {
        const x = la[i], y = lb[i];
        if (x && y && String(x.value) === String(y.value)) continue;
        const sp = y || x;
        out.push([o.supplierId, o.n, o.table, o.row ?? "L", o.kind, o.model, o.genset ?? "", key, !x ? "thêm" : !y ? "bỏ" : "đổi",
          x?.value ?? "", y?.value ?? "", sp.label, sourceLine(sups.get(o.supplierId), o, sp)].map(clean));
      }
    }
  }
  return out.sort((p, q) => p.join("\t").localeCompare(q.join("\t")));
}

export const HEAD = ["ncc", "n", "bang", "dong", "loai", "model", "to_may", "khoa", "doi", "cu", "moi", "nhan", "dong_nguon"];

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf("--keys");
  const keys = i >= 0 ? new Set(argv.splice(i, 2)[1].split(",")) : null;
  const [A, B] = argv;
  if (!A || !B) { console.error("node suppliers/spec-diff-tsv.mjs <cũ: thư mục | git:ref> <mới> [--keys k1,k2] > ra.tsv"); process.exit(2); }
  const dirOf = (x) => (x.startsWith("git:") ? checkoutRef(x.slice(4)) : x);
  const rows = changes(loadSide(dirOf(A)), loadSide(dirOf(B)), keys);
  console.log(HEAD.join("\t"));
  for (const r of rows) console.log(r.join("\t"));
  const by = {};
  for (const r of rows) by[`${r[7]} ${r[8]}`] = (by[`${r[7]} ${r[8]}`] || 0) + 1;
  console.error(`${rows.length} giá trị`, JSON.stringify(by));
}
