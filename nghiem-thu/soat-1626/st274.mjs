import fs from "node:fs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const A = JSON.parse(fs.readFileSync(`${SC}/top/base.json`, "utf8")), B = JSON.parse(fs.readFileSync(`${SC}/top/pr.json`, "utf8"));
const bid = JSON.parse(fs.readFileSync(`${SC}/top/bidhist.json`, "utf8")).docs;
const byNo = {}; for (const x of Object.values(bid)) if (x.d && x.d.notifyNo) byNo[x.d.notifyNo] = x.d;
const ids = new Set();
for (const id of Object.keys(A)) { const ma = new Map(A[id].all); for (const [k, v] of B[id].all) if (ma.has(k) && v - ma.get(k) >= 80 && k.split("|")[2] === "274C") ids.add(id); }
for (const id of ids) {
  const d = byNo[id.split("#")[0]], t = d.config.text; const i = t.search(/stamford/i);
  const a = new Set(A[id].top), b = new Set(B[id].top);
  const ins = B[id].top.filter((x) => !a.has(x)), outs = A[id].top.filter((x) => !b.has(x));
  console.log(id, "|", d.bidName.slice(0, 60), "| top vào", ins.length, "ra", outs.length, "| trong top có alt 274C:", B[id].top.filter((x) => x.split("|")[2] === "274C").length, "(trước", A[id].top.filter((x) => x.split("|")[2] === "274C").length, ")");
  console.log("    HSMT:", i >= 0 ? t.slice(Math.max(0, i - 100), i + 120).replace(/\s+/g, " ") : "(không nhắc Stamford)");
}
