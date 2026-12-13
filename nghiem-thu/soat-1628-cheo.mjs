// Kiểm chéo của tờ: hình học xi lanh ↔ dung tích, tiêu hao 100 > 75 > 50 %, mật độ L/kWh; so với bản ghi PR giữ gì.
import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const root = process.argv[2], out = process.argv[3];
const side = loadSide(root); const ws = side.S.find((x) => x.id === "westinpower");
const sheetN = new Set(ws.specTables.filter((t) => String((t.rows || [])[0] || "").trim() === "Excellent Power Solution").map((t) => t.n));
const recs = side.C.fromSupplier(ws).filter((o) => sheetN.has(o.n) && o.kind === "engine");
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s+\|\s*/).map((c) => c.trim()) : [l]);
const rows = []; const stat = {};
const add = (r, m, ok, ct) => { rows.push([r.n, r.genset, m, ok ? "khớp" : "LỆCH", ct].join("\t")); stat[m] = stat[m] || [0, 0]; stat[m][ok ? 0 : 1]++; };
for (const r of recs) {
  const L = fs.readFileSync(`${root}/suppliers/sources/westinpower/${r.n}.md`, "utf8").split("\n").map((l) => l.trim());
  const ei = L.findIndex((l) => l === "ENGINE Specification"); const E = L.slice(ei).map(cells);
  const g = (re) => (E.find((c) => re.test(c[0])) || [])[1];
  const cyl = g(/^Cylinder/), disp = g(/^Displacement$/), bs = g(/^Bore and Stroke$/);
  const nc = cyl && +(cyl.match(/^(\d+)/) || [])[1], D = disp && parseFloat(disp), bm = bs && bs.match(/(\d+(?:\.\d+)?)\s*mm\s*[×x*]\s*(\d+(?:\.\d+)?)/i);
  const held = (k) => !!(r.specs || []).find((s) => s.key === k);
  if (nc && D && bm) { const V = Math.PI / 4 * (+bm[1]) ** 2 * (+bm[2]) * nc / 1e6; const dev = Math.abs(V / D - 1); add(r, "hình học nòng × hành trình × xi lanh ↔ dung tích (≤ 5 %)", dev <= 0.05, `${bs} × ${nc} = ${V.toFixed(2)} L ↔ ${disp} (${(dev * 100).toFixed(1)} %); bản ghi giữ cyl ${held("cyl")} disp ${held("disp")} bore ${held("bore")}`); }
  else add(r, "hình học: đủ ô để kiểm", false, `cyl=${cyl} disp=${disp} bore=${bs}; bản ghi giữ cyl ${held("cyl")} disp ${held("disp")} bore ${held("bore")}`);
  // tiêu hao theo nguồn
  const fuelCell = (p) => { const i = L.findIndex((l) => cells(l)[0].startsWith("Fuel consumption" + p + "%")); if (i < 0) return null; const c = cells(L[i]); const nx = L.slice(i + 1, i + 4).join(" ").replace(/\s+/g, " "); const unit = /^\| ?L ?\| ?\/ h|\| \/ \| h|^\| ?\/ ?\| ?h/.test(nx) || /^\| L \| \/ h/.test(nx) ? "L/h" : /L$/.test(c[1]) ? "L(/h)" : /g\/kWh/.test(c[1]) ? "g/kWh" : "?"; return { v: parseFloat(c[1]), unit, raw: c[1] }; };
  const f = [100, 75, 50].map(fuelCell);
  const setF = (() => { const c = L.slice(0, ei).map(cells).find((c) => c[0] === "Fuel Consumption"); return c ? c[c.length - 1] : null; })();
  if (f.every(Boolean)) {
    const unitG = f.some((x) => x.unit === "g/kWh") || /g\/kWh/.test(setF || "");
    if (!unitG) add(r, "tiêu hao nguồn: 100 % > 75 % > 50 % (L/h)", f[0].v > f[1].v && f[1].v > f[2].v, `${f.map((x) => x.raw).join(" / ")} · tờ-bộ ${setF}; bản ghi giữ fuel ${held("fuel")} 75 ${held("fuel75")} 50 ${held("fuel50")}`);
    else add(r, "tiêu hao nguồn g/kWh (không áp luật L/h)", true, `${f.map((x) => x.raw).join(" / ")} · ${setF}`);
    // L/kWh trên công suất prime
    const P = r.power?.prime?.kW || r.power?.standby?.kW;
    if (!unitG && P) { const d = f[0].v / (P * 1.0); add(r, "L/kWh ở 100 % prime trong 0,15 – 0,6", d >= 0.15 && d <= 0.6, `${f[0].v} L/h ÷ ${P} kW = ${d.toFixed(3)}`); }
  }
  // tiêu hao tờ-bộ ↔ ô 100 % engine page
  if (setF && f[0]) { const a = parseFloat(setF); if (!/g\/kWh/.test(setF) && f[0].unit !== "g/kWh") add(r, "tiêu hao ô tờ-bộ = ô 100 % trang động cơ", Math.abs(a - f[0].v) < 1e-9, `${setF} ↔ ${f[0].raw}`); }
}
fs.writeFileSync(out, "n\ttổ máy\tphép kiểm\tkết quả\tchi tiết\n" + rows.join("\n") + "\n");
console.log(stat); console.log(rows.filter((x) => x.includes("\tLỆCH\t")).join("\n"));
