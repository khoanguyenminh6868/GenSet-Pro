// Soát #1800 phần bản ghi: 138 bản ghi n5009 ↔ dòng thô
import fs from "node:fs";
const S = "/tmp/claude-0/s/941513275904/scratchpad/";
const found = JSON.parse(fs.readFileSync(S + "out/found5009.json", "utf8")).filter((f) => f.c[0] !== "S1375SSM");
const recs = fs.readFileSync(S + "out/p1800.jsonl", "utf8").trim().split("\n").map(JSON.parse).filter((r) => r.ncc === "saonon" && r.n === 5009);
console.log("bản ghi n5009", recs.length, "engine", recs.filter((r) => r.kind === "engine").length, "alt", recs.filter((r) => r.kind === "alternator").length);
const v = (r, k, enc) => ((enc ? r.encSpecs : r.specs) || []).find((x) => x.key === k)?.value;
const keys = (r) => (r.specs || []).map((x) => x.key).join(",");
let bad = 0, seen = new Set();
for (const f of found) {
  const c = f.c, sy = f.kind === "12";
  const eng = sy ? c[6] : c[10], alt = sy ? c[11] : c[15], fuel = c[5];
  const E = recs.filter((r) => r.kind === "engine" && r.genset === c[0] && r.model === eng && r.other === alt);
  const A = recs.filter((r) => r.kind === "alternator" && r.genset === c[0] && r.model === alt && r.other === eng);
  const chk = [];
  if (E.length !== 1 || A.length !== 1) chk.push(`E${E.length} A${A.length}`);
  for (const r of [...E, ...A]) {
    seen.add(r);
    const p = r.power;
    if (r.freq !== 50) chk.push("freq" + r.freq);
    if (p.standby?.kVA !== +c[1] || p.standby?.kW !== +c[2] || p.prime?.kVA !== +c[3] || p.prime?.kW !== +c[4]) chk.push("power " + JSON.stringify(p));
    if (!(p.standby.kVA > p.prime.kVA && p.standby.kW > p.prime.kW)) chk.push("standby<=prime");
    if (r.kind === "engine") {
      if (v(r, "fuel") !== fuel) chk.push("fuel " + v(r, "fuel"));
      if (sy) { if (v(r, "disp") !== c[7] || v(r, "cyl") !== c[8] || v(r, "oil") !== c[9]) chk.push("sym " + keys(r)); if (v(r, "dims") || r.encSpecs?.length) chk.push("dims ở SYM"); }
      else {
        if (v(r, "dims") !== c[6].replace(/x/g, "*") && v(r, "dims") !== c[6]) chk.push("dims " + v(r, "dims"));
        if (v(r, "weight") !== c[7]) chk.push("wt " + v(r, "weight"));
        if (v(r, "dims", 1) !== c[8]) chk.push("dimsS " + v(r, "dims", 1));
        if (v(r, "weight", 1) !== c[9]) chk.push("wtS " + v(r, "weight", 1));
        if (v(r, "disp") !== c[11]) chk.push("disp " + v(r, "disp"));
        if (v(r, "cyl") !== c[12]) chk.push("cyl " + v(r, "cyl"));
        if (v(r, "oil") !== c[13]) chk.push("oil " + v(r, "oil"));
      }
      if ((r.specs || []).some((x) => /cool/i.test(x.key))) chk.push("coolant");
      if (r.specs.some((x) => x.key === "tank")) chk.push("tank?");
    }
  }
  if (chk.length) { bad++; console.log("  LỆCH", f.ln, c[0], chk.join("; ")); }
}
console.log("dòng lệch:", bad, "; bản ghi không gán dòng nào:", recs.filter((r) => !seen.has(r)).length);
// hợp lý số học độc lập: kW ≈ 0.8 kVA
let off = 0;
for (const f of found) { const c = f.c; for (const [a, b] of [[1, 2], [3, 4]]) { const r = +c[b] / +c[a]; if (Math.abs(r - 0.8) > 0.02) { off++; console.log("  kW/kVA lạ", c[0], c[a], c[b]); } } if (+c[1] < +c[3] || +c[2] < +c[4]) console.log("  standby<prime", c[0]); }
console.log("kW/kVA lệch >0,02:", off);
