// node tsv.mjs <S> > pdf-dot-2.tsv : ncc, loai, url_hoac_n, to_may, dong_co, chi_tiet
import fs from "node:fs";
const S = process.argv[2], out = ["ncc\tloai\turl_hoac_n\tto_may\tdong_co\tchi_tiet"];
const esc = (x) => String(x ?? "").replace(/\t/g, " ").replace(/\n/g, " ");
for (const [id, f] of [["penlucky", "pl-log.json"], ["long-gen", "lg-log.json"]]) {
  for (const L of JSON.parse(fs.readFileSync(`${S}/${f}`, "utf8"))) {
    for (const d of L.dropped) {
      const c = d.line.replace(/^\|\s*/, "").split(/\s*\|\s*/), m = c.find((x) => /^(PL|LG)[A-Z-]*\d/.test(x)) || "";
      const loai = /đã có trên web/.test(d.why) ? "catalog: đã có trên web" : "catalog: bỏ dòng";
      out.push([id, loai, `${L.file} — ${d.section}`, m, "", `${d.why} | ${d.line}`].map(esc).join("\t"));
    }
  }
}
for (const id of ["long-gen", "uleengen", "mecca-power"]) {
  const g = JSON.parse(fs.readFileSync(`${S}/${id}-log.json`, "utf8"));
  for (const [k, v] of Object.entries(g.taken || {})) for (const r of v) { const [n, url, gs, e, why] = r.split("\t"); out.push([id, `tờ nạp: ${k}`, `${n} ${url}`, gs, e, why || ""].map(esc).join("\t")); }
  for (const u of g.noSheet || []) out.push([id, "tờ không đọc (không đúng mẫu / không in tên tổ máy)", u, "", "", ""].map(esc).join("\t"));
  for (const u of g.wrongName || []) out.push([id, "tờ tên lệch", u, "", "", ""].map(esc).join("\t"));
}
console.log(out.join("\n"));
