// So prep ghi vết main ↔ gộp: lượt đổi tập ghép; động cơ mất / thêm thuộc nhóm nào (fixNoAlt thật / có dòng ghi đầu phát / còn lại).
import fs from "node:fs";
const A = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), B = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const K = (m) => String(m).toUpperCase().replace(/[^A-Z0-9]/g, "");
const s = (c) => `${c.engine} + ${c.alt} + ${c.ctl}`;
let nA = 0, nB = 0, same = 0, err = 0; const rows = [];
for (const a of A) {
  const b = B.find((x) => x.key === a.key && x.size === a.size);
  if (a.error || !b || b.error) { err++; console.log("LỖI", a.key, a.size, a.error, b?.error); continue; }
  nA += a.composed.length; nB += b.composed.length;
  const sa = a.composed.map(s), sb = b.composed.map(s);
  if (JSON.stringify(sa) === JSON.stringify(sb)) { same++; continue; }
  const ga = a.dbg[0] || {}, gb = b.dbg[0] || {};
  const grp = (g, m) => { const k = [...(g.order || [])].find((x) => K(x) === K(m)) || K(m); const has = (arr) => (arr || []).some((x) => K(x) === K(m));
    return `${has(g.fixFirst) ? "fixFirst" : has(g.fixNoAlt) ? "fixNoAlt" : "còn lại"}${has(g.altRow) ? ",có dòng ghi ĐP" : ""}${has(g.noAltRow) ? ",có dòng KHÔNG ghi ĐP" : ""}; vị trí ${(g.order || []).findIndex((x) => K(x) === K(m))}`; };
  const lost = a.composed.filter((c) => !sb.includes(s(c))), added = b.composed.filter((c) => !sa.includes(s(c)));
  const trueNoAltB = (gb.fixNoAlt || []);
  rows.push({ key: a.key, size: a.size, count: [ga.count, gb.count], fixNoAltA: ga.fixNoAlt?.length, fixNoAltB: gb.fixNoAlt?.length,
    lost: lost.map((c) => `${s(c)} [main: ${grp(ga, c.engine)}]`), added: added.map((c) => `${s(c)} [gộp: ${grp(gb, c.engine)}]`),
    noAltB_unbuilt: trueNoAltB.filter((k) => !b.composed.some((c) => K(c.engine) === K(k))) });
}
console.log(`lượt ${A.length}, lỗi ${err}, giống ${same}; ghép main ${nA} → gộp ${nB}`);
for (const r of rows) console.log(JSON.stringify(r, null, 1));
const ask = (X) => X.flatMap((r) => (r.composed || []).filter((c) => /askBy/.test(c.ctl)).map((c) => `${r.key} ${r.size} ${c.id} ${s(c)}`));
console.log("askBy main", ask(A), "gộp", ask(B));
