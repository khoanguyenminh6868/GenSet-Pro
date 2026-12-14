// twins.mjs <r.json> : tổ máy (genset) có ≥ 2 bản ghi tờ leesLS (n 1001–1999) khác mã động cơ; "duoi" = một mã là đầu của mã kia
import fs from "node:fs";
const r = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const by = new Map();
for (const k of Object.keys(r)) { const [n, kind, model, g, f] = k.split("|"); if (kind !== "engine" || +n < 1001 || +n > 1999) continue; const key = g; if (!by.has(key)) by.set(key, []); by.get(key).push({ n: +n, model, f }); }
let c = 0, d = 0;
for (const [g, xs] of [...by].sort()) {
  const ms = [...new Set(xs.map((x) => x.model))];
  if (ms.length < 2) continue;
  const tail = ms.some((a) => ms.some((b) => a !== b && b.startsWith(a)));
  c++; if (tail) d++;
  console.log([tail ? "duoi" : "khac", g, xs.map((x) => `n${x.n} ${x.model} ${x.f}Hz`).join(" ; ")].join("\t"));
}
console.error(c, "tổ máy nhiều mã;", d, "khác đuôi");
