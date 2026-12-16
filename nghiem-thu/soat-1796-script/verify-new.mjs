import fs from "node:fs";
import { R24, UNREG } from "./pdf-rows.mjs";
const S = "/tmp/claude-0/s/672950095270/scratchpad/";
const J = (f) => JSON.parse(fs.readFileSync(S + f, "utf8"));
const norm = (m) => m.toUpperCase().replace(/[^A-Z0-9]/g, "");
const cells = (l) => l.replace(/^\|\s*/, "").replace(/\s*\|\s*$/, "").split(/\s*\|\s*/);
const errs = [];
// 1) tệp nguồn tác giả ↔ PDF (Firecrawl)
const src = (n) => fs.readFileSync(`/home/user/GenSet-Pro/suppliers/sources/fpt-industrial/${n}.md`, "utf8").split("\n");
// 1002: dòng số + dòng mã
const pdf2 = R24.split("\n").map(cells); // [code] hoặc [..16 cells]
const s2 = src(1002);
for (let ri = 0; ri < pdf2.length; ri++) {
  let row = pdf2[ri];
  if (row.length === 1) { if (!s2.includes(`| ${row[0]}`)) errs.push(`1002: thiếu dòng mã ${row[0]}`); continue; }
  if (!s2.includes(`| ${row[0]}`)) errs.push(`1002: thiếu dòng mã ${row[0]}`);
  row = row.slice(1);
  const nums = row.slice(0, 13), eff = nums.slice(0, 12).join(" | ") + " | " + row[12];
  const hit = s2.find((l) => l.startsWith("| " + eff));
  if (!hit) errs.push("1002: dòng số không khớp PDF: " + eff);
  else { const g = cells(hit).filter((c) => c !== "≤"); const p = row.map((c) => c.replace(/^≤ /, "")); if (JSON.stringify(g) !== JSON.stringify(p)) errs.push(`1002: g/kWh khác: ${g} vs ${p}`); }
}
// thứ tự: mã A01, dòng số, mã A02
const order = s2.filter((l) => /^\| R24M[A-Z]{3}\d{2}\.\d{2}A\d{2}$/.test(l) || /^\| \d+ \| \d+ \| \d+ \| \d+ .*88%/.test(l));
console.log("1002 trình tự dòng:", order.length);
// 1003
const pdf3 = UNREG.split("\n").map(cells);
const s3a = src(1003).filter((l) => /^\| (R24|R38|N45|N67|CURSOR \d+) \|/.test(l)).map(cells); const s3 = s3a.slice(0, 19); if (JSON.stringify(s3a.slice(19)) !== JSON.stringify(s3)) errs.push("1003: bảng lưu thứ hai khác bảng thứ nhất");
if (s3.length !== pdf3.length) errs.push(`1003: số dòng ${s3.length} vs PDF ${pdf3.length}`);
const fixName = (n) => n.replace(/^(N45|N67|CURSOR 9|CURSOR 16)1$/, "$1");
pdf3.forEach((p, i) => {
  const g = s3[i]; if (!g) return;
  const pp = p.slice(0, 17).map((c, k) => (k === 0 ? fixName(c) : c)); pp.push(p[17]);
  const gg = g.slice(0, 17); gg.push(g[17]);
  const pc = pp.slice(0, 17), gc = gg.slice(0, 17);
  if (JSON.stringify(pc) !== JSON.stringify(gc)) errs.push(`1003 dòng ${i}: ${gc.join("|")} vs PDF ${pc.join("|")}`);
});
// 2) fact mong đợi từ PDF
const head = J("head-mf.json"), mb = J("mb-mf.json");
const engs = new Set(head.engines);
const exp = new Map(); // key -> set
const addE = (model, key, value, rpm, from) => { const k = `engine:${norm(model)}`; const id = [k, key, value, rpm ?? ""].join("|"); (exp.get(id) || exp.set(id, new Set()).get(id)).add(from); };
const pw = (model, c, from) => { // c: 12 cells
  [["engStandby", 0, 1500], ["engPrime", 3, 1500], ["engStandby", 6, 1800], ["engPrime", 9, 1800]].forEach(([key, i, rpm]) => { if (/^\d+$/.test(c[i]) && /^\d+$/.test(c[i + 1])) addE(model, key, c[i], rpm, from); });
};
for (let i = 0; i < pdf2.length; i++) if (pdf2[i].length > 1) for (const m of [pdf2[i][0], pdf2[i + 1][0]]) { pw(m, pdf2[i].slice(1), 1002); addE(m, "disp", "2.4", null, 1002); addE(m, "cyl", "4 in line", null, 1002); addE(m, "bore", "87 x 103", null, 1002); }
for (const p of pdf3) { const m = p[1]; pw(m, p.slice(5, 17), 1003); addE(m, "disp", p[2], null, 1003); addE(m, "cyl", p[3].split("/")[0], null, 1003); }
// ADD thực
const key = (x) => [x.k, x.key, x.value, x.rpm ?? ""].join("|");
const base = new Set(mb.plain.map(key));
const add = head.plain.filter((x) => !base.has(key(x)) || true).filter((x) => (x.sid === "fpt-industrial" || true) && (x.n === 1002 || x.n === 1003) && x.sid === "fpt-industrial");
console.log("fact n1002/n1003 ở head:", add.length);
const mine = new Map();
for (const x of add) { const id = key(x); (mine.get(id) || mine.set(id, []).get(id)).push(x.n); }
let ok = 0;
for (const [id, from] of exp) {
  const model = id.split("|")[0];
  if (!engs.has(model.slice(7))) continue; // chỉ model có trong danh mục
  const got = mine.get(id);
  if (!got) errs.push(`THIẾU (PDF có, modelFacts không): ${id} từ n${[...from]}`);
  else { ok++; for (const n of from) if (!got.includes(n)) errs.push(`n sai: ${id} mong ${n} có ${got}`); }
}
for (const [id, ns] of mine) if (!exp.has(id)) errs.push(`THỪA (modelFacts có, PDF không): ${id} n${ns}`);
console.log("khớp:", ok, "kỳ vọng-trong-danh-mục:", [...exp.keys()].filter((i) => engs.has(i.split("|")[0].slice(7))).length);
// model của PDF không có trong danh mục
const miss = new Set([...exp.keys()].map((i) => i.split("|")[0]).filter((k) => !engs.has(k.slice(7))));
console.log("model PDF không vào danh mục:", [...miss].join(", "));
// 3) ADD (diff so điểm gốc) ↔ head n1002/n1003: mỗi ADD có dòng trong tệp nguồn và số trong dòng
const diff = fs.readFileSync(S + "mf-diff.tsv", "utf8").trim().split("\n").map((l) => l.split("\t"));
const plainAdd = diff.filter((r) => r[0] === "ADD" && r[1] === "plain");
let lineChk = 0;
const s2txt = src(1002).join("\n"), s3txt = src(1003).join("\n");
for (const r of plainAdd) {
  const [, , k, ky, v, rpm, rating, sid, n, line] = r;
  if (sid !== "fpt-industrial") { errs.push("ADD ngoài fpt-industrial: " + r.join("|")); continue; }
  const t = n === "1002" ? s2txt : s3txt;
  if (!line || !t.includes(line)) errs.push(`dòng ADD không có trong tệp nguồn: ${k} ${ky} ${line}`);
  else if (!line.split(/[|\s]+/).includes(v.replace(/ in line$/, "").replace(/L$/, "")) && !line.includes(v)) errs.push(`số ${v} không nằm trong dòng: ${k} ${ky} ${line}`);
  else lineChk++;
}
console.log("ADD", plainAdd.length, "dòng+số hợp lệ", lineChk);
console.log(errs.length ? "LỖI:\n" + errs.join("\n") : "KHÔNG LỖI");
