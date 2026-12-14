// node taken.mjs <log.json> <out> — URL các tờ nhận (log.taken) của một lượt sheet-datasheets
import fs from "node:fs";
const [, , logf, out] = process.argv;
const l = JSON.parse(fs.readFileSync(logf, "utf8"));
const u = new Set();
for (const v of Object.values(l.taken)) for (const x of v) u.add(x.split("\t")[1]);
fs.writeFileSync(out, [...u].join("\n") + "\n");
console.log("tờ nhận", u.size);
