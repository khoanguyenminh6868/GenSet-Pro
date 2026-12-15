// node oldnew.mjs <wtOld> <wtNew> <id> <out.tsv>: bản ghi cũ ↔ mới của một NCC (genset + tần số): số / động cơ mất hay đổi
import fs from "node:fs"; import path from "node:path";
const [, , OLD, NEW, ID, OUT] = process.argv;
const load = (wt) => { const w = {}; for (const f of ["conversions.js", "catalog.js", "spec-norm.js"]) new Function("window", "module", fs.readFileSync(path.join(wt, "web", f), "utf8"))(w, undefined); return w.GenbidCatalog; };
const recs = (wt) => { const C = load(wt); const S = JSON.parse(fs.readFileSync(path.join(wt, "suppliers/cn", ID + ".json"), "utf8")); return { S, r: C.fromSupplier(S, []) }; };
const O = recs(OLD), N = recs(NEW);
const nSet = new Set(N.S.specTables.map((t) => t.n));
const key = (o) => `${o.genset || ""}|${o.freq ?? ""}`;
const newBy = new Map(); for (const o of N.r) (newBy.get(key(o)) || newBy.set(key(o), []).get(key(o))).push(o);
const pw = (o) => ["prime", "standby"].map((k) => ["kW", "kVA"].map((u) => o.power?.[k]?.[u] ?? "").join("/")).join(" ; ");
const out = []; const tally = {};
for (const o of O.r) {
  const kept = nSet.has(o.n) && N.S.specTables.some((t) => t.n === o.n);
  const cands = newBy.get(key(o)) || [];
  const sameEng = cands.filter((c) => c.model === o.model);
  const pOld = o.power?.prime?.kVA, pOldS = o.power?.standby?.kVA;
  let st;
  if (kept) st = "bảng cũ GIỮ";
  else if (!cands.length) st = "MẤT genset+tần số";
  else if (!sameEng.length) st = "ĐỔI động cơ (cùng genset)";
  else if (sameEng.some((c) => c.power?.prime?.kVA === pOld && (pOldS == null || c.power?.standby?.kVA === pOldS))) st = "giống (genset+động cơ+prime)";
  else st = "ĐỔI số prime";
  tally[st] = (tally[st] || 0) + 1;
  out.push([o.n, o.genset, o.freq, o.model, pw(o), st, cands.map((c) => `${c.model} ${pw(c)}`).join(" | ")].join("\t"));
}
fs.writeFileSync(OUT, out.join("\n") + "\n"); console.log(O.r.length, "→", N.r.length, tally);
