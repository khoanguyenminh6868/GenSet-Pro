import fs from "node:fs";
const [, , A, B, out] = process.argv;
const ra = JSON.parse(fs.readFileSync(A, "utf8")), rb = JSON.parse(fs.readFileSync(B, "utf8"));
function flat(recs) {
  const o = {};
  for (const r of recs) {
    let k = [r.n, r.kind, r.model, r.genset || "", r.freq || ""].join("|");
    while (o[k]) k += "#";
    const m = {}; const put = (kk, v) => { if (v == null || v === "") return; m[kk] = m[kk] != null ? m[kk] + " ‖ " + v : String(v); };
    for (const [lvl, p] of Object.entries(r.power || {})) for (const u of ["kVA", "kW"]) if (p && p[u] != null) put(`power.${lvl}.${u}`, p[u]);
    put("makes", (r.makes || []).map((x) => x.name || x.make || JSON.stringify(x)).join(","));
    put("other", r.other);
    for (const s of r.specs || []) put(`spec.${s.key}${s.build ? "|" + s.build : ""}`, `${s.value}${s.unitCell ? " [" + s.unitCell + "]" : ""}`);
    o[k] = m;
  }
  return o;
}
const fa = flat(ra), fb = flat(rb);
const rows = []; const cnt = {};
const add = (t, k, c, a, b) => { cnt[t] = (cnt[t] || 0) + 1; rows.push([t, k, c, a ?? "", b ?? ""].join("\t")); };
for (const [k, ma] of Object.entries(fa)) {
  const mb = fb[k];
  if (!mb) { add("ban-ghi-mat", k, "", JSON.stringify(ma)); continue; }
  for (const c of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
    if (ma[c] === mb[c]) continue;
    add(ma[c] == null ? "them" : mb[c] == null ? "mat" : "doi", k, c, ma[c], mb[c]);
  }
}
for (const [k, mb] of Object.entries(fb)) if (!fa[k]) { add("ban-ghi-them", k, "", "", JSON.stringify(mb)); for (const [c, v] of Object.entries(mb)) add("o-ban-ghi-them", k, c, "", v); }
fs.writeFileSync(out, rows.join("\n") + "\n");
console.log(Object.keys(fa).length, "→", Object.keys(fb).length, JSON.stringify(cnt));
