// node diffpairs.mjs <wt> <log1.json> <text dir> <out.tsv> — tổ máy có ≥ 2 bản tờ khác chữ (log.readDiff của SAME_READ + log.ambiguous
// còn lại): đọc lại từng bản bằng sheetPick, liệt kê MỌI ô có giá trị khác giữa các bản (cặp / bộ giá trị theo thứ tự link).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
const [, , wt, logf, dir, out] = process.argv;
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const log = JSON.parse(fs.readFileSync(logf, "utf8"));
const text = (u) => {
  const base = path.join(dir, decodeURIComponent(new URL(u).pathname.split("/").pop()).replace(/\.pdf$/i, ""));
  const byUrl = `${base}__${createHash("sha1").update(u).digest("hex").slice(0, 8)}.txt`;
  return fs.readFileSync(fs.existsSync(byUrl) ? byUrl : base + ".txt", "utf8");
};
// groups = the readDiff lines of SAME_READ (set, engine of the first link, links, fields)
const groups = new Map();
for (const x of log.readDiff) { const [g, e, us] = x.split("\t"); groups.set(`${g}\t${e}`, us.split(" ")); }
const cells = (o) => {
  const m = { freq: o.freq ?? "", brand: o.brand ?? "", engine: o.engine ?? "", ctl: o.ctl ? o.ctl.value : "" };
  for (const l of ["standby", "prime", "rated", "continuous"]) for (const k of ["kW", "kVA"]) m[`power.${l}.${k}`] = (o.power && o.power[l] && o.power[l][k]) ?? "";
  if (o.alt) { m["alt.model"] = o.alt.model; m["alt.brand"] = o.alt.brand || ""; for (const s of o.alt.specs || []) m[`alt.${s.key}${s.build ? "@" + s.build : ""}`] = `${s.value}${s.unitCell ? " " + s.unitCell : ""}`; }
  for (const s of o.specs || []) m[`spec.${s.key}${s.build ? "@" + s.build : ""}`] = `${s.value}${s.unitCell ? " " + s.unitCell : ""}`;
  for (const s of o.encSpecs || []) m[`enc.${s.key}${s.build ? "@" + s.build : ""}`] = `${s.value}${s.unitCell ? " " + s.unitCell : ""}`;
  return m;
};
const rows = [["to_may", "dong_co", "so_ban", "o", "gia_tri_theo_link", "links"]];
const perField = {}; let nGroups = 0, noDiff = [];
for (const [k, us] of groups) {
  nGroups++;
  const os = us.map((u) => C.sheetPick("lees-power", text(u).split("\n")));
  const cs = os.map(cells);
  const keys = [...new Set(cs.flatMap((c) => Object.keys(c)))];
  let any = false;
  for (const f of keys) {
    const vs = cs.map((c) => String(c[f] ?? ""));
    if (new Set(vs).size === 1) continue;
    any = true;
    const fk = f.replace(/@.*/, "");
    perField[fk] = (perField[fk] || 0) + 1;
    rows.push([...k.split("\t"), us.length, f, vs.map((v) => v === "" ? "(không có)" : v).join(" ↔ "), us.join(" ")]);
  }
  if (!any) { noDiff.push(k); rows.push([...k.split("\t"), us.length, "(không ô nào khác)", "", us.join(" ")]); }
}
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
console.log(`${nGroups} tổ máy, ${[...groups.values()].flat().length} link; số tổ máy có ô khác theo ô: ${JSON.stringify(perField)}; không ô nào khác: ${noDiff.join(", ") || "0"}`);
