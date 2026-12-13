// #1643: kiểm chéo từng tờ với chữ nguồn (đầu tờ, Hz ↔ tốc độ, dòng điện ↔ kVA, kWm ≥ kWe, tiêu hao, mở / đóng). node lk-cheo.mjs <cây> <out.tsv>
import fs from "node:fs"; import { loadSide } from "./spec-diff.mjs";
const [root, OUT] = process.argv.slice(2);
const side = loadSide(root), C = side.C, ws = side.S.find((x) => x.id === "longkai-power");
const sheetN = new Set(ws.specTables.filter((t) => /^Datasheet: LG\d+[A-Z]+$/.test(t.title) && C.isSheetNo(t.n)).map((t) => t.n));
const recs = C.fromSupplier(ws).filter((o) => sheetN.has(o.n) && o.kind === "engine");
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim()) : [l.trim()]);
const rows = []; const stat = {};
const add = (r, m, ok, ct) => { rows.push([r.n, r.genset, r.model, m, ok ? "khớp" : "LỆCH", ct].join("\t")); stat[m] = stat[m] || [0, 0]; stat[m][ok ? 0 : 1]++; };
const num = (v) => { const m = String(v ?? "").replace(",", ".").match(/\d+(?:\.\d+)?/); return m ? +m[0] : null; };
for (const r of recs) {
  const L = fs.readFileSync(`${root}/suppliers/sources/longkai-power/${r.n}.md`, "utf8").split("\n").map((l) => l.trim());
  const sp = (k) => (r.specs || []).find((x) => x.key === k);
  const hi = L.findIndex((l) => /^\| POWER YOUR FUTURE \| \S+$/.test(l));
  const eng = cells(L[hi])[1]; const g = (L[hi + 2].match(/^\| (LG\d+[A-Z]+) \|/) || [])[1];
  add(r, "tên tổ máy = đầu tờ; động cơ = ô 'POWER YOUR FUTURE'", r.genset === g && r.model === eng, `${r.genset}/${r.model} ↔ ${g}/${eng}`);
  const pm = L[hi + 1].match(/Prime Power: ?(\d+(?:\.\d+)?)(KW|W)\/?(\d+(?:\.\d+)?)KVA/), sm = L[hi + 2].match(/Standby Power: ?(\d+(?:\.\d+)?)(KW|W)\/?(\d+(?:\.\d+)?)KVA/);
  const nameKW = +(g.match(/^LG(\d+)/) || [])[1];
  const P = r.power || {};
  add(r, "prime kVA = đầu tờ", pm ? P.prime && P.prime.kVA === +pm[3] : !P.prime, `${JSON.stringify(P.prime)} ↔ ${L[hi + 1]}`);
  add(r, "standby kVA = đầu tờ", sm ? P.standby && P.standby.kVA === +sm[3] : !P.standby, `${JSON.stringify(P.standby)} ↔ ${L[hi + 2]}`);
  if (P.prime && P.prime.kW != null) add(r, "prime kW = đầu tờ (đơn vị KW) = số trong tên", pm && pm[2] === "KW" && P.prime.kW === +pm[1] && +pm[1] === nameKW, `${P.prime.kW} ↔ ${pm && pm[0]}`);
  if (P.standby && P.standby.kW != null) add(r, "standby kW = đầu tờ (đơn vị KW)", sm && sm[2] === "KW" && P.standby.kW === +sm[1], `${P.standby.kW} ↔ ${sm && sm[0]}`);
  if (P.prime && P.standby) add(r, "standby kVA ≥ prime kVA", P.standby.kVA >= P.prime.kVA, `${P.standby.kVA}/${P.prime.kVA}`);
  if (P.prime && P.prime.kW != null) add(r, "kVA × 0,8 ≈ kW (7 %) prime", Math.abs(P.prime.kVA * 0.8 - P.prime.kW) / P.prime.kW < 0.07, `${P.prime.kVA}/${P.prime.kW}`);
  const fr = L.map(cells).find((c) => c.length === 3 && c[0] === "Frequency" && c[1] === "Hz"); const hz = fr ? +fr[2] : null;
  add(r, "tần số = ô Frequency | Hz", hz == null ? r.freq == null : r.freq === hz, `${r.freq} ↔ ${hz}`);
  const spd = num(sp("speed") && sp("speed").value);
  if (spd != null) add(r, "tốc độ ↔ Hz (1500 = 50, 1800 = 60)", r.freq == null || (r.freq === 50 ? spd === 1500 : r.freq === 60 ? spd === 1800 : false), `${spd} rpm / ${r.freq} Hz`);
  const V = sp("voltage"), I = num(sp("current") && sp("current").value);
  if (V && I != null && P.prime) { const vm = String(V.value).match(/^(\d{3})\/(\d{3})$/); const vl = vm ? Math.max(+vm[1], +vm[2]) : null; const kva = P.prime.kVA; const calc = kva * 1000 / (Math.sqrt(3) * vl); add(r, "dòng điện = kVA ÷ (√3 × V dây) ±4 % (theo prime)", Math.abs(I / calc - 1) < 0.04, `${I} A ↔ ${calc.toFixed(0)} (kVA ${kva}, ${V.value} V)`); }
  const f1 = num(sp("fuel") && sp("fuel").value), f2 = num(sp("fuel75") && sp("fuel75").value), f3 = num(sp("fuel50") && sp("fuel50").value);
  if (f1 != null && f2 != null && f3 != null && /L\/h/i.test(sp("fuel").unitCell || "")) add(r, "tiêu hao 100 > 75 > 50 (L/h)", f1 > f2 && f2 > f3, `${f1} / ${f2} / ${f3}`);
  if (f1 != null && P.prime && P.prime.kW && /L\/h/i.test(sp("fuel").unitCell || "")) add(r, "L/kWh ở 100 % prime trong 0,15–0,6", f1 / P.prime.kW >= 0.15 && f1 / P.prime.kW <= 0.6, `${(f1 / P.prime.kW).toFixed(3)} (${f1} L/h, ${P.prime.kW} kW)`);
  const ep = (r.specs || []).filter((x) => x.key === "engPower").map((x) => num(x.value)).filter((x) => x != null);
  if (ep.length && P.prime && P.prime.kW) add(r, "công suất động cơ ≥ kW prime tổ máy", ep.every((x) => x >= P.prime.kW * 0.95), `${ep.join("/")} ↔ ${P.prime.kW}`);
  const bm = sp("bore") && String(sp("bore").value).match(/(\d+(?:\.\d+)?)\s*[*×x]\s*(\d+(?:\.\d+)?)/); const cy = sp("cyl") && num(sp("cyl").value);
  const em = /(\d+)V/i.exec(r.model || ""); if (cy && em && [8, 10, 12, 16, 18, 20].includes(+em[1])) add(r, "xi lanh = '12V' của mã động cơ", cy === +em[1], `${cy} ↔ ${r.model}`);
  // mở / đóng: dims của bản ghi = ô sau "Open Type", enc = sau "Silent Type"
  const oi = L.findIndex((l) => /Open Type/.test(l)), si = L.findIndex((l) => /^Silent Type/.test(l));
  const grab = (from) => { const o = {}; for (let i = from; i < Math.min(L.length, from + 6); i++) { const c = cells(L[i]); if (c[0] === "L*W*H" && o.d == null) o.d = c[c.length - 1]; if (c[0] === "Weight" && o.w == null) o.w = c[c.length - 1]; } return o; };
  const A = oi >= 0 ? grab(oi) : {}, B = si >= 0 ? grab(si) : {};
  const d = (r.specs || []).find((x) => x.key === "dims"), w = (r.specs || []).find((x) => x.key === "weight"), ed = (r.encSpecs || []).find((x) => x.key === "dims"), ew = (r.encSpecs || []).find((x) => x.key === "weight");
  if (d || w) add(r, "kích thước / khối lượng bản mở = khối sau 'Open Type'", (!d || d.value === A.d) && (!w || w.value === A.w), `${d && d.value}/${w && w.value} ↔ ${A.d}/${A.w}`);
  if (ed || ew) add(r, "kích thước / khối lượng bản vỏ = khối sau 'Silent Type'", (!ed || ed.value === B.d) && (!ew || ew.value === B.w), `${ed && ed.value}/${ew && ew.value} ↔ ${B.d}/${B.w}`);
}
fs.writeFileSync(OUT, ["n\ttổ máy\tđộng cơ\tkiểm\tkết quả\tchi tiết", ...rows].join("\n") + "\n");
console.log("bản ghi động cơ:", recs.length, "kiểm:", rows.length); for (const [k, v] of Object.entries(stat)) console.log(String(v[0]).padStart(4), "khớp", String(v[1]).padStart(3), "LỆCH", k);
