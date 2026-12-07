// Mọi giá trị protections / alarms của bản chuẩn (ctlall.json) → srcIds; in các giá trị nhận id NGOÀI bảng web (ENGINE_SRC, short_circuit)
// và đếm. Đầu ra srcmap.tsv: giá trị, trường, số model, id (để soát tay toàn bộ).
import fs from "node:fs"; import { pathToFileURL } from "node:url";
const R = await import(pathToFileURL("/home/user/wt-ctl-hsmt-c/suppliers/ctl-req.mjs").href);
const S = globalThis.GenbidSpecStd;
const j = JSON.parse(fs.readFileSync("ctlall.json", "utf8"));
const m = new Map();
for (const d of j) for (const k of ["protections", "alarms"]) for (const it of d.fields[k] || []) {
  const web = S.protCanonAll(it.value).map((e) => e.id), ids = R.srcIds(it.value), extra = ids.filter((x) => !web.includes(x));
  const key = `${k}\t${it.value}`;
  if (!m.has(key)) m.set(key, { n: 0, web, extra });
  m.get(key).n++;
}
const out = [["truong", "gia_tri", "so_model", "id_web", "id_them"].join("\t")];
let nExtra = 0, nVal = 0;
for (const [k, v] of [...m].sort()) { nVal += v.n; if (v.extra.length) { nExtra += v.n; out.push([k, v.n, v.web.join(","), v.extra.join(",")].join("\t")); } }
fs.writeFileSync("srcmap.tsv", out.join("\n") + "\n");
console.log("giá trị", nVal, "khác nhau", m.size, "nhận id thêm", nExtra, "dòng", out.length - 1);
