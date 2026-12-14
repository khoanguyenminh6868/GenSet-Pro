import fs from "node:fs";
const L = (n) => JSON.parse(fs.readFileSync(`${n}.json`, "utf8"));
const [A, B, grp = "power"] = process.argv.slice(2);
const a = L(A), b = L(B);
const unitStrip = (l) => l.replace(/\s+(kWm|kW|HP|PS)(?=$|\s|\()/g, "");
const keyOf = (v) => `${v.col}|${v.oneSource?1:0}|${unitStrip(v.label)}`;
function summarize(vals) { // key -> {ids:Set, conds:Set, labels:[]}
  const m = new Map();
  for (const v of vals || []) { const k = keyOf(v); const o = m.get(k) || { ids: new Set(), conds: new Set(), labels: [], sup: 0 }; (v.ids||[]).forEach(i=>o.ids.add(i)); (v.conds||[]).forEach(c=>o.conds.add(c.label)); o.labels.push(v.label); o.sup += v.suppliers; m.set(k, o); }
  return m;
}
const parts = (g) => ({ std: g?.std?.values, mk: g?.split?.mk?.values, ncc: g?.split?.ncc?.values, fail: g?.split?.fail });
const res = { eng: 0, newlyStd: 0, lostStd: 0, lostKey: [], addKey: [], idLost: [], idAdd: [], condLost: [], splitChange: [], unitChanged: 0, lineSplit: [], mkChange: [] };
for (const k of Object.keys(a.engines)) {
  const x = a.engines[k].groups[grp], y = b.engines[k].groups[grp]; res.eng++;
  if (!x && !y) continue; if (!x && y) { res.newlyStd++; continue; } if (x && !y) { res.lostStd++; continue; }
  const px = parts(x), py = parts(y);
  for (const part of ["std", "mk", "ncc"]) {
    const sx = summarize(px[part]), sy = summarize(py[part]);
    for (const [kk, o] of sx) { const p = sy.get(kk); if (!p) { res.lostKey.push([k, part, kk]); continue; }
      for (const i of o.ids) if (!p.ids.has(i)) res.idLost.push([k, part, kk, i]);
      for (const i of p.ids) if (!o.ids.has(i)) res.idAdd.push([k, part, kk, i]);
      for (const c of o.conds) if (!p.conds.has(c)) res.condLost.push([k, part, kk, c]);
      if (o.labels.join("¶") !== p.labels.join("¶")) res.unitChanged++;
      if (p.labels.length !== o.labels.length) res.lineSplit.push([k, part, kk, o.labels.join(";"), p.labels.join(";")]); }
    for (const kk of sy.keys()) if (!sx.has(kk)) res.addKey.push([k, part, kk]);
  }
  if (JSON.stringify(!!px.fail) !== JSON.stringify(!!py.fail)) res.splitChange.push([k, JSON.stringify(px.fail), JSON.stringify(py.fail)]);
  // thứ tự dòng có thể đổi: bỏ qua.
}
const o = { eng: res.eng, newlyStd: res.newlyStd, lostStd: res.lostStd, lostKey: res.lostKey.length, addKey: res.addKey.length, idLost: res.idLost.length, idAdd: res.idAdd.length, condLost: res.condLost.length, labelsChanged: res.unitChanged, lineSplit: res.lineSplit.length, splitChange: res.splitChange.length };
console.log(A, "→", B, grp, JSON.stringify(o));
for (const t of ["lostKey","addKey","idLost","idAdd","condLost","splitChange"]) res[t].slice(0,5).forEach(r=>console.log("  ",t,JSON.stringify(r).slice(0,250)));
fs.writeFileSync(`an13-${A}-${B}-${grp}.json`, JSON.stringify(res));
