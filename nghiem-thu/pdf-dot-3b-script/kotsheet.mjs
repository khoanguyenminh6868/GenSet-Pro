// node kotsheet.mjs <wt> <ocr/out/koten-power> <xref.json> <out.json> — tờ đơn "K?nnD5/6 Data Sheet" của koten (1 trang): đọc nhãn ở
// lượt A và B, nhận ô khi hai lượt cùng giá trị VÀ qua kiểm chéo:
//   công suất: kW = 0,8 × kVA, standby > prime, số trong mã = kVA prime; tần số: đuôi mã D5/D6 = dòng "Frequency" = tốc độ 1500 / 1800;
//   động cơ: mã có ở NCC khác; xi lanh / nòng / hành trình / dung tích: π/4·nòng²·hành trình·xi lanh = dung tích (±3 %) hoặc bằng giá
//   trị nhiều NCC khác nhất; điều tốc: bằng giá trị nhiều NCC khác nhất (≥ 2 NCC).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { vote } from "./kotrow.mjs";
const [, , wt, dir, xf, outF] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const X = JSON.parse(fs.readFileSync(xf, "utf8"));
const isPair = (kw, kva) => kw != null && kva != null && kva > kw && Math.abs(kva * 0.8 - kw) <= (Number.isInteger(kw) ? 0.5 : 0.05);
const top = (o) => {
  const e = Object.entries(o || {}).map(([v, ids]) => [v, ids.length]).sort((a, b) => b[1] - a[1]);
  return e.length && e[0][1] >= 2 && (e.length < 2 || e[0][1] > e[1][1]) ? e[0] : null;
};
const govN = (g) => (/electr|ecu|eup/i.test(g || "") ? "electronic" : /mech/i.test(g || "") ? "mechanical" : null);
function read(text) {
  const L = text.split("\n");
  const v = {};
  const grab = (re, k, f = (m) => m[1]) => { for (const l of L) { const m = l.match(re); if (m) { v[k] ??= f(m); } } };
  grab(/Prime Power\s+([\d.]+)\s*KVA\s*\/\s*([\d.]+)\s*KW\b/i, "prime", (m) => [+m[2], +m[1]]);
  grab(/Standby Power\s+([\d.]+)\s*KVA\s*\/\s*([\d.]+)\s*KW\b/i, "standby", (m) => [+m[2], +m[1]]);
  grab(/\bFrequency\s+(\d\d)\s*Hz\b/i, "hz", (m) => +m[1]);
  grab(/\bGovernor\s+(Mechanical|Electronic|ECU|EUP)\b/i, "gov");
  grab(/No\. of cylinders\s+(\S+)/i, "cyl");
  grab(/\bBore\s+(\S+?)\s*mm\b/i, "bore");
  grab(/\bStroke\s+(\S+?)\s*mm\b/i, "stroke");
  grab(/\bDisplacement\s+(\S+?)\s*L\b/i, "disp");
  grab(/Engine speed\s+(\d{4})\s*RPM/i, "speed", (m) => +m[1]);
  // Mã động cơ: dòng "Model" đầu tiên sau mục ENGINE (dòng "Model" của đầu phát là KA-…).
  const ei = L.findIndex((l) => /ENGINE/.test(l) && !/Engine\s+(start|speed|water)/i.test(l));
  for (const l of L.slice(Math.max(0, ei))) { const m = l.match(/\bModel\s+([A-Z0-9][A-Za-z0-9.\/-]{3,})/); if (m && !/^KA-?/i.test(m[1])) { v.engine = m[1]; break; } }
  return v;
}
const out = [];
for (const s of fs.readdirSync(dir)) {
  const m = JSON.parse(fs.readFileSync(path.join(dir, s, "meta.json"), "utf8"));
  const name = decodeURIComponent(m.url.split("/").pop());
  const mm = name.match(/^(K[A-Z]{1,2}\d+D[56]) Data Sheet/);
  if (!mm) continue;
  const model = mm[1], hzM = model.endsWith("D5") ? 50 : 60;
  const R = Object.fromEntries(["A", "B", "D"].filter((x) => fs.existsSync(path.join(dir, s, `p1.${x}.txt`))).map((x) => [x, read(fs.readFileSync(path.join(dir, s, `p1.${x}.txt`), "utf8"))]));
  const r = { sha12: s, url: m.url, name, model, read: R, keep: {}, why: {} };
  out.push(r);
  const vals = (k) => Object.entries(R).map(([x, v]) => [x, v[k]]);
  const named = +model.match(/\d+/)[0];
  const okPow = (v) => isPair(...v[0]) && isPair(...v[1]) && v[1][1] > v[0][1] && Math.abs(v[0][1] - named) <= 1;
  const pw = vote(Object.entries(R).map(([x, v]) => [x, v.prime && v.standby ? [v.prime, v.standby] : null]), okPow, (v) => JSON.stringify(v));
  if (!pw.ok) { r.why.power = pw.why; continue; }
  const hz = vote(vals("hz"), (v) => v === hzM, String);
  if (!hz.ok) { r.why.hz = hz.why + ` (đuôi mã ${hzM} Hz)`; continue; }
  const sp = vote(vals("speed"), (v) => v === (hzM === 50 ? 1500 : 1800), String);
  r.keep.prime = pw.v[0]; r.keep.standby = pw.v[1]; r.keep.hz = hzM;
  const en = vote(vals("engine"), (v) => !!X[C.keyOf(v)], (v) => C.keyOf(v));
  if (!en.ok) { r.why.engine = en.why; continue; }
  const xe = X[C.keyOf(en.v)];
  r.keep.engine = xe.model;
  if (sp.ok) r.keep.speed = sp.v; else r.why.speed = sp.why;
  // Hình học: π/4 · nòng² · hành trình · xi lanh (mm³ → L), mỗi số qua 2 lượt.
  const num = (v) => /^\d+(\.\d+)?$/.test(String(v));
  const g = Object.fromEntries(["cyl", "bore", "stroke", "disp"].map((k) => [k, vote(vals(k), num, String)]));
  if (Object.values(g).every((x) => x.ok)) {
    const calc = (Math.PI / 4) * g.bore.v ** 2 * g.stroke.v * g.cyl.v / 1e6;
    if (Math.abs(calc - g.disp.v) / g.disp.v <= 0.03) { for (const k in g) r.keep[k] = g[k].v; r.geo = +calc.toFixed(3); }
    else r.why.geo = `π/4·${g.bore.v}²·${g.stroke.v}·${g.cyl.v} = ${calc.toFixed(3)} L ≠ ${g.disp.v} L`;
  } else r.why.geo = Object.entries(g).filter(([, x]) => !x.ok).map(([k, x]) => `${k}: ${x.why}`).join("; ");
  for (const k of ["cyl", "disp"]) {
    if (r.keep[k] || !g[k].ok) continue;
    const t = top(xe[k]);
    if (t && (k === "disp" ? Math.abs(+g[k].v - +t[0]) <= 0.06 : String(g[k].v) === String(t[0]))) r.keep[k] = g[k].v;
  }
  const t = top(xe.gov);
  const gv = vote(vals("gov"), (v) => !!t && govN(v) === t[0], (v) => govN(v));
  if (gv.ok) r.keep.gov = gv.v; else r.why.gov = gv.why + ` (NCC khác ${JSON.stringify(xe.gov)})`.slice(0, 200);
}
fs.writeFileSync(outF, JSON.stringify(out, null, 1));
for (const r of out) console.log(r.model, JSON.stringify(r.keep), Object.keys(r.why).length ? JSON.stringify(r.why) : "");
