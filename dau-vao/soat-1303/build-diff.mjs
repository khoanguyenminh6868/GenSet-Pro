// So build-main.json ↔ build-pr.json theo khoá. node build-diff.mjs <dir out>
import fs from "node:fs";
import path from "node:path";
const O = process.argv[2];
const a = JSON.parse(fs.readFileSync(path.join(O, "build-main.json"))), b = JSON.parse(fs.readFileSync(path.join(O, "build-pr.json")));
const rows = [], cnt = {};
const J = (x) => JSON.stringify(x ?? null);
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = a[k] || {}, y = b[k] || {};
  if (!a[k] || !b[k]) { rows.push([k, "", "khoá", a[k] ? "MẤT KHOÁ" : "THÊM KHOÁ", "", ""]); continue; }
  for (const f of ["cyl", "disp", "bore", "compr"]) {
    const p = x[f], q = y[f];
    if (J(p) === J(q)) continue;
    let t;
    if (!p && q) t = q.win != null ? "mới có số (thắng)" : "mới có phiếu (chưa thắng)";
    else if (p && !q) t = "MẤT HẲN SỐ";
    else if (J(p.win) !== J(q.win)) t = p.win == null ? "mới thắng" : q.win == null ? "MẤT THẮNG" : "ĐỔI SỐ THẮNG";
    else if (p.droppedByGeo !== q.droppedByGeo) t = "geoKeep đổi, thắng giữ";
    else t = "đổi phiếu, thắng giữ";
    cnt[`${f}|${t}`] = (cnt[`${f}|${t}`] || 0) + 1;
    rows.push([k, y.model, f, t, `${J(p?.win)} ${J(p?.votes)} geo-${p?.droppedByGeo ?? 0}`, `${J(q?.win)} ${J(q?.votes)} geo-${q?.droppedByGeo ?? 0}`]);
  }
  if (x.good !== y.good || x.bad !== y.bad) { const t = "cờ hình học tốt/xấu"; cnt[t] = (cnt[t] || 0) + 1; rows.push([k, y.model, "geo", t, `${x.good}/${x.bad}`, `${y.good}/${y.bad}`]); }
  if (J(x.calcL) !== J(y.calcL)) { const t = !x.calcL ? "calcL mới" : !y.calcL ? "calcL mất" : "calcL đổi"; cnt[t] = (cnt[t] || 0) + 1; rows.push([k, y.model, "calcL", t, J(x.calcL), J(y.calcL)]); }
  for (const f of ["cyl", "disp", "bore", "compr"]) if (J(x.text?.[f]) !== J(y.text?.[f])) { const t = `win chữ ${f}`; cnt[t] = (cnt[t] || 0) + 1; }
}
fs.writeFileSync(path.join(O, "build-doi.tsv"), ["khoá\tmodel\ttrường\tloại\tmain\tPR", ...rows.map((r) => r.join("\t"))].join("\n"));
console.log(JSON.stringify(cnt, null, 1));
