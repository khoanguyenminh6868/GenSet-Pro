// vdiff.mjs dump <wt> <id> <out.json> | cmp <a.json> <b.json> <out.tsv> : so MỌI giá trị bản ghi fromSupplier của <id> giữa hai
// worktree (code + cn của mỗi bên). Khoá bản ghi: n + kind + model + genset + freq. Ô: power.<mức>.<đv>, makes, other,
// spec.<key>|<build>, enc.<key>|<build> (nhiều giá trị nối ‖). Ra: doi / them / mat / ban-ghi-them / ban-ghi-mat. Mã riêng.
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const [, , mode, a1, a2, a3] = process.argv;
if (mode === "dump") {
  await import(pathToFileURL(path.join(a1, "web", "catalog.js")).href);
  const C = globalThis.GenbidCatalog;
  const S = JSON.parse(fs.readFileSync(path.join(a1, "suppliers", "cn", a2 + ".json"), "utf8"));
  const out = {};
  for (const o of C.fromSupplier(S, [])) {
    let k = [o.n, o.kind, o.model, o.genset || "", o.freq || ""].join("|");
    while (out[k]) k += "#";
    const m = {}, put = (kk, v) => { if (v == null || v === "") return; m[kk] = m[kk] != null ? m[kk] + " ‖ " + v : String(v); };
    for (const [lvl, p] of Object.entries(o.power || {})) for (const u of ["kVA", "kW"]) if (p && p[u] != null) put(`power.${lvl}.${u}`, p[u]);
    put("makes", (o.makes || []).map((x) => x.make || x.brand || x.name || JSON.stringify(x)).join(","));
    put("other", o.other);
    for (const s of o.specs || []) put(`spec.${s.key}${s.build ? "|" + s.build : ""}`, `${s.value}${s.unitCell ? " [" + s.unitCell + "]" : ""}`);
    for (const s of o.encSpecs || []) put(`enc.${s.key}${s.build ? "|" + s.build : ""}`, `${s.value}${s.unitCell ? " [" + s.unitCell + "]" : ""}`);
    out[k] = m;
  }
  fs.writeFileSync(a3, JSON.stringify(out));
  console.log(Object.keys(out).length, "bản ghi");
} else {
  const ra = JSON.parse(fs.readFileSync(a1, "utf8")), rb = JSON.parse(fs.readFileSync(a2, "utf8"));
  const rows = [["loai", "ban_ghi", "o", "truoc", "sau"].join("\t")], cnt = {};
  const add = (t, ...x) => { cnt[t] = (cnt[t] || 0) + 1; rows.push([t, ...x].join("\t")); };
  for (const [k, ma] of Object.entries(ra)) {
    const mb = rb[k];
    if (!mb) { add("ban-ghi-mat", k, "", Object.entries(ma).map(([x, y]) => `${x}=${y}`).join("; "), ""); continue; }
    for (const kk of new Set([...Object.keys(ma), ...Object.keys(mb)])) {
      const a = ma[kk], b = mb[kk];
      if (a === b) continue;
      add(a == null ? "them" : b == null ? "mat" : "doi", k, kk, a ?? "", b ?? "");
    }
  }
  for (const [k, mb] of Object.entries(rb)) if (!ra[k]) add("ban-ghi-them", k, "", "", Object.entries(mb).map(([x, y]) => `${x}=${y}`).join("; "));
  fs.writeFileSync(a3, rows.join("\n") + "\n");
  console.log(Object.keys(ra).length, "→", Object.keys(rb).length, "bản ghi", JSON.stringify(cnt));
}
