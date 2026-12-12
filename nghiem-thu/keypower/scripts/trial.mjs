import fs from "node:fs"; import { readSheet, judge, rowsOf } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/ocr-sheets.mjs";
const T = JSON.parse(fs.readFileSync("trial.json")), only = process.argv.slice(2).map(Number), out = []; let i = 0; const t0 = Date.now();
await Promise.all([0, 1].map(async () => { while (i < T.length) { const m = T[i++]; if (only.length && !only.includes(m.p)) continue; const t = Date.now(), s = await readSheet(`trial/${m.p}.pdf`, "keypower"), j = judge(s, m); out.push({ m, s, j, sec: (Date.now() - t) / 1000 }); } }));
out.sort((a, b) => T.indexOf(a.m) - T.indexOf(b.m)); fs.writeFileSync("trial-out.json", JSON.stringify(out));
for (const { m, j, sec } of out) console.log(m.p, m.make, m.model, sec.toFixed(0) + "s", j.ok ? "OK" : "LỆCH " + j.off.map((o) => `${o.key}: ${o.sheet} ≠ ${o.web} (${o.why})`).join("; "), "| giữ", Object.keys(j.keep).length, "| bỏ", Object.entries(j.drop).map(([k, v]) => k + "=" + v).join("; ").slice(0, 700));
console.log("tổng", (Date.now() - t0) / 1000, "s");
