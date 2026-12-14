// node ins.mjs <worktree> <id> — after sheet-datasheets.mjs: renumber the new sheets so a URL read before keeps its n,
// then put the sheet tables + sources into cn/<id>.json (replacing the old tables of the same URLs).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [, , wt, id] = process.argv;
const P = (...x) => path.join(wt, "suppliers", ...x);
const isSheet = (n) => (n >= 1001 && n <= 1999) || (n >= 20001 && n <= 29999);
let oldDs = [];
try { oldDs = JSON.parse(execFileSync("git", ["-C", wt, "show", `HEAD:suppliers/datasheets/${id}.json`], { stdio: ["ignore", "pipe", "ignore"] }).toString()); } catch {}
const ds = JSON.parse(fs.readFileSync(P("datasheets", `${id}.json`), "utf8"));
const cn = JSON.parse(fs.readFileSync(P("cn", `${id}.json`), "utf8"));
const oldByUrl = new Map(oldDs.map((t) => [t.url, t.n]));
const newDs = ds.filter((t) => !oldDs.some((o) => o.n === t.n && o.url === t.url && JSON.stringify(o.rows) === JSON.stringify(t.rows)));
const keptN = new Set(ds.filter((t) => !newDs.includes(t)).map((t) => t.n));
// the old tables replaced: those of cn whose n is an old datasheet n no longer kept as is
const replaced = new Set(oldDs.filter((o) => !keptN.has(o.n)).map((o) => o.n));
const used = new Set([...keptN, ...cn.specTables.map((t) => t.n).filter((n) => isSheet(n) && !replaced.has(n)), ...cn.sources.map((s) => s.n).filter((n) => isSheet(n) && !replaced.has(n))]);
const bodies = new Map(newDs.map((t) => [t.n, fs.readFileSync(P("sources", id, `${t.n}.md`), "utf8")]));
for (const t of newDs) fs.rmSync(P("sources", id, `${t.n}.md`), { force: true });
// a new URL gets a number no older sheet had (an old n of a sheet not kept now is not given to another sheet)
const oldNs = new Set(oldDs.map((o) => o.n));
// (a4: a new URL gets a number after every n the supplier has had in cn / datasheets / the old-table fixture, not a freed one)
let fx = [];
try { fx = JSON.parse(fs.readFileSync(P("fixtures", `${id.split("-")[0]}-to-cu.json`), "utf8")).specTables.map((t) => t.n); } catch {}
let next = Math.max(1000, ...[...used, ...oldNs, ...fx].filter((n) => n <= 1999)) + 1;
const map = new Map();
for (const t of newDs) { const o = oldByUrl.get(t.url); if (o != null && !used.has(o)) { map.set(t.n, o); used.add(o); } }
for (const t of newDs) { if (map.has(t.n)) continue; while (used.has(next) || oldNs.has(next)) next++; if (next > 1999) throw new Error("vượt 1999"); map.set(t.n, next); used.add(next); }
for (const t of newDs) { const n = map.get(t.n); fs.writeFileSync(P("sources", id, `${n}.md`), bodies.get(t.n)); }
for (const t of newDs) t.n = map.get(t.n);
// replaced old source files no longer used
for (const n of replaced) if (![...map.values()].includes(n)) fs.rmSync(P("sources", id, `${n}.md`), { force: true });
ds.sort((a, b) => a.n - b.n);
fs.writeFileSync(P("datasheets", `${id}.json`), JSON.stringify(ds, null, 1) + "\n");
cn.specTables = cn.specTables.filter((t) => !replaced.has(t.n));
cn.sources = cn.sources.filter((s) => !replaced.has(s.n));
const acc = (b) => (b.match(/^Accessed: (.+)$/m) || [])[1];
for (const t of newDs.sort((a, b) => a.n - b.n)) {
  cn.specTables.push({ n: t.n, title: t.title, header: t.header, rows: t.rows });
  cn.sources.push({ n: t.n, url: t.url, accessedAt: acc(bodies.get([...map].find(([, v]) => v === t.n)[0])), tier: "A", quote: [t.rows.find((r) => r.length >= 8) || t.rows[0]], file: `sources/${id}/${t.n}.md` });
}
fs.writeFileSync(P("cn", `${id}.json`), JSON.stringify(cn, null, 2) + "\n");
console.log(`${id}: ${newDs.length} tờ mới, ${replaced.size} bảng cũ thay, giữ n cũ ${[...map].filter(([, v]) => oldDs.some((o) => o.n === v)).length}`);
