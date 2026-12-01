// Survey every table line of suppliers/cn that names bore / stroke (or 缸径 / 行程 / 冲程 / đường kính / hành trình).
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2] || "suppliers/cn";
const W = /bore|stroke|storke|strock|cylinder\s*diameter|缸径|行程|冲程|đường kính|hành trình|piston\s*travel|alésage|course|carrera|di[aá]metro|hub\b|bohrung/i;
const BW = /bore|缸径|cylinder\s*diameter|đường kính|alésage|bohrung|di[aá]metro/i, SW = /stroke|storke|strock|行程|冲程|hành trình|course|carrera|\bhub\b/i;
const NOTSTROKE = /\b(2|4|two|four)[\s-]*(stroke|cycle)|[四二24]\s*冲程|冲程数|number\s*of\s*stroke/i;
const cellsOf = (l) => { const s = String(l).trim(); return s.startsWith("|") ? s.split("|").slice(1).map((c) => c.trim()) : [s]; };
const cls = {};
const add = (k, sid, n, line) => { (cls[k] ||= { lines: 0, sups: new Set(), tables: new Set(), ex: [] }); const c = cls[k]; c.lines++; c.sups.add(sid); c.tables.add(sid + ":" + n); if (c.ex.length < 6) c.ex.push(`${sid} n${n}: ${line.slice(0, 160)}`); };
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json"))) {
  const s = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  for (const t of s.specTables || []) {
    const all = [...(t.header || []).map((l) => ["H", l]), ...(t.rows || []).map((l) => ["R", l])];
    for (const [where, l] of all) {
      if (!W.test(l)) continue;
      const cs = cellsOf(l);
      const lab = cs.filter((c) => W.test(c));
      const k = [];
      for (const c of lab) {
        const b = BW.test(c), st = SW.test(c) && !NOTSTROKE.test(c);
        if (NOTSTROKE.test(c) && !b) { k.push("stroke-count"); continue; }
        if (/exhaust|pipe|管|outlet|hose|valve|nozzle|bearing|shaft|pump|泵|喷|轴|阀/i.test(c) && b) { k.push("bore-other(" + c.slice(0, 20) + ")"); continue; }
        if (b && st) k.push("BS-one-cell");
        else if (b) k.push("B-only");
        else if (st) k.push("S-only");
        else k.push("other:" + c.slice(0, 15));
      }
      const pos = cs.map((c, i) => (W.test(c) ? i : -1)).filter((i) => i >= 0);
      const adj = lab.length >= 2 ? (pos[1] - pos[0] === 1 ? "adjacent" : "apart") : "";
      const inch = /inch|\bin\.?\b|"|″/i.test(l) ? "+inch" : "";
      const key = `${where}|${[...new Set(k)].sort().join("+")}|${lab.length}cells${adj ? "|" + adj : ""}${cs.length === 1 ? "|nopipe" : ""}${inch}`;
      add(key, s.id, t.n, l);
    }
  }
}
const out = Object.entries(cls).sort((a, b) => b[1].lines - a[1].lines);
for (const [k, c] of out) { console.log(`${k}\tlines=${c.lines}\ttables=${c.tables.size}\tsups=${c.sups.size}`); for (const e of c.ex) console.log("    " + e); }
