// Soi tay: voi (NCC, key), 2 bang da doc co dong nhan cua key; in dong nguon + spec cung key cua ban ghi bang do.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const REPO = process.argv[2];
await import(pathToFileURL(path.join(REPO, "web/catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
for (const a of process.argv.slice(3)) {
  const [id, key] = a.split(":");
  const s = JSON.parse(fs.readFileSync(path.join(REPO, "suppliers/cn", `${id}.json`), "utf8"));
  const recs = CAT.fromSupplier(s);
  let shown = 0;
  for (let ti = 0; ti < (s.specTables || []).length && shown < 2; ti++) {
    const rs = recs.filter((o) => o.table === ti); if (!rs.length) continue;
    const t = s.specTables[ti];
    const lines = [...(t.header || []), ...(t.rows || [])].filter((l) => CAT.cellsOf(l).some((c) => c && CAT.specKey(c) === key));
    if (!lines.length) continue;
    const got = rs.flatMap((o) => (o.specs || []).filter((x) => x.key === key).map((x) => `${x.label}=${x.value}`));
    if (got.length && shown) continue;
    shown++;
    console.log(`${id}:${key} n${t.n} b${ti} | dong: ${lines.slice(0, 2).join(" ⏎ ").slice(0, 220)} | ban ghi ${rs.length} (genset ${rs.filter((o) => o.genset).length}) co: ${[...new Set(got)].slice(0, 4).join("; ") || "KHONG"}`);
  }
}
