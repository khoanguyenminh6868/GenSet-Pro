import fs from "node:fs"; const O = JSON.parse(fs.readFileSync("trial-out.json")), z = (x) => String(x ?? "").toUpperCase().replace(/[^A-Z0-9./]/g, "").replace(/N\.?\/?A\.?/, "NA"), num = (x) => z(x).replace(/(\.\d*?)0+(?=\/|$)/g, "$1").replace(/\.(?=\/|$)/g, "");
const W = { model: (m) => [m.model], power: (m) => [m.prime, m.standby], fuel: (m) => [m.fuel], engine: (m) => [m.engine], hz: (m) => [String(parseInt(m.hz))] }, t = {};
const diff = [];
for (const { m, s, j } of O) { const keys = new Set([...Object.keys(s.fields), ...Object.keys(s.bad).map((k) => k.replace("#2", ""))]);
  for (const k of keys) { const r = (t[k] ||= { nhan: 0, khop_web: 0, khac_web: 0, trong_khong_du_phieu: 0, trong_to_ghi_NA_TBD: 0, bo_kiem_cheo: 0, khong_thay_nhan: 0 }); const v = s.fields[k];
    if (!v) { r.khong_thay_nhan++; continue; }
    v.forEach((x, i) => { const b = s.bad[k + (i ? "#2" : "")] || ""; if (x == null) { if (/^tờ ghi/.test(b)) r.trong_to_ghi_NA_TBD++; else r.trong_khong_du_phieu++; return; } if (W[k]) { const w = W[k](m)[i]; if (num(x) === num(w)) r.khop_web++; else { r.khac_web++; diff.push([m.p, m.make, m.model, k + (i ? " ESP" : ""), "PDF " + x, "web " + w].join(" | ")); } } if (j.keep[k]) r.nhan++; else r.bo_kiem_cheo++; }); } }
console.table(t); console.log(diff.join("\n")); console.log("tờ khớp hết định danh", O.filter((x) => x.j.ok).length, "/", O.length);
console.log(O.filter((x) => !x.j.ok).map((x) => x.m.p + ": " + x.j.off.map((o) => o.key).join(",")).join("; ")); console.log("giây/tờ TB", (O.reduce((a, x) => a + x.sec, 0) / O.length).toFixed(1));
const c = {}; for (const { m, j } of O) for (const [k, v] of Object.entries(j.drop)) if (!/phiếu|tờ ghi|nhãn/.test(v)) console.log("bỏ", m.p, k, v);
