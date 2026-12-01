// Ô gộp "xi lanh - đường kính × hành trình" trên toàn cn/: nhãn (đầu dòng hoặc tiêu đề cùng cột), NCC, n.
import fs from "node:fs";
const DIR = "/home/user/GenSet-Pro/suppliers/cn";
const COMBO = /^\d{1,2}\s*[-－×xX*]\s*\d{2,3}(\.\d+)?\s*[×xX*/]\s*\d{2,3}(\.\d+)?\s*(mm)?$/i;
const cells = (l) => { const s = String(l).trim(); return s.startsWith("|") ? s.split("|").slice(1).map((c) => c.trim()) : (s.match(/^([^:：]{2,60})[:：]\s*(.+)$/) || []).slice(1); };
const g = new Map(); let n = 0;
for (const f of fs.readdirSync(DIR)) {
  const s = JSON.parse(fs.readFileSync(`${DIR}/${f}`, "utf8"));
  (s.specTables || []).forEach((t, ti) => {
    const H = (t.header || []).map(cells);
    for (const l of t.rows || []) {
      const c = cells(l);
      c.forEach((v, i) => {
        if (!COMBO.test(v)) return;
        n++;
        // label: header title at i (first header line with that many cells or more), else first cell of the row
        const ttl = H.map((h) => h[i - (c.length - h.length > 0 ? c.length - h.length : 0)] ?? h[i]).filter(Boolean);
        const lab = i > 0 && !/\d/.test(c[0]) && c.length <= 3 ? `ROW: ${c[0]}` : `COL: ${ttl.join(" / ")}`;
        const k = `${s.id}\t${lab}`;
        const e = g.get(k) || { n: 0, ns: new Set(), ex: v }; e.n++; e.ns.add(t.n); g.set(k, e);
      });
    }
  });
}
console.log("ô", n);
for (const [k, e] of [...g].sort()) console.log(`${e.n}\t${k}\tn=${[...e.ns].slice(0, 6).join(",")}\tvd "${e.ex}"`);
