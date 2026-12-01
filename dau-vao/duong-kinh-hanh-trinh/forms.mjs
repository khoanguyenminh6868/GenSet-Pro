// Every table of cn/ that writes bore and stroke apart, by form; records of each table before (git ref side) and after (worktree).
// node forms.mjs <oldDir> <newDir>
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
import fs from "node:fs";
const [oldDir, newDir] = process.argv.slice(2);
const A = loadSide(oldDir), B = loadSide(newDir);
const BORE_W = /bore|缸径|cylinder\s*diameter/i, STROKE_W = /stroke|storke|strock|stoke|行程|冲程/i;
const CNT = /(?<![\d.])[24](?![\d.])|four|two|数|no\.?\s*of|number|cycle/i;
const cellsOf = (l) => { const s = String(l).trim(); if (s.startsWith("|")) return s.split("|").slice(1).map((c) => c.trim()); const m = s.match(/^([^:：]{2,60})[:：]\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : [s]; };
const bo = (c) => BORE_W.test(c) && !STROKE_W.test(c), so = (c) => STROKE_W.test(c) && !BORE_W.test(c) && !CNT.test(c);
function formsOf(t) {
  const f = new Set();
  const H = (t.header || []).map(cellsOf), R = (t.rows || []).map(cellsOf);
  for (const h of [...H, ...R]) for (let i = 0; i + 1 < h.length; i++) if (bo(h[i]) && so(h[i + 1]) && !/\d/.test(h[i + 1]) && !/^\d/.test(h[i + 1] || "")) {
    // a title line (no figure right after) vs a label line
    const isTitle = !h.slice(1).some((x) => /^\d/.test(x));
    f.add(isTitle ? "hai-cot-lien-ke" : "hai-o-mot-dong");
  }
  for (const h of [...H, ...R]) { const bi = h.findIndex(bo), si = h.findIndex(so); if (bi >= 0 && si > bi + 1 && !h.slice(1).some((x) => /^\d/.test(x))) f.add("hai-cot-cach-nhau"); }
  const all = [...H, ...R];
  for (let i = 0; i + 1 < all.length; i++) if (bo(all[i][0] || "") && so(all[i + 1][0] || "") && all[i].slice(1).some((x) => /\d/.test(x))) f.add(all[i].slice(1).filter((x) => x && !/^mm$/i.test(x)).length > 1 ? "hai-dong-nhieu-cot" : "hai-dong-lien-ke");
  for (let i = 0; i < all.length; i++) if (bo(all[i][0] || "") && all[i].slice(1).some((x) => /\d/.test(x))) {
    const j = all.findIndex((c, k) => k > i + 1 && so(c[0] || "") && c.slice(1).some((x) => /\d/.test(x)));
    if (j > 0) f.add("hai-dong-cach-xa");
  }
  if (all.some((c) => c.some((x) => /in\b|inch|″/i.test(x) && BORE_W.test(c[0] || "")))) f.add("+inch");
  return [...f];
}
const stat = (side, s) => {
  const m = new Map();
  for (const o of side.C.fromSupplier(s)) {
    const k = o.table, e = m.get(k) || { pair: 0, single: 0, none: 0 };
    const b = (o.specs || []).filter((x) => x.key === "bore");
    if (!b.length) e.none++; else if (b.some((x) => /\d\s*(mm)?\s*[*×xX/]\s*\d/i.test(x.value))) e.pair++; else e.single++;
    m.set(k, e);
  }
  return m;
};
const byForm = new Map(), rows = [];
for (const [i, s] of B.S.entries()) {
  if (s.status === "incomplete") continue;
  const cand = (s.specTables || []).map((t, ti) => [t, ti, formsOf(t)]).filter(([, , f]) => f.length);
  if (!cand.length) continue;
  const sa = stat(A, A.S[i]), sb = stat(B, s);
  for (const [t, ti, f] of cand) {
    const a = sa.get(ti) || { pair: 0, single: 0, none: 0 }, b = sb.get(ti) || { pair: 0, single: 0, none: 0 };
    rows.push([s.id, t.n, ti, f.join("+"), `${a.pair}/${a.single}/${a.none}`, `${b.pair}/${b.single}/${b.none}`].join("\t"));
    for (const k of f) { const e = byForm.get(k) || { tables: 0, sups: new Set(), recs: 0, readBefore: 0, readAfter: 0, tablesRecs: 0 }; e.tables++; e.sups.add(s.id); e.recs += b.pair + b.single + b.none; e.readBefore += a.pair; e.readAfter += b.pair; if (b.pair + b.single + b.none) e.tablesRecs++; byForm.set(k, e); }
  }
}
fs.writeFileSync(process.env.OUT || "/dev/stdout", "NCC\tn\tbảng\tdạng\tcũ cặp/đơn/không\tmới cặp/đơn/không\n" + rows.join("\n") + "\n");
for (const [k, e] of byForm) console.error(`${k}\tbảng ${e.tables} (có bản ghi ${e.tablesRecs})\tNCC ${e.sups.size}\tbản ghi ${e.recs}\tcó cặp: ${e.readBefore} → ${e.readAfter}`);
