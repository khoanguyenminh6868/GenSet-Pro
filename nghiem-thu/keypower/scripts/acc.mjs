import fs from "node:fs"; import { PASSES } from "file:///C:/Projects/GenSet%20Pro/wt-crawl-luot/suppliers/ocr-sheets.mjs";
const O = JSON.parse(fs.readFileSync("trial-out.json")), z = (x) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9./]/g, ""); const r = PASSES.map((p) => ({ p: p.join(""), ok: 0, n: 0, ip: 0 }));
for (const { m, s } of O) for (const [k, i, w] of [["model", 0, m.model], ["power", 0, m.prime], ["power", 1, m.standby], ["fuel", 0, m.fuel], ["engine", 0, m.engine]]) (s.raw[k]?.[i] || []).forEach((t, j) => { r[j].n++; if (z(t) === z(w)) r[j].ok++; });
for (const { s } of O) (s.raw.ip?.[0] || []).forEach((t, j) => { if (/^IP\s?23$/.test(t)) r[j].ip++; }); console.table(r);
