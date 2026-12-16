import fs from "node:fs";
const S = "/tmp/claude-0/s/672950095270/scratchpad/";
const a = JSON.parse(fs.readFileSync(S + "mb-std.json")), b = JSON.parse(fs.readFileSync(S + "head-std.json"));
const strip = (k, v) => (k === "hash" || k === "src" ? undefined : v);
const idn = (it) => JSON.stringify(it, strip);
let totAdd = 0, totLost = 0, otherChange = 0; const rows = [];
for (const id of Object.keys(a)) {
  const x = a[id], y = b[id];
  if (JSON.stringify(x, (k, v) => (k === "hash" ? undefined : v)) === JSON.stringify(y, (k, v) => (k === "hash" ? undefined : v))) continue;
  // mọi thứ ngoài fields.power_kwm
  const cx = JSON.parse(JSON.stringify(x)), cy = JSON.parse(JSON.stringify(y));
  const px = cx.fields?.power_kwm || [], py = cy.fields?.power_kwm || [];
  delete cx.hash; delete cy.hash; if (cx.fields) delete cx.fields.power_kwm; if (cy.fields) delete cy.fields.power_kwm;
  if (JSON.stringify(cx) !== JSON.stringify(cy)) { otherChange++; rows.push(["OTHER", id, "thay đổi ngoài power_kwm"]); }
  const mx = new Map(), my = new Map();
  for (const it of px) mx.set(idn(it), (mx.get(idn(it)) || 0) + 1);
  for (const it of py) my.set(idn(it), (my.get(idn(it)) || 0) + 1);
  for (const [k, n] of mx) { const m = my.get(k) || 0; if (m < n) { totLost += n - m; rows.push(["LOST", id, k]); } }
  for (const [k, n] of my) { const m = mx.get(k) || 0; if (m < n) { totAdd += n - m; const it = JSON.parse(k); rows.push(["ADD", id, `${it.value?.rating} ${it.value?.kwm} hz=${it.cond?.hz} rpm=${it.value?.rpm} raw=${it.raw} ids=${it.ids}`]); } }
}
console.log({ totAdd, totLost, otherChange });
fs.writeFileSync(S + "std-power-diff.tsv", rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(rows.filter((r) => r[0] !== "ADD").slice(0, 30).map((r) => r.join(" | ").slice(0, 400)).join("\n"));
