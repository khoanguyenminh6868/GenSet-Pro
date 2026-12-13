import fs from "node:fs"; import path from "node:path";
const [tag, T] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync("out/gop-base.json", "utf8")), b = JSON.parse(fs.readFileSync(`out/gop-${tag}.json`, "utf8"));
const wa = JSON.parse(fs.readFileSync("out/why-base.json", "utf8")), wb = JSON.parse(fs.readFileSync(`out/why-${tag}.json`, "utf8"));
const blank = (r) => { const p = r.split("|"); p[2] = ""; return p.join("|"); };
const sup = (r) => r.split("|")[0];
const find = (d, k) => { const f = fs.readdirSync(d).find((x) => x.startsWith("engine-" + k + "-")); return f ? JSON.parse(fs.readFileSync(path.join(d, f), "utf8")) : null; };
const items = (j, f) => !j || !j.fields[f] ? "" : j.fields[f].map((it) => `${JSON.stringify(it.value)}[${(it.ids || (it.src ? [it.src.supplierId] : [])).map((s) => s === T ? "**" + s + "**" : s).join("+").slice(0, 90)}]`).join(" ; ");
const agg = new Map();
for (const run of Object.keys(wb)) {
  const ax = new Map(a[run].all), ay = new Map(b[run].all);
  const da = new Map((wa[run].dd || []).map((x) => [blank(x[0]), x])), db = new Map((wb[run].dd || []).map((x) => [blank(x[0]), x]));
  const note = (dir, r, d) => { const e = r.split("|")[1]; const ruled = d ? d[1].join("+") : "?"; const why = d ? (d[2][0] || "").slice(0, 120) : ""; const k = dir + "|" + e + "|" + ruled; const g = agg.get(k) || { rows: 0, runs: new Set(), why: new Set(), sup: new Set() }; g.rows++; g.runs.add(run); if (g.why.size < 2) g.why.add(why); g.sup.add(sup(r)); agg.set(k, g); };
  for (const [r] of ax) if (!ay.has(r) && sup(r) !== T) note("MỚI BỊ LOẠI", r, db.get(blank(r)));
  for (const [r] of ay) if (!ax.has(r) && sup(r) !== T) note("MỚI ĐƯỢC GIỮ", r, da.get(blank(r)));
}
const out = ["hướng\tđộng cơ\tluật loại\tdòng\tlượt\tNCC\tví dụ lý do\tbản chuẩn GỐC: nén\tbản chuẩn PR: nén\tbản chuẩn GỐC: dung tích\tbản chuẩn PR: dung tích (** = " + T + ")"];
for (const [k, g] of [...agg].sort((x, y) => y[1].rows - x[1].rows)) { const [dir, e, ruled] = k.split("|"); const ja = find("out/std-base", e), jb = find(`out/std-${tag}`, e); out.push([dir, e, ruled, g.rows, g.runs.size, g.sup.size, [...g.why].join(" // "), items(ja, "compression"), items(jb, "compression"), items(ja, "displacement").slice(0, 160), items(jb, "displacement").slice(0, 200)].join("\t")); }
fs.writeFileSync(`out/loai-mo-${tag}.tsv`, out.join("\n"));
const byDir = {}; for (const [k, g] of agg) { const [dir, , ruled] = k.split("|"); const kk = dir + " | " + ruled; byDir[kk] = byDir[kk] || { rows: 0, keys: 0 }; byDir[kk].rows += g.rows; byDir[kk].keys++; }
console.log(tag, byDir);
