import fs from "node:fs";
const sup = JSON.parse(fs.readFileSync("data/supplier.json", "utf8"));
const models = process.argv.slice(2);
const kind = (t) => { const e = /electr|\bECU\b|电子|电喷|điện tử|EFC/i.test(t), m = /mechan|机械|cơ khí|cơ học/i.test(t); return e && !m ? "E" : m && !e ? "M" : e && m ? "both" : "-"; };
const walk = (o, f, p = "") => { if (typeof o === "string") f(o, p); else if (Array.isArray(o)) o.forEach((x, i) => walk(x, f, p + "[" + i + "]")); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) walk(v, f, p + "." + k); };
for (const m of models) {
  const norm = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
  console.log("\n#####", m);
  for (const s of sup) {
    const hits = [];
    walk(s.data, (str, p) => { if (str.length < 3000 && norm(str).includes(norm(m)) && /govern|điều tốc|调速|mechanical|electronic|电子|机械|cơ khí|điện tử/i.test(str)) hits.push(`${p}: ${str.replace(/\s+/g, " ").slice(0, 260)}`); });
    // also rows that mention governor words near model within the same table row array
    if (hits.length) { console.log("--", s.id, hits.length); hits.slice(0, 4).forEach((h) => console.log("   ", kind(h), h)); }
  }
}
