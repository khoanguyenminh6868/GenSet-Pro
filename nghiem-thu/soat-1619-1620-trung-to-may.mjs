import fs from "node:fs";
const [tag, T] = process.argv.slice(2);
const load = (nm) => JSON.parse(fs.readFileSync(`out/gop-${nm}.json`, "utf8"));
const groupsOf = (g) => { const out = new Map(); for (const [run, v] of Object.entries(g)) { const m = new Map(); for (const r of v.top) { const p = r.split("|"); if (p[0] !== T) continue; const raw = /^(GENSETMODEL|GENSETMODELNO|MODEL)$/.test(p[4] || "") ? (p[5] || "") : (p[4] || ""); const setc = raw.replace(/^FDK/, "").replace(/CONTACT$/, "").replace(/[\/-]/g, ""); const k = p[1] + "|" + setc; (m.get(k) || m.set(k, []).get(k)).push(p); } for (const [k, rs] of m) if (rs.length > 1) out.set(run + "|" + k, rs); } return out; };
const A = groupsOf(load("base")), B = groupsOf(load(tag));
const novel = [...B].filter(([k]) => !A.has(k)); const gone = [...A].filter(([k]) => !B.has(k));
const norm = (a) => String(a).replace(/^NIANFENG/, "").replace(/^NFS/, "NF");
let sameAlt = 0, difAlt = 0; const ex = [];
for (const [k, rs] of novel) { const alts = new Set(rs.map((p) => norm(p[2]))); if (alts.size < rs.length) { sameAlt++; if (ex.length < 6) ex.push(k + " :: " + rs.map((p) => p[2] + "/" + p[4] + "/" + p[5]).join(" ;; ")); } else difAlt++; }
console.log(T, "nhóm trùng tổ máy trong top 30: gốc", A.size, "PR", B.size, "| mới trong PR", novel.length, "(cùng đầu phát sau khi bỏ tiền tố hãng:", sameAlt, "; khác đầu phát:", difAlt + ")", "| mất", gone.length);
console.log("lượt ảnh hưởng:", new Set(novel.map(([k]) => k.split("|")[0])).size); ex.forEach((e) => console.log("   ", e.slice(0, 260)));
fs.writeFileSync(`out/dup3-${tag}.tsv`, novel.map(([k, rs]) => [k, rs.map((p) => p.slice(1, 6).join("/")).join(" ;; ")].join("\t")).join("\n"));
