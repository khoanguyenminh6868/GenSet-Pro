import fs from "node:fs";
const rows = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); const re = new RegExp(process.argv[3], "i"); let n = 0;
for (const r of rows) { const t = `${r.req||""} ${r.quote||""}`.normalize("NFC"); const m = t.match(re); if (m && n++ < 8) console.log("-", t.slice(Math.max(0, m.index - 60), m.index + 80).replace(/\s+/g, " ")); }
