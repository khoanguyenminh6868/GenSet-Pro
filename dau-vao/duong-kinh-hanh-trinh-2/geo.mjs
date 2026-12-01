import fs from "node:fs";
const [a, b] = process.argv.slice(2).map((f) => JSON.parse(fs.readFileSync(f, "utf8")).geo);
const act = (g) => !!(g && g[0] > 0 && g[1] > 0);
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] || [0, 0], y = b[k] || [0, 0]; if ((act(x) || act(y)) && (x[0] !== y[0] || x[1] !== y[1])) console.log(k, x.join("/"), "→", y.join("/")); }
