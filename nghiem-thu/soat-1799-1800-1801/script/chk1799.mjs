// Soát #1799: so 23 dòng S…CC n5003 (bảng + bản ghi) với chữ PDF thô; liệt kê dòng S…CC thô không vào.
import fs from "node:fs";
const S = "/tmp/claude-0/s/941513275904/scratchpad/";
const raw = fs.readFileSync(S + "txt/pdf-dot-3/text/saonon/20190627035242674.txt", "utf8").split("\n");
const cells = (l) => l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim());
const j = JSON.parse(fs.readFileSync(S + "w/p1799/suppliers/cn/saonon.json", "utf8"));
const tab = j.specTables.filter((t) => t.n === 5003)[0];
const saved = tab.rows.filter((r) => /^\| S\d+CC \|/.test(r));
const exp = [], skipped = [];
raw.forEach((l, i) => {
  if (!/^\|\s*S\d+CC\s*\|/.test(l)) return;
  const c = cells(l);
  if (c.length < 16) { skipped.push([i + 1, c.length, l.slice(0, 80)]); return; }
  const m = c.slice(0, 16);
  // cột thô: 0 model,1 vỏ,2 sbKVA,3 sbKW,4 prKVA,5 prKW,6 fuel,7 dimO,8 dimS,9 wtO,10 wtS,11 tank,12 engine,13 oil,14 cool,15 alt
  const row = ["| " + [m[0], m[2], m[3], m[4], m[5], m[12], m[15], m[6], m[7], m[9], m[8], m[10], m[11], m[13]].join(" | ")];
  exp.push({ line: i + 1, total: c.length, row: row[0], m });
});
console.log("dòng thô đủ >=16 ô:", exp.length, "; dòng thô ngắn:", skipped.length);
for (const s of skipped) console.log("  ngắn", s.join(" "));
const extra = exp.filter((e) => e.total !== 16 && e.total !== 32).map((e) => [e.line, e.total]);
console.log("tổng ô khác 16/32:", JSON.stringify(extra));
const sset = new Set(saved);
let ok = 0;
for (const e of exp) { if (sset.has(e.row)) ok++; else console.log("  thô KHÔNG vào bảng:", e.line, e.total, e.m[0], e.m.slice(1, 16).join("|")); }
console.log("bảng S…CC", saved.length, "khớp thô", ok);
const expSet = new Set(exp.map((e) => e.row));
for (const r of saved) if (!expSet.has(r)) console.log("  bảng KHÔNG có ở thô:", r);
// bản ghi
const recs = fs.readFileSync(S + "out/p1799.jsonl", "utf8").trim().split("\n").map(JSON.parse).filter((r) => r.ncc === "saonon" && r.n === 5003 && /^S\d+CC$/.test(r.genset || ""));
console.log("bản ghi", recs.length, "engine", recs.filter((r) => r.kind === "engine").length, "alt", recs.filter((r) => r.kind === "alternator").length);
const spec = (r, k, enc) => ((enc ? r.encSpecs : r.specs) || []).find((x) => x.key === k)?.value;
let bad = 0;
const byLine = new Map();
for (const e of exp) {
  const m = e.m;
  if (!sset.has(e.row)) continue;
  const E = recs.filter((r) => r.kind === "engine" && r.genset === m[0] && r.model === m[12] && r.other === m[15] && r.line === e.row);
  const A = recs.filter((r) => r.kind === "alternator" && r.genset === m[0] && r.model === m[15] && r.other === m[12] && r.line === e.row);
  const num = (x) => Number(x);
  const chk = [];
  for (const r of [...E, ...A]) {
    const p = r.power;
    if (r.freq !== 50) chk.push("freq " + r.freq);
    if (p.standby?.kVA !== num(m[2]) || p.standby?.kW !== num(m[3])) chk.push("standby " + JSON.stringify(p.standby));
    if (p.prime?.kVA !== num(m[4]) || p.prime?.kW !== num(m[5])) chk.push("prime " + JSON.stringify(p.prime));
    if (r.kind === "engine") {
      if (spec(r, "fuel") !== m[6]) chk.push("fuel " + spec(r, "fuel"));
      if (spec(r, "dims") !== m[7]) chk.push("dims " + spec(r, "dims"));
      if (spec(r, "weight") !== m[9]) chk.push("wt " + spec(r, "weight"));
      if (spec(r, "tank") !== m[11]) chk.push("tank " + spec(r, "tank"));
      if (spec(r, "oil") !== m[13]) chk.push("oil " + spec(r, "oil"));
      if (spec(r, "dims", 1) !== m[8]) chk.push("dimsS " + spec(r, "dims", 1));
      if (spec(r, "weight", 1) !== m[10]) chk.push("wtS " + spec(r, "weight", 1));
      if ((r.specs || []).some((x) => /cool/i.test(x.key))) chk.push("có coolant");
    }
  }
  if (E.length !== 1 || A.length !== 1) chk.push(`E${E.length} A${A.length}`);
  if (chk.length) { bad++; console.log("  LỆCH", e.line, m[0], chk.join("; ")); }
}
console.log("dòng lệch bản ghi:", bad);
