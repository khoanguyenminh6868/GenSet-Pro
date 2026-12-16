// Ghép tệp TSV báo cáo catalogue-tiep-3. node mk-tsv.mjs <out>
import fs from "node:fs";
const S = "/tmp/claude-0/s/687644976520/scratchpad";
const J = (f) => JSON.parse(fs.readFileSync(`${S}/${f}`, "utf8"));
const out = ["phần\tloại\tNCC\tn\tmodel\tđộng cơ\tchi tiết / dòng"];
const A = JSON.parse(fs.readFileSync("/home/user/base/suppliers/cn/saonon.json", "utf8")), B = JSON.parse(fs.readFileSync("/home/user/wt-a/suppliers/cn/saonon.json", "utf8"));
const old = new Set(A.specTables.flatMap((t) => t.rows.map((r) => `${t.n}|${r}`)));
for (const t of B.specTables.filter((t) => t.n >= 5001)) for (const r of t.rows) if (!old.has(`${t.n}|${r}`)) { const c = r.replace(/^\|\s*/, "").split(" | "); out.push(["a/b", "dòng mới (ghép dòng tách)", "saonon", t.n, c[0], c[5], r].join("\t")); }
const A2 = JSON.parse(fs.readFileSync("/home/user/base/suppliers/cn/senci.json", "utf8")), B2 = JSON.parse(fs.readFileSync("/home/user/wt-a/suppliers/cn/senci.json", "utf8"));
const old2 = new Set(A2.specTables.flatMap((t) => t.rows.map((r) => `${t.n}|${r}`)));
for (const t of B2.specTables.filter((t) => t.n >= 5001)) for (const r of t.rows) if (!old2.has(`${t.n}|${r}`)) { const c = r.replace(/^\|\s*/, "").split(" | "); out.push(["a", "dòng mới (gỡ chữ trang đầu dòng)", "senci", t.n, c[0], c[3], r].join("\t")); }
for (const f of J("sn.log.json")) for (const d of f.dropped.filter((d) => /^dòng ghép/.test(d.why))) out.push(["a", "dòng ghép bỏ (bản Trung / Nga khác số)", "saonon", f.n, d.line.split(" | ")[0].replace(/^\|\s*/, ""), d.line.split(" | ")[12], `${d.why} ⏎ ${d.line}`].join("\t"));
for (const l of fs.readFileSync(`${S}/container.tsv`, "utf8").split("\n").filter(Boolean)) { const [sec, m, why, line] = l.split("\t"); out.push(["a", "senci vẫn bỏ: ô kích thước container / 40HQ (C1)", "senci", 5001, m, "", `${sec}: ${why} ⏎ ${line}`].join("\t")); }
for (const t of ["SC675WCF"]) out.push(["a", "senci vẫn bỏ: thiếu ô xi lanh", "senci", 5001, t, "6M33D670E200", "| SC675WCF | SC675WCE | 600 | 540 | 6M33D670E200 | 19.6 | 3800*1600*1900 | 5200 | 4500*2000*2250 | 6100"].join("\t"));
for (const l of fs.readFileSync(`${S}/c.pair.tsv`, "utf8").split("\n").filter(Boolean)) { const c = l.split("\t"); out.push(["c", `bản ghi ${c[0].toLowerCase()} (${c[3]})`, c[1], c[2], c[4], c[3] === "engine" ? c[5] : c[6], `${c[7]} ⏎ ${c[8]}`].join("\t")); }
for (const f of ["top.a.tsv", "top.c.tsv"]) if (fs.existsSync(`${S}/${f}`)) for (const l of fs.readFileSync(`${S}/${f}`, "utf8").split("\n").filter(Boolean)) { const [k, dir, kind, x] = l.split("\t"); out.push([f === "top.a.tsv" ? "a/b" : "c", `top 30 ${dir === "+" ? "vào" : dir === "-" ? "ra" : dir}: ${kind}`, x ? x.split("|")[0] : "", k, x ? x.split("|")[4] : "", x ? x.split("|")[1] : "", x || ""].join("\t")); }
fs.writeFileSync(process.argv[2], out.join("\n") + "\n");
console.log(out.length - 1);
