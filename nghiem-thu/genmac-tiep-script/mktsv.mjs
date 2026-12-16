// nghiem-thu/genmac-tiep.tsv: mọi mục của 3 phần (chấm nghìn, cm3, xi lanh) + bảng Tìm NCC cũ thay / giữ
import fs from "node:fs";
const G = "/tmp/claude-0/s/573107770276/scratchpad/gm", W = "/home/user/wt-genmac";
const out = [["loai", "tep", "mo_ta", "quyet", "can_cu", "dong_nguyen_van"].join("\t")];
const T = (await import(`${W}/suppliers/catalog-text.mjs`)).GM_THOUSANDS;
const drops = fs.readFileSync(`${G}/drops-b.txt`, "utf8").split("\n").filter((l) => /^500\d\t/.test(l)).map((l) => l.split("\t"));
for (const [file, xs] of Object.entries(T)) for (const e of xs) {
  const src = e.slice(0, -1), d = drops.find((x) => x[3].startsWith(src[0]));
  out.push(["cham-nghin", file, e[e.length - 1], d ? "bo" : "doc", d ? d[2] : "ngoại lệ GM_THOUSANDS (Khoa 16/12/2026)", src.join(" ⏎ ")].join("\t"));
}
for (const l of fs.readFileSync(`${G}/cm3-judge.tsv`, "utf8").trim().split("\n")) {
  const [n, page, eng, cyl, cm, v, why, cy] = l.split("\t");
  out.push(["cm3", n, `${page} | ${eng} | xi lanh ${cyl} | cm3 ${cm}`, v === "doc" ? "doc" : "bo", `${why}; ${cy}`, ""].join("\t"));
}
for (const [n, line, why] of [[5001, "| ALPHA G60JO | 65 | 59 | 3029HFU20 | 1500 | 4 | 4500 | 801", "john-deere-power 2001 \"M 2.9L 3 cyl. 3029HFG20 3029HFU20\""], [5001, "| KING G60JS | 65 | 59 | 3029HFU20 | 1500 | 4 | 4500 | 1390", "john-deere-power 2001"], [5002, "| GAMMA GU148JO | 107 | 134 | 118 | 148 | 4045HFU20 | 6 | 6800 | 1382", "john-deere-power 2001 \"M 4.5L 4cyl. 4045HFG20 4045HFU20\""], [5002, "| QUEEN GU148JS | 107 | 134 | 118 | 148 | 4045HFU20 | 6 | 6800 | 1821", "john-deere-power 2001"], [5001, "| DUPLEX G26KO-E3 | 28 | 25 | KDI2504M | 1500 | 3 | 1861 | 550", "rehlko 1001 \"| Cylinders | n. | 3 | 4\" / \"| Displacement | cm 3 | 1861 | 2482\" (KDI 1903 M | KDI 2504 M)"], [5001, "| PYREX G141BS | 150 | 140 | 4M10G4D0/S | 1500 | 6 | 6750 | 2190", "baudouin 1008 \"| N° of Cylinders | 4\"; dòng in 150 / 140 kVA, tờ 4M10G4D0/S tối đa 88 kVA ESP"]])
  out.push(["xi-lanh", n, "dropspec cyl", "bo-o", why, line].join("\t"));
for (const n of [2031, 2032, 2120, 2121, 2122, 2123, 2126, 2135]) out.push(["bang-cu-thay", n, "bảng Tìm NCC cũ, bản catalogue chứa trọn (cùng tổ máy + động cơ + tần số, mọi số cũ giống)", "xoa", "oldcov", ""].join("\t"));
const cov = JSON.parse(fs.readFileSync(`${G}/genmac-oldcov.json`, "utf8"));
const S = JSON.parse(fs.readFileSync(`${G}/genmac-before9.json`, "utf8"));
for (const n of cov.norec) out.push(["bang-cu-thay", n, "bảng Tìm NCC cũ không ra bản ghi; productLines trỏ (prime = PRP của dòng catalogue chấm nghìn), trỏ lại n5001", "xoa", "gmrm", ""].join("\t"));
for (const n of cov.partial) {
  const t = S.specTables.find((x) => x.n === n), g = (t.title.match(/GENMAC (\S+ \S+)/) || [])[1] || "";
  const d = drops.find((x) => x[3].includes(` ${g.split(" ")[1]} `) || x[3].includes(`| ${g} |`));
  out.push(["bang-cu-giu", n, t.title, "giu", cov.norec.includes(n) ? "bảng không ra bản ghi, productLines còn trỏ" : d ? `dòng catalogue bị bỏ: ${d[2]}` : "dòng catalogue bị bỏ", d ? d[3] : ""].join("\t"));
}
fs.writeFileSync("/home/user/wt-dp/nghiem-thu/genmac-tiep.tsv", out.join("\n") + "\n");
console.log(out.length - 1, "dòng");
