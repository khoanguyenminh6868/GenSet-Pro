import fs from "node:fs";
const out=[];
const cell=l=>l.split("|").map(s=>s.trim()).filter(Boolean);
// A: #1834 từng hàng nguồn n1015–1020
out.push("# A #1834 mọi hàng dữ liệu của 6 tệp nguồn: n / model / prime ô / standby ô / dung tích / hậu tố↔rpm / vào bảng / lý do");
const B=JSON.parse(fs.readFileSync("p1834/suppliers/cn/weichai-power.json","utf8"));
const inTab=new Set(); for(const t of B.specTables.filter(t=>t.n>=1015)) for(const r of t.rows) inTab.add(t.n+"|"+r.trim());
for(const n of [1015,1016,1017,1018,1019,1020]){
  const src=fs.readFileSync(`p1834/suppliers/sources/weichai-power/${n}.md`,"utf8").split("\n").map(s=>s.trim());
  for(const l of src){ if(!/^\| \S+\/[56] \|/.test(l)) continue; const c=cell(l); const suf=c[0].match(/\/(\d)$/)[1];
    const [pk,pr]=c[3].split("/"),[sk,sr]=c[4].split("/"); const exp=suf==="5"?"1500":"1800";
    const hz = pr? (pr===exp&&sr===exp?"khớp "+exp:"LỆCH "+pr+"/"+sr) : "ô không ghi rpm → không ra công suất";
    const vao=inTab.has(n+"|"+l); out.push(["A",n,c[0],c[3],c[4],c[1],hz,vao?"vào bảng":"BỎ KHỎI BẢNG",vao?"":"mã /6 ghi 1500 rpm (trái 60 Hz); tệp nguồn giữ"].join("\t")); }
}
// B: 149 fact thêm
out.push("# B #1834 149 fact modelFacts thêm (khoá / trường / giá trị / rpm / NCC / n / dòng nguồn): đối chiếu ô, rpm, hậu tố, tệp nguồn: 0 lỗi (s/chkadd.mjs)");
for(const l of fs.readFileSync("out/mfdiff-p1834.tsv","utf8").split("\n").filter(Boolean)) out.push("B\t"+l);
// C: 7009/7010 ratings
out.push("# C #1835 brochureRatings: model / mức / kWm / rpm / nguồn (tự đọc lại bằng s/br.mjs: 20 + 1 hàng bỏ khớp 100 %)");
const nap=fs.readFileSync("out/pw-m1835.tsv","utf8").split("\n").filter(Boolean);
for(const l of nap) out.push("C\t"+l);
out.push("C\t4M10G4D0/S 1500 (80 ESP / 72 PRP kWm; ESP 80 ≤ 88 kWe): hàng tự mâu thuẫn, bỏ — 7009");
// D: bản chuẩn
out.push("# D bản chuẩn: power_kwm mục thêm: #1834 (69) / hợp hai PR (89)");
for(const l of fs.readFileSync("out/pw-merged.tsv","utf8").split("\n").filter(Boolean)) out.push("D\t"+l);
// E: top30 vào / ra hợp hai PR + giải thích
out.push("# E top 30 (main bd607e37 ↔ hợp #1834+#1835 = #1834 từng byte): lượt / loại / dòng / giải thích (probe)");
for(const l of fs.readFileSync("out/explain-p1834.tsv","utf8").split("\n").filter(Boolean)) out.push("E\t"+l);
out.push("# F 36 dòng ứng viên (ngoài top) bị bỏ: lượt / dòng / điểm gốc / luật loại / lý do");
for(const l of fs.readFileSync("out/removed36.tsv","utf8").split("\n").filter(Boolean)) out.push("F\t"+l);
fs.writeFileSync("out/soat-1834-1835.tsv",out.join("\n")+"\n");console.log(out.length,"dòng");
