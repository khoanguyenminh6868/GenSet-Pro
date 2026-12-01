// For every record of fromSupplier: list bore specs (label/value) and group by label shape; also count records of tables that
// have separate bore and stroke labels.
import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const side = loadSide(process.argv[2] || "/home/user/GenSet-Pro");
const { C, S } = side;
const BW = /bore|缸径|cylinder\s*diameter/i, SW = /stroke|storke|strock|行程|冲程/i;
const shape = {};
let recs = 0, withBore = 0;
for (const s of S) {
  if (s.status === "incomplete") continue;
  for (const o of C.fromSupplier(s)) {
    recs++;
    const bs = (o.specs || []).filter((x) => x.key === "bore");
    if (!bs.length) continue;
    withBore++;
    for (const b of bs) {
      const L = b.label || "";
      const k = `${BW.test(L) ? "B" : ""}${SW.test(L) ? "S" : ""}|${/[*×xX/]/.test(b.value) ? "pair" : "single"}`;
      (shape[k] ||= { n: 0, sups: new Set(), ex: [] });
      shape[k].n++; shape[k].sups.add(s.id);
      if (shape[k].ex.length < 8) shape[k].ex.push(`${s.id} n${o.n} ${o.kind} ${o.model}: "${L}" = "${b.value}"`);
    }
    if (bs.length > 1) { (shape.multi ||= { n: 0, sups: new Set(), ex: [] }); shape.multi.n++; shape.multi.sups.add(s.id); if (shape.multi.ex.length < 8) shape.multi.ex.push(`${s.id} n${o.n} ${o.model}: ${JSON.stringify(bs)}`); }
  }
}
console.log({ recs, withBore });
for (const [k, v] of Object.entries(shape)) { console.log(k, v.n, "sups", v.sups.size); for (const e of v.ex) console.log("   ", e); }
