import fs from "node:fs";
const [tag, T] = process.argv.slice(2);
const a = JSON.parse(fs.readFileSync("out/gop-base.json", "utf8")), b = JSON.parse(fs.readFileSync(`out/gop-${tag}.json`, "utf8"));
const wa = JSON.parse(fs.readFileSync("out/why-base.json", "utf8")), wb = JSON.parse(fs.readFileSync(`out/why-${tag}.json`, "utf8"));
const sup = (r) => r.split("|")[0];
const blank = (r) => { const p = r.split("|"); p[2] = ""; return p.join("|"); };
const norm = (s) => String(s).replace(/\d+(\.\d+)?/g, "N");
const groups = new Map();
const add = (dir, run, r, ruled, why) => { const k = [dir, ruled.join("+"), r.split("|")[1], norm(why[0] || "").slice(0, 110)].join(" || "); const g = groups.get(k) || { n: 0, runs: new Set(), ex: "", rows: 0 }; g.n++; g.runs.add(run); if (!g.ex) g.ex = why[0] || ""; groups.set(k, g); };
let miss = 0;
for (const run of Object.keys(a)) {
  const ax = new Map(a[run].all), ay = new Map(b[run].all);
  const da = new Map(((wa[run] || {}).dd || []).map((x) => [blank(x[0]), x])), db = new Map(((wb[run] || {}).dd || []).map((x) => [blank(x[0]), x]));
  for (const [r] of ax) if (!ay.has(r) && sup(r) !== T) { const d = db.get(blank(r)); if (!d) { miss++; add("BỚT khỏi ứng viên: PR không ghi lý do", run, r, [], []); } else add("BỚT khỏi ứng viên (PR loại)", run, r, d[1], d[2]); }
  for (const [r] of ay) if (!ax.has(r) && sup(r) !== T) { const d = da.get(blank(r)); if (!d) { miss++; add("THÊM vào ứng viên: gốc không ghi lý do", run, r, [], []); } else add("THÊM vào ứng viên (gốc từng loại)", run, r, d[1], d[2]); }
}
console.log("lượt đã dò:", Object.keys(wb).length, "dòng không rõ lý do:", miss);
for (const [k, g] of [...groups].sort((x, y) => y[1].n - x[1].n)) console.log(String(g.n).padStart(5), "dòng /", g.runs.size, "lượt |", k, "\n        vd:", g.ex.slice(0, 200));
