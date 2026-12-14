// mktsv4.mjs <out.tsv> : gộp các danh sách của a4 thành nghiem-thu/lees-a4.tsv
import fs from "node:fs";
const D = "/tmp/claude-0/s/590920922293/scratchpad/s4/";
const rd = (f) => fs.readFileSync(D + f, "utf8").split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
const out = [["loai", "to_may", "dong_co", "o", "gia_tri_1", "gia_tri_2", "chi_tiet"].join("\t")];
const P = (...x) => out.push(x.map((v) => String(v ?? "").replace(/\t/g, " ")).join("\t"));
const rk = (k) => { const [n, , model, g, f] = k.split("|"); return { n, model, g, f }; };
// 1. 102 tổ máy nhiều bản (bộ đọc a4; cột 7 = links)
for (const [st, g, e, o, v, links] of rd("ana-new.tsv")) P(`nhieu-ban-${st}`, g, e, o, v, "", links);
// trạng thái bộ đọc a3 để so
const old = new Map(rd("ana-old.tsv").map((r) => [`${r[1]}\t${r[2]}`, r[0]]));
const nw = new Map(rd("ana-new.tsv").map((r) => [`${r[1]}\t${r[2]}`, r[0]]));
for (const [k, s] of old) if (nw.get(k) !== s) { const [g, e] = k.split("\t"); P("nhieu-ban-doi-trang-thai", g, e, "", `a3: ${s}`, `a4: ${nw.get(k)}`, ""); }
// 2. ô thêm / bản ghi thêm, kèm dòng nguyên văn
for (const [k, o, v, q] of rd("quote.tsv")) { const r = rk(k); P("o-them", r.g, r.model, o, v, "", `n${r.n} ${r.f}Hz; nguyên văn: ${q}`); }
// 3. ô mất
for (const [t, k, o, a, b] of rd("vdiff.tsv")) if (t === "mat" || t === "doi") { const r = rk(k); P(`o-${t}`, r.g, r.model, o, a, b, `n${r.n}: tờ in 75 % 64.2 < 50 % 64.8 → luật kiểm chéo 100 > 75 > 50 bỏ cả ba ô tiêu hao`); }
// 4. ghi chú kiểm chéo / công suất mới (a3 ↔ a4)
const xa = new Set(fs.readFileSync(D + "xn-a3.txt", "utf8").split("\n")), xb = fs.readFileSync(D + "xn-a4.txt", "utf8").split("\n").filter(Boolean);
for (const l of xb) if (!xa.has(l)) { const [n, title, reason, det] = l.split("\t"); P("kiem-cheo-bo-o-moi", title.replace("Datasheet: ", ""), "", det.split(":")[0], det, "", `n${n} ${reason}`); }
for (const l of xa) if (l && !xb.includes(l)) { const [n, title, reason, det] = l.split("\t"); P("ghi-chu-het", title.replace("Datasheet: ", ""), "", "", reason, det, `n${n}: a4 đọc được`); }
for (const l of xb) if (/ô công suất/.test(l)) { const [n, title] = l.split("\t"); P("cong-suat-chua-doc", title.replace("Datasheet: ", ""), "", "power", "", "", `n${n}: bố cục ô lệch khác mẫu (ngoài phạm vi a4)`); }
// 5. 299 ô bảng cũ mất ở a3
for (const [st, g, e, o, v, a4, nn] of rd("recover.tsv")) P(`o-cu-a3-${st.split(" ")[0]}`, g, e, o, v, a4, `n${nn}${st.includes(" ") ? "; " + st.slice(st.indexOf(" ") + 1) : ""}`);
// 6. 35 model hai mã động cơ
const nw3 = new Set(fs.readFileSync(D + "../a3new.txt", "utf8").trim().split(/\s+/).map(Number));
for (const l of fs.readFileSync(D + "twins.tsv", "utf8").split("\n").filter(Boolean)) {
  const [t, g, list] = l.split("\t");
  if (!(list.match(/n(\d+)/g) || []).some((x) => nw3.has(+x.slice(1)))) continue;
  P("hai-ma-dong-co-giu-rieng", g, "", t === "duoi" ? "khác đuôi" : "khác mã", "", "", list);
}
fs.writeFileSync(process.argv[2], out.join("\n") + "\n");
const c = {}; for (const l of out.slice(1)) { const t = l.split("\t")[0]; c[t] = (c[t] || 0) + 1; }
console.log(JSON.stringify(c));
