import fs from "node:fs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const A = JSON.parse(fs.readFileSync(`${SC}/top/base.json`, "utf8")), B = JSON.parse(fs.readFileSync(`${SC}/top/pr.json`, "utf8"));
const NEW4 = new Set(["penlucky", "long-gen", "uleengen", "mecca-power"]);
const vao = {}, ra = {}, luotV = {}, luotR = {};
for (const id of Object.keys(A)) {
  const a = A[id], b = B[id]; if (!b || a.error || b.error) continue;
  const ma = new Map(a.all), mb = new Map(b.all);
  for (const k of mb.keys()) if (!ma.has(k)) { const [s, e] = k.split("|"); if (NEW4.has(s)) continue; vao[e] = (vao[e] || 0) + 1; (luotV[e] = luotV[e] || new Set()).add(id); }
  for (const k of ma.keys()) if (!mb.has(k)) { const [s, e] = k.split("|"); ra[(NEW4.has(s) ? "[4NCC] " : "") + e] = (ra[(NEW4.has(s) ? "[4NCC] " : "") + e] || 0) + 1; (luotR[e] = luotR[e] || new Set()).add(id); }
}
const show = (o, l) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([e, n]) => `${n}\t${e}\t${l[e.replace("[4NCC] ", "")]?.size} lượt`).join("\n");
console.log("== dòng VÀO `all` (NCC khác 4 NCC đợt 2) theo động cơ\n" + show(vao, luotV), "\ntổng", Object.values(vao).reduce((a, b) => a + b, 0));
console.log("== dòng RA `all`\n" + show(ra, luotR), "\ntổng", Object.values(ra).reduce((a, b) => a + b, 0));
let dr = 0, drUp = 0, drDown = 0; for (const id of Object.keys(A)) { const a = A[id], b = B[id]; if (a.dropped !== b.dropped) { dr++; if (b.dropped > a.dropped) drUp++; else drDown++; } }
console.log("lượt dropped đổi:", dr, "tăng", drUp, "giảm", drDown);
