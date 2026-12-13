import { loadSide, records } from "/tmp/claude-0/s/571872746876/scratchpad/wt-pr/suppliers/spec-diff.mjs";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const eng = process.argv[2];
for (const w of ["wt-base", "wt-pr"]) {
  const S = loadSide(`${SC}/${w}`), C = S.C;
  console.log("##", w);
  for (const [k, o] of records(S)) if (o.kind === "engine" && C.keyOf(o.model) === eng) {
    const sp = (o.specs || []).filter((s) => ["compr"].includes(s.key)).map((s) => `${s.key}=${s.value}`);
    if (sp.length) console.log("  ", o.supplierId, "n" + o.n, o.genset || o.model, sp.join(","), "|", String(o.line || "").slice(0, 100));
  }
}
