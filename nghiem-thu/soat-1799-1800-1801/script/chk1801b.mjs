// Soát #1801 phần 2: so dòng PDF (trái=50Hz, phải=60Hz theo ảnh) với bảng + bản ghi PR.
import fs from "node:fs";
const S = "/tmp/claude-0/s/941513275904/scratchpad/";
const o = JSON.parse(fs.readFileSync(S + "out/senci-pdf-words.json", "utf8"));
const parse = (w) => {
  const n = w.length;
  let k = -1;
  for (let i = 5; i < n - 3; i++) if (/^L?\d{1,2}$/.test(w[i]) && /^\d+(\.\d+)?$/.test(w[i + 1]) && /\d[*x×]\d/.test(w[i + 2])) { k = i; break; }
  if (k < 0) return null;
  return { model: w[0], vo: w[1], esp: w[2], prp: w[3], engine: w.slice(4, k).join(" "), cyl: w[k], disp: w[k + 1], dimO: w[k + 2], wtO: w[k + 3], ...(/\d[*x×]\d/.test(w[k + 4]) ? { dimS: w[k + 4], wtS: w[k + 5] } : { dimS: w[k + 4] + " " + w[k + 5], wtS: w[k + 6] }) };
};
const pdf = {};
for (const [p, mk] of [["05", "DCEC"], ["07", "YUCHAI"], ["10", "SDEC"]]) for (const [s, hz] of [["L", 50], ["R", 60]]) {
  pdf[`${mk}|${hz}`] = o[p][s].map((x) => ({ ln: x.ln, r: parse(x.w), w: x.w }));
  const bad = pdf[`${mk}|${hz}`].filter((x) => !x.r);
  if (bad.length) console.log("không parse được", mk, hz, bad.map((b) => b.w.join(" ")));
}
const j = JSON.parse(fs.readFileSync(S + "w/p1801/suppliers/cn/senci.json", "utf8"));
const tabs = j.specTables.filter((t) => t.n === 5001 && /trái \| phải/.test(t.title));
const recsAll = fs.readFileSync(S + "out/p1801.jsonl", "utf8").trim().split("\n").map(JSON.parse).filter((r) => r.ncc === "senci" && r.n === 5001);
const cellsOf = (r) => r.replace(/^\|\s*/, "").split(/\s*\|\s*/);
const report = [];
let prTotal = 0, recBad = 0, recTotal = 0;
for (const [key, rows] of Object.entries(pdf)) {
  const [mk, hz] = key.split("|");
  const t = tabs.find((x) => x.title.includes(mk + " trái") && x.title.endsWith(`(${hz}Hz)`));
  const pr = t.rows.map(cellsOf);
  prTotal += pr.length;
  const sig = (c) => c.join("|");
  const pdfSig = rows.map((x) => sig([x.r.model, x.r.esp, x.r.prp, x.r.engine, x.r.cyl, x.r.disp, x.r.dimO, x.r.wtO, x.r.dimS, x.r.wtS]));
  const prSig = pr.map(sig);
  const missing = prSig.filter((s) => !pdfSig.includes(s));
  // thứ tự dãy con
  let pos = -1, ord = true; for (const s of prSig) { const k = pdfSig.indexOf(s, pos + 1); if (k < 0) { ord = false; break; } pos = k; }
  console.log(`${mk} ${hz}Hz: PDF ${rows.length} dòng, PR ${pr.length}; PR không có ở PDF: ${missing.length}; PR là dãy con đúng thứ tự: ${ord}`);
  missing.forEach((m) => console.log("   PR thừa:", m));
  // dòng PDF không vào PR: lý do
  const used = new Set();
  rows.forEach((x, i) => {
    const s = pdfSig[i];
    const inPr = prSig.includes(s) && !used.has(s);
    if (inPr) { used.add(s); return; }
    const why = prSig.includes(s) ? "lặp y hệt dòng đã vào" : (pdfSig.slice(0, i).some((q) => q.split("|")[0] === x.r.model && q.split("|")[3] === x.r.engine) ? "cùng model+động cơ đã in trước, KHÁC số" : "khác");
    report.push([mk, hz, x.ln, why, s]);
  });
  // bản ghi: mỗi dòng PR ↔ 1 bản ghi engine
  const recs = recsAll.filter((r) => r.title.includes(mk + " trái") && r.freq === +hz);
  const eng = recs.filter((r) => r.kind === "engine");
  recTotal += recs.length;
  console.log(`   bản ghi ${recs.length} (engine ${eng.length}, loại khác ${recs.length - eng.length})`);
  for (const c of pr) {
    const [m, esp, prp, en, cyl, disp, dimO, wtO, dimS, wtS] = c;
    const r = eng.filter((x) => x.genset === m && x.model === en && x.line === "| " + c.join(" | "));
    const v = (k, e) => ((e ? r[0]?.encSpecs : r[0]?.specs) || []).find((x) => x.key === k)?.value;
    const errs = [];
    if (r.length !== 1) errs.push("số bản ghi " + r.length);
    else {
      if (r[0].freq !== +hz) errs.push("freq");
      if (r[0].power.standby?.kW !== +esp || r[0].power.prime?.kW !== +prp) errs.push("power " + JSON.stringify(r[0].power));
      if (r[0].power.standby?.kVA || r[0].power.prime?.kVA) errs.push("có kVA bịa");
      if (v("cyl") !== cyl) errs.push("cyl " + v("cyl")); if (v("disp") !== disp) errs.push("disp " + v("disp"));
      if (v("dims") !== dimO) errs.push("dims " + v("dims")); if (v("weight") !== wtO) errs.push("wt " + v("weight"));
      if (v("dims", 1) !== dimS && !/container/.test(dimS)) errs.push("dimsS " + v("dims", 1)); if (v("weight", 1) !== wtS) errs.push("wtS " + v("weight", 1));
      if (+esp <= +prp) errs.push("ESP<=PRP");
    }
    if (errs.length) { recBad++; console.log("   LỆCH", m, en, errs.join("; ")); }
  }
}
console.log("dòng PR", prTotal, "; bản ghi", recTotal, "; dòng PR lệch bản ghi", recBad);
fs.writeFileSync(S + "out/senci-notin.tsv", report.map((r) => r.join("\t")).join("\n"));
const cnt = {}; report.forEach((r) => { const k = r[0] + " " + r[1] + " " + r[3]; cnt[k] = (cnt[k] || 0) + 1; });
console.log(cnt);
