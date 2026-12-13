// node mk4c.mjs > pdf-dot-4c.tsv — bảng chi tiết PDF đợt 4c (loai, ncc, n / nhóm, tổ máy, động cơ, chi tiết)
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const S = "/tmp/claude-0/s/710776586862/scratchpad";
const out = [["loai", "ncc", "n", "to_may", "dong_co", "chi_tiet"]];
const conf = (wt, ids) => execFileSync("node", [`${S}/s/conf.mjs`, wt, ids], { cwd: wt, stdio: ["ignore", "pipe", "ignore"] }).toString().split("\n").filter(Boolean).map((l) => l.split("\t"));
// khí
for (const id of ["repower-gas", "jichai-huanneng"]) {
  const l = JSON.parse(fs.readFileSync(`${S}/${id}-log.json`, "utf8"));
  for (const x of Object.values(l.taken).flat()) { const [n, url, g, e] = x.split("\t"); out.push(["khi-nap-moi", id, n, g, e, url]); }
}
for (const [id, url, why] of [
  ["repower-gas", "10 tubes H2 Skid Container-200Bar.pdf", "bồn chứa hydro, không phải tờ tổ máy"],
  ["repower-gas", "10 tubes H2 Skid Container-250Bar.pdf", "bồn chứa hydro, không phải tờ tổ máy"],
  ["repower-gas", "Gas Genset Introduction and Checking List(1).pdf / (2).pdf", "hai link một chữ (cùng sha256); giới thiệu + danh mục kiểm, không phải tờ tổ máy"],
  ["repower-gas", "Gas generator introduction.pdf", "brochure nhiều model (300GF30-T; 400GF-T, 500GF-T, 600GF-T chung một ô), không phải tờ một tổ máy"],
  ["repower-gas", "500Kw 60hz Gas Genset Specification.pdf", "đã là n1001 (bảng đọc chung, 500GF-T7), giữ nguyên"],
  ["jichai-huanneng", "1.pdf?rnd=244", "chữ giống hệt 1.pdf?rnd=366 (n1001): nạp một"],
  ["jichai-huanneng", "TECHNICAL-DATA.pdf?rnd=224", "chữ giống hệt Technical-data.pdf?rnd=504 (n1002, cùng sha256): nạp một"],
]) out.push(["khi-khong-nap", id, "", "", "", `${url}: ${why}`]);
for (const r of conf("/home/user/wt-khi", "repower-gas,jichai-huanneng")) if (!(r[1] === "repower-gas" && r[2] === "1001")) out.push([r[0] === "mot-nguon" ? "khi-mot-nguon" : `khi-${r[0]}`, r[1], r[2], r[3], r[4], `${r[5]} = ${r[6]}${r[7] ? " ↔ " + r[7] : ""}`]);
// catalog
for (const [id, why] of [
  ["kingway-power", "60HZ-Open-Diesel-Generator: 6 dòng đủ 11 ô (KGZS16–85) đã có trên web n126 (cùng model + mã động cơ); 10 dòng từ KGZS100 PDF dồn ô công suất (\"| KGZS100 110 | 88 | 100 80 |\"): bỏ. 0 dòng mới"],
  ["aj-power", "THE RANGE brochure: bảng chỉ công suất (3/1 pha × 50/60 Hz đan nhau), không mã động cơ / đầu phát; 50/54 model đã có trên web kèm động cơ; 4 model chỉ ở brochure AJ300 / AJ385 (dòng gãy) / AJ450 / AJ660 (kW 750 > kVA 600): không nạp"],
  ["rehlko", "KD Series brochure / sellsheet / spec guide: bảng gộp ô (\"Rehlko | 4 Cylinder | 4.5L\" chung cho 3 model, không mã động cơ), không dòng nào đủ ô; 11 PDF còn lại là bài viết / FAQ: không nạp"],
  ["deman-power", "30kW-200kW / 200kW-600kW / 600kW-3000kW đã có 456 bảng \"Tìm NCC\" n2001+ cùng URL (chỉ công suất + động cơ); 7 PDF theo hãng (536 dòng) trùng phần lớn: câu hỏi Khoa (như maverick / powerco)"],
]) out.push(["catalog-khong-nap", id, "", "", "", why]);
// shanhua
out.push(["shanhua-da-co", "shanhua", "1001–1050", "", "", "47 / 50 tờ shanhuachina.cn (wp-content/uploads/2025/07) đã nạp từ 03/11/2026"]);
for (const b of ["Perkins", "Weichai", "Yuchai"]) out.push(["shanhua-trung-chu", "shanhua", "", `500KW-${b}`, "", `500KW-${b}-generator.pdf: chữ giống hệt bản _20250702… đã nạp`]);
// gfe
const g = JSON.parse(fs.readFileSync(`${S}/gfe-power-log1.json`, "utf8"));
const g2 = JSON.parse(fs.readFileSync(`${S}/gfe-power-log.json`, "utf8"));
const taken2 = new Map(Object.values(g2.taken).flat().map((x) => { const [n, url, gs, e] = x.split("\t"); return [url, { n, gs, e }]; }));
const picked = new Map();
for (const x of g.sameRead) { const [u, gs, e, why] = x.split("\t"); const p = why.replace("cùng mọi số với ", ""); if (!picked.has(p)) picked.set(p, []); picked.get(p).push(u); }
for (const [p, us] of picked) { const t = taken2.get(p) || {}; out.push(["gfe-nap-mot", "gfe-power", t.n || "", t.gs || "", t.e || "", `nạp ${p.split("/").pop()}; bỏ (cùng mọi số): ${us.map((u) => u.split("/").pop()).join(" ")}`]); }
for (const x of g.readDiff) { const [gs, e, us, d] = x.split("\t"); out.push(["gfe-khac-so", "gfe-power", "", gs, e, `${d} | ${us.split(" ").map((u) => u.split("/").pop()).join(" ")}`]); }
for (const r of conf("/home/user/wt-gfe", "gfe-power")) if (+r[2] >= 1073 || ["1002", "1005", "1006"].includes(r[2])) out.push([`gfe-${r[0]}`, r[1], r[2], r[3], r[4], `${r[5]} = ${r[6]}${r[7] ? " ↔ " + r[7] : ""}`]);
// maverick
for (const l of fs.readFileSync(`${S}/mav-oldnew.tsv`, "utf8").split("\n").filter((x) => /^(MẤT|KHÁC)/.test(x))) { const c = l.split("\t"); out.push(["mav-o-cu-mat", "maverick-generators", c[1], c[3], c[2], `${c[4]} ${c[5]} → ${c[6] || "(không đọc)"}; chữ tờ: "| • Complete protection functions and safety labels | AGF-69/S | 60 | 48 | 66 | 53" dưới "| Silent type (Soundproof) | AGF-66S | 400 | 90"`]); }
out.push(["mav-drop", "maverick-generators", "1005", "AGF-82S", "4110/125Z09D", "compr 17.0: 1 ↔ 17.5 (depco-power): bỏ ô (drop)"]);
for (const r of conf("/home/user/wt-mav", "maverick-generators")) if (r[0] === "mot-nguon") out.push(["mav-mot-nguon", r[1], r[2], r[3], r[4], `${r[5]} = ${r[6]}`]);
console.log(out.map((r) => r.join("\t")).join("\n"));
