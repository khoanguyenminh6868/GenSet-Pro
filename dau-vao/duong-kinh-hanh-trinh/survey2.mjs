// One-cell bore × stroke labels: values that the `bore` value pattern of catalog.js does not take, grouped by shape.
import fs from "node:fs";
const OK = /^\d+(\.\d+)?(\s*(mm)?\s*[*×xX/]\s*\d+(\.\d+)?)?\s*[(（]?(mm)?[)）]?$/i;
const B = /bore|缸径|cylinder\s*diameter|broke/i, S = /stroke|storke|strock|行程/i;
const shape = (v) => v.replace(/\d+(\.\d+)?/g, "9").replace(/\s+/g, " ");
const g = new Map();
let total = 0, ok = 0;
for (const f of fs.readdirSync("suppliers/cn")) {
  const s = JSON.parse(fs.readFileSync("suppliers/cn/" + f, "utf8"));
  for (const t of s.specTables || []) for (const l of t.rows || []) {
    const st = String(l).trim();
    let cs = st.startsWith("|") ? st.split("|").slice(1).map((c) => c.trim()) : (st.match(/^([^:：]{2,60})[:：]\s*(.+)$/) || []).slice(1);
    if (cs.length < 2 || !(B.test(cs[0]) && S.test(cs[0]))) continue;
    for (const v of cs.slice(1).filter((x) => x && !/^mm$/i.test(x))) {
      total++;
      if (OK.test(v)) { ok++; continue; }
      const k = shape(v);
      if (!g.has(k)) g.set(k, { n: 0, sups: new Set(), ex: [] });
      const e = g.get(k); e.n++; e.sups.add(s.id); if (e.ex.length < 3) e.ex.push(`${s.id} n${t.n}: ${st.slice(0, 120)}`);
    }
  }
}
console.log({ total, ok });
for (const [k, e] of [...g].sort((a, b) => b[1].n - a[1].n)) console.log(`${e.n}\t${e.sups.size}\t${k.slice(0, 50)}\n    ${e.ex.join("\n    ")}`);
