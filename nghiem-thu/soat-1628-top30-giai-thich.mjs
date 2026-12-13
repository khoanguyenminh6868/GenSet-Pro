import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const [root, tsv, gopA, gopB, out] = process.argv.slice(2);
const N = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const side = loadSide(root); const ws = side.S.find((x) => x.id === "westinpower");
const sheetN = new Set(ws.specTables.filter((t) => String((t.rows || [])[0] || "").trim() === "Excellent Power Solution").map((t) => t.n));
const E = new Set(), A = new Set(), G = new Set();
for (const r of side.C.fromSupplier(ws)) if (sheetN.has(r.n)) { if (r.kind === "engine") { E.add(N(r.model)); if (r.other) A.add(N(r.other)); } else { A.add(N(r.model)); if (r.other) E.add(N(r.other)); } G.add(N(r.genset)); }
const rows = fs.readFileSync(tsv, "utf8").split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
const wsLuot = new Set(rows.filter((r) => /^westinpower\|/.test(r[2]) && /VÀO|THÊM|ĐỔI ĐIỂM|ALL: ĐIỂM|bị LOẠI|BỚT/.test(r[1])).map((r) => r[0]));
const res = {}; const unex = [];
const bump = (k) => (res[k] = (res[k] || 0) + 1);
for (const r of rows) {
  const [luot, kind, key] = r; if (!key) continue;
  const parts = key.split("|"); const ncc = parts[0], eng = N(parts[1]), alt = N(parts[2]);
  let why;
  if (ncc === "westinpower") why = "dòng westinpower";
  else if (E.has(eng) || A.has(alt)) why = "động cơ / đầu phát có trong tờ westinpower (số của tờ vào phiếu chung)";
  else if (/ĐỔI HẠNG|bị đẩy|chọn lại/.test(kind) && wsLuot.has(luot)) why = "đổi hạng / bị đẩy / chọn lại vì lượt có dòng westinpower đổi";
  else { why = "CHƯA GIẢI THÍCH"; unex.push(r.join("\t")); }
  bump(why);
}
const sum = Object.entries(res).map(([k, v]) => `${v}\t${k}`).join("\n");
fs.writeFileSync(out, "CHƯA GIẢI THÍCH:\n" + unex.join("\n") + "\n");
console.log(sum, "\nchưa giải thích", unex.length); console.log(unex.slice(0, 12).join("\n"));
// cùng tổ máy hai dòng westinpower trong top 30
const cnt = (g) => { let l = 0, d = 0; for (const [id, v] of Object.entries(g)) { if (!v.top) continue; const m = new Map(); for (const k of v.top) { const p = k.split("|"); if (p[0] !== "westinpower") continue; const gm = N(p.slice(4).join("|")); const kk = p[1] + "|" + gm; m.set(kk, (m.get(kk) || 0) + 1); } const x = [...m.values()].filter((c) => c > 1).length; if (x) { l++; d += x; } } return [l, d]; };
const GA = JSON.parse(fs.readFileSync(gopA, "utf8")), GB = JSON.parse(fs.readFileSync(gopB, "utf8"));
console.log("westinpower cùng động cơ + cùng tên tổ máy hai dòng trong top: gốc", cnt(GA), "PR", cnt(GB));
// cùng động cơ (khác đầu phát/tên) nhiều dòng westinpower
const cnt2 = (g) => { let l = 0, d = 0; for (const v of Object.values(g)) { if (!v.top) continue; const m = new Map(); for (const k of v.top) { const p = k.split("|"); if (p[0] !== "westinpower") continue; m.set(p[1], (m.get(p[1]) || 0) + 1); } const x = [...m.values()].filter((c) => c > 1).length; if (x) { l++; d += x; } } return [l, d]; };
console.log("westinpower cùng động cơ ≥ 2 dòng trong top: gốc", cnt2(GA), "PR", cnt2(GB));
console.log("westinpower lượt có dòng top: gốc", Object.values(GA).filter(v=>v.top&&v.top.some(k=>k.startsWith("westinpower|"))).length, "PR", Object.values(GB).filter(v=>v.top&&v.top.some(k=>k.startsWith("westinpower|"))).length, "| dòng westinpower trong top: gốc", Object.values(GA).reduce((a,v)=>a+(v.top||[]).filter(k=>k.startsWith("westinpower|")).length,0),"PR",Object.values(GB).reduce((a,v)=>a+(v.top||[]).filter(k=>k.startsWith("westinpower|")).length,0));
