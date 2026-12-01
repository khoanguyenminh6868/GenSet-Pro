import { loadSide } from "/home/user/GenSet-Pro/suppliers/spec-diff.mjs";
const out = {};
for (const d of process.argv.slice(2)) {
  const { C, SN, S } = loadSide(d);
  const cat = C.build(S.filter((s) => s.status !== "incomplete"));
  const keys = [];
  for (const e of cat.engines) {
    if (e.uses.some((u) => (u.specs || []).some((s) => s.key === "disp"))) continue;
    const ok = e.uses.some((u) => { const n = SN.normalizeRecord(u); const b = n.find((x) => x.key === "bore"); return b?.bore?.bore && b?.bore?.stroke && b.unit === "mm" && (u.specs || []).some((s) => s.key === "cyl"); });
    if (ok) keys.push(e.model);
  }
  out[d] = keys;
}
const [a, b] = Object.values(out);
console.log(a.length, "→", b.length, "mới:", b.filter((k) => !a.includes(k)).join(", "));
