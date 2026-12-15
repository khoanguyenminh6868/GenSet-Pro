// node tdverify.mjs <wt> <out.tsv>: MỌI dòng bảng n5001 / n5002 của tide-power ↔ chữ PDF (.txt cặp ô, -layout) (tự viết)
import fs from "node:fs"; import path from "node:path";
const WT = process.argv[2], P = "/tmp/claude-0/s/360024846181/scratchpad/pdf/";
const S = JSON.parse(fs.readFileSync(path.join(WT, "suppliers/cn/tide-power.json"), "utf8"));
const cells = (r) => r.replace(/^\|/, "").split("|").map((c) => c.trim());
const rd = (f) => fs.readFileSync(P + "tide-power__" + f, "utf8").split("\n");
const txt = { 50: rd("50Hz-Diesel-Genset-Selector-Sheets-v2603.txt"), 60: rd("60Hz-Diesel-Genset-Selector-Sheets-v2603.txt") };
const lay = { 50: rd("50Hz-Diesel-Genset-Selector-Sheets-v2603.layout.txt"), 60: rd("60Hz-Diesel-Genset-Selector-Sheets-v2603.layout.txt") };
const tally = {}; const bump = (k) => (tally[k] = (tally[k] || 0) + 1); const out = [];
const seen = new Map();
for (const t of S.specTables) {
  if (t.n !== 5001 && t.n !== 5002) continue;
  const f = t.n === 5001 ? 50 : 60;
  for (const r of t.rows) {
    const c = cells(r); // model, prpkw, prpkva, espkw, espkva, engine, reg, panel
    const [model, pkw, pkva, ekw, ekva, eng, reg, ctl] = c;
    // T0: dòng .txt có 8 ô đầu = [pkw pkva ekw ekva eng reg ctl model]
    const want = [pkw, pkva, ekw, ekva, eng, reg, ctl, model];
    const t0 = txt[f].filter((l) => { const a = cells(l); return want.every((v, i) => a[i] === v); }).length;
    // layout: dòng chứa engine + reg + ctl + model cùng dòng? (ô không gồm công suất) ; công suất ở cùng dòng hoặc dòng kế dưới / trên
    const tk = (l) => l.trim().split(/\s+/);
    const li = lay[f].map((l, i) => (tk(l).includes(model) && tk(l).includes(eng) ? i : -1)).filter((i) => i >= 0);
    let pw = "không thấy dòng";
    if (li.length) {
      const hasP = (l) => { const x = tk(l); for (let i = 0; i + 4 <= x.length; i++) if (x[i] === pkw && x[i + 1] === pkva && x[i + 2] === ekw && x[i + 3] === ekva) return true; return false; };
      pw = li.some((i) => hasP(lay[f][i])) ? "cùng dòng" : li.some((i) => [1, 2, 3, 4].some((d) => lay[f][i + d] && hasP(lay[f][i + d]))) ? "dòng dưới (lệch)" : li.some((i) => [-1, -2].some((d) => lay[f][i + d] && hasP(lay[f][i + d]))) ? "dòng trên (lệch)" : "KHÔNG ĐỦ số công suất gần";
    }
    const dg = +(model.match(/(\d+)/)?.[1] || 0);
    const t3 = [+pkva, +ekva, +pkw, +ekw].includes(dg) || (pkva && Math.abs(dg - +pkva) / +pkva < 0.06);
    const phys = [];
    if (+ekva < +pkva) phys.push("ESP<PRP kVA"); if (+ekw < +pkw) phys.push("ESP<PRP kW");
    for (const [kw, kva] of [[pkw, pkva], [ekw, ekva]]) { const q = +kw / +kva; if (q < 0.75 || q > 0.85) phys.push(`kW/kVA=${q.toFixed(2)}`); }
    const dup = seen.has(f + model) ? "TRÙNG model" : ""; seen.set(f + model, 1);
    bump(`${f}Hz T0(.txt 8 ô đầu)=${t0 > 0} layout-công-suất=${pw} T3=${t3}`); if (phys.length) bump("vật-lý-lạ"); if (dup) bump("trùng model trong file");
    out.push([f, t.n, model, t0, pw, t3, phys.join(","), dup, r].join("\t"));
  }
}
fs.writeFileSync(process.argv[3], out.join("\n") + "\n"); console.log(tally);
