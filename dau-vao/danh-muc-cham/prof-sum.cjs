// node prof-sum.cjs <file.cpuprofile> : self time + total (inclusive) time per function of catalog.js
const fs = require("fs");
const p = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const dt = new Map();
p.samples.forEach((id, i) => dt.set(id, (dt.get(id) || 0) + (p.timeDeltas[i] || 0)));
const parent = new Map();
for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
const self = new Map(), total = new Map();
const name = (n) => `${n.callFrame.functionName || "(anon)"}:${n.callFrame.lineNumber + 1}${/catalog/.test(n.callFrame.url) || n.callFrame.url === "" ? "" : " " + n.callFrame.url.split("/").pop()}`;
for (const [id, t] of dt) {
  const n = byId.get(id);
  self.set(name(n), (self.get(name(n)) || 0) + t);
  const seen = new Set();
  for (let x = id; x != null; x = parent.get(x)) { const k = name(byId.get(x)); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) || 0) + t); } }
}
const all = [...dt.values()].reduce((a, b) => a + b, 0);
const fmt = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, +process.argv[3] || 25).map(([k, v]) => `${(v / 1e6).toFixed(2).padStart(7)} s  ${k}`).join("\n");
console.log("tổng", (all / 1e6).toFixed(2), "s\n--- self ---\n" + fmt(self) + "\n--- inclusive ---\n" + fmt(total));
